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

async function expectRestored(page,y){
  await page.waitForFunction(top=>!QabasNavigation.restoring&&Math.abs(scrollY-top)<=2,y);
}
async function position(page){
  return page.evaluate(async()=>{
    await document.fonts.ready;
    window.scrollTo({top:360,behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    return scrollY;
  });
}

async function companion(page,base,path){
  await page.goto(base+'#qb-lessons-'+path);
  const journey=page.locator('#qbJourney');
  await journey.waitFor();
  assert.equal(await page.locator('#detailView h2').textContent(),'رفيق التعلّم');
  const heights=await journey.locator('.qb-prep-grid > *').evaluateAll(cards=>cards.map(card=>card.getBoundingClientRect().height));
  assert.ok(Math.abs(heights[0]-heights[1])<2);
  const picker=page.locator('.qb-companion-picker .lesson-picker-menu');
  await picker.locator('summary').click();
  if(await picker.locator('[data-lesson-search]').count()){
    const filter=picker.locator('[data-lesson-search]');
    await filter.fill('لا يوجد درس بهذه الكلمات');
    await picker.locator('[data-lesson-empty]').waitFor();
    await filter.fill('');
  }
  await picker.locator('[data-lesson-option]').nth(1).click();
  const skill=await page.locator('#qbLessonSelect').inputValue();
  const steps=journey.locator('[data-lesson-step-target]');
  assert.equal(await steps.count(),6);
  assert.equal(await journey.locator('[data-lesson-step]:visible').count(),1);
  assert.equal(await steps.first().getAttribute('aria-current'),'step');
  await journey.locator('[data-lesson-next]').click();
  assert.equal(await steps.nth(1).getAttribute('aria-current'),'step');
  await steps.nth(4).press('Enter');
  const solve=journey.locator('#qbIndependentExercise');
  assert.equal(await solve.textContent(),'حلّ تمرينًا');
  await solve.click();
  const current=await journey.locator('#qbStudy').getAttribute('data-question');
  assert.ok(current);
  await solve.click();
  const variants=await page.evaluate(({path,skill})=>new Set(qbLearningPath(path,skill).items.map(practiceQuestionKey)).size,{path,skill});
  const next=await journey.locator('#qbStudy').getAttribute('data-question');
  if(variants>1)assert.notEqual(next,current);
  else {
    assert.equal(next,current);
    assert.match(await journey.locator('#qbIndependentStatus').innerText(),/استعرضت جميع التمارين/);
  }
  const exercise=journey.locator('#qbStudy');
  assert.equal(await exercise.isVisible(),true);
  await steps.last().click();
  assert.equal(await exercise.isVisible(),false);
  await steps.nth(4).click();
  assert.equal(await exercise.isVisible(),true);
  const y=await position(page);
  await page.evaluate(()=>goPage('privacy'));
  await page.waitForURL('**/#privacy');
  await page.goBack();
  await expectRestored(page,y);
  assert.equal(await page.locator('#qbLessonSelect').inputValue(),skill);
  assert.equal(await steps.nth(4).getAttribute('aria-current'),'step');
  assert.equal(await exercise.getAttribute('data-question'),next);

  await page.goto(base+'#qb-lessons-'+path+'~'+encodeURIComponent(skill));
  await journey.waitFor();
  assert.equal(await page.locator('#qbLessonSelect').inputValue(),skill);
}

async function planner(page,base,path,teacher,submit){
  await page.goto(base+'#qb-diagnostic-'+path);
  const root=page.locator('#qmdPlanner');
  await root.waitFor();
  const panels=root.locator('[data-qmd-chapter]');
  const prefs=root.locator('#qmdCustomize');
  const search=root.locator('[data-field=search]');
  const count=root.locator('[data-count]');
  const mode=root.locator('[data-field=mode]');
  const start=root.locator('[data-qmd=start]');
  assert.equal(await panels.locator('input:visible').count(),0);
  assert.equal(await prefs.evaluate(el=>el.open),false);
  assert.equal(await start.isDisabled(),true);
  const art=await panels.locator(':scope > summary [data-topic-sheet]').evaluateAll(tiles=>tiles.map(tile=>tile.dataset.qabasArt));
  assert.ok(art.length>2&&new Set(art).size===art.length);

  await root.locator('[data-field=term]').selectOption('1');
  const chapter=root.locator('[data-field=chapter]');
  const selectedChapter=await chapter.locator('option').nth(1).getAttribute('value');
  await chapter.selectOption(selectedChapter);
  const open=root.locator('[data-qmd-chapter][open]');
  assert.equal(await open.count(),1);
  const clearLabels=await open.locator('.qmd-skill').evaluateAll(cards=>cards.every(card=>{
    const label=card.querySelector(':scope > span').getBoundingClientRect();
    const count=card.querySelector(':scope > small').getBoundingClientRect();
    return label.left>=count.right-1||count.left>=label.right-1;
  }));
  assert.ok(clearLabels);
  const skill=open.locator('[data-qmd-skill]').first();
  await skill.check();
  const wanted=await skill.inputValue();
  assert.equal(await count.textContent(),'١');
  await search.fill('لا يوجد مطابق لهذا البحث');
  await root.getByText('لا توجد مهارات تطابق البحث.').waitFor();
  assert.equal(await count.textContent(),'١');
  await root.locator('[data-qmd=reset]').click();
  assert.equal(await search.inputValue(),'');
  assert.equal(await count.textContent(),'١');

  await prefs.locator('summary').click();
  assert.equal(await root.locator('[data-field=level]').isVisible(),teacher);
  await mode.selectOption('worksheet');
  const source=root.locator('[data-field=origin]');
  await source.selectOption('practice');
  const expected=()=>page.evaluate(()=>{
    const root=document.getElementById('qmdPlanner');
    const snap=QabasDiagnostics.snapshot(root);
    const actual=QabasDiagnostics.prepare(snap,snap.mode);
    return {value:arNum(actual.questions.length),keys:snap.skills};
  });
  assert.deepEqual(await expected().then(x=>x.keys),[wanted]);
  assert.equal(await root.locator('[data-total]').textContent(),(await expected()).value);
  const y=await position(page);
  await page.evaluate(()=>goPage('privacy'));
  await page.waitForURL('**/#privacy');
  await page.goBack();
  await expectRestored(page,y);
  assert.equal(await prefs.evaluate(el=>el.open),true);
  assert.equal(await mode.inputValue(),'worksheet');
  assert.equal(await source.inputValue(),'practice');
  assert.equal(await count.textContent(),'١');

  if(submit){
    await source.selectOption('');
    await mode.selectOption('simulation');
    const questions=Number((await expected()).value.replace(/[٠-٩]/gu,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const baseline=await page.evaluate(()=>readAttempts().length);
    await start.click();
    await page.locator('.challenge-counter').waitFor();
    assert.equal(await page.evaluate(()=>challengeState.questions.length),questions);
    await page.locator('.exam-finish-trigger').click();
    await page.locator('[data-confirm-exam]').click();
    await page.waitForFunction(previous=>readAttempts().length===previous+1,baseline);
    assert.equal(await page.evaluate(()=>challengeState.finished),true);
    await page.goBack();
    await root.waitFor();
    assert.equal(await count.textContent(),'١');
  }
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  try{
    for(const [role,width,height,theme,course] of [
      ['student',390,844,'light','timss4math'],['parent',768,960,'dark','timss4science'],
      ['teacher',1366,900,'light','timss8math'],['student',844,390,'dark','timss8science']
    ]){
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block',reducedMotion:'reduce'});
      await context.addInitScript(({role,theme})=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',theme);
      },{role,theme});
      const page=await context.newPage();
      const errors=[];page.on('pageerror',err=>errors.push(err.message));
      await companion(page,base,course);
      await planner(page,base,course,role==='teacher',course==='timss4math');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(role,course,width+'x'+height,'lesson, planner, history and layout passed');
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
