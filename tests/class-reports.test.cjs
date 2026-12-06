const assert=require('node:assert/strict');
const test=require('node:test');
const transfer=require('../qabas-report-transfer.js');
const model=require('../qabas-class-reports.js');
const now=Date.UTC(2026,11,6);
const student={name:'أحمدُ علي يوسف',section:'رابع ١',id:'Q-49'};
const roster={name:'رابع ١',section:'رابع ١',students:[
  {id:'a',name:'احمد علي يوسف',reportId:'Q-49'},{id:'b',name:'مريم حسن جعفر'}]};
const base={id:'exam-1',kind:'exam',activity:'exam',path:'timss4math',term:1,date:now,total:3,student};
const question=(id,points,hints=0)=>({id,points,possible:1,status:points?'correct':'wrong',hints});
const report=(attempts,profile)=>transfer.packet({attempts,student:profile});
const lookup=(path,id)=>id==='unknown'?null:{canonical:id,content:'العدد',cognition:'المعرفة',skill:'المقارنة'};

test('round-trips report instances without fabricating scores or invalid curriculum fields',async()=>{
  const encoded=await transfer.encode({attempts:transfer.kinds.map((kind,i)=>({...base,kind,id:'try-'+i,
    points:12,possible:10,term:3,items:[question('a',1)]}))},student);
  const packet=transfer.decode(encoded);
  assert.equal(packet.schema,1);
  assert.match(packet.id,/^[a-f0-9]{64}$/);
  assert.deepEqual(packet.attempts.map(row=>row.kind),transfer.kinds);
  assert.equal(packet.attempts[0].points,null);
  assert.equal(packet.attempts[0].term,null);
  assert.equal(packet.attempts[0].items[0].points,1);
  assert.equal(packet.attempts[0].student.section,student.section);
  assert.equal(transfer.decode(encoded.replace('_V1:','_V2:')),null);
});

test('requires reliable student identity and offers ambiguous and legacy records for review',()=>{
  assert.equal(model.match({...base,student:{...student,id:''}},roster).student,'a');
  assert.equal(model.match({...base,student:{...student,section:'رابع ٢'}},roster).reason,'different-class');
  assert.equal(model.match({...base,path:'timss8math'},roster).reason,'different-class');
  assert.equal(model.match({...base,student:{...student,id:'invalid'}},roster).reason,'identity-conflict');
  assert.equal(model.match({...base,student:{name:'أحمد علي يوسف',section:'رابع 1'}},
    {...roster,students:[...roster.students,{id:'c',name:student.name}]}).reason,'ambiguous');
  assert.deepEqual(model.match({...base,student:{name:'أحمد يوسف'}},roster).candidates,['a']);
  const legacy=transfer.legacy(['قَبَس للتعلّم','اسم الطالب: أحمد علي يوسف','الصف والشعبة: رابع ١',
    'تاريخ الإكمال: ٦/١٢/٢٠٢٦','الدرجة: ٣ من ٤'],'الاختبار الإلكتروني | الصف الرابع | الرياضيات');
  assert.equal(legacy.attempts[0].points,3);
  assert.equal(legacy.attempts[0].path,'timss4math');
  assert.equal(model.match(legacy.attempts[0],roster,'legacy').reason,'legacy');
  assert.equal(transfer.legacy(['إجمالي الجلسات: ٤'],'قَبَس | جميع التقارير').attempts.length,0);
});

test('distinguishes identical uploads, aggregate duplicates, new attempts and corrections',()=>{
  const state={entries:[]};let index=0;
  const add=(attempts,fingerprint)=>model.processFile(state,{report:report(attempts),fingerprint,provenance:'confirmed'},
    roster,'batch','file-'+fingerprint,()=>String(++index));
  const first={...base,items:[question('a',1)],points:1,possible:1};
  assert.deepEqual(add([first],'first'),{added:1,duplicate:0,review:0});
  assert.equal(add([first],'first').duplicate,1);
  assert.deepEqual(add([{...first,items:[]},{...first,id:'exam-2'}],'aggregate'),{added:1,duplicate:1,review:0});
  assert.deepEqual(add([{...first,items:[question('a',0)],points:0}],'corrected'),{added:0,duplicate:0,review:1});
  assert.equal(state.entries[2].reason,'correction');
  assert.equal(state.entries[2].replaces,state.entries[0].id);
  assert.equal(add([{...first,id:'',student:{name:'زائر غير مسجل'}}],'unregistered').review,1);
});

test('weights each learner equally, excludes assisted and uncategorized work, and keeps comparable trends separate',()=>{
  const make=(student,id,items,extra={})=>({student,attempt:transfer.attempt({...base,id,items,...extra})});
  const rows=[make('a','a',[question('1',1),question('2',1),question('3',1),question('4',1),question('unknown',0),
    question('assisted',0,1)],{comparable:'p',points:4,possible:4}),
  make('b','b',[question('1',0)],{comparable:'p',points:0,possible:1,date:now+86400000}),
  make('a','c',[question('1',1)],{comparable:'p',points:1,possible:1,path:'timss8science'})];
  const indicators=model.indicators(rows,'cognition',lookup);
  assert.deepEqual(indicators.map(({rate,questions,students})=>({rate,questions,students})),
    [{rate:50,questions:5,students:2},{rate:null,questions:1,students:1}]);
  assert.equal(model.trends(rows).length,1);
  assert.equal(model.trends(rows)[0].points.length,2);
});
