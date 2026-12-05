(() => {
  'use strict';

  function bindControls({container, directions, enabled, onPause, onPress, onSuspend}) {
    const held=new Map();
    const consumed=new Set();
    const buttons=[...container.querySelectorAll('button[data-dir]')];
    const refresh=()=>{
      for (const button of buttons) {
        button.classList.toggle('is-held',[...held.values()].some(input=>input.button===button));
      }
    };
    function release(id) {
      if (!held.delete(id)) return;
      consumed.delete(id);
      refresh();
    }
    function clear() {
      const pointers=[...held.values()].filter(input=>input.button);
      held.clear();
      consumed.clear();
      refresh();
      for (const {button,pointerId} of pointers) {
        if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
      }
    }
    for (const button of buttons) {
      button.addEventListener('pointerdown',event=>{
        if (event.button!==0) return;
        event.preventDefault();
        if (!enabled()) return;
        const {pointerId}=event;
        held.set(pointerId,{direction:button.dataset.dir,button,pointerId});
        // A lost capture, cancellation or a window-level release always clears the same pointer.
        try { button.setPointerCapture(pointerId); } catch { /* An already cancelled pointer must not stick. */
          release(pointerId);
          return;
        }
        refresh();
        onPress();
      });
      button.addEventListener('lostpointercapture',event=>release(event.pointerId));
    }
    for (const type of ['pointerup','pointercancel']) {
      window.addEventListener(type,event=>release(event.pointerId),true);
    }
    for (const type of ['contextmenu','dragstart','selectstart']) {
      container.addEventListener(type,event=>event.preventDefault());
    }
    const code=event=>event.code || event.key;
    window.addEventListener('keydown',event=>{
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.('input, textarea, select, [contenteditable], dialog')) return;
      if (event.key==='Escape') {
        if (!event.repeat) onPause(event);
        return;
      }
      const dir=directions[code(event)] || directions[event.key.toLowerCase()];
      // Space on a focused button belongs to the button, including Pause.
      if (!dir || !enabled() || (event.key===' ' && event.target.closest?.('button'))) return;
      event.preventDefault();
      if (!event.repeat) held.set(code(event),{direction:dir});
    });
    window.addEventListener('keyup',event=>release(code(event)));
    const suspend=()=>{clear();onSuspend();};
    window.addEventListener('blur',suspend);
    window.addEventListener('pagehide',suspend);
    document.addEventListener('visibilitychange',()=>{if (document.hidden) suspend();});
    return Object.freeze({
      clear,
      has:direction=>[...held].some(([id,input])=>input.direction===direction && !consumed.has(id)),
      consume(direction) {
        for (const [id,input] of held) if (input.direction===direction) consumed.add(id);
      }
    });
  }

  function createFrameLoop(canRun,step,draw) {
    const interval=1/60;
    let pending=null, previous=null, time=0;
    function frame(now) {
      pending=null;
      if (!canRun()) return;
      if (previous!==null) time+=Math.min(.1,(now-previous)/1000);
      previous=now;
      while (time>=interval && canRun()) {
        time-=interval;
        step(interval);
      }
      if (!canRun()) return;
      draw();
      start();
    }
    function start() {
      if (pending===null && canRun()) pending=requestAnimationFrame(frame);
    }
    function stop() {
      if (pending!==null) cancelAnimationFrame(pending);
      pending=null;
      previous=null;
      time=0;
    }
    return {start,stop};
  }

  function createSurfaces(get) {
    let revision=0;
    const play=get('dive');
    function show(id,afterLayout) {
      const own=++revision;
      const overlay=id==='play' || id==='result';
      for (const key of ['menu','dive','play','result']) {
        const panel=get(key);
        panel.classList.toggle('hidden',key!==id && !(overlay && key==='dive'));
        panel.inert=key!==id;
      }
      play.classList.toggle('overlayBG',overlay);
      for (const key of ['play','result']) get(key).classList.toggle('questionModal',key===id);
      const target=id==='dive'?get('seaCanvas'):id==='play'?get('question'):id==='result'?get('resultTitle'):get('menu').querySelector('h1');
      requestAnimationFrame(()=>{
        if (own!==revision) return;
        if (target) {
          target.tabIndex=-1;
          target.focus({preventScroll:true});
        }
        get(id).scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
        if (afterLayout) requestAnimationFrame(()=>{if (own===revision) afterLayout();});
      });
    }
    return {show,cancel:()=>{revision++;}};
  }

  function confirmChoice(container,confirm) {
    const submit=document.createElement('button');
    submit.type='button';
    submit.className='game-confirm';
    submit.textContent='تأكيد الإجابة';
    submit.disabled=true;
    submit.addEventListener('click',()=>confirm());
    container.append(submit);
    return submit;
  }

  globalThis.QabasGameRuntime=Object.freeze({bindControls,createFrameLoop,createSurfaces,confirmChoice});
})();
