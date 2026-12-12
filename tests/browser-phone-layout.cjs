const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const playwright=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..');
const scope='/qabas-learning/';
const baseline=process.env.QABAS_PHONE_BASE;
const beforeFiles=new Map(baseline?['index.html','qabas-role-ui.js','qabas-footer.css','qabas-floating-navigation.css'].map(file=>[
  file,execFileSync('git',['show',baseline+':'+file],{cwd:root,maxBuffer:8*1024*1024})
]):[]);
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
  '.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const name=decodeURIComponent(url.pathname.slice(scope.length))||'index.html';
  const file=path.resolve(root,name);
  if(!url.pathname.startsWith(scope)||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
  if(url.searchParams.has('baseline')&&beforeFiles.has(name)) return res.end(beforeFiles.get(name));
  if(req.headers.referer?.includes('?baseline')&&beforeFiles.has(name)) return res.end(beforeFiles.get(name));
  fs.createReadStream(file).pipe(res);
});

const phones=[[320,568],[360,800],[375,812],[390,844],[414,896],[430,932],[844,390]];
const protectedScreens=[[768,1024,true],[820,1180,true],[1180,820,true],[1366,768,false]];
const roles=['student','teacher','parent'];
const shots=process.env.QABAS_PHONE_SHOTS;
const engine=process.env.QABAS_BROWSER||'chromium';
const cssColumns=locator=>locator.evaluate(el=>getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length);
const noHorizontal=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);

async function capture(page,state,name) {
  if(shots) await page.screenshot({path:path.join(shots,state,[engine,name].join('-')+'.png'),animations:'disabled'});
}

async function state(page,role,theme) {
  await page.evaluate(({role,theme})=>{
    localStorage.setItem('qabas-roles-v1',JSON.stringify({role}));
    localStorage.setItem('qabas-appearance',theme);
  },{role,theme});
}

async function checkPairs(page,selector) {
  const group=page.locator(selector).first();
  await group.waitFor();
  const geometry=await group.evaluate(el=>{
    const cards=[...el.children].filter(node=>node.getClientRects().length);
    const [right,left]=cards.map(card=>card.getBoundingClientRect());
    return {count:cards.length,pair:right&&left&&Math.abs(right.top-left.top)<2&&left.right<=right.left&&
      Math.abs(right.width-left.width)<2&&Math.abs(right.height-left.height)<2,
      wraps:cards.every(card=>card.clientWidth+2>=card.scrollWidth),
      sizes:cards.every(card=>card.offsetHeight>=44&&card.getBoundingClientRect().width>=44),
      frames:cards.every(card=>getComputedStyle(card).borderTopWidth!=='0px'&&getComputedStyle(card).backgroundColor!=='rgba(0, 0, 0, 0)')};
  });
  assert.ok(geometry.count>1&&geometry.pair&&geometry.wraps&&geometry.sizes&&geometry.frames,
    selector+' '+page.url()+' '+JSON.stringify(geometry));
}

async function checkPhone(browser,base,width,height,theme) {
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try {
    await context.addInitScript(theme=>localStorage.setItem('qabas-appearance',theme),theme);
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'#qabas-roles');
    const picker=page.locator('.qabas-role-picker .role-grid');
    await picker.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await cssColumns(picker),1);
    const cards=await picker.locator('[data-role-pick]').evaluateAll(nodes=>nodes.map(node=>{
      const img=node.querySelector('img'),arrow=node.querySelector('svg');
      const box=node.getBoundingClientRect(),art=img.getBoundingClientRect();
      return {role:node.dataset.rolePick,width:box.width,height:box.height,top:box.top,art:art.width,
        placement:art.left>arrow.getBoundingClientRect().left,fit:getComputedStyle(img).objectFit};
    }));
    assert.deepEqual(cards.map(card=>card.role),roles);
    assert.ok(cards.every((card,i)=>card.placement&&card.fit==='contain'&&card.art>=54&&card.height>=44&&
      Math.abs(cards[0].width-card.width)<1&&Math.abs(cards[0].height-card.height)<1&&(!i||card.top>cards[i-1].top)));
    assert.ok(await noHorizontal(page));
    await capture(page,'after',width+'x'+height+'-'+theme+'-welcome');
    for (const role of roles) {
      await state(page,role,theme);
      await page.goto(base+'#qabas-guide');
      await page.reload();
      await checkPairs(page,'#qabasGuideCards [data-home-tier="primary"]');
      assert.ok(await noHorizontal(page));
      if(width===390) await capture(page,'after',width+'x'+height+'-'+theme+'-'+role);
    }
    await state(page,'student',theme);
    await page.goto(base+'#privacy');
    await page.reload();
    await page.locator('.qabas-site-footer').waitFor();
    await page.evaluate(async()=>{
      await document.fonts.ready;
      window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
    });
    const footer=await page.evaluate(()=>{
      const footer=document.querySelector('.qabas-site-footer');
      const credit=footer.querySelector('.qabas-credit');
      const bounds=credit.getBoundingClientRect();
      const nav=document.querySelector('.qabas-mobile-tabs').getBoundingClientRect();
      const report=document.querySelector('.qr-page-trigger button').getBoundingClientRect();
      return {visible:bounds.bottom<=nav.top+1&&report.bottom<=nav.top+1,within:bounds.left>=0&&bounds.right<=innerWidth,
        lines:Math.round(bounds.height/parseFloat(getComputedStyle(footer).lineHeight)),nav:nav.height};
    });
    assert.ok(footer.visible&&footer.within&&footer.lines===1&&footer.nav>=44,JSON.stringify(footer));
    const targets=[
      ['learning-hub','.qabas-route-pairs'],['learning-hub~labs','.qabas-route-pairs'],['story','.vision-future .qabas-route-cards'],
      ['games','.training-choices'],['fourth-math-games','.game-card-grid'],
      ['qb-labs-timss4math','.q-lab-unit-grid'],['qb-lessons-timss8science','.q-lab-unit-grid'],
      ['grade4-math-bank','.assessment-curriculum-grid']
    ];
    for(const [route,selector] of targets){
      await page.evaluate(route=>goPage(route),route);
      await page.waitForFunction(route=>history.state?.qabasNavigation?.route==='#'+route,route);
      await checkPairs(page,selector);
      assert.ok(await noHorizontal(page),page.url());
      if(width===390) {
        await page.locator(selector).first().scrollIntoViewIfNeeded();
        await capture(page,'after',width+'x'+height+'-'+theme+'-'+route.replace('~','-'));
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    await context.close();
  }
}

async function compareProtected(browser,base,width,height,hasTouch,theme) {
  const context=await browser.newContext({viewport:{width,height},hasTouch,isMobile:hasTouch,serviceWorkers:'block'});
  try {
    await context.addInitScript(theme=>{
      localStorage.setItem('qabas-appearance',theme);
      localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
    },theme);
    const page=await context.newPage();
    for(const [route,selector] of [['qabas-roles','.role-card'],['qabas-guide','[data-home-tier="learning"] > .home-card'],['qb-labs-timss4math','.q-lab-unit-grid > .q-lab-card']]){
      const measure=async legacy=>{
        await page.goto(base+'index.html'+(legacy?'?baseline':'?current')+'#'+route);
        const cards=page.locator(selector);
        await cards.first().waitFor();
        await page.evaluate(()=>document.fonts.ready);
        await capture(page,legacy?'before':'after',width+'x'+height+'-'+theme+'-'+route);
        return cards.evaluateAll(nodes=>nodes.map(card=>{
          const {x,y,width,height}=card.getBoundingClientRect();
          const style=getComputedStyle(card);
          return [x,y,width,height,style.backgroundColor,style.borderColor];
        }));
      };
      assert.deepEqual(await measure(false),await measure(true),[width,height,theme,route].join(' '));
    }
  } finally {
    await context.close();
  }
}

async function checkOffline(browser,base) {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    const page=await context.newPage();
    await page.goto(base+'#qabas-roles');
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),null,{timeout:120000});
    const cached=await page.evaluate(async()=>Boolean(await caches.match(new URL('qabas-phone-layout.css',location.href))));
    assert.ok(cached,'the phone layout must be precached');
    await context.setOffline(true);
    await page.reload();
    const picker=page.locator('.qabas-role-picker .role-grid');
    await picker.waitFor();
    assert.equal(await cssColumns(picker),1);
    await picker.getByRole('button',{name:'الطالب',exact:true}).click();
    await checkPairs(page,'#qabasGuideCards [data-home-tier="primary"]');
  } finally {
    await context.close();
  }
}

(async()=>{
  if(shots) for(const folder of ['before','after']) fs.mkdirSync(path.join(shots,folder),{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL||'http://127.0.0.1:'+server.address().port+scope;
  const browser=await playwright[engine].launch({executablePath:process.env.QABAS_BROWSER_EXE});
  try {
    for(const [width,height] of phones) for(const theme of ['light','dark']){
      await checkPhone(browser,base,width,height,theme);
      console.log(engine,width,height,theme,'welcome, three role homes, eight directories and footer');
    }
    if(baseline) for(const [width,height,touch] of protectedScreens) for(const theme of ['light','dark']){
      await compareProtected(browser,base,width,height,touch,theme);
      console.log(engine,width,height,theme,'matches baseline');
    }
    if(engine==='chromium') {
      await checkOffline(browser,base);
      console.log('Cached phone layout works offline.');
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
