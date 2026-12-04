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
        <p id="qprivacy-sharing" tabindex="-1"><strong>مشاركة التقارير والتنزيلات.</strong> تحفظ التقارير على جهازك عند تنزيلها، ويمكنك مشاركتها بنفسك. يستطيع من يستخدم متصفحك فتح السجل المحلي، ومنه «رحلة تقدّم ابني». عند استخدام جهاز مشترك، راجع السجل وملفات التنزيلات قبل مغادرته.</p>
        <p><strong>الاتصال والخدمات الخارجية.</strong> تسجّل GitHub Pages عنوان اتصال الزائر لأغراض الأمان. فتح بلاغ Teams مع النص ينقل مسودة البلاغ فقط. ويمكنك نسخ النص وفتح المحادثة دون تمريره في الرابط. تجنّب كتابة الأسماء والنتائج في البلاغ أو مرفقاته، فقد يظهر حسابك عند الإرسال وتطبق سياسة الخدمة الخارجية. <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener noreferrer">بيانات الاتصال في GitHub Pages</a></p>
        ${role==='teacher'?'<p><strong>بيانات الصف.</strong> تُحفظ الأسماء والتقويم الصفي في متصفحك، وتُدار من أداة التقويم على حدة. '+link('#qb-teacher','إدارة بيانات الصف')+'</p>':''}
      </details>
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
    const dialog=document.createElement('dialog');
    dialog.className='qprivacy-dialog';
    dialog.setAttribute('aria-labelledby','qprivacy-confirm');
    dialog.innerHTML=`<h3 id="qprivacy-confirm">${button.textContent}</h3><p>${impacts[scope]}</p><p>يبقى ما نزّلته من ملفات على جهازك. لا يمكن التراجع عن الحذف.</p>
      <div class="qprivacy-actions"><button type="button" class="btn secondary" data-cancel autofocus>إلغاء</button>
      <button type="button" class="btn secondary qprivacy-delete" data-accept>تأكيد الحذف</button></div><p data-error role="status"></p>`;
    document.body.append(dialog);
    const cancel=dialog.querySelector('[data-cancel]'), accept=dialog.querySelector('[data-accept]');
    let completed=false;
    dialog.addEventListener('close',()=>{
      dialog.remove();
      if (completed) status.focus();
      else if(button.isConnected) button.focus();
    },{once:true});
    dialog.addEventListener('cancel',event=>{if(accept.disabled)event.preventDefault();});
    cancel.onclick=()=>dialog.close();
    accept.onclick=async()=>{
      cancel.disabled=accept.disabled=true;
      try {
        await QabasPrivacyData.clear(scope);
        if (!dialog.open) return;
        onClear(scope);
        status.textContent=scope==='all'?'حُذفت بيانات التعلّم الشخصية من هذا المتصفح.':'مُسح سجل المحاولات من هذا المتصفح.';
        completed=true;
        dialog.close();
      } catch {
        dialog.querySelector('[data-error]').textContent='تعذّر إكمال الحذف. تحقّق من إتاحة التخزين ثم حاول مجددًا.';
        cancel.disabled=accept.disabled=false;
      }
    };
    dialog.showModal();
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
