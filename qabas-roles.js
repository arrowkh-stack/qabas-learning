(() => {
  const preference='qabas-roles-v1';
  const rolesScript=globalThis.document?.currentScript?.src;
  const dailyDescription='سؤال جديد كل يوم دراسي.';
  const roles=Object.freeze({
    teacher:{label:'المعلم', card:'أنا معلم', motto:'أصنع التميّز', icon:'role-teacher.svg', mascot:'organise',
      mission:'أُمكّن طلابي، وأنمّي قدراتهم، وأصنع فرص النجاح.', welcome:'مرحبًا بك يا صانع التميز',
      intro:'بخبرتك وعطائك، تصنع فرص النجاح، وتنمّي قدرات طلابك، وتسهم في بناء جيل يرفع اسم البحرين.',
      tools:'في قَبَس، تجد أدوات تساعدك على التخطيط والتدريب والتشخيص والتقويم وتنمية المهارات والكفايات.',
      closing:'بعطائك اليوم... نصنع مستقبل الغد.', map:'أدواتك لصناعة التميز'},
    parent:{label:'ولي الأمر',card:'أنا ولي أمر',motto:'أساند التميّز',icon:'role-parent.svg',mascot:'family',
      mission:'أدعم ابني، وأشجعه، وأشاركه رحلة النجاح.',welcome:'مرحبًا بك يا شريك النجاح',
      intro:'بدعمك وتشجيعك ومتابعتك، تمنح ابنك الثقة ليكتشف قدراته ويحقق طموحاته.',
      tools:'في قَبَس، تجد أدوات تساعدك على متابعة رحلة تعلم ابنك، والتدريب معه، واكتشاف نقاط قوته وفرص تحسينه.',
      closing:'بدعمك... ينمو التميز.', map:'أدواتك لمساندة رحلة نجاح ابنك'},
    student:{label:'الطالب',card:'أنا طالب',motto:'أحقق التميّز',icon:'role-student.svg',mascot:'welcome',
      mission:'أتعلّم، وأتحدى نفسي، وأرفع اسم وطني.',welcome:'مرحبًا بك يا بطل المستقبل',
      intro:'كل سؤال تحلّه، وكل فكرة تكتشفها، وكل تحدٍّ تتغلب عليه، هو خطوة نحو نجاحك وتميز وطنك البحرين.',
      tools:'في قَبَس، ستتعلّم وتلعب وتكتشف وتتحدى نفسك وتنمّي مهاراتك في الرياضيات والعلوم.',
      closing:'تعلّم بثقة... وتألق بطموح.', map:'عالمك للتعلم والاكتشاف والتميز'}
  });
  function roleImage(role, className='', loading='eager') {
    const image=document.createElement('img');
    const asset='./assets/visual-v2/mascot/'+(roles[role]||roles.student).mascot+'.webp';
    image.src=rolesScript?new URL(asset,rolesScript).href:asset;
    image.className=className;
    image.alt='';
    image.width=384;
    image.height=384;
    image.decoding='async';
    image.loading=loading;
    image.setAttribute('aria-hidden','true');
    image.addEventListener('error',()=>image.remove(),{once:true});
    return image;
  }
  function preferences() {
    try { return JSON.parse(localStorage.getItem(preference)) || {}; }
    catch { return {}; }
  }
  let settings=preferences();
  const selectedRole=value=>Object.hasOwn(roles,value)?value:null;
  let initial=selectedRole(settings.role);
  let role=initial || 'student';
  let familyAccess=role==='parent'&&settings.familyAccess===true;
  let version=0;
  const changeHandlers=new Set();
  const namespace='qabas-role-data:';
  const realm=()=>role==='teacher'?'teacher':role==='parent'&&!familyAccess?'parent':'learner';
  const localKeys=/^(?:qabas-learning-(?:attempts-v1$|last-form-v1-)|qabas-pdf-student-v1$|qabas-next-v1-(?:evidence$|reviews$|lab-log$|lab-history$|diagnostic-queue-|lesson-resume$|last-subject$|science8-last-forms$|draft-|math8-form-)|qabas-science-timss[48]science-[12]-(?:drive|treasures):|pearls-v1:|bahrain-drive-v1:|qabas-(?:privacy-reset-v1$|transfer-))/;
  function scopedStorage(area) {
    const physical=key=>area()!=='learner'&&localKeys.test(key)?namespace+area()+':'+key:key;
    function visibleKeys() {
      const current=area(), prefix=namespace+current+':';
      return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(Boolean)
        .filter(key=>key.startsWith(prefix) || (!key.startsWith(namespace) && (current==='learner'||!localKeys.test(key))))
        .map(key=>key.startsWith(prefix)?key.slice(prefix.length):key);
    }
    return Object.freeze({getItem:key=>localStorage.getItem(physical(key)),setItem:(key,value)=>localStorage.setItem(physical(key),value),
      removeItem:key=>localStorage.removeItem(physical(key)),keys:visibleKeys,get length(){return visibleKeys().length;},
      key:index=>visibleKeys()[index]??null,eventKey:physical});
  }
  const storage=scopedStorage(realm);
  const familyStores={learner:scopedStorage(()=>'learner'),parent:scopedStorage(()=>'parent')};
  const familySource=()=>settings.familyProgressSource==='parent'?'parent':'learner';
  const labels={family:'دعم التعلّم',practice:'التعلّم والتدريب',assess:'الاختبارات والتشخيص',progress:'التقدّم والتقارير',
    professional:'الإعداد والتقويم',explore:'الألعاب والاستكشاف',services:'الخدمات'};
  // [route, label, icon, group, visible roles, level for other roles, benefit, homepage order, keywords]
  const rows=[
    ['', 'الصفحة الرئيسية','home','services','tps','full','العودة إلى واجهتك.'],
    ['story','رؤيتنا ورسالتنا','vision','services','tps','full','هوية المنصة وأهدافها.',10],
    ['timss','رحلة TIMSS 2027','timss','practice','tps','full','التعرّف إلى الدراسة والتدريب.',20],
    ['timss-about',{parent:'دليل الاستعداد للدراسة',student:'عن دراسة TIMSS',teacher:'عن دراسة TIMSS'},'timss','practice','tps','full','المجالات المعرفية والجاهزية الرقمية.'],
    ['timss4','الصف الرابع الابتدائي','grade-four','practice','tps','simple','مسارا الرياضيات والعلوم.',30],
    ['timss8','الصف الثامن','grade-eight','practice','tps','simple','مسارا الرياضيات والعلوم.',40],
    ['learning-hub','التدريب والتعلّم','training','practice','tps','simple','تدرّب واختبر مهاراتك وتعلّم باللعب',55],
    ['training','التدريب','training','practice','tps','simple','تدريبات ومصادر بحسب المادة.'],
    ['simulation','الاختبار الإلكتروني','simulation','assess','tps','simple','اختبار بالتصحيح الإلكتروني.'],
    ['paper-assessment','الاختبار الورقي','paper','assess','tps','simple','طباعة أو تنزيل اختبار من المسار المختار.'],
    ['mastery',{parent:'خطوات حلّ المسألة',student:'خطواتي نحو الإتقان',teacher:'خطوات الطلبة نحو الإتقان'},'mastery','practice','tps','full',{parent:'طبّقا خطوات حلّ المسألة الست.',student:'اختر خطوة مناسبة من رحلة التعلّم.',teacher:'وجّه الطلبة إلى أدوات التشخيص والتدريب والمتابعة.'}],
    ['family-mastery','خطواتي نحو الإتقان','mastery','family','p','simple','خطّطا للتدريب وتابعا التقدّم.'],
    ['daily','تحدي اليوم','daily','explore','ps','simple',dailyDescription,50],
    ['games','الألعاب التعليمية','games','explore','tps','full','التعلّم من خلال اللعب في الرياضيات والعلوم.'],
    ['fourth-math-games','ألعاب رياضيات الصف الرابع','games','explore','tps','full','سباق المعرفة ومغامرة كنوز الأعداد.'],
    ['progress',{parent:'رحلة تقدّم ابني',student:'رحلة تقدمي'},'progress','progress','ps','simple',{parent:'تابع تقدّم ابنك التعليمي، وتعرّف على نقاط قوته والمهارات التي تحتاج إلى دعم.',student:'مراجعة المحاولات المحفوظة على الجهاز.'},58,'تقارير إتقان نتائج'],
    ['progress-transfer',{student:'نقل تقدّمي التعليمي',parent:'نقل تقدم ابني',teacher:'نقل تقدم التجارب المهنية'},'transfer','services','tps','simple','تصدير واستعادة السجل المحلي في مساحة العمل الحالية.'],
    ['guide','مساندة التعلّم في المنزل','family','family','p','simple','إرشادات وتدريب للأسرة.',12,'ركن أولياء الأمور الأسرة الأهل الوالدين'],
    ['teachers','دليل المعلم','teacher-guide','professional','t','full','التخطيط والاستفادة من أدوات قَبَس.',30],
    ['qb-teacher','صفوفي','teacher-tools','professional','t','full','الطلبة والتقارير وتقدّم الصف والتدخلات التعليمية.',12,'مركز أدوات المعلم إدارة الصفوف'],
    ['qb-teacher-worksheet','إعداد الاختبار الورقي','paper','professional','t','full','اختيار المهارات وإعداد نموذج مطابق.',62,'أوراق العمل نموذج الإجابة'],
    ['privacy','الخصوصية والأمان','privacy','services','tps','full','التحكّم في البيانات المحلية وفهم حدود التخزين.',90],
    ['school-help','مساعدة قَبَس','teacher-guide','services','tps','full','دليل الاستخدام والتثبيت ونقل التقدّم.'],
    ['qb-settings','إعدادات القراءة','settings','services','tps','full','تكبير النص وتقليل الحركة.'],
    ['install','تثبيت تطبيق قَبَس','install','services','tps','full','دليل التثبيت حسب الجهاز.']
  ];
  const grades=[
    ['timss4','الصف الرابع الابتدائي','الرياضيات والعلوم.','grade-four'],
    ['timss8','الصف الثامن','الرياضيات والعلوم.','grade-eight']
  ];
  const study=['timss','رحلة TIMSS 2027','تعرّف إلى الدراسة الدولية.','timss'];
  const transfer=(label,copy='')=>['progress-transfer',label,copy,'transfer'];
  const services=[
    ['story','رؤيتنا ورسالتنا','','vision'],['install','تثبيت تطبيق قَبَس','','install'],
    ['privacy','الخصوصية والأمان','','privacy'],['qb-settings','إعدادات القراءة','','settings']
  ];
  const games=['games','الألعاب التعليمية','تعلّم باللعب.','games'];
  const labs=['learning-hub~labs','مختبرات قَبَس','جرّب واكتشف.','lab'];
  const homeTiers={
    student:[grades,[
      ['learning-hub~learn','أتعلّم وأتدرّب','الدروس والتدريبات.','training'],games,
      ['learning-hub~test','أختبر نفسي','الاختبارات والتشخيص.','simulation'],labs,
      ['daily','تحدّي اليوم',dailyDescription,'daily'],
      ['progress','أتابع تقدّمي','نتائجي وتقاريري.','progress'],
      ['mastery','خطواتي نحو الإتقان','طوّر مهاراتك خطوة بخطوة.','mastery'],study
    ],[transfer('نقل تقدّمي التعليمي'),...services]],
    teacher:[[
      ['qb-teacher','صفوفي','أدر صفوفك وطلبتك وتابع تقدّمهم.','teacher-tools'],
      ['learning-hub~assessment-tools','أدوات التقويم','التشخيص والتقييم.','diagnostic'],
      ['qb-teacher-worksheet','إعداد الاختبار الورقي','أعدّ الاختبارات ونماذج الإجابة.','paper'],
      ['learning-hub~banks','بنوك الأسئلة','الأسئلة الأصلية والتدريبية.','bank'],
      ['qb-teacher~import','استيراد تقارير الطلبة','الاستيراد الذكي والمطابقة.','transfer'],
      ['qb-teacher~class','التقارير والتحليل','تابع تقدّم الطلبة والصف.','report'],
      ['qb-teacher~interventions','التدخلات التعليمية','تابع التدخلات والقياسات المقارنة.','review']
    ],[...grades,games,labs,
      ['teachers','دليل المعلم','وظّف أدوات المنصة في التعليم.','teacher-guide']
    ],[study,transfer('نقل التقدّم'),...services]],
    parent:[[
      ['progress','رحلة تقدّم ابني','تابع نتائج ابنك ونقاط قوته وأولوياته التعليمية.','family-progress'],
      ['guide','مساندة التعلّم في المنزل','تعرّف إلى كيفية مساعدة ابنك.','family'],
      ['progress~reports','تقارير ابني','اعرض التقارير واطبعها أو نزّلها.','report']
    ],[...grades,transfer('نقل تقدّم ابني','استورد سجل التقدّم أو صدّره.'),study],services]
  };
  // Retain the old group destinations for saved and direct links.
  const previousJourneys={
    student:[['learning-hub~discover','ألعب وأكتشف']],
    teacher:[['learning-hub~resources','الموارد التعليمية']]
  };
  const learningCompanion=Object.freeze({
    title:'رفيق التعلّم',
    description:'يساعدك على فهم الدروس، وتنمية مهاراتك، والتدرّب خطوة بخطوة نحو الإتقان.',
    artwork:'learning-companion.svg'
  });
  const subjects=[['timss4math','رياضيات الرابع','math'],['timss4science','علوم الرابع','lab'],
    ['timss8math','رياضيات الثامن','progress'],['timss8science','علوم الثامن','science']];
  for (const [path,subject,subjectIcon] of subjects) {
    rows.push([path,subject,subjectIcon,'practice','tps','simple','التعلّم والاختبارات والألعاب في المادة.',undefined,'لوحة التعلّم مسار المادة']);
    const bank=path.replace(/^timss([48])(math|science)$/,'grade$1-$2-bank');
    rows.push([bank,'بنك أسئلة '+subject,'bank','assess','tps','simple','البحث في الأسئلة حسب الفصل والدرس.']);
    for (const [family,title,icon,group,visible,benefit] of [
      ['qb-mistakes','مراجعة الأخطاء','review','practice','tps','مراجعة الإجابات والتدريب على أسئلة مكافئة.'],
      ['qb-sim','التقويم والاختبارات','simulation','assess','tps','اختيار نوع الاختبار والتشخيص.'],
      ['qb-games','عالم ألعاب قَبَس','games','explore','tps','ألعاب بحسب الصف والمادة.'],
      ['qb-daily','التحدي المدرسي','daily','explore','ps',dailyDescription],
      ['qb-diagnostic','تشخيص المهارات','diagnostic','assess','tps','اختيار مهارة أو أكثر لتحديد خطوات التدريب.'],
      ['qb-lessons',learningCompanion.title,'companion','practice','tps',learningCompanion.description],
      ['qb-map','خريطة الإتقان','map','progress','tps','قراءة الأدلة ودرجات الإتقان المتوفرة.']
    ]) rows.push([family+'-'+path,typeof title==='string'?title+' | '+subject:
      Object.fromEntries(Object.entries(title).map(([key,value])=>[key,value+' | '+subject])),
      icon,group,visible,'simple',benefit||'قراءة المقاييس المحلية ونقاط الدعم.']);
    rows.push(['qb-labs-'+path,'مختبر قَبَس | '+subject,'lab','explore','tps','simple','جرّب وسجّل الملاحظات وفسّر النتيجة.']);
  }
  for(const path of ['timss4science','timss8science']) for(const term of [1,2]) {
    const subject=path==='timss4science'?'علوم الرابع':'علوم الثامن';
    const semester=term===1?'الفصل الدراسي الأول':'الفصل الدراسي الثاني';
    rows.push(['science-games-'+path+'-s'+term,'الألعاب | '+subject+' | '+semester,'science','explore','tps','simple',
      'سباق المعرفة ومغامرة كنوز العلوم.']);
  }
  function item([route,title,icon,group,visible,level,description,order,keywords='']) {
    return Object.freeze({route,title,icon,group,visible,level,description,order,keywords,enabled:true});
  }
  const catalog=rows.map(item);
  const byRoute=new Map(catalog.map(item=>[item.route,item]));
  const idFor=route=>route.replace(/^#/,'').split('~')[0];
  function entry(route) {
    const id=idFor(route);
    return byRoute.get(id)||byRoute.get(id.replace(/-s[12]$/,''))||
      (id.startsWith('qb-parent-')?byRoute.get('progress'):undefined);
  }
  const level=(tool,as=role)=>!tool?.enabled||!tool.visible.includes(as[0])?'hidden':as==='teacher'?'full':tool.level;
  const title=(tool,as=role)=>typeof tool.title==='string'?tool.title:tool.title[as];
  const description=(tool,as=role)=>typeof tool.description==='string'?tool.description:tool.description[as];
  const visible=(as=role)=>catalog.filter(tool=>level(tool,as)!=='hidden');
  const journey=(route,as=role)=>(homeTiers[as]?.flat().find(([id])=>id===route)||
    previousJourneys[as]?.find(([id])=>id===route));
  const allowed=(route,as=role)=>{
    if(/^#?(?:qb-parent-timss|progress~(?:family-|reports$))/.test(route))return as==='parent';
    const id=route.replace(/^#/,'');
    if(idFor(route)==='institution')return as==='teacher';
    if(id.startsWith('learning-hub~'))return Boolean(journey(id,as));
    return !entry(route)||level(entry(route),as)!=='hidden';
  };
  function save(update) {
    const next={...preferences(),...update};
    try { localStorage.setItem(preference,JSON.stringify(next)); }
    catch { return false; }
    settings=next;
    return true;
  }
  function applyActiveRole(nextRole,current) {
    initial=role=nextRole;
    settings=current;
    familyAccess=role==='parent'&&settings.familyAccess===true;
    version++;
    for (const handler of changeHandlers) handler();
    return true;
  }
  function select(nextRole) {
    return Boolean(selectedRole(nextRole)) && save({role:nextRole,welcomePending:false,familyAccess:nextRole==='parent'&&familyAccess});
  }
  function activate(nextRole) {
    return select(nextRole) && applyActiveRole(nextRole,settings);
  }
  function sync() {
    const current=preferences(), nextRole=selectedRole(current.role);
    if (!nextRole || nextRole===initial && (nextRole==='parent'&&current.familyAccess===true)===familyAccess) return false;
    return applyActiveRole(nextRole,current);
  }
  globalThis.QabasRoles=Object.freeze({roles,roleImage,storage,familyStores,familySource,labels,catalog,learningCompanion,entry,level,title,description,visible,allowed,journey,
    destinations:()=>homeTiers[role],save,select,activate,sync,
    get initial(){return initial;},get role(){return role;},get realm(){return realm();},
    get advanced(){return role==='teacher';},get familyAccess(){return familyAccess;},get version(){return version;},
    onChange:handler=>changeHandlers.add(handler),settings:()=>({...settings})});
})();
