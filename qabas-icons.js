(() => {
  const directory = new URL('./icons/', document.currentScript.src);
  const files = Object.freeze({
    vision:'map-vision.svg', timss:'map-timss.svg', 'teacher-tools':'map-teacher-tools.svg',
    'teacher-guide':'map-teacher-guide.svg',
    teacher:'role-teacher.svg', parent:'role-parent.svg', student:'role-student.svg'
  });
  // The transparent WebP atlas uses eight columns and seven rows of equal square tiles.
  const atlasRows = [
    'achievement android-device answers apple-device bank cell companion daily',
    'desk diagnostic download earth enrichment family-progress family flag',
    'games gem grade-eight grade-four heart-empty heart home install',
    'issue lab leaf library map mastery math motion',
    'paper print privacy progress race remedial report review',
    'science settings simulation sound-off sound system training transfer',
    'treasure water',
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
  const families = [
    [/^grade[48]-(?:math|science)-bank/, 'bank'], [/^qb-(?:diagnostic|skills-run)-/, 'diagnostic'],
    [/^(?:simulation|qb-sim|qb-full)-/, 'simulation'], [/^(?:worksheet|qb-skills-paper)-/, 'paper'],
    [/^qb-desk-/, 'desk'], [/^qb-map-/, 'map'], [/^qb-mistakes-/, 'review'],
    [/^qb-lessons-/, 'companion'], [/^qb-skills-practice-/, 'remedial'], [/^(?:qb-)?daily-/, 'daily'],
    [/^(?:qb-)?games-|^qb-skills-games-/, 'games'], [/^qb-labs-/, 'lab'], [/^qb-parent-/, 'family-progress'],
    [/^timss[48]math/, 'math'], [/^timss[48]science/, 'science']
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

  function html(name) {
    if (Object.hasOwn(files,name)) {
      return '<img class="qabas-art" data-qabas-art="'+name+'" aria-hidden="true" src="'+new URL(files[name],directory).href+
        '" alt="" width="96" height="96">';
    }
    const tile=atlasTiles.get(name);
    if (!tile) return '';
    const [x,y]=tile;
    return '<span class="qabas-art qabas-raster" data-qabas-art="'+name+'" aria-hidden="true" style="--q-art-x:'+
      (x*100/7).toFixed(5)+'%;--q-art-y:'+(y*100/6).toFixed(5)+'%"></span>';
  }
  function forRoute(route,role) {
    if (typeof route!=='string') return '';
    const key = route.replace(/^#/,'').split('~')[0];
    if (key==='progress' && role==='parent') return 'family-progress';
    return Object.hasOwn(routes,key) ? routes[key] : families.find(([pattern])=>pattern.test(key))?.[1] || '';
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
  globalThis.QabasIcons=Object.freeze({html,forRoute,lesson,mount});
  document.addEventListener('DOMContentLoaded',()=>mount(document),{once:true});
})();
