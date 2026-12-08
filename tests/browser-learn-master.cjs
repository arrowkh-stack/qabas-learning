const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'), mount='/qabas-learning/';
const {lessons}=require('../docs/curriculum-icon-audit.json');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mjs':'text/javascript',
  '.pdf':'application/pdf','.json':'application/json','.webp':'image/webp','.png':'image/png',
  '.woff2':'font/woff2','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(url.pathname.slice(mount.length))||'index.html');
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const out=process.env.QABAS_JOURNEY_OUT;
const credit='المعهد الديني الجعفري | إعداد: أ. خليل إبراهيم إسماعيل';
const lessonUrl=(base,row)=>base+'#qb-lessons-'+row.path+'~learn='+row.lesson;
const rows=['timss4math/4-7','timss4math/10-3','timss4science/3-2','timss4science/9-2',
  'timss8math/3-1','timss8math/10-6','timss8science/1-1','timss8science/10-2'];
const samples=rows.map(key=>lessons.find(row=>row.path+'/'+row.lesson===key));
const label=width=>width===390?'mobile':width===768?'tablet':'desktop';
const phaseNames=['تذكّر','تعلّم','انتبه','طبّق'];
const dataFor=row=>require('../lesson-summaries/'+row.path+'/'+row.lesson+'.json');

async function geometry(page,width,reader=false){
  const errors=await page.evaluate(({width,reader})=>{
    const root=document.querySelector('.qlm');
    const bounds=el=>el.getBoundingClientRect();
    const cards=[...root.querySelectorAll('.qlm-phase-card')];
    const errors=[];
    if(document.scrollingElement.scrollWidth>document.documentElement.clientWidth+1)errors.push('viewport overflow');
    if(getComputedStyle(root).direction!=='rtl')errors.push('rtl');
    if(getComputedStyle(root.querySelector('.qlm-phases')).gridTemplateColumns.split(' ').length!==(width===390?2:4))
      errors.push('columns');
    const [first,second]=cards.map(bounds);
    if(first.x<=second.x||cards.some(card=>Math.abs(bounds(card).height-first.height)>1||
      Math.abs(bounds(card).width-first.width)>1))errors.push('unequal phases or wrong order');
    const grid=root.querySelector('.qlm-phases');
    if(grid.scrollWidth>grid.clientWidth+1)errors.push('phase overflow');
    const heading=document.querySelector('.subject-heading-content');
    const group=[...heading.children].map(bounds);
    const region=bounds(heading.closest('.subject-heading'));
    if(Math.abs(Math.min(...group.map(part=>part.left))+Math.max(...group.map(part=>part.right))-
      region.left-region.right)>3)errors.push('heading alignment');
    for(const node of root.querySelectorAll('.qlm-teaching-card,.qlm-options,.qlm-stage-nav,.qlm-summary [data-lesson-card]')){
      if(node.getClientRects().length&&node.scrollWidth>node.clientWidth+3)errors.push(node.className||node.dataset.lessonCard);
    }
    if(reader)for(const svg of root.querySelectorAll('.qlm-summary svg[role=img]')){
      const box=bounds(svg);
      if(!box.width||box.left<-1||box.right>innerWidth+1)errors.push('diagram width');
    }
    return errors;
  },{width,reader});
  assert.deepEqual(errors,[],page.url());
}
async function read(page,base,row,width){
  const lesson=dataFor(row), workspace=page.locator('.qlm');
  await page.goto(lessonUrl(base,row),{waitUntil:'domcontentloaded'});
  await workspace.locator('header h3').filter({hasText:row.lessonTitle}).waitFor();
  const buttons=workspace.locator('[data-qlm="phase"]');
  assert.deepEqual(await buttons.locator('strong').allTextContents(),phaseNames);
  assert.equal(new Set(await buttons.locator('[data-qabas-art]').evaluateAll(nodes=>nodes.map(n=>n.dataset.qabasArt))).size,4);
  assert.equal(await buttons.first().getAttribute('aria-current'),'step');
  assert.equal(await workspace.locator('.qlm-terms dt').count(),lesson.terms.length);
  await workspace.locator('[data-qlm="next-phase"]').click();
  assert.equal(await workspace.locator('#qlm-title').textContent(),'تعلّم');
  await workspace.locator('[data-qlm="step"]').click();
  assert.equal(await workspace.locator('.qlm-steps li').count(),1);
  const model=lesson.examples[0].methods[0].model;
  if(model){
    const nextStep=workspace.locator('[data-qlm="step"]');
    await nextStep.click();
    assert(await nextStep.isDisabled());
    for(let i=0;i<model.known;i++)await workspace.locator('[data-qlm="pair"]').click();
    assert(await nextStep.isEnabled());
    await nextStep.click();
    assert.equal(await workspace.locator('.qlm-steps li').count(),3);
  }
  await workspace.locator('[data-qlm="previous-phase"]').click();
  assert.equal(await workspace.locator('#qlm-title').textContent(),'تذكّر');
  await buttons.nth(2).click();
  assert.equal(await workspace.locator('[data-qlm-tone="wrong"]').count(),lesson.misconceptions.length);
  assert.equal(await workspace.locator('[data-qlm-tone="correct"]').count(),lesson.misconceptions.length);
  assert(await workspace.locator('[data-qlm-tone="wrong"]').first().evaluate(el=>
    getComputedStyle(el).backgroundColor!==getComputedStyle(el.closest('.qlm-misconception')).backgroundColor));
  await buttons.nth(3).click();
  assert.equal(await workspace.locator('[data-qlm="next-phase"]').isDisabled(),true);
  const question=lesson.practice[0];
  if(question.type==='choice')await workspace.locator('[data-qlm="choice"][data-index="'+question.answer+'"]').click();
  else await workspace.locator('input[name=qlm-answer]').fill(String(question.answer).replace(/\d/g,n=>'٠١٢٣٤٥٦٧٨٩'[Number(n)]).replace('.','٫'));
  await workspace.getByRole('button',{name:'تأكيد الإجابة',exact:true}).click();
  const feedback=workspace.locator('[data-qlm-tone=correct] [role=status]');
  await feedback.waitFor();
  await workspace.locator('.qlm-reader summary').click();
  const summary=workspace.locator('.qlm-summary');
  await summary.waitFor();
  assert.equal(await summary.locator('[data-lesson-card=concept]').count(),lesson.terms.length);
  assert.equal(await summary.locator('[data-lesson-card=practice]').count(),lesson.practice.length);
  assert.equal(await summary.locator('svg[role=img]').count(),
    lesson.examples.flatMap(example=>example.methods).filter(method=>method.model||method.diagram).length);
  assert.equal(await summary.getByText('الإجابات والتفسيرات',{exact:true}).count(),0);
  await geometry(page,width,true);
  await workspace.locator('.qlm-source summary').click();
  assert.match(await workspace.locator('.qlm-source p').textContent(),/كتاب الطالب/);
  return {workspace,summary,feedback};
}

async function documents(page,workspace,row,width,theme){
  const prefix=row.path+'-'+row.lesson+'-'+label(width)+'-'+theme;
  if(out)await page.screenshot({path:path.join(out,prefix+'.png'),animations:'disabled'});
  await workspace.locator('[data-qlm="download"]').click();
  assert.equal(await page.locator('.qdoc-dialog input').count(),0);
  await page.locator('[data-qdoc-preview]').click();
  const save=page.locator('[data-preview-save]:visible');
  await save.waitFor();
  const download=page.waitForEvent('download');
  await save.click();
  const file=await download;
  assert.equal(file.suggestedFilename(),'ملخص درس '+row.lessonTitle+'.pdf');
  const bytes=fs.readFileSync(await file.path());
  assert(bytes.equals(fs.readFileSync(path.join(root,'lesson-summaries',row.path,row.lesson+'.pdf'))));
  if(out)await file.saveAs(path.join(out,prefix+'-download.pdf'));
  await page.keyboard.press('Escape');
  await workspace.locator('[data-qlm="print"]').click();
  await page.locator('.qdoc-dialog [type=submit]').click();
  await page.waitForFunction(()=>window.qlmPrintRequested===true);
  const print=page.locator('.qprint-generic');
  assert.equal(await page.evaluate(()=>QabasFooter.credit),credit);
  if(await print.locator('.qabas-credit').count())
    assert.equal(await print.locator('.qabas-credit').first().textContent(),credit);
  else assert(await page.evaluate(()=>QabasFooter.nativeRules('qabas-flow').includes('@bottom-center')));
  assert.equal(await print.getByText('الإجابات والتفسيرات',{exact:true}).count(),1);
  assert.equal(await print.locator('[data-lesson-reference]').count(),1);
  if(out)await page.pdf({path:path.join(out,prefix+'-print.pdf'),preferCSSPageSize:true,printBackground:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
}

async function main(){
  assert(samples.every(Boolean));
  if(out)fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_JOURNEY_URL||'http://127.0.0.1:'+server.address().port+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME});
  try{
    for(const [width,theme] of [[390,'dark'],[768,'light'],[1366,'dark'],[390,'light'],[768,'dark'],[1366,'light']]){
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme,acceptDownloads:true,serviceWorkers:'block'});
      await context.addInitScript(theme=>{
        localStorage.setItem('qabas-roles-v1','{"role":"student"}');
        localStorage.setItem('qabas-appearance',theme);
        window.print=()=>{window.qlmPrintRequested=true};
      },theme);
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      for(const [index,row] of samples.entries()){
        const {workspace,summary,feedback}=await read(page,base,row,width);
        const y=await summary.evaluate(async node=>{
          await document.fonts.ready;
          window.scrollTo({top:node.getBoundingClientRect().top+scrollY+140,behavior:'instant'});
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          return scrollY;
        });
        await page.evaluate(()=>goPage('privacy'));
        await page.waitForURL('**/#privacy');
        await page.goBack();
        await page.waitForFunction(expected=>!QabasNavigation.restoring&&Math.abs(scrollY-expected)<=2,y,{timeout:8000})
          .catch(async error=>{
            const layout=await page.evaluate(()=>({
              y:scrollY, height:document.scrollingElement.scrollHeight,
              reader:document.querySelector('#qlm-reader')?.open, phase:document.querySelector('#qlm-title')?.textContent
            }));
            throw Error(JSON.stringify({url:page.url(),expected:y,layout}),{cause:error});
          });
        await feedback.waitFor();
        assert(await summary.isVisible());
        assert(await workspace.locator('.qlm-source').evaluate(el=>el.open));
        assert.equal(await workspace.locator('#qlm-title').textContent(),'طبّق');
        if(index%3===[390,768,1366].indexOf(width)&&theme===(width===768?'light':'dark')){
          await documents(page,workspace,row,width,theme);
          await workspace.getByRole('link',{name:'العودة إلى الدرس',exact:true}).click();
          await page.locator('#qbJourney').waitFor();
          assert.equal(await page.locator('#qbJourney').getAttribute('data-skill'),row.lesson);
        }
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(width+' '+theme+' · 8 lessons, 4 phases, exercises, references and scroll restoration');
    }
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);server.close();process.exitCode=1;});
