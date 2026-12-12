/* Planner for diagnostic, paper, practice and game sessions. */
(() => {
  const subjects=['timss4math','timss4science','timss8math','timss8science'];
  const {minimum}=QabasMastery;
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
      if (!known.has(key)) known.set(key,{key,label:q.skillName || (key.startsWith("skill:")?key.slice(6):q.lesson || q.skill),semester:q.semester,chapter:q.chapter,chapterId:q.chapterId,lessonId:q.lessonId});
    }
    return known;
  }
  function link(path,keys=[],action='setup',label='تشخيص المهارات',settings={}) {
    return actionButton(route(path,keys,action,settings),label);
  }
  function route(path,keys,action,settings={}) {
    const tail=new URLSearchParams();
    if(keys.length)tail.set('skills',JSON.stringify([...new Set(keys)].sort()));
    for(const field of ['per','level','role','mode','purpose','origin'])if(settings[field])tail.set(field,settings[field]);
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
      origin:QabasQuestionSources.validFilter(params.get('origin')),
      mode:Object.values(actionModes).includes(mode)?mode:'simulation'};
  }
  function keyOf(scope) {
    const key=new URLSearchParams({skills:JSON.stringify([...scope.skills].sort()),per:scope.per,level:scope.level||''});
    if(scope.purpose) key.set('purpose',scope.purpose);
    if(scope.origin) key.set('origin',scope.origin);
    return key.toString();
  }

  function prepare(scope,mode='simulation') {
    const pool=assessmentScopedPool({path:scope.path,semester:0,level:scope.level,origin:scope.origin},mode==='worksheet'?undefined:'simulation');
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
    const saved=QabasNavigation.state?.planner;
    const defaults={...read(path,source),term:'',chapter:'',lesson:'',search:''};
    const restored=saved?.path===path?saved:null;
    planner={...defaults,...restored,known:registry(path)};
    let openChapter=restored?.openChapter??null;
    const resume=qbRead(qbDraftName(path,'simulation',0,'skills'),null)?.skillsRoute;
    const game=qbRead(qbDraftName(path,'games',0,'skills-games'),null)?.skillsRoute;
    qbPage(path,'إعداد تشخيص المهارات',`<div id="qmdPlanner" class="qmd q-learning-workspace">
      <section class="qmd-box"><h3>اختيار المهارات</h3><div class="q-workspace-fields qmd-controls">
        <label>الفصل الدراسي<select data-field="term"><option value="">الفصلان</option><option value="1">الأول</option><option value="2">الثاني</option></select></label>
        <label>الفصل في الكتاب<select data-field="chapter"></select></label><label>الدرس<select data-field="lesson"></select></label>
        ${QabasCurriculumDirectory.search({label:'ابحث عن مهارة',visibleLabel:true,maxlength:65,attribute:'data-field="search"'})}</div>
        <div class="qmd-actions qmd-minor">
          <button type="button" class="btn secondary" data-qmd="reset">إعادة ضبط البحث</button>
          <details><summary>خيارات التحديد</summary><div class="qmd-actions">
            <button type="button" class="btn secondary" data-qmd="visible">تحديد كل نتائج البحث</button>
            <button type="button" class="btn secondary" data-qmd="all" ${QabasRoles.advanced?'':'hidden'}>تحديد جميع مهارات المادة</button>
          </div></details>
        </div>
        <div class="qmd-chapters" data-list></div>
      </section>
      <details class="q-workspace-tile" id="qmdCustomize"><summary class="q-workspace-tile-head">${QabasIcons.tile('settings')}<strong>تخصيص التشخيص</strong><span aria-hidden="true">⌄</span></summary>
      <div class="q-workspace-tile-body q-workspace-fields qmd-controls">
        <label>نوع الجلسة<select data-field="mode"><option value="simulation">تشخيص إلكتروني</option><option value="worksheet">اختبار ورقي</option><option value="practice">تدريب</option><option value="games">لعبة تعليمية</option></select></label>
        ${QabasQuestionSources.field('qmdSource',planner.origin,'data-field="origin"')}
        <label>أسئلة لكل مهارة<select data-field="per"><option value="3">٣ · فحص سريع</option><option value="5">٥ · تشخيص مختصر</option><option value="10">١٠ · تشخيص موسّع</option><option value="auto">توزيع تلقائي</option><option value="custom">عدد مخصّص</option></select></label>
        <label data-custom hidden>العدد المخصّص<input data-field="custom" type="number" min="1" max="20" inputmode="numeric" value="5"></label>
        <label ${planner.role==='teacher'?'':'hidden'}>الصعوبة<select data-field="level"><option value="">جميع المستويات</option>${levelNames.map(l=>'<option>'+esc(l)+'</option>').join('')}</select></label>
        <small data-diagnostic-minimum>يتطلّب التقييم الأولي ثلاثة أسئلة مختلفة لكل مهارة تُجاب دون مساعدة.</small>
      </div></details>
      <section class="qmd-box qmd-session">
        <div class="qmd-session-bar"><p data-estimate role="status"><strong data-count>٠</strong> مهارة · <strong data-total>٠</strong> سؤالًا</p>
          <button type="button" class="btn primary" data-qmd="start">ابدأ التشخيص</button></div>
        <details id="qmdSelection" hidden><summary>المهارات المختارة</summary><div data-selected class="qmd-actions"></div>
          <button type="button" class="btn secondary" data-qmd="clear">إلغاء التحديد</button></details>
        <div data-notes></div><div class="qmd-actions" data-session-actions></div>
        ${typeof resume==='string' && resume.startsWith('qb-skills-run-'+path+'~')?actionButton(resume,'استئناف التشخيص المحفوظ'):''}
        ${typeof game==='string' && game.startsWith('qb-skills-games-'+path+'~')?actionButton(game,'استئناف جولة اللعب المحفوظة'):''}
      </section></div>`,'diagnostic');
    const root=document.getElementById('qmdPlanner');
    const field=name=>root.querySelector('[data-field='+name+']');
    for(const name of ['level','mode','term','search'])field(name).value=planner[name];
    field('per').value=[3,5,10,'auto'].includes(planner.per)?String(planner.per):'custom';
    if(field('per').value==='custom')field('custom').value=planner.per;
    const list=root.querySelector('[data-list]');
    const chapter=s=>s.chapterId?String(s.chapterId):s.chapter||'';
    const lesson=s=>s.lessonId||s.key;
    const opened=()=>list.querySelector('[data-qmd-chapter][open]')?.dataset.qmdChapter??'';
    if(!restored&&planner.skills.length===1)openChapter=chapter(planner.known.get(planner.skills[0]))||'unmapped';
    const selection=root.querySelector('#qmdSelection');

    function refresh() {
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
      const groups=Map.groupBy(planner.visible,s=>chapter(s)||'unmapped');
      if(openChapter===null || (openChapter && !groups.has(openChapter))) {
        openChapter=planner.chapter&&groups.has(planner.chapter)?planner.chapter:
          (planner.lesson||search)&&groups.size===1?groups.keys().next().value:'';
      }
      const plan=prepare(planner,planner.mode);
      const focus=document.activeElement?.dataset.qmdSkill;
      list.innerHTML=[...groups].map(([id,skills])=>{
        const icon=QabasIcons.tile(QabasCurriculumIcons.chapter(path,id)||'bank');
        const title=skills[0].chapter||(id==='unmapped'?'مهارات أخرى':'الفصل '+arNum(id));
        return `<details class="q-workspace-tile qmd-chapter" name="qmd-chapters" data-qmd-chapter="${esc(id)}"${id===openChapter?' open':''}>
          <summary class="q-workspace-tile-head">${icon}<span><strong>${esc(title)}</strong><small>${arNum(skills.length)} مهارة</small></span><span aria-hidden="true">⌄</span></summary>
          <div class="q-workspace-tile-body qmd-skills">${skills.map(s=>`<label class="qmd-skill">
            <input type="checkbox" data-qmd-skill="${esc(s.key)}" value="${esc(s.key)}"${planner.skills.includes(s.key)?' checked':''}>
            <span class="qabas-inline-topic">${QabasIcons.html(QabasCurriculumIcons.skill(path,s))}<span>${esc(s.label)}</span></span><small>${arNum(plan.available.get(s.key)||0)} سؤالًا</small></label>`).join('')}</div></details>`;
      }).join('')||'<p role="status">لا توجد مهارات تطابق البحث.</p>';
      if(focus)[...list.querySelectorAll('[data-qmd-skill]')].find(el=>el.value===focus)?.focus({preventScroll:true});
      root.querySelector('[data-count]').textContent=arNum(planner.skills.length);
      root.querySelector('[data-total]').textContent=arNum(plan.questions.length);
      selection.hidden=!planner.skills.length;
      root.querySelector('[data-selected]').innerHTML=planner.skills.map(id=>`<button type="button" data-qmd="remove" data-key="${esc(id)}"
        class="btn secondary" aria-label="إزالة ${esc(planner.known.get(id).label)}">${esc(planner.known.get(id).label)} ×</button>`).join('');
      const minutes=plan.questions.reduce((total,q)=>total+(assessmentRequiresReview(q)?2:1),0);
      root.querySelector('[data-notes]').innerHTML=planner.skills.length?`
        ${plan.shortage.length||planner.purpose&&plan.reused?`<details class="qmd-notes"><summary>توزيع الأسئلة${plan.shortage.length?' · '+arNum(plan.shortage.length)+' مهارة بأسئلة أقل من المطلوب':''}</summary>
          ${plan.shortage.length?`<p>المطلوب لكل مهارة ${arNum(plan.desired)} أسئلة مختلفة. قد تحتاج بعض المهارات إلى مزيد من التقييم.</p>
          <ul>${plan.shortage.map(id=>`<li>${esc(planner.known.get(id).label)} · ${arNum(plan.counts.get(id)||0)} متاح للجلسة</li>`).join('')}</ul>
          <button type="button" class="btn secondary" data-qmd="remove-shortage">استبعاد المهارات غير المتاحة بهذا العدد</button>`:''}
          ${planner.purpose&&plan.reused?`<p>أُعيد عرض ${arNum(plan.reused)} من الأسئلة لتعذّر إيجاد بدائل. تُحتسب كل عائلة سؤال مرة واحدة في الإتقان.</p>`:''}</details>`:''}
        ${plan.questions.length?`<small>نحو ${arNum(minutes)} دقيقة</small>`:''}`:'';
      const pending=qbRead('diagnostic-queue-'+path,[]);
      root.querySelector('[data-session-actions]').innerHTML=
        (planner.mode==='simulation'&&planner.skills.length>4?`<button type="button" class="btn secondary" data-qmd="split">قسّم التشخيص إلى جلسات قصيرة</button>`:'')+
        (Array.isArray(pending)&&pending.length?`<button type="button" class="btn secondary" data-qmd="pending">اختر الجلسة القصيرة التالية</button>`:'');
      root.querySelector('[data-custom]').hidden=field('per').value!=='custom';
      root.querySelector('[data-diagnostic-minimum]').hidden=planner.mode!=='simulation';
      const start=root.querySelector('[data-qmd=start]');
      start.disabled=!plan.ready;
      start.textContent={simulation:'ابدأ التشخيص',worksheet:'أنشئ الاختبار الورقي',practice:'ابدأ التدريب',games:'ابدأ اللعب'}[planner.mode];
    }
    function changed(event) {
      const control=event.target,name=control.dataset.field;
      openChapter=opened();
      if(control.matches('[data-qmd-skill]')) {
        planner.skills=control.checked?[...new Set([...planner.skills,control.value])]:planner.skills.filter(id=>id!==control.value);
      } else if(name) {
        if(name==='per'||name==='custom')planner.per=field('per').value==='auto'?'auto':field('per').value==='custom'?
          Math.min(20,Math.max(1,Math.trunc(Number(field('custom').value))||1)):Number(field('per').value);
        else planner[name]=control.value;
        if(name==='term')planner.chapter=planner.lesson='';
        if(name==='chapter')planner.lesson='';
        if(['term','chapter','lesson','search'].includes(name))openChapter=null;
      }
      refresh();
    }
    root.addEventListener('change',changed);
    field('search').addEventListener('input',changed);
    root.addEventListener('click',async event=>{
      const button=event.target.closest('[data-qmd]');
      if(!button)return;
      const cmd=button.dataset.qmd;
      openChapter=opened();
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
        if(prior?.scopeKey && prior.scopeKey!==keyOf(planner) && !await QabasActionDialog.ask({title:'استبدال الجلسة المحفوظة',message:'بدء جلسة جديدة يستبدل الجلسة المحفوظة لهذه المادة.',safe:'الاحتفاظ بالجلسة',accept:'بدء جلسة جديدة',tone:'danger',icon:'restart',trigger:button}))return;
        if(!root.isConnected) return;
        const url=new URL(location.href);
        url.hash=route(path,planner.skills,'setup',planner);
        history.replaceState(history.state,'',url);
        QabasNavigation.syncUrl();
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
      if(cmd==='reset'){planner.term=planner.chapter=planner.lesson=planner.search='';field('term').value=field('search').value='';openChapter='';}
      refresh();
    });
    refresh();
  }
  function snapshot(root) {
    const {path,skills,term,chapter,lesson,search,mode,per,level,origin}=planner;
    return {path,skills,term,chapter,lesson,search,mode,per,level,origin,
      openChapter:root.querySelector('[data-qmd-chapter][open]')?.dataset.qmdChapter||''};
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
    } else if(mode==='games'&&!hasDraft) renderStarRoundIntro(path,0,'skills-games',scope);
    else renderActivity(mode,path,0,mode==='simulation'?'skills':'skills-'+mode,false,scope);
  }

  function measure(items,hints=[]) {
    return QabasMastery.assessment(items.map(row=>QabasMastery.response(row.question,row,0,hints[row.number-1])));
  }
  const cognitiveIcons=['library','training','diagnostic'];
  const pointsText=value=>arNum(Number(value.toFixed(2)));
  const rateText=row=>row.rate===null?'لم أتدرّب بعد':diagPercent(row.rate);
  const scoreText=row=>row.rate===null?'':row.sharedScale
    ?pointsText(row.correct)+' إجابة صحيحة من '+pointsText(row.count+row.empty)
    :pointsText(row.points)+' من '+pointsText(row.possible)+' نقطة';
  const measuredText=m=>m.answered
    ?arNum(m.correct)+' إجابة صحيحة من '+arNum(m.n)+' · '+arNum(m.assisted)+' بمساعدة'
    :'لا توجد إجابات محفوظة لهذه المهارة.';
  const actionCopy={
    examples:'ابدأ بمثال مشروح ثم جرّب سؤالًا مختلفًا.',
    review:'قارِن خطواتك بالمثال المشروح، ثم جرّب سؤالًا آخر في المهارة نفسها.',
    explore:'جرّب أسئلة قصيرة ومتنوّعة في هذه المهارة.',
    extend:'جرّب تطبيق الفكرة في سياق جديد واشرح طريقتك.'
  };
  const parentActionCopy={
    examples:'راجع مثالًا مع ابنك، ثم دعه يحلّ سؤالًا مختلفًا.',
    review:'راجِع مع ابنك خطوات الحل، واطلب منه أن يشرح خطوةً واحدة قبل أن يحلّ سؤالًا جديدًا.',
    explore:'دع ابنك يجرّب أسئلة قصيرة ومتنوّعة في هذه المهارة.',
    extend:'اطلب من ابنك تطبيق الفكرة في موقف جديد وشرح طريقته.'
  };
  function trainingInstruction(kind,hasSkill=true,parent=false) {
    if(!hasSkill) return parent?'دع ابنك يختار درسًا ويجرّب تدريبًا قصيرًا.':'اختر درسًا وجرّب تدريبًا قصيرًا.';
    return (parent?parentActionCopy:actionCopy)[kind];
  }
  const evidenceSources={
    simulation:'اختبار إلكتروني',filtered:'اختبار إلكتروني',full:'اختبار إلكتروني',short:'اختبار إلكتروني',
    skills:'تشخيص المهارات',diagnostic:'التشخيص التعليمي',daily:'تحدّي اليوم',games:'الألعاب التعليمية',
    'skills-games':'الألعاب التعليمية',lab:'مختبرات قَبَس',bank:'بنك الأسئلة',review:'مراجعة مؤجلة'
  };
  const nextKinds={
    due:['مراجعة مستحقة اليوم.','review','ابدأ المراجعة'],
    examples:['تكرر الخطأ في أكثر من سؤال مستقل.','companion','ابدأ الشرح'],
    review:['توفّر دليل على إجابة تحتاج إلى مراجعة.','review','راجع طريقة الحل'],
    explore:['أدلة غير كافية. اجمع شواهد من تشخيص قصير.','diagnostic','ابدأ التشخيص'],
    extend:['تتوفر إجابات مستقلة تدعم تجربة تطبيق جديد.','training','ابدأ التدريب']
  };
  function candidate(path,row,kind,parent=false) {
    const id=row.key;
    const [reason,icon,label]=nextKinds[kind];
    const summary=QabasLearnMaster.lesson(path,id);
    const phase=kind==='extend'?'practice':'learn';
    const recommendation={key:id,label:row.label,kind,reason,icon,button:parent?'افتح النشاط مع ابنك':label,minutes:3};
    if(kind==='due')return {...recommendation,route:'qb-mistakes-'+path+'~'+new URLSearchParams({skill:id,start:'1'})};
    if(kind!=='explore'&&summary)return {...recommendation,route:QabasLearnMaster.route(path,id,phase)};
    const testable=assessmentScopedPool({path,semester:0},'simulation').some(q=>skill(q).primary===id);
    if(!testable)return null;
    return {...recommendation,route:route(path,[id],parent?'setup':kind==='explore'?'run':'practice',{per:minimum}),
      button:parent?'اختر نشاطًا لابنك':kind==='explore'?label:'ابدأ التدريب'};
  }
  function nextActivities(path,rows,options={}) {
    const ordered=rows.filter(row=>row.key).map(row=>({...row,...QabasMastery.suggest(row.evidence||[])}))
      .sort((a,b)=>Number(Boolean(b.evidence?.length))-Number(Boolean(a.evidence?.length))||a.priority-b.priority);
    const indexes=new Map(ordered.map(row=>[row.key,row]));
    const due=!options.parent&&!options.forReport?qbReviewRows(path).filter(row=>!row.resolved&&row.due<=Date.now()&&
      (!options.skill||row.skill===options.skill)&&qbReviewItems(path,row).length):[];
    const tasks=due.map(row=>candidate(path,indexes.get(row.skill)||{key:row.skill,label:qbLearningPath(path,row.skill)?.label||row.skill},'due'));
    const resume=!options.parent&&!options.forReport&&!options.skill?qbResumeActivity(path,true):null;
    if(resume)tasks.push({...resume,kind:'resume',label:'محاولة محفوظة',reason:'يمكنك متابعة المحاولة من حيث توقفت.',
      icon:'simulation',minutes:null});
    const regular=ordered.filter(row=>!options.skill||row.key===options.skill);
    const candidates=regular.length?regular:qbPathSkills(path).filter(row=>row.items.length).map(row=>({...row,kind:'explore'}));
    const pool=assessmentScopedPool({path,semester:0},'simulation');
    const available=new Set(pool.map(q=>skill(q).primary));
    for(const row of candidates){
      if(tasks.length>=2)break;
      if(!available.has(row.key)&&!(QabasLearnMaster.lesson(path,row.key)&&row.kind!=='explore'))continue;
      const activity=candidate(path,row,row.kind,options.parent);
      if(activity&&tasks.every(task=>task.route!==activity.route))tasks.push(activity);
    }
    return tasks;
  }
  function nextStep(path,id,kind,label='ابدأ النشاط') {
    const row=qbLearningPath(path,id);
    const task=row&&candidate(path,row,nextKinds[kind]?kind:'explore',QabasRoles.role==='parent');
    return task?actionButton(task.route,label):actionButton('qb-diagnostic-'+path,label);
  }
  function nextActivity(path,rows,parent=false,forReport=false,skill='') {
    const [task,alternative]=nextActivities(path,rows,{parent,forReport,skill});
    const purpose={due:'review',review:'review',examples:'explain',explore:'diagnostic',extend:'extend'}[task?.kind];
    const art=forReport||parent?'':globalThis.QabasVisualV2?.pose(purpose)||'';
    return '<section class="'+(forReport?'qreport-keep':'learning-box')+' qperf-next" data-next-activity="'+(task?.kind||'none')+'">'+
      art+
      '<h3'+(forReport?' class="qprint-section"':'')+'>'+(!forReport&&task?QabasIcons.tile(task.icon)+' ':'')+
      (parent?'خطوة مقترحة لابني':'خطوتي القادمة')+'</h3>'+
      (task?'<p>'+(forReport?'<strong>المهارة</strong> ':'')+'<strong>'+esc(task.label)+'</strong></p><p>'+
      (forReport?'<strong>النشاط التدريبي</strong> ':'')+esc(task.reason)+'</p>'+
      (task.minutes?'<p>الوقت المتوقع: نحو '+arNum(task.minutes)+' دقائق.</p>':'')+
      (parent?'<p>'+trainingInstruction(task.kind==='due'?'review':task.kind,true,true)+'</p>':'')+
      (forReport?'':actionButton(task.route,task.button,task.icon)+
        (alternative?'<details><summary>تغيير النشاط</summary><p>'+esc(alternative.label)+' · '+esc(alternative.reason)+'</p>'+
        actionButton(alternative.route,alternative.button,alternative.icon)+'</details>':'')):
      '<p>أدلة غير كافية. لا يتوفر نشاط مناسب لهذا الاختيار حاليًا.</p>')+'</section>';
  }
  function facts(row) {
    return row.observed?`<p>${arNum(row.count)} مجابة · ${arNum(row.correct)} صحيحة · ${arNum(row.wrong)} خاطئة · ${arNum(row.partial)} جزئية
      ${row.empty?' · '+arNum(row.empty)+' متروكة':''}</p><p>${arNum(row.independent)} مستقلة · ${arNum(row.assisted)} بمساعدة
      ${row.independentScore.possible?' · نقاط الإجابات المستقلة '+pointsText(row.independentScore.points)+' من '+pointsText(row.independentScore.possible):''}
      ${row.assistedScore.possible?' · نقاط الإجابات المدعومة '+pointsText(row.assistedScore.points)+' من '+pointsText(row.assistedScore.possible):''}</p>`
      :'<p>لا توجد إجابات مقوّمة مسجّلة.</p>';
  }
  function detailSkills(skills,path,settings) {
    const units=new Map();
    for(const row of skills) {
      const unit=row.unit||(row.chapter&&row.semester?{id:row.chapterId,title:row.chapter,semester:row.semester}:null);
      const key=unit?unit.semester+':'+unit.id:'unmapped';
      if(!units.has(key)) units.set(key,{unit,rows:[]});
      units.get(key).rows.push(row);
    }
    return [...units.values()].sort((a,b)=>(a.unit?.semester??3)-(b.unit?.semester??3)||(a.unit?.id??0)-(b.unit?.id??0)).map(({unit,rows})=>
      `<details class="qperf-unit" name="qperf-units-${path}" data-qperf-unit="${unit?.semester||0}"><summary>${QabasIcons.tile(QabasCurriculumIcons.chapter(path,unit?.id)||'map')}
        <span>${esc(unit?.title||'مهارات بلا وحدة مرتبطة')}</span><small>${arNum(rows.length)} مهارة</small><span aria-hidden="true">⌄</span></summary>
        <div class="qperf-unit-content">${rows.map(row=>{
          const info=QabasMastery.describe(row.evidence||[],settings);
          const errors=[...new Set(info.errors)];
          const recent=(row.evidence||[]).filter(entry=>!entry.empty&&!entry.invalid).slice().sort((a,b)=>b.date-a.date);
          const sources=[...new Set(recent.map(entry=>evidenceSources[entry.origin]||'تدريب تعليمي'))];
          const trend=settings.trend?.breakdown?.find(item=>item.axis==='skill'&&item.label===row.key);
          return `<article><h5 class="qabas-inline-topic">${QabasIcons.html(QabasCurriculumIcons.skill(path,row))}<span>${esc(row.label)}</span></h5>${facts(info)}
            ${recent.length?'<p>مصدر الأدلة: '+esc(sources.join('، '))+'</p>'+(recent[0].date>0?'<p>آخر نشاط: '+qbDate.format(recent[0].date)+'</p>':''):''}
            ${errors.length?'<ul>'+errors.slice(0,4).map(error=>'<li>'+esc(error)+'</li>').join('')+'</ul>':''}
            ${trend?'<p>الأداء من '+diagPercent(trend.from)+' إلى '+diagPercent(trend.to)+'</p>':''}
            ${!settings.forReport&&row.evidence?.length&&['examples','review'].includes(QabasMastery.suggest(row.evidence).kind)
              ?QabasLearnMaster.link(path,row.key,settings.parent?'ساعد ابنك على التعلّم':'راجع شرح المهارة'):''}
            ${QabasRoles.advanced?link(path,[row.key],'setup','إعداد ورقة عمل أو اختبار',{per:minimum,mode:'worksheet'}):''}</article>`;
        }).join('')}</div></details>`).join('');
  }
  function performance(path,rows,skills,settings={}) {
    const data=QabasMastery.performance(rows,path,settings);
    const shown=settings.skillKeys?skills.filter(row=>settings.skillKeys.has(row.key)):skills;
    const term=settings.history?'أحدث إجابة مسجّلة لكل سؤال أو مجموعة متكافئة':'هذه المحاولة';
    const heading=settings.parent?'أداء ابني في المجالات المعرفية':'أدائي في المجالات المعرفية';
    return `<section class="learning-box qperf" data-performance><h3>${heading}</h3><p class="qperf-scope">${esc(settings.scopeLabel||term)}</p>
      <div class="qperf-grid">${data.cognition.map((row,index)=>
        `<details class="qperf-domain qperf-domain-${index}"><summary>${QabasIcons.tile(cognitiveIcons[index])}
          <strong>${row.label}</strong><bdi>${settings.parent&&row.rate===null?'لا توجد أدلة كافية':rateText(row)}</bdi>
          ${row.rate===null?'':'<small>'+scoreText(row)+'</small>'}<span aria-hidden="true">⌄</span></summary>
          <div>${facts(row)}</div></details>`).join('')}</div>
      ${data.unclassified.observed?`<p class="qperf-scope" data-cognitive-unclassified>إجابات بلا تصنيف معرفي موثّق: ${arNum(data.unclassified.count)}. تُحتسب درجاتها في نتيجة النشاط.</p>`:''}
      ${path?`<details class="qperf-details"><summary>${QabasIcons.tile('report')} <strong>${settings.parent?'تفاصيل أداء ابني':'تفاصيل أدائي'}</strong> <span aria-hidden="true">⌄</span></summary>
        <div><h4>مجالات المحتوى</h4><dl class="qperf-content">${data.content.map(row=>
          `<div><dt>${row.label}</dt><dd class="qreport-data" data-report-tone="${QabasPrint.performance(row.rate)}">${row.rate===null?'لا توجد إجابات مقوّمة مسجّلة':diagPercent(row.rate)+' · '+scoreText(row)}</dd></div>`).join('')}</dl>
        ${skills.length?'<h4>الوحدات والمهارات</h4>'+ (settings.history&&!settings.skillKeys?'<label>الفصل الدراسي <select data-qperf-term><option value="">جميع الفصول</option><option value="1">الفصل الأول</option><option value="2">الفصل الثاني</option><option value="0">بلا فصل موثّق</option></select></label>':'')+
          (shown.length?detailSkills(shown,path,settings):'<p>لا توجد مهارات تطابق هذا العرض.</p>'):''}
        ${link(path,[],'setup','اختر مهارات لتقييمها',{per:minimum})}</div></details>`:''}
    </section>`;
  }
  function reportDomains(data) {
    return QabasPrint.table('الأداء في المجالات المعرفية',['المجال','الأداء','الإجابات أو النقاط'],
      data.cognition.map(row=>[row.label,row.rate===null?{html:'لا توجد إجابات مقوّمة مسجّلة',appearance:'empty'}:diagPercent(row.rate),scoreText(row)||'—']),
      '',[null,'info','info']);
  }
  function cards(rows,path,settings={}) {
    const book=settings.book||qbMasteryBook(path);
    const skills=rows.map(row=>({...row,key:row.key||row.id,evidence:book.get(row.key||row.id)||[]}));
    return performance(path,skills.flatMap(row=>row.evidence),skills,{history:true,...settings});
  }
  function summary(data,path) {
    return performance(path,data.responses,data.skills.map(row=>({
      key:row.id,label:row.label,chapter:row.items[0].chapter,chapterId:row.items[0].chapterId,semester:row.items[0].semester,
      evidence:row.items.map(item=>data.response(item))
    })));
  }
  document.addEventListener('change',event=>{
    if(!event.target.matches('[data-qperf-term]')) return;
    const term=event.target.value;
    for(const unit of event.target.closest('.qperf-details').querySelectorAll('[data-qperf-unit]')) {
      unit.hidden=Boolean(term)&&unit.dataset.qperfUnit!==term;
      if(unit.hidden) unit.open=false;
    }
  });
  function record(state,rows) {
    return analyzeDiagnostic({...state,evaluations:rows}).skills.map(s=>({key:s.id,label:s.label,total:s.total,
      points:s.points,max:s.max,evidence:s.mastery.n,masteryCorrect:s.mastery.correct,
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
    return `<section class="qmd-box"><h3>تقارير التشخيص المحفوظة</h3>
      ${attempts.length?`<details><summary>سجل التشخيص السابق · ${arNum(attempts.length)}</summary>
      <ul>${attempts.slice(-7).reverse().map(attempt=>'<li>'+qbDate.format(attempt.date)+' · '+arNum(attempt.score)+' صحيحة من '+arNum(attempt.total)+'</li>').join('')}</ul></details>`:''}
      ${training.length?`<h4>التدريبات المنجزة</h4><ul>${training.map(attempt=>`<li>${qbDate.format(attempt.date)} |
      ${attempt.selectedSkills.map(key=>esc(known.get(key)?.label || key)).join('، ')} | ${arNum(attempt.total)} سؤال</li>`).join('')}</ul>`:''}</section>`;
  }
  globalThis.QabasDiagnostics=Object.freeze({subjects,skill,link,route,read,keyOf,prepare,questions,show,snapshot,run,measure,measuredText,trainingInstruction,nextStep,nextActivity,nextActivities,cards,summary,performance,reportDomains,record,profile,progress});
})();
