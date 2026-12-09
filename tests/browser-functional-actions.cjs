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
async function checkExamRow(body){
  assert.equal(await body.getByText('إجراءات الجلسة',{exact:true}).count(),0);
  const layout=await body.locator('.challenge-footer').evaluate(row=>{
    const buttons=Array.from(row.children,button=>{
      const {x,y,width,height}=button.getBoundingClientRect();
      return {label:button.textContent.trim(),x,y,width,height};
    });
    const cancel=row.parentElement.querySelector('.exam-cancel-row');
    return {buttons,cancelBelow:cancel.getBoundingClientRect().top>=row.getBoundingClientRect().bottom,
      divider:parseFloat(getComputedStyle(cancel).borderBlockStartWidth)};
  });
  assert.deepEqual(layout.buttons.map(button=>button.label),['تأكيد الإجابة','تخطَّ السؤال','تسليم الاختبار','ابدأ من جديد']);
  assert(layout.cancelBelow&&layout.divider>0);
  for(const [index,button] of layout.buttons.entries()){
    assert(button.height>=44&&button.width>=44);
    assert(Math.abs(button.height-layout.buttons[0].height)<1);
    if(index){
      const previous=layout.buttons[index-1];
      assert(button.y>previous.y||button.x<previous.x);
    }
  }
}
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

async function roleClose(page,width,theme){
  const trigger=page.locator('.role-switch [data-role-choose]:visible');
  const dialog=page.locator('dialog.role-dialog[open]');
  for(let i=0;i<2;i++){
    await trigger.click();
    await dialog.getByRole('heading',{name:'ما دورك في تحقيق طموح البحرين؟'}).waitFor();
    const button=dialog.getByRole('button',{name:'إغلاق',exact:true});
    await appearance(button,'neutral','close');
    assert.equal(await button.getAttribute('aria-label'),'إغلاق');
    assert.equal(await button.textContent(),'');
    assert.equal(await button.locator('svg').count(),1);
    const geometry=await button.evaluate(node=>{
      const rect=node.getBoundingClientRect(), header=node.parentElement.getBoundingClientRect();
      return {width:rect.width,height:rect.height,left:rect.left-header.left,top:rect.top-header.top};
    });
    assert.deepEqual(geometry,{width:44,height:44,left:0,top:0});
    if(capture&&i===0)await dialog.screenshot({path:path.join(capture,'role-close-'+width+'-'+theme+'.png')});
    if(i===0)await button.click();
    else await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert(await trigger.evaluate(node=>node===document.activeElement));
  }
}

async function duplicateIcons(page){
  await page.evaluate(()=>{
    const fixture=document.createElement('div');
    fixture.id='qa-reused-actions';
    fixture.innerHTML=[
      '<button class="btn" aria-label="إغلاق">×</button>',
      '<button class="btn"><span aria-hidden="true">←</span>رجوع</button>',
      '<button class="btn">✓ تأكيد الإجابة</button>',
      '<button class="btn" data-action-kind="cancel"><span>'+QabasIcons.action('cancel')+'</span>إلغاء</button>',
      '<button class="btn">تنزيل ↓</button>',
      '<button class="btn" data-action-kind="check" data-wording>هل ٣ × ٢ = ٦؟</button>',
    ].join('');
    document.body.append(fixture);
    QabasActions.decorate(fixture);
    QabasActions.decorate(fixture);
    const download=fixture.children[4];
    download.insertAdjacentHTML('beforeend','<span>'+QabasIcons.action('download')+'</span>');
  });
  const fixture=page.locator('#qa-reused-actions');
  await page.waitForFunction(()=>document.querySelectorAll('#qa-reused-actions button:nth-child(5) svg').length===1);
  const states=await fixture.locator('button').evaluateAll(buttons=>buttons.map(button=>({
    label:button.textContent.trim(),icons:[...button.querySelectorAll('svg')].map(icon=>icon.dataset.iconAction),
    managed:button.querySelectorAll('svg[data-managed-action]').length
  })));
  assert.deepEqual(states,[
    {label:'',icons:['close'],managed:1},
    {label:'رجوع',icons:['back'],managed:1},
    {label:'تأكيد الإجابة',icons:['check'],managed:1},
    {label:'إلغاء',icons:['cancel'],managed:0},
    {label:'تنزيل',icons:['download'],managed:0},
    {label:'هل ٣ × ٢ = ٦؟',icons:['check'],managed:1}
  ]);
  await fixture.evaluate(node=>node.remove());
}

async function run(){
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   let browser;
   const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
   try{
      browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
      if(capture)fs.mkdirSync(capture,{recursive:true});
      for(const [width,height,theme] of [[320,700],[390,844],[820,1024],[1366,900]].flatMap(([w,h])=>['light','dark'].map(t=>[w,h,t]))){
        const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block',reducedMotion:'reduce'});
        await context.addInitScript(theme=>{
          localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
          localStorage.setItem('qabas-appearance',theme);
        },theme);
        const page=await context.newPage();
        const subject=theme==='dark'?'timss8math':'timss4math';
        await page.goto(base+(subject==='timss8math'?'#grade8-math-bank':'#grade4-math-bank'));
        await roleClose(page,width,theme);
        if(width===390)await duplicateIcons(page);
        await page.reload();
        await roleClose(page,width,theme);
        const timed=width!==820;
        await page.evaluate(({timed,subject})=>{
          const scope=assessmentReadScope(1,'',subject),kind=timed?'full':'filtered';
          renderActivity('simulation',subject,1,kind,false,scope);
          startChallenge(subject,'simulation',1,kind,scope);
          const pool=assessmentScopedPool(scope,'simulation');
          const q=pool.find(item=>item.id==='school-1')||pool.find(item=>item.options?.length&&!item.parts&&!item.selection);
          if(q){
            Object.assign(challengeState,{questions:[q, ...challengeState.questions.filter(item=>item.id!==q.id)],i:0,answers:[]});
            drawChallenge();
          }
        },{timed,subject});
        const body=page.locator('#challengeBody');
        await checkExamRow(body);
        await page.evaluate(()=>{challengeState.i=1;drawChallenge();});
        await checkExamRow(body);
        await body.getByRole('button',{name:'السؤال السابق',exact:true}).click();
        assert.equal(await page.evaluate(()=>challengeState.i),0);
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
        const cancel=body.getByRole('button',{name:'إلغاء الاختبار',exact:true});
        const red=await appearance(cancel,'danger','cancel');
        assert.equal(new Set([green,gold,blue,red]).size,4);
        assert.equal(await page.evaluate(()=>challengeState.limit>0),timed);
        if(capture)await body.locator('.challenge-footer').screenshot({path:path.join(capture,'exam-'+width+'-'+theme+'.png')});
        const restart=body.locator('.challenge-footer').getByRole('button',{name:'ابدأ من جديد',exact:true});
        await appearance(restart,'danger','restart');
        await restart.click();
        const restartDialog=page.locator('dialog.exam-cancel-dialog[open]');
        await appearance(restartDialog.getByRole('button',{name:'نعم، ابدأ من جديد'}),'danger','restart');
        await restartDialog.getByRole('button',{name:'متابعة الاختبار'}).click();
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
        await page.evaluate(subject=>{
          startChallenge(subject,'simulation',1,'diagnostic');
        },subject);
        await checkExamRow(body);
        await page.evaluate(subject=>startChallenge(subject,'practice',1,'short'),subject);
        assert.equal(await body.getByText('إجراءات الجلسة',{exact:true}).count(),0);
        await appearance(body.locator('.challenge-footer').getByRole('button',{name:'ابدأ من جديد',exact:true}),'danger','restart');
        await context.close();
        console.log(width+' '+theme+' '+subject+': timed='+timed+', RTL order, diagnostic and practice restart, and safe dismissal');
      }
   }finally{await browser?.close();server.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
