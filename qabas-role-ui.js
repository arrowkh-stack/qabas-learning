(() => {
  const R=QabasRoles;
  const platformScript=document.currentScript.src;
  const platformHome=new URL('./index.html',platformScript);
  let dialog;
  let activity=()=>null;
  let showHome;
  let control;
  const close=()=>dialog?.close();
  const cardArrow='<span class="arrow" aria-hidden="true">←</span>';
  const card=(icon,title,description,attributes,action=cardArrow)=>'<button class="role-card" type="button" '+attributes+
    '><span aria-hidden="true" class="icon qabas-icon-tile">'+icon+'</span><span class="role-card-title">'+title+'</span>'+
    '<span class="role-card-copy">'+description+'</span>'+action+'</button>';
  function show(title,body,closable=true) {
    close();
    const opener=document.activeElement;
    const element=document.createElement('dialog');
    element.className='role-dialog qb-no-print';element.dir='rtl';
    element.setAttribute('aria-labelledby','role-dialog-title');
    element.innerHTML='<div class="role-dialog-header"><h2 id="role-dialog-title" tabindex="-1">'+title+'</h2>'+
      (closable?'<button type="button" class="btn secondary qabas-icon-action" data-role-close data-action-kind="close" aria-label="إغلاق">'+
        QabasIcons.action('close')+'</button>':'')+'</div>'+body;
    element.addEventListener('close',()=>{
      element.remove();
      if(dialog===element){dialog=null;opener?.focus?.({preventScroll:true});}
    },{once:true});
    element.addEventListener('cancel',event=>{if(!closable) event.preventDefault();});
    document.body.append(element);dialog=element;
    QabasActionDialog.present(element);
    element.querySelector('h2').focus({preventScroll:true});
    return element;
  }
  function notice(element,text) {
    QabasActionDialog.notify(element.querySelector('[role="status"]'),text,'notice');
  }
  function choose() {
    const first=!R.initial;
    const page=show('ما دورك في تحقيق طموح البحرين؟',
      '<div class="role-grid">'+Object.entries(R.roles).map(([id,data])=>
        card(QabasIcons.html(id),data.card,'<b>'+data.motto+'</b> · '+data.mission,'data-role-pick="'+id+'"')).join('')+'</div>'+
      '<p>يخصّص الدور واجهة المنصة على هذا الجهاز.</p><p role="status"></p>',!first);
    page.addEventListener('click',event=>{
      const selected=event.target.closest('[data-role-pick]')?.dataset.rolePick;
      if(!selected) return;
      switchTo(selected,page);
    });
  }
  async function switchTo(selected,element=dialog) {
    const pending=activity();
    if(pending && !await QabasActionDialog.ask({title:'تغيير المسار أثناء النشاط',message:'لديك اختبار أو نشاط غير مكتمل. سيبقى التقدّم المحفوظ في مسارك الحالي.',safe:'متابعة النشاط',accept:'تغيير المسار',tone:'notice',icon:'back'})) return;
    pending?.();
    const saved=showHome?R.activate(selected):R.select(selected);
    if(!saved){
      if(element?.querySelector('[role="status"]')) notice(element,'تعذّر حفظ الدور على هذا المتصفح.');
      return;
    }
    returnToRoleHome();
  }
  function returnToRoleHome() {
    document.querySelectorAll('dialog[open]').forEach(element=>element.close());
    document.querySelectorAll('details[open]').forEach(element=>element.open=false);
    document.dispatchEvent(new Event('qabas-role-changed'));
    if(!showHome){location.replace(platformHome.href);return;}
    showHome();
    control.querySelector('[data-role-choose]').textContent='مسار '+R.roles[R.role].label;
    if(R.settings().welcomePending) welcome();
  }
  function welcomed() {
    R.save({welcomePending:false});
    if(showHome) dialog.addEventListener('close',()=>{
      document.getElementById('qabasGuideTitle')?.focus({preventScroll:true});
    },{once:true});
    if(!showHome||location.hash) returnToRoleHome();
    else close();
  }
  function welcome() {
    show(QabasIcons.html(R.role)+' '+R.roles[R.role].welcome,
      '<p>اختر وجهتك من «دليلك في قَبَس».</p>'+(globalThis.QabasSchoolGuide?.onboarding(R.role)||'')+'<div class="role-actions">'+
      '<button class="btn primary" type="button" data-role-start>'+QabasIcons.action('resume')+' ابدأ رحلتك في قَبَس</button>'+
      '</div>',false);
  }
  function map() {
    close();
    const target=new URL('#qabas-guide',platformHome);
    if(!showHome){location.assign(target);return;}
    if(location.hash!=='#qabas-guide')location.hash='qabas-guide';
    else document.getElementById('qabasGuideTitle')?.focus();
  }
  function init(options={}) {
    ({activity=()=>null,showHome}=options);
    control=document.querySelector('[data-qabas-role-switch]')||document.createElement('div');
    control.className='role-switch qb-no-print';
    control.innerHTML='<button class="btn secondary" data-role-choose type="button" aria-haspopup="dialog">مسار '+R.roles[R.role].label+'</button>'+
      '<button class="btn secondary" data-role-map type="button">'+QabasIcons.html('map')+' دليلك في قَبَس</button>';
    const main=document.querySelector('body > .container, body > main');
    if(!control.isConnected)main?.prepend(control);
    control.removeAttribute('aria-hidden');
    document.addEventListener('click',event=>{
      if(event.target.closest('[data-role-close]')) close();
      if(event.target.closest('[data-role-choose]')) choose();
      if(event.target.closest('[data-role-map]')) map();
      if(event.target.closest('[data-role-start]')) welcomed();
    });
    if(!R.initial || location.hash==='#qabas-roles') choose();
    else if(R.settings().welcomePending) welcome();
    window.addEventListener('hashchange',()=>{if(location.hash==='#qabas-roles'&&!dialog?.open) choose();});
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
    document.getElementById('qabasGuideMotto').textContent=R.roles[R.role].motto;
    globalThis.QabasVisualV2?.home(nav,R.role);
  }
  globalThis.QabasRoleUI=Object.freeze({init,switchTo,adapt,cardLink,home,choose});
})();
