const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../qabas-roles.js'),'utf8');
const preference='qabas-roles-v1';
function load(data){
  const context=vm.createContext({localStorage:{
    get length(){return data.size;}, key:index=>[...data.keys()][index]??null,
    getItem:key=>data.get(key)??null, setItem:(key,value)=>data.set(key,value), removeItem:key=>data.delete(key)
  }});
  vm.runInContext(source,context);
  return context.QabasRoles;
}

test('separates the role preference from the effective default and keeps saved legacy data',()=>{
  const key='qabas-learning-attempts-v1';
  const data=new Map([[key,'existing attempt']]);
  const initial=load(data);
  assert.equal(initial.initial,null);
  assert.equal(initial.role,'student');
  assert(initial.save({role:'student',welcomePending:true}));
  assert.equal(load(data).storage.getItem(key),'existing attempt');
});

test('isolates role data and allows a parent to opt into the existing learner record',()=>{
  const profile='qabas-pdf-student-v1';
  const attempts='qabas-learning-attempts-v1';
  const draft='qabas-next-v1-draft-timss4math';
  const revision='qabas-privacy-reset-v1';
  const game='pearls-v1:["app profile","class"]';
  const school='qabas-next-v1-classes';
  const data=new Map([[profile,'learner'],[attempts,'learner-attempt'],[draft,'learner-draft'],[game,'learner-game'],[school,'manual school records']]);
  const student=load(data);
  student.save({role:'teacher'});
  const teacher=load(data);
  for(const key of [profile,attempts,draft,game,revision]){
    assert.equal(teacher.storage.getItem(key),null);
    teacher.storage.setItem(key,'professional');
    assert.equal(teacher.storage.getItem(key),'professional');
  }
  assert.equal(teacher.storage.getItem(school),'manual school records');
  assert.equal(teacher.storage.eventKey(profile),'qabas-role-data:teacher:'+profile);
  teacher.save({role:'parent',familyAccess:false});
  const parent=load(data);
  assert.equal(parent.storage.getItem(profile),null);
  assert(!parent.storage.keys().some(key=>key.startsWith('qabas-role-data:')));
  parent.storage.setItem(attempts,'family attempt');
  parent.save({familyAccess:true});
  assert.equal(load(data).storage.getItem(attempts),'learner-attempt');
  assert.equal(parent.storage.getItem(attempts),'family attempt');
  assert.equal(data.get('qabas-role-data:parent:'+attempts),'family attempt');
  assert.equal(data.get( profile),'learner');
  assert.equal(data.get('qabas-role-data:teacher:'+profile),'professional');
});

test('classifies shared and role-specific routes including a link with query data',()=>{
  const roles=load(new Map([[preference,JSON.stringify({role:'student'})]]));
  for(const route of ['#qb-teacher','institution','qb-teacher-worksheet','teachers']) {
    assert(!roles.allowed(route,'student'));
    assert(!roles.allowed(route,'parent'));
    assert(roles.allowed(route,'teacher'));
  }
  assert(!roles.allowed('qb-parent-timss8science~example','student'));
  assert(roles.allowed('qb-parent-timss8science~example','parent'));
  for(const role of ['teacher','parent','student'])
    assert(roles.allowed('grade4-science-bank-s2~scope',role));
  assert(!roles.allowed('progress~diagnostic-timss4math','teacher'));
  for(const feature of ['qb-teacher~import','qb-teacher~class','qb-teacher~interventions','learning-hub~banks']){
    assert.deepEqual(['teacher','student','parent'].filter(role=>roles.allowed(feature,role)),['teacher']);
  }
  assert.deepEqual(['teacher','student','parent'].filter(role=>roles.allowed('progress~reports',role)),['parent']);
  assert.equal(roles.level(roles.entry('simulation'),'student'),'simple');
  assert.equal(roles.level(roles.entry('simulation'),'teacher'),'full');
  for(const [route,owner] of [['learning-hub~learn','student'],['learning-hub~test','student'],
    ['learning-hub~discover','student'],['learning-hub~resources','teacher'],['learning-hub~assessment-tools','teacher']]){
    assert.deepEqual(['student','teacher','parent'].filter(role=>roles.allowed('#'+route,role)),[owner]);
    assert.equal(roles.journey(route,owner)[0],route);
  }
});


test('keeps institutional records teacher-only and outside navigation',()=>{
  for(const role of ['teacher','student','parent']){
    const roles=load(new Map([[preference,JSON.stringify({role})]]));
    assert.equal(roles.entry('institution'),undefined);
    assert.ok(roles.visible().every(tool=>tool.route!=='institution'));
    assert.ok(roles.destinations().flat().every(([route])=>route!=='institution'));
    assert.equal(roles.allowed('#institution',role),role==='teacher');
  }
});

test('resolves semester-specific games before falling back to a shared bank route',()=>{
  const roles=load(new Map());
  for(const path of ['timss4science','timss8science'])for(const term of [1,2]){
    const route='science-games-'+path+'-s'+term;
    assert.equal(roles.entry('#'+route)?.route,route);
  }
  assert.equal(roles.entry('#grade4-science-bank-s2~example')?.route,'grade4-science-bank');
});

test('activates a new role in the same document and retains each data namespace',()=>{
  const profile='qabas-pdf-student-v1';
  const data=new Map([[profile,'learner'],[preference,JSON.stringify({role:'student'})]]);
  const roles=load(data);
  const storage=roles.storage;
  const observed=[];
  roles.onChange(()=>observed.push([roles.role,roles.version,roles.realm]));
  assert(roles.activate('teacher'));
  assert.equal(storage.getItem(profile),null);
  storage.setItem(profile,'professional');
  assert(roles.activate('parent'));
  assert.equal(storage.getItem(profile),null);
  storage.setItem(profile,'family');
  assert(roles.activate('student'));
  assert.equal(storage.getItem(profile),'learner');
  assert.equal(data.get('qabas-role-data:teacher:'+profile),'professional');
  assert.equal(data.get('qabas-role-data:parent:'+profile),'family');
  assert.deepEqual(observed,[['teacher',1,'teacher'],['parent',2,'parent'],['student',3,'learner']]);
  assert.equal(roles.activate('unknown'),false);
  assert.equal(load(data).role,'student');
});
