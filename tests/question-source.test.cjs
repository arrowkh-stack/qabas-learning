const assert=require('node:assert/strict');
const test=require('node:test');
require('../qabas-question-source.js');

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
