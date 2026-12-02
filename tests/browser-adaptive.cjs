const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2',
  '.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
let servePrevious=Boolean(process.env.QABAS_PREVIOUS_ROOT);
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const source=servePrevious?path.resolve(process.env.QABAS_PREVIOUS_ROOT):root;
  const file=path.resolve(source,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(source+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
 const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
 const errors=[];
 const pick=async(page,role)=>{
   await Promise.all([page.waitForEvent('domcontentloaded'),page.locator('[data-role-pick="'+role+'"]').click()]);
   await page.locator('[data-role-welcome="skip"]').waitFor();
 };
 try {
   if(servePrevious){
     assert(!process.env.QABAS_RELEASE_URL,'Use an older local build to simulate an update');
     const ctx=await browser.newContext();
     const page=await ctx.newPage();
     await page.goto(base);
     await page.evaluate(()=>navigator.serviceWorker.ready);
     await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
     const oldCaches=await page.evaluate(()=>caches.keys());
     assert(oldCaches.length);
     assert.equal(await page.evaluate(()=>typeof QabasRoles),'undefined');
     const progressKey='qabas-learning-attempts-v1';
     await page.evaluate(key=>localStorage.setItem(key,'[]'),progressKey);
     servePrevious=false;
     await page.evaluate(async()=>{const registration=await navigator.serviceWorker.ready;await registration.update();});
     await page.locator('#qbUpdate button').click();
     await page.locator('.role-dialog[open] [data-role-pick="student"]').waitFor();
     assert.equal(await page.evaluate(key=>localStorage.getItem(key),progressKey),'[]');
     const newCaches=await page.evaluate(()=>caches.keys());
     assert(newCaches.some(key=>key.endsWith('adaptive-roles')));
     assert(!newCaches.some(key=>oldCaches.includes(key)));
     await ctx.close();
     console.log('service worker upgrade and preservation of existing records pass');
   }
   for(const [role,width,scheme] of (process.env.ISOLATION_ONLY ? [] : [['student',320,'dark'],['parent',768,'dark'],['teacher',1366,'light']])){
     const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:scheme,hasTouch:width<850,acceptDownloads:true,reducedMotion:'reduce'});
     const page=await ctx.newPage();
     page.on('pageerror',e=>errors.push(role+': '+e.stack));
     await page.goto(base);
     const chooser=page.locator('.role-dialog[open]');
     await chooser.getByRole('heading',{name:'ما دورك في تحقيق طموح البحرين؟'}).waitFor();
     assert.equal(await chooser.locator('input').count(),0);
     await page.keyboard.press('Escape');
     assert.equal(await chooser.count(),1);
     await pick(page,role);
     assert.match(await chooser.locator('h2').innerText(),{student:/بطل المستقبل/,parent:/شريك النجاح/,teacher:/صانع التميز/}[role]);
     await page.locator('[data-role-welcome="map"]').click();
     assert.equal(await chooser.locator('[data-role-tool="qb-teacher"]').count(),role==='teacher'?1:0);
     assert.equal(await chooser.locator('[data-role-tool="guide"]').count(),role==='parent'?1:0);
     assert.equal(await chooser.locator('[data-role-tool="progress"]').count(),role==='teacher'?0:1);
     assert(await chooser.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
     assert.equal(await page.evaluate(()=>document.dir),'rtl');
     await page.locator('[data-role-close]').click();
     await page.locator('[data-role-choose]').waitFor();
     assert.equal(await page.evaluate(()=>QabasRoles.initial),role);
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
     await page.locator('#qabasSearchTrigger').click();
     await page.locator('#qabasSearchInput').fill('مركز أدوات المعلم');
     assert.equal(await page.locator('#qabasSearchResults a[href="#qb-teacher"]').count(),role==='teacher'?1:0);
     await page.keyboard.press('Escape');
     await page.goto(base+'index.html#qb-teacher');
     if(role!=='teacher') await page.locator('#detailView [data-role-choose]').waitFor();
     else await page.locator('#detailView').getByText('مركز أدوات المعلم',{exact:true}).first().waitFor();
     await page.goto(base+'index.html#worksheet-timss4math');
     await page.locator('.worksheet-page').waitFor();
     assert.equal(await page.getByRole('button',{name:'تنزيل نموذج الإجابة PDF'}).isVisible(),role!=='student');
     await page.goto(base+'institution.html');
     if(role==='teacher') await page.locator('#aggregate').waitFor();
     else assert.equal(await page.locator('#aggregate').count(),0);
     for(const game of ['number-treasures','bahrain-knowledge-drive']){
       await page.goto(base+'games/'+game+'.html');
       await page.locator('.role-switch').waitFor();
       assert.equal(await page.locator('.island').count(),6);
       await page.locator('.island').first().click();
       assert.equal(await page.locator('.role-switch').isVisible(),false);
     }
     await ctx.close();
     console.log(role,width,scheme,'pass');
   }
   const ctx=await browser.newContext({acceptDownloads:true});
   const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(e.stack));
   await page.goto(base+'index.html#progress');
   await pick(page,'student');
   await page.locator('[data-role-welcome="skip"]').click();
   await page.evaluate(()=>{
      QabasRoles.storage.setItem('qabas-pdf-student-v1','learner profile test');
      QabasRoles.storage.setItem('qabas-learning-attempts-v1',JSON.stringify([{id:'timss4math',mode:'daily',score:1,total:1,missed:[],date:Date.now()}]));
   });
   await page.reload();
   await page.getByText('تقارير المحاولات',{exact:true}).click({timeout:4000});
   const progressPair=page.locator('details[open] .qdoc-grid');
   await progressPair.getByRole('button',{name:'تنزيل PDF'}).click();
   const downloading=page.waitForEvent('download');
   await page.locator('.qdoc-dialog [type=submit]').click();
   const download=await downloading;
   assert(download.suggestedFilename().includes('تقرير محاولة'));
   assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-');
   if(process.env.QABAS_ATTEMPT_PDF) await download.saveAs(process.env.QABAS_ATTEMPT_PDF);
   await page.evaluate(()=>QabasRoles.storage.setItem('qabas-pdf-student-v1','learner profile test'));
   await page.locator('.role-switch [data-role-choose]').click();
   await pick(page,'teacher');
   await page.locator('[data-role-welcome="skip"]').click();
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),null);
   await page.evaluate(()=>QabasRoles.storage.setItem('qabas-pdf-student-v1','teacher profile test'));
   await page.locator('.role-switch [data-role-choose]').click();
   await pick(page,'parent');
   await page.locator('[data-role-welcome="skip"]').click();
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),null);
   await page.locator('[data-role-family]').click();
   await Promise.all([page.waitForEvent('domcontentloaded'),page.locator('[data-role-family-confirm]').click()]);
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),'learner profile test');
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.reload();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await ctx.setOffline(true);
   await page.reload();
   await page.locator('.role-switch [data-role-choose]').waitFor();
   assert.equal(await page.evaluate(()=>QabasRoles.role),'parent');
   assert.deepEqual(errors,[]);
   console.log('single browser role switch, consent, progress PDF and offline pass');
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
