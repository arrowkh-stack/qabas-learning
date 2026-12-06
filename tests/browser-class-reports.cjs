const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), mount='/qabas-learning/';
const mime={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',
  webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2'};
const server=http.createServer((request,response)=>{
  const pathname=new URL(request.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'content-type':mime[path.extname(file).slice(1)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});
const roster={id:'test-class',name:'الصف الرابع',students:[
  {id:'learner1',name:'أحمد علي يوسف',reportId:'Q-49'},{id:'learner2',name:'مريم حسن جعفر'},
],archives:[],current:null};
const date=Date.UTC(2026,11,2);
const attempt=(id,kind='exam',name=roster.students[0].name,fields={})=>({id,kind,activity:kind,title:'نشاط '+id,
  date,path:'timss4math',term:1,points:2,possible:3,total:3,student:{name},...fields});
const file=(name,attempts)=>({name:name+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({
  format:'qabas-education-report',schema:1,id:name,attempts
}))});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port, base=origin+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const errors=[];
  async function open(role='teacher',width=390,theme='light',seed=null){
    const context=await browser.newContext({viewport:{width,height:850},acceptDownloads:true,serviceWorkers:'block'});
    await context.addInitScript(({role,theme})=>{
      localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      localStorage.setItem('qabas-appearance',theme);
      window.print=()=>dispatchEvent(new Event('afterprint'));
    },{role,theme});
    const page=await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>errors.push(e.message));
    const outside=[];
    page.on('request',request=>{if(!request.url().startsWith(origin)&&!request.url().startsWith('blob:'))outside.push(request.url());});
    await page.goto(base+'#qb-teacher');
    if(seed)await page.evaluate(group=>{qbWrite('classes',[group]);qbTeacherDraw();},seed);
    return {context,page,outside};
  }
  const importCard=page=>page.locator('[data-panel="import"]');
  const dialog=page=>page.locator('dialog[open]');
  const close=page=>dialog(page).getByRole('button',{name:'إغلاق',exact:true}).click();
  const entries=page=>page.evaluate(id=>QabasClassReports.get(id),roster.id);
  async function upload(page,files){
    await page.locator('[data-cr-files]').setInputFiles(files);
    await dialog(page).getByText('ملخّص الاستيراد',{exact:true}).waitFor();
    const counts=await dialog(page).locator('.qcr-counts b').allTextContents();
    await close(page);
    return counts;
  }
  try{
    const {context,page,outside}=await open('teacher',390,'light',roster);
    await importCard(page).click();
    await page.getByText('النسخ الاحتياطي وإعدادات التقارير',{exact:true}).click();
    await page.locator('[data-cr-section] [name=section]').fill('رابع ١');
    await page.locator('[data-cr-section]').getByRole('button',{name:'حفظ',exact:true}).click();
    await page.getByText('حُفظت بيانات الصف والشعبة.').waitFor();
    const pdfBytes=await page.evaluate(async attempt=>{
      const source=document.createElement('article');
      source.innerHTML='<h2>تقرير اختبار إلكتروني</h2><p>أسئلة تقويمية</p>';
      const blob=await QabasReportPdf.documentPdf(source,{title:'تقرير اختبار إلكتروني',reportData:{attempts:[attempt]}});
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },attempt('pdf','exam','احمد علي يوسف',{student:{name:'احمد علي يوسف',id:'Q-49',section:'رابع 1'}}));
    const pdf={name:'تقرير إلكتروني.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdfBytes)};
    assert.ok(pdf.buffer.includes(Buffer.from('qabas-report-v1.txt')),'PDF has its embedded data file');
    const extracted=await page.evaluate(async data=>{
      const {report,provenance}=await QabasReportTransfer.read(new Blob([new Uint8Array(data)]));
      return {provenance,id:report.attempts[0]?.id};
    },pdfBytes);
    assert.deepEqual(extracted,{provenance:'confirmed',id:'pdf'});
    const old=await page.evaluate(async()=>{
      const source=document.createElement('article');
      source.innerHTML='<h2>الاختبار الإلكتروني</h2><p>اسم الطالب: أحمد علي يوسف</p><p>الصف والشعبة: رابع ١</p><p>الدرجة: ٢ من ٣</p>';
      const blob=await QabasReportPdf.documentPdf(source,{title:'تقرير الاختبار الإلكتروني | قَبَس',subject:'الرياضيات | الصف الرابع'});
      return QabasReportTransfer.read(blob);
    });
    assert.equal(old.provenance,'legacy');
    assert.equal(old.report.attempts[0].kind,'exam');
    assert.equal(old.report.attempts[0].student.name,'أحمد علي يوسف');
    assert.equal(old.report.attempts[0].points,2);
    const ambiguous=attempt('unknown','lab','أحمد يوسف');
    const wrongClass=attempt('other','exam',roster.students[0].name,{path:'timss8math',student:{name:roster.students[0].name,section:'ثامن ٢'}});
    const bad={name:'broken.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-broken test document')};
    assert.deepEqual(await upload(page,[pdf,file('مجمع',[attempt('a','lab'),attempt('b','game',roster.students[1].name),ambiguous,wrongClass]),bad]),
      ['٣','٠','٢','١']);
    assert.equal((await entries(page)).entries.length,5);
    assert.deepEqual(await upload(page,[{...pdf,name:'renamed.pdf'},file('new-aggregate',[attempt('a','lab'),attempt('c','practice')])]),
      ['١','٢','٠','٠']);
    await page.reload();
    await importCard(page).click();
    assert.equal((await entries(page)).entries.length,6);
    await page.locator('[data-cr="undo"]').click();
    await dialog(page).getByRole('button',{name:'التراجع',exact:true}).click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.length===5,roster.id);
    const pending=page.locator('.qcr-log li').filter({hasText:'نشاط unknown'});
    await pending.locator('select').selectOption('learner2');
    await pending.locator('[data-cr="assign"]').click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.some(row=>row.attempt?.id==='unknown'&&row.student==='learner2'),roster.id);

    await page.locator('[data-panel="class"]').click();
    await page.getByText('سجل الأنشطة والتقارير',{exact:true}).click();
    const pdfRow=page.locator('.qcr-log li').filter({hasText:'نشاط pdf'});
    await pdfRow.locator('[data-cr="view"]').click();
    await dialog(page).locator('.qcr-original').waitFor();
    await dialog(page).locator('[data-next]:disabled').waitFor();
    assert.equal(await dialog(page).locator('.qcr-original').evaluate(canvas=>canvas.width>300),true);
    await close(page);
    const game=page.locator('.qcr-log li').filter({hasText:'نشاط b'});
    await game.locator('[data-cr="reassign"]').click();
    await dialog(page).locator('select').selectOption('learner1');
    await dialog(page).getByRole('button',{name:'حفظ',exact:true}).click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.some(row=>row.attempt?.id==='b'&&row.student==='learner1'),roster.id);
    await page.getByText('سجل الأنشطة والتقارير',{exact:true}).click();
    await game.locator('[data-cr="remove"]').click();
    await dialog(page).getByRole('button',{name:'حذف التقرير',exact:true}).click();
    await page.waitForFunction(async id=>!(await QabasClassReports.get(id)).entries.some(row=>row.attempt?.id==='b'),roster.id);
    await page.locator('[data-panel="students"]').click();
    await page.locator('[data-cr="student"][data-student="learner1"]').click();
    await page.getByText('سجل الأنشطة والتقارير',{exact:true}).click();
    await page.locator('.qcr-log li').filter({hasText:'نشاط pdf'}).locator('[data-cr-select]').check();
    await page.locator('[data-cr="pdf"]').click();
    const pdfDialog=page.locator('.qdoc-dialog[open]');
    const waiting=page.waitForEvent('download');
    await pdfDialog.locator('[type=submit]').click();
    const save=pdfDialog.locator('[data-preview-save]');
    await Promise.race([waiting,save.waitFor({state:'visible'})]);
    if(await save.isVisible())await save.click();
    const reportDownload=await waiting;
    assert.ok(reportDownload.suggestedFilename().startsWith(roster.students[0].name));
    const reexported=await page.evaluate(data=>QabasReportTransfer.read(new Blob([Uint8Array.from(data)])),
      Array.from(fs.readFileSync(await reportDownload.path())));
    assert.deepEqual(reexported.report.attempts.map(row=>row.id),['pdf']);
    if(process.env.QABAS_REPORT_ARTIFACTS)
      await reportDownload.saveAs(path.join(process.env.QABAS_REPORT_ARTIFACTS,'qabas-report-selected.pdf'));
    await page.getByText('النسخ الاحتياطي وإعدادات التقارير',{exact:true}).click();
    const [backup]=await Promise.all([page.waitForEvent('download'),page.locator('[data-cr="backup"]').click()]);
    const backupPath=await backup.path();
    const restored=await open('teacher',768,'dark',{...roster,id:'empty',name:'صف جديد',students:[]});
    await restored.page.getByText('النسخ الاحتياطي وإعدادات التقارير',{exact:true}).click();
    await restored.page.locator('[data-cr-restore]').setInputFiles(backupPath);
    await dialog(restored.page).getByRole('button',{name:'استعادة',exact:true}).click();
    await restored.page.waitForFunction(id=>qbTeacherData().some(row=>row.id===id),roster.id);
    assert.equal((await entries(restored.page)).entries.length,4);
    await restored.page.getByLabel('الصف الحالي').selectOption(roster.id);
    await restored.page.locator('[data-panel="class"]').click();

    for(const width of [320,390,768,1280]){
      await restored.page.setViewportSize({width,height:850});
      assert.equal(await restored.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'student report UI at '+width);
      if(process.env.QABAS_REPORT_ARTIFACTS)
        await restored.page.screenshot({path:path.join(process.env.QABAS_REPORT_ARTIFACTS,'qabas-reports-'+width+'.png')});
    }
    await importCard(page).click();
    const large=Array.from({length:40},(_,i)=>file('دفعة-'+i,[attempt('large-'+i,'practice',roster.students[i%2].name)]));
    assert.deepEqual(await upload(page,large),['٤٠','٠','٠','٠']);
    assert.equal((await entries(page)).entries.length,44);
    assert.deepEqual(errors,[]);
    assert.ok(!outside.some(url=>decodeURI(url).includes(roster.students[0].name)));
    const parent=await open('parent');
    assert.equal(await parent.page.locator('#qbClassReports').count(),0);
    await parent.context.close();
    await restored.context.close();
    await context.close();
    console.log('Class reports: actual PDF, mixed batch, duplicate, undo, review, reassign, delete, reload, backup, restore, screens and large batch passed.');
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
