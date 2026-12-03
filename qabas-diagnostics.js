/* Planner for diagnostic, paper, practice and game sessions. */
(() => {
  const subjects=['timss4math','timss4science','timss8math','timss8science'];
  const {goals,labels,minimum}=QabasMastery;
  const esc=x=>math4Safe(String(x ?? ''));
  const actionModes={run:'simulation',paper:'worksheet',practice:'practice',games:'games'};
  let planner;

  function skill(q) {
    const primary=QabasMastery.skill(q);
    const secondary=Array.isArray(q.secondarySkillIds)?[...new Set(q.secondarySkillIds.filter(id=>typeof id==='string' && id!==primary))]:[];
    return {primary,secondary};
  }

  function registry(path) {
    const known=new Map(qbPathSkills(path).map(({items,...s})=>[s.key,s]));
    for (const q of assessmentScopedPool({path,semester:0})) {
      const key=skill(q).primary;
      if (!known.has(key)) known.set(key,{key,label:q.skillName || q.lesson || q.skill,semester:q.semester,chapter:q.chapter,chapterId:q.chapterId,lessonId:q.lessonId});
    }
    return known;
  }
  function link(path,keys=[],action='setup',label='تشخيص المهارات',settings={}) {
    return actionButton(route(path,keys,action,settings),label);
  }
  function route(path,keys,action,settings={}) {
    const tail=new URLSearchParams();
    if(keys.length)tail.set('skills',JSON.stringify([...new Set(keys)].sort()));
    for(const field of ['per','level','role','mode','purpose'])if(settings[field])tail.set(field,settings[field]);
    return (action==='setup'?'qb-diagnostic':'qb-skills-'+action)+'-'+path+(tail.size?'~'+tail:'');
  }
  function read(path,source='') {
    const params=new URLSearchParams(source);
    const known=registry(path);
    let keys=[];
    try {const input=JSON.parse(params.get('skills') || '[]');if(Array.isArray(input))keys=input;} catch { /* Malformed links open the planner. */ }
    const count=Number(params.get('per')),role=globalThis.QabasRoles?.role || params.get('role'),mode=params.get('mode');
    const purpose=['complete','reevaluate'].includes(params.get('purpose'))?params.get('purpose'):'';
    return {path,semester:0,purpose,skills:[...new Set(keys.filter(key=>known.has(key)))].sort(),
      per:params.get('per')==='auto'?'auto':Number.isInteger(count) && count>=1 && count<=20?count:minimum,
      role:['parent','teacher'].includes(role)?role:'student',level:role==='teacher'&&levelNames.includes(params.get('level'))?params.get('level'):'',
      mode:Object.values(actionModes).includes(mode)?mode:'simulation'};
  }
  function keyOf(scope) {
    const key=new URLSearchParams({skills:JSON.stringify([...scope.skills].sort()),per:scope.per,level:scope.level||''});
    if(scope.purpose) key.set('purpose',scope.purpose);
    return key.toString();
  }

  function prepare(scope,mode='simulation') {
    const pool=assessmentScopedPool({path:scope.path,semester:0,level:scope.level},mode==='worksheet'?undefined:'simulation');
    const candidates=Object.groupBy(pool,q=>skill(q).primary);
    const recent=new Set(scope.purpose&&mode==='simulation'?qbMasteryRows(scope.path).flatMap(row=>row.aliases||[]):[]);
    const eligible=question=>QabasMastery.aliases(question).every(alias=>!recent.has(alias));
    const fresh=new Map(pool.map(question=>[question.id,eligible(question)]));
    const fingerprint=new Map(pool.map(q=>[q.id,mode==='practice'?practiceQuestionKey(q):
      q.sourceQuestionImage && assessmentRequiresReview(q)?q.sourceQuestionImage:
      math4SearchText(assessmentDisplayPrompt(q))+'|'+(q.sourceGraph?.src || q.diagram || JSON.stringify(q.mathVisual || q.table || ''))]));
    const allocate=(ids,limit)=>{
      const questions=[],counts=new Map(),families=new Set(),prompts=new Set(),used=new Set(),axes=new Map();
      for(let i=0;i<limit;i++) {
        let found=false;
        for(const key of ids) {
          const tally=axes.get(key) || new Map();
          let best=null,score=Infinity;
          for(const q of candidates[key]||[]) {
            if(used.has(q.id)||families.has(q.family||q.id)||prompts.has(fingerprint.get(q.id)))continue;
            const rank=(fresh.get(q.id)?0:1000)+3*(tally.get(q.cognitive)||0)+2*(tally.get(assessmentQuestionType(q))||0)+(tally.get(q.level)||0);
            if(rank<score){best=q;score=rank;}
          }
          if(!best)continue;
          found=true;questions.push(best);used.add(best.id);families.add(best.family||best.id);prompts.add(fingerprint.get(best.id));
          counts.set(key,(counts.get(key)||0)+1);
          for(const axis of [best.cognitive,assessmentQuestionType(best),best.level])tally.set(axis,(tally.get(axis)||0)+1);
          axes.set(key,tally);
        }
        if(!found)break;
      }
      return {questions,counts};
    };
    const available=new Map(Object.keys(candidates).map(key=>[key,allocate([key],candidates[key].length).questions.length]));
    const requested=scope.per==='auto'?Math.max(minimum,Math.min(10,Math.floor(36/Math.max(1,scope.skills.length)))):scope.per;
    const desired=mode==='simulation'?Math.max(minimum,requested):requested;
    const sorted=[...new Set(scope.skills)].sort((a,b)=>(available.get(a)||0)-(available.get(b)||0));
    const result=allocate(sorted,desired);
    const shortage=sorted.filter(key=>(result.counts.get(key)||0)<desired);
    return {...result,available,desired,shortage,reused:result.questions.filter(q=>!fresh.get(q.id)).length,
      ready:sorted.length>0&&(mode==='simulation'?result.questions.length>0:!shortage.length)};
  }
  function questions(scope,mode) {
    const result=prepare(scope,mode);
    return result.ready?shuffled(result.questions).map(q=>q.fixedChoiceOrder || q.shuffleOptions===false?q:math4ShuffleChoices(q)):[];
  }

  function show(path,source='') {
    planner={...read(path,source),known:registry(path),term:'',chapter:'',lesson:'',search:'',page:0};
    const resume=qbRead(qbDraftName(path,'simulation',0,'skills'),null)?.skillsRoute;
    const game=qbRead(qbDraftName(path,'games',0,'skills-games'),null)?.skillsRoute;
    qbPage(path,'إعداد تشخيص المهارات',`<div id="qmdPlanner" class="qmd">
      <p>اختر مهارة واحدة أو عدة مهارات. يظهر التقييم بعد تسليم الجلسة.</p>
      ${typeof resume==='string' && resume.startsWith('qb-skills-run-'+path+'~')?actionButton(resume,'استئناف التشخيص المحفوظ'):''}
      ${typeof game==='string' && game.startsWith('qb-skills-games-'+path+'~')?actionButton(game,'استئناف جولة اللعب المحفوظة'):''}
      <div class="qmd-controls">
        <label hidden>الواجهة<select data-field="role"><option value="student">الطالب</option><option value="parent">ولي الأمر</option><option value="teacher">المعلم</option></select></label>
        <label>نوع الجلسة<select data-field="mode"><option value="simulation">تشخيص إلكتروني</option><option value="worksheet">اختبار ورقي</option><option value="practice">تدريب</option><option value="games">لعبة تعليمية</option></select></label>
        <label>أسئلة لكل مهارة<select data-field="per"><option value="3">٣ · فحص سريع</option><option value="5">٥ · تشخيص مختصر</option><option value="10">١٠ · تشخيص موسّع</option><option value="auto">توزيع تلقائي</option><option value="custom">عدد مخصّص</option></select></label>
        <label data-custom hidden>العدد المخصّص<input data-field="custom" type="number" min="1" max="20" inputmode="numeric" value="5"></label>
        <label data-teacher hidden>الصعوبة<select data-field="level"><option value="">جميع المستويات</option>${levelNames.map(l=>'<option>'+esc(l)+'</option>').join('')}</select></label>
      </div>
      <section class="qmd-box"><h3>اختيار المهارات</h3><div class="qmd-controls">
        <label>الفصل الدراسي<select data-field="term"><option value="">الفصلان</option><option value="1">الأول</option><option value="2">الثاني</option></select></label>
        <label>الفصل أو الوحدة<select data-field="chapter"></select></label><label>الدرس<select data-field="lesson"></select></label>
        <label>ابحث عن مهارة<input data-field="search" type="search" maxlength="65"></label></div>
        <div class="qmd-actions"><button type="button" class="btn secondary" data-qmd="visible">تحديد كل نتائج البحث</button>
        <button type="button" class="btn secondary" data-qmd="all" ${QabasRoles.advanced?'':'hidden'}>تحديد جميع مهارات المادة</button>
        <button type="button" class="btn secondary" data-qmd="reset">إعادة ضبط البحث</button></div>
        <div class="qmd-skills" data-list></div><div class="qmd-actions" data-pages></div></section>
      <section class="qmd-box"><h3>المهارات المختارة <span data-count></span></h3><div data-selected class="qmd-actions"></div>
        <button type="button" class="btn secondary" data-qmd="clear">إلغاء التحديد</button></section>
      <div data-estimate role="status"></div><div class="qmd-actions" data-session-actions></div><button type="button" class="btn primary" data-qmd="start">ابدأ التشخيص</button></div>`);
    const root=document.getElementById('qmdPlanner');
    const field=name=>root.querySelector('[data-field='+name+']');
    for(const name of ['role','level','mode'])field(name).value=planner[name];
    field('per').value=[3,5,10,'auto'].includes(planner.per)?String(planner.per):'custom';
    if(field('per').value==='custom')field('custom').value=planner.per;

    function refresh() {
      const chapter=s=>s.chapterId?String(s.chapterId):s.chapter||'';
      const lesson=s=>s.lessonId||s.key;
      const rows=[...planner.known.values()].filter(s=>!planner.term||String(s.semester)===planner.term);
      const option=(name,items,label)=>{
        const select=field(name);select.replaceChildren(new Option(label,''),...[...items].map(([id,text])=>new Option(arNum(text),id)));
        select.value=planner[name];
      };
      option('chapter',new Map(rows.filter(chapter).map(s=>[chapter(s),s.chapter||chapter(s)])),'جميع الفصول');
      option('lesson',new Map(rows.filter(s=>!planner.chapter||planner.chapter===chapter(s)).map(s=>[lesson(s),s.label])),'جميع الدروس');
      const search=math4SearchText(planner.search);
      planner.visible=rows.filter(s=>(!planner.chapter||chapter(s)===planner.chapter)&&(!planner.lesson||lesson(s)===planner.lesson)&&
        (!search||math4SearchText([s.label,s.chapter,s.objective].join(' ')).includes(search)));
      const plan=prepare(planner,planner.mode);
      const focus=document.activeElement?.dataset.qmdSkill;
      planner.page=Math.min(planner.page,Math.max(0,Math.ceil(planner.visible.length/14)-1));
      const beginning=planner.page*14;
      root.querySelector('[data-list]').innerHTML=planner.visible.slice(beginning,beginning+14).map(s=>`<label class="qmd-skill">
        <input type="checkbox" data-qmd-skill="${esc(s.key)}" value="${esc(s.key)}"${planner.skills.includes(s.key)?' checked':''}>
        <span>${esc(s.label)}</span><small>${arNum(plan.available.get(s.key)||0)} سؤال</small></label>`).join('')||'<p>لا توجد مهارات تطابق البحث.</p>';
      if(focus)[...root.querySelectorAll('[data-qmd-skill]')].find(el=>el.value===focus)?.focus({preventScroll:true});
      root.querySelector('[data-pages]').innerHTML=planner.visible.length>14?`<button type="button" data-qmd="prev" ${!planner.page?'disabled':''}>السابق</button>
        <span>${arNum(beginning+1)}–${arNum(Math.min(beginning+14,planner.visible.length))} من ${arNum(planner.visible.length)}</span>
        <button type="button" data-qmd="next" ${beginning+14>=planner.visible.length?'disabled':''}>التالي</button>`:'';
      root.querySelector('[data-count]').textContent=arNum(planner.skills.length);
      root.querySelector('[data-selected]').innerHTML=planner.skills.map(id=>`<button type="button" data-qmd="remove" data-key="${esc(id)}"
        class="btn secondary" aria-label="إزالة ${esc(planner.known.get(id).label)}">${esc(planner.known.get(id).label)} ×</button>`).join('')||'<p>اختر المهارات لبدء الجلسة.</p>';
      const minutes=plan.questions.reduce((total,q)=>total+(assessmentRequiresReview(q)?2:1),0);
      root.querySelector('[data-estimate]').innerHTML=planner.skills.length?`<p>${arNum(planner.skills.length)} مهارة · ${arNum(plan.questions.length)} سؤالًا · نحو ${arNum(minutes)} دقيقة</p>
        ${plan.shortage.length?`<p>المطلوب ${arNum(plan.desired)} أسئلة مختلفة لكل مهارة. ستظهر المهارات ذات السؤال أو السؤالين بوصفها بحاجة إلى مزيد من التقييم.</p>
        <ul>${plan.shortage.map(id=>`<li>${esc(planner.known.get(id).label)} — ${arNum(plan.counts.get(id)||0)} متاح للجلسة</li>`).join('')}</ul>
        <button type="button" class="btn secondary" data-qmd="remove-shortage">استبعاد المهارات غير المتاحة بهذا العدد</button>`:''}
        ${planner.purpose&&plan.reused?`<p>عدد الأسئلة التي سبق عرضها عند تعذّر إيجاد بدائل ${arNum(plan.reused)}. تُحتسب كل عائلة سؤال مرة واحدة في الإتقان.</p>`:''}
        ${planner.mode==='simulation'?'<p>الحد الأدنى للتقييم الأولي ثلاثة أسئلة مختلفة أُجيب عنها باستقلالية.</p>':''}`:'';
      const pending=qbRead('diagnostic-queue-'+path,[]);
      root.querySelector('[data-session-actions]').innerHTML=
        (planner.mode==='simulation'&&planner.skills.length>4?`<button type="button" class="btn secondary" data-qmd="split">قسّم التشخيص إلى جلسات قصيرة</button>`:'')+
        (Array.isArray(pending)&&pending.length?`<button type="button" class="btn secondary" data-qmd="pending">اختر الجلسة القصيرة التالية</button>`:'');
      root.querySelector('[data-custom]').hidden=field('per').value!=='custom';
      root.querySelector('[data-teacher]').hidden=planner.role!=='teacher';
      const start=root.querySelector('[data-qmd=start]');
      start.disabled=!plan.ready;
      start.textContent={simulation:'ابدأ التشخيص',worksheet:'أنشئ الاختبار الورقي',practice:'ابدأ التدريب',games:'ابدأ اللعب'}[planner.mode];
    }
    function changed(event) {
      const control=event.target,name=control.dataset.field;
      if(control.matches('[data-qmd-skill]')) {
        planner.skills=control.checked?[...new Set([...planner.skills,control.value])]:planner.skills.filter(id=>id!==control.value);
      } else if(name) {
        if(name==='per'||name==='custom')planner.per=field('per').value==='auto'?'auto':field('per').value==='custom'?
          Math.min(20,Math.max(1,Math.trunc(Number(field('custom').value))||1)):Number(field('per').value);
        else planner[name]=control.value;
        if(name==='term')planner.chapter=planner.lesson='';
        if(name==='chapter')planner.lesson='';
        if(name==='role'&&planner.role!=='teacher')planner.level=field('level').value='';
        planner.page=0;
      }
      refresh();
    }
    root.addEventListener('change',changed);
    field('search').addEventListener('input',changed);
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-qmd]');
      if(!button)return;
      const cmd=button.dataset.qmd;
      if(cmd==='split'){
        const keys=[...planner.skills];
        if(qbWrite('diagnostic-queue-'+path,keys.slice(4))) planner.skills=keys.slice(0,4);
      }
      if(cmd==='pending'){
        const keys=qbRead('diagnostic-queue-'+path,[]);
        if(Array.isArray(keys)&&keys.length&&qbWrite('diagnostic-queue-'+path,keys.slice(4))) {
          planner.skills=keys.slice(0,4).filter(key=>planner.known.has(key));
          planner.mode='simulation';field('mode').value='simulation';
        }
      }
      if(cmd==='start'){
        const target=route(path,planner.skills,Object.keys(actionModes).find(key=>actionModes[key]===planner.mode),planner);
        const draftKind={simulation:'skills',games:'skills-games'}[planner.mode];
        const prior=draftKind?qbRead(qbDraftName(path,planner.mode,0,draftKind),null):null;
        if(prior?.scopeKey && prior.scopeKey!==keyOf(planner) && !confirm('توجد جلسة محفوظة لهذه المادة. هل تريد استبدالها بجلسة جديدة؟'))return;
        const url=new URL(location.href);
        url.hash=route(path,planner.skills,'setup',planner);
        history.replaceState(history.state,'',url);
        goPage(target);
        return;
      }
      if(cmd==='remove')planner.skills=planner.skills.filter(id=>id!==button.dataset.key);
      if(cmd==='clear')planner.skills=[];
      if(cmd==='remove-shortage'){
        const shortage=new Set(prepare(planner,planner.mode).shortage);
        planner.skills=planner.skills.filter(key=>!shortage.has(key));
      }
      if(cmd==='visible'||cmd==='all')planner.skills=[...new Set([...planner.skills,...(cmd==='all'?[...planner.known.keys()]:planner.visible.map(s=>s.key))])];
      if(cmd==='reset'){planner.term=planner.chapter=planner.lesson=planner.search='';field('term').value=field('search').value='';planner.page=0;}
      if(cmd==='prev')planner.page--;
      if(cmd==='next')planner.page++;
      refresh();
    });
    refresh();
  }
  function run(path,cmd,source) {
    const scope=read(path,source),mode=actionModes[cmd];
    const draftKind=mode==='simulation'?'skills':mode==='games'?'skills-games':'';
    const hasDraft=draftKind&&qbRestoreDraft(path,mode,0,draftKind,scope);
    if(!hasDraft&&!prepare(scope,mode).ready){
      const settings=new URLSearchParams(source);
      settings.set('mode',mode);
      show(path,settings.toString());
      return;
    }
    if(mode==='worksheet'){
      document.body.classList.add('print-worksheet');
      const paper=questions(scope,mode);
      renderWorksheet(path,0,scope.role==='teacher'?paper:null,{...scope,paperQuestions:paper});
    } else renderActivity(mode,path,0,mode==='simulation'?'skills':'skills-'+mode,false,scope);
  }

  function measure(items,hints=[]) {
    return QabasMastery.assessment(items.map(row=>QabasMastery.response(row.question,row,0,hints[row.number-1])));
  }
  const totalText=m=>m.answered?'المتبقي للتقييم الأولي: '+arNum(m.remaining)+' من الإجابات المستقلة على أسئلة مختلفة.':
    'لا توجد إجابات عن هذه المهارة في النطاق المعروض.';
  const measuredText=m=>m.percentage===null?
    (m.answered?labels[m.status][0]+' · '+arNum(m.answered)+' أسئلة مجابة · ':'')+totalText(m):
    diagPercent(m.percentage)+' · '+arNum(m.correct)+' إجابة صحيحة من '+arNum(m.n)+' · '+labels[m.status][0]+
      (m.preliminary?' · تقييم أولي':'');
  const actions={
    master:'انتقل إلى تحدٍّ إثرائي',reinforce:'تدرّب على المهارة',support:'ابدأ رحلة تحسين المهارة',
    thin:'استكمل تقييم المهارة',neutral:'ابدأ تقييم المهارة'
  };
  const recommendations={
    master:'جرّب سؤالًا يتطلب الاستدلال وشرح طريقة الحل.',
    reinforce:'تدرّب على أمثلة متنوعة لتثبيت خطوات الحل.',
    support:'ابدأ بشرح مبسّط، ثم تدرّب خطوة بخطوة.',
    thin:'أكمل التقييم بأسئلة مختلفة لتظهر صورة أوضح عن مستواك.',
    neutral:'ابدأ تقييم المهارة لتعرف الخطوة المناسبة.'
  };
  const filterCards={
    all:['map','المهارات ضمن هذا النطاق'],
    master:['achievement','جاهز لتحدٍّ إثرائي'],
    reinforce:['progress','يستفيد من تدريب إضافي'],
    support:['remedial','يحتاج إلى شرح وتدريب متدرج'],
    thin:['diagnostic','الأدلة المتاحة غير كافية'],
    neutral:['review','لا توجد إجابات عن المهارة']
  };
  function classificationNotes() {
    return `<p>يُقاس كل مستوى من إجابات المهارة نفسها. يبدأ الحكم عند الإجابة باستقلالية عن ${arNum(minimum)} أسئلة مختلفة على الأقل.</p>
      <ul><li><b>متقن</b> ${diagPercent(goals.master)} فأكثر.</li>
      <li><b>يحتاج إلى تعزيز</b> من ${diagPercent(goals.pass)} إلى أقل من ${diagPercent(goals.master)}.</li>
      <li><b>يحتاج إلى تدخل علاجي</b> أقل من ${diagPercent(goals.pass)}.</li>
      <li><b>يحتاج إلى مزيد من التقييم</b> أُجيب عن أسئلة والأدلة المستقلة لا تكفي بعد.</li>
      <li><b>لم تُقيّم بعد</b> لم يُجب عن أي سؤال في المهارة.</li></ul>`;
  }
  function nextStep(path,id,status) {
    if(status==='master') {
      const lesson=/^\d+-\d+$/.test(id)?id:'';
      const cognitive=['الاستدلال','التطبيق'].find(level=>
        assessmentScopedPool({path,semester:0,lesson,cognitive:level},'simulation').some(q=>skill(q).primary===id));
      if(lesson&&cognitive) return actionButton(assessmentScopeBankRoute({path,semester:0,lesson,cognitive}),actions[status]);
    }
    if(['master','reinforce','support'].includes(status)) {
      if(status!=='master'&&qbLearningPath(path,id)?.items.length)
        return actionButton('qb-lessons-'+path+'~'+encodeURIComponent(id),actions[status]);
      return link(path,[id],'setup',actions[status],{per:minimum,mode:'practice'});
    }
    return link(path,[id],'setup',actions[status],{per:minimum,purpose:status==='thin'?'complete':''});
  }
  function skillGrid(rows,path,{history=false}={}) {
    const historyRows=history?qbMasteryRows(path):[];
    return `<div class="qmaster-grid">${rows.map(row=>{
        const {status,percentage,n,correct,wrong,answered,assisted,duplicates,excludedEasy,domains}=row;
        const [label,icon]=labels[status], id=row.id;
        const combined=historyRows.filter(item=>item.key===id);
        const dates=[...new Set(combined.map(item=>item.date))].sort((a,b)=>b-a).slice(0,4);
        const series=dates.map(date=>[date,QabasMastery.assessment(combined.filter(item=>item.date<=date))]).reverse();
        return `<article class="learning-box qmaster-card ${status}" data-mastery-status="${status}" data-mastery-skill="${esc(id)}">
          <h4>${QabasIcons.tile(path.endsWith('science')?'science':status==='master'?'enrichment':'mastery')} ${esc(row.label)}</h4>
          <p class="qmaster-status"><b>${icon} ${label}</b>${row.preliminary?' · تقييم أولي':''}</p>
          ${percentage===null?`<p>${totalText(row)}</p>`:`<p class="qmaster-rate">${diagPercent(percentage)}</p>
            <progress max="100" value="${percentage}" aria-label="${esc(row.label)}"></progress>`}
          <dl class="qmaster-evidence"><div><dt>أسئلة مجابة</dt><dd>${arNum(answered)}</dd></div>
            <div><dt>إجابات صحيحة</dt><dd>${arNum(correct)}</dd></div>
            <div><dt>إجابات غير صحيحة بالكامل</dt><dd>${arNum(wrong)}</dd></div></dl>
          ${answered!==n?`<p class="qmaster-evidence-note">المحتسب للتقييم المستقل: ${arNum(n)}.</p>`:''}
          <p class="qmaster-advice">${recommendations[status]}</p><div class="qmd-actions qb-no-print">${nextStep(path,id,status)}</div>
          ${n||assisted?`<details><summary>تفاصيل التقييم</summary>${QabasRoles.advanced?link(path,[id],'setup','إعداد ورقة عمل أو اختبار',{per:minimum,mode:'worksheet'}):''}<p>صحيحة ${arNum(correct)} · محتسبة ${arNum(n)} · استجابات بمساعدة ${arNum(assisted)}</p>
            <p>${Object.entries(domains).filter(([,value])=>value.n).map(([key,value])=>key+' '+arNum(value.correct)+' من '+arNum(value.n)).join(' · ')}</p>
            ${QabasRoles.advanced?'<p>مواضع الصعوبة: '+(Object.entries(domains).filter(([,value])=>value.n>value.correct).map(([key,value])=>key+' · '+arNum(value.n-value.correct)+' إجابة غير صحيحة أو غير مكتملة الصحة').join('، ')||'لم تُسجّل أخطاء في الإجابات المستقلة المحتسبة.')+'</p>':''}
            ${duplicates||excludedEasy?`<p>إجابات متكررة استُبعدت ${arNum(duplicates)} · بنود تمهيدية استُبعدت للموازنة ${arNum(excludedEasy)}</p>`:''}
            ${series.length>=2?`<ul class="qmaster-history">${series.map(([date,m])=>'<li>'+qbDate.format(date)+' · '+measuredText(m)+'</li>').join('')}</ul>`:''}</details>`:''}
          </article>`;
      }).join('')}</div>`;
  }
  function cards(rows,path,{history=false,results=null,scope='cumulative'}={}) {
    if (!rows.length) return '<p>لا توجد مهارات في هذا الاختيار.</p>';
    const totals=QabasMastery.summary(rows);
    const grouped=Object.groupBy(rows,row=>row.status);
    const statistics=[['all','جميع المهارات',totals.total],...Object.entries(labels).map(([key,[label]])=>[key,label,totals.counts[key]])];
    const actions=[
      ['all','تشخيص مهارات أختارها',[],''],
      ['thin','استكمال تقييم المهارات',grouped.thin||[],'complete'],
      ['neutral','تقييم المهارات التي لم تُقيّم بعد',grouped.neutral||[],''],
      ['reevaluate','إعادة تقييم المهارات بعد التدريب',[...(grouped.support||[]),...(grouped.reinforce||[])],'reevaluate']
    ].map(([kind,label,entries,purpose])=>kind==='all'||entries.length?link(path,entries.slice(0,4).map(row=>row.id),
      'setup',label,{per:minimum,purpose}):'').join('');
    return `<section class="qmd-box qmaster" data-mastery-board${results===null?'':' data-mastery-layout="units"'}><div class="qmaster-heading"><h3>نتائج المهارات</h3>
      <button type="button" class="qmaster-info qb-no-print" data-mastery-info aria-expanded="false" aria-label="معاني تصنيفات نتائج المهارات">i</button>
      <div class="qmaster-info-body qb-no-print">${classificationNotes()}</div></div>
      <p class="qmaster-scope">${scope==='session'?'نتائج هذا التقييم · المهارات المستهدفة فيه':'الإتقان التراكمي · من سجل التقدّم في النطاق المعروض'}</p>
      <div class="qmaster-stats qb-no-print" role="group" aria-label="تصفية نتائج المهارات">${statistics.map(([key,label,n])=>
        `<button type="button" data-mastery-filter="${key}" aria-pressed="${key==='all'}">${QabasIcons.tile(filterCards[key][0])}
        <strong>${label}</strong><b>${arNum(n)}</b><small>${filterCards[key][1]}</small></button>`).join('')}</div>
      <p>تغطية المهارات بالتقييم ${diagPercent(totals.coverage)} · متوسط إتقان المهارات المقاسة ${totals.average===null?'لم يُحسب بعد':diagPercent(totals.average)}</p>
      <div class="qmd-actions qb-no-print">${actions}</div>
      <p role="status" class="qmaster-filter-status" hidden>لا توجد مهارات بهذه الحالة.</p>
      ${results??skillGrid(rows,path,{history})}</section>`;
  }
  function summary(data,path) {
    return cards(data.skills.map(row=>({id:row.id,label:row.label,...row.mastery})),path,{scope:'session'});
  }
  document.addEventListener('click',event=>{
    const info=event.target.closest('[data-mastery-info]');
    for (const expanded of document.querySelectorAll('[data-mastery-info][aria-expanded=true]'))
      if(expanded!==info&&!expanded.parentElement.contains(event.target)) expanded.setAttribute('aria-expanded','false');
    if (info) info.setAttribute('aria-expanded',String(info.getAttribute('aria-expanded')!=='true'));
    const filter=event.target.closest('[data-mastery-filter]');
    const board=filter?.closest('[data-mastery-board]');
    if(!board || board.dataset.masteryLayout==='units') return;
    const state=filter.dataset.masteryFilter;
    board.querySelectorAll('[data-mastery-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.masteryFilter===state)));
    const cards=[...board.querySelectorAll('[data-mastery-status]')];
    cards.forEach(card=>card.hidden=state!=='all'&&state!==card.dataset.masteryStatus);
    board.querySelector('.qmaster-filter-status').hidden=cards.some(card=>!card.hidden);
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape') document.querySelectorAll('[data-mastery-info][aria-expanded=true]')
      .forEach(info=>info.setAttribute('aria-expanded','false'));
  });
  function end() {
    const state=challengeState;
    if(!state||state.kind!=='skills'||state.finished)return;
    const remaining=state.questions.length-state.answers.filter(x=>Array.isArray(x)?x.some(Boolean):x!==undefined&&x!==null&&x!=='').length;
    if(!confirm(remaining?'إنهاء التشخيص؟ أسئلة لم تُجب عنها: '+arNum(remaining)+'.':'إنهاء التشخيص وتسليم الإجابات؟'))return;
    qbFinishChallenge(state);drawChallenge(true);
  }
  function record(state,rows) {
    return analyzeDiagnostic({...state,evaluations:rows}).skills.map(s=>({key:s.id,label:s.label,total:s.total,
      points:s.points,max:s.max,evidence:s.mastery.n,level:s.mastery.status,masteryCorrect:s.mastery.correct,
      profile:s.items.map(row=>[assessmentQuestionType(row.question),row.question.level,row.cognitive].join('/')).sort().join('|')}));
  }
  function profile(state) {
    const distribution=state.questions.map(q=>[skill(q).primary,assessmentQuestionType(q),q.level,q.cognitive].join('/')).sort();
    const evidence=(state.evaluations||[]).map(row=>row?.max&&!row.empty?row.max:0).sort((a,b)=>a-b);
    return JSON.stringify([distribution,evidence]);
  }
  function progress(path) {
    const history=(readAttempts()||[]).filter(a=>a.id===path);
    const attempts=history.filter(a=>Array.isArray(a.skillResults)).slice(0,20).reverse();
    const training=history.filter(a=>a.kind==='skills-practice'&&Array.isArray(a.selectedSkills)).slice(0,10);
    if(!attempts.length&&!training.length)return '';
    const known=training.length?registry(path):null;
    const current=qbMapData(path).filter(row=>row.n>0||row.assisted>0);
    return `<section class="qmd-box"><h3>تقدّم التشخيص بحسب المهارة</h3>${current.length?cards(current.map(row=>({...row,id:row.key})),path,{history:true}):''}
      ${attempts.length?`<details><summary>سجل التشخيص السابق · ${arNum(attempts.length)}</summary>
      <ul>${attempts.slice(-7).reverse().map(attempt=>'<li>'+qbDate.format(attempt.date)+' · '+arNum(attempt.score)+' صحيحة من '+arNum(attempt.total)+'</li>').join('')}</ul></details>`:''}
      ${training.length?`<h4>التدريبات المنجزة</h4><ul>${training.map(attempt=>`<li>${qbDate.format(attempt.date)} |
      ${attempt.selectedSkills.map(key=>esc(known.get(key)?.label || key)).join('، ')} | ${arNum(attempt.total)} سؤال</li>`).join('')}</ul>`:''}</section>`;
  }
  globalThis.QabasDiagnostics=Object.freeze({subjects,goals,labels,skill,link,route,read,keyOf,prepare,questions,show,run,measure,measuredText,classificationNotes,nextStep,skillGrid,cards,summary,end,record,profile,progress});
})();
