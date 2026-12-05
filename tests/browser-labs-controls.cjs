const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const viewports={
 phone:[390,844,'light',true],
 tablet:[768,1024,'dark',true],
 desktop:[1440,900,'light',false]
};
const base=process.env.QABAS_LABS_URL||'http://localhost:8731/qabas-learning/';
async function main(){
 const [device='desktop',destination]=process.argv.slice(2);
 const [width,height,scheme,touch]=viewports[device];
 const {catalog}=await import('../labs/catalog.mjs');
 const labs=process.env.QABAS_LAB_ID?catalog.filter(lab=>lab.id===process.env.QABAS_LAB_ID):catalog;
 assert(labs.length,'Unknown QABAS_LAB_ID');
 const {controls}=await import('../labs/models.mjs');
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined,args:['--disable-webgl']});
 const errors=[],badAssets=[],coverage=[];
 try{
  const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,hasTouch:touch,reducedMotion:'reduce'});
  await context.addInitScript(appearance=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
    localStorage.setItem('qabas-appearance',appearance);
  },scheme);
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().startsWith(base)&&response.status()>=400)badAssets.push(response.url());});
  for(const lab of labs){
   await page.goto(base+'index.html#qb-labs-'+lab.path+'~review='+lab.id,{waitUntil:'domcontentloaded'});
   const root=page.locator('#qabasLabReview');
   assert.equal(await page.locator('html').getAttribute('data-theme'),scheme);
   await root.locator('.q-lab-workspace').waitFor();
   const panel=root.locator('.q-lab-workspace');
   const scrutinized=await panel.evaluate((workspace,spec)=>{
    const state=[...workspace.querySelectorAll('[data-lab-setting]')];
    function sample(){
      const nested=workspace.querySelector('[data-visual]');
      const live=workspace.querySelector('[data-reading]');
      return [nested.innerHTML,live.textContent];
    }
    function change(el,value){
      if(el.type==='hidden'){
        const button=[...workspace.querySelectorAll('button[data-lab-control]')].find(
          button=>button.dataset.labControl===String(state.indexOf(el))&&button.dataset.value===String(value));
        if(!button||button.disabled)return false;
        button.click();
      }else{
        el.value=String(value);
        el.dispatchEvent(new Event('input',{bubbles:true}));
      }
      return Number(el.value)===value;
    }
    return state.map((el,i)=>{
      const [label,min,max,step,initial]=spec[i];
      const before=sample(),changed=[];
      for(const value of new Set([min,max,initial-step,initial+step].filter(v=>v>=min&&v<=max&&v!==initial))){
        if(change(el,value))changed.push(sample());
      }
      change(el,initial);
      return {label,type:el.type,states:changed.length,reading:changed.some(item=>item[1]!==before[1]),scene:changed.some(item=>item[0]!==before[0])};
    });
   },controls[lab.id]);
   assert.equal(scrutinized.length,controls[lab.id].length,lab.id);
   for(const item of scrutinized){
    assert(item.states>0,lab.id+' '+JSON.stringify(item));
    assert(item.scene||item.reading,lab.id+' '+JSON.stringify(item));
   }
   const assets=await panel.locator('img').evaluateAll(images=>Promise.all(images.map(async img=>{
     img.loading='eager';
     try{await img.decode();return img.naturalWidth>0;}catch{return false;}
   })));
   assert(assets.every(Boolean),lab.id+' image asset '+JSON.stringify(assets));
   const layout=await panel.evaluate(el=>{
     const bounds=el.getBoundingClientRect();
     return {width:bounds.width,offset:bounds.x,edge:bounds.right,viewport:window.innerWidth,scroll:document.documentElement.scrollWidth,direction:getComputedStyle(el).direction};
   });
   assert(layout.width>150&&layout.offset>=-2&&layout.edge<=layout.viewport+2&&layout.scroll<=layout.viewport+2,lab.id+' '+JSON.stringify(layout));
   assert.equal(layout.direction,'rtl');
   if(destination){
    const output=path.join(destination,device);
    fs.mkdirSync(output,{recursive:true});
    await panel.screenshot({type:'jpeg',quality:52,scale:'css',path:path.join(output,lab.id+'.jpg'),animations:'disabled'});
   }
   coverage.push({id:lab.id,course:lab.path,width,scheme,assets:assets.length,controls:scrutinized});
   if(coverage.length%40===0)console.log(device+' '+coverage.length+' / '+labs.length);
  }
  if(destination)fs.writeFileSync(path.join(destination,device+'.json'),JSON.stringify(coverage,null,2)+'\n');
  assert.deepEqual([...new Set(errors)],[]);
  assert.deepEqual([...new Set(badAssets)],[]);
  console.log(device+' '+coverage.length+' / '+labs.length+' · '+coverage.flatMap(lab=>lab.controls).length+' settings');
 } finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
