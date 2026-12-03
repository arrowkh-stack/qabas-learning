/* Planner for diagnostic, paper, practice and game sessions. */
(() => {
  const subjects=['timss4math','timss4science','timss8math','timss8science'];
  const goals=Object.freeze({pass:60,master:80});
  const labels={master:['متقن','✓'],reinforce:['يحتاج إلى تعزيز','◐'],support:['يحتاج إلى تدخل علاجي','!'],neutral:['أدلة غير كافية','—']};
  const esc=x=>math4Safe(String(x ?? ''));
  const actionModes={run:'simulation',paper:'worksheet',practice:'practice',games:'games'};
  let planner;

  function skill(q) {
    const primary=q.primarySkillId || qbSkill(q);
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
    for(const field of ['per','level','role','mode'])if(settings[field])tail.set(field,settings[field]);
    return (action==='setup'?'qb-diagnostic':'qb-skills-'+action)+'-'+path+(tail.size?'~'+tail:'');
  }
  function read(path,source='') {
    const params=new URLSearchParams(source);
    const known=registry(path);
    let keys=[];
    try {const input=JSON.parse(params.get('skills') || '[]');if(Array.isArray(input))keys=input;} catch { /* Malformed links open the planner. */ }
    const count=Number(params.get('per')),role=globalThis.QabasRoles?.role || params.get('role'),mode=params.get('mode');
    return {path,semester:0,skills:[...new Set(keys.filter(key=>known.has(key)))].sort(),
      per:params.get('per')==='auto'?'auto':Number.isInteger(count) && count>=1 && count<=20?count:5,
      role:['parent','teacher'].includes(role)?role:'student',level:role==='teacher'&&levelNames.includes(params.get('level'))?params.get('level'):'',
      mode:Object.values(actionModes).includes(mode)?mode:'simulation'};
  }
  function keyOf(scope) {
    return new URLSearchParams({skills:JSON.stringify([...scope.skills].sort()),per:scope.per,level:scope.level||''}).toString();
  }

  function prepare(scope,mode='simulation') {
    const pool=assessmentScopedPool({path:scope.path,semester:0,level:scope.level},mode==='worksheet'?undefined:'simulation');
    const candidates=Object.groupBy(pool,q=>skill(q).primary);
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
            const rank=3*(tally.get(q.cognitive)||0)+2*(tally.get(assessmentQuestionType(q))||0)+(tally.get(q.level)||0);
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
    const desired=scope.per==='auto'?Math.max(3,Math.min(10,Math.floor(36/Math.max(1,scope.skills.length)))):scope.per;
    const sorted=[...new Set(scope.skills)].sort((a,b)=>(available.get(a)||0)-(available.get(b)||0));
    const result=allocate(sorted,desired);
    const shortage=sorted.filter(key=>(result.counts.get(key)||0)<desired);
    return {...result,available,desired,shortage,ready:sorted.length>0 && !shortage.length};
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
      <div data-estimate role="status"></div><button type="button" class="btn primary" data-qmd="start">ابدأ التشخيص</button></div>`);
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
        ${plan.shortage.length?`<p>المطلوب ${arNum(plan.desired)} أسئلة لكل مهارة. قلّل العدد أو أزل إحدى المهارات.</p><ul>${plan.shortage.map(id=>`<li>${esc(planner.known.get(id).label)} — ${arNum(plan.counts.get(id)||0)} متاح للجلسة</li>`).join('')}</ul>
        <button type="button" class="btn secondary" data-qmd="remove-shortage">استبعاد المهارات غير المتاحة بهذا العدد</button>`:''}
        ${planner.skills.length>8||minutes>45?'<p>يمكنك تقسيم الاختيار إلى جلسات أقصر.</p>':''}
        ${planner.mode==='simulation'&&plan.desired<4?'<p>هذه الجلسة تعطي مؤشرًا أوليًا.</p>':''}`:'';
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
    if(!prepare(scope,mode).ready){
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

  function classify(group) {
    const count=new Set(group.items.filter(row=>!row.empty&&row.max>0&&!row.parts?.some(part=>part.status==='unverified'))
      .map(row=>row.question.family||row.question.id)).size;
    const status=count<4||group.percent==null?'neutral':group.percent>=goals.master?'master':group.percent>=goals.pass?'reinforce':'support';
    return [status,labels[status][0],count];
  }
  function summary(data,path) {
    const levels=Object.groupBy(data.skills,s=>s.level[0]);
    const buttons=[['support','remedial','تدريب المهارات التي تحتاج إلى تدخل'],['reinforce','training','تعزيز المهارات'],
      ['master','enrichment','إثراء المهارات المتقنة']].map(([key,icon,label])=>
      levels[key]?.length?link(path,levels[key].map(s=>s.id),'setup',QabasIcons.html(icon)+' '+label,{per:'auto',mode:'practice'}):'').join('');
    const redo=[...(levels.support||[]),...(levels.reinforce||[])].map(s=>s.id);
    return `<section class="qmd-box"><h3>نتائج المهارات · ${arNum(data.skills.length)}</h3>
      <div class="qmd-actions">${Object.entries(labels).map(([key,[name,icon]])=>`<span class="qb-pill ${key}">${icon} ${name} ${arNum(levels[key]?.length||0)}</span>`).join('')}</div>
      <div class="qmd-actions">${buttons}${redo.length?link(path,redo,'setup','أعد تشخيص مهارات التحسين'):''}
      ${link(path,data.skills.map(s=>s.id),'setup','أعد تشخيص مهارات تختارها')}</div>
      ${data.skills.map(row=>{
        const ids=[row.id],previous=qbLearningPath(path,row.id)?.dependencies || [], state=labels[row.level[0]] || labels.neutral;
        const hasLab=path==='timss4math'&&/المساحة|المحيط/.test(row.label) ||
          path==='timss4science'&&/الماء|حالات المادة|تغيّر الحالة/.test(row.label);
        return `<details class="qb-skill"><summary>${esc(row.label)} | ${state[1]} ${state[0]} | ${diagPercent(row.percent)}</summary>
          <p>أدلة مستقلة ${arNum(row.level[2]||0)} · أسئلة ${arNum(row.total)}</p>
          ${link(path,ids,'setup',row.level[0]==='master'?'تدريب إثرائي':'تدرّب على هذه المهارة',{per:3,mode:'practice'})}
          ${actionButton('qb-lessons-'+path+'~'+encodeURIComponent(row.id),'راجع المفهوم والأمثلة مع رفيق التعلّم')}
          ${previous[0]?actionButton('qb-lessons-'+path+'~'+encodeURIComponent(previous[0]),'راجع المتطلب السابق'):''}
          ${link(path,ids,'games','العب وتعلّم',{per:1})}
          ${hasLab?qbRouteLink('labs',path,'المختبر التفاعلي'):''}
          ${link(path,ids,'setup','أعد تشخيص المهارة')}</details>`;
      }).join('')}</section>`;
  }
  function end() {
    const state=challengeState;
    if(!state||state.kind!=='skills'||state.finished)return;
    const remaining=state.questions.length-state.answers.filter(x=>Array.isArray(x)?x.some(Boolean):x!==undefined&&x!==null&&x!=='').length;
    if(!confirm(remaining?'إنهاء التشخيص؟ أسئلة لم تُجب عنها: '+arNum(remaining)+'.':'إنهاء التشخيص وتسليم الإجابات؟'))return;
    qbFinishChallenge(state);drawChallenge(true);
  }
  function record(state,rows) {
    return analyzeDiagnostic({...state,evaluations:rows}).skills.map(s=>({key:s.id,label:s.label,total:s.total,
      points:s.points,max:s.max,evidence:s.level[2],level:s.level[0],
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
    const bySkill=Map.groupBy(attempts.flatMap(a=>a.skillResults.filter(s=>s.max>0&&Number.isFinite(s.points)&&labels[s.level]).map(s=>({...s,date:a.date}))),s=>s.key);
    return `<section class="qmd-box"><h3>تقدّم التشخيص بحسب المهارة</h3>${[...bySkill.values()].map(rows=>{
      const last=rows.at(-1);
      const comparable=rows.filter(s=>s.total===last.total&&s.profile===last.profile&&s.max===last.max&&s.evidence===last.evidence).slice(-7);
      const chart=comparable.length<2?'':`<svg class="qmd-chart" viewBox="0 0 300 110" role="img" aria-label="نتائج محاولات متشابهة في عدد البنود ونوعها وصعوبتها">
        <path d="M15 12V96H285 M15 30H285" fill="none" stroke="#89939b" stroke-dasharray="3 3"/>
        <polyline points="${comparable.map((s,i)=>[15+270*i/(comparable.length-1),96-82*s.points/s.max].join(',')).join(' ')}" fill="none" stroke="#23776e" stroke-width="3"/></svg>
        <p>المقارنة وصفية. قد تختلف صعوبة البنود الفعلية.</p>`;
      return `<details class="qb-skill"><summary>${esc(last.label)} | ${labels[last.level][1]} ${labels[last.level][0]}</summary>${chart}
        <ul>${rows.slice(-7).map(s=>`<li>${qbDate.format(s.date)} | ${diagPercent(s.points/s.max*100)} | ${arNum(s.total)} سؤال | ${labels[s.level][0]}</li>`).join('')}</ul>
        ${link(path,[last.key],'setup','أعد التشخيص')}</details>`;
    }).join('')}${training.length?`<h4>التدريبات المنجزة</h4><ul>${training.map(attempt=>`<li>${qbDate.format(attempt.date)} |
      ${attempt.selectedSkills.map(key=>esc(known.get(key)?.label || key)).join('، ')} | ${arNum(attempt.total)} سؤال</li>`).join('')}</ul>`:''}</section>`;
  }
  globalThis.QabasDiagnostics=Object.freeze({subjects,goals,labels,skill,link,route,read,keyOf,prepare,questions,show,run,classify,summary,end,record,profile,progress});
})();
