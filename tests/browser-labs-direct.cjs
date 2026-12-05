const assert=require('node:assert/strict');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const base=process.env.QABAS_LABS_URL||'http://localhost:8731/qabas-learning/';
async function run(){
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
 try{
  for(const [width,height,touch] of [[390,844,true],[768,1024,true],[1440,900,false]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'});
   await context.addInitScript(()=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
    Math.random=()=>.52;
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const cdp=await context.newCDPSession(page);
   async function drag(from,to){
    if(touch){
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
     for(let i=1;i<=6;i++){
      const point={x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6};
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point]});
      await page.evaluate(()=>new Promise(requestAnimationFrame));
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
     await page.mouse.move(from.x,from.y);
     await page.mouse.down();
     await page.mouse.move(to.x,to.y,{steps:8});
     await page.mouse.up();
    }
   }
   const center=async locator=>{
    const b=await locator.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};
   };
   const axes=async(locator,x,y)=>locator.evaluate((node,values)=>{
    const svg=node.ownerSVGElement,m=svg.getScreenCTM();
    const p=new DOMPoint(...values).matrixTransform(m);
    return {x:p.x,y:p.y};
   },[x,y]);
   const open=async(course,id)=>{
    await page.goto(base+'index.html#qb-labs-'+course+'~review='+id);
    await page.locator('.q-lab-workspace').waitFor();
   };
   const control=index=>page.locator('#lab-control-'+index);
   await open('timss8science','solution');
   const spoon=page.locator('button[data-dose="0"]');
   const vessel=page.locator('[data-dose-target] svg');
   await vessel.scrollIntoViewIfNeeded();
   await spoon.scrollIntoViewIfNeeded();
   await drag(await center(spoon),await center(vessel));
   assert.equal(await control(0).inputValue(),'5');
   const water=page.locator('button[data-dose="1"]');
   await water.press('Enter');
   assert.equal(await control(1).inputValue(),'300');
   assert.match(await page.locator('[data-reading]').innerText(),/٣٠٠ مل/);
   if(!await page.locator('[data-help]').evaluate(el=>el.open))await page.locator('[data-help] summary').click();
   const sound=page.locator('[data-lab-sound]');
   assert.equal(await sound.getAttribute('aria-pressed'),'false');
   await sound.click();
   assert.equal(await sound.getAttribute('aria-pressed'),'true');
   await water.press('Enter');
   await sound.click();
   assert.equal(await sound.getAttribute('aria-pressed'),'false');
   await open('timss4math','classify-angle');
   const ray=page.locator('[data-direct-axis*="angle"]');
   await ray.scrollIntoViewIfNeeded();
   await drag(await axes(ray,160,34),await axes(ray,234,65));
   assert.equal(await control(0).inputValue(),'45');
   await control(0).press('ArrowUp');
   assert.equal(await control(0).inputValue(),'50');
   await open('timss4math','length-scale');
   const ruler=page.locator('[data-direct-axis="0:x:40:20"]');
   await ruler.scrollIntoViewIfNeeded();
   await drag(await axes(ruler,120,56),await axes(ruler,240,56));
   assert.equal(await control(0).inputValue(),'10');
   await open('timss4math','coordinate-point');
   const coordinate=page.locator('[data-direct-pair]');
   await coordinate.scrollIntoViewIfNeeded();
   await drag(await axes(coordinate,143,108),await axes(coordinate,183,78));
   assert.equal(await control(0).inputValue(),'6');
   assert.equal(await control(1).inputValue(),'5');
   await open('timss4math','construct-rectangle');
   const corner=page.locator('[data-direct-axis="0:x:65:14"]');
   await corner.scrollIntoViewIfNeeded();
   await drag(await axes(corner,163,143),await axes(corner,191,143));
   assert.equal(await control(0).inputValue(),'9');
   assert.equal(await control(1).inputValue(),'3');
   await open('timss4math','elapsed-time');
   const minute=page.locator('[data-direct-axis*="clock"]');
   await minute.scrollIntoViewIfNeeded();
   await drag(await axes(minute,249,49),await axes(minute,267,80));
   assert.equal(await control(0).inputValue(),'55');
   await open('timss8science','ph-scale');
   const indicator=page.locator('[data-direct-axis="0:x:18:20"]');
   await indicator.scrollIntoViewIfNeeded();
   await drag(await axes(indicator,158,87),await axes(indicator,238,87));
   assert.equal(await control(0).inputValue(),'11');
   assert.match(await page.locator('[data-reading]').innerText(),/قاعدي/);
   await open('timss4math','probability-bag');
   const draw=page.locator('[data-bag] button');
   await control(0).fill('0');
   await draw.click();
   assert.match(await page.locator('[data-bag-result]').innerText(),/كرة زرقاء/);
   await control(0).fill('8');
   assert.equal(await page.locator('[data-bag-result]').textContent(),'');
   await draw.click();
   assert.match(await page.locator('[data-bag-result]').innerText(),/كرة حمراء · حمراء ١ من ١/);
   await page.getByRole('button',{name:'أعد التجربة',exact:true}).click();
   await page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'إعادة التجربة',exact:true}).click();
   assert.equal(await page.locator('[data-bag-result]').textContent(),'');
   for(const course of ['timss4math','timss4science']){
    await page.goto(base+'index.html#qb-labs-'+course+'~classic');
    const lab=page.locator('#qabasLabReview');
    const reading=lab.locator('[data-reading]');
    await reading.waitFor();
    const first=await reading.textContent();
    const capture=lab.locator('[data-capture]');
    const manual=await capture.isVisible();
    if(manual) await capture.click();
    if(course.endsWith('math'))await lab.getByRole('button',{name:'وسّع المستطيل'}).click();
    else await lab.locator('#lab-control-0').fill('-10');
    assert.notEqual(await reading.textContent(),first);
    if(manual) await capture.click();
    await lab.getByRole('button',{name:'استنتج',exact:true}).click();
    await lab.locator('[data-verify] input').first().check();
    await lab.locator('[data-verify] button').click();
    assert.equal(await lab.locator('[data-stage]').textContent(),'تعلّم');
    await lab.getByRole('button',{name:'أعد التجربة',exact:true}).click();
    await page.locator('.qabas-action-dialog[open]').getByRole('button',{name:'إعادة التجربة',exact:true}).click();
    await lab.locator('.q-lab-steps [aria-current=step]').filter({hasText:'جرّب'}).waitFor();
    assert.equal(await lab.locator('[data-stage]').textContent(),'جرّب');
   }
   assert.deepEqual(errors,[]);
   await context.close();
   console.log(width+'×'+height+' direct drag, timing, sampling, audio and both classic labs passed');
  }
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
