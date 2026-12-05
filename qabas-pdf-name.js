(() => {
  const dataStorage=()=>globalThis.QabasRoles?.storage || globalThis.localStorage;
  const profileKey='qabas-pdf-student-v1';
  const titles=new WeakMap();
  let inPageProfile;
  globalThis.QabasRoles?.onChange(()=>{inPageProfile=undefined;});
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
    return digits(spaces(value)).replace(/\s*[/\\–—-]\s*/gu,' ')
      .replace(/^الصف\s+([١-٩])(?=\s|$)/u,(_,n)=>gradeNames[n.charCodeAt(0)-0x660])
      .replace(/^(?:الصف|صف)\s+/u,'')
      .replace(/^([١-٩])(?=\s)/u,(_,n)=>gradeNames[n.charCodeAt(0)-0x660])
      .replace(/^(?:الرابع|رابع)(?:\s+(?:الابتدائي|ابتدائي))?(?=\s|[٠-٩]|$)/u,'رابع ')
      .replace(/^(?:الثامن|ثامن|الثاني الإعدادي|ثاني إعدادي)(?:\s+(?:الإعدادي|إعدادي))?(?=\s|[٠-٩]|$)/u,'ثامن ')
      .replace(/\s+(?:الشعبة|شعبة)\s+/gu,' ').replace(/\s+/gu,' ').trim();
  }
  const normalize=({name='',section:group=''}={})=>({
    name:[...spaces(name)].slice(0,60).join(''),section:[...section(group)].slice(0,32).join('')
  });
  function profile(source) {
    const storage=globalThis.QabasRoles?.familyStores?.[source] || dataStorage();
    const fallback=source===undefined?inPageProfile:undefined;
    try { return normalize(JSON.parse(storage.getItem(profileKey)) || fallback || {}); }
    catch { return fallback || normalize(); }
  }
  function documentStudent() {
    return globalThis.QabasRoles?.role==='teacher'?normalize():profile();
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
    saveProfile({...profile(),[key]:field.value});
  }
  function saveProfile(data) {
    const current=normalize(data);
    try {
      if (globalThis.QabasPrivacyData && !QabasPrivacyData.canWrite(profileKey)) return;
      if (current.name || current.section) dataStorage().setItem(profileKey,JSON.stringify(current));
      else dataStorage().removeItem(profileKey);
      inPageProfile=undefined;
    } catch { inPageProfile=current; }
  }
  const clean=value=>digits(spaces(value)).replace(/[\x00-\x1f\x7f-\x9f<>:"/\\|?*]/gu,' ')
    .replace(/(?:\s*\.pdf)+\s*$/gi,'').replace(/\s+/gu,' ').replace(/^[.\s-]+|[.\s-]+$/gu,'');
  const signature=value=>value.replace(/\p{M}|\s+/gu,'').replace(/[أإآ]/gu,'ا').replace(/^(?:مادة)?ال/u,'').toLowerCase();
  function dateLabel(value) {
    const date=new Date(value);
    const parts=Object.fromEntries(issueDate.formatToParts(Number.isNaN(date.getTime())?Date.now():date)
      .map(({type,value})=>[type,value]));
    return digits([parts.year,parts.month,parts.day].join('-'));
  }
  const encoder=new TextEncoder();
  const bytes=value=>encoder.encode(value).length;
  function clip(value,limit) {
    let result='';
    for (const char of value) {
      limit-=bytes(char);
      if (limit<0) break;
      result+=char;
    }
    return result.replace(/[.\s-]+$/gu,'');
  }
  function filename({type='مستند تعليمي',subject='',grade='',scope='',student,dated,date=Date.now()}={}) {
    const identity=normalize(student || {});
    const name=clean(identity.name), normalizedGrade=clean(section(grade));
    const classOnly=/^(?:(?:الشعبة|شعبة)\s+)?(?:[٠-٩]+|[أبجد]|هـ?)$/u.test(identity.section);
    const group=clean(classOnly&&normalizedGrade?
      normalizedGrade+' '+identity.section.replace(/^(?:الشعبة|شعبة)\s+/u,''):identity.section);
    const personal=Boolean(name||group);
    const identityParts=(personal?[name,group||normalizedGrade]:[]).filter(Boolean);
    const scopeParts=String(scope??'').split(/\s*[|•·]\s*|\s+[-–—]\s+/u);
    const documentType=clean(type);
    const genericType=!documentType||/^قبس(?:للتعلم)?$/u.test(signature(documentType))?'مستند تعليمي':documentType;
    const order=personal?[subject,...scopeParts]:[subject,grade,...scopeParts];
    const gradeSignature=signature(normalizedGrade);
    const seen=new Set([signature(genericType),...identityParts.map(signature)]);
    if (personal&&gradeSignature) seen.add(gradeSignature);
    const label=genericType.replace(/\p{M}/gu,'');
    const paper=/^(?:اختبار ورقي|ورقة عمل|أوراق عمل|نموذج إجابة)(?:\s|$)/u.test(label);
    const report=/^(?:تقرير|تقارير|رحلة التقدم)(?:\s|$)/u.test(label);
    const suffix=!paper&&(dated??report)?' - '+dateLabel(date):'';
    const limit=240-bytes(suffix+'.pdf');
    let parts=[...identityParts,genericType];
    if (bytes(parts.join(' - '))>limit) {
      const [first,second]=identityParts;
      const typePart=clip(genericType,Math.min(bytes(genericType),80));
      const groupPart=second?clip(second,52):'';
      const used=bytes(typePart)+bytes(groupPart)+(groupPart?6:3);
      parts=[first?clip(first,limit-used):'',groupPart,typePart].filter(Boolean);
    }
    for (const value of order) {
      const part=clean(value);
      const key=gradeSignature&&signature(section(part))===gradeSignature?gradeSignature:signature(part);
      if (!key || seen.has(key)) continue;
      const available=limit-bytes(parts.join(' - '))-3;
      if (available<1) break;
      const fitted=clip(part,available);
      if (!fitted) break;
      parts.push(fitted);
      seen.add(key);
      if (fitted!==part) break;
    }
    const body=parts.join(' - ')
      .replace(/^(CON|PRN|AUX|NUL|(?:COM|LPT)[١-٩¹²³])(?=\.|$)/i,'$1_');
    return clip(body,limit)+suffix+'.pdf';
  }
  function title(target,documentName,onFinish) {
    if (!documentName || titles.has(target)) return false;
    const doc=target.document, previous=doc.title;
    const media=target.matchMedia('print');
    let timer;
    const restore=()=>{
      if (titles.get(target)?.restore!==restore) return;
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
  function gameKey(prefix,identity,version) {
    const exact=prefix+JSON.stringify(identity);
    try {
      if (dataStorage().getItem(exact)!==null || dataStorage().getItem(exact+version)!==null) return exact;
      const expected=normalize({name:identity[0],section:identity[1]});
      const matching=new Set();
      for(let i=0;i<dataStorage().length;i++){
        const stored=dataStorage().key(i);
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
      if (event.key===(dataStorage().eventKey?.(profileKey) ?? profileKey) || event.key===null) {
        inPageProfile=undefined;
        syncFields();
      }
    });
  }
  globalThis.QabasPdfName=Object.freeze({filename,normalize,profile,documentStudent,saveProfile,initFields,syncFields,title,pageTitle,print,download,gameKey});
})();
