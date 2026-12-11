const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../qabas-mastery.js');
const mastery=globalThis.QabasMastery;
const responses=(...values)=>values.map((correct,i)=>({item:String(i+1),correct,date:i}));
test('reports a possible misconception only across independent current evidence',()=>{
  const error='الخلط بين القيمتين';
  const [first,second]=responses(false,false).map(row=>({...row,error}));
  assert.equal(mastery.mistakePattern([first],error),'');
  assert.equal(mastery.mistakePattern([first,{...second,hint:true}],error),'');
  assert.equal(mastery.mistakePattern([first,{...second,points:1}],error),'');
  assert.equal(mastery.mistakePattern([{...first,aliases:['family:a']},{...second,aliases:['family:a']}],error),'');
  assert.equal(mastery.mistakePattern([first,second],error),error);
  assert.equal(mastery.mistakePattern([first,second,{...second,date:9,correct:true}],error),'');
});
test('uses distinct independent evidence for the training baseline and preserves a measured zero',()=>{
  const baseline=rows=>mastery.trainingBaseline(mastery.assessment(rows));
  const wrong=responses(false,false,false);
  assert.equal(baseline([]),null);
  assert.equal(baseline([wrong[0],{...wrong[1],hint:true},{...wrong[2],empty:true}]),null);
  assert.equal(baseline([...wrong.slice(0,2),{...wrong[0],date:10},{item:'4',correct:true,invalid:true}]),null);
  assert.equal(baseline(wrong),0);
  assert.equal(baseline([{...wrong[0],correct:true,points:2,max:2},
    {...wrong[1],points:1,max:2},{...wrong[2],points:0,max:2}]),50);
});
test('describes independent points at any sample size without assigning a level',()=>{
  for(const [values,n,rate] of [[[],0,null],[[true],1,100],[[false],1,0],[[true,true,true,false,false],5,60],
    [[true,true,true,true,false],5,80]]) {
    const result=mastery.assessment(responses(...values));
    assert.equal(result.n,n);
    assert.equal(result.percentage,rate);
    assert.equal(result.wrong,n-result.correct);
    assert.equal(Object.hasOwn(result,'status'),false);
  }
});

test('uses the latest independent response for the same item or family',()=>{
  const rows=responses(true,false,false);
  rows.push({item:'1',correct:false,date:8},{item:'1',correct:true,date:12,hints:1});
  rows.push({item:'equivalent',aliases:['family:one'],correct:true,date:10});
  rows.push({item:'original',aliases:['family:one'],correct:false,date:9});
  rows.push({item:'empty',correct:false,date:9,empty:true},{item:'cancelled',correct:true,date:10,cancelled:true},
    {item:'solution',correct:true,date:10,solution:true},{item:'manual',correct:false,date:10,invalid:true});
  const result=mastery.assessment(rows);
  assert.equal(result.n,4);
  assert.equal(result.correct,1);
  assert.equal(result.duplicates,2);
  assert.equal(result.assisted,2);
  assert.equal(result.percentage,25);
});

test('keeps distinct observations and notices repeated difficulties despite high scores',()=>{
  const rows=responses(...Array(12).fill(true)).map(row=>({...row,cognitive:'المعرفة',difficulty:'سهل'}));
  rows.push({item:'apply',correct:false,cognitive:'التطبيق',date:15},{item:'reason',correct:false,cognitive:'الاستدلال',date:16});
  const result=mastery.assessment(rows);
  assert.equal(result.percentage,100*12/14);
  assert.equal(result.n,14);
  assert.equal(mastery.suggest(rows).kind,'examples');
});

test('distinguishes an answered skill with insufficient independent evidence from an untouched skill',()=>{
  const hinted={item:'hinted',correct:true,hints:1};
  const manual={item:'manual',correct:false,invalid:true};
  const untouched={item:'skipped',correct:false,empty:true};
  const cancelled={item:'cancelled',correct:true,cancelled:true};
  const pending=mastery.assessment([hinted,manual,untouched,cancelled]);
  assert.equal(pending.answered,2);
  assert.equal(pending.n,0);
  assert.equal(pending.wrong,0);
  assert.equal(pending.percentage,null);
  assert.equal(mastery.assessment([untouched,cancelled]).answered,0);
  const old=responses(true,true);
  const newer={item:'3',date:40,correct:true};
  assert.equal(mastery.suggest(old).kind,'explore');
  assert.equal(mastery.suggest([...old,newer,newer,untouched]).kind,'extend');
  assert.equal(mastery.assessment([...old,newer,newer]).answered,3);
});

test('reports the three official cognitive domains and distinguishes zero from missing results',()=>{
  const rows=[
    {item:'a',correct:false,cognitive:'المعرفة',domain:'الأعداد',points:0,max:2},
    {item:'b',correct:false,cognitive:'التطبيق',domain:'الأعداد',points:1,max:2,hint:true},
    {item:'c',correct:true,cognitive:'التطبيق',domain:'الأعداد',points:1,max:1},
    {item:'d',correct:false,cognitive:'التطبيق',domain:'الأعداد',points:0,max:1,empty:true},
    {item:'e',correct:true,domain:'الأعداد',points:1,max:1},
  ];
  const {cognition,content,unclassified}=mastery.performance(rows,'timss4math');
  assert.deepEqual(cognition.map(row=>row.rate),[0,50,null]);
  assert.deepEqual(cognition.map(row=>row.count),[1,2,0]);
  assert.equal(cognition[1].partial,1);
  assert.equal(cognition[1].assisted,1);
  assert.equal(cognition[1].independentScore.rate,100);
  assert.equal(cognition[1].assistedScore.rate,50);
  assert.equal(content[0].possible,7);
  assert.equal(unclassified.count,1);
  const q=(itemId,lessonId)=>({itemId,lessonId,competency:lessonId,t:itemId});
  const summary=mastery.gameSummary([{q:q('first','1-1'),ok:true}], [q('first','1-1'),q('other','1-2')]);
  assert.deepEqual(summary.map(row=>[row.name,row.answered]),[['1-1',1],['1-2',0]]);
});

test('weights awarded partial credit by possible points and keeps the observation separate',()=>{
  const rows=[
    {item:'a',correct:false,points:2,max:4},
    {item:'b',correct:true,points:1,max:1},
    {item:'c',correct:true,points:2,max:2}
  ];
  assert.deepEqual(mastery.weighted(rows),{points:5,possible:7,rate:500/7});
  assert.equal(mastery.describe(rows).partial,1);
  assert.equal(mastery.describe(rows).sharedScale,false);
  assert.equal(mastery.suggest(rows).kind,'review');
});

test('measures change only across dated independent sessions with matching scope and different items',()=>{
  const scope={path:'timss4math',term:1,source:'skills',date:10};
  const form=(prefix,points)=>points.map((score,i)=>({item:prefix+i,correct:score===2,points:score,max:2,
    skill:'1-1',domain:'الأعداد',cognitive:mastery.levels[i],difficulty:'متوسط',type:'اختيار'}));
  const first=mastery.session(form('a',[1,1,1]),scope);
  const last=mastery.session(form('b',[2,2,2]),{...scope,date:20});
  assert.equal(mastery.comparison(first,last).change,50);
  assert.equal(mastery.trend([first,last]).change,50);
  const low=mastery.session(form('c',[0,0,0]),{...scope,date:30});
  assert.equal(mastery.comparison(first,low).change,-50);
  assert.equal(mastery.comparison(first,last).breakdown.find(row=>row.axis==='skill').to,100);
  assert.equal(mastery.trend([first]),null);
  for(const changed of [{term:2},{source:'diagnostic'},{date:9}]) {
    assert.equal(mastery.comparison(first,mastery.session(form('b',[2,2,2]),{...scope,date:20,...changed})),null);
  }
  assert.equal(mastery.comparison(first,mastery.session(form('a',[2,2,2]),{...scope,date:20})),null);
  for(const unqualified of [{hint:true},{empty:true},{invalid:true},{domain:'غير مصنّف'},{difficulty:''}]) {
    const typed=form('b',[2,2,2]);
    Object.assign(typed[0],unqualified);
    assert.equal(mastery.session(typed,{...scope,date:20}),null);
  }
});

test('combines reviewed game answers only in their verified path and term',()=>{
  const question=(path,id)=>({id,lessonId:'2-1',semester:1,prompt:'السؤال '+id});
  const games={science:{history:[{date:1,items:[{id:'a',ok:true,hints:0},{id:'b',ok:false,hints:1}]}]},
    wrongTerm:{history:[{date:2,items:[{id:'c',ok:true,hints:0}]}]},
    math:{history:[{date:3,items:[{id:'d',ok:true,hints:0,promptKey:mastery.promptKey(question('timss4math','d'))},
                                {id:'e',ok:true,hints:0,promptKey:'00000000'}]}]}};
  const identity=id=>({science:{path:'timss4science',term:1},wrongTerm:{path:'timss4science',term:2},
    math:{path:'timss4math',math:true}})[id];
  const evidence=[{path:'timss4science',item:'f',origin:'lab',date:5,correct:true},{path:'timss8science',item:'g',date:4,correct:true}];
  for(const [path,expected] of [['timss4science',['a','b','f']],['timss4math',['d']],['timss8math',[]]]) {
    const result=mastery.collect({path,games,evidence,question,gameIdentity:identity});
    assert.deepEqual((result.get('2-1')||[]).map(row=>row.item).sort(),expected);
  }
});
