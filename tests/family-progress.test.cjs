const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../qabas-family.js');

const family=globalThis.QabasFamily;
const path='timss4math';
const adapter={
  skills:()=>[{key:'place',label:'القيمة المنزلية'},{key:'fraction',label:'الكسور'}],
  legacySkill:()=>null,
  attemptTitle:()=> 'الاختبار الإلكتروني',
  lab:()=> 'مختبر قَبَس'
};
const empty=()=>({attempts:[],evidence:[],labs:{},games:{}});
const evidence=(item,date,origin,correct=true,extra={})=>({path,item,date,origin,correct,skill:'place',...extra});

test('family mastery separates unmeasured skills and respects the exact thresholds',()=>{
  assert.deepEqual([null,59.99,60,79.99,80,100].map(family.level),
    ['neutral','support','reinforce','reinforce','master','master']);
  const report=family.build(empty(),path,adapter);
  assert.equal(report.assessed.length,0);
  assert.deepEqual(report.unassessed.map(s=>s.level),['neutral','neutral']);
});

test('family report aggregates completed results with no duplicated or provisional records',()=>{
  const data=empty();
  const first=Date.UTC(2026,10,30), second=Date.UTC(2026,11,1);
  data.attempts=[{id:path,mode:'simulation',date:first,total:1,score:0,missed:[]},
    {id:'timss8math',mode:'simulation',date:second,total:1,score:1,missed:[]}];
  data.evidence=[evidence('a',first,'simulation',false),evidence('b',second,'independent'),
    evidence('b',second,'independent'),evidence('c',second,'practice'),evidence('d',second,'review',true,{hint:true})];
  const report=family.build(data,path,adapter);
  assert.equal(report.activities.length,3);
  assert.deepEqual(report.assessed.map(({level,value,change,attempts})=>[level,value,change,attempts]),[['support',50,100,2]]);
  assert.deepEqual(family.matchRows(report,{type:'exam',skill:'place',from:'2026-11-30',to:'2026-11-30'}).map(item=>item.date),[first]);
  assert.equal(family.matchRows(report,{type:'exam',skill:'place',from:'2026-12-01'}).length,0);
});

test('legacy undated observations are available without inventing a timeline or mixing pathways',()=>{
  const data=empty();
  data.labs={timss4math:[0]};
  data.games={treasures:{stages:{0:{done:true,best:100}}}};
  const report=family.build(data,path,adapter);
  assert.equal(report.activities[0].date,null);
  assert.equal(report.gameSummary[0].stages,1);
  assert.equal(family.matchRows(report,{from:'2026-11-30'}).length,0);
  assert.equal(family.build(data,'timss8math',adapter).activities.length,0);
  assert.equal(family.build(data,'timss4science',adapter).gameSummary.length,0);
});
