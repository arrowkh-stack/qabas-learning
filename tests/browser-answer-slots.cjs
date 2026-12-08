const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const out=process.env.QABAS_SLOTS_OUT;
const route='timss4math';
const ids=['timss4math-approved-key-30','timss4math-approved-key-32','timss4math-source-memo1-multiply-6',
  'm4-11-4','timss4math-source-memo1-add-16','timss4math-source-ch1-9','timss4math-source-memo2-5','timss4math-reviewed-04-39-13'];
const widths=[['4'],['2'],['1','1','1'],['1'],['2','2'],['1','1'],['2','2'],['2']];
const arithmeticCases=[
  ['\u2066١٢ + ٣٤ = □\u2069',['١٢','+','٣٤','=','slot']],
  ['□ − ٨٧ = ٢٣',['slot','−','٨٧','=','٢٣']],
  ['٤ × □ = ٢٨',['٤','×','slot','=','٢٨']],
  ['\u2067٦٤ ÷ ١٦ = □\u2069',['٦٤','÷','١٦','=','slot']],
  ['\u202e٦٤ ÷ □ = ١٦\u202c',['٦٤','÷','slot','=','١٦']],
  ['\u202d٦٤ ÷ □ = ١٦\u202c',['٦٤','÷','slot','=','١٦'],'ltr'],
  ['\u2066x + ١٢ = □\u2069',['x','+','١٢','=','slot'],'ltr'],
  ['\u2066١٧ − □ = ١٢\u2069',['١٧','−','slot','=','١٢'],'ltr',{mathDirection:'ltr'}]
];

async function measure(locator){
  const measured=await locator.evaluateAll(nodes=>nodes.map(el=>{
    const rect=el.getBoundingClientRect();
    const c=getComputedStyle(el);
    const math=el.closest('.qview-inline-math');
    return {width:rect.width,height:rect.height,em:parseFloat(c.fontSize),border:parseFloat(c.borderTopWidth),
      math:math?.getBoundingClientRect().height||0,display:c.display};
  }));
  assert(measured.length);
  for(const slot of measured){
    assert(slot.width>14&&slot.height>11&&slot.height<=slot.em*1.35&&slot.border>0&&slot.display==='inline-block',
      JSON.stringify(slot));
    assert(!slot.math||slot.math<slot.em*4,JSON.stringify(slot));
  }
  return measured;
}
async function expandedOrder(locator,terms){
  const result=await locator.evaluate((node,terms)=>{
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT), text=[];
    for(let part=walker.nextNode();part;part=walker.nextNode())text.push(part);
    let offset=0;
    const joined=text.map(part=>part.data).join('');
    return terms.map(term=>{
      if(term==='slot'){
        const box=node.querySelector('.qview-answer-slot').getBoundingClientRect();
        return [box.left,box.right,(box.top+box.bottom)/2];
      }
      const at=joined.indexOf(term,offset);
      if(at<0)throw Error('Missing term '+term);
      offset=at+term.length;
      let consumed=0;
      const part=text.find(entry=>{
        if(at<consumed+entry.length)return true;
        consumed+=entry.length;
        return false;
      });
      const range=document.createRange();
      range.setStart(part,at-consumed);
      range.setEnd(part,at-consumed+term.length);
      const box=range.getBoundingClientRect();
      return [box.left,box.right,(box.top+box.bottom)/2];
    });
  },terms);
  assert(result.every(([left,right])=>right>left));
  assert(result.slice(1).every(([left,,top],index)=>
    top>result[index][2]+10 || (top>=result[index][2]-10 && left>=result[index][1]-.5)),
    JSON.stringify({terms,result}));
}
async function checkPlaceValue(page,base,width){
  for(const [skill,terms,table] of [
    ['1-1',['٤٠٠٠٠٠','٧٠٠٠','٢٠٠','٦٠','٣'],'٤٠٧٢٦٣'],
    ['1-2',['٣٠٠٠٠٠٠','٤٠٠٠٠','٢٠٠٠','١٠٠','٦'],'٣٠٤٢١٠٦'],
  ]){
    await page.goto(base+'#qb-lessons-timss4math~learn='+skill+'&phase=learn');
    const step=page.locator('[data-qlm="step"]');
    await step.click();
    await step.click();
    await step.click();
    const card=page.locator('.qlm-stage .qview-expanded-card');
    const math=card.locator('bdi');
    assert.equal(await math.getAttribute('dir'),'ltr');
    await expandedOrder(math,terms);
    const diagram=page.locator('.qlm-stage svg[role=img]');
    assert.equal(await diagram.getAttribute('aria-label'),'جدول المنازل للعدد '+table);
    const printedDigits=(await diagram.locator('text').allTextContents()).filter(text=>/^\p{Nd}$/u.test(text));
    assert.equal(printedDigits.join(''),table);
    await page.getByText('عرض ملخص الدرس',{exact:true}).click();
    await expandedOrder(page.locator('.qlm-reader .qview-expanded-math'),terms);
    if(out)await card.screenshot({path:path.join(out,'place-'+skill+'-'+width+'.png'),
      style:'.qabas-float-action {visibility:hidden}'});
    if(width===1366){
      await page.evaluate(async skill=>{
        const data=await (await fetch('lesson-summaries/timss4math/'+skill+'.json')).json();
        await QabasPrint.ready(QabasPrint.prepare(QabasLearnMaster.summary(data,4),{title:data.title,subject:'الرياضيات'}));
      },skill);
      await page.emulateMedia({media:'print'});
      await expandedOrder(page.locator('.qprint-generic .qview-expanded-math'),terms);
      if(out)await page.pdf({path:path.join(out,'place-'+skill+'-print.pdf'),preferCSSPageSize:true,printBackground:true});
      await page.emulateMedia({media:'screen'});
      await page.evaluate(()=>QabasPrint.clear());
    }
  }
  await page.goto(base+'#grade4-math-bank-s1~chapter=1&lesson=1-1');
  const question=page.locator('[data-bank-question="timss4math-source-ch1-12"]');
  await question.locator(':scope > summary').click();
  await expandedOrder(question.locator('.qview-expanded-math').first(),['٢٠٠٠','slot','٣٠','٩','٢٧٣٩']);
}
async function main(){
  if(out) fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  try {
    for(const [width,theme] of [[320,'dark'],[768,'light'],[1366,'light']]){
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme,serviceWorkers:'block',
        reducedMotion:'reduce',acceptDownloads:true});
      await context.addInitScript(theme=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'teacher'}));
        localStorage.setItem('qabas-appearance',theme);
      },theme);
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await checkPlaceValue(page,base,width);
      await page.goto(base+'#grade4-math-bank');
      const bank=await page.evaluate(({route,ids})=>{
        const found=ids.map(id=>qbQuestion(route,id));
        if(found.some(q=>!q)) throw Error('Missing canonical source item');
        window.checkedSlotQuestions=found;
        return {chapter:found[0].chapterId,lesson:found[0].lessonId,id:found[0].id};
      },{route,ids});
      if(bank.chapter&&bank.lesson){
        await page.locator('[data-bank-chapter="'+bank.chapter+'"]').click();
        await page.locator('[data-bank-lesson="'+bank.lesson+'"]').click();
        const question=page.locator('[data-bank-question="'+bank.id+'"]');
        await question.locator(':scope > summary').click();
        assert.equal(await question.locator('summary .qview-answer-slot').count(),1);
      }
      await page.evaluate(route=>renderWorksheet(route,0,window.checkedSlotQuestions),route);
      await page.evaluate(()=>document.fonts.ready);
      const questions=page.locator('.worksheet-page .worksheet-question');
      for(const [i,question] of (await questions.all()).entries()){
        const slots=question.locator('.qview-answer-slot');
        if(widths[i]) assert.deepEqual(await slots.evaluateAll(nodes=>nodes.map(node=>node.dataset.answerWidth)),widths[i],ids[i]);
        assert.equal(await question.locator('[data-answer-lines]').count(),0,ids[i]);
        assert.doesNotMatch(await question.textContent(),/[□▢☐]/u,ids[i]);
        await measure(slots);
      }
      const first=questions.first(), block=first.locator('.qview-math-standalone');
      assert.equal(await block.count(),1);
      const direction=await page.evaluate(()=>{
        const q=document.querySelector('.worksheet-page .worksheet-question');
        const math=q.querySelector('.qview-inline-math');
        function word(node,value){
          const range=document.createRange(),index=node.textContent.indexOf(value);
          range.setStart(node,index);range.setEnd(node,index+value.length);
          return range.getBoundingClientRect();
        }
        const before=math.firstChild, minuend=word(before,'٤٨٠٩'), subtrahend=word(before,'٥٣٢');
        const blank=math.querySelector('.qview-answer-slot').getBoundingClientRect();
        const mask=document.querySelector('.worksheet-page .qview-packed-number');
        const start=word(mask.firstChild,'٥٦'), end=word(mask.lastChild,'٨');
        return {rtl:minuend.left>subtrahend.right&&subtrahend.left>blank.right,
          packed:start.right<end.left,sameLine:Math.abs((minuend.top+minuend.bottom)-(blank.top+blank.bottom))<minuend.height};
      });
      assert.deepEqual(direction,{rtl:true,packed:true,sameLine:true});
      const ordered=await page.evaluate(cases=>{
        const panel=document.createElement('section');
        panel.id='arithmetic-visual-check';
        panel.dir='rtl';
        panel.style.cssText='padding:12px;font-size:24px;line-height:1.6';
        document.body.append(panel);
        return cases.map(([expression,terms,direction='rtl',question={}])=>{
          const row=document.createElement('div');
          row.innerHTML=QabasQuestionView.embeddedText('أكمل. '+expression,question);
          panel.append(row);
          const math=row.querySelector('.qview-inline-math');
          const walker=document.createTreeWalker(math,NodeFilter.SHOW_TEXT);
          const nodes=[];
          while(walker.nextNode()) nodes.push(walker.currentNode);
          const rect=(node,start,length)=>{
            const range=new Range();
            range.setStart(node,start);range.setEnd(node,start+length);
            return range.getBoundingClientRect();
          };
          const digits=[];
          const bounds=terms.map(term=>{
            if(term==='slot') return math.querySelector('.qview-answer-slot').getBoundingClientRect();
            const node=nodes.find(node=>node.data.includes(term));
            const start=node.data.indexOf(term);
            if(term.length>1) digits.push(rect(node,start,1).left<rect(node,start+term.length-1,1).left);
            return rect(node,start,term.length);
          });
          return {expression,passed:digits.every(Boolean)&&bounds.slice(1).every((box,index)=>
            direction==='rtl'?bounds[index].left>=box.right-0.5:bounds[index].right<=box.left+0.5)};
        });
      },arithmeticCases);
      assert.deepEqual(ordered.filter(result=>!result.passed),[]);
      if(out) await page.locator('#arithmetic-visual-check').screenshot({path:path.join(out,'arithmetic-'+width+'.png'),style:'.qabas-float-action {visibility:hidden}'});
      await page.locator('#arithmetic-visual-check').evaluate(panel=>panel.remove());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(out) await first.screenshot({path:path.join(out,'screen-'+width+'.png'),style:'.qabas-float-action {visibility:hidden}'});

      if(width===1366){
        const downloads=page.locator('.qdoc-dialog[open]');
        await page.evaluate(()=>openWorksheetDocument('download'));
        await downloads.locator('[data-qdoc-preview]').click();
        const save=downloads.locator('[data-preview-save]:visible');
        await save.waitFor({timeout:25000});
        const [download]=await Promise.all([page.waitForEvent('download'),save.click()]);
        assert.equal(await download.failure(),null);
        if(out) await download.saveAs(path.join(out,'worksheet-vector.pdf'));
        await downloads.locator('[data-qdoc-cancel]').click();
        await page.evaluate(async()=>{
          await QabasPrint.ready(QabasPrint.prepare(document.querySelector('.worksheet-page'),{title:'الاختبار الورقي',subject:'رياضيات الصف الرابع'}));
        });
        await page.emulateMedia({media:'print'});
        const onPaper=await measure(page.locator('.qprint-generic .qview-answer-slot'));
        assert(onPaper[0].width>onPaper[1].width&&onPaper[1].width>=22);
        const pdf=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
        assert(pdf.toString('ascii',0,4)==='%PDF');
        if(out) fs.writeFileSync(path.join(out,'worksheet-print.pdf'),pdf);
        await page.emulateMedia({media:'screen'});
        await page.evaluate(()=>QabasPrint.clear());
      }

      await page.evaluate(route=>{
        const scope=assessmentReadScope(0,'',route);
        renderActivity('simulation',route,0,'filtered',false,scope);
        startChallenge(route,'simulation',0,'filtered',scope);
        Object.assign(challengeState,{questions:window.checkedSlotQuestions,answers:[],i:0,finished:false});
        drawChallenge();
      },route);
      const quiz=page.locator('#challengeBody');
      assert.equal(await quiz.locator('.qview-answer-slot').count(),1);
      await measure(quiz.locator('.qview-answer-slot'));
      const input=quiz.locator('input[type=text]').first();
      assert(await input.isVisible());
      await input.fill('٤٢٧٧');
      assert.equal(await input.inputValue(),'٤٢٧٧');
      assert(await page.evaluate(()=>math4Correct(window.checkedSlotQuestions[0], '٤٢٧٧')));
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+' '+theme+': bank, worksheet and electronic assessment slots passed');
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
