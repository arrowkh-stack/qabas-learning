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
test('expanded whole numbers follow descending place order and omit zero terms',()=>{
  const sandbox={};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../qabas-question-view.js'),'utf8'),sandbox);
  const view=sandbox.QabasQuestionView;
  const plain=text=>text.replace(/\p{Bidi_Control}/gu,'');
  assert.equal(plain(view.expandedNumberText('٤٠٧٢٦٣')),'٤٠٠٠٠٠ + ٧٠٠٠ + ٢٠٠ + ٦٠ + ٣');
  assert.equal(plain(view.expandedNumberText('۳۰۴۲۱۰۶')),'٣٠٠٠٠٠٠ + ٤٠٠٠٠ + ٢٠٠٠ + ١٠٠ + ٦');
  assert.equal(plain(view.expandedNumberText('7004020')),'٧٠٠٠٠٠٠ + ٤٠٠٠ + ٢٠');
  assert.equal(plain(view.expandedNumberText('100002')),'١٠٠٠٠٠ + ٢');
  assert.equal(plain(view.expandedNumberText('000')),'٠');
  assert.equal(view.expandedNumberText('١٫٢٣'),'');
  assert.match(view.expandedPlaceValue('407263'),/dir="ltr"/);
  const prompt='أكمل. ٢٠٠٠ + □ + ٣٠ + ٩ = ٢٧٣٩';
  const expanded=view.embeddedText(prompt,{mathNotation:'expanded-place-value'});
  assert.match(expanded,/qview-expanded-math" dir="ltr"/);
  assert.equal(expanded.match(/aria-label="خانة إجابة فارغة"/g).length,1);
  assert.doesNotMatch(view.embeddedText('أكمل. ٢٠٠٠ − □ = ٩'),/qview-expanded-math/);
  for(const id of ['1-1','1-2']){
    const lesson=require('../lesson-summaries/timss4math/'+id+'.json');
    const method=lesson.examples[0].methods[0];
    assert.equal(method.diagram.type,'place');
    assert(method.steps.some(step=>step.expandedPlaceValue&&!step.equation));
    assert.equal(Array.from(view.placeValueTerms(method.diagram.number)).join(' + '),
      plain(view.expandedNumberText(method.diagram.number)));
  }
});
