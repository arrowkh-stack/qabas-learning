const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'), mount='/qabas-learning/';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
  '.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2',
  '.wasm':'application/wasm','.webmanifest':'application/manifest+json'};
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://localhost');
  const filename=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream',
    'Cache-Control':'public, max-age=3600'});
  fs.createReadStream(filename).pipe(response);
});

const screens=[[320,700],[360,800],[375,812],[390,844],[414,896],[430,932],[768,1024],[1024,1366],[1280,900],[1920,1080],
  [700,320],[812,375],[844,390],[1024,768],[1366,1024]];
const paths=['timss4math','timss4science','timss8math','timss8science'];
const subjectArt=['math','lab','progress','science'];
const labs=['area','cells','linear','wave'];
const roles=['student','parent','teacher'];
const themes=['light','dark'];
const out=process.env.QABAS_LAYOUT_OUT;
const start=(route,marker)=>({route,marker});
const regexSafe=value=>value.replace(/[^a-z0-9-]/gi,'_');
const guideRoutes={
  student:['timss4','timss8','learning-hub~learn','games','learning-hub~test','learning-hub~labs','daily','progress','mastery',
    'timss','progress-transfer','story','install','privacy','qb-settings'],
  teacher:['qb-teacher','learning-hub~assessment-tools','qb-teacher-worksheet','learning-hub~banks','qb-teacher~import',
    'qb-teacher~class','qb-teacher~interventions','timss4','timss8','games','learning-hub~labs','teachers',
    'timss','progress-transfer','story','install','privacy','qb-settings'],
  parent:['progress','guide','progress~reports','timss4','timss8','progress-transfer','timss','story','install','privacy','qb-settings']
};

function cases(role){
  const shared=[start('','#welcomeView:not([hidden])'),start('timss','#detailView.active'),
    start('timss-about','#detailView.active'),start('timss4','.subject-picker'),
    start('timss8','.subject-picker'),start('learning-hub','#detailView .qabas-route-cards'),
    start('games','.training-choices'),start('simulation','.training-choices'),start('paper-assessment','.training-choices'),
    start('qb-settings','.qb-settings'),
    start('privacy','#detailView.active'),start('install','.qabas-install-guide[open]')];
  if(role==='parent')shared.push(start('guide','#familyGuide .qabas-route-cards'));
  shared.push(...guideRoutes[role].filter(route=>route.startsWith('learning-hub~'))
    .map(route=>start(route,'#detailView :is(.qabas-journey-subjects,.subject-cards)')));
  if(role==='teacher')shared.push(start('qb-teacher','.qb-teacher'),
    start('teachers','.teacher-guide-grid'),start('qb-teacher-worksheet','#qbWorksheetSetup'));
  else shared.push(start('progress','#detailView.active'));
  paths.forEach((id,i)=>{
    shared.push(start(id,'.qpath'),start('qb-desk-'+id,'.qpath-board'),
      start('qb-lessons-'+id,'.qb-companion-picker'),
      start('grade'+id[5]+'-'+id.slice(6)+'-bank','.assessment-bank'),
      start('qb-diagnostic-'+id,'#qmdPlanner [data-qmd-chapter] summary'),
      start('qb-sim-'+id,'.subject-cards'),
      start('qb-games-'+id,'.game-card-grid'),
      start('qb-labs-'+id,'#qabasLabReview .q-lab-directory'),
      start('qb-labs-'+id+'~review=s2','#qabasLabReview .q-lab-directory'),
      start('qb-labs-'+id+'~review='+labs[i],'#qabasLabReview [data-experiment]'),
      start('worksheet-'+id,'.worksheet-page'));
    if(role==='parent')shared.push(start('progress~family-'+id,'.family-progress'));
    else shared.push(start('qb-map-'+id,'#qbMapRows'),
      start('games-'+id,'[data-game-intro="stars"]'),
      start('simulation-'+id+'~term=0&count=5','#challengeBody'));
  });
  for(const id of paths.filter(id=>id.endsWith('science')))for(const term of [1,2])
    shared.push(start('science-games-'+id+'-s'+term,role==='parent'?'[data-role-route^="progress~family-"]':'.game-card-grid'));
  shared.push(start('fourth-math-games','.game-card-grid'));
  for(const file of ['bahrain-knowledge-drive','number-treasures']){
    shared.push({route:file,file:'games/'+file+'.html',marker:'#map button'});
    shared.push({route:file+'-science',file:'games/'+file+'.html?science=timss8science&term=2',
      marker:role==='parent'?'a[href*="progress~family-timss8science"]':'#map button'});
  }
  if(role==='teacher')shared.push({route:'institution',file:'institution.html',marker:'main'});
  return shared;
}

async function verifyHomeLinks(page,base,role){
  const home=page.locator('#qabasGuideCards');
  await page.goto(base+'index.html#qabas-guide');
  const shortcutPanels={
    'qb-teacher~import':'import','qb-teacher~class':'class','qb-teacher~interventions':'interventions'
  };
  if(role==='teacher')await page.evaluate(()=>qbWrite('classes',[
    {id:'sample-class',name:'صف تجريبي',students:[],archives:[],current:null},
    {id:'second-class',name:'صف تجريبي آخر',students:[],archives:[],current:null}
  ]));
  if(role==='parent')await page.evaluate(()=>QabasRoles.familyStores.learner.setItem('qabas-learning-attempts-v1',JSON.stringify([
    {id:'timss4math',mode:'simulation',date:Date.UTC(2026,11,5),total:6,score:4,missed:[]}
  ])));
  for(const route of guideRoutes[role]){
    await page.goto(base+'index.html#qabas-guide');
    const card=home.locator('[data-qabas-destination="'+route+'"]');
    assert.ok(await card.getAttribute('aria-label'));
    await card.click();
    if(route==='install'){
      await page.locator('.qabas-install-guide[open]').waitFor();
      await page.getByRole('button',{name:'إغلاق دليل التثبيت',exact:true}).click();
    }else{
      await page.waitForURL(url=>url.hash==='#'+route);
      await page.locator('#detailView.active h2').waitFor();
      if(route==='progress~reports'){
        await page.locator('#qabasFamilyReports h3:focus').waitFor();
        const reports=page.locator('#qabasFamilyReports');
        assert.equal(await reports.getByRole('button').count(),2);
        await reports.locator('summary').click();
        assert.equal(await reports.getByRole('button').count(),4);
      }
      if(shortcutPanels[route]){
        const button=page.locator('[data-panel="'+shortcutPanels[route]+'"][aria-pressed="true"]');
        await button.waitFor();
        await page.locator('#qbTeachContent > section select').selectOption('second-class');
        await button.waitFor();
      }
    }
  }
  console.log(role+': checked all '+guideRoutes[role].length+' home destinations');
}

function geometry(){
  const query=selector=>[...document.querySelectorAll(selector)].filter(node=>node.getClientRects().length);
  const bounds=node=>node.getBoundingClientRect();
  const failures=[];
  const width=document.documentElement.clientWidth;
  const phone=matchMedia('(max-width:600px), (max-width:940px) and (max-height:480px) and (orientation:landscape) and (pointer:coarse)').matches;
  const overflow=document.scrollingElement.scrollWidth-width;
  if(overflow>2) failures.push('page overflow '+overflow+'px');
  const selector='.qabas-route-cards,.role-grid,.home-card-grid,.game-card-grid,.training-choices,'+
    '.qabas-balanced-cards,.qabas-ordered-cards,.q-lab-terms,.qdoc-grid';
  const cardSelector='.home-card,.role-card,.qabas-game-card,.training-choice,.assessment-curriculum-card,'+
    '.q-lab-card,.qprogress-lab-card,.qdoc-card';
  let inspectedCards=0, inspectedGrids=0,maxGridWidth=0,minCardWidth=Infinity,maxTitleLines=0;
  for(const grid of query(selector)){
    const cards=[...grid.children].filter(card=>card.matches(cardSelector)&&card.getClientRects().length);
    if(!cards.length)continue;
    const region=bounds(grid), available=bounds(grid.parentElement);
    inspectedGrids++;
    maxGridWidth=Math.max(maxGridWidth,region.width);
    if(region.width<Math.min(available.width*.55,180))failures.push('collapsed grid '+grid.className+' '+Math.round(region.width));
    const measured=cards.map(card=>{
      const box=bounds(card), heading=card.querySelector('h2,h3,strong,.role-card-title'), title=heading&&bounds(heading);
      minCardWidth=Math.min(minCardWidth,box.width);
      if(box.width<85) failures.push('narrow card '+Math.round(box.width)+' '+heading?.textContent);
      if(cards.length===1&&grid.matches('.qabas-route-cards')&&box.width<region.width-3)
        failures.push('single card does not span the route grid');
      if(box.left<-2||box.right>width+2) failures.push('card outside viewport '+heading?.textContent);
      if(title){
        const style=getComputedStyle(heading), line=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.5;
        maxTitleLines=Math.max(maxTitleLines,title.height/line);
        if(title.height>line*5.25)failures.push('vertical title '+heading.textContent);
        if(heading.scrollWidth>heading.clientWidth+3)failures.push('title clipping '+heading.textContent);
      }
      for(const copy of card.querySelectorAll(':scope > p,:scope > small,.qabas-game-card-copy,.assessment-curriculum-label')){
        const text=bounds(copy);
        if(copy.scrollWidth>copy.clientWidth+3||text.bottom>box.bottom+2)failures.push('card text clipping '+heading?.textContent);
      }
      return box;
    });
    const rows=[];
    for(const box of measured){
      const row=rows.find(row=>Math.abs(row[0].top-box.top)<2);
      if(row)row.push(box); else rows.push([box]);
    }
    for(const row of rows){
      if(row.some(box=>Math.abs(box.width-row[0].width)>2||Math.abs(box.height-row[0].height)>2)) {
        failures.push('unequal card row '+grid.className);
      }
      if(grid.classList.contains('qabas-balanced-cards')){
        const start=Math.min(...row.map(box=>box.left)),end=Math.max(...row.map(box=>box.right));
        if(Math.abs(start+end-region.left-region.right)>3)failures.push('off-center card row '+grid.className);
      }
      if(grid.classList.contains('qabas-ordered-cards')&&
        (Math.abs(row[0].right-region.right)>2||row.some((box,i)=>i&&box.right>=row[i-1].left)))
        failures.push('incorrect RTL card alignment '+grid.className);
    }
    if(grid.matches('[data-home-tier="learning"]')&&grid.parentElement.dataset.role==='teacher'&&cards.length===5){
      if(width>=700&&rows.map(row=>row.length).join()!=='3,2')failures.push('unbalanced teacher learning rows');
      for(const row of rows.filter(row=>!phone||row.length===2)){
        const start=Math.min(...row.map(rect=>rect.left)),end=Math.max(...row.map(rect=>rect.right));
        if(Math.abs(start+end-region.left-region.right)>3)failures.push('off-center teacher learning row');
      }
    }
    if(grid.classList.contains('qabas-route-pairs')&&cards.length===4){
      const [first,second,third,fourth]=measured;
      const expected=phone?2:width>=700?2:rows[0].length;
      if(![1,2].includes(expected)||rows.some(row=>row.length!==expected))failures.push('unbalanced four-card directory');
      if(measured.some(box=>Math.abs(box.width-first.width)>2||Math.abs(box.height-first.height)>2))
        failures.push('unequal directory cards');
      if(Math.abs(region.left+region.right-available.left-available.right)>3)failures.push('off-center directory');
      if(expected===2&&!(first.left>second.left&&third.left>fourth.left&&Math.abs(first.left-third.left)<2&&
        Math.abs(second.left-fourth.left)<2&&third.top>first.bottom))failures.push('incorrect RTL card pairs');
      for(const selector of ['.icon','h3','.arrow']){
        const reference=bounds(cards[0].querySelector(selector));
        for(let i=1;i<cards.length;i++){
          const part=bounds(cards[i].querySelector(selector));
          if(Math.abs(part.top-measured[i].top-reference.top+first.top)>2||
            Math.abs((part.left+part.right-measured[i].left-measured[i].right)-
              (reference.left+reference.right-first.left-first.right))>2||
            (selector==='.icon'&&(Math.abs(reference.width-part.width)>2||Math.abs(reference.height-part.height)>2)))
            failures.push('unaligned directory card '+selector);
        }
      }
    }
    if(grid.matches('.game-card-grid')&&cards.every(card=>card.matches('.qabas-game-card'))){
      const [first,second]=cards;
      if(second&&Math.abs(measured[0].top-measured[1].top)<2){
        for(const child of ['.qabas-game-card-icon','.qabas-game-card-title','.qabas-game-card-copy','.qabas-game-card-arrow']){
          if(Math.abs(bounds(first.querySelector(child)).top-bounds(second.querySelector(child)).top)>2)
            failures.push('game card content is misaligned '+child);
        }
      }
    }
    if(grid.parentElement.id==='familyGuide'&&measured.length===4){
      const firstRow=measured.filter(box=>Math.abs(box.top-measured[0].top)<3).length;
      if(![2,4].includes(firstRow))failures.push('unbalanced family card rows');
    }
    if(grid.parentElement.id==='familyGuide'&&measured.length===3){
      const [first,,last]=measured;
      if(last.top>first.bottom && (Math.abs(last.left+last.right-region.left-region.right)>4 ||
        Math.abs(last.width-first.width)>3)) failures.push('isolated family card is not centered');
    }
    for(let i=0;i<measured.length;i++)for(const b of measured.slice(i+1)){
      const a=measured[i];
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)
        failures.push('overlapping cards in '+grid.className);
    }
    inspectedCards+=cards.length;
  }
  for(const dialog of query('dialog[open]')){
    const box=bounds(dialog);
    if(box.left<-2||box.right>width+2)failures.push('dialog outside viewport '+dialog.className);
  }
  for(const close of query('.qi-close')){
    const labelWidth=[...close.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent.trim()).join('');
    if(labelWidth||!close.querySelector('svg')||bounds(close).height>bounds(close).width+2)
      failures.push('installation close control is not a compact icon');
  }
  if(document.documentElement.dir!=='rtl')failures.push('document direction is not RTL');
  return {failures,inspectedGrids,inspectedCards,maxGridWidth,minCardWidth:Number.isFinite(minCardWidth)?minCardWidth:null,
    maxTitleLines,viewport:width,scroll:document.scrollingElement.scrollWidth};
}

async function inspectRole(browser,base,role,theme){
  const context=await browser.newContext({colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(({role,theme})=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
    localStorage.setItem('qabas-appearance',theme);
  },{role,theme});
  const page=await context.newPage();
  page.setDefaultTimeout(16000);
  const findings=[];
  const record=async (width,height,route,capture)=>{
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
    const info=await page.evaluate(geometry);
    const screenshot=(capture||info.failures.length)&&out?
      [role,theme,width+'x'+height,regexSafe(route||'home')].join('-')+'.png':null;
    if(screenshot)await page.screenshot({path:path.join(out,screenshot),animations:'disabled'});
    findings.push({role,theme,width,height,route,screenshot,...info});
  };
  try{
    for(const [width,height] of screens){
      if(process.env.QABAS_LAYOUT_WIDTH&&width!==Number(process.env.QABAS_LAYOUT_WIDTH))continue;
      await page.setViewportSize({width,height});
      for(const screen of cases(role)){
        if(process.env.QABAS_LAYOUT_ROUTE&&!screen.route.includes(process.env.QABAS_LAYOUT_ROUTE))continue;
        try{
          const target=screen.file||'index.html'+(screen.route?'#'+screen.route:'');
          const leavingExam=await page.locator('#challengeBody[data-floating-activity="simulation"]').count();
          await page.goto(base+target,{waitUntil:'domcontentloaded'});
          if(leavingExam&&!screen.file){
            const confirm=page.getByRole('button',{name:'مغادرة الاختبار',exact:true});
            await confirm.click();
            await confirm.waitFor({state:'hidden'});
          }
          await page.locator(screen.marker).first().waitFor();
          const selected=width===390||(width===768&&theme==='dark')||(width===1280&&theme==='light');
          const snapshot=!screen.route||screen.route==='guide'||(selected&&[
            'timss4','timss8','timss4math','timss8science','qb-lessons-timss4math','grade4-math-bank',
            'learning-hub','learning-hub~labs','learning-hub~banks',
            'qb-games-timss8math','fourth-math-games','science-games-timss4science-s2','qb-labs-timss4math','qb-labs-timss4math~review=area',
            'qb-diagnostic-timss8science','worksheet-timss4math','progress~family-timss4math','qb-teacher','install'
          ].includes(screen.route));
          await record(width,height,screen.route,snapshot||(width===390&&Boolean(screen.file)));
          if(selected&&/^grade[48]-(math|science)-bank$/.test(screen.route)){
            await page.locator('[data-bank-chapter]').first().click();
            await page.locator('#science4LessonCards .assessment-curriculum-grid').waitFor();
            await record(width,height,screen.route+'~chapter',screen.route==='grade4-math-bank');
          }
          if(selected&&screen.route.startsWith('qb-labs-')&&!screen.route.includes('~')){
            await page.locator('[data-lab-unit]').first().click();
            await page.locator('#qLabExperiments .q-lab-cards').waitFor();
            await record(width,height,screen.route+'~chapter',screen.route==='qb-labs-timss4math');
          }
          const grade=screen.route==='timss4'?0:screen.route==='timss8'?2:null;
          if(grade!==null){
            const artwork=page.locator('.subject-picker .icon [data-qabas-art]');
            assert.deepEqual(await artwork.evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasArt)),subjectArt.slice(grade,grade+2));
          }
          if(['games','simulation','paper-assessment'].includes(screen.route)){
            const artwork=page.locator('#detailView .training-choice-icon [data-qabas-art]');
            assert.deepEqual(await artwork.evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasArt)),subjectArt);
          }
          if(role==='parent'&&screen.route==='progress'){
            const artwork=page.locator('.family-cards .icon [data-qabas-art]');
            assert.deepEqual(await artwork.evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasArt)),subjectArt);
          }
          if(screen.route==='learning-hub~labs'||screen.route==='learning-hub~banks'){
            const labs=screen.route.endsWith('~labs');
            const destinations=page.locator('.qabas-route-pairs > .home-card');
            const expected=paths.map(id=>labs?'qb-labs-'+id:'grade'+id[5]+'-'+id.slice(6)+'-bank');
            assert.deepEqual(await destinations.evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasDestination)),expected);
            const icons=await destinations.locator('.icon [data-qabas-art]').evaluateAll(nodes=>nodes.map(node=>{
              const tile=node.parentElement,style=getComputedStyle(tile),artStyle=getComputedStyle(node);
              return {art:node.dataset.qabasArt,width:tile.offsetWidth,height:tile.offsetHeight,
                frame:style.borderRadius,shadow:style.boxShadow,tilt:style.transform,sprite:artStyle.backgroundImage+'|'+artStyle.backgroundPosition};
            }));
            assert.deepEqual(icons.map(icon=>icon.art),subjectArt);
            assert.equal(new Set(icons.map(icon=>icon.sprite)).size,4);
            assert.ok(icons.every(({width,height,frame,shadow,tilt})=>width===icons[0].width&&height===icons[0].height&&
              frame===icons[0].frame&&shadow===icons[0].shadow&&tilt===icons[0].tilt));
            if(width===390&&theme==='light'){
              for(let i=0;i<expected.length;i++){
                await destinations.nth(i).press('Enter');
                await page.waitForURL(url=>url.hash==='#'+expected[i]);
                await page.locator(labs?'#qabasLabReview .q-lab-directory':'.assessment-bank').waitFor();
                await page.goBack();
                await destinations.first().waitFor();
              }
            }
          }
          if(screen.route==='install')await page.getByRole('button',{name:'إغلاق دليل التثبيت',exact:true}).click();
        }catch(error){
          const screenshot=out?[role,theme,width+'x'+height,regexSafe(screen.route||'home'),'error'].join('-')+'.png':null;
          if(screenshot)await page.screenshot({path:path.join(out,screenshot),animations:'disabled'}).catch(()=>{});
          findings.push({role,theme,width,height,route:screen.route,screenshot,failures:[error.message.split('\n')[0]]});
          console.error(role,theme,width+'x'+height,screen.route||'home',error.message.split('\n')[0]);
        }
      }
      if(process.env.QABAS_LAYOUT_ROUTE)continue;
      await page.goto(base+'index.html#privacy',{waitUntil:'domcontentloaded'});
      await page.locator('[data-role-map]:visible,.qabas-mobile-tabs button:first-child:visible').click();
      const guide=page.locator('.qabas-guide:visible');
      await guide.waitFor();
      const cards=guide.locator('nav [data-qabas-destination]');
      assert.equal(await page.locator('#homeView .entry-brand').count(),0);
      assert.deepEqual(await cards.evaluateAll(nodes=>nodes.map(node=>node.dataset.qabasDestination)),guideRoutes[role]);
      assert.deepEqual(await guide.locator('[data-home-tier]').evaluateAll(nodes=>nodes.map(node=>node.children.length)),
        {student:[2,8,5],teacher:[7,5,6],parent:[3,4,4]}[role]);
      assert.equal(await guide.locator('[data-qabas-destination="institution"],a[href*="institution.html"]').count(),0);
      assert.equal(await cards.locator('.icon:empty').count(),0);
      assert.equal(await page.locator('.role-map-dialog').count(),0);
      await guide.locator('nav a').first().focus();
      await page.keyboard.press('Enter');
      await page.waitForURL(url=>url.hash==='#'+guideRoutes[role][0]);
      await page.goBack();
      await guide.waitFor();
      const credit=page.locator('body > .qabas-site-footer .qabas-credit');
      assert.equal(await credit.textContent(),'المعهد الديني الجعفري | إعداد: أ. خليل إبراهيم إسماعيل');
      assert.equal(await credit.isVisible(),false);
      if(out&&(width===390||width===1280)&&theme==='light'){
        await page.screenshot({path:path.join(out,role+'-'+width+'-full.png'),fullPage:true});
      }
      await record(width,height,'role-guide',width===390||width===1280);
      if(width===390&&theme==='light'){
        await page.goto(base+'index.html#privacy',{waitUntil:'domcontentloaded'});
        await page.locator('.qabas-mobile-tabs button[aria-haspopup="dialog"]').click();
        await page.locator('.qabas-mobile-more').getByRole('button',{name:'البحث في المنصة',exact:true}).click();
        const search=page.locator('#qabasSearchInput');
        await search.fill('الإنجازات المؤسسية');
        assert.equal(await page.locator('#qabasSearchResults a[href*="institution"]').count(),0);
        assert.equal(await page.locator('#qabasSearchStatus').textContent(),'لا توجد نتائج مطابقة.');
        await page.locator('#qabasSearchDialog button[type="submit"]').click();
        await page.locator('#qabasSearchDialog').waitFor({state:'hidden'});
        await verifyHomeLinks(page,base,role);
      }
      console.log(role,theme,width+'x'+height,'completed');
    }
    return findings;
  }finally{await context.close();}
}

async function main(){
  if(out)fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+mount;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const results=[];
  try{
    for(const role of roles.filter(role=>!process.env.QABAS_LAYOUT_ROLE||role===process.env.QABAS_LAYOUT_ROLE)){
      const batches=await Promise.all(themes.map(theme=>inspectRole(browser,base,role,theme)));
      results.push(...batches.flat());
      console.log(role+': '+batches.flat().length+' browser views checked');
    }
    if(out)fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(results,null,2));
    const errors=results.filter(row=>row.failures.length);
    console.log(JSON.stringify({views:results.length,grids:results.reduce((n,row)=>n+(row.inspectedGrids||0),0),
      cards:results.reduce((n,row)=>n+(row.inspectedCards||0),0),
      failing:errors.length,examples:errors.slice(0,18)}));
    assert.equal(errors.length,0,errors.length+' layout checks failed');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
