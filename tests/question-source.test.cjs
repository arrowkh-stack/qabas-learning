const assert=require('node:assert/strict');
const test=require('node:test');
require('../qabas-question-source.js');
require('../qabas-educational-sources.js');

const source=globalThis.QabasQuestionSources;
const publication={verified:true,itemId:'M041010',year:2011,
  relationship:'published',url:'https://timss.bc.edu/timss2011/international-released-items.html'};

test('requires a documented TIMSS publication and excludes repurposed material',()=>{
  const original={sourceType:'official',timssPublication:publication};
  assert.equal(source.classify(original),'original');
  assert.equal(source.classify({sourceType:'official',sourceLabel:'مذكرة تدريب المدارس'}),'review');
  assert.equal(source.classify({...original,sourceType:'adapted'}),'practice');
  const adapted={...original,timssPublication:{...publication,relationship:'adapted',adaptationNote:'تغيّر الرسم'}};
  assert.equal(source.classify(adapted),'practice');
  assert.equal(source.verifiedPublication(adapted),null);
  assert.equal(source.matches(adapted,'official'),true);
  assert.equal(source.matches(adapted,'original'),false);
  assert.equal(source.classify({...original,questionOrigin:'قَبَس، سؤال تدريبي مستلهم من مرجع دولي'}),'practice');
  for(const overrides of [{verified:false},{itemId:''},{year:null},{url:'https://example.test/item'},{relationship:'translation'}]){
    assert.equal(source.classify({...original,timssPublication:{...publication,...overrides}}),'review');
  }
  assert.equal(source.classify({...original,questionOrigin:'قَبَس، ترجمة',timssPublication:{...publication,
    relationship:'translation',translationReference:'ترجمة مطابقة مرتبطة بالبند المنشور'}}),'original');
  assert.equal(source.matches({sourceType:'official'},'original'),false);
  assert.equal(source.matches({sourceType:'official'},''),true);
});

test('labels existing questions from approved files independently of TIMSS publication',()=>{
  for(const id of ['timss4math-source-memo1-2','timss4science-source-g4s-paper-01-02','timss8science-source-paper-2-1']) {
    const question={id,sourceType:'official'};
    assert.equal(source.matches(question,'original'),true);
    assert.equal(source.verifiedPublication(question),null);
    assert.match(source.badge(question),/سؤال أصلي/);
  }
  assert.equal(source.matches({id:'toString',sourceType:'official'},'original'),false);
});

test('puts members of the four math practice files in the practice filter',()=>{
  for(const id of ['timss4math-source-ch1-2','timss8math-source-g8-digital-003-02']) {
    const question={id,sourceType:'official'};
    assert.equal(source.matches(question,'practice'),true);
    assert.equal(source.matches(question,'original'),false);
    assert.match(source.badge(question),/سؤال تدريبي/);
  }
});

test('keeps verified educational sources independent of international publication',()=>{
  for(const id of [
    'timss4science-source-g4s-paper-01-02','timss8science-source-paper-2-3'
  ]) {
    const question={id,sourceType:'training'};
    assert(source.matches(question,'original'));
    assert.equal(source.verifiedPublication(question),null);
    assert.match(source.badge(question),/سؤال أصلي/);
  }
  const trace={id:'timss4math-source-ch1-3',sourceType:'training'};
  assert.equal(source.educationalReferences(trace)[0].relationship,'reference');
  assert.equal(source.classify(trace),'practice');
  assert.equal(source.verifiedEducationalSource(trace),null);
  assert.equal(source.verifiedPublication(trace),null);
  assert.match(source.badge(trace),/سؤال تدريبي/);
  assert.equal(source.classify({id:'unknown',sourceType:'official'}),'review');
  const verified=globalThis.QabasEducationalSources.science8Supplement;
  assert.equal(new Set(verified.map(item=>item.id)).size,verified.length);
  for(const item of verified){
    assert.equal(source.verifiedEducationalSource(item).sourceGrade,7);
    assert.equal(source.verifiedPublication(item),null);
    assert(item.options[item.answer]);
  }
  assert(!verified.some(item=>item.id==='timss8science-g7-15-5'));
});

test('accepts references within the approved files and excludes answer links and out-of-range pages',()=>{
  const inventory=require('../docs/question-source-audit/SOURCE_FILES_INVENTORY.json');
  const registry=globalThis.QabasEducationalSources;
  assert.deepEqual(registry.approvedFilePageCounts,Object.fromEntries(inventory.files.map(file=>[file.id,file.pageCount])));
  const id='fixture-approved-file';
  for(const [fileId,upperPage] of Object.entries(registry.approvedFilePageCounts)){
    const valid={fileId,file:'fixture.pdf',page:upperPage,number:1,relationship:'reference',verified:false};
    registry.byQuestionId[id]=[valid];
    const fromPracticeFile=['timss4math-01','timss4math-04','timss8math-01','timss8math-02'].includes(fileId);
    assert.equal(source.classify({id}),fromPracticeFile?'practice':'original');
    if(fromPracticeFile){
      assert.equal(source.classify({id,timssPublication:publication}),'practice');
      assert.equal(source.verifiedPublication({id,timssPublication:publication}),publication);
    }
    for(const change of [{page:upperPage+1},{fileId:'outside'},{relationship:'answer-reference'}]){
      registry.byQuestionId[id]=[{...valid,...change}];
      assert.equal(source.classify({id}),'review');
    }
  }
  delete registry.byQuestionId[id];
});

test('keeps verified references private and leaves unresolved records without a badge',()=>{
  const school={id:'timss4math-source-memo1-2',sourceType:'official',number:2,sourceYear:2020};
  assert.equal(source.metadata(school).page,2);
  assert.match(source.metadata(school).file,/\.pdf$/);
  assert.doesNotMatch(source.badge(school),/\.pdf|مذكرة|<small|2020/);
  const legacy={id:'0-0',source:'بنك قَبَس السابق'};
  assert.equal(source.classify(legacy),'review');
  assert.equal(source.metadata(legacy).classification,null);
  assert.equal(source.badge(legacy),'');
  assert.equal(source.questionLabel(legacy),'');
  assert.equal(source.matches(legacy,'practice'),false);
  assert.equal(source.matches(legacy,'original'),false);
  assert.equal(source.matches(legacy,''),true);
  const field=source.field('source','official');
  assert.equal((field.match(/<option /g)||[]).length,3);
  assert.match(field,/مصدر السؤال/);
  assert.match(field,/<option value="original" selected>الأسئلة الأصلية/);
  assert.doesNotMatch(field,/قيد المراجعة|اختيار محفوظ/);
});

test('material changes override the approved source but preserve its citations',()=>{
  const changed={id:'timss8science-source-guide-64-8',sourceType:'official'};
  assert.equal(source.classify(changed),'practice');
  assert.match(source.metadata(changed).adaptation,/السكريات/);
  assert.equal(source.metadata(changed).page,64);
  assert.match(source.badge(changed),/سؤال تدريبي/);
  assert.doesNotMatch(source.badge(changed),/64|٦٤|مذكرة|PDF/);
  const sourceBacked={id:'timss4science-source-g4s-paper-01-08',
    timssPublication:{...publication,relationship:'adapted',adaptationNote:'تغيّر الرسم'}};
  assert.equal(source.classify(sourceBacked),'practice');
  assert.equal(source.metadata(sourceBacked).internationalItem,publication.itemId);
});

test('uses recorded authorship instead of guessing from a legacy identifier',()=>{
  const question={id:'0-0',source:'بنك قَبَس السابق'};
  assert.equal(source.classify(question),'review');
  const archived={...question,authorshipEvidence:'qabas-practice-forms'};
  assert.equal(source.classify(archived),'practice');
  assert.equal(source.metadata(archived).verification,'archived-authorship');
  assert.equal(source.classify({...archived,timssPublication:publication}),'original');
  const math4={id:'0-2',grade:4,subject:'رياضيات',source:['question-bank.js / learning.js',null,'0-2']};
  assert.equal(source.classify(math4),'practice');
  assert.equal(source.classify({...math4,grade:8}),'review');
  assert.equal(source.classify({...math4,id:'0-3'}),'review');
});
