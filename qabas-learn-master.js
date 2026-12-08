(() => {
  const phases = ['تذكّر','تعلّم','انتبه','طبّق'];
  const phaseTargets = ['remember','learn','error','practice'];
  const localReview = () => ['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('review') === 'learn-master';
  function lesson(path, skill) {
    const item = QabasLearnMasterLessons[path+'|'+skill];
    if (item?.status === 'approved' && item.references?.student?.pages &&
        item.references?.teacher?.reviewed === true && item.references.teacher.pages) return item;
    if (item?.status === 'textbook-reviewed' && localReview()) return item;
  }
  const route = (path,skill,phase='') => 'qb-lessons-'+path+'~learn='+encodeURIComponent(skill)+(phase?'&phase='+phase:'');
  const link = (path,skill,label,phase='') => lesson(path,skill) ? actionButton(route(path,skill,phase),label) : '';
  const math = expression => '<span class="qlm-equation" dir="rtl">'+expression.split(/(\s+|[،])/)
    .filter(part=>part.trim()).map(part=>'<bdi dir="ltr">'+qbEscape(part)+'</bdi>').join(' ')+'</span>';
  const para = input => '<p>'+qbEscape(input)+'</p>';
  const choiceValue = value => /^[+−-]?[0-9٠-٩۰-۹]+(?:[./٫][0-9٠-٩۰-۹]+)?$/u.test(value)
    ? '<bdi dir="ltr">'+qbEscape(value)+'</bdi>' : qbEscape(value);
  const button = (action,label,attrs='',primary=false) => '<button type="button" class="btn '+(primary?'primary':'secondary')+'" data-qlm="'+action+'" '+attrs+'>'+label+'</button>';
  const glossary = data => '<dl class="qlm-terms">'+data.terms.map(([term,meaning])=>'<div><dt>'+qbEscape(term)+'</dt><dd>'+qbEscape(meaning)+'</dd></div>').join('')+'</dl>';
  const stepsMarkup = steps => '<ol class="qlm-steps">'+steps.map(step=>'<li>'+para(step.text)+(step.equation?math(step.equation):'')+'</li>').join('')+'</ol>';
  function printModel(model) {
    const dots=(count,start)=>Array.from({length:count},(_,i)=>
      '<circle cx="'+(start+i%5*36)+'" cy="'+(35+Math.floor(i/5)*40)+'" r="11"/>').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="115" viewBox="0 0 600 115" role="img" aria-label="نموذج طرفَي المعادلة" data-report-size="wide">'+
      '<g fill="none" stroke="#9bbcb3" stroke-width="2"><rect x="8" y="8" width="260" height="98" rx="9"/><rect x="332" y="8" width="260" height="98" rx="9"/></g>'+
      '<g fill="#17645a">'+dots(model.total,66)+dots(model.known,400)+'</g>'+
      '<rect x="555" y="61" width="28" height="28" rx="4" fill="#fff" stroke="#17645a" stroke-width="2"/>'+
      '<path d="M285 47h30m-30 14h30" stroke="#17645a" stroke-width="3"/>'+
      '<text x="569" y="79" text-anchor="middle" font-size="18" fill="#163b40">'+qbEscape(model.variable)+'</text></svg>';
  }
  const misconception = item => '<article class="qreport-keep">'+para(item.prompt)+(item.equation?math(item.equation):'')+
    '<div class="qlm-compare"><div class="qlm-correction qlm-wrong"><strong>✕ خطأ</strong>'+para(item.wrong)+
    '</div><div class="qlm-correction qlm-right"><strong>✓ صحيح</strong>'+para(item.right)+(item.fix?math(item.fix):'')+'</div></div></article>';
  const cited = data => qbEscape(data.references.student.title)+'، ص '+qbEscape(data.references.student.pages)+
    (data.references.student.exploration?' · الاستكشاف، ص '+qbEscape(data.references.student.exploration):'')+
    (data.references.teacher.reviewed?' · دليل المعلم، ص '+qbEscape(data.references.teacher.pages):'');
  function printable(data,grade) {
    const body = document.createElement('div');
    body.className = 'qlm-summary';
    body.dataset.lessonGrade = grade;
    body.dir = 'rtl';
    const row = (...cards) => '<div class="qlm-summary-row" data-lesson-row>'+cards.join('')+'</div>';
    function card(tone,title,content,{number='',icon=''}={}) {
      const {ink,paper,line}=QabasPrint.lessonColors[tone];
      return '<article data-lesson-card="'+tone+'" data-lesson-number="'+number+'"'+(icon?' data-lesson-icon':'')+' style="--qls-ink:'+ink+';--qls-paper:'+paper+';--qls-line:'+line+'">'+
        '<h2 data-lesson-title>'+(icon?'<span class="qlm-summary-icon" aria-hidden="true">'+QabasIcons.html(icon)+'</span>':'')+
        (number?'<b class="qlm-summary-number" aria-hidden="true">'+number+'</b>':'')+'<span>'+qbEscape(title)+'</span></h2>'+
        '<div data-lesson-content>'+content+'</div></article>';
    }
    const concepts=data.terms.map(([term,meaning])=>card('concept',term,para(meaning)));
    const steps=method=>method.steps.map((step,index)=>
      '<div data-lesson-step="'+arNum(index+1)+'"'+(step.verify?' data-lesson-verify':'')+'>'+
      '<b class="qlm-summary-number" aria-hidden="true">'+arNum(index+1)+'</b>'+
      '<div>'+(step.verify?'<strong data-lesson-check>تحقّق من صحة الحل</strong>':'')+para(step.text)+(step.equation?math(step.equation):'')+'</div></div>').join('');
    body.innerHTML = row(card('attention','تذكّر · فكرة الدرس',para(data.idea),{icon:'companion'}))+
      concepts.reduce((html,card,index)=>index%2?html:html+row(...concepts.slice(index,index+2)),'')+
      data.examples.map(example=>example.methods.map(method=>row(card('example',example.title+' · '+method.title,
        (example.expression?math(example.expression):'')+(method.model?printModel(method.model):'')+steps(method),{icon:'math'}))).join('')).join('')+
      data.misconceptions.map(item=>'<section class="qlm-summary-comparison" data-lesson-comparison>'+
        row(card('attention','انتبه',para(item.prompt)+(item.equation?math(item.equation):''),{icon:'review'}))+
        row(card('wrong','✕ خطأ',(item.wrongEquation?math(item.wrongEquation):'')+para(item.wrong)),
            card('correct','✓ صحيح',para(item.right)+(item.fix?math(item.fix):'')))+'</section>').join('')+
      data.practice.map((q,index)=>row(card('practice','تدريب · '+q.domain,para(q.prompt)+(q.equation?math(q.equation):'')+
        (q.options?'<div class="qb-choice-references">'+q.options.map((option,i)=>QabasChoices.reference(i,choiceValue(option))).join('')+'</div>':
          '<div class="qview-response-lines" data-answer-lines="1"><span></span></div>'),{number:arNum(index+1)}))).join('')+
      '<p class="qlm-summary-reference"><strong>المرجع المدرسي</strong> '+cited(data)+'</p>';
    body.querySelectorAll('.qlm-equation').forEach(node=>node.classList.add('qview-math-standalone'));
    return body;
  }
  function documentFor(mode,data,path) {
    const title='ملخص درس '+data.title;
    const options={title,subject:subjectTitle(path),context:'تعلّم وأتقن',timss:false};
    const filenameOptions={type:title,dated:false};
    const filename=()=>QabasPdfName.filename(filenameOptions);
    const output=()=>printable(data,Number(path[5]));
    QabasDocument.open(mode,{documentName:'ملخص الدرس',identity:false,filename,
      pdf:()=>QabasReportPdf.documentPdf(output(),options),
      html:()=>QabasPrint.preview(output(),options),
      print:()=>QabasPrint.print(output(),{...options,filename:filenameOptions})});
  }
  const valid = (value,count) => Number.isInteger(value) && value>=0 && value<count;
  function open(path,skill,phase) {
    const data = lesson(path,skill);
    if (!data) return false;
    const course = qbPathSkills(path).find(entry=>entry.key===skill);
    if (!course) return false;
    const storage='learn-master:'+path+'|'+skill;
    const prior=qbRead(storage,{}) || {};
    const requestedPhase=phaseTargets.indexOf(phase);
    const state={phase:requestedPhase>=0?requestedPhase:valid(prior.phase,phases.length)?prior.phase:0,
      example:valid(prior.example,data.examples.length)?prior.example:0,method:0,step:0,paired:0,question:0};
    const syncMethod=()=>{
      const methods=data.examples[state.example].methods;
      state.method=valid(prior.method,methods.length)?prior.method:0;
      const method=methods[state.method];
      state.step=valid(prior.step,method.steps.length+1)?prior.step:0;
      state.paired=method.model && valid(prior.paired,method.model.known+1)?prior.paired:0;
    };
    syncMethod();
    state.question=valid(prior.question,data.practice.length)?prior.question:0;
    let attempt = {choice:null,value:'',feedback:'',correct:false,submitted:false};
    const save=()=>qbWrite(storage,state);
    const label=qbEscape(course.chapter)+' · '+(data.term===1?'الفصل الدراسي الأول':'الفصل الدراسي الثاني');
    qbPage(path,'تعلّم وأتقن', '<div class="q-learning-workspace qlm"><header><h3>'+qbEscape(data.title)+'</h3><p>'+label+'</p></header>'+
      (data.status!=='approved'?'<p class="qlm-reference">معاينة محلية بانتظار مراجعة دليل المعلم.</p>':'')+
      (QabasRoles.role==='parent'&&data.family?'<p>'+qbEscape(data.family)+'</p>':'')+
      '<div data-qlm-phases></div><section class="learning-box qlm-stage" data-qlm-stage aria-labelledby="qlm-title"></section>'+
      '<p class="qlm-reference">'+cited(data)+'</p><div class="q-workspace-actions">'+button('print','طباعة ملخص الدرس')+
      button('download','تنزيل الملخص PDF')+' '+actionButton('qb-lessons-'+path+'~'+encodeURIComponent(skill),'العودة إلى الدرس')+'</div></div>','companion');
    const root=document.querySelector('.qlm'), stage=root.querySelector('[data-qlm-stage]');
    const modelMarkup = (model,interactive) => {
      const tokens=count=>Array.from({length:count},(_,index)=>'<span class="qlm-token'+(interactive&&index<state.paired?' paired':'')+'"></span>').join('');
      return '<div class="qlm-model"><div class="qlm-model-sides"><div><strong>الطرف الأول</strong><div class="qlm-tokens" aria-label="'+arNum(model.known)+' قطع وعلبة مجهولة">'+
        tokens(model.known)+'<span class="qlm-box">'+qbEscape(model.variable)+'</span></div></div>'+
        '<span class="qlm-model-equals">=</span><div><strong>الطرف الثاني</strong><div class="qlm-tokens" aria-label="'+arNum(model.total)+' قطع">'+tokens(model.total)+'</div></div></div>'+
        (interactive?'<p role="status">'+(state.paired===model.known?'عُدّ القطع المتبقية لمعرفة قيمة '+qbEscape(model.variable)+'.':'قطع جرت مقابلتها: '+arNum(state.paired))+'</p>'+
          '<div class="q-workspace-actions">'+button('pair','قابِل قطعةً من كل طرف',state.paired===model.known?'disabled':'')+
          button('unpair','أعِد النموذج',state.paired?'':'disabled')+'</div>':'')+'</div>';
    };
    function learn() {
      const example=data.examples[state.example],method=example.methods[state.method];
      const matching=Boolean(method.model)&&state.step>=2;
      const blocked=matching&&state.paired!==method.model.known;
      const visible=method.steps.slice(0,state.step).map(step=>step.model&&blocked?{text:step.text}:step);
      if(blocked) visible.splice(2);
      return '<div class="q-workspace-actions">'+data.examples.map((e,i)=>button('example',qbEscape(e.title),'data-index="'+i+'" aria-pressed="'+(i===state.example)+'"')).join('')+'</div>'+
        (example.expression?math(example.expression):'')+
        (example.methods.length>1?'<div class="q-workspace-actions">'+example.methods.map((m,i)=>button('method',qbEscape(m.title),'data-index="'+i+'" aria-pressed="'+(i===state.method)+'"')).join('')+'</div>':'')+
        stepsMarkup(visible)+(method.model&&state.step?modelMarkup(method.model,matching):'')+
        (method.labRoute?actionButton(method.labRoute,'افتح التجربة المرتبطة'):'')+
        (state.step<method.steps.length?' <div class="q-workspace-actions">'+button('step',state.step?'أظهر الخطوة التالية':'أظهر الخطوة الأولى',blocked?'disabled':'',true)+'</div>':'');
    }
    function practice() {
      const q=data.practice[state.question];
      const options=q.type==='choice'?'<div class="qlm-options">'+q.options.map((value,index)=>button('choice',
        QabasChoices.content(index,choiceValue(value)),'data-index="'+index+'" aria-pressed="'+(attempt.choice===index)+'" '+(attempt.submitted?'disabled':''))).join('')+'</div>':
        '<label>إجابتك <input name="qlm-answer" inputmode="numeric" dir="auto" autocomplete="off" value="'+qbEscape(attempt.value)+'" '+(attempt.submitted?'disabled':'')+'></label>';
      return '<p class="qlm-domain">'+qbEscape(q.domain)+' · '+arNum(state.question+1)+' من '+arNum(data.practice.length)+'</p>'+para(q.prompt)+
        (q.equation?math(q.equation):'')+'<form data-qlm-form>'+options+
        '<div class="q-workspace-actions"><button class="btn primary" type="submit" '+(attempt.submitted||(q.type==='choice'&&attempt.choice===null)?'disabled':'')+'>تأكيد الإجابة</button>'+
        (attempt.submitted&&!attempt.correct?button('retry','أعد المحاولة'):'')+'</div></form>'+
        (attempt.feedback?'<p role="status" class="qlm-correction '+(attempt.correct?'qlm-right':'qlm-wrong')+'">'+
          (attempt.correct?'✓ ':'')+qbEscape(attempt.feedback)+(attempt.correct&&q.verification?' '+math(q.verification):'')+'</p>':'')+
        '<div class="q-workspace-actions">'+(state.question>0?button('previous-question','السؤال السابق'):'')+
        (state.question<data.practice.length-1?button('next-question','السؤال التالي'):'')+
        actionButton(QabasDiagnostics.route(path,[skill],'setup'),'انتقل إلى تقويم مستقل')+'</div>';
    }
    function render(focus) {
      root.querySelector('[data-qlm-phases]').innerHTML='<ol class="qb-step-progress" aria-label="مراحل الدرس">'+phases.map((name,i)=>
        '<li>'+button('phase','<span aria-hidden="true">'+arNum(i+1)+'</span><strong>'+name+'</strong>',
          'data-index="'+i+'" aria-current="'+(i===state.phase?'step':'false')+'" aria-controls="qlm-title"')+'</li>').join('')+'</ol>';
      const view=state.phase===0?para(data.idea)+para(data.recall)+glossary(data):
        state.phase===1?learn():state.phase===2?data.misconceptions.map(misconception).join(''):practice();
      stage.innerHTML='<h3 id="qlm-title" tabindex="-1">'+phases[state.phase]+'</h3>'+view;
      if (focus) (root.querySelector(focus)||stage.querySelector('h3')).focus({preventScroll:true});
    }
    root.addEventListener('input',event=>{
      if(event.target.name==='qlm-answer') attempt.value=event.target.value;
    });
    root.addEventListener('submit',event=>{
      if(!event.target.matches('[data-qlm-form]')) return;
      event.preventDefault();
      const q=data.practice[state.question];
      if (attempt.submitted || (q.type==='choice'?attempt.choice===null:!attempt.value.trim())) return;
      const parsed=math4Normalize(attempt.value);
      attempt.correct=q.type==='choice'?attempt.choice===q.answer:/^-?\d+$/.test(parsed)&&Number(parsed)===q.answer;
      attempt.feedback=q.type==='choice'?q.feedback[attempt.choice]:attempt.correct?q.success:q.hint;
      attempt.submitted=true;
      render(attempt.correct?'[data-qlm="next-question"]':'[data-qlm="retry"]');
    });
    root.addEventListener('click',event=>{
      const target=event.target.closest('[data-qlm]');
      if(!target||target.disabled) return;
      const {qlm:action,index}=target.dataset, i=Number(index);
      if (action==='print'||action==='download') return documentFor(action,data,path);
      if (action==='phase') state.phase=i;
      if (action==='step') state.step++;
      if (action==='example'||action==='method') {
        if (action==='example') { state.example=i; state.method=0; }
        else state.method=i;
        state.step=state.paired=0;
      }
      if (action==='pair') state.paired++;
      if (action==='unpair') { state.paired=0; state.step=2; }
      if (action==='choice') attempt.choice=i;
      if (['previous-question','next-question','retry'].includes(action)) {
        if (action!=='retry') state.question+=action==='next-question'?1:-1;
        attempt={choice:null,value:'',feedback:'',correct:false,submitted:false};
      }
      save();
      const selector='[data-qlm="'+action+'"]'+(index===undefined?'':'[data-index="'+i+'"]');
      render(action==='retry'?'input[name="qlm-answer"],[data-qlm="choice"]':selector);
    });
    render();
    return true;
  }
  globalThis.QabasLearnMaster=Object.freeze({lesson,route,link,open,summary:printable});
})();
