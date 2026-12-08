const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

function load(hostname,search,fixture) {
  const sandbox={location:{hostname,search},URLSearchParams};
  for (const name of ['qabas-learn-master-lessons.js','qabas-learn-master.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),sandbox,{filename:name});
  }
  if (fixture) sandbox.QabasLearnMasterLessons={'timss4math|test':fixture};
  return sandbox;
}
test('the published lesson registry excludes draft material',()=>{
  const {QabasLearnMasterLessons}=load('qabas-bh.github.io','');
  assert.ok(Object.values(QabasLearnMasterLessons).every(lesson=>lesson.status==='approved'));
});
test('shows unfinished content only in the opt-in local review',()=>{
  const fixture={status:'textbook-reviewed'};
  for (const [host,search] of [['qabas-bh.github.io','?review=learn-master'],['localhost',''],['example.test','']]) {
    assert.equal(load(host,search,fixture).QabasLearnMaster.lesson('timss4math','test'),undefined);
  }
  const {QabasLearnMaster}=load('127.0.0.1','?review=learn-master',fixture);
  assert.equal(QabasLearnMaster.lesson('timss4math','test'),fixture);
  assert.equal(QabasLearnMaster.lesson('timss4science','test'),undefined);
});
test('requires page references from both school resources for an approved lesson',()=>{
  const fixture={status:'approved',references:{student:{pages:'١'},teacher:{reviewed:false}}};
  const {QabasLearnMaster}=load('qabas-bh.github.io','',fixture);
  assert.equal(QabasLearnMaster.lesson('timss4math','test'),undefined);
  fixture.references.teacher.reviewed=true;
  assert.equal(QabasLearnMaster.lesson('timss4math','test'),undefined);
  fixture.references.teacher.pages='٢';
  assert.equal(QabasLearnMaster.lesson('timss4math','test'),fixture);
});
