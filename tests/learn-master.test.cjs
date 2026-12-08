const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

function load() {
  const sandbox={};
  for (const name of ['qabas-learn-master-lessons.js','qabas-learn-master.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),sandbox,{filename:name});
  }
  return sandbox;
}
test('all published summaries match a curriculum lesson, a verified source and a standalone PDF',()=>{
  const {QabasLearnMaster,QabasLearnMasterLessons}=load();
  const {lessons}=require('../docs/curriculum-icon-audit.json');
  assert.deepEqual(Object.keys(QabasLearnMasterLessons).sort(),
    lessons.map(({path,lesson})=>path+'|'+lesson).sort());
  for(const [key,meta] of Object.entries(QabasLearnMasterLessons)) {
    const [course,skill]=key.split('|');
    const book=lessons.find(row=>row.path===course&&row.lesson===skill);
    const lesson=require('../lesson-summaries/'+course+'/'+skill+'.json');
    assert.equal(meta.title,book.lessonTitle);
    assert.equal(meta.term,book.term);
    assert.equal(meta.chapter,book.chapter);
    assert.equal(lesson.title,meta.title);
    assert.equal(QabasLearnMaster.verified(lesson,course,skill),true);
    assert.deepEqual(lesson.practice.map(q=>q.domain),['المعرفة','التطبيق','الاستدلال']);
    assert.equal(new Set(lesson.practice.map(q=>q.id)).size,lesson.practice.length);
    assert.ok(lesson.practice.every(q=>q.type==='choice'
      ?Number.isInteger(q.answer)&&q.options.length===4&&q.feedback[q.answer]?.startsWith('صحيح')
      :Number.isFinite(q.answer)&&q.success.length>0));
    const pdf=fs.readFileSync(path.resolve(__dirname,'../lesson-summaries',course,skill+'.pdf'));
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
  }
});
test('refuses unverified, cross-linked and unpublished lessons',()=>{
  const {QabasLearnMaster}=load();
  const data={status:'approved',path:'timss4math',skill:'4-7',references:{student:{pages:'١٢٢',reviewed:true}}};
  assert.equal(QabasLearnMaster.verified(data,'timss4math','4-7'),true);
  assert.equal(QabasLearnMaster.verified(data,'timss4science','4-7'),false);
  assert.equal(QabasLearnMaster.verified({...data,status:'draft'},'timss4math','4-7'),false);
  assert.equal(QabasLearnMaster.verified({...data,references:{student:{pages:'١٢٢'}}},'timss4math','4-7'),false);
  assert.equal(QabasLearnMaster.lesson('timss4science','7-90'),undefined);
});
