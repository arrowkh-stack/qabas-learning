const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');

test('installed apps precache each resolved URL exactly once and include both game engines',async()=>{
  const scope='https://example.test/qabas-learning/';
  const handlers={};
  const stored=new Set();
  const downloaded=new Set();
  const self={registration:{scope},addEventListener(name,callback){handlers[name]=callback;}};
  const caches={open:async()=>({
    async put(request,response) {
      assert(!stored.has(request.url),'Each cache URL is written once');
      assert(response.ok);
      stored.add(request.url);
    }
  })};
  const fetch=async request=>{
    assert.equal(request.cache,'reload');
    assert(!downloaded.has(request.url));
    downloaded.add(request.url);
    return new Response('asset');
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8'),{self,caches,URL,Request,fetch});
  await new Promise((resolve,reject)=>handlers.install({waitUntil(promise){promise.then(resolve,reject);}}));
  assert(downloaded.size<stored.size,'Static version aliases must share a network request');
  assert(stored.has(new URL('qabas-navigation.js?v=quality-v5',scope).href));
  assert(stored.has(new URL('qabas-class-report-ui.js?v=quality-v5',scope).href));
  for(const entry of ['games/bahrain-knowledge-drive.html','games/number-treasures.html',
    'games/play-runtime.js','games/play-runtime.css','qabas-science-games.js?v=play-repair','games/science.css?v=play-repair']){
    assert(stored.has(new URL(entry,scope).href),entry);
  }
});
