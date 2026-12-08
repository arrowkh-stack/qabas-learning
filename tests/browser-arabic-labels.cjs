const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..');
const mount='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});
const output=process.env.QABAS_LABELS_OUT;

async function verify(page){
  return page.evaluate(async()=>{
    const data=await (await fetch('lesson-summaries/timss4math/3-1.json')).json();
    const source=QabasLearnMaster.summary(data,4);
    const svg=source.querySelector('svg[data-pdf-shaped-labels]');
    const labels=[...svg.querySelectorAll('text')].map(node=>node.textContent);
    const artwork='<svg viewBox="20 40 280 140" font-size="18" fill="#153d50" style="font-family:Tahoma">'+
      '<g transform="translate(16 5)"><text text-anchor="middle" x="155" y="75">مِحور الفئات</text>'+
      '<text x="245" y="109" direction="ltr" data-label-direction="ltr" text-anchor="end">١٤/٢٣</text>'+
      '<text x="45" y="113" text-anchor="middle" transform="rotate(-90 45 113)">التَّدرُّج</text></g></svg>';
    const chart=QabasQuestionVisuals.sourceChart('timss4math-source-memo1-data-9');
    const statistics=await (await fetch('lesson-summaries/timss8math/10-2.json')).json();
    const histogram=QabasLearnMaster.summary(statistics,8).querySelector('svg[data-pdf-shaped-labels]');
    const report={reference:'QABAS-TEST',created:'',type:'',details:[],description:'اختبار الرسم',
      context:{markup:svg.outerHTML+artwork+chart+histogram.outerHTML}};
    const preview=QabasReportPdf.preview(report);
    const svgLabels=preview.querySelector('svg[data-pdf-shaped-labels]').querySelectorAll('text[data-label-direction="ltr"]');
    const fraction=preview.querySelector('g[transform="translate(16 5)"] text[direction="ltr"]');
    const blob=await QabasReportPdf.documentPdf(preview,{title:'اختبار سلامة تسميات الرسم',timss:false});
    const bytes=new Uint8Array(await blob.arrayBuffer());
    const task=await QabasReportTransfer.openPdf(bytes.slice());
    try{
      const document=await task.promise;
      const text=[];
      for(let i=1;i<=document.numPages;i++){
        const pdfPage=await document.getPage(i);
        text.push(...(await pdfPage.getTextContent()).items.filter(x=>x.str).map(x=>({text:x.str,matrix:x.transform})));
      }
      return {labels, fraction:fraction?.getAttribute('data-label-direction'), svgLabels:svgLabels.length,text,bytes:Array.from(bytes)};
    }finally{await task.destroy();}
  });
}
async function main(){
  if(output)fs.mkdirSync(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+mount;
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
    for(const [width,height,theme] of [[320,568],[820,1180],[1366,768]]
      .flatMap(([width,height])=>['light','dark'].map(theme=>[width,height,theme]))){
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme,serviceWorkers:'block'});
      await context.addInitScript(theme=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
        localStorage.setItem('qabas-appearance',theme);
      },theme);
      const page=await context.newPage();
      await page.goto(base+'#qb-lessons-timss4math~learn=3-1&phase=learn');
      const step=page.locator('[data-qlm="step"]');
      await step.click();
      const figure=page.locator('[data-qlm-stage] svg[data-pdf-shaped-labels]');
      assert.deepEqual(await figure.locator('text').allTextContents(),['الوسيلة','التكرار','الحافلة','٦','المشي','٤','السيارة','٥']);
      const clipped=await page.evaluate(()=>{
        const testBoard=document.createElement('div');
        testBoard.innerHTML=assessmentDrawingBoard({title:'شبكة الاختبار',columns:6,rows:6,anchors:[[3,6,'م'],[6,2,'ظ']]});
        document.body.append(testBoard);
        const svg=testBoard.querySelector('svg');
        const {width,height}=svg.viewBox.baseVal;
        const cut=[...svg.querySelectorAll('text')].filter(label=>{
          const box=label.getBBox();
          return box.x<0||box.y<0||box.x+box.width>width||box.y+box.height>height;
        }).map(label=>label.textContent);
        testBoard.remove();
        return cut;
      });
      assert.deepEqual(clipped,[]);
      if(output)await figure.screenshot({path:path.join(output,'lesson-'+width+'-'+theme+'.png')});
      if(width===1366&&theme==='light'){
        const result=await verify(page);
        assert.equal(result.fraction,'ltr');
        assert.equal(result.svgLabels,3);
        const normalize=str=>str.normalize('NFKC').replace(/[\p{M}\p{Bidi_Control}\s]/gu,'');
        const labels=normalize(result.text.map(x=>x.text).join(''));
        for(const label of ['الحافلة','السيارة','مِحور الفئات','١٤/٢٣','مدرسة الصنوبر'])
          assert(labels.includes(normalize(label)),label);
        assert(result.text.some(x=>x.text==='٣٥'), 'Multi-digit Arabic tick retains its digit order');
        assert(result.text.some(x=>x.text==='٠–٩'), 'Histogram keeps both ends of the interval in authored order');
        const rotated=normalize(result.text.filter(x=>Math.abs(x.matrix[1])>1).map(x=>x.text).join(''));
        // PDF.js can emit ligature characters in visual order for vertical text.
        assert.deepEqual([...rotated].sort(),[...'التدرجعددالتلاميذ'].sort());
        if(output){
          fs.writeFileSync(path.join(output,'labels-vector.pdf'),Buffer.from(result.bytes));
          await page.evaluate(async()=>{
            const lesson=await (await fetch('lesson-summaries/timss4math/3-1.json')).json();
            await QabasPrint.ready(QabasPrint.prepare(QabasLearnMaster.summary(lesson,4),
              {title:lesson.title,subject:'الرياضيات'}));
          });
          await page.emulateMedia({media:'print'});
          await page.pdf({path:path.join(output,'labels-print.pdf'),preferCSSPageSize:true,printBackground:true});
        }
      }
      await context.close();
      console.log(width+' '+theme+': original labels retained');
    }
  }finally{await browser?.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
