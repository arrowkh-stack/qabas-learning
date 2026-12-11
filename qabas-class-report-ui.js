/* Import, review and analysis panels for the existing teacher classroom. */
(()=>{
  const store=QabasClassReports, transfer=QabasReportTransfer;
  const model=QabasClassProgress, charts=QabasClassProgressView, mastery=QabasMastery;
  const activeImports=new Set();
  const num=new Intl.NumberFormat('ar-BH-u-nu-arab'), dates=new Intl.DateTimeFormat('ar-BH',{dateStyle:'medium',timeZone:'Asia/Bahrain'});
  const n=value=>num.format(value);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date=value=>value?dates.format(value):'التاريخ غير متاح';
  const types={exam:'اختبار إلكتروني',diagnostic:'اختبار تشخيصي',paper:'اختبار ورقي مصحّح',game:'لعبة تعليمية',
    lab:'مختبر تفاعلي',practice:'تدريب أو نشاط',classroom:'تقويم صفي'};
  const issues={
    'no-roster':['لا توجد قائمة طلبة مسجلة','teacher-tools','أضف قائمة الصف لتبدأ المطابقة.'],
    unknown:['الطالب غير موجود في القائمة','family','أضف الطالب أو راجع الأسماء المقترحة.'],
    ambiguous:['أسماء متشابهة','family','تحقّق من معرّف الطالب قبل اعتماد التقرير.'],
    'different-class':['اختلاف الصف أو الشعبة','map','راجِع إعداد الصف والشعبة أو ارفع الملف في صفّه الصحيح.'],
    'identity-conflict':['تعارض معرّف الطالب','privacy','راجِع المعرّف والاسم ثم أكّد الربط عند التحقق.'],
    'missing-data':['نقص بيانات الهوية','report','أكمل بيانات الصف والشعبة أو تحقّق من صاحب التقرير.'],
    legacy:['تقرير نصي سابق','report','راجِع البيانات المستخرجة من المصدر قبل الربط.'],
    aggregate:['محاولات غير قابلة للاستخراج','report','استخدم نسخة تتضمن المحاولات الفردية.'],
    'missing-attempt':['تعذّر تحديد المحاولة','report','راجِع الأصل قبل ربطه يدويًا.'],
    correction:['نسخة مختلفة من محاولة سابقة','review','قارِن النسخة بالأصل قبل اعتماد التصحيح.']
  };
  const noRoster='تمت قراءة التقارير بنجاح. أضف قائمة طلبة الصف لتتولى قَبَس ربط التقارير بأصحابها تلقائيًا.';
  const interventionTitle='متابعة التدخلات التعليمية';
  const failures={size:'حجم الملف خارج النطاق المتاح.',schema:'بنية التقرير غير مدعومة.',pages:'يتجاوز الملف حد صفحات قراءة التقارير السابقة.',
    unsupported:'تعذّر التعرف على التقرير.',storage:'تعذّر الحفظ المحلي.',QuotaExceededError:'مساحة التخزين المحلية غير كافية.'};
  const btn=(action,label,extra='',style='secondary')=>`<button type="button" class="btn ${style}" data-cr="${action}" ${extra}>${label}</button>`;
  const dataId=id=>'data-entry="'+esc(id)+'"';
  const details=(title,body,open=false)=>`<details class="learning-box"${open?' open':''}><summary><strong>${title}</strong></summary><div class="qcr-detail">${body}</div></details>`;
  const table=(headers,rows,title='')=>rows.length?QabasPrint.table(title,headers,rows):'<p>أدلة غير كافية.</p>';
  const pct=value=>value===null||value===undefined?'أدلة غير كافية':n(value)+'٪';
  const panelButton=(id,icon,title)=>btn('panel',QabasIcons.html(icon)+' <span>'+title+'</span>',
    `data-panel="${id}" aria-pressed="false" aria-controls="qcr-panel"`);
  function download(blob,name){
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),15000);
  }
  function mount(shell,adapter){
    const {group,subject,lookup,exportDocument}=adapter;
    const students=new Map(group.students.map(row=>[row.id,row]));
    let state={entries:[],latest:'',section:''},panel=['import','students','class','interventions'].includes(adapter.startPanel)?adapter.startPanel:'class',
      studentId='',busy=false,summary=null,matchSummary=null;
    let filters={},selected=new Set(),currentRows=[],listQuery='',listSort='name',classAnalysis;
    let editingPlan='';
    shell.innerHTML=`<div class="qb-toolbar qcr-home" role="group" aria-label="أدوات الصف">
      ${panelButton('class','map','نظرة عامة')}${panelButton('students','family-progress','الطلبة')}
      ${panelButton('interventions','review','التدخلات التعليمية')}${panelButton('import','transfer','استيراد التقارير')}
      <span class="qcr-pending" data-cr-pending hidden></span></div>
      <p data-cr-message role="status"></p><section id="qcr-panel" data-cr-content></section>
      <details class="qcr-secondary" data-cr-settings><summary>النسخ الاحتياطي وإعدادات التقارير</summary>
        <p>تُحفظ التقارير على هذا الجهاز وفي هذا المتصفح. قد يؤدي حذف بيانات المتصفح إلى فقدانها.</p>
        <form data-cr-section class="qb-toolbar">${QabasPdfName.studentField('section',{grade:group.name})}<button class="btn secondary">حفظ</button></form>
        <div class="qb-toolbar">${btn('backup','تنزيل نسخة احتياطية كاملة')}${btn('choose-restore','استعادة نسخة احتياطية')}
        <a class="btn secondary" data-cr-backup-save hidden download="Qabas-Class-Reports-Backup.json">تنزيل النسخة الاحتياطية</a>
        <input type="file" accept=".json,application/json" data-cr-restore hidden></div>
      </details>`;
    const target=shell.querySelector('[data-cr-content]');
    const message=shell.querySelector('[data-cr-message]');
    const backupLink=shell.querySelector('[data-cr-backup-save]');
    let backupUrl,backupTimer;
    function releaseBackup(){
      if(backupUrl)URL.revokeObjectURL(backupUrl);
      clearTimeout(backupTimer);
      backupUrl=null;
      backupLink.hidden=true;
      backupLink.removeAttribute('href');
    }
    const available=()=>shell.isConnected&&QabasRoles.role==='teacher';
    const notice=value=>{if(available())message.textContent=value;};
    const select=(items,value='')=>items.map(([key,label])=>`<option value="${esc(key)}"${key===value?' selected':''}>${esc(label)}</option>`).join('');
    const rowsFor=id=>{
      const rows=new Map();
      for(const row of [...state.entries,...(adapter.classroom||[])]){
        if(!row.student||!students.has(row.student)||id&&id!==row.student||!row.attempt)continue;
        const key=JSON.stringify([row.student,row.attempt.id||row.id]);
        if(!rows.has(key))rows.set(key,row);
      }
      return [...rows.values()];
    };
    const analyze=(rows,aggregate)=>aggregate?model.classView(rows,[...students.keys()],lookup,mastery):model.learner(rows,lookup,mastery);
    const questionUnit=(attempt,item)=>item.unit||lookup(attempt.path,item.id,attempt.activity,item.promptKey)?.unit;
    const questionOf=(attempt,item)=>lookup(attempt.path,item.id,attempt.activity,item.promptKey);
    function filtered(rows){
      return rows.filter(({attempt:a})=>(!filters.path||a.path===filters.path)&&(!filters.kind||a.kind===filters.kind)&&
        (!filters.unit||a.unit===filters.unit||a.items.some(q=>questionUnit(a,q)===filters.unit))&&
        (!filters.term||String(a.term)===filters.term||!a.term&&a.items.some(q=>String(questionOf(a,q)?.term)===filters.term))&&
        (!filters.lesson||a.items.some(q=>questionOf(a,q)?.lessonKey===filters.lesson))&&
        (!filters.skill||a.items.some(q=>(questionOf(a,q)?.skillKey||questionOf(a,q)?.skill)===filters.skill))&&
        (!filters.from||(a.date&&a.date>=Date.parse(filters.from+'T00:00:00+03:00')))&&
        (!filters.to||(a.date&&a.date<Date.parse(filters.to+'T00:00:00+03:00')+86400000)));
    }
    const summaryTiles=rows=>{
      const counters=[['added','التقارير المعتمدة'],['duplicate','التقارير المكررة'],['review','تحتاج إلى مراجعة'],['failed','تعذّر استيرادها']];
      return `<div class="report-metrics qcr-counts">${counters.map(([key,label])=>
        `<div><b>${n(rows[key])}</b><span>${label}</span></div>`).join('')}</div>`;
    };
    function reviewRows(pending){
      const groups=Map.groupBy(pending,row=>row.reason);
      const originals=entry=>btn('preview','معاينة البيانات',dataId(entry.id))+btn('view','فتح الأصل',dataId(entry.id))+
        btn('original','تنزيل الأصل',dataId(entry.id))+btn('remove','حذف',dataId(entry.id));
      const choose=(entry,group=false)=>{
        if(!entry.attempt||entry.reason==='different-class'||!students.size)return '';
        const options=[...students].map(([id,row])=>[id,row.name+(entry.candidates.includes(id)?' · اسم محتمل':'')]);
        return `<label>الطالب <select data-cr-student>${select([['','اختر الطالب'],...options])}</select></label>
          ${btn(group?'assign-group':'assign',group?'تأكيد ارتباط المجموعة':'حفظ الارتباط',dataId(entry.id))}`;
      };
      const item=(entry,assign=true)=>{
        const contact=entry.attempt?.student;
        return `<li><strong>${esc(entry.title)}</strong><p>${esc(contact?.name||'اسم الطالب غير متاح')}
          ${contact?.section?'· '+esc(contact.section):''}</p>${assign?choose(entry):''}${originals(entry)}</li>`;
      };
      return [...groups].map(([reason,entries])=>{
        const [title,icon,hint]=issues[reason]||issues.unknown;
        const batches=Map.groupBy(entries,entry=>store.pendingGroup(entry)||entry.id);
        const batchMarkup=[...batches.values()].map(batch=>{
          const [first]=batch;
          if(batch.length===1)return '<ul class="qcr-log">'+item(first)+'</ul>';
          return `<details class="qcr-review-group"><summary>${esc(first.attempt.student.name)} · ${n(batch.length)} تقارير</summary>
            <div class="qb-toolbar">${choose(first,true)}</div><ul class="qcr-log">${batch.map(row=>item(row,false)).join('')}</ul></details>`;
        }).join('');
        const fix=reason==='no-roster'?btn('roster','إضافة قائمة الطلبة'):reason==='different-class'?btn('settings','إعداد الصف والشعبة'):'';
        return details(QabasIcons.html(icon)+' '+title+' · '+n(entries.length),'<p>'+hint+'</p>'+fix+batchMarkup,groups.size===1);
      }).join('');
    }
    function rematchResult(counts){
      return `<p>طوبقت ${n(counts.matched)} · تكررت ${n(counts.duplicate)} · بقيت للمراجعة ${n(counts.review)}.</p>
        ${Object.keys(counts.reasons).length?'<ul>'+Object.entries(counts.reasons).map(([key,value])=>
          '<li>'+esc((issues[key]||issues.unknown)[0])+' · '+n(value)+'</li>').join('')+'</ul>':''}`;
    }
    function showImport(){
      const pending=state.entries.filter(store.pending);
      const duplicates=state.entries.filter(row=>row.reason==='duplicate');
      const approved=new Set(state.entries.filter(row=>row.student).map(row=>row.fileKey)).size;
      const waiting=new Set(pending.map(row=>row.fileKey)).size;
      return `<h3>الاستيراد الذكي للتقارير</h3><p>${n(approved)} تقريرًا معتمدًا${waiting?' · '+n(waiting)+' تحتاج إلى إجراء':''}</p>
        ${pending.length?details('تقارير تحتاج إلى مراجعة · '+n(pending.length),
          (!students.size?'<p>'+noRoster+'</p>':'')+btn('rematch','إعادة المطابقة تلقائيًا')+reviewRows(pending)+
          (matchSummary?'<div class="qcr-rematch-summary" role="status">'+rematchResult(matchSummary)+'</div>':''),true):
          (matchSummary?'<div class="qcr-rematch-summary" role="status">'+rematchResult(matchSummary)+'</div>':'')}
        <div class="qcr-drop" data-cr-drop>${QabasIcons.html('transfer')}
          <p>اسحب ملفات PDF أو JSON إلى هنا، أو اخترها من جهازك.</p>
          ${btn('choose','اختر ملفات التقارير','','primary')}
          <input type="file" accept=".pdf,.json,application/pdf,application/json" data-cr-files multiple hidden></div>
        <div class="qb-toolbar">${state.latest?btn('undo','التراجع عن آخر استيراد'):''}</div>
        ${summary?details('ملخّص آخر استيراد',summaryTiles(summary)+(summary.messages.length?
          `<ul>${summary.messages.map(text=>'<li>'+esc(text)+'</li>').join('')}</ul>`:''),summary.failed>0):''}
        ${duplicates.length?details('النسخ المكررة المحفوظة · '+n(duplicates.length),'<ul class="qcr-log">'+duplicates.map(entry=>
          '<li>'+esc(entry.title)+' '+btn('original','تنزيل الأصل',dataId(entry.id))+btn('remove','حذف',dataId(entry.id))+'</li>').join('')+'</ul>'):''}`;
    }
    function controls(rows){
      const paths=[...new Set(rows.map(row=>row.attempt.path).filter(Boolean))];
      const units=[...new Set(rows.flatMap(({attempt:a})=>[a.unit,...a.items.map(q=>questionUnit(a,q))]).filter(Boolean))].sort();
      const catalog=rows.filter(row=>!filters.path||row.attempt.path===filters.path)
        .flatMap(({attempt:a})=>a.items.map(q=>questionOf(a,q))).filter(Boolean);
      const options=(key,label)=>[...new Map(catalog.filter(q=>key(q)&&label(q)).map(q=>[key(q),label(q)]))];
      return `<form data-cr-filters class="qb-toolbar qcr-filters">
        <label>من تاريخ <input type="date" name="from" value="${esc(filters.from)}"></label>
        <label>إلى تاريخ <input type="date" name="to" value="${esc(filters.to)}"></label>
        <label>المادة <select name="path">${select([['','جميع المسارات'],...paths.map(path=>[path,subject(path)])],filters.path)}</select></label>
        <label>الفصل الدراسي <select name="term">${select([['','جميع الفصول'],['1','الأول'],['2','الثاني']],filters.term)}</select></label>
        <label>الوحدة <select name="unit">${select([['','جميع الوحدات'],...units.map(x=>[x,x])],filters.unit)}</select></label>
        <label>الدرس <select name="lesson">${select([['','جميع الدروس'],...options(q=>q.lessonKey,q=>q.lesson)],filters.lesson)}</select></label>
        <label>المهارة <select name="skill">${select([['','جميع المهارات'],...options(q=>q.skillKey||q.skill,q=>q.skill)],filters.skill)}</select></label>
        <label>نوع النشاط <select name="kind">${select([['','جميع الأنشطة'],...Object.entries(types)],filters.kind)}</select></label>
        <button class="btn secondary">تطبيق التصفية</button>${btn('reset','إعادة ضبط التصفية')}</form>`;
    }
    function log(rows){
      if(!rows.length)return '<p>لا توجد أنشطة مطابقة للتصفية.</p>';
      return `<ul class="qcr-log">${rows.slice().sort((a,b)=>(b.attempt.date??0)-(a.attempt.date??0)).map(entry=>{
        const a=entry.attempt;
        return `<li><label><input type="checkbox" data-cr-select value="${esc(entry.id)}"${selected.has(entry.id)?' checked':''}>
          <strong>${esc(a.title||entry.title)}</strong></label>
          <p>${esc(types[a.kind])} · ${date(a.date)}${a.path?' · '+esc(subject(a.path)):''}</p>
          <p>${a.possible&&a.points!==null?n(a.points)+' من '+n(a.possible):'الدرجة غير متاحة.'}</p>
          ${entry.local?'<p>جلسة محلية محفوظة في التقويم الصفي.</p>':
          `${btn('preview','معاينة البيانات',dataId(entry.id))}${btn('view','فتح الأصل',dataId(entry.id))}${btn('original','تنزيل الأصل',dataId(entry.id))}
          ${btn('reassign','تصحيح الارتباط',dataId(entry.id))}${btn('remove','حذف',dataId(entry.id))}`}</li>`;
      }).join('')}</ul>`;
    }

    function followUp(view,detail){
      const content=charts.intervention(view,subject,detail);
      return content?'<section class="learning-box qcp-intervention"><h3>'+interventionTitle+'</h3>'+content+'</section>':'';
    }
    const getPlans=()=>model.planList(adapter.currentGroup()?.interventions);
    const selectedOptions=(pairs,keys)=>pairs.map(([id,label])=>'<option value="'+esc(id)+'"'+
      (keys.includes(id)?' selected':'')+'>'+esc(label)+'</option>').join('');
    const choicesFor=(path,keys=[])=>selectedOptions(adapter.skills(path),keys);
    function planForm(plan){
      const path=plan?.path||filters.path||'timss4math';
      const roles=[...students].map(([id,row])=>[id,row.name]);
      return details(plan?'تعديل خطة التدخّل':'خطّط لتدخّل تعليمي',
        '<form data-cr-plan class="q-workspace-fields"><label>الصف والمادة<select name="path">'+
        select(Object.keys(mastery.framework).map(id=>[id,subject(id)]),path)+'</select></label>'+
        '<label>نوع التدخّل<select name="kind">'+select([['support','معالجة ومراجعة'],['enrichment','إثراء']],plan?.kind||'support')+'</select></label>'+
        '<label>المهارات المستهدفة<select name="skills" multiple required size="5">'+choicesFor(path,plan?.skills)+'</select></label>'+
        '<label>الطلبة المشاركون<select name="students" multiple required size="4">'+selectedOptions(roles,plan?.students||[])+'</select></label>'+
        '<label>تاريخ القياس القبلي<input type="date" name="baseline" required value="'+esc(plan?.baseline)+'"></label>'+
        '<label>تاريخ اكتمال التدخّل<input type="date" name="completion" required value="'+esc(plan?.completion)+'"></label>'+
        '<label>موعد المتابعة المؤجّلة<input type="date" name="follow" required value="'+esc(plan?.follow)+'"></label>'+
        '<label>دليل الحاجة أو الإثراء<textarea name="evidence" maxlength="240">'+esc(plan?.evidence)+'</textarea></label>'+
        '<label>النشاط المخطّط<input name="activity" maxlength="200" required value="'+esc(plan?.activity)+'"></label>'+
        '<label>الخطوة التالية<input name="next" maxlength="200" value="'+esc(plan?.next)+'"></label>'+
        '<p>في التقويم الصفي، احفظ القياسات تحت «خط أساس» و«بعد التدخّل» و«متابعة» بحسب وقت تنفيذها.</p>'+
        '<button type="submit" class="btn primary">حفظ خطة التدخّل</button>'+
        (plan?btn('plan-cancel','راجع الخطط'):'')+'</form>',Boolean(plan));
    }
    function planContent(plan,rows,print=false){
      const analysis=model.interventionPlan(plan,rows,lookup,mastery,getPlans());
      const results=analysis.profiles;
      const labels=new Map(adapter.skills(plan.path));
      const names=plan.skills.map(key=>labels.get(key)||key);
      const status={insufficient:'الأدلة المستقلة غير كافية',different:'القياسات غير متكافئة',
        scope:'نطاق القياس مختلف أو غير موثّق'};
      const measure=(row,rate)=>row?charts.fmt(rate??model.score(row))+' · '+date(row.date)+' · '+esc(types[row.kind]||row.kind)+' · '+n(row.total??0)+' سؤالًا':'—';
      const comparable=results.filter(row=>row.immediate);
      const later=results.filter(row=>row.maintained);
      const stats=results.map(row=>[
        esc(students.get(row.id)?.name||'سجل سابق'),measure(row.before,row.immediate?.initial),measure(row.after,row.immediate?.current),
        row.immediate?charts.change(row.immediate.change):status[row.immediateState]||
          (row.before?'بانتظار القياس بعد التدخل':'بانتظار القياس القبلي'),
        measure(row.delayed,row.maintained?.current),
        row.maintained?charts.change(row.maintained.change):status[row.delayedState]||
          'بانتظار المتابعة المؤجّلة'
      ]);
      const tableMarkup='<div class="qcp-table">'+table(['الطالب','القياس القبلي','القياس البعدي','التغيّر المرصود',
        'المتابعة المؤجّلة','التغيّر منذ القياس البعدي'],stats,print?'تفاصيل القياسات ونتائج المتابعة':'')+'</div>';
      const links=print?'':names.map((name,index)=>{
        const route=adapter.practice(plan.path,plan.skills[index]);
        return route?'<a class="btn secondary" href="'+esc(route)+'">'+esc(name)+'</a>':'';
      }).join('');
      const groupChange=(title,pair)=>pair?'<p><strong>'+title+'</strong> '+charts.change(pair.change)+
        ' · '+n(pair.participants.length)+' من الطلبة بأداة متكافئة · '+n(pair.questions)+' من الأدلة في القياسين.</p>':'';
      return '<p>'+esc(subject(plan.path))+' · '+esc(names.join('، '))+' · '+(plan.kind==='enrichment'?'إثراء':'معالجة ومراجعة')+'</p>'+
        (print?'<p>'+esc(plan.activity)+'</p>':'')+
        (plan.evidence?'<p><strong>الأدلة التي سجلها المعلم</strong> '+esc(plan.evidence)+'</p>':'')+
        '<p>القياس القبلي '+date(Date.parse(plan.baseline+'T12:00:00+03:00'))+
        ' · اكتمال التدخّل '+date(Date.parse(plan.completion+'T12:00:00+03:00'))+
        ' · موعد المتابعة '+date(Date.parse(plan.follow+'T12:00:00+03:00'))+'</p>'+
        '<p>قياسان متكافئان لدى '+n(comparable.length)+' من '+n(results.length)+' من الطلبة المشاركين.'+
        (later.length?' متابعة مؤجّلة قابلة للمقارنة لدى '+n(later.length)+' منهم.':'')+'</p>'+
        groupChange('التغيّر المرصود بعد التدخّل',analysis.immediate)+groupChange('التغيّر في المتابعة المؤجّلة',analysis.delayed)+
        (plan.next?'<p><strong>الخطوة التالية</strong> '+esc(plan.next)+'</p>':'')+
        '<p>التغيّر المرصود يصف الأداء على أدوات متكافئة. يحتاج تفسير الأثر السببي إلى تصميم تقويمي مناسب.</p>'+
        (print?tableMarkup:'<div class="qb-toolbar">'+links+
          '<a class="btn secondary" href="'+esc(adapter.interventionAssessment(plan.path,plan.skills))+'">إعداد قياس للمهارات المحددة</a></div>'+
          details('تفاصيل القياسات ونتائج المتابعة',tableMarkup)+
          '<div class="qb-toolbar">'+btn('plan-edit','تعديل الخطة',dataId(plan.id))+
          btn('plan-pdf','تنزيل تقرير التدخّل PDF',dataId(plan.id))+btn('plan-print','طباعة تقرير التدخّل',dataId(plan.id))+'</div>');
    }
    function interventions(rows,view){
      const scope=view.intervention?.path||filters.path||view.primary?.path||rows.findLast(({attempt})=>attempt.path)?.attempt.path;
      const measures=rows.filter(({attempt})=>['خط أساس','بعد التدخل','متابعة'].includes(attempt.phase));
      const records=measures.slice().sort((a,b)=>(b.attempt.date||0)-(a.attempt.date||0)).map(({attempt,student})=>[
        esc(students.get(student)?.name),esc(attempt.title||types[attempt.kind]),esc(attempt.phase),date(attempt.date),charts.fmt(model.score(attempt))]);
      const plans=getPlans();
      const chosen=plans.find(plan=>plan.id===editingPlan);
      return '<h3>التدخلات التعليمية</h3>'+btn('session','افتح التقويم الصفي')+
        (students.size?planForm(chosen):'<p>أضف قائمة الطلبة لتخطيط تدخل ومتابعته.</p>')+
        plans.map(plan=>details(esc(plan.activity),planContent(plan,rowsFor('')),plan.id===editingPlan)).join('')+
        (followUp(view,true)||'<p>تظهر متابعة الأداء بعد حفظ قياس قبلي وقياس لاحق يمكن مقارنتهما.</p>')+
        (scope&&view.scored?details('أولويات التدخل والأدلة',charts.support(view,scope,adapter.practice,{roster:students})): '')+
        (records.length?details('سجل المتابعة وإعادة التقويم',table(['الطالب','النشاط','نوع القياس','التاريخ','الأداء'],records)):'')+
        '<p><a href="./docs/qabas-v7-field-kit.html">نماذج التطبيق الميداني للطباعة</a></p>';
    }
    function dashboard(rows,view,aggregate,print=false,detailed=false){
      const path=filters.path||view.primary?.path||rows.findLast(entry=>entry.attempt.path)?.attempt.path;
      const comparison=charts.summary(view,subject,print);
      const time=charts.timeline(view,print,subject);
      const cognition=path?'<section class="learning-box qcp-domain"><h3>المجالات المعرفية · '+esc(subject(path))+
        '</h3>'+charts.domains(view,path,'cognition',print)+'</section>':'';
      const support=path?charts.support(view,path,adapter.practice,{print}):'';
      const scope=path?charts.domains(view,path,'content',print):'';
      const skill=path?charts.skills(view,path,print):'';
      const intervention=(!aggregate||print)?followUp(view,!print||detailed):'';
      function classDirections(){
        if(print||!view.scored)return '';
        return '<section class="learning-box"><h3>اتجاه تقدّم الطلبة</h3>'+charts.directionChart(view,students)+'</section>';
      }
      const brief='<h3>التقدّم التعليمي العام</h3>'+comparison+time+
        (print?cognition:'')+(aggregate?classDirections():'')+intervention+
        (path?'<section class="learning-box"><h3>أولوية الدعم</h3>'+support+'</section>':'')+
        '<p class="qcp-limit">'+charts.disclaimer+'</p>';
      if(print)return brief+(detailed?'<h3>مجالات المحتوى</h3>'+scope+'<h3>المهارات والوحدات والدروس</h3>'+skill+
        '<h3>سجل الأنشطة</h3>'+table(['الطالب','النشاط','التاريخ'],rows.map(entry=>[esc(students.get(entry.student)?.name),
          esc(entry.attempt.title||entry.title),date(entry.attempt.date)])):'');
      const unclassified=aggregate?[...view.students.values()].map(row=>row.unclassified):[view.unclassified];
      const excluded=unclassified.reduce((sum,row)=>sum+row.questions,0);
      const assisted=unclassified.reduce((sum,row)=>sum+row.assisted,0);
      const invalid=unclassified.reduce((sum,row)=>sum+row.unusable,0);
      const supportNames=aggregate?[...view.students].flatMap(([id,profile])=>{
        const evidence=profile.observed.filter(item=>item.path===path);
        if(!evidence.length)return [];
        const {kind}=mastery.suggest(evidence);
        if(kind==='explore')return [];
        return [[btn('student',esc(students.get(id)?.name),'data-student="'+esc(id)+'"'),
          kind==='extend'?'فرصة إثراء في المهارات المقاسة':'قد يستفيد من مراجعة موجّهة']];
      }):[];
      return brief+(cognition?details('المجالات المعرفية ومجالات المحتوى',cognition+scope)+details('المهارات والوحدات والدروس',skill):'')+
        (aggregate&&supportNames.length?details('طلبة قد يستفيدون من متابعة إضافية',table(['الطالب','مقترح المتابعة'],supportNames)):'')+
        details('سجل الأنشطة والتقارير',log(rows)+(excluded||assisted||invalid?
          '<p>'+[excluded&&n(excluded)+' بندًا بلا تصنيف موثوق',assisted&&n(assisted)+' بندًا أُجيب عنه بمساعدة',
            invalid&&n(invalid)+' بندًا تعذّر التحقق من نتيجته'].filter(Boolean).join(' · ')+'</p>':''))+
        '<div class="qb-toolbar"><label>صيغة التقرير <select data-cr-format><option value="brief">مختصر</option>'+
        '<option value="full">مفصّل</option></select></label>'+btn('print','طباعة التقرير')+btn('pdf','تنزيل PDF')+'</div>';
    }
    function metrics(){
      const waiting=new Set(state.entries.filter(store.pending).map(row=>row.fileKey)).size;
      const notice=shell.querySelector('[data-cr-pending]');
      notice.textContent=waiting?n(waiting)+' تحتاج إلى مراجعة':'';
      notice.hidden=!waiting||panel==='import';
    }
    function studentList(){
      if(!students.size)return '<p>أضف الطلبة من إدارة الصف لتظهر ملفاتهم هنا.</p>';
      const order={up:0,steady:1,down:2,insufficient:3,none:4};
      let items=[...students].filter(([,student])=>transfer.canonical(student.name).includes(transfer.canonical(listQuery)));
      items.sort(([a,s],[b,t])=>{
        const x=classAnalysis?.students.get(a),y=classAnalysis?.students.get(b);
        const alpha=s.name.localeCompare(t.name,'ar');
        if(listSort==='latest')return (y?.latest?.date||0)-(x?.latest?.date||0)||alpha;
        if(listSort==='number')return (y?.entries.length||0)-(x?.entries.length||0)||alpha;
        if(listSort==='direction')return order[x?.direction||'none']-order[y?.direction||'none']||alpha;
        return alpha;
      });
      return items.length?'<ul class="qcr-log qcp-students">'+items.map(([id,student])=>{
        const profile=classAnalysis?.students.get(id),direction=profile?.direction||'none';
        const latest=profile?.latest;
        const activities=new Set(profile?.entries.map(row=>row.attempt.activity||row.attempt.id)).size;
        return '<li><button class="qcp-student" type="button" data-cr="student" data-student="'+esc(id)+'"><strong>'+
          esc(student.name)+'</strong><span>'+n(activities)+' نشاطًا · '+(latest?esc(latest.title||types[latest.kind])+' · '+date(latest.date):'لا يوجد نشاط')+
          '</span>'+charts.direction(direction)+(profile?.primary?'<span>'+charts.change(profile.primary.change)+'</span>':'')+'</button></li>';
      }).join('')+'</ul>':'<p>لا يوجد طالب مطابق للبحث.</p>';
    }
    function show(){
      if(!available())return;
      metrics();
      for(const card of shell.querySelectorAll('[data-panel]'))card.setAttribute('aria-pressed',String(card.dataset.panel===panel));
      if(panel==='import')target.innerHTML=showImport();
      if(panel==='students'){
        const name=students.get(studentId)?.name;
        if(!name){
          target.innerHTML='<h3>ملفات الطلبة</h3>'+btn('roster','إدارة قائمة الطلبة')+
            '<div class="qb-toolbar"><label>ابحث عن طالب <input type="search" data-qcp-search maxlength="80" value="'+
            esc(listQuery)+'"></label><label>ترتيب الطلبة <select data-qcp-sort>'+select([['name','الاسم'],['direction','اتجاه الأداء'],
            ['latest','آخر نشاط'],['number','عدد التقارير']],listSort)+'</select></label></div><div data-qcp-students>'+studentList()+'</div>';
        }else{
          const rows=rowsFor(studentId);
          currentRows=filtered(rows);
          target.innerHTML='<h3>'+esc(name)+'</h3>'+btn('students-back','العودة إلى ملفات الطلبة')+
            details('تصفية القياسات',controls(rows))+dashboard(currentRows,analyze(currentRows,false),false);
        }
      }
      if(panel==='class'){
        const rows=rowsFor('');
        currentRows=filtered(rows);
        target.innerHTML='<h3>رحلة تقدّم الصف</h3>'+details('تصفية القياسات',controls(rows))+
          dashboard(currentRows,classAnalysis&&currentRows.length===rows.length?classAnalysis:analyze(currentRows,true),true);
      }
      if(panel==='interventions'){
        const rows=rowsFor('');
        currentRows=filtered(rows);
        target.innerHTML=interventions(currentRows,analyze(currentRows,true))+details('تصفية القياسات',controls(rows));
      }
      const field=shell.querySelector('[data-cr-section] input');
      const grade=QabasPdfName.gradeLabel(state.section)||QabasPdfName.gradeLabel(group.name);
      if (grade) field.placeholder=grade+'/٢';
      field.value=QabasPdfName.studentSection(state.section);
    }
    function update(next){
      state=next;
      classAnalysis=analyze(rowsFor(''),true);
      show();
    }
    async function refresh(){update(await store.get(group.id));}
    async function rematch(showSummary=false){
      const {state:updated,counts}=await store.rematch(group);
      if(showSummary||counts.matched||counts.duplicate)matchSummary=counts;
      update(updated);
      return counts;
    }
    async function importFiles(files){
      if(busy||!available()||!files.length||activeImports.has(group.id))return;
      busy=true;
      activeImports.add(group.id);
      const batch=store.unique(), result={added:0,duplicate:0,review:0,failed:0,messages:[]};
      panel='import';show();
      try{
        if(files.length===1 && await isClassBackup(files[0])){
          if(available()){
            notice('هذا الملف نسخة احتياطية للصفوف.');
            confirmClassRestore(files[0]);
          }
          return;
        }
        for(const [i,file] of files.entries()){
          if(!adapter.currentGroup())break;
          notice(`معالجة الملف ${n(i+1)} من ${n(files.length)}`);
          await new Promise(resolve=>setTimeout(resolve,0));
          try{
            if(files.length>1 && await isClassBackup(file))throw Error('class-backup');
            const data=await transfer.read(file);
            const current=adapter.currentGroup();
            if(!current)break;
            const counts=await store.add(current,file,data,batch);
            for(const key of ['added','duplicate','review'])result[key]+=counts[key];
          }catch(error){
            result.failed++;
            result.messages.push(file.name+' · '+((error.message==='class-backup'?'اختر نسخة الصفوف وحدها لاستعادتها.':failures[error.name]||failures[error.message])||'الملف غير صالح، أو لا يمكن قراءة بياناته.'));
          }
        }
        summary=result;
        if(!available()){
          const mounted=document.getElementById('qbClassReports');
          if(mounted?.dataset.classId===group.id)mounted.dispatchEvent(new CustomEvent('qabas-import-finished',{detail:result}));
          return;
        }
        await refresh();
        const message=result.review?(!students.size?noRoster:'قُرئت التقارير. راجع الهويات المعلّقة أو أعد المطابقة.'):
          result.added?'اكتمل استيراد التقارير.':
          result.duplicate?'المحاولات المرفوعة موجودة بالفعل.':'تعذّرت قراءة الملفات المختارة.';
        notice(message);
        const toRoster=result.review&&!students.size;
        const label=toRoster?'إضافة قائمة الطلبة':result.review?'مراجعة التقارير المعلّقة':
          result.added?'عرض تقدّم الصف':'عرض التفاصيل';
        if(available())QabasActionDialog.open({title:'ملخّص الاستيراد',body:htmlNode('<p>'+message+'</p>'+summaryTiles(result)),
          safe:'إغلاق',accept:label,onClose(accepted){
            if(!accepted||!available())return;
            if(toRoster){adapter.openRoster();return;}
            if(result.added&&!result.review){panel='class';studentId='';filters={};selected.clear();show();return;}
            target.querySelector('details')?.setAttribute('open','');
          }});
      }finally{busy=false;activeImports.delete(group.id);}
    }
    async function isClassBackup(file){
      if(!/\.json$/i.test(file.name))return false;
      const header=await file.slice(0,512).text();
      return /^\s*\{\s*"format"\s*:\s*"qabas-class-report-backup"/u.test(header);
    }
    function confirmClassRestore(input){
      QabasActionDialog.open({title:'استعادة نسخة احتياطية',
        message:'تُضاف الصفوف الجديدة. تُتجاوز الصفوف الموجودة بالمعرّف نفسه وتبقى بياناتها الحالية محفوظة.',
        safe:'رجوع',accept:'استعادة',icon:'save',async onAccept(_dialog,errorNotice){
          try{
            if(!available())throw Error('teacher');
            const {groups:restored,skipped}=await store.restoreBackup(input,adapter.groups());
            if(restored.length&&(!available()||!adapter.restore(restored))){
              await Promise.allSettled(restored.map(row=>store.removeClass(row.id)));
              throw Error('storage');
            }
            const status=document.getElementById('qbTeachNotice');
            if(status)QabasActionDialog.notify(status,
              'الصفوف المستعادة: '+n(restored.length)+' · الصفوف الموجودة التي جرى تجاوزها: '+n(skipped),'positive');
          }catch(error){
            const reasons={
              'backup-class-limit':'تتجاوز الاستعادة الحد الأقصى وهو ٣٠ صفًا.',
              'backup-size':'حجم النسخة أكبر من الحد المسموح.',
              'backup-format':'صيغة الملف أو إصدار النسخة غير مدعوم.',
              'backup-validation':'بيانات أحد الصفوف غير متوافقة مع صيغة الاستعادة.',
              'backup-student':'توجد بيانات طالب غير متوافقة في النسخة.',
              'backup-session':'بيانات جلسة تقويم مفتوحة غير متوافقة.',
              'backup-archive':'بيانات جلسة تقويم مؤرشفة غير متوافقة.',
              'backup-file':'أحد التقارير المرفقة بالنسخة مفقود أو غير صالح.',
              'backup-integrity':'تعذّر التحقق من سلامة أحد التقارير المرفقة.',
              'backup-entry':'أحد سجلات التقارير غير متوافق مع النسخة.',
              'teacher':'أعد فتح الاستعادة من مسار المعلم.',
              'storage':'تعذّر حفظ قائمة الصفوف في المتصفح.',
              ConstraintError:'يوجد سجل صف في تخزين المتصفح يتعارض مع النسخة.',
              QuotaExceededError:'المساحة المتاحة في المتصفح لا تكفي لاستعادة النسخة.',
              SyntaxError:'تعذّرت قراءة محتوى ملف النسخة الاحتياطية.'
            };
            errorNotice.hidden=false;
            QabasActionDialog.notify(errorNotice,reasons[error?.message]||reasons[error?.name]||
              'تعذّرت الكتابة في تخزين تقارير الصفوف في المتصفح.','danger');
            return false;
          }
        }});
    }
    function htmlNode(html){
      const node=document.createElement('section');
      node.innerHTML=html;
      return node;
    }
    function confirm(title,message,label,action){
      QabasActionDialog.open({title,message,safe:'رجوع',accept:label,tone:'danger',icon:'delete',onAccept:action});
    }
    async function assign(entry,to,replace=false,fromDialog=false){
      if(!students.has(to)){notice('اختر الطالب أولًا.');return false;}
      try{
        const result=await store.assign(group.id,entry.id,to,replace,group);
        await rematch();notice(result==='duplicate'?'المحاولة محفوظة بالفعل في ملف الطالب.':'حُفظ ارتباط التقرير.');
      }catch(error){
        if(error.message!=='correction'||fromDialog)throw error;
        confirm('استبدال نسخة المحاولة','تختلف هذه النسخة عن التقرير المحفوظ للمحاولة نفسها.',
          'اعتماد النسخة المصحّحة',()=>assign(entry,to,true));
      }
    }
    function preview(entry){
      const a=entry.attempt;
      const rows=a?[
        ['اسم الطالب',a.student.name],['الصف والشعبة',a.student.section],['المعرّف',a.student.id],
        ['المسار',a.path&&subject(a.path)],['النوع',types[a.kind]],['العنوان',a.title],
        ['الفصل',a.term&&n(a.term)],['التاريخ',a.date&&date(a.date)],['المدة بالدقائق',a.durationMs!=null?n(a.durationMs/60000):''],
        ['مُعرّف التقرير',entry.reportId],['مُعرّف المحاولة',a.id],['النسبة',a.percent===null?'':pct(Math.round(a.percent))],
        ['النتيجة',a.possible&&a.points!==null?n(a.points)+' من '+n(a.possible):''],
        ['عدد الأسئلة',a.total==null?'':n(a.total)],['الصحيحة',a.correct==null?'':n(a.correct)],
        ['الخاطئة',a.wrong==null?'':n(a.wrong)],['المتروكة',a.empty==null?'':n(a.empty)],
      ]:[];
      const body=htmlNode(`<p>${entry.provenance==='confirmed'?'بيانات منظّمة في التقرير.':'بيانات مستخرجة من نص التقرير السابق.'}</p>
        ${table(['الحقل','البيانات'],rows.map(([k,v])=>[k,esc(v||'غير متاح')]))}
        ${a?.items.length?details('تفاصيل الأسئلة',table(['المعرّف','المهارة الموثّقة','الإجابة','الدرجة'],a.items.map(item=>{
          const known=item.id&&a.path&&lookup(a.path,item.id,a.activity,item.promptKey);
          return [esc(item.id),esc(known?.skill||'تعذّرت المطابقة'),esc(Array.isArray(item.answer)?item.answer.join('، '):item.answer),
            item.possible&&item.points!==null?n(item.points)+' من '+n(item.possible):'غير متاحة'];
        }))):''}`);
      QabasActionDialog.open({title:entry.title,body,safe:'إغلاق',accept:'تنزيل الأصل',onAccept:()=>original(entry)});
    }
    async function original(entry){
      const result=await store.file(entry.fileKey);
      if(!result)throw Error('storage');
      download(result.blob,result.name||'qabas-report.pdf');
    }
    async function view(entry){
      const original=await store.file(entry.fileKey);
      if(!original)throw Error('storage');
      if(original.blob.type!=='application/pdf'){preview(entry);return;}
      const task=await transfer.openPdf(new Uint8Array(await original.blob.arrayBuffer()));
      try{
        const pdf=await task.promise;
        const body=htmlNode('<div class="qb-toolbar"><button class="btn secondary" data-prev>الصفحة السابقة</button>'+
          '<p data-page role="status"></p><button class="btn secondary" data-next>الصفحة التالية</button></div>'+
          '<canvas class="qcr-original" aria-label="صفحة من التقرير"></canvas>');
        const canvas=body.querySelector('canvas'), prev=body.querySelector('[data-prev]'), next=body.querySelector('[data-next]');
        let index=1;
        async function render(){
          prev.disabled=next.disabled=true;
          const label=body.querySelector('[data-page]');
          label.textContent=n(index)+' من '+n(pdf.numPages);
          try{
            const page=await pdf.getPage(index),viewport=page.getViewport({scale:1.5});
            canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
            await page.render({canvas,viewport,annotationMode:0}).promise;
            page.cleanup();
          }catch{if(body.isConnected)label.textContent='تعذّر عرض الصفحة.';}
          prev.disabled=index<=1;next.disabled=index>=pdf.numPages;
        }
        prev.onclick=()=>{index--;render();};next.onclick=()=>{index++;render();};
        if(!available()||!QabasActionDialog.open({title:entry.title,body,safe:'إغلاق',accept:'تنزيل الأصل',
          onAccept:()=>download(original.blob,original.name||'qabas-report.pdf'),onClose:()=>task.destroy().catch(()=>{})})){
          await task.destroy();return;
        }
        await render();
      }catch(error){await task.destroy();throw error;}
    }
    function exportCurrent(mode){
      const aggregate=panel==='class', detail=target.querySelector('[data-cr-format]')?.value==='full';
      const rows=selected.size?currentRows.filter(row=>selected.has(row.id)):currentRows;
      const student=aggregate?null:students.get(studentId);
      const title=aggregate?'تقرير تقدّم الصف':'تقرير تقدّم الطالب';

      const view=analyze(rows,aggregate);
      const dates=rows.map(entry=>entry.attempt.date).filter(Boolean);
      const period=dates.length?date(Math.min(...dates))+' إلى '+date(Math.max(...dates)):'الفترة غير متاحة';
      const source=htmlNode('<p>'+esc(student?.name||group.name)+' · '+n(rows.length)+' محاولة · '+period+'</p>'+
        dashboard(rows,view,aggregate,true,detail));
      exportDocument(mode,source,{title,timss:false,identity:false,remember:false,subject:group.name,
        filename:{type:title,student:student?{name:student.name,section:state.section||group.name}:undefined,scope:group.name,dated:true},
        reportData:{attempts:rows.map(entry=>{
          const pupil=students.get(entry.student),original=entry.attempt.student;
          return {...entry.attempt,student:{id:pupil?.reportId||original.id||pupil?.id,name:pupil?.name,
            idScope:pupil?.reportId?'external':original.id?original.idScope:'local',section:original.section||state.section}};
        })}});
    }
    shell.addEventListener('click',async event=>{
      const point=event.target.closest('[data-qcp-point]');
      if(point&&available()){
        charts.activatePoint(point.closest('[data-qcp-chart]'),Number(point.dataset.qcpPoint));
        return;
      }
      const button=event.target.closest('button[data-cr]');
      if(!button||!available())return;
      const action=button.dataset.cr;
      const entry=state.entries.find(row=>row.id===button.dataset.entry);
      try{
        if(action==='panel'){panel=button.dataset.panel;studentId='';filters={};selected.clear();show();return;}
        if(action==='student'||action==='students-back'){
          panel='students';studentId=button.dataset.student||'';filters={};selected.clear();show();
          const title=target.querySelector('h3');title.tabIndex=-1;title.focus();return;
        }
        if(action==='reset'){filters={};selected.clear();show();return;}
        if(action==='choose'){target.querySelector('[data-cr-files]').click();return;}
        if(action==='choose-restore'){shell.querySelector('[data-cr-restore]').click();return;}
        if(action==='roster'){adapter.openRoster();return;}
        if(action==='session'){adapter.openSession();return;}
        if(action==='plan-cancel'||action==='plan-edit'){
          editingPlan=action==='plan-edit'?button.dataset.entry:'';
          show();target.querySelector('[data-cr-plan] select')?.focus();return;
        }
        if(action==='plan-pdf'||action==='plan-print'){
          const plan=getPlans().find(row=>row.id===button.dataset.entry);
          if(plan){
            const title='تقرير متابعة التدخّل التعليمي';
            exportDocument(action==='plan-pdf'?'download':'print',htmlNode(planContent(plan,rowsFor(''),true)),
              {title,filename:{type:title,scope:group.name},identity:false,remember:false,timss:false});
          }
          return;
        }
        if(action==='settings'){
          const settings=shell.querySelector('[data-cr-settings]');
          settings.open=true;settings.querySelector('[name=section]').focus();return;
        }
        if(busy){
          if(action==='backup')notice('انتظر اكتمال الإجراء الجاري، ثم أعد طلب النسخة الاحتياطية.');
          return;
        }
        if(action==='rematch'){
          busy=true;
          try{await rematch(true);notice('اكتملت إعادة المطابقة.');}finally{busy=false;}
          return;
        }
        if(action==='backup'){
          busy=true;
          button.disabled=true;
          releaseBackup();
          try{
            notice('جارٍ تجهيز النسخة الاحتياطية.');
            const backup=await store.exportBackup(adapter.groups());
            if(available()){
              backupUrl=URL.createObjectURL(backup);
              backupLink.href=backupUrl;
              backupLink.hidden=false;
              backupTimer=setTimeout(releaseBackup,120000);
              notice('النسخة الاحتياطية جاهزة للتنزيل.');
              if(navigator.userActivation?.isActive===false)backupLink.focus();
              else backupLink.click();
            }
          }catch(error){
            const reasons={'backup-file':'تعذّر العثور على أحد ملفات التقارير اللازمة للنسخة الاحتياطية.',
              'backup-size':'حجم التقارير يتجاوز الحد المتاح للنسخة الاحتياطية.'};
            notice(reasons[error.message]||'تعذّر تجهيز النسخة الاحتياطية. حاول مرة أخرى.');
          }finally{busy=false;button.disabled=false;}
          return;
        }
        if(action==='undo'&&activeImports.has(group.id)){notice('انتظر اكتمال الدفعة قبل التراجع عنها.');return;}
        if(action==='undo'){confirm('التراجع عن الاستيراد','تُزال التقارير التي أضافتها الدفعة الأخيرة، ثم تُحدّث المؤشرات.',
          'التراجع',async()=>{await store.undo(group.id);summary=matchSummary=null;await refresh();});return;}
        if(action==='print'||action==='pdf'){exportCurrent(action==='pdf'?'download':'print');return;}
        if(!entry)return;
        if(action==='remove'){confirm('حذف التقرير','يُحذف التقرير من سجل الاستيراد وتُحدّث المؤشرات.',
          'حذف التقرير',async()=>{await store.remove(group.id,entry.id);await refresh();});return;}
        if(action==='assign'){await assign(entry,button.closest('li').querySelector('select').value);return;}
        if(action==='assign-group'){
          const to=button.closest('.qcr-review-group').querySelector('select').value;
          if(!students.has(to)){notice('اختر الطالب أولًا.');return;}
          QabasActionDialog.open({title:'تأكيد هوية الطالب',message:'تحقّق من أن جميع التقارير في المجموعة تخص '+students.get(to).name+' في هذا الصف.',
            safe:'رجوع',accept:'اعتماد المجموعة',async onAccept(){
              const results=await store.assignGroup(group,entry.id,to);
              await rematch();
              notice('حُفظ ارتباط '+n(results.filter(result=>result==='assigned').length)+' من التقارير بالمجموعة.');
            }});
          return;
        }
        if(action==='reassign'){
          const field=htmlNode(`<label>اختر الطالب <select>${select([['','اختر الطالب'],...students.entries()].map(([id,row])=>
            [id,typeof row==='string'?row:row.name]),entry.student)}</select></label>`);
          let replaceWith='';
          QabasActionDialog.open({title:'تصحيح الارتباط',body:field,safe:'رجوع',accept:'حفظ',async onAccept(){
            const to=field.querySelector('select').value;
            try{return await assign(entry,to,false,true);}
            catch(error){if(error.message!=='correction')throw error;replaceWith=to;}
          },onClose(accepted){
            if(accepted&&replaceWith)confirm('استبدال نسخة المحاولة','تختلف هذه النسخة عن المحاولة المحفوظة لهذا الطالب.',
              'اعتماد النسخة المصحّحة',()=>assign(entry,replaceWith,true));
          }});
          return;
        }
        if(action==='preview'){preview(entry);return;}
        if(action==='view'){await view(entry);return;}
        if(action==='original')await original(entry);
      }catch(error){notice(failures[error.name]||'تعذّر تنفيذ الإجراء على هذا الجهاز.');}
    });
    shell.addEventListener('submit',async event=>{
      event.preventDefault();
      if(!available())return;
      if(event.target.matches('[data-cr-plan]')){
        const data=new FormData(event.target);
        const plan=model.plan({...Object.fromEntries(data),id:editingPlan||store.unique(),
          students:data.getAll('students'),skills:data.getAll('skills')});
        if(!plan||!plan.students.every(id=>students.has(id))||
          !plan.skills.every(key=>adapter.skills(plan.path).some(([id])=>id===key))){
          notice('اختر الطلبة والمهارات، وتحقّق من ترتيب تواريخ القياس والتدخّل والمتابعة.');return;
        }
        if(!adapter.savePlan(plan)){notice('تعذّر حفظ خطة التدخّل.');return;}
        editingPlan='';show();notice('حُفظت خطة التدخّل.');
        return;
      }
      if(event.target.matches('[data-cr-filters]')){
        filters=Object.fromEntries(new FormData(event.target));
        selected.clear();show();return;
      }
      if(event.target.matches('[data-cr-section]')){
        try{
          const field=event.target.elements.section;
          if (!QabasPdfName.validateStudentField(field)) return;
          const result=await store.section(group,field.value);
          if(result.counts.matched||result.counts.duplicate)matchSummary=result.counts;
          update(result.state);notice('حُفظت بيانات الصف والشعبة.');
        }
        catch{notice('تعذّر حفظ بيانات الصف.');}
      }
    });
    shell.addEventListener('change',event=>{
      const field=event.target;
      if(field.matches('[data-cr-plan] [name=path]')){
        field.form.elements.skills.innerHTML=choicesFor(field.value);
      }
      if(field.matches('[data-qcp-sort]')){
        listSort=field.value;
        target.querySelector('[data-qcp-students]').innerHTML=studentList();
      }
      if(field.matches('[data-cr-files]'))importFiles([...field.files]).catch(()=>notice('تعذّر إكمال الاستيراد.'));
      if(field.matches('[data-cr-select]'))field.checked?selected.add(field.value):selected.delete(field.value);
      if(field.matches('[data-cr-restore]')&&field.files[0]&&!busy){
        const input=field.files[0];field.value='';
        confirmClassRestore(input);
      }
    });
    shell.addEventListener('input',event=>{
      if(!event.target.matches('[data-qcp-search]'))return;
      listQuery=event.target.value;
      target.querySelector('[data-qcp-students]').innerHTML=studentList();
    });
    shell.addEventListener('keydown',event=>{
      if(!['Enter',' '].includes(event.key)||!event.target.matches('[data-qcp-point]'))return;
      event.preventDefault();
      charts.activatePoint(event.target.closest('[data-qcp-chart]'),Number(event.target.dataset.qcpPoint));
    });
    shell.addEventListener('dragover',event=>{if(event.target.closest('[data-cr-drop]'))event.preventDefault();});
    shell.addEventListener('drop',event=>{
      if(!event.target.closest('[data-cr-drop]'))return;
      event.preventDefault();
      importFiles([...event.dataTransfer.files]).catch(()=>notice('تعذّر إكمال الاستيراد.'));
    });
    shell.addEventListener('qabas-import-finished',event=>{
      summary=event.detail;
      rematch().catch(()=>notice('تعذّر تحديث ملخّص الاستيراد.'));
    });
    rematch().catch(()=>notice('التخزين المحلي للتقارير غير متاح في هذا المتصفح.'));
  }
  globalThis.QabasClassReportUI=Object.freeze({mount});
})();
