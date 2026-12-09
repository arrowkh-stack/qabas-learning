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
  const route='#qb-lessons-'+path;
  await page.goto(base+route);
  const picker=page.locator('.qb-companion-picker');
  const journey=page.locator('#qbJourney');
  await picker.waitFor();
  assert.equal(await page.locator('#detailView h2').textContent(),'رفيق التعلّم');
  const settings=page.locator('.qb-companion-settings');
  await settings.locator('summary').click();
  await settings.locator('#qbMotion').check();
  assert(await page.evaluate(()=>document.documentElement.classList.contains('qb-motion')));
  await settings.locator('summary').click();
  const search=picker.locator('[data-companion-search]');
  assert.equal(await search.getAttribute('placeholder'),'ابحث عن درس');
  assert.equal(await picker.locator('.q-lab-terms .q-lab-card').count(),2);
  const takeScreenshot=async(name,area)=>{
    if(process.env.QABAS_COMPANION_OUT)await area.screenshot({
      path:require('node:path').join(process.env.QABAS_COMPANION_OUT,path+'-'+page.viewportSize().width+'-'+name+'.png'),animations:'disabled'
    });
  };
  await search.fill('لا يوجد درس بهذه الكلمات');
  await picker.getByText('لا توجد دروس تطابق البحث.').waitFor();
  await search.fill('');
  const chapters=picker.locator('[data-companion-chapter]');
  const lessons=picker.locator('[data-companion-lesson]:visible');
  for(const term of [2,1]){
    await picker.locator('[data-companion-term="'+term+'"]').click();
    const expected=await page.evaluate(({path,term})=>assessmentBankChapters({path,semester:term}).map(c=>String(c.id)),{path,term});
    assert.deepEqual(await chapters.evaluateAll(cards=>cards.map(card=>card.dataset.companionChapter)),expected);
  }
  await chapters.first().click();
  await page.waitForFunction(()=>{
    const heading=document.getElementById('qbCompanionLessonsTitle');
    const card=document.querySelector('#qbCompanionLessons [data-companion-lesson]');
    const dock=document.querySelector('qabas-floating-navigation');
    const box=card?.getBoundingClientRect(), dockTop=dock?.getBoundingClientRect().top||innerHeight;
    return document.activeElement===heading&&box&&box.top>=0&&box.bottom<Math.min(innerHeight,dockTop);
  });
  const expected=await page.evaluate(path=>{
    const open=document.querySelector('[data-companion-chapter][aria-expanded=true]').dataset.companionChapter;
    return assessmentBankLessons({path,semester:1,chapter:open}).map(l=>l.id);
  },path);
  assert.deepEqual(await lessons.evaluateAll(cards=>cards.map(card=>card.dataset.companionLesson)),expected);
  assert(await lessons.first().locator('small bdi').count());
  const cards=await picker.locator('.q-lab-unit-grid').evaluateAll(grids=>grids.map(grid=>[...grid.children].map(card=>{
    const box=card.getBoundingClientRect();
    const icon=card.firstElementChild.getBoundingClientRect();
    const title=card.querySelector('strong').getBoundingClientRect();
    return {height:box.height,width:box.width,centered:Math.abs(icon.x+icon.width/2-box.x-box.width/2)<2,
      stacked:icon.bottom<=title.top&&title.bottom<=box.bottom,overflow:card.scrollWidth>card.clientWidth+1};
  })));
  for(const group of cards){
    for(const card of group) {
      assert(card.stacked&&card.centered&&!card.overflow,JSON.stringify(card));
      assert(Math.abs(card.height-group[0].height)<1&&Math.abs(card.width-group[0].width)<1,JSON.stringify(group));
    }
  }
  await takeScreenshot('directory',picker);
  await lessons.nth(1).scrollIntoViewIfNeeded();
  const fromList=await page.evaluate(()=>scrollY);
  await lessons.nth(1).click();
  await journey.waitFor();
  const skill=await journey.getAttribute('data-skill');
  assert.equal(skill,expected[1]);
  assert.equal(await journey.locator('[data-companion-tool]').count(),6);
  assert.equal(await journey.locator('[data-companion-panel]:visible').count(),0);
  const icons=await journey.locator('[data-companion-tool] [data-qabas-art]').evaluateAll(a=>a.map(node=>node.dataset.qabasArt));
  assert.equal(new Set(icons).size,6);
  await takeScreenshot('lesson',journey);
  await journey.locator('[data-companion-back]').click();
  await picker.waitFor();
  await expectRestored(page,fromList);
  assert(await lessons.nth(1).isVisible());
  await lessons.nth(1).click();
  await journey.locator('[data-companion-tool=concept]').click();
  await journey.locator('#qbConcept:visible').waitFor();
  assert.equal(await journey.locator('[data-companion-panel]:visible').count(),1);
  await journey.locator('[data-companion-tool=resources]').click();
  const school=journey.locator('#qbCompanion-resources');
  assert.equal(await school.locator('a[target=_blank]').count(),5);
  await school.getByRole('link',{name:'بنك الأسئلة',exact:true}).click();
  await page.locator('.assessment-bank-primary [id$=Lesson]').waitFor();
  assert.equal(await page.locator('.assessment-bank-primary [id$=Lesson]').inputValue(),skill);
  await page.goBack();
  await school.waitFor();
  await journey.locator('[data-companion-tool=learn]').click();
  await page.locator('.qlm h3').first().waitFor();
  await page.goBack();
  await school.waitFor();
  await journey.locator('[data-companion-tool=diagnostic]').click();
  await page.locator('#qmdPlanner').waitFor();
  assert.equal(await page.locator('#qmdPlanner [data-qmd-skill]:checked').first().inputValue(),skill);
  await page.goBack();
  await school.waitFor();
  await journey.locator('[data-companion-tool=challenge]').click();
  await journey.locator('[data-companion-challenge]').click();
  await journey.locator('#challengeBody .challenge-counter').waitFor();
  assert(await page.evaluate(()=>challengeState.questions.length>0));
  await journey.locator('[data-companion-tool=solve]').click();
  const steps=journey.locator('[data-lesson-step-target]');
  assert.equal(await steps.count(),6);
  assert.equal(await journey.locator('[data-lesson-step]:visible').count(),1);
  assert.equal(await steps.first().getAttribute('aria-current'),'step');
  await journey.locator('[data-lesson-next]').click();
  assert.equal(await steps.nth(1).getAttribute('aria-current'),'step');
  assert.equal(await steps.first().getAttribute('data-completed'),'');
  assert.equal(await steps.locator('.qb-step-check:visible').count(),1);
  await steps.nth(4).press('Enter');
  await takeScreenshot('steps',journey.locator('#qbCompanion-solve'));
  const solve=journey.locator('#qbIndependentExercise');
  if(await solve.count()){
    assert.equal(await solve.textContent(),'حلّ تمرينًا');
    const before=await page.evaluate(()=>readAttempts().length);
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
    assert.equal(await page.evaluate(()=>readAttempts().length),before);
    await steps.last().click();
    assert.equal(await journey.locator('#qbStudy').isVisible(),false);
    await steps.nth(4).click();
    assert.equal(await journey.locator('#qbStudy').isVisible(),true);
  }
  const y=await position(page);
  await page.evaluate(()=>goPage('privacy'));
  await page.waitForURL('**/#privacy');
  await page.goBack();
  await expectRestored(page,y);
  assert.equal(await journey.getAttribute('data-skill'),skill);
  assert.equal(await steps.nth(4).getAttribute('aria-current'),'step');
  assert.equal(await steps.first().getAttribute('data-completed'),'');
  await page.goto(base+'#qb-lessons-'+path+'~'+encodeURIComponent(skill));
  await journey.waitFor();
  assert.equal(await journey.getAttribute('data-skill'),skill);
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
