const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.QABAS_PLAYWRIGHT||'playwright');

const root=path.resolve(__dirname,'..'),scope='/qabas-learning/';
const priorRevision='1da7422511fd787612c3e45bd6abcb7edbfd2a6a';
const worker=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
const priorWorker=process.env.QABAS_PRIOR_WORKER
  ?fs.readFileSync(process.env.QABAS_PRIOR_WORKER,'utf8')
  :execFileSync('git',['show',priorRevision+':service-worker.js'],{cwd:root,encoding:'utf8'});
const priorFiles=new Map(['index.html','qabas-report.js','qabas-school-guide.js'].map(file=>
  [file,execFileSync('git',['show',priorRevision+':'+file],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024})]));
const markers=['V9','V10','NEXT'];
let revision=0;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.webmanifest':'application/manifest+json','.json':'application/json','.pdf':'application/pdf',
  '.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const {pathname}=new URL(req.url,'http://localhost');
  if(!pathname.startsWith(scope))return res.writeHead(404).end();
  const name=decodeURIComponent(pathname.slice(scope.length))||'index.html';
  const file=path.resolve(root,name);
  if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
    return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  if(name==='service-worker.js')return res.end([priorWorker,worker,worker.replace(/^const version='[^']+'/m,"const version='qabas-next-fixture'")][revision]);
  if(name==='index.html'||name==='games/bahrain-knowledge-drive.html'){
    const html=(revision===0&&priorFiles.get(name))||fs.readFileSync(file,'utf8');
    return res.end(html.replace('<title>','<meta name="qabas-release-fixture" content="'+markers[revision]+'"><title>'));
  }
  if(revision===0&&priorFiles.has(name))return res.end(priorFiles.get(name));
  if(name==='qabas-family.js')
    return res.end(fs.readFileSync(file,'utf8')+'\n/* fixture '+markers[revision]+' */');
  fs.createReadStream(file).pipe(res);
});

async function run(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+scope;
  const browser=await chromium.launch({executablePath:process.env.QABAS_CHROME||undefined});
  try{
    const context=await browser.newContext();
    await context.addInitScript(()=>localStorage.setItem('qabas-roles-v1','{"role":"student"}'));
    const page=await context.newPage();
    await page.goto(base);
    await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:90000});
    const release=()=>page.locator('meta[name="qabas-release-fixture"]').getAttribute('content');
    const saved=JSON.stringify([{id:'timss4math',mode:'simulation',date:Date.UTC(2026,11,5),score:2,total:6,missed:[]}]);
    const progressKey='qabas-learning-attempts-v1';
    const lesson='lesson-summaries/timss4math/3-1.json?v=2026-12-10-lesson-concepts';
    const pdf='lesson-summaries/timss4math/3-1.pdf?v=2026-12-08-arabic-labels';
    const legacy='lesson-summaries/timss4math/3-1.json?v=older-fixture';
    await page.evaluate(async({progressKey,saved,lesson,pdf,legacy})=>{
      localStorage.setItem(progressKey,saved);
      for(const url of [lesson,pdf])if(!(await fetch(url)).ok)throw Error(url);
      const old=(await caches.keys()).find(key=>key.includes('qabas-field-v9'));
      await (await caches.open(old)).put(legacy,new Response('stale'));
      await (await caches.open('unrelated-fixture')).put('./offline.html',new Response('unrelated'));
    },{progressKey,saved,lesson,pdf,legacy});
    assert.equal(await release(),'V9');
    const update=async()=>{
      await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
      await page.locator('#qbUpdate button').waitFor({timeout:90000});
    };
    const activate=async marker=>{
      await page.locator('#qbUpdate button').click();
      await page.waitForFunction(expected=>document.querySelector('meta[name=qabas-release-fixture]')?.content===expected,marker);
    };
    revision=1;
    await update();
    await activate('V10');
    const snapshot=()=>page.evaluate(async({progressKey,lesson,pdf,legacy})=>{
      const get=async(key)=>{const response=await caches.match(key);return response?response.status:null;};
      return {saved:localStorage.getItem(progressKey),caches:await caches.keys(),lesson:await get(lesson),pdf:await get(pdf),legacy:await get(legacy)};
    },{progressKey,lesson,pdf,legacy});
    const result=await snapshot();
    assert.equal(result.saved,saved);
    assert.equal(result.lesson,200);
    assert.equal(result.pdf,200);
    assert.equal(result.legacy,null);
    assert(result.caches.includes('unrelated-fixture'));
    assert(!result.caches.some(key=>key.includes('qabas-field-v9')));
    await context.setOffline(true);
    await page.goto(base+'?source=app#progress');
    assert.equal(await release(),'V10');
    const offline=await page.evaluate(async([lesson,pdf])=>{
      const first=await fetch(lesson),second=await fetch(pdf);
      return [first.ok,await second.blob().then(blob=>blob.slice(0,5).text())];
    },[lesson,pdf]);
    assert.deepEqual(offline,[true,'%PDF-']);
    await page.goto(base+'games/bahrain-knowledge-drive.html?science=timss8science&term=2');
    assert.equal(await release(),'V10');
    await context.setOffline(false);
    await page.goto(base);
    revision=2;
    await update();
    const tab=await context.newPage();
    await tab.goto(base+'index.html?source=app#progress');
    assert.equal(await tab.locator('meta[name="qabas-release-fixture"]').getAttribute('content'),'V10');
    const script=await tab.evaluate(async()=>fetch('qabas-family.js?v=quality-v8').then(r=>r.text()));
    assert(script.endsWith('/* fixture V10 */'));
    await tab.close();
    await activate('NEXT');
    assert.equal((await snapshot()).saved,saved);
    console.log('V9 → V10 keeps progress and saved lesson JSON/PDF. Waiting update keeps documents and scripts together.');
    await context.close();
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
