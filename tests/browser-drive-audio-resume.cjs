const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const http=require('node:http');
const {chromium,webkit}=require(process.env.QABAS_PLAYWRIGHT||'playwright');
const root=path.resolve(__dirname,'..'),mount='/qabas-learning/';
const baseline=process.env.QABAS_DRIVE_BASELINE;
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
let serving=root;
let originAvailable=true;
const server=http.createServer((req,res)=>{
  if(!originAvailable){req.socket.destroy();return;}
  const name=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(serving,decodeURIComponent(name.slice(mount.length))||'index.html');
  if(!name.startsWith(mount)||!file.startsWith(serving+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
  fs.createReadStream(file).pipe(res);
});
const keys=['math','timss4science-1','timss4science-2','timss8science-1','timss8science-2'];
function probe(){
  const native=window.AudioContext||window.webkitAudioContext;
  const probe=window.driveProbe={created:0,cues:[],audioMode:native?'native':'simulated'};
  const param=()=>({value:0,setTargetAtTime(value){this.value=value;},setValueAtTime(){},
    linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node=()=>({gain:param(),frequency:param(),threshold:param(),Q:param(),connect(next){return next;},
    disconnect(){},setPeriodicWave(){},start(){},stop(){}});
  const Native=native||class{
    state='suspended';sampleRate=8000;currentTime=0;destination=node();
    createGain(){return node();}
    createOscillator(){return node();}
    createBiquadFilter(){return node();}
    createDynamicsCompressor(){return node();}
    createBufferSource(){return node();}
    createBuffer(_,length){const data=new Float32Array(length);return {getChannelData:()=>data};}
    createPeriodicWave(){return {};}
    createAnalyser(){return node();}
    resume(){this.state='running';return Promise.resolve();}
  };
  const create=globalThis.QabasDriveAudio;
  Object.defineProperty(window,'QabasDriveAudio',{configurable:true,get:()=>create,set:api=>{
    Object.defineProperty(window,'QabasDriveAudio',{value:{create(storage){
      const audio=api.create(storage);
      return {...audio,play(name){
        const before=probe.osc?.length||0;
        audio.play(name);
        probe.cues.push({name,voices:(probe.osc?.length||0)-before});
      }};
    }},configurable:true});
  }});
  window.AudioContext=class extends Native{
    constructor(){
      super();probe.created++;probe.context=this;probe.gains=[];probe.osc=[];
      probe.analyser=super.createAnalyser();probe.analyser.fftSize=1024;
      const silence=super.createGain();silence.gain.value=0;
      probe.analyser.connect(silence).connect(this.destination);
    }
    createGain(){
      const gain=super.createGain();
      observe(gain.gain);
      probe.gains.push(gain);
      if(probe.gains.length===2)gain.connect(probe.analyser);
      return gain;
    }
    createOscillator(){const osc=super.createOscillator();observe(osc.frequency);probe.osc.push(osc);return osc;}
  };
  function observe(parameter){
    const set=parameter.setTargetAtTime.bind(parameter);
    parameter.setTargetAtTime=(value,...rest)=>{parameter.driveTarget=value;return set(value,...rest);};
  }
  probe.rms=()=>{
    if(!probe.analyser)return 0;
    if(!native)return (probe.gains[0].gain.driveTarget||0)*(probe.gains[1].gain.driveTarget||0);
    const values=new Float32Array(probe.analyser.fftSize);
    probe.analyser.getFloatTimeDomainData(values);
    return Math.sqrt(values.reduce((sum,x)=>sum+x*x,0)/values.length);
  };
}
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+mount;
  const browserName=process.env.QABAS_GAME_BROWSER||'chromium';
  const persistent=browserName!=='webkit';
  const launch=browserName==='webkit'?webkit:chromium;
  const launchOptions={executablePath:browserName==='webkit'?undefined:process.env.QABAS_CHROME||undefined};
  const browser=await launch.launch(launchOptions);
  const access=scope=>base+'games/bahrain-knowledge-drive.html'+(scope==='math'?'':'?science='+scope.slice(0,-2)+'&term='+scope.at(-1));
  const settings={viewport:{width:390,height:844},hasTouch:true};
  const prepareContext=async context=>{
    await context.addInitScript(()=>{if(!localStorage.getItem('qabas-roles-v1'))localStorage.setItem('qabas-roles-v1','{"role":"student"}');});
    await context.addInitScript(probe);
    return context;
  };
  const open=async(page,url,checkGate=false)=>{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
    if(checkGate)assert.equal(await page.evaluate(()=>driveProbe.created),0,'gesture gate');
    const guide=page.locator('.game-help[open] button').first();
    if(await guide.count())await guide.click();
    await page.locator('#map button').first().waitFor();
  };
  const start=async page=>{
    await page.locator('#map button').first().tap();
    await page.waitForFunction(()=>active);
  };
  const saveAndExit=async(page,button='#pauseQuestion')=>{
    await page.locator(button).tap();
    await page.locator('#drivePause[open] [data-drive-save]').tap();
    await page.locator('#menu:not(.hidden)').waitFor();
  };
  const openQuestion=async page=>{
    await page.waitForFunction(()=>active);
    await page.evaluate(()=>challenge(false));
    await page.locator('#play:not(.hidden)').waitFor();
  };
  const resume=async page=>{await page.locator('#resume').tap();};
  const choose=async(page,correct)=>{
    if(await page.locator('#numeric').isVisible()){
      const text=await page.evaluate(ok=>ok?queue[i].a.replace(/[\u2066-\u2069\u200e\u200f]/g,''):
        ['0','1','2'].find(value=>QabasNumericAnswer.gradeGame(queue[i],value)===false),correct);
      await page.locator('#number').fill(text);
      await page.locator('#numeric button').tap();
    }else{
      await page.locator('#answers [data-option-id="option-'+(correct?'1':'2')+'"]').tap();
      await page.locator('#answers .game-confirm').tap();
    }
  };
  const assertCue=async(page,name)=>assert(await page.evaluate(name=>
    driveProbe.cues.some(cue=>cue.name===name&&cue.voices>0),name),name);
  const assertQuiet=page=>page.waitForFunction(()=>driveProbe.rms()<.002,{},{timeout:5000});
  const profileDirectory=persistent?fs.mkdtempSync(path.join(os.tmpdir(),'qabas-drive-profile-')):null;
  const launchProfile=()=>launch.launchPersistentContext(profileDirectory,{...launchOptions,...settings});
  const context=await prepareContext(persistent?await launchProfile():await browser.newContext(settings)),errors=[];
  const audioModes=new Set();
  async function newPage(ctx=context){
    const page=await ctx.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(10000);
    return page;
  }
  let page;
  try{
    for(const scope of keys){
      page=await newPage();
      await open(page,access(scope),true);
      assert.equal(await page.locator('#resume').isVisible(),false,scope);
      await start(page);
      audioModes.add(await page.evaluate(()=>driveProbe.audioMode));
      try{
        await page.waitForFunction(()=>driveProbe.context?.state==='running'&&driveProbe.rms()>.003,{},{timeout:9000});
      }catch(error){
        console.error(browserName,scope,await page.evaluate(()=>({
          state:driveProbe.context?.state,time:driveProbe.context?.currentTime,rms:driveProbe.rms(),
          created:driveProbe.created,osc:driveProbe.osc?.length,gains:driveProbe.gains?.map(n=>n.gain.driveTarget),
          hidden:document.hidden,foreground,paused,surface,active
        })));
        throw error;
      }
      const idle=await page.evaluate(()=>driveProbe.osc[0].frequency.driveTarget);
      await page.keyboard.down('ArrowUp');
      await page.waitForFunction(()=>speed>=100);
      await page.keyboard.up('ArrowUp');
      await page.waitForFunction(idle=>driveProbe.osc[0].frequency.driveTarget>idle+7,idle);
      await page.keyboard.down('ArrowDown');
      await page.waitForFunction(()=>speed<70&&driveProbe.gains[3].gain.driveTarget>.09);
      await page.keyboard.up('ArrowDown');
      await page.locator('#pauseDive').tap();
      const before=await page.evaluate(()=>[distance,playedTime()]);
      await assertQuiet(page);
      assert.deepEqual(await page.evaluate(()=>[distance,playedTime()]),before);
      await page.setViewportSize({width:844,height:390});
      await page.locator('[data-drive-resume]').tap();
      await page.waitForFunction(()=>driveProbe.rms()>.003);
      assert.equal(await page.evaluate(()=>driveProbe.created),1);
      await page.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
      });
      const background=await page.evaluate(()=>[distance,playedTime()]);
      await assertQuiet(page);
      assert.deepEqual(await page.evaluate(()=>[distance,playedTime()]),background);
      await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
      await page.waitForFunction(()=>driveProbe.rms()>.003);
      await page.evaluate(()=>{
        inv=0;batchCollected=0;objects=[{type:'gem',x:lane,z:distance+2,taken:false}];stepGame(1/60);
        objects.push({type:'cone',x:lane,z:distance+3,taken:false});stepGame(1/60);
      });
      await page.locator('#play:not(.hidden)').waitFor();
      await assertCue(page,'gem');await assertCue(page,'collision');await assertQuiet(page);
      await page.locator('.qabas-science-hints button').tap();
      const numeric=await page.locator('#numeric').isVisible();
      if(numeric)await page.locator('#number').fill('٢٣');
      else await page.locator('#answers .qb-choice-card').first().tap();
      const snapshot=await page.evaluate(()=>({run:read(profile+runSuffix),position:document.querySelector('#answers [aria-pressed=true]')?.dataset.optionId}));
      if(scope==='math'){
        await page.evaluate(()=>{
          window.writeBeforeTest=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key.endsWith(':drive-audit1'))throw new DOMException('Test quota','QuotaExceededError');
            return writeBeforeTest.call(this,key,value);
          };
        });
        await page.locator('#pauseQuestion').tap();
        await page.locator('[data-drive-save]').tap();
        assert.match(await page.locator('[data-drive-notice]').innerText(),/تعذّر الحفظ/);
        assert(await page.locator('#drivePause[open]').isVisible());
        await page.evaluate(()=>{Storage.prototype.setItem=writeBeforeTest;});
        await page.locator('[data-drive-resume]').tap();
      }
      await saveAndExit(page);
      assert.equal(await page.evaluate(()=>QabasProgress.collect().data.games[scienceGame?.id||'drive']?.history?.length||0),0);
      if(scope==='math'){
        await page.locator('#menu details').filter({hasText:'ملف اللعب'}).locator('summary').tap();
        await page.locator('#name').fill('طالب آخر');
        assert.equal(await page.locator('#resume').isVisible(),false);
        await page.locator('#name').fill('');
      }
      await page.close();
      page=await newPage();
      await open(page,access(scope));await resume(page);
      await page.locator('#play:not(.hidden)').waitFor();
      assert.equal(await page.evaluate(()=>queue[i].hintsUsed),1);
      assert.equal(await page.evaluate(()=>fallQuestion),true);
      if(numeric)assert.equal(await page.locator('#number').inputValue(),'٢٣');
      else assert.equal(await page.locator('#answers [aria-pressed=true]').getAttribute('data-option-id'),snapshot.position);
      assert.deepEqual(await page.evaluate(()=>({distance,lane,speed,objects})),
        {distance:snapshot.run.distance,lane:snapshot.run.lane,speed:snapshot.run.speed,objects:snapshot.run.objects});
      await choose(page,true);
      const feedback=await page.locator('#feedback').textContent();
      await assertCue(page,'correct');
      assert.match(feedback,/أحسنت/);
      await saveAndExit(page);
      await page.reload();await resume(page);
      assert.equal(await page.locator('#feedback').textContent(),feedback);
      assert.deepEqual(await page.evaluate(()=>[i,log.length,attempts.length,energy,locked]),[0,1,1,3,true]);
      await page.locator('#next').tap();
      await openQuestion(page);await choose(page,false);await assertCue(page,'wrong');
      // Reach a zero-life feedback card and verify that its save is still a valid round.
      await page.locator('#next').tap();await openQuestion(page);
      await page.evaluate(()=>{energy=1;});await choose(page,false);
      await saveAndExit(page);await page.reload();await resume(page);
      assert.deepEqual(await page.evaluate(()=>[energy,log.length,locked]),[0,3,true]);
      await page.locator('#next').tap();await page.locator('#result:not(.hidden)').waitFor();await assertCue(page,'loss');
      await page.getByRole('button',{name:'راجع الأخطاء'}).tap();
      await saveAndExit(page);await page.reload();await resume(page);
      assert.equal(await page.evaluate(()=>remedial),true);
      await choose(page,true);await page.locator('#next').tap();
      assert.deepEqual(await page.evaluate(()=>[surface,remedial,i,energy]),['play',true,1,0]);
      await page.locator('#sound').evaluate(button=>button.click());
      await assertQuiet(page);
      await saveAndExit(page);
      await page.reload();
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
      await page.locator('#sound').tap();
      assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
      await page.locator('#map button').first().tap();
      const replace=page.locator('dialog[open]').filter({hasText:'ستستبدل الجولة المحفوظة'});
      await replace.getByRole('button',{name:'العودة',exact:true}).tap();
      assert(await page.locator('#resume').isVisible());
      await page.locator('#all').tap();
      await replace.getByRole('button',{name:'استبدال الجولة',exact:true}).tap();
      await page.waitForFunction(()=>active);
      await page.evaluate(()=>{
        i=queue.findIndex(q=>q.j!==queue[0].j)-1;
        log=queue.slice(0,i).map(q=>({q,value:q.a,ok:true,hints:0}));attempts=log.slice();
        challenge(false);
      });
      await choose(page,true);
      await page.locator('#next').tap();
      await assertCue(page,'stage');
      await page.waitForFunction(()=>active);
      await page.evaluate(()=>{
        i=queue.length-1;
        log=queue.slice(0,i).map(q=>({q,value:q.a,ok:true,hints:0}));attempts=log.slice();
        challenge(false);
      });
      await choose(page,true);
      await page.locator('#next').tap();
      await page.locator('#result:not(.hidden)').waitFor();
      await assertCue(page,'win');
      assert.equal(await page.evaluate(()=>QabasProgress.collect().data.games[scienceGame?.id||'drive'].history.length),1);
      await page.evaluate(()=>exitToMenu());
      assert.equal(await page.locator('#resume').isVisible(),false);
      await start(page);await saveAndExit(page,'#pauseDive');
      await page.close();
      console.log(browserName,scope,'engine, acceleration, brake, gem, crash, right, wrong, stage, win, loss and resume passed');
    }
    const state=persistent?undefined:await context.storageState();
    await context.close();
    const restarted=persistent?null:await launch.launch(launchOptions);
    const restoredContext=persistent?await launchProfile():await restarted.newContext({...settings,storageState:state});
    try{
      const session=await restoredContext.newPage();
      for(const scope of keys){await open(session,access(scope));await resume(session);await session.waitForFunction(()=>active&&surface==='dive');}
    }finally{await restoredContext.close();await restarted?.close();}

    const offline=await prepareContext(await browser.newContext(settings));
    if(baseline)serving=path.resolve(baseline);
    const offlinePage=await newPage(offline);
    await offlinePage.goto(base+'index.html');
    await offlinePage.waitForFunction(()=>!!navigator.serviceWorker.controller);
    for(const scope of keys){
      await open(offlinePage,access(scope));await start(offlinePage);
      if(baseline)await offlinePage.evaluate(()=>persistRun());
      else await saveAndExit(offlinePage,'#pauseDive');
    }
    if(baseline){
      const before=await offlinePage.evaluate(()=>caches.keys());
      serving=root;
      await offlinePage.goto(base+'index.html');
      await offlinePage.evaluate(async()=>{
        const registration=await navigator.serviceWorker.ready;
        await registration.update();
        if(registration.installing)await new Promise(resolve=>{
          const worker=registration.installing;
          if(worker.state!=='installing')return resolve();
          worker.addEventListener('statechange',()=>{if(worker.state!=='installing')resolve();});
        });
        registration.waiting?.postMessage('QB_ACTIVATE');
      });
      await offlinePage.waitForFunction(async before=>{
        const current=await caches.keys();
        return current.some(key=>key.includes('drive-resume-r1'))&&before.every(key=>!current.includes(key));
      },before);
    }
    // Windows WebKit may reject navigations before consulting its service worker
    // when Playwright emulates offline. Fail requests at the origin in that browser.
    if(browserName==='webkit')originAvailable=false;
    else await offline.setOffline(true);
    for(const scope of keys){
      await open(offlinePage,access(scope));await resume(offlinePage);
      await offlinePage.waitForFunction(()=>active&&driveProbe.rms()>.003);
    }
    await offline.close();
    assert.deepEqual(errors,[]);
    console.log(browserName,'audio modes:',[...audioModes].join(', '),'| '+(persistent?'persistent profile restart':'fresh browser with restored storage')+', cached audio and '+(baseline?'service-worker upgrade':'offline resume')+' passed');
  }finally{
    await context.close();
    await browser.close();
    if(profileDirectory)fs.rmSync(profileDirectory,{recursive:true,force:true,maxRetries:5});
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
