const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
const server=http.createServer((request,response)=>{
  const page=new URL(request.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(page.slice(scope.length))||'index.html');
  if(!page.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(response);
});
async function verifyExamFinish(open,go) {
  const paths=['timss4science','timss4math','timss8math','timss8science'];
  for (const [index,subject] of paths.entries()) {
    const {context,page}=await open(index===2?'teacher':'student',[390,768,1366,1024][index],index%2?'light':'dark');
    try {
      await go(page,index===3?'qb-full-'+subject:'simulation-'+subject+'~term=0&count=5');
      const trigger=page.locator('.exam-finish-trigger');
      const dialog=page.locator('.exam-finish-dialog');
      const resume=dialog.getByRole('button',{name:'العودة إلى الأسئلة'});
      const confirm=dialog.getByRole('button',{name:'تسليم الاختبار',exact:true});
      await trigger.waitFor();
      assert.equal(await trigger.count(),1);
      const total=await page.evaluate(()=>challengeState.questions.length);
      assert.equal(total,index===3?20:5);
      if (index===1 || index===2) {
        // Use reviewed questions from the bank to make the current item and controls deterministic.
        await page.evaluate(all=>{
          const st=challengeState;
          const bank=assessmentScopedPool({path:st.id,semester:0},'simulation');
          const choices=bank.filter(q=>q.options && !q.answerRule && !assessmentCompound(q) && Number.isInteger(q.answer));
          if(all) st.questions=choices.slice(0,st.questions.length);
          else {
            const compound=bank.find(q=>assessmentCompound(q)?.parts.some((part,index,parts)=>{
              if(part.number===undefined || part.comparison || part.chartIndex!==undefined) return false;
              const values=parts.map((_,i)=>i===index?String(part.number):'');
              return diagItem(q,values,0)?.status==='partial';
            }));
            if (!compound) throw Error('Missing numeric multipart fixture');
            const other=choices.filter(q=>q.skill!==compound.skill).slice(0,st.questions.length-1);
            st.questions=[other[0],other[1],compound,...other.slice(2)];
          }
          drawChallenge();
        },index===2);
      }
      if (index===1) {
        const right=await page.evaluate(()=>challengeState.questions[0].answer);
        await page.locator('#challengeBody button.qb-choice-card').nth(right).click();
        await page.locator('#nextChallenge').click();
        const wrong=await page.evaluate(()=>{
          const q=challengeState.questions[1];
          return (q.answer+1)%q.options.length;
        });
        await page.locator('#challengeBody button.qb-choice-card').nth(wrong).click();
        await page.locator('#nextChallenge').click();
        const [partIndex,value]=await page.evaluate(()=>{
          const q=challengeState.questions[2];
          const parts=assessmentCompound(q).parts;
          const index=parts.findIndex((part,i)=>part.number!==undefined && !part.comparison && part.chartIndex===undefined &&
            diagItem(q,parts.map((_,j)=>i===j?String(part.number):''),0)?.status==='partial');
          return [index,String(parts[index].number)];
        });
        const part=page.locator('[data-assessment-part]').nth(partIndex).locator('input[type=text]');
        await part.fill(value);
        await trigger.click();
        assert.match(await dialog.innerText(),/المجاب عنها\s+٣[\s\S]*غير المجاب عنها\s+٢/);
        assert.match(await dialog.innerText(),/١ من الإجابات غير المكتملة/);
        assert.equal(await dialog.locator('progress').count(),0);
        assert.deepEqual(await dialog.locator('#examFinishCounts strong').allTextContents(),['٣','٢']);
        assert.equal(await resume.evaluate(button=>document.activeElement===button),true);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'detached'});
        assert.equal(await part.inputValue(),value);
        assert.equal(await page.evaluate(()=>readAttempts().length),0);
        await trigger.click();
        await resume.click();
        await dialog.waitFor({state:'detached'});
        assert.equal(await part.inputValue(),value);
        await trigger.click();
        // Activate twice within the same event loop to exercise the submission guard.
        await confirm.evaluate(button=>{button.click();button.click();});
      } else if (index===2) {
        for(let i=0;i<total;i++) {
          const right=await page.evaluate(()=>challengeState.questions[challengeState.i].answer);
          await page.locator('#challengeBody button.qb-choice-card').nth(right).click();
          await page.locator('#nextChallenge').click();
        }
        assert.equal(await confirm.evaluate(button=>document.activeElement===button),true);
        await confirm.click();
      } else {
        await trigger.click();
        assert.match(await dialog.innerText(),new RegExp('المجاب عنها\\s+٠[\\s\\S]*غير المجاب عنها\\s+'+(index===3?'٢٠':'٥')));
        assert.equal(await resume.evaluate(button=>document.activeElement===button),true);
        assert.equal(await dialog.evaluate(el=>el.getBoundingClientRect().width<=window.innerWidth),true);
        if (index===3) {
          // Simulate the timed exam reaching zero with its confirmation open.
          await page.evaluate(()=>{
            challengeState.startedAt=Date.now()-challengeState.limit;
            qbTick();
          });
          assert.equal(await page.evaluate(()=>challengeState.finished),false);
          await confirm.click();
        } else await confirm.click();
      }
      await dialog.waitFor({state:'detached'});
      const saved=await page.evaluate(()=>{
        const st=challengeState, attempts=readAttempts();
        return {finished:st.finished,score:st.score,statuses:st.evaluations.map(row=>row.status),
          recordCount:attempts.length,missed:attempts[0].missed,assessed:attempts[0].assessed,
          total:attempts[0].total,points:attempts[0].pointsEarned,duration:attempts[0].durationMs,
          evidence:qbStoredEvidence(st.id).length,
          draft:qbRead(qbDraftName(st.id,st.mode,st.semester,st.kind),null)};
      });
      assert.equal(saved.finished,true);
      assert.equal(saved.recordCount,1);
      assert.equal(saved.total,total);
      assert.equal(saved.draft,null);
      assert(saved.duration>=0);
      assert.equal(await page.locator('#qbTime').count(),0);
      assert(await page.getByText('درجة المحاولة وتوزيع الإجابات',{exact:true}).isVisible());
      if (index===1) {
        assert.deepEqual(saved.statuses,['correct','wrong','partial','empty','empty']);
        assert(saved.points>1);
        assert.equal(saved.evidence,3);
        assert.equal(saved.missed.length,1);
      } else if (index===2) {
        assert.equal(saved.score,total);
        assert(saved.statuses.every(status=>status==='correct'));
      } else {
        assert(saved.statuses.every(status=>status==='empty'));
        assert.deepEqual(saved.assessed,[]);
        assert.equal(saved.evidence,0);
      }
      if (index!==1) assert.deepEqual(saved.missed,[]);
    } finally {await context.close();}
  }
}

async function verifyExamCancellation(open,go) {
  const fixtures=[['timss4math',360,'student'],['timss4science',800,'parent'],
    ['timss8math',1366,'teacher'],['timss8science',1024,'student']];
  for(const [index,[subject,width,role]] of fixtures.entries()) {
    const {context,page}=await open(role,width,index%2?'light':'dark');
    try {
      await go(page,'simulation-'+subject+'~term=0&count=3');
      await page.locator('.exam-cancel-trigger').waitFor();
      await page.evaluate(()=>{qbFinishChallenge(challengeState);drawChallenge();});
      const origin='qb-sim-'+subject;
      await go(page,origin);
      const baseline=await page.evaluate(()=>({attempts:readAttempts(),evidence:qbRead('evidence',[]),reviews:qbRead('reviews',[])}));
      assert.equal(baseline.attempts.length,1);
      const target=await page.evaluate(({subject,index})=>{
        if(index===2)return 'qb-full-'+subject;
        if(index!==3)return 'simulation-'+subject+'~term=0&count=3';
        const pool=assessmentScopedPool({path:subject,semester:0},'simulation');
        const groups=Object.groupBy(pool,q=>QabasDiagnostics.skill(q).primary);
        const skill=Object.keys(groups).find(key=>new Set(groups[key].map(q=>q.family||q.id)).size>=3);
        return QabasDiagnostics.route(subject,[skill],'run',{per:3});
      },{subject,index});
      await page.evaluate(target=>goPage(target),target);
      const cancel=page.locator('.exam-cancel-trigger');
      const dialog=page.locator('.exam-cancel-dialog');
      await cancel.waitFor();
      const retained=await page.evaluate(()=>{
        const st=challengeState;
        const name=qbDraftName('timss4math','simulation',2,'full');
        qbWrite(name,{startedAt:1,identity:'other draft'});
        return {name,key:qbKey(examDraftNames(st)[0]),attemptId:st.attemptId};
      });
      assert.equal(await page.evaluate(key=>!!QabasRoles.storage.getItem(key),retained.key),true);
      if(index!==0)await page.evaluate(()=>{
        const st=challengeState;
        st.answers[0]=st.questions[0].options?0:'١';
        st.i=st.questions.length-1;
        qbSaveDraft(st);
        drawChallenge();
      });
      const snapshot=await page.evaluate(()=>({i:challengeState.i,answers:challengeState.answers.slice(),id:challengeState.attemptId}));
      let mirrored;
      if(index===0){
        mirrored=await context.newPage();
        await mirrored.goto(page.url());
        await mirrored.getByRole('button',{name:'استئناف',exact:true}).click();
        assert.equal(await mirrored.evaluate(()=>challengeState.attemptId),retained.attemptId);
      }
      await cancel.click();
      await dialog.getByRole('heading',{name:'هل تريد إلغاء الاختبار؟'}).waitFor();
      assert.match(await dialog.innerText(),/لن تُحتسب نتيجتك أو تُسجَّل هذه المحاولة ضمن تقدّمك/);
      assert(await dialog.getByRole('button',{name:'متابعة الاختبار'}).evaluate(el=>el===document.activeElement));
      assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
      if(process.env.QABAS_MASTERY_OUT && (index===1||index===2))
        await dialog.screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'exam-cancel-'+width+'.png')});
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'detached'});
      assert.deepEqual(await page.evaluate(()=>({i:challengeState.i,answers:challengeState.answers.slice(),id:challengeState.attemptId})),snapshot);
      if(index===1){
        const actions=page.locator('.challenge-session-options');
        await actions.locator('summary').click();
        await actions.getByRole('button',{name:'ابدأ من جديد'}).click();
        await dialog.getByRole('button',{name:'نعم، ابدأ من جديد'}).click();
        assert(await page.evaluate(id=>challengeState.attemptId!==id&&challengeState.i===0&&challengeState.answers.length===0,retained.attemptId));
      }
      if(index===3){
        await page.reload();
        await page.getByRole('button',{name:'استئناف',exact:true}).click();
        assert.equal(await page.evaluate(()=>challengeState.attemptId),retained.attemptId);
      }
      await cancel.click();
      if(index===2) await page.evaluate(()=>{
        challengeState.startedAt=Date.now()-challengeState.limit-100;
        qbTick();
        if(challengeState.finished)throw Error('The exam submitted while its cancellation was being confirmed');
      });
      await dialog.getByRole('button',{name:'نعم، إلغاء الاختبار'}).click();
      await page.getByText('تم إلغاء الاختبار دون احتساب النتيجة.',{exact:true}).waitFor();
      assert.equal(new URL(page.url()).hash,'#'+origin);
      assert.equal(await page.locator('#qbTime,.result-report').count(),0);
      assert.deepEqual(await page.evaluate(({key,name})=>({attempts:readAttempts(),evidence:qbRead('evidence',[]),reviews:qbRead('reviews',[]),
        removed:QabasRoles.storage.getItem(key)===null,other:qbRead(name,null)?.identity,state:challengeState}),retained),
      {...baseline,removed:true,other:'other draft',state:null});
      if(mirrored){
        await mirrored.getByText('لم تعد هذه المحاولة متاحة للاستئناف.',{exact:true}).waitFor();
        assert.deepEqual(await mirrored.evaluate(()=>readAttempts()),baseline.attempts);
        await mirrored.close();
      }
    } finally {await context.close();}
  }
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const errors=[],external=[];
  const open=async(role,width,appearance)=>{
    const context=await browser.newContext({viewport:{width,height:850},colorScheme:appearance,acceptDownloads:true});
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(/^https?:/.test(url)&&!url.startsWith(base)){external.push(url);return route.abort();}
      return route.continue();
    });
    await context.addInitScript(({role,appearance})=>{
      localStorage.setItem('qabas-appearance',appearance);
      if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      window.print=()=>{window.printCalls=(window.printCalls||0)+1;};
    },{role,appearance});
    const page=await context.newPage();
    page.on('dialog',item=>item.accept());
    page.on('pageerror',error=>errors.push(error.stack||error.message));
    return {context,page};
  };
  const go=async(page,route)=>{
    const target=base+'index.html#'+route;
    const pending=page.url()!==target&&await page.locator('#challengeBody[data-floating-activity="simulation"]').count();
    await page.goto(target);
    if(pending) await page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
  };
  try{
    await verifyExamFinish(open,go);
    await verifyExamCancellation(open,go);
    const {context,page}=await open('student',1366,'light');
    const mobile=await open('student',390,'dark');
    try {
      await go(mobile.page,'worksheet-timss8science-s2~origin=original&search='+encodeURIComponent('سعيد وهو يركل كرة')+'&count=1&document=practice');
      const worksheet=mobile.page.locator('.worksheet');
      await worksheet.waitFor();
      const graph=worksheet.locator('img[src$="timss8science-g7-22-3-graph.webp"]');
      await graph.waitFor();
      await graph.evaluate(img=>img.decode());
      assert.equal(await worksheet.locator('.worksheet-page .worksheet-question').count(),1);
      assert.equal(await worksheet.locator('.worksheet-key').count(),0);
      await mobile.page.evaluate(async()=> {
        const pdf=await worksheetPdf(document.querySelector('.worksheet'),paperPdfOptions(),false);
        if(pdf.type!=='application/pdf' || pdf.size<1000) throw new Error('Missing worksheet PDF');
      });
    } finally { await mobile.context.close(); }
    await go(page,'qb-diagnostic-timss4math');
    await page.locator('#qmdPlanner').waitFor();
    const catalog=await page.evaluate(()=>Object.fromEntries(QabasDiagnostics.subjects.map(path=>{
      const scope={path,semester:0};
      const items=assessmentScopedPool(scope,'paper');
      const gradable=new Set(assessmentScopedPool(scope,'simulation').map(q=>q.id));
      const seen=new Set(), repeated=new Set(), review={};
      for(const q of items){
        if(seen.has(q.id)) repeated.add(q.id);
        seen.add(q.id);
        const fields=[];
        if(!q.id) fields.push('id');
        if(![1,2].includes(q.semester)) fields.push('semester');
        if(!q.chapterId&&!q.chapter) fields.push('unit');
        if(!q.lessonId) fields.push('lesson');
        if(!QabasMastery.skill(q)) fields.push('skill');
        if(!QabasMastery.framework[path].content.some(([key])=>key===QabasMastery.canonicalDomain(q.contentDomain||q.domain))) fields.push('contentDomain');
        if(!QabasMastery.levels.includes(QabasMastery.cognitive(q))) fields.push('cognitiveDomain');
        if(!q.level) fields.push('estimatedDifficulty');
        if(!q.family) fields.push('itemFamily');
        if(!q.source&&!q.sourceLabel&&!q.sourceFile&&!q.sourceUrl&&!q.timss2027) fields.push('source');
        if(!q.explanation&&!q.feedback&&!q.correctAnswerExplanation&&!assessmentCompound(q)&&!openRubrics[q.id]) fields.push('explanation');
        if(!gradable.has(q.id)) fields.push('autoGradingUnavailable');
        for(const field of fields) (review[field]??=[]).push(q.id??null);
      }
      const form=qbFullForm(path,assessmentScopedPool(scope,'simulation'));
      return [path,{items:items.length,gradable:gradable.size,repeated:[...repeated],review,
        formSize:form.length,uniqueFormFamilies:new Set(form.map(q=>q.family||q.id)).size}];
    })));
    for(const bank of Object.values(catalog)) {
      assert(bank.items>=bank.gradable);
      assert.equal(bank.formSize,20);
      assert.equal(bank.uniqueFormFamilies,20);
    }
    if(process.env.QABAS_MASTERY_OUT) {
      fs.writeFileSync(path.join(process.env.QABAS_MASTERY_OUT,'question-structural-audit.json'),JSON.stringify(catalog,null,2));
      await page.screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'student-diagnostic-desktop.png'),fullPage:true});
    }
    for(const [path,bank] of [
      ['timss4math','grade4-math-bank'],['timss4science','grade4-science-bank'],
      ['timss8math','grade8-math-bank'],['timss8science','grade8-science-bank']
    ]) {
      const setup=async()=>{
        await go(page,bank+'~intent=simulation');
        const fields=page.locator('.assessment-customization');
        await fields.waitFor();
        if(await fields.getAttribute('open')===null) await fields.locator('summary').first().click();
        const kind=fields.locator('[data-assessment-filter="origin"]');
        await kind.waitFor();
        return kind;
      };
      let filter=await setup();
      assert.deepEqual(await filter.locator('option').allTextContents(),['جميع الأسئلة','الأسئلة الأصلية','الأسئلة التدريبية']);
      assert.equal(await filter.inputValue(),'');
      const counts=await page.evaluate(path=>Object.fromEntries(['','original','practice'].map(origin=>{
        const scope={...assessmentScopeFromFields(path),origin};
        return [origin,assessmentAvailable(assessmentScopedPool(scope,'worksheet'))];
      })),path);
      for(const origin of ['original','practice','']){
        await filter.selectOption(origin);
        const expected=await page.evaluate(count=>arNum(count),counts[origin]);
        assert.match(await page.locator('[data-assessment-selection-count]').innerText(),new RegExp('المتاحة: '+expected+' ·'));
        assert.equal(await page.locator('#grade4QuestionLimit').isDisabled(),counts[origin]===0);
      }
      await filter.selectOption('practice');
      await page.locator('.assessment-question-fields select[id$=Cognitive]').selectOption('المعرفة');
      const searched=page.locator('.assessment-bank input[type=search]');
      await searched.fill('qabas-no-match-012345');
      assert(await page.locator('#grade4QuestionLimit').isDisabled());
      await searched.fill('');
      assert.equal(await filter.inputValue(),'practice');
      await page.locator('.assessment-question-fields select[id$=Cognitive]').selectOption('');
      assert(counts.practice>0);
      assert(counts.original>0,path+' should include a verified TIMSS item');
      if(path==='timss4math'){
        const results=await page.evaluate(()=>{
          const scope={path:'timss4math',semester:1,origin:'practice',cognitive:'المعرفة'};
          const item=assessmentScopedPool(scope,'simulation').find(q=>q.id==='timss4math-approved-key-30');
          return item && ['4277','٤٢٧٧','۴۲۷۷','٤٧٢٧'].map(value=>math4Correct(item,value));
        });
        assert.deepEqual(results,[true,true,true,false]);
      }
      if(path==='timss8science'){
        const supplement=await page.evaluate(()=>{
          const scope={path:'timss8science',semester:2,origin:'original'};
          const items=assessmentScopedPool(scope,'simulation').filter(q=>q.sourceGrade===7);
          if(items.some(item=>!qbCatalog('timss8science').some(q=>q.id===item.id))) return [];
          return items.map(q=>[q.id,q.options?.[q.answer],QabasQuestionSources.verifiedEducationalSource(q)?.sourceGrade]);
        });
        assert.deepEqual(supplement.find(row=>row[0]==='timss8science-g7-22-3'),['timss8science-g7-22-3','٢',7]);
        assert(supplement.length>8 && supplement.every(row=>row[2]===7));
      }
      for(const origin of ['original','practice']) for(const mode of ['simulation','worksheet','practice']) {
        filter=await setup();
        await filter.selectOption(origin);
        const count=Math.min(2,counts[origin]);
        const countField=page.locator('#grade4QuestionLimit');
        assert(!await countField.isDisabled(),`${path}: ${origin} in ${mode}`);
        await countField.selectOption(String(count));
        await page.evaluate(({path,mode})=>openAssessmentSelection(path,mode),{path,mode});
        await page.waitForFunction(mode=>mode==='simulation'?document.querySelector('#challengeBody .challenge-counter'):document.querySelector('.worksheet'),mode);
        const output=await page.evaluate(mode=>{
          const questions=mode==='simulation'?challengeState.questions:reportPaperQuestions;
          return {origin:assessmentScopeForRoute().origin,types:questions.map(QabasQuestionSources.classify),
            printed:document.querySelector('.worksheet')?.dataset.document};
        },mode);
        assert.equal(output.origin,origin);
        assert.deepEqual(output.types,Array(count).fill(origin));
        if(mode!=='simulation') {
          assert.equal(output.printed,mode==='practice'?'practice':'test');
          assert.equal(await page.locator('.worksheet-page .worksheet-question [data-origin="'+origin+'"]').count(),count);
        }
        if(path==='timss4math'&&mode==='practice') {
          const hasFonts=await page.evaluate(async()=>{
            const file=await worksheetPdf(document.querySelector('.worksheet'),paperPdfOptions(),false);
            return new TextDecoder('iso-8859-1').decode(await file.arrayBuffer()).includes('/FontFile2');
          });
          assert(hasFonts);
        }
      }
    }
    await go(page,'qb-diagnostic-timss4math');
    const inspected=await page.evaluate(()=>{
      const audit={};
      for(const subject of QabasDiagnostics.subjects) {
        const subjects=Map.groupBy(assessmentScopedPool({path:subject,semester:0},'simulation'),QabasMastery.skill);
        const selected=[...subjects].filter(([,rows])=>new Set(rows.map(q=>q.family||q.id)).size>=3).slice(0,10).map(([key])=>key);
        const scope={...QabasDiagnostics.read(subject),skills:selected,per:3};
        const {questions,counts}=QabasDiagnostics.prepare(scope);
        const correct=questions.map((q,i)=>({...diagItem(q,undefined,i),status:'correct',empty:false,points:1,max:1,parts:undefined}));
        const result=analyzeDiagnostic({id:subject,kind:'skills',questions,evaluations:correct});
        const one=questions.filter(q=>QabasMastery.skill(q)===selected[0]);
        const empty=analyzeDiagnostic({id:subject,kind:'skills',questions:one,answers:[]}).skills[0].mastery;
        audit[subject]={size:questions.length,counts:[...counts.values()],
          result:result.skills.map(s=>[s.mastery.n,s.percent]),empty:[empty.answered,empty.percentage],
          selected};
      }
      const small=QabasDiagnostics.prepare({...QabasDiagnostics.read('timss8science'),skills:[]});
      const thin=[...small.available].find(([key,count])=>Boolean(key)&&count>0&&count<3);
      const enough=audit.timss8science.selected[0];
      if(thin) {
        const plan=QabasDiagnostics.prepare({...QabasDiagnostics.read('timss8science'),skills:[thin[0],enough],per:3});
        audit.shortage={key:thin[0],available:plan.counts.get(thin[0]),ready:plan.ready,shortage:plan.shortage};
      }
      return audit;
    });
    for(const key of ['timss4math','timss4science','timss8math','timss8science']) {
      const row=inspected[key];
      assert.equal(row.size,30);
      assert.deepEqual(row.counts,Array(10).fill(3));
      assert.deepEqual(row.result,Array(10).fill([3,100]));
      assert.deepEqual(row.empty,[0,null]);
    }
    const presentation=await page.evaluate(()=>{
      const question=assessmentScopedPool({path:'timss4math',semester:1},'simulation').find(item=>Number.isInteger(item.answer)&&item.options.length>1);
      const source={id:'timss4math',kind:'diagnostic',questions:[question]};
      const empty=buildResultReport({...source,answers:[]});
      const wrong=buildResultReport({...source,answers:[(question.answer+1)%question.options.length]});
      return [diagOverview(empty),diagOverview(wrong)];
    });
    assert.match(presentation[0],/لا توجد إجابات قابلة للتقييم/);
    assert.match(presentation[1],/النقاط المكتسبة من النقاط المتاحة/);
    assert.match(presentation[1],/عدد الأسئلة/);
    const targeted=await page.evaluate(()=>{
      const path='timss4math';
      const questions=[...Map.groupBy(assessmentScopedPool({path,semester:0},'simulation'),QabasMastery.skill).values()]
        .map(items=>items.find(item=>item.options?.length && !item.answerRule)).filter(Boolean).slice(0,2);
      const outcome=analyzeDiagnostic({id:path,mode:'simulation',kind:'short',questions,answers:[questions[0].answer]});
      return {scope:outcome.skills.map(row=>[row.id,row.mastery.answered]),overall:outcome.overall.empty,
        overlap:outcome.unmeasured.some(row=>outcome.skills.some(skill=>skill.id===row.id))};
    });
    assert.equal(targeted.scope.length,2);
    assert.deepEqual(targeted.scope.map(row=>row[1]).sort(),[0,1]);
    assert.equal(targeted.overall,1);
    assert.equal(targeted.overlap,false);
    assert(inspected.shortage?.ready);
    assert(inspected.shortage.shortage.includes(inspected.shortage.key));
    assert(inspected.shortage.available<3);

    const subject='timss4math', many=inspected[subject].selected;
    const route=await page.evaluate(({subject,many})=>QabasDiagnostics.route(subject,many,'setup',{per:3}),{subject,many});
    await go(page,route);
    await page.locator('[data-qmd=split]').click();
    assert.equal(await page.locator('[data-selected] [data-qmd=remove]').count(),4);
    await page.locator('[data-qmd=start]').click();
    await page.getByRole('button',{name:'احفظ الجلسة وأكمل لاحقًا'}).click();
    assert(await page.getByRole('button',{name:'استئناف التشخيص المحفوظ'}).isVisible());
    await page.reload();
    await page.getByRole('button',{name:'استئناف التشخيص المحفوظ'}).click();
    await page.getByRole('button',{name:'استئناف',exact:true}).click();
    assert.equal(await page.evaluate(()=>challengeState.questions.length),12);
    assert.equal(await page.evaluate(()=>qbStoredEvidence('timss4math').length),0);
    await page.getByRole('button',{name:'احفظ الجلسة وأكمل لاحقًا'}).click();
    await page.locator('[data-qmd=pending]').click();
    assert.equal(await page.locator('[data-selected] [data-qmd=remove]').count(),4);

    const realistic=await page.evaluate(()=>{
      const scope=QabasDiagnostics.read('timss8science');
      const byLesson=Map.groupBy(assessmentScopedPool({path:scope.path,semester:0},'simulation'),QabasMastery.skill);
      return [...byLesson].find(([key,rows])=>rows.length>=3&&QabasDiagnostics.prepare({...scope,skills:[key],per:3}).questions
        .every(q=>q.options&&!q.answerRule))?.[0];
    });
    assert(realistic);
    const session=await page.evaluate(key=>QabasDiagnostics.route('timss8science',[key],'run',{per:3}),realistic);
    await go(page,session);
    await page.locator('#challengeBody .qb-choice-card').first().waitFor();
    for(let i=0;i<3;i++){
      const right=await page.evaluate(()=>challengeState.questions[challengeState.i].answer);
      await page.locator('#challengeBody .qb-choice-card').nth(right).click();
      await page.locator('#nextChallenge').click();
    }
    await page.locator('.exam-finish-dialog').getByRole('button',{name:'تسليم الاختبار',exact:true}).click();
    const board=page.locator('[data-performance]');
    await board.waitFor();
    const domainCards=board.locator('.qperf-domain');
    assert.equal(await domainCards.count(),3);
    assert.deepEqual(await domainCards.locator('strong').allTextContents(),['المعرفة','التطبيق','الاستدلال']);
    assert.match(await board.innerText(),/١٠٠٪/);
    assert.equal(await board.locator('.qperf-details').getAttribute('open'),null);
    await domainCards.first().locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await domainCards.first().getAttribute('open'),'');
    await domainCards.first().locator('summary').click();
    await domainCards.first().locator('summary').blur();
    assert(await page.getByRole('heading',{name:'خطوتي القادمة'}).isVisible());
    if(process.env.QABAS_MASTERY_OUT) await board.screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'student-result-desktop.png')});
    await page.locator('.result-report').getByRole('button',{name:'تنزيل PDF',exact:true}).click();
    const documentDialog=page.locator('.qdoc-dialog[open]');
    assert.deepEqual(await documentDialog.locator('input').evaluateAll(fields=>fields.map(field=>field.name)),['name','section']);
    assert.equal(await documentDialog.getByLabel('اسم الطالب الثلاثي (اختياري)').getAttribute('placeholder'),'محمد أحمد علي');
    assert.equal(await documentDialog.getByLabel('الصف والشعبة (اختياري)').getAttribute('placeholder'),'ثامن/٢');
    assert(await documentDialog.getByText('تُحفظ البيانات على جهازك فقط',{exact:true}).isVisible());
    assert.equal(await documentDialog.getByText('اسم المدرسة',{exact:false}).count(),0);
    await documentDialog.locator('[name=name]').fill('طالب تجريبي فقط');
    await documentDialog.locator('[name=section]').fill('ثامن ٢');
    await page.evaluate(()=>{
      const create=URL.createObjectURL;
      URL.createObjectURL=blob=>{
        const url=create.call(URL,blob);
        if(blob.type==='application/pdf') window.previewDocument={url,bytes:blob.arrayBuffer()};
        return url;
      };
    });
    await documentDialog.getByRole('button',{name:'معاينة PDF',exact:true}).click();
    await documentDialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
    const preview=await page.evaluate(async()=>({url:window.previewDocument.url,
      text:new TextDecoder('iso-8859-1').decode(await window.previewDocument.bytes)}));
    assert.equal(await documentDialog.getByRole('link',{name:'فتح معاينة PDF'}).getAttribute('href'),preview.url);
    assert.match(preview.text,/^%PDF-/);
    assert.match(preview.text,/\/ToUnicode\b/);
    const missingArtwork='./images/report-preview-missing-test.png';
    const artworkRoute='**/report-preview-missing-test.png';
    await page.route(artworkRoute,route=>route.abort());
    try {
      const tested=await page.evaluate(async image=>{
        const source=document.createElement('article');
        const figure=document.createElement('img');
        figure.src=image;
        figure.alt='شكل السؤال التجريبي';
        source.append(figure);
        const options={title:'تقرير تجريبي'};
        const strict=await QabasReportPdf.documentPdf(source,options).then(()=>false,()=>true);
        const file=await QabasReportPdf.documentPdf(source,{...options,allowMissingArtwork:true});
        return {strict,text:new TextDecoder('iso-8859-1').decode(await file.arrayBuffer())};
      },missingArtwork);
      assert.equal(tested.strict,true);
      assert.match(tested.text,/^%PDF-/);
      assert.match(tested.text,/\/ToUnicode\b/);
    } finally {
      await page.unroute(artworkRoute);
    }
    const downloading=page.waitForEvent('download');
    await documentDialog.locator('[type=submit]').click();
    const pdf=await downloading;
    assert.match(pdf.suggestedFilename(),/^طالب تجريبي فقط - ثامن-٢\.pdf$/u);
    const exported=fs.readFileSync(await pdf.path()).toString('latin1');
    assert.equal(exported.slice(0,5),'%PDF-');
    assert.match(exported,/\/FontFile2\b/);
    assert.match(exported,/\/ToUnicode\b/);
    assert.match(exported,/\/CIDToGIDMap\b/);
    assert.doesNotMatch(exported,/\/Width\s+1240\s+\/Height\s+1754\b/);
    if(process.env.QABAS_MASTERY_OUT) await pdf.saveAs(path.join(process.env.QABAS_MASTERY_OUT,'diagnostic.pdf'));
    await page.locator('.qdoc-dialog').waitFor({state:'hidden'});
    await page.locator('.result-report').getByRole('button',{name:/طباعة/}).first().click();
    assert.equal(await documentDialog.locator('input').count(),2);
    assert.equal(await documentDialog.locator('[name=name]').inputValue(),'طالب تجريبي فقط');
    assert.equal(await documentDialog.locator('[name=section]').inputValue(),'ثامن/٢');
    const previousTitle=await page.title();
    await documentDialog.locator('[type=submit]').click();
    await page.waitForFunction(()=>window.printCalls===1);
    assert.equal(await page.title(),pdf.suggestedFilename().slice(0,-4));
    const printed=await page.locator('#resultPrintSheet').textContent();
    assert(printed.includes('١٠٠٪')&&printed.includes('الأداء في المجالات المعرفية'));
    assert.match(printed,/طالب تجريبي فقط/);
    assert.match(printed,/ثامن\/٢/);
    assert.doesNotMatch(printed,/اسم المدرسة|المدرسة:/);
    assert.match(await page.locator('#resultPrintSheet .qprint-footer').first().innerText(),/المعهد الديني الجعفري/);
    const printedTiming=await page.locator('#resultPrintSheet .qreport-timing').textContent();
    assert.match(printedTiming,/الزمن المستغرق.*[٠-٩]{2}:[٠-٩]{2}/s);
    assert.doesNotMatch(printedTiming,/البحرين/);
    const reportKey=page.locator('#resultPrintSheet .qreport-legend');
    assert.equal(await reportKey.locator('li.correct').count(),1);
    assert.equal(await reportKey.locator('li.wrong').count(),1);
    assert.equal(await reportKey.locator('li.empty').count(),1);
    assert.equal(await page.locator('#resultPrintSheet .qreport-criteria').count(),0);
    assert.equal(await page.locator('#resultPrintSheet .qreport-scale-note [data-qabas-study-name]').textContent(),'TIMSS 2027');
    assert.equal(await page.locator('#resultPrintSheet .qd-block').evaluateAll(blocks=>
      blocks.some(block=>block.firstElementChild?.textContent==='معًا نحو الإتقان'&&!block.querySelector('p'))),false);
    if(process.env.QABAS_MASTERY_OUT)
      await page.pdf({path:path.join(process.env.QABAS_MASTERY_OUT,'diagnostic-native.pdf'),preferCSSPageSize:true,printBackground:true});
    await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
    assert.equal(await page.title(),previousTitle);
    if(process.env.QABAS_REPORT_SAMPLES) await reportSamples(page,process.env.QABAS_REPORT_SAMPLES);

    const before=await page.evaluate(()=>qbStoredEvidence('timss8science').length);
    await go(page,'simulation-timss8science~term=0&count=5');
    await page.locator('#challengeBody .challenge-counter').waitFor();
    await page.evaluate(()=>{challengeState.answers[0]=challengeState.questions[0].answer;qbSaveDraft(challengeState);});
    await go(page,'qb-map-timss8science');
    await page.locator('[data-performance]').waitFor();
    assert.equal(await page.evaluate(()=>qbStoredEvidence('timss8science').length),before);
    const ready=await page.evaluate(key=>qbMapData('timss8science').find(row=>row.key===key).n,realistic);
    assert.equal(ready,3);

    const backup=await page.evaluate(()=>QabasProgress.createBackup());
    const tablet=await open('parent',768,'dark');
    await go(tablet.page,'progress-transfer');
    const file={name:backup.name,mimeType:'application/json',buffer:Buffer.from(backup.text)};
    for(let i=0;i<2;i++){
      await tablet.page.locator('[data-qp-file]').setInputFiles(file);
      await tablet.page.locator('[data-qp-action=confirm]').click();
      await tablet.page.getByText(i?'إنجازات هذه النسخة محفوظة بالفعل':'تمت استعادة تقدّمك بنجاح!',{exact:true}).waitFor();
      await tablet.page.locator('[data-qp-action=continue]').click();
      if(i===0) await go(tablet.page,'progress-transfer');
    }
    await go(tablet.page,'progress~family-timss8science');
    assert.equal(await tablet.page.evaluate(()=>QabasProgress.family().collect().data.evidence.length),3);
    const familyBoard=tablet.page.locator('[data-performance]');
    assert.equal(await familyBoard.locator('.qperf-domain').count(),3);
    assert.match(await familyBoard.innerText(),/أداء ابني في المجالات المعرفية/);
    await familyBoard.getByText('تفاصيل أداء ابني',{exact:true}).click();
    await familyBoard.locator('.qperf-unit summary').first().click();
    assert(await familyBoard.locator('.qperf-unit[open] article').first().isVisible());
    await familyBoard.getByText('تفاصيل أداء ابني',{exact:true}).click();
    assert.equal(await tablet.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(process.env.QABAS_MASTERY_OUT) await familyBoard.screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'parent-skills-tablet.png')});

    const phone=await open('teacher',360,'dark');
    await go(phone.page,'qb-map-timss8science');
    await phone.page.locator('.qperf-domain').first().waitFor();
    assert.equal(await phone.page.getByText('لم أتدرّب بعد',{exact:true}).count(),3);
    assert.equal(await phone.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    if(process.env.QABAS_MASTERY_OUT) await phone.page.locator('[data-performance]').first().screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'teacher-skills-mobile.png')});
    await phone.page.evaluate(()=>navigator.serviceWorker.ready);
    await phone.page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await phone.context.setOffline(true);
    await phone.page.reload();
    await phone.page.locator('.qperf-domain').first().waitFor();
    const offlinePdf=await phone.page.evaluate(async()=>{
      const section=document.createElement('section');
      section.innerHTML='<p>تقرير المهارات بدون اتصال</p>';
      const file=await QabasReportPdf.documentPdf(section,{title:'تقرير المهارات'});
      return new TextDecoder('iso-8859-1').decode(await file.arrayBuffer()).includes('/FontFile2');
    });
    assert(offlinePdf);
    await phone.context.setOffline(false);
    await go(phone.page,'qb-teacher');
    await phone.page.locator('#qbTeachContent').waitFor();
    await phone.page.evaluate(()=>{
      qbWrite('classes',[{id:'sample-class',name:'صف تجريبي',current:null,
        students:[{id:'sample-student',name:'طالب تجريبي فقط'}],
        archives:[{date:Date.now(),phase:'تقويم صفي',skills:['قراءة الجدول'],students:[{name:'طالب تجريبي فقط',values:['wrong']}]}]}]);
      qbTeacherDraw();
    });
    if(!await phone.page.locator('.qb-class-report summary').isVisible())await phone.page.locator('#qbClassManagement > summary').click();
    if(!await phone.page.locator('.qb-class-report').evaluate(el=>el.open))await phone.page.locator('.qb-class-report summary').click();
    const draft=phone.page.getByRole('textbox',{name:'مسودة دعم قابلة للتعديل'});
    await draft.fill('حلّ مثالًا جديدًا لقراءة الجدول.');
    await draft.press('Tab');
    await phone.page.reload();
    await phone.page.waitForFunction(()=>!QabasNavigation.restoring);
    if(!await phone.page.locator('.qb-class-report summary').isVisible())await phone.page.locator('#qbClassManagement > summary').click();
    if(!await phone.page.locator('.qb-class-report').evaluate(el=>el.open))await phone.page.locator('.qb-class-report summary').click();
    assert.equal(await draft.inputValue(),'حلّ مثالًا جديدًا لقراءة الجدول.');
    if(process.env.QABAS_MASTERY_OUT) await phone.page.locator('.qb-class-report').screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'teacher-plan-mobile.png')});

    const learner=await open('student',768,'light');
    await go(learner.page,'progress');
    await learner.page.locator('.qperf-next [data-role-route=training]').waitFor();
    await learner.page.evaluate(()=>{
      const path='timss4math',pool=assessmentScopedPool({path,semester:1},'simulation');
      const question=pool.find(q=>q.options?.length&&q.lessonId&&!q.answerRule);
      qbRecord(path,question,question.answer,'practice');
    });
    await learner.page.reload();
    await learner.page.getByRole('heading',{name:'خطوتي القادمة'}).waitFor();
    assert.equal(await learner.page.evaluate(()=>(readAttempts()||[]).length),0);
    await go(learner.page,'simulation-timss4math-s1~lesson=1-4');
    await learner.page.locator('#challengeBody .challenge-counter').waitFor();
    await learner.page.evaluate(()=>{
      const state=challengeState;
      for(const [index,q] of state.questions.entries()) {
        if(q.answerRule) state.answers[index]=math4Key(q.answerRule);
        else if(Number.isInteger(q.answer)&&q.options?.length) state.answers[index]=q.answer;
      }
      qbFinishChallenge(state);
      drawChallenge(true);
    });
    const routeResults=learner.page.locator('#challengeBody [data-performance]');
    assert.equal(await routeResults.locator('.qperf-domain').count(),3);
    const unclassified=await learner.page.evaluate(()=>{
      const {responses}=analyzeDiagnostic(challengeState);
      return Boolean(QabasMastery.performance(responses,challengeState.id).unclassified.observed);
    });
    assert.equal(await routeResults.locator('[data-cognitive-unclassified]').isVisible(),unclassified);
    assert.match(await routeResults.getByText('التطبيق',{exact:true}).locator('..').innerText(),/١٠٠٪/);
    assert.doesNotMatch(await learner.page.locator('#challengeBody').innerText(),/معايير التقويم المدرسي|حد النجاح|حد الإتقان|يحتاج إلى تدخل علاجي/);
    if(process.env.QABAS_MASTERY_OUT) await routeResults.screenshot({path:path.join(process.env.QABAS_MASTERY_OUT,'fourth-grade-exam-tablet.png')});
    await learner.context.close();

    await go(phone.page,'qb-teacher-worksheet');
    const worksheet=phone.page.locator('#qbWorksheetSetup');
    await worksheet.locator('[name=origin]').selectOption('original');
    const documented=await worksheet.evaluate(form=>qbWorksheetCandidates(Object.fromEntries(new FormData(form))).length);
    assert.equal(await worksheet.locator('[type=submit]').isDisabled(),documented===0);
    await worksheet.locator('[name=origin]').selectOption('practice');
    assert.equal(await worksheet.locator('[type=submit]').isEnabled(),true);
    assert.equal(await phone.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('Four banks, 10×3 allocation, shortage, pause/resume, real grading, statistics filters, printable agreement, cancelled activity, duplicate import, pathway/role separation and offline passed.');
  } finally {await browser.close();}
}
async function reportSamples(page,output) {
  const names=['metrics','zero','mixed','long','colored'];
  for(const name of names) {
    const data=await page.evaluate(async name=>{
      const completedAt=Date.UTC(2026,11,3,13,54);
      let subject='timss8science',partialExample;
      if(name==='colored') {
        for(const path of QabasDiagnostics.subjects) {
          const bank=assessmentScopedPool({path,semester:0},'simulation');
          for(const q of bank) {
            const parts=assessmentCompound(q)?.parts;
            for(const [index,part] of (parts||[]).entries()) {
              const value=Array(parts.length).fill('');
              value[index]=part.answerRule?math4Key(part.answerRule):assessmentPartAnswer(part);
              if(diagItem(q,value,0)?.status==='partial') {partialExample={q,value};break;}
            }
            if(!partialExample&&q.partialCredit&&q.options) {
              const index=q.options.findIndex((_,i)=>diagItem(q,i,0)?.status==='partial');
              if(index>=0) partialExample={q,value:index};
            }
            if(partialExample){subject=path;break;}
          }
          if(partialExample) break;
        }
        if(!partialExample)throw Error('The report fixture needs a real partially gradable question');
      }
      const pool=assessmentScopedPool({path:subject,semester:0},'simulation');
      const choice=pool.filter(q=>q.options?.length===4&&!q.answerRule);
      const source=document.createElement('article');
      let title='نماذج المؤشرات الرقمية';
      if(name==='metrics') {
        const times=[2,9,59,60,64,635,3599,3600,3903].map(seconds=>
          ({label:'الزمن المستغرق',value:QabasPrint.duration(seconds*1000),ltr:true,icon:'duration'}));
        source.innerHTML=QabasPrint.metrics([...times,{label:'الزمن المستغرق',value:QabasPrint.duration(null)}],'timing')+
          [0,1,5,10,25,50,60,75,80,99,100].map(value=>QabasPrint.ring(value)).join('');
        source.style.cssText='position:absolute;left:-250vw;top:0;display:flex;gap:8px;flex-wrap:wrap;width:80vw';
        document.body.append(source);
        for(const ring of source.querySelectorAll('.qreport-ring')){
          const a=ring.getBoundingClientRect(),b=ring.querySelector('bdi').getBoundingClientRect();
          if(Math.abs(a.x+a.width/2-b.x-b.width/2)>1||Math.abs(a.y+a.height/2-b.y-b.height/2)>1)
            throw Error('Uncentered percentage '+ring.innerText);
        }
        source.remove();
      } else {
        const groups=Map.groupBy(choice,QabasMastery.skill);
        const skill=[...groups.values()].find(rows=>rows.length>=5).slice(0,5);
        const visuals=choice.filter(q=>q.sourceGraph||q.diagram||q.table||q.mathVisual);
        const questions=name==='colored'?[choice[0],choice[1],partialExample.q,choice.find(q=>QabasMastery.skill(q)!==QabasMastery.skill(choice[0]))]:
          name==='long'?[...new Set([...visuals.slice(0,5),...choice.slice(0,18)])]:skill;
        const answers=name==='colored'?[questions[0].answer,(questions[1].answer+1)%4,partialExample.value,undefined]:
          questions.map((q,i)=>name==='zero'?(q.answer+1)%4:i%5===4?undefined:i%5<3?q.answer:(q.answer+1)%4);
        const state={id:subject,completedAt,startedAt:name==='zero'?undefined:completedAt-(name==='long'?3903000:64000),
          semester:0,kind:'skills',mode:'simulation',questions,answers};
        const brief=buildResultReport(state);
        source.innerHTML=diagBlocks(brief).join('');
        if(brief.variant!=='مختصر'||source.querySelector('.qd-question')) throw Error('Detailed questions should stay hidden in the brief report');
        const result=buildResultReport(state,'','',{variant:'full'});
        source.innerHTML=diagBlocks(result).join('');
        title=result.title;
        if(name==='zero'&&(result.diagnostic.overall.percent!==0||!source.textContent.includes('غير متاح')))throw Error('Zero case');
        if(name==='mixed'&&(!source.querySelector('.qreport-selected')||!source.querySelector('.qd-question.empty')))throw Error('Mixed case');
        if(name==='long'&&!source.querySelector('.qd-qbody :is(img,svg,table)'))throw Error('Missing report visual');
        if(name==='colored') {
          const overview=result.diagnostic.overall;
          if(!['correct','wrong','partial','empty'].every(key=>overview[key]===1)) throw Error('Mixed grading fixture');
          const table=source.querySelector('.qreport-skills');
          const wrapper=document.createElement('section');
          wrapper.id='reportTablePreview';wrapper.className='learning-box';wrapper.dir='rtl';
          wrapper.style.cssText='display:block;max-width:65rem;margin:1rem auto;padding:1rem';
          wrapper.append(table.parentElement.cloneNode(true));
          document.body.append(wrapper);
          window.qabasColorSample=async()=>{
            const sheet=await readyResultSheet(result);
            const styles=[...document.head.querySelectorAll('style,link[rel=stylesheet]')].map(node=>{
              if(node.localName==='style') return node.outerHTML;
              return '<link rel="stylesheet" href="'+node.href+'">';
            }).join('');
            const documentStyle=document.documentElement.getAttribute('style')||'';
            const markup='<!doctype html><html lang="ar" dir="rtl" style="'+documentStyle+'"><head><meta charset="utf-8">'+
              '<base href="'+location.href.split('#')[0]+'">'+styles+'</head><body class="print-result-report">'+sheet.outerHTML+'</body></html>';
            sheet.remove();
            return markup;
          };
        }
      }
      const file=await QabasReportPdf.documentPdf(source,{title,subject:subjectTitle(subject)});
      return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onerror=()=>reject(reader.error);
        reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(file);
      });
    },name);
    fs.writeFileSync(path.join(output,name+'.pdf'),Buffer.from(data,'base64'));
    if(name==='colored'){
      const cases=await page.locator('#reportTablePreview table').evaluate(table=>{
        const colors=element=>[getComputedStyle(element).color,getComputedStyle(element).backgroundColor];
        return ['info','correct','wrong','partial','empty'].map(tone=>{
          const cells=[...table.querySelectorAll('[data-report-tone='+tone+']')];
          return {tone,types:[...new Set(cells.map(cell=>cell.tagName))],styles:[...new Set(cells.map(cell=>JSON.stringify(colors(cell))))]};
        });
      });
      assert(cases.every(item=>item.types.includes('TH')&&item.types.includes('TD')&&item.styles.length===1));
      assert.equal(new Set(cases.map(item=>item.styles[0])).size,5);
      await page.locator('#reportTablePreview').screenshot({path:path.join(output,'skills-table-screen.png')});
      const printMarkup=await page.evaluate(async()=>{
        document.getElementById('reportTablePreview').remove();
        const markup=await window.qabasColorSample();
        delete window.qabasColorSample;
        return markup;
      });
      const printPage=await page.context().newPage();
      try {
        await printPage.setContent(printMarkup);
        await printPage.emulateMedia({media:'print'});
        const printTable=printPage.locator('#resultPrintSheet .qreport-skills').first();
        assert(await printTable.isVisible());
        await printPage.evaluate(()=>document.fonts.ready);
        const headerLines=await printTable.locator('thead th:nth-child(n+2):nth-child(-n+5)').evaluateAll(cells=>cells.map(cell=>{
          const text=document.createRange();
          text.selectNodeContents(cell);
          return new Set([...text.getClientRects()].map(rect=>rect.y)).size;
        }));
        assert.deepEqual(headerLines,[1,1,1,1]);
        await printPage.pdf({path:path.join(output,'colored-browser-print.pdf'),preferCSSPageSize:true,printBackground:false});
      } finally {await printPage.close();}
    }
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
