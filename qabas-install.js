(() => {
  const script=document.currentScript;
  const logo=new URL('./icons/qabas-192.png',script.src).href;
  const site=location.protocol==='file:'?'https://arrowkh-stack.github.io/qabas-learning/':new URL('./',script.src).href;
  const icons={
    apple:'<path d="M16.3 2c.2 1.3-.4 2.6-1.2 3.5-.8 1-2 1.5-3.1 1.4-.1-1.2.4-2.4 1.2-3.3.8-.9 2-1.5 3.1-1.6ZM19.1 18.2c-.9 1.5-2 3.4-3.5 3.4-1.4 0-1.9-.9-3.6-.9s-2.2.9-3.7.9c-1.4 0-2.5-1.7-3.5-3.2-2.4-3.7-2.6-7.2-1-9.6 1.1-1.5 2.8-2.3 4.3-2.3 1.6 0 2.6.8 3.9.8 1.3 0 2.2-.8 3.9-.8 1.4 0 2.9.7 4 2-3.6 2-3.1 7.2.6 8.5-.4.9-.8 1.6-1.4 2.2Z" fill="currentColor" stroke="none"/>',
    android:'<path d="m6 7-2-3m14 3 2-3M3 17a9 9 0 0 1 18 0v2H3Z"/><circle cx="8.5" cy="13" r=".7"/><circle cx="15.5" cy="13" r=".7"/>',
    computer:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    windows:'<path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z" fill="currentColor" stroke="none"/>',
    safari:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
    chrome:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 8.5h8m-5 5.2-4 7m-2-7.1-4.2-7.3"/>',
    share:'<path d="M7 9H5v12h14V9h-2m-5 6V3m-4 4 4-4 4 4"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    menu:'<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    install:'<path d="M5 14v5h14v-5M12 3v12m-4-4 4 4 4-4"/>',
    add:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8m-4-4v8"/>',
    dock:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M6 15h12"/>',
    close:'<path d="m6 6 12 12m0-12L6 18"/>',
    next:'<path d="m15 5-7 7 7 7"/>',
    back:'<path d="m9 5 7 7-7 7"/>'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  const latin=text=>`<bdi lang="en" dir="ltr">${text}</bdi>`;
  const label=(ar,en)=>`<span>${ar}</span><small>${latin(en)}</small>`;
  const number=new Intl.NumberFormat('ar-BH-u-nu-arab');
  const devices=[
    {id:'apple',name:'أجهزة Apple',detail:'iPhone وiPad',icon:'apple'},
    {id:'android',name:'أجهزة Android',detail:'الهواتف والأجهزة اللوحية',icon:'android'},
    {id:'computer',name:'أجهزة الحاسوب',detail:'Windows وMac',icon:'computer'}
  ];
  const computers=[
    {id:'windows',name:'Windows',detail:'Chrome أو Edge',icon:'windows'},
    {id:'mac',name:'Mac',detail:'Safari',icon:'apple'}
  ];
  const guides={
    apple:[
      ['افتح قَبَس في Safari','افتح متصفح Safari على iPhone أو iPad، ثم انتقل إلى رابط المنصة.','safari'],
      ['افتح المشاركة','اضغط أيقونة المشاركة (Share). على iPhone قد تكون في شريط الأدوات العلوي أو السفلي، أو داخل قائمة الصفحة (Page Menu / More). على iPad ابحث عنها في شريط Safari، تحت «المزيد» عند الحاجة.','apple-share'],
      ['أضف قَبَس إلى الشاشة الرئيسية','مرّر قائمة المشاركة واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen). إن لم يظهر الخيار على iPhone، ابحث عنه في «تعديل الإجراءات» (Edit Actions) إن ظهر.','apple-home'],
      ['فعّل فتح كتطبيق ويب','شغّل «فتح كتطبيق ويب» (Open as Web App) إن ظهر الخيار. إذا لم يظهر في إصدارك، تابع إلى «إضافة».','apple-toggle'],
      ['اضغط إضافة','راجع اسم التطبيق، ثم اضغط «إضافة» (Add).','apple-add'],
      ['افتح قَبَس من الشاشة الرئيسية','بعد الإضافة، ابحث عن أيقونة قَبَس على الشاشة الرئيسية واضغط عليها.','home']
    ],
    android:[
      ['افتح قَبَس في Google Chrome','افتح Chrome على هاتفك أو جهازك اللوحي، ثم انتقل إلى رابط المنصة.','chrome'],
      ['افتح قائمة النقاط الثلاث','اضغط «المزيد» (More ⋮) بجانب شريط العنوان.','android-menu'],
      ['اختر تثبيت التطبيق','اختر «تثبيت التطبيق» (Install app) أو «إضافة إلى الشاشة الرئيسية» (Add to Home Screen). في بعض الإصدارات، افتح «التثبيت وإنشاء اختصار» (Install and create shortcut)، ثم اختر «تثبيت».','android-install'],
      ['أكّد التثبيت','في نافذة Chrome، اضغط «تثبيت» (Install) إن ظهر ثم اتبع ما يعرضه المتصفح.','confirm'],
      ['افتح قَبَس من الأيقونة','بعد التثبيت، ابحث عن قَبَس على الشاشة الرئيسية أو في قائمة التطبيقات.','home']
    ],
    windows:[
      ['افتح قَبَس في Chrome أو Edge','افتح رابط المنصة في Google Chrome أو Microsoft Edge على Windows.','windows-open'],
      ['اختر تثبيت التطبيق','اضغط رمز التثبيت بجانب شريط العنوان إن ظهر. في Chrome، ابحث عن «تثبيت الصفحة كتطبيق» (Install page as app) ضمن «البث والحفظ والمشاركة» (Cast, save and share). في Edge، ابحث عن «التطبيقات» (Apps) ضمن «المزيد من الأدوات» (More tools) إن لزم، ثم اختر «تثبيت هذا الموقع كتطبيق».','windows-install'],
      ['أكّد التثبيت','اضغط «تثبيت» (Install) في نافذة المتصفح. يمكنك فتح قَبَس من قائمة «ابدأ» بعد إضافته.','confirm']
    ],
    mac:[
      ['افتح قَبَس في Safari','افتح رابط المنصة في Safari على macOS Sonoma 14 أو إصدار أحدث يدعم تطبيقات الويب في Safari.','safari'],
      ['افتح قائمة ملف','من شريط قوائم Mac في أعلى الشاشة اختر «ملف» (File).','mac-file'],
      ['اختر إضافة إلى Dock','اختر «إضافة إلى Dock» (Add to Dock). يمكنك أيضًا الوصول إليها من زر المشاركة في شريط Safari إن ظهر.','mac-dock'],
      ['أكّد الإضافة','راجع اسم التطبيق، ثم اضغط «إضافة» (Add). بعد الإضافة، افتح قَبَس من Dock أو Spotlight.','mac-add']
    ]
  };
  const diagramRow=(ar,en,glyph,active=false)=>`<div class="qi-diagram-row${active?' qi-target':''}">${icon(glyph)}${label(ar,en)}</div>`;
  const miniLogo=()=>`<img src="${logo}" alt="" width="44" height="44">`;
  const toolbar=(browser,glyph,active)=>`<div class="qi-diagram-toolbar">${icon(browser)}<span class="qi-address">${latin('arrowkh-stack.github.io')}</span><span class="qi-diagram-icon${active?' qi-target':''}">${icon(glyph)}</span></div>`;
  const frame=(caption,inside)=>`<div class="qi-diagram-frame"><small class="qi-diagram-caption">${caption}</small>${inside}</div>`;
  const confirm=(ar,en)=>frame('نافذة التأكيد',`<div class="qi-diagram-app">${miniLogo()}<strong>قَبَس للتعلّم</strong></div>${diagramRow(ar,en,'add',true)}`);
  const illustrations={
    safari:()=>frame('Safari',toolbar('safari','share',false)+diagramRow('متصفح Safari','Safari','safari',true)),
    'apple-share':()=>frame('iPhone · قائمة الصفحة',toolbar('safari','more',true)+diagramRow('المشاركة','Share','share',true))+
      frame('iPhone · شريط الأدوات السفلي',toolbar('safari','share',true))+
      frame('iPad · شريط الأدوات',toolbar('safari','share',true)+diagramRow('المزيد عند الحاجة','More','more')),
    'apple-home':()=>frame('قائمة المشاركة',diagramRow('إضافة إلى المفضلة','Add to Favorites','add')+diagramRow('إضافة إلى الشاشة الرئيسية','Add to Home Screen','add',true)),
    'apple-toggle':()=>frame('إضافة إلى الشاشة الرئيسية',`<div class="qi-diagram-app">${miniLogo()}<strong>قَبَس للتعلّم</strong></div><div class="qi-diagram-row qi-target">${label('فتح كتطبيق ويب','Open as Web App')}<span class="qi-diagram-switch"></span></div>`),
    'apple-add':()=>confirm('إضافة','Add'),
    home:()=>frame('الشاشة الرئيسية أو قائمة التطبيقات',`<div class="qi-launcher"><i></i><div class="qi-target">${miniLogo()}<span>قَبَس</span></div><i></i></div>`),
    chrome:()=>frame('Google Chrome',toolbar('chrome','menu',false)+diagramRow('متصفح Chrome','Chrome','chrome',true)),
    'android-menu':()=>frame('شريط عنوان Chrome',toolbar('chrome','menu',true)+diagramRow('المزيد','More ⋮','menu',true)),
    'android-install':()=>frame('قائمة Chrome',diagramRow('التثبيت وإنشاء اختصار','Install and create shortcut','install')+
      diagramRow('تثبيت التطبيق','Install app','install',true)+diagramRow('إضافة إلى الشاشة الرئيسية','Add to Home Screen','add')),
    confirm:()=>confirm('تثبيت','Install'),
    'windows-open':()=>frame('Windows',diagramRow('متصفح Chrome','Google Chrome','chrome',true)+diagramRow('متصفح Edge','Microsoft Edge','computer',true)),
    'windows-install':()=>frame('شريط العنوان',toolbar('chrome','install',true))+frame('قائمة المتصفح',
      diagramRow('تثبيت الصفحة كتطبيق','Install page as app','chrome',true)+diagramRow('تثبيت هذا الموقع كتطبيق','Install this site as an app','install',true)),
    'mac-file':()=>frame('شريط قوائم Mac',diagramRow('ملف','File','apple',true)+diagramRow('إضافة إلى Dock','Add to Dock','dock')),
    'mac-dock':()=>frame('قائمة ملف',diagramRow('إضافة إلى Dock','Add to Dock','dock',true)),
    'mac-add':()=>confirm('إضافة','Add')
  };

  const ua=navigator.userAgent;
  const platform=navigator.userAgentData?.platform || navigator.platform || '';
  const mobileApple=/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && navigator.maxTouchPoints>1);
  const current=mobileApple?'apple':/Android/i.test(ua+' '+platform)?'android':
    /Windows|Win32|Win64/i.test(ua+' '+platform)?'windows':/Mac/i.test(ua+' '+platform)?'mac':null;
  const inApp=window.self!==window.top || /Teams|WhatsApp|; wv\)|\bWebView\b|FBAN|FBAV|Instagram/i.test(ua);
  let offer, installing=false, confirmed=false, message='', dialog, trigger;
  let path='devices', index=0, all=false;
  const runningAsApp=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;

  addEventListener('beforeinstallprompt',event=>{
    if (typeof event.prompt!=='function') return;
    event.preventDefault();
    offer=event;
    updateInstall();
  });
  addEventListener('appinstalled',event=>{
    if (!event.isTrusted) return;
    confirmed=true;
    offer=null;
    message='أكّد المتصفح تثبيت تطبيق قَبَس.';
    updateInstall();
  });

  function updateInstall() {
    if (!dialog) return;
    const install=dialog.querySelector('[data-install-action="native"]');
    if (!install) return;
    install.hidden=!offer || installing || confirmed || runningAsApp();
    dialog.querySelector('.qi-status').textContent=message || (runningAsApp()?'أنت تستخدم قَبَس في نافذة التطبيق.':'');
  }

  async function installNow() {
    if (!offer || installing || confirmed || runningAsApp()) return;
    const event=offer;
    offer=null;
    installing=true;
    message='';
    try {
      const result=await event.prompt();
      if (!confirmed) message=(result?.outcome || (await event.userChoice)?.outcome)==='accepted'
        ?'تابع ما يعرضه المتصفح لإكمال التثبيت.':'يمكنك متابعة خطوات التثبيت اليدوي.';
    } catch {
      if (!confirmed) message='لم يتمكن المتصفح من فتح نافذة التثبيت. جرّب الخطوات اليدوية.';
    } finally {
      installing=false;
      const restoreFocus=dialog.hasAttribute('open') && document.activeElement?.matches('[data-install-action="native"]');
      updateInstall();
      if (restoreFocus) dialog.querySelector('#qi-heading').focus();
    }
  }

  const button=(action,text,options='')=>`<button type="button" data-install-action="${action}" ${options}>${text}</button>`;
  const currentBadge=id=>id===current || (id==='computer' && ['windows','mac'].includes(current))
    ?'<span class="qi-current">جهازك الحالي</span>':'';
  const deviceArtwork={apple:'apple-device',android:'android-device',computer:'system',windows:'system',safari:'apple-device'};
  const choices=items=>`<div class="qi-choices">${items.map(item=>button('choose',`${QabasIcons.html(deviceArtwork[item.icon]) || icon(item.icon)}<strong>${item.name}</strong>
    <span>${item.detail}</span>${currentBadge(item.id)}`,`class="qi-choice" data-device="${item.id}"`)).join('')}</div>`;
  const help=()=>`<details class="qi-help" ${inApp?'open':''}><summary>فتحت قَبَس من داخل تطبيق آخر؟</summary>
    <p>في Microsoft Teams أو WhatsApp، افتح قائمة الرابط أو قائمة المتصفح الداخلي وابحث عن «فتح في المتصفح» (Open in browser). إذا لم يظهر الخيار، انسخ الرابط والصقه في Safari على أجهزة Apple وMac، أو Chrome على Android، أو Chrome/Edge على Windows.</p>
    ${button('copy','نسخ رابط المنصة','class="qi-secondary"')}
    <input class="qi-copy-link" aria-label="رابط منصة قَبَس" readonly dir="ltr" value="${site}" hidden>
    <span class="qi-copy-status" role="status"></span></details>`;
  const finish=()=>`<div class="qi-finish">${miniLogo()}<div><h3>قَبَس معك أينما كنت</h3>
    <p>بعد إتمام التثبيت، يمكنك الوصول إلى منصة قَبَس مباشرةً من أيقونة التطبيق على جهازك.</p></div>
    <div class="qi-buttons">${button('close','العودة إلى المنصة','class="qi-primary"')}
    ${button('reset','إعادة عرض الخطوات','class="qi-secondary"')}</div></div>`;
  const step=(entry,i,total)=>`<section class="qi-step" aria-labelledby="qi-step-${i}">
    <div class="qi-instruction">${all?`<p class="qi-step-number">الخطوة ${number.format(i+1)} من ${number.format(total)}</p>`:''}
    <h3 id="qi-step-${i}" tabindex="-1">${entry[0]}</h3><p>${entry[1]}</p></div>
    <figure class="qi-illustration" aria-label="رسم توضيحي للخطوة، يحدّد الإطار الذهبي موضع الضغط">
    ${illustrations[entry[2]]()}</figure></section>`;

  function render(focus='heading') {
    const picking=path==='devices' || path==='computer';
    const steps=guides[path];
    const device=[...devices,...computers].find(item=>item.id===path);
    const title=path==='devices'?'قَبَس... أقرب إليك':path==='computer'?'اختر نظام الحاسوب':'تثبيت قَبَس على '+device.name;
    dialog.innerHTML=`<div class="qi-shell">
      <header class="qi-header">${miniLogo()}<div><h2 id="qi-heading" tabindex="-1">${title}</h2>
      ${path==='devices'?'<p>اختر نوع جهازك، واتبع الخطوات لتثبيت تطبيق قَبَس بكل سهولة.</p>':''}</div>
      ${button('close',icon('close'),'class="qi-close" aria-label="إغلاق دليل التثبيت"')}</header>
      <div class="qi-main">
      <div class="qi-native">${button('native',QabasIcons.html('install')+' تثبيت الآن','class="qi-primary" hidden')}<p class="qi-status" role="status"></p></div>
      ${picking?choices(path==='devices'?devices:computers):`
        <div class="qi-progress"><span>${all?'جميع الخطوات':`الخطوة ${number.format(index+1)} من ${number.format(steps.length)}`}</span>
        <progress aria-label="تقدّم دليل التثبيت" max="${steps.length}" value="${all?steps.length:index+1}"></progress></div>
        <div class="qi-steps">${all?steps.map((entry,i)=>step(entry,i,steps.length)).join(''):step(steps[index],index,steps.length)}</div>`}
      ${steps && (all || index===steps.length-1)?finish():''}
      ${help()}</div>
      ${path==='devices'?'':`<footer class="qi-footer">
        <div class="qi-buttons">${button('devices','تغيير نوع الجهاز','class="qi-secondary"')}
        ${picking?'':button('all',all?'عرض خطوة واحدة':'عرض جميع الخطوات','class="qi-secondary" aria-pressed="'+all+'"')}</div>
        ${picking || all?'':`<div class="qi-buttons">${button('previous',icon('back')+' السابق','class="qi-secondary" '+(index===0?'disabled':''))}
        ${button('next','التالي '+icon('next'),'class="qi-primary" '+(index===steps.length-1?'disabled':''))}</div>`}
      </footer>`}</div>`;
    updateInstall();
    if (dialog.hasAttribute('open')) {
      dialog.querySelector(focus==='step'?'.qi-step h3':'#qi-heading')?.focus({preventScroll:true});
      dialog.querySelector('.qi-main').scrollTop=0;
    }
  }

  async function copyLink() {
    const field=dialog.querySelector('.qi-copy-link'), status=dialog.querySelector('.qi-copy-status');
    try {
      await navigator.clipboard.writeText(site);
      status.textContent='نُسخ الرابط.';
    } catch {
      field.hidden=false;
      field.focus();
      field.select();
      status.textContent='انسخ الرابط المحدّد، ثم الصقه في المتصفح.';
    }
  }

  function close() {
    if (typeof dialog.close==='function') dialog.close();
    else {
      dialog.removeAttribute('open');
      trigger?.focus();
    }
  }

  function open(button) {
    if (!dialog) {
      dialog=document.createElement('dialog');
      dialog.className='qabas-install-guide';
      dialog.setAttribute('aria-labelledby','qi-heading');
      dialog.setAttribute('dir','rtl');
      dialog.addEventListener('close',()=>trigger?.isConnected && trigger.focus());
      dialog.addEventListener('click',event=>{
        const action=event.target.closest('[data-install-action]');
        if (!action) return;
        switch (action.dataset.installAction) {
          case 'close': close(); break;
          case 'native': installNow(); break;
          case 'copy': copyLink(); break;
          case 'choose':
            path=action.dataset.device; index=0; all=false;
            render(guides[path]?'step':'heading'); break;
          case 'next': index++; render('step'); break;
          case 'previous': index--; render('step'); break;
          case 'all': all=!all; render('step'); break;
          case 'reset': index=0; all=false; render('step'); break;
          case 'devices': path='devices'; index=0; all=false; render(); break;
        }
      });
      if (typeof dialog.showModal!=='function') {
        dialog.classList.add('qi-dialog-fallback');
        dialog.setAttribute('role','dialog');
        dialog.setAttribute('aria-modal','true');
        dialog.addEventListener('keydown',event=>{
          if (event.key==='Escape') { event.preventDefault(); close(); }
          if (event.key!=='Tab') return;
          const controls=[...dialog.querySelectorAll('button:not(:disabled),summary,input')].filter(control=>control.getClientRects().length);
          const first=controls[0], last=controls[controls.length-1];
          if ((event.shiftKey && document.activeElement===first) || (!event.shiftKey && document.activeElement===last)) {
            event.preventDefault();
            (event.shiftKey?last:first).focus();
          }
        });
      }
      document.body.append(dialog);
    }
    if (dialog.hasAttribute('open')) return;
    trigger=button;
    path='devices'; index=0; all=false;
    render();
    if (typeof dialog.showModal==='function') dialog.showModal();
    else dialog.setAttribute('open','');
    dialog.querySelector('#qi-heading').focus({preventScroll:true});
  }

  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-qabas-install]');
    if (button) open(button);
  });
})();
