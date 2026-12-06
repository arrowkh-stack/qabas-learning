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
  function gradeLabel(value) {
    const grade=section(value);
    if (/^(?:رابع|٤|timss٤(?:math|science))(?=\s|$)/u.test(grade)) return 'رابع';
    if (/^(?:ثامن|٨|timss٨(?:math|science))(?=\s|$)/u.test(grade)) return 'ثامن';
    return '';
  }
  function studentSection(value) {
    const normalized=section(value);
    const match=/^(رابع|ثامن|٤|٨)\s+([٠-٩]{1,2})$/u.exec(normalized);
    if (match && !/^٠+$/u.test(match[2])) return gradeLabel(match[1])+'/'+match[2].replace(/^٠/u,'');
    const legacy=globalThis.QabasReportTransfer?.sectionKey(value);
    if (legacy && [4,8].includes(legacy.grade) && /^[1-9][0-9]?$/u.test(legacy.section)) {
      return (legacy.grade===4?'رابع':'ثامن')+'/'+digits(legacy.section);
    }
    return '';
  }
  function studentName(value) {
    const name=typeof value==='string'?spaces(value):'';
    return name.length<=80 && /^\p{L}[\p{L}\p{M}]*(?:[ \-’']\p{L}[\p{L}\p{M}]*)*$/u.test(name)?name:'';
  }
  const normalize=({name='',section:group=''}={})=>({name:studentName(name),section:studentSection(group)});
  const sectionExample=grade=>(gradeLabel(grade)||'رابع')+'/٢';
  function studentField(key,{grade,id,profile=false,required=false,icon=''}={}) {
    const name=key==='name';
    const label=(name?'اسم الطالب الثلاثي':'الصف والشعبة')+(required?'':' (اختياري)');
    const hint=name?'محمد أحمد علي':sectionExample(grade);
    return '<label>'+icon+'<span>'+label+'</span><input class="qabas-student-field" name="'+key+'"'+
      (id?' id="'+id+'"':'')+(profile?' data-qabas-pdf-profile="'+key+'"':'')+(required?' required':'')+
      ' dir="rtl" maxlength="'+(name?80:32)+'" autocomplete="off" placeholder="'+hint+'"></label>';
  }
  function validateStudentField(field,triplet=false) {
    const raw=field.value.trim(), name=field.name==='name';
    const value=name?studentName(raw):studentSection(raw);
    const valid=!raw || Boolean(value && (!name || !triplet || value.split(' ').length>=3));
    field.setCustomValidity(valid?'':name?'أدخل اسم الطالب الثلاثي بالحروف، أو اترك الحقل فارغًا.':
      'اكتب الصف والشعبة بهذه الصيغة: '+field.placeholder);
    if (!valid || (field.required&&!value)) return field.reportValidity();
    field.value=value;
    return true;
  }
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
    const group=identity.section.replace('/','-');
    const identityParts=[name,group].filter(Boolean);
    if (identityParts.length) {
      const parts=name&&group?[clip(name,233-bytes(group)),group]:[clip(name||group,236)];
      return parts.join(' - ').replace(/^(CON|PRN|AUX|NUL)$/i,'$1_')+'.pdf';
    }
    const scopeParts=String(scope??'').split(/\s*[|•·]\s*|\s+[-–—]\s+/u);
    const documentType=clean(type);
    const genericType=!documentType||/^قبس(?:للتعلم)?$/u.test(signature(documentType))?'مستند تعليمي':documentType;
    const order=[subject,grade,...scopeParts];
    const gradeSignature=signature(normalizedGrade);
    const seen=new Set([signature(genericType)]);
    const label=genericType.replace(/\p{M}/gu,'');
    const paper=/^(?:اختبار ورقي|ورقة عمل|أوراق عمل|نموذج إجابة)(?:\s|$)/u.test(label);
    const report=/^(?:تقرير|تقارير|رحلة التقدم)(?:\s|$)/u.test(label);
    const suffix=!paper&&(dated??report)?' - '+dateLabel(date):'';
    const limit=240-bytes(suffix+'.pdf');
    const parts=[clip(genericType,limit)];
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
          if (spaces(name)===spaces(identity[0]) &&
              (expected.section?studentSection(section)===expected.section:spaces(section)===spaces(identity[1]))) matching.add(key);
        } catch { /* Other keys also use the game prefix. */ }
      }
      if (matching.size===1) return matching.values().next().value;
    } catch { /* The game can run without local storage. */ }
    return exact;
  }
  if (typeof document!=='undefined') {
    document.addEventListener('input',event=>{
      const field=event.target;
      if (field.matches?.('.qabas-student-field')) field.setCustomValidity('');
      if (!field.matches?.(profileFields)) return;
      saveField(field);
      for (const other of document.querySelectorAll(profileFields)) {
        if (other!==field && other.dataset.qabasPdfProfile===field.dataset.qabasPdfProfile) other.value=profile()[field.dataset.qabasPdfProfile];
      }
    });
    document.addEventListener('change',event=>{
      const field=event.target;
      if (!field.matches?.(profileFields)) return;
      field.value=normalize({[field.name]:field.value})[field.name];
      saveField(field);
      document.dispatchEvent(new Event('qabas-pdf-profile'));
    });
    addEventListener('storage',event=>{
      if (event.key===(dataStorage().eventKey?.(profileKey) ?? profileKey) || event.key===null) {
        inPageProfile=undefined;
        syncFields();
      }
    });
  }
  globalThis.QabasPdfName=Object.freeze({filename,normalize,gradeLabel,studentField,studentName,studentSection,validateStudentField,profile,documentStudent,saveProfile,initFields,syncFields,title,pageTitle,print,download,gameKey});
})();
