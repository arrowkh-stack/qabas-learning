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

test('reports keep supported response values and handle malformed JSON documents',async()=>{
  const malformed=new File(['    null    '],'report.json',{type:'application/json'});
  await assert.rejects(transfer.read(malformed),{message:'unsupported'});
  const file=new File([JSON.stringify({format:transfer.format,schema:transfer.schema,attempts:[{
    ...base,items:[{...question('a',1),answer:['اختيار',14,{label:'وصف'},[['قيمة إضافية'],true,7]]}]
  }]})],'report.json',{type:'application/json'});
  const parsed=await transfer.read(file);
  assert.deepEqual(parsed.report.attempts[0].items[0].answer,['اختيار','14','',['','','7']]);
});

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

test('recognizes equivalent fourth-grade sections, NFKC names, and foreign local identifiers',()=>{
  const group={name:'صف تجريبي',section:'الصف الرابع، الشعبة الأولى',
    students:[{id:'pupil-a',name:'إبراهيمُ عبد اللّٰه سالم ١'},{id:'pupil-b',name:'إبراهيم عبد الله صالح'}]};
  for(const section of ['رابع ١','رابع/١','رابع١','الرابع الابتدائي / ١','الصف الرابع، الشعبة الأولى','٤ب١','4B1']){
    const row={...base,student:{name:'ﺇﺑﺮﺍﻫﻴﻢ\u200f، عبد اللّٰه  سالم 1',
      section,id:'legacy-other-device',idScope:'local'}};
    assert.equal(model.match(row,group).student,'pupil-a',section);
  }
  const reportFor=(name,section,id='remote')=>({...base,student:{name,section,id,idScope:'local'}});
  assert.equal(model.match(reportFor(group.students[0].name,'4B2'),group).reason,'different-class');
  assert.equal(model.match(reportFor(group.students[0].name,'8B1'),group).reason,'different-class');
  assert.equal(model.match(reportFor(group.students[0].name,''),group).reason,'missing-data');
  assert.equal(model.match(reportFor('اسم مختلف تمامًا','4B1','pupil-a'),group).reason,'identity-conflict');
  assert.equal(model.match(reportFor('إبراهيم سالم','4B1',''),group).reason,'missing-data');
  const generic={...group,name:'رابع مجموعة التقويم',section:''};
  assert.equal(model.match(reportFor(group.students[0].name,'4B1',''),generic).student,'pupil-a');
});

test('performs safe idempotent rematching, preserves undo lineage and archives duplicate attempts',()=>{
  const state={entries:[],latest:'batch-1',section:'رابع ١'};
  const group={...roster,students:[]};
  const row=transfer.attempt({...base,student:{name:'أحمد علي يوسف',section:'4B1'}});
  const file=(tag,attempt)=>({fingerprint:tag,provenance:'confirmed',report:report([attempt])});
  assert.deepEqual(model.processFile(state,file('new',row),group,'batch-1','original-a',()=> 'a'),{added:0,duplicate:0,review:1});
  assert.equal(state.entries[0].reason,'no-roster');
  const legacyCopy={...state.entries[0],id:'b',fingerprint:'copy',fileKey:'original-b'};
  const corrected={...state.entries[0],id:'c',fingerprint:'correction',fileKey:'original-c',
    attempt:{...row,possible:1,points:0,correct:0}};
  state.entries[0].attempt=transfer.attempt({...row,possible:1,points:1,correct:1});
  legacyCopy.attempt=state.entries[0].attempt;
  state.entries.push(legacyCopy,corrected);
  assert.deepEqual(model.rematchState(state,roster),{matched:1,duplicate:1,review:1,reasons:{correction:1}});
  assert.equal(state.entries[0].student,'a');
  assert.equal(state.entries[0].batch,'batch-1');
  assert.equal(state.entries[1].fileKey,'original-b');
  assert.equal(state.entries[1].reason,'duplicate');
  assert.equal(state.entries[2].reason,'correction');
  assert.deepEqual(model.rematchState(state,roster),{matched:0,duplicate:0,review:1,reasons:{correction:1}});
});
