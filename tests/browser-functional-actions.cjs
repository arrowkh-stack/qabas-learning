const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',json:'application/json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[path.extname(file).slice(1)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const capture=process.env.QABAS_ACTION_OUT;
async function appearance(control,kind,icon){
  await control.locator('svg[data-icon-action="'+icon+'"]').waitFor();
  const actual=await control.evaluate(button=>{
    const {width,height,x}=button.getBoundingClientRect();
    return {kind:button.dataset.qabasAction,width,height,x,view:innerWidth,icons:button.querySelectorAll(':scope > .qabas-action-icon').length,
      bg:getComputedStyle(button).backgroundColor};
  });
  assert.equal(actual.kind,kind);
  assert.equal(actual.icons,1);
  assert(actual.height>=44&&actual.width>=44&&actual.x>=-1&&actual.x+actual.width<=actual.view+1,JSON.stringify(actual));
  return actual.bg;
}

async function run(){
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   let browser;
   const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
   try{
      browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
      if(capture)fs.mkdirSync(capture,{recursive:true});
      for(const [width,height,theme] of [[390,844],[820,1024],[1366,900]].flatMap(([w,h])=>['light','dark'].map(t=>[w,h,t]))){
        const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block',reducedMotion:'reduce'});
        await context.addInitScript(theme=>{
          localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
          localStorage.setItem('qabas-appearance',theme);
        },theme);
        const page=await context.newPage();
        await page.goto(base+'#grade4-math-bank');
        const timed=width!==820;
        await page.evaluate(timed=>{
          const scope=assessmentReadScope(1,'','timss4math'),kind=timed?'full':'filtered';
          renderActivity('simulation','timss4math',1,kind,false,scope);
          startChallenge('timss4math','simulation',1,kind,scope);
          const q=assessmentScopedPool(scope,'simulation').find(item=>item.id==='school-1');
          if(q){
            Object.assign(challengeState,{questions:[q, ...challengeState.questions.filter(item=>item.id!==q.id)],i:0,answers:[]});
            drawChallenge();
          }
        },timed);
        const body=page.locator('#challengeBody');
        const confirm=body.getByRole('button',{name:'تأكيد الإجابة',exact:true});
        const disabled=await appearance(confirm,'positive','check');
        assert(await confirm.isDisabled());
        const choice=body.locator('.qb-choice-card').first();
        assert.equal(await choice.getAttribute('data-qabas-action'),null);
        await choice.click();
        assert(await confirm.isEnabled());
        const green=await appearance(confirm,'positive','check');
        assert.notEqual(green,disabled);
        const gold=await appearance(body.getByRole('button',{name:'تخطَّ السؤال',exact:true}),'guidance','skip');
        const submit=body.getByRole('button',{name:'تسليم الاختبار',exact:true});
        const blue=await appearance(submit,'document','submit');
        const gray=await appearance(body.locator('.challenge-session-options summary'),'neutral','more');
        const cancel=body.getByRole('button',{name:'إلغاء الاختبار',exact:true});
        const red=await appearance(cancel,'danger','cancel');
        assert.equal(new Set([green,gold,blue,gray,red]).size,5);
        assert.equal(await page.evaluate(()=>challengeState.limit>0),timed);
        if(capture)await body.locator('.challenge-footer').screenshot({path:path.join(capture,'exam-'+width+'-'+theme+'.png')});
        const menu=body.locator('.challenge-session-options summary');
        await menu.click();
        const restart=body.getByRole('button',{name:'ابدأ من جديد',exact:true});
        await appearance(restart,'danger','restart');
        await restart.click();
        const restartDialog=page.locator('dialog.exam-cancel-dialog[open]');
        await appearance(restartDialog.getByRole('button',{name:'نعم، ابدأ من جديد'}),'danger','restart');
        await restartDialog.getByRole('button',{name:'متابعة الاختبار'}).click();
        await menu.click();
        await body.getByRole('button',{name:'تخطَّ السؤال',exact:true}).click();
        const skipDialog=page.locator('dialog.qabas-action-dialog[open]');
        await appearance(skipDialog.getByRole('button',{name:'تخطّي السؤال',exact:true}),'danger','skip');
        await skipDialog.getByRole('button',{name:'العودة إلى السؤال',exact:true}).click();
        await submit.click();
        const final=page.locator('dialog.exam-finish-dialog[open]');
        await appearance(final.getByRole('button',{name:'تسليم الاختبار',exact:true}),'document','submit');
        await final.getByRole('button',{name:'العودة إلى الأسئلة'}).click();
        await cancel.click();
        const discard=page.locator('dialog.exam-cancel-dialog[open]');
        await appearance(discard.getByRole('button',{name:'نعم، إلغاء الاختبار'}),'danger','cancel');
        if(capture)await discard.screenshot({path:path.join(capture,'cancel-'+width+'-'+theme+'.png')});
        await discard.getByRole('button',{name:'متابعة الاختبار'}).click();
        assert.equal(await page.evaluate(()=>challengeState.answers.filter(value=>value!==undefined).length),1);
        await context.close();
        console.log(width+' '+theme+': timed='+timed+', icons, palette, cross-device targets and safe dismissal');
      }
   }finally{await browser?.close();server.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
