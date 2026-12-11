const assert=require('node:assert/strict');
const test=require('node:test');
require('../qabas-mastery.js');
const engine=require('../qabas-class-progress.js'), mastery=globalThis.QabasMastery;
const first=Date.parse('2026-09-15T08:00:00+03:00'), week=7*86400000;
const cognition=mastery.levels, path='timss4math';
const make=(student,number,form,points,extra={})=>({id:student+number,student,attempt:{
  id:student+number,kind:'exam',activity:'simulation:short',term:1,path,date:first+number*week,
  points:points.reduce((a,b)=>a+b,0),possible:points.length,total:points.length,comparable:'unsafe-external-claim',
  items:points.map((p,i)=>({id:form+':'+i,points:p,possible:1,hints:0,status:p===1?'correct':p===0?'wrong':'partial'})),
  ...extra}});
const get=(path,id)=>{
  const [form,index]=id.split(':'),i=Number(index);
  if(!form||form==='unknown')return null;
  const domain=mastery.framework[path].content[Math.floor(i/3)%mastery.framework[path].content.length][0];
  return {id,aliases:form==='copy'?['id:A:'+i]:[],skillKey:'skill-'+Math.floor(i/3),skill:'مهارة '+Math.floor(i/3),
    unit:'وحدة '+Math.floor(i/3),lesson:'الدرس',cognition:cognition[Math.floor(i/3)%3],content:domain,
    difficulty:form==='hard'?'صعب':'متوسط',max:1,type:form==='written'?'إجابة قصيرة':'اختيار من متعدد',term:1};
};
const view=rows=>engine.learner(rows,get,mastery);
const zeros=Array(9).fill(0),ones=Array(9).fill(1),mix=[1,1,0,1,1,0,1,1,0],near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);

test('local intervention plans compare only in-scope dates, skills and disjoint assessments',()=>{
  const plan=engine.plan({id:'plan-1',path,skills:['skill-0','skill-1','skill-2'],students:['a','b','c','d'],
    baseline:'2026-09-15',completion:'2026-09-22',follow:'2026-09-29',activity:'تدريب موجّه'});
  const phase=['خط أساس','بعد التدخل','متابعة'];
  const entry=(id,step,form,points,extra={})=>make(id,step,form,points,{phase:phase[step],...extra});
  const records=[
    entry('a',0,'A',zeros),entry('a',1,'B',mix),entry('a',2,'C',ones),
    entry('b',0,'A',zeros),entry('b',1,'A',ones),entry('b',2,'C',ones),
    entry('c',0,'A',zeros),entry('c',1,'B',ones,{total:10}),
    entry('d',0,'A',zeros,{date:first+week}),entry('d',1,'B',ones),
    entry('outsider',0,'A',zeros),entry('outsider',1,'B',ones)
  ];
  const result=engine.interventionPlan(plan,records,get,mastery);
  assert.deepEqual(result.profiles.map(p=>[p.immediateState,p.delayedState]),[
    ['comparable','comparable'],['different','insufficient'],['insufficient','pending'],['pending','pending']
  ]);
  near(result.immediate.change,100*6/9);
  near(result.delayed.change,100-100*6/9);
  assert.deepEqual(result.immediate.participants.map(p=>p.id),['a']);
  const repeat=engine.interventionPlan(plan,[...records.slice(0,2),entry('a',2,'A',ones)],get,mastery);
  assert.equal(repeat.profiles[0].delayedState,'different');
  assert.equal(engine.plan({...plan,follow:'2026-02-31'}),null);
  assert.equal(engine.plan({...plan,follow:plan.completion}),null);
  assert.deepEqual(engine.planList([plan,plan]),[plan]);
});

test('a later overlapping intervention prevents reuse of the pupil’s new measures',()=>{
  const plan=engine.plan({id:'earlier',path,skills:['skill-0','skill-1','skill-2'],students:['a','b'],
    baseline:'2026-09-15',completion:'2026-09-22',follow:'2026-09-29',activity:'تدريب موجّه'});
  const next=engine.plan({...plan,id:'later',students:['a'],baseline:'2026-09-29',completion:'2026-10-06',follow:'2026-10-13'});
  const items=['a','b'].flatMap(id=>[
    make(id,0,'A',zeros,{phase:'خط أساس'}),make(id,1,'B',mix,{phase:'بعد التدخل'}),
    make(id,4,'C',ones,{phase:'متابعة'})
  ]);
  const {profiles}=engine.interventionPlan(plan,items,get,mastery,[plan,next]);
  assert(profiles[0].immediate);
  assert.equal(profiles[0].delayedState,'pending');
  assert(profiles[1].maintained);
  assert.equal(engine.plan({...plan,follow:'2199-01-01'}).follow,'2199-01-01');
});

test('reconstructs authentic profiles and a disjoint time series without a diagnostic',()=>{
  const s=view([make('a',0,'A',zeros),make('a',1,'B',mix),make('a',2,'C',ones)]);
  assert.equal(s.direction,'up');
  assert.equal(s.primary.source,'short');
  assert.deepEqual(s.primary.series.map(engine.score),[0,100*6/9,100]);
  assert.equal(s.primary.change,100);
  for(const axis of ['content','cognition','skill','unit','lesson']){
    const rows=engine.summaries(s,axis,path,mastery);
    assert.equal(rows.length,axis==='lesson'?1:3);
    assert.ok(rows.every(row=>row.initial===0&&row.current===100&&row.change===100));
  }
});

test('the same imported comparison code cannot override any eligibility rule',()=>{
  const base=make('s',0,'A',zeros);
  const cases=[
    make('s',1,'A',ones),make('s',1,'copy',ones),make('s',1,'hard',ones),
    make('s',1,'written',ones),make('s',1,'unknown',ones),
    make('s',1,'B',ones,{term:2}),make('s',1,'B',ones,{date:first}),
    make('s',1,'B',ones,{total:10}),make('s',1,'B',ones,{path:'timss8math'}),
    make('s',1,'B',ones,{kind:'practice',activity:'practice:short'}),
    make('s',60,'B',ones),
  ];
  const altered=(fields)=>{const row=make('s',1,'B',ones);Object.assign(row.attempt.items[0],fields);return row;};
  cases.push(altered({hints:1}),altered({hints:null}),altered({possible:2}),altered({status:'unverified'}),
    altered({status:'empty'}),altered({points:2}),altered({status:'wrong',points:1}));
  for(const outcome of cases)assert.equal(view([base,outcome]).primary,null,JSON.stringify(outcome));
});

test('class indicators compare identical pupils, with equal weight and no synthetic zero',()=>{
  const cases=[
    make('up',0,'A',zeros),make('up',1,'B',mix),make('up',3,'D',ones),make('up',4,'D',ones),
    make('stable',0,'A',mix),make('stable',2,'B',mix),
    make('down',0,'A',ones),make('down',2,'B',mix),
    make('early',0,'A',ones),make('late',2,'C',zeros),
    make('other-scope',0,'A',zeros,{kind:'diagnostic',activity:'simulation:diagnostic'}),
    make('other-scope',1,'B',ones,{kind:'diagnostic',activity:'simulation:diagnostic'})
  ];
  const result=engine.classView(cases,['up','stable','down','early','late','other-scope','empty'],get,mastery);
  assert.equal(result.scored,6);
  assert.equal(result.comparable,4);
  assert.deepEqual(result.primary.participants.map(row=>row.id),['up','stable','down']);
  const rate=100*6/9;
  near(result.primary.change,(100+0+(rate-100))/3);
  assert.equal(result.primary.questions,54);
  assert.equal(result.students.get('late').direction,'insufficient');
  assert.equal(result.students.get('empty').direction,'none');
  assert.equal(result.students.get('stable').direction,'steady');
  assert.equal(result.students.get('down').direction,'down');
  for(const row of engine.summaries(result,'cognition',path,mastery)){
    assert.equal(row.participants,3);
    assert.equal(row.pairedQuestions,18);
  }
});

test('games and labs remain observational, missing domains stay empty, and classroom phases compare only qualified forms',()=>{
  const short=[1,0,1];
  const game=make('s',0,'A',short,{kind:'game',activity:'drive'});
  const lab=make('s',1,'B',short,{kind:'lab',activity:'lab:sample'});
  const model=view([game,lab]);
  assert.equal(model.primary,null);
  const rows=engine.summaries(model,'cognition',path,mastery);
  assert.equal(rows[0].current,100*4/6);
  assert.equal(rows[1].current,null);
  const classRow=(i,form,points,phase)=>make('s',i,form,points,{kind:'classroom',activity:'classroom:x',phase});
  const baseline=classRow(0,'A',zeros,'خط أساس'),after=classRow(2,'C',ones,'بعد التدخل');
  assert.equal(view([baseline,after]).intervention.change,100);
  assert.equal(view([baseline,classRow(1,'A',ones,'بعد التدخل')]).intervention,null);
  assert.equal(view([baseline,classRow(1,'B',ones,'تقويم تكويني')]).intervention,null);
});

test('intervention status distinguishes pending, unavailable and comparable evidence',()=>{
  const before=make('s',0,'A',zeros,{phase:'خط أساس'});
  const after=make('s',2,'C',ones,{phase:'بعد التدخل'});
  const repeated=make('s',2,'A',ones,{phase:'بعد التدخل'});
  const formative=make('s',1,'B',mix,{phase:'تقويم تكويني'});
  for(const [rows,pending,change] of [
    [[],false,null],[[after],false,null],[[before],true,null],[[before,formative],true,null],
    [[before,repeated],false,null],[[before,after],false,100],
    [[before,make('s',2,'C',ones,{phase:'متابعة'})],false,100],
    [[before,make('s',2,'C',ones,{path:'timss8math',phase:'بعد التدخل'})],true,null],
    [[make('s',0,'unknown',zeros,{phase:'خط أساس'})],false,null],
    [[before,make('other',2,'C',ones,{phase:'بعد التدخل'})],true,null],
  ]){
    for(const profile of [view(rows.filter(row=>row.student==='s')),engine.classView(rows,['s','other'],get,mastery)]){
      assert.equal(profile.interventionPending,pending);
      assert.equal(profile.intervention?.change??null,change);
    }
  }
  assert.equal(view([before,formative]).primary.change,100*6/9);
});
