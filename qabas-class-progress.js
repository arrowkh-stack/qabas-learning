/* Reconstruct comparable measures from reviewed questions, never from an imported comparison code. */
((root)=>{
  const results=new Set(['correct','wrong','partial']);
  const isFollowUp=row=>row.phase==='بعد التدخل'||row.phase==='متابعة';
  const average=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
  const day=value=>Math.floor((value+10800000)/86400000);
  const year=value=>{
    const date=new Date(value+10800000);
    return date.getUTCFullYear()-Number(date.getUTCMonth()<8);
  };
  const direction=pair=>pair.change===0?'steady':pair.change>0?'up':'down';
  const score=({points,possible})=>Number.isFinite(points)&&possible>0?100*points/possible:null;
  function source(row){
    if(row.kind==='classroom'||row.kind==='paper')return row.kind;
    if(row.kind==='practice'&&row.activity==='practice:short')return 'practice';
    if(row.kind==='diagnostic'&&/^simulation:(?:skills|diagnostic)$/u.test(row.activity))return row.activity.split(':')[1];
    if(row.kind==='exam'&&/^simulation:(?:short|full|filtered)$/u.test(row.activity))return row.activity.split(':')[1];
    return '';
  }
  function evidence(row,questions){
    return (row.items||[]).map((item,index)=>{
      const question=questions[index];
      const allowed=question&&question.max>0&&item.possible===question.max&&(!question.term||!row.term||question.term===row.term);
      if(!allowed||!results.has(item.status)||!Number.isFinite(item.points)||!(item.possible>0)||item.points<0||item.points>item.possible||
        item.status==='correct'&&item.points!==item.possible||item.status==='wrong'&&item.points!==0||
        item.status==='partial'&&(item.points===0||item.points===item.possible))return null;
      return {item:question.id||item.id,aliases:question.aliases||[question.canonical].filter(Boolean),
        correct:item.status==='correct',points:item.points,max:item.possible,hints:item.hints,
        cognitive:question.cognition,domain:question.content,skill:question.skillKey||question.skill,
        skillLabel:question.skill,unit:question.unit,lesson:question.lesson,lessonKey:question.lessonKey,
        difficulty:question.difficulty,type:question.type,term:question.term,date:row.date};
    });
  }
  function measurement(entry,items,mastery){
    const row=entry.attempt,mode=source(row);
    if(!mode||!row.date||!Number.isInteger(row.total)||row.total!==items.length||items.some(item=>!item||item.hints!==0))return null;
    const terms=new Set(items.map(item=>item.term));
    const term=row.term||(terms.size===1?[...terms][0]:0)||0;
    const session=mastery.session(items,{path:row.path,term,source:mode,date:row.date});
    if(!session)return null;
    return {...session,term,path:row.path,count:items.length,row,entry,
      cohort:JSON.stringify([year(row.date),session.blueprint])};
  }
  function pair(first,last,mastery){
    if(!first||first.cohort!==last.cohort)return null;
    const comparison=mastery.comparison(first,last);
    return comparison&&{...comparison,first,last,cohort:first.cohort,path:first.path};
  }
  function timeline(p,group,mastery){
    const points=[p.first];
    for(const next of group){
      if(next.date>points.at(-1).date&&next.date<p.last.date&&pair(next,p.last,mastery)&&
        points.every(earlier=>pair(earlier,next,mastery)))points.push(next);
    }
    return [...points,p.last];
  }
  function bestPair(group,mastery){
    const forms=new Map();
    for(const session of group){
      const key=session.keys.join('|');
      const existing=forms.get(key);
      forms.set(key,{first:existing?.first||session,last:session});
    }
    const firstMeasures=[...forms.values()].map(form=>form.first).sort((a,b)=>a.date-b.date);
    const lastMeasures=[...forms.values()].map(form=>form.last).sort((a,b)=>b.date-a.date);
    if(forms.size<2)return null;
    for(const end of lastMeasures){
      for(const start of firstMeasures){
        if(start.date>=end.date)break;
        const comparison=pair(start,end,mastery);
        if(comparison)return {...comparison,series:timeline(comparison,group,mastery)};
      }
    }
    return null;
  }
  function learner(entries,lookup,mastery){
    const ordered=entries.slice().sort((a,b)=>(a.attempt.date||0)-(b.attempt.date||0));
    const measures=new Map(),observed=[],unclassified={questions:0,assisted:0,unusable:0},skillMeta=new Map();
    let scored=0;
    for(const entry of ordered){
      const row=entry.attempt;
      const questions=(row.items||[]).map(item=>row.path&&item.id&&lookup(row.path,item.id,row.activity,item.promptKey));
      const items=evidence(row,questions);
      if(score(row)!==null||items.some(Boolean))scored++;
      for(const [index,item] of items.entries()){
        const original=row.items[index];
        if(!item){
          if(results.has(original.status)){
            if(!questions[index])unclassified.questions++;else unclassified.unusable++;
          }
          continue;
        }
        if(item.hints){unclassified.assisted++;continue;}
        if(!item.domain||!mastery.levels.includes(item.cognitive))unclassified.questions++;
        observed.push({...item,path:row.path,attempt:entry.id});
        if(item.skill)skillMeta.set(row.path+'|'+item.skill,{label:item.skillLabel||item.skill,lesson:item.lessonKey,
          lessonTitle:item.lesson,unit:item.unit});
      }
      const current=measurement(entry,items,mastery);
      if(current){
        if(!measures.has(current.cohort))measures.set(current.cohort,[]);
        measures.get(current.cohort).push(current);
      }
    }
    const series=[...measures.values()].map(group=>bestPair(group,mastery)).filter(Boolean)
      .sort((a,b)=>b.currentDate-a.currentDate||b.first.count-a.first.count);
    const intervention=[...measures.values()].flatMap(group=>{
      const follow=group.filter(item=>isFollowUp(item.row));
      const baseline=group.filter(item=>item.row.phase==='خط أساس');
      for(const last of follow.slice().reverse()){
        for(const first of baseline){
          const comparison=pair(first,last,mastery);
          if(comparison)return [comparison];
        }
      }
      return [];
    }).sort((a,b)=>b.currentDate-a.currentDate)[0]||null;
    const followUps=ordered.map(({attempt})=>attempt).filter(row=>row.date&&isFollowUp(row));
    const interventionPending=!intervention&&[...measures.values()].some(group=>group.some(baseline=>
      baseline.row.phase==='خط أساس'&&!followUps.some(row=>row.path===baseline.path&&
        (!row.term||row.term===baseline.term)&&row.date>baseline.date&&year(row.date)===year(baseline.date))));
    const primary=series[0]||null;
    const latestResult=ordered.findLast(entry=>score(entry.attempt)!==null)||null;
    return {entries:ordered,latest:ordered.at(-1)?.attempt||null,latestResult,scored,primary,series,intervention,interventionPending,
      direction:primary?direction(primary):scored?'insufficient':'none',observed,unclassified,skillMeta};
  }
  function cohort(pairs){
    if(!pairs.length)return null;
    const groups=new Map();
    for(const {id,pair} of pairs){
      if(!groups.has(pair.cohort))groups.set(pair.cohort,[]);
      groups.get(pair.cohort).push({id,pair});
    }
    const participants=[...groups.values()].sort((a,b)=>b.length-a.length||
      Math.max(...b.map(x=>x.pair.currentDate))-Math.max(...a.map(x=>x.pair.currentDate)))[0];
    const dates=key=>participants.map(({pair})=>pair[key]).sort((a,b)=>a-b);
    const baseline=dates('date'),current=dates('currentDate');
    const initial=average(participants.map(({pair})=>pair.initial)),latest=average(participants.map(({pair})=>pair.current));
    return {participants,initial,current:latest,change:average(participants.map(({pair})=>pair.change)),
      path:participants[0].pair.path,date:baseline[0],currentDate:current.at(-1),
      ranges:[[baseline[0],baseline.at(-1)],[current[0],current.at(-1)]],
      questions:participants.reduce((sum,{pair})=>sum+pair.first.count+pair.last.count,0)};
  }
  function classView(entries,ids,lookup,mastery){
    const grouped=new Map(ids.map(id=>[id,[]]));
    for(const entry of entries)grouped.get(entry.student)?.push(entry);
    const students=new Map([...grouped].map(([id,rows])=>[id,learner(rows,lookup,mastery)]));
    const eligible=[...students].flatMap(([id,student])=>student.series.map(pair=>({id,pair})));
    const intervention=[...students].flatMap(([id,student])=>student.intervention?[{id,pair:student.intervention}]:[]);
    return {students,primary:cohort(eligible),intervention:cohort(intervention),
      interventionPending:!intervention.length&&[...students.values()].some(student=>student.interventionPending),
      comparable:new Set(eligible.map(row=>row.id)).size,scored:[...students.values()].filter(row=>row.scored).length};
  }
  const names=(axis,path,mastery)=>axis==='cognition'?mastery.levels:
    axis==='content'?mastery.framework[path]?.content.map(([label])=>label)||[]:[];
  const field={cognition:'cognitive',content:'domain',skill:'skill',unit:'unit',lesson:'lesson'};
  function summaries(view,axis,path,mastery){
    const students=view.students?[...view.students.values()]:[view], paired=view.students?view.primary?.participants.map(({pair})=>pair)||[]:
      view.primary?[view.primary]:[];
    const labels=new Set(names(axis,path,mastery));
    if(!['cognition','content'].includes(axis))for(const student of students)
      for(const item of student.observed)if(item.path===path&&item[field[axis]])labels.add(item[field[axis]]);
    return [...labels].map(label=>{
      const group=paired.filter(pair=>pair.path===path).flatMap(pair=>{
        const match=session=>session.profile.find(item=>item.axis===axis&&item.label===label&&item.n>=mastery.minimum);
        const first=match(pair.first),last=match(pair.last);
        return first&&last?[{from:score(first),to:score(last),n:first.n+last.n}]:[];
      });
      const samples=students.flatMap(student=>{
        const items=student.observed.filter(item=>item.path===path&&item[field[axis]]===label);
        if(!items.length)return [];
        const data=mastery.assessment(items);
        const byAttempt=new Map();
        for(const item of items){
          if(!byAttempt.has(item.attempt))byAttempt.set(item.attempt,[]);
          byAttempt.get(item.attempt).push(item);
        }
        const recent=[...byAttempt.values()].reverse().map(rows=>mastery.assessment(rows))
          .find(result=>result.independent>=mastery.minimum);
        return [{items,n:data.independent,rate:(recent||data).percentage}];
      });
      const n=samples.reduce((sum,row)=>sum+row.n,0);
      const current=group.length?average(group.map(row=>row.to)):n>=mastery.minimum?average(samples.map(row=>row.rate)):null;
      const meta=axis==='skill'&&students.map(student=>student.skillMeta.get(path+'|'+label)).find(Boolean);
      return {label:meta?.label||label,key:label,lesson:meta?.lesson,lessonTitle:meta?.lessonTitle,unit:meta?.unit,
        initial:group.length?average(group.map(row=>row.from)):null,current,
        change:group.length?average(group.map(row=>row.to-row.from)):null,
        participants:group.length,students:samples.length,questions:n,
        pairedQuestions:group.reduce((sum,row)=>sum+row.n,0),
        attempts:new Set(samples.flatMap(row=>row.items.map(item=>item.attempt))).size,
        date:samples.reduce((last,row)=>row.items.reduce((when,item)=>Math.max(when,item.date||0),last),0)};
    });
  }
  const api=Object.freeze({learner,classView,summaries,score,day,direction});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.QabasClassProgress=api;
})(globalThis);
