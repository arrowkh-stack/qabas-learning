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
      for(const subject of ['timss4math','timss4science','timss8math','timss8science']) {
        await page.goto(base+'index.html#progress~family-'+subject);
        const board=page.locator('[data-performance]');
        await board.waitFor();
        assert.equal(await board.locator('.qperf-domain').count(),3);
        assert.equal(await board.getByText('لم أتدرّب بعد',{exact:true}).count(),3);
        assert.equal(await board.locator('.qperf-details[open]').count(),0);
        assert.equal(await board.locator('.qperf-unit:visible').count(),0);
        await board.getByText('تفاصيل أدائي',{exact:true}).click();
        assert(await board.getByRole('heading',{name:'مجالات المحتوى'}).isVisible());
        const units=board.locator('.qperf-unit:visible');
        assert(await units.count()>1);
        const unit=units.first();
        const icons=await units.locator('[data-family-unit-art]').evaluateAll(nodes=>nodes.map(node=>node.dataset.familyUnitArt));
        assert(icons.length>1);
        assert.equal(new Set(icons).size,icons.length);
        assert.match(await units.locator('[data-family-unit-art]').first().evaluate(node=>getComputedStyle(node).backgroundImage),/qabas-curriculum-units.webp/);
        await unit.locator('summary').focus();
        await page.keyboard.press('Enter');
        assert(await unit.getByText('لا توجد إجابات مقوّمة مسجّلة.',{exact:true}).first().isVisible());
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
      await context.close();
      console.log(width,theme,'three domains, four pathways, both terms, unit artwork and keyboard navigation passed');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
