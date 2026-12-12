const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {createInterface}=require('node:readline/promises');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const {seedTeacher}=require('./fixtures/pilot-school.cjs');

const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const demo=process.argv.includes('--demo');
const mime={'.html':'text/html','.md':'text/plain; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.woff2':'font/woff2','.json':'application/json','.pdf':'application/pdf','.svg':'image/svg+xml',
  '.jpg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const name=decodeURIComponent(pathname.slice(scope.length))||'index.html';
  const file=path.resolve(root,name);
  if(!pathname.startsWith(scope)||name.startsWith('.')||!file.startsWith(root+path.sep)||
    !fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

async function seedLearner(page){
  await page.evaluate(()=>{
    const date=Date.UTC(2026,8,15,5), course='timss4math';
    const item=qbCatalog(course).find(q=>q.options?.length&&Number.isInteger(q.answer)&&QabasDiagnostics.skill(q).primary);
    const skill=QabasDiagnostics.skill(item).primary;
    QabasRoles.familyStores.learner.setItem('qabas-learning-attempts-v1',JSON.stringify([
      {id:course,mode:'simulation',kind:'short',date,total:6,score:3,missed:[]},
      {id:course,mode:'simulation',kind:'diagnostic',date:date+86400000,total:5,score:4,missed:[],selectedSkills:[skill]}
    ]));
    const put=(key,value)=>QabasRoles.familyStores.learner.setItem(key,JSON.stringify(value));
    put('qabas-next-v1-evidence',[{path:course,item:item.id,skill,date,origin:'independent',correct:true,points:1,max:1,hint:false}]);
    put('qabas-next-v1-lab-history',[{lab:'place',path:course,lesson:'1-1',date,sessionOrdinal:1,durationMs:75000,
      comparisons:2,checks:1,correct:true,firstCorrect:true}]);
    put('qabas-transfer-game-v1-drive',{stages:{},history:[{started:date,date:date+75000,total:4,score:3,durationMs:75000,
      skills:[{stage:0,score:3,total:4}]}]});
    put('qabas-pdf-student-v1',{name:'طالب عرض اصطناعي',section:'رابع/٢'});
  });
}
async function seedPlan(page){
  const skills=await seedTeacher(page);
  const shell=page.locator('#qbClassReports');
  const trigger=shell.locator('[data-panel=interventions]');
  if(await trigger.getAttribute('aria-pressed')!=='true')await trigger.click();
  await shell.getByText('خطّط لتدخّل تعليمي',{exact:true}).click();
  const form=shell.locator('[data-cr-plan]');
  await form.locator('[name=skills]').selectOption(skills);
  await form.locator('[name=students]').selectOption(['pupil']);
  for(const [name,value] of Object.entries({baseline:'2026-09-15',completion:'2026-09-22',follow:'2026-09-29',activity:'تدخّل اصطناعي للعرض'}))
    await form.locator('[name='+name+']').fill(value);
  await form.getByRole('button',{name:'حفظ خطة التدخّل'}).click();
  await shell.getByText('حُفظت خطة التدخّل.',{exact:true}).waitFor();
  return shell;
}
async function checkIssue(page,role){
  const button=page.locator('body > .qr-page-trigger > button');
  assert.equal(await button.count(),1);
  await button.click();
  const dialog=page.locator('.qr-dialog[open]');
  const category=dialog.locator('[name=topic]'), kind=dialog.locator('[name=type]');
  await category.selectOption('tools');
  const types=await kind.locator('option').evaluateAll(nodes=>nodes.map(node=>node.value));
  for(const key of ['function','visual','reports','identity'])assert(types.includes(key));
  await category.selectOption('content');
  for(const key of ['answer','content'])assert((await kind.locator('option[value='+key+']').count())===1);
  await category.selectOption(role==='teacher'?'tools':'other');
  await kind.selectOption(role==='teacher'?'reports':'access');
  await dialog.locator('[name=description]').fill('افتح الصفحة، ثم اختر الدرس. ظهر عنوان غير متوقع.');
  await dialog.getByRole('button',{name:'معاينة البلاغ',exact:true}).click();
  const link=new URL(await dialog.locator('[data-qr-teams]').getAttribute('href'));
  assert.equal(link.hostname,'teams.microsoft.com');
  assert.equal(link.searchParams.has('message'),false);
  const [download]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('button',{name:'تنزيل البلاغ النصي'}).click()]);
  assert.match(download.suggestedFilename(),/^بلاغ قَبَس - QB-[0-9A-F]{16}\.txt$/);
  const text=fs.readFileSync(await download.path(),'utf8');
  assert.equal(text,await dialog.locator('[data-qr-message]').inputValue());
  assert.match(text,/ظهر عنوان غير متوقع/u);
  assert.match(text,role==='teacher'?/التقارير أو الطباعة/u:/صعوبة في الاستخدام/u);
  assert.doesNotMatch(text,/طالب عرض اصطناعي|رابع\/٢|نتيجة الطالب/u);
  await dialog.getByRole('button',{name:'إغلاق',exact:true}).click();
  await page.waitForFunction(()=>document.activeElement===document.querySelector('[data-qreport]'));
}
async function start(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  let browser;
  try{
    browser=await chromium.launch({headless:!demo,executablePath:process.env.QABAS_CHROME||undefined});
    for(const [role,width,color] of [['student',390,'light'],['parent',820,'dark'],['teacher',1366,'light']]){
      const context=await browser.newContext({viewport:{width,height:850},colorScheme:color,acceptDownloads:true});
      const page=await context.newPage(),external=[],errors=[];
      page.on('request',request=>{if(/^https?:/u.test(request.url())&&!request.url().startsWith(base))external.push(request.url());});
      page.on('pageerror',error=>errors.push(error.message));
      await context.addInitScript(({role,color,demo})=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',color);
        if(demo)document.addEventListener('DOMContentLoaded',()=>{
          document.title='عرض ببيانات اصطناعية · '+document.title;
          const banner=document.createElement('p');
          banner.textContent='بيانات اصطناعية للعرض فقط';
          banner.setAttribute('role','note');
          banner.style.cssText='position:fixed;z-index:500;inset:0 0 auto;margin:0;text-align:center;background:#fff3c8;color:#183c40;font-weight:700;pointer-events:none';
          document.body.prepend(banner);
        });
      },{role,color,demo});
      await page.goto(base+'#school-help');
      const school=page.getByText('توظيف قَبَس في المدرسة',{exact:true});
      await school.click();
      const kit=page.getByRole('link',{name:'نماذج التطبيق الميداني',exact:true});
      assert.equal(await kit.count(),role==='teacher'?1:0);
      if(role==='teacher'){
        await page.goto(base+'#qb-teacher~interventions');
        const shell=await seedPlan(page);
        await shell.getByText('تدخّل اصطناعي للعرض',{exact:true}).first().click();
        assert.match(await shell.innerText(),/نقطة مئوية/u);
      }else{
        await seedLearner(page);
        await page.goto(base+(role==='student'?'#progress~subject-timss4math':'#progress~family-timss4math'));
        const timeline=page.locator('[data-evidence-timeline]');
        await timeline.waitFor();
        const records=await timeline.textContent();
        for(const title of ['مختبر قَبَس','سباق المعرفة','التشخيص التعليمي','الاختبارات الإلكترونية'])
          assert(records.includes(title),role+' timeline is missing '+title);
      }
      if(!demo){
        await checkIssue(page,role);
        if(process.env.QABAS_PILOT_ARTIFACTS){
          await page.setViewportSize({width:720,height:680});
          if(role==='student')await page.goto(base+'#qb-desk-timss4math');
          const detail=page.locator('#detailView.active');
          await detail.waitFor();
          const anchor=role==='teacher'?page.getByText('تدخّل اصطناعي للعرض',{exact:true}).first():detail.locator('.detail-head');
          await anchor.evaluate(async node=>{
            await document.fonts.ready;
            window.scrollTo({top:Math.max(0,node.getBoundingClientRect().top+scrollY-24),behavior:'instant'});
          });
          await page.screenshot({path:path.join(process.env.QABAS_PILOT_ARTIFACTS,role+'.jpg'),
            quality:85,animations:'disabled',clip:{x:0,y:0,width:720,height:540}});
        }
        if(role==='teacher'){
          await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:90000});
          await context.setOffline(true);
          await page.goto(base+'docs/qabas-v9-field-kit.html#summary');
          assert.equal(await page.locator('main > section').count(),10);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
          await page.emulateMedia({media:'print'});
          assert.equal(await page.locator('main > section:visible').count(),1);
          const pdf=await page.pdf({preferCSSPageSize:true});
          assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
          const countPages=bytes=>[...bytes.toString('latin1').matchAll(/\/Type \/Page\b/g)].length;
          assert.equal(countPages(pdf),1);
          await page.goto(base+'docs/qabas-v9-field-kit.html?view=all');
          assert.equal(await page.locator('main > section:visible').count(),10);
          assert.equal(countPages(await page.pdf({preferCSSPageSize:true})),10);
          if(process.env.QABAS_PILOT_ARTIFACTS)
            fs.writeFileSync(path.join(process.env.QABAS_PILOT_ARTIFACTS,'pilot-institutional-form.pdf'),pdf);
        }
        assert.deepEqual(external,[]);
        assert.deepEqual(errors,[]);
        await context.close();
      }
      console.log(role+' '+width+' '+color+' · local pilot checks passed');
    }
    if(demo){
      const input=createInterface({input:process.stdin,output:process.stdout});
      await input.question('اضغط Enter لإغلاق العرض وحذف بيانات الجلسة المؤقتة. ');
      input.close();
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
start().catch(error=>{console.error(error);process.exitCode=1;});
