const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
let localNetworkDisabled=false;
const server=http.createServer((req,res)=>{
  if(localNetworkDisabled) return res.writeHead(503).end();
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

async function main(){
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+scope+'index.html';
  try {
    for (const [width,theme] of [[390,'dark'],[768,'light'],[1366,'light']]) {
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme});
      await context.addInitScript(theme=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'teacher'}));
        localStorage.setItem('qabas-appearance',theme);
      },theme);
      const page=await context.newPage();
      const errors=[];page.on('pageerror',error=>errors.push(error.message));
      for (const pathId of ['timss4math','timss4science','timss8math','timss8science']) {
        const [,grade,subject]=/timss([48])(math|science)/.exec(pathId);
        await page.goto(url+'?source-check='+pathId+'#grade'+grade+'-'+subject+'-bank');
        const field=page.locator('[data-assessment-filter="origin"]');
        await field.waitFor({state:'attached',timeout:8000}).catch(error=>{ throw Error(pathId+': '+page.url()+' '+errors.join(' ')+' '+error.message); });
        const options=page.locator('.assessment-customization');
        assert.equal(await options.getAttribute('open'),null);
        await options.locator('summary').click();
        assert.deepEqual(await field.locator('option').allTextContents(),['جميع الأسئلة','الأسئلة الأصلية','الأسئلة التدريبية']);
        for (const category of ['original','practice','']) {
          await field.selectOption(category);
          assert.equal(await page.evaluate(id=>assessmentScopeFromFields(id).origin,pathId),category);
        }
        const info=await page.evaluate(id=>{
          const scope=assessmentReadScope(0,'',id), pool=assessmentScopedPool(scope);
          const sources=QabasQuestionSources;
          const results=['original','practice','review'].map(category=>pool.filter(item=>sources.classify(item)===category));
          const outcomes={};
          for(const [i,key] of ['original','practice'].entries()) {
            const filtered={...scope,origin:key};
            outcomes[key]=[assessmentScopedPool(filtered).length,results[i].length,
              assessmentScopedPool(filtered,'simulation').every(item=>sources.classify(item)===key),
              assessmentScopedPool(filtered,'worksheet').every(item=>sources.classify(item)===key)];
          }
          const questions=results.map(group=>group.find(assessmentCanGrade));
          const selected=questions.filter(Boolean).map(q=>q.id);
          renderWorksheet(id,0,questions.filter(Boolean));
          const chemicalChange=id==='timss8science'?sources.classify(pool.find(q=>q.id==='0-0')):null;
          return {outcomes,selected,counts:results.map(g=>g.length),chemicalChange};
        },pathId);
        for(const [actual,expected,exam,work] of Object.values(info.outcomes)) {
          assert.equal(actual,expected);
          assert.ok(exam&&work);
        }
        assert.equal(info.counts[2],0,pathId+' contains unclassified questions');
        if(pathId==='timss8science') assert.equal(info.chemicalChange,'practice');
        const badges=page.locator('.worksheet-page .assessment-origin');
        assert.deepEqual(await badges.allTextContents(),['سؤال أصلي','سؤال تدريبي']);
        assert.equal(await badges.locator('svg').count(),2);
        assert.deepEqual(await page.locator('.worksheet-key .assessment-origin').allTextContents(),['سؤال أصلي','سؤال تدريبي']);
        assert.equal(await page.locator('.assessment-source-meta,.assessment-source-links,[data-origin=review]').count(),0);
        for(const badge of await badges.all()) {
          const style=await badge.evaluate(el=>({display:getComputedStyle(el).display,direction:getComputedStyle(el).direction,
            color:getComputedStyle(el).color,bg:getComputedStyle(el).backgroundColor}));
          assert.ok(['inline-flex','flex'].includes(style.display));assert.equal(style.direction,'rtl');assert.notEqual(style.color,style.bg);
        }
        if(process.env.QABAS_SOURCE_PDF&&width===1366&&pathId==='timss8science') {
          const generated=await page.evaluate(async()=>{
            const content=document.querySelector('.worksheet-page');
            const bytes=await QabasReportPdf.documentPdf(content,{title:'الاختبار الورقي التجريبي',subject:'قَبَس'});
            return Array.from(new Uint8Array(await bytes.arrayBuffer()));
          });
          fs.writeFileSync(process.env.QABAS_SOURCE_PDF,Buffer.from(generated));
        }
        await page.evaluate(({pathId,selected})=>{
          const scope=assessmentReadScope(0,'',pathId);
          renderActivity('simulation',pathId,0,'filtered',false,scope);
          startChallenge(pathId,'simulation',0,'filtered',scope);
          Object.assign(challengeState,{questions:selected.map(id=>qbQuestion(pathId,id)),answers:[],i:0,finished:false});
          drawChallenge();
        },{pathId,selected:info.selected});
        await page.locator('#challengeBody .assessment-origin').filter({hasText:'سؤال أصلي'}).waitFor();
        await page.evaluate(()=>{challengeState.i=1;drawChallenge()});
        await page.locator('#challengeBody .assessment-origin').filter({hasText:'سؤال تدريبي'}).waitFor();
        assert.equal(await page.locator('#challengeBody .assessment-source-meta').count(),0);
      }
      assert.deepEqual(errors,[]);
      console.log(width+' '+theme+': all four banks, filters, practice badges, exams and paper keys');
      if (width===1366) {
        await page.waitForFunction(()=>navigator.serviceWorker.controller);
        const cacheUrl=new URL('qabas-question-source.js?v=unified-sources',url).href;
        assert.ok(await page.evaluate(async asset=>Boolean(await caches.match(asset)),cacheUrl));
        localNetworkDisabled=true;
        try {
          await page.goto(url+'#grade8-science-bank');
          assert.equal(await page.evaluate(()=>{
            const pool=assessmentScopedPool(assessmentReadScope(0,'','timss8science'));
            return QabasQuestionSources.classify(pool.find(q=>q.id==='0-0'));
          }),'practice');
          await page.locator('[data-bank-chapter]').first().click();
          assert.ok(await page.locator('#science4LessonCards').isVisible());
          const versionedAssets=['qabas-cards.css?v=route-pairs','qabas-theme.css?v=bank-hierarchy',
            'qabas-icons.js?v=subject-icons','qabas-family.js?v=subject-icons'];
          for(const asset of versionedAssets){
            assert.ok(await page.evaluate(async url=>Boolean(await caches.match(url)),new URL(asset,url).href));
          }
          console.log('updated source classification and bank hierarchy loaded offline');
        } finally {
          localNetworkDisabled=false;
        }
      }
      await context.close();
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
