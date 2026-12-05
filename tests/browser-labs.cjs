const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(pathname.slice(scope.length))||'index.html');
  if(!pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function checkPlanetPhotos(page,content) {
  const photos=content.locator('.q-lab-planets img');
  assert.equal(await photos.count(),10);
  await page.waitForFunction(()=>[...document.querySelectorAll('.q-lab-planets img')]
    .every(photo=>photo.complete&&photo.naturalWidth>0));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
}
async function main(){
  const {catalog}=await import('../labs/catalog.mjs');
  const {explanations}=await import('../labs/learn.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined,args:['--disable-webgl']});
  const errors=[];
  let scenario;
  try {
    const viewports=[
      [360,740,'student','dark','system',true],[740,360,'student','light','light',true],
      [768,1024,'parent','dark','dark',true],[1440,900,'teacher','light','light',false],
      [1920,1080,'teacher','light','light',false]
    ];
    const selected=process.env.QABAS_LABS_WIDTH;
    for(const [width,height,role,scheme,appearance,touch] of viewports.filter(([width])=>!selected||Number(selected)===width)){
      const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,hasTouch:touch,reducedMotion:'reduce'});
      await context.addInitScript(({role,appearance})=>{
        if (!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',appearance);
      },{role,appearance});
      const page=await context.newPage();
      page.on('pageerror',error=>errors.push(error.message));
      const content=page.locator('#qabasLabReview');
      const activate=button=>touch?button.tap():button.click();
      const go=hash=>page.goto(base+'index.html#'+hash);
      if(role!=='parent'){
        await go('qb-labs-timss4math~classic');
        await page.locator('#qbLabExperiment').waitFor({state:'attached'});
        assert.equal(await content.count(),0);
        const reveal=page.getByRole('button',{name:'عرض كل الخطوات'});
        if(await reveal.count()) await reveal.click();
        const tile=page.locator('[data-lab-tile="1"]');
        await tile.press('Enter');
        assert.equal(await page.locator('#qbTrial').inputValue(),'1');
        assert.equal(await tile.getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('#qbLabResult').innerHTML(),'');
        await page.locator('#qbTrial').selectOption('2');
        assert.equal(await page.locator('[data-lab-tile="2"]').getAttribute('aria-pressed'),'true');
      }
      if(width===360){
        for(const course of new Set(catalog.map(lab=>lab.path))){
          await go('qb-desk-'+course);
          await page.locator('a[href="#qb-labs-'+course+'"]').first().click();
          const terms=content.getByRole('navigation',{name:'الفصل الدراسي'});
          await terms.waitFor();
          for(const term of [1,2]){
            if(term===2) await terms.getByRole('link',{name:'الفصل الدراسي الثاني',exact:true}).click();
            const active=terms.locator('[aria-current="page"]');
            await active.filter({hasText:term===1?'الفصل الدراسي الأول':'الفصل الدراسي الثاني'}).waitFor();
            const cards=content.locator('.q-lab-cards a');
            const links=await cards.evaluateAll(items=>items.map(card=>card.getAttribute('href')).sort());
            assert.deepEqual(links,catalog.filter(lab=>lab.path===course&&lab.term===term)
              .map(lab=>'#qb-labs-'+course+'~review='+lab.id).sort());
          }
          assert.equal(await content.locator('a[href$="~classic"]').count(),course.startsWith('timss4')?1:0);
        }
      }
      await go('qb-labs-timss8science~review=s2');
      const waveChapter=content.locator('.q-lab-chapter').filter({hasText:'الموجات والصوت والضوء'});
      await waveChapter.locator('summary').click();
      const waveLink=waveChapter.locator('a[href$="review=wave"]');
      assert.equal(await waveLink.count(),1);
      assert.match(await waveLink.innerText(),/طول الموجة/);
      for(const lab of catalog) {
        scenario=width+'×'+height+' '+role+' '+lab.id;
        await go('qb-labs-'+lab.path+'~review='+lab.id);
        await content.locator('h3').filter({hasText:lab.title}).waitFor();
        const introduction=await content.locator('.q-lab-header').evaluate(header=>{
          const question=header.querySelector('.q-lab-question');
          const task=header.querySelector('.q-lab-task');
          return {question:question.textContent,task:task.textContent,font:parseFloat(getComputedStyle(question).fontSize),
            taskFont:parseFloat(getComputedStyle(task).fontSize),titleFont:parseFloat(getComputedStyle(header.querySelector('h3')).fontSize)};
        });
        assert.equal(introduction.question,lab.question);
        assert(introduction.task.includes(lab.instructions));
        assert(introduction.font>=18 && introduction.taskFont>=16 && introduction.titleFont>=23);
        const advance=content.getByRole('button',{name:'ابدأ التجربة'});
        if(touch) await activate(advance); else await advance.press('Enter');
        assert.equal(await content.locator('.q-lab-steps li[data-state=current]').innerText(),'جرّب');
        const surface=await content.locator('.q-lab-surface').boundingBox();
        const controls=await content.locator('.q-lab-instruments').boundingBox();
        assert(surface && controls);
        if(width>=1440) assert(surface.width>controls.width&&surface.x>controls.x);
        else assert(surface.y<controls.y);
        if(lab.id==='place'){
          const hundreds=content.locator('.q-lab-place-rack button[data-value="2"]');
          await hundreds.press('Enter');
          assert.match(await content.locator('[data-reading]').innerText(),/٧٠٠/);
          assert.equal(await hundreds.getAttribute('aria-pressed'),'true');
        }
        if(lab.id==='hundredths'){
          await content.locator('.q-lab-hundredth[data-value="25"]').click();
          assert.match(await content.locator('[data-reading]').innerText(),/٠٫٢٥/);
        }
        if(lab.id==='area'){
          await content.getByRole('button',{name:'وسّع المستطيل'}).click();
          assert.match(await content.locator('[data-reading]').innerText(),/١٥ وحدة مربعة/);
        }
        if(lab.id==='cells'){
          const cheek=content.getByRole('button',{name:'بطانة الخدّ',exact:true});
          await cheek.press('Enter');
          assert.equal(await cheek.getAttribute('aria-pressed'),'true');
          await content.locator('.q-lab-micrograph').press('Enter');
          assert.equal(await content.locator('.q-lab-micrograph .is-zoomed').count(),1);
          await page.waitForFunction(()=>document.querySelector('.q-lab-micrograph img')?.naturalWidth>0);
        }
        if(lab.id==='volume'){
          const prism=content.locator('[data-visual] .q-lab-prism-view');
          const assembled=await prism.innerHTML();
          const reading=await content.locator('[data-reading]').innerText();
          await content.getByRole('button',{name:'افصل الطبقات'}).press('Enter');
          assert.notEqual(await prism.innerHTML(),assembled);
          const layers=await prism.innerHTML();
          await content.getByRole('button',{name:'دوّر يسارًا'}).press('Enter');
          assert.notEqual(await prism.innerHTML(),layers);
          assert.equal(await content.locator('[data-reading]').innerText(),reading);
          if(width===1440) {
            const rotated=await prism.innerHTML();
            const bounds=await prism.boundingBox();
            await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
            await page.mouse.down();
            await page.mouse.move(bounds.x+bounds.width/2+65,bounds.y+bounds.height/2,{steps:5});
            await page.mouse.up();
            assert.notEqual(await prism.innerHTML(),rotated);
          }
        }
        if(lab.id==='linear'){
          await content.getByRole('button',{name:'س يساوي ٢',exact:true}).click();
          assert.match(await content.locator('[data-reading]').innerText(),/الناتج ٥/);
        }
        if(lab.id==='digestion'){
          await content.getByRole('button',{name:'٤. الأمعاء الدقيقة',exact:true}).press('Enter');
          assert.match(await content.locator('[data-reading]').innerText(),/تمتص معظم المغذّيات|تُمتص معظم المغذّيات/);
          await page.waitForFunction(()=>document.querySelector('.q-lab-anatomy img')?.naturalWidth>0);
        }
        if(lab.id==='solution'){
          await content.getByRole('button',{name:'زد ١٠٠ مل',exact:true}).click();
          assert.match(await content.locator('[data-reading]').innerText(),/٣٠٠ مل/);
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),lab.id);
        const capture=content.locator('[data-capture]');
        const reading=content.locator('[data-reading]');
        await capture.click();
        const range=content.locator('input[type=range]').first();
        const first=await reading.innerText();
        const numeric=Number(await range.inputValue()),max=Number(await range.getAttribute('max'));
        await range.press(numeric<max?'ArrowRight':'ArrowLeft');
        // RTL range arrows can follow the inline direction; use Home/End if the key reached a bound.
        if((await reading.innerText())===first) await range.press(numeric<max?'End':'Home');
        assert.notEqual(await reading.innerText(),first,lab.id);
        if(lab.id==='animal-groups') {
          await page.waitForFunction(()=>document.querySelector('.q-lab-animal img')?.naturalWidth>0);
          assert.match(await content.locator('.q-lab-animal img').getAttribute('src'),/seastar/);
        }
        if(lab.id==='planets') {
          await checkPlanetPhotos(page,content);
          const current=content.locator('.q-lab-planet-strip [aria-current=true]');
          assert.equal(await current.count(),1);
          assert.equal(await current.locator('img').getAttribute('src'),
            await content.locator('.q-lab-planet-focus img').getAttribute('src'));
          assert((await range.getAttribute('aria-valuetext')).includes(
            await content.locator('.q-lab-planet-name').innerText()));
        }
        await capture.click();
        await activate(content.getByRole('button',{name:'لاحظ وقارن'}));
        assert.equal(await content.locator('[data-log] li').count(),2,lab.id);
        if(lab.id==='place'){
          await activate(content.getByRole('button',{name:'أعد هذه الإعدادات',exact:true}).first());
          assert.equal(await reading.innerText(),first);
          await activate(content.getByRole('button',{name:'لاحظ وقارن'}));
        }
        await activate(content.getByRole('button',{name:'استنتج',exact:true}));
        await activate(content.getByRole('button',{name:'تعلّم من التجربة'}));
        assert.equal(await content.locator('.q-lab-steps li[data-state=current]').innerText(),'تعلّم');
        assert(await content.locator('[data-panel="4"]').isVisible());
        assert.equal(await content.locator('[data-learn-log] li').count(),2);
        const correct=explanations[lab.id][6];
        const choices=content.locator('[data-verify] .q-lab-choice');
        const answer=lab.id==='place'?(correct+1)%3:correct;


        if(lab.id==='hundredths'){
          const example=content.locator('[data-worked-example]');
          await example.locator('summary').click();
          assert.match(await example.locator('figcaption').innerText(),/٢٥/);
        }
        if(lab.id==='volume') {
          const worked=content.locator('[data-worked-prism]');
          assert.equal(await worked.locator('.q-lab-prism-top').count(),24);
          await worked.getByRole('button',{name:'ركّب الطبقات'}).press('Enter');
          assert.equal(await worked.locator('.q-lab-prism-top').count(),12);
        }
        await activate(content.getByRole('button',{name:'تحقّق من فهمك',exact:true}));
        assert.equal(await choices.first().locator('.q-lab-letter').innerText(),'أ');
        await activate(choices.nth(answer));
        await content.getByRole('button',{name:'تحقّق',exact:true}).click();
        assert.equal(await content.locator('.q-lab-steps li[data-state=current]').innerText(),'تحقّق من فهمك');
        assert.match(await content.locator('[data-save]').innerText(),/حُفظ إنجاز المختبر/);
        if(lab.id==='place') {
          const beforeRetry=await page.evaluate(async()=>{const backup=await QabasProgress.createBackup(); return backup.text;});
          assert.match(await content.locator('[data-misconception]').innerText(),/قيمة منزلته/);
          await content.locator('[data-retry-box] summary').click();
          await activate(content.locator('[data-retry] .q-lab-choice').nth(lab.correct));
          await content.getByRole('button',{name:'تحقّق من السؤال الإضافي'}).click();
          assert.match(await content.locator('[data-retry-result]').innerText(),/سبع مئات/);
          assert(await content.getByRole('button',{name:'تحقّق من السؤال الإضافي'}).isDisabled());
          const saved=await page.evaluate(async text=>{
            const packet=await QabasProgress.openBackup(new File([text],'qabas.json',{type:'application/json'}));
            const old=packet.data.labHistory.find(row=>row.lab==='place');
            await QabasProgress.restore(packet.data);
            const current=QabasProgress.collect().data.labHistory.find(row=>row.lab==='place');
            return [old.checks,old.correct,current.checks,current.correct];
          },beforeRetry);
          assert.deepEqual(saved,[1,false,2,true]);
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
        assert.equal(await content.getByText('للمعلم',{exact:true}).count(),role==='teacher'?1:0);
        await content.getByRole('button',{name:'أعد التجربة'}).click();
        const reset=page.locator('.qabas-action-dialog[open]');
        await reset.getByRole('button',{name:'متابعة التجربة'}).click();
        assert.match(await content.locator('[data-stage]').innerText(),/تحقّق/);
        await content.getByRole('button',{name:'أعد التجربة'}).click();
        await reset.getByRole('button',{name:'إعادة التجربة',exact:true}).click();
        assert.match(await content.locator('[data-stage]').innerText(),/توقّع/);
        assert.equal(await content.locator('.q-lab-steps li[data-state=current]').innerText(),'توقّع');
        assert.equal(await content.locator('[data-log] li').count(),0);
      }
      const backup=await page.evaluate(async()=>{
        const dataset=QabasProgress.collect().data;
        const packet=await QabasProgress.createBackup();
        const restored=await QabasProgress.openBackup(new File([packet.text],packet.name,{type:'application/json'}));
        await QabasProgress.restore(restored.data);
        const place=restored.data.labHistory.find(row=>row.lab==='place');
        return [dataset.labHistory.length,dataset.evidence.length,QabasProgress.collect().data.labHistory.length,place.checks,place.firstCorrect];
      });
      assert.deepEqual(backup,[catalog.length,0,catalog.length,2,false]);
      await page.reload();
      assert.equal(await page.evaluate(()=>QabasProgress.collect().data.labHistory.length),catalog.length);
      if(role==='student') {
        await go('progress');
        await page.getByText('إنجازات المختبرات',{exact:true}).waitFor();
        await go('qb-labs-timss8math~review=linear');
      }
      if(role==='teacher'&&width===1920){
        await content.locator('summary').filter({hasText:'للمعلم'}).click();
        await content.getByRole('button',{name:'ملء الشاشة'}).click();
        await page.waitForFunction(()=>document.fullscreenElement?.id==='qabasLabReview');
        await page.evaluate(()=>document.exitFullscreen());
        const report=content.locator('[data-lab-report]');
        await report.locator('summary').click();
        await report.getByRole('button',{name:'تنزيل التقرير PDF',exact:true}).click();
        const receive=page.waitForEvent('download');
        const dialog=page.locator('.qdoc-dialog[open]');
        await dialog.locator('button[type=submit]').click();
        const link=dialog.locator('[data-preview-save]');
        await Promise.race([receive,link.waitFor()]);
        if(await link.isVisible()) await link.click();
        const download=await receive;
        const buffer=fs.readFileSync(await download.path());
        assert.equal(buffer.subarray(0,5).toString(),'%PDF-');
        assert(buffer.length>2000);
      }
      if(role==='student'&&width===360){
        await page.evaluate(()=>navigator.serviceWorker.ready);
        await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
        await context.setOffline(true);
        await page.reload();
        await content.locator('h3').filter({hasText:'أرسم قاعدة خطية'}).waitFor();
        await go('qb-labs-timss4science~review=planets');
        await content.locator('[data-go="1"]').first().click();
        await checkPlanetPhotos(page,content);
        await go('qb-labs-timss4science~review=cells');
        await content.locator('[data-go="1"]').first().click();
        await page.waitForFunction(()=>document.querySelector('.q-lab-micrograph img')?.naturalWidth>0);
        await content.getByRole('button',{name:'بطانة الخدّ',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.q-lab-micrograph img')?.naturalWidth>0);
        await go('qb-labs-timss8science~review=digestion');
        await content.locator('[data-go="1"]').first().click();
        await page.waitForFunction(()=>document.querySelector('.q-lab-anatomy img')?.naturalWidth>0);
        await go('qb-labs-timss8math~review=volume');
        await content.locator('[data-go="1"]').first().click();
        await content.getByRole('button',{name:'افصل الطبقات'}).click();
        assert(await content.getByRole('button',{name:'ركّب الطبقات'}).isVisible());
        await context.setOffline(false);
      }
      await context.close();
      console.log(width+'×'+height+' '+role+' '+appearance+': all '+catalog.length+' models passed');
    }
    assert.deepEqual(errors,[]);
  } catch (error) {
    console.error('Browser scenario:',scenario);
    throw error;
  } finally { await browser.close();server.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
