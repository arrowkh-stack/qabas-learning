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
const totals={timss4math:[99,0],timss4science:[20,0],timss8math:[83,2],timss8science:[20,8]};
const statusKeys=['all','master','reinforce','support','thin','neutral'];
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
      page.on('pageerror',e=>errors.push(e.message));
      const go=path=>page.goto(base+'index.html#progress~family-'+path);
      const board=page.locator('[data-mastery-layout=units]');
      await go('timss4math');
      await board.waitFor();
      assert.equal(await board.locator('[data-mastery-skill]').count(),0);
      const assess=board.getByRole('button',{name:'تقييم المهارات التي لم تُقيّم بعد'});
      assert(await assess.isVisible());
      await board.locator('[data-mastery-filter=master]').click();
      assert(await board.locator('.qmaster-filter-status').isVisible());
      assert.equal(await board.locator('[data-family-unit]:visible').count(),0);
      await assess.click();
      await page.locator('#qmdPlanner').waitFor();
      await go('timss4math');
      await page.evaluate(()=>{
        const rows=[];
        for(const path of QabasDiagnostics.subjects){
          const blocks=qbPathSkills(path).flatMap(skill=>{
            if(!skill.chapterId) return [];
            const seen=new Set();
            const items=skill.items.filter(item=>{
              const aliases=QabasMastery.aliases(item);
              if(aliases.some(alias=>seen.has(alias))||QabasMastery.skill(qbAssessmentQuestion(path,item.id))!==skill.key) return false;
              aliases.forEach(alias=>seen.add(alias));
              return true;
            });
            return items.length>=3?[{skill,items}]:[];
          });
          assertSeed(path,blocks.length);
          for(const [i,source] of blocks.slice(0,4).entries()){
            for(const [j,item] of source.items.slice(0,i===3?1:3).entries()) {
              rows.push({path,item:item.id,skill:source.skill.key,date:Date.now()+i*10+j,
                origin:'independent',correct:i===0||i===1&&j<2||i===3,hint:false});
            }
          }
        }
        QabasRoles.familyStores.learner.setItem('qabas-next-v1-evidence',JSON.stringify(rows));
        function assertSeed(path,count) {if(count<4) throw Error('Insufficient fixture for '+path);}
      });
      await page.reload();
      for(const [path,[documented,extra]] of Object.entries(totals)) {
        await go(path);
        await board.locator('[data-unit-chapter]').first().waitFor();
        const expected=await page.evaluate(path=>{
          const data=QabasProgress.family().collect().data;
          const evidence=qbMasteryBook(path,data);
          return qbPathSkills(path).map(row=>({id:row.key,term:row.semester||0,chapter:row.chapterId||0,
            status:QabasMastery.assessment(evidence.get(row.key)||[]).status}));
        },path);
        assert.equal(expected.length,documented+extra);
        assert.equal(expected.filter(row=>!row.term||!row.chapter).length,extra);
        assert.equal(await board.locator('[data-mastery-skill]').count(),0,path);
        const badgeTotal=await board.locator('[data-unit-total]').evaluateAll(nodes=>nodes.reduce((total,node)=>total+Number(node.dataset.unitTotal),0));
        assert.equal(badgeTotal,documented,path);
        const buttons=board.locator('[data-unit-chapter]');
        const iconNames=await buttons.locator('[data-family-unit-art]').evaluateAll(nodes=>nodes.map(node=>node.dataset.familyUnitArt));
        assert.equal(iconNames.length,await buttons.count(),path);
        assert.equal(new Set(iconNames).size,iconNames.length,path);
        const identifiers={timss4math:['place-value','fractions'],timss4science:['solar-system','pond-ecosystem'],
          timss8math:['equations','chance'],timss8science:['circulation','waves-optics']};
        assert(identifiers[path].every(name=>iconNames.includes(name)),path);
        assert.match(await buttons.locator('[data-family-unit-art]').first().evaluate(node=>getComputedStyle(node).backgroundImage),
          /qabas-curriculum-units\.webp/);
        const panel=board.locator('#family-unit-skills');
        const trend=page.locator('.family-insights').getByRole('heading',{name:'تطوّر الأداء',exact:true}).locator('..');
        const baseline=(await trend.boundingBox()).height;
        const inspections=width===1366?await buttons.count():2;
        for(let i=0;i<inspections;i++){
          const unit=buttons.nth(i);
          const info=await unit.evaluate(node=>[Number(node.dataset.unitTerm),Number(node.dataset.unitChapter)]);
          await unit.click();
          assert.equal(await board.locator('[data-family-unit][aria-expanded=true]').count(),1);
          const actual=await panel.locator('[data-mastery-skill]').evaluateAll(nodes=>nodes.map(node=>node.dataset.masterySkill));
          assert.deepEqual(actual,expected.filter(row=>row.term===info[0]&&row.chapter===info[1]).map(row=>row.id));
          assert(Math.abs((await trend.boundingBox()).height-baseline)<=1);
        }
        await buttons.nth(inspections-1).click();
        assert.equal(await panel.isVisible(),false);
        if(extra) {
          await board.locator('[data-family-unit=extra]').click();
          assert.equal(await panel.locator('[data-mastery-skill]').count(),extra);
        }
        for(const key of statusKeys) {
          const filter=board.locator('[data-mastery-filter="'+key+'"]').first();
          await filter.click();
          const relevant=expected.filter(row=>key==='all'||row.status===key);
          assert(relevant.length>0,path+':'+key);
          const unitKeys=await buttons.evaluateAll(nodes=>nodes.filter(node=>!node.hidden)
            .map(node=>Number(node.dataset.unitTerm)+':'+Number(node.dataset.unitChapter)));
          assert.deepEqual(unitKeys,[...new Set(relevant.filter(row=>row.term&&row.chapter).map(row=>row.term+':'+row.chapter))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})));
          if(key!=='all'){
            const localized=new Intl.NumberFormat('ar-BH-u-nu-arab');
            const visible=buttons.filter({visible:true});
            for(const unit of await visible.all()){
              const [term,chapter]=await unit.evaluate(node=>[Number(node.dataset.unitTerm),Number(node.dataset.unitChapter)]);
              const n=relevant.filter(row=>row.term===term&&row.chapter===chapter).length;
              assert.equal(await unit.locator('.family-unit-match').innerText(),'مهارات مطابقة: '+localized.format(n));
            }
            const first=visible.first();
            if(await first.count()){
              if(await first.getAttribute('aria-expanded')!=='true') await first.click();
              assert.deepEqual(await panel.locator('[data-mastery-status]').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.masteryStatus))]),[key]);
              assert(await panel.locator('.qmd-actions [data-role-route]').first().isVisible());
            }
          }
        }
        await board.locator('[data-mastery-filter=all]').first().click();
        for(const term of [1,2]){
          await page.locator('[data-family-unit-term]').selectOption(String(term));
          assert.equal(await buttons.filter({visible:true}).count(),await buttons.count());
          assert.equal(await buttons.evaluateAll(nodes=>nodes.reduce((total,node)=>total+Number(node.dataset.unitTotal),0)),
            expected.filter(row=>row.term===term).length);
          assert.equal(await panel.isVisible(),false);
        }
        assert(await board.getByRole('button',{name:'تشخيص مهارات أختارها'}).isVisible());
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      }
      if(width===360) {
        await page.evaluate(()=>navigator.serviceWorker.ready);
        await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
        await context.setOffline(true);
        await go('timss4math');
        await board.locator('[data-family-unit-art="place-value"]').waitFor();
        const cached=await page.evaluate(async()=>{
          const response=await fetch('./icons/qabas-curriculum-units.webp');
          return response.ok&&(await response.arrayBuffer()).byteLength>1000;
        });
        assert(cached);
      }
      console.log(width,theme,'four pathways, terms, counts, filters, unit artwork, skills and stable trend height pass');
      await context.close();
    }
    assert.deepEqual(errors,[]);
  }finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
