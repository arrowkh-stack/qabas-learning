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

const course='timss8science';
const shared=[
  ['qb-diagnostic-'+course,'#qmdPlanner'],
  ['qb-lessons-'+course+'~view=concept','#qbConcept:visible'],
  ['qb-lessons-'+course+'~view=practice','#qbIndependentExercise:visible'],
  ['qb-mistakes-'+course,'.qb-page'],
  ['qb-labs-'+course,'#qabasLabReview .q-lab-directory'],
];
const routes=role=>[...shared,
  role==='teacher'?['qb-games-'+course,'.game-card-grid']:['qb-daily-'+course,'#qbStudy[data-question]'],
  ['grade8-science-bank~intent=simulation','.assessment-bank'],
  role==='teacher'?['qb-teacher~class','#qbTeachContent']:role==='parent'?
    ['progress~family-'+course,'.family-progress']:['progress~subject-'+course,'.qprogress-page'],
  role==='teacher'?['qb-teacher~interventions','#qbTeachContent']:['qb-map-'+course,'#qbMapRows']
];

async function journey(page,base,role){
  const route=role==='parent'?'family-mastery':'mastery';
  await page.goto(base+'#'+route);
  const map=page.locator('#qabasMasteryMap');
  await map.waitFor();
  const scope=map.locator('#masterySubject');
  const cards=map.locator('[data-mastery-step]');
  assert.equal(await map.locator('.q-mastery-phases > li').count(),3);
  assert.deepEqual(await map.locator('.q-mastery-steps').evaluateAll(lists=>lists.map(el=>el.children.length)),[3,3,3]);
  assert.deepEqual(await cards.locator('.q-mastery-number').allTextContents(),['١','٢','٣','٤','٥','٦','٧','٨','٩']);
  const icons=await cards.locator('[data-qabas-art]').evaluateAll(arts=>arts.map(el=>el.dataset.qabasArt));
  assert.equal(new Set(icons).size,9);
  assert.equal(await scope.inputValue(),'');
  if(role==='student')assert.deepEqual(await map.locator('.q-mastery-phases h3').allTextContents(),['أستعدّ للتعلّم','أطوّر مهاراتي','أتقدّم نحو الإتقان']);
  await cards.first().press('Enter');
  const prompt=page.locator('.qabas-action-dialog[open]');
  await prompt.waitFor();
  await prompt.locator('[data-accept]').click();
  await prompt.getByText('اختر الصف والمادة أولًا.').waitFor();
  await prompt.locator('select').selectOption(course);
  await prompt.locator('[data-accept]').click();
  await page.locator('#qmdPlanner').waitFor();
  await page.goBack();
  await map.waitFor();
  assert.equal(await scope.inputValue(),course);

  const expected=routes(role);
  for(const path of ['timss4math','timss4science','timss8math',course]){
    await scope.selectOption(path);
    assert.equal(await cards.first().getAttribute('href'),'#qb-diagnostic-'+path);
    assert.equal(await cards.nth(4).getAttribute('href'),'#qb-labs-'+path);
  }
  for(let index=0;index<expected.length;index++){
    const [hash,marker]=expected[index];
    const card=cards.nth(index);
    assert.equal(await card.getAttribute('href'),'#'+hash);
    await card.click();
    await page.waitForURL(url=>url.hash==='#'+hash);
    await page.locator('#detailView '+marker).first().waitFor();
    await page.goBack();
    await map.waitFor();
    assert.equal(await scope.inputValue(),course);
  }
  const help=map.locator('#masteryScoreHelp');
  assert.equal(await help.evaluate(el=>el.open),false);
  await help.locator('summary').press('Enter');
  assert.match(await help.innerText(),/TIMSS 2027/);
  assert.equal(await help.evaluate(el=>el.open),true);
  await page.goto(base+'#'+route+'~subject=timss4math');
  await map.waitFor();
  await page.waitForFunction(()=>document.getElementById('masterySubject')?.value==='timss4math');
  const initialViewport=page.viewportSize();
  for(const [width,height] of [[320,700],[390,844],[768,960],[844,390],[1366,900]]){
    await page.setViewportSize({width,height});
    assert.ok(await map.evaluate(el=>{
      const steps=[...el.querySelectorAll('.q-mastery-steps')];
      return document.documentElement.scrollWidth<=innerWidth+1&&steps.every(list=>{
        const cards=[...list.querySelectorAll('a')].map(card=>card.getBoundingClientRect());
        return cards.every(card=>card.left>=0&&card.right<=innerWidth+1&&card.height>=44&&
          Math.abs(card.height-cards[0].height)<2&&Math.abs(card.width-cards[0].width)<2);
      });
    }),role+' '+width+'x'+height);
  }
  await page.setViewportSize(initialViewport);
}

async function guide(page,base,role){
  await page.goto(base+'#timss-about');
  const topics=page.locator('#detailView .family-disclosure-grid > details');
  await topics.first().waitFor();
  assert.equal(await topics.count(),4);
  assert.equal(await page.locator('#detailView details[open]').count(),0);
  await page.locator('#studyContent summary').click();
  await page.locator('#familyStudyScope').selectOption('timss8science');
  assert.equal(await page.locator('[data-family-study-scope]:visible').getAttribute('data-family-study-scope'),'timss8science');
  assert.equal(await page.locator('[data-family-study-scope]:visible .meter').count(),7);
  if(role==='teacher'){
    await page.goto(base+'#teachers');
    const guide=page.locator('.teacher-guide-grid');
    await guide.waitFor();
    assert.equal(await guide.locator('details[open]').count(),0);
    await guide.getByText('استخدم التدريب في الحصة',{exact:true}).click();
    assert.equal(await guide.locator('.training-choice:visible').count(),4);
    await guide.getByText('مراجع للمعلم',{exact:true}).click();
    assert.equal(await guide.locator('a[target="_blank"]:visible').count(),4);
  }
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  try{
    for(const [role,width,height,theme] of [['student',390,844,'light'],['parent',768,960,'dark'],['teacher',1366,900,'light']]){
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme,hasTouch:width<1000,serviceWorkers:'block',reducedMotion:'reduce'});
      await context.addInitScript(({role,theme})=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',theme);
      },{role,theme});
      const page=await context.newPage();
      const errors=[];page.on('pageerror',err=>errors.push(err.message));
      await journey(page,base,role);
      await guide(page,base,role);
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(role,width+'x'+height,theme,'nine destinations, course selection, history and guides passed');
    }
    const offline=await browser.newContext();
    await offline.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const page=await offline.newPage();
    await page.goto(base+'#mastery~subject='+course);
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await offline.setOffline(true);
    await page.reload();
    await page.locator('[data-mastery-step="2"]').click();
    await page.locator('#qbIndependentExercise:visible').waitFor();
    await offline.close();
    console.log('offline app can open independent practice from the map');
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
