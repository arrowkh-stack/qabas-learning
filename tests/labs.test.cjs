const assert=require('node:assert/strict');
const test=require('node:test');
const registry=require('../docs/labs/lab-registry.json');
const coverage=require('../docs/labs/coverage.json');
const curriculum=require('../docs/labs/curriculum-alignment.json');
const decisions=require('../docs/labs/educational-value-review.json');

test('review registry reconciles the four lesson indexes without implying institutional approval',async()=>{
  const {catalog}=await import('../labs/catalog.mjs');
  require('../labs/identity.js');
  const actual=Object.groupBy(coverage,row=>row.path);
  assert.deepEqual(Object.values(actual).map(rows=>rows.length),[99,20,83,20]);
  assert.equal(new Set(coverage.map(row=>row.path+'|'+row.lesson)).size,222);
  for(const spec of catalog){
    const identity=globalThis.QabasLabIdentity[spec.id];
    assert.deepEqual(identity,{path:spec.path,lesson:spec.lesson,title:spec.title});
    const row=coverage.find(row=>row.path===spec.path&&row.lesson===spec.lesson);
    assert.equal(row.lab,spec.id);
    assert.equal(row.term,spec.term);
    assert.equal(row.chapterTitle,spec.chapter);
    assert.equal(registry.find(row=>row.id===spec.id).status,'READY_FOR_REVIEW');
  }
  assert.equal(Object.values(actual).flat().filter(row=>row.status==='READY_FOR_REVIEW').length,catalog.length);
  assert.equal(catalog.length,222);
  assert.equal(new Set(catalog.map(lab=>lab.id)).size,222);
  assert.equal(registry.length,222);
  const {automaticObservations}=await import('../labs/review.mjs');
  const icons=require('../qabas-curriculum-icons.js');
  const ids=new Set(decisions.labs.map(lab=>lab.id));
  assert.equal(ids.size,catalog.length+2);
  assert(catalog.every(lab=>ids.has(lab.id)));
  assert(decisions.labs.filter(lab=>lab.mergeInto).every(lab=>ids.has(lab.mergeInto)));
  assert.equal(automaticObservations.size,catalog.length-3);
  assert.deepEqual(catalog.filter(lab=>!automaticObservations.has(lab.id)).map(lab=>lab.id).sort(),['probability-bag','water','wave']);
  assert.equal(icons.experiment('timss4math','3-4','dot-plot'),'dot-data');
  assert.equal(icons.experiment('timss8math','8-2','two-step-balance'),'balance-scale');
  assert(coverage.every(row=>row.lab&&row.implementation.scientific==='verified_scope'));
  assert(registry.every(row=>row.bookPagesVerified&&!row.humanApproved));
  assert(!coverage.some(row=>row.status==='APPROVED'));
});

test('mathematical and scientific readings match documented independent cases',async()=>{
  const {evaluate}=await import('../labs/models.mjs');
  assert.equal(evaluate('place',[7,5]).value,700000);
  assert.equal(evaluate('place',[0,2]).value,0);
  assert.equal(evaluate('hundredths',[0]).decimal,0);
  assert.equal(evaluate('hundredths',[25]).decimal,0.25);
  assert.equal(evaluate('hundredths',[100]).decimal,1);
  assert.deepEqual([1,2,3,4,5,6,7].map(x=>evaluate('area',[x]).area),[7,12,15,16,15,12,7]);
  assert.equal(evaluate('area',[7]).perimeter,16);
  assert.deepEqual(evaluate('cells',[0,1]).parts,evaluate('cells',[0,2]).parts);
  assert(!evaluate('cells',[1,2]).parts.includes('جدار خلوي'));
  assert.equal(evaluate('planets',[1]).name,'عطارد');
  assert.equal(evaluate('planets',[3]).distance,149.7);
  assert.equal(evaluate('planets',[8]).name,'نبتون');
  assert.deepEqual([-20,0,20,100,120].map(x=>evaluate('water',[x]).state),
    ['صلب','حدّ الانصهار أو التجمّد','سائل','حدّ الغليان أو التكاثف','غاز']);
  assert.equal(evaluate('digestion',[1]).name,'المريء');
  assert.match(evaluate('digestion',[3]).role,/معظم المغذّيات/);
  assert.equal(evaluate('solution',[4,400]).concentration,10);
  assert.equal(evaluate('solution',[4,200]).concentration,20);
  assert.equal(evaluate('solution',[8,100]).concentration,80);
  assert.deepEqual([1,3,6].map(x=>evaluate('wave',[x]).wavelength),[12,4,2]);
  assert.equal(evaluate('volume',[1,1,1]).volume,1);
  assert.equal(evaluate('volume',[4,3,2]).volume,24);
  assert.equal(evaluate('volume',[5,5,5]).volume,125);
  assert.equal(evaluate('linear',[2,2,1]).y,5);
  assert.equal(evaluate('linear',[-3,0,-3]).y,-3);
  assert.equal(evaluate('linear',[-3,-2,-1]).y,5);
});

test('laboratory models return finite readings for the full discrete input space',async()=>{
  const {catalog}=await import('../labs/catalog.mjs');
  const {controls,evaluate}=await import('../labs/models.mjs');
  const {inferenceDomain}=await import('../labs/inference-domain.mjs');
  const finite=value=>typeof value==='number'?Number.isFinite(value):
    !value||typeof value!=='object'||Object.values(value).every(finite);
  for(const lab of catalog){
    assert(['المعرفة','التطبيق','الاستدلال'].includes(inferenceDomain(lab)),lab.id);
    const spec=controls[lab.id], values=[];
    let calls=0;
    function visit(index){
      if(index===spec.length){
        const result=evaluate(lab.id,values);
        if(!result||!finite(result)) assert.fail(lab.id+' · '+values.join(','));
        calls++;
        return;
      }
      const [,min,max,step]=spec[index];
      for(let value=min;value<=max;value+=step){values[index]=value;visit(index+1);}
    }
    visit(0);
    assert.equal(calls,spec.reduce((count,[,min,max,step])=>count*(Math.floor((max-min)/step)+1),1),lab.id);
  }
});

test('every engine rejects type coercion, out of range and invalid values',async()=>{
  const {controls,evaluate}=await import('../labs/models.mjs');
  function finite(value){
    if(typeof value==='number')return Number.isFinite(value);
    if(value&&typeof value==='object')return Object.values(value).every(finite);
    return true;
  }
  for(const [id,params] of Object.entries(controls)){
    const defaults=params.map(p=>p[4]);
    const legal=[defaults,params.map(p=>p[1]),params.map(p=>p[2])];
    for(const [index,input] of params.entries()){
      for(const end of [input[1],input[2]])legal.push(defaults.map((value,i)=>i===index?end:value));
    }
    for(const scenario of legal){
      const reading=evaluate(id,scenario);
      assert(reading&&finite(reading),`${id} ${scenario.join(',')}`);
    }
    assert.equal(evaluate(id,[]),null,id);
    for(let i=0;i<params.length;i++){
      for(const value of [params[i][1]-1,params[i][2]+1,NaN,Infinity,String(defaults[i]),defaults[i]+0.5]){
        const attempt=defaults.slice();
        attempt[i]=value;
        assert.equal(evaluate(id,attempt),null,id);
      }
    }
  }
  assert.equal(evaluate('solution',[4,0]),null);
  assert.equal(evaluate('solution',[4,150]),null);
  assert.equal(evaluate('wave',[0]),null);
  assert.equal(evaluate('__proto__',[]),null);
});


test('expansion reads documented cases and each lesson has a distinct equivalent check',async()=>{
  const {catalog}=await import('../labs/catalog.mjs');
  const {explanations}=await import('../labs/learn.mjs');
  const {evaluate}=await import('../labs/models.mjs');
  const cases=[
    ['compare-whole',[2,5],'compare','<'],
    ['median-mode',[3],'mode',[3,4]],['dot-plot',[2,4],'atTwo',3],
    ['division-remainder',[17,4],'remaining',1],['rectangle-perimeter',[5,3],'perimeter',16],
    ['cube-measure',[3,2,2],'total',12],['equal-fractions',[2,3],'parts',[{n:2,d:3},{n:6,d:9}]],
    ['tenths-to-hundredths',[3],'parts',[{n:3,d:10},{n:30,d:100}]],
    ['square-root',[8],'area',64],['pythagoras',[6,8],'c',10],['percentage-change',[80,100],'percent',25],
    ['circle-measures',[2],'area',4*Math.PI],['sequence-step',[3,4,5],'value',19],
    ['slope-rise-run',[4,6],'slope',1.5],['direct-variation',[3,4],'y',12],
    ['plant-light',[0,1,1],'possible',false],['plant-light',[1,0,1],'possible',false],['plant-light',[1,1,0],'possible',false],['plant-light',[1,1,1],'possible',true],['food-chain',[2],'index',2],['ph-scale',[7],'type','متعادل'],
    ['pressure-area',[20,4],'pressure',50000],['uniform-motion',[2,4],'distance',8],['constant-acceleration',[2,4],'speed',8],
    ['place-millions',[7,6],'value',7000000],['sort-wholes',[185,100,122],'sorted',[100,122,185]],
    ['round-wholes',[250,2],'rounded',300],['factor-arrays',[24,5],'remaining',4],['powers-of-ten',[34,2],'value',3400],
    ['fractions-of-whole',[3,5],'d',5],['fraction-numberline',[3,5],'markers',[.6]],
    ['compare-fractions',[3,4],'parts',[{n:3,d:5},{n:4,d:5}]],
    ['add-like-fractions',[2,3],'n',5],['subtract-like-fractions',[7,4],'n',3],
    ['decimal-line',[43],'markers',[.43]],['add-decimals',[35,40],'n',75],['subtract-decimals',[75,40],'n',35],
    ['power-tiles',[3,4],'value',81],['scientific-notation',[32,4],'value',32000],
    ['linear-system',[2,8],'cursor',[3,5]],['ecosystem-factors',[1],'living',false],
    ['direction-of-heat',[25,40],'direction','من ب إلى أ'],
    ['whole-add',[248,175],'total',423],['whole-subtract',[352,167],'total',185],
    ['zero-borrow',[5,27],'adjusted',[10,9,4]],['zero-borrow',[5,27],'total',473],
    ['multiply-no-carry',[2,3,3],'total',69],['multiply-carry',[2,7,3],'regroup',2],
    ['partial-products',[23,14],'partials',[200,30,80,12]],['classify-angle',[110],'type','منفرجة'],
    ['classify-triangle',[5,5,6],'type','متساوي الساقين'],['length-scale',[4],'toUnit',40],
    ['capacity-scale',[3],'toUnit',750],['mass-scale',[3],'toUnit',1500],['elapsed-time',[45],'end',545],
    ['histogram-bins',[15],'counts',[3,5,2,0]],['center-range',[16],'mean',6],
    ['rational-order',[-2,-3],'compare','<'],['rational-order',[2,4],'compare','='],
    ['unit-rate',[120,3],'rows',[[3,120],[1,40]]],['cross-products',[3,2],'product',24],
    ['drawing-scale',[4,5],'distance',20],['like-terms',[2,3,4],'total',5],
    ['two-step-balance',[3,4,4,2],'d',16],['both-sides',[3,2,4,2],'d',15],
    ['pie-sectors',[5],'degrees',90],['box-plot',[11],'summary',[1,2.5,5,7.5,11]],
    ['stem-leaves',[27],'rows',[[2,7],[4,4,7],[1]]],['count-outcomes',[3,2],'count',6],
    ['earth-rotation',[0],'part','ليل'],['earth-rotation',[12],'part','نهار'],
    ['earth-rotation',[6],'part','شروق تقريبي'],['surface-friction',[2,4],'meters',2],
    ['surface-friction',[0,4],'meters',8],['heat-contact',[1],'hot',50],['heat-contact',[4],'cool',38.75],
    ['lens-focus',[6,6],'gap',0],['lens-focus',[6,3],'gap',1.5],['lens-focus',[6,9],'gap',1.5],['lung-volume',[0],'expands',true],['lung-volume',[1],'expands',false],
    ['limb-lever',[1],'angle',150],['joint-motion',[115],'angle',115],
    ['bar-reading',[7],'values',[4,7,6]],['double-bars',[8,5],'difference',3],
    ['line-readings',[8],'change',4],['addition-function',[7,3,0],'result',10],
    ['addition-function',[9,2,1],'result',7],['product-function',[5,4,0],'rows',[[5,20],[6,24]]],
    ['product-function',[6,3,1],'rows',[[18,6],[21,7]]],['whole-equation',[11,4],'unknown',7],
    ['coordinate-point',[4,3],'row',3],['vertical-line',[4,2],'parallel',false],['parallel-line',[3,2],'parallel',true],
    ['mixed-number',[2,1],'numerator',9],['decimal-order',[60,59],'compare','>'],
    ['decimal-rounding',[45],'result',2.5],['decimal-rounding',[56],'result',2.6],
    ['animal-groups',[0],'vertebrate',true],['animal-groups',[1],'vertebrate',false],
    ['matter-properties',[20,0],'mass',10],['matter-properties',[20,1],'mass',40],
    ['work-energy',[6,3],'work',18],['work-energy',[6,0],'work',0],
    ['lunar-phases',[0],'percent',0],['lunar-phases',[2],'percent',50],
    ['lunar-phases',[4],'percent',100],['lunar-phases',[6],'percent',50],
    ['light-years',[4],'years',4],['sound-pitch',[600],'cycles',6],
    ['kite-diagonals',[6,8,1],'area',24],['composite-area',[8,6,3],'area',42],
    ['solid-parts',[1],'vertices',6],['solid-parts',[2],'edges',8],['pyramid-cone',[4,6,0],'volume',32],
    ['pyramid-cone',[3,9,1],'volume',27*Math.PI],['surface-net',[4,3,0],'area',52],
    ['surface-net',[2,3,1],'area',20*Math.PI],['pyramid-surface',[4,5],'area',56],
    ['measure-sphere',[3],'area',36*Math.PI],['measure-sphere',[3],'volume',36*Math.PI],
    ['partial-sums-properties',[8,5,12,1],'first',20],['partial-sums-properties',[8,5,12,0],'total',25],
    ['estimate-sums',[67,25,0],'approx',100],['estimate-sums',[82,27,1],'approx',50],
    ['frequency-table',[0],'counts',[3,2,3]],['outcome-table-grade4',[3],'count',6],
    ['probability-bag',[0],'classification','مستحيل'],['probability-bag',[8],'classification','مؤكّد'],
    ['divide-tens',[6,4,2],'quotient',600],['division-estimate',[238,6],'compatible',240],
    ['division-zero',[1,4,3],'steps',[{partial:3,digit:1,remainder:0},{partial:1,digit:0,remainder:1},{partial:12,digit:4,remainder:0}]],
    ['coordinate-distance',[3,4],'distance',5],['polygon-similarity',[4,3],'scaled',[6,8,10]],
    ['dilation-grid',[4],'image',[[2,2],[6,2],[2,4]]],['line-angles',[50],'supplement',130],
    ['polygon-interior',[5],'total',540],['mirror-coordinates',[0,1],'image',[[-2,1],[-4,1],[-2,3]]],
    ['mirror-coordinates',[1,1],'image',[[2,-1],[4,-1],[2,-3]]],
    ['translate-grid',[3,2],'image',[[4,3],[7,3],[4,5]]],['figure-symmetry',[0,2],'isAxis',false],
    ['figure-symmetry',[1,2],'isAxis',true],['figure-symmetry',[2,1],'isAxis',true],
    ['represent-rational',[3,3],'decimal',0.375],['multiply-rational',[-3,2],'result',[-1,2]],
    ['divide-rational',[3,4],'result',[15,8]],['divide-rational',[2,2],'result',[-5,4]],
    ['add-rational',[3,-2,0],'result',[5,12]],['solve-rational',[1,3],'result',[1,2]],
    ['bound-square-root',[27],'low',5],['bound-square-root',[25],'exact',true],
    ['number-families',[4],'rational',false],['percent-models',[25],'fraction',[1,4]],
    ['kingdom-evidence',[2],'sample',['عيش الغراب','فطر','يمتص المغذّيات من المواد المحيطة به.','mushroom.webp','صورة لعيش الغراب']],
    ['body-systems',[0,3],'index',2],['balanced-food',[1],'values',['الحديد','يدخل في تكوين الهيموغلوبين الذي يحمل الأكسجين','اللحوم والبقول']],
    ['habitat-adaptation',[0],'part','الزعانف الأمامية'],['ecosystem-changes',[2],'index',2],
    ['soil-infiltration',[0,4],'depth',1],['soil-infiltration',[1,4],'depth',0.52],
    ['fossil-imprint',[2],'phase',2],['defense-barriers',[1],'broken',true],['endocrine-signal',[1],'signal','إنسولين'],
    ['life-stages',[2],'index',2],['runoff-path',[1,1],'vegetation',1],
    ['solid-match',[1],'attributes',['أسطوانة','قاعدتان دائريتان متطابقتان']],['flat-shapes',[3],'sides',5],
    ['quadrilateral-edges',[0],'index',0],['points-number-line',[6],'number',6],['line-ray-segment',[2,4],'endpoints',1],
    ['transform-tiles',[0,0],'image',[[-1,1],[-1,3],[-3,1]]],['congruent-tiles',[2],'congruent',false],
    ['mirror-fold',[3,3],'symmetric',true],['mirror-fold',[2,4],'symmetric',false],
    ['construct-square',[4,2],'height',4],['construct-rectangle',[7,3,2],'width',7],
    ['build-two-step',[3,4,5],'total',19],['inequality-line',[2,0],'closed',false],
    ['solve-inequality',[3,3,1],'symbol','≥'],['function-mapping',[4,1],'valid',false],
    ['function-mapping',[5,1],'valid',true],['slope-intercept',[2,1],'cursor',[0,1]],
    ['scatter-trends',[1],'trend','سالب'],['monomial-product',[2,3],'exponent',5],
    ['monomial-quotient',[3,2],'exponent',3],['monomial-power',[3,2],'exponent',6],
    ['deviation-spread',[11],'iqr',8.5],['display-choice',[1,1],'preferred',true],
    ['compound-events',[2,1],'probability',[1,8]],['sample-predict',[500,0],'prediction',300],
    ['write-number-sentence',[7,5],'total',12],['expression-sentence',[12,5,1],'sentence',1],
    ['translate-additive',[14,5,1],'total',9],['translate-multiplicative',[6,3,1],'total',6],
    ['table-rule',[4,5,0],'rows',[[3,7],[5,9]]],['estimate-product-one',[47,6],'estimate',300],
    ['multiply-large-one',[1234,3],'total',3702],['multiply-zero',[1,8,6],'products',[600,0,48]],
    ['multiply-multiple-ten',[25,2],'total',500],['estimate-product-two',[24,32],'estimate',600],
    ['multiply-three-two',[275,12],'products',[2750,550]],['multiply-large-two',[2765,14],'total',38710],
    ['division-two-digits',[78,5],'remainder',3],['division-three-digits',[113,3,0],'dividend',339],
    ['decimal-mixed',[2,5],'decimal',2.5],['fraction-decimal-mixed',[1,25],'simplified',[1,4]],
    ['estimate-decimal',[27,14,0],'exact',4.1],['estimate-decimal',[34,16,1],'approx',1],
    ['four-step-grade8',[5,2],'first',17],['four-step-grade8',[5,2],'second',17],
    ['set-builder',[9,0],'selected',[2,4,6,8]],['subset-check',[1],'subset',false],
    ['set-difference',[0,8],'selected',[2,4,8]],['set-difference',[1,8],'selected',[1,3,5,7]],
    ['venn-plan',[3,2],'total',16],['number-pattern-plan',[4],'sum',16],
    ['reverse-plan',[18,4],'start',7],['linear-relation',[0,2],'diffs',[2,2,2]],['drawing-plan',[4,6,1],'count',20],
    ['percent-proportion',[25,120],'result',30],['mental-percent',[80,0],'result',12],
    ['estimate-percent',[19,490],'rounded',100],['reasonable-percent',[160,40],'fits',true],
    ['logic-plan-grade8',[0],'index',1],['congruent-polygons',[2],'congruent',false],
    ['four-step-grade4',[12,8,2],'total',20],['choose-place-plan',[5,6],'amount',30],
    ['exact-or-estimate',[18,23,1],'exact',41],['organized-table-grade4',[4,5],'total',20],
    ['represent-parts',[24,9],'left',15],['check-product',[43,6,250],'valid',true],
    ['choose-grouping-plan',[4,6,0],'total',24],['represent-product',[24,13],'total',312],
    ['guess-check-grade4',[2,16],'total',16],['choose-division-plan',[28,6],'vehicles',5],
    ['shape-pattern-plan',[7],'color','أخضر'],
    ['ordered-list-plan',[4],'pairs',[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]],
    ['measurement-logic',[2,0],'result',['ج']],['fraction-drawing-plan',[1,1],'result',5],
    ['choose-fraction-plan',[1,0],'result',7],['decimal-model-plan',[6,7],'sum',1.3],
    ['simpler-area-plan',[4,2],'all',30],['guess-check-grade8',[6,29],'total',29],
    ['organized-table-grade8',[18],'bins',[1,4,2,0]],['probability-model-plan',[2],'count',6],
    ['blood-flow',[1],'reading','يكتسب الدم الأكسجين ويطرح ثاني أكسيد الكربون.']
  ];
  assert.deepEqual([1,2,3,4,5].map(count=>evaluate('algebra-model-plan',[count]).shapes.length),[1,1,2,5,12]);
  assert(Math.abs(evaluate('air-altitude',[1000]).pressure-89.9)<0.3);
  assert.equal(evaluate('dice-frequency',[50,3]).values.reduce((sum,n)=>sum+n),50);
  for(const [id,args,key,value] of cases) assert.deepEqual(evaluate(id,args)[key],value,id);
  for(const lab of catalog) {
    const [observed,reason,rule,apply,question,answers,correct,feedback]=explanations[lab.id];
    assert([observed,reason,rule,apply,question,answers[correct],feedback].every(Boolean),lab.id);
    assert.notEqual(question,lab.check,lab.id);
  }
});

test('procedural laboratory meshes preserve dimensions, layers, cross-sections and finite vertices',async()=>{
  const {evaluate,controls}=await import('../labs/models.mjs');
  const {buildSpatialModel,spatialLabs}=await import('../labs/spatial-models.mjs');
  const prism=evaluate('volume',[4,3,2]);
  assert.deepEqual(buildSpatialModel('volume',prism).dimensions,[4,3,2]);
  assert.equal(buildSpatialModel('volume',prism).pieces,24);
  assert.equal(buildSpatialModel('volume',prism,{layer:1,separated:true}).pieces,12);
  assert.equal(buildSpatialModel('volume',evaluate('volume',[5,5,5])).pieces,125);
  assert.equal(buildSpatialModel('volume',evaluate('volume',[1,1,1])).triangles.length,36*9);
  assert.deepEqual(buildSpatialModel('pyramid-cone',evaluate('pyramid-cone',[3,9,1])).dimensions,[6,6,9]);
  assert.deepEqual(buildSpatialModel('pyramid-cone',evaluate('pyramid-cone',[3,9,0])).dimensions,[3,3,9]);
  const sphere=evaluate('measure-sphere',[3]),section=buildSpatialModel('measure-sphere',sphere,{cut:true});
  assert(Math.abs(section.triangles[2]-3)<1e-7);
  assert(section.triangles.filter((_,i)=>i%9===2).every(z=>z>=0));
  const boxes=[0,1].map(sample=>buildSpatialModel('matter-properties',evaluate('matter-properties',[40,sample])));
  assert.deepEqual(boxes[0].dimensions,boxes[1].dimensions);
  assert.notDeepEqual(boxes[0].triangles,boxes[1].triangles);
  const turtleA=buildSpatialModel('habitat-adaptation',evaluate('habitat-adaptation',[0]));
  const turtleB=buildSpatialModel('habitat-adaptation',evaluate('habitat-adaptation',[1]));
  assert.equal(turtleA.triangles.length,turtleB.triangles.length);
  assert.notDeepEqual(turtleA.triangles,turtleB.triangles);
  const [flippersStart,flippersEnd]=turtleA.foreflippers;
  assert(flippersStart>0&&flippersEnd>flippersStart&&flippersEnd<turtleA.triangles.length/9);
  for(const id of spatialLabs){
    for(const column of [1,2,4]){
      const model=buildSpatialModel(id,evaluate(id,controls[id].map(input=>input[column])));
      assert(model.triangles.length>0&&model.triangles.length%27===0,id);
      assert(model.triangles.every(Number.isFinite),id);
    }
  }
});

test('oxygen tracer routes inhaled oxygen through four transitions and keeps a wrong attempt in place',async()=>{
  const {oxygenStep}=await import('../labs/oxygen-route.mjs');
  assert.equal(oxygenStep(0,4).current,0);
  assert.equal(oxygenStep(-1,1),null);
  let state={current:0};
  for(const destination of [1,2,3,4])state=oxygenStep(state.current,destination);
  assert.equal(state.current,4);
  assert(state.complete);
  assert.equal(oxygenStep(4,0).current,4);
});

test('water preserves temperature during phase transitions and the sample count at all energies',async()=>{
  const {energyForTemperature,energyBounds,waterState,phaseEdges,moleculePhase}=await import('../labs/water-state.mjs');
  for(const degrees of [-20,-10,0,20,99,100,110,120])assert(Math.abs(waterState(energyForTemperature(degrees)).temperature-degrees)<1e-9);
  const [a,b,c,d]=phaseEdges;
  assert.deepEqual([a+25,b-25].map(q=>waterState(q).temperature),[0,0]);
  assert.deepEqual([c+25,d-25].map(q=>waterState(q).temperature),[100,100]);
  assert(waterState(a+25).ice>waterState(b-25).ice);
  assert(waterState(c+25).gas<waterState(d-25).gas);
  for(let q=energyBounds[1];q>=energyBounds[0];q-=19){
    const state=waterState(q);
    assert(Math.abs(state.ice+state.liquid+state.gas-1)<1e-12);
    const symbols=Array.from({length:48},(_,i)=>moleculePhase(i,48,state));
    assert.equal(symbols.filter(x=>['ice','liquid','gas'].includes(x)).length,48);
  }
});

test('motion uses the model relationships and clamps only at the timeline boundary',async()=>{
  const {motionAt}=await import('../labs/motion-timeline.mjs');
  assert.deepEqual(motionAt('uniform-motion',{speed:3,t:4,distance:12},2),{time:2,distance:6,speed:3,stop:4});
  assert.deepEqual(motionAt('constant-acceleration',{a:3,t:4},2),{time:2,distance:6,speed:6,stop:4});
  const stopped=motionAt('surface-friction',{surface:1,speed:8,meters:16},50);
  assert.deepEqual(stopped,{time:4,distance:16,speed:0,stop:4});
  const {classifySpecimen,foodEvidence}=await import('../labs/living-lab.mjs');
  assert.equal(classifySpecimen('animal-groups',0,0).correct,true);
  assert.equal(classifySpecimen('kingdom-evidence',2,0).correct,false);
  assert.equal(classifySpecimen('kingdom-evidence',2,2).correct,true);
  assert.notEqual(foodEvidence(0,1),foodEvidence(1,1));
});

test('curriculum references distinguish textbook and guide evidence for every lesson',async()=>{
  const {alignment,editions}=await import('../labs/curriculum-alignment.mjs');
  assert.equal(curriculum.labs.length,coverage.length);
  assert.equal(curriculum.classic.length,2);
  for(const row of curriculum.labs){
    const entry=alignment[row.id];
    assert(coverage.some(lesson=>lesson.lab===row.id&&lesson.term===row.term&&lesson.title===row.lesson));
    assert(entry&&editions[entry[4]]&&row.references.student.pages.length>0);
    assert.equal(entry[6].length,row.references.teacher.pages.length);
    const sourcePath=source=>decodeURIComponent(new URL(source).pathname);
    const chapterRoot=sourcePath(row.references.student.url).replace(/index\.html$/,'');
    for(const page of row.references.student.pages)assert(sourcePath(page.url).startsWith(chapterRoot));
    for(const page of row.references.teacher.pages){
      assert(new URL(page.url).hash.startsWith('#page='));
      assert.equal(sourcePath(page.url),sourcePath(row.references.teacher.url));
    }
  }
});
