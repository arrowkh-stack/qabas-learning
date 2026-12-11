const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'), mount='/qabas-learning/';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
  '.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2',
  '.webmanifest':'application/manifest+json'};
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    response.writeHead(404).end();return;
  }
  response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+mount+'index.html';
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const errors=[];
  let subjects=0,grades=0,links=0;
  try{
    for(const role of ['student','parent','teacher']){
      for(const [width,height,theme] of [[320,760,'dark'],[768,960,'system'],[1366,850,'light']]){
        const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,colorScheme:'dark'});
        await context.addInitScript(({role,theme})=>{
          if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
          localStorage.setItem('qabas-appearance',theme);
        },{role,theme});
        const page=await context.newPage();
        page.setDefaultTimeout(12000);
        page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
        const go=route=>page.goto(base+'#'+route);
        for(const grade of ['4','8']){
          await go('timss'+grade);
          const pick=page.locator('.subject-picker .home-card');
          await pick.first().waitFor();
          assert.deepEqual(await pick.evaluateAll(cards=>cards.map(card=>card.hash)),['#timss'+grade+'math','#timss'+grade+'science']);
          const headerArt=page.locator('#detailView .qv2-context-art');
          assert.equal(await headerArt.count(),1);
          assert.equal(await headerArt.getAttribute('aria-hidden'),'true');
          assert.equal(await pick.locator('img').count(),0);
          grades++;
          for(const subject of ['math','science']){
            const id='timss'+grade+subject;
            const choice=page.locator('.subject-picker .home-card[href="#'+id+'"]');
            if(width<900) await choice.tap();
            else await choice.press('Enter');
            const landing=page.locator('.qpath');
            await landing.waitFor();
            assert.equal(await page.evaluate(()=>location.hash),'#'+id);
            assert.match(await page.locator('.qpath-heading h2').textContent(),subject==='math'?/^الرياضيات/:/^العلوم/);
            assert.equal(await landing.locator('[data-subject-resume]').count(),0);
            assert.equal(await landing.locator('.qabas-route-cards img').count(),0);
            assert.equal(await landing.locator('[href*="qb-daily"]').count(),role==='student'?1:0);
            const cards=landing.locator('.qabas-route-cards > a');
            const cardCount=role==='teacher'?5:role==='parent'?3:6;
            assert.equal(await cards.count(),cardCount);
            assert.equal(await cards.evaluateAll(nodes=>new Set(nodes.map(node=>node.hash)).size),cardCount);
            assert(await cards.evaluateAll(nodes=>nodes.every(node=>{
              const box=node.getBoundingClientRect();
              return box.left>=0 && box.right<=innerWidth;
            })),`${role} ${width}px ${id}`);
            assert(await page.evaluate(()=>document.scrollingElement.scrollWidth<=innerWidth));
            assert.equal(await landing.locator('a[href="#qb-teacher"]').count(),role==='teacher'?1:0);
            assert.equal(await landing.locator('a[href^="#progress~family-"]').count(),role==='parent'?1:0);
            assert.equal(await landing.locator('[data-role-route^="progress~subject-"]').count(),role==='student'?1:0);
            assert.equal(await landing.locator('.qpath-board details[open]').count(),0);
            assert(await cards.evaluateAll(nodes=>nodes.every(node=>node.querySelector('.icon [data-qabas-art], .icon[data-qabas-art]'))));
            if(process.env.QABAS_SUBJECT_SCREEN_DIR && subject==='math' && grade==='4'){
              await page.locator('#detailView').screenshot({path:path.join(process.env.QABAS_SUBJECT_SCREEN_DIR,`${role}-${width}.png`)});
            }
            if(width===768){
              for(const [href,marker] of [
                ['qb-lessons-'+id,'.qb-companion-picker'],
                ['grade'+grade+'-'+subject+'-bank~intent=simulation','.assessment-intent'],
                ['grade'+grade+'-'+subject+'-bank~intent=worksheet','.assessment-intent'],
                ['qb-games-'+id,'a[href="#games-'+id+'"]'],
                ['qb-labs-'+id,'#qabasLabReview nav'],
                ...(role==='parent'?[['progress~family-'+id,'.family-progress']]:
                  role==='student'?[['progress~subject-'+id,'a[href="#qb-map-'+id+'"]']]:[['qb-teacher','.qb-teacher']])
              ]){
                const link=landing.locator('a[href="#'+href+'"],[data-role-route="'+href+'"]');
                if(!(await link.isVisible())) await landing.locator('.qpath-board details summary').click();
                await link.click();
                await page.locator('#detailView '+marker).first().waitFor();
                await page.goBack();
                await landing.waitFor();
                links++;
              }
              if(role==='teacher'){
                const worksheet=landing.locator('[data-role-route="qb-teacher-worksheet~'+id+'"]');
                if(!await worksheet.isVisible())await landing.locator('.qpath-board details summary').click();
                await worksheet.click();
                assert.equal(await page.locator('#qbWorksheetSetup [name=path]').inputValue(),id);
                await page.goBack();
                await landing.waitFor();
              }
            }
            subjects++;
            await landing.locator('.crumbs button').nth(1).click();
            await pick.first().waitFor();
          }
        }
        if(role==='student' && width===768){
          await go('qb-lessons-timss4math');
          const menu=page.locator('.qb-companion-picker');
          await menu.locator('[data-companion-chapter]').first().click();
          await menu.locator('[data-companion-lesson]:visible').nth(1).click();
          const selected=await page.locator('#qbJourney').getAttribute('data-skill');
          await go('timss4math');
          await page.locator('[data-subject-resume]').getByText('تابع درسَك',{exact:true}).click();
          assert.equal(await page.locator('#qbJourney').getAttribute('data-skill'),selected);
          await page.locator('.qb-companion-settings summary').click();
          await page.locator('.qb-settings').waitFor();
          await page.locator('[data-companion-tool=challenge]').click();
          await page.getByRole('button',{name:'ابدأ التدريب',exact:true}).click();
          await page.locator('#challengeBody .challenge-counter').waitFor();
          await go('simulation-timss4science~term=1&count=5');
          const before=await page.locator('#challengeBody .challenge-counter').textContent();
          await page.getByRole('button',{name:'تخطَّ السؤال',exact:true}).click();
          const saved=await page.locator('#challengeBody .challenge-counter').textContent();
          assert.notEqual(saved,before);
          await go('timss8science');
          await page.getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
          await page.locator('.qpath').waitFor();
          assert.equal(await page.locator('[data-subject-resume]').count(),0);
          await go('timss4science');
          await page.locator('[data-subject-resume]').getByText('استأنف الاختبار الإلكتروني',{exact:true}).click();
          await page.locator('#challengeBody .challenge-counter').waitFor();
          assert.equal(await page.locator('#challengeBody .challenge-counter').textContent(),saved);
          await go('timss-about');
          await page.getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
          await page.locator('#studyContent summary').click();
          const studyScope=page.locator('#familyStudyScope');
          for(const id of ['timss4math','timss4science','timss8math','timss8science']){
            await studyScope.selectOption(id);
            assert.equal(await page.locator('[data-family-study-scope]:visible').getAttribute('data-family-study-scope'),id);
          }
        }
        await context.close();
      }
    }
    assert.deepEqual(errors,[]);
    console.log(`${subjects} subject views, ${grades} grade pickers and ${links} feature openings passed across all roles.`);
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
