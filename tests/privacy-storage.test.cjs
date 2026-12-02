const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../qabas-privacy-data.js'),'utf8');
const reset='qabas-privacy-reset-v1';
const attempts='qabas-learning-attempts-v1';
const recovery=['qabas-transfer-undo-v1','qabas-transfer-journal-v1'];
const privateKeys=[
  'qabas-pdf-student-v1',
  'qabas-next-v1-evidence','qabas-next-v1-reviews','qabas-next-v1-lab-log','qabas-next-v1-lesson-resume',
  'qabas-next-v1-last-subject','qabas-next-v1-science8-last-forms','qabas-next-v1-math8-form-test',
  'qabas-next-v1-draft-timss4math-simulation-0-short','qabas-learning-last-form-v1-timss4math',
  'pearls-v1:["a","b"]:run-v14-audit1','bahrain-drive-v1:["a","b"]',
  'qabas-transfer-active-profile-drive','qabas-transfer-game-used-v1-drive','qabas-transfer-game-v1-drive'
];
const independent=[
  'qabas-next-v1-classes','qabas.classroom.assessment.v1','qabas-next-v1-institution',
  'qabas-next-v1-thresholds','qabas-next-v1-daily-config','qabas-next-v1-access','qabas-appearance','another-site-setting'
];

function browser() {
  const entries=new Map([attempts,...recovery,...privateKeys,...independent].map(key=>[key,'[]']));
  const listeners=[];
  const storage={
    get length(){return entries.size;},
    key:index=>[...entries.keys()][index]??null,
    getItem:key=>entries.get(key)??null,
    setItem:(key,value)=>entries.set(key,value),
    removeItem:key=>entries.delete(key)
  };
  function open() {
    const events=[];
    const locks=[];
    const api=vm.runInNewContext(source+'\nQabasPrivacyData;',{
      localStorage:storage,navigator:{locks:{request:(name,work)=>{locks.push(name);return Promise.resolve().then(work);}}},
      addEventListener:(name,handler)=>listeners.push(handler)
    });
    api.onReset(scope=>events.push(scope));
    return {api,events,locks};
  }
  return {entries,storage,open,deliver:()=>Promise.all(listeners.map(handler=>handler({key:reset,storageArea:storage})))};
}

test('attempt deletion removes stored results and recovery records only',async()=>{
  const env=browser();
  const tab=env.open(), other=env.open();
  assert.equal(await tab.api.clear('attempts'),3);
  assert.deepEqual(tab.locks,['qabas-progress-transfer']);
  for(const key of [attempts,...recovery]) assert.equal(env.entries.has(key),false,key);
  for(const key of [...privateKeys,...independent]) assert.equal(env.entries.has(key),true,key);
  assert.equal(other.api.canWrite(attempts),false);
  assert.equal(other.api.canWrite(privateKeys[0]),true);
  await env.deliver();
  assert.deepEqual(other.events,['attempts']);
});

test('full deletion erases personal records and blocks stale writes until reset',async()=>{
  const env=browser();
  const tab=env.open(), other=env.open();
  const before=other.api.stamp();
  assert.equal(await tab.api.clear('all'),privateKeys.length+recovery.length+1);
  assert.notEqual(other.api.stamp(),before);
  for(const key of [attempts,...privateKeys,...recovery]) {
    assert.equal(env.entries.has(key),false,key);
    assert.equal(other.api.canWrite(key),false,key);
  }
  for(const key of independent) {
    assert.equal(env.entries.has(key),true,key);
    assert.equal(other.api.canWrite(key),true,key);
  }
  await env.deliver();
  assert.deepEqual(other.events,['all']);
  assert.equal(other.api.canWrite(attempts),true);
});
