/* Adapters from the existing learner records to the shared report envelope. */
(()=>{
  const examKind=(mode,kind)=>mode==='simulation'?(['diagnostic','skills','standard-diagnostic'].includes(kind)?'diagnostic':'exam'):
    mode==='games'?'game':'practice';
  const attemptId=(kind,path,date,activity)=>date?[kind,path,date,activity].join(':'):'';
  function assessment(state,rows,title,comparable){
    const kind=examKind(state.mode,state.kind),activity=state.mode+':'+(state.kind||'short');
    const usable=rows.filter(Boolean);
    const evaluated=usable.filter(row=>row.max>0&&row.status!=='unverified');
    return {kind,activity,id:attemptId(kind,state.id,state.completedAt,activity),path:state.id,term:state.semester,
      title,date:state.completedAt,durationMs:state.completedAt-state.startedAt,ordinal:state.attemptNumber,
      total:state.questions.length,correct:usable.filter(row=>row.status==='correct').length,
      wrong:usable.filter(row=>row.status==='wrong').length,empty:usable.filter(row=>row.status==='empty').length,
      points:evaluated.reduce((sum,row)=>sum+row.points,0),possible:evaluated.reduce((sum,row)=>sum+row.max,0),
      comparable:comparable?.signature,comparisonPoints:comparable?.points,comparisonPossible:comparable?.possible,
      items:usable.map(row=>({id:row.question.id,skill:row.skill,unit:row.chapter,
        lesson:row.lesson,content:row.domain,cognition:row.cognitive,
        origin:globalThis.QabasQuestionSources?.matches(row.question,'original')?'original':'practice',
        answer:row.studentAnswer,status:row.parts?.some(part=>part.status==='unverified')?'unverified':row.status,
        points:row.points,possible:row.max,
        promptKey:globalThis.QabasMastery?.promptKey(row.question),
        hints:state.hints?.[row.number-1]||0}))};
  }
  function saved(row,evidence=[]){
    const kind=examKind(row.mode,row.kind),activity=row.mode+':'+(row.kind||'short');
    return {kind,activity,id:attemptId(kind,row.id,row.date,activity),path:row.id,term:row.semester,
      title:kind==='exam'?'الاختبار الإلكتروني':kind==='diagnostic'?'التشخيص التعليمي':'محاولة تعليمية',
      date:row.date,familyKey:'attempt:'+row.date+':'+(row.kind||row.mode),
      durationMs:row.durationMs,total:row.presented??row.total,correct:row.score,
      points:row.pointsEarned??row.points??row.score,possible:row.pointsPossible??row.evaluatedTotal??row.total,
      comparable:row.comparisonSession?.signature,comparisonPoints:row.comparisonSession?.points,comparisonPossible:row.comparisonSession?.possible,
      items:evidence.map(item=>{
        const points=item.points??Number(item.correct),possible=item.max??1;
        return {id:item.item,status:item.correct?'correct':points>0?'partial':'wrong',points,possible,
          hints:item.hints??Number(!!item.hint)};
      })};
  }
  function game({activity,path,term,title,started,date,durationMs,total,log=[]}){
    const rows=[...new Map(log.map(row=>[row.id,row])).values()].filter(row=>typeof row.ok==='boolean');
    return {kind:'game',activity,id:attemptId('game',path,started??date,activity),path,term,familyKey:'game:'+activity+':'+started,
      title,date,durationMs,total,correct:rows.filter(row=>row.ok).length,wrong:rows.filter(row=>!row.ok).length,
      empty:Number.isInteger(total)?Math.max(0,total-rows.length):null,
      points:rows.filter(row=>row.ok&&!row.hints).length,possible:rows.filter(row=>!row.hints).length,
      items:rows.map(row=>({id:row.id,status:row.ok?'correct':'wrong',points:row.ok?1:0,possible:1,hints:row.hints||0,
        answer:row.value,skill:row.skill,unit:row.unit,lesson:row.lesson,content:row.content,cognition:row.cognition,
        promptKey:row.promptKey,origin:'practice'}))};
  }
  function lab({lab,path,term,title,lesson,unit,date,openedAt,sessionOrdinal=0,durationMs,responses=[],firstCorrect,retryCorrect,cognition}){
    const activity='lab:'+lab;
    const items=responses.flatMap((answer,index)=>Number.isInteger(answer)?[{id:activity+':'+(index?'application':'inference'),
      status:answer===(index?retryCorrect:firstCorrect)?'correct':'wrong',
      points:Number(answer===(index?retryCorrect:firstCorrect)),possible:1,answer,lesson,unit,cognition:index?'التطبيق':cognition,hints:index?1:0}]:[]);
    return {kind:'lab',activity,id:attemptId('lab',path,date||openedAt,activity+':'+sessionOrdinal),path,term,title,lesson,unit,date,
      ordinal:sessionOrdinal,familyKey:'lab-review:'+date+':'+lab+':'+sessionOrdinal,
      durationMs,total:items.length||null,correct:items.length?items.filter(row=>row.status==='correct').length:null,
      points:items.length?items[0].points:null,possible:items.length?1:null,items};
  }
  function progress(data,path='',knownLabs=globalThis.QabasLabIdentity){
    if(!data)return {attempts:[]};
    const matches=id=>!path||id===path;
    const index=new Map(), consumed=new Set();
    for(const entry of data.evidence||[]){
      const key=entry.path+'|'+entry.date;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(entry);
    }
    const attempts=(data.attempts||[]).filter(row=>matches(row.id)).map(row=>{
      const relevant=(index.get(row.id+'|'+row.date)||[]).filter(item=>item.origin===row.mode||item.origin===row.kind||
        row.mode==='simulation'&&['exam','diagnostic','short'].includes(item.origin));
      relevant.forEach(item=>consumed.add(item));
      return saved(row,relevant);
    });
    for(const item of data.evidence||[]){
      if(consumed.has(item)||!matches(item.path)||!['bank','independent','practice','lesson','remedial','enrichment'].includes(item.origin))continue;
      attempts.push({kind:'practice',activity:'question:'+item.item,id:attemptId('practice',item.path,item.date,item.item),
        familyKey:'exercise:'+item.date+':'+item.item,
        path:item.path,date:item.date,title:'تدريب تفاعلي',total:1,correct:Number(item.correct),items:[{
          id:item.item,status:item.correct?'correct':'wrong',points:item.points??Number(item.correct),possible:item.max??1,
          hints:item.hints??Number(!!item.hint)}]});
    }
    for(const [activity,entry] of Object.entries(data.games||{})){
      const config=globalThis.QabasScienceGames?.identify(activity), route=config?.path||'timss4math';
      if(matches(route))for(const item of entry.history||[])attempts.push(game({...item,activity,path:route,
        title:config?.name||({drive:'سباق المعرفة',treasures:'مغامرة كنوز الأعداد'}[activity]),term:config?.term,log:item.items}));
    }
    for(const row of data.labHistory||[]){
      if(!row.lab||!matches(row.path))continue;
      const info=knownLabs?.[row.lab],data=row.report;
      const [first,retry]=data?.responses||[];
      const entry=lab({...row,term:info?.term,title:info?.title,responses:data?.responses,
        firstCorrect:row.firstCorrect?first:null,retryCorrect:row.correct?retry:null});
      attempts.push(entry);
    }
    return {attempts};
  }
  globalThis.QabasReportExport=Object.freeze({assessment,saved,game,lab,progress,attemptId});
})();
