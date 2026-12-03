(() => {
  const icons={
    shield:'<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
    open:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7-2m-3 10v2"/>',
    device:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    bulb:'<path d="M9 18c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7m-6 3h6"/>',
    report:'<path d="M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6"/>',
    controls:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
    transfer:'<path d="M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4"/>',
    users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-15a3 3 0 0 1 0 6m4 9v-2a6 6 0 0 0-4-5"/>',
    link:'<path d="M13 5h6v6m0-6-8 8m-1-7H5v13h13v-5"/>',
    chevron:'<path d="m7 10 5 5 5-5"/>'
  };
  const artwork={shield:'privacy',open:'privacy',device:'system',bulb:'mastery',report:'report',controls:'settings',transfer:'transfer',users:'family'};
  const icon=name=>QabasIcons.html(artwork[name])||`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const link=(href,label)=>`<a class="btn secondary" href="${href}">${label}</a>`;
  const roles={student:'طالب',parent:'ولي أمر',teacher:'معلم'};
  const rules=[
    ['open','تدرّب دون حساب','يمكنك الاستفادة من التدريبات والأنشطة التعليمية دون إنشاء حساب أو إدخال بياناتك الشخصية. ويمكنك تشغيل اللعبتين بملف محلي أو باسم مستعار.'],
    ['device','تقدّمك محفوظ على جهازك','يُحفظ سجل تدريباتك ونتائجك في متصفح جهازك لتتابع تقدّمك وتستكمل التعلّم.'],
    ['bulb','أخطاؤك فرصة للتعلّم','تساعدك المنصة في فهم أخطائك وتطوير مهاراتك. يبقى سجل الأخطاء ونتائجك على جهازك.'],
    ['report','تقاريرك ملك لك','يمكنك عرض تقاريرك وتنزيلها وطباعتها. مشاركة الملف أو نسخة من التقرير قرارك.'],
    ['controls','تحكّم في بياناتك','اطّلع على محاولاتك وبيانات تقدّمك، واحذفها عند الحاجة.', '#privacy-manage','اذهب إلى إدارة بياناتي'],
    ['transfer','الانتقال بين الأجهزة','نزّل نسخة من تقدّمك وانقلها إلى جهاز آخر. تُنشئ قَبَس الملف وتستعيده محليًا.', '#progress-transfer~guide','افتح دليل نقل التقدّم'],
    ['users','استخدام الأجهزة المشتركة','امسح تقدّمك عند الانتهاء، واحذف التقارير والنسخ الاحتياطية من مجلد التنزيلات إذا كانت خاصة بك.'],
    ['link','الروابط الخارجية','عند الانتقال إلى خدمة مثل Microsoft Teams، تنطبق سياسة تلك الخدمة على ما تشاركه معها.']
  ];
  const faqs=[
    ['هل يعرف معلمي نتائج تدريباتي؟','تبقى النتائج هنا. يمكن لمعلمك الاطلاع على تقرير تختار مشاركته معه.'],
    ['هل تُرسل درجات اختباراتي إلى المدرسة؟','تُصحَّح اختبارات قَبَس داخل متصفحك، وتبقى درجاتها على جهازك.'],
    ['هل يجب أن أكتب اسمي لاستخدام المنصة؟','يمكنك التدرّب دون اسم أو حساب. في الألعاب يمكنك استخدام الملف المحلي أو اسم مستعار.'],
    ['أين تُحفظ بياناتي ونتائج تدريباتي؟','في تخزين متصفحك على الجهاز الذي استخدمته. نافذة خاصة أو جهاز آخر قد لا يعرض البيانات نفسها.'],
    ['هل يستطيع معلمي الاطلاع على أخطائي؟','سجل أخطائك محفوظ في متصفحك. يمكنك عرض ما ترغب في مشاركته.'],
    ['هل يمكن لولي أمري متابعة تقدّمي؟','نعم. على جهازك ومتصفحك، اختر دور ولي الأمر وافتح «رحلة تقدّم ابني». تبديل الدور يغيّر الواجهة، ويمكن لمن يستخدم المتصفح نفسه الوصول إلى السجل المحلي.'],
    ['هل يمكنني حذف بياناتي؟','نعم. استخدم «إدارة بياناتي» لمسح سجل المحاولات أو حذف بيانات التعلّم المحلية.'],
    ['هل يمكنني نقل تقدّمي التعليمي إلى جهاز آخر؟','نعم. نزّل نسخة احتياطية واستعدها على الجهاز الآخر بعد معاينتها.'],
    ['هل يُرسل التقرير إلى المعلم عند تنزيله؟','عند التنزيل يُحفظ الملف على جهازك. تحتاج إلى مشاركته بنفسك ليصل إلى المعلم.'],
    ['ماذا أفعل إذا كنت أستخدم جهازًا مشتركًا؟','اختر ملفّك بعناية، وامسح بيانات التعلّم بعد الانتهاء إذا كان الجهاز لعدة أشخاص. راجع التنزيلات أيضًا.'],
    ['هل يؤدي الإبلاغ عن خلل عبر Teams إلى إرسال بيانات تدريباتي؟','يعرض قَبَس معاينة البلاغ. لا يُضاف سجل تدريباتك. عند إرسال البلاغ في Teams، قد يظهر حسابك المدرسي للمعلم.']
  ];
  const impacts={
    attempts:'يُحذف سجل المحاولات المكتملة، بما فيه النتائج التشخيصية في ذلك السجل، وتُزال نسخة التراجع عن النقل. تبقى أدلة التعلّم والمراجعات وألعابك محفوظة.',
    all:'تُحذف المحاولات وأدلة التعلّم وسجلّ الأخطاء ونتائج التشخيص والمسودات والمختبرات وتقدّم اللعبتين وجميع ملفات اللعب وبيانات تسمية ملفات PDF على هذا المتصفح، بما فيها النسخ المؤقتة للنقل. تبقى سجلات المعلم المنفصلة وإعدادات العرض محفوظة.'
  };
  function topicCard([symbol,title,description,href,label]) {
    const action=href==='#privacy-manage'
      ?`<button type="button" class="btn secondary" data-privacy-jump>${label}</button>`
      :href?link(href,label):'';
    return `<details class="qprivacy-card"><summary>
      <span class="qprivacy-icon qabas-icon-tile">${icon(symbol)}</span>
      <span class="qprivacy-card-title">${title}</span>
      <span class="qprivacy-chevron">${icon('chevron')}</span>
    </summary><div class="qprivacy-card-body"><p>${description}</p>${action}</div></details>`;
  }
  function markup(role) {
    return `<div class="qprivacy" dir="rtl">
      <div class="qprivacy-overview">
      <div class="qprivacy-intro"><span class="qprivacy-icon qabas-icon-tile">${icon('shield')}</span><div><h3>تعلّم بثقة، وتدرّب بأمان.</h3>
        <p>صُمّمت منصة قَبَس لتساعدك على تطوير مهاراتك والتعلّم من أخطائك في بيئة تعليمية آمنة تحترم خصوصيتك.</p></div></div>
      <section class="qprivacy-promise"><h3>بياناتك الشخصية لا تُرسل إلى معلمك</h3>
        <p>لا ترسل منصة قَبَس بياناتك الشخصية أو إجاباتك أو نتائج تدريباتك أو اختباراتك أو سجل أخطائك إلى معلمك أو إدارة المدرسة. تُحفظ بيانات تقدّمك التعليمي على جهازك، وأنت من يقرر مشاركة تقاريره مع الآخرين.</p>
      </section></div>
      <div class="qprivacy-tools"><nav class="qprivacy-actions" aria-label="عرض الخصوصية بحسب الدور">${Object.entries(roles).map(([id,label])=>
        `<a class="btn secondary" href="#privacy${id==='student'?'':'~'+id}"${id===role?' aria-current="page"':''}>${label}</a>`).join('')}</nav></div>
      ${role==='parent'?parentMessage():''}
      ${role==='teacher'?`<section class="qprivacy-section"><h3 class="qprivacy-section-title"><span class="qprivacy-icon qabas-icon-tile">${icon('users')}</span> بيانات الصف والتقويم الصفي</h3>
        <p>تُحفظ الصفوف والأسماء وأعمال التقويم التي تدخلها في أدوات المعلم في هذا المتصفح. يحتفظ التدريب الفردي بسجله الخاص، وتدير أنت قوائم الصف من أداة التقويم المعنية. استخدم جهازًا مدرسيًا موثوقًا واحمِ التقارير التي تصدّرها.</p>
        <div class="qprivacy-actions">${link('#qb-teacher','إدارة بيانات الصف')}</div>
        <p>اختيار الدور يغيّر العرض فقط. تحمي صلاحيات جهازك والوصول إلى متصفحك هذه السجلات.</p></section>`:''}
      <div class="qprivacy-cards">${rules.map(topicCard).join('')}</div>
      ${role!=='parent'?parentMessage():''}
      <section class="qprivacy-section" aria-labelledby="qprivacy-data" id="privacy-manage"><h3 class="qprivacy-section-title" id="qprivacy-data" tabindex="-1"><span class="qprivacy-icon qabas-icon-tile">${icon('controls')}</span> إدارة بياناتي</h3>
        <div class="qprivacy-actions">${link('#progress','عرض سجل المحاولات')}${link('#progress-transfer','نقل التقدّم التعليمي')}</div>
        <label>اختر المادة لعرض بياناتها <select data-privacy-path><option value="timss4math">الرابع · الرياضيات</option><option value="timss4science">الرابع · العلوم</option>
          <option value="timss8math">الثامن · الرياضيات</option><option value="timss8science">الثامن · العلوم</option></select></label>
        <div class="qprivacy-actions">${Object.entries({map:'عرض سجل التقدّم التعليمي',mistakes:'إدارة سجل الأخطاء'}).map(([route,label])=>
          `<a class="btn secondary" data-privacy-route="${route}" href="#qb-${route}-timss4math">${label}</a>`).join('')}
          <a class="btn secondary" data-privacy-route="diagnostic" href="#progress">إدارة نتائج التشخيص</a>
          ${link('#fourth-math-games','إدارة تقدّم الألعاب التعليمية')}</div>
        <p>تعرض صفحة النتائج التشخيصية ملخصات المسارات. لعرض تقدّم لعبة، افتحها واختر ملف اللعب المعتاد.</p>
        <div class="qprivacy-actions qprivacy-clear-actions">
          <button type="button" class="btn secondary" data-privacy-clear="attempts">مسح سجل المحاولات</button>
          <button type="button" class="btn secondary qprivacy-delete" data-privacy-clear="all">حذف جميع بيانات التعلم الشخصية</button>
        </div>
        <p>تبقى ملفات PDF والنسخ الاحتياطية التي نزّلتها على جهازك. يمكنك حذفها من مجلد التنزيلات.</p>
        <p data-privacy-status role="status" tabindex="-1"></p>
      </section>
      <section class="qprivacy-section qprivacy-faqs"><h3>الأسئلة الشائعة</h3>
        ${faqs.map(([title,answer])=>`<details><summary>${title}</summary><p>${answer}</p></details>`).join('')}</section>
      <details class="qprivacy-section"><summary>المزيد عن خصوصية بياناتك</summary>
        <p>تتم معالجة إجاباتك وتحليل نتائجك وإنشاء تقاريرك داخل المتصفح. قد يحفظ قَبَس مسودة اختبار لتستأنفها، ويستخدم تطبيق الويب مخبأً لملفات المنصة حتى تعمل دون اتصال. يحتفظ المتصفح بتقدّمك حتى تمسحه أو تمسح بيانات الموقع.</p>
        <p>تستضيف GitHub Pages المنصة. تسجّل GitHub عنوان اتصال الزائر (IP) لأغراض الأمان. بيانات الاتصال تختلف عن إجاباتك ودرجاتك المحفوظة على الجهاز.</p>
        <p><a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" target="_blank" rel="noopener noreferrer">بيانات الاتصال في GitHub Pages</a></p>
        <p>عند فتح Teams للبلاغ، يمر نص المعاينة لتجهيز المسودة. يمكنك أيضًا نسخ النص وفتح المحادثة دون نص. اختر ما ترسله بنفسك، واحذف الأسماء والنتائج من وصفك ومرفقاتك.</p>
      </details>
    </div>`;
  }
  function parentMessage() {
    return `<section class="qprivacy-section"><h3 class="qprivacy-section-title"><span class="qprivacy-icon qabas-icon-tile">${icon('users')}</span> رسالتنا لأولياء الأمور</h3>
      <p>نحرص في منصة قَبَس على توفير بيئة تعليمية تحترم خصوصية أبنائكم، وتساعدهم على تطوير مهاراتهم في الرياضيات والعلوم، وتعزيز ثقتهم بأنفسهم واستعدادهم لاختبارات ${QabasStudyName.markup()}.</p>
      <p>لا تُرسل المنصة البيانات الشخصية لأبنائكم أو نتائج تدريباتهم الفردية إلى المعلمين أو إدارة المدرسة، ويمكنكم متابعة تقدّمهم التعليمي من خلال استعراض نتائجهم وتقاريرهم على أجهزتهم.</p>
      <p>هدفنا أن يتعلّم الطالب بثقة، ويستفيد من أخطائه، ويتقدّم وفق قدراته واحتياجاته التعليمية.</p></section>`;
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
      if(button?.matches('[data-privacy-jump]')) area.querySelector('#qprivacy-data').focus();
      if(button?.dataset.privacyClear) confirm(button.dataset.privacyClear,button,area.querySelector('[data-privacy-status]'),onClear);
    });
  }
  globalThis.QabasPrivacy=Object.freeze({markup,connect});
})();
