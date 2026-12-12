const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

async function openPlatformSearch(page) {
  const more=page.locator('.qabas-mobile-tabs button[aria-haspopup="dialog"]');
  if (await more.isVisible()) {
    await more.click();
    await page.locator('.qabas-mobile-more').getByRole('button',{name:'البحث في المنصة',exact:true}).click();
  } else await page.locator('#qabasSearchTrigger').click();
}
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.css':'text/css','.woff2':'font/woff2',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.webmanifest':'application/manifest+json'};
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
   await page.locator('[data-role-pick="'+role+'"]').click();
   await page.locator('#welcomeView').waitFor({state:'hidden'});
 };
 const startIsland=async page=>{
   const help=page.locator('.game-help[open]');
   if(await help.count()) await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
   await page.locator('.island').first().click();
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
     assert.equal(await page.locator('.qabas-guide').count(),0);
     if(await page.locator('[data-role-pick="student"]').isVisible()){
       await page.locator('[data-role-pick="student"]').click();
       await page.locator('[data-role-start], [data-role-welcome="skip"]').click();
     }
     const progressKey='qabas-learning-attempts-v1';
     const saved=JSON.stringify([{id:'timss4math',mode:'simulation',date:Date.UTC(2026,11,5),score:2,total:6,missed:[]}]);
     await page.evaluate(({progressKey,saved})=>localStorage.setItem(progressKey,saved),{progressKey,saved});
     servePrevious=false;
     await page.evaluate(async()=>{const registration=await navigator.serviceWorker.ready;await registration.update();});
     await page.locator('#qbUpdate button').click();
     if(await page.locator('#welcomeView').isVisible()) await pick(page,'student');
     await page.locator('.qabas-guide').waitFor();
     assert.equal(await page.evaluate(key=>localStorage.getItem(key),progressKey),saved);
     await page.locator('.qabas-guide nav a[href="#progress"]').click();
     await page.locator('#detailView.active').getByText(/محاولات مكتملة: ١/u).waitFor();
     assert.match(await page.locator('#detailView').innerText(),/محاولات مكتملة: ١/u);
     const newCaches=await page.evaluate(()=>caches.keys());
     const worker=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
     const version=/^const version='([^']+)'/m.exec(worker)?.[1];
     assert(version);
     assert(newCaches.includes('qabas:'+base+':'+version));
     assert(!newCaches.some(key=>oldCaches.includes(key)));
     await ctx.close();
     console.log('service worker upgrade and preservation of existing records pass');
   }
   for(const [role,width,scheme] of (process.env.ISOLATION_ONLY ? [] : [['student',320,'dark'],['parent',768,'dark'],['teacher',1366,'light']])){
     const ctx=await browser.newContext({viewport:{width,height:850},colorScheme:scheme,hasTouch:width<850,acceptDownloads:true,reducedMotion:'reduce'});
     const page=await ctx.newPage();
     await page.addInitScript(mode=>localStorage.setItem('qabas-appearance',mode),width===320?'system':scheme);
     page.on('pageerror',e=>errors.push(role+': '+e.stack));
     await page.goto(base);
     const chooser=page.locator('#welcomeView');
     await chooser.getByRole('heading',{name:'ما دورك في تحقيق طموح البحرين؟'}).waitFor();
     assert.equal(await chooser.locator('[data-role-pick]').count(),3);
     const pickerImage=await chooser.locator('[data-role-pick="'+role+'"] img').getAttribute('src');
     assert.equal(await page.locator('dialog[open]').count(),0);
     const center=()=>page.locator('.official').evaluate(header=>{
       const frame=header.getBoundingClientRect();
       const crest=header.querySelector('.official-crest').getBoundingClientRect();
       return Math.abs((frame.left+frame.right-crest.left-crest.right)/2);
     });
     assert.ok(await center()<=1.5);
     await page.locator('.official .qabas-theme-trigger button').click();
     assert.ok(await center()<=1.5);
     await page.keyboard.press('Escape');
     if(process.env.QABAS_WELCOME_OUT)await chooser.screenshot({path:path.join(process.env.QABAS_WELCOME_OUT,role+'-welcome.png')});
     await pick(page,role);
     const roleGuide=page.locator('#homeView .qabas-guide');
     await roleGuide.waitFor();
     const artwork=page.locator('#qabasRoleHomeTitle .qabas-role-inline-art');
     assert.equal(await artwork.getAttribute('src'),pickerImage);
     assert.ok(await artwork.evaluate(async image=>{
       await image.decode();
       const style=getComputedStyle(image);
       return image.naturalWidth===image.naturalHeight&&image.naturalWidth>0&&
         style.objectFit==='contain'&&style.borderTopWidth==='0px'&&style.backgroundColor==='rgba(0, 0, 0, 0)';
     }));
     const controls=await page.locator('[data-qabas-role-switch]').evaluate(row=>{
       const title=row.querySelector('#qabasRoleHomeTitle');
       const button=row.querySelector('[data-role-choose]');
       const a=title.getBoundingClientRect(),b=button.getBoundingClientRect();
       const bar=row.getBoundingClientRect(),hero=document.getElementById('qv2-role-hero').getBoundingClientRect();
       return {title:title.textContent,rtl:a.left>=b.right,aligned:Math.abs(a.top+a.bottom-b.top-b.bottom)<=2,
         touch:b.height>=44,switchIcon:Boolean(button.querySelector('[data-icon-action="switch"]')),
         gap:hero.top-bar.bottom,fit:bar.left>=0&&bar.right<=innerWidth};
     });
     assert.equal(controls.title,{student:'مسار الطالب',teacher:'مسار المعلم',parent:'مسار ولي الأمر'}[role]);
     assert.ok(controls.rtl&&controls.aligned&&controls.touch&&controls.switchIcon&&controls.fit&&controls.gap<=16,JSON.stringify(controls));
     assert.ok(await roleGuide.evaluate(element=>element.clientWidth>=element.parentElement.clientWidth-2));
     assert.equal(await roleGuide.locator('nav [data-qabas-destination]').count(),{student:15,parent:11,teacher:18}[role]);
     assert.equal(await roleGuide.locator('nav a[href="#qb-teacher"]').count(),role==='teacher'?1:0);
     assert.equal(await roleGuide.locator('nav a[href="#progress"]').count(),role==='teacher'?0:1);
     assert.equal(await chooser.isVisible(),false);
     assert.equal(new URL(page.url()).hash,'#qabas-guide');
     assert.equal(await page.evaluate(()=>QabasRoles.settings().welcomePending),false);
     await page.reload();
     await roleGuide.waitFor();
     assert.equal(await chooser.isVisible(),false);
     assert.equal(await page.evaluate(()=>document.dir),'rtl');
     await page.locator('[data-role-choose]').waitFor();
     assert.equal(await page.evaluate(()=>QabasRoles.initial),role);
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
     await openPlatformSearch(page);
     await page.locator('#qabasSearchInput').fill('مركز أدوات المعلم');
     assert.equal(await page.locator('#qabasSearchResults a[href="#qb-teacher"]').count(),role==='teacher'?1:0);
     await page.locator('#qabasSearchInput').fill('زاد المعرفة');
     assert.equal(await page.locator('#qabasSearchResults a[href="#library"]').count(),0);
     await page.locator('#qabasSearchDialog button[type="submit"]').click();
     const detail=page.locator('#detailView');
     const serviceRoutes=['training','simulation','paper-assessment','games'];
     await page.locator('#qabasSearchDialog').waitFor({state:'hidden'});
     await page.goto(base+'index.html#learning-hub');
     const hub=detail.locator('.qabas-route-cards');
     await hub.waitFor();
     assert.deepEqual(await hub.locator('a').evaluateAll(links=>links.map(link=>link.hash.slice(1))),serviceRoutes);
     assert.equal(await hub.locator('a > .qabas-icon-tile > [data-qabas-art]').count(),4);
     assert(await hub.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
     for(const route of serviceRoutes) {
       const link=hub.locator('a[href="#'+route+'"]');
       if(width<850) await link.click();
       else await link.press('Enter');
       await page.waitForURL(new RegExp('#'+route+'$'));
       await detail.locator('.training-choice').first().waitFor();
       assert.equal(await detail.locator('.training-choice').count(),4);
       await page.goBack();
       await hub.waitFor();
     }
     if(role==='parent') {
       await page.goto(base+'index.html#guide');
       const guide=detail.locator('#familyGuide');
       const cards=guide.locator('a.home-card');
       assert.deepEqual(await cards.evaluateAll(links=>links.map(a=>a.hash)),['#training','#paper-assessment','#daily','#family-mastery']);
       assert.equal(await cards.locator('.qabas-icon-tile > [data-qabas-art]').count(),4);
       assert.equal(await guide.locator('details[open]').count(),0);
       assert(await guide.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
       await cards.first().focus();
       await page.keyboard.press('Enter');
       await page.waitForURL(/#training$/);
       await detail.locator('.training-choice').first().waitFor();
       assert.equal(await detail.locator('.training-choice').count(),4);
       await page.goto(base+'index.html#guide');
       await guide.getByText('تحدّي الرياضيات',{exact:true}).click();
       await guide.locator('details[open] .qb-choice-card').nth(1).click();
       assert.match(await guide.locator('details[open] .quiz-feedback').first().innerText(),/٤٠٥/);
     }
     const remotePrivacyRequests=[];
     const watchPrivacy=request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith(base))remotePrivacyRequests.push(request.url());};
     page.on('request',watchPrivacy);
     await page.goto(base+'index.html#privacy');
     const privacy=detail.locator('.qprivacy');
     await privacy.waitFor();
     assert.equal(await detail.getByRole('heading',{name:'خصوصيتك أولويتنا',exact:true}).count(),1);
     assert.equal(await privacy.locator('.qprivacy-card').count(),3);
     assert.equal(await privacy.locator('details[open]').count(),0);
     assert.equal(await page.locator('.qr-page-trigger:visible').count(),1);
     assert.equal(await privacy.locator('qabas-floating-navigation').count(),0);
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
     await privacy.locator('[data-privacy-topic=qprivacy-sharing]').press('Enter');
     assert(await privacy.getByText(/تسجّل GitHub Pages/).isVisible());
     assert.equal(await privacy.getByRole('link',{name:'إدارة بيانات الصف'}).isVisible(),role==='teacher');
     await privacy.locator('#qprivacy-more summary').click();
     if(process.env.QABAS_PRIVACY_OUT) await privacy.screenshot({path:require('node:path').join(process.env.QABAS_PRIVACY_OUT,role+'.png')});
     await privacy.locator('[data-privacy-topic=qprivacy-data]').click();
     await privacy.locator('[data-privacy-path]').selectOption('timss8science');
     assert.equal(await privacy.locator('[data-privacy-route=map]').getAttribute('href'),'#qb-map-timss8science');
     if(role==='student'){
       await page.evaluate(()=>QabasRoles.storage.setItem('qabas-learning-attempts-v1','[]'));
       const clear=privacy.getByRole('button',{name:'مسح سجل المحاولات'});
       await clear.click();
       const confirm=page.locator('.qprivacy-dialog[open]');
       assert(await confirm.getByRole('button',{name:'إلغاء'}).evaluate(node=>node===document.activeElement));
       await confirm.getByRole('button',{name:'إلغاء'}).click();
       assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-learning-attempts-v1')),'[]');
       await clear.click();
       await confirm.getByRole('button',{name:'تأكيد الحذف'}).click();
       await privacy.getByText('مُسح سجل المحاولات من هذا المتصفح.',{exact:true}).waitFor();
       assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-learning-attempts-v1')),null);
     }
     await page.goto(base+'index.html#privacy~data');
     assert.equal(await privacy.locator('#privacy-manage').getAttribute('open'),'');
     page.off('request',watchPrivacy);
     assert.deepEqual(remotePrivacyRequests,[]);
     await page.goto(base+'index.html#timss4science');
     await page.locator('[data-role-map]:visible,.qabas-mobile-tabs button:first-child:visible').click();
     await page.locator('#qabasGuideTitle').waitFor();
     assert.equal(await page.locator('#interiorCompactNav').count(),0);
     await page.goto(base+'index.html#timss4science');
     const sources=detail.locator('#pathResources summary');
     const schoolLinks=detail.locator('#pathResources .qpath-school a');
     assert(await sources.isVisible());
     assert.equal(await schoolLinks.first().isVisible(),false);
     await sources.click();
     assert(await schoolLinks.first().isVisible());
     await page.getByRole('button',{name:/واجهت مشكلة/}).click();
     const typeField=page.locator('.qr-dialog [name="type"]');
     assert.equal(await typeField.isVisible(),false);
     await page.locator('.qr-dialog [name="topic"]').selectOption('content');
     await typeField.selectOption('grading');
     assert(await typeField.isVisible());
     await page.locator('.qr-dialog [data-qr-action="close"]').click();
     for(const retired of ['library','innovation','motivation']){
       await page.goto(base+'index.html#'+retired);
       await detail.getByRole('heading',{name:'الاختبار الورقي',exact:true}).waitFor();
       assert.equal(await page.evaluate(()=>location.hash),'#paper-assessment');
       assert.equal(await detail.locator('.training-choice').count(),4);
     }
     const professionalLinks='a[href*="moe-educational-resources"],a[href*="my-digital-library"],a[href*="released-questions"],a[href*="timss-2027-frameworks"]';
     for(const route of ['training','timss-about','teachers']){
       await page.goto(base+'index.html#'+route);
       await detail.locator('h2').waitFor();
       assert.equal(await detail.locator(professionalLinks).count(),route==='teachers'&&role==='teacher'?4:0);
     }
     for(const grade of ['4','8']){
       await page.goto(base+'index.html#timss'+grade);
       assert.equal(await page.locator('html').getAttribute('data-theme'),scheme);
       const subjectCards=detail.locator('.subject-picker a.home-card');
       assert.equal(await subjectCards.count(),2);
       assert.equal(await subjectCards.locator('img').count(),0);
       const sizes=await subjectCards.evaluateAll(cards=>cards.map(card=>{
         const {width,height}=card.getBoundingClientRect();
         const icon=card.querySelector('.qabas-icon-tile');
         return {width,height,icon:icon.offsetWidth,clipped:card.scrollWidth>card.clientWidth};
       }));
       assert(Math.abs(sizes[0].width-sizes[1].width)<=1);
       assert(Math.abs(sizes[0].height-sizes[1].height)<=1);
       assert(sizes.every(size=>size.icon>=48 && !size.clipped));
       for(const [name,subject] of [['الرياضيات','math'],['العلوم','science']]){
         const subjectRoute='timss'+grade+subject;
         const bank='grade'+grade+'-'+subject+'-bank';
         const bankEntry='#'+bank+'~intent=worksheet';
         assert.equal(await detail.locator('a[href="'+bankEntry+'"]').count(),0);
         const card=subjectCards.and(detail.locator('a[href="#'+subjectRoute+'"]'));
         const artwork=await page.evaluate(path=>QabasIcons.subject(path),subjectRoute);
         assert.match(await card.innerText(),new RegExp(name));
         await card.click();
         assert.equal(await page.evaluate(()=>location.hash),'#'+subjectRoute);
         await detail.locator('.qpath-heading [data-qabas-art="'+artwork+'"]').waitFor();
         const subjectLink=detail.locator('a[href="'+bankEntry+'"]').and(detail.getByRole('link',{name:'الاختبار الورقي',exact:true}));
         await subjectLink.waitFor();
         assert.equal(await subjectLink.getAttribute('href'),bankEntry);
         await subjectLink.click();
         assert.match(await detail.locator('.assessment-intent').innerText(),/الاختبار الورقي/);
         assert(await detail.getByRole('button',{name:'الاختبار الإلكتروني',exact:true}).isVisible());
         await detail.getByRole('button',{name:'الاختبار الورقي',exact:true}).click();
         await detail.locator('.worksheet-page').waitFor();
         assert.equal(await detail.locator('.worksheet').getAttribute('data-path'),subjectRoute);
         assert(await detail.locator('.worksheet-questions > li').count());
         await detail.getByRole('link',{name:'تعديل الاختيار',exact:true}).click();
         assert.match(await page.evaluate(()=>location.hash),new RegExp('^#'+bank));
         await page.goto(base+'index.html#timss'+grade);
       }
     }
     await page.goto(base+'index.html#worksheet-timss4science');
     await detail.getByRole('link',{name:'تعديل الاختيار',exact:true}).click();
     assert.match(await page.evaluate(()=>location.hash),/^#grade4-science-bank-s1/);
     await page.goto(base+'index.html#qb-teacher');
     if(role!=='teacher') await page.locator('[data-qabas-role-switch] [data-role-choose]').waitFor();
     else await page.locator('#detailView').getByRole('heading',{name:'صفوفي',exact:true}).waitFor();
     await page.goto(base+'index.html#worksheet-timss4math');
     await page.locator('.worksheet-page').waitFor();
     await page.getByRole('button',{name:'طباعة الاختبار',exact:true}).click();
     const printIdentity=page.locator('.qdoc-dialog[open]');
     assert.deepEqual(await printIdentity.locator('input').evaluateAll(fields=>fields.map(field=>field.name)),['name','section']);
     assert(await printIdentity.getByText('تُحفظ البيانات على جهازك فقط',{exact:true}).isVisible());
     await printIdentity.getByRole('button',{name:'إلغاء',exact:true}).click();
     const keyDownload=page.getByRole('button',{name:'تنزيل نموذج الإجابة PDF'});
     assert.equal(await keyDownload.isVisible(),false);
     if(role!=='student') {
       await detail.locator('.worksheet-key > summary').click();
       assert(await keyDownload.isVisible());
     }
     await page.goto(base+'institution.html');
     if(role==='teacher') await page.locator('#aggregate').waitFor();
     else assert.equal(await page.locator('#aggregate').count(),0);
     for(const game of ['number-treasures','bahrain-knowledge-drive']){
       await page.goto(base+'games/'+game+'.html');
       await page.locator('.role-switch').waitFor();
       assert.equal(await page.locator('.island').count(),6);
       await startIsland(page);
       assert.equal(await page.locator('.role-switch [data-role-map]').isVisible(),false);
       assert.equal(await page.locator('#dive [data-role-choose]').isVisible(),true);
     }
     await ctx.close();
     console.log(role,width,scheme,'pass');
   }
   for(const [width,height] of [[320,750],[768,920],[1366,850]]){
     const matrix=await browser.newContext({viewport:{width,height},hasTouch:width<800});
     await matrix.addInitScript(()=>{
       if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
     });
     const page=await matrix.newPage();
     page.on('pageerror',e=>errors.push(e.stack));
     await page.goto(base+'index.html#story');
     await page.waitForFunction(()=>document.querySelector('.role-switch'));
     const roleRoutes={student:'progress',parent:'guide',teacher:'qb-teacher'};
     const choose=()=>page.locator('.role-switch [data-role-choose]');
     const welcome=page.locator('#welcomeView');
     await page.evaluate(()=>{window.roleSwitchSentinel=402;});
     let from='student';
     // This sequence traverses every directed pair of different roles once.
     for(const to of ['teacher','parent','student','parent','teacher','student']){
       await page.evaluate(route=>location.hash=route,roleRoutes[from]);
       await page.locator('#detailView.active h2').waitFor();
       await openPlatformSearch(page);
       await page.locator('#qabasSearchInput').fill('مركز أدوات المعلم');
       // Changing role closes the search overlay before showing the welcome page.
       await page.evaluate(()=>QabasRoleUI.choose());
       await pick(page,to);
       assert.deepEqual(await page.evaluate(()=>({
         href:location.hash, y:scrollY, marker:window.roleSwitchSentinel,
         role:QabasRoles.role, saved:JSON.parse(localStorage.getItem('qabas-roles-v1')).role,
         details:document.querySelector('#detailView').childElementCount,
         overlays:document.querySelectorAll('dialog[open]').length,
         search:document.getElementById('qabasSearchInput').value
       })),{href:'#qabas-guide',y:0,marker:402,role:to,saved:to,details:0,overlays:0,search:''});
       await page.locator('#qabasGuideTitle:visible').waitFor();
       assert.equal(await welcome.isVisible(),false);
       assert.equal(new URL(page.url()).hash,'#qabas-guide');
       assert.equal(await page.locator('#homeView .home-card[href="#qb-teacher"]:visible').count(),to==='teacher'?1:0);
       assert.equal(await page.locator('#homeView .home-card[href="#guide"]').count(),to==='parent'?1:0);
       const progress=page.locator('#homeView .home-card[href="#progress"]:visible h3');
       if(to==='teacher') assert.equal(await progress.count(),0);
       else assert.equal(await progress.innerText(),to==='parent'?'رحلة تقدّم ابني':'أتابع تقدّمي');
       from=to;
     }
     await page.evaluate(()=>history.back());
     await page.waitForFunction(()=>location.hash==='#qabas-guide' && !document.querySelector('#detailView.active'));
     await page.reload();
     assert.equal(await page.evaluate(()=>QabasRoles.role),'student');
     await page.goto(base+'index.html#simulation-timss4science');
     await page.locator('#challengeBody').waitFor();
     await page.evaluate(()=>{challengeState.i=1;qbSaveDraft(challengeState);drawChallenge();});
     assert.equal(await choose().isVisible(),true);
     const closeWarning=async accept=>{
       await choose().click();
       const confirmation=page.locator('.qabas-action-dialog[open]');
       assert.match(await confirmation.innerText(),/اختبار أو نشاط غير مكتمل/);
       await confirmation.locator(accept?'[data-accept]':'[data-cancel]').click();
       if(accept) await pick(page,'parent');
     };
     await closeWarning(false);
     assert.equal(await page.evaluate(()=>QabasRoles.role),'student');
     assert.equal(await page.locator('#challengeBody').count(),1);
     await closeWarning(true);
     assert.equal(await page.evaluate(()=>QabasRoles.role),'parent');
     assert.equal(await page.locator('#challengeBody').count(),0);
     assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(key=>key.startsWith('qabas-next-v1-draft-timss4science'))),true);
     await choose().click();
     await pick(page,'student');
     const resume=page.locator('#qabasGuideResume').getByText('استأنف الاختبار الإلكتروني');
     await resume.click();
     await page.locator('#challengeBody .challenge-counter').waitFor();
     assert.equal(await page.evaluate(()=>challengeState.i),1);
     await closeWarning(true);
     if(width===1366) {
       await page.evaluate(async()=>{
         const key='qabas-pdf-student-v1';
         QabasRoles.storage.setItem(key,'family data');
         localStorage.setItem('qabas-role-data:teacher:'+key,'professional data');
         let entered;
         const acquired=new Promise(resolve=>{entered=resolve;});
         const hold=new Promise(resolve=>{window.releaseRoleTestLock=resolve;});
         navigator.locks.request('qabas-progress-transfer',()=>{entered();return hold;});
         await acquired;
         window.roleClearResult=QabasPrivacyData.clear('all').then(()=>false,()=>true);
       });
       await choose().click();
       await pick(page,'teacher');
       await page.evaluate(()=>{window.releaseRoleTestLock();});
       assert.equal(await page.evaluate(()=>window.roleClearResult),true);
       assert.deepEqual(await page.evaluate(()=>{
         const key='qabas-pdf-student-v1';
         return [localStorage.getItem('qabas-role-data:parent:'+key),QabasRoles.storage.getItem(key)];
       }),['family data','professional data']);
     }
     await matrix.close();
     console.log('Six role transitions and activity protection pass at',width);
   }
   const separate=await browser.newContext({viewport:{width:800,height:900}});
   await separate.addInitScript(()=>{
     if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'teacher'}));
   });
   const standalone=await separate.newPage();
   standalone.on('pageerror',e=>errors.push(e.stack));
   await standalone.goto(base+'institution.html');
   await standalone.locator('#aggregate [name=eligible]').fill('24');
   await standalone.locator('.role-switch [data-role-choose]').click();
   await standalone.locator('.qabas-action-dialog[open] [data-accept]').click();
   await pick(standalone,'parent');
   assert.equal(new URL(standalone.url()).pathname,new URL('index.html',base).pathname);
   for(const [game,source] of [['number-treasures','pearls-v1:'],['bahrain-knowledge-drive','bahrain-drive-v1:']]){
     await standalone.goto(base+'games/'+game+'.html');
     const prior=await standalone.evaluate(()=>QabasRoles.realm);
     await startIsland(standalone);
     await standalone.locator('#dive [data-role-choose]').click();
     const role=prior==='parent'?'student':'teacher';
     await standalone.locator('.qabas-action-dialog[open] [data-accept]').click();
     await pick(standalone,role);
     assert.equal(new URL(standalone.url()).pathname,new URL('index.html',base).pathname);
     assert.equal(await standalone.evaluate(()=>QabasRoles.role),role);
     assert.equal(await standalone.evaluate(({source,prior})=>{
       const prefix=prior==='learner'?source:'qabas-role-data:'+prior+':'+source;
       return Object.keys(localStorage).some(key=>key.startsWith(prefix) && /run-v14-audit1|drive-audit1/.test(key));
     },{source,prior}),true);
   }
   await separate.close();
   console.log('Standalone institution and both games return to the correct home');

   const ctx=await browser.newContext({acceptDownloads:true});
   const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(e.stack));
   await page.goto(base+'index.html#progress');
   await pick(page,'student');
   await page.goto(base+'index.html#progress');
   await page.evaluate(()=>{
      QabasRoles.storage.setItem('qabas-pdf-student-v1','learner profile test');
      QabasRoles.storage.setItem('qabas-learning-attempts-v1',JSON.stringify([{id:'timss4math',mode:'daily',score:1,total:1,missed:[],date:Date.now()}]));
   });
   await page.reload();
   await page.getByText('تقارير المحاولات',{exact:true}).click({timeout:4000});
   const progressPair=page.locator('.progress-attempts[open] .qdoc-grid');
   await progressPair.getByRole('button',{name:'تنزيل PDF'}).click();
   const downloading=page.waitForEvent('download');
   await page.locator('.qdoc-dialog [type=submit]').click();
   const download=await downloading;
   assert(download.suggestedFilename().includes('تقرير تحدي اليوم'));
   assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-');
   if(process.env.QABAS_ATTEMPT_PDF) await download.saveAs(process.env.QABAS_ATTEMPT_PDF);
   await page.evaluate(()=>QabasRoles.storage.setItem('qabas-pdf-student-v1','learner profile test'));
   await page.locator('.role-switch [data-role-choose]').click();
   await pick(page,'teacher');
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),null);
   await page.evaluate(()=>QabasRoles.storage.setItem('qabas-pdf-student-v1','teacher profile test'));
   await page.locator('.role-switch [data-role-choose]').click();
   await pick(page,'parent');
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),null);
   await page.goto(base+'index.html#progress');
   await page.locator('.family-path-picker summary').click();
   await page.locator('a.family-path[href="#progress~family-timss4math"]').click();
   await page.locator('.family-log > summary').click();
   await page.locator('.family-log-row').first().waitFor();
   assert.equal(await page.evaluate(()=>QabasRoles.storage.getItem('qabas-pdf-student-v1')),null);
   await page.evaluate(()=>navigator.serviceWorker.ready);
   await page.reload();
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   await ctx.setOffline(true);
   await page.reload();
   await page.locator('.role-switch [data-role-choose]').waitFor();
   assert.equal(await page.evaluate(()=>QabasRoles.role),'parent');
   await page.goto(base+'index.html#library');
   await page.locator('#detailView').getByRole('heading',{name:'الاختبار الورقي',exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>location.hash),'#paper-assessment');
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qabas-learning-attempts-v1'))[0].score),1);
   assert.deepEqual(errors,[]);
   console.log('single browser role switch, family read-only view, progress PDF and offline pass');
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
