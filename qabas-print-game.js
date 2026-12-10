/* The game reports use the shared A4 renderer. */
(() => {
  const {escape,digits,status,states}=QabasPrint;
  const title='تقرير أداء لعبة تعليمية';
  const masteryLine=row=>row.name+' · '+digits(row.correct)+' إجابات صحيحة مستقلة من '+digits(row.n)+
    ' · '+digits(row.assisted)+' بمساعدة';
  const metricTones={'الإجابات الصحيحة':'correct','إجابات صحيحة مستقلة':'correct','الإجابات غير الصحيحة':'wrong',
    'إجابات صحيحة بمساعدة':'correct','تلميحات مستخدمة':'info','الجواهر':'info','نقاط المغامرة':'info'};
  const gamePdf=report=>QabasReportPdf.documentPdf(gamePrintContent(report),{
    title,subject:report.game+' | '+(report.subjectContext||'الرياضيات – الصف الرابع')+' | '+QabasStudyName.name,
    reportData:report.reportData&&{...report.reportData,student:{name:report.name,section:report.section}}
  });
  function offerReview(host,path,wrong) {
    if(!wrong)return;
    const link=document.createElement('a');
    link.className='secondary qabas-back';
    link.href='../index.html#qb-mistakes-'+path;
    link.textContent='افتح أخطائي في قَبَس';
    host.append(link);
  }
  function gamePrintContent(report) {
    const section=document.createElement('section');
    section.className='qprint-game-content';
    const identity=[report.name&&'<b>اسم الطالب</b> '+escape(report.name),
      report.section&&'<b>الصف والشعبة</b> '+escape(report.section)].filter(Boolean);
    section.innerHTML=`<div class="qprint-game-meta">
      ${identity.length?'<p>'+identity.join(' | ')+'</p>':''}
      <p><b>المحطات</b> ${escape(report.stages)} | <b>نوع الجولة</b> ${escape(report.mode)} | <b>الحالة</b> ${escape(report.outcome)} | ${QabasQuestionSources.label(report.questionSource)}</p></div>
      ${QabasPrint.metrics(QabasPrint.timing(report.completed,report.durationMs),'timing')}
      <h2 class="qprint-section">ملخص الأداء</h2>
      ${QabasPrint.ring(report.accuracy,undefined,'دقة الإجابات')}
      ${QabasPrint.metrics(report.metrics.map(([value,label])=>({label,value:digits(value),tone:metricTones[label]})))}
      <p>${escape(report.coverage)}</p>
      ${report.playMetrics?.length?`<h2 class="qprint-section">إنجاز اللعب</h2>
      ${QabasPrint.metrics(report.playMetrics.map(([value,label])=>({label,value:digits(value),tone:'info'})))}`:''}
      ${QabasPrint.table('الأداء في المجالات المعرفية · الجولة الأولى',['المجال','الأداء','الإجابات الصحيحة'],
        report.cognition.map(row=>[row.label,row.rate===null?{html:'لم أتدرّب بعد',appearance:'empty'}:QabasPrint.percent(row.rate),
          row.rate===null?'—':digits(row.correct)+' من '+digits(row.count)]),'',[null,'info','correct'])}
      ${report.detailed&&report.masterySkills?.length?`<h2 class="qprint-section">نتائج المهارات في هذه الجولة</h2>
      <ul>${report.masterySkills.map(row=>'<li>'+escape(masteryLine(row))+'</li>').join('')}</ul>`:''}
      <h2 class="qprint-section">التوصية التعليمية</h2><p>${escape(report.recommendation)}</p><p><b>تحدي نهاية اللعبة</b> ${digits(report.mastery)}</p>
      ${report.detailed?'<h2 class="qprint-section">سجل جميع الاستجابات</h2>':''}${report.detailed?(report.records.length?report.records.map((row,index)=>`
      <article class="qprint-game-record ${row.status}"><h3>${QabasQuestionView.number(index+1)} | ${escape(row.skill)} ${status(row.status)}</h3>
        <p><b>${QabasQuestionView.embeddedText(QabasQuestionView.prompt(row.prompt))}</b></p>${row.hints!==undefined?'<p>'+(row.hints?'بمساعدة · التلميحات المستخدمة: '+digits(row.hints):'إجابة مستقلة')+'</p>':''}${row.instruction?`<p class="qabas-question-instruction">${escape(row.instruction)}</p>`:''}${row.visual?`<div class="qprint-game-visual">${QabasQuestionVisuals.game(row.visual)}</div>`:''}
        ${row.choices?.length>1?`<ul class="worksheet-options qb-choice-paper">${row.choices.map((option,i)=>{
          const checked=option===row.student, correct=option===row.answer;
          const note=checked&&correct?'اختيار الطالب والإجابة الصحيحة':checked?'اختيار الطالب':correct?'الإجابة الصحيحة':'';
          return '<li class="'+(checked?'qreport-selected ':'')+(correct?'qprint-choice-correct':'')+'">'+QabasChoices.content(i,QabasQuestionView.embeddedText(digits(option),{},'option'))+(note?' <span class="qreport-choice-note">'+note+'</span>':'')+'</li>';
        }).join('')}</ul>`:''}
        <p class="qprint-state-line ${row.status}"><b>إجابة الطالب</b> ${escape(row.student || states[row.status].label)}</p>
        ${row.status==='correct'?'':`<p class="qprint-state-line correct"><b>الإجابة الصحيحة</b> ${escape(row.answer)}</p>`}
        <p class="qprint-feedback"><b>التغذية الراجعة:</b> ${escape(row.feedback)}</p></article>`).join(''):'<p>لا توجد استجابات مسجلة.</p>'):''}
      <p>تقرير تدريبي محلي. نتائج اللعبة مستقلة عن نتائج دراسة TIMSS الرسمية.</p>`;
    return section;
  }
  globalThis.qabasGamePrintContent=gamePrintContent;
  globalThis.qabasGamePdf=gamePdf;
  globalThis.qabasGameOfferReview=offerReview;
})();
