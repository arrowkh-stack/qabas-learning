const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../qabas-mastery.js');
const mastery=globalThis.QabasMastery;
const responses=(...values)=>values.map((correct,i)=>({item:String(i+1),correct,date:i}));
test('zero, thin, preliminary and the exact attainment bands',()=>{
  const cases=[
    [[],0,null,'neutral'],[[true],1,null,'thin'],[[false,false],2,null,'thin'],
    [[true,true,true],3,100,'master'],[[false,false,false,false,false],5,0,'support'],
    [[true,true,true,false,false],5,60,'reinforce'],[[true,true,true,true,false],5,80,'master']
  ];
  for(const [values,n,percentage,status] of cases) {
    const row=mastery.assessment(responses(...values));
    assert.equal(row.n,n);
    assert.equal(row.percentage,percentage);
    assert.equal(row.status,status);
    assert.equal(row.remaining,Math.max(0,3-n));
  }
  assert.equal(mastery.assessment(responses(true,true,true)).preliminary,true);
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

test('foundational repetition cannot mask independent higher-domain difficulty',()=>{
  const rows=responses(...Array(12).fill(true)).map(row=>({...row,cognitive:'المعرفة',difficulty:'سهل'}));
  rows.push({item:'apply',correct:false,cognitive:'التطبيق',date:15},{item:'reason',correct:false,cognitive:'الاستدلال',date:16});
  const result=mastery.assessment(rows);
  assert.equal(result.percentage,50);
  assert.equal(result.excludedEasy,10);
  assert.equal(result.status,'support');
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
