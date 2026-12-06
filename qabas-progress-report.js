
/* One report source for the student journey and the family activity log. */
(() => {
  const title='رحلة تقدمي';
  const amounts=new Intl.NumberFormat('ar-BH-u-nu-arab',{maximumFractionDigits:2});
  const count=value=>amounts.format(value);
  const number=value=>'<bdi class="qreport-number" dir="ltr">'+QabasPrint.escape(value)+'</bdi>';
  const esc=value=>QabasPrint.escape(value);
  const localized=value=>QabasStudyName.html(value,esc);
  const duration=row=>row.durationMs??(row.type==='game'?QabasPrint.elapsed(row.started,row.date):null);
  const elapsed=row=>Number.isFinite(duration(row))&&duration(row)>=0?number(QabasPrint.duration(duration(row))):'غير محفوظ';
  const date=row=>Number.isFinite(row.date)?esc(QabasPrint.date(row.date)):'غير محفوظ';
  const academicNote='تعرض المؤشرات إجابات قَبَس المسجّلة محليًا. مستويات الأداء الدولية في TIMSS 2027 تتطلب معايرة مستقلة.';
  const noEvidence='لا توجد إجابات مقوّمة مسجّلة';
  const scores=row=>row.rate===null?noEvidence:count(row.points)+' من '+count(row.possible)+' نقطة';
  const rating=row=>row.rate===null?{html:noEvidence,appearance:'empty'}:number(QabasPrint.percent(row.rate));
  const result=row=>row.labCheck||(
    Number.isFinite(row.score)&&Number.isFinite(row.total)&&row.total>0?
      count(row.score)+' من '+count(row.total):'لم تُسجّل نتيجة');

  function models(data,paths,adapter) {
    return paths.map(path=>[path,QabasFamily.build(data,path,adapter)]);
  }
  const chronological=rows=>rows.slice().sort((a,b)=>(b.date??-1)-(a.date??-1));
  function labCard(row,family=false) {
    const action=row.labReport?'<a class="btn secondary" href="'+esc(row.labReport)+'">'+
      QabasIcons.html('report')+'<span>عرض تقرير التجربة</span></a>':'';
    return '<article class="card qprogress-lab-card'+(family?' family-log-row':'')+'"><div class="qprogress-lab-title">'+
      '<span class="qprogress-lab-icon" data-progress-lab-icon="'+esc(row.labId||'')+'">'+QabasIcons.tile('lab')+'</span>'+
      '<h4>'+localized(row.shortTitle||row.title)+'</h4></div>'+
      '<dl class="qprogress-lab-facts"><div><dt>تاريخ الإنجاز</dt><dd>'+date(row)+'</dd></div>'+
      '<div><dt>الزمن</dt><dd>'+elapsed(row)+'</dd></div>'+
      '<div class="qprogress-lab-result"><dt>النتيجة</dt><dd>'+esc(result(row))+'</dd></div></dl>'+
      (action?'<div class="qprogress-lab-action">'+action+'</div>':'')+'</article>';
  }

  let artwork;
  function mountLabIcons(root=document) {
    const targets=[...root.querySelectorAll('[data-progress-lab-icon]:not([data-progress-lab-ready])')];
    if(!targets.length) return;
    artwork??=Promise.all([import('./labs/lab-identity.mjs'),import('./labs/card-icons.mjs')]).catch(()=>null);
    void artwork.then(modules=>{
      if(!modules) return;
      const [{labTile},{experimentIcon}]=modules;
      for (const target of targets) {
        if (!target.isConnected || target.hasAttribute('data-progress-lab-ready')) continue;
        target.dataset.progressLabReady='';
        const id=target.dataset.progressLabIcon;
        const lab=globalThis.QabasLabIdentity?.[id];
        if (!lab) continue;
        const tile=labTile(id,id);
        target.innerHTML=tile.includes('data-lab-symbol="steps"')?QabasIcons.tile(experimentIcon({...lab,id})||'lab'):tile;
      }
    });
  }

  function labSection(rows) {
    if(!rows.length) return '';
    const sorted=chronological(rows), limit=4;
    return '<section class="learning-box qprogress-labs" aria-labelledby="qprogress-lab-title">'+
      '<h3 id="qprogress-lab-title">إنجازات المختبرات</h3><div class="qprogress-lab-grid qabas-balanced-cards">'+
      sorted.slice(0,limit).map(labCard).join('')+'</div>'+
      (sorted.length>limit?'<details class="qprogress-lab-more"><summary>عرض الإنجازات السابقة</summary>'+
        '<div class="qprogress-lab-grid qabas-balanced-cards">'+sorted.slice(limit).map(labCard).join('')+'</div></details>':'')+'</section>';
  }

  function activityTable(heading,rows) {
    return rows.length?QabasPrint.table(heading,['النشاط','تاريخ الإنجاز','الزمن','النتيجة'],
      rows.map(row=>[localized(row.shortTitle||row.title),date(row),elapsed(row),esc(result(row))]),'qprogress-report-table'):'';
  }

  function domainCards({cognition}) {
    return '<h3 class="qprint-section">الأداء في المجالات المعرفية</h3>'+QabasPrint.metrics(cognition.map(row=>({
      label:row.label,value:row.rate===null?'—':QabasPrint.percent(row.rate),note:row.rate===null?noEvidence:
        scores(row)+' · '+count(row.count)+' إجابة مقوّمة',ltr:row.rate!==null,tone:QabasPrint.performance(row.rate)
    })),'domains');
  }

  function performance(model) {
    const {content,unclassified}=model.performance;
    const practiced=content.filter(row=>row.observed);
    return domainCards(model.performance)+
      (unclassified.observed?'<p>إجابات بلا تصنيف معرفي موثّق: '+count(unclassified.count)+'.</p>':'')+
      (practiced.length?QabasPrint.table('مجالات المحتوى التي تدرّبت عليها',['المجال','الأداء','النقاط','الإجابات المقوّمة'],
        practiced.map(row=>[esc(row.label),rating(row),esc(scores(row)),count(row.count)]),'qprogress-report-table',[null,'info',null,null]):
        '<h3 class="qprint-section">مجالات المحتوى التي تدرّبت عليها</h3><p>'+noEvidence+' في مجالات المحتوى.</p>');
  }

  function section(path,model,adapter,full) {
    const labs=model.activities.filter(row=>row.type==='lab');
    const other=model.activities.filter(row=>row.type!=='lab');
    const observed=model.all.some(row=>row.evidence.length);
    const trend=model.trend;
    const movement=trend?
      number(QabasPrint.percent(trend.initial))+' ثم '+number(QabasPrint.percent(trend.current))+
        ' · '+(trend.change<0?'انخفاض':trend.change>0?'تحسّن':'لا تغيّر')+
        ' بمقدار '+count(Math.abs(trend.change))+' نقطة مئوية.':
      'تظهر مقارنة التقدّم عند توفر قياسين مستقلين قابلين للمقارنة.';
    return '<section class="qprogress-report-subject"><h2 class="qprint-section">'+localized(adapter.label(path))+'</h2>'+
      performance(model)+'<h3 class="qprint-section">التقدّم عبر المحاولات</h3><p>'+movement+'</p>'+
      activityTable('إنجازات المختبرات',full?labs:labs.slice(0,6))+
      activityTable(full?'الأنشطة التعليمية':'أحدث الأنشطة التعليمية',full?other:other.slice(0,4))+
      (model.gameSummary.length?QabasPrint.table('تقدّم الألعاب التعليمية',['اللعبة','المراحل المكتملة','أفضل دقّة مسجّلة'],
        model.gameSummary.map(row=>[localized(row.title),count(row.stages),row.best===null?'—':number(QabasPrint.percent(row.best))]),
        'qprogress-report-table'):'')+
      (full?detailSkills(model):'')+
      (observed?QabasDiagnostics.nextActivity(path,model.all,false,true):
        '<h3 class="qprint-section">الخطوة القادمة</h3><p>أكمل نشاطًا في هذه المادة لتظهر توصية تستند إلى إجاباتك.</p>')+'</section>';
  }

  function detailSkills(model) {
    const skills=model.all.filter(row=>row.evidence.length).map(row=>{
      const measured=QabasMastery.describe(row.evidence,{history:true});
      return [localized(row.label),rating(measured),esc(scores(measured)),count(measured.correct),count(measured.partial)];
    });
    return skills.length?QabasPrint.table('توزيع الإجابات حسب المهارة',['المهارة','الأداء','النقاط','صحيحة','جزئية'],
      skills,'qprogress-report-table',[null,'info',null,null,null]):'';
  }

  function source(data,paths,adapter,full) {
    const reports=models(data,paths,adapter);
    const active=reports.filter(([,row])=>row.activities.length||row.gameSummary.length||row.all.some(skill=>skill.evidence.length));
    const countType=type=>active.reduce((total,[,row])=>total+row.activities.filter(item=>item.type===type).length,0);
    const countOther=active.reduce((total,[,row])=>total+row.activities.filter(item=>item.type!=='lab').length,0);
    const sheet=document.createElement('article');
    sheet.className='qprogress-report';
    sheet.innerHTML='<section><h2 class="qprint-section">ملخص الأداء والتقدّم</h2>'+
      QabasPrint.metrics([{label:'المسارات ذات النشاط',value:count(active.length),icon:'scope'},
        {label:'إنجازات المختبرات',value:count(countType('lab')),icon:'score'},
        {label:'الأنشطة التعليمية الأخرى',value:count(countOther),icon:'score'}],'domains')+
      '<p>'+localized(academicNote)+'</p></section>'+
      (active.length?active.map(([path,model])=>section(path,model,adapter,full)).join(''):
        '<h3 class="qprint-section">الأداء في المجالات المعرفية</h3>'+
        QabasPrint.metrics(QabasMastery.levels.map(label=>({label,value:'—',note:noEvidence,tone:'empty'})),'domains')+
        '<p>تظهر مجالات المحتوى والأنشطة والتوصيات عند اكتمال أول نشاط تعليمي.</p>');
    return sheet;
  }

  globalThis.QabasProgressReport=Object.freeze({title,source,domainCards,labCard,labSection,mountLabIcons});
})();
