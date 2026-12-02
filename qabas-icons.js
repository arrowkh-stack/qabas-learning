(() => {
  const directory=new URL('./icons/',document.currentScript.src);
  const sprite=new URL('platform.svg',directory).href;
  const files={
    timss:'map-timss.svg',vision:'map-vision.svg','grade-four':'map-grade-four.svg','grade-eight':'map-grade-eight.svg',
    'teacher-tools':'map-teacher-tools.svg','teacher-guide':'map-teacher-guide.svg',
    teacher:'role-teacher.svg',parent:'role-parent.svg',student:'role-student.svg'
  };
  const names=new Set(('home daily training math science bank simulation paper answers lab games progress diagnostic map change-role search print download transfer privacy report install library mastery achievement teacher-work family settings review desk treasure race sound sound-off light dark system apple-device android-device earth leaf cell motion water').split(' '));
  const routes={
    '':'home',story:'vision',timss:'timss','timss-about':'timss',timss4:'grade-four',timss8:'grade-eight',
    training:'training',simulation:'simulation','paper-assessment':'paper',library:'library',mastery:'mastery',
    daily:'daily',games:'games','fourth-math-games':'games',progress:'progress','progress-transfer':'transfer',
    guide:'family',teachers:'teacher-guide','qb-teacher':'teacher-tools','qb-teacher-worksheet':'paper',
    institution:'achievement',privacy:'privacy','qb-settings':'settings',install:'install',issue:'report'
  };
  const families=[
    [/^grade[48]-(?:math|science)-bank/,'bank'],
    [/^qb-(?:diagnostic|skills-run)-/,'diagnostic'],
    [/^(?:simulation|qb-sim|qb-full)-/,'simulation'],
    [/^(?:worksheet|qb-skills-paper)-/,'paper'],
    [/^qb-(?:desk)-/,'desk'],[/^qb-map-/,'map'],[/^qb-mistakes-/,'review'],
    [/^qb-(?:lessons|skills-practice)-/,'training'],[/^(?:qb-)?daily-/,'daily'],
    [/^(?:games|qb-games|qb-skills-games)-/,'games'],[/^qb-labs-/,'lab'],[/^qb-parent-/,'family'],
    [/^timss[48]math/,'math'],[/^timss[48]science/,'science']
  ];
  const legacy={
    '🏠':'home','⌂':'home','🧭':'vision','🏆':'daily','🏅':'achievement','💡':'mastery','🌐':'timss',
    '📚':'training','📘':'library','📖':'teacher-guide','🧮':'math','📐':'math','🔢':'math','🔬':'science','🧪':'lab',
    '📄':'paper','🗂':'bank','🗃':'bank','🖥':'simulation','💻':'simulation','🎮':'games','💎':'treasure','🚗':'race',
    '⭐':'progress','★':'progress','🧠':'mastery','🔍':'search','⌕':'search','🗺':'map','📊':'progress','📈':'progress',
    '🛡':'privacy','🔒':'privacy','⇄':'transfer','⚙':'settings','💬':'report','📲':'install','▤':'teacher-tools',
    '🤝':'family','👪':'family','📗':'library','📂':'bank','👩‍🏫':'teacher-guide','🎒':'student','🏫':'teacher-tools','📝':'paper','🎯':'diagnostic','✦':'daily',
    '🔧':'settings','🌟':'daily','📏':'math','📋':'paper','🖨':'print','⬇':'download','🎓':'training',
    '➕':'math','⌚':'daily','🧩':'training','🎨':'training','📌':'map','🌱':'science','🧬':'science','🧱':'grade-four','🌍':'earth','🌎':'earth','🌏':'earth','⛰':'earth','🌋':'earth','🌧':'earth',
    '🌿':'leaf','🍃':'leaf','🍀':'leaf','🌻':'leaf','🌲':'leaf','🌾':'leaf','🐾':'leaf',
    '🦠':'cell','💧':'water','🌊':'water','☔':'water','⏱':'motion','🎚':'settings','🎈':'motion',
    '🧲':'motion','⚡':'motion','🔥':'motion','🔋':'motion','🔌':'motion','⚖':'math','✖':'math'
  };
  function html(name) {
    if(Object.hasOwn(files,name)) {
      return '<img data-qabas-art="'+name+'" class="qabas-art role-artwork" src="'+new URL(files[name],directory).href+
        '" width="96" height="96" alt="" aria-hidden="true">';
    }
    if(!names.has(name)) return '';
    return '<svg data-qabas-art="'+name+'" class="qabas-art" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">'+
      '<use href="'+sprite+'#'+name+'"></use></svg>';
  }
  function forRoute(route) {
    if(typeof route!=='string') return '';
    if(route.includes('number-treasures.html')) return 'treasure';
    if(route.includes('bahrain-knowledge-drive.html')) return 'race';
    if(route.includes('institution.html')) return 'achievement';
    const key=route.replace(/^#/,'').split('~')[0];
    return Object.hasOwn(routes,key)?routes[key]:families.find(([pattern])=>pattern.test(key))?.[1]||'';
  }
  function fromText(value) {
    const text=String(value??'').trim().replace(/\ufe0f/g,'');
    return Object.hasOwn(legacy,text)?legacy[text]:'';
  }

  const iconSlots=[
    '.card > .icon','.compact-nav-icon','.qabas-game-card-icon','.assessment-action-icon','.training-choice-icon',
    '.qb-journey-icon','[data-qabas-install] > span[aria-hidden="true"]','[data-qabas-icon]'
  ].join(',');
  const cards='a.card,button.card,.training-choice,.qabas-game-card,.assessment-action,.qdoc-card,.qi-choice,.qprivacy-card,.island';
  function decorate(root) {
    const slots=root.matches?.(iconSlots)?[root]:[];
    slots.push(...root.querySelectorAll(iconSlots));
    for(const slot of slots){
      if(slot.querySelector('[data-qabas-art]') || slot.matches('.assessment-icon-formula,.assessment-icon-venn')) continue;
      const control=slot.closest('button,a');
      const mode=control?.dataset.assessmentMode;
      const route=control?.dataset.route ?? control?.dataset.roleRoute ?? control?.getAttribute('href');
      const kind=slot.dataset.qabasIcon || (mode==='worksheet'?'paper':mode==='simulation'?'simulation':mode==='practice'?'training':mode) ||
        (slot.closest('.training-choice')?(slot.closest('.math')?'math':'science'):forRoute(route)) || fromText(slot.textContent);
      if(!kind) continue;
      const markup=html(kind);
      if(markup) slot.innerHTML=markup;
    }
    const controls=root.matches?.(cards)?[root]:[];
    controls.push(...root.querySelectorAll(cards));
    for(const control of controls) control.classList.add('qabas-interactive-card');
  }
  document.addEventListener('DOMContentLoaded',()=>{
    decorate(document);
    new MutationObserver(records=>{
      for(const record of records) for(const node of record.addedNodes) if(node.nodeType===1) decorate(node);
    }).observe(document.body,{childList:true,subtree:true});
  },{once:true});
  globalThis.QabasIcons=Object.freeze({html,forRoute,fromText});
})();
