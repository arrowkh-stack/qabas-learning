(() => {
  let origin;
  function toggle(button,enabled) {
    if(enabled)origin={y:scrollY};
    document.body.toggleAttribute('data-activity-focused',enabled);
    for (const control of document.querySelectorAll('[data-activity-focus]')) {
      control.setAttribute('aria-pressed',String(enabled));
      control.querySelector('span:last-child').textContent=enabled?'إنهاء التركيز':'وضع التركيز';
    }
    if(enabled){
      button.scrollIntoView({block:'nearest',behavior:'instant'});
    }else if(origin){
      scrollTo({top:origin.y,behavior:'instant'});
      origin=null;
    }
  }
  function markup() {
    const enabled=document.body.hasAttribute('data-activity-focused');
    return '<button class="btn secondary qb-no-print" type="button" data-activity-focus aria-pressed="'+enabled+'">'+
      QabasIcons.action('eye')+'<span>'+(enabled?'إنهاء التركيز':'وضع التركيز')+'</span></button>';
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-activity-focus]');
    if(button)toggle(button,!document.body.hasAttribute('data-activity-focused'));
    else if(event.target.closest('[data-close-topic]')&&origin)toggle(null,false);
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('dialog[open]'))return;
    const button=document.querySelector('[data-activity-focus][aria-pressed="true"]');
    if(button)toggle(button,false);
  });
  window.addEventListener('hashchange',()=>{
    origin=null;
    toggle(null,false);
  });
  globalThis.QabasActivityFocus=Object.freeze({markup});
})();
