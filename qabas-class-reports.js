/* Teacher report vault and analyses, isolated from the learning progress store. */
((root)=>{
  const {canonical,idKey,idScope,sectionKey,attempt,digest,identity,maxFile,b64,bytes}=QabasReportTransfer;
  const dbName='qabas-teacher-reports-v1';
  const level=row=>QabasReportTransfer.paths.includes(row?.path)?Number(row.path[5]):null;
  const tokens=name=>canonical(name).split(' ').filter(Boolean);
  function classRelation(row,group){
    const stated=sectionKey(group.section), title=sectionKey(group.name);
    // A free-form class title may mention a grade without naming a section.
    const titleSection=/^(?:\d+|[ا-ي])$/u.test(title.section)||/(?:^|\s)(?:الشعبة|شعبة)(?:\s|$)/u.test(canonical(group.name));
    const expected=stated.key?stated:{grade:title.grade,section:titleSection&&title.grade?title.section:''};
    const given=sectionKey(row.student?.section), pathGrade=level(row);
    const grade=expected.grade||title.grade||null;
    const conflicting=Boolean((given.grade&&pathGrade&&given.grade!==pathGrade)||
      (grade&&[given.grade,pathGrade].some(value=>value&&value!==grade))||
      (expected.section&&given.section&&expected.section!==given.section));
    return {conflicting,verified:!conflicting&&!!expected.section&&expected.section===given.section&&
      !!grade&&grade===(given.grade||pathGrade)};
  }
  const bindingKey=profile=>{
    const key=idKey(profile?.id);
    return key?JSON.stringify([idScope(profile.idScope,key),key]):'';
  };
  const rosterIds=(student,scope)=>scope==='local'?[student.id]:scope==='external'?[student.reportId]:[student.id,student.reportId];
  function match(row,group,provenance='confirmed',bindings=[]){
    const profile=identity(row.student), name=canonical(profile.name);
    const section=classRelation(row,group);
    if(section.conflicting)return {reason:'different-class',candidates:[]};
    const roster=group.students||[];
    if(!roster.length)return {reason:'no-roster',candidates:[]};
    const key=idKey(profile.id), scope=idScope(profile.idScope,key);
    const binding=bindings.find(row=>row.key===bindingKey(profile));
    const trusted=key?roster.filter(s=>rosterIds(s,scope).some(value=>idKey(value)===key)||s.id===binding?.student):[];
    const exact=name?roster.filter(s=>canonical(s.name)===name):[];
    const parts=tokens(profile.name);
    const suggestions=exact.length?exact:roster.filter(s=>{
      const names=tokens(s.name);
      return parts.length>1&&parts.filter(p=>names.includes(p)).length>=2;
    });
    if(trusted.length===1&&(!name||exact.includes(trusted[0])||
      (!exact.length&&binding?.student===trusted[0].id&&binding.name===name)))return {student:trusted[0].id,candidates:[]};
    if(trusted.length||key&&exact.length&&scope!=='local')return {reason:'identity-conflict',candidates:[...new Set([...trusted,...suggestions])].map(s=>s.id)};
    if(exact.length>1)return {reason:'ambiguous',candidates:exact.map(s=>s.id)};
    if(provenance==='confirmed'&&parts.length>=3&&exact.length===1&&(!key||section.verified))
      return {student:exact[0].id,candidates:[]};
    const reason=!name||parts.length<3||scope==='local'&&exact.length&&!section.verified?'missing-data':
      provenance==='legacy'?'legacy':'unknown';
    return {reason,candidates:suggestions.map(s=>s.id)};
  }
  const pending=entry=>!entry.student&&entry.reason!=='duplicate';
  function reportMatch(entry,group,bindings){
    if(!entry.attempt)return {reason:'aggregate',candidates:[]};
    const result=match(entry.attempt,group,entry.provenance,bindings);
    if(!entry.attempt.student.name&&entry.filenameHint&&result.reason!=='different-class'){
      result.candidates=group.students.filter(s=>canonical(s.name)===canonical(entry.filenameHint)).map(s=>s.id);
    }
    return result;
  }
  function sameContent(a,b){
    const disagrees=(x,y)=>x!=null&&x!==''&&y!=null&&y!==''&&JSON.stringify(x)!==JSON.stringify(y);
    const left=new Map(a.items.filter(row=>row.id).map(row=>[row.id,row]));
    if(['path','kind','term','phase','correct','wrong'].some(key=>disagrees(a[key],b[key])))return false;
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
      const matching=reportMatch({attempt:row,provenance,filenameHint},group,state.bindings||[]);
      const duplicates=row?.id?state.entries.filter(prior=>prior.attempt?.id===row.id&&
        (matching.student?prior.student===matching.student:pending(prior)&&
          canonical(row.student.name)===canonical(prior.attempt.student.name)&&bindingKey(row.student)===bindingKey(prior.attempt.student)&&
          sectionKey(row.student.section).key===sectionKey(prior.attempt.student.section).key)):[];
      const duplicate=duplicates.find(prior=>sameContent(prior.attempt,row));
      if(duplicate){counts.duplicate++;continue;}
      const correction=duplicates[0];
      const reason=matching.reason||(correction?'correction':!row?.id?'missing-attempt':'');
      state.entries.push({id:unique(),fileKey,fingerprint,reportId:report.id,title:report.title||row?.title||'تقرير تعليمي',
        provenance,attempt:row,batch,student:reason?'':matching.student,reason,candidates:matching.candidates||[],
        filenameHint:filenameHint||'',replaces:correction?.id||''});
      counts[reason?'review':'added']++;
    }
    return counts;
  }
  function rematchState(state,group){
    const effective={...group,section:state.section};
    const known=new Map(), counts={matched:0,duplicate:0,review:0,reasons:{}};
    const key=(entry,student)=>JSON.stringify([student,entry.attempt.id]);
    for(const entry of state.entries)if(entry.student&&entry.attempt?.id)known.set(key(entry,entry.student),entry);
    for(const entry of state.entries.filter(pending)){
      const matching=reportMatch(entry,effective,state.bindings||[]);
      const prior=matching.student&&entry.attempt.id&&known.get(key(entry,matching.student));
      if(prior&&sameContent(prior.attempt,entry.attempt)){
        entry.reason='duplicate';entry.replaces=prior.id;entry.candidates=[];counts.duplicate++;
        continue;
      }
      const reason=matching.reason||(prior?'correction':!entry.attempt?.id?'missing-attempt':'');
      entry.reason=reason;entry.replaces=prior?.id||'';entry.candidates=matching.candidates||[];
      if(reason){
        counts.review++;
        counts.reasons[reason]=(counts.reasons[reason]||0)+1;
      }else{
        entry.student=matching.student;
        known.set(key(entry,matching.student),entry);
        counts.matched++;
      }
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
  const empty=()=>({entries:[],latest:'',section:'',bindings:[]});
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
  const rematch=group=>change(group.id,state=>({state,counts:rematchState(state,group)}));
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
  const removeStudent=(id,student)=>change(id,(state,files)=>{
    state.bindings=(state.bindings||[]).filter(row=>row.student!==student);
    const assigned=new Set(state.entries.filter(row=>row.student===student).map(row=>row.id));
    return discard(state,files,row=>assigned.has(row.id)||row.reason==='duplicate'&&assigned.has(row.replaces));
  });
  const removeClass=id=>change(id,(state,files)=>discard(state,files,()=>true),{removeRecord:true});
  const section=(group,value)=>change(group.id,state=>{
    state.section=identity({section:value}).section;
    return {state,counts:rematchState(state,group)};
  });
  function remember(state,entry,group,student){
    const profile=entry.attempt.student,key=bindingKey(profile),id=idKey(profile.id);
    if(!key||!group)return;
    if(group.students.some(row=>row.id!==student&&rosterIds(row,idScope(profile.idScope,id)).some(value=>idKey(value)===id)))return;
    const bindings=state.bindings||=[];
    const prior=bindings.find(row=>row.key===key);
    if(!prior&&bindings.length<20000)bindings.push({key,student,name:canonical(profile.name)});
  }
  function accept(state,files,entry,student,group,replace){
    if(!entry?.attempt||entry.reason==='duplicate'||(group?
      classRelation(entry.attempt,{...group,section:state.section}).conflicting:entry.reason==='different-class'))throw Error('assignment');
    const prior=entry.attempt.id&&state.entries.find(row=>row.id!==entry.id&&row.student===student&&row.attempt?.id===entry.attempt.id);
    if(prior){
      if(sameContent(prior.attempt,entry.attempt)){
        entry.student='';entry.reason='duplicate';entry.replaces=prior.id;entry.candidates=[];
        remember(state,entry,group,student);
        return 'duplicate';
      }
      if(!replace)throw Error('correction');
      discard(state,files,row=>row.id===prior.id);
      entry.batch='';
    }
    entry.student=student;entry.reason='';entry.candidates=[];entry.replaces='';
    remember(state,entry,group,student);
    return 'assigned';
  }
  function assign(id,rowId,student,replace=false,group){
    return change(id,(state,files)=>{
      if(group&&!group.students.some(row=>row.id===student))throw Error('assignment');
      const entry=state.entries.find(row=>row.id===rowId);
      return accept(state,files,entry,student,group,replace);
    });
  }
  function pendingGroup(entry){
    const profile=entry.attempt?.student;
    const name=canonical(profile?.name);
    if(!entry.attempt?.id||!['no-roster','unknown','identity-conflict'].includes(entry.reason)||tokens(name).length<3)return '';
    return JSON.stringify([entry.reason,name,bindingKey(profile),sectionKey(profile.section).key]);
  }
  function assignGroup(group,rowId,student){
    return change(group.id,(state,files)=>{
      const first=state.entries.find(row=>row.id===rowId&&pending(row));
      const key=first&&pendingGroup(first);
      if(!key||!group.students.some(row=>row.id===student))throw Error('assignment');
      const entries=state.entries.filter(row=>pending(row)&&pendingGroup(row)===key);
      return entries.map(entry=>accept(state,files,entry,student,group,false));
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
    if(backup.format!=='qabas-class-report-backup'||backup.schema!==1||!Array.isArray(backup.classes)||backup.classes.length>30)
      throw Error('backup-format');
    const prepared=[], backupIds=new Set();
    let size=0, skipped=0;
    for(const value of backup.classes){
      const {group,state,files}=value||{};
      if(!group||typeof group.id!=='string'||!/^[\w-]{1,80}$/u.test(group.id)||
         typeof group.name!=='string'||!group.name.trim()||group.name.length>60||!Array.isArray(group.students)||group.students.length>100||
         !Array.isArray(group.archives)||group.archives.length>40||
         !Array.isArray(state?.entries)||state.entries.length>20000||!Array.isArray(files))throw Error('backup-validation');
      if(backupIds.has(group.id))throw Error('backup-validation');
      backupIds.add(group.id);
      if(ids.has(group.id)){skipped++;continue;}
      if(ids.size>=30)throw Error('backup-class-limit');
      const roster=new Set();
      for(const student of group.students){
        if(typeof student?.id!=='string'||!/^[\w-]{1,80}$/u.test(student.id)||student.id in Object.prototype||roster.has(student.id)||
          typeof student.name!=='string'||!student.name.trim()||student.name.length>80)throw Error('backup-student');
        roster.add(student.id);
      }
      if(group.interventions!==undefined){
        const plans=root.QabasClassProgress.planList(group.interventions);
        if(!Array.isArray(group.interventions)||plans.length!==group.interventions.length||
          plans.some(plan=>plan.students.some(id=>!roster.has(id))))throw Error('backup-validation');
        group.interventions=plans;
      }
      function validSession(session){
        return session&&typeof session.phase==='string'&&Array.isArray(session.skills)&&session.skills.length<=20&&
          session.skills.every(skill=>typeof skill==='string'&&skill.length<=500)&&
          (session.measurement==null||QabasReportTransfer.paths.includes(session.measurement.path)&&
            Array.isArray(session.measurement.ids)&&session.measurement.ids.length===session.skills.length&&
            session.measurement.ids.every(id=>typeof id==='string'&&id.length<=140));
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
          reason:identity({id:row.reason}).id,batch:'',replaces:typeof row.replaces==='string'?row.replaces.slice(0,90):'',
          filenameHint:identity({name:row.filenameHint}).name,
          candidates:(Array.isArray(row.candidates)?row.candidates:[]).filter(s=>roster.has(s))};
      });
      const bindings=(Array.isArray(state.bindings)?state.bindings:[]).slice(0,20000).flatMap(row=>
        typeof row?.key==='string'&&row.key.length<=650&&roster.has(row.student)?
          [{key:row.key,student:row.student,name:canonical(row.name)}]:[]);
      const restored={entries,bindings,latest:'',section:identity({section:state.section}).section};
      rematchState(restored,group);
      prepared.push({group,state:restored,originals});
    }
    if(!prepared.length)return {groups:[],skipped};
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
    return {groups:prepared.map(value=>value.group),skipped};
  }
  const api=Object.freeze({get,add,assign,assignGroup,rematch,undo,remove,removeStudent,removeClass,section,file,unique,
    match,sameContent,processFile,rematchState,pending,pendingGroup,exportBackup,restoreBackup});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.QabasClassReports=api;
})(globalThis);
