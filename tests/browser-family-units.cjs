const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const errors=[];
  try {
    for(const [width,height,theme] of [[360,760,'light'],[768,960,'dark'],[1366,950,'light']]){
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme,hasTouch:width<800,reducedMotion:'reduce'});
      await context.addInitScript(theme=>{
        if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'parent'}));
        localStorage.setItem('qabas-appearance',theme);
      },theme);
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      const subjects=['timss4math','timss4science','timss8math','timss8science'];
      const go=route=>page.goto(base+'index.html#'+route);
      const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await go('guide');
      const guide=page.locator('#familyGuide');
      await guide.waitFor();
      assert.equal(await guide.locator('.qabas-route-cards > a').count(),4);
      const challenges=guide.locator('.family-challenges details');
      assert.equal(await challenges.count(),2);
      assert.equal(await challenges.locator('.qb-choice-card:visible').count(),0);
      await challenges.first().locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await challenges.first().locator('.qb-choice-card:visible').count(),4);
      assert.equal(await challenges.last().locator('.qb-choice-card:visible').count(),0);
      await challenges.first().locator('.qb-choice-card').nth(1).click();
      assert.match(await challenges.first().locator('.quiz-feedback').innerText(),/٤٠٥/);
      await challenges.last().locator('summary').click();
      await challenges.last().locator('.qb-choice-card').nth(1).click();
      assert.match(await challenges.last().locator('.quiz-feedback').innerText(),/كمّية الضوء/);
      await noOverflow();
      await guide.locator('a[href="#family-mastery"]').click();
      await page.getByRole('heading',{name:'رحلة ابني في التعلّم'}).waitFor();
      await page.locator('#detailView a[href="#mastery"]').click();
      const steps=page.locator('.family-steps li');
      await steps.first().waitFor();
      assert.equal(await steps.count(),6);
      assert.equal(await steps.locator('details[open]').count(),0);
      const practice=page.locator('#familyPractice');
      await practice.locator('summary').click();
      await practice.locator('.qb-choice-card').nth(2).click();
      assert.match(await practice.locator('.quiz-feedback').innerText(),/٢٤ قلمًا/);
      await noOverflow();
      await go('timss-about');
      const readiness=page.locator('.family-disclosure-grid details');
      await readiness.first().waitFor();
      assert.equal(await readiness.count(),4);
      assert.equal(await readiness.locator('[data-family-study-scope]:visible').count(),0);
      await readiness.nth(2).locator('summary').click();
      const track=page.locator('#familyStudyScope');
      for(const subject of subjects){
        await track.selectOption(subject);
        assert.equal(await readiness.locator('[data-family-study-scope]:visible').count(),1);
        assert.equal(await readiness.locator('[data-family-study-scope]:visible').getAttribute('data-family-study-scope'),subject);
      }
      await noOverflow();
      await page.getByRole('link',{name:'ابدأ التدريب مع ابنك'}).click();
      await page.locator('#detailView h3').getByText('اختر الصف والمادة').waitFor();
      await page.goto(base+'index.html#progress');
      await page.locator('.family-empty').waitFor();
      assert.equal(await page.locator('.family-panels').count(),0);
      await page.evaluate(subjects=>{
        QabasRoles.activate('student');
        for(const path of subjects){
          const question=qbCatalog(path).find(q=>q.options?.length&&Number.isInteger(q.answer));
          qbRecord(path,question,question.answer,'independent',Date.now());
        }
        QabasRoles.activate('parent');
        QabasRoles.save({welcomePending:false});
      },subjects);
      for(const subject of subjects) {
        await page.goto(base+'index.html#progress~family-'+subject);
        const board=page.locator('[data-performance]');
        await board.waitFor();
        const dashboard=page.locator('.family-progress');
        assert.deepEqual(await dashboard.locator('[data-family-section],[data-performance]').evaluateAll(nodes=>
          nodes.map(node=>node.dataset.familySection||'cognition')),['scope','summary','priorities','cognition','reports','log','certificate']);
        const summary=dashboard.locator('[data-family-section=summary]');
        const priorities=dashboard.locator('[data-family-section=priorities]');
        assert.equal(await summary.evaluate(node=>node.nextElementSibling?.dataset.familySection),'priorities');
        assert.equal(await dashboard.locator('[data-family-section=support]').count(),0);
        if(width>=768)assert(Math.abs((await summary.boundingBox()).width-(await priorities.boundingBox()).width)<2);
        assert.equal(await board.locator('.qperf-domain').count(),3);
        assert.ok(await board.getByText('لا توجد أدلة كافية',{exact:true}).count()>=2);
        assert.equal(await board.locator('.qperf-details[open]').count(),0);
        assert.equal(await board.locator('.qperf-unit:visible').count(),0);
        await board.getByText('تفاصيل أداء ابني',{exact:true}).click();
        assert(await board.getByRole('heading',{name:'مجالات المحتوى'}).isVisible());
        const units=board.locator('.qperf-unit:visible');
        assert(await units.count()>1);
        const unit=units.first();
        const icons=await units.locator(':scope > summary [data-topic-sheet]').evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasArt));
        assert(icons.length>1);
        assert.equal(new Set(icons).size,icons.length);
        assert.match(await units.locator(':scope > summary [data-topic-sheet]').first().evaluate(node=>getComputedStyle(node).backgroundImage),/qabas-(curriculum-units|topic-icons)\.webp/);
        await unit.locator('summary').focus();
        await page.keyboard.press('Enter');
        assert(await unit.locator('article').first().isVisible());
        await units.nth(1).locator('summary').click();
        assert.equal(await board.locator('.qperf-unit[open]').count(),1);
        assert.equal(await unit.getAttribute('open'),null);
        for(const term of ['1','2']){
          await board.locator('[data-qperf-term]').selectOption(term);
          const visible=await units.evaluateAll(nodes=>nodes.map(node=>node.dataset.qperfUnit));
          assert(visible.length&&visible.every(value=>value===term));
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        }
      }
      await page.goto(base+'index.html#progress~family-timss4math');
      const chart=page.locator('.family-trend');
      assert.equal(await chart.count(),0);
      const setAttempts=repeat=>page.evaluate(repeat=>{
        const path='timss4math';
        const rows=[0,1].map(index=>{
          const date=Date.UTC(2026,10,28+index),score=index*3;
          const items=Array.from({length:3},(_,i)=>({item:'fixture-'+(repeat?0:index)+'-'+i,skill:'1-1',domain:'الأعداد',
            cognitive:'المعرفة',difficulty:'متوسط',type:'اختيار من متعدد',correct:!!score,points:Number(!!score),max:1}));
          return {id:path,kind:'short',mode:'simulation',date,total:3,score,missed:[],
            comparisonSession:QabasMastery.session(items,{path,term:1,source:'short',date})};
        });
        QabasRoles.familyStores.learner.setItem('qabas-learning-attempts-v1',JSON.stringify(rows));
        route();
      },repeat);
      await setAttempts(true);
      assert.equal(await chart.count(),0);
      await setAttempts(false);
      assert.equal(await chart.count(),1);
      assert.equal(await chart.locator('meter').count(),2);
      await page.getByText('تحسّن مرصود · ١٠٠ نقطة مئوية.',{exact:true}).waitFor();
      await context.close();
      console.log(width,theme,'three domains, four pathways, both terms, unit artwork and keyboard navigation passed');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
