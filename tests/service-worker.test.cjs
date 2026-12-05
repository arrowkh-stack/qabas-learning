const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');

test('installed apps precache each resolved URL exactly once and include both game engines',async()=>{
  const scope='https://example.test/qabas-learning/';
  const handlers={};
  let stored;
  const self={registration:{scope},addEventListener(name,callback){handlers[name]=callback;}};
  const caches={open:async()=>({
    async addAll(requests) {
      stored=requests.map(request=>request.url);
      assert.equal(new Set(stored).size,stored.length,'Cache.addAll rejects duplicate requests');
    }
  })};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8'),{self,caches,URL,Request});
  await new Promise((resolve,reject)=>handlers.install({waitUntil(promise){promise.then(resolve,reject);}}));
  for(const entry of ['games/bahrain-knowledge-drive.html','games/number-treasures.html',
    'games/play-runtime.js','games/play-runtime.css','qabas-science-games.js?v=play-repair','games/science.css?v=play-repair']){
    assert(stored.includes(new URL(entry,scope).href),entry);
  }
});
