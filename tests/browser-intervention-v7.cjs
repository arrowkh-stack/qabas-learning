const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
    for(const [width,color] of [[390,'light'],[820,'dark'],[1366,'light']]){
      const context=await browser.newContext({viewport:{width,height:840},colorScheme:color,
        serviceWorkers:width===1366?'allow':'block'});
      await context.addInitScript(({color})=>{
        localStorage.setItem('qabas-roles-v1','{"role":"teacher"}');
        localStorage.setItem('qabas-appearance',color);
      },{color});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base+'#qb-teacher~interventions');
      const skills=await page.evaluate(()=>{
        const course='timss4math';
        const candidates=qbCatalog(course).map(q=>qbImportedQuestion(course,q.id)).filter(q=>
          q?.max===1&&q.skillKey&&q.term===1&&q.content&&q.cognition&&q.difficulty&&q.type);
        const forms=Map.groupBy(candidates,q=>JSON.stringify([q.skillKey,q.content,q.cognition,q.difficulty,q.type]));
        const parts=[], used=new Set();
        for(const items of forms.values()){
          const aliases=new Set(used), distinct=items.filter(q=>{
            if(q.aliases.some(alias=>aliases.has(alias)))return false;
            q.aliases.forEach(alias=>aliases.add(alias));
            return true;
          });
          if(distinct.length<3)continue;
          const group=distinct.slice(0,3);
          parts.push(group);
          group.flatMap(q=>q.aliases).forEach(alias=>used.add(alias));
          if(parts.length===3)break;
        }
        if(parts.length<3)throw Error('No three equivalent disjoint forms in the test bank');
        const students=[{id:'pupil',name:'طالب اختبار اصطناعي'},{id:'other',name:'طالب آخر تجريبي'}];
        const archives=['خط أساس','بعد التدخل','متابعة'].map((phase,index)=>({
          phase,date:Date.UTC(2026,8,15+7*index,5),measurement:{path:course,ids:parts.map(group=>group[index].id)},
          skills:['أ','ب','ج'],
          students:students.map(row=>({...row,values:index?['correct','correct','correct']:['wrong','wrong','correct']}))
        }));
        qbWrite('classes',[{id:'test-v7',name:'رابع ٢',students,archives,current:null}]);
        qbTeacherDraw();
        return [...new Set(parts.map(group=>group[0].skillKey))];
      });
      const shell=page.locator('#qbClassReports');
      if(!(await shell.locator('[data-panel=interventions]').evaluate(el=>el.getAttribute('aria-pressed')==='true')))
        await shell.locator('[data-panel=interventions]').click();
      await shell.getByText('خطّط لتدخّل تعليمي',{exact:true}).click();
      const form=shell.locator('[data-cr-plan]');
      await form.locator('[name=skills]').selectOption(skills);
      await form.locator('[name=students]').selectOption(['pupil']);
      await form.locator('[name=baseline]').fill('2026-09-15');
      await form.locator('[name=completion]').fill('2026-09-22');
      await form.locator('[name=follow]').fill('2026-09-29');
      await form.locator('[name=activity]').fill('تدريب موجّه تجريبي');
      await form.getByRole('button',{name:'حفظ خطة التدخّل'}).click();
      await shell.getByText('حُفظت خطة التدخّل.',{exact:true}).waitFor();
      await shell.getByText('تدريب موجّه تجريبي',{exact:true}).first().click();
      await shell.getByText('تفاصيل القياسات ونتائج المتابعة',{exact:true}).click();
      const report=shell.getByRole('table').filter({hasText:'المتابعة المؤجّلة'});
      assert.match(await report.innerText(),/طالب اختبار اصطناعي/);
      assert.doesNotMatch(await report.innerText(),/طالب آخر تجريبي/);
      assert.match(await report.innerText(),/٦٦[٫.,]٧/);
      if(color==='dark'){
        const contrast=await report.locator('tbody td').first().evaluate(cell=>{
          const lightness=value=>value.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{
            const level=x/255;
            return level<=.04045?level/12.92:((level+.055)/1.055)**2.4;
          }).reduce((sum,x,index)=>sum+x*[.2126,.7152,.0722][index],0);
          const a=lightness(getComputedStyle(cell).color);
          const b=lightness(getComputedStyle(cell.parentElement).backgroundColor);
          return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        });
        assert(contrast>=4.5,'measurements remain legible in the dark theme');
      }
      assert.equal(await shell.getByRole('link',{name:'إعداد قياس للمهارات المحددة'}).count(),1);
      if(process.env.QABAS_IMPACT_ARTIFACTS)await shell.screenshot({path:path.join(process.env.QABAS_IMPACT_ARTIFACTS,'plan-'+width+'.png')});
      if(width===390){
        await shell.getByRole('button',{name:'تنزيل تقرير التدخّل PDF'}).click();
        const dialog=page.locator('.qdoc-dialog[open]');
        const waiting=page.waitForEvent('download');
        await dialog.locator('[type=submit]').click();
        const save=dialog.locator('[data-preview-save]');
        await Promise.race([waiting,save.waitFor({state:'visible'})]);
        if(await save.isVisible())await save.click();
        const download=await waiting;
        const bytes=fs.readFileSync(await download.path());
        assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
        if(process.env.QABAS_IMPACT_ARTIFACTS)await download.saveAs(path.join(process.env.QABAS_IMPACT_ARTIFACTS,'intervention-example.pdf'));
      }
      const stored=await page.evaluate(async()=>{
        const classes=qbTeacherData();
        const backup=await QabasClassReports.exportBackup(classes);
        const decoded=JSON.parse(await backup.text());
        const result=await QabasClassReports.restoreBackup(backup,classes);
        return {backup:await backup.text(),students:decoded.classes[0].group.interventions[0].students,skipped:result.skipped};
      });
      assert.deepEqual(stored.students,['pupil']);
      assert.equal(stored.skipped,1);
      if(width===390){
        const clean=await browser.newContext({serviceWorkers:'block'});
        const copy=await clean.newPage();
        await copy.goto(base);
        const restored=await copy.evaluate(async text=>(await QabasClassReports.restoreBackup(new Blob([text]),[])).groups,stored.backup);
        assert.equal(restored[0].interventions[0].activity,'تدريب موجّه تجريبي');
        assert.deepEqual(restored[0].interventions[0].students,['pupil']);
        await clean.close();
      }
      await page.reload();
      await shell.getByText('تدريب موجّه تجريبي',{exact:true}).first().waitFor();
      if(width===1366){
        await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:90000});
        await context.setOffline(true);
        await page.reload();
        await shell.getByText('تدريب موجّه تجريبي',{exact:true}).first().waitFor();
        await page.goto(base+'docs/qabas-v7-field-kit.html#measurement');
        assert.equal(await page.locator('main > section').count(),8);
        await page.emulateMedia({media:'print'});
        assert.equal(await page.locator('main > section:visible').count(),1);
        const formPdf=await page.pdf({preferCSSPageSize:true});
        assert.equal(formPdf.subarray(0,5).toString(),'%PDF-');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+' '+color+' · plan, scoped comparison, follow-up, backup and reload verified');
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
