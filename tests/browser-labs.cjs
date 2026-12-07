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
async function checkDirectory(page,content,go,catalog,width,touch,appearance) {
  for(const course of new Set(catalog.map(lab=>lab.path))){
    await go('qb-labs-'+course);
    const terms=content.getByRole('navigation',{name:'الفصل الدراسي'});
    for (const term of [1,2]) {
      const termName=term===1?'الفصل الدراسي الأول':'الفصل الدراسي الثاني';
      if (term===2) await terms.getByRole('link',{name:termName,exact:true}).click();
      await terms.locator('[aria-current="page"]').filter({hasText:termName}).waitFor();
      const labs=catalog.filter(lab=>lab.path===course&&lab.term===term);
      const expectedByChapter=Object.groupBy(labs,lab=>Number(lab.lesson.split('-')[0]));
      const units=content.locator('[data-lab-unit]');
      assert.equal(await units.count(),Object.keys(expectedByChapter).length);
      assert.equal(await page.locator('.qb-page button').filter({hasText:/طباعة|تنزيل PDF/}).count(),0);
      const layout=await units.evaluateAll(buttons=>{
        const [button]=buttons;
        const group=button.parentElement.getBoundingClientRect();
        const rects=buttons.map(item=>item.getBoundingClientRect());
        const rows=[];
        for(const rect of rects){
          const row=rows.find(items=>Math.abs(items[0].top-rect.top)<1);
          if(row)row.push(rect);else rows.push([rect]);
        }
        return {columns:Math.max(...rows.map(row=>row.length)),
          centered:rows.every(row=>Math.abs(Math.min(...row.map(rect=>rect.left))+
            Math.max(...row.map(rect=>rect.right))-group.left-group.right)<2),
          equal:rows.every(row=>row.every(rect=>Math.abs(rect.height-row[0].height)<1&&Math.abs(rect.width-row[0].width)<1)),
          width:button.closest('.q-lab-directory').clientWidth,
          textDecoration:getComputedStyle(button).textDecorationLine,
          selection:getComputedStyle(button).userSelect,
          tile:button.querySelector('.qabas-icon-tile').getBoundingClientRect().width};
      });
      assert.equal(layout.columns,Math.min(await units.count(),layout.width>=864?3:layout.width>=336?2:1));
      assert.ok(layout.centered&&layout.equal);
      assert.equal(layout.textDecoration,'none');
      assert.equal(layout.selection,'none');
      assert.ok(layout.tile>=45);
      const reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches);
      if(reduced) assert.equal(await units.first().evaluate(card=>getComputedStyle(card).transitionDuration),'0s');
      if(width===1440&&!reduced&&term===1&&course==='timss4science') {
        const card=units.first();
        const normalBorder=await card.evaluate(node=>getComputedStyle(node).borderColor);
        await card.hover();
        await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-lab-unit]')).transform!=='none');
        await page.waitForFunction(before=>getComputedStyle(document.querySelector('[data-lab-unit]')).borderColor!==before,normalBorder);
        const rect=await card.boundingBox();
        await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
        await page.mouse.down();
        await page.waitForFunction(()=>document.querySelector('[data-lab-unit]').matches(':active'));
        await page.mouse.up();
        if (await card.getAttribute('aria-expanded')==='true') await card.press('Enter');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      const seen=new Set();
      for (const [number,rows] of Object.entries(expectedByChapter)) {
        const choice=content.locator('[data-lab-unit="'+number+'"]');
        if (touch) await choice.tap(); else await choice.press('Enter');
        assert.equal(await choice.getAttribute('aria-expanded'),'true');
        assert.equal(await content.locator('#qLabExperimentsTitle').evaluate(node=>node===document.activeElement),true);
        const cards=content.locator('#qLabExperiments .q-lab-card');
        const found=await cards.evaluateAll(items=>items.map(card=>({
          id:card.dataset.labId,href:card.getAttribute('href'),icon:card.querySelector('[data-qabas-art]')?.dataset.qabasArt||card.querySelector('[data-lab-symbol]')?.dataset.labSymbol,
          decoration:getComputedStyle(card).textDecorationLine,
        })));
        const expected=rows.map(lab=>'#qb-labs-'+course+'~review='+lab.id);
        assert.deepEqual(found.map(x=>x.href).sort(),expected.sort());
        assert.ok(found.every(x=>x.icon&&x.icon!=='lab'&&x.decoration==='none'));
        for(const {id} of found) {
          assert(id&&!seen.has(id),'duplicate experiment '+course+'/'+id);
          seen.add(id);
        }
      }
      assert.deepEqual(seen,new Set(labs.map(lab=>lab.id)));
      const search=content.getByRole('searchbox');
      assert.ok(await search.evaluate(input=> {
        const icon=input.parentElement.querySelector('.qabas-icon-tile').getBoundingClientRect();
        const field=input.getBoundingClientRect();
        return Math.abs((icon.top+icon.bottom)-(field.top+field.bottom))<3 &&
          icon.left>=field.right-1;
      }),'Search icon and field are aligned in RTL');
      const results=content.locator('[data-lab-search-results] .q-lab-card');
      for (const rows of Object.values(expectedByChapter)) {
        await search.fill(rows[0].chapter);
        const ids=await results.evaluateAll(items=>items.map(item=>item.dataset.labId));
        assert(!ids.includes(undefined)&&new Set(ids).size===ids.length,'duplicate search result '+course);
        assert(rows.every(lab=>ids.includes(lab.id)),'chapter search missing experiments '+course);
      }
      if(course==='timss4science'&&term===1) {
        for(const name of ['الماء يتغيّر','تجربة تغيّر حالة الماء','تغيّرات حالة الماء']) {
          await search.fill(name);
          const water=results.filter({hasText:'تغيّرات حالة الماء'});
          assert.equal(await water.count(),1);
          assert.equal(await water.getAttribute('data-lab-id'),'water');
          assert.equal(await water.getAttribute('href'),'#qb-labs-timss4science~review=water');
        }
      }
      await search.fill('لا يوجد مختبر بهذا النص');
      assert.match(await content.locator('[data-lab-search-results]').innerText(),/لا توجد/);
      await search.fill(course==='timss4science'&&term===1?'تغير حالة الماء':labs[0].title);
      const result=content.locator('[data-lab-search-results] .q-lab-card').first();
      await result.waitFor();
      const href=await result.getAttribute('href');
      await search.fill('');
      assert.equal(await content.locator('[aria-expanded="true"]').count(),1);
      await search.fill(course==='timss4science'&&term===1?'تغير حالة الماء':labs[0].title);
      const previousQuery=await search.inputValue();
      await content.locator('[data-lab-search-results] .q-lab-card').first().click();
      await content.locator('#lab-review-title').waitFor();
      if (course==='timss4science'&&term===1) {
        assert.equal(href,'#qb-labs-timss4science~review=water');
        assert.equal(await content.locator('[data-experiment]').getAttribute('data-experiment'),'water');
      }
      await content.locator('.q-lab-back').click();
      await content.locator('[data-lab-search-results] .q-lab-card').first().waitFor();
      assert.equal(await search.inputValue(),previousQuery);
      await search.fill('');
      await content.locator('#qLabExperiments').waitFor();
      assert.equal(await content.locator('[aria-expanded="true"]').count(),1);
      if (process.env.QABAS_LABS_SCREENSHOTS&&course==='timss4science'&&term===1) {
        await content.locator('.q-lab-directory').screenshot({path:path.join(process.env.QABAS_LABS_SCREENSHOTS,'lab-'+width+'-'+appearance+'.png')});
      }
    }
  }
}



async function main(){
  const {catalog}=await import('../labs/catalog.mjs');
  const {explanations}=await import('../labs/learn.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined,args:['--disable-webgl']});
  const errors=[];
  let scenario;
  try {
    const directoryOnly=Boolean(process.env.QABAS_LABS_DIRECTORY_ONLY);
    const sizeMatrix=directoryOnly?[360,768,1440].flatMap(width=>['light','dark'].map(theme=>
      [width,900,width===1440?'teacher':'student',theme,theme,width<1000])):[
      [360,740,'student','dark','system',true],[740,360,'student','light','light',true],
      [768,1024,'parent','dark','dark',true],[1440,900,'teacher','light','light',false],
      [1920,1080,'teacher','light','light',false]
    ];
    for(const [width,height,role,scheme,appearance,touch] of sizeMatrix.filter(([width])=>!process.env.QABAS_LABS_WIDTH||Number(process.env.QABAS_LABS_WIDTH)===width)){
      const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,hasTouch:touch,reducedMotion:directoryOnly&&width===1440&&appearance==='dark'?'no-preference':'reduce'});
      await context.addInitScript(({role,appearance})=>{
        if (!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',appearance);
      },{role,appearance});
      const page=await context.newPage();
      if (directoryOnly) page.setDefaultTimeout(12000);
      page.on('pageerror',error=>errors.push(error.message));
      const content=page.locator('#qabasLabReview');
      const activate=button=>touch?button.tap():button.click();
      const go=hash=>page.goto(base+'index.html#'+hash);
      if (directoryOnly) {
        await checkDirectory(page,content,go,catalog,width,touch,appearance);
        if (width===1440&&appearance==='light') {
          for (const alias of ['classic','review=classic','review=water']) {
            await go('qb-labs-timss4science~'+alias);
            await content.locator('[data-experiment="water"] [data-reading]').waitFor();
            await content.getByRole('heading',{name:'الماء يتغيّر',exact:true}).waitFor();
            assert.equal(await content.locator('[data-lab-document]').count(),2);
          }
          const saved=await page.evaluate(()=>{
            const row={lab:'water',lesson:'3-2',path:'timss4science',date:Date.UTC(2026,0,12),sessionOrdinal:1,
              durationMs:45000,comparisons:2,checks:1,correct:true,firstCorrect:true,
              report:{readings:[{values:[-10]},{values:[20]}],responses:[2]}};
            if (!qbWrite('lab-history',[row])) throw Error('Cannot prepare a saved water report');
            return {href:labReportUrl(row.path,row),row};
          });
          await go('qb-labs-timss4science~review=s1-c3');
          const completedWater=content.locator('[data-lab-id="water"] .q-lab-completed');
          await completedWater.waitFor();
          assert.equal(await completedWater.textContent(),'أُنجز');
          await go(saved.href.slice(1));
          await page.locator('[data-saved-lab-report] [data-saved-report="download"]').waitFor();
          assert.deepEqual(await page.evaluate(()=>qbLabReviewHistory('timss4science')), [saved.row]);
          for (const lab of catalog) {
            scenario=lab.id;
            await go('qb-labs-'+lab.path+'~review='+lab.id);
            await content.getByRole('heading',{name:lab.title,exact:true}).waitFor();
          }
          await page.evaluate(()=>navigator.serviceWorker.ready);
          await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
          await context.setOffline(true);
          await go('qb-labs-timss4science~review=s1-c3');
          await page.reload();
          const water=content.locator('#qLabExperiments a[href$="review=water"]');
          await water.click();
          await content.getByRole('heading',{name:'الماء يتغيّر',exact:true}).waitFor();
          assert.equal(await content.locator('[data-lab-document]').count(),2);
          await context.setOffline(false);
        }
        await context.close();
        console.log(width+' '+appearance+': all eight lab directories passed');
        continue;
      }
      for (const [course,id] of [['timss4math','area'],['timss4science','water']]) {
        await go('qb-labs-'+course+'~classic');
        await content.locator('[data-experiment="'+id+'"] [data-reading]').waitFor();
        assert.equal(await content.locator('.q-lab-steps [aria-current=step]').innerText(),'جرّب');
      }
      if (width===360) await checkDirectory(page,content,go,catalog,width,touch,appearance);
      for(const lab of catalog.filter(lab=>!process.env.QABAS_LAB_ID||lab.id===process.env.QABAS_LAB_ID)) {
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
        await content.locator('.q-lab-workspace').waitFor();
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
        const manual=await capture.isVisible();
        if(manual)await capture.click();
        const setting=content.locator('[data-lab-setting]').first();
        const first=await reading.innerText();
        const numeric=Number(await setting.inputValue());
        const type=await setting.evaluate(el=>el.type);
        if(type==='hidden'){
          const direct=content.locator(`[data-visual] button[data-lab-control="0"]:not([data-value="${numeric}"])`).first();
          await activate(direct);
        } else if(type==='select-one'){
          const other=await setting.evaluate(el=>[...el.options].find(o=>o.value!==el.value).value);
          await setting.selectOption(other);
        } else {
          const max=Number(await setting.getAttribute('max'));
          await setting.press(numeric<max?'ArrowRight':'ArrowLeft');
          if((await reading.innerText())===first) await setting.press(numeric<max?'End':'Home');
        }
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
          assert.equal(await setting.getAttribute('type'),'hidden');
        }
        if(manual)await capture.click();
        await activate(content.getByRole('button',{name:'استنتج',exact:true}));
        const total=await content.locator('[data-log] li').count();
        assert(manual?total===2:total>=2,lab.id);
        if(lab.id==='place'){
          const saved=await content.locator('[data-log] li span').first().textContent();
          await content.getByText('ملاحظاتي',{exact:true}).click();
          await activate(content.getByRole('button',{name:'أعد هذه الإعدادات',exact:true}).first());
          assert.equal(await reading.innerText(),saved);
          await activate(content.getByRole('button',{name:'استنتج',exact:true}));
        }
        assert.equal(await content.locator('.q-lab-steps li').count(),3);
        assert.equal(await content.locator('.q-lab-steps [aria-current=step]').innerText(),'استنتج');
        assert.equal(await content.locator('[data-panel="4"]').isVisible(),false);
        const choices=content.locator('[data-verify] .q-lab-choice');
        const answer=lab.id==='place'?(lab.correct+1)%lab.answers.length:lab.correct;
        if(lab.id==='place') {
          await content.locator('[data-verify]').getByRole('button',{name:'تأكيد الإجابة',exact:true}).click();
          assert.match(await content.locator('[data-check-guidance]').innerText(),/ابدأ بهذه الخطوة/);
          assert.equal(await content.locator('[data-panel="4"]').isVisible(),false);
        }
        assert.equal(await choices.first().locator('.q-lab-letter').innerText(),'أ');
        await activate(choices.nth(answer));
        await content.locator('[data-verify]').getByRole('button',{name:'تأكيد الإجابة',exact:true}).click();
        assert.equal(await content.locator('.q-lab-steps [aria-current=step]').innerText(),'تعلّم');
        assert.equal(await content.locator('[data-panel="4"] .q-lab-rule').isVisible(),answer===lab.correct);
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
        assert.match(await content.locator('[data-save]').innerText(),/حُفظ إنجاز المختبر/);
        if(lab.id==='place') {
          const reportIncludesExplanation=()=>page.evaluate(async()=>{
            const {createLabReport}=await import('./labs/report.mjs');
            const latest=QabasProgress.collect().data.labHistory.find(row=>row.lab==='place');
            const report=createLabReport('place',latest.report,'full');
            return [...report.source.querySelectorAll('h2')].some(title=>title.textContent==='ماذا تعلّمت؟');
          });
          assert.equal(await reportIncludesExplanation(),false);
          const beforeRetry=await page.evaluate(async()=>{const backup=await QabasProgress.createBackup(); return backup.text;});
          assert.match(await content.locator('[data-learning-result]').innerText(),/حاول مرة أخرى/);
          assert.equal(await content.locator('.q-lab-explanation').isVisible(),false);
          await content.locator('[data-retry-start]').click();
          assert.equal(await content.locator('.q-lab-steps [aria-current=step]').innerText(),'استنتج');
          await activate(content.locator('[data-retry] .q-lab-choice').nth(explanations[lab.id][6]));
          await content.locator('[data-retry]').getByRole('button',{name:'تأكيد الإجابة',exact:true}).click();
          assert.match(await content.locator('[data-learning-result]').innerText(),/أحسنت/);
          assert.equal(await content.locator('.q-lab-explanation').isVisible(),true);
          assert.equal(await reportIncludesExplanation(),true);
          assert.equal(await content.locator('.q-lab-steps [aria-current=step]').innerText(),'تعلّم');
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
        if(role==='teacher'&&['dot-plot','lung-volume','wave'].includes(lab.id)){
          await content.getByText('للمعلم',{exact:true}).click();
          await content.locator('[data-curriculum-note]').getByText(/كتاب الطالب/).waitFor();
          assert(await content.locator('[data-curriculum-note] a').count()>0);
          if(lab.id==='wave')assert.match(await content.locator('[data-curriculum-note]').innerText(),/لم تثبت مطابقة/);
        }
        await content.getByRole('button',{name:'أعد التجربة'}).click();
        const reset=page.locator('.qabas-action-dialog[open]');
        await reset.getByRole('button',{name:'متابعة التجربة'}).click();
        assert.equal(await content.locator('[data-stage]').textContent(),'تعلّم');
        await content.getByRole('button',{name:'أعد التجربة'}).click();
        await reset.getByRole('button',{name:'إعادة التجربة',exact:true}).click();
        await content.locator('.q-lab-steps [aria-current=step]').filter({hasText:'جرّب'}).waitFor();
        assert.equal(await content.locator('[data-stage]').textContent(),'جرّب');
        assert.equal(await content.locator('.q-lab-steps li[data-state=current]').innerText(),'جرّب');
        assert.equal(await content.locator('[data-log] li').count(),manual?0:1);
      }
      if(process.env.QABAS_LAB_ID){ await context.close();continue; }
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
        await content.locator('.q-lab-workspace').waitFor();
        await checkPlanetPhotos(page,content);
        await go('qb-labs-timss4science~review=cells');
        await content.locator('.q-lab-workspace').waitFor();
        await page.waitForFunction(()=>document.querySelector('.q-lab-micrograph img')?.naturalWidth>0);
        await content.getByRole('button',{name:'بطانة الخدّ',exact:true}).click();
        await page.waitForFunction(()=>document.querySelector('.q-lab-micrograph img')?.naturalWidth>0);
        await go('qb-labs-timss8science~review=digestion');
        await content.locator('.q-lab-workspace').waitFor();
        await page.waitForFunction(()=>document.querySelector('.q-lab-anatomy img')?.naturalWidth>0);
        await go('qb-labs-timss8math~review=volume');
        await content.locator('.q-lab-workspace').waitFor();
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
