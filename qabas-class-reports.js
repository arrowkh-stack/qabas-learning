/* Teacher report vault and analyses, isolated from the learning progress store. */
((root)=>{
  const {canonical,attempt,digest,identity,maxFile,b64,bytes}=QabasReportTransfer;
  const dbName='qabas-teacher-reports-v1';
  const verdicts=new Set(['correct','wrong','partial']);
  const grade=value=>{const normalized=canonical(value);return /الثامن|ثامن|(?:^|\s)8(?:\s|$)/u.test(normalized)?8:
    /الرابع|رابع|(?:^|\s)4(?:\s|$)/u.test(normalized)?4:null;};
  const sectionKey=value=>canonical(globalThis.QabasPdfName?.normalize({section:value}).section||value)
    .replace(/^الصف\s+/u,'').replace(/^ال(?=رابع|ثامن)/u,'').replace(/\s+(?:الشعبة|شعبة)\s+/u,' ');
  const level=row=>QabasReportTransfer.paths.includes(row?.path)?Number(row.path[5]):null;
  const tokens=name=>canonical(name).split(' ').filter(Boolean);
  function match(row,group,provenance='confirmed'){
    const profile=identity(row.student), name=canonical(profile.name);
    const section=sectionKey(group.section), given=sectionKey(profile.section);
    const expectedGrade=grade(group.section||group.name);
    const incomingGrade=level(row)||grade(given);
    if((expectedGrade&&[incomingGrade,grade(given)].some(value=>value&&expectedGrade!==value))||
       (section&&given&&section!==given))return {reason:'different-class',candidates:[]};
    const roster=group.students||[];
    const trusted=profile.id?roster.filter(s=>[s.reportId,s.id].includes(profile.id)):[];
    const exact=name?roster.filter(s=>canonical(s.name)===name):[];
    const parts=tokens(profile.name);
    const suggestions=exact.length?exact:roster.filter(s=>{
      const names=tokens(s.name);
      return parts.length>1&&parts.filter(p=>names.includes(p)).length>=2;
    });
    if(trusted.length===1&&(!exact.length||exact.includes(trusted[0])))return {student:trusted[0].id,candidates:[]};
    if(trusted.length||profile.id&&exact.length)return {reason:'identity-conflict',candidates:[...new Set([...trusted,...suggestions])].map(s=>s.id)};
    if(provenance==='confirmed'&&parts.length>=3&&exact.length===1)return {student:exact[0].id,candidates:[]};
    return {reason:exact.length>1?'ambiguous':provenance==='legacy'?'legacy':'unknown',candidates:suggestions.map(s=>s.id)};
  }
  function sameContent(a,b){
    const disagrees=(x,y)=>x!=null&&x!==''&&y!=null&&y!==''&&JSON.stringify(x)!==JSON.stringify(y);
    const left=new Map(a.items.filter(row=>row.id).map(row=>[row.id,row]));
    if(['path','kind','term','correct','wrong'].some(key=>disagrees(a[key],b[key])))return false;
    if(a.possible===b.possible&&disagrees(a.points,b.points))return false;
    return !b.items.some(item=>{
      const prior=left.get(item.id);
      return prior&&['points','possible','hints','answer'].some(key=>disagrees(prior[key],item[key]));
    });
  }
  function processFile(state,extracted,group,batch,fileKey,unique){
    const {report,provenance,fingerprint,filenameHint}=extracted;
    const counts={added:0,duplicate:0,review:0};
    if(state.entries.some(entry=>entry.fingerprint===fingerprint)){
      counts.duplicate++;
      return counts;
    }
    for(const row of report.attempts.length?report.attempts:[null]){
      const matching=row?match(row,group,provenance):{reason:'aggregate',candidates:[]};
      if(row&&!row.student.name&&filenameHint&&matching.reason!=='different-class'){
        matching.candidates=group.students.filter(s=>canonical(s.name)===canonical(filenameHint)).map(s=>s.id);
      }
      const duplicates=row?.id?state.entries.filter(prior=>prior.attempt?.id===row.id&&
        (matching.student?prior.student===matching.student:
          canonical(row.student.name)===canonical(prior.attempt.student.name)&&
          canonical(row.student.section)===canonical(prior.attempt.student.section))):[];
      const duplicate=duplicates.find(prior=>sameContent(prior.attempt,row));
      if(duplicate){counts.duplicate++;continue;}
      const correction=duplicates[0];
      const reason=matching.reason||(correction?'correction':!row?.id?'missing-attempt':'');
      state.entries.push({id:unique(),fileKey,fingerprint,reportId:report.id,title:report.title||row?.title||'تقرير تعليمي',
        provenance,attempt:row,batch,student:reason?'':matching.student,reason,candidates:matching.candidates||[],replaces:correction?.id||''});
      counts[reason?'review':'added']++;
    }
    return counts;
  }
  let database;
  function open(){
    if(!database)database=new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>{
        request.result.createObjectStore('classes');
        request.result.createObjectStore('files');
      };
      request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();database=null;};resolve(request.result);};
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('blocked'));
    }).catch(error=>{database=null;throw error;});
    return database;
  }
  const empty=()=>({entries:[],latest:'',section:''});
  async function change(classId,action,{readonly=false,removeRecord=false}={}){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['classes','files'],readonly?'readonly':'readwrite');
      const classes=tx.objectStore('classes'), files=tx.objectStore('files');
      const request=classes.get(classId);
      let result,error;
      request.onsuccess=()=>{
        const state=request.result||empty();
        try{
          result=action(state,files);
          if(removeRecord)classes.delete(classId);
          else if(!readonly)classes.put(state,classId);
        }catch(e){error=e;tx.abort();}
      };
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(error||tx.error||Error('storage'));
      tx.onerror=()=>reject(tx.error||Error('storage'));
    });
  }
  const get=id=>change(id,state=>state,{readonly:true});
  const unique=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const fileKeyFor=(id,fp)=>id+'/'+fp;
  async function add(group,source,extracted,batch){
    const key=fileKeyFor(group.id,extracted.fingerprint);
    return change(group.id,(state,files)=>{
      const counts=processFile(state,extracted,{...group,section:state.section},batch,key,unique);
      if(counts.added||counts.review){
        state.latest=batch;
        files.put({name:source.name,blob:source.slice(0,source.size,extracted.mime)},key);
      }
      return counts;
    });
  }
  function discard(state,files,predicate){
    const removed=state.entries.filter(predicate);
    state.entries=state.entries.filter(entry=>!predicate(entry));
    const keep=new Set(state.entries.map(entry=>entry.fileKey));
    for(const entry of removed)if(!keep.has(entry.fileKey))files.delete(entry.fileKey);
    return removed.length;
  }
  const undo=id=>change(id,(state,files)=>{
    const latest=state.latest;
    state.latest='';
    return latest?discard(state,files,row=>row.batch===latest):0;
  });
  const remove=(id,rowId)=>change(id,(state,files)=>discard(state,files,row=>row.id===rowId));
  const removeStudent=(id,student)=>change(id,(state,files)=>discard(state,files,row=>row.student===student));
  const removeClass=id=>change(id,(state,files)=>discard(state,files,()=>true),{removeRecord:true});
  const section=(id,value)=>change(id,state=>{state.section=identity({section:value}).section;});
  function assign(id,rowId,student,replace=false){
    return change(id,(state,files)=>{
      const entry=state.entries.find(row=>row.id===rowId);
      if(!entry?.attempt||entry.reason==='different-class')throw Error('assignment');
      const prior=entry.attempt.id&&state.entries.find(row=>row.id!==rowId&&row.student===student&&row.attempt?.id===entry.attempt.id);
      if(prior){
        if(sameContent(prior.attempt,entry.attempt)){
          discard(state,files,row=>row.id===entry.id);return 'duplicate';
        }
        if(!replace)throw Error('correction');
        discard(state,files,row=>row.id===prior.id);
      }
      entry.student=student;entry.reason='';entry.candidates=[];entry.replaces='';entry.batch='';
      return 'assigned';
    });
  }
  async function file(key){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const request=db.transaction('files','readonly').objectStore('files').get(key);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  }
  function evidence(rows,lookup){
    const latest=new Map();
    for(const {attempt:row} of rows){
      if(!row)continue;
      for(const [index,item] of row.items.entries()){
        if(!verdicts.has(item.status)||item.hints||!item.possible||item.points===null)continue;
        const question=item.id&&row.path?lookup(row.path,item.id,row.activity,item.promptKey):null;
        const labels={path:row.path,unit:question?.unit||item.unit||row.unit,lesson:question?.lesson||item.lesson||row.lesson,
          skill:question?.skill||item.skill,content:question?.content||'',cognition:question?.cognition||''};
        const key=[row.path,question?.canonical||item.id||row.id+'-'+index].join('|');
        const previous=latest.get(key);
        if(!previous||(row.date??0)>=(previous.date??0))
          latest.set(key,{...labels,points:item.points,possible:item.possible,date:row.date,attemptId:row.id});
      }
    }
    return [...latest.values()];
  }
  function indicators(rows,axis,lookup){
    const perStudent=new Map();
    for(const row of rows)if(row.student){
      if(!perStudent.has(row.student))perStudent.set(row.student,[]);
      perStudent.get(row.student).push(row);
    }
    const groups=new Map();
    for(const studentRows of perStudent.values()){
      const stats=new Map();
      for(const item of evidence(studentRows,lookup)){
        const label=item[axis];
        if(!label)continue;
        const key=item.path+'|'+label;
        if(!stats.has(key))stats.set(key,{key,path:item.path,label,points:0,possible:0,questions:0,attempts:new Set()});
        const statsRow=stats.get(key);
        statsRow.points+=item.points;statsRow.possible+=item.possible;statsRow.questions++;
        statsRow.attempts.add(item.attemptId);
      }
      for(const [key,item] of stats){
        if(!groups.has(key))groups.set(key,{key,path:item.path,label:item.label,sum:0,students:0,questions:0,attempts:0});
        const value=groups.get(key);
        value.sum+=item.points/item.possible;value.students++;value.questions+=item.questions;value.attempts+=item.attempts.size;
      }
    }
    return [...groups.values()].map(({sum,...row})=>({...row,rate:row.questions>=3?Math.round(sum*100/row.students):null}));
  }
  function trends(rows){
    const result=new Map();
    for(const entry of rows){
      const row=entry.attempt;
      const possible=row?.comparisonPossible??row?.possible,points=row?.comparisonPoints??row?.points;
      if(!entry.student||!row?.date||!row.path||!row.comparable||!possible||points===null)continue;
      const key=[row.path,row.term,row.kind,row.comparable].join('|');
      if(!result.has(key))result.set(key,{title:row.title,points:[]});
      result.get(key).points.push({date:row.date,student:entry.student,rate:Math.round(points*100/possible)});
    }
    return [...result.values()].filter(series=>series.points.length>=2).map(series=>({...series,
      points:series.points.sort((a,b)=>a.date-b.date)}));
  }
  const maxBackup=125*1024*1024;
  async function exportBackup(groups){
    const classes=[];
    let size=0;
    for(const group of groups){
      const state=await get(group.id), files=[];
      for(const key of new Set(state.entries.map(row=>row.fileKey))){
        const original=await file(key);
        if(!original)throw Error('backup-file');
        size+=original.blob.size;
        if(size>maxBackup)throw Error('backup-size');
        files.push({key,name:original.name,type:original.blob.type,data:b64(new Uint8Array(await original.blob.arrayBuffer()))});
      }
      classes.push({group,state,files});
    }
    return new Blob([JSON.stringify({format:'qabas-class-report-backup',schema:1,classes})],{type:'application/json'});
  }
  async function restoreBackup(blob,existing){
    if(!blob||blob.size>maxBackup*1.5)throw Error('backup-size');
    const backup=JSON.parse(await blob.text()), ids=new Set(existing.map(row=>row.id));
    if(backup.format!=='qabas-class-report-backup'||backup.schema!==1||!Array.isArray(backup.classes)||backup.classes.length+ids.size>30)
      throw Error('backup-format');
    const prepared=[];
    let size=0;
    for(const value of backup.classes){
      const {group,state,files}=value||{};
      if(!group||typeof group.id!=='string'||!/^[\w-]{1,80}$/u.test(group.id)||ids.has(group.id)||
         typeof group.name!=='string'||!group.name.trim()||group.name.length>60||!Array.isArray(group.students)||group.students.length>100||
         !Array.isArray(group.archives)||group.archives.length>40||
         !Array.isArray(state?.entries)||state.entries.length>20000||!Array.isArray(files))throw Error('backup-validation');
      const roster=new Set();
      for(const student of group.students){
        if(typeof student?.id!=='string'||!/^[\w-]{1,80}$/u.test(student.id)||student.id in Object.prototype||roster.has(student.id)||
          typeof student.name!=='string'||!student.name.trim()||student.name.length>80)throw Error('backup-student');
        roster.add(student.id);
      }
      function validSession(session){
        return session&&typeof session.phase==='string'&&Array.isArray(session.skills)&&session.skills.length<=20&&
          session.skills.every(skill=>typeof skill==='string'&&skill.length<=80);
      }
      const statuses=['correct','wrong','unassessed','absent'];
      const values=list=>Array.isArray(list)&&list.length<=20&&list.every(mark=>statuses.includes(mark));
      if(group.current!==null&&group.current!==undefined&&(!validSession(group.current)||!group.current.marks||
        !Object.values(group.current.marks).every(values)))throw Error('backup-session');
      if(!group.archives.every(item=>validSession(item)&&Number.isFinite(item.date)&&Array.isArray(item.students)&&item.students.length<=100&&
        item.students.every(student=>typeof student.name==='string'&&student.name.length<=80&&values(student.values))&&
        (item.supportPlans===undefined||item.supportPlans&&Object.values(item.supportPlans).every(plan=>typeof plan==='string'&&plan.length<=2400))))
        throw Error('backup-archive');
      ids.add(group.id);
      const keys=new Set(), originals=[];
      for(const file of files){
        if(!file||typeof file.key!=='string'||!file.key.startsWith(group.id+'/')||keys.has(file.key)||
           !['application/pdf','application/json'].includes(file.type)||typeof file.data!=='string'||file.data.length>maxFile*1.4)throw Error('backup-file');
        const data=bytes(file.data);
        size+=data.length;
        if(size>maxBackup||data.length>maxFile||file.key!==fileKeyFor(group.id,await digest(data)))throw Error('backup-integrity');
        originals.push({key:file.key,name:identity({name:file.name}).name,blob:new Blob([data],{type:file.type})});keys.add(file.key);
      }
      const entryIds=new Set();
      const entries=state.entries.map(row=>{
        const report=row?.attempt?attempt(row.attempt):null;
        if(!row||!keys.has(row.fileKey)||row.student&&!roster.has(row.student)||row.attempt&&!report||
           typeof row.id!=='string'||!row.id||row.id.length>90||entryIds.has(row.id))throw Error('backup-entry');
        entryIds.add(row.id);
        return {id:row.id,fileKey:row.fileKey,fingerprint:row.fileKey.slice(group.id.length+1),
          title:identity({name:row.title}).name,attempt:report,student:row.student||'',
          provenance:row.provenance==='confirmed'?'confirmed':'legacy',reportId:identity({id:row.reportId}).id,
          reason:identity({id:row.reason}).id,batch:'',replaces:'',
          candidates:(Array.isArray(row.candidates)?row.candidates:[]).filter(s=>roster.has(s))};
      });
      prepared.push({group,state:{entries,latest:'',section:identity({section:state.section}).section},originals});
    }
    const db=await open();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(['classes','files'],'readwrite');
      const classes=tx.objectStore('classes'),files=tx.objectStore('files');
      for(const {group,state,originals} of prepared){
        classes.add(state,group.id);
        for(const original of originals)files.add(original,original.key);
      }
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error);
    });
    return prepared.map(value=>value.group);
  }
  const api=Object.freeze({get,add,assign,undo,remove,removeStudent,removeClass,section,file,unique,
    match,sameContent,processFile,indicators,trends,evidence,exportBackup,restoreBackup});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.QabasClassReports=api;
})(globalThis);
