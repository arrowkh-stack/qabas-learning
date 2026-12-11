(() => {
  const link=(href,label)=>`<a class="btn secondary" href="${href}">${label}</a>`;
  const cards=[
    ['system','بياناتك على جهازك','تُحفظ نتائجك وتقدّمك التعليمي في المتصفح على الجهاز الذي تستخدمه.','qprivacy-storage'],
    ['privacy','نتائجك خاصة بك','لا ترسل قَبَس بيانات تعلّمك الشخصية أو نتائجك تلقائيًا إلى المعلم أو أي جهة أخرى.','qprivacy-sharing'],
    ['settings','أنت تتحكم ببياناتك','يمكنك إدارة بياناتك المحفوظة أو حذفها.','qprivacy-data']
  ];
  const impacts={
    attempts:'يُحذف سجل المحاولات المكتملة، بما فيه النتائج التشخيصية في ذلك السجل، وتُزال نسخة التراجع عن النقل. تبقى أدلة التعلّم والمراجعات وألعابك محفوظة.',
    all:'تُحذف المحاولات وأدلة التعلّم وسجلّ الأخطاء ونتائج التشخيص والمسودات والمختبرات وتقدّم اللعبتين وجميع ملفات اللعب وبيانات تسمية ملفات PDF على هذا المتصفح، بما فيها النسخ المؤقتة للنقل. تبقى سجلات المعلم المنفصلة وإعدادات العرض محفوظة.'
  };
  function markup(role,manage=false) {
    return `<div class="qprivacy" dir="rtl">
      <p class="qprivacy-intro">تعلّم وتدرّب بكل اطمئنان، فخصوصية بياناتك تهمنا.</p>
      <div class="qprivacy-cards">${cards.map(([icon,title,description,target])=>`
        <button type="button" class="qprivacy-card" data-privacy-topic="${target}" aria-controls="${target}">
          ${QabasIcons.tile(icon)}<strong>${title}</strong><span>${description}</span>
          <span class="qprivacy-arrow" aria-hidden="true">←</span>
        </button>`).join('')}</div>
      <details class="qprivacy-section" id="qprivacy-more">
        <summary>معرفة المزيد عن الخصوصية</summary>
        <p id="qprivacy-storage" tabindex="-1"><strong>التخزين على جهازك.</strong> يمكنك التدرّب دون حساب أو اسم. تُصحّح الإجابات وتُنشأ التقارير في متصفحك، وقد يحفظ المتصفح المسودات وملفات المنصة للعمل دون اتصال. يمكنك تنزيل نسخة احتياطية واستعادتها على جهاز آخر من «نقل التقدّم التعليمي».</p>
        <p id="qprivacy-sharing" tabindex="-1"><strong>مشاركة الجهاز.</strong> اختيار الدور يغيّر واجهة قَبَس فقط. عند استخدام ملف المتصفح نفسه، قد يتمكن مستخدم آخر من تغيير الدور وفتح السجل المحلي، وقد تختلط محاولات الطلبة. خصّص لكل طالب ملف متصفح أو حساب جهاز مستقلًا. اترك الأسماء اختيارية في التدريب، وانقل التقارير والنسخ الاحتياطية إلى المكان المخصّص لها وأغلق ملف المتصفح بعد الاستخدام.</p>
        <p><strong>نقل التقدّم وتحديثه.</strong> تظهر البيانات من ملف المتصفح وعنوان المنصة اللذين استُخدما لحفظها. لن تظهر تلقائيًا في متصفح أو جهاز آخر. يحتفظ تحديث التطبيق عادة بالسجل المحلي. حذف بيانات الموقع من المتصفح قد يزيل السجل، ويبقى ملف التنزيل مستقلًا حتى تحذفه.</p>
        <p><strong>الاتصال والخدمات الخارجية.</strong> تسجّل GitHub Pages عنوان اتصال الزائر لأغراض الأمان. فتح بلاغ Teams مع النص ينقل مسودة البلاغ فقط. ويمكنك نسخ النص وفتح المحادثة دون تمريره في الرابط. تجنّب كتابة الأسماء والنتائج في البلاغ أو مرفقاته، فقد يظهر حسابك عند الإرسال وتطبق سياسة الخدمة الخارجية. <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener noreferrer">بيانات الاتصال في GitHub Pages</a></p>
        ${role==='teacher'?'<p><strong>بيانات الصف.</strong> تُحفظ الأسماء والتقويم الصفي في متصفحك، وتُدار من أداة التقويم على حدة. '+link('#qb-teacher','إدارة بيانات الصف')+'</p>':''}
      </details>
      <div class="qprivacy-actions qb-no-print">${link('#school-help','دليل الاستخدام والمساعدة')}</div>
      <details class="qprivacy-section" id="privacy-manage"${manage?' open':''}>
        <summary id="qprivacy-data">إدارة بياناتي</summary>
        <div class="qprivacy-actions">${link('#progress','عرض سجل المحاولات')}${link('#progress-transfer~guide','نقل التقدّم التعليمي')}</div>
        <label>اختر المادة <select data-privacy-path><option value="timss4math">الرابع · الرياضيات</option><option value="timss4science">الرابع · العلوم</option>
          <option value="timss8math">الثامن · الرياضيات</option><option value="timss8science">الثامن · العلوم</option></select></label>
        <div class="qprivacy-actions">${Object.entries({map:'عرض سجل التقدّم التعليمي',mistakes:'إدارة سجل الأخطاء'}).map(([route,label])=>
          `<a class="btn secondary" data-privacy-route="${route}" href="#qb-${route}-timss4math">${label}</a>`).join('')}
          <a class="btn secondary" data-privacy-route="diagnostic" href="#progress">إدارة نتائج التشخيص</a>
          ${link('#fourth-math-games','إدارة تقدّم الألعاب التعليمية')}</div>
        <div class="qprivacy-actions qprivacy-clear-actions">
          <button type="button" class="btn secondary" data-privacy-clear="attempts">مسح سجل المحاولات</button>
          <button type="button" class="btn secondary qprivacy-delete" data-privacy-clear="all">حذف جميع بيانات التعلم الشخصية</button>
        </div>
        <p>يمكنك حذف ملفات PDF والنسخ الاحتياطية التي نزّلتها من مجلد التنزيلات.</p>
        <p data-privacy-status role="status" tabindex="-1"></p>
      </details>
    </div>`;
  }
  function confirm(scope,button,status,onClear) {
    const confirmation=QabasActionDialog.open({
      title:button.textContent.trim(),message:impacts[scope]+' لا يمكن التراجع عن الحذف. تبقى الملفات التي نزّلتها على جهازك.',
      safe:'إلغاء',safeIcon:'close',accept:'تأكيد الحذف',tone:'danger',icon:'delete',className:'qprivacy-dialog',trigger:button,
      onClose(accepted){if(accepted) status.focus();},
      async onAccept(dialog,error){
        try {
          await QabasPrivacyData.clear(scope);
          if(!dialog.open) return;
          onClear(scope);
          QabasActionDialog.notify(status,scope==='all'?'حُذفت بيانات التعلّم الشخصية من هذا المتصفح.':'مُسح سجل المحاولات من هذا المتصفح.','positive');
        } catch {
          error.hidden=false;
          QabasActionDialog.notify(error,'تعذّر إكمال الحذف. تحقّق من إتاحة التخزين ثم حاول مجددًا.','danger');
          return false;
        }
      }});
    confirmation?.querySelector('[data-action-error]').setAttribute('data-error','');
  }
  function connect(onClear,diagnosticUrl) {
    const area=document.querySelector('.qprivacy');
    const path=area.querySelector('[data-privacy-path]');
    function update() {
      for(const entry of area.querySelectorAll('[data-privacy-route]')) {
        entry.href=entry.dataset.privacyRoute==='diagnostic'?diagnosticUrl(path.value):'#qb-'+entry.dataset.privacyRoute+'-'+path.value;
      }
    }
    path.addEventListener('change',update);update();
    area.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.privacyTopic) {
        const target=document.getElementById(button.dataset.privacyTopic);
        target.closest('details').open=true;
        target.focus();
      }
      if(button?.dataset.privacyClear) confirm(button.dataset.privacyClear,button,area.querySelector('[data-privacy-status]'),onClear);
    });
  }
  globalThis.QabasPrivacy=Object.freeze({markup,connect});
})();
