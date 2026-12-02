(() => {
  const profileKey='qabas-pdf-student-v1';
  const titles=new WeakMap();
  let inPageProfile;
  const profileFields='input[data-qabas-pdf-profile]';
  const issueDate=new Intl.DateTimeFormat('en-CA',{
    timeZone:'Asia/Bahrain',year:'numeric',month:'2-digit',day:'2-digit'
  });
  const spaces=value=>QabasStudyName.plain(String(value ?? '').normalize('NFC'))
    .replace(/[\u061c\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/\s+/gu,' ').trim();
  const digits=value=>QabasStudyName.transform(value,part=>part.replace(/\bQB-[0-9A-F]{16}\b|[0-9۰-۹]/g,
    token=>token.length>1?token:'٠١٢٣٤٥٦٧٨٩'[token.charCodeAt(0)-(token>='۰'?0x6f0:48)]));
  const gradeNames=['','الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع'];
  function section(value) {
    return digits(spaces(value)).replace(/\s*[/\\–—-]\s*/gu,' ').replace(/^الصف\s+/u,'')
      .replace(/^([١-٩])(?=\s|$)/u,(_,n)=>gradeNames[n.charCodeAt(0)-0x660])
      .replace(/^(?:الرابع|رابع)(?:\s+(?:الابتدائي|ابتدائي))?(?=\s|$)/u,'رابع')
      .replace(/^(?:الثامن|ثامن|الثاني الإعدادي|ثاني إعدادي)(?:\s+(?:الإعدادي|إعدادي))?(?=\s|$)/u,'ثامن')
      .replace(/\s+(?:الشعبة|شعبة)\s+/gu,' ').replace(/\s+/gu,' ').trim();
  }
  const normalize=({name='',section:group=''}={})=>({
    name:[...spaces(name)].slice(0,60).join(''),section:[...section(group)].slice(0,32).join('')
  });
  function profile() {
    try { return normalize(JSON.parse(localStorage.getItem(profileKey)) || {}); }
    catch { return inPageProfile || normalize(); }
  }
  function syncFields() {
    const current=profile();
    for (const field of document.querySelectorAll(profileFields)) field.value=current[field.dataset.qabasPdfProfile];
    document.dispatchEvent(new Event('qabas-pdf-profile'));
  }
  function initFields(root,data=profile()) {
    for (const field of root.querySelectorAll(profileFields)) field.value=data[field.dataset.qabasPdfProfile];
  }
  function saveField(field) {
    const key=field.dataset.qabasPdfProfile;
    if (!['name','section'].includes(key)) return;
    try {
      if (globalThis.QabasPrivacyData && !QabasPrivacyData.canWrite(profileKey)) return;
      const current=normalize({...profile(),[key]:field.value});
      inPageProfile=current;
      if (current.name || current.section) localStorage.setItem(profileKey,JSON.stringify(current));
      else localStorage.removeItem(profileKey);
    } catch { /* Editable fields remain available if browser storage is disabled. */ }
  }
  const clean=value=>digits(spaces(value)).replace(/[\x00-\x1f\x7f-\x9f<>:"/\\|?*]/gu,' ')
    .replace(/(?:\s*\.pdf)+\s*$/gi,'').replace(/\s+/gu,' ').replace(/^[.\s-]+|[.\s-]+$/gu,'');
  const signature=value=>value.replace(/\p{M}|\s+/gu,'').replace(/[أإآ]/gu,'ا').replace(/^ال/u,'').toLowerCase();
  function dateLabel(value) {
    const parts=Object.fromEntries(issueDate.formatToParts(value).map(({type,value})=>[type,value]));
    return digits([parts.year,parts.month,parts.day].join('-'));
  }
  function filename({type='مستند تعليمي',subject='',grade='',scope='',student,dated=false,date=Date.now()}={}) {
    const identity=normalize(student || {});
    const name=clean(identity.name), group=clean(identity.section);
    const order=name||group?[name,group||grade,type,subject,scope]:[type,subject,grade,scope];
    const parts=[],seen=new Set();
    const gradeSignature=signature(section(grade));
    for (const value of order) {
      const part=clean(value), key=signature(part);
      const gradePart=part!==name && gradeSignature && signature(section(part))===gradeSignature;
      if (!key || seen.has(key) || (gradePart && seen.has(gradeSignature))) continue;
      parts.push(part);
      seen.add(key);
      if (gradePart || (part===group && signature(group.split(' ')[0])===gradeSignature)) seen.add(gradeSignature);
    }
    const suffix=dated?' - '+dateLabel(date):'';
    const body=(parts.join(' - ')||'مستند تعليمي')
      .replace(/^(CON|PRN|AUX|NUL|(?:COM|LPT)[١-٩¹²³])(?=\.|$)/i,'$1_');
    // Keep the complete identity prefix and leave room for the date on filesystems with byte limits.
    const encoder=new TextEncoder();
    let limit=240-encoder.encode(suffix+'.pdf').length, clipped='';
    for (const char of body) {
      limit-=encoder.encode(char).length;
      if (limit<0) break;
      clipped+=char;
    }
    return clipped.replace(/[.\s-]+$/gu,'')+suffix+'.pdf';
  }
  function title(target,documentName,onFinish) {
    if (!documentName || titles.has(target)) return false;
    const doc=target.document, previous=doc.title;
    const media=target.matchMedia('print');
    let timer;
    const restore=()=>{
      clearTimeout(timer);
      doc.title=previous;
      titles.delete(target);
      target.removeEventListener('afterprint',restore);
      target.removeEventListener('focus',onFocus);
      if (media.removeEventListener) media.removeEventListener('change',onMedia);
      else media.removeListener?.(onMedia);
      onFinish?.();
    };
    const onMedia=event=>{ if (!event.matches) restore(); };
    const onFocus=()=>{
      if (media.matches) return;
      clearTimeout(timer);
      timer=setTimeout(restore,500);
    };
    titles.set(target,{restore,previous});
    doc.title=documentName.replace(/\.pdf$/i,'');
    target.addEventListener('afterprint',restore,{once:true});
    target.addEventListener('focus',onFocus,{once:true});
    if (media.addEventListener) media.addEventListener('change',onMedia);
    else media.addListener?.(onMedia);
    timer=setTimeout(restore,120000);
    return true;
  }
  function print(options,target=window,onFinish) {
    if (!title(target,filename(options),onFinish)) return;
    try { target.print(); }
    catch (error) { titles.get(target)?.restore(); throw error; }
  }
  const pageTitle=()=>titles.get(window)?.previous ?? document.title;
  function download(blob,options) {
    const link=document.createElement('a'), url=URL.createObjectURL(blob);
    link.href=url;
    link.download=filename(options);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function fields() {
    return '<details class="qb-no-print qabas-pdf-profile"><summary>بيانات الطالب لملفات PDF</summary>'+
      '<p>استخدم اسم الطالب أو اسمًا مستعارًا. تُحفظ البيانات على هذا المتصفح.</p>'+
      '<div class="result-report-student">'+
      '<label>اسم الطالب الثلاثي (اختياري)<input data-qabas-pdf-profile="name" maxlength="60" autocomplete="off" placeholder="محمد أحمد علي"></label>'+
      '<label>الصف والشعبة (اختياري)<input data-qabas-pdf-profile="section" maxlength="32" autocomplete="off" placeholder="رابع ١"></label></div></details>';
  }
  function gameKey(prefix,identity,version) {
    const exact=prefix+JSON.stringify(identity);
    try {
      if (localStorage.getItem(exact)!==null || localStorage.getItem(exact+version)!==null) return exact;
      const expected=normalize({name:identity[0],section:identity[1]});
      const matching=new Set();
      for(let i=0;i<localStorage.length;i++){
        const stored=localStorage.key(i);
        if (!stored?.startsWith(prefix)) continue;
        const key=stored.endsWith(version)?stored.slice(0,-version.length):stored;
        try {
          const [name,section]=JSON.parse(key.slice(prefix.length));
          const value=normalize({name,section});
          if (value.name===expected.name && value.section===expected.section) matching.add(key);
        } catch { /* Other keys also use the game prefix. */ }
      }
      if (matching.size===1) return matching.values().next().value;
    } catch { /* The game can run without local storage. */ }
    return exact;
  }
  if (typeof document!=='undefined') {
    document.addEventListener('input',event=>{
      const field=event.target;
      if (!field.matches?.(profileFields)) return;
      saveField(field);
      for (const other of document.querySelectorAll(profileFields)) {
        if (other!==field && other.dataset.qabasPdfProfile===field.dataset.qabasPdfProfile) other.value=field.value;
      }
    });
    addEventListener('storage',event=>{
      if (event.key===profileKey || event.key===null) syncFields();
    });
  }
  globalThis.QabasPdfName=Object.freeze({filename,normalize,profile,initFields,syncFields,fields,title,pageTitle,print,download,gameKey});
})();
