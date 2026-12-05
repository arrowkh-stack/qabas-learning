(() => {
  let catalog;
  const roles=globalThis.QabasRoles;
  function service(dataStorage, scoped=false) {
  const format='qabas-learning-progress', schema=3, release='2026-12-03-family-progress';
  const maxBytes=2*1024*1024, prefix='qabas-next-v1-';
  const journalKey='qabas-transfer-journal-v1', undoKey='qabas-transfer-undo-v1';
  const paths=['timss4math','timss4science','timss8math','timss8science'];
  const keys={attempts:'qabas-learning-attempts-v1',evidence:prefix+'evidence',reviews:prefix+'reviews',
    labs:prefix+'lab-log', labHistory:prefix+'lab-history', resume:prefix+'lesson-resume',subject:prefix+'last-subject'};
  const gameTypes={treasures:['pearls-v1:',':run-v14-audit1'],drive:['bahrain-drive-v1:',':drive-audit1'],...globalThis.QabasScienceGames?.keys};
  const draftPattern=/^qabas-next-v1-draft-(timss[48](?:math|science))-(simulation|games)-([012])-(short|full|diagnostic|filtered|skills(?:-games)?)$/;
  const kinds=['short','full','diagnostic','filtered','skills','skills-practice','skills-games'];
  const sources=['practice','daily','games',...kinds,'simulation','review','lesson','independent','reasoning','example','guided','prerequisite','lab','bank'];
  const gameKey=id=>'qabas-transfer-game-v1-'+id;
  const claimedKey=id=>'qabas-transfer-game-used-v1-'+id;
  const activeKey=id=>'qabas-transfer-active-profile-'+id;
  const record=x=>x && typeof x==='object' && !Array.isArray(x);
  const own=(x,k)=>Object.hasOwn(x,k);
  const integer=(n,min=0,max=1000000)=>Number.isInteger(n)&&n>=min&&n<=max;
  const numeric=(n,min=0,max=1000000)=>Number.isFinite(n)&&n>=min&&n<=max;
  const stamp=n=>integer(n,0,8640000000000000);
  const idValue=s=>typeof s==='string' && s.length<=180 && /^[\p{L}\p{M}\p{N}_: .–،()\-+/]+$/u.test(s);
  const list=(x,max=25000)=>Array.isArray(x)&&x.length<=max;
  const values=(x,f,max)=>list(x,max)?x.filter(f):[];
  const union=(a=[],b=[])=>[...new Set([...a,...b])];

  function failure(code) { const error=new Error(code); error.code=code; return error; }
  function parse(raw,fallback) {
    if (raw===null) return fallback;
    try { return JSON.parse(raw) ?? fallback; } catch { throw failure('local'); }
  }
  const read=(key,fallback)=>parse(dataStorage.getItem(key),fallback);
  const canonical=value=>Array.isArray(value)?'['+value.map(canonical).join(',')+']':record(value)
    ?'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}'
    :JSON.stringify(value ?? null);
  async function checksum(value) {
    if (!globalThis.crypto?.subtle) throw failure('secure');
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(value)));
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  const safePath=value=>paths.includes(value);
  const knownSkill=(path,key)=>idValue(key) && catalog?.skill(path,key);
  const knownQuestion=(path,key)=>idValue(key) && catalog?.question(path,key);
  const pickNumbers=(source,result,names,max=1000000)=>{
    for (const name of names) if (numeric(source[name],0,max)) result[name]=source[name];
    return result;
  };
  function attemptId(row) {
    return [row.id,row.mode,row.date,row.kind||'',row.semester??'',row.score,row.total,
      [...(row.assessed||[])].sort((a,b)=>a-b).join(','),[...(row.missed||[])].sort((a,b)=>a-b).join(','),
      row.points??'',row.pointsEarned??''].join('|');
  }
  function attempt(row) {
    if (!record(row)||!safePath(row.id)||!['practice','simulation','daily','games'].includes(row.mode)||!stamp(row.date)
      ||!integer(row.total,1,3000)||!integer(row.score,0,row.total)||!list(row.missed,3000)) return null;
    const skillIndex=i=>integer(i,0,Math.max(-1,(catalog?.skillCount(row.id)||0)-1));
    if (!row.missed.every(skillIndex) || (own(row,'assessed')&&(!list(row.assessed,3000)||!row.assessed.every(skillIndex)))) return null;
    const item={id:row.id,mode:row.mode,date:row.date,score:row.score,total:row.total,missed:union(row.missed)};
    if (row.assessed) item.assessed=union(row.assessed);
    if (kinds.includes(row.kind)) item.kind=row.kind;
    if (integer(row.semester,0,2)) item.semester=row.semester;
    if (list(row.selectedSkills,3000)) item.selectedSkills=union(row.selectedSkills.filter(k=>knownSkill(row.id,k)));
    if (list(row.skillResults,3000)) item.skillResults=row.skillResults.flatMap(skill=>{
      const label=knownSkill(row.id,skill?.key);
      if (!label ||
        !integer(skill.total,1,3000)||!numeric(skill.max)||!numeric(skill.points,0,skill.max)) return [];
      const result={key:skill.key,label,total:skill.total,points:skill.points,max:skill.max,
        evidence:integer(skill.evidence,0,3000)?skill.evidence:0};
      if(['master','reinforce','support','thin','neutral'].includes(skill.level)) result.level=skill.level;
      if (integer(skill.masteryCorrect,0,result.evidence)) result.masteryCorrect=skill.masteryCorrect;
      if (typeof skill.profile==='string'&&skill.profile.length<=12000&&
        catalog?.diagnosticProfile?.(row.id,skill.profile)) result.profile=skill.profile;
      return [result];
    });
    for (const name of ['points','evaluatedTotal','presented']) if (numeric(row[name],0,3000)) item[name]=row[name];
    if (integer(row.durationMs,0,Number.MAX_SAFE_INTEGER)) item.durationMs=row.durationMs;
    if (numeric(row.pointsPossible) && numeric(row.pointsEarned,0,row.pointsPossible)) {
      item.pointsPossible=row.pointsPossible; item.pointsEarned=row.pointsEarned;
    }
    const session=row.comparisonSession, mastery=globalThis.QabasMastery;
    if (mastery && record(session) && session.date===item.date &&
        ['skills','diagnostic','short','full','filtered','practice'].includes(session.source) &&
        typeof session.signature==='string' && /^[a-f0-9]{8}$/.test(session.signature) &&
        list(session.keys,9000) && new Set(session.keys).size>=mastery.minimum &&
        session.keys.every(key=>typeof key==='string'&&/^[a-f0-9]{8}$/.test(key)) &&
        numeric(session.possible,1,1000000) && numeric(session.points,0,session.possible)) {
      item.comparisonSession={signature:session.signature,keys:union(session.keys),date:session.date,
        points:session.points,possible:session.possible,source:session.source};
      const validLabels={content:mastery.framework[item.id].content.map(([label])=>label),cognition:mastery.levels};
      if(list(session.profile,120)) item.comparisonSession.profile=session.profile.flatMap(entry=>
        record(entry)&&(entry.axis==='skill'?knownSkill(item.id,entry.label):Object.hasOwn(validLabels,entry.axis)&&validLabels[entry.axis].includes(entry.label))&&
        numeric(entry.possible,1,session.possible)&&numeric(entry.points,0,entry.possible)?
          [{axis:entry.axis,label:entry.label,points:entry.points,possible:entry.possible}]:[]);
    }
    item.transferId=attemptId(item);
    return item;
  }
  const evidenceId=row=>[row.path,row.item,row.date,row.origin].join('|');
  function evidence(row) {
    if (!record(row)||!safePath(row.path)||!stamp(row.date)||typeof row.correct!=='boolean'
      ||!knownQuestion(row.path,row.item)||!sources.includes(row.origin)) return null;
    const skill=catalog.questionSkill(row.path,row.item);
    if (!knownSkill(row.path,skill)) return null;
    const item={path:row.path,item:row.item,skill,date:row.date,origin:row.origin,correct:row.correct,hint:row.hint===true||integer(row.hints,1,4),
      ...(integer(row.hints,1,4)?{hints:row.hints}:{})};
    if (numeric(row.max,1)&&numeric(row.points,0,row.max)) { item.max=row.max; item.points=row.points; }
    item.transferId=evidenceId(item);
    return item;
  }
  function reviews(input) {
    if (!record(input)) return {};
    return Object.fromEntries(Object.values(input).flatMap(row=>{
      if (!record(row)||!safePath(row.path)||!knownQuestion(row.path,row.source)||!stamp(row.due)||!stamp(row.wrongDate)) return [];
      const skill=knownSkill(row.path,row.skill)?row.skill:catalog.questionSkill(row.path,row.source);
      if (!knownSkill(row.path,skill)) return [];
      const ids=key=>union(values(row[key],id=>knownQuestion(row.path,id),3000));
      return [[row.path+'|'+skill,{path:row.path,skill,source:row.source,wrongDate:row.wrongDate,due:row.due,
        correctIds:ids('correctIds'),missedItems:ids('missedItems'),resolved:row.resolved===true && ids('correctIds').length>=3}]];
    }));
  }
  const labs=input=>Object.fromEntries(paths.flatMap(path=>{
    const rows=union(values(input?.[path],i=>integer(i,0,50)&&catalog?.lab(path,i),51));
    return rows.length?[[path,rows]]:[];
  }));
  function labEntry(row) {
    if (!record(row)||!safePath(row.path)||!stamp(row.date)) return null;
    if (row.lab===undefined) return integer(row.trial,0,50)&&catalog?.lab(row.path,row.trial)?
      {path:row.path,date:row.date,trial:row.trial}:null;
    const reference=Object.hasOwn(globalThis.QabasLabIdentity||{},row.lab)?globalThis.QabasLabIdentity[row.lab]:null;
    if (!reference||reference.path!==row.path||reference.lesson!==row.lesson||
        !integer(row.sessionOrdinal,1,1000000)||!integer(row.durationMs,0,86400000)||
        !integer(row.comparisons,2,12)||!integer(row.checks,1,3)||
        typeof row.correct!=='boolean'||typeof row.firstCorrect!=='boolean'||
        (row.checks===1&&row.firstCorrect!==row.correct)||(row.checks>1&&row.firstCorrect)) return null;
    const {path,date,lab,lesson,sessionOrdinal,durationMs,comparisons,checks,correct,firstCorrect}=row;
    const result={path,date,lab,lesson,sessionOrdinal,durationMs,comparisons,checks,correct,firstCorrect};
    const report=row.report;
    if(record(report)&&Array.isArray(report.readings)&&report.readings.length===comparisons) {
      const readings=report.readings.flatMap(reading=>{
        if(!record(reading)||!Array.isArray(reading.values)||reading.values.length<1||reading.values.length>12||
           !reading.values.every(value=>integer(value,-1000000,1000000))) return [];
        const marks=reading.marks;
        return [{values:reading.values.slice(),...(lab==='wave'&&Array.isArray(marks)&&marks.length===2&&
          marks.every(value=>Number.isFinite(value)&&value>=0&&value<=24)?{marks:marks.slice()}: {})}];
      });
      const responses=report.responses;
      const hasResponses=Array.isArray(responses)&&responses.length===checks&&checks<=2&&
        responses.every(answer=>integer(answer,0,3));
      if(readings.length===comparisons) result.report={readings,
        conclusion:typeof report.conclusion==='string'?report.conclusion.trim().slice(0,200):'',
        ...(hasResponses?{responses:responses.slice()}: {})};
    }
    return result;
  }
  const labId=row=>row.lab?[row.path,row.lab,row.date,row.sessionOrdinal].join('|'):[row.path,row.date,row.trial].join('|');
  const resume=row=>record(row)&&safePath(row.path)&&knownSkill(row.path,row.skill)?{path:row.path,skill:row.skill}:null;
  function draft(key,row) {
    const match=draftPattern.exec(key);
    if (!match||!record(row)||!list(row.variants,3000)||!row.variants.length||!stamp(row.startedAt)||!stamp(row.updated)
      || Date.now()-row.updated>604800000||!integer(row.i,0,row.variants.length-1)) return null;
    const path=match[1], kind=match[4], variants=[];
    const answers=[];
    for (const [i,variant] of row.variants.entries()) {
      const q=knownQuestion(path,variant?.id);
      if (!q || variant.version!==(q.version||1)) return null;
      const entry={id:q.id,version:variant.version};
      if (q.options) {
        if (!Array.isArray(variant.order)||variant.order.length!==q.options.length||
          new Set(variant.order).size!==q.options.length||variant.order.some(n=>!integer(n,0,q.options.length-1))) return null;
        entry.order=variant.order;
      }
      variants.push(entry);
      const answer=row.answers?.[i];
      answers.push(q.options&&integer(answer,0,q.options.length-1)?answer:
        typeof answer==='string'&&/^[0-9٠-٩۰-۹\s+−.٫/%()-]{1,100}$/.test(answer)?answer:null);
    }
    const result={variants,answers,hints:variants.map((_,i)=>integer(row.hints?.[i],0,4)?row.hints[i]:0),i:row.i,startedAt:row.startedAt,updated:row.updated,
      limit:kind==='full'?1800000:0};
    if (kind==='filtered') {
      if (typeof row.scopeKey!=='string'||row.scopeKey.length>1000) return null;
      const params=new URLSearchParams(row.scopeKey);
      if ([...params].some(([k,v])=>!['chapter','lesson','cognitive','domain','count','term','skill','scope','level','type','origin'].includes(k)||!idValue(v))) return null;
      result.scopeKey=params.toString();
    }
    if (kind==='skills'||kind==='skills-games') {
      if (typeof row.skillsRoute!=='string'||!row.skillsRoute.startsWith('qb-skills-'+(kind==='skills'?'run':'games')+'-'+path+'~')) return null;
      const params=new URLSearchParams(row.skillsRoute.split('~',2)[1]);
      let skills;
      try { skills=JSON.parse(params.get('skills')); } catch { return null; }
      if (!list(skills,3000)||skills.some(k=>!knownSkill(path,k))) return null;
      const scope=catalog.skills(path,params.toString());
      result.scopeKey=scope.key;
      if (result.scopeKey!==row.scopeKey || variants.some(variant=>!scope.skills.includes(catalog.questionSkill(path,variant.id)))) return null;
      result.skillsRoute=scope.route(kind);
      pickNumbers(row,result,['stars','streak','bestStreak'],10000);
    }
    return result;
  }
  function stages(input) {
    return Object.fromEntries(Object.entries(record(input)?input:{}).flatMap(([i,value])=>
      /^[0-5]$/.test(i)&&record(value)&&integer(value.best,0,100)&&typeof value.done==='boolean'?
      [[i,{best:value.best,done:value.done}]]:[]));
  }
  const questionRef=q=>{
    if(!q||!integer(q.j,0,5)||!integer(q.k,0,140)) return null;
    const ref={j:q.j,k:q.k};
    if(integer(q.hintsUsed,1,3)) ref.hintsUsed=q.hintsUsed;
    const order=Array.isArray(q.choiceOrder)&&q.choiceOrder.every(value=>typeof value==='string')&&Array.isArray(q.opts)?
      q.choiceOrder.map(value=>[q.a,...q.opts].indexOf(value)):q.order;
    if(list(order,4)&&order.length>=2&&new Set(order).size===order.length&&order.every(value=>integer(value,0,order.length-1))) ref.order=order;
    return ref;
  };
  function gameRun(row,legacy=false) {
    const drive=row?.schema===2&&/^(?:timss4math-drive|science-timss[48]science-[12]-drive)$/.test(row.scope)&&
      ['drive','question','feedback'].includes(row.phase);
    const feedback=drive&&row.phase==='feedback';
    if (!record(row)||!list(row.queue,800)||!row.queue.length||!integer(row.i,0,row.queue.length-1)
      ||!integer(row.energy,feedback||row.remedial===true?0:1,3)||!stamp(row.started)||!list(row.selection,6)
      ||!row.selection.every(i=>integer(i,0,5))) return null;
    const queue=row.queue.map(questionRef);
    if (queue.includes(null)||queue.some(q=>!row.selection.includes(q.j))) return null;
    const logs=items=>values(items,item=>questionRef(item?.q)&&typeof item.ok==='boolean',1600).map(item=>({
      q:questionRef(item.q),ok:item.ok,
      ...(integer(item.hints,1,3)?{hints:item.hints}:{}),
      ...(legacy&&Array.isArray(item.q.opts)&&item.value===item.q.a||item.correctChoice===true?{correctChoice:true}:{}),
      choice:legacy?(Array.isArray(item.q.opts)?item.q.opts.indexOf(item.value):-1):integer(item.choice,-1,40)?item.choice:-1,
      ...((typeof item.value==='string'||typeof item.value==='number')&&/^[0-9٠-٩۰-۹\s+−.٫/%()-]{1,60}$/.test(String(item.value))?{value:String(item.value)}:{})}));
    const log=logs(row.log);
    if (log.length!==row.i+Number(feedback)) return null;
    const safe={selection:row.selection,queue,log,i:row.i,energy:row.energy,started:row.started,
      hits:0,totalCrystals:0,batchCollected:0,
      attempts:logs(row.attempts),mode:'learn'};
    if(drive){
      const current=row.queue[row.i];
      const choice=legacy?[current.a,...(current.opts||[])].indexOf(row.choice):row.draftChoice;
      Object.assign(safe,{schema:2,scope:row.scope,phase:row.phase,fallQuestion:row.fallQuestion===true,
        mode:row.mode==='test'?'test':'learn'});
      if(integer(row.playedMs,0,Number.MAX_SAFE_INTEGER)) safe.playedMs=row.playedMs;
      if(numeric(row.speed,0,100/.42)) safe.speed=row.speed;
      if(numeric(row.inv,0,10)) safe.inv=row.inv;
      if(row.phase==='question'&&integer(choice,0,3)) safe.draftChoice=choice;
      if(row.phase==='question'&&typeof row.input==='string'&&/^[0-9٠-٩۰-۹\s+−.٫/%()-]{1,60}$/.test(row.input)) safe.input=row.input;
    } else {
      if(row.pendingQuestion===true) safe.pendingQuestion=true;
      if(row.fallQuestion===true) safe.fallQuestion=true;
      if(numeric(row.speed,0,100/.42)) safe.speed=row.speed;
    }
    if(row.remedial===true) {
      const baseQueue=values(row.baseQueue,ref=>questionRef(ref),800).map(questionRef);
      if (!baseQueue.length||!queue.every(q=>baseQueue.some(base=>base.j===q.j&&base.k===q.k))) return null;
      safe.remedial=true;
      safe.baseQueue=baseQueue;
      safe.first=logs(row.first);
    }
    pickNumbers(row,safe,['hits','totalCrystals','check','batchCollected','position','distance','stageIndex','finish']);
    if (numeric(row.lane,-2,2)) safe.lane=row.lane;
    if (list(row.savedGemIds,2000)) safe.savedGemIds=row.savedGemIds.filter(x=>typeof x==='string'&&/^\d{1,4}:\d{1,2}$/.test(x));
    if (list(row.objects,5000)) safe.objects=row.objects.filter(x=>numeric(x?.z)&&numeric(x.x,-2,2)&&
      ['gem','car','cone'].includes(x.type)&&typeof x.taken==='boolean').map(({z,x,type,taken})=>({z,x,type,taken}));
    return safe;
  }
  const activityKey=key=>key+':activity-v1';
  const gameActivity=row=>{
    if (!record(row)||!stamp(row.started)||!stamp(row.date)||row.date<row.started||
      !integer(row.total,1,800)||!integer(row.score,0,row.total)) return null;
    const skills=values(row.skills,item=>integer(item?.stage,0,5)&&integer(item.total,1,row.total)&&
      integer(item.score,0,item.total),6).map(({stage,score,total})=>({stage,score,total}));
    const items=values(row.items,item=>idValue(item?.id)&&integer(item.stage,0,5)&&typeof item.ok==='boolean'&&
      integer(item.hints,0,3),800).map(({id,stage,ok,hints,promptKey})=>({id,stage,ok,hints,
      ...(typeof promptKey==='string'&&/^[0-9a-f]{8}$/.test(promptKey)?{promptKey}:{})}));
    return {started:row.started,date:row.date,score:row.score,total:row.total,skills,
      ...(integer(row.durationMs,0,Number.MAX_SAFE_INTEGER)?{durationMs:row.durationMs}:{}),
      ...(items.length===row.total&&new Set(items.map(item=>item.id)).size===items.length?{items}:{})};
  };
  function gameHistory(input) {
    const rows=values(input,record,3000).map(gameActivity).filter(Boolean);
    const recent=new Map();
    for (const row of rows) if (!recent.has(row.started)||recent.get(row.started).date<row.date) recent.set(row.started,row);
    return [...recent.values()].sort((a,b)=>b.date-a.date);
  }
  function recordGame(id,profile,run) {
    if (!own(gameTypes,id)||!profileKey(profile,id)||!QabasPrivacyData.canWrite(activityKey(profile))) return;
    const row=gameActivity(run);
    if (!row) return;
    try { dataStorage.setItem(activityKey(profile),JSON.stringify(gameHistory([row,...gameHistory(read(activityKey(profile),[]))
      .filter(item=>item.started!==row.started)].slice(0,3000)))); } catch { /* Keep the game playable. */ }
  }
  function mergeGame(a,b) {
    const results={...a?.stages};
    for (const [i,row] of Object.entries(b?.stages||{})) {
      const prior=results[i];
      results[i]={done:row.done||prior?.done===true,best:Math.max(row.best,prior?.best||0)};
    }
    const first=a?.run, second=b?.run;
    const newerProgress=()=>{
      if(first.schema===2&&second.schema===2){
        return second.attempts.length!==first.attempts.length?second.attempts.length>first.attempts.length:
          (second.playedMs||0)>(first.playedMs||0);
      }
      return second.i>first.i;
    };
    const run=!first||second&&(second.started>first.started || second.started===first.started&&newerProgress())?second:first;
    const history=gameHistory([...(a?.history||[]),...(b?.history||[])].sort((x,y)=>y.date-x.date).slice(0,3000));
    return {stages:results,...(history.length?{history}:{}),...(run?{run,version:(run===second?b:a).version}:{})};
  }
  function gamePayload(id,row) {
    if (!record(row)) return null;
    const result={stages:stages(row.stages)};
    const run=row.version===gameTypes[id][1]?gameRun(row.run):null;
    if (run&&(run.schema!==2||run.scope===(id==='drive'?'timss4math-drive':id))) {
      result.run=run; result.version=row.version;
    }
    const history=gameHistory(row.history);
    if (history.length) result.history=history;
    return Object.keys(result.stages).length||run||history.length?result:null;
  }
  const profileKey=(key,id)=>{
    try {
      if (!key?.startsWith(gameTypes[id][0])) return false;
      const names=JSON.parse(key.slice(gameTypes[id][0].length));
      return list(names,2)&&names.length===2&&names.every(x=>typeof x==='string'&&x.trim().length>0);
    } catch { return false; }
  };
  function sourceGame(id,storageKeys) {
    const [base,version]=gameTypes[id];
    const stored=gamePayload(id,read(gameKey(id),null));
    const candidates=union(storageKeys.flatMap(k=>k.startsWith(base)&&k.endsWith(version)?
      [k.slice(0,-version.length)]:k.startsWith(base)?[k]:[])).filter(k=>profileKey(k,id));
    const selected=dataStorage.getItem(activeKey(id));
    const profile=candidates.includes(selected)?selected:candidates.length===1?candidates[0]:null;
    if (!profile) return {data:stored,ambiguous:candidates.length>1};
    const local={stages:stages(read(profile,{})),version,run:gameRun(read(profile+version,null),true),
      history:gameHistory(read(activityKey(profile),[]))};
    const data=mergeGame(local,stored);
    return {data:gamePayload(id,data),ambiguous:false};
  }
  function collect() {
    const storageKeys=dataStorage.keys?.() || Array.from({length:dataStorage.length},(_,i)=>dataStorage.key(i)).filter(Boolean);
    const data={attempts:values(read(keys.attempts,[]),record).map(attempt).filter(Boolean),
      evidence:values(read(keys.evidence,[]),record).map(evidence).filter(Boolean),
      reviews:reviews(read(keys.reviews,{})),labs:labs(read(keys.labs,{})),
      labHistory:values(read(keys.labHistory,[]),record,25000).map(labEntry).filter(Boolean),
      resume:resume(read(keys.resume,null)),subject:read(keys.subject,null),drafts:{},games:{}};
    if (!safePath(data.subject)) data.subject=null;
    let skipped=0;
    for (const key of storageKeys.filter(k=>draftPattern.test(k))) {
      const raw=read(key,null);
      const ready=draft(key,raw);
      if (ready) data.drafts[key]=ready;
      else if (raw) skipped++;
    }
    for (const id of Object.keys(gameTypes)) {
      const {data:game,ambiguous}=sourceGame(id,storageKeys);
      if (game) data.games[id]=game;
      if (ambiguous) skipped++;
    }
    return {data,skipped};
  }
  function summary(data) {
    const evidenceSkills=new Set([...data.evidence.map(e=>e.path+'|'+e.skill),
      ...Object.values(data.reviews).map(row=>row.path+'|'+row.skill)]);
    const mastery=catalog?.mastery(data)||{lessons:0,skills:0};
    return {lessons:mastery.lessons, practice:data.attempts.filter(x=>x.mode==='practice'||x.mode==='daily').length,
      exams:data.attempts.filter(x=>x.mode==='simulation').length, mastery:mastery.skills,
      evidence:data.evidence.length, skills:evidenceSkills.size, reviews:Object.keys(data.reviews).length,
      labs:Object.values(data.labs).reduce((n,rows)=>n+rows.length,0)+(data.labHistory?.filter(row=>row.lab).length||0), games:Object.keys(data.games).length,
      stages:Object.values(data.games).reduce((n,g)=>n+Object.values(g.stages).filter(s=>s.done).length,0),
      resumed:Object.keys(data.drafts).length+Number(!!data.resume)+Object.values(data.games).filter(g=>g.run).length};
  }
  const hasProgress=data=>!!(data.attempts.length||data.evidence.length||Object.keys(data.reviews).length||
    Object.keys(data.labs).length||data.labHistory?.length||data.resume||Object.keys(data.drafts).length||Object.keys(data.games).length);
  async function createBackup(data=collect().data) {
    if (!hasProgress(data)) throw failure('empty');
    const packet={format,schema,release,created:new Date().toISOString(),data};
    const file={...packet,checksum:await checksum(packet)};
    const text=JSON.stringify(file);
    if (new TextEncoder().encode(text).length>maxBytes) throw failure('size');
    const now=new Date(), date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    return {text,name:'Qabas-Progress-Backup-'+date+'.json'};
  }
  async function openBackup(file) {
    if (!file || !/\.json$/i.test(file.name)|| (file.type&&!['application/json','text/plain','application/octet-stream'].includes(file.type))) throw failure('format');
    if (!file.size||file.size>maxBytes) throw failure('size');
    let input;
    try { input=JSON.parse((await file.text()).replace(/^\uFEFF/,''),(key,value)=>{
      if (/^(?:__proto__|constructor|prototype|name|fullName|studentName|className|classes|students|roster|email|phone|token|password|secret|session|response)$/i.test(key)) throw failure('format');
      return value;
    }); } catch(error) { throw failure(error.code||'damaged'); }
    if (!record(input)||input.format!==format) throw failure('format');
    if (![1,2,schema].includes(input.schema)) throw failure('version');
    const {checksum:hash,...packet}=input;
    if (!record(input.data)||!/^[a-f0-9]{64}$/.test(hash)||typeof input.created!=='string'||
      !Number.isFinite(Date.parse(input.created))||
      (input.schema===schema&&(typeof input.release!=='string'||!/^[a-z0-9-]{1,80}$/i.test(input.release)))) throw failure('format');
    if (await checksum(packet)!==hash) throw failure('damaged');
    const x=input.data;
    if (Object.keys(x).some(k=>!['attempts','evidence','reviews','labs','labHistory','resume','subject','drafts','games'].includes(k))||
      !list(x.attempts||[])||!list(x.evidence||[])||!list(x.labHistory||[])||!record(x.reviews||{})||!record(x.labs||{})||
      !record(x.drafts||{})||!record(x.games||{})) throw failure('format');
    const data={attempts:(x.attempts||[]).map(attempt).filter(Boolean),evidence:(x.evidence||[]).map(evidence).filter(Boolean),
      reviews:reviews(x.reviews),labs:labs(x.labs),labHistory:(x.labHistory||[]).map(labEntry).filter(Boolean),resume:resume(x.resume),subject:safePath(x.subject)?x.subject:null,drafts:{},games:{}};
    let skipped=(x.attempts?.length||0)-data.attempts.length+(x.evidence?.length||0)-data.evidence.length+
      (x.labHistory?.length||0)-data.labHistory.length+Object.keys(x.reviews||{}).length-Object.keys(data.reviews).length+(x.resume&&!data.resume?1:0);
    for (const [key,row] of Object.entries(x.drafts||{})) {
      const ready=draft(key,row);
      if (ready) data.drafts[key]=ready;
      else skipped++;
    }
    for (const [id,row] of Object.entries(x.games||{})) {
      const safe=own(gameTypes,id)?gamePayload(id,row):null;
      if (safe) data.games[id]=safe;
      if (!safe||row.run&&!safe.run) skipped++;
    }
    if (!hasProgress(data)) throw failure(skipped?'version':'empty');
    return {created:input.created,data,skipped};
  }

  function mergeReview(a,b) {
    if (!record(a)||!Array.isArray(a.correctIds)||!stamp(a.wrongDate)||!stamp(a.due)) return b;
    const latest=(b.wrongDate||0)>(a.wrongDate||0)?b:a;
    const same=a.wrongDate===b.wrongDate;
    const correctIds=same?union(a.correctIds,b.correctIds):latest.correctIds;
    return {...latest,correctIds,missedItems:union(values(a.missedItems,idValue,3000),b.missedItems),
      due:same?Math.min(a.due,b.due):latest.due,resolved:correctIds.length>=3};
  }
  function changesFor(data) {
    const changes=[], counts={added:0,existing:0,drafts:0,games:0};
    function merge(key,fallback,maker) {
      const before=dataStorage.getItem(key), current=parse(before,fallback);
      const after=JSON.stringify(maker(current));
      if ((before===null && after===JSON.stringify(fallback)) || after===before) return;
      changes.push({key,before,after});
    }
    const addList=(name,identity,portable,reconcile)=>{
      if (!data[name]?.length) return;
      merge(keys[name],[],current=>{
        if (!Array.isArray(current)) throw failure('local');
        const next=[...current];
        let changed=false;
        const known=new Map();
        for(const [i,row] of current.entries()) {
          const valid=portable(row);
          if(valid) known.set(identity(valid),i);
        }
        for(const item of data[name]){
          const key=identity(item), i=known.get(key);
          if(i===undefined){
            known.set(key,next.length);
            next.push(item);
            changed=true;
            counts.added++;
          } else {
            const updated=reconcile?.(next[i],item);
            if(updated){
              next[i]=updated;
              changed=true;
              counts.added++;
            } else counts.existing++;
          }
        }
        return changed?next.sort((a,b)=>(b?.date||0)-(a?.date||0)):current;
      });
    };
    addList('attempts',attemptId,attempt);
    addList('evidence',evidenceId,evidence);
    addList('labHistory',labId,labEntry,(prior,incoming)=>{
      if(!incoming.lab) return null;
      const sameScope=incoming.comparisons===prior.comparisons;
      if(incoming.checks>prior.checks)
        return !incoming.report&&sameScope&&prior.report?{...incoming,report:prior.report}:incoming;
      return sameScope&&incoming.report&&!prior.report?{...prior,report:incoming.report}:null;
    });
    if (Object.keys(data.reviews).length) merge(keys.reviews,{},current=>{
      if (!record(current)) throw failure('local');
      const next={...current};
      for (const [key,item] of Object.entries(data.reviews)) {
        const prior=next[key], updated=mergeReview(prior,item);
        if (canonical(updated)===canonical(prior)) counts.existing++; else counts.added++;
        next[key]=updated;
      }
      return next;
    });
    if (Object.keys(data.labs).length) merge(keys.labs,{},current=>{
      if (!record(current)) throw failure('local');
      const next={...current};
      for (const [path,items] of Object.entries(data.labs)) {
        const prior=Array.isArray(next[path])?next[path]:[];
        for (const item of items) if (prior.includes(item)) counts.existing++; else counts.added++;
        next[path]=union(prior,items);
      }
      return next;
    });
    if (data.resume) merge(keys.resume,null,prior=>{
      if (prior) { counts.existing++; return prior; }
      counts.added++;return data.resume;
    });
    if (data.subject) merge(keys.subject,null,prior=>prior||data.subject);
    for (const [key,item] of Object.entries(data.drafts)) merge(key,null,prior=>{
      const local=draft(key,prior);
      // Retain the local position for the same session unless the incoming copy progressed further.
      if (local&&(local.startedAt===item.startedAt?local.i>=item.i:local.updated>=item.updated)) {
        counts.existing++;return prior;
      }
      counts.added++;counts.drafts++;return item;
    });
    for (const [id,item] of Object.entries(data.games)) merge(gameKey(id),null,prior=>{
      const claimed=gamePayload(id,read(claimedKey(id),null));
      const merged=mergeGame(gamePayload(id,prior),item);
      if (!prior&&claimed&&canonical(mergeGame(claimed,item))===canonical(claimed)) {
        counts.existing++;
        return null;
      }
      if (canonical(prior)===canonical(merged)) counts.existing++;
      else { counts.added++;counts.games++; }
      return merged;
    });
    return {changes,counts};
  }
  const validStorageKey=key=>Object.values(keys).includes(key)||draftPattern.test(key)||
    Object.keys(gameTypes).some(id=>key===gameKey(id)||key===claimedKey(id)||profileKey(key,id)||key.endsWith(':activity-v1')&&profileKey(key.slice(0,-':activity-v1'.length),id)||(
      key.endsWith(gameTypes[id][1])&&profileKey(key.slice(0,-gameTypes[id][1].length),id)));
  function validChanges(changes) {
    return list(changes,200)&&changes.every(row=>record(row)&&validStorageKey(row.key)&&
      (row.before===null||typeof row.before==='string')&&(row.after===null||typeof row.after==='string'))&&
      new Set(changes.map(row=>row.key)).size===changes.length;
  }
  function writeRaw(key,value) { if (value===null) dataStorage.removeItem(key); else dataStorage.setItem(key,value); }
  function rollback(changes) {
    const applied=changes.filter(row=>dataStorage.getItem(row.key)===row.after);
    for (const row of applied) dataStorage.removeItem(row.key);
    for (const row of applied) writeRaw(row.key,row.before);
    for (const row of applied) if (dataStorage.getItem(row.key)!==row.before) throw failure('local');
  }
  function recover() {
    const journal=read(journalKey,null);
    if (!journal) return;
    if (!validChanges(journal.changes)) throw failure('local');
    const savedUndo=dataStorage.getItem(undoKey);
    const committed=journal.undo?savedUndo===JSON.stringify(journal.changes):
      savedUndo===null&&journal.changes.every(row=>dataStorage.getItem(row.key)===row.after);
    if (!committed) rollback(journal.changes);
    dataStorage.removeItem(journalKey);
  }
  function transaction(changes,undo) {
    recover();
    if (!changes.length) return;
    if (!validChanges(changes)||changes.some(row=>!scoped&&!QabasPrivacyData.canWrite(row.key)||dataStorage.getItem(row.key)!==row.before)) throw failure('changed');
    try { dataStorage.setItem(journalKey,JSON.stringify({changes,undo})); }
    catch { throw failure('quota'); }
    const written=[];
    try {
      for (const row of changes) {
        if (dataStorage.getItem(row.key)!==row.before) throw failure('changed');
        writeRaw(row.key,row.after);
        written.push(row);
        if (dataStorage.getItem(row.key)!==row.after) throw failure('local');
      }
      if (undo) dataStorage.setItem(undoKey,JSON.stringify(changes));
      else dataStorage.removeItem(undoKey);
      dataStorage.removeItem(journalKey);
    } catch(error) {
      rollback(written);
      dataStorage.removeItem(journalKey);
      throw failure(error.name==='QuotaExceededError'?'quota':error.code||'local');
    }
  }
  const exclusive=fn=>{
    const version=globalThis.QabasRoles?.version;
    const task=()=>{
      if(version!==globalThis.QabasRoles?.version) throw failure('changed');
      return fn();
    };
    return navigator.locks?.request?navigator.locks.request('qabas-progress-transfer',task):Promise.resolve().then(task);
  };
  if (!scoped) roles?.onChange(()=>exclusive(recover).catch(()=>{}));
  function restore(data) {
    const privacyStamp=QabasPrivacyData.stamp(scoped?dataStorage:undefined);
    return exclusive(()=>{
      if(QabasPrivacyData.stamp(scoped?dataStorage:undefined)!==privacyStamp) throw failure('changed');
      recover();
      const {changes,counts}=changesFor(data);
      transaction(changes,true);
      return counts;
    });
  }
  function undo() {
    return exclusive(()=>{
      recover();
      const changes=read(undoKey,null);
      if (!validChanges(changes)) throw failure('local');
      transaction(changes.map(row=>({key:row.key,before:row.after,after:row.before})),false);
    });
  }
  function attachGame(id,profile,questions,onChange) {
    exclusive(recover).catch(()=>{});
    const identifier=()=>profile();
    const select=()=>{ const key=identifier(); if (profileKey(key,id)&&QabasPrivacyData.canWrite(activeKey(id))) dataStorage.setItem(activeKey(id),key); };
    const menu=document.getElementById('menu'), resumeButton=document.getElementById('resume');
    if (!menu||!resumeButton) return;
    menu.addEventListener('click',event=>{
      if (event.target.closest('#resume,#all,#map button')) try { select(); } catch { /* Play still works. */ }
    },true);
    let imported;
    try { imported=gamePayload(id,read(gameKey(id),null)); } catch { return; }
    if (!imported) return;
    const button=document.createElement('button');
    button.type='button'; button.className='secondary'; button.textContent='استخدام التقدّم المنقول';
    const status=document.createElement('span');status.setAttribute('role','status');
    resumeButton.after(button,status);
    QabasPrivacyData.onReset(scope=>{if(scope==='all'){button.hidden=true;status.textContent='';}});
    button.addEventListener('click',async()=>{
      const key=identifier();
      if (!profileKey(key,id)) { status.textContent='أدخل الاسم والشعبة للملف الذي تريد دمج تقدّم اللعبة فيه.';return; }
      button.disabled=true;
      try {
        await exclusive(()=>{
          recover();
          const version=gameTypes[id][1], runKey=key+version, sourceKey=gameKey(id);
          const raw=dataStorage.getItem(sourceKey), portable=gamePayload(id,parse(raw,null));
          if (!portable) { button.hidden=true;return; }
          const previous=dataStorage.getItem(key), localRun=dataStorage.getItem(runKey);
          const historyKey=activityKey(key), previousHistory=dataStorage.getItem(historyKey);
          const result=mergeGame({stages:stages(parse(previous,{})),version,run:gameRun(parse(localRun,null),true),
            history:gameHistory(parse(previousHistory,[]))},portable);
          const changes=[{key,before:previous,after:JSON.stringify(result.stages)},{key:sourceKey,before:raw,after:null}];
          if (result.history?.length) changes.push({key:historyKey,before:previousHistory,after:JSON.stringify(result.history)});
          const claimed=dataStorage.getItem(claimedKey(id));
          changes.push({key:claimedKey(id),before:claimed,
            after:JSON.stringify(mergeGame(gamePayload(id,parse(claimed,null)),portable))});
          let skipped=false;
          if (portable.run && result.run===portable.run) {
            const get=ref=>{
              const q=questions(ref.j,ref.k);
              if(!q) return null;
              if(ref.hintsUsed) q.hintsUsed=ref.hintsUsed;
              if(ref.order&&q.opts&&ref.order.length===q.opts.length+1) q.choiceOrder=ref.order.map(index=>[q.a,...q.opts][index]);
              return q;
            };
            const queue=result.run.queue.map(get);
            if (queue.some(x=>!x)||((id==='drive'||id.endsWith('-drive'))&&!Array.isArray(result.run.objects))) skipped=true;
            else {
              const logs=items=>items.flatMap(row=>{
                const q=get(row.q);
                return q?[{q,ok:row.ok,...(row.hints?{hints:row.hints}:{}),
                  value:row.correctChoice?q.a:row.choice>=0?q.opts?.[row.choice]??'':row.value??''}]:[];
              });
              const ready={...result.run,queue,log:logs(result.run.log),attempts:logs(result.run.attempts)};
              if(ready.phase==='question'&&integer(ready.draftChoice,0,3)){
                const current=queue[ready.i];
                ready.choice=current.opts?[current.a,...current.opts][ready.draftChoice]??'':'';
              }
              if (result.run.remedial) {
                ready.baseQueue=result.run.baseQueue.map(get);
                ready.first=logs(result.run.first);
              }
              if (ready.log.length===ready.i+Number(ready.phase==='feedback')&&!ready.baseQueue?.includes(null)) changes.push({key:runKey,before:localRun,after:JSON.stringify(ready)});
              else skipped=true;
            }
          }
          transaction(changes,true);
          try { dataStorage.setItem(activeKey(id),key); } catch { /* The progress has already been saved. */ }
          onChange();button.hidden=true;
          status.textContent=skipped?'دُمجت أفضل النتائج. تحتاج الجولة القديمة إلى البدء من جديد.':'دُمج تقدّم اللعبة في الملف الحالي.';
        });
      } catch { status.textContent='تعذّر دمج تقدّم اللعبة. تحقّق من مساحة التخزين ثم حاول مجددًا.'; }
      finally { button.disabled=false; }
    });
  }
  return Object.freeze({recover:()=>exclusive(recover).catch(()=>{}),collect,summary,hasProgress,
    createBackup,openBackup,restore,undo,canUndo:()=>!!dataStorage.getItem(undoKey),attachGame,recordGame});
  }
  const primary=service(roles?.storage || localStorage);
  const family=Object.fromEntries(Object.entries(roles?.familyStores||{}).map(([key,store])=>[key,service(store,true)]));
  globalThis.QabasProgress=Object.freeze({...primary,
    configure(adapter) {
      catalog=adapter;
      primary.recover();
      Object.values(family).forEach(store=>store.recover());
    },
    family:(source=roles?.familySource())=>family[source]||primary
  });
})();
