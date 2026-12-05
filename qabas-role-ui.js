(() => {
  const R=QabasRoles;
  const platformScript=document.currentScript.src;
  const platformHome=new URL('./index.html',platformScript);
  const mapArtwork={
    'qb-teacher':{summary:'أدوات التقويم وإدارة الصف.',featured:true},
    story:{summary:'رؤيتنا وأهدافنا التعليمية.'},
    timss:{summary:'استعد وتدرّب خطوة بخطوة.',featured:true},
    timss4:{summary:'رياضيات وعلوم الرابع.',featured:true},
    timss8:{summary:'رياضيات وعلوم الثامن.'},
    teachers:{summary:'توظيف فاعل لأدوات المنصة.'}
  };
  let dialog;
  let activity=()=>null;
  let showHome;
  let control;
  const close=()=>dialog?.close();
  const cardArrow='<span class="arrow" aria-hidden="true">←</span>';
  const mapAction='<span class="role-map-action" aria-hidden="true">استعرض <span>←</span></span>';
  const card=(icon,title,description,attributes,action=cardArrow)=>'<button class="role-card" type="button" '+attributes+
    '><span aria-hidden="true" class="icon qabas-icon-tile">'+icon+'</span><span class="role-card-title">'+title+'</span>'+
    '<span class="role-card-copy">'+description+'</span>'+action+'</button>';
  function mapCard(tool) {
    const artwork=mapArtwork[tool.route];
    return card(QabasIcons.html(QabasIcons.forRoute(tool.route,R.role)||tool.icon),R.title(tool),artwork?.summary??R.description(tool),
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
    QabasActionDialog.present(element);
    element.querySelector('h2').focus({preventScroll:true});
    return element;
  }
  function notice(element,text) {
    QabasActionDialog.notify(element.querySelector('[role="status"]'),text,'notice');
  }
  function choose() {
    const first=!R.initial;
    const page=show('لكلٍّ منا دور في صناعة مستقبل البحرين',
      '<h3>ما دورك في تحقيق طموح البحرين؟</h3>'+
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
  function welcomed(next) {
    R.save({welcomePending:false});
    if(next==='map') map(); else close();
  }
  function welcome() {
    const role=R.roles[R.role];
    show(QabasIcons.html(R.role)+' '+role.welcome,'<p>'+role.tools+
      '</p><section class="role-explore"><h3>'+QabasIcons.html('vision')+' اكتشف مسارك في قَبَس</h3>'+
      '<div class="role-actions"><button class="btn primary" type="button" data-role-welcome="map">استكشف خارطة المنصة</button>'+
      '<button class="btn secondary" type="button" data-role-welcome="skip">تخطَّ وانتقل إلى المنصة</button></div></section>',false);
  }
  function map() {
    R.save({maps:{...R.settings().maps,[R.role]:true}});
    const tools=R.visible().filter(tool=>tool.route);
    const quick={student:['timss4','timss8','daily','progress'],parent:['progress','guide','timss4','timss8'],
      teacher:['qb-teacher','teachers','qb-teacher-worksheet']};
    const highlights=quick[R.role].map(route=>tools.find(tool=>tool.route===route)).filter(Boolean);
    const remaining=tools.filter(tool=>!highlights.includes(tool));
    const subjects={timss4math:'الرياضيات',timss4science:'العلوم',timss8math:'الرياضيات',timss8science:'العلوم'};
    const pathFor=tool=>tool.route.match(/timss[48](?:math|science)/)?.[0]||
      tool.route.replace(/^grade([48])-(math|science)-bank$/,'timss$1$2');
    const group=(label,items)=>items.length?
      '<details class="role-map-group"><summary>'+label+'</summary><div class="role-grid role-map-grid">'+
      items.map(mapCard).join('')+'</div></details>':'';
    const byGrade=[4,8].map(grade=>'<details class="role-map-group"><summary>الصف '+(grade===4?'الرابع الابتدائي':'الثامن')+
      '</summary>'+Object.entries(subjects).filter(([key])=>key.startsWith('timss'+grade)).map(([key,label])=>
        group(label,remaining.filter(tool=>pathFor(tool)===key))).join('')+'</details>').join('');
    const groups=byGrade+Object.entries(R.labels).map(([id,label])=>
      group(label,remaining.filter(tool=>tool.group===id&&!Object.hasOwn(subjects,pathFor(tool))))).join('');
    const primary='<div class="role-grid role-map-grid role-map-highlights" role="group" aria-label="المسارات الرئيسية">'+
      highlights.map(mapCard).join('')+'</div>';
    show(R.roles[R.role].map,'<p class="role-motto">تتكامل أدوارنا... ليرتقي وطننا.</p>'+primary+groups+'<p role="status"></p>')
      .classList.add('role-map-dialog');
  }
  function init(options={}) {
    ({activity=()=>null,showHome}=options);
    control=document.createElement('div');control.className='role-switch qb-no-print';
    control.innerHTML='<button class="btn secondary" data-role-choose type="button" aria-haspopup="dialog">مسار '+R.roles[R.role].label+'</button>'+
      '<button class="btn secondary" data-role-map type="button" aria-haspopup="dialog">'+QabasIcons.html('map')+' خارطة المنصة</button>';
    const main=document.querySelector('body > .container, body > main');
    main?.prepend(control);
    document.addEventListener('click',event=>{
      if(event.target.closest('[data-role-close]')) close();
      if(event.target.closest('[data-role-choose]')) choose();
      if(event.target.closest('[data-role-map]')) map();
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
      if(href==='progress' && R.role==='parent' && node.textContent.trim()!=='رحلة تقدّم ابني' && !node.querySelector('h2,svg,span')) node.textContent='رحلة تقدّم ابني';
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
      grid.insertAdjacentHTML('beforeend','<a class="card home-card" data-role-generated href="#'+tool.route+'"><span class="icon qabas-icon-tile" aria-hidden="true">'+
        QabasIcons.html(QabasIcons.forRoute(tool.route,R.role)||tool.icon)+'</span><h2>'+title+'</h2><p>'+R.description(tool)+'</p><span class="arrow">'+(tool.route==='progress'&&R.role==='parent'?'استعرض التقدّم ←':'←')+'</span></a>');
    }
    for(const route of Object.keys(mapArtwork)){
      const icon=grid.querySelector('a[href="#'+route+'"] .icon');
      if(icon&&!icon.querySelector('[data-qabas-art]')) icon.innerHTML=QabasIcons.html(QabasIcons.forRoute(route,R.role));
    }
    adapt(grid);
    const cards=[...grid.children];
    const first={
      student:['#timss4','#timss8','#progress','#daily'],
      parent:['#progress','#guide','#timss4','#timss8'],
      teacher:['#qb-teacher','#qb-teacher-worksheet','#timss4','#timss8']
    }[R.role];
    const position=card=>first.includes(card.hash)?first.indexOf(card.hash):first.length+(R.entry(card.hash)?.order??100);
    cards.sort((a,b)=>position(a)-position(b));
    grid.append(...cards);
  }
  globalThis.QabasRoleUI=Object.freeze({init,switchTo,adapt,home,choose});
})();
