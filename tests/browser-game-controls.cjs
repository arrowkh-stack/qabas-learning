const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium,webkit}=require(process.env.QABAS_PLAYWRIGHT || 'playwright');

const root=path.resolve(__dirname,'..');
const mount='/qabas-learning/';
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.webp':'image/webp','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const server=http.createServer((request,response)=>{
  const {pathname}=new URL(request.url,'http://localhost');
  const file=path.resolve(root,decodeURIComponent(pathname.slice(mount.length))||'index.html');
  if(!pathname.startsWith(mount)||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(response);
});

function gameState(page,engine) {
  return page.evaluate(engine=>({
    pos:engine==='drive'?distance:player.x, speed:engine==='drive'?speed:player.vy,
    lateral:engine==='drive'?lane:player.y, gems:totalCrystals, energy, item:i,
    records:log.length, up:keys.has('up'), left:keys.has('left'), right:keys.has('right'), down:keys.has('down')
  }),engine);
}
async function startGame(page,url,stage=0,touch=true) {
  await page.goto(url);
  const help=page.locator('.game-help[open]');
  const guide=help.locator('[data-game-controls="'+(touch?'touch':'keyboard')+'"]');
  await guide.waitFor();
  assert.equal(await help.locator('[data-game-controls="'+(touch?'keyboard':'touch')+'"]').isVisible(),false);
  if(touch)assert.match(await guide.innerText(),url.includes('knowledge-drive')?/تسارع وفرملة/u:/زر القفز/u);
  await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
  await page.locator('#map button').nth(stage).click();
  await page.waitForFunction(()=>active);
}
async function heldPoint(page,direction,id) {
  const button=page.locator('.game-control[data-dir='+direction+']');
  const box=await button.boundingBox();
  assert(box?.width>=44 && box.height>=44,direction+' touch target');
  assert(box.y>=0 && box.y+box.height<=page.viewportSize().height,'control must be visible after returning');
  const style=await button.evaluate(element=>({
    selection:getComputedStyle(element).userSelect, action:getComputedStyle(element).touchAction,
    cancel:!element.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
  }));
  assert.deepEqual(style,{selection:'none',action:'none',cancel:true});
  return {x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2),id};
}
async function touchCycle(page,session,engine) {
  const send=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  const first=await heldPoint(page,'up',1);
  const steer=await heldPoint(page,'right',2);
  if(engine==='drive') {
    const before=await gameState(page,engine);
    await send('touchStart',[first]);
    await page.waitForFunction(()=>keys.has('up') && speed>35);
    await send('touchStart',[first,steer]);
    await page.waitForFunction(()=>keys.has('up') && keys.has('right') && lane>.07);
    assert((await gameState(page,engine)).pos>before.pos);
    await send('touchEnd');
    await page.waitForFunction(()=>!keys.has('up') && !keys.has('right'));
    const speedBeforeBrake=(await gameState(page,engine)).speed;
    await send('touchStart',[await heldPoint(page,'down',3)]);
    await page.waitForFunction(speedBeforeBrake=>keys.has('down') && speed<speedBeforeBrake-12,speedBeforeBrake);
    await send('touchCancel');
    assert(!(await gameState(page,engine)).down);
    await send('touchStart',[first]);
    await page.waitForFunction(()=>keys.has('up'));
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert(!(await gameState(page,engine)).up);
    await send('touchEnd');
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  } else {
    await page.waitForFunction(()=>player.ground);
    await send('touchStart',[steer]);
    await send('touchStart',[steer,first]);
    await page.waitForFunction(()=>keys.has('right') && player.vy<-200 && player.x>75);
    await send('touchCancel');
    await page.waitForFunction(()=>!keys.has('right') && !keys.has('up'));
  }
  assert.equal(await page.evaluate(()=>getSelection().toString()),'');
}
async function answerCycle(page,engine,correct,number) {
  await page.waitForFunction(()=>active);
  await page.evaluate(()=>{
    challenge(false);
    window.scrollTo(0,document.scrollingElement.scrollHeight);
  });
  const before=await gameState(page,engine);
  const hints=page.locator('.qabas-science-hints button');
  for(let step=0;step<3;step++) await hints.click();
  assert(await hints.isDisabled());
  assert.deepEqual(await gameState(page,engine),before,'physics remains frozen in the question');
  if(await page.locator('#numeric').isVisible()){
    const answer=await page.evaluate(()=>queue[i].a);
    await page.locator('#number').fill(correct?answer:'٩٩٩٩٩');
    await page.locator('#numeric button').click();
  } else {
    await page.locator('#answers [data-option-id=option-'+(correct?1:2)+']').click();
    assert.equal((await gameState(page,engine)).records,before.records,'selecting does not score');
    await page.locator('#answers .game-confirm').click();
  }
  assert.match(await page.locator('#feedback').innerText(),correct?/أحسنت/:/الإجابة الصحيحة/);
  const after=await gameState(page,engine);
  assert.equal(after.records,before.records+1);
  assert.equal(after.energy,before.energy-(correct?0:1));
  assert.equal(after.gems,before.gems);
  await page.locator('#next').click();
  await page.waitForFunction(()=>active && $('play').classList.contains('hidden'));
  assert.equal((await gameState(page,engine)).item,number);
  const top=await page.locator('#dive').evaluate(panel=>panel.getBoundingClientRect().top);
  assert(top>=-2 && top<25,'the play surface returned to its upper edge: '+top);
  const {up,left,right,down,gems}=await gameState(page,engine);
  assert(!up && !left && !right && !down);
  assert.equal(gems,before.gems);
}

async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=process.env.QABAS_RELEASE_URL || 'http://127.0.0.1:'+server.address().port+mount;
  const browser=await (process.env.QABAS_GAME_BROWSER==='webkit'?webkit:chromium)
    .launch({executablePath:process.env.QABAS_BROWSER_EXE||undefined});
  try {
    for(const [engine,file,size] of [
      ['drive','bahrain-knowledge-drive.html',{width:390,height:844}],
      ['treasures','number-treasures.html',{width:768,height:1024}]
    ]){
      const context=await browser.newContext({viewport:size,hasTouch:true,isMobile:true,colorScheme:engine==='drive'?'dark':'light'});
      const mode=engine==='drive'?'system':'dark';
      await context.addInitScript(mode=>{
        localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'}));
        localStorage.setItem('qabas-appearance',mode);
      },mode);
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const sceneryContext=await browser.newContext({viewport:size});
      try {
        const coast=await sceneryContext.newPage();
        await coast.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
        await startGame(coast,base+'games/'+file,2,false);
        assert.equal(await coast.evaluate(()=>typeof globalThis.QabasGameScenery),'undefined',
          'The original illustrated game scene must not load photographic scenery');
        assert.equal(await coast.locator('script[src="./scenery.js"]').count(),0);
        const welcome=coast.locator('.game-welcome .game-welcome-art');
        assert.match(await welcome.getAttribute('src'),engine==='drive'?/\/driver\.webp$/:/\/treasure\.webp$/);
        assert.equal(await welcome.evaluate(img=>img.decode().then(()=>img.naturalWidth>0)),true);
        await coast.waitForFunction(()=>active && !$('dive').classList.contains('hidden'));
        if(process.env.QABAS_GAME_SCREEN_DIR)
          await coast.locator('#seaCanvas').screenshot({path:path.join(process.env.QABAS_GAME_SCREEN_DIR,engine+'-coast.png')});
      } finally {await sceneryContext.close();}
      await startGame(page,base+'games/'+file);
      assert.deepEqual(await page.evaluate(()=>[document.documentElement.dataset.themeMode,document.documentElement.dataset.theme]),[mode,'dark']);
      assert.equal(await page.locator('#dive .divehud > span').count(),6);
      assert(await page.locator('#crystals').evaluate(node=>{
        const icon=node.querySelector('[data-qabas-art="gem"]');
        return Boolean(node.textContent.trim()) && Boolean(icon) &&
          getComputedStyle(icon).backgroundImage!=='none' && icon.getBoundingClientRect().width>0;
      }));
      if(process.env.QABAS_GAME_BROWSER!=='webkit'){
        const session=await context.newCDPSession(page);
        await touchCycle(page,session,engine);
      }
      if(process.env.QABAS_GAME_SCREEN_DIR) {
        await page.locator('#dive').screenshot({path:path.join(process.env.QABAS_GAME_SCREEN_DIR,engine+'-portrait.png')});
      }
      const pause=page.locator('#pauseDive');
      assert.equal(await pause.locator('svg[data-icon-action="pause"]').count(),1);
      await pause.tap();
      const position=(await gameState(page,engine)).pos;
      await page.waitForTimeout(110);
      assert.equal((await gameState(page,engine)).pos,position);
      await page.setViewportSize({width:844,height:390});
      if(engine==='drive') await page.locator('#drivePause [data-drive-resume]').tap();
      else {
        assert.equal(await pause.locator('svg[data-icon-action="resume"]').count(),1);
        await pause.tap();
        assert.equal(await pause.locator('svg[data-icon-action="pause"]').count(),1);
      }
      assert(await page.evaluate(()=>document.scrollingElement.scrollWidth<=document.documentElement.clientWidth));
      for(let item=1;item<=3;item++) await answerCycle(page,engine,item!==2,item);
      if(process.env.QABAS_GAME_SCREEN_DIR) {
        await page.locator('#dive').screenshot({path:path.join(process.env.QABAS_GAME_SCREEN_DIR,engine+'-landscape.png')});
      }
      await page.evaluate(engine=>{
        inv=0;
        if(engine==='drive') {
          speed=100/.42; objects=[{z:distance+1,x:lane,type:'car'}];
        } else {
          player.y=H+80;
        }
      },engine);
      await page.locator('#play:not(.hidden)').waitFor();
      assert.equal(await page.evaluate(()=>fallQuestion && !active),true);
      assert.match(await page.locator('#reason').textContent(),/الإنقاذ/);
      assert.deepEqual(errors,[]);
      console.log(file+': HUD, controls, pause, scoring, three returns, rescue, and responsive layout passed.');
      await context.close();
    }
    const context=await browser.newContext({viewport:{width:390,height:844}});
    const page=await context.newPage();
    await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1',JSON.stringify({role:'student'})));
    const paths=['timss4math','timss4science','timss8math','timss8science'];
    const detail=page.locator('#detailView');
    for(const width of [390,768,1366]){
      await page.setViewportSize({width,height:844});
      await page.goto(base+'index.html#games');
      await detail.locator('.training-choice').first().waitFor();
      assert.deepEqual(await detail.locator('.training-choice').evaluateAll(links=>
        links.map(link=>link.hash)),paths.map(path=>'#qb-games-'+path));
      assert.equal(await detail.locator('.qabas-game-card,.learning-box').count(),0);
      for(const bank of paths){
        await detail.locator(`a[href="#qb-games-${bank}"]`).click();
        const cards=detail.locator('.game-card-grid > a');
        await cards.locator('h3').first().waitFor();
        assert.deepEqual(await cards.locator('h3').allTextContents(),
          bank==='timss8math'?['جولة النجوم']:['جولة النجوم','مغامرات قَبَس']);
        assert.equal(await cards.locator('.qabas-icon-tile').count(),await cards.count());
        assert(await detail.locator('.game-card-grid').evaluate(grid=>{
          const layout=grid.parentElement.getBoundingClientRect(), box=grid.getBoundingClientRect();
          return Math.abs(layout.left+layout.right-box.left-box.right)<3 &&
            document.documentElement.scrollWidth<=innerWidth;
        }));
        if(bank!=='timss8math'){
          await cards.filter({hasText:'مغامرات قَبَس'}).click();
          const games=detail.locator('.game-card-grid .qabas-game-card');
          await games.first().waitFor();
          assert.equal(await games.count(),2);
          const science=bank.endsWith('science');
          const verifyLinks=async term=>{
            const query=science?'?science='+bank+'&term='+term:'';
            assert.deepEqual((await games.evaluateAll(links=>links.map(link=>link.pathname+link.search))).sort(),
              ['bahrain-knowledge-drive.html','number-treasures.html'].map(file=>mount+'games/'+file+query));
          };
          await verifyLinks(1);
          if(science){
            const secondTerm=detail.getByRole('link',{name:'الفصل الدراسي الثاني'});
            await secondTerm.click();
            await secondTerm.and(detail.locator('[aria-current="page"]')).waitFor();
            await verifyLinks(2);
          }
          await detail.getByText('العودة إلى الألعاب التعليمية',{exact:true}).click();
          await cards.locator('h3').first().waitFor();
          assert.equal(await cards.count(),2);
        }
        await page.goto(base+'index.html#games');
      }
    }
    await page.goto(base+'index.html#qb-labs-timss4math~review=s2-c10');
    const rectangle=detail.locator('a[href="#qb-labs-timss4math~review=area"]:visible');
    await rectangle.waitFor();
    assert.equal(await rectangle.count(),1);
    assert.equal(await rectangle.locator('strong').textContent(),'تحدّي مساحة المستطيل');
    assert.equal(await detail.locator('#qLabExperiments a[href$="~classic"]').count(),0);
    const labSearch=detail.getByRole('searchbox');
    await labSearch.fill('مساحة تتغير ومحيط ثابت');
    assert.equal(await detail.locator('[data-lab-search-results] a[href$="review=area"]').count(),1);
    await rectangle.click();
    await detail.locator('[data-experiment="area"]').waitFor();
    await page.goto(base+'index.html#qb-labs-timss4math~classic');
    await detail.locator('[data-experiment="area"]').waitFor();
    for(const bank of paths){
      await page.goto(base+'index.html#qb-games-'+bank);
      await detail.getByRole('link',{name:'جولة النجوم'}).click();
      const intro=detail.locator('[data-game-intro="stars"]');
      const help=intro.locator('.game-help[open]');
      await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
      await intro.getByRole('button',{name:'كيف ألعب؟'}).click();
      await help.getByRole('button',{name:'فهمت طريقة اللعب'}).click();
      await intro.getByRole('button',{name:'ابدأ اللعب الآن'}).click();
      await page.locator('#challengeBody .qb-choice-card').first().click();
      assert.equal(await page.locator('#challengeFeedback').textContent(),'');
      await page.locator('#nextChallenge').click();
      assert((await page.locator('#challengeFeedback').textContent()).trim());
      await page.locator('#nextChallenge').click();
      assert.equal(await page.evaluate(()=>challengeState.i),1);
    }
    const skillRoute=await page.evaluate(()=>{
      const path='timss4math';
      const question=assessmentScopedPool({path,semester:0},'simulation')[0];
      return QabasDiagnostics.route(path,[QabasDiagnostics.skill(question).primary],'games',{per:2,mode:'games'});
    });
    await page.goto(base+'index.html#'+skillRoute);
    await detail.locator('.game-help[open]').getByRole('button',{name:'فهمت طريقة اللعب'}).click();
    await detail.getByRole('button',{name:'ابدأ اللعب الآن'}).click();
    await page.locator('#challengeBody .challenge-counter').waitFor();
    const questions=await page.evaluate(()=>challengeState.questions.map(q=>q.id));
    await page.reload();
    await detail.locator('[data-game-intro="stars"]').getByRole('button',{name:'استئناف اللعب'}).click();
    await page.locator('#challengeBody .challenge-counter').waitFor();
    assert.deepEqual(await page.evaluate(()=>challengeState.questions.map(q=>q.id)),questions);
    await context.close();
    console.log('Standalone movement, touch release, centered game directories, adventure and lab links, and all four star-round routes passed.');
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
