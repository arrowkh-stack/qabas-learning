const test=require('node:test');
const assert=require('node:assert/strict');
const {profile,attrs,graph}=require('../qabas-media-layout.js');
test('derives size from role, not original resolution',()=>{
  const small=profile('source',{answerDependency:false,width:2000,height:1600});
  const large=profile('source',{requiresPreciseReading:true,width:300,height:120});
  assert.equal(small.role,'decorative');
  assert.equal(large.role,'analytical');
  assert.ok(small.printMm<large.printMm);
  assert.ok(!small.zoom && large.zoom);
});
test('uses reviewed purpose and preserves image source or scale',()=>{
  assert.equal(profile('source',{id:'timss4math-source-memo2-shapes-8',visualLayout:'compact'}).printMm,43);
  assert.equal(profile('source',{id:'timss4math-source-memo1-data-17'}).role,'analytical');
  assert.equal(profile('source',{id:'timss4math-source-memo2-spatial-16'}).role,'choices');
  assert.equal(profile('source',{}).role,'unreviewed');
  assert.equal(graph('original',17),17);
  assert.equal(profile('source',{preserveScale:true,manualOverride:{scaleWidthMm:62}}).physicalScale,62);
});
test('reserves drawing space and rejects unbounded overrides',()=>{
  const model=profile('source',{requiresDrawing:true,allowZoom:true,manualOverride:{screenPercent:900}});
  assert.equal(model.role,'workspace');
  assert.equal(model.screenPercent,100);
  assert.equal(model.zoom,false);
  assert.match(attrs(model),/--media-max-height:none/);
});
