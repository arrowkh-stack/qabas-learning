(() => {
  const key='qabasNavigation';
  const storeKey='qabas-navigation-v1';
  const gameReturnKey='qabas-navigation-game-return';
  const filterFields=[
    'input[type="search"]','#qbLessonSelect','#qbDailySelect','#qbMapTerm','#familyStudyScope','#masterySubject',
    '.family-filters :is(input,select)','[data-cr-filters] :is(input,select)',
    '[data-qperf-term]','[data-family-format]','[data-progress-report-format]',
  ].join(',');
  const interactive='#challengeBody[data-floating-activity],#qabasLabReview [data-experiment]';
  const records=new Map();
  const retainedViews=new WeakMap();
  try {
    for(const [id,state] of JSON.parse(sessionStorage.getItem(storeKey)||'[]')) records.set(id,state);
  } catch { /* History still works in memory. */ }

  let active,current,options,returnSnapshot,pending=[],generation=0,rendering=false,lastY=0;
  if(!document.documentElement.hasAttribute('data-qabas-standalone'))history.scrollRestoration='manual';

  function root() {
    const detail=document.getElementById('detailView');
    if(detail?.classList.contains('active')) return detail;
    const welcome=document.getElementById('welcomeView');
    return welcome&&!welcome.hidden?welcome:document.getElementById('homeView');
  }

  function nodeKey(node,container) {
    const parts=[];
    for(let element=node;element&&element!==container;element=element.parentElement){
      if(element.id){
        parts.unshift('#'+CSS.escape(element.id));
        break;
      }
      if(element.dataset.bankQuestion){
        parts.unshift('[data-bank-question="'+CSS.escape(element.dataset.bankQuestion)+'"]');
        continue;
      }
      const siblings=Array.from(element.parentElement.children).filter(sibling=>sibling.localName===element.localName);
      parts.unshift(element.localName+':nth-of-type('+(siblings.indexOf(element)+1)+')');
    }
    return parts.join(' > ');
  }

  function save() {
    if(!active||rendering||current||document.visibilityState==='prerender')return;
    const container=root();
    if(!container)return;
    const sameEntry=history.state?.[key]?.id===active.id&&location.hash===active.route;
    const scopedActivity=container.querySelector(interactive);
    const record={
      realm:active.realm,previous:active.previous,route:active.route,
      y:scopedActivity?0:sameEntry?scrollY:lastY,details:scopedActivity?[]:[...container.querySelectorAll('details[open]')].slice(0,180)
        .map(node=>nodeKey(node,container)),
      fields:[...container.querySelectorAll(filterFields)].slice(0,50).map(node=>[nodeKey(node,container),node.value.slice(0,160)]),
      focus:container.contains(document.activeElement)&&document.activeElement!==container
        ?nodeKey(document.activeElement,container):null,
      context:options.capture?.(container),
    };
    const retained=options.captureLive?.(container);
    if(retained)retainedViews.set(record,retained);
    records.delete(active.id);
    records.set(active.id,record);
    while(records.size>32)records.delete(records.keys().next().value);
    try { sessionStorage.setItem(storeKey,JSON.stringify([...records])); } catch { /* Optional tab storage. */ }
  }

  function restoreFields(container,record) {
    for(const [selector,value] of record.fields){
      const field=container.querySelector(selector);
      if(!field||field.value===value)continue;
      if(field instanceof HTMLSelectElement&&![...field.options].some(option=>option.value===value))continue;
      field.value=value;
      field.dispatchEvent(new Event(field.type==='search'?'input':'change',{bubbles:true}));
    }
  }

  function restoreDetails(container,record) {
    const open=new Set(record.details.map(selector=>container.querySelector(selector)).filter(Boolean));
    for(const details of container.querySelectorAll('details')){
      const wanted=open.has(details);
      if(details.open!==wanted)details.open=wanted;
    }
  }

  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
  function finish(ticket) {
    if(ticket!==generation)return;
    current=null;
    lastY=scrollY;
    document.documentElement.removeAttribute('data-qabas-restoring');
  }

  async function restore(record,ticket,resources) {
    const focusAtStart=document.activeElement;
    try {
      if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
      if(resources.length)await Promise.allSettled(resources);
      if(ticket!==generation)return;
      const container=root();
      if(!container||container.querySelector(interactive))return;
      restoreFields(container,record);
      restoreDetails(container,record);
      await frame();
      if(ticket!==generation)return;
      restoreDetails(container,record);
      await Promise.race([document.fonts?.ready??Promise.resolve(),delay(300)]);
      if(ticket!==generation)return;
      for(const image of container.querySelectorAll('img[loading="lazy"]')){
        if(!image.complete&&image.getBoundingClientRect().top+scrollY<=record.y+innerHeight)image.loading='eager';
      }
      const images=[...container.querySelectorAll('img')].filter(img=>!img.complete&&
        img.getBoundingClientRect().top+scrollY<=record.y+innerHeight&&img.getClientRects().length);
      if(images.length)await Promise.race([Promise.allSettled(images.map(img=>img.decode())),delay(450)]);
      let stable=0,height=-1;
      for(let i=0;i<8&&stable<2;i++){
        await frame();
        if(ticket!==generation)return;
        const next=document.scrollingElement.scrollHeight;
        stable=height===next?stable+1:0;
        height=next;
      }
      if(ticket===generation){
        const focus=record.focus&&container.querySelector(record.focus);
        if(focus?.getClientRects().length&&document.activeElement===focusAtStart&&!document.querySelector('dialog[open]')){
          document.documentElement.removeAttribute('data-qabas-restoring');
          focus.focus({preventScroll:true});
        }
        window.scrollTo({top:record.y,left:0,behavior:'instant'});
      }
    }finally{finish(ticket);}
  }

  function render(realm,draw,config={}) {
    options=config;
    const state=history.state?.[key];
    const previous=revalidate(active,realm)?active:null;
    const existing=revalidate(state,realm)?state:null;
    if(previous&&existing?.id===previous.id&&previous.route===location.hash){
      if(!current) {
        rendering=true;
        try{draw();}finally{rendering=false;}
      }
      return;
    }

    save();
    const ticket=++generation;
    const old=returnSnapshot||(existing&&existing.id!==previous?.id&&records.get(existing.id));
    returnSnapshot=null;
    active=existing||{id:Date.now()+'-'+Math.random().toString(36).slice(2),realm,previous:previous?.id??null};
    active={...active,route:location.hash};
    history.replaceState({...history.state,[key]:active},'');
    current=old?.realm===realm?old:null;
    const saved=current;
    pending=[];
    if(saved?.y>0)document.documentElement.setAttribute('data-qabas-restoring','');
    else document.documentElement.removeAttribute('data-qabas-restoring');
    if(!saved)top();
    rendering=true;
    try{draw();}catch(error){finish(ticket);throw error;}
    finally{rendering=false;}
    if(saved)void restore(saved,ticket,pending).catch(()=>finish(ticket));
    else finish(ticket);
  }

  function revalidate(entry,realm) { return entry?.realm===realm; }

  function previousRoute(target) {
    if(!active)return null;
    const hash=target?'#'+target.replace(/^#/,''):'';
    const lab=/^(#qb-labs-[^~]+)~review=(s[12])-c\d+$/.exec(hash);
    const bank=route=>{
      const [base,query]=route.split('~');
      if(!/^#grade[48]-(?:math|science)-bank(?:-s[12])?$/.test(base))return null;
      const filters=new URLSearchParams(query);
      filters.delete('intent');
      filters.sort();
      return base+'~'+filters;
    };
    const targetBank=bank(hash);
    const sameRoute=route=>route===hash||(targetBank&&bank(route)===targetBank)||(!hash&&(route==='#qabas-guide'||route==='#'))||
      (hash&&hash.split('~')[0]===route.split('~')[0]&&!hash.includes('~'))||
      (lab&&(route===lab[1]||route.startsWith(lab[1]+'~review='+lab[2]+'-c')||route===lab[1]+'~review='+lab[2]));
    let id=active.previous;
    for(let distance=1;id&&distance<=32;distance++){
      const record=records.get(id);
      if(!record||record.realm!==active.realm)break;
      if(sameRoute(record.route))return {distance,record};
      id=record.previous;
    }
    return null;
  }

  function backTo(target) {
    const found=previousRoute(target);
    if(!found)return false;
    save();
    history.go(-found.distance);
    return true;
  }

  function rememberGameReturn(anchor) {
    if(!active||!anchor.pathname.startsWith(location.pathname.replace(/[^/]*$/,'')+'games/'))return;
    try {
      sessionStorage.setItem(gameReturnKey,JSON.stringify({from:location.href,to:anchor.href,length:history.length+1}));
    }catch { /* An unavailable tab store falls back to the link. */ }
  }

  function returnFromGame(anchor) {
    if(!anchor.matches('.qabas-back'))return false;
    try {
      const entry=JSON.parse(sessionStorage.getItem(gameReturnKey));
      if(!entry||entry.to!==location.href)return false;
      const navigation=window.navigation;
      const prior=navigation?.entries()[navigation.currentEntry.index-1];
      if(prior?prior.url!==entry.from:entry.length!==history.length)return false;
      const from=new URL(entry.from);
      const shellPath=path=>path.replace(/\/index\.html$/,'/');
      if(from.origin!==anchor.origin||shellPath(from.pathname)!==shellPath(anchor.pathname)||from.hash!==anchor.hash)return false;
      history.back();
      return true;
    }catch { return false; }
  }

  function reset() {
    if(rendering)return;
    generation++;
    active=null;
    current=null;
    returnSnapshot=null;
    records.clear();
    try {sessionStorage.removeItem(storeKey);sessionStorage.removeItem(gameReturnKey);}catch { /* Optional tab storage. */ }
    document.documentElement.removeAttribute('data-qabas-restoring');
  }

  window.addEventListener('scroll',()=>{
    if(!current&&history.state?.[key]?.id===active?.id)lastY=scrollY;
  },{passive:true});
  window.addEventListener('pagehide',save);
  window.addEventListener('pageshow',event=>{
    if(!event.persisted||!active)return;
    const saved=records.get(active.id);
    if(saved)window.scrollTo({top:saved.y,left:0,behavior:'instant'});
  });
  window.navigation?.addEventListener('navigate',save);
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const anchor=event.target.closest?.('a[href]');
    if(!anchor||anchor.target&&anchor.target!=='_self'||anchor.origin!==location.origin)return;
    if(returnFromGame(anchor)){event.preventDefault();return;}
    save();
    rememberGameReturn(anchor);
    if(anchor.pathname===location.pathname&&anchor.search===location.search&&
      anchor.matches('[data-qabas-back],.crumbs a,.q-lab-back')&&backTo(anchor.hash)){
      event.preventDefault();
    }
  });
  window.addEventListener('wheel',()=>{if(current)finish(++generation);},{passive:true});
  window.addEventListener('touchstart',()=>{if(current)finish(++generation);},{passive:true});

  globalThis.QabasNavigation=Object.freeze({
    render,save,backTo,reset,
    preserveOnReplace:target=>{returnSnapshot=previousRoute(target)?.record;},
    syncUrl:()=>{
      if(!active)return;
      active={...active,route:location.hash};
      history.replaceState({...history.state,[key]:active},'');
    },
    pageTop:()=>{if(!rendering)top();},
    matchesRenderedRoute:()=>Boolean(active&&active.route===location.hash&&history.state?.[key]?.id!==active.id),
    waitFor:promise=>{if(rendering&&current)pending.push(promise);return promise;},
    get restoring(){return Boolean(current);},
    get state(){return current?.context;},
    get retained(){return current?retainedViews.get(current):undefined;},
  });
})();
