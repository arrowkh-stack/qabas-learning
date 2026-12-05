const assert=require('node:assert/strict');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const base=process.env.QABAS_LABS_URL||'http://localhost:8731/qabas-learning/';
async function main(){
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
 try{
  for(const [name,width,height,role] of [['phone',390,844,'student'],['tablet',768,1024,'student'],['desktop',1440,900,'teacher']]){
   const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
   await c.addInitScript(mode=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role:mode.role}));
    localStorage.setItem('qabas-appearance',mode.name==='tablet'?'dark':'light');
   },{role,name});
   const page=await c.newPage(),errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   const lab=page.locator('#qabasLabReview'),steps=lab.locator('.q-lab-steps');
   const open=async(course,id)=>{
    await page.goto(base+'index.html#qb-labs-'+course+'~review='+id);
    await steps.locator('li').first().waitFor();
    assert.deepEqual(await steps.locator('li').allInnerTexts(),['جرّب','اكتشف','تحقّق']);
    await lab.locator('.q-lab-workspace').waitFor();
   };
   const snap=async(screen,id)=>{
    if(process.env.QABAS_ALIGNMENT_SHOTS)await screen.screenshot({type:'jpeg',quality:72,path:process.env.QABAS_ALIGNMENT_SHOTS+'/'+name+'-'+id+'.jpg'});
   };
   await open('timss4math','dot-plot');
   await lab.locator('[data-capture]').click();
   await lab.locator('[data-dot-value="2"]').click();
   await lab.locator('[data-dot-value="4"]').click();
   assert.equal(await lab.locator('#lab-control-0').inputValue(),'2');
   assert.equal(await lab.locator('#lab-control-1').inputValue(),'4');
   assert.match(await lab.locator('[data-reading]').innerText(),/عدد التسجيلات ٦/);
   await snap(lab.locator('.q-lab-workspace'),'points');
   await lab.locator('[data-capture]').click();
   await lab.getByRole('button',{name:'اكتشف من ملاحظاتك'}).click();
   assert.equal(await steps.locator('[aria-current=step]').innerText(),'اكتشف');
   assert.equal(await lab.locator('[data-log] li').count(),2);
   await lab.locator('#lab-conclusion').fill('أضيف علامة فوق العدد نفسه لكل كتاب.');
   await lab.getByRole('button',{name:'تعلّم من التجربة'}).click();
   assert.equal(await steps.locator('[aria-current=step]').innerText(),'اكتشف');
   await lab.getByRole('button',{name:'تحقّق من فهمك'}).click();
   assert.equal(await steps.locator('[aria-current=step]').innerText(),'تحقّق');
   if(role==='teacher'){
    await lab.getByText('للمعلم',{exact:true}).click();
    await lab.locator('[data-curriculum-note] a[href$="#page=131"]').waitFor();
    assert.match(await lab.locator('[data-curriculum-note]').innerText(),/٢٠٢٤/);
    await snap(lab.locator('[data-teacher-guide]'),'teacher');
   }else assert.equal(await lab.locator('[data-curriculum-note]').count(),0);
   await open('timss8science','lung-volume');
   const handle=lab.locator('[data-direct-axis="0:y:146:-32"]');
   await handle.scrollIntoViewIfNeeded();
   const [start,end]=await handle.evaluate(el=>[143,113].map(y=>{
    const p=new DOMPoint(160,y).matrixTransform(el.ownerSVGElement.getScreenCTM());
    return [p.x,p.y];
   }));
   await page.mouse.move(...start);await page.mouse.down();await page.mouse.move(...end,{steps:10});await page.mouse.up();
   assert.equal(await lab.locator('#lab-control-0').inputValue(),'1');
   assert.match(await lab.locator('[data-reading]').innerText(),/زفير/);
   await snap(lab.locator('.q-lab-workspace'),'lungs');
   await lab.locator('#lab-control-0').selectOption('0');
   assert.match(await lab.locator('[data-reading]').innerText(),/شهيق/);
   assert.deepEqual(errors,[]);
   console.log(name+' passed curriculum, phases, dot plot and breathing');
   await c.close();
  }
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
