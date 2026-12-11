const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const filename=path.resolve(root,decodeURIComponent(url.pathname.slice(scope.length))||'index.html');
  if(!url.pathname.startsWith(scope)||!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){
    res.writeHead(404).end();return;
  }
  res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream'});
  fs.createReadStream(filename).pipe(res);
});
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_LABS_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  try {
    for(const [width,height,color,touch,reducedMotion] of [
      [360,740,'light',true,'no-preference'],[740,360,'dark',true,'reduce'],
      [768,1024,'dark',true,'no-preference'],[1440,900,'light',false,'no-preference'],[1920,1080,'dark',false,'reduce']
    ]){
      const context=await browser.newContext({viewport:{width,height},colorScheme:color,hasTouch:touch,reducedMotion});
      await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const open=async(course,id)=>{
        await page.goto(base+'index.html#qb-labs-'+course+'~review='+id);
        await page.locator('.q-lab-workspace').waitFor()
      };
      const root=page.locator('#qabasLabReview'),reading=root.locator('[data-reading]');
      const record=root.locator('[data-capture]');
      await open('timss4science','water');
      const temperature=root.locator('#lab-control-0'),lab=root.locator('[data-water]');
      const canvas=lab.locator('canvas');
      await canvas.evaluate(node=>window.qabasTestWaterCanvas=node);
      if(reducedMotion==='reduce')assert.equal(await lab.locator('[data-water-pause]').getAttribute('aria-pressed'),'true');
      await temperature.fill('-12');
      assert.match(await reading.innerText(),/ثلج/);
      await temperature.fill('100');
      assert.match(await reading.innerText(),/ماء وبخار/);
      const previous=await reading.innerText();
      await lab.locator('[data-heat="-1"]').click();
      await page.waitForFunction(old=>document.querySelector('[data-reading]').textContent!==old,previous,{timeout:4000});
      assert.equal(await lab.getAttribute('data-temperature'),'100');
      await lab.locator('[data-heat="0"]').click();
      assert(await canvas.evaluate(node=>node===window.qabasTestWaterCanvas));
      await temperature.fill('0');
      assert.match(await reading.innerText(),/ثلج وماء/);
      await record.click();
      await temperature.fill('55');
      await record.click();
      await root.getByRole('button',{name:'استنتج',exact:true}).click();
      assert.equal(await root.locator('[data-log] li').count(),2);
      await root.getByText('ملاحظاتي',{exact:true}).click();
      await root.getByRole('button',{name:'أعد هذه الإعدادات'}).first().click();
      assert.match(await reading.innerText(),/ثلج وماء/);
      await root.getByRole('button',{name:'أعد التجربة',exact:true}).click();
      await page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'إعادة التجربة',exact:true}).click();
      await root.locator('[data-temperature="20"]').waitFor();
      assert.equal(await lab.getAttribute('data-temperature'),'20');

      await open('timss4science','kingdom-evidence');
      await root.getByRole('button',{name:'عيش الغراب',exact:true}).click();
      assert.equal(await root.locator('input[type=range]').count(),0);
      await page.waitForFunction(()=>document.querySelector('.q-organism-photo img')?.naturalWidth===810);
      await root.getByRole('button',{name:'حيوان',exact:true}).click();
      assert.match(await root.locator('[data-specimen-feedback]').innerText(),/اختيارًا آخر/);
      await root.getByRole('button',{name:'فطر',exact:true}).click();
      assert.match(await root.locator('[data-specimen-feedback]').innerText(),/الغزل الفطري/);
      await root.getByText('افحص ما تحت الفطر',{exact:true}).click();
      await root.getByRole('button',{name:'إلى الخيوط الفطرية'}).click();
      assert.equal(await root.locator('.q-fungal-probe').getAttribute('data-absorb'),'true');

      await open('timss4science','plant-light');
      await root.getByRole('button',{name:'الماء · متاح',exact:true}).click();
      assert.match(await reading.innerText(),/الماء غائب/);
      assert.match(await reading.innerText(),/ثاني أكسيد الكربون متاح/);
      await root.getByRole('button',{name:'ثاني أكسيد الكربون · متاح'}).click();
      assert.match(await reading.innerText(),/ثاني أكسيد الكربون غائب/);

      await open('timss8science','constant-acceleration');
      await root.locator('[data-motion-step]').click();
      assert.match(await root.locator('[data-motion-readout]').innerText(),/٠٫٥/);
      await root.locator('[data-motion-play]').click();
      await page.waitForFunction(()=>Number(document.querySelector('[data-motion-timeline]').dataset.motionTime)>.62);
      await root.locator('#lab-control-0').fill('3');
      assert.match(await reading.innerText(),/التسارع ٣/);
      await root.locator('[data-motion-play]').click();
      const frozen=await root.locator('[data-motion-timeline]').getAttribute('data-motion-time');
      await page.waitForTimeout(160);
      assert.equal(await root.locator('[data-motion-timeline]').getAttribute('data-motion-time'),frozen);

      await open('timss8science','wave');
      if(width<=640 || touch) assert(await page.locator('qabas-floating-navigation').isHidden());
      const curve=root.locator('[data-wave-trace]');
      const original=await curve.getAttribute('d');
      await root.locator('[data-wave-play]').click();
      await page.waitForFunction(before=>document.querySelector('[data-wave-trace]')?.getAttribute('d')!==before,original);
      await root.locator('[data-wave-ruler] summary').click();
      await page.waitForFunction(()=>document.querySelector('[data-wave-play]')?.disabled);
      const stationary=await curve.getAttribute('d');
      await page.waitForTimeout(160);
      assert.equal(await curve.getAttribute('d'),stationary);

      await open('timss4math','area');
      if(!touch) {
        const shape=root.locator('[data-math-drag="width"]');
        await shape.scrollIntoViewIfNeeded();
        const from=await shape.boundingBox();
        const scale=await shape.evaluate(el=>Math.abs(el.ownerSVGElement.getScreenCTM().d));
        await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
        await page.mouse.down();
        await page.mouse.move(from.x+from.width/2,from.y+from.height/2+scale*20,{steps:6});
        await page.mouse.up();
        assert.equal(await root.locator('#lab-control-0').inputValue(),'4');
        assert.match(await reading.innerText(),/١٦ وحدة مربعة/);
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+'×'+height+' '+color+': water, classification, photos, motion, wave and controls passed');
    }
  } finally {await browser.close();server.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
