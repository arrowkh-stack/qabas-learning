const assert=require('node:assert/strict');
const test=require('node:test');
require('../games/drive-session.js');
const {restore,maxSpeed}=globalThis.QabasDriveSession;
const stages=[{qs:[{itemId:'one',a:'أ',opts:['ب','ج']},{itemId:'two',a:'٣'}]}];
const [first,second]=stages[0].qs.map((q,k)=>({...q,j:0,k}));
const run=()=>({schema:2,scope:'timss4math-drive',selection:[0],queue:[first,second],log:[],attempts:[],
  i:0,energy:3,started:Date.now(),phase:'question',playedMs:12500,fallQuestion:true});

test('restores the current question, answer draft, road and retained option order in the same scope',()=>{
  const saved={...run(),distance:54.5,speed:maxSpeed,lane:-.52,finish:455,inv:.24,choice:'ج',input:'',
    objects:[{type:'gem',x:0,z:25,taken:true},{type:'cone',x:.6,z:105,taken:false}],
    queue:[{...first,a:'invalid',hintsUsed:2,choiceOrder:['ج','أ','ب']},second]};
  const actual=restore(saved,stages,'timss4math-drive');
  assert.equal(actual.queue[0].a,'أ');
  assert.deepEqual(actual.queue[0].choiceOrder,['ج','أ','ب']);
  for(const key of ['choice','distance','speed','lane','finish','inv','playedMs','fallQuestion','objects'])
    assert.deepEqual(actual[key],saved[key]);
  assert.equal(actual.queue[0].hintsUsed,2);
  assert.equal(restore(saved,stages,'science-timss4science-1-drive'),null);
  assert.equal(restore({...saved,queue:[{...first,itemId:'changed'},second]},stages,'timss4math-drive'),null);
});

test('keeps final feedback at zero lives, accepts legacy resume records, and validates log position',()=>{
  const saved=run(),answer={q:first,value:'ب',ok:false,hints:1};
  const feedback={...saved,phase:'feedback',energy:0,log:[answer],attempts:[answer]};
  const resumed=restore(feedback,stages,saved.scope);
  assert.equal(resumed.i,0);
  assert.equal(resumed.energy,0);
  assert.equal(resumed.log.length,1);
  assert.equal(resumed.phase,'feedback');
  assert.equal(restore({...feedback,phase:'drive'},stages,saved.scope),null);
  assert.equal(restore({...feedback,i:1},stages,saved.scope),null);
  const legacy={...saved,schema:undefined,scope:undefined,pendingQuestion:true};
  assert.equal(restore(legacy,stages,saved.scope).phase,'question');
  assert.equal(restore({...legacy,pendingQuestion:false},stages,saved.scope).phase,'drive');
  const remedy=restore({...saved,remedial:true,energy:0,baseQueue:[first,second],queue:[second],input:'٢٣'},stages,saved.scope);
  assert.equal(remedy.remedial,true);
  assert.equal(remedy.energy,0);
  assert.equal(remedy.input,'٢٣');
});
