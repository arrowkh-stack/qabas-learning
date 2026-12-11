
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const out=process.env.QABAS_PROGRESS_REPORT_OUT;
const date=Date.UTC(2026,11,5,12);
const name='طالب تجريبي للاختبار';

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  try{
    for(const [width,theme,labs] of [[390,'dark',0],[768,'light',1],[1366,'dark',34]]){
      const context=await browser.newContext({viewport:{width,height:950},colorScheme:theme,acceptDownloads:true,serviceWorkers:'block'});
      await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
      await context.addInitScript(theme=>{
        if(window!==top)return;
        localStorage.setItem('qabas-appearance',theme);
        if(!localStorage.getItem('qabas-roles-v1'))localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
        Object.defineProperty(navigator,'pdfViewerEnabled',{configurable:true,value:false});
        window.print=()=>dispatchEvent(new Event('beforeprint'));
      },theme);
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(base+'#progress');
      const journey=page.locator('[data-student-progress]');
      await journey.waitFor();
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      if(labs)await page.evaluate(({labs,date})=>{
        const labIds=Object.keys(QabasLabIdentity).filter(id=>id!=='place').sort((a,b)=>QabasLabIdentity[b].title.length-QabasLabIdentity[a].title.length);
        const rows=Array.from({length:labs},(_,i)=>{
          const id=i===labs-1?'place':labIds[i];
          const ref=QabasLabIdentity[id],correct=i%2===0 || id==='place';
          return {lab:id,lesson:ref.lesson,path:ref.path,date:date+i*60000,sessionOrdinal:i+1,durationMs:75000,
            comparisons:2,checks:1,correct,firstCorrect:correct,
            report:{readings:[{values:[7,1]},{values:[7,2]}],responses:[correct?0:1]}};
        });
        qbWrite('lab-history',rows);
        const course='timss4math';
        const bank=qbCatalog(course);
        const q=bank.find(q=>QabasMastery.cognitive(q)==='المعرفة'&&qbPathSkills(course).some(s=>s.key===QabasDiagnostics.skill(q).primary));
        const evidence={path:course,item:q.id,skill:QabasDiagnostics.skill(q).primary,date,origin:'independent',correct:false,points:0,max:1,hint:false};
        qbWrite('evidence',[evidence]);
        renderProgress();
      },{labs,date});

      const timeline=journey.locator('[data-evidence-timeline]');
      assert.equal(await timeline.isVisible(),labs>0);
      if(labs)assert.ok(await timeline.locator('time[datetime]').count()>0);
      const ordered=await journey.evaluate(node=>[...node.children].slice(0,4).map(section=>{
        const box=section.getBoundingClientRect();
        return {title:section.querySelector('h3,.qabas-mastery-title').textContent.trim(),top:box.top,bottom:box.bottom,width:box.width};
      }));
      assert.deepEqual(ordered.map(section=>section.title),[
        'أدائي في المجالات المعرفية','خطوتي القادمة','سجل المحاولات والتقارير','خطواتي نحو الإتقان'
      ]);
      assert.ok(ordered.every((section,i)=>!i||section.top>=ordered[i-1].bottom));
      assert.ok(ordered.every(section=>Math.abs(section.width-ordered[0].width)<1));
      assert.ok(await journey.locator('[data-performance] .qperf-domain').count()===3);
      const domains=journey.locator('.qperf-domain > summary');
      const domainRows=await domains.evaluateAll(nodes=>nodes.map(node=>{
        const {top,width,height}=node.getBoundingClientRect();
        return {top,width,height};
      }));
      for(const first of domainRows)for(const second of domainRows){
        if(Math.abs(first.top-second.top)<2){
          assert.ok(Math.abs(first.width-second.width)<2 && Math.abs(first.height-second.height)<2);
        }
      }
      const mastery=journey.getByRole('link',{name:'خطواتي نحو الإتقان',exact:true});
      assert.ok(await mastery.locator('.qabas-icon-tile').isVisible());
      assert.ok(await mastery.evaluate(node=>node.getBoundingClientRect().height>=44));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      if(out)await journey.screenshot({path:path.join(out,'journey-'+width+'.png'),animations:'disabled'});

      const cards=journey.locator('.qprogress-lab-card');
      assert.equal(await cards.count(),labs);
      assert.equal(await journey.locator('.qprogress-lab-card:visible').count(),Math.min(labs,4));
      if(labs){
        const next=journey.locator('.qperf-next');
        assert.ok(await next.evaluate(node=>{
          const title=node.querySelector('h3').getBoundingClientRect(),button=node.querySelector('.btn').getBoundingClientRect();
          return button.left<title.left&&button.top<node.getBoundingClientRect().bottom;
        }));
        await cards.first().locator('[data-progress-lab-icon] [data-lab-symbol]').waitFor();
        assert.match(await cards.first().innerText(),/أبني العدد[\s\S]*٠١:١٥[\s\S]*المحاولة الأولى/);
        assert.ok((await cards.first().locator('a').getAttribute('href')).includes('~report=place.'));
        const geometry=await journey.evaluate(element=>{
          const cards=[...element.querySelectorAll('.qprogress-lab-card')].filter(card=>card.getClientRects().length);
          return {overflow:document.documentElement.scrollWidth>innerWidth+2,
            overlaps:cards.some(card=>card.querySelector('dl').getBoundingClientRect().bottom>
              card.querySelector('.qprogress-lab-action').getBoundingClientRect().top+1)};
        });
        assert.deepEqual(geometry,{overflow:false,overlaps:false});
      }
      const controls=journey.locator('[data-progress-files]');
      await controls.locator('summary').click();
      assert.deepEqual(await controls.locator('.qdoc-card > span:last-child').allTextContents(),
        ['طباعة جميع التقارير','تنزيل جميع التقارير PDF','نقل تقدّمي التعليمي']);
      const actions=await controls.locator('.qdoc-grid').evaluate(node=>[...node.children].map(card=>({y:card.offsetTop,height:card.offsetHeight})));
      assert.equal(new Set(actions.map(item=>item.y)).size,width===390?3:1);
      assert.ok(actions.every(item=>item.height>=44));
      assert.equal(await controls.locator('.qdoc-card').evaluateAll(nodes=>new Set(nodes.map(node=>getComputedStyle(node).color)).size),1);
      assert.equal(await controls.locator('select').inputValue(),'brief');
      if(out){
        await controls.screenshot({path:path.join(out,'journey-actions-'+width+'.png')});
        if(labs)await cards.first().screenshot({path:path.join(out,'journey-lab-'+width+'.png')});
      }
      if(labs>1) await controls.locator('select').selectOption('full');
      const dialog=page.locator('.qdoc-dialog[open]');
      async function identify(){
        await dialog.locator('[name=name]').fill(name);
        await dialog.locator('[name=section]').fill('رابع/2');
      }
      const print=controls.getByRole('button',{name:'طباعة جميع التقارير'});
      await print.click();
      await identify();
      await dialog.locator('[data-qdoc-preview]').click();
      const preview=dialog.locator('.qdoc-html-document');
      await preview.waitFor({timeout:30000});
      assert.match(await preview.innerText(),new RegExp(name+'[\\s\\S]*رابع/٢'));
      assert.ok(await preview.getByRole('heading',{name:'ملخص الأداء والتقدّم'}).isVisible());
      assert.match(await preview.innerText(),/تاريخ الإصدار/);
      assert.equal(await preview.locator('button,nav').count(),0);
      assert.equal(await preview.getByRole('heading',{name:'توزيع الإجابات حسب المهارة'}).count(),labs>1?1:0);
      if(labs){
        const domains=preview.locator('.qprogress-report-subject .qreport-domains').first();
        assert.match(await domains.innerText(),/المعرفة[\s\S]*٠٪[\s\S]*لا توجد إجابات مقوّمة مسجّلة/);
      }else{
        assert.match(await preview.innerText(),/تظهر مجالات المحتوى والأنشطة والتوصيات عند اكتمال أول نشاط تعليمي/);
      }
      const expected=await preview.locator('.qprogress-report').textContent();
      await dialog.locator('[type=submit]').click();
      const native=page.locator('.qprint-generic .qprogress-report');
      await native.waitFor({state:'attached'});
      assert.equal((await native.textContent()).trim(),expected.trim());
      if(out&&labs>1)await page.pdf({path:path.join(out,'journey-native.pdf'),preferCSSPageSize:true,printBackground:true});
      await page.evaluate(()=>dispatchEvent(new Event('afterprint')));

      const getFile=async()=>{
        const [file]=await Promise.all([page.waitForEvent('download',{timeout:45000}),dialog.locator('[type=submit]').click()]);
        return {file,bytes:fs.readFileSync(await file.path())};
      };
      await controls.getByRole('button',{name:'تنزيل جميع التقارير PDF'}).click();
      await identify();
      const combined=await getFile();
      assert.equal(combined.file.suggestedFilename(),name+' - رابع-٢.pdf');
      assert.equal(combined.bytes.subarray(0,5).toString(),'%PDF-');
      assert.match(combined.bytes.toString('latin1'),/\/ToUnicode\b/);
      const decode=()=>page.evaluate(async bytes=>(await QabasReportTransfer.read(new Blob([Uint8Array.from(bytes)]))).report,Array.from(combined.bytes));
      if(labs) assert.equal((await decode()).attempts.filter(row=>row.kind==='lab').length,labs);
      else await assert.rejects(decode,/unsupported/);
      if (out)await combined.file.saveAs(path.join(out,'progress-'+width+'.pdf'));

      if(labs===1){
        await cards.first().getByRole('link',{name:'عرض تقرير التجربة'}).click();
        await page.locator('.lab-report-sheet').waitFor();
        await page.getByRole('button',{name:'تنزيل التقرير PDF',exact:true}).click();
        await identify();
        const individual=await getFile();
        const extracted=await page.evaluate(async bytes=>(await QabasReportTransfer.read(new Blob([Uint8Array.from(bytes)]))).report,Array.from(individual.bytes));
        assert.equal(extracted.attempts.length,1);
        assert.equal(extracted.attempts[0].kind,'lab');
        await page.goto(base+'#progress');
        await controls.locator('summary').click();
      }
      if(labs>1){
        await page.setViewportSize({width:320,height:850});
        await journey.locator('.qprogress-lab-more > summary').click();
        const longCard=cards.filter({hasText:await page.evaluate(()=>Object.values(QabasLabIdentity)
          .sort((a,b)=>b.title.length-a.title.length).find(ref=>ref.title!==QabasLabIdentity.place.title).title)}).first();
        await longCard.waitFor();
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
        assert.ok(await longCard.getByRole('link',{name:'عرض تقرير التجربة'}).isVisible());
        if(out) await longCard.screenshot({path:path.join(out,'journey-lab-long-mobile.png')});
      }
      await mastery.press('Enter');
      await page.waitForURL('**/#mastery');
      await page.goBack();
      await journey.waitFor();
      assert.equal(await cards.count(),labs);
      if(await controls.getAttribute('open')===null)await controls.locator('summary').click();
      await controls.getByRole('link',{name:'نقل تقدّمي التعليمي'}).click();
      await page.waitForURL('**/#progress-transfer');
      assert.equal(await page.evaluate(()=>QabasProgress.collect().data.labHistory.length),labs);
      if(labs){
        const [backup]=await Promise.all([page.waitForEvent('download'),page.locator('[data-qp-action=download]').click()]);
        const packet=JSON.parse(fs.readFileSync(await backup.path(),'utf8'));
        assert.equal(packet.data.labHistory.length,labs);
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+' '+theme+' · '+labs+' labs · journey, PDF, native print and transfer link passed');
    }
  }finally{
    await browser.close();
    server.close();
  }
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
