/* The game reports use the shared A4 renderer. */
(() => {
  const {escape,digits,status,states}=QabasPrint;
  const title='تقرير أداء لعبة تعليمية';
  const masteryLine=row=>row.name+' · '+QabasMastery.labels[row.status][0]+(row.percentage===null?
    ' · محتسبة '+digits(row.n)+' · المتبقي '+digits(row.remaining)+' للتقييم الأولي':
    ' · '+QabasPrint.percent(row.percentage)+' · '+digits(row.correct)+' من '+digits(row.n)+(row.preliminary?' · تقييم أولي':''));
  const metricTones={'الإجابات الصحيحة':'correct','إجابات صحيحة مستقلة':'correct','الإجابات غير الصحيحة':'wrong',
    'إجابات صحيحة بمساعدة':'partial','تلميحات مستخدمة':'partial','الجواهر':'goal','نقاط المغامرة':'goal'};
  const gamePdf=report=>QabasReportPdf.documentPdf(gamePrintContent(report),{
    title,subject:report.game+' | '+(report.subjectContext||'الرياضيات – الصف الرابع')+' | '+QabasStudyName.name
  });
  function gamePrintContent(report) {
    const section=document.createElement('section');
    section.className='qprint-game-content';
    section.innerHTML=`<div class="qprint-game-meta">
      <p><b>اسم الطالب</b> ${escape(report.name)} | <b>الصف والشعبة</b> ${escape(report.section)}</p>
      <p><b>المحطات</b> ${escape(report.stages)} | <b>نوع الجولة</b> ${escape(report.mode)} | <b>الحالة</b> ${escape(report.outcome)} | ${QabasQuestionSources.label(report.questionSource)}</p></div>
      ${QabasPrint.metrics(QabasPrint.timing(report.completed,report.durationMs),'timing')}
      <h2 class="qprint-section">ملخص الأداء</h2>
      ${QabasPrint.ring(report.accuracy,undefined,'دقة الإجابات')}
      ${QabasPrint.metrics(report.metrics.map(([value,label])=>({label,value:digits(value),tone:metricTones[label]})))}
      <p>${escape(report.coverage)}</p>
      <h2 class="qprint-section">المهارات المعرفية – الجولة الأولى</h2>${QabasPrint.metrics(report.skills.map(([label,value],index)=>({label,value:digits(value),tone:['info','goal','reasoning'][index]})))}
      ${report.masterySkills?.length?`<h2 class="qprint-section">تقييم المهارات من الإجابات المستقلة</h2>
      <ul>${report.masterySkills.map(row=>'<li>'+escape(masteryLine(row))+'</li>').join('')}</ul>`:''}
      <h2 class="qprint-section">التوصية التعليمية</h2><p>${escape(report.recommendation)}</p><p><b>الإتقان النهائي</b> ${digits(report.mastery)}</p>
      <h2 class="qprint-section">سجل جميع الاستجابات</h2>${report.records.length?report.records.map((row,index)=>`
      <article class="qprint-game-record ${row.status}"><h3>${QabasQuestionView.number(index+1)} | ${escape(row.skill)} ${status(row.status)}</h3>
        <p><b>${escape(QabasQuestionView.prompt(row.prompt))}</b></p>${row.hints!==undefined?'<p>'+(row.hints?'بمساعدة · التلميحات المستخدمة: '+digits(row.hints):'إجابة مستقلة')+'</p>':''}${row.instruction?`<p class="qabas-question-instruction">${escape(row.instruction)}</p>`:''}${row.visual?`<div class="qprint-game-visual">${QabasQuestionVisuals.game(row.visual)}</div>`:''}
        ${row.choices?.length>1?`<ul class="worksheet-options qb-choice-paper">${row.choices.map((option,i)=>{
          const checked=option===row.student, correct=option===row.answer;
          const note=checked&&correct?'اختيار الطالب والإجابة الصحيحة':checked?'اختيار الطالب':correct?'الإجابة الصحيحة':'';
          return '<li class="'+(checked?'qreport-selected ':'')+(correct?'qprint-choice-correct':'')+'"><span class="qb-choice-letter">'+
            'أبجدهو'[i]+'</span> '+escape(digits(option))+(note?' <span class="qreport-choice-note">'+note+'</span>':'')+'</li>';
        }).join('')}</ul>`:''}
        <p class="qprint-state-line ${row.status}"><b>إجابة الطالب</b> ${escape(row.student || states[row.status].label)}</p>
        ${row.status==='correct'?'':`<p class="qprint-state-line correct"><b>الإجابة الصحيحة</b> ${escape(row.answer)}</p>`}
        <p class="qprint-feedback"><b>التغذية الراجعة:</b> ${escape(row.feedback)}</p></article>`).join(''):'<p>لا توجد استجابات مسجلة.</p>'}
      <p>تقرير تدريبي محلي. نتائج اللعبة مستقلة عن نتائج دراسة TIMSS الرسمية.</p>`;
    return section;
  }
  globalThis.qabasGamePrintContent=gamePrintContent;
  globalThis.qabasGamePdf=gamePdf;
})();
