(() => {
  const title='رحلة تقدّم ابني';
  const types={exam:'الاختبارات الإلكترونية',diagnostic:'التشخيص التعليمي',practice:'التدريبات التفاعلية',
    daily:'تحديات TIMSS 2027',game:'الألعاب التعليمية',lab:'مختبرات قَبَس'};
  const paths=['timss4math','timss4science','timss8math','timss8science'];
  const games={treasures:'مغامرة كنوز الأعداد',drive:'سباق المعرفة – طرق البحرين'};
  const gameTopics={
    treasures:["القيمة المنزلية","الجمع والطرح","تنظيم البيانات وتفسيرها","الأنماط والجبر","مهارات الضرب","الضرب والقسمة"],
    drive:["القيمة المنزلية والتقريب","الجمع والطرح","البيانات وتفسيرها","الأنماط والجبر","مهارات الضرب","الضرب والقسمة"]
  };
  const independent=new Set(['lesson','independent','reasoning','review','guided','prerequisite','bank']);
  const number=new Intl.NumberFormat('ar-BH-u-nu-arab',{maximumFractionDigits:1});
  const civil=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Bahrain'});
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const pct=(score,total)=>total>0?100*score/total:null;
  const percent=value=>value===null?'لم يُقيّم بعد':number.format(Math.floor(value*10)/10)+'٪';
  const scoreText=row=>row.labCheck??(row.total>0?number.format(row.score)+' من '+number.format(row.total)+' · '+percent(pct(row.score,row.total)):'لم تُسجّل درجة');
  const dateText=date=>date===null?'التاريخ غير محفوظ':QabasPrint.date(date);
  const day=date=>{const parts=Object.fromEntries(civil.formatToParts(date).map(({type,value})=>[type,value]));return parts.year+'-'+parts.month+'-'+parts.day;};
  const dedup=(rows,key)=>[...new Map(rows.map(row=>[key(row),row])).values()];
  const content=text=>QabasStudyName.html(text,esc);
  const evidenceScore=row=>row.max?{score:row.points,total:row.max}:{score:Number(row.correct),total:1};
  const badges=items=>items.map(item=>'<span class="family-badge">'+content(item)+'</span>').join('');
  const link=(route,label,main=false)=>'<a class="btn '+(main?'primary':'secondary')+'" href="#'+esc(route)+'"><span>'+content(label)+'</span></a>';

  function disclosure(label,icon,body,{description='',className='',id=''}={}) {
    return '<details class="family-disclosure '+className+'"'+(id?' id="'+id+'"':'')+'><summary>'+
      QabasIcons.tile(icon)+'<span class="family-disclosure-title"><strong>'+label+'</strong>'+
      (description?'<span>'+description+'</span>':'')+'</span><span class="family-disclosure-indicator" aria-hidden="true">⌄</span></summary>'+
      '<div class="family-disclosure-body">'+body+'</div></details>';
  }

  function labRows(data,path,adapter) {
    const activities=[];
    if(path.startsWith('timss4')) {
      const trials=data.labHistory?.filter(row=>row.path===path&&!row.lab)||[];
      for(const row of trials) {
        activities.push({id:'lab:'+row.date+':'+row.trial,type:'lab',date:row.date,title:adapter.lab(path,row.trial),skills:[]});
      }
      for(const trial of data.labs[path]||[]) {
        if(!trials.some(row=>row.trial===trial)) activities.push({id:'lab:previous:'+trial,type:'lab',date:null,title:adapter.lab(path,trial),skills:[]});
      }
    }
    for(const row of data.labHistory?.filter(row=>row.path===path&&row.lab)||[]) {
      const reference=globalThis.QabasLabIdentity?.[row.lab];
      if (!reference) continue;
      const result=row.correct?(row.firstCorrect?'إجابة صحيحة من المحاولة الأولى':'إجابة صحيحة بعد المراجعة'):'أُكملت التجربة مع عرض التفسير';
      activities.push({id:'lab-review:'+row.date+':'+row.lab+':'+row.sessionOrdinal,type:'lab',date:row.date,durationMs:row.durationMs,
        title:'مختبر قَبَس · '+reference.title,shortTitle:reference.title,labId:row.lab,labCheck:result,labReport:adapter.labReport?.(path,row),skills:[]});
    }
    return activities;
  }

  function build(data,path,adapter) {
    const skills=new Map(adapter.skills(path).map(({key,label,chapterId,chapter,semester})=>[key,{
      key,label,unit:Number.isInteger(chapterId)&&chapter&&[1,2].includes(semester)?{id:chapterId,title:chapter,semester}:null
    }]));
    const label=key=>skills.get(key)?.label||adapter.skillLabel(path,key);
    const scoreRows=(items)=>dedup(items,item=>item.key+'|'+item.identity);
    const fromEvidence=row=>({key:row.skill,label:label(row.skill),identity:row.item,
      ...evidenceScore(row),date:row.date,hint:row.hint});
    const evidence=dedup(data.evidence.filter(row=>row.path===path),row=>row.transferId||[row.item,row.date,row.origin].join('|'));
    const byDate=new Map();
    for(const row of evidence) {
      if (!byDate.has(row.date)) byDate.set(row.date,[]);
      byDate.get(row.date).push(row);
    }
    const consumed=new Set();
    const attempts=dedup(data.attempts.filter(row=>row.id===path),row=>row.transferId||
      [row.mode,row.kind??'',row.date,row.score,row.total].join('|'));
    const activities=attempts.map(row=>{
      const type=row.mode==='simulation'?(['diagnostic','skills'].includes(row.kind)?'diagnostic':'exam'):
        ({games:'game',daily:'daily',practice:'practice'})[row.mode];
      const kind=row.kind||row.mode;
      const matched=(byDate.get(row.date)||[]).filter(entry=>entry.origin===kind||entry.origin===row.mode||
        row.mode==='simulation'&&entry.origin==='short');
      matched.forEach(entry=>consumed.add(entry));
      const results=scoreRows(matched.map(fromEvidence));
      for (const skill of row.skillResults||[]) {
        if (!results.some(item=>item.key===skill.key)&&skill.max>0) {
          results.push({key:skill.key,label:skill.label,identity:skill.key,score:skill.points,total:skill.max,date:row.date});
        }
      }
      const legacy=(row.assessed||[]).map(index=>adapter.legacySkill(path,index)).filter(Boolean);
      const score=row.pointsEarned??row.points??row.score;
      return {id:'attempt:'+row.date+':'+kind,type,date:row.date,durationMs:row.durationMs,kind,score,total:row.pointsPossible??(row.evaluatedTotal??row.total),
        title:adapter.attemptTitle(row,type),skills:results,legacy,legacyMissed:row.missed.map(index=>adapter.legacySkill(path,index)).filter(Boolean)};
    });
    for(const row of evidence) {
      if (consumed.has(row)||!independent.has(row.origin)) continue;
      const skill=fromEvidence(row);
      if (!skill.label) continue;
      activities.push({id:'exercise:'+row.date+':'+row.item,type:'practice',date:row.date,
        kind:'exercise',title:'تدريب تفاعلي · '+skill.label,skills:[skill],...evidenceScore(row)});
    }
    activities.push(...labRows(data,path,adapter));
    const gameSummary=[];
    for(const [key,game] of Object.entries(data.games)) {
      const scope=globalThis.QabasScienceGames?.identify(key);
      if(scope ? scope.path!==path : path!=='timss4math'||!games[key]) continue;
      const subject=scope?globalThis.QabasScienceGames.context(scope.path,scope.term):'';
      const title=scope?scope.name+' · '+subject:games[key];
      const stages=Object.values(game.stages);
      if(stages.length||game.history?.length) gameSummary.push({key,title,
        stages:stages.filter(stage=>stage.done).length,best:stages.length?Math.max(...stages.map(stage=>stage.best)):null});
      for(const row of game.history||[]) {
        const skills=scope? (row.items||[]).flatMap(item=>{
          const skill=adapter.gameScienceSkill?.(path,item.id,scope.term);
          return skill?[{...skill,identity:item.id,score:Number(item.ok),total:1,date:row.date,hint:item.hints>0}]:[];
        }):row.skills.map(skill=>({...skill,key:'game:'+key+':'+skill.stage,label:gameTopics[key][skill.stage]}));
        activities.push({...row,id:'game:'+key+':'+row.started,type:'game',kind:key,title,shortTitle:scope?.name,skills});
      }
    }
    const ordered=activities.sort((a,b)=>(b.date??-1)-(a.date??-1));
    const book=adapter.masteryBook?adapter.masteryBook(path,data):QabasMastery.collect({
      path,evidence,games:data.games,question:adapter.question,gameIdentity:adapter.gameIdentity
    });
    const all=[...skills.values()].map(skill=>{
      const samples=book.get(skill.key)||[];
      const mastery=QabasMastery.assessment(samples);
      return {key:skill.key,id:skill.key,label:skill.label,unit:skill.unit,...mastery,evidence:samples};
    });
    const assessed=all.filter(skill=>skill.percentage!==null),unassessed=all.filter(skill=>skill.percentage===null);
    return {activities:ordered,assessed,unassessed,all,gameSummary,performance:QabasMastery.performance(all.flatMap(row=>row.evidence),path,{history:true}),trend:QabasMastery.trend(attempts.map(row=>row.comparisonSession)),legacySkills:ordered.some(row=>row.legacy?.length)};
  }

  function cards(path,data,adapter) {
    return [4,8].map(grade=>'<section class="family-grade"><h3>'+QabasIcons.tile(grade===4?'grade-four':'grade-eight')+
      (grade===4?'الصف الرابع':'الصف الثامن')+'</h3><div class="family-cards">'+paths.filter(key=>key.startsWith('timss'+grade)).map(key=>{
        const found=data.attempts.some(row=>row.id===key)||data.evidence.some(row=>row.path===key&&independent.has(row.origin))||
          data.labs[key]?.length||data.labHistory?.some(row=>row.path===key)||
          Object.entries(data.games).some(([id,game])=>(globalThis.QabasScienceGames?.identify(id)?.path||
            (games[id]?'timss4math':''))===key&&(Object.keys(game.stages).length||game.history?.length));
        const route='progress~family-'+key;
        return '<a class="card home-card family-path" href="#'+route+'" '+(key===path?'aria-current="page"':'')+'>'+
          '<span class="icon qabas-icon-tile">'+QabasIcons.html(QabasIcons.subject(key))+'</span>'+
          '<h4>'+content(adapter.subject(key))+'</h4><p>'+ (found?'أنشطة محفوظة':'لا نتائج محفوظة')+
          '</p><span class="arrow" aria-hidden="true">←</span></a>';
      }).join('')+'</div></section>').join('');
  }
  const storageNote='تظهر النتائج المحفوظة في هذا المتصفح. إذا استخدم ابنك جهازًا آخر، استورد نسخة من تقدّمه باستخدام خاصية نقل التقدّم.';
  function empty(path) {
    return '<section class="learning-box family-empty">'+QabasIcons.tile('family-progress')+
      '<h3>لا توجد نتائج محفوظة'+(path?' لهذه المادة':'')+'</h3>'+
      '<p>ابدآ نشاطًا في هذا المتصفح، أو استوردا نسخة التقدّم من جهاز ابنك.</p><div class="family-actions">'+
      link('progress-transfer','استيراد تقدّم ابني',true)+
      (path?link('qb-lessons-'+path,'تدرّب مع ابنك'):'')+
      '<button class="btn secondary" type="button" data-family-student>'+QabasIcons.html('student')+' الانتقال إلى دور الطالب</button></div></section>';
  }
  function skillReport(model) {
    const rows=model.all.flatMap(skill=>{
      const result=QabasMastery.describe(skill.evidence,{history:true});
      return result.observed?[[content(skill.label),number.format(result.correct),number.format(result.wrong),
        number.format(result.partial),number.format(result.independent),number.format(result.assisted)]]:[];
    });
    return rows.length?QabasPrint.table('تفاصيل المهارات',['المهارة','صحيحة','خاطئة','جزئية','مستقلة','بمساعدة'],rows,'',
      [null,'correct','wrong','partial','info','info']):'';
  }

  const unitIconIndex={
    'add-subtract':0,patterns:1,multiplication:2,division:3,solids:4,
    measurement:5,fractions:6,decimals:7,sets:8,'number-line':9,
    pythagoras:10,proportion:11,percent:12,volume:13,equations:14,
    'linear-functions':15,chance:16,'solar-system':17,digestion:18,'soil-fossils':19,
    adaptation:20,'force-motion':21,'thermal-energy':22,weather:23,mixtures:24,
    fluids:25,'waves-optics':26,'bones-muscles':27,circulation:28,cells:29,
    'place-value':30,statistics:31,'area-multiplication':32,'spatial-rotation':33,'pond-ecosystem':34,
    'plants-animals':35,'body-systems':36,'human-development':37,'phase-changes':38
  };
  const unitIcons={
    timss4math:['place-value','add-subtract','statistics','patterns','multiplication','area-multiplication','division','solids','spatial-rotation','measurement','fractions','decimals'],
    timss8math:['sets','number-line','pythagoras','proportion','percent','spatial-rotation','volume','equations','linear-functions','statistics','chance'],
    timss4science:['cells','plants-animals','phase-changes','solar-system','body-systems','pond-ecosystem','adaptation','force-motion','thermal-energy','soil-fossils'],
    timss8science:['mixtures','circulation','digestion','solar-system','fluids','waves-optics','bones-muscles','human-development','weather','force-motion']
  };
  function unitIcon(path,chapterId) {
    const art=unitIcons[path]?.[chapterId-1];
    const index=unitIconIndex[art];
    if(index===undefined) return QabasIcons.tile(QabasIcons.subject(path));
    const x=(index%8)*100/7;
    const y=Math.floor(index/8)*25;
    return `<span class="qabas-icon-tile" aria-hidden="true"><span class="qabas-art family-unit-art" data-family-unit-art="${art}"
      style="--family-unit-x:${x}%;--family-unit-y:${y}%"></span></span>`;
  }

  function trends(model) {
    const change=model.trend;
    const chart=change?'<ol class="family-trend">'+[['نقطة البداية',change.initial],['الأداء الحالي',change.current]].map(([label,value])=>
      '<li><span>'+label+'</span><meter data-report-tone="info" min="0" max="100" value="'+value+'" aria-label="'+label+'"></meter><strong>'+percent(value)+'</strong></li>').join('')+'</ol>'+
      '<p>'+ (change.change===0?'لا تغيّر مرصود':change.change>0?'تحسّن مرصود':'انخفاض مرصود')+
      ' · '+number.format(Math.abs(change.change))+' نقطة مئوية.</p>':
      '<p>يظهر اتجاه التقدّم بعد قياسين متكافئين يحلّهما ابنك دون مساعدة.</p>';
    const latest=model.activities[0];
    return '<section class="learning-box family-overview" data-family-section="summary"><h3>ملخص المتابعة الأسرية</h3>'+
      (latest?'<p><strong>أحدث نشاط</strong> '+content(latest.title)+' · '+dateText(latest.date)+' · '+scoreText(latest)+'</p>':'')+chart+'</section>';
  }
  function familyAdvice(path,model){
    const skills=model.all.filter(row=>row.evidence.length).map(row=>({...row,...QabasMastery.suggest(row.evidence)}))
      .sort((a,b)=>a.priority-b.priority);
    const strength=skills.find(row=>row.kind==='extend');
    const priority=skills.find(row=>row.kind==='examples'||row.kind==='review');
    const next=skills[0];
    return '<section class="learning-box" data-family-section="priorities"><h3>أولويات التحسين</h3>'+
      (priority?'<p><strong>مهارة للمراجعة</strong> '+content(priority.label)+'</p>':'')+
      (strength?'<p><strong>نقطة قوة</strong> '+content(strength.label)+'</p>':'')+
      (!strength&&!priority?'<p>تتضح الأولويات بعد مزيد من الإجابات المستقلة.</p>':'')+
      '</section><section class="learning-box" data-family-section="support"><h3>كيف أساعد ابني؟</h3>'+
      '<p>'+QabasDiagnostics.trainingInstruction(next?.kind||'explore',!!next,true)+
      (next&&!priority?' <strong>'+content(next.label)+'</strong>':'')+'</p>'+
      QabasDiagnostics.nextStep(path,next?.key,next?.kind,'تدرّب مع ابنك')+'</section>';
  }
  function matchRows(model,filters) {
    return model.activities.filter(row=>(!filters.type||row.type===filters.type)&&
      (!filters.skill||row.skills.some(skill=>skill.key===filters.skill)||row.legacy?.includes(filters.skill.replace(/^label:/,'')))&&
      (!filters.from&&!filters.to||row.date!==null&&(!filters.from||day(row.date)>=filters.from)&&(!filters.to||day(row.date)<=filters.to)));
  }
  const reportFormat='<label class="family-report-format">تنسيق التقرير <select data-family-format><option value="brief">مختصر</option><option value="full">مفصّل</option></select></label>';
  const documentActions=(key,single=false)=>documentReportCards("QabasFamily.export('MODE','"+key+"')",
    single?'طباعة النشاط':key==='all'?'طباعة تقارير جميع المواد':'طباعة تقرير التقدّم',
    single?'تنزيل النشاط PDF':key==='all'?'تنزيل تقارير جميع المواد PDF':'تنزيل تقرير التقدّم PDF');
  let state;
  function read(source) {
    return QabasProgress.family(source).collect().data;
  }
  function show(path,adapter) {
    let data,sourceAvailable;
    try {data=read();}
    catch {adapter.show('<p role="status">تعذّر قراءة التقدّم المحلي. تحقّق من إعدادات التخزين في هذا المتصفح.</p><p>'+storageNote+'</p>',title);return;}
    try {sourceAvailable=QabasRoles.familySource()==='parent'||QabasProgress.family('parent').hasProgress(read('parent'));}
    catch {sourceAvailable=false;}
    const available=paths.map(key=>[key,build(data,key,adapter)]);
    const models=available.filter(([,value])=>value.activities.length||value.gameSummary.length);
    const currentPath=path||models.slice().sort(([,a],[,b])=>(b.activities[0]?.date||0)-(a.activities[0]?.date||0))[0]?.[0];
    const model=available.find(([key])=>key===currentPath)?.[1];
    const profile=adapter.profile?.();
    state={path:currentPath,adapter,model,models};
    const hasResults=model?Boolean(model.activities.length||model.gameSummary.length):Boolean(models.length);
    const skillFilters=model?[
      ...model.assessed.map(skill=>[skill.key,skill.label]),
      ...dedup(model.activities.flatMap(row=>row.skills.filter(skill=>skill.key&&!model.assessed.some(item=>item.key===skill.key))
        .map(skill=>[skill.key,skill.label])),item=>item[0]),
      ...[...new Set(model.activities.flatMap(row=>row.legacy||[]))].map(label=>['label:'+label,label])
    ]:[];
    const recordDetails=disclosure('عن سجل المتابعة','privacy','<p>'+storageNote+'</p>'+
      '<div class="family-actions">'+(hasResults?link('progress-transfer','نقل تقدّم ابني'):'')+
      (sourceAvailable?'<button class="btn secondary" type="button" data-family-source>اختيار سجل المتابعة</button>':'')+'</div>'+
      (sourceAvailable?'<p>السجل المعروض: '+(QabasRoles.familySource()==='parent'?'سجل الأسرة السابق.':'سجل الطالب على هذا المتصفح.')+'</p>':''),
      {className:'family-record-help'});
    const reports='<section id="qabasFamilyReports" class="learning-box" data-family-section="reports"><h3>تقارير التقدّم</h3>'+
      (hasResults||models.length?reportFormat:'')+
      (hasResults?'<div data-family-report-actions>'+documentActions('filtered')+'</div>':'')+
      (models.length?'<details><summary>تقارير جميع المواد</summary>'+documentActions('all')+'</details>':'')+'</section>';
    adapter.show('<div class="family-progress family-layout">'+
      '<div class="family-context" data-family-section="scope">'+
      (currentPath?'<div class="family-context-title">'+QabasIcons.tile(QabasIcons.subject(currentPath))+
        '<div><h3>'+content(adapter.label(currentPath))+'</h3>'+
        (profile?.name?'<p>'+content(profile.name)+'</p>':'')+'</div></div>':'')+
      '<details class="family-path-picker"><summary>'+(currentPath?'تغيير الصف أو المادة':'اختر الصف والمادة')+'</summary>'+
        '<div class="family-path-options">'+cards(currentPath,data,adapter)+'</div></details></div>'+
      (hasResults?trends(model)+'<div class="family-panels">'+familyAdvice(currentPath,model)+'</div>'+
        QabasDiagnostics.performance(currentPath,model.all.flatMap(row=>row.evidence),model.all,
          {history:true,parent:true,scopeLabel:'أحدث إجابة لكل سؤال أو مجموعة متكافئة.'}):empty(path))+
      (models.length?reports:'')+
      (hasResults?'<details class="learning-box family-log" data-family-section="log"><summary>سجل الأنشطة التعليمية</summary><form class="family-filters qb-no-print">'+
        '<label>نوع النشاط<select name="type"><option value="">جميع الأنشطة</option>'+Object.entries(types).map(([id,name])=>
          '<option value="'+id+'">'+esc(name)+'</option>').join('')+'</select></label>'+
        '<label>المهارة<select name="skill"><option value="">جميع المهارات</option>'+skillFilters.map(([key,label])=>
          '<option value="'+esc(key)+'">'+esc(label)+'</option>').join('')+'</select></label>'+
        '<label>من تاريخ<input type="date" name="from"></label><label>إلى تاريخ<input type="date" name="to"></label></form>'+
        '<p class="family-log-status" aria-live="polite"></p><div data-family-activities></div></details>'+adapter.certificate(currentPath,data.evidence):'')+
      recordDetails+'</div>',title);
    const page=document.querySelector('.family-progress');
    if (!page) return;
    page.querySelector('[data-family-student]')?.addEventListener('click',adapter.student);
    page.querySelector('[data-family-source]')?.addEventListener('click',async event=>{
      const next=QabasRoles.familySource()==='parent'?'learner':'parent';
      const label=next==='learner'?'سجل الطالب على هذا المتصفح':'سجل الأسرة السابق';
      if(await QabasActionDialog.ask({title:'تغيير سجل المتابعة',message:'سيُعرض '+label+'. ستبقى السجلات منفصلة.',safe:'الاحتفاظ بالسجل الحالي',accept:'عرض السجل',icon:'view',trigger:event.currentTarget})&&page.isConnected) {
        if(QabasRoles.save({familyProgressSource:next})) show(path,adapter);
      }
    });
    if (page.querySelector('.family-filters')) {
      page.querySelector('.family-filters').addEventListener('submit',event=>event.preventDefault());
      page.querySelector('.family-filters').addEventListener('change',()=>refreshLog(page));
      refreshLog(page);
    }
  }
  function activity(row) {
    const grouped=new Map();
    for(const part of row.skills) {
      const key=part.key??part.stage;
      const current=grouped.get(key)||{label:part.label,score:0,total:0};
      current.score+=part.score;current.total+=part.total;
      grouped.set(key,current);
    }
    const skills=[...grouped.values()];
    const duration=row.durationMs??(row.type==='game'?QabasPrint.elapsed(row.started,row.date):null);
    return '<section class="family-activity"><h4>'+content(row.title)+'</h4>'+
      QabasPrint.metrics(QabasPrint.timing(row.date,duration),'timing')+'<p>'+scoreText(row)+'</p>'+
      (row.items?.length?'<p>صحيحة مستقلة: '+number.format(row.items.filter(item=>item.ok&&!item.hints).length)+
        ' · صحيحة بمساعدة: '+number.format(row.items.filter(item=>item.ok&&item.hints).length)+
        ' · التلميحات: '+number.format(row.items.reduce((sum,item)=>sum+item.hints,0))+'</p>':'')+
      (skills.length?'<ul class="family-scores">'+skills.map(skill=>
        '<li class="qreport-callout" data-report-tone="'+QabasPrint.performance(pct(skill.score,skill.total))+'">'+content(skill.label)+' · '+scoreText(skill)+'</li>').join('')+'</ul>':row.legacy?.length?'<p>نطاق المهارات: '+badges(row.legacy)+'</p>':'')+
      (row.legacyMissed?.length?'<p>مهارات للمراجعة في هذه المحاولة: '+badges(row.legacyMissed)+'</p>':'')+'</section>';
  }
  function refreshLog(page,limit=12) {
    const form=page.querySelector('.family-filters');
    const filters=Object.fromEntries(new FormData(form));
    const rows=matchRows(state.model,filters);
    const target=page.querySelector('[data-family-activities]');
    const invalid=filters.from&&filters.to&&filters.from>filters.to;
    page.querySelector('.family-log-status').textContent=invalid?'اختر تاريخ نهاية يساوي تاريخ البداية أو يليه.':
      rows.length?'أنشطة مطابقة: '+number.format(rows.length):'لا توجد أنشطة تطابق عوامل التصفية.';
    page.querySelector('[data-family-report-actions]').hidden=!(rows.length||!Object.values(filters).some(Boolean));
    target.innerHTML=rows.slice(0,limit).map(row=>row.labReport?QabasProgressReport.labCard(row,true):
      '<article class="family-log-row"><details><summary>'+content(row.title)+'<span>'+dateText(row.date)+'</span></summary>'+
      activity(row)+documentActions('activity-'+state.model.activities.indexOf(row),true)+'</details></article>').join('')+
      (rows.length>limit?'<button type="button" class="btn secondary" data-family-more>عرض أنشطة أخرى</button>':'');
    QabasProgressReport.mountLabIcons(target);
    target.querySelector('[data-family-more]')?.addEventListener('click',()=>{
      refreshLog(page,limit+12);
      target.children[limit]?.querySelector('summary,a')?.focus();
    });
  }
  function exportReport(mode,key) {
    if (QabasRoles.role!=='parent'||!state||!document.querySelector('.family-progress')) return;
    const {model,path,adapter,models}=state;
    const detailed=document.querySelector('[data-family-format]')?.value==='full';
    if(key==='all' && models.length) {
      const source=document.createElement('article');
      source.innerHTML=models.map(([subject,report])=>'<section><h3 class="qprint-section">'+content(adapter.label(subject))+
        '</h3>'+QabasProgressReport.domainCards(report.performance)+QabasDiagnostics.nextActivity(subject,report.all,true,true)+
        (detailed?skillReport(report)+report.activities.map(activity).join(''):'')+'</section>').join('');
      adapter.export(mode,source,'رحلة تقدّم ابني | التقرير الكامل','','تقرير رحلة تقدّم ابني','');
      return;
    }
    if(!model) return;
    const form=document.querySelector('.family-filters');
    const filters=Object.fromEntries(new FormData(form));
    const single=key.startsWith('activity-');
    const chosen=single?model.activities[Number(key.slice(9))]:null;
    const rows=single?(chosen?[chosen]:[]):matchRows(model,filters);
    const filtered=Object.values(filters).some(Boolean);
    if(!rows.length&&(single||filtered||!model.gameSummary.length)) return;
    const reportTitle=single?'تقرير نشاط | '+(chosen.shortTitle||chosen.title):filtered?'تقرير التقدّم حسب عوامل التصفية':'رحلة تقدّم ابني | تقرير التقدّم الكامل';
    const source=document.createElement('article');
    source.innerHTML=(!single?(filtered?'<p>الأنشطة المطابقة: '+number.format(rows.length)+'</p>':QabasProgressReport.domainCards(model.performance)+
      QabasDiagnostics.nextActivity(path,model.all,true,true)+(detailed?skillReport(model):'')):'')+
      (single||detailed?rows.map(activity).join(''):filtered?'<ul>'+rows.map(row=>'<li>'+content(row.title)+' · '+scoreText(row)+'</li>').join('')+'</ul>':'');
    const scope=filters.from||filters.to?[filters.from&&dateText(Date.parse(filters.from)),filters.to&&dateText(Date.parse(filters.to))].filter(Boolean).join(' إلى '):'';
    adapter.export(mode,source,reportTitle,path,single?'تقرير نشاط':'تقرير رحلة تقدّم ابني',single?'':scope,rows);
  }

  globalThis.QabasFamily=Object.freeze({title,build,labRows,matchRows,show,unitIcon,disclosure,export:exportReport});
})();
