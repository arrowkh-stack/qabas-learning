(() => {
  const R=QabasRoles;
  const platformScript=document.currentScript.src;
  const platformHome=new URL('./index.html',platformScript);
  let activity=()=>null;
  let showHome,showChooser;
  const cardArrow='<span class="arrow" aria-hidden="true">←</span>';
  const standalonePaths=['games/number-treasures.html','games/bahrain-knowledge-drive.html','institution.html']
    .map(file=>new URL(file,platformHome).pathname);
  function returnPage(url) {
    try {
      const target=new URL(url,platformHome);
      return target.origin===platformHome.origin&&standalonePaths.includes(target.pathname)?target:null;
    } catch { return null; }
  }
  async function leaveActivity() {
    const pending=activity();
    if(!pending) return true;
    const leave=await QabasActionDialog.ask({title:'تغيير المسار أثناء النشاط',message:'لديك اختبار أو نشاط غير مكتمل. سيبقى التقدّم المحفوظ في مسارك الحالي.',safe:'متابعة النشاط',accept:'تغيير المسار',tone:'notice',icon:'back'});
    if(leave) pending();
    return leave;
  }
  async function choose() {
    if(!await leaveActivity()) return;
    if(showChooser) {
      document.querySelectorAll('dialog[open]').forEach(element=>element.close());
      showChooser();
    }
    else location.assign(new URL('#qabas-roles',platformHome));
  }
  async function switchTo(selected,element=document.getElementById('welcomeView')) {
    if(!await leaveActivity()) return;
    const initialTarget=!R.initial&&location.hash!=='#qabas-roles'?location.hash:'';
    const carriedPage=returnPage(new URLSearchParams(location.search).get('open')||'');
    const saved=showHome?R.activate(selected):R.select(selected);
    if(!saved){
      const status=element?.querySelector('[role="status"]');
      if(status) QabasActionDialog.notify(status,'تعذّر حفظ الدور على هذا المتصفح.','notice');
      return;
    }
    if(carriedPage){location.replace(carriedPage.href);return;}
    returnToRoleHome(initialTarget||'#qabas-guide');
  }
  function returnToRoleHome(target='#qabas-guide') {
    document.querySelectorAll('dialog[open]').forEach(element=>element.close());
    document.querySelectorAll('details[open]').forEach(element=>element.open=false);
    document.dispatchEvent(new Event('qabas-role-changed'));
    if(!showHome){location.replace(new URL(target,platformHome));return;}
    showHome(target);
  }
  function map() {
    const target=new URL('#qabas-guide',platformHome);
    if(!showHome){location.assign(target);return;}
    if(location.hash!=='#qabas-guide')location.hash='qabas-guide';
    else document.getElementById('qabasGuideTitle')?.focus();
  }
  function renderIdentity(title) {
    if (!title) return;
    const label=document.createElement('span');
    label.textContent='مسار '+R.roles[R.role].label;
    title.replaceChildren(R.roleImage(R.role,'qabas-role-inline-art'),label);
  }
  function init(options={}) {
    ({activity=()=>null,showHome,showChooser}=options);
    if(!showHome&&!R.initial){
      const target=new URL(platformHome);
      if(returnPage(location.href)) target.searchParams.set('open',location.pathname+location.search+location.hash);
      location.replace(target);
      return;
    }
    const control=document.querySelector('[data-qabas-role-switch]')||document.createElement('div');
    control.className='role-switch qb-no-print';
    control.setAttribute('data-qabas-role-switch','');
    const heading=control.querySelector('#qabasRoleHomeTitle')||document.createElement('span');
    heading.className='qabas-role-home-title';
    renderIdentity(heading);
    control.replaceChildren(heading);
    control.insertAdjacentHTML('beforeend','<button class="btn secondary" data-role-map type="button" aria-label="دليلك في قَبَس">'+
      QabasIcons.html('map')+'<span class="qabas-role-map-label">دليلك في قَبَس</span></button>'+
      '<button class="btn secondary" type="button" data-role-choose>'+QabasIcons.action('switch')+' تغيير المسار</button>');
    const main=document.querySelector('body > .container, body > main');
    if(!control.isConnected)main?.prepend(control);
    control.removeAttribute('aria-hidden');
    const picker=document.querySelector('[data-role-options]');
    if(picker) picker.innerHTML=['student','teacher','parent'].map(id=>{
      const role=R.roles[id];
      return '<button type="button" class="role-card" data-role-pick="'+id+'">'+
        R.roleImage(id).outerHTML+'<span class="role-card-title">'+role.label+'</span></button>';
    }).join('');
    function markSelection() {
      for(const card of picker?.children||[]) {
        if(card.dataset.rolePick===R.initial) card.setAttribute('aria-current','true');
        else card.removeAttribute('aria-current');
      }
    }
    markSelection();
    document.addEventListener('qabas-role-changed',markSelection);
    document.addEventListener('click',event=>{
      if(event.target.closest('[data-role-choose]')) choose();
      if(event.target.closest('[data-role-map]')) map();
      const selected=event.target.closest('[data-role-pick]')?.dataset.rolePick;
      if(selected) switchTo(selected);
    });
    window.addEventListener('pageshow',event=>{if(event.persisted&&R.sync()) returnToRoleHome();});
  }

  function adapt(root=document) {
    const selector='a[href^="#"]:not(.qabas-skip-content), [data-role-route]';
    const nodes=[...root.querySelectorAll(selector)];
    if(root.matches?.(selector))nodes.unshift(root);
    for(const node of nodes){
      const href=node.getAttribute('href')?.slice(1) ?? node.dataset.roleRoute;
      if(href===undefined) continue;
      node.toggleAttribute('data-role-hidden',!R.allowed(href));
      if(href==='progress' && R.role==='parent' && node.textContent.trim()!=='رحلة تقدّم ابني' && !node.querySelector('h2,svg,span')) node.textContent='رحلة تقدّم ابني';
    }
  }
  function cardLink([route,title,description,icon]){
    const plain=value=>QabasPrint.escape(value.replace(/<[^>]*>/g,''));
    const tag=route==='install'?'button':'a';
    const target=tag==='button'?'type="button" data-qabas-install aria-haspopup="dialog"':
      'href="#'+QabasPrint.escape(route)+'"';
    const heading=route==='timss'?'رحلة '+QabasStudyName.markup():title;
    return '<'+tag+' class="card home-card" '+target+' data-qabas-destination="'+QabasPrint.escape(route)+'" aria-label="'+plain(title)+'"'+
      (description?' aria-description="'+plain(description)+'"':'')+'><span class="icon qabas-icon-tile" aria-hidden="true">'+
      QabasIcons.html(icon||QabasIcons.forRoute(route,R.role))+'</span><h3>'+heading+'</h3>'+
      (description?'<p>'+description+'</p>':'')+cardArrow+'</'+tag+'>';
  }
  function home(nav) {
    nav.dataset.role=R.role;
    nav.innerHTML=R.destinations().map((tier,index)=>'<div class="home-card-grid" data-home-tier="'+
      ['primary','learning','services'][index]+'">'+tier.map(entry=>cardLink(entry)).join('')+'</div>').join('');
    renderIdentity(document.getElementById('qabasRoleHomeTitle'));
    globalThis.QabasVisualV2?.home(nav,R.role);
    const welcome=document.getElementById('qv2-role-hero');
    if(welcome) nav.closest('.qabas-guide').before(welcome);
  }
  globalThis.QabasRoleUI=Object.freeze({init,switchTo,adapt,cardLink,home,choose});
})();
