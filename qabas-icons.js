(() => {
  // The transparent WebP atlas uses eight columns and eight rows of equal square tiles.
  const atlasRows = [
    'achievement android-device answers apple-device bank cell companion daily',
    'desk diagnostic download earth enrichment family-progress family flag',
    'games gem grade-eight grade-four heart-empty heart home install',
    'issue lab leaf library map mastery math motion',
    'paper print privacy progress race remedial report review',
    'science settings simulation sound-off sound system training transfer',
    'treasure water student parent teacher vision timss teacher-guide',
    'teacher-tools',
  ];
  const atlasTiles = new Map(atlasRows.flatMap((row,y)=>row.split(' ').map((name,x)=>[name,[x,y]])));
  const routes = Object.freeze({
    '':'home', story:'vision', timss:'timss', 'timss-about':'timss', timss4:'grade-four', timss8:'grade-eight',
    training:'training', simulation:'simulation', 'paper-assessment':'paper', library:'library', mastery:'mastery',
    daily:'daily', games:'games', 'fourth-math-games':'games', progress:'progress', 'progress-transfer':'transfer',
    guide:'family', teachers:'teacher-guide', 'qb-teacher':'teacher-tools', 'qb-teacher-worksheet':'paper',
    'qb-teacher-exam':'simulation', institution:'achievement', privacy:'privacy', 'qb-settings':'settings',
    install:'install', issue:'issue'
  });
  const subjectArt=Object.freeze({timss4math:'math',timss4science:'lab',timss8math:'progress',timss8science:'science'});
  const subject=path=>Object.hasOwn(subjectArt,path)?subjectArt[path]:'';
  const families = [
    [/^grade[48]-(?:math|science)-bank/, 'bank'], [/^qb-(?:diagnostic|skills-run)-/, 'diagnostic'],
    [/^(?:simulation|qb-sim|qb-full)-/, 'simulation'], [/^(?:worksheet|qb-skills-paper)-/, 'paper'],
    [/^qb-desk-/, 'desk'], [/^qb-map-/, 'map'], [/^qb-mistakes-/, 'review'],
    [/^qb-lessons-/, 'companion'], [/^qb-skills-practice-/, 'remedial'], [/^(?:qb-)?daily-/, 'daily'],
    [/^(?:qb-)?games-|^qb-skills-games-/, 'games'], [/^science-games-/, 'science'], [/^qb-labs-/, 'lab'], [/^qb-parent-/, 'family-progress']
  ];
  // Lesson artwork changes only pictographs; equations, numbers and diagram symbols remain text.
  const pictographs = Object.freeze({
    '📋':'paper','📁':'bank','📊':'report','📈':'report','📉':'report','📐':'math','📏':'math','🔢':'math','🧮':'math',
    '✏':'paper','✍':'paper','🔍':'diagnostic','🔎':'diagnostic','🧠':'mastery','💡':'companion','🧩':'remedial',
    '⚖':'math','🎲':'math','🪙':'math','🍕':'math','💯':'math','🔗':'map','🔄':'review','⚗':'lab','🧪':'lab',
    '🔬':'science','🦠':'cell','🧬':'cell','🌱':'leaf','🌿':'leaf','🍃':'leaf','🌻':'leaf','🐾':'leaf','🦋':'leaf',
    '🌲':'leaf','🌳':'leaf','🌾':'leaf','🌍':'earth','🌎':'earth','🌏':'earth','🌋':'earth','⛰':'earth','🌧':'earth',
    '🌊':'water','💧':'water','☔':'water','🧊':'water','🛢':'lab','🔋':'motion','🔌':'motion','⚡':'motion',
    '🔥':'motion','🧲':'motion','🛹':'motion','🎈':'motion','⏱':'motion','🎚':'settings','🔺':'math','🔵':'math','🪞':'science',
    '⚛':'science','🟰':'math','🏫':'teacher-tools','🧱':'grade-four','🔊':'sound','🏅':'achievement'
  });

  const curriculumArt=new Set(['geometry','ruler','fractions','energy','heat','animal','body','density','water-state']);
  function html(name) {
    const semantic=globalThis.QabasCurriculumArt?.html(name);
    if (semantic) return semantic;
    const topic=globalThis.QabasCurriculumIcons?.art(name);
    if (topic) return '<span class="qabas-art qabas-topic-art" data-qabas-art="'+name+'" data-topic-sheet="'+topic.sheet+
      '" aria-hidden="true" style="--q-art-x:'+topic.x+'%;--q-art-y:'+topic.y+'%"></span>';
    if (curriculumArt.has(name)) return '<span class="qabas-art qabas-curriculum-art" data-qabas-art="'+name+'" aria-hidden="true">'+(name==='water-state'?html('water'):'')+'</span>';
    if (name==='family-progress') return '<span class="qabas-art qabas-family-art" data-qabas-art="family-progress" aria-hidden="true">'+html('family')+html('report')+'</span>';
    const tile=atlasTiles.get(name);
    if (!tile) return '';
    const [x,y]=tile;
    return '<span class="qabas-art qabas-raster" data-qabas-art="'+name+'" aria-hidden="true" style="--q-art-x:'+
      (x*100/7).toFixed(5)+'%;--q-art-y:'+(y*100/7).toFixed(5)+'%"></span>';
  }
  function tile(name) {
    const artwork=html(name);
    return artwork ? '<span class="qabas-icon-tile qabas-icon-small" aria-hidden="true">'+artwork+'</span>' : '';
  }
  function forRoute(route,role) {
    if (typeof route!=='string') return '';
    const key = route.replace(/^#/,'').split('~')[0];
    if (key==='progress' && role==='parent') return 'family-progress';
    return Object.hasOwn(routes,key) ? routes[key] : subject(key) || families.find(([pattern])=>pattern.test(key))?.[1] || '';
  }
  function lesson(value,fallback) {
    const glyph = value.replace(/\ufe0f/g,'');
    const name = Object.hasOwn(pictographs,glyph) ? pictographs[glyph] : /\p{Extended_Pictographic}/u.test(glyph) ? fallback : '';
    return html(name) || value;
  }
  function mount(root) {
    for (const slot of root.querySelectorAll('[data-qabas-icon]')) {
      slot.innerHTML=html(slot.dataset.qabasIcon);
    }
  }
  const actionPaths={
    back:'M4 12h16m-7-7 7 7-7 7', close:'m6 6 12 12M18 6 6 18',
    check:'m5 12 4 4L19 6', pending:'M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    warning:'M12 4 2.5 20h19L12 4Zm0 6v4m0 3h.01', skip:'M21 12H7m6-6-6 6 6 6M3 5v14',
    save:'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
    resume:'m8 5 12 7-12 7V5Z', pause:'M9 5v14m6-14v14', restart:'M3 12a9 9 0 1 1 3 6.7M3 4v8h8',
    delete:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7',
    cancel:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-3-13 6 6m0-6-6 6',
    stop:'M6 6h12v12H6z', edit:'m4 20 4-1L20 7l-3-3L5 16z',
    view:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    next:'M20 12H4m7-7-7 7 7 7', download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    info:'M12 11v6m0-10h.01m9 5a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
    copy:'M8 8h12v12H8zM16 8V4H4v12h4', print:'M6 9V4h12v5M6 16H3V9h18v7h-3M6 14h12v6H6z',
    hint:'M9 18h6m-5 3h4m-6-6c0-1-3-3-3-7a7 7 0 0 1 14 0c0 4-3 6-3 7',
    settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4',
    submit:'m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13',
    more:'M5 12h.01m6.99 0h.01m6.99 0h.01',
    search:'M16 16l4 4M18 11A7 7 0 1 1 4 11a7 7 0 0 1 14 0',
    upload:'M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4',
    share:'M12 16V4m-4 4 4-4 4 4M7 11H4v9h16v-9h-3',
    switch:'M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4',
    sound:'M3 9v6h4l5 4V5L7 9H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
    map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15',
    report:'M4 4h16v12h-8l-5 4v-4H4V4Zm4 5h8m-8 3h6'
  };
  function action(name) {
    if(!Object.hasOwn(actionPaths,name)) return '';
    return '<svg class="qabas-action-icon" data-icon-action="'+name+'" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+actionPaths[name]+'"/></svg>';
  }
  globalThis.QabasIcons=Object.freeze({html,tile,subject,forRoute,lesson,mount,action});
  document.addEventListener('DOMContentLoaded',()=>mount(document),{once:true});
})();
