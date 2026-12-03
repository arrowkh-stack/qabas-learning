/* One evidence policy for session results, longitudinal mastery and printed reports. */
(() => {
  const minimum=3;
  const goals=Object.freeze({pass:60,master:80});
  const labels=Object.freeze({
    master:['متقن','✓'],reinforce:['يحتاج إلى تعزيز','◐'],support:['يحتاج إلى تدخل علاجي','!'],
    thin:['يحتاج إلى مزيد من التقييم','…'],neutral:['لم تُقيّم بعد','—']
  });
  const taxonomy=Object.freeze({knowing:'المعرفة',applying:'التطبيق',reasoning:'الاستدلال'});
  const levels=['المعرفة','التطبيق','الاستدلال'];
  const cognitive=q=>taxonomy[q?.cognitiveDomain]||q?.cognitive||'';
  const skill=q=>q?.lessonId||q?.primarySkillId||(q?.skill?'skill:'+q.skill:null);
  const semantic=q=>String(q?.prompt||'').normalize('NFC').replace(/<[^>]+>|\p{Bidi_Control}/gu,' ')
    .replace(/[٠-٩۰-۹]/g,digit=>String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)%10)).replace(/\s+/g,' ').trim();
  function promptKey(q) {
    let hash=2166136261;
    for(const char of semantic(q)) hash=Math.imul(hash^char.codePointAt(0),16777619);
    return (hash>>>0).toString(16).padStart(8,'0');
  }
  const aliases=q=>[q?.id&&'id:'+q.id,q?.family&&'family:'+q.family,
    semantic(q)&&'prompt:'+semantic(q)+'|'+JSON.stringify(q?.sourceGraph?.src||q?.table||q?.diagram||q?.mathVisual||'')].filter(Boolean);
  const answered=row=>Boolean(row?.item)&&typeof row.correct==='boolean'&&!row.empty&&!row.cancelled;
  const qualified=row=>answered(row)&&!row.hint&&!row.hints&&!row.solution&&!row.invalid&&!row.unverified;
  function distinct(rows) {
    const seen=new Set();
    return rows.slice().sort((a,b)=>(b.date||0)-(a.date||0)).filter(row=>{
      const ids=['id:'+row.item,...(row.aliases||[])];
      if(ids.some(id=>seen.has(id))) return false;
      for(const id of ids) seen.add(id);
      return true;
    });
  }
  function assessment(rows) {
    const responses=rows.filter(answered);
    const eligible=responses.filter(qualified);
    const unique=distinct(eligible);
    const answeredCount=responses.length===eligible.length?unique.length:distinct(responses).length;
    // When real higher-domain evidence shows difficulty, count a comparable sample of easier items.
    const advanced=unique.filter(row=>levels.slice(1).includes(row.cognitive));
    const easy=row=>row.cognitive===levels[0]||row.difficulty==='سهل';
    let remainingEasy=Math.max(2,advanced.length);
    const balanced=advanced.length>=2&&advanced.filter(row=>row.correct).length*100<advanced.length*goals.pass;
    const counted=balanced?unique.filter(row=>!easy(row)||levels.slice(1).includes(row.cognitive)||remainingEasy-->0):unique;
    const n=counted.length,correct=counted.filter(row=>row.correct).length;
    const percentage=n>=minimum?100*correct/n:null;
    const status=answeredCount===0?'neutral':n<minimum?'thin':percentage>=goals.master?'master':percentage>=goals.pass?'reinforce':'support';
    const domains=Object.fromEntries(levels.map(label=>{
      const items=counted.filter(row=>row.cognitive===label);
      return [label,{n:items.length,correct:items.filter(row=>row.correct).length}];
    }));
    return {status,n,correct,wrong:n-correct,answered:answeredCount,percentage,remaining:Math.max(0,minimum-n),preliminary:n>=minimum&&
      (n<5||Object.values(domains).filter(domain=>domain.n>0).length<2),domains,
      independent:unique.length,assisted:rows.filter(row=>row.hint||row.hints||row.solution).length,
      duplicates:eligible.length-unique.length,excludedEasy:unique.length-n};
  }
  function response(question,row,date=0,hint=false) {
    return {item:question?.id||'',aliases:aliases(question),correct:row?.status==='correct',
      empty:!row||row.empty||row.status==='empty',invalid:!row?.max||['unverified','incomplete'].includes(row.status)||
        row.parts?.some(part=>part.status==='unverified'||part.status==='incomplete'),
      cognitive:cognitive(question),difficulty:question?.level,date,hint};
  }
  function collect({path,evidence=[],games={},question,gameIdentity}) {
    const fromRow=row=>{
      if(row.path!==path) return null;
      const q=question(path,row.item);
      const key=skill(q);
      if(!key) return null;
      return {...row,key,aliases:aliases(q),cognitive:cognitive(q),difficulty:q.level};
    };
    const rows=evidence.map(fromRow).filter(Boolean);
    for(const [id,game] of Object.entries(games)) {
      const owner=gameIdentity?.(id);
      if(owner?.path!==path) continue;
      for(const round of game.history||[]) for(const item of round.items||[]) {
        const q=question(path,item.id);
        if(!q||owner.term&&q.semester!==owner.term) continue;
        if(owner.math&&item.promptKey!==promptKey(q)) continue;
        const row=fromRow({path,item:item.id,date:round.date,origin:'games',correct:item.ok,hints:item.hints});
        if(row) rows.push(row);
      }
    }
    const bySkill=new Map();
    const identities=new Set();
    for(const row of rows) {
      const identity=[row.key,row.item,row.date,row.origin].join('|');
      if(identities.has(identity)) continue;
      identities.add(identity);
      if(!bySkill.has(row.key)) bySkill.set(row.key,[]);
      bySkill.get(row.key).push(row);
    }
    return bySkill;
  }
  function gameSummary(attempts,targets=[]) {
    const groups=new Map();
    function groupFor(q) {
      const key=q?.lessonId, name=q?.curriculumLesson||q?.competency;
      if(!key||!name) return null;
      if(!groups.has(key)) groups.set(key,{name,rows:[]});
      return groups.get(key);
    }
    for(const question of targets) groupFor(question);
    for(const entry of attempts) {
      const q=entry.q;
      const group=groupFor(q);
      if(!group) continue;
      group.rows.push({item:q.itemId,aliases:aliases({id:q.itemId,prompt:q.t,family:q.family}),
        date:group.rows.length,correct:entry.ok,hints:entry.hints,
        cognitive:q.skill,difficulty:q.level});
    }
    return [...groups.values()].map(({name,rows})=>({name,...assessment(rows)}));
  }
  function summary(rows) {
    const counts=Object.fromEntries(Object.keys(labels).map(key=>[key,0]));
    for(const row of rows) counts[row.status]++;
    const measured=rows.filter(row=>row.percentage!==null);
    return {counts,total:rows.length,measured:measured.length,
      coverage:rows.length?100*measured.length/rows.length:null,
      average:measured.length?measured.reduce((sum,row)=>sum+row.percentage,0)/measured.length:null};
  }
  globalThis.QabasMastery=Object.freeze({minimum,goals,labels,levels,cognitive,skill,semantic,promptKey,aliases,assessment,response,collect,gameSummary,summary});
})();
