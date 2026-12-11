const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.md':'text/plain; charset=utf-8'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const site='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  try{
    for(const [role,title,width,color] of [['student','دليل الطالب',390,'light'],['teacher','دليل المعلم',1280,'light'],['parent','دليل ولي الأمر',820,'dark']]){
      const context=await browser.newContext({viewport:{width,height:820},colorScheme:color,serviceWorkers:'block'});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(site);
      await page.locator('[data-role-pick="'+role+'"]').click();
      const welcome=page.locator('.role-dialog[open]');
      assert.equal(await welcome.locator('details').evaluate(node=>node.open),false);
      await welcome.getByText('كيف أبدأ؟',{exact:true}).click();
      await welcome.getByText('يُحفظ التقدّم في متصفحك.',{exact:false}).waitFor();
      await welcome.getByRole('button',{name:'ابدأ رحلتك في قَبَس'}).click();
      await page.goto(site+'#privacy');
      await page.getByText('معرفة المزيد عن الخصوصية',{exact:true}).click();
      await page.getByText('اختيار الدور يغيّر واجهة قَبَس فقط.',{exact:false}).waitFor();
      await page.getByRole('link',{name:'دليل الاستخدام والمساعدة'}).click();
      await page.getByRole('heading',{name:title,exact:true}).waitFor();
      const guide=page.locator('#qabasSchoolGuide');
      assert.equal(await guide.locator('li').count(),4);
      const image=guide.locator('img');
      await image.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=>document.querySelector('#qabasSchoolGuide img')?.naturalWidth===720);
      assert(await image.getAttribute('alt'));
      await page.getByText('توظيف قَبَس في المدرسة',{exact:true}).click();
      const playbook=await page.getByRole('link',{name:'وثيقة التوظيف وقائمة التحقّق'}).getAttribute('href');
      assert((await page.request.get(new URL(playbook,site).href)).ok());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      const pdf=await page.evaluate(async({title,artifacts})=>{
        const result=await QabasReportPdf.documentPdf(document.getElementById('qabasSchoolGuide'),
          {title,timss:false,allowMissingArtwork:false});
        const blob=result instanceof Blob?result:result.blob;
        const bytes=new Uint8Array(await blob.arrayBuffer());
        const task=await QabasReportTransfer.openPdf(bytes.slice());
        try{
          const doc=await task.promise;
          const first=await doc.getPage(1);
          const viewport=first.getViewport({scale:1});
          const canvas=document.createElement('canvas');
          canvas.width=viewport.width;canvas.height=viewport.height;
          await first.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
          return {size:bytes.length,header:await blob.slice(0,5).text(),pages:doc.numPages,
            bytes:artifacts?Array.from(bytes):null,preview:artifacts?canvas.toDataURL('image/png').split(',')[1]:null};
        }finally{await task.destroy();}
      },{title,artifacts:Boolean(process.env.QABAS_READINESS_ARTIFACTS)});
      assert(pdf.size>10000&&pdf.pages>=1&&pdf.pages<=4);
      assert.equal(pdf.header,'%PDF-');
      const out=process.env.QABAS_READINESS_ARTIFACTS;
      if(out){
        fs.writeFileSync(path.join(out,role+'-guide.pdf'),Buffer.from(pdf.bytes));
        fs.writeFileSync(path.join(out,role+'-pdf-page1.png'),Buffer.from(pdf.preview,'base64'));
        await guide.screenshot({path:path.join(out,role+'-guide.png')});
      }
      assert.deepEqual(errors,[]);
      console.log(role+' onboarding, local privacy, guide, screenshot and help verified');
      await context.close();
    }
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
