(() => {
  const title='نقل تقدّمي التعليمي';
  const svg=(contents)=>`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${contents}</svg>`;
  const icons={
    send:svg('<path d="M12 16V4m-4 4 4-4 4 4M5 14v6h14v-6"/>'),
    restore:svg('<path d="M12 4v12m-4-4 4 4 4-4M5 14v6h14v-6"/>'),
    shield:svg('<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6zM9 12l2 2 4-4"/>'),
    help:svg('<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.2 2c-1.2.9-1.6 1.1-1.6 2m0 3h.01"/>'),
    device:svg('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M11 17h2"/>'),
    computer:svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'),
    document:svg('<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8"/>'),
    close:svg('<path d="m6 6 12 12m0-12L6 18"/>')
  };
  const devices=[
    ['apple','iPhone وiPad','device','ابحث في تطبيق «الملفات» أو في مجلد التنزيلات. يمكنك مشاركة الملف عبر AirDrop مع جهاز Apple متوافق.'],
    ['android','Android','device','ابحث في تطبيق الملفات أو مجلد التنزيلات. يمكنك استخدام Quick Share بين أجهزة متوافقة.'],
    ['windows','Windows','computer','ابحث في «التنزيلات» أو المجلد الذي اخترته. يمكنك نقل الملف باستخدام وحدة USB.'],
    ['mac','Mac','computer','ابحث في «التنزيلات» باستخدام Finder. يمكنك مشاركة الملف عبر AirDrop مع جهاز Apple متوافق.']
  ];
  const number=new Intl.NumberFormat('ar-BH-u-nu-arab');
  const date=new Intl.DateTimeFormat('ar-BH-u-nu-arab',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bahrain'});
  const labels={lessons:'دروس ظهر إتقانها في الأدلة',practice:'تدريبات وتحديات مكتملة',exams:'اختبارات مكتملة',
    mastery:'مهارات تدربت عليها وفق الأدلة',evidence:'أدلة تعلّم محفوظة',reviews:'مهارات للمراجعة',labs:'تجارب مختبرية',
    stages:'مراحل ألعاب مكتملة',games:'ألعاب لها تقدّم',resumed:'مواضع استئناف محفوظة'};
  const messages={
    empty:'لا يوجد تقدّم محفوظ بعد.',
    format:'هذا الملف ليس نسخة احتياطية صالحة لمنصة قَبَس.',
    damaged:'تعذّر قراءة النسخة الاحتياطية أو التحقّق من سلامتها. جرّب نسخة أخرى.',
    version:'تعذّرت قراءة التقدّم المتوافق من هذا الإصدار.',
    size:'حجم الملف غير مناسب. الحد الأقصى ميغابايتان.',
    quota:'لا تتوفر مساحة كافية لحفظ تقدّمك على هذا الجهاز.',
    changed:'تغيّر تقدّمك بعد العملية الأخيرة. اعرض البيانات الحالية قبل إجراء تعديل جديد.',
    secure:'افتح المنصة عبر رابطها الآمن لإنشاء النسخة أو التحقّق منها.',
    local:'تعذّرت العملية. تحقّق من إتاحة التخزين المحلي ثم حاول مرة أخرى.'
  };
  const btn=(action,text,primary=false,extra='')=>`<button type="button" data-qp-action="${action}" class="btn ${primary?'primary':'secondary'}" ${extra}>${text}</button>`;
  const metrics=(data,names=Object.keys(labels))=>`<ul class="qp-metrics">${names.filter(k=>data[k]>0).map(k=>
    `<li><b>${number.format(data[k])}</b> ${labels[k]}</li>`).join('')}</ul>`;
  let section, dialog, pending, origin, busy=false, guideStep=0, source='', target='';
  let visit=0;
  const parent=()=>globalThis.QabasRoles?.role==='parent';
  const progress=()=>parent()?globalThis.QabasProgress.family():globalThis.QabasProgress;
  const currentDevice=()=>{
    const agent=navigator.userAgent, platform=navigator.userAgentData?.platform||navigator.platform||'';
    if (/iPhone|iPad|iPod/i.test(agent)||/Mac/i.test(platform)&&navigator.maxTouchPoints>1) return 'apple';
    if (/Android/i.test(agent+' '+platform)) return 'android';
    if (/Windows|Win32|Win64/i.test(agent+' '+platform)) return 'windows';
    return /Mac/i.test(agent+' '+platform)?'mac':'';
  };
  const detail=(device)=>devices.find(row=>row[0]===device)?.[3]||'ابحث في مجلد التنزيلات أو المكان الذي اخترته.';

  function markup() {
    return `<section class="qp-transfer" aria-label="${title}">
      <div class="qp-intro"><p>احتفظ بإنجازاتك وواصل تعلّمك على جهاز آخر دون الحاجة إلى إنشاء حساب.</p>
      ${btn('guide',icons.help+' كيف أنقل تقدّمي؟',false,'aria-haspopup="dialog"')}</div>
      <div class="qp-cards">
        <article class="qp-card"><header>${QabasIcons.tile('transfer')}<h3>${parent()?'تصدير تقدّم ابني':'إرسال تقدّمي'}</h3></header>
          <p>انقل إنجازاتك من هذا الجهاز إلى جهاز آخر.</p><div data-qp-summary></div>
          <div class="qp-actions">${btn('download','تنزيل نسخة احتياطية',true,'disabled')}
          ${btn('share','مشاركة النسخة',false,'hidden disabled')}</div></article>
        <article class="qp-card"><header>${QabasIcons.tile('transfer')}<h3>${parent()?'استيراد تقدّم ابني':'استعادة تقدّمي'}</h3></header>
          <p>استكمل تعلّمك باستخدام تقدّمك المحفوظ من جهاز آخر.</p>
          <div class="qp-actions">${btn('choose','استعادة نسخة احتياطية',true)}
          ${btn('undo','التراجع عن آخر استعادة',false,'hidden')}</div>
          <input data-qp-file type="file" accept=".json,application/json" aria-label="اختر ملف تقدّم قَبَس" hidden></article>
      </div>
      ${parent()?'<p>ادمج النسخ التي تخص ابنك والسجل المعروض فقط. تُحفظ النتائج على هذا المتصفح.</p><a class="btn secondary" href="#progress">رحلة تقدّم ابني</a>':''}
      <p class="qp-privacy">${QabasIcons.html('privacy')} يُنشأ الملف على جهازك ويحتوي على تقدّمك التعليمي فقط. عند مشاركته، تنطبق سياسة الخدمة التي تختارها.</p>
      <p class="qp-state" aria-live="polite" data-qp-status></p>
    </section>`;
  }
  const status=text=>{ const node=section?.querySelector('[data-qp-status]'); if(node) QabasActionDialog.notify(node,text); };
  const buttonOf=(key,root=section)=>root?.querySelector('[data-qp-action='+key+']');
  function refresh() {
    try {
      const {data,skipped}=progress().collect(), enabled=progress().hasProgress(data);
      section.querySelector('[data-qp-summary]').innerHTML=enabled?metrics(progress().summary(data))+
        (skipped?`<p>بعض الجولات القديمة أو ملفات اللعب المشتركة تحتاج إلى مراجعة قبل النقل.</p>`:''):
        '<p><strong>لا يوجد تقدّم محفوظ بعد.</strong></p><p>ابدأ رحلتك التعليمية، وستتمكن من نقل إنجازاتك لاحقًا.</p>';
      buttonOf('download').disabled=!enabled;
      buttonOf('share').disabled=!enabled;
      buttonOf('share').hidden=parent()||!(navigator.share&&navigator.canShare&&navigator.canShare({
        files:[new File(['{}'],'Qabas-Progress.json',{type:'application/json'})]}));
      buttonOf('undo').hidden=!progress().canUndo();
    } catch { status(messages.local); }
  }

  function modal(name,body,foot='',opener) {
    if (!dialog) {
      dialog=document.createElement('dialog');
      dialog.className='qp-dialog';
      dialog.setAttribute('aria-labelledby','qp-dialog-title');
      dialog.addEventListener('click',handle);
      dialog.addEventListener('cancel',event=>{ if(busy)event.preventDefault(); });
      dialog.addEventListener('close',()=>{ if(origin?.isConnected)origin.focus(); });
      document.body.append(dialog);
    }
    if (opener) origin=opener;
    dialog.innerHTML=`<div class="qp-modal">
      <header><h2 tabindex="-1" id="qp-dialog-title">${name}</h2>${btn('close',icons.close,false,'aria-label="إغلاق"')}</header>
      <div class="qp-body">${body}<p data-qp-dialog-status role="status"></p></div>
      ${foot?`<footer class="qp-actions">${foot}</footer>`:''}</div>`;
    QabasActionDialog.present(dialog);
    dialog.querySelector('h2').focus({preventScroll:true});
  }
  function viewGuide(opener) {
    const steps=[
      ['افتح المنصة على جهازك الحالي','انتقل من «رحلة تقدمي» إلى «نقل تقدّمي التعليمي».','نقل تقدّمي التعليمي','device'],
      ['نزّل نسخة احتياطية',detail(source),'تنزيل نسخة احتياطية','send'],
      ['انقل الملف إلى جهازك الجديد','شارك ملف JSON بطريقة تختارها، أو انقله بواسطة وحدة تخزين متوافقة. قد تتطلب بعض طرق المشاركة اتصالًا أو خدمة خارجية.','Qabas-Progress-Backup.json','document'],
      ['افتح قَبَس على الجهاز الجديد','افتح رابط المنصة في متصفحك أو التطبيق المثبّت، ثم انتقل إلى «نقل تقدّمي التعليمي».','نقل تقدّمي التعليمي','device'],
      ['اختر النسخة الاحتياطية',detail(target)+' اضغط «استعادة نسخة احتياطية» واختر الملف.','استعادة نسخة احتياطية','restore'],
      ['راجع الملخص وأكّد الاستعادة','راجع البيانات التي ستُدمج مع إنجازاتك الحالية، ثم أكّد الاستعادة.','تأكيد الاستعادة','shield'],
      ['واصل تعلّمك','احتفظ بنسخة احتياطية من إنجازاتك في مكان آمن، خصوصًا قبل تغيير الجهاز أو مسح بيانات المتصفح.','واصل تعلّمك','help']
    ];
    const row=steps[guideStep];
    const picker=(side,selected)=>`<div class="qp-devices" role="group" aria-label="${side==='source'?'الجهاز الحالي':'الجهاز الجديد'}">
      ${devices.map(([id,label,icon])=>btn('device',icons[icon]+' '+label,false,`data-side="${side}" data-device="${id}" aria-pressed="${id===selected}"`)).join('')}</div>`;
    modal('كيف أنقل تقدّمي التعليمي؟',
      `<p>اختر الطريقة المناسبة لك، واتبع الخطوات البسيطة لتواصل تعلّمك على جهاز آخر.</p>
       <details class="qp-device-choice" ${guideStep===0?'open':''}><summary>ما نوع جهازك؟</summary>
       <p>الجهاز الذي يحفظ تقدّمك</p>${picker('source',source)}<p>الجهاز الذي ستنتقل إليه</p>${picker('target',target)}</details>
       <div class="qp-progress"><span>الخطوة ${number.format(guideStep+1)} من ${number.format(steps.length)}</span>
       <progress max="${steps.length}" value="${guideStep+1}" aria-label="تقدّم الدليل"></progress></div>
       <h3>${row[0]}</h3><p>${row[1]}</p>
       <figure class="qp-example" aria-label="رسم لخطوة الدليل">${icons[row[3]]}
       <strong ${guideStep===2?'dir="ltr"':''}>${row[2]}</strong></figure>`,
      btn('previous','السابق',false,guideStep===0?'disabled':'')+
      (guideStep===steps.length-1?btn('close','إنهاء',true):btn('next','التالي',true)),opener);
  }
  function setBusy(value) {
    busy=value;
    section?.setAttribute('aria-busy',String(value));
    if (dialog?.open) {
      dialog.setAttribute('aria-busy',String(value));
      dialog.querySelectorAll('button').forEach(button=>button.disabled=value);
    }
  }
  async function saveFile(sharing) {
    if (busy) return;
    const current=visit;
    setBusy(true);
    status('');
    try {
      const {text,name}=await progress().createBackup();
      if(current!==visit) return;
      const file=new File([text],name,{type:'application/json'});
      if (sharing && !parent() && navigator.canShare?.({files:[file]})) {
        await navigator.share({files:[file]});
      } else {
        const url=URL.createObjectURL(file), link=document.createElement('a');
        link.href=url;link.download=name;
        document.body.append(link);
        link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30000);
      }
      if(current===visit) status('تم إنشاء نسختك الاحتياطية بنجاح.');
    } catch(error) {
      if (current===visit && error.name!=='AbortError') status(messages[error.code]||messages.local);
    } finally { if(current===visit) setBusy(false); }
  }
  async function preview(file) {
    if (!file||busy) return;
    const current=visit;
    setBusy(true);status('جارٍ التحقق من النسخة الاحتياطية…');
    try {
      const parsed=await progress().openBackup(file);
      if(current!==visit) return;
      pending=parsed;
      status('');
      setBusy(false);
      modal('معاينة التقدّم التعليمي',
        `<p>تاريخ النسخة ${date.format(new Date(pending.created))}</p>${metrics(progress().summary(pending.data))}
         <p>سيُدمج هذا التقدّم مع إنجازاتك الحالية دون حذفها.</p>
         ${pending.skipped?`<p>بيانات غير متوافقة ${number.format(pending.skipped)}.</p>`:''}`,
        btn('confirm','تأكيد الاستعادة',true)+btn('close','إلغاء'),buttonOf('choose'));
    } catch(error) {
      if(current!==visit) return;
      pending=null;status(messages[error.code]||messages.local);setBusy(false);
    }
  }
  async function confirmRestore() {
    if (!pending||busy) return;
    const entry=pending, current=visit;
    setBusy(true);
    const notice=dialog.querySelector('[data-qp-dialog-status]');
    notice.textContent='جارٍ دمج التقدّم…';
    try {
      const result=await progress().restore(entry.data);
      if(current!==visit) return;
      pending=null;setBusy(false);refresh();
      modal(result.added?'تمت استعادة تقدّمك بنجاح!':'إنجازات هذه النسخة محفوظة بالفعل',
        `<p>إنجازاتك ترافقك أينما كنت. واصل تعلّمك نحو التميّز.</p>
        <ul class="qp-metrics"><li>أُضيفت سجلات ${number.format(result.added)}</li>
        <li>سجلات موجودة ${number.format(result.existing)}</li>
        ${entry.skipped?`<li>سجلات غير متوافقة ${number.format(entry.skipped)}</li>`:''}
        ${result.games?`<li>افتح اللعبة واختر «استخدام التقدّم المنقول» في ملف اللعب الذي تختاره.</li>`:''}</ul>`,
        btn('continue',parent()?'عرض رحلة تقدّم ابني':'واصل تعلّمك',true)+btn('home','العودة إلى المنصة'));
    } catch(error) {
      if(current!==visit) return;
      setBusy(false);
      QabasActionDialog.notify(notice,messages[error.code]||messages.local,'danger');
    }
  }
  async function confirmUndo() {
    if (busy) return;
    const current=visit;
    setBusy(true);
    try {
      await progress().undo();
      if(current!==visit) return;
      setBusy(false);dialog.close();refresh();
      status('تم التراجع عن آخر استعادة.');
    } catch(error) {
      if(current!==visit) return;
      setBusy(false);
      QabasActionDialog.notify(dialog.querySelector('[data-qp-dialog-status]'),messages[error.code]||messages.local,'danger');
    }
  }
  function handle(event) {
    const control=event.target.closest('[data-qp-action]');
    if (!control||busy) return;
    switch(control.dataset.qpAction) {
      case 'guide': guideStep=0;source=currentDevice();target='';viewGuide(control);break;
      case 'next': guideStep++;viewGuide();break;
      case 'previous': guideStep--;viewGuide();break;
      case 'device': {
        const {side,device}=control.dataset;
        if(side==='source')source=device;else target=device;
        control.parentElement.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===control)));
        break;
      }
      case 'download': saveFile(false);break;
      case 'share': saveFile(true);break;
      case 'choose': section.querySelector('[data-qp-file]').click(); break;
      case 'confirm': confirmRestore();break;
      case 'close': pending=null;dialog.close();break;
      case 'undo': modal('التراجع عن آخر استعادة','<p>هل تريد العودة إلى حالة التقدّم قبل آخر استعادة؟ سيتم الحفاظ على أي تقدّم أحدث عبر إيقاف التراجع إذا تغيّرت السجلات.</p>',
        btn('confirm-undo','تأكيد التراجع',true)+btn('close','إلغاء'),control);break;
      case 'confirm-undo': confirmUndo();break;
      case 'continue': {
        if(parent()){dialog.close();goPage('progress');break;}
        const {data:saved}=progress().collect();
        const path=saved.resume?.path||saved.subject;
        dialog.close();goPage(path?'qb-desk-'+path:'training');break;
      }
      case 'home': dialog.close();goHome();break;
    }
  }
  function connect(openGuide=false) {
    section=document.querySelector('.qp-transfer');
    if (!section) return;
    section.addEventListener('click',handle);
    const file=section.querySelector('[data-qp-file]');
    file.addEventListener('change',()=>{const item=file.files[0];file.value='';preview(item);});
    refresh();
    if(openGuide) buttonOf('guide').click();
  }
  function reset() {
    pending=null;
    if(dialog?.open) dialog.close();
    if(section?.isConnected) refresh();
  }
  function disconnect() {
    visit++;
    section=pending=origin=null;
    busy=false;
    if(dialog?.open) dialog.close();
    dialog?.replaceChildren();
  }
  globalThis.QabasProgressView=Object.freeze({markup,connect,reset,disconnect});
})();
