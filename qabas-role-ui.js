(() => {
  const R=QabasRoles;
  const platformScript=document.currentScript.src;
  const platformHome=new URL('./index.html',platformScript);
  const iconDirectory=new URL('./icons/',platformScript);
  const roleArtwork=file=>'<img class="role-artwork" src="'+new URL(file,iconDirectory).href+
    '" width="96" height="96" alt="" aria-hidden="true">';
  const mapArtwork={
    'qb-teacher':{file:'map-teacher-tools.svg',summary:'أدوات التقويم وإدارة الصف.',featured:true},
    story:{file:'map-vision.svg',summary:'رؤيتنا وأهدافنا التعليمية.'},
    timss:{file:'map-timss.svg',summary:'استعد وتدرّب خطوة بخطوة.',featured:true},
    timss4:{file:'map-grade-four.svg',summary:'رياضيات وعلوم الرابع.',featured:true},
    timss8:{file:'map-grade-eight.svg',summary:'رياضيات وعلوم الثامن.'},
    teachers:{file:'map-teacher-guide.svg',summary:'توظيف فاعل لأدوات المنصة.'}
  };
  let dialog;
  let activity=()=>null;
  let showHome;
  let control;
  const close=()=>dialog?.close();
  const cardArrow='<span class="arrow" aria-hidden="true">←</span>';
  const mapAction='<span class="role-map-action" aria-hidden="true">استعرض <span>←</span></span>';
  const card=(icon,title,description,attributes,action=cardArrow)=>'<button class="role-card" type="button" '+attributes+
    '><span aria-hidden="true" class="icon">'+icon+'</span><span class="role-card-title">'+title+'</span>'+
    '<span class="role-card-copy">'+description+'</span>'+action+'</button>';
  function mapCard(tool) {
    const artwork=mapArtwork[tool.route];
    const file=artwork?.file||tool.artwork;
    return card(file?roleArtwork(file):tool.icon,R.title(tool),artwork?.summary??tool.description,
      'data-role-tool="'+tool.route+'"'+(artwork?.featured?' data-map-featured':''),mapAction);
  }
  function show(title,body,closable=true) {
    close();
    const opener=document.activeElement;
    const element=document.createElement('dialog');
    element.className='role-dialog qb-no-print';element.dir='rtl';
    element.setAttribute('aria-labelledby','role-dialog-title');
    element.innerHTML='<div class="role-dialog-header"><h2 id="role-dialog-title" tabindex="-1">'+title+'</h2>'+
      (closable?'<button type="button" class="btn secondary" data-role-close aria-label="إغلاق">×</button>':'')+'</div>'+body;
    element.addEventListener('close',()=>{
      element.remove();
      if(dialog===element){dialog=null;opener?.focus?.({preventScroll:true});}
    },{once:true});
    element.addEventListener('cancel',event=>{if(!closable) event.preventDefault();});
    document.body.append(element);dialog=element;
    element.showModal();
    element.querySelector('h2').focus({preventScroll:true});
    return element;
  }
  function notice(element,text) {
    element.querySelector('[role="status"]').textContent=text;
  }
  function choose() {
    const first=!R.initial;
    const page=show('لكلٍّ منا دور في صناعة مستقبل البحرين',
      '<p>بعلمنا وطموحنا وتعاوننا، نرتقي بوطننا ونصنع التميز.</p><h3>ما دورك في تحقيق طموح البحرين؟</h3>'+
      '<div class="role-grid">'+Object.entries(R.roles).map(([id,data])=>
        card(roleArtwork(data.icon),data.card,'<b>'+data.motto+'</b> · '+data.mission,'data-role-pick="'+id+'"')).join('')+'</div>'+
      '<p class="role-motto">ثلاثة أدوار • طموح واحد • وطن يستحق التميز</p>'+
      '<p>يخصّص الدور واجهة المنصة على هذا الجهاز.</p><p role="status"></p>',!first);
    page.addEventListener('click',event=>{
      const selected=event.target.closest('[data-role-pick]')?.dataset.rolePick;
      if(!selected) return;
      const pending=activity();
      if(pending && !window.confirm('لديك اختبار أو نشاط غير مكتمل. سيبقى التقدّم المحفوظ في مسارك الحالي. هل تريد تغيير الدور؟')) return;
      pending?.();
      const saved=showHome?R.activate(selected):R.select(selected);
      if(!saved){
        notice(page,'تعذّر حفظ الدور على هذا المتصفح. فعّل التخزين المحلي وحاول مجددًا.');return;
      }
      returnToRoleHome();
    });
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
  function welcomed(next) {
    R.save({welcomePending:false});
    if(next==='map') map(); else close();
  }
  function welcome() {
    const role=R.roles[R.role];
    show(roleArtwork(role.icon)+' '+role.welcome,'<p>'+role.intro+'</p><p>'+role.tools+'</p><p class="role-motto">'+role.closing+
      '</p><section class="role-explore"><h3>🧭 اكتشف مسارك في قَبَس</h3>'+
      '<p>تعرّف على الأدوات والإمكانات التي أُعدّت خصيصًا لك، واكتشف كيف تستفيد منها في رحلتك نحو التميز.</p>'+
      '<div class="role-actions"><button class="btn primary" type="button" data-role-welcome="map">استكشف خارطة المنصة</button>'+
      '<button class="btn secondary" type="button" data-role-welcome="skip">تخطَّ وانتقل إلى المنصة</button></div></section>',false);
  }
  function map() {
    R.save({maps:{...R.settings().maps,[R.role]:true}});
    const tools=R.visible().filter(tool=>tool.route);
    const highlights=Object.keys(mapArtwork).map(route=>tools.find(tool=>tool.route===route)).filter(Boolean);
    const groups=Object.entries(R.labels).map(([id,label])=>{
      const items=tools.filter(tool=>tool.group===id&&!mapArtwork[tool.route]);
      if(!items.length) return '';
      return '<details class="role-map-group"'+(['practice','professional','family'].includes(id)?' open':'')+'><summary>'+label+
        '</summary><div class="role-grid role-map-grid">'+items.map(mapCard).join('')+'</div></details>';
    }).join('');
    const primary='<div class="role-grid role-map-grid role-map-highlights" role="group" aria-label="المسارات الرئيسية">'+
      highlights.map(mapCard).join('')+'</div>';
    show(R.roles[R.role].map,'<p class="role-motto">تتكامل أدوارنا... ليرتقي وطننا.</p>'+primary+groups+'<p role="status"></p>')
      .classList.add('role-map-dialog');
  }
  function family() {
    if(R.role!=='parent') return;
    const prompt=R.familyAccess?'العودة إلى مساحة الأسرة المستقلة':'استخدام سجل الطالب الموجود على هذا الجهاز';
    const page=show('بيانات رحلة تقدم ابني','<p>يعرض قَبَس السجلات المحفوظة في المتصفح أو التي اخترت استيرادها. على جهاز مشترك، تأكد من موافقة الطالب الذي يعود إليه السجل.</p>'+
      '<button class="btn primary" data-role-family-confirm type="button">'+prompt+'</button>'+
      '<p role="status"></p>');
    page.querySelector('[data-role-family-confirm]').onclick=()=>{
      if(activity()){notice(page,'أكمل النشاط أو احفظه أولًا.');return;}
      if(!R.save({familyAccess:!R.familyAccess})){notice(page,'تعذّر حفظ الخيار.');return;}
      location.reload();
    };
  }
  function init(options={}) {
    ({activity=()=>null,showHome}=options);
    control=document.createElement('div');control.className='role-switch qb-no-print';
    control.innerHTML='<button class="btn secondary" data-role-choose type="button" aria-haspopup="dialog">مسار '+R.roles[R.role].label+'</button>'+
      '<button class="btn secondary" data-role-map type="button" aria-haspopup="dialog">خارطة المنصة</button>';
    const main=document.querySelector('body > .container, body > main');
    main?.prepend(control);
    document.addEventListener('click',event=>{
      if(event.target.closest('[data-role-close]')) close();
      if(event.target.closest('[data-role-choose]')) choose();
      if(event.target.closest('[data-role-map]')) map();
      if(event.target.closest('[data-role-family]')) family();
      const next=event.target.closest('[data-role-welcome]')?.dataset.roleWelcome;
      if(next) welcomed(next);
      const tool=event.target.closest('[data-role-tool]')?.dataset.roleTool;
      if(tool){
        if(activity()){notice(dialog,'أكمل النشاط أو احفظه قبل فتح أداة أخرى.');return;}
        close();
        const route=tool==='privacy'&&R.role!=='student'?'privacy~'+R.role:tool;
        if(tool==='institution') location.assign(new URL('./institution.html',platformScript));
        else if(!showHome) location.assign(new URL('#'+route,platformHome));
        else if(tool==='install') document.querySelector('[data-qabas-install]')?.click();
        else if(tool==='issue') document.querySelector('.qr-page-trigger [data-qreport]')?.click();
        else location.hash=route;
      }
    });
    if(!R.initial || location.hash==='#qabas-roles') choose();
    else if(R.settings().welcomePending) welcome();
    window.addEventListener('hashchange',()=>{if(location.hash==='#qabas-roles'&&!dialog?.open) choose();});
    window.addEventListener('pageshow',event=>{if(event.persisted&&R.sync()) returnToRoleHome();});
  }
  function adapt(root=document) {
    root.querySelectorAll('a[href^="#"], [data-role-route], .interior-compact-nav [data-route]').forEach(node=>{
      const href=node.getAttribute('href')?.slice(1) ?? node.dataset.roleRoute ?? node.dataset.route;
      if(href===undefined) return;
      node.toggleAttribute('data-role-hidden',!R.allowed(href));
      if(href==='progress' && R.role==='parent' && node.textContent.trim()!=='رحلة تقدم ابني' && !node.querySelector('h2,svg,span')) node.textContent='رحلة تقدم ابني';
    });
  }
  function home(grid) {
    grid.querySelectorAll('[data-role-generated]').forEach(card=>card.remove());
    for(const tool of R.visible().filter(item=>item.order).sort((a,b)=>a.order-b.order)){
      const existing=grid.querySelector('a[href="#'+tool.route+'"]');
      const title=R.title(tool);
      if(existing){
        if(typeof tool.title!=='string') existing.querySelector('h2').textContent=title;
        continue;
      }
      grid.insertAdjacentHTML('beforeend','<a class="card home-card" data-role-generated href="#'+tool.route+'"><span class="icon" aria-hidden="true">'+
        tool.icon+'</span><h2>'+title+'</h2><p>'+tool.description+'</p><span class="arrow" aria-hidden="true">←</span></a>');
    }
    for(const [route,artwork] of Object.entries(mapArtwork)){
      const icon=grid.querySelector('a[href="#'+route+'"] .icon');
      if(icon&&!icon.querySelector('.role-artwork')) icon.innerHTML=roleArtwork(artwork.file);
    }
    adapt(grid);
    const cards=[...grid.children];
    cards.sort((a,b)=>(R.entry(a.hash)?.order??100)-(R.entry(b.hash)?.order??100));
    grid.append(...cards);
  }
  globalThis.QabasRoleUI=Object.freeze({init,adapt,home,choose,artwork:roleArtwork});
})();
