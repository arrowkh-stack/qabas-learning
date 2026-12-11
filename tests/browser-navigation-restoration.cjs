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

async function expectScroll(page,expected){
  await page.waitForFunction(y=>!QabasNavigation.restoring&&Math.abs(scrollY-y)<=2,expected)
    .catch(async error=>{throw Error('Expected scroll '+expected+' at '+page.url()+', found '+await page.evaluate(()=>scrollY),{cause:error});});
}

async function setScroll(page,scroll){
  const y=await page.evaluate(scroll=>{
    window.scrollTo({top:scroll,left:0,behavior:'instant'});
    return scrollY;
  },scroll);
  assert.ok(y>100,'the route must have enough content to test scrolling');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  return y;
}

async function bank(page,base,grade,subject){
  const course='timss'+grade+subject;
  const route='grade'+grade+'-'+subject+'-bank';
  await page.goto(base+'#'+course);
  await page.waitForFunction(()=>location.hash.length>1&&document.getElementById('detailView').classList.contains('active'));
  await page.evaluate(route=>goPage(route),route);
  const controls=page.locator('.assessment-bank');
  await controls.waitFor();
  const chapter=controls.locator('select[id$="Chapter"]');
  await chapter.selectOption({index:1});
  const lesson=controls.locator('select[id$="Lesson"]');
  await lesson.selectOption({index:1});
  const options=controls.locator('.assessment-customization');
  await options.locator('summary').click();
  const origin=controls.locator('[data-assessment-filter="origin"]');
  await origin.selectOption('practice');
  await controls.getByRole('searchbox').fill('ال');
  const state=await page.evaluate(course=>assessmentScopeFromFields(course),course);
  assert.ok(state.chapter&&state.lesson&&state.origin==='practice'&&state.search==='ال');
  const question=page.locator('[data-bank-question] > details').first();
  if(await question.count()) await question.evaluate(el=>el.open=true);
  const y=await setScroll(page,500);
  await controls.getByRole('searchbox').evaluate(input=>input.focus({preventScroll:true}));
  await page.evaluate(()=>goPage('privacy'));
  await page.waitForURL('**/#privacy');
  await expectScroll(page,0);
  await page.goBack();
  await expectScroll(page,y);
  assert.equal(await controls.getByRole('searchbox').evaluate(input=>document.activeElement===input),true);
  assert.deepEqual(await page.evaluate(course=>assessmentScopeFromFields(course),course),state);
  assert.equal(await options.evaluate(el=>el.open),true);
  if(await question.count()) assert.equal(await question.evaluate(el=>el.open),true);
  await page.goForward();
  await expectScroll(page,0);
  await page.goBack();
  await expectScroll(page,y);
}

async function assessments(page,base){
  await page.goto(base+'#grade4-math-bank');
  const controls=page.locator('.assessment-bank');
  await controls.waitFor();
  await controls.locator('select[id$="Chapter"]').selectOption({index:1});
  const selection=await page.evaluate(()=>assessmentScopeFromFields('timss4math'));
  const openPaper=controls.locator('[data-assessment-mode="worksheet"]').first();
  const y=await setScroll(page,470);
  await openPaper.evaluate(el=>el.click());
  await page.locator('.worksheet-page').first().waitFor();
  await expectScroll(page,0);
  await page.getByRole('link',{name:'تعديل الاختيار',exact:true}).click();
  await controls.waitFor();
  await expectScroll(page,y);
  assert.deepEqual(await page.evaluate(()=>assessmentScopeFromFields('timss4math')),selection);

  const attempts=await page.evaluate(()=>readAttempts().length);
  await controls.locator('[data-assessment-mode="simulation"]').evaluate(el=>el.click());
  await page.locator('.exam-cancel-trigger').click();
  await page.locator('.exam-cancel-confirm').click();
  await controls.waitFor();
  await expectScroll(page,y);
  assert.deepEqual(await page.evaluate(()=>assessmentScopeFromFields('timss4math')),selection);
  assert.equal(await page.evaluate(()=>readAttempts().length),attempts);
}

async function labs(page,base){
  await page.goto(base+'#qb-labs-timss4science');
  const directory=page.locator('.q-lab-directory');
  await directory.waitFor();
  await directory.locator('[data-lab-unit]').first().click();
  const unit=await directory.locator('[data-lab-unit][aria-expanded=true]').getAttribute('data-lab-unit');
  const search=directory.getByRole('searchbox');
  await search.fill('تغير حالة الماء');
  const result=directory.locator('[data-lab-search-results] a').first();
  await result.scrollIntoViewIfNeeded();
  await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  const y=await result.evaluate(el=>{const top=scrollY;el.click();return top;});
  await page.locator('.q-lab-back').waitFor();
  await expectScroll(page,0);
  await page.locator('.q-lab-back').click();
  await expectScroll(page,y);
  assert.equal(await search.inputValue(),'تغير حالة الماء');
  assert.equal(await directory.locator('[data-lab-unit][aria-expanded=true]').getAttribute('data-lab-unit'),unit);
}

async function standaloneGame(page,base){
  await page.goto(base+'#science-games-timss4science-s2');
  const card=page.locator('.qabas-game-card').first();
  await card.waitFor();
  const y=await setScroll(page,360);
  await card.evaluate(el=>el.click());
  await page.waitForURL('**/games/bahrain-knowledge-drive.html?science=timss4science&term=2');
  await page.locator('.game-help[open]').getByRole('button',{name:'فهمت طريقة اللعب'}).click();
  await page.locator('a.qabas-back').click();
  await page.waitForURL('**/#science-games-timss4science-s2');
  await expectScroll(page,y);
  await card.evaluate(el=>el.click());
  await page.waitForURL('**/games/bahrain-knowledge-drive.html?science=timss4science&term=2');
  await page.goBack();
  await expectScroll(page,y);
}

async function routeCards(page,base,role){
  const origin=role==='parent'?'qabas-guide':'timss4math';
  if(page.url()!==base+'#'+origin) await page.goto(base+'#'+origin);
  await expectScroll(page,0);
  const y=await setScroll(page,480);
  await page.evaluate(()=>goPage('grade4-math-bank'));
  await page.locator('.assessment-bank').waitFor();
  await expectScroll(page,0);
  if(role==='parent') await page.goBack();
  else await page.getByRole('button',{name:'العودة إلى مسار المادة',exact:true}).click();
  await page.waitForURL('**/#'+origin);
  await expectScroll(page,y);
}

async function keepNewFocus(page,base){
  await page.goto(base+'#learning-hub');
  const routes=page.locator('#detailView .qabas-route-cards');
  await routes.locator('a[href="#training"]').press('Enter');
  await page.waitForURL('**/#training');
  await page.evaluate(()=>Object.defineProperty(document.fonts,'ready',{configurable:true,value:new Promise(()=>{})}));
  await page.goBack();
  await page.waitForFunction(()=>QabasNavigation.restoring);
  const next=routes.locator('a[href="#simulation"]');
  await next.focus();
  await page.waitForFunction(()=>!QabasNavigation.restoring);
  assert(await next.evaluate(node=>node===document.activeElement));
  await page.evaluate(()=>{delete document.fonts.ready;});
  console.log('a newly focused control keeps focus while a history entry restores');
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  try{
    for(const [role,width,height] of [['student',390,740],['teacher',1366,820],['parent',768,800]]){
      const context=await browser.newContext({viewport:{width,height},hasTouch:width<1024,serviceWorkers:'block'});
      await context.addInitScript(role=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role})),role);
      const page=await context.newPage();
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      await routeCards(page,base,role);
      await page.locator('.qabas-skip-content').focus();
      const url=page.url();
      await page.keyboard.press('Enter');
      assert.equal(page.url(),url);
      assert(await page.evaluate(()=>document.activeElement.matches('#qabasMain,#detailView h2,#homeView h1')));
      if(role==='teacher'){
        await keepNewFocus(page,base);
        for(const grade of [4,8]) for(const subject of ['math','science']) await bank(page,base,grade,subject);
        await assessments(page,base);
      }
      await labs(page,base);
      if(role==='student') await standaloneGame(page,base);
      assert.deepEqual(errors,[]);
      console.log(role+' '+width+'x'+height+' passed');
      await context.close();
    }
    const context=await browser.newContext({viewport:{width:760,height:450}});
    await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const page=await context.newPage();
    await page.goto(base+'#timss4math');
    await page.evaluate(()=>navigator.serviceWorker.ready);
    if(!await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))) await page.reload();
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    // Fetch the current shell through the service worker so this test cannot pass on a retained DOM alone.
    await page.goto(base+'?source=app#timss4math');
    await expectScroll(page,0);
    assert.ok(await page.evaluate(()=>('QabasNavigation' in window)&&!navigator.onLine));
    await routeCards(page,base,'student');
    await labs(page,base);
    await context.close();
    console.log('offline app shell 760x450 passed');
  }finally{
    await browser.close();
    server.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
