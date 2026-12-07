const assert=require('node:assert/strict');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const base=process.env.QABAS_LABS_URL||'http://localhost:8731/qabas-learning/';
async function run(){
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const [width,height,reducedMotion] of [[390,844,'reduce'],[768,1024,'no-preference'],[1440,900,'no-preference']]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion});
   await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1','{"role":"student"}'));
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const lab=page.locator('#qabasLabReview');
   const open=async(route)=>{await page.goto(base+'index.html#qb-labs-'+route);await lab.locator('.q-lab-workspace').waitFor();};
   await page.goto(base+'index.html#qb-labs-timss4science~review=s1');
   await lab.locator('[data-lab-unit="3"]').click();
   assert(await lab.locator('[data-lab-symbol="phase-changes"]').count());
   await open('timss4math~review=place');
   assert.equal(await lab.locator('[data-prediction]').count(),0);
   assert(await lab.locator('[data-capture]').isHidden());
   await lab.locator('.q-lab-place-rack button[data-value="2"]').press('Enter');
   await lab.getByRole('button',{name:'مرحلة استنتج'}).click();
   assert.equal(await lab.locator('[data-log] li').count(),2);
   await lab.getByText('أضف ملاحظة إلى التقرير (اختياري)',{exact:true}).click();
   await lab.locator('#lab-conclusion').fill('٧ في المئات تساوي ٧٠٠.');
   await lab.locator('[data-verify] input').first().check();
   await lab.locator('[data-verify] button').click();
   assert(await lab.locator('[data-panel="4"]').isVisible());
   await lab.getByRole('button',{name:'مرحلة جرّب'}).click();
   await lab.getByRole('button',{name:'مرحلة استنتج'}).click();
   assert.equal(await lab.locator('#lab-conclusion').inputValue(),'٧ في المئات تساوي ٧٠٠.');
   assert.equal(await lab.locator('[data-log] li').count(),2);
   await lab.getByRole('button',{name:'مرحلة تعلّم'}).click();
   assert.equal(await lab.locator('.q-lab-steps [aria-current=step]').innerText(),'تعلّم');
   for(const id of ['two-step-balance','both-sides']){
    await open('timss8math~review='+id);
    assert.match(await lab.locator('[data-reading]').innerText(),/مختلفان/);
    await lab.locator('#lab-control-3').fill('4');
    assert.match(await lab.locator('[data-reading]').innerText(),/متساويان/);
   }
   await open('timss4science~review=habitat-adaptation');
   await lab.locator('[data-part="3"]').click();
   assert.match(await lab.locator('[data-reading]').innerText(),/العينان/);
   await lab.getByRole('button',{name:'اعرض المجسّم'}).click();
   const canvas=lab.locator('canvas.q-lab-canvas');
   await canvas.waitFor();
   await canvas.screenshot();
   const back=canvas.boundingBox();
   const bounds=await back;assert(bounds);
   await canvas.click({position:{x:bounds.width/2,y:bounds.height*.46}});
   assert.match(await lab.locator('[data-reading]').innerText(),/الدرع/);
   const previous=await canvas.screenshot();
   const swim=lab.getByRole('button',{name:'شاهد دفعة السباحة'});
   await swim.click();
   await page.waitForTimeout(190);
   assert(!(await canvas.screenshot()).equals(previous));
   assert.match(await lab.locator('[data-mesh-info]').innerText(),/الدفعة|الدفع/);
   assert.deepEqual(errors,[]);
   console.log(width+'×'+height+' stages, automatic notes, equations, icons and turtle passed');
   await context.close();
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
