const test=require('node:test');
const assert=require('node:assert/strict');
require('../qabas-learning-feedback.js');
const {glossary,guidance,explanation,result}=globalThis.QabasLearningFeedback;
const alignment=require('../docs/labs/curriculum-alignment.json').labs;

test('keeps the solution out of all hints and independent results',()=>{
  const q={grade:4,cognitiveDomain:'reasoning',explanation:'الحل الكامل ٧٥',hint:'اختر ٧٥'};
  for(let step=0;step<4;step++){
    assert.doesNotMatch(guidance(q,{step}),/٧٥|الحل الكامل/);
    assert.doesNotMatch(result(q,{retry:true,step,answer:'٧٥'}),/٧٥|الحل الكامل/);
    assert.equal(result(q,{independent:true,retry:true,step,answer:'٧٥'}),'');
  }
  assert.match(result(q,{status:'correct'}),/أحسنت.*٧٥/);
  assert.doesNotMatch(result(q,{status:'empty'}),/٧٥/);
  assert.notEqual(guidance(q),guidance({...q,grade:8}));
});

test('targets the selected option using its stable ID or text after shuffling',()=>{
  const q={options:['ب','ج','أ'],optionIds:['b','c','a'],explanation:'التفسير العام.',
    misconception:'افتراض غير مؤكد.',
    incorrectAnswerFeedback:{b:'يوضّح خطأ الخيار ب.','ج':'يوضّح خطأ الخيار ج.'}};
  assert.match(explanation(q,0,'wrong'),/الخيار ب/);
  assert.match(explanation(q,1,'wrong'),/الخيار ج/);
  assert.match(explanation(q,'ج','wrong'),/الخيار ج/);
  assert.equal(explanation(q,2,'wrong'),q.explanation);
  assert.equal(explanation(q,0,'correct'),q.explanation);
  assert.doesNotMatch(result(q,{status:'empty',selected:0}),/الخيار ب/);
});

test('ties every glossary entry to the recorded grade, lesson, book and teaching-guide pages',()=>{
  for(const item of glossary) {
    const row=alignment.find(row=>row.id===item.alignment);
    assert.deepEqual([item.grade,item.subject,item.semester,item.lesson],[row.grade,row.subject,row.term,row.textbookLesson]);
    assert.deepEqual(item.studentPages,row.references.student.pages.map(page=>page.label));
    assert.deepEqual(item.teacherPages,row.references.teacher.pages.map(page=>page.label));
  }
  assert.equal(new Set(glossary.map(row=>row.grade+'/'+row.subject+'/'+row.semester)).size,8);
});
