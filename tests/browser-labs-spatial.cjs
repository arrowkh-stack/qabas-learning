const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(!url.pathname.startsWith(scope)){res.writeHead(404).end();return;}
  const file=path.resolve(root,decodeURIComponent(url.pathname.slice(scope.length))||'index.html');
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function screenPoint(locator,svgX,svgY) {
  return locator.evaluate((node,[x,y])=>{
    const point=new DOMPoint(x,y).matrixTransform(node.getScreenCTM());
    return [point.x,point.y];
  },[svgX,svgY]);
}
async function drag(page,from,to){
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to,{steps:8});
  await page.mouse.up();
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_LABS_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    for(const [width,height] of [[360,740],[768,1024],[1440,900]]){
      const context=await browser.newContext({viewport:{width,height},hasTouch:width!==1440});
      await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      const open=async(course,id)=>{
        await page.goto(base+'index.html#qb-labs-'+course+'~review='+id);
        await page.locator('.q-lab-workspace').waitFor();
      };
      const host=page.locator('[data-spatial-host]');
      const canvas=host.locator('canvas');
      await open('timss8math','volume');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-pieces'),'24');
      const front=await canvas.screenshot();
      await canvas.press('ArrowLeft');
      assert(!(await canvas.screenshot()).equals(front));
      await host.getByRole('button',{name:'أضف طبقة'}).click();
      assert.equal(await canvas.getAttribute('data-pieces'),'36');
      assert.match(await page.locator('[data-reading]').innerText(),/٣٦ سم³/);
      await host.getByRole('button',{name:'افصل الطبقات'}).click();
      await host.getByText('زاوية العرض والتكبير',{exact:true}).click();
      await host.locator('[data-layer]').selectOption('0');
      assert.equal(await canvas.getAttribute('data-pieces'),'12');
      await host.getByRole('button',{name:'اعرض الرسم الثنائي'}).click();
      await page.locator('[data-visual] .q-lab-prism-view').waitFor();

      for(const id of ['solid-parts','pyramid-cone','surface-net','measure-sphere']){
        await open('timss8math',id);
        if(id==='surface-net')await host.getByRole('button',{name:'اعرض المجسّم'}).click();
        await canvas.waitFor();
        assert.equal(await host.getAttribute('data-renderer'),'webgl');
        if(id==='measure-sphere'){
          await host.getByRole('button',{name:'اعرض مقطعًا يمرّ بالمركز'}).click();
          await host.getByRole('button',{name:'أعد الكرة كاملة'}).waitFor();
        }
      }
      await open('timss4math','cube-measure');
      await canvas.waitFor();
      assert.equal(await canvas.getAttribute('data-pieces'),'12');
      await open('timss4science','matter-properties');
      await canvas.waitFor();
      await page.locator('#lab-control-1').selectOption('1');
      assert.match(await page.locator('[data-reading]').innerText(),/٤٠ جرامًا/);

      await open('timss4science','body-systems');
      const oxygen=page.locator('[data-oxygen-route]');
      await oxygen.locator('summary').click();
      await oxygen.getByRole('button',{name:'أنسجة الجسم'}).click();
      assert.equal(await oxygen.locator('li').count(),1);
      for(const node of ['الحويصلات في الرئتين','الدم الخارج من الرئتين','الجانب الأيسر من القلب','أنسجة الجسم']){
        await oxygen.getByRole('button',{name:node,exact:true}).click();
      }
      assert.equal(await oxygen.locator('li').count(),5);
      assert.match(await oxygen.locator('[data-oxygen-readout]').innerText(),/خلايا الجسم/);
      await oxygen.getByRole('button',{name:'أعد تتبّع المسار'}).click();
      assert.equal(await oxygen.locator('li').count(),1);

      await open('timss4science','habitat-adaptation');
      await host.getByRole('button',{name:'اعرض المجسّم'}).click();
      await canvas.waitFor();
      const turtle=await canvas.screenshot();
      await host.getByRole('button',{name:'الزعانف الخلفية'}).click();
      assert.match(await page.locator('[data-reading]').innerText(),/توجيه/);
      assert(!(await canvas.screenshot()).equals(turtle));
      if(process.env.QABAS_LABS_SCREENSHOTS&&width===1440) {
        await canvas.screenshot({path:path.join(process.env.QABAS_LABS_SCREENSHOTS,'qabas-turtle-model.jpg'),type:'jpeg',quality:88});
      }

      await open('timss4science','work-energy');
      await page.locator('[data-work-handle]').scrollIntoViewIfNeeded();
      const work=page.locator('[data-visual] svg');
      await drag(page,await screenPoint(work,157,84),await screenPoint(work,265,84));
      assert.equal(await page.locator('#lab-control-1').inputValue(),'6');
      assert.match(await page.locator('[data-reading]').innerText(),/٣٦ جول/);
      await open('timss4science','lens-focus');
      await page.locator('[data-lens-screen]').scrollIntoViewIfNeeded();
      const rayDiagram=page.locator('[data-visual] svg');
      await drag(page,await screenPoint(rayDiagram,154,44),await screenPoint(rayDiagram,202,44));
      assert.equal(await page.locator('#lab-control-1').inputValue(),'6');
      assert.match(await page.locator('[data-reading]').innerText(),/تلتقي الأشعة على الشاشة/);
      await open('timss8science','wave');
      const ruler=page.locator('[data-wave-ruler]');
      await ruler.locator('summary').click();
      await ruler.locator('[data-wave-range]').first().fill('1.5');
      await ruler.locator('[data-wave-range]').last().fill('7.5');
      await ruler.getByText('المسافة على المسطرة ٦ م.').waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      const content=page.locator('#qabasLabReview');
      if(await content.locator('[data-capture]').isVisible())await content.locator('[data-capture]').click();
      await content.locator('#lab-control-0').press('End');
      if(await content.locator('[data-capture]').isVisible())await content.locator('[data-capture]').click();
      await content.getByRole('button',{name:'استنتج',exact:true}).click();
      const comparison=content.locator('[data-comparison]');
      await comparison.locator('summary').click();
      assert.match(await comparison.locator('[data-comparison-output]').innerText(),/التردد/);
      await comparison.locator('[data-comparison-second]').selectOption('0');
      assert.match(await comparison.locator('[data-comparison-output]').innerText(),/مختلفتين/);
      await page.goto(base+'index.html#qb-labs-timss8science');
      const search=page.getByRole('searchbox',{name:'ابحث في مختبرات هذا الفصل'});
      await search.fill('تَرْكيز');
      await page.getByRole('link',{name:'تركيز محلول السكر'}).waitFor();
      assert.equal(await page.locator('.q-lab-cards a:visible').count(),1);
      await search.fill('نص غير موجود');
      assert.equal(await page.locator('.q-lab-cards a:visible').count(),0);
      await search.fill('');
      assert.equal(await page.locator('.q-lab-chapter[open]').count(),0);
      await context.close();
      console.log(width+'×'+height,'WebGL, specimens, drag and measuring tools verified');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
