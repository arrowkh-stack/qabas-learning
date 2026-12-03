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
    await context.addInitScript(role=>{
      if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      window.print=()=>{window.printCalls=(window.printCalls||0)+1;};
    },role);
    const page=await context.newPage();
    page.on('dialog',item=>item.accept());
    page.on('pageerror',error=>errors.push(error.stack||error.message));
    return {context,page};
  };
  const go=async(page,route)=>page.goto(base+'index.html#'+route);
  try{
    const {context,page}=await open('student',1366,'light');
    await go(page,'qb-diagnostic-timss4math');
    await page.locator('#qmdPlanner').waitFor();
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
          result:result.skills.map(s=>[s.level[0],s.percent,s.mastery.preliminary]),empty:[empty.status,empty.percent??empty.percentage],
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
      assert.deepEqual(row.result,Array(10).fill(['master',100,true]));
      assert.deepEqual(row.empty,['neutral',null]);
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
      return {scope:outcome.skills.map(row=>[row.id,row.mastery.status]),overall:outcome.overall.empty,
        overlap:outcome.unmeasured.some(row=>outcome.skills.some(skill=>skill.id===row.id))};
    });
    assert.equal(targeted.scope.length,2);
    assert.deepEqual(targeted.scope.map(row=>row[1]).sort(),['neutral','thin']);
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
    await page.locator('.qmaster-card.master').waitFor();
    assert.match(await page.locator('.qmaster-card.master').innerText(),/١٠٠٪/);
    assert.match(await page.locator('.qmaster-card.master').innerText(),/تقييم أولي/);
    assert.match(await page.locator('.qmaster-scope').innerText(),/نتائج هذا التقييم/);
    assert.equal(await page.locator('.qmaster-stats button [data-qabas-art]').count(),6);
    const guide=page.getByRole('button',{name:'معاني تصنيفات نتائج المهارات'});
    await guide.click();
    assert(await page.locator('.qmaster-info-body').isVisible());
    assert.match(await page.locator('.qmaster-info-body').innerText(),/٣ أسئلة مختلفة/);
    await page.keyboard.press('Escape');
    assert.equal(await guide.getAttribute('aria-expanded'),'false');
    assert.match(await page.locator('.qmaster-card.master .qmaster-evidence').innerText(),/أسئلة مجابة[\s\S]*٣/);
    assert(await page.locator('.qmaster-card.master .qmaster-advice').isVisible());
    await page.locator('.qmaster [data-mastery-filter=thin]').click();
    assert.equal(await page.locator('.qmaster-card:visible').count(),0);
    await page.locator('.qmaster [data-mastery-filter=all]').click();
    assert.equal(await page.locator('.qmaster-card:visible').count(),1);
    await page.locator('.result-report').getByRole('button',{name:'تنزيل PDF',exact:true}).click();
    const documentDialog=page.locator('.qdoc-dialog[open]');
    assert.deepEqual(await documentDialog.locator('input').evaluateAll(fields=>fields.map(field=>field.name)),['name','section']);
    assert(await documentDialog.getByText('تُحفظ البيانات على جهازك فقط',{exact:true}).isVisible());
    assert.equal(await documentDialog.getByText('اسم المدرسة',{exact:false}).count(),0);
    await documentDialog.locator('[name=name]').fill('طالب تجريبي');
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
    const downloading=page.waitForEvent('download');
    await documentDialog.locator('[type=submit]').click();
    const pdf=await downloading;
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
    assert.equal(await documentDialog.locator('[name=name]').inputValue(),'طالب تجريبي');
    assert.equal(await documentDialog.locator('[name=section]').inputValue(),'ثامن ٢');
    await documentDialog.locator('[type=submit]').click();
    await page.waitForFunction(()=>window.printCalls===1);
    const printed=await page.locator('#resultPrintSheet').textContent();
    assert(printed.includes('١٠٠٪')&&printed.includes('تقييم أولي'));
    assert.match(printed,/طالب تجريبي/);
    assert.match(printed,/ثامن ٢/);
    assert.doesNotMatch(printed,/اسم المدرسة|المدرسة:/);
    assert.match(await page.locator('#resultPrintSheet .qprint-footer').first().innerText(),/المعهد الديني الجعفري/);
    const printedTiming=await page.locator('#resultPrintSheet .qreport-timing').textContent();
    assert.match(printedTiming,/الزمن المستغرق.*[٠-٩]{2}:[٠-٩]{2}/s);
    assert.doesNotMatch(printedTiming,/البحرين/);
    const reportKey=page.locator('#resultPrintSheet .qreport-legend');
    assert.equal(await reportKey.locator('li.correct').count(),1);
    assert.equal(await reportKey.locator('li.wrong').count(),1);
    assert.equal(await reportKey.locator('li.empty').count(),1);
    assert.deepEqual(await page.locator('#resultPrintSheet .qreport-criteria bdi[dir=ltr]').allTextContents(),['٦٠٪','٨٠٪']);
    assert.equal(await page.locator('#resultPrintSheet .qreport-scale-note [data-qabas-study-name]').textContent(),'TIMSS 2027');
    assert.equal(await page.locator('#resultPrintSheet .qd-block').evaluateAll(blocks=>
      blocks.some(block=>block.firstElementChild?.textContent==='معًا نحو الإتقان'&&!block.querySelector('p'))),false);
    if(process.env.QABAS_MASTERY_OUT)
      await page.pdf({path:path.join(process.env.QABAS_MASTERY_OUT,'diagnostic-native.pdf'),preferCSSPageSize:true,printBackground:true});
    await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
    if(process.env.QABAS_REPORT_SAMPLES) await reportSamples(page,process.env.QABAS_REPORT_SAMPLES);

    const before=await page.evaluate(()=>qbStoredEvidence('timss8science').length);
    await go(page,'simulation-timss8science~term=0&count=5');
    await page.locator('#challengeBody .challenge-counter').waitFor();
    await page.evaluate(()=>{challengeState.answers[0]=challengeState.questions[0].answer;qbSaveDraft(challengeState);});
    await go(page,'qb-map-timss8science');
    await page.locator('[data-mastery-board]').waitFor();
    assert.equal(await page.evaluate(()=>qbStoredEvidence('timss8science').length),before);
    const ready=await page.evaluate(key=>qbMapData('timss8science').find(row=>row.key===key).status,realistic);
    assert.equal(ready,'master');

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
    const familyBoard=tablet.page.locator('[data-mastery-layout="units"]');
    assert.equal(await familyBoard.locator('.qmaster-card').count(),0);
    assert.match(await familyBoard.locator('.qmaster-scope').innerText(),/الإتقان التراكمي/);
    await familyBoard.locator('[data-mastery-filter=master]').click();
    await familyBoard.locator('[data-family-unit]:visible').first().click();
    await tablet.page.locator('.qmaster-card.master').waitFor();
    assert.equal(await tablet.page.locator('.qmaster-card.master').count(),1);
    assert.equal(await tablet.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);

    const phone=await open('teacher',360,'dark');
    await go(phone.page,'qb-map-timss8science');
    await phone.page.locator('.qmaster-card.neutral').first().waitFor();
    assert.equal(await phone.page.locator('.qmaster-card progress').count(),0);
    assert.equal(await phone.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await phone.page.evaluate(()=>navigator.serviceWorker.ready);
    await phone.page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await phone.context.setOffline(true);
    await phone.page.reload();
    await phone.page.locator('.qmaster-card.neutral').first().waitFor();
    const offlinePdf=await phone.page.evaluate(async()=>{
      const section=document.createElement('section');
      section.innerHTML='<p>تقرير المهارات بدون اتصال</p>';
      const file=await QabasReportPdf.documentPdf(section,{title:'تقرير المهارات'});
      return new TextDecoder('iso-8859-1').decode(await file.arrayBuffer()).includes('/FontFile2');
    });
    assert(offlinePdf);

    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    console.log('Four banks, 10×3 allocation, shortage, pause/resume, real grading, statistics filters, printable agreement, cancelled activity, duplicate import, pathway/role separation and offline passed.');
  } finally {await browser.close();}
}
async function reportSamples(page,output) {
  const names=['metrics','zero','mixed','long'];
  for(const name of names) {
    const data=await page.evaluate(async name=>{
      const subject='timss8science', completedAt=Date.UTC(2026,11,3,13,54);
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
        const questions=name==='long'?[...new Set([...visuals.slice(0,5),...choice.slice(0,18)])]:skill;
        const answers=questions.map((q,i)=>name==='zero'?(q.answer+1)%4:i%5===4?undefined:i%5<3?q.answer:(q.answer+1)%4);
        const state={id:subject,completedAt,startedAt:name==='zero'?undefined:completedAt-(name==='long'?3903000:64000),
          semester:0,kind:'skills',mode:'simulation',questions,answers};
        const result=buildResultReport(state);
        source.innerHTML=diagBlocks(result).join('');
        title=result.title;
        if(name==='zero'&&(result.diagnostic.overall.percent!==0||!source.textContent.includes('غير متاح')))throw Error('Zero case');
        if(name==='mixed'&&(!source.querySelector('.qreport-selected')||!source.querySelector('.qd-question.empty')))throw Error('Mixed case');
        if(name==='long'&&!source.querySelector('.qd-qbody :is(img,svg,table)'))throw Error('Missing report visual');
      }
      const file=await QabasReportPdf.documentPdf(source,{title,subject:'العلوم – الصف الثامن'});
      return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onerror=()=>reject(reader.error);
        reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(file);
      });
    },name);
    fs.writeFileSync(path.join(output,name+'.pdf'),Buffer.from(data,'base64'));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
