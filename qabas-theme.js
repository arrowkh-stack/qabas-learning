(() => {
  const key='qabas-appearance';
  const modes=['light','dark','system'];
  const labels={light:'الوضع النهاري',dark:'الوضع الليلي',system:'الوضع التلقائي'};
  const icons={
    light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    dark:'<path d="M20.5 15.3A8.8 8.8 0 0 1 8.7 3.5 8.8 8.8 0 1 0 20.5 15.3Z"/>',
    system:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'
  };
  const device=window.matchMedia('(prefers-color-scheme: dark)');
  const root=document.documentElement;
  const themeColor=document.querySelector('meta[name="theme-color"]');
  const lightColor=themeColor?.content;
  let mode='light', trigger, tip;
  const choices=new Map();
  try {
    const saved=localStorage.getItem(key);
    if (modes.includes(saved)) mode=saved;
  } catch { /* Keep the selection for this tab if storage is unavailable. */ }

  function apply() {
    root.dataset.themeMode=mode;
    root.dataset.theme=mode==='system'?(device.matches?'dark':'light'):mode;
    if (themeColor) themeColor.content=root.dataset.theme==='dark'?'#101f29':lightColor;
    if (!trigger) return;
    trigger.querySelector('svg').innerHTML=icons[mode];
    trigger.setAttribute('aria-label','تغيير المظهر، '+labels[mode]);
    tip.textContent=labels[mode];
    for (const [option,button] of choices) button.setAttribute('aria-pressed',String(option===mode));
  }
  apply();
  device.addEventListener('change',()=>{if(mode==='system')apply();});
  addEventListener('storage',event=>{
    if (event.key!==key) return;
    mode=modes.includes(event.newValue)?event.newValue:'light';
    apply();
  });
  document.addEventListener('DOMContentLoaded',()=>{
    const control=document.querySelector('.qabas-theme-control');
    if (!control) return;
    const header=control.closest('.official');
    const timss=header?.querySelector('.global-timss');
    const english=header?.querySelector('.official-block[lang=en]');
    const headerCard=Boolean(timss && english);
    if (headerCard && !control.closest('.qabas-header-actions')) {
      const left=document.createElement('div');
      left.className='qabas-header-left';
      const group=document.createElement('div');
      group.className='qabas-header-actions';
      control.classList.add('qabas-theme-card');
      english.replaceWith(left);
      left.append(group,english);
      group.append(control,timss);
    }
    const svg=content=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" '+
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>';
    const hint=label=>'<span class="qabas-theme-tip" aria-hidden="true">'+label+'</span>';
    const triggerIcon=headerCard?'<span class="qabas-float-icon" aria-hidden="true">'+svg('')+'</span>':svg('');
    const triggerLabel=headerCard?'<span class="qabas-float-label" aria-hidden="true"></span>':'';
    control.innerHTML='<div class="qabas-theme-slot qabas-theme-trigger"><button type="button" aria-expanded="false" aria-controls="qabasThemeOptions">'+
      triggerIcon+triggerLabel+'</button>'+(headerCard?'':hint(''))+'</div><div id="qabasThemeOptions" class="qabas-theme-options" role="group" aria-label="خيارات المظهر" inert>'+
      modes.map(option=>'<div class="qabas-theme-slot"><button type="button" data-mode="'+option+'" aria-label="'+labels[option]+'">'+
        svg(icons[option])+'</button>'+hint(labels[option])+'</div>').join('')+'</div>';
    trigger=control.querySelector('.qabas-theme-trigger button');
    if (headerCard) trigger.classList.add('qabas-float-action');
    tip=control.querySelector('.qabas-theme-trigger :is(.qabas-float-label,.qabas-theme-tip)');
    const options=control.querySelector('.qabas-theme-options');
    for (const button of options.querySelectorAll('button')) choices.set(button.dataset.mode,button);

    function open(source,focusOption=false) {
      control.dataset.open=source;
      control.removeAttribute('data-tip-dismissed');
      options.inert=false;
      trigger.setAttribute('aria-expanded','true');
      if (focusOption || document.activeElement===trigger) choices.get(mode).focus({preventScroll:true});
      if (!headerCard) trigger.parentElement.hidden=true;
    }
    function close(restoreFocus=false) {
      if (!control.dataset.open) return;
      delete control.dataset.open;
      trigger.parentElement.hidden=false;
      trigger.setAttribute('aria-expanded','false');
      if (restoreFocus && options.contains(document.activeElement)) {
        control.setAttribute('data-tip-dismissed','');
        trigger.focus({preventScroll:true});
      }
      options.inert=true;
    }

    document.addEventListener('qabas-role-changed',()=>close());
    trigger.addEventListener('click',event=>{
      if (headerCard && control.dataset.open) close();
      else open(!headerCard && event.pointerType==='mouse'?'hover':'explicit',event.detail===0);
    });
    if (headerCard) {
      trigger.addEventListener('pointerenter',event=>trigger.toggleAttribute('data-mouse-over',event.pointerType==='mouse'));
      trigger.addEventListener('pointerleave',()=>trigger.removeAttribute('data-mouse-over'));
    }
    for (const [option,button] of choices) {
      button.addEventListener('click',()=>{
        mode=option;
        apply();
        try { localStorage.setItem(key,mode); } catch { /* The current selection still applies. */ }
        if (control.dataset.open!=='hover') close(true);
      });
    }
    control.addEventListener('pointerenter',event=>{
      control.toggleAttribute('data-mouse',event.pointerType==='mouse');
      if (!headerCard && event.pointerType==='mouse' && !control.dataset.open) open('hover');
    });
    control.addEventListener('pointerleave',event=>{
      if (event.pointerType==='mouse') {
        control.removeAttribute('data-mouse');
        control.removeAttribute('data-tip-dismissed');
        if (control.dataset.open==='hover') close(true);
      }
    });
    document.addEventListener('pointerdown',event=>{
      if (!control.contains(event.target)) close(true);
      else if (event.pointerType!=='mouse') {
        control.removeAttribute('data-mouse');
        if (control.dataset.open==='hover') control.dataset.open='explicit';
      }
    },true);
    control.addEventListener('keydown',event=>{
      if (event.key==='Escape') {
        control.setAttribute('data-tip-dismissed','');
        close(true);
      } else if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
        event.preventDefault();
        if (!control.dataset.open) open('explicit',true);
        else {
          const index=modes.indexOf(document.activeElement?.dataset.mode);
          const step=(event.key==='ArrowRight'?1:-1)*(headerCard?-1:1);
          choices.get(modes[(index+step+modes.length)%modes.length]).focus();
        }
      }
    });
    control.addEventListener('focusout',event=>{
      if (!control.contains(event.relatedTarget)) {
        control.removeAttribute('data-tip-dismissed');
        if (control.dataset.open==='explicit') close();
      }
    });
    apply();
  },{once:true});
})();
