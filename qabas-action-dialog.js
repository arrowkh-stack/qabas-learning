(() => {
  const meanings={
    check:'positive', resume:'positive', next:'positive',
    skip:'guidance', hint:'guidance',
    submit:'document', save:'document', print:'document', download:'document', upload:'document', share:'document',
    close:'neutral', back:'neutral', view:'neutral', edit:'neutral', copy:'neutral',
    settings:'neutral', search:'neutral', more:'neutral', pause:'neutral', sound:'neutral', map:'neutral', report:'neutral',
    delete:'danger', cancel:'danger', stop:'danger', restart:'neutral',
  };
  const names=[
    [/^(?:نعم،\s*)?(?:إلغاء|ألغ|إتلاف|تجاهل)/u,'cancel'],
    [/^(?:نعم،\s*)?(?:حذف|احذف|مسح|امسح)/u,'delete'],
    [/^(?:تسليم|سلم|أرسل الإجابة|إرسال الإجابة)/u,'submit'],
    [/^(?:تنزيل|نزل|تحميل|صدر|تصدير)/u,'download'],
    [/^(?:طباعة|اطبع)/u,'print'],[/^(?:استيراد|استورد|استعادة|رفع ملف)/u,'upload'],
    [/^(?:حفظ|احفظ|سجل الملاحظة)/u,'save'],
    [/^(?:تخط|تجاوز)/u,'skip'],[/تلميح|مساعدة على الحل/u,'hint'],
    [/^(?:تأكيد|أكد|تحقق من الإجابة|إضافة إلى|فهمت طريقة اللعب)/u,'check'],
    [/^(?:نعم،\s*)?(?:ابدأ من جديد|أبدأ من جديد|بدء محاولة جديدة|بدء الجولة من جديد)/u,'restart'],
    [/^(?:حل تمرين|ابدأ|أبدأ|بدء|استئناف|استأنف|تابع|أكمل|متابعة|واصل|شغل)/u,'resume'],
    [/^(?:السؤال التالي|المرحلة التالية|الخطوة التالية|التالي|استنتج|أظهر الخطوة)/u,'next'],
    [/^(?:السؤال السابق|المرحلة السابقة|الخطوة السابقة|السابق|رجوع|عودة|العودة|عد إلى)/u,'back'],
    [/^(?:إغلاق|أغلق|تم$)/u,'close'],[/^(?:إعادة|أعد|جرب مرة أخرى)/u,'restart'],
    [/^المزيد من الإجراءات/u,'more'],
    [/^(?:الصوت|صوت اللعبة|كتم الصوت|شغل الصوت|فعل صوت)/u,'sound'],
    [/^(?:الخريطة|مسار |اختيار مسار)/u,'map'],[/^(?:واجهت مشكلة|أبلغ عن)/u,'report'],
    [/^(?:إعدادات|الضبط|تخصيص|خيارات|ملء الشاشة)/u,'settings'],
    [/^(?:بحث|البحث|ابحث)/u,'search'],[/^(?:معاينة|عرض|استعرض|افتح التقرير)/u,'view'],
    [/^(?:نسخ|انسخ)/u,'copy'],[/^(?:تعديل|عدل)/u,'edit'],[/^(?:مشاركة|شارك)/u,'share'],
    [/^(?:إيقاف مؤقت|أوقف مؤقت)/u,'pause']
  ];
  const excluded='.role-card,.q-lab-card,[data-device],.qb-choice-card,.qview-option,.quiz-option,.choice,.answer,.game-choice,.qabas-float-action,.qabas-theme-control *,[data-phase-target],[data-drawing-point],[data-lesson-picker-option],[data-qlm="phase"],[role="tab"],[role="option"],.controls *,[hidden]';
  const selector='button,a.btn,a[download],a[data-action-icon],a[data-action-kind],.qdoc-actions > a';
  const managedIcon='svg.qabas-action-icon[data-managed-action]';
  const authoredIcon='svg:not([data-managed-action]),.qabas-art,.qabas-icon-tile,[data-qabas-icon],img';
  const glyphs={
    close:'×✕✖✗❌',cancel:'×✕✖✗❌',check:'✓✔☑✅',
    back:'←→↩↪',next:'←→➜➔',skip:'⏭⏩',restart:'↻↺⟳⟲',
    download:'↓⇩⬇⤓',upload:'↑⇧⬆⤒'
  };

  function removeLegacyGlyph(control,kind) {
    if(!Object.hasOwn(glyphs,kind)) return false;
    const edge='['+glyphs[kind]+']\uFE0F?';
    const prefix=new RegExp('^\\s*'+edge+'(?:\\s+|$)','u');
    const suffix=new RegExp('(?:\\s+|^)'+edge+'\\s*$','u');
    const standalone=new RegExp('^\\s*'+edge+'\\s*$','u');
    let removed=false;
    for(const node of [...control.childNodes]) {
      if(node.nodeType===Node.TEXT_NODE) {
        const text=node.textContent.replace(prefix,'').replace(suffix,'');
        if(text!==node.textContent) {
          node.textContent=text.trim()?text:'';
          removed=true;
        }
      } else if(node.matches?.('span[aria-hidden="true"]') && !node.childElementCount &&
        standalone.test(node.textContent)) {
        node.remove();
        removed=true;
      }
    }
    return removed;
  }

  function decorateControl(control) {
    if(control.matches(excluded)) return;
    const label=(control.getAttribute('aria-label')||control.textContent).trim().replace(/^[^\p{L}\p{N}]+/u,'').replace(/[\u064b-\u065f\u0670ـ]/gu,'');
    const explicit=control.dataset.actionKind;
    const managed=[...control.querySelectorAll(managedIcon)];
    const authored=control.querySelector(authoredIcon);
    const inferred=names.find(([rule])=>rule.test(label))?.[1];
    const icon=explicit||inferred||control.dataset.actionIcon||
      authored?.dataset.iconAction;
    if((!Object.hasOwn(meanings,icon)&&!control.classList.contains('btn')) || !label) {
      if(control.hasAttribute('data-qabas-action')) {
        delete control.dataset.qabasAction;
        delete control.dataset.qabasProminence;
      }
      managed.forEach(node=>node.remove());
      return;
    }
    const intent=control.dataset.actionIntent||
      (control.dataset.actionTone==='danger'?'danger':meanings[icon]||'neutral');
    const prominent=control.dataset.actionPriority==='primary'||(!control.dataset.actionPriority&&
      (control.matches('.primary,.qabas-confirm-answer,#nextChallenge')||['check','resume'].includes(icon)||control.type==='submit')&&
      intent!=='danger');
    if(control.dataset.qabasAction!==intent)control.dataset.qabasAction=intent;
    const priority=prominent?'primary':'secondary';
    if(control.dataset.qabasProminence!==priority)control.dataset.qabasProminence=priority;
    const removed=removeLegacyGlyph(control,icon);
    const retained=authored?null:managed.find(node=>node.dataset.iconAction===icon);
    managed.filter(node=>node!==retained).forEach(node=>node.remove());
    if(authored||retained||!icon||(!removed&&!explicit&&!managed.length&&!control.textContent.trim()))return;
    const markup=QabasIcons.action(icon);
    if(markup) {
      control.insertAdjacentHTML('afterbegin',markup);
      control.firstElementChild.setAttribute('data-managed-action','');
    }
  }
  function decorate(root) {
    if(root.matches?.(selector))decorateControl(root);
    root.querySelectorAll?.(selector).forEach(decorateControl);
  }
  function observe() {
    decorate(document);
    new MutationObserver(records=>{
      const controls=new Set();
      for (const record of records) {
        const host=(record.target.nodeType===1?record.target:record.target.parentElement)?.closest(selector);
        if(host)controls.add(host);
        for(const node of record.addedNodes) {
          if(node.nodeType!==1)continue;
          if(node.matches(selector))controls.add(node);
          node.querySelectorAll(selector).forEach(control=>controls.add(control));
        }
      }
      for(const control of controls)if(control.isConnected)decorateControl(control);
    }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['aria-label','data-action-icon','data-action-kind','data-action-intent','data-action-priority','data-action-tone','hidden']});
  }
  globalThis.QabasActions=Object.freeze({decorate});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe,{once:true});
  else observe();

  function present(dialog) {
    dialog.classList.add('qabas-modal-surface');
    decorate(dialog);
    if(!dialog.open) dialog.showModal();
  }
  function notify(node,text,tone='notice') {
    node.dataset.actionTone=tone;
    node.replaceChildren();
    if(text) {
      node.insertAdjacentHTML('afterbegin',QabasIcons.action(tone==='positive'?'check':tone==='danger'?'warning':'info'));
      node.append(document.createTextNode(text));
    }
  }
  let active;
  function open({title,message='',body,safe='رجوع',accept='تأكيد',tone='positive',icon='check',
    safeIcon='back',primary='safe',className='',trigger=document.activeElement,parent=document.body,
    onAccept,onClose}) {
    if(active?.isConnected&&active.open) return null;
    const dialog=document.createElement('dialog');
    dialog.className='qdoc-dialog qabas-action-dialog '+className;
    dialog.dataset.defaultAction=primary;
    dialog.dir='rtl';
    dialog.setAttribute('aria-labelledby','qabas-action-title');
    dialog.setAttribute('aria-describedby','qabas-action-description');
    dialog.innerHTML='<form method="dialog"><h2 id="qabas-action-title"></h2>'+
      '<div id="qabas-action-description"></div><p data-action-error role="alert" hidden></p>'+
      '<div class="qdoc-actions"><button type="button" class="qabas-action-safe" data-cancel></button>'+
      '<button type="button" class="qabas-action-accept" data-accept></button></div></form>';
    dialog.querySelector('form').addEventListener('submit',event=>event.preventDefault());
    const heading=dialog.querySelector('h2');
    heading.insertAdjacentHTML('afterbegin',QabasIcons.action(tone==='positive'?icon:'warning'));
    heading.append(document.createTextNode(title));
    const explanation=dialog.querySelector('#qabas-action-description');
    if(message) {
      const paragraph=document.createElement('p');
      paragraph.textContent=message;
      explanation.append(paragraph);
    }
    if(body) explanation.append(body);
    const cancel=dialog.querySelector('[data-cancel]'), confirm=dialog.querySelector('[data-accept]');
    cancel.textContent=safe;
    cancel.dataset.actionIcon=safeIcon;
    cancel.dataset.actionPriority=primary==='safe'?'primary':'secondary';
    confirm.textContent=accept;
    confirm.dataset.actionIcon=icon;
    if(icon!=='check'&&Object.hasOwn(meanings,icon))confirm.dataset.actionKind=icon;
    confirm.dataset.actionTone=tone;
    confirm.dataset.actionPriority=primary==='accept'?'primary':'secondary';
    (primary==='accept'?confirm:cancel).autofocus=true;
    dialog.addEventListener('cancel',event=>{if(confirm.disabled) event.preventDefault();});
    dialog.addEventListener('close',()=>{
      if(active===dialog) active=null;
      dialog.remove();
      if(trigger?.isConnected) trigger.focus({preventScroll:true});
      onClose?.(dialog.returnValue==='accept');
    },{once:true});
    cancel.onclick=()=>dialog.close();
    confirm.onclick=async()=>{
      if(confirm.disabled) return;
      cancel.disabled=confirm.disabled=true;
      const error=dialog.querySelector('[data-action-error]');
      try {
        if(!onAccept || await onAccept(dialog,error)!==false) {
          if(dialog.open) dialog.close('accept');
        }
      } catch {
        error.hidden=false;
        notify(error,'تعذّر تنفيذ الإجراء. حاول مرة أخرى.','danger');
      } finally {
        cancel.disabled=confirm.disabled=false;
      }
    };
    parent.append(dialog);
    active=dialog;
    present(dialog);
    (primary==='accept'?confirm:cancel).focus({preventScroll:true});
    return dialog;
  }
  function ask(options) {
    return new Promise(resolve=>{
      if(!open({...options,onClose:resolve})) resolve(false);
    });
  }
  globalThis.QabasActionDialog=Object.freeze({open,ask,present,notify,decorate});
})();
