const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..');
const scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

const course='timss4math', lesson='2-2';
async function run(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+scope;
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
 try{
 for(const [width,height,theme] of [[390,844,'light'],[768,1024,'dark'],[1366,900,'light']]){
  const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block',
    hasTouch:width<1000,reducedMotion:width===768?'reduce':'no-preference'});
  await context.addInitScript(theme=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
    localStorage.setItem('qabas-appearance',theme);
  },theme);
  const page=await context.newPage();
  const shots=process.env.QABAS_INTEGRATION_OUT;
  await page.goto(base+'#timss');
  const plan=page.locator('.q-study-plan');
  await plan.locator('input[name="target"]').waitFor();
  const target=await plan.locator('input[name="target"]').getAttribute('min');
  await plan.locator('select[name="subject"]').selectOption(course);
  await plan.locator('input[name="target"]').fill(target);
  await plan.getByRole('button',{name:'حفظ الخطة'}).click();
  assert.match(await plan.locator('[data-plan-today]').innerText(),/ابدأ التشخيص/);
  const resources=plan.locator('[data-plan-resources]');
  await resources.locator(':scope > summary').click();
  assert.match(await resources.getByRole('button',{name:'إعداد اختبار موقّت'}).getAttribute('data-role-route'),/qb-full-timss4math/);
  const knowledge=await resources.getByRole('button',{name:'المعرفة',exact:true}).getAttribute('data-role-route');
  assert.match(decodeURIComponent(knowledge),/cognitive=المعرفة/);
  const planBefore=await page.evaluate(()=>qbRead('study-plans',{}));
  await page.evaluate(course=>{
    const plans=qbRead('study-plans',{});
    plans[course].started-=2*qbDay;
    qbWrite('study-plans',plans);
  },course);
  await page.reload();
  await plan.locator('[data-plan-today]').waitFor();
  assert.match(await plan.locator('[data-plan-today]').innerText(),/ابدأ التشخيص/);
  assert.equal(await page.evaluate(course=>qbRead('study-plans',{})[course].target,course),planBefore[course].target);
  if(shots)await plan.screenshot({path:path.join(shots,'plan-'+width+'.png')});
  await page.goto(base+'#mastery~subject='+course);
  const map=page.locator('#qabasMasteryMap');
  const layout=map.locator('[data-mastery-layout]');
  await layout.press('Enter');
  assert.equal(await layout.getAttribute('aria-pressed'),'true');
  assert.equal(await map.locator('[data-mastery-step]').count(),9);
  await layout.click();
  assert.equal(await layout.getAttribute('aria-pressed'),'false');
  if(shots)await map.screenshot({path:path.join(shots,'map-'+width+'.png')});
  await page.goto(base+'#qb-lessons-'+course+'~learn='+lesson);
  const teaching=page.locator('.qlm');
  await teaching.locator('[data-qlm="phase"][data-index="1"]').click();
  await teaching.locator('[data-qlm="play-steps"]').click();
  await teaching.locator('.qlm-rounding').waitFor();
  assert.equal(await teaching.locator('.qlm-rounding svg').count(),2);
  if(theme==='dark'){
    const contrasts=await teaching.locator('.qlm-rounding svg').evaluateAll(charts=>{
      const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{
        const channel=value/255;
        return channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4;
      }).reduce((sum,channel,i)=>sum+channel*[0.2126,0.7152,0.0722][i],0);
      return charts.map(chart=>{
        const foreground=luminance(getComputedStyle(chart.querySelector('path')).stroke);
        const background=luminance(getComputedStyle(chart).backgroundColor);
        return (Math.max(foreground,background)+0.05)/(Math.min(foreground,background)+0.05);
      });
    });
    assert(contrasts.every(value=>value>=3),JSON.stringify(contrasts));
  }
  assert.equal(await teaching.locator('.qlm-round-result').count(),0);
  await teaching.locator('[data-qlm="pause-steps"]').click();
  await teaching.locator('[data-qlm="step"]').click();
  assert.match(await teaching.locator('.qlm-round-result').innerText(),/٤٢٠٠/);
  if(shots)await teaching.locator('.qlm-rounding').screenshot({path:path.join(shots,'estimate-'+width+'.png')});
  await teaching.locator('[data-qlm="reset-steps"]').click();
  assert.equal(await teaching.locator('.qlm-round-result').count(),0);
  await page.goto(base+'#qb-lessons-timss8math~learn=7-5');
  await teaching.locator('[data-qlm="phase"][data-index="1"]').click();
  await teaching.locator('.qlm-prism summary').click();
  const rotation=teaching.locator('[data-prism-angle]');
  const beforeAngle=await rotation.inputValue();
  await rotation.press('ArrowRight');
  assert.notEqual(await rotation.inputValue(),beforeAngle);
  assert.equal(await teaching.locator('.qlm-prism-solid > span').count(),6);
  if(shots)await teaching.locator('.qlm-prism').screenshot({path:path.join(shots,'prism-'+width+'.png')});
  await page.goto(base+'#qb-lessons-'+course+'~lesson='+lesson);
  assert.match(await page.locator('[data-next-activity]').innerText(),/أدلة غير كافية/);
  const prepared=await page.evaluate(({course,lesson})=>{
    const scope=assessmentReadScope(1,'lesson='+lesson,course);
    renderActivity('simulation',course,1,'filtered',false,scope);
    startChallenge(course,'simulation',1,'filtered',scope);
    const original=assessmentScopedPool(scope,'simulation').find(q=>q.options?.length&&q.lessonId===lesson);
    const skipped=assessmentScopedPool({path:course,semester:1,lesson:'2-1'},'simulation').find(q=>q.options?.length);
    Object.assign(challengeState,{questions:[original,skipped],answers:[],i:0});
    drawChallenge();
    return original.answer===0?1:0;
  },{course,lesson});
  const focus=page.locator('#challengeBody [data-activity-focus]');
  await (width<1000?focus.tap():focus.click());
  assert.equal(await focus.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('header.official').isVisible(),false);
  assert.equal(await page.locator('#nextChallenge').isVisible(),true);
  await focus.press('Escape');
  assert.equal(await focus.getAttribute('aria-pressed'),'false');
  const history=await page.evaluate(({course,wrong})=>{
    const original=challengeState.questions[0];
    submitElectronicExam(challengeState,[wrong,undefined]);
    const saved=qbStoredEvidence(course);
    return {items:saved.map(q=>q.item),source:original.id,wrong:saved[0]?.correct===false,attempts:readAttempts().length};
  },{course,wrong:prepared});
  assert.deepEqual(history.items,[history.source]);
  assert(history.wrong&&history.attempts===1);
  await page.getByRole('heading',{name:'خطوتي القادمة'}).waitFor();
  assert.match(await page.locator('[data-next-activity]').innerText(),/تقدير المجموع والفرق/);
  if(shots)await page.locator('[data-next-activity]').screenshot({path:path.join(shots,'next-'+width+'.png')});
  const initial=await page.evaluate(course=>{
    const [row]=qbReviewRows(course);
    return {source:row.source,skill:row.skill,corrects:row.correctIds.length};
  },course);
  assert.deepEqual(initial,{source:history.source,skill:lesson,corrects:0});
  await page.goto(base+'#qb-mistakes-'+course+'~skill='+lesson);
  const card=page.locator('[data-review-skill="'+lesson+'"]');
  await card.waitFor();
  assert.match(await card.innerText(),/اختبار إلكتروني/);
  if(shots)await page.locator('.qb-review-states').screenshot({path:path.join(shots,'mistakes-'+width+'.png')});
  await page.reload();
  await card.waitFor();
  assert.equal(await page.locator('[data-review-skill]').count(),1);
  const recovery=await page.evaluate(({course,lesson})=>{
    const [entry]=qbReviewRows(course),root=qbRead('reviews',{});
    const item=qbReviewItems(course,entry).find(q=>q.options?.length);
    if(!item)return {equivalent:false};
    const key=course+'|'+lesson;
    qbRecord(course,item,item.answer,'review',entry.wrongDate+60000);
    const early=qbReviewRows(course)[0].correctIds.length;
    const due=Date.now()-60;
    root[key]={...entry,due};
    qbWrite('reviews',root);
    qbRecord(course,item,item.answer,'review',Date.now());
    const saved=qbReviewRows(course)[0];
    return {equivalent:true,early,corrects:saved.correctIds.length,resolved:saved.resolved};
  },{course,lesson});
  assert.deepEqual(recovery,{equivalent:true,early:0,corrects:1,resolved:false});
  const closed=await page.evaluate(course=>{
    for(let i=0;i<2;i++){
      const [entry]=qbReviewRows(course);
      const item=qbReviewItems(course,entry).find(q=>q.options?.length);
      if(!item)return null;
      qbRecord(course,item,item.answer,'review',entry.due+1000);
    }
    const [entry]=qbReviewRows(course);
    return {corrects:entry.correctIds.length,resolved:entry.resolved};
  },course);
  assert.deepEqual(closed,{corrects:3,resolved:true});
  await page.goto(base+'#qb-labs-timss4math~review=place');
  const lab=page.locator('#qabasLabReview');
  await lab.locator('[data-activity-focus]').click();
  assert.equal(await lab.locator('.q-lab-workspace').isVisible(),true);
  await lab.locator('[data-activity-focus]').click();
  await lab.locator('.q-lab-place-rack button[data-value="2"]').press('Enter');
  await lab.getByRole('button',{name:'مرحلة استنتج'}).click();
  await lab.locator('[data-verify] input').nth(1).check();
  await lab.locator('[data-verify] button').click();
  await lab.locator('[data-panel="4"]').waitFor();
  await page.goto(base+'#qb-mistakes-timss4math');
  const labMistake=page.locator('[data-review-skill="1-1"]');
  await labMistake.waitFor();
  await page.reload();
  await labMistake.waitFor();
  const labAnswer=await page.evaluate(course=>qbMasteryRows(course).find(row=>row.item==='live-lab-check-place'),course);
  assert.equal(labAnswer.origin,'lab');
  assert.equal(labAnswer.correct,false);
  assert.equal(labAnswer.response,'٧٠');
  await page.goto(base+'#qb-map-'+course);
  const scores=page.locator('#qbMapRows .qperf-domain bdi');
  const before=await scores.allTextContents();
  await page.locator('[data-evidence-filter="review"]').click();
  assert.deepEqual(await scores.allTextContents(),before);
  assert.equal(await page.locator('#qbMapRows .qperf-unit article').count(),1);
  assert.match(await page.locator('[data-evidence-count]').innerText(),/١ من/);
  await page.locator('[data-evidence-filter="recorded"]').click();
  assert(await page.locator('#qbMapRows .qperf-unit article').count()>=1);
  await page.locator('[data-evidence-filter=""]').click();
  assert.equal(await page.locator('[data-evidence-count]').textContent(),'');
  if(shots)await page.locator('#qbMapRows').screenshot({path:path.join(shots,'evidence-map-'+width+'.png')});
  const planned=await page.evaluate(course=>{
    const past=Date.now()-2*qbDay;
    const eligible=q=>q.options?.length>1&&Number.isInteger(q.answer)&&!q.answerRule&&!assessmentCompound(q);
    for(const list of Map.groupBy(qbCatalog(course).filter(eligible),qbSkill).values()){
      if(list.length<3)continue;
      const source=list[0];
      qbRecord(course,source,(source.answer+1)%source.options.length,'guided',past);
      if(qbReviewRows(course).filter(row=>!row.resolved&&row.due<=Date.now()).length>=3)break;
    }
    return qbReviewSessionPlan(course,qbReviewRows(course),qbMasteryBook(course),Date.now()).map(q=>q.id);
  },course);
  assert(planned.length>=2&&planned.length<=3);
  await page.goto(base+'#qb-mistakes-'+course);
  await page.locator('[data-review-session-start]').click();
  for(const [index,id] of planned.entries()){
    assert.equal(await page.locator('#qbStudy').getAttribute('data-question'),id);
    const answer=await page.evaluate(()=>qbStudy.q.answer);
    await page.locator('#qbStudy button.qb-choice-card').nth(answer).click();
    await page.locator('#qbSubmitStudy').click();
    assert.match(await page.locator('#qbStudyFeedback').innerText(),/أحسنت/);
    assert.match(await page.locator('#qbStudyFeedback img').getAttribute('src'),/explore\.webp$/);
    if(index===0&&shots)await page.locator('#qbStudy').screenshot({path:path.join(shots,'short-review-'+width+'.png')});
    await page.locator('#qbStudy').getByRole('button',{name:index===planned.length-1?'إنهاء المراجعة':'السؤال التالي'}).click();
  }
  assert.equal(await page.locator('[data-review-session-done]').textContent(),'أتممت جلسة المراجعة.');
  const completed=await page.evaluate(course=>qbReviewRows(course).flatMap(row=>row.correctIds),course);
  assert(planned.every(id=>completed.includes(id)));
  if(width===390){
    for(const course of ['timss4math','timss4science','timss8math','timss8science']){
      const {domain,route}=await page.evaluate(path=>{
        const [q]=assessmentScopedPool({path,semester:0},'simulation').filter(q=>q.contentDomain||q.domain);
        const domain=q.contentDomain||q.domain;
        return {domain,route:assessmentBankEntry(assessmentScopeBankRoute({path,semester:0,domain}),'simulation')};
      },course);
      await page.goto(base+'#'+route);
      const field=page.locator('.assessment-bank [data-assessment-filter=domain]');
      await field.waitFor();
      assert.equal(await field.inputValue(),domain);
    }
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await context.close();
  console.log(width+' '+theme+' · plan, map, estimation, prism, focus, exam and lab errors, skips and 3-step review passed');
 }
 }finally{await browser.close();server.closeAllConnections();server.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
