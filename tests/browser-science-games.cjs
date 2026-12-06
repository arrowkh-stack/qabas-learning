const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
require('../games/science-bank.js');
const decks=globalThis.QabasScienceDecks;
const root=path.resolve(__dirname,'..'), prefix='/qabas-learning/';
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml',
  '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(prefix.length))||'index.html');
  if(!pathname.startsWith(prefix)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});
const files={treasures:'number-treasures.html',drive:'bahrain-knowledge-drive.html'};
const clean=text=>String(text).replace(/<[^>]+>/g,' ').replace(/\n/g,' ').trim();
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+prefix;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const contexts=[];
  const errors=[],outbound=[];
  async function setup(role,width,theme) {
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme,hasTouch:width<800,acceptDownloads:true});
    contexts.push(context);
    await context.route('**/*',route=>{
      const url=route.request().url();
      if(/^https?:/.test(url)&&!url.startsWith(base)){outbound.push(url);return route.abort();}
      return route.continue();
    });
    await context.addInitScript(role=>{
      if(!localStorage.getItem('qabas-roles-v1')) localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
      window.print=()=>{window.printCount=(window.printCount||0)+1;};
    },role);
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.stack||error.message));
    return {context,page};
  }
  const gameURL=(kind,scope)=>base+'games/'+files[kind]+'?science='+scope.slice(0,-2)+'&term='+scope.at(-1);
  const closeGuide=async(page)=>{
    const dialog=page.locator('.qabas-science-guide[open]');
    if(await dialog.count()) await dialog.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
  };
  const question=async(page)=>{
    await page.waitForFunction(()=>active || !$('play').classList.contains('hidden'));
    await page.evaluate(()=>{if(active) challenge(false);});
    await page.locator('#play:not(.hidden)').waitFor();
  };
  const answerChoice=async(page,option)=>{
    await page.locator('#answers [data-option-id=option-'+option+']').click();
    await page.locator('#answers .game-confirm').click();
  };
  const progressRounds=(page)=>page.evaluate(()=>Object.fromEntries(Object.entries(QabasProgress.collect().data.games)
    .filter(([key])=>key.startsWith('science-')).map(([key,entry])=>[key,entry.history||[]])));
  const choosePDF=async(page,button,target,scope)=>{
    await button.click();
    const dialog=page.locator('.qdoc-dialog[open]');
    const waiting=page.waitForEvent('download');
    await dialog.locator('[type=submit]').click();
    const pdf=await waiting;
    assert.match(pdf.suggestedFilename(),/تقرير.+علوم.+ - [٠-٩]{4}-[٠-٩]{2}-[٠-٩]{2}\.pdf$/u);
    const bytes=fs.readFileSync(await pdf.path());
    assert.equal(bytes.subarray(0,5).toString(),'%PDF-');
    if(!process.env.QABAS_RELEASE_URL){
      const {report,provenance}=await page.evaluate(data=>QabasReportTransfer.read(new Blob([Uint8Array.from(data)])),Array.from(bytes));
      assert.equal(provenance,'confirmed');
      assert.equal(report.attempts.length,1);
      const [attempt]=report.attempts;
      assert.equal(attempt.kind,'game');
      assert.equal(attempt.items.length,4);
      if(scope){
        assert.equal(attempt.path,scope.slice(0,-2));
        assert.equal(attempt.term,Number(scope.at(-1)));
      }
    }
    if(target&&process.env.QABAS_SCIENCE_PDF_DIR) await pdf.saveAs(path.join(process.env.QABAS_SCIENCE_PDF_DIR,target+'.pdf'));
    await dialog.waitFor({state:'hidden'});
  };
  try{
    const {context,page}=await setup('student',1366,'light');
    await page.goto(base+'index.html#games');
    const audited=await page.evaluate(scopeDecks=>{
      const mismatches=[];
      let count=0,visuals=0;
      for(const [scope,deck] of Object.entries(scopeDecks)) {
        const key=scope.slice(0,-2), term=Number(scope.at(-1));
        const pool=assessmentScopedPool({path:key,semester:term},'simulation');
        const byId=new Map(pool.map(q=>[q.id,q]));
        for(const entry of deck.flatMap(stage=>stage.qs)) {
          const q=byId.get(entry.itemId);
          const plain=value=>{const el=document.createElement('template');el.innerHTML=value;return el.content.textContent.trim();};
          if(!q||q.semester!==term||q.lessonId!==entry.lessonId||q.cognitive!==entry.skill||q.domain!==entry.domain||
            plain(q.options[q.answer])!==entry.a||plain(q.explanation)!==entry.e||
            JSON.stringify(q.options.filter((_,i)=>i!==q.answer).map(plain))!==JSON.stringify(entry.opts)) mismatches.push([scope,entry.itemId]);
          count++;
          if(entry.v){visuals++;if(!questionDataTable(q,true)) mismatches.push([scope,entry.itemId,'visual']);}
        }
      }
      return {count,mismatches,visuals};
    },decks);
    assert.equal(audited.count,96);
    assert.deepEqual(audited.mismatches,[]);
    assert(audited.visuals>=10);
    const rejected=await page.evaluate(deckRows=>deckRows.flatMap(q=>{
      const variants=[q.a,...q.opts];
      return variants.filter(choice=>QabasNumericAnswer.gradeGame(q,choice)!==(choice===q.a));
    }),Object.values(decks).flat(2).flatMap(stage=>stage.qs));
    assert.deepEqual(rejected,[]);
    for(const scope of Object.keys(decks)){
      const subject=scope.slice(0,-2),term=scope.at(-1);
      await page.goto(base+'index.html#science-games-'+subject+'-s'+term);
      const cards=page.locator('#detailView .qabas-game-card');
      assert.equal(await cards.count(),2);
      assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.href).sort()),
        Object.keys(files).map(kind=>gameURL(kind,scope)).sort());
      for(const kind of Object.keys(files)){
        await page.goto(gameURL(kind,scope));
        const fields=page.locator('[data-game-student-fields] input');
        assert.deepEqual(await fields.evaluateAll(inputs=>inputs.map(input=>[input.placeholder,input.value])),[
          ['محمد أحمد علي',''],[scope.startsWith('timss8')?'ثامن/٢':'رابع/٢','']
        ]);
        await closeGuide(page);
        assert.equal(await page.locator('#map button').count(),6);
        assert.equal(await page.evaluate(()=>scienceGame.path+'-'+scienceGame.term),scope);
        assert.equal(await page.locator('[hidden]#copyReport').count(),1);
        const catalog=await page.evaluate(()=>stages.flatMap(stage=>stage.qs.map(q=>q.itemId)));
        assert.deepEqual(catalog,decks[scope].flatMap(stage=>stage.qs.map(q=>q.itemId)));
        assert.equal(new Set(catalog).size,24);
        await page.locator('#map button').first().click();
        await page.waitForFunction(()=>active);
        if(scope==='timss4science-1'){
          const control=kind==='drive'?'ArrowUp':'ArrowRight';
          await page.keyboard.down(control);
          try {await page.waitForFunction(engine=>engine==='drive'?distance>6:player.x>90,kind);}
          finally {await page.keyboard.up(control);}
        }
        const before=await page.evaluate(()=>queue.map(q=>[q.k,q.choiceOrder.indexOf(q.a)]));
        await question(page);
        const hint=page.locator('.qabas-science-hints button');
        for(let i=0;i<3;i++) await hint.click();
        assert(await hint.isDisabled());
        const thirdHint=await page.locator('.qabas-science-hints [role=status]').innerText();
        assert.notEqual(thirdHint,'');
        const explanation=await page.evaluate(()=>queue[i].e);
        assert.equal(thirdHint.includes(explanation),false);
        assert.doesNotMatch(thirdHint,/دليل الحل|الإجابة الصحيحة/);
        await page.reload();
        await closeGuide(page);
        await page.locator('#resume').click();
        if(!await page.locator('#play').isVisible()) await question(page);
        assert(await page.locator('.qabas-science-hints button').isDisabled());
        assert.deepEqual(await page.evaluate(()=>queue.map(q=>[q.k,q.choiceOrder.indexOf(q.a)])),before);
        const wrong=scope==='timss8science-2'&&kind==='drive';
        await answerChoice(page,wrong?2:1);
        assert.match(await page.locator('#feedback').innerText(),wrong?/الإجابة الصحيحة/:/أحسنت/);
        await page.locator('#next').click();
        while(await page.evaluate(()=>i<queue.length)){
          await question(page);
          await answerChoice(page,1);
          await page.locator('#next').click();
        }
        // The platform game opens its result at the original exit gate.
        if(kind==='treasures') await page.evaluate(()=>result(false));
        await page.locator('#result:not(.hidden)').waitFor();
        const attempts=await progressRounds(page);
        const saved=attempts['science-'+scope+'-'+kind];
        assert.equal(saved.length,1);
        assert.equal(saved[0].total,4);
        assert.equal(saved[0].score,wrong?3:4);
        assert.equal(saved[0].items.filter(item=>item.ok&&item.hints===0).length,3);
        assert.equal(saved[0].items.filter(item=>item.hints===3).length,1);
        if(!process.env.QABAS_RELEASE_URL||scope==='timss4science-1'&&kind==='treasures')
          await choosePDF(page,page.locator('#gameDocumentActions button').last(),'science-game-'+scope+'-'+kind,scope);
        if(scope==='timss4science-1'&&kind==='treasures'){
          await page.getByRole('button',{name:'راجع الأخطاء'}).click();
          await page.locator('#play:not(.hidden)').waitFor();
          await page.reload();
          await page.locator('#resume').click();
          await page.locator('#play:not(.hidden)').waitFor();
          assert.equal(await page.evaluate(()=>remedial),true);
          assert.equal(await page.evaluate(()=>queue[0].hintsUsed||0),0);
        }
        await page.evaluate(()=>start([0]));
        const after=await page.evaluate(()=>queue.map(q=>[q.k,q.choiceOrder.indexOf(q.a)]));
        assert.notEqual(after[0][0],before[0][0]);
        for(const [id,slot] of before) assert.notEqual(after.find(row=>row[0]===id)[1],slot);
      }
    }
    const records=await progressRounds(page);
    assert.equal(Object.keys(records).length,8);
    await page.goto(base+'index.html#progress');
    await page.getByRole('heading',{name:'نتائج ألعاب العلوم',exact:true}).waitFor();
    const report=page.locator('.family-progress details').first();
    await report.locator('summary').click();
    assert.match(await report.innerText(),/صحيحة بمساعدة/);
    await choosePDF(page,report.getByRole('button',{name:'تنزيل PDF'}),'science-student');
    const packet=await page.evaluate(()=>QabasProgress.createBackup());
    const tablet=await setup('parent',768,'dark');
    await tablet.page.goto(base+'index.html#progress-transfer');
    await tablet.page.locator('[data-qp-file]').setInputFiles({name:packet.name,mimeType:'application/json',buffer:Buffer.from(packet.text)});
    await tablet.page.locator('[data-qp-action=confirm]').click();
    await tablet.page.locator('[data-qp-action=continue]').click();
    await tablet.page.goto(base+'index.html#progress~family-timss8science');
    const rows=tablet.page.locator('.family-log-row');
    assert.equal(await rows.count(),4);
    await tablet.page.locator('.family-log > summary').click();
    await rows.first().locator('summary').click();
    await choosePDF(tablet.page,rows.first().getByRole('button',{name:'تنزيل النشاط PDF'}),'science-family');
    await tablet.page.goto(base+'index.html#science-games-timss8science-s2');
    const adventure=tablet.page.locator('#detailView');
    const familyProgress=adventure.getByRole('button',{name:'رحلة تقدّم ابني'});
    await familyProgress.waitFor();
    assert.equal(await adventure.locator('.qabas-game-card').count(),0);
    await familyProgress.click();
    await tablet.page.waitForURL(/#progress~family-timss8science$/);
    await tablet.page.goto(gameURL('drive','timss4science-2'));
    assert.equal(await tablet.page.getByRole('link',{name:'رحلة تقدّم ابني'}).count(),1);
    assert.equal(await tablet.page.locator('#map').count(),0);
    const phone=await setup('teacher',360,'dark');
    await phone.page.goto(base+'index.html#games');
    await phone.page.evaluate(()=>navigator.serviceWorker.ready);
    await phone.page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
    await phone.context.setOffline(true);
    for(const kind of Object.keys(files)) {
      await phone.page.goto(gameURL(kind,'timss8science-2'));
      await closeGuide(phone.page);
      assert.equal(await phone.page.locator('#map button').count(),6);
      await phone.page.locator('#map button').first().click();
      await question(phone.page);
      if(process.env.QABAS_SCIENCE_SCREEN_DIR)
        await phone.page.screenshot({path:path.join(process.env.QABAS_SCIENCE_SCREEN_DIR,'science-mobile-'+kind+'.png')});
      assert.equal(await phone.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await answerChoice(phone.page,1);
      assert.match(await phone.page.locator('#feedback').innerText(),/أحسنت/);
    }
    await phone.page.goto(gameURL('drive','timss8science-9'));
    assert.equal(await phone.page.locator('#map').count(),0);
    assert.deepEqual(errors,[]);
    assert.deepEqual(outbound,[]);
    console.log('96 science questions match the approved banks; all eight launch paths, grade/term isolation, hints, persistence, independent scoring, shuffle, transfer, roles, PDFs and offline passed.');
  }finally{await Promise.all(contexts.map(context=>context.close()));await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
