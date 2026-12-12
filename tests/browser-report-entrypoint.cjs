const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),prefix='/qabas-learning/';
const mime={html:'text/html',css:'text/css',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml',
  webp:'image/webp',png:'image/png',woff2:'font/woff2',wasm:'application/wasm',webmanifest:'application/manifest+json'};
const server=http.createServer((request,response)=>{
  const pathname=new URL(request.url,'http://localhost').pathname;
  const file=path.resolve(root,decodeURIComponent(pathname.slice(prefix.length))||'index.html');
  if(!pathname.startsWith(prefix)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())
    return response.writeHead(404).end();
  response.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});
const modeByRole={teacher:'light',parent:'dark',student:'light'};
const sizes=[[390,844],[768,1024],[1366,900]];
const label='واجهت مشكلة؟ أبلغنا';
const roleGuide='.qabas-guide';
const footer='.qr-page-trigger > [data-qreport]';
const gameFiles=['games/number-treasures.html','games/bahrain-knowledge-drive.html'];
const paths=['timss4math','timss4science','timss8math','timss8science'];
const output=process.env.QABAS_REPORT_UI_OUT;

async function checkFooter(page,width){
  const button=page.getByRole('button',{name:label,exact:true});
  await button.waitFor();
  const result=await page.evaluate(selector=>{
    const button=document.querySelector(selector),region=button.parentElement,rect=button.getBoundingClientRect();
    const footer=document.querySelector('body > .qabas-site-footer');
    const preparation=document.querySelector('#homeView .entry-credits');
    const credit=footer.querySelector('.qabas-credit');
    const creditBox=credit.getBoundingClientRect();
    const footerBox=footer.getBoundingClientRect();
    return {count:document.querySelectorAll('[data-qreport]').length,dialog:button.getAttribute('aria-haspopup'),
      next:region.nextElementSibling===footer,atBottom:region.parentElement===document.body&&
        Array.from(document.querySelectorAll('main, #detailView, #homeView')).every(el=>
          (el.compareDocumentPosition(region)&Node.DOCUMENT_POSITION_FOLLOWING)!==0),
      left:rect.left,right:rect.right,height:rect.height,
      icon:!!button.querySelector('[aria-hidden="true"]'),credit:footer.textContent.trim(),
      preparationVisible:Boolean(preparation?.getClientRects().length),
      footerVisible:Boolean(footer?.getClientRects().length),
      singleLine:getComputedStyle(credit).whiteSpace==='nowrap'&&
        creditBox.left>=footerBox.left-1&&creditBox.right<=footerBox.right+1,
      duplicate:!!document.querySelector('[data-role-tool="issue"],a[href="#issue"]'),
      oldTitle:Array.from(document.querySelectorAll('main :is(a,button,h2,h3,summary)')).some(node=>
        /^(?:أبلغ عن سؤال أو رابط|الإبلاغ عن مشكلة|واجهت مشكلة؟ أبلغنا)$/u.test(node.textContent.trim()))};
  },footer);
  assert.equal(result.count,1,page.url());
  assert.equal(result.dialog,'dialog');
  assert.equal(result.credit,'المعهد الديني الجعفري | إعداد: أ. خليل إبراهيم إسماعيل',page.url());
  assert.equal(result.footerVisible,!result.preparationVisible,page.url());
  assert.ok(result.singleLine,page.url());
  assert.ok(result.next&&result.atBottom&&result.icon&&!result.duplicate&&!result.oldTitle,page.url());
  assert.ok(result.left>=0&&result.right<=width+1&&result.height>=44,page.url());
  return button;
}
async function textReport(page){
  await page.locator(footer).click();
  const dialog=page.locator('.qr-dialog[open]');
  await dialog.waitFor();
  await dialog.locator('[name=topic]').selectOption('tools');
  await dialog.locator('[name=type]').selectOption('function');
  await dialog.locator('[name=description]').fill('بلاغ تجريبي للتحقق من زر التذييل.');
  await dialog.getByRole('button',{name:'معاينة البلاغ',exact:true}).click();
  const href=new URL(await dialog.locator('[data-qr-teams]').getAttribute('href'));
  assert.equal(href.hostname,'teams.microsoft.com');
  assert.equal(href.searchParams.has('message'),false);
  assert.match(await dialog.locator('[data-qr-message]').inputValue(),/بلاغ تجريبي للتحقق من زر التذييل/u);
  await dialog.getByRole('button',{name:'إغلاق',exact:true}).click();
  await page.waitForFunction(selector=>document.activeElement===document.querySelector(selector),footer);
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+prefix;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  const errors=[];
  let checks=0;
  try{
    for(const [role,theme] of Object.entries(modeByRole)){
      const context=await browser.newContext({viewport:{width:390,height:844},colorScheme:theme,serviceWorkers:'block'});
      await context.addInitScript(({role,theme})=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
        localStorage.setItem('qabas-appearance',theme);
      },{role,theme});
      const page=await context.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror',error=>errors.push(page.url()+': '+error.message));
      await page.goto(base);
      const routes=await page.evaluate(paths=>{
        const names=new Set(['','story','timss','timss4','timss8',...Object.keys(learningPages),...Object.keys(banks),
          ...QabasRoles.catalog.map(item=>item.route).filter(id=>!['institution','install'].includes(id)),
          ...Object.keys(aliases),...retiredLibraryRoutes,'privacy~data','progress-transfer~guide']);
        for(const id of paths){
          for(const kind of ['worksheet','simulation','daily','games','qb-full','qb-skills-run','qb-skills-paper','qb-skills-practice','qb-skills-games'])
            names.add(kind+'-'+id);
          names.add('progress~subject-'+id);
          names.add('progress~diagnostic-'+id);
          if(QabasRoles.role==='parent')names.add('progress~family-'+id);
          if(QabasRoles.role==='teacher')names.add('qb-teacher-worksheet~'+id);
          const sample=qbCatalog(id).find(q=>/^[\w.-]{1,110}$/u.test(q.id||''));
          if(sample)names.add('report-question-'+id+'~'+sample.id);
        }
        for(const route of ['worksheet-timss4math','simulation-timss4math','worksheet-timss4science','simulation-timss4science'])
          names.add(route+'-s2');
        names.add('qb-labs-timss4science~review=cells');
        return Array.from(names).filter(id=>QabasRoles.allowed(id));
      },paths);
      for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        for(const routeName of routes){
          await page.evaluate(name=>{
            history.replaceState(history.state,'',location.pathname+(name?'#'+name:''));
            route();
          },routeName);
          await checkFooter(page,width);
          checks++;
        }
        await page.goto(base+'#qabas-guide');
        await page.locator(roleGuide).waitFor();
        assert.equal(await page.locator('#homeView .entry-credits > div > section:visible').count(),4);
        await checkFooter(page,width);
        const reportButton=page.locator(footer);
        await reportButton.scrollIntoViewIfNeeded();
        assert.ok(await reportButton.evaluate(button=>{
          window.scrollTo(0,document.documentElement.scrollHeight);
          const rect=button.getBoundingClientRect();
          return [...document.querySelectorAll('qabas-floating-navigation .qabas-float-action')].every(control=>{
            const box=control.getBoundingClientRect();
            return !box.width || rect.bottom<=box.top || rect.top>=box.bottom || rect.right<=box.left || rect.left>=box.right;
          });
        }),'Home report button must clear floating navigation at '+width);
        await textReport(page);
        assert.equal(await page.locator(roleGuide).locator('a[href="#issue"]').count(),0);
        assert.equal(await page.locator(roleGuide).getByRole('button',{name:/الإبلاغ عن مشكلة|أبلغ عن/}).count(),0);
        assert(await page.locator(roleGuide).evaluate(el=>el.scrollWidth<=el.clientWidth+2));
        if(role==='teacher'){
          await page.goto(base+'#teachers');
          const grid=page.locator('.teacher-guide-grid');
          assert.equal(await grid.locator(':scope > .family-disclosure').count(),4);
          const dimensions=await grid.evaluate(node=>({width:node.clientWidth,scroll:node.scrollWidth,
            cards:[...node.children].map(card=>card.getBoundingClientRect().width)}));
          assert.ok(dimensions.scroll<=dimensions.width+2&&
            dimensions.cards.every(width=>Math.abs(width-dimensions.cards[0])<2),JSON.stringify(dimensions));
          const gap=await grid.evaluate(node=>document.querySelector('.qr-trigger').getBoundingClientRect().top-node.getBoundingClientRect().bottom);
          assert.ok(gap>=0,'Guide footer overlaps the cards at '+width+': '+gap);
          if(output){
            await grid.screenshot({path:path.join(output,'teacher-guide-'+width+'.png')});
            await page.locator(footer).scrollIntoViewIfNeeded();
            await page.screenshot({path:path.join(output,'teacher-footer-'+width+'.png')});
          }
        }
      }
      const width=sizes.at(-1)[0];
      await page.goto(base+'#privacy');
      await textReport(page);
      if(role==='student'){
        await page.goto(base+'#simulation-timss4math~term=0&count=5');
        await page.locator('.challenge-counter').waitFor();
        await page.locator(footer).click();
        const dialog=page.locator('.qr-dialog[open]');
        assert.equal(await dialog.locator('[name=target]').inputValue(),'0');
        await dialog.locator('[name=topic]').selectOption('content');
        await dialog.locator('[name=type]').selectOption('grading');
        await dialog.locator('[name=description]').fill('وصف تجريبي لمشكلة في السؤال.');
        await dialog.locator('[name=method][value=pdf]').check();
        await dialog.getByRole('button',{name:'معاينة البلاغ',exact:true}).click();
        const question=dialog.locator('[data-qr-preview] .worksheet-questions');
        assert.ok(await question.isVisible());
        assert.doesNotMatch(await question.innerText(),/الإجابة المعتمدة|الإجابة الصحيحة/u);
        await dialog.getByRole('button',{name:'إغلاق',exact:true}).click();
        await page.goto(base);
      }
      await page.goto(base+'#issue');
      await page.locator('.qr-dialog[open]').waitFor();
      await page.keyboard.press('Escape');
      await checkFooter(page,width);
      const files=['offline.html','institution.html',...gameFiles];
      if(role==='student')for(const filename of gameFiles)for(const path of ['timss4science','timss8science'])for(const term of [1,2])
        files.push(filename+'?science='+path+'&term='+term);
      for(const [deviceWidth,height] of sizes){
        await page.setViewportSize({width:deviceWidth,height});
        for(const filename of files){
          await page.goto(base+filename);
          await checkFooter(page,deviceWidth);
          checks++;
          if(deviceWidth===390&&gameFiles.includes(filename)){
            const help=page.locator('.game-help[open]');
            if(await help.count())await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
            await textReport(page);
          }
        }
      }
      console.log(role+': '+routes.length+' platform routes, '+files.length+' standalone variants, three viewport sizes');
      await context.close();
    }
    assert.deepEqual(errors,[]);
    console.log(checks+' route/viewport checks, unified footer, no report cards, legacy link, text preview and focus restoration passed.');
  }finally{await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
