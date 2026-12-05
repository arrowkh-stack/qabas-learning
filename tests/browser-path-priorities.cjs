const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
const previous=process.env.QABAS_PATH_BASELINE;
const snapshots=process.env.QABAS_PATH_SNAPSHOTS;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const match=/^\/(before|after)\/qabas-learning\/(.*)$/.exec(decodeURIComponent(url.pathname));
  if(!match) return res.writeHead(404).end();
  const [,build,relative]=match;
  const asset=relative||'index.html';
  let file=path.resolve(root,asset);
  if(!file.startsWith(root+path.sep)) return res.writeHead(404).end();
  if(build==='before' && previous && ['index.html','qabas-family.js','qabas-family.css'].includes(asset)){
    file=path.resolve(previous,asset);
  }
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

const paths=['timss4math','timss4science','timss8math','timss8science'];
const roles=['student','parent','teacher'];
const widths=[390,768,1366];
async function inspect(page) {
  await page.locator('#detailView.active h2').first().waitFor();
  return page.evaluate(async()=>{
    await document.fonts.ready;
    const detail=document.getElementById('detailView');
    const visible=selector=>Array.from(detail.querySelectorAll(selector)).filter(element=>
      element.getClientRects().length&&!element.matches('details:not([open]) :not(summary,summary *)'));
    return {height:Math.round(detail.getBoundingClientRect().height),
      cards:visible('.card,.qabas-game-card,.learning-box,.qb-journey-card').length,
      controls:visible('button,a,summary').length};
  });
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const results=[];
  try {
    await Promise.all(widths.map(async width=>{
      for(const theme of ['light','dark']){
        for(const role of roles){
          const context=await browser.newContext({viewport:{width,height:850},hasTouch:width<900,serviceWorkers:'block'});
          await context.addInitScript(({role,theme})=>{
            localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
            localStorage.setItem('qabas-appearance',theme);
          },{role,theme});
          const page=await context.newPage();
          const errors=[];
          page.on('pageerror',error=>errors.push(error.message));
          for(const subject of paths){
            const record={width,theme,role,subject};
            if(previous){
              await page.goto(base+'/before/qabas-learning/#'+subject);
              record.before=await inspect(page);
            }
            await page.goto(base+'/after/qabas-learning/#'+subject);
            record.after=await inspect(page);
            assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
            const board=page.locator('.qpath-board');
            assert.ok(await board.isVisible());
            assert.equal(await board.locator('.qabas-route-cards').locator('xpath=ancestor::details').count(),0);
            assert.equal(await page.locator('.qb-journey-card').count(),0);
            assert.equal(await page.locator('#pathSkills').getAttribute('open'),null);
            assert.equal(await page.locator('#pathChallenge #challengeBody').textContent(),'');
            const cards=board.locator('.qabas-route-cards > a');
            const hrefs=await cards.evaluateAll(links=>links.map(link=>link.hash));
            assert.equal(new Set(hrefs).size,hrefs.length);
            assert.equal(await cards.locator('.icon:empty').count(),0);
            assert.equal(hrefs[0],role==='parent'?'#progress~family-'+subject:
              role==='teacher'?'#qb-teacher':'#qb-lessons-'+subject);
            assert.ok(hrefs.some(href=>href.includes('intent=worksheet')));
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
            if(snapshots&&theme==='light'&&subject==='timss4math'&&width===widths[roles.indexOf(role)]) {
              await page.screenshot({path:path.join(snapshots,role+'.png'),fullPage:true});
            }
            if(theme==='light'){
              await page.locator('#pathSkills summary').click();
              assert.ok(await page.locator('#pathSkills .meter').first().isVisible());
              await page.locator('#pathSkills summary').click();
              await cards.first().click();
              await page.waitForFunction(expected=>location.hash===expected,hrefs[0]);
              if(role==='parent') await page.locator('.family-progress').waitFor();
              if(role==='teacher') await page.locator('#qbTeachContent').waitFor();
              if(role==='student') await page.locator('#qbLessonSelect').waitFor({state:'attached'});
            }
            results.push(record);
          }
          assert.deepEqual(errors,[]);
          await context.close();
        }
      }
    }));
    if(previous) {
      const table=widths.map(width=>{
        const rows=results.filter(row=>row.width===width);
        const mean=(build,key)=>Math.round(rows.reduce((sum,row)=>sum+row[build][key],0)/rows.length);
        return {width,height:[mean('before','height'),mean('after','height')],
          cards:[mean('before','cards'),mean('after','cards')],controls:[mean('before','controls'),mean('after','controls')]};
      });
      console.log(JSON.stringify(table));
    }
    const page=await browser.newPage({serviceWorkers:'block'});
    await page.addInitScript(()=>localStorage.setItem('qabas-roles-v1','{"role":"student"}'));
    const local=base+'/after/qabas-learning/';
    await page.goto(local+'#timss4math');
    await page.locator('#pathChallenge summary').click();
    await page.locator('#pathChallenge .challenge-counter').waitFor();
    await page.goto(local+'#simulation-timss4math~term=0&count=5');
    await page.locator('.exam-finish-trigger').waitFor();
    await page.goto(local+'#timss4math');
    await page.getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
    await page.locator('.qb-journey-card').getByRole('link',{name:'استأنف الاختبار الإلكتروني'}).click();
    await page.locator('#challengeBody').getByRole('button',{name:'استئناف',exact:true}).click();
    await page.locator('.exam-finish-trigger').waitFor();
    await page.goto(local+'#timss8science');
    await page.getByRole('button',{name:'مغادرة الاختبار',exact:true}).click();
    await page.locator('.qpath-board').waitFor();
    assert.equal(await page.locator('.qb-journey-card').count(),0);
    console.log(results.length+' subject, role, viewport and theme combinations passed');
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
