(() => {
  const stages=[
    ['التشخيص وتحديد الاحتياجات','diagnostic'],
    ['التدريب الموجّه','companion'],
    ['التدريب المختلط','training'],
    ['محاكاة الاختبار','simulation'],
    ['مراجعة الأخطاء والمهارات السابقة','review']
  ];
  const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bahrain',year:'numeric',month:'2-digit',day:'2-digit'});
  const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
  const complete=(path,since)=>{
    const events=(readAttempts()||[]).filter(row=>row.id===path&&row.date>=since);
    const rows=qbMasteryRows(path).filter(row=>row.date>=since&&!row.empty&&!row.invalid);
    const reviews=qbReviewRows(path);
    const guided=new Set(['guided','independent','reasoning','example','prerequisite','lesson','practice','bank']);
    return [events.some(row=>['diagnostic','skills'].includes(row.kind)),
      rows.some(row=>guided.has(row.origin)),
      events.some(row=>row.mode==='practice'&&(row.selectedSkills?.length>1||new Set(row.assessed||[]).size>1)),
      events.some(row=>row.mode==='simulation'&&!['diagnostic','skills'].includes(row.kind)&&row.assessed?.length),
      reviews.some(row=>row.resolved&&row.due-7*qbDay>=since)||
        rows.some(row=>row.origin==='review'&&row.correct&&!row.hint&&reviews.some(review=>review.correctIds.includes(row.item)))
    ];
  };
  function currentActivity(config,step) {
    const {path,minutes}=config;
    const rows=qbMapData(path);
    const [next]=QabasDiagnostics.nextActivities(path,rows);
    const subject=subjectTitle(path);
    const resume=qbResumeActivity(path,true);
    if(resume)return {...resume,reason:'لديك محاولة محفوظة يمكنك متابعتها.',time:null};
    if(step===0){
      const assess=next?.kind==='explore'?next.route:'qb-diagnostic-'+path;
      return {route:assess,button:'ابدأ التشخيص',reason:'نبدأ بجمع أدلة تحدد المهارة التي تحتاج إلى دعم.',time:Math.min(minutes,7)};
    }
    if(step===1&&next){
      const id=next.key;
      const route=id&&QabasLearnMaster.lesson(path,id)?QabasLearnMaster.route(path,id,'learn'):next.route;
      return {route,button:'ابدأ التدريب الموجّه',reason:next.reason,time:Math.min(minutes,8)};
    }
    if(step===2){
      const picked=rows.filter(row=>row.items?.length).sort((a,b)=>b.evidence.length-a.evidence.length).slice(0,2).map(row=>row.key);
      const pool=new Set(assessmentScopedPool({path,semester:0},'simulation').map(q=>QabasMastery.skill(q)));
      const skills=[...new Set([...picked.filter(id=>pool.has(id)),...pool])].filter(Boolean).slice(0,2);
      return {route:QabasDiagnostics.route(path,skills,skills.length>1?'practice':'setup',{per:2}),
        button:'ابدأ التدريب المختلط',reason:'جرّب أسئلة من مهارات مختلفة في '+subject+'.',time:Math.min(minutes,10)};
    }
    if(step===3){
      return {route:minutes>=30?'qb-full-'+path:assessmentBankEntry(assessmentScopeBankRoute({path}),'simulation'),
        button:'ابدأ المحاكاة',reason:'تدرّب على واجهة الاختبار وأجب دون تلميحات.',time:minutes>=30?30:minutes};
    }
    if(step===4)return {route:next?.kind==='due'?next.route:'qb-mistakes-'+path,
      button:'افتح المراجعة',reason:'راجع الأسئلة المستحقة أو عد إلى شرح المهارات السابقة.',time:Math.min(minutes,7)};
    return {route:'qb-map-'+path,button:'عرض خريطة أدائي',reason:'تظهر هنا الشواهد المحفوظة من مراحل الخطة.',time:null};
  }
  function resources(path) {
    const questions=assessmentScopedPool({path,semester:0},'simulation');
    const bank=scope=>assessmentBankEntry(assessmentScopeBankRoute({path,semester:0,...scope}),'simulation');
    const domains=[...new Set(questions.map(q=>q.contentDomain||q.domain).filter(Boolean))];
    const types=[...new Set(questions.map(assessmentQuestionType))];
    const links=items=>'<div class="q-workspace-actions">'+items.join('')+'</div>';
    return '<details class="learning-box" data-plan-resources><summary>أدوات الاستعداد</summary>'+
      '<h4>مجالات التفكير</h4>'+links(QabasMastery.levels.filter(cognitive=>questions.some(q=>QabasMastery.cognitive(q)===cognitive))
        .map(cognitive=>actionButton(bank({cognitive}),cognitive,'bank')))+
      (domains.length?'<details><summary>مجالات المحتوى</summary>'+links(domains.map(domain=>actionButton(bank({domain}),domain,'bank')))+'</details>':'')+
      '<details><summary>أنواع الأسئلة</summary>'+links(types.filter(type=>assessmentTypeLabels[type])
        .map(type=>actionButton(bank({type}),assessmentTypeLabels[type],'bank')))+'</details>'+
      '<h4>المحاكاة والمراجعة</h4><p>حدّد وقتًا للمحاكاة واترك دقائق لمراجعة إجاباتك قبل التسليم.</p>'+
      links([qbRouteLink('full',path,'إعداد اختبار موقّت'),qbRouteLink('mistakes',path,'مراجعة أخطائي'),
        qbRouteLink('map',path,'عرض خريطة أدائي')])+'</details>';
  }
  function display(host,config){
    const today=calendar.format(new Date());
    const done=config?complete(config.path,config.started):[];
    const step=done.indexOf(false);
    const activity=config?currentActivity(config,step):null;
    const options=Object.keys(routesData).map(path=>'<option value="'+path+'"'+(path===config?.path?' selected':'')+'>'+subjectTitle(path)+'</option>').join('');
    const clock=(config&&validDate(config.target)?qbDate.format(new Date(config.target+'T12:00:00Z')):'');
    host.innerHTML='<h3>خطة الاستعداد</h3>'+
      (activity?'<section class="learning-box qperf-next" data-plan-today><h4>'+QabasIcons.tile(step<0?'progress':stages[step][1])+' اليوم</h4>'+
      '<p><strong>'+(step<0?'الخطوات مكتملة':stages[step][0])+'</strong> · '+subjectTitle(config.path)+'</p>'+
      '<p>'+activity.reason+'</p>'+(clock?'<p>الموعد المستهدف: '+clock+'</p>':'')+
      (activity.time?'<p>الوقت المتوقع: '+arNum(activity.time)+' دقائق.</p>':'')+
      actionButton(activity.route,activity.button)+
      '<p data-plan-completed>المراحل المكتملة: '+arNum(done.filter(Boolean).length)+' من '+arNum(stages.length)+'</p></section>'+
      '<details><summary>المراحل القادمة والسجل</summary><ol>'+stages.map(([label],i)=>
        '<li>'+label+' · '+(done[i]?'مكتملة':i===step?'اليوم':'قادمة')+'</li>').join('')+'</ol></details>':
      '<p>اختر المادة والوقت المتاح لتظهر مهمتك الأولى هنا.</p>')+(config?resources(config.path):'')+
      '<details'+(config?'':' open')+'><summary>'+ (config?'تعديل الخطة':'إعداد خطة اختيارية')+'</summary>'+
      '<form class="q-workspace-fields"><label>الصف والمادة<select name="subject">'+options+'</select></label>'+
      '<label>الموعد المستهدف<input type="date" name="target" required min="'+today+'" value="'+(config&&validDate(config.target)?config.target:'')+'"></label>'+
      '<label>الوقت المتاح يوميًا<select name="minutes">'+[5,10,15,20,30,45,60].map(minute=>'<option value="'+minute+
        '"'+(minute===(config?.minutes||10)?' selected':'')+'>'+arNum(minute)+' دقائق</option>').join('')+'</select></label>'+
      '<button type="submit" class="btn primary">حفظ الخطة</button><p role="status"></p></form></details>';
    host.querySelector('form').onsubmit=event=>{
      event.preventDefault();
      const fields=new FormData(event.target);
      const path=fields.get('subject'),target=fields.get('target'),minutes=Number(fields.get('minutes'));
      if(!Object.hasOwn(routesData,path)||!validDate(target)||target<today||![5,10,15,20,30,45,60].includes(minutes))return;
      const next={path,target,minutes,started:config?.path===path?config.started:Date.now()};
      const plans=qbRead('study-plans',{});
      if(!qbWrite('study-plans',{...plans,selected:path,[path]:{...next,started:plans[path]?.started??next.started}})){
        event.target.querySelector('[role="status"]').textContent='تعذّر حفظ الخطة على هذا الجهاز.';
        return;
      }
      mount(host);
      host.querySelector('[data-plan-today] h4')?.scrollIntoView({block:'nearest',behavior:'instant'});
    };
  }
  function mount(host) {
    const state=qbRead('study-plans',{});
    const saved=Object.hasOwn(routesData,state?.selected)?state[state.selected]:null;
    display(host,saved&&Number.isFinite(saved.started)?saved:null);
  }
  globalThis.QabasStudyPlan=Object.freeze({mount});
})();
