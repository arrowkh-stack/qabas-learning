const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'), scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.wasm':'application/wasm'};
let serverUnavailable=false;
const server=http.createServer((request,response)=>{
  if(serverUnavailable) return response.writeHead(503).end();
  const name=new URL(request.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(name.slice(scope.length))||'index.html');
  if(!name.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});
const out=process.env.QABAS_LAB_REPORT_OUT;
const title='تقرير التجربة التفاعلية';
function verifyPdf(bytes){
  assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
  assert.match(bytes.toString('latin1'),/\/ToUnicode\b/);
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  const base=process.env.QABAS_LAB_REPORT_URL||'http://127.0.0.1:'+server.address().port+scope;
  async function setup(role,width,theme){
    const context=await browser.newContext({viewport:{width,height:880},hasTouch:width<800,acceptDownloads:true});
    await context.addInitScript(({role,theme})=>{
      if(window!==top)return;
      localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      localStorage.setItem('qabas-appearance',theme);
      window.print=()=>{
        dispatchEvent(new Event('beforeprint'));
        window.testPrint={text:document.querySelector('.qprint-generic')?.textContent,title:document.title};
      };
    },{role,theme});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    return {context,page,errors};
  }
  try {
    if(!process.env.QABAS_LAB_REPORT_BATCH_ONLY&&!process.env.QABAS_LAB_REPORT_OFFLINE){
      const paths=[['timss4science','plant-light','student',390,'dark'],
        ['timss4math','area','teacher',1440,'light'],['timss8math','dice-frequency','student',768,'light'],
        ['timss8science','wave','parent',768,'dark']];
      for(const [pathId,labId,role,width,theme] of paths){
        const {context,page,errors}=await setup(role,width,theme);
        await page.goto(base+'#qb-labs-'+pathId+'~review='+labId);
        const lab=page.locator('#qabasLabReview');
        const panel=lab.locator('[data-lab-report]');
        const report=panel.locator('.lab-report-content');
        await panel.locator('summary').click();
        const capture=lab.locator('[data-capture]');
        const manual=await capture.isVisible();
        if(manual){
          assert.match(await report.innerText(),/لم تُسجّل قراءات/);
          assert.equal(await report.locator('table,[data-go],input,.lab-report-conclusion').count(),0);
          await capture.click();
        }else{
          await report.locator('tbody tr').first().waitFor();
        }
        if(labId==='plant-light') {
          await lab.locator('.q-plant [data-lab-control="0"]').click();
        } else {
          const setting=lab.locator('[data-lab-setting]').first();
          await setting.evaluate(input=>{
            const current=Number(input.value), step=Number(input.step);
            input.value=String(current<Number(input.max)?current+step:current-step);
            input.dispatchEvent(new Event('input',{bubbles:true}));
          });
        }
        if(manual) await capture.click();
        await report.locator('tbody tr').nth(1).waitFor();
        assert.equal(await report.locator('tbody tr').count(),2);
        if(labId==='plant-light')
          assert.deepEqual(await report.locator('tbody tr td:last-child').allTextContents(),['متاحة','غير متاحة']);
        assert.match(await report.innerText(),/نتائج تجربتي/);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        assert.equal(await page.getByText('ورقة الاستقصاء',{exact:false}).count(),0);
        await lab.getByRole('button',{name:'استنتج',exact:true}).click();
        await lab.getByText('أضف ملاحظة إلى التقرير (اختياري)',{exact:true}).click();
        await lab.locator('#lab-conclusion').fill('استنتاج الطالب <نص تجريبي>');
        assert.equal(await report.locator('.lab-report-conclusion').textContent(),'استنتاج الطالب <نص تجريبي>');
        const answers=lab.locator('[data-verify] input');
        await answers.first().check();
        await lab.locator('[data-verify] button[type=submit]').click();
        await lab.getByText('حُفظ إنجاز المختبر على هذا الجهاز.').waitFor();
        assert.equal(await lab.locator('[data-lab-format]').inputValue(),'brief');
        assert.equal(await report.locator('.lab-report-figure').count(),0);
        await lab.locator('[data-lab-format]').selectOption('full');
        assert.match(await report.innerText(),/مفصّل/);
        const saved=await page.evaluate(({pathId,labId})=>{
          const row=QabasProgress.collect().data.labHistory.find(row=>row.lab===labId);
          return {row,url:labReportUrl(pathId,row),backupHasReport:QabasProgress.collect().data.labHistory.some(item=>
            item.lab===labId&&item.report?.readings.length===2)};
        },{pathId,labId});
        assert.equal(saved.backupHasReport,true);
        assert.equal(saved.row.report.conclusion,'استنتاج الطالب <نص تجريبي>');
        await panel.getByRole('button',{name:'طباعة التقرير',exact:true}).click();
        const dialog=page.locator('.qdoc-dialog[open]');
        await dialog.locator('[data-qdoc-preview]').click();
        await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
        await dialog.locator('button[type=submit]').click();
        await page.waitForFunction(()=>window.testPrint?.text);
        const printed=await page.evaluate(()=>window.testPrint);
        assert.match(printed.title,new RegExp(title));
        assert.match(printed.text,/استنتاج الطالب/);
        assert.doesNotMatch(printed.text,/طريقة الاستخدام|تحقّق من فهمك|ورقة الاستقصاء/);
        if(out) verifyPdf(await page.pdf({path:path.join(out,'native-'+labId+'.pdf'),preferCSSPageSize:true,printBackground:true}));
        await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
        await panel.getByRole('button',{name:'تنزيل التقرير PDF',exact:true}).click();
        const download=page.waitForEvent('download');
        await dialog.locator('button[type=submit]').click();
        await Promise.race([download,dialog.locator('[data-preview-save]').waitFor({state:'visible'})]);
        if(await dialog.locator('[data-preview-save]').isVisible()) await dialog.locator('[data-preview-save]').click();
        const item=await download;
        verifyPdf(fs.readFileSync(await item.path()));
        if(out) await item.saveAs(path.join(out,'actual-'+labId+'.pdf'));
        if(role!=='parent'){
          await page.goto(base+saved.url);
          const savedReport=page.locator('[data-saved-lab-report] .lab-report-content');
          await savedReport.waitFor();
          assert.equal(await savedReport.locator('tbody tr').count(),2);
          assert.match(await savedReport.locator('.lab-report-conclusion').textContent(),/نص تجريبي/);
        }
        if(labId==='plant-light'&&role==='student'){
          await page.evaluate(()=>QabasRoleUI.switchTo('parent'));
          await page.locator('[data-role-welcome=skip]').click();
          await page.goto(base+'#progress~family-'+pathId);
          await page.locator('.family-log > summary').click();
          const activity=page.locator('.family-log-row').filter({hasText:'أغيّر عوامل البناء الضوئي'}).first();
          await activity.locator('summary').click();
          await activity.getByRole('link',{name:'عرض تقرير التجربة'}).click();
          const parentReport=page.locator('[data-saved-lab-report] .lab-report-content');
          await parentReport.waitFor();
          assert.equal(await parentReport.locator('tbody tr').count(),2);
        }
        assert.deepEqual(errors,[]);
        console.log('Session, print, preview, download',labId,role,width,theme);
        await context.close();
      }
      const {context,page}=await setup('student',390,'light');
      for(const pathId of ['timss4math','timss4science']){
        await page.goto(base+'#qb-labs-'+pathId+'~classic');
        const lab=page.locator('#qabasLabReview');
        const reading=lab.locator('[data-reading]');
        await reading.waitFor();
        const panel=lab.locator('[data-lab-report]');
        const capture=lab.locator('[data-capture]');
        if(await capture.isVisible())await capture.click();
        await panel.locator('summary').click();
        await panel.locator('tbody tr').first().waitFor();
        assert.equal(await panel.locator('tbody tr').count(),1);
        await page.evaluate(()=>dispatchEvent(new Event('beforeprint')));
        assert.equal(await page.locator('.qprint-generic .lab-report-content').count(),1);
        await page.evaluate(()=>dispatchEvent(new Event('afterprint')));
      }
      await context.close();
      console.log('Both classic labs passed with their actual readings and native print preparation');
    }
    if(process.env.QABAS_LAB_REPORT_OFFLINE){
      const {context,page}=await setup('student',768,'dark');
      await page.goto(base);
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000});
      serverUnavailable=true;
      await page.evaluate(()=>{location.hash='qb-labs-timss4science~review=plant-light';});
      const panel=page.locator('[data-lab-report]');
      await panel.locator('summary').click();
      await panel.getByRole('button',{name:'تنزيل التقرير PDF'}).click();
      const dialog=page.locator('.qdoc-dialog[open]');
      await dialog.locator('[data-qdoc-preview]').click();
      await dialog.getByText('المعاينة جاهزة.',{exact:true}).waitFor();
      const [file]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-preview-save]').click()]);
      verifyPdf(fs.readFileSync(await file.path()));
      await context.close();
      console.log('Lab report and vector export loaded entirely from the PWA cache');
    }
    if(process.env.QABAS_LAB_REPORT_ALL||process.env.QABAS_LAB_REPORT_BATCH_ONLY) {
      const {catalog}=await import('../labs/catalog.mjs');
      for(let start=0;start<catalog.length;start+=24){
        const {context,page}=await setup('student',1366,'light');
        await page.goto(base+'#timss4math');
        for(const {id} of catalog.slice(start,start+24)){
          if(out&&process.env.QABAS_LAB_REPORT_RESUME&&fs.existsSync(path.join(out,'catalog-'+id+'.pdf'))) continue;
          const sample=await page.evaluate(async ({id,save})=>{
            const [{createLabReport},{controls}]=await Promise.all([import('./labs/report.mjs'),import('./labs/models.mjs')]);
            const initial=controls[id].map(spec=>spec[4]);
            const next=initial.map((value,index)=>index?value:value===controls[id][0][2]?value-controls[id][0][3]:value+controls[id][0][3]);
            const {source,options}=createLabReport(id,{readings:[{values:initial},{values:next}]});
            for(const graphic of source.querySelectorAll('svg')){
              if(/NaN|undefined|Infinity/.test(graphic.outerHTML)) throw Error('Invalid vector coordinates for '+id);
              if([...graphic.querySelectorAll('text')].some(label=>[...label.textContent].length!==1))
                throw Error('Unpositioned glyph can reverse an Arabic numeral for '+id);
            }
            const pdf=await QabasReportPdf.documentPdf(source,options);
            const bytes=new Uint8Array(await pdf.arrayBuffer());
            if(!save) return {signature:new TextDecoder().decode(bytes.slice(0,5)),rows:source.querySelectorAll('tbody tr').length};
            const encoded=await new Promise((resolve,reject)=>{
              const reader=new FileReader();
              reader.onload=()=>resolve(reader.result.split(',')[1]);
              reader.onerror=reject;
              reader.readAsDataURL(pdf);
            });
            return {encoded,rows:source.querySelectorAll('tbody tr').length};
          },{id,save:!!out});
          assert.equal(sample.rows,2,id);
          if(out){
            const bytes=Buffer.from(sample.encoded,'base64');
            verifyPdf(bytes);
            fs.writeFileSync(path.join(out,'catalog-'+id+'.pdf'),bytes);
          } else assert.equal(sample.signature,'%PDF-',id);
        }
        console.log('Catalog PDFs',Math.min(start+24,catalog.length),'/',catalog.length);
        await context.close();
      }
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
