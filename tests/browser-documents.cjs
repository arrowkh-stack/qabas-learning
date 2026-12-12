const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml',
  '.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
let localNetworkDisabled=false;
const server=http.createServer((req,res)=>{
  if(localNetworkDisabled) return res.writeHead(503).end();
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const name='طالب افتراضي للاختبار', section='رابع/١';
const out=process.env.QABAS_DOCUMENT_OUT;
const scenarios=[
  {route:'#worksheet-timss4math',id:'paper',width:1366,fields:[name,'رابع 1'],print:'طباعة الاختبار',save:'تنزيل PDF'},
  {route:'#worksheet-timss4science~document=practice',id:'worksheet',width:768,theme:'dark',fields:['','رابع 1'],print:'طباعة ورقة العمل',save:'تنزيل PDF'},
  {route:'#qb-teacher-worksheet',id:'key',role:'teacher',width:390,print:'طباعة نموذج الإجابة',save:'تنزيل نموذج الإجابة PDF'},
  {route:'#simulation-timss4math~term=0&count=5',id:'result-brief',width:390,fields:['',''],finish:true,domains:false,print:'طباعة التقرير',save:'تنزيل PDF',noViewer:true},
  {route:'#simulation-timss8science~term=0&count=5',id:'result-full',width:1366,theme:'dark',fields:[name,'رابع 1'],finish:true,full:true,print:'طباعة التقرير',save:'تنزيل PDF'},
  {route:'#simulation-timss8math~term=0&count=5',id:'result-math8',width:768,fields:['رحّال علي أحمد',''],finish:true,print:'طباعة التقرير',save:'تنزيل PDF'},
  {route:'#simulation-timss4science~term=1&count=5',id:'result-science4',width:768,fields:[name,'رابع 1'],finish:true,print:'طباعة التقرير',save:'تنزيل PDF'},
  {route:'#progress',id:'progress',width:768,fields:[name,''],print:'طباعة جميع التقارير',save:'تنزيل جميع التقارير PDF'},
  {route:'#progress~family-timss4math',id:'family',width:768,theme:'dark',fields:[name,'رابع 1'],print:'طباعة تقرير التقدّم',save:'تنزيل تقرير التقدّم PDF'},
  ...[1,3].map(answers=>({route:'#timss4science',id:'plan-'+answers,width:answers===1?390:1366,
    answers,fields:['',''],noViewer:true,print:'طباعة التقرير',save:'تنزيل PDF'})),
  {route:'#qb-labs-timss4science~review=cells',id:'lab',width:768,fields:[name,'رابع 1'],print:'طباعة التقرير',save:'تنزيل التقرير PDF'},
  {route:'#qb-teacher',id:'class-individual',role:'teacher',width:1366,fields:[name,'رابع 1'],print:'طباعة تقرير الطالب',save:'تنزيل PDF'},
  {route:'#qb-teacher',id:'class-aggregate',role:'teacher',width:768,print:'طباعة تقرير الجلسة',save:'تنزيل PDF'},
  {route:'#qb-teacher',id:'class-paper',role:'teacher',width:768,paperResult:true,print:'طباعة تقرير الجلسة',save:'تنزيل PDF'},
  {route:'institution.html',id:'institution',role:'teacher',width:1366,print:'طباعة التقرير',save:'تنزيل PDF'},
  ...['number-treasures','bahrain-knowledge-drive'].map(id=>({
    route:'games/'+id+'.html',id,width:390,theme:'dark',fields:[name,'رابع 1'],game:true,print:'طباعة التقرير',save:'تنزيل PDF'
  })),
];
function checkPdf(bytes) {
  assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
  assert.match(bytes.toString('latin1'),/\/ToUnicode\b/);
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const base=process.env.QABAS_DOCUMENT_URL||'http://127.0.0.1:'+server.address().port+scope;
  async function open(settings){
    const context=await browser.newContext({viewport:{width:settings.width,height:900},reducedMotion:'reduce',
      hasTouch:settings.width<800,acceptDownloads:true,serviceWorkers:settings.noViewer?'block':'allow'});
    await context.addInitScript(({role='student',theme='light',noViewer,capturePlan})=>{
      if(window!==top) return;
      localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      localStorage.setItem('qabas-appearance',theme);
      if(noViewer) Object.defineProperty(navigator,'pdfViewerEnabled',{value:false});
      if(capturePlan){
        window.planPdfText=[];
        Object.defineProperty(window,'QabasVectorPdf',{set(engine){
          const wrapper={...engine,async create(...args){
            const pdf=await engine.create(...args);
            return {...pdf,page(...size){
              const canvas=pdf.page(...size);
              if(!canvas.capturesPlan){
                const fill=canvas.fillText.bind(canvas);
                canvas.fillText=(text,...position)=>{window.planPdfText.push(text);return fill(text,...position);};
                canvas.capturesPlan=true;
              }
              return canvas;
            }};
          }};
          Object.defineProperty(window,'QabasVectorPdf',{value:wrapper,configurable:true});
        },configurable:true});
      }
      const makeUrl=URL.createObjectURL;
      URL.createObjectURL=function(blob){
        if(blob.type==='application/pdf') window.testPdf=blob.arrayBuffer();
        return makeUrl.call(this,blob);
      };
      window.print=()=>{
        dispatchEvent(new Event('beforeprint'));
        const sheet=document.querySelector('.qprint-generic,#resultPrintSheet,body.qb-key-only .worksheet-key,.worksheet-page');
        window.printed={title:document.title,text:sheet?.textContent,open:!!document.querySelector('.qdoc-dialog[open]')};
        if(!window.keepPrintLayout) dispatchEvent(new Event('afterprint'));
      };
    },{role:settings.role,theme:settings.theme,noViewer:settings.noViewer,capturePlan:settings.answers||settings.id==='family'});
    const page=await context.newPage();
    page.setDefaultTimeout(20000);
    const errors=[], requests=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>requests.push(request.url()+' '+(request.postData()||'')));
    if(process.env.QABAS_DOCUMENT_DEBUG){
      page.on('console',message=>{if(message.type()==='error') console.log('console',message.text());});
      page.on('requestfailed',request=>console.log('failed request',request.url(),request.failure()));
      page.on('response',response=>{if(response.status()>=400)console.log('HTTP error',response.status(),response.url());});
    }
      const seed=['family','progress'].includes(settings.id);
      await page.goto(base+(seed?'#simulation-timss4math~term=0&count=5':settings.route));
      if(seed){
        await page.locator('.exam-finish-trigger').waitFor();
        await page.evaluate(()=>{
          const question=assessmentScopedPool({path:'timss4math',semester:0},'simulation').find(q=>q.options&&
            Number.isInteger(q.answer)&&!q.answerRule&&!assessmentCompound(q));
          challengeState.questions[0]=question;
          drawChallenge();
        });
        await page.locator('.qb-choice-card').first().click();
        await page.locator('.exam-finish-trigger').click();
        await page.locator('.exam-finish-dialog').getByRole('button',{name:'تسليم الاختبار',exact:true}).click();
        await page.locator('.result-report').waitFor();
        if(settings.id==='family'){
          await page.evaluate(()=>QabasRoleUI.switchTo('parent'));
          await page.locator('[data-role-start]').click();
        }
        await page.goto(base+settings.route);
      }
    return {context,page,errors,requests,dialog:page.locator('.qdoc-dialog[open]')};
  }
  try{
    for(const settings of scenarios.filter(entry=>!process.env.QABAS_KIND||entry.id.includes(process.env.QABAS_KIND))){
      const {context,page,errors,requests,dialog}=await open(settings);
      if(settings.id==='institution'){
        const form=page.locator('#aggregate');
        for(const [date,valid,passed] of [['2026-12-10','8','6'],['2026-12-11','0','0']]){
          for(const [key,value] of Object.entries({date,eligible:'12',valid,passed}))
            await form.locator('[name='+key+']').fill(value);
          await form.getByRole('button',{name:'احفظ المؤشر محليًا'}).click();
        }
        await page.reload();
        const rows=page.locator('#records li');
        assert.equal(await rows.count(),2);
        assert.match(await rows.nth(0).innerText(),/لا تتوفر نتائج لهذا القياس/u);
        assert.doesNotMatch(await rows.nth(0).innerText(),/٪/u);
        assert.match(await rows.nth(1).innerText(),/٦ من ٨ \(٧٥٪\)/u);
      }
      if(settings.id==='key'){
        await page.locator('#qbWorksheetSetup button[type=submit]').click();
        await page.locator('.worksheet-key summary').click();
      }
      if(settings.id==='lab'){
        const worksheet=page.locator('[data-lab-document=print]');
        await worksheet.waitFor({state:'attached'});
        await worksheet.evaluate(el=>{
          for(let node=el.parentElement;node;node=node.parentElement) if(node.tagName==='DETAILS') node.open=true;
        });
      }
      if(settings.id.startsWith('class')){
        await page.locator('#qbTeachContent').waitFor();
        await page.evaluate(({name,paperResult})=>{
          qbWrite('classes',[{id:'test-class',name:'رابع ١',students:[],current:null,archives:[{
            date:Date.now(),phase:paperResult?'اختبار ورقي مصحّح':'خط الأساس',skills:['الكسور'],students:[{name,values:['correct']}]
          }]}]);qbTeacherDraw();
        },{name,paperResult:settings.paperResult});
        await page.locator('#qbClassManagement > summary').click();
        await page.locator('.qb-class-report summary').click();
      }
      if(settings.finish) {
        await page.locator('.exam-finish-trigger').waitFor();
        if(await page.locator('.qb-choice-card:visible').count()) await page.locator('.qb-choice-card:visible').first().click();
        await page.locator('.exam-finish-trigger').click();
        await page.locator('.exam-finish-dialog').getByRole('button',{name:'تسليم الاختبار',exact:true}).click();
        if(settings.full) await page.locator('#resultReportFormat').selectOption('full');
        if(settings.domains===false) await page.locator('#resultReportDomains').uncheck();
      }
      if(settings.answers){
        const route=await page.evaluate(()=>{
          const subject='timss4science';
          const groups=Map.groupBy(assessmentScopedPool({path:subject,semester:0},'simulation'),q=>QabasDiagnostics.skill(q).primary);
          const [skill,questions]=[...groups].map(([key,items])=>{
            const chosen=[],evidence=[];
            for(const q of items){
              if(!q.options||!Number.isInteger(q.answer)||q.answerRule||assessmentCompound(q)) continue;
              const response=QabasMastery.response(q,diagItem(q,(q.answer+1)%q.options.length,chosen.length));
              if(QabasMastery.assessment([...evidence,response]).independent<=chosen.length) continue;
              chosen.push(q);evidence.push(response);
              if(chosen.length===3) break;
            }
            return [key,chosen];
          }).find(([,items])=>items.length===3);
          window.trainingTestQuestions=questions;
          return QabasDiagnostics.route(subject,[skill],'run',{per:3});
        });
        await page.evaluate(hash=>{location.hash=hash;},route);
        await page.locator('.exam-finish-trigger').waitFor();
        await page.evaluate(()=>{challengeState.questions=window.trainingTestQuestions;drawChallenge();});
        for(let i=0;i<settings.answers;i++){
          const wrong=await page.evaluate(()=>{const q=challengeState.questions[challengeState.i];return (q.answer+1)%q.options.length;});
          await page.locator('.qb-choice-card').nth(wrong).click();
          await page.locator('#nextChallenge').click();
        }
        const dialog=page.locator('.exam-finish-dialog');
        if(!await dialog.isVisible()) await page.locator('.exam-finish-trigger').click();
        await dialog.getByRole('button',{name:'تسليم الاختبار',exact:true}).click();
        if(settings.answers===3) await page.locator('#resultReportFormat').selectOption('full');
        const next=page.locator('.qperf-next');
        if(settings.answers===1)assert.match(await next.textContent(),/أدلة غير كافية[\s\S]+ابدأ التشخيص/u);
        else assert.match(await next.textContent(),/تكرر الخطأ[\s\S]+ابدأ الشرح/u);
      }
      if(settings.game) {
        const gameFields=page.locator('[data-game-student-fields] input');
        assert.deepEqual(await gameFields.evaluateAll(fields=>fields.map(field=>[field.placeholder,field.value])),[
          ['محمد أحمد علي',''],['رابع/٢','']
        ]);
        const help=page.locator('.game-help[open]');
        if(await help.count()) await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
        await page.locator('#all').click();
        await page.waitForFunction(()=>active);
        await page.evaluate(()=>{audio=false;challenge(false);answer(queue[i].a);result(false);});
      }
      const savedAttempts=()=>page.evaluate(()=>typeof readAttempts==='function'?JSON.stringify(readAttempts()):null);
      const before=await savedAttempts();
      const sectionForActions=settings.game?'#gameDocumentActions':settings.finish?'.result-report':
        settings.id==='class-individual'?'.qb-class-report ul':settings.id.startsWith('class-')?'.qb-class-report > .qdoc-grid':'body';
      const actions=page.locator(sectionForActions);
      const trigger=async label=>{
        const control=actions.locator('button').filter({has:page.getByText(label,{exact:true})}).first();
        const titled=actions.getByRole('button',{name:label,exact:true}).first();
        if(await control.count()){
          await control.evaluate(el=>{
            for(let node=el.parentElement;node;node=node.parentElement) if(node.tagName==='DETAILS') node.open=true;
          });
        }
        await titled.click();
      };
      async function fields() {
        await dialog.waitFor();
        assert.equal(await dialog.locator('[name=school]').count(),0);
        if(settings.fields) {
          await dialog.locator('[name=name]').fill(settings.fields[0]);
          await dialog.locator('[name=section]').fill(settings.fields[1]);
        } else assert.equal(await dialog.locator('input').count(),0);
      }
      if(settings.id==='paper') {
        await page.evaluate(()=>QabasRoles.storage.setItem('qabas-pdf-student-v1',JSON.stringify({name:'٩٣١',section:'873463'})));
        await trigger(settings.print);
        const identity=dialog.locator('.qabas-student-field');
        assert.deepEqual(await identity.evaluateAll(fields=>fields.map(f=>[f.value,f.placeholder,f.required])),[
          ['','محمد أحمد علي',false],['','رابع/٢',false]
        ]);
        await dialog.locator('[name=section]').fill('8517');
        await dialog.locator('[data-qdoc-preview]').click();
        assert.equal(await dialog.locator('[name=section]').evaluate(f=>f.validity.customError),true);
        assert.equal(await page.evaluate(()=>window.testPdf!==undefined),false);
        await dialog.locator('[data-qdoc-cancel]').click();
      }
      await trigger(settings.print);
      await fields();
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
      const preview=Buffer.from(await page.evaluate(async()=>Array.from(new Uint8Array(await window.testPdf))));
      checkPdf(preview);
      if(settings.noViewer) assert.ok(await dialog.locator('.qdoc-html-document').isVisible());
      else if(await page.evaluate(()=>navigator.pdfViewerEnabled)) {
        await dialog.getByText('العرض في النافذة',{exact:true}).click();
        await dialog.locator('iframe').waitFor();
      }
      if(out) fs.writeFileSync(path.join(out,settings.id+'-preview.pdf'),preview);
      if(settings.game||settings.id==='paper'){
        const savingPreview=page.waitForEvent('download');
        await dialog.locator('[data-preview-save]').click();
        const fromPreview=await savingPreview;
        checkPdf(fs.readFileSync(await fromPreview.path()));
        assert.ok(fromPreview.suggestedFilename()===name+' - رابع-١.pdf');
        await dialog.locator('[data-qdoc-cancel]').click();
        await trigger(settings.print);
        await dialog.waitFor();
        assert.equal(await dialog.locator('[name=name]').inputValue(),name);
        assert.equal(await dialog.locator('[name=section]').inputValue(),section);
      }
      if(settings.answers){
        const plan=dialog.locator('.qd-plan-table');
        assert.deepEqual(await plan.locator('th').allTextContents(),['اليوم والمدة','المهارة','النشاط التدريبي','الهدف']);
        const content=await plan.textContent();
        assert.doesNotMatch(content,/امسح رمز التدريب|المهارة والنشاط/u);
        assert.equal(content.includes('الإجابات المستقلة لا تكفي لتحديد خط الأساس.'),settings.answers===1);
        assert.equal(content.includes('خط الأساس من الإجابات المستقلة: ٠٪'),settings.answers===3);
        const lines=(await page.evaluate(()=>window.planPdfText)).join('\n');
        assert.match(lines,/عدد التدريبات: [٢٣]/u);
        assert.doesNotMatch(lines,/\.عدد التدريبات|امسح رمز التدريب/u);
        if(out) await dialog.screenshot({path:path.join(out,settings.id+'-html.png')});
      }
      if(settings.id==='family'){
        const lines=(await page.evaluate(()=>window.planPdfText)).join('\n');
        assert.match(lines,/خطوة مقترحة لابني[\s\S]+المهارة[\s\S]+النشاط التدريبي/u);
        assert.doesNotMatch(lines,/امسح رمز التدريب/u);
      }
      await page.evaluate(value=>{window.keepPrintLayout=value;},Boolean(out));
      await dialog.locator('[type=submit]').click();
      await page.waitForFunction(()=>window.printed?.text);
      const printed=await page.evaluate(()=>window.printed);
      assert.equal(printed.open,false);
      if(settings.fields?.[0]) assert.ok(printed.text.includes(settings.fields[0])&&printed.title.startsWith(settings.fields[0]));
      if(settings.fields?.[1]) assert.ok(printed.title.includes(section.replace('/','-')));
      if(out) {
        const native=await page.pdf({path:path.join(out,settings.id+'-native.pdf'),preferCSSPageSize:true,printBackground:true});
        checkPdf(native);
        await page.evaluate(()=>{dispatchEvent(new Event('afterprint'));});
      }
      await trigger(settings.save);
      await fields();
      const download=page.waitForEvent('download');
      await dialog.locator('[type=submit]').click();
      const save=dialog.locator('[data-preview-save]');
      await Promise.race([download,save.waitFor({state:'visible'})]);
      if(await save.isVisible()) await save.click();
      const file=await download;
      checkPdf(fs.readFileSync(await file.path()));
      if(out)await file.saveAs(path.join(out,settings.id+'-download.pdf'));
      if(!process.env.QABAS_DOCUMENT_URL&&/^(?:result-|progress$|family$|lab$|class-|number-treasures$|bahrain-knowledge-drive$)/u.test(settings.id)){
        const extracted=await page.evaluate(async()=>{
          const buffer=await window.testPdf;
          if(!buffer)throw Error('The PDF renderer did not expose its output');
          const {report,provenance}=await QabasReportTransfer.read(new Blob([buffer]));
          return {provenance,attempts:report.attempts};
        });
        assert.equal(extracted.provenance,'confirmed',settings.id);
        assert.ok(extracted.attempts.length,settings.id);
        assert.ok(extracted.attempts.every(attempt=>attempt.id),settings.id);
        if(settings.paperResult)assert.equal(extracted.attempts[0].kind,'paper');
        console.log(settings.id,'round-tripped its machine-readable PDF data');
      }
      if(settings.fields?.[0]) assert.ok(file.suggestedFilename().startsWith(settings.fields[0]));
      if(settings.id==='result-math8') assert.ok(file.suggestedFilename()==='رحّال علي أحمد.pdf');
      assert.ok(file.suggestedFilename().endsWith('.pdf'));
      assert.equal(file.suggestedFilename(),printed.title+'.pdf');
      if(settings.id==='lab'){
        const nativeTitle=await page.evaluate(()=>{
          window.keepPrintLayout=false;
          window.print();
          return window.printed.title;
        });
        assert.equal(nativeTitle,printed.title);
      }
      assert.equal(await savedAttempts(),before);
      assert.deepEqual(errors,[]);
      assert.ok(!requests.some(request=>decodeURI(request).includes(name)));
      if(settings.id==='paper'){
        await page.goto(base+'#simulation-timss4math~term=0&count=5');
        await page.locator('.exam-finish-trigger').click();
        await page.locator('.exam-finish-dialog').getByRole('button',{name:'تسليم الاختبار',exact:true}).click();
        await page.locator('.result-report').getByRole('button',{name:'طباعة التقرير',exact:true}).click();
        await dialog.waitFor();
        assert.equal(await dialog.locator('[name=name]').inputValue(),name);
        assert.equal(await dialog.locator('[name=section]').inputValue(),section);
        await page.evaluate(()=>{window.printed=null;window.keepPrintLayout=false;});
        await dialog.locator('[type=submit]').click();
        await page.waitForFunction(()=>window.printed?.text);
        assert.match(await page.evaluate(()=>window.printed.title),
          /^طالب افتراضي للاختبار - رابع-١$/u);
      }
      await context.close();
      console.log(settings.id,'preview, print and download passed');
    }
    if(!process.env.QABAS_KIND||process.env.QABAS_KIND==='svg-labels'){
      const {context,page}=await open({route:'#grade4-math-bank',role:'teacher',width:900,noViewer:true});
      const labels=await page.evaluate(async()=>{
        const course='timss4math';
        renderWorksheet(course,0,[qbQuestion(course,'m4-9-10')]);
        const sheet=document.querySelector('.worksheet-page');
        const original=[...sheet.querySelectorAll('.worksheet-question svg text')].map(node=>node.textContent);
        const exportPdf=()=>QabasReportPdf.documentPdf(sheet,{title:'اختبار رسم هندسي'});
        await exportPdf();
        const convert=window.SVGtoPDF;
        const drawn=[];
        window.SVGtoPDF=(doc,svg,...args)=>{
          if(svg.querySelector('text')) drawn.push([...svg.querySelectorAll('text')].map(node=>node.textContent));
          return convert(doc,svg,...args);
        };
        try{
          const pdf=await exportPdf();
          const unchanged=[...sheet.querySelectorAll('.worksheet-question svg text')].map(node=>node.textContent);
          const bytes=new Uint8Array(await pdf.arrayBuffer());
          const task=await QabasReportTransfer.openPdf(bytes.slice());
          try{
            const document=await task.promise;
            const result=await document.getPage(1);
            const extracted=(await result.getTextContent()).items.map(item=>item.str?.normalize('NFKC').trim());
            return {original,unchanged,drawn,extracted,bytes:Array.from(bytes)};
          }finally{await task.destroy();}
        }finally{window.SVGtoPDF=convert;}
      });
      assert.deepEqual(labels.original,['\u2066أ\u2069','\u2066ب\u2069','\u2066ج\u2069']);
      assert.deepEqual(labels.unchanged,labels.original);
      assert.deepEqual(labels.drawn,[labels.original]);
      for(const letter of ['أ','ب','ج'])assert(labels.extracted.includes(letter),'Missing vertex letter '+letter);
      checkPdf(Buffer.from(labels.bytes));
      await context.close();
      console.log('Worksheet PDF preserves vertex letters and excludes invisible controls from SVG drawing');
    }
    if(!process.env.QABAS_KIND||process.env.QABAS_KIND==='fault'){
      const settings={route:'institution.html',role:'teacher',width:768,noViewer:true};
      const {context,page,dialog}=await open(settings);
      let failed=0;
      const wasm='**/harfbuzz.wasm';
      await page.route(wasm,route=>{failed++;return route.abort();});
      await page.locator('#institutionDocumentActions').getByRole('button',{name:'طباعة التقرير'}).click();
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.locator('.qdoc-html-document').waitFor();
      assert.equal(failed,2);
      assert.match(await dialog.locator('.qdoc-html-document').textContent(),/تقرير مؤشرات المبادرة/);
      await dialog.locator('[data-preview-print]').click();
      await page.waitForFunction(()=>window.printed?.text);
      assert.equal(failed,2);
      await page.unroute(wasm);
      await page.locator('#institutionDocumentActions').getByRole('button',{name:'طباعة التقرير'}).click();
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
      checkPdf(Buffer.from(await page.evaluate(async()=>Array.from(new Uint8Array(await window.testPdf)))));
      await dialog.locator('[data-qdoc-cancel]').click();
      await context.close();
      console.log('WASM failure, HTML fallback, retry and independent native print passed');
      const manual=await open(settings);
      await manual.page.evaluate(()=>Object.defineProperty(navigator,'userActivation',{value:{isActive:false}}));
      await manual.page.locator('#institutionDocumentActions').getByRole('button',{name:'تنزيل PDF'}).click();
      await manual.dialog.locator('[type=submit]').click();
      const save=manual.dialog.locator('[data-preview-save]');
      await save.waitFor();
      const [file]=await Promise.all([manual.page.waitForEvent('download'),save.click()]);
      checkPdf(fs.readFileSync(await file.path()));
      await manual.context.close();
      console.log('Explicit PDF download after user activation expires passed');
    }
    if(!process.env.QABAS_KIND||process.env.QABAS_KIND==='issue'){
      const {context,page,dialog}=await open({route:'#progress',width:768});
      await page.locator('.qr-page-trigger [data-qreport]').click();
      const issue=page.locator('.qr-dialog');
      await issue.locator('[name=topic]').selectOption('tools');
      await issue.locator('[name=type]').selectOption('visual');
      await issue.locator('[name=description]').fill('وصف تجريبي دون معلومات شخصية.');
      await issue.locator('[name=method][value=pdf]').check();
      await issue.getByRole('button',{name:'معاينة البلاغ'}).click();
      await issue.locator('[data-qr-action=download]').click();
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
      const [file]=await Promise.all([page.waitForEvent('download'),dialog.locator('[type=submit]').click()]);
      checkPdf(fs.readFileSync(await file.path()));
      assert.ok(await issue.locator('[data-qr-file-link]').isVisible());
      assert.match(file.suggestedFilename(),/^بلاغ قَبَس.+QB-[0-9A-F]{16}\.pdf$/);
      await context.close();
      console.log('Problem report PDF and local sharing link passed');
    }
    if(!process.env.QABAS_DOCUMENT_URL&&(!process.env.QABAS_KIND||process.env.QABAS_KIND==='pwa')){
      const {context,page,dialog}=await open({route:'',role:'teacher',width:768});
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000});
      const release=fs.readFileSync(path.join(root,'service-worker.js'),'utf8').match(/const version='([^']+)'/)[1];
      assert.equal(await page.evaluate(async release=>{
        const key=(await caches.keys()).find(name=>name.endsWith(':'+release));
        if(!key) return false;
        const cache=await caches.open(key);
        return !!await cache.match(new URL('./vendor/educational-pdf/harfbuzz-module.js?defer=1',location.href));
      },release),true);
      const transferFixture=await page.evaluate(async()=>{
        const source=document.createElement('article');
        source.textContent='تقرير تقويم تجريبي';
        const blob=await QabasReportPdf.documentPdf(source,{title:'تقرير تقويم',reportData:{attempts:[
          {id:'offline-probe',kind:'exam',path:'timss4math',total:1,points:1,possible:1}
        ]}});
        return Array.from(new Uint8Array(await blob.arrayBuffer()));
      });
      localNetworkDisabled=true;
      const offline=await context.newPage();
      await offline.goto(base+'#qb-teacher');
      assert.equal(await offline.evaluate(async data=>{
        const {report}=await QabasReportTransfer.read(new Blob([Uint8Array.from(data)]));
        return report.attempts[0]?.id;
      },transferFixture),'offline-probe');
      await offline.close();
      localNetworkDisabled=false;
      await page.goto(base+'institution.html');
      assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
      localNetworkDisabled=true;
      await page.locator('#institutionDocumentActions').getByRole('button',{name:'تنزيل PDF'}).click();
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor().catch(async error=>{
        console.log('offline document status:',await dialog.locator('[role=status]').textContent());
        throw error;
      });
      const [file]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-preview-save]').click()]);
      checkPdf(fs.readFileSync(await file.path()));
      await context.close();
      console.log('Offline PWA cache loaded the complete PDF writer and reader in fresh documents');
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
