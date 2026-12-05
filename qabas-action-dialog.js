(() => {
  const labels=[
    [/^(?:إغلاق|إلغاء|تم)$|^أغلق/u,'close'],[/حذف|مسح/u,'delete'],
    [/أعد|جديد|إعادة|استبدال/u,'restart'],[/تخط/u,'skip'],
    [/حفظ PDF|تنزيل/u,'download'],[/احفظ|حفظ|استعادة|تثبيت/u,'save'],
    [/طباعة/u,'print'],[/نسخ/u,'copy'],[/معاينة|عرض|استعرض/u,'view'],
    [/عودة|العودة|السابق|رجوع/u,'back'],[/استئناف|متابعة|ابدأ|واصل/u,'resume'],
    [/تسليم|تأكيد|اختيار|إنهاء/u,'check'],[/التالي/u,'next'],[/تعديل/u,'edit'],[/مشاركة|إرسال/u,'next']
  ];
  function decorate(dialog) {
    dialog.querySelectorAll('button:not([data-action-ready]), a.btn:not([data-action-ready])').forEach(control=>{
      const text=control.getAttribute('aria-label')||control.textContent.trim();
      const kind=control.dataset.actionIcon||labels.find(([pattern])=>pattern.test(text))?.[1];
      if(!kind) return;
      if(control.matches('.role-card,.qdoc-card,[data-device]')) return;
      const graphic=control.querySelector(':scope > svg');
      if(graphic&&!graphic.classList.contains('qabas-action-icon')) graphic.remove();
      if(control.querySelector('.qabas-art,.qabas-action-icon,img')) return;
      if(/^\s*[×✕✖☓]?\s*$/u.test(control.textContent)&&text) control.textContent=text;
      control.insertAdjacentHTML('afterbegin',QabasIcons.action(kind));
      control.dataset.actionReady='';
    });
  }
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
    confirm.textContent=accept;
    confirm.dataset.actionIcon=icon;
    confirm.dataset.actionTone=tone;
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
