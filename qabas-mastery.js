/* One evidence policy for session results, longitudinal mastery and printed reports. */
(() => {
  const minimum=3;
  const framework=Object.freeze({
    timss4math:{content:[['الأعداد',50],['الهندسة والقياس',30],['البيانات',20]],cognitive:[40,40,20]},
    timss8math:{content:[['الأعداد',30],['الجبر',30],['الهندسة والقياس',20],['البيانات والاحتمال',20]],cognitive:[35,40,25]},
    timss4science:{content:[['علوم الحياة',45],['العلوم الفيزيائية',35],['علوم الأرض',20]],cognitive:[35,40,25]},
    timss8science:{content:[['الأحياء',35],['الكيمياء',20],['الفيزياء',25],['علوم الأرض',20]],cognitive:[35,35,30]}
  });
  function weighted(rows) {
    let points=0,possible=0;
    for(const row of rows) {
      if(Number.isFinite(row.max)&&row.max>0&&Number.isFinite(row.points)&&row.points>=0&&row.points<=row.max) {
        possible+=row.max; points+=row.points;
      } else if(typeof row.correct==='boolean') {
        possible++; points+=Number(row.correct);
      }
    }
    return {points,possible,rate:possible?100*points/possible:null};
  }
  function comparison(first,last) {
    if(!first?.signature||first.signature!==last?.signature||first.date>=last.date
        ||!Number.isFinite(first.date)||!Number.isFinite(last.date)||first.source!==last.source
        ||(first.blueprint&&last.blueprint&&first.blueprint!==last.blueprint)
        ||!Array.isArray(first.keys)||!Array.isArray(last.keys)||!first.keys.length||!last.keys.length||!(first.possible>0)||!(last.possible>0)
        ||!Number.isFinite(first.points)||!Number.isFinite(last.points)||first.points<0||last.points<0
        ||first.points>first.possible||last.points>last.possible||first.keys.some(key=>last.keys.includes(key))) return null;
    const initial=100*first.points/first.possible,current=100*last.points/last.possible;
    const breakdown=(last.profile||[]).flatMap(row=>{
      const baseline=first.profile?.find(earlier=>earlier.axis===row.axis&&earlier.label===row.label&&earlier.possible===row.possible);
      if(!baseline||!(row.possible>0)) return [];
      const from=100*baseline.points/baseline.possible,to=100*row.points/row.possible;
      return [{axis:row.axis,label:row.label,from,to}];
    });
    return {initial,current,change:current-initial,source:first.source,date:first.date,currentDate:last.date,breakdown};
  }
  const canonicalDomain=value=>['الهندسة','القياس والهندسة'].includes(value)?'الهندسة والقياس':value;
  function session(rows,{path,term=0,source,date}={}) {
    if(!framework[path]||!Number.isFinite(date)||!['skills','diagnostic','short','full','filtered','practice','classroom','paper'].includes(source)) return null;
    if(rows.length<minimum||rows.some(row=>!qualified(row)||!row.skill||!framework[path].content.some(([domain])=>domain===canonicalDomain(row.domain))||!levels.includes(row.cognitive)||
        !row.difficulty||!row.type||!(row.max>0)||!Number.isFinite(row.points)||row.points<0||row.points>row.max)) return null;
    if(distinct(rows).length!==rows.length) return null;
    const {points,possible}=weighted(rows);
    const distribution=rows.map(row=>[row.skill,canonicalDomain(row.domain),row.cognitive,row.difficulty,row.type,row.max].join('|')).sort();
    const blueprint=JSON.stringify([path,term,source,distribution]);
    const signature=promptKey({prompt:blueprint});
    const keys=[...new Set(rows.flatMap(row=>['id:'+row.item,...(row.aliases||[])]).map(key=>promptKey({prompt:key})))].sort();
    const values=key=>[...new Set(rows.map(row=>row[key]).filter(Boolean))];
    const scopes={content:framework[path].content.map(([domain])=>domain),cognition:levels,
      skill:values('skill'),unit:values('unit'),lesson:values('lesson')};
    const profile=Object.entries(scopes).flatMap(([axis,labels])=>labels.flatMap(label=>{
      const selected=rows.filter(row=>(axis==='content'?canonicalDomain(row.domain):axis==='cognition'?row.cognitive:row[axis])===label);
      if(!selected.length) return [];
      const {points,possible}=weighted(selected);
      return [{axis,label,points,possible,n:selected.length}];
    }));
    return {signature,blueprint,keys,date,points,possible,source,profile};
  }
  function trend(records) {
    const usable=records.filter(Boolean).slice().sort((a,b)=>a.date-b.date);
    const last=usable.at(-1);
    if(!last) return null;
    const baseline=usable.find(row=>comparison(row,last));
    return baseline?comparison(baseline,last):null;
  }
  function matrix(rows) {
    const cells=new Map();
    for(const row of rows) {
      if(!row.domain||!levels.includes(row.cognitive)||!Number.isFinite(row.max)||row.max<=0||
        !Number.isFinite(row.points)) continue;
      const id=row.domain+'|'+row.cognitive;
      if(!cells.has(id)) cells.set(id,{domain:row.domain,cognitive:row.cognitive,n:0,points:0,possible:0});
      const cell=cells.get(id);
      cell.n++;cell.points+=row.points;cell.possible+=row.max;
    }
    return [...cells.values()];
  }
  const taxonomy=Object.freeze({knowing:'المعرفة',applying:'التطبيق',reasoning:'الاستدلال'});
  const levels=['المعرفة','التطبيق','الاستدلال'];
  const cognitiveNames=Object.freeze({معرفة:'المعرفة',تطبيق:'التطبيق',استدلال:'الاستدلال'});
  const cognitive=q=>taxonomy[q?.cognitiveDomain]||cognitiveNames[q?.cognitive]||q?.cognitive||'';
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
    const counted=unique;
    const n=counted.length,correct=counted.filter(row=>row.correct).length;
    const score=weighted(counted);
    const percentage=score.rate;
    const domains=Object.fromEntries(levels.map(label=>{
      const items=counted.filter(row=>row.cognitive===label);
      return [label,{n:items.length,correct:items.filter(row=>row.correct).length}];
    }));
    return {n,correct,wrong:n-correct,answered:answeredCount,percentage,points:score.points,possible:score.possible,domains,
      independent:unique.length,assisted:rows.filter(row=>row.hint||row.hints||row.solution).length,
      duplicates:eligible.length-unique.length};
  }
  function mistakePattern(rows,error) {
    if(!error)return '';
    const matches=distinct(rows.filter(qualified))
      .filter(row=>!row.correct&&!(row.points>0)&&row.error===error);
    return matches.length>=2?error:'';
  }
  function describe(rows,{history=false}={}) {
    const usable=rows.filter(row=>!row.invalid&&!row.unverified&&!row.cancelled&&
      (answered(row)||!history&&row.empty&&Number.isFinite(row.max)&&row.max>0));
    const independent=history?distinct(usable.filter(qualified)):usable.filter(qualified);
    const assisted=usable.filter(row=>answered(row)&&(row.hint||row.hints||row.solution));
    const assistedUnique=history?distinct(assisted):assisted;
    const counted=history?distinct([...independent,...assistedUnique]):usable;
    const attempted=counted.filter(answered);
    const score=weighted(counted);
    const partial=attempted.filter(row=>!row.correct&&row.points>0).length;
    const correct=attempted.filter(row=>row.correct).length;
    return {...score,rate:attempted.length?score.rate:null,count:attempted.length,correct,partial,
      wrong:attempted.length-correct-partial,empty:counted.length-attempted.length,
      independent:independent.length,assisted:assistedUnique.length,
      independentScore:weighted(independent),assistedScore:weighted(assistedUnique),
      sharedScale:counted.every(row=>(row.max??1)===(counted[0]?.max??1))&&!partial,
      observed:attempted.length||assistedUnique.length,
      errors:attempted.filter(row=>!row.correct&&typeof row.error==='string'&&row.error).map(row=>row.error)};
  }
  function performance(rows,path,settings) {
    const group=(labels,key,normalize=value=>value)=>labels.map(label=>({label,
      ...describe(rows.filter(row=>normalize(row[key])===label),settings)}));
    return {cognition:group(levels,'cognitive'),
      content:group(framework[path]?.content.map(([label])=>label)||[],'domain',canonicalDomain),
      unclassified:describe(rows.filter(row=>!levels.includes(row.cognitive)),settings)};
  }
  function suggest(rows) {
    const evidence=describe(rows,{history:true});
    const confirmed=distinct(rows.filter(qualified)).filter(row=>!row.correct);
    if(confirmed.length>=2) return {kind:'examples',priority:0};
    if(evidence.independent<minimum) return {kind:'explore',priority:2};
    if(confirmed.length) return {kind:'review',priority:1};
    return {kind:'extend',priority:3};
  }
  const trainingBaseline=evidence=>evidence.independent>=minimum?evidence.percentage:null;
  function response(question,row,date=0,hint=false) {
    return {item:question?.id||'',aliases:aliases(question),correct:row?.status==='correct',
      empty:!row||row.empty||row.status==='empty',invalid:!row?.max||['unverified','incomplete'].includes(row.status)||
        row.parts?.some(part=>part.status==='unverified'),
      cognitive:cognitive(question),domain:canonicalDomain(question?.contentDomain||question?.domain),
      error:row?.misconception,difficulty:question?.level,points:row?.points,max:row?.max,date,hint};
  }
  function collect({path,evidence=[],games={},question,gameIdentity}) {
    const fromRow=row=>{
      if(row.path!==path) return null;
      const q=question(path,row.item);
      const key=skill(q);
      if(!key) return null;
      const error=row.response&&q.possibleMisconceptions&&Object.hasOwn(q.possibleMisconceptions,row.response)
        ?q.possibleMisconceptions[row.response]:undefined;
      return {...row,key,aliases:aliases(q),cognitive:cognitive(q),domain:canonicalDomain(q.contentDomain||q.domain),difficulty:q.level,error};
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
  globalThis.QabasMastery=Object.freeze({minimum,framework,canonicalDomain,weighted,describe,performance,suggest,mistakePattern,trainingBaseline,session,comparison,trend,matrix,levels,cognitive,skill,semantic,promptKey,aliases,assessment,response,collect,gameSummary});
})();
