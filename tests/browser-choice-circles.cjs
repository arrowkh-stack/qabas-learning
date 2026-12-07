const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml',
  '.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const out=process.env.QABAS_CHOICES_OUT;

async function checkGeometry(locator){
  const circles=await locator.evaluateAll(nodes=>nodes.filter(node=>node.getBoundingClientRect().width>0).map(node=>{
    const circle=node.getBoundingClientRect(),glyph=node.firstElementChild.getBoundingClientRect();
    const range=document.createRange();range.selectNodeContents(node.firstElementChild);
    const ink=range.getBoundingClientRect();
    const style=getComputedStyle(node),value=node.nextElementSibling.getBoundingClientRect();
    return {square:Math.abs(circle.width-circle.height)<.1,font:style.fontSize,size:circle.width,
      centered:style.textIndent==='0px'&&Math.abs(ink.left+ink.right-circle.left-circle.right)<1&&Math.abs(glyph.top+glyph.bottom-circle.top-circle.bottom)<1,
      distinct:value.right<=circle.left+1,flex:['flex','inline-flex'].includes(style.display)&&style.flexShrink==='0'&&style.justifyContent==='center'&&style.alignItems==='center',
      text:node.textContent};
  }));
  assert(circles.length);
  assert(circles.every(x=>x.square&&x.centered&&x.distinct&&x.flex&&/^[أ-يـ]+$/u.test(x.text)),JSON.stringify(circles));
  assert.equal(new Set(circles.map(circle=>circle.font+'/'+circle.size)).size,1);
  return circles.length;
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  if(out) fs.mkdirSync(out,{recursive:true});
  try{
    for(const [width,theme] of [[360,'dark'],[768,'light'],[1366,'light']]){
      const ctx=await browser.newContext({viewport:{width,height:950},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true});
      await ctx.addInitScript(theme=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'teacher'}));
        localStorage.setItem('qabas-appearance',theme);
      },theme);
      const page=await ctx.newPage();
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.goto(base+'#grade4-math-bank');
      const expected=await page.evaluate(()=>{
        const path='timss4math',bank=assessmentScopedPool(assessmentReadScope(0,'',path));
        const single=bank.find(q=>q.options?.length===4&&!assessmentCompound(q)&&!q.optionMedia&&assessmentCanGrade(q));
        const multi=bank.find(q=>q.selection?.length===12 && q.answerRule.slice(1).map(math4Normalize).includes(math4Normalize(q.selection[11])));
        const partQuestion=[...bank,...qbCatalog('timss4math')].find(q=>assessmentCompound(q)?.parts.some(part=>part.multiple));
        if(!single||!multi||!partQuestion) throw Error('Missing audited fixtures '+Boolean(single)+','+Boolean(multi)+','+Boolean(partQuestion));
        const labels=['أ','ب','ج','د','هـ','و','ز','ح','ط','ي','ك','ل'];
        const entries=(options,keys)=>options.flatMap((value,i)=>keys.includes(math4Normalize(value))?[[labels[i],value]]:[]);
        const part=assessmentCompound(partQuestion).parts.find(part=>part.multiple);
        window.choiceFixtures={path,single,multi,partQuestion};
        return {single:entries(single.options,[math4Normalize(single.options[single.answer])]),
          multi:entries(multi.selection,multi.answerRule.slice(1).map(math4Normalize)),
          part:entries(part.options,part.answerRule.slice(1).map(math4Normalize)),id:multi.id,chapter:multi.chapterId,lesson:multi.lessonId};
      });
      await page.locator('[data-bank-chapter="'+expected.chapter+'"]').click();
      await page.locator('[data-bank-lesson="'+expected.lesson+'"]').click();
      const bankQuestion=page.locator('[data-bank-question="'+expected.id+'"]');
      await bankQuestion.locator(':scope > summary').click();
      const solution=bankQuestion.locator('[data-bank-solution]');
      await solution.locator('summary').click();
      await checkGeometry(bankQuestion.locator('.qb-choice-letter'));
      assert.deepEqual(await solution.locator('.qb-choice-glyph').allTextContents(),expected.multi.map(([label])=>label));
      await page.evaluate(()=>{
        const {path,single,multi,partQuestion}=window.choiceFixtures;
        renderWorksheet(path,0,[single,multi,partQuestion]);
      });
      await page.locator('.worksheet-key summary').click();
      await page.evaluate(()=>document.fonts.ready);
      const key=page.locator('.worksheet-key');
      const models=key.locator('.qprint-model');
      const actual=await models.evaluateAll(nodes=>nodes.map(node=>
        [...node.querySelectorAll('.qb-choice-reference')].map(ref=>[ref.querySelector('.qb-choice-glyph').textContent,ref.querySelector('.qb-choice-value').textContent.trim()])));
      assert.deepEqual(actual[0],expected.single);
      assert.deepEqual(actual[1],expected.multi);
      assert(actual.some(values=>JSON.stringify(values)===JSON.stringify(expected.part)));
      assert(expected.multi.some(([letter])=>letter==='ل'));
      const all=await checkGeometry(key.locator('.qb-choice-letter'));
      if(out) await models.nth(1).screenshot({path:path.join(out,'answer-key-'+width+'-'+theme+'.png')});
      if(width===360){
        const multi=key.locator('.qprint-model .qb-choice-references').first();
        await multi.evaluate(node=>node.style.maxInlineSize='120px');
        const distinctRows=await multi.locator('.qb-choice-reference').evaluateAll(nodes=>new Set(nodes.map(node=>Math.round(node.offsetTop))).size);
        assert(distinctRows>1);
        await multi.evaluate(node=>node.style.removeProperty('max-inline-size'));
      }
      await page.evaluate(()=>{
        const {path,single,multi,partQuestion}=window.choiceFixtures;
        renderWorksheet(path,0,null,{document:'practice',path,paperQuestions:[single,multi,partQuestion]});
        document.querySelector('.worksheet-key').open=true;
      });
      assert.equal(await page.locator('article.worksheet').getAttribute('data-document'),'practice');
      await checkGeometry(key.locator('.qb-choice-letter'));
      if(width===1366){
        await page.evaluate(()=>openWorksheetDocument('download',true));
        const dialog=page.locator('.qdoc-dialog[open]');
        await dialog.locator('[data-qdoc-preview]').click();
        const save=dialog.locator('[data-preview-save]:visible');
        await save.waitFor({timeout:25000});
        const [download]=await Promise.all([page.waitForEvent('download'),save.click()]);
        assert.equal(await download.failure(),null);
        if(out) await download.saveAs(path.join(out,'answer-key-vector.pdf'));
        await dialog.locator('[data-qdoc-cancel]').click();
        await page.evaluate(async()=>{
          const source=document.querySelector('.worksheet-key');
          const options={title:'نموذج إجابة ورقة العمل',subject:'رياضيات الصف الرابع',variant:'نسخة المعلم'};
          await QabasPrint.ready(QabasPrint.prepare(source,options));
        });
        await page.emulateMedia({media:'print'});
        await checkGeometry(page.locator('.qprint-generic .qb-choice-letter'));
        const native=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
        assert(native.toString('ascii',0,4)==='%PDF');
        if(out) fs.writeFileSync(path.join(out,'answer-key-print.pdf'),native);
        await page.emulateMedia({media:'screen'});
        await page.evaluate(()=>QabasPrint.clear());
      }
      await page.evaluate(()=>{
        const {path,single,multi}=window.choiceFixtures,scope=assessmentReadScope(0,'',path);
        renderActivity('simulation',path,0,'filtered',false,scope);
        startChallenge(path,'simulation',0,'filtered',scope);
        Object.assign(challengeState,{questions:[multi,single],answers:[],i:0,finished:false});
        drawChallenge();
      });
      const quiz=page.locator('#challengeBody');
      await checkGeometry(quiz.locator('.qb-choice-letter'));
      assert.equal(await quiz.locator('.qb-choice-glyph').last().textContent(),'ل');
      await page.evaluate(async()=>{
        const {multi}=window.choiceFixtures;
        const selected=multi.answerRule.slice(1).map(key=>multi.selection.find(value=>math4Normalize(value)===math4Normalize(key))).filter(Boolean);
        const report=document.createElement('section');
        report.id='choice-report-test';
        report.innerHTML='<div class="qreport-answer"><p class="qprint-state-line correct"><b>الإجابة الصحيحة:</b> '+qabasAnswerKey(multi)+'</p><p><b>إجابة الطالب:</b> '+qabasReportedChoice(multi,selected,'إجابة الطالب')+'</p></div>';
        document.querySelector('#challengeBody').append(report);
      });
      await checkGeometry(page.locator('#choice-report-test .qb-choice-letter'));
      assert.deepEqual(await page.locator('#choice-report-test p').last().locator('.qb-choice-glyph').allTextContents(),expected.multi.map(([label])=>label));
      assert.deepEqual(errors,[]);
      console.log(width+' '+theme+': '+all+' choice circles, paper and practice keys, online quiz and reports passed');
      await ctx.close();
    }
  } finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
