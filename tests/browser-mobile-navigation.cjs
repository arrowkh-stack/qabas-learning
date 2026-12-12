const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const playwright=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..');
const scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const roles={
  student:[['تعلّم وأتقن','learning-hub~learn'],['الألعاب','games'],['تقدّمي','progress']],
  teacher:[['رفيق المعلم','teachers'],['التقويم','learning-hub~assessment-tools'],['التقارير','qb-teacher~class']],
  parent:[['رحلة ابني','progress'],['دعم ابني','guide'],['التقارير','progress~reports']]
};
const sizes=[[320,568],[390,844],[412,915],[768,1024],[844,390],[1366,768]];
const shotDir=process.env.QABAS_NAV_SHOTS;
const basename=(engine,role,width,height,theme)=>[engine,role,width+'x'+height,theme].join('-');

async function checkRole(browser,base,engine,role,theme,width,height){
  const mobile=width<=780||height<=500;
  const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  try {
    await context.addInitScript(({role,theme})=>{
      if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      if(!localStorage.getItem('qabas-appearance')) localStorage.setItem('qabas-appearance',theme);
    },{role,theme});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'#qabas-guide',{waitUntil:'domcontentloaded'});
    const tabs=page.locator('.qabas-mobile-tabs');
    await tabs.waitFor({state:mobile?'visible':'hidden'});
    assert.equal(await page.locator('qabas-floating-navigation').getAttribute('role'),'navigation');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('#homeLink').isVisible(),!mobile);
    if(!mobile) return;
    const title=basename(engine,role,width,height,theme);
    assert.deepEqual(await tabs.locator('button').allTextContents(),['الرئيسية',...roles[role].map(row=>row[0]),'المزيد']);
    await page.waitForFunction(()=>[...document.querySelectorAll('.qabas-mobile-tabs img')].every(img=>img.complete&&img.naturalWidth));
    const layout=await tabs.evaluate(el=>({
      rightToLeft:el.firstElementChild.getBoundingClientRect().left>el.lastElementChild.getBoundingClientRect().left,
      fits:document.documentElement.scrollWidth<=innerWidth+1,
      fixed:Math.abs(el.getBoundingClientRect().bottom-innerHeight)<=1,
      buttons:[...el.children].every(button=>button.offsetWidth>=44&&button.offsetHeight>=44),
    }));
    assert.deepEqual(layout,{rightToLeft:true,fits:true,fixed:true,buttons:true},title);
    if(shotDir) await page.screenshot({path:path.join(shotDir,title+'.png')});
    if(width!==390) return;
    await page.evaluate(()=>{window.qabasMobileTestSentinel=true;});
    for(const [label,route] of roles[role]){
      const tab=tabs.getByRole('button',{name:label,exact:true});
      await tab.click();
      await page.waitForFunction(({route,label})=>location.hash==='#'+route&&
        document.querySelector('.qabas-mobile-tabs [aria-current]')?.textContent===label,{route,label});
    }
    if (role==='student') {
      await page.evaluate(()=>goPage('qb-lessons-timss8science'));
      await page.waitForFunction(()=>location.hash==='#qb-lessons-timss8science'&&
        document.querySelector('.qabas-mobile-tabs [aria-current]')?.textContent==='تعلّم وأتقن');
      await tabs.getByRole('button',{name:'الألعاب',exact:true}).click();
      await page.goBack();
      await page.waitForURL('**/#qb-lessons-timss8science');
    }
    const current=page.url();
    const more=tabs.getByRole('button',{name:'المزيد'});
    const sheet=page.locator('.qabas-mobile-more');
    await more.click();
    await sheet.waitFor();
    for(const [label] of roles[role]) assert.equal(await sheet.getByRole('button',{name:label,exact:true}).count(),0);
    if(shotDir) await page.screenshot({path:path.join(shotDir,title+'-more.png')});
    await page.goBack();
    await sheet.waitFor({state:'hidden'});
    assert.equal(page.url(),current);
    await more.click();
    await sheet.waitFor();
    await page.touchscreen.tap(10,10);
    await sheet.waitFor({state:'hidden'});
    await more.click();
    await sheet.getByRole('button',{name:theme==='light'?'ليلي':'نهاري',exact:true}).click();
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),theme==='light'?'dark':'light');
    await page.keyboard.press('Escape');
    await sheet.waitFor({state:'hidden'});
    await more.click();
    await sheet.getByRole('button',{name:'البحث في المنصة',exact:true}).click();
    await page.locator('#qabasSearchDialog[open]').waitFor();
    await tabs.waitFor({state:'hidden'});
    await page.keyboard.press('Escape');
    await tabs.waitFor();
    assert.ok(await page.evaluate(()=>window.qabasMobileTestSentinel));
    await page.emulateMedia({media:'print'});
    await tabs.waitFor({state:'hidden'});
    await page.emulateMedia({media:'screen'});
    await tabs.waitFor();
    await more.click();
    await sheet.getByRole('button',{name:'تغيير المسار',exact:true}).click();
    await page.waitForURL('**/#qabas-roles');
    await tabs.waitFor({state:'hidden'});
    assert.deepEqual(errors,[],title);
  } finally {
    await context.close();
  }
}

async function checkActivities(browser,base) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const page=await context.newPage();
    const tabs=page.locator('.qabas-mobile-tabs');
    await page.goto(base+'#qb-games-timss4math',{waitUntil:'domcontentloaded'});
    await tabs.waitFor();
    await page.locator('#detailView').getByRole('link',{name:'جولة النجوم'}).click();
    await page.locator('.game-help[open]').getByRole('button',{name:'فهمت طريقة اللعب'}).click();
    await tabs.waitFor();
    await page.getByRole('button',{name:'ابدأ اللعب الآن',exact:true}).click();
    await page.locator('#challengeBody[data-floating-activity="games"]').waitFor();
    await tabs.waitFor({state:'hidden'});
    await page.goBack();
    await tabs.waitFor();
    for (const game of ['bahrain-knowledge-drive','number-treasures']) {
      await page.goto(base+'games/'+game+'.html',{waitUntil:'domcontentloaded'});
      const help=page.locator('.game-help[open]');
      await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
      await tabs.waitFor();
      await page.getByRole('button',{name:'ابدأ اللعب الآن',exact:true}).click();
      await page.locator('#dive:not(.hidden),#play:not(.hidden)').first().waitFor();
      await tabs.waitFor({state:'hidden'});
    }
    await page.goto(base+'#grade4-math-bank',{waitUntil:'domcontentloaded'});
    const bank=page.locator('.assessment-bank');
    const search=bank.getByRole('searchbox');
    await search.focus();
    await tabs.waitFor({state:'hidden'});
    await search.blur();
    await tabs.waitFor();
    await bank.locator('[data-assessment-mode="simulation"]').evaluate(el=>el.click());
    await page.locator('#challengeBody[data-floating-activity="simulation"]').waitFor();
    await tabs.waitFor({state:'hidden'});
    await page.locator('.exam-cancel-trigger').click();
    await page.locator('.exam-cancel-confirm').click();
    await bank.waitFor();
    await tabs.waitFor();
    await page.goto(base+'#qb-labs-timss4math~review=area',{waitUntil:'domcontentloaded'});
    const fullscreen=page.locator('[data-full]');
    await page.locator('[data-experiment="area"]').waitFor();
    if (await fullscreen.isVisible()) {
      await fullscreen.click();
      await page.waitForFunction(()=>Boolean(document.fullscreenElement));
      await tabs.waitFor({state:'hidden'});
      await page.evaluate(()=>document.exitFullscreen());
      await tabs.waitFor();
    }
  } finally {
    await context.close();
  }
}

async function checkOffline(browser,base) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await context.addInitScript(()=>{
      localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
      if(!localStorage.getItem('qabas-learning-attempts-v1')) localStorage.setItem('qabas-learning-attempts-v1','[]');
    });
    const page=await context.newPage();
    await page.goto(base+'#qabas-guide');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:120000});
    const caches=await page.evaluate(()=>window.caches.keys());
    const version=fs.readFileSync(path.join(root,'service-worker.js'),'utf8').match(/^const version='([^']+)'/)[1];
    assert.ok(caches.some(name=>name.endsWith(':'+version)),caches.join(', '));
    await context.setOffline(true);
    await page.reload();
    const tabs=page.locator('.qabas-mobile-tabs');
    await tabs.waitFor();
    await tabs.getByRole('button',{name:'تقدّمي',exact:true}).click();
    await page.waitForURL('**/#progress');
    assert.equal(await page.evaluate(()=>localStorage.getItem('qabas-learning-attempts-v1')),'[]');
    assert.ok(await tabs.locator('img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth)));
  } finally {
    await context.close();
  }
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const engine=process.env.QABAS_BROWSER||'chromium';
  const browser=await playwright[engine].launch({executablePath:process.env.QABAS_BROWSER_EXE});
  try {
    if(shotDir) fs.mkdirSync(shotDir,{recursive:true});
    for(const [width,height] of sizes) for(const theme of ['light','dark']) for(const role of Object.keys(roles)) {
      await checkRole(browser,base,engine,role,theme,width,height);
      console.log(engine,width,height,theme,role);
    }
    await checkActivities(browser,base);
    console.log(engine,'focused activities');
    if(engine==='chromium') {
      await checkOffline(browser,base);
      console.log(engine,'offline service worker and navigation');
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
