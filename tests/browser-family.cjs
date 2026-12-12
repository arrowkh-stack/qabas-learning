const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const contexts=[];
  const errors=[];
  const outbound=[];
  async function setup(role,viewport,theme){
    const context=await browser.newContext({viewport,colorScheme:theme,hasTouch:viewport.width<800,acceptDownloads:true});
    contexts.push(context);
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(/^https?:/.test(url)&&!url.startsWith(base)) {
        outbound.push(url);
        return route.abort();
      }
      return route.continue();
    });
    await context.addInitScript(role=>{
      if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      window.print=()=>{window.printCount=(window.printCount||0)+1;};
    },role);
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.stack));
    page.on('dialog',dialog=>dialog.accept());
    return {context,page};
  }
  const go=async(page,route)=>{
    const target=base+'index.html#'+route;
    const pending=page.url()!==target&&await page.locator('#challengeBody[data-floating-activity="simulation"]').count();
    await page.goto(target);
    if(pending) await page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
  };
  const role=async(page,selection)=>{
    const pending=await page.evaluate(()=>Boolean(unfinishedRoleActivity()));
    await page.locator('[data-role-choose]').first().click();
    if(pending) await page.locator('.qabas-action-dialog[open] [data-accept]').click();
    await page.locator('[data-role-pick='+selection+']').click();
    await page.waitForURL(url=>url.hash==='#qabas-guide');
  };
  const completeLab=async page=>{
    const lab=page.locator('#qabasLabReview');
    await lab.locator('.q-lab-workspace').waitFor();
    const capture=lab.locator('[data-capture]');
    if(await capture.isVisible())await capture.click();
    await lab.locator('[data-lab-setting]').first().evaluate(input=>{
      const value=Number(input.value),step=Number(input.step)||1;
      input.value=String(value<Number(input.max)?value+step:value-step);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    if(await capture.isVisible())await capture.click();
    await lab.getByRole('button',{name:'استنتج',exact:true}).click();
    await lab.locator('[data-verify] input').first().check();
    await lab.locator('[data-verify] button[type=submit]').click();
    await lab.getByText('حُفظ إنجاز المختبر على هذا الجهاز.').waitFor();
    return lab;
  };
  const select=async(page,key)=>{
    await go(page,'progress');
    await page.locator('.family-path-picker > summary').click();
    await page.locator('a.family-path[href="#progress~family-'+key+'"]').click();
    await page.locator('.family-progress').waitFor();
  };
  const stats=(page,key)=>page.evaluate(key=>QabasProgress.family().collect().data.attempts.filter(row=>row.id===key).length,key);
  const downloadPdf=async(page,button,filename)=>{
    await button.click();
    const dialog=page.locator('.qdoc-dialog[open]');
    await dialog.locator('[name=name]').fill('طالب تجريبي فقط');
    await dialog.locator('[name=section]').fill('رابع ١');
    const pending=page.waitForEvent('download');
    await dialog.locator('[type=submit]').click();
    const file=await pending;
    assert.match(file.suggestedFilename(),/^طالب تجريبي فقط - رابع-١\.pdf$/u);
    assert.equal(fs.readFileSync(await file.path()).subarray(0,5).toString(),'%PDF-');
    if(process.env.QABAS_FAMILY_PDF_DIR) await file.saveAs(path.join(process.env.QABAS_FAMILY_PDF_DIR,filename+'.pdf'));
    await dialog.waitFor({state:'hidden'});
  };

  try {
    const {page,context}=await setup('student',{width:1366,height:900},'light');
    await go(page,'simulation-timss4math~term=0&count=5');
    await page.locator('#challengeBody .challenge-counter').waitFor();
    const questions=await page.evaluate(()=>{
      const run=challengeState;
      for(const [i,q] of run.questions.entries()) {
        if(i%2===1) continue;
        if(q.options?.length&&!q.answerRule) run.answers[i]=q.answer;
        else if(q.answerRule?.[0]==='number') run.answers[i]=String(q.answerRule[1]);
      }
      qbFinishChallenge(run);
      drawChallenge();
      return run.questions.length;
    });
    assert(questions>=5);
    await go(page,'simulation-timss8science~term=0&count=5');
    await page.locator('#challengeBody .challenge-counter').waitFor();
    await role(page,'parent');
    assert.equal(await stats(page,'timss8science'),0);
    await role(page,'student');
    await go(page,'qb-lessons-timss4math');
    await page.locator('[data-companion-chapter]').first().click();
    await page.locator('[data-companion-lesson]:visible').first().click();
    const journey=page.locator('#qbJourney');
    await journey.locator('[data-companion-tool=solve]').click();
    assert.equal(await journey.locator('[data-lesson-step]:visible').count(),1);
    assert.equal(await journey.locator('[data-lesson-guide] button').count(),6);
    assert.equal(await journey.locator('[data-lesson-guide] [aria-current="step"] strong').innerText(),'أقرأ');
    await journey.getByRole('button',{name:'التالي',exact:true}).click();
    assert.match(await journey.locator('[data-lesson-step-status]').innerText(),/٢/);
    await journey.getByRole('button',{name:'السابق',exact:true}).click();
    await journey.locator('[data-lesson-step-target="4"]').click();
    assert.equal(await journey.locator('[data-lesson-step]:visible').count(),1);
    assert(await journey.getByRole('button',{name:'حلّ تمرينًا',exact:true}).isVisible());
    await page.evaluate(()=>{
      const skill=qbPathSkills('timss4math').find(section=>section.items.some(q=>q.options&&!q.answerRule));
      const question=skill.items.find(q=>q.options&&!q.answerRule);
      const completed=Date.now()-10000;
      qbRecord('timss4math',question,(question.answer+1)%question.options.length,'independent',completed-10000);
      qbRecord('timss4math',question,question.answer,'independent',completed);
      qbRecord('timss4math',question,question.answer,'independent',completed);
    });
    await go(page,'qb-labs-timss4science~classic');
    await completeLab(page);

    for(const file of ['number-treasures','bahrain-knowledge-drive']){
      await page.goto(base+'games/'+file+'.html');
      const help=page.locator('.game-help[open]');
      if(await help.count()) await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
      await page.locator('#all').click();
      await page.waitForFunction(()=>active);
      await page.evaluate(()=>{
        audio=false;
        log=baseQueue.map(q=>({q,ok:true,value:q.a}));
        result(false);
      });
    }
    await go(page,'progress');
    await role(page,'parent');
    const parentHome=page.locator('#homeView .qabas-guide nav');
    assert.equal(await parentHome.locator('[data-qabas-destination]').count(),11);
    await parentHome.locator('a[href="#progress"]').click();
    await page.getByRole('heading',{name:'ملخص المتابعة الأسرية'}).waitFor();
    assert.equal(await page.locator('.family-log[open]').count(),0);
    if(process.env.QABAS_FAMILY_PDF_DIR)await page.locator('.family-progress').screenshot({path:path.join(process.env.QABAS_FAMILY_PDF_DIR,'family-summary.png')});
    await select(page,'timss4math');
    assert.equal(await page.locator('.family-log-row').count(),5);
    assert.equal(await page.locator('.family-path-picker > summary').innerText(),'تغيير الصف أو المادة');
    await page.locator('.family-log > summary').click();
    assert.match(await page.locator('.family-log').innerText(),/تحدي|الاختبار|الألعاب/);
    assert.match(await page.locator('.family-log').innerText(),/مغامرة كنوز الأعداد/);
    assert.match(await page.locator('.family-log').innerText(),/سباق المعرفة/);
    await page.locator('.family-filters [name=type]').selectOption('game');
    assert.equal(await page.locator('.family-log-row').count(),2);
    await page.locator('.family-filters [name=from]').fill('2099-01-01');
    assert.equal(await page.locator('.family-log-row').count(),0);
    await page.locator('.family-filters [name=from]').fill('');
    await page.locator('.family-filters [name=type]').selectOption('practice');
    assert.equal(await page.locator('.family-log-row').count(),2);
    await page.locator('.family-filters [name=skill]').selectOption({index:1});
    await page.locator('.family-filters [name=skill]').selectOption('');
    await page.locator('.family-filters [name=type]').selectOption('exam');
    await page.locator('.family-log-row summary').first().click();
    const record=page.locator('.family-log-row').first();
    await downloadPdf(page,record.getByRole('button',{name:'تنزيل النشاط PDF'}),'family-activity');
    await record.getByRole('button',{name:'طباعة النشاط'}).click();
    await page.locator('.qdoc-dialog [name=name]').fill('طالب تجريبي فقط');
    await page.locator('.qdoc-dialog [name=section]').fill('رابع ١');
    await page.locator('.qdoc-dialog [type=submit]').click();
    await page.waitForFunction(()=>window.printCount===1);
    assert.match(await page.locator('.qprint-generic').innerHTML(),/qabas-print-mark\.svg/);
    assert.match(await page.locator('.qprint-generic').innerText(),/طالب تجريبي فقط/);
    if(process.env.QABAS_FAMILY_PDF_DIR)
      await page.pdf({path:path.join(process.env.QABAS_FAMILY_PDF_DIR,'family-native.pdf'),preferCSSPageSize:true,printBackground:true});
    await page.evaluate(()=>{window.dispatchEvent(new Event('afterprint'));});
    await downloadPdf(page,page.getByRole('button',{name:'تنزيل تقرير التقدّم PDF'}),'family-filtered');
    await go(page,'progress');
    await page.getByText('تقارير جميع المواد',{exact:true}).click();
    await downloadPdf(page,page.getByRole('button',{name:'تنزيل تقارير جميع المواد PDF'}),'family-complete');
    await page.getByRole('button',{name:'طباعة تقارير جميع المواد',exact:true}).click();
    await page.locator('.qdoc-dialog[open] [type=submit]').click();
    await page.waitForFunction(()=>window.printCount===2);
    const completeReport=page.locator('.qprint-generic');
    assert.match(await completeReport.innerText(),/الرياضيات/);
    assert.match(await completeReport.innerText(),/العلوم/);
    if(process.env.QABAS_FAMILY_PDF_DIR)
      await page.pdf({path:path.join(process.env.QABAS_FAMILY_PDF_DIR,'family-all-print.pdf'),preferCSSPageSize:true,printBackground:true});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await page.goto(base+'index.html#qb-parent-timss4science');
    await page.locator('.family-log > summary').click();
    await page.locator('.family-log-row').first().waitFor();
    assert.equal(await page.locator('.family-log-row').count(),1);
    await page.reload();
    assert.equal(await page.locator('.family-log-row').count(),1);

    await go(page,'progress-transfer');
    const packet=await page.evaluate(async()=>await QabasProgress.family().createBackup());
    assert(!packet.text.includes('طالب تجريبي فقط'));
    const tablet=await setup('parent',{width:768,height:950},'dark');
    await go(tablet.page,'progress');
    await tablet.page.locator('.family-empty').getByText('لا توجد نتائج محفوظة').waitFor();
    assert.equal(await tablet.page.locator('meter').count(),0);
    await tablet.page.locator('.family-empty').getByRole('link',{name:'استيراد تقدّم ابني'}).click();
    const file=tablet.page.locator('[data-qp-file]');
    const payload={name:packet.name,mimeType:'application/json',buffer:Buffer.from(packet.text)};
    await file.setInputFiles({...payload,buffer:Buffer.from(packet.text.replace(/("checksum":")([0-9a-f])/,(_,start,digit)=>start+(digit==='0'?'1':'0')))});
    await tablet.page.getByText(/التحقّق من سلامتها/).waitFor();
    for(let i=0;i<2;i++){
      await file.setInputFiles(payload);
      await tablet.page.locator('[data-qp-action=confirm]').click();
      await tablet.page.getByText(i?'إنجازات هذه النسخة محفوظة بالفعل':'تمت استعادة تقدّمك بنجاح!',{exact:true}).waitFor();
      await tablet.page.locator('[data-qp-action=continue]').click();
      if(i===0) await go(tablet.page,'progress-transfer');
    }
    await select(tablet.page,'timss4math');
    assert.equal(await tablet.page.locator('.family-log-row').count(),5);
    assert.equal(await tablet.page.evaluate(()=>QabasRoles.storage.getItem('qabas-learning-attempts-v1')),null);
    assert.equal(await tablet.page.evaluate(()=>QabasProgress.family().collect().data.games.drive.history.length),1);
    await tablet.page.evaluate(()=>navigator.serviceWorker.ready);
    await tablet.page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await tablet.context.setOffline(true);
    await tablet.page.reload();
    assert.equal(await tablet.page.locator('.family-log-row').count(),5);
    assert.equal(await tablet.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    const mobile=await setup('parent',{width:360,height:800},'dark');
    await select(mobile.page,'timss8math');
    assert.equal(await mobile.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    const studentAction=mobile.page.locator('.family-empty [data-family-student]');
    assert.match(await studentAction.locator('img').getAttribute('src'),/\/mascot\/welcome\.webp$/u);
    await studentAction.click();
    await mobile.page.waitForURL(url=>url.hash==='#qabas-guide');
    assert.equal(await mobile.page.evaluate(()=>QabasRoles.role),'student');
    const classic=await setup('student',{width:360,height:800},'light');
    for(const path of ['timss4math','timss4science']){
      await go(classic.page,'qb-labs-'+path+'~classic');
      const lab=await completeLab(classic.page);
      await lab.getByRole('button',{name:'أعد التجربة',exact:true}).click();
      await classic.page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'إعادة التجربة',exact:true}).click();
      await completeLab(classic.page);
    }
    assert.deepEqual(outbound,[]);
    assert.deepEqual(errors,[]);
    console.log('Family dashboard: local roles, cancelled test, both games, repeated practice, lab, filters, PDF/print, backup, repeat import, isolation, responsive and offline passed.');
  }finally{await Promise.all(contexts.map(context=>context.close()));await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
