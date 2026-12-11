const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {crc32}=require('node:zlib');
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
const mathPaths=['timss4math','timss8math','timss4science','timss8science'];
const fixtureStudents=[
  ['up','أمل فهد علي'],['flat','نورة حسن سالم'],['down','مها محمد يوسف'],['no-diagnosis','هند فؤاد سامي'],
  ['single','هدى صالح أحمد'],['different','سارة فارس سعيد'],['activities','منى عباس خالد'],
  ['none','ريم أحمد حسين'],['unknown','ندى علي محمد'],['intervention','علي ماهر حسن'],['repeat','رشا ناصر سعيد']
].map(([id,name])=>({id,name}));
function rosterWorkbook(names){
  const xml=s=>s.replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'})[c]);
  const sheet='<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+
    ['اسم الطالب',...names].map((name,i)=>'<row r="'+(i+1)+'"><c r="A'+(i+1)+'" t="inlineStr"><is><t>'+
      xml(name)+'</t></is></c></row>').join('')+'</sheetData></worksheet>';
  const files={'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '+
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="الطلبة" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':sheet};
  const local=[],central=[];
  let offset=0;
  for(const [name,text] of Object.entries(files)){
    const label=Buffer.from(name),bytes=Buffer.from(text),header=Buffer.alloc(30),entry=Buffer.alloc(46);
    header.writeUInt32LE(0x04034b50);header.writeUInt16LE(20,4);
    header.writeUInt32LE(crc32(bytes),14);header.writeUInt32LE(bytes.length,18);header.writeUInt32LE(bytes.length,22);
    header.writeUInt16LE(label.length,26);local.push(header,label,bytes);
    entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);entry.writeUInt16LE(20,6);
    entry.writeUInt32LE(crc32(bytes),16);entry.writeUInt32LE(bytes.length,20);entry.writeUInt32LE(bytes.length,24);
    entry.writeUInt16LE(label.length,28);entry.writeUInt32LE(offset,42);central.push(entry,label);
    offset+=header.length+label.length+bytes.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(Object.keys(files).length,8);
  end.writeUInt16LE(Object.keys(files).length,10);end.writeUInt32LE(Buffer.concat(central).length,12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,...central,end]);
}
async function sampleReports(page,subject){
  return page.evaluate(async ({subject,students})=>{
    const path=subject,term=1;
    const candidates=qbCatalog(path).filter(q=>q.semester===term&&Number.isInteger(q.answer)&&q.options?.length>1);
    const buckets=new Map(), selected=[];
    for(const question of candidates){
      const known=qbImportedQuestion(path,question.id);
      if(!known?.content||!known?.cognition||!known.skillKey||!known.difficulty||!known.type||!known.max)continue;
      const key=JSON.stringify([known.skillKey,known.content,known.cognition,known.difficulty,known.type,known.max]);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push({question,known});
    }
    const used=new Set();
    for(const cognition of QabasMastery.levels){
      let count=0;
      for(const list of buckets.values()){
        if(list[0].known.cognition!==cognition)continue;
        const next=list.filter(row=>row.known.aliases.every(key=>!used.has(key)));
        for(const first of next){
          if(count>=3)break;
          if(first.known.aliases.some(key=>used.has(key)))continue;
          const second=next.find(other=>other.known.aliases.every(key=>!used.has(key)&&!first.known.aliases.includes(key)));
          if(!second)continue;
          selected.push([first.question,second.question]);
          [...first.known.aliases,...second.known.aliases].forEach(key=>used.add(key));
          count++;
        }
        if(count>=3)break;
      }
    }
    if(selected.length<3)throw Error('Fewer than three verified pairs in '+path);
    const forms=[selected.map(pair=>pair[0]),selected.map(pair=>pair[1])];
    const independent=QabasMastery.aliases(forms[0][0]);
    const alternate=candidates.find(q=>{
      const info=qbImportedQuestion(path,q.id);
      const reference=qbImportedQuestion(path,forms[0][0].id);
      return info?.content&&info.cognition&&info.skillKey&&info.max&&info.difficulty!==reference.difficulty&&
        info.aliases.every(key=>!used.has(key)&&!independent.includes(key));
    });
    if(!alternate)throw Error('Missing alternate difficulty in '+path);
    const days=[Date.UTC(2026,8,17),Date.UTC(2026,9,22)];
    const student=id=>students.find(row=>row.id===id);
    function assess(id,day,correct,{repeat=false,different=false,unknown=false,kind='short',activity}={}){
      const questions=repeat?forms[0]:different?[alternate,...forms[1].slice(1)]:forms[day],date=days[day];
      const state={id:path,mode:'simulation',semester:term,kind,questions,completedAt:date,startedAt:date-60000,hints:{}};
      const rows=questions.map((q,i)=>diagItem(q,correct?q.answer:(q.answer+1)%q.options.length,i));
      const attempt=QabasReportExport.assessment(state,rows,'قياس '+student(id).name,qabasAssessmentSession(state,rows));
      attempt.student={name:student(id).name};
      if(unknown)attempt.items[0].id='unrecognized-fixture-question';
      if(activity){
        attempt.kind='classroom';attempt.activity='classroom:fixture';attempt.phase=activity;
        attempt.id+='/classroom';
      }
      return attempt;
    }
    const first=[assess('up',0,false),assess('flat',0,false),assess('down',0,true),assess('no-diagnosis',0,false),
      assess('single',0,true),assess('different',0,false),assess('unknown',0,false),assess('repeat',0,false),
      assess('intervention',0,false,{activity:'خط أساس'})];
    const game=QabasReportExport.game({activity:'stars',path,term,title:'جولة النجوم',date:days[0]+2000,total:1,
      log:[{id:forms[0][0].id,ok:true,hints:0}]});
    game.student={name:student('activities').name};
    first.push(game);
    const labRef=Object.entries(QabasLabIdentity).find(([,item])=>item.path===path);
    if(!labRef)throw Error('Missing lab '+path);
    const [labId,info]=labRef;
    const lab=QabasReportExport.lab({lab:labId,path,term,title:info.title,date:days[1]-2000,responses:[0],firstCorrect:0,sessionOrdinal:1});
    lab.student={name:student('activities').name};
    const later=[assess('up',1,true),assess('flat',1,false),assess('down',1,false),
      assess('no-diagnosis',1,true),assess('different',1,true,{different:true}),assess('repeat',1,true,{repeat:true}),
      assess('unknown',1,true,{unknown:true}),
      assess('intervention',1,true,{activity:'بعد التدخل'}),lab];
    const documents=[];
    for(const [name,attempts] of [
      ['baseline',first],['follow-up',later],['aggregate-overlap',[first[0],later[0],later[6]]]
    ]){
      const title='تقارير تجريبية · '+subjectTitle(path)+' · '+name;
      const source=document.createElement('article');
      source.innerHTML='<h2>'+QabasPrint.escape(title)+'</h2>'+QabasPrint.table('محاولات خيالية للاختبار',
        ['الاسم','النشاط','النتيجة','عدد البنود'],attempts.map(row=>[QabasPrint.escape(row.student.name),QabasPrint.escape(row.title),
          arNum(row.points)+' من '+arNum(row.possible),arNum(row.total)]));
      const blob=await QabasReportPdf.documentPdf(source,{title,reportData:{attempts}});
      documents.push({name:path+'-'+name+'.pdf',bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))});
    }
    return {documents,questions:forms.map(group=>group.map(q=>q.id))};
  },{subject,students:fixtureStudents});
}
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
  async function verifyPending(){
    const group={id:'pending-matching',name:'الرابع الابتدائي / ١',students:[],archives:[],current:null};
    const run=await open('teacher',390,'dark',group);
    const {page}=run;
    const active=fixtureStudents.slice(0,8);
    const names=[...active.map(row=>row.name),...Array.from({length:29},(_,i)=>'طالب محاكاة رقم '+(i+1))];
    // Excel keeps this compatibility-form spelling while the reports use the ordinary spelling.
    names[0]='ﺃﻣﻞ\u200f فهد علي';
    const workbook={name:'roster-37.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer:rosterWorkbook(names)};
    const sample=await sampleReports(page,'timss4math');
    const generated=await page.evaluate(async ({students,forms})=>{
      const variants=['رابع ١','رابع/١','الرابع الابتدائي / ١','الصف الرابع، الشعبة الأولى','٤ب١','4B1'];
      const attempts=[], reports=[];
      for(const [i,student] of students.entries())for(const [wave,ids] of forms.entries()){
        const questions=ids.map(id=>qbQuestion('timss4math',id));
        const won=wave?[true,false,false,true,false,true,false,false][i]:i===2;
        const completedAt=Date.UTC(2026,8+wave,17);
        const state={id:'timss4math',mode:'simulation',kind:'short',semester:1,questions,completedAt,startedAt:completedAt-60000,hints:{}};
        const rows=questions.map((q,j)=>diagItem(q,won?q.answer:(q.answer+1)%q.options.length,j));
        const attempt=QabasReportExport.assessment(state,rows,'قياس '+student.name,qabasAssessmentSession(state,rows));
        attempt.student={name:i===0?'أَمَل فَهْد علي':student.name,section:variants[(i+wave)%variants.length],
          ...(i%2?{id:'another-device-'+i,idScope:'local'}:{})};
        attempts.push(attempt);
        const source=document.createElement('article');
        source.innerHTML='<h2>'+QabasPrint.escape(attempt.title)+'</h2><p>'+arNum(attempt.points)+' من '+arNum(attempt.possible)+'</p>';
        const pdf=await QabasReportPdf.documentPdf(source,{title:attempt.title,reportData:{attempts:[attempt]}});
        reports.push({name:'pupil-'+i+'-wave-'+wave+'.pdf',bytes:Array.from(new Uint8Array(await pdf.arrayBuffer()))});
      }
      return {reports,attempts};
    },{students:active,forms:sample.questions});
    const pdfs=generated.reports.map(row=>({name:row.name,mimeType:'application/pdf',buffer:Buffer.from(row.bytes)}));
    const state=()=>page.evaluate(id=>QabasClassReports.get(id),group.id);
    await importCard(page).click();
    await page.locator('[data-cr-files]').setInputFiles(pdfs);
    await dialog(page).getByText('ملخّص الاستيراد',{exact:true}).waitFor();
    assert.deepEqual(await dialog(page).locator('.qcr-counts b').allTextContents(),['٠','٠','١٦','٠']);
    await dialog(page).getByRole('button',{name:'إضافة قائمة الطلبة',exact:true}).click();
    assert.equal(await page.locator('#qbClassManagement').evaluate(el=>el.open),true);
    assert.equal((await state()).entries.filter(row=>row.reason==='no-roster').length,16);

    // Save exactly the pending state and originals, then simulate old stored reason labels.
    await page.evaluate(id=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('qabas-teacher-reports-v1',1);
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction('classes','readwrite'),classes=tx.objectStore('classes'),read=classes.get(id);
        read.onsuccess=()=>{
          delete read.result.bindings;
          read.result.entries.forEach(entry=>{entry.reason='unknown';});
          classes.put(read.result,id);
        };
        tx.oncomplete=()=>{db.close();resolve();};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    }),group.id);
    const oldBackup=await page.evaluate(async group=>{
      const saved=JSON.parse(await (await QabasClassReports.exportBackup([group])).text());
      saved.classes[0].group.students=Array.from({length:37},(_,i)=>({id:'backup-pupil-'+i,name:group.roster[i]}));
      delete saved.classes[0].group.roster;
      return JSON.stringify(saved);
    },{...group,roster:names});
    await page.locator('#qbRosterFile').setInputFiles(workbook);
    await page.getByRole('button',{name:'أضف الأسماء إلى الصف',exact:true}).click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.every(row=>row.student),group.id);
    assert.equal(await page.evaluate(()=>qbClass().students.length),37);
    await importCard(page).click();
    assert.match(await page.locator('[data-cr-content]').innerText(),/١٦ تقريرًا معتمدًا/u);
    assert.equal(await page.locator('[data-cr-pending]').isVisible(),false);
    await page.locator('[data-panel="class"]').click();
    assert.match(await page.locator('[data-cr-content] .qcr-counts').first().innerText(),/٣٧[\s\S]*٨[\s\S]*٢٥ نقطة مئوية/u);
    assert.match(await page.locator('[data-cr-content]').innerText(),/بلا نتائج ٢٩/u);
    assert.ok(await page.locator('.qcp-domain svg rect').count()>0);
    assert.equal(await page.evaluate(()=>qbClass().students[0].name),names[0]);
    assert.equal((await state()).entries.every(row=>row.batch&&row.fileKey),true);
    await page.reload();
    await importCard(page).click();
    assert.deepEqual(await upload(page,pdfs),['٠','١٦','٠','٠']);
    await page.locator('[data-cr="undo"]').click();
    await dialog(page).getByRole('button',{name:'التراجع',exact:true}).click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.length===0,group.id);
    await page.locator('[data-panel="class"]').click();
    assert.match(await page.locator('[data-cr-content] .qcr-counts').first().innerText(),/٠\s+لديهم نتائج/u);
    await importCard(page).click();

    const externalStudent={name:active[0].name,section:'4B1',id:'school-external-08',idScope:'external'};
    const unresolved=generated.attempts.slice(0,2).map(row=>({...row,student:externalStudent}));
    assert.deepEqual(await upload(page,[file('external-pair',unresolved)]),['٠','٠','٢','٠']);
    const bundle=page.locator('.qcr-review-group');
    await bundle.locator('summary').click();
    const firstId=await page.evaluate(()=>qbClass().students[0].id);
    await bundle.locator('select').selectOption(firstId);
    await bundle.locator('[data-cr="assign-group"]').click();
    await dialog(page).getByRole('button',{name:'اعتماد المجموعة',exact:true}).click();
    await page.waitForFunction(async id=>(await QabasClassReports.get(id)).entries.every(row=>row.student),group.id);
    const newAttempt={...unresolved[0],id:'recognized-external-id-new-attempt'};
    assert.deepEqual(await upload(page,[file('enrolled-id',[newAttempt])]),['١','٠','٠','٠']);
    assert.equal((await state()).bindings.length,1);
    const wrong={...newAttempt,id:'outside-section',student:{...externalStudent,section:'4B2'}};
    const conflict={...newAttempt,id:'wrong-person',student:{...externalStudent,name:active[1].name}};
    assert.deepEqual(await upload(page,[file('untrusted',[wrong,conflict])]),['٠','٠','٢','٠']);
    await page.locator('[data-cr="rematch"]').click();
    await page.getByText('اكتملت إعادة المطابقة.',{exact:true}).waitFor();
    assert.deepEqual((await state()).entries.filter(row=>!row.student).map(row=>row.reason),['different-class','identity-conflict']);

    const fresh=await open('teacher',768,'light',{...group,id:'before-restore'});
    await fresh.page.getByText('النسخ الاحتياطي وإعدادات التقارير',{exact:true}).click();
    await fresh.page.locator('[data-cr-restore]').setInputFiles({name:'older-pending-backup.json',mimeType:'application/json',buffer:Buffer.from(oldBackup)});
    await dialog(fresh.page).getByRole('button',{name:'استعادة',exact:true}).click();
    await fresh.page.waitForFunction(async id=>qbTeacherData().some(row=>row.id===id)&&
      (await QabasClassReports.get(id)).entries.filter(row=>row.student).length===16,group.id);
    await fresh.page.getByLabel('الصف الحالي').selectOption(group.id);
    await fresh.page.locator('[data-panel="class"]').click();
    assert.match(await fresh.page.locator('[data-cr-content] .qcp-scope').first().textContent(),/٨ من الطلبة/u);
    const edits=await open('teacher',1366,'light',{...group,id:'identity-edits',name:'رابع ٢',
      students:[{id:'name-edit',name:'أمل فهد حسن'},{id:'id-edit',name:active[1].name},
        {id:'identical-a',name:'آمنة سعود يوسف'},{id:'identical-b',name:'امنة سعود يوسف'}]});
    const editPage=edits.page;
    const readEdits=()=>editPage.evaluate(()=>QabasClassReports.get('identity-edits'));
    await importCard(editPage).click();
    const editFiles=[
      {...generated.attempts[0],id:'name-change',student:{name:active[0].name,section:'رابع ١'}},
      {...generated.attempts[0],id:'id-change',student:{name:active[1].name,section:'رابع ١',id:'School-ID-31',idScope:'external'}},
      {...generated.attempts[0],id:'same-name',student:{name:'أَمِنة سعود يوسف',section:'رابع ١'}}
    ];
    assert.deepEqual(await upload(editPage,[file('identity-edits',editFiles)]),['٠','٠','٣','٠']);
    await editPage.getByText('النسخ الاحتياطي وإعدادات التقارير',{exact:true}).click();
    await editPage.locator('[data-cr-section] [name=section]').fill('الصف الرابع، الشعبة الأولى');
    await editPage.locator('[data-cr-section]').getByRole('button',{name:'حفظ',exact:true}).click();
    await editPage.getByText('حُفظت بيانات الصف والشعبة.',{exact:true}).waitFor();
    assert.deepEqual((await readEdits()).entries.map(row=>row.reason),['unknown','identity-conflict','ambiguous']);
    const rosterPanel=editPage.locator('#qbClassManagement');
    if(!await rosterPanel.evaluate(el=>el.open))await rosterPanel.locator(':scope > summary').click();
    const changeStudent=async (id,label,value)=>{
      await rosterPanel.locator('li[data-sid="'+id+'"]').getByRole('button',{name:'تعديل',exact:true}).click();
      const form=dialog(editPage);
      await form.getByLabel(label,{exact:true}).fill(value);
      await form.getByRole('button',{name:'حفظ البيانات',exact:true}).click();
      await form.waitFor({state:'hidden'});
      await editPage.waitForFunction(async student=>(await QabasClassReports.get('identity-edits')).entries.some(row=>row.student===student),id);
    };
    await changeStudent('name-edit','اسم الطالب',active[0].name);
    await changeStudent('id-edit','معرّف الطالب في التقارير (اختياري)','School-ID-31');
    assert.equal((await readEdits()).entries.find(row=>row.reason==='ambiguous').student,'');
    const added={...editFiles[0],id:'manual-add',student:{name:'أروى خالد محمود',section:'4B1'}};
    assert.deepEqual(await upload(editPage,[file('new-pupil',[added])]),['٠','٠','١','٠']);
    await rosterPanel.locator('form[onsubmit="qbAddStudent(event)"] [name=name]').fill('أروى خالد محمود');
    await rosterPanel.getByRole('button',{name:'أضف اسمًا',exact:true}).click();
    await editPage.waitForFunction(async ()=>(await QabasClassReports.get('identity-edits')).entries.find(row=>row.attempt.id==='manual-add')?.student);
    const concurrent=await open('teacher',390,'light',{...group,id:'concurrent-match'});
    await importCard(concurrent.page).click();
    await concurrent.page.locator('[data-cr-files]').setInputFiles(pdfs.slice(0,4));
    await concurrent.page.evaluate(pupils=>{
      const current=qbClass();
      qbWrite('classes',[{...current,students:pupils}]);
      qbTeacherDraw();
    },active.slice(0,2));
    await concurrent.page.waitForFunction(async ()=>{
      const rows=(await QabasClassReports.get('concurrent-match')).entries;
      return rows.length===4&&rows.every(row=>row.student);
    });
    assert.deepEqual(errors,[]);
    await concurrent.context.close();
    await edits.context.close();
    await fresh.context.close();
    await run.context.close();
    console.log('16 genuine PDFs, 37 XLSX names, 8 pupils with results, 29 without, no pending; reload, duplicates, undo, group identity and legacy backup passed.');
  }
  async function verifyProgress(){
    const expected={};
    const output=process.env.QABAS_PROGRESS_ARTIFACTS;
    for(const [index,pathName] of mathPaths.entries()){
      const group={id:'results-'+pathName,name:'صف المقارنة التجريبي',students:fixtureStudents,archives:[],current:null};
      const run=await open('teacher',[390,1280,768,390][index],index%2?'light':'dark',group);
      const {page}=run;
      const fixture=await sampleReports(page,pathName);
      const docs=fixture.documents.map(row=>({name:row.name,mimeType:'application/pdf',buffer:Buffer.from(row.bytes)}));
      if(output)for(const doc of docs)fs.writeFileSync(path.join(output,doc.name),doc.buffer);
      const intervention=page.locator('[data-cr-content] .qcp-intervention');
      const classCard=page.locator('[data-panel="class"]');
      const interventionsCard=page.locator('[data-panel="interventions"]');
      await page.getByRole('heading',{name:'التقدّم التعليمي العام'}).waitFor();
      assert.equal(await classCard.getAttribute('aria-pressed'),'true');
      await interventionsCard.click();
      assert.equal(await intervention.count(),0);
      await importCard(page).click();
      assert.deepEqual(await upload(page,[...docs,{...docs[0],name:'copy.pdf'}]),['١٩','٤','٠','٠']);
      const measured=await page.evaluate(pathName=>{
        const lookup=(path,id,activity,key)=>qbImportedQuestion(path,id,undefined,activity,key);
        return QabasClassReports.get('results-'+pathName).then(({entries})=>{
          const profiles=QabasClassProgress.classView(entries,qbClass().students.map(student=>student.id),lookup,QabasMastery);
          return {summary:{count:profiles.primary.participants.length,change:profiles.primary.change,
            participants:profiles.primary.participants.map(row=>row.id),intervention:profiles.intervention.change,
            scored:profiles.scored,comparable:profiles.comparable},
            individuals:Object.fromEntries([...profiles.students].map(([id,data])=>
              [id,{direction:data.direction,change:data.primary?.change??null,unclassified:data.unclassified.questions}])),
            subjects:QabasClassProgress.summaries(profiles,'content',pathName,QabasMastery)};
        });
      },pathName);
      assert.deepEqual(measured.summary,{count:4,change:25,participants:['up','flat','down','no-diagnosis'],
        intervention:100,scored:10,comparable:5});
      assert.deepEqual(Object.fromEntries(Object.entries(measured.individuals).map(([id,row])=>[id,row.change])),
        {up:100,flat:0,down:-100,'no-diagnosis':100,single:null,different:null,activities:null,none:null,unknown:null,intervention:100,repeat:null});
      assert.equal(measured.individuals.unknown.unclassified,1);
      assert.equal(measured.subjects.length,pathName==='timss8math'||pathName==='timss8science'?4:3);
      assert.equal(new Set(fixture.questions.flat()).size,fixture.questions.flat().length);
      expected[pathName]={...measured,questions:fixture.questions};
      await classCard.click();
      await page.locator('[data-cr-content] svg polyline').waitFor();
      assert.match(await page.locator('[data-cr-content] .qcr-counts').first().innerText(),/٢٥/u);
      assert.match(await page.locator('[data-cr-content] .qcp-scope').first().innerText(),/٤ من الطلبة/u);
      if(output)await page.screenshot({path:path.join(output,pathName+'-class-overview.png'),fullPage:true});
      await interventionsCard.click();
      assert.equal(await intervention.getByRole('heading').textContent(),'متابعة التدخلات التعليمية');
      assert.match(await intervention.innerText(),/١٠٠ نقطة مئوية.*١ من الطلبة/u);
      assert.equal(await intervention.locator('svg rect').count(),2);
      assert.match(await intervention.innerText(),/تحديد أثر التدخّل سببيًا/u);
      await page.getByText('تصفية القياسات',{exact:true}).click();
      await page.locator('[data-cr-filters] [name="to"]').fill('2026-09-30');
      await page.getByRole('button',{name:'تطبيق التصفية'}).click();
      await intervention.getByText('بانتظار القياس بعد التدخل',{exact:true}).waitFor();
      assert.equal(await intervention.locator('svg').count(),0);
      await page.getByText('تصفية القياسات',{exact:true}).click();
      await page.getByRole('button',{name:'إعادة ضبط التصفية'}).click();
      await intervention.locator('svg').waitFor();
      await page.getByText('سجل المتابعة وإعادة التقويم',{exact:true}).click();
      assert.match(await page.locator('[data-cr-content] table').last().innerText(),/خط أساس/u);
      await classCard.click();
      const low=page.locator('.qcp-directions details').filter({hasText:'انخفاض الأداء المقاس'});
      await low.locator('summary').click();
      await low.getByRole('button',{name:'مها محمد يوسف'}).click();
      assert.equal(await intervention.count(),0);
      const points=page.locator('[data-qcp-point]');
      assert.equal(await points.count(),2);
      await points.last().press('Enter');
      assert.match(await page.locator('[data-qcp-point-info]').textContent(),/٠٪/u);
      if(output)await page.screenshot({path:path.join(output,pathName+'-student.png'),fullPage:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if(index<2){
        await page.locator('[data-cr="students-back"]').click();
        await page.getByRole('button',{name:/علي ماهر حسن/}).click();
        await intervention.locator('svg').waitFor();
        if(output)await intervention.screenshot({path:path.join(output,pathName+'-intervention.png')});
        await page.locator('[data-cr-format]').selectOption(index?'full':'brief');
        const waiting=page.waitForEvent('download');
        await page.locator('[data-cr="pdf"]').click();
        const dialog=page.locator('.qdoc-dialog[open]');
        await dialog.locator('[type=submit]').click();
        const save=dialog.locator('[data-preview-save]');
        await Promise.race([waiting,save.waitFor({state:'visible'})]);
        if(await save.isVisible())await save.click();
        const download=await waiting;
        const bytes=fs.readFileSync(await download.path());
        assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
        const pdfPages=await page.evaluate(async(bytes)=>{
          const task=await QabasReportTransfer.openPdf(Uint8Array.from(bytes));
          try{
            const doc=await task.promise;
            return await Promise.all(Array.from({length:doc.numPages},async(_,i)=>
              (await (await doc.getPage(i+1)).getTextContent()).items.map(item=>item.str).join(' ')));
          }finally{await task.destroy();}
        },Array.from(bytes));
        const text=pdfPages.join(' ');
        assert.match(text,/TIMSS 2027/u);
        assert.match(text.replace(/\s/gu,''),/متابعةالتدخلاتالتعليمية.*قبلالتدخل.*بعدالتدخل/u);
        if(output)fs.writeFileSync(path.join(output,pathName+'-progress.pdf'),bytes);
      }
      if(index===0){
        await page.locator('[data-panel="class"]').click();
        await page.evaluate(()=>window.print=()=>{window.testPrint=true;});
        await page.locator('[data-cr="print"]').click();
        await page.locator('.qdoc-dialog[open] [type=submit]').click();
        await page.waitForFunction(()=>window.testPrint===true);
        assert.ok(await page.locator('.qprint-generic .qcp-chart').count()>=2);
        assert.equal(await page.locator('.qprint-generic .qcp-intervention svg rect').count(),2);
        if(output)await page.pdf({path:path.join(output,'class-progress-native-a4.pdf'),preferCSSPageSize:true,printBackground:true});
        await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
        await page.getByText('سجل الأنشطة والتقارير',{exact:true}).click();
        const followUp=page.locator('.qcr-log li').filter({hasText:'قياس أمل فهد علي'}).first();
        await followUp.locator('[data-cr="remove"]').click();
        await dialog(page).getByRole('button',{name:'حذف التقرير',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.qcp-scope').textContent.includes('٣ من الطلبة'));
        assert.match(await page.locator('[data-cr-content] .qcr-counts').first().innerText(),/٠ نقطة مئوية/u);
        await page.locator('[data-panel="students"]').click();
        await page.locator('[data-qcp-search]').fill('مها');
        await page.locator('[data-qcp-sort]').selectOption('direction');
        assert.equal(await page.locator('.qcp-students [data-cr="student"]').count(),1);
        assert.match(await page.locator('.qcp-students').innerText(),/انخفاض الأداء المقاس/u);
        const manual=await open('teacher',768,'light',{...group,id:'manual-class',students:[fixtureStudents[0]]});
        const manualPage=manual.page, setup=manualPage.locator('form[onsubmit="qbOpenClassSession(event)"]');
        const manage=manualPage.getByText('إدارة الصف والتقويم الصفي',{exact:true});
        if(!await setup.isVisible())await manage.click();
        for(const [i,ids] of fixture.questions.entries()){
          await setup.getByText('ربط الأسئلة بالبنك للمقارنة (اختياري)',{exact:true}).click();
          await setup.locator('[name=count]').fill(String(ids.length));
          await setup.locator('[name=path]').selectOption(pathName);
          await setup.locator('[name=questionIds]').fill(ids.join(' '));
          await setup.locator('[name=phase]').selectOption(i?'بعد التدخل':'خط أساس');
          await setup.getByRole('button',{name:'ابدأ جلسة',exact:true}).click();
          const marks=manualPage.locator('.qb-scroll select[data-mark]');
          assert.equal(await marks.count(),ids.length);
          for(const mark of await marks.all())await mark.selectOption(i?'correct':'wrong');
          await manualPage.getByRole('button',{name:'إنهاء الجلسة وحفظ التقرير',exact:true}).click();
          await dialog(manualPage).getByRole('button',{name:'إنهاء وحفظ النتائج',exact:true}).click();
          await setup.waitFor();
          if(!i){
            await manualPage.locator('[data-panel="interventions"]').click();
            await manualPage.getByText('بانتظار القياس بعد التدخل',{exact:true}).waitFor();
          }
        }
        await manualPage.locator('[data-panel="interventions"]').click();
        await manualPage.getByText('التغير المرصود بعد التدخّل',{exact:false}).waitFor();
        await manualPage.locator('[data-panel="class"]').click();
        assert.match(await manualPage.locator('[data-cr-content] .qcr-counts').first().innerText(),/١٠٠ نقطة مئوية/u);
        await manual.context.close();
      }
      console.log(pathName+': authentic parallel forms, 19 imported attempts, four paired learners, +25 group points.');
      await run.context.close();
    }
    if(output)fs.writeFileSync(path.join(output,'expected-results.json'),JSON.stringify(expected,null,2));
  }
  try{
    if(process.env.QABAS_MATCH_ONLY){await verifyPending();return;}
    if(process.env.QABAS_PROGRESS_ONLY){await verifyProgress();assert.deepEqual(errors,[]);return;}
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
    await page.locator('summary').filter({hasText:'نقص بيانات الهوية'}).click();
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
    const backupSettings=page.locator('[data-cr-settings]');
    if(!await backupSettings.evaluate(details=>details.open))await backupSettings.locator('summary').click();
    const waitingForBackup=page.waitForEvent('download');
    await backupSettings.locator('[data-cr="backup"]').click();
    const backupLink=backupSettings.getByRole('link',{name:'تنزيل النسخة الاحتياطية',exact:true});
    await backupLink.waitFor();
    if(await backupLink.evaluate(link=>document.activeElement===link))await backupLink.press('Enter');
    const backup=await waitingForBackup;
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
