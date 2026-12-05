const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const context={};
vm.runInNewContext(fs.readFileSync(path.join(root,'assessment-official-sources.js'),'utf8'),context);
const banks=context.qabasLocalAssessmentSources;
const audit=JSON.parse(fs.readFileSync(path.join(root,'docs/timss-cognitive-review-draft.json'),'utf8'));
const labels={knowing:'المعرفة',applying:'التطبيق',reasoning:'الاستدلال'};
test('every imported source record has consistent cognition and a unique matching review record',()=>{
 const indexed=new Map(audit.items.map(item=>[item.id,item]));
 assert.equal(indexed.size,audit.items.length);
 const seen=new Set();
 for(const [bank,rows] of Object.entries(banks)){
  for(const q of rows){
   assert.ok(!seen.has(q.id),q.id); seen.add(q.id);
   assert.ok(Object.hasOwn(labels,q.cognitiveDomain),q.id);
   assert.equal(q.cognitive,labels[q.cognitiveDomain],q.id);
   assert.equal(indexed.get(q.id)?.bank,bank,q.id);
   assert.equal(indexed.get(q.id)?.cognitiveDomain,q.cognitiveDomain,q.id);
   assert.ok(q.cognitiveReview?.reason,q.id);
   if(q.cognitiveReview.method==='published-original-domain'){
    assert.ok(indexed.get(q.id)?.officialDomainReference,q.id);
    assert.equal(q.cognitiveReview.originalItemId,q.timssPublication?.itemId,q.id);
   }
  }
 }
 assert.equal(seen.size,indexed.size);
 assert.equal(seen.size,audit.coverage.sourceRecords);
 assert.equal(audit.coverage.unclassified,0);
});
test('imported eighth-grade activity preserves canonical cognition without changing existing difficulty',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.ok(html.includes('cognitive:row.cognitive || cognitiveOrder[activity.cognitive],level:levelNames[activity.cognitive]'));
});
