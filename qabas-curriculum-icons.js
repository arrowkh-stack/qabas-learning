(() => {
  // Textbook IDs are stable across banks, the companion, diagnostics and labs.
  // Array positions follow the canonical chapter and lesson IDs, including across semesters.
  const chapters = {
    timss4math:'place-value add-subtract statistics patterns multiply-one-digit multiply-two-digits division plane-shapes spatial-rotation measurement fractions hundred-grid-decimal',
    timss8math:'sets number-line pythagoras proportion percent angles volume equations linear-functions double-bars chance',
    timss4science:'cells plants-animals phase-changes solar-system body-systems pond-ecosystem adaptation force-motion thermal-energy soil-fossils',
    timss8science:'mixtures circulation digestion astronomy fluids waves-optics bones-muscles human-development weather acceleration',
  };
  const lessons = {
    timss4math:[
      'place-value place-value companion number-line number-line place-value companion',
      'add-subtract place-value estimation add-subtract add-subtract add-subtract',
      'statistics statistics table-data dot-data statistics double-bars linear-functions chance chance',
      'equations equations companion table-data table-data equations equations equations table-data',
      'area-multiplication place-value estimation estimation multiply-one-digit multiply-one-digit companion multiply-one-digit multiply-one-digit',
      'area-multiplication estimation companion multiply-two-digits multiply-two-digits multiply-two-digits',
      'division place-value companion estimation division companion division division',
      'solids plane-shapes patterns angles pythagoras plane-shapes',
      'number-line angles table-data linear-functions spatial-rotation plane-shapes spatial-rotation angles angles plane-shapes plane-shapes',
      'measurement measurement area-multiplication fluids companion measurement volume daily',
      'fractions companion number-line fractions fractions fractions fractions fractions companion',
      'hundred-grid-decimal hundred-grid-decimal companion number-line number-line hundred-grid-decimal hundred-grid-decimal estimation estimation hundred-grid-decimal hundred-grid-decimal',
    ],
    timss8math:[
      'companion sets sets sets sets',
      'number-line number-line multiplication division add-subtract equations patterns place-value place-value',
      'pythagoras estimation companion number-line pythagoras linear-functions',
      'proportion linear-functions proportion companion proportion proportion measurement',
      'percent percent percent estimation estimation percent',
      'angles companion pythagoras angles plane-shapes spatial-rotation spatial-rotation spatial-rotation',
      'fractions plane-shapes companion area-multiplication solids volume volume solids solids volume',
      'equations equations equations equations companion number-line number-line',
      'patterns table-data linear-functions linear-functions proportion linear-functions equations dot-data companion equations equations equations',
      'table-data statistics fractions statistics statistics dot-data table-data double-bars',
      'chance chance chance companion chance',
    ],
    timss4science:[
      'cells plants-animals',
      'leaf animal',
      'phase-changes phase-changes',
      'earth solar-system',
      'body-systems digestion',
      'pond-ecosystem pond-ecosystem',
      'adaptation pond-ecosystem',
      'force-motion energy',
      'thermal-energy optics',
      'water soil-fossils',
    ],
    timss8science:[
      'mixtures mixtures',
      'circulation immunity',
      'digestion body-systems',
      'solar-system astronomy',
      'thermal-energy fluids',
      'waves-optics optics',
      'bones-muscles bones-muscles',
      'human-development human-development',
      'weather environment',
      'force-motion acceleration',
    ],
  };
  const enrichment = {
    "timss8math/skill:الكسور المتكافئة":'fractions',
    "timss8math/skill:مساحة المثلث":'pythagoras',
    "timss8math/skill:قراءة تدريج أداة قياس":'measurement',
    "timss8math/skill:اختيار وحدة قياس الكتلة":'measurement',
    "timss8math/skill:تفسير دقة تدريج المسطرة":'measurement',
    "timss8math/skill:تقريب عدد السيارات لأقرب مائة":'estimation',
    "timss8math/skill:تحليل عدد إلى عوامله الأولية":'area-multiplication',
    "timss8math/skill:ترتيب أرقام لتعظيم حاصل الضرب":'multiplication',
    "timss8math/skill:الاستدلال على طول قبل التقريب":'estimation',
    "timss8math/skill:قراءة قياس عشري من تدريج":'hundred-grid-decimal',
    "timss8math/skill:قراءة عدد في منزلة الملايين":'place-value',
    "timss8math/skill:قراءة عداد سرعة":'force-motion',
    "timss8math/skill:تحليل ٣٦ إلى عوامل أولية":'area-multiplication',
    "timss8math/skill:مقارنة مدد زمنية بوحدات مختلفة":'daily',
    "timss8math/skill:تحديد قياسين يعطيان التقريب نفسه":'estimation',
    "timss8math/skill:إضافة مدة إلى وقت معلوم":'daily',
    "timss8math/skill:استنتاج مضاعف من قيود عددية":'multiplication',
    "timss8math/skill:تقريب عدد عشري لأقرب جزء من مئة":'hundred-grid-decimal',
    "timss4science/skill:الاستدلال من نموذج على قوة الرياح":'weather',
    "timss4science/skill:ربط الحرارة بالارتفاع عن سطح الأرض":'thermal-energy',
    "timss4science/skill:قراءة نموذج لطبقات الأرض":'earth',
    "timss4science/skill:تمييز الطاقة الصوتية":'waves-optics',
    "timss4science/skill:تحديد الوسط الذي لا ينتقل فيه الصوت":'waves-optics',
    "timss4science/skill:تفسير صدى الصوت":'waves-optics',
    "timss4science/skill:ربط الاهتزاز بظهور الصوت":'waves-optics',
    "timss8science/skill:تمييز التغيّر الكيميائي":'phase-changes',
    "timss8science/skill:العلاقة بين القوة والتسارع":'acceleration',
    "timss8science/skill:تحديد المتغيّر المستقل":'diagnostic',
    "timss8science/skill:ضبط المتغيرات":'diagnostic',
    "timss8science/skill:سرعة التفاعل":'mixtures',
    "timss8science/skill:الدوائر الكهربائية":'electricity',
    "timss8science/skill:تصنيف الحيوانات":'animal',
    "timss8science/skill:انجراف التربة":'soil-fossils',
    "timss8science/skill:مستويات التنظيم في المخلوقات الحية":'body-systems',
    "timss8science/skill:طبقات الأرض":'earth',
    "timss8science/skill:توزيع المياه العذبة":'water',
    "timss8science/skill:طاقة وضع الجاذبية":'energy',
    "timss8science/skill:تمييز العمليات الفيزيائية والكيميائية":'phase-changes',
    "timss8science/skill:تصنيف خصائص المادة":'phase-changes',
    "timss8science/skill:ترتيب العناصر في الجدول الدوري":'table-data',
    "timss8science/skill:تحديد مواقع العناصر في الجدول الدوري":'table-data',
    "timss8science/skill:التعرّف إلى الغاز المشارك في الصدأ":'mixtures',
    "timss8science/skill:تفسير فائدة التوصيل على التوازي":'electricity',
    "timss8science/skill:مقارنة التيار في عناصر دائرة كهربائية":'electricity',
    "timss8science/skill:قراءة اتجاه البطاريات في دائرة مصباح":'electricity',
    "timss8science/skill:التمييز بين الموصل والعازل":'electricity',
    "timss8science/skill:تحديد مواد يجذبها المغناطيس":'magnetism',
    "timss8science/skill:تفسير عمل المغناطيس الكهربائي":'magnetism',
    "timss8science/skill:تحديد علاقة التكافل":'pond-ecosystem',
    "timss8science/skill:استنتاج سمة التصنيف من جدول":'table-data',
    "timss8science/skill:تصنيف الحيوانات بحسب مصدر الغذاء":'animal',
    "timss8science/skill:استنتاج علاقة من منحنيين":'linear-functions',
    "timss8science/skill:توقع أثر تغير هرم الطاقة":'energy',
    "timss8science/skill:تمييز صفة الثدييات":'animal',
    "timss8science/skill:تصنيف حيوان من صفاته":'animal',
    "timss8science/skill:تحديد وظيفة حيوية في مخلوق وحيد الخلية":'cells',
    "timss8science/skill:تصنيف الحيوانات الفقارية":'animal',
    "timss8science/skill:قراءة نموذج لطبقات الأرض":'earth',
    "timss8science/skill:تفسير أثر الجذور في حماية التربة":'soil-fossils',
    "timss8science/skill:الاستدلال بالأحافير على اتصال القارات":'soil-fossils',
    "timss8science/skill:تفسير الثقوب في صخر بركاني":'earth',
    "timss8science/skill:تفسير التشقق بتجمد الماء":'phase-changes',
    "timss8science/skill:ربط البراكين بحركة الصفائح":'earth',
    "timss8science/skill:تحديد أثر المطر الحمضي":'environment',
    "timss8science/skill:تصنيف أمثلة على التجوية":'soil-fossils',
    "timss8science/skill:ترتيب أشكال الطاقة في مصباح يعمل بالبطارية":'electricity',
    "timss8science/skill:ربط موضع الكرة بالطاقة الحركية":'energy',
    "timss8science/skill:تمييز الوقود الأحفوري من مصادر الطاقة":'soil-fossils',
    "timss8science/skill:تمييز مورد طاقة غير متجدد":'energy',
    "timss8science/skill:تصنيف ممارسات المحافظة على الموارد":'environment',
  };
  const sheets = [
    {name:'units', columns:8, rows:5, icons:[
      'add-subtract patterns multiplication division solids measurement fractions decimals',
      'sets number-line pythagoras proportion percent volume equations linear-functions',
      'chance solar-system digestion soil-fossils adaptation force-motion thermal-energy weather',
      'mixtures fluids waves-optics bones-muscles circulation cells place-value statistics',
      'area-multiplication spatial-rotation pond-ecosystem plants-animals body-systems human-development phase-changes',
    ]},
    {name:'details', columns:4, rows:4, icons:[
      'multiply-one-digit multiply-two-digits plane-shapes hundred-grid-decimal',
      'table-data dot-data double-bars angles',
      'estimation optics immunity astronomy',
      'environment acceleration electricity magnetism',
    ]},
  ];
  const artwork = new Map(sheets.flatMap(({name,columns,rows,icons})=>
    icons.flatMap((row,y)=>row.split(' ').map((key,x)=>[key,Object.freeze({
      sheet:name, x:(x*100/(columns-1)).toFixed(5), y:(y*100/(rows-1)).toFixed(5),
    })]))));
  const chapterIcons=new Map(Object.entries(chapters).map(([path,row])=>[path,row.split(' ')]));
  const lessonIcons=new Map(Object.entries(lessons).map(([path,rows])=>[path,rows.map(row=>row.split(' '))]));

  function chapter(path,id) {
    return chapterIcons.get(path)?.[Number(id)-1] || '';
  }
  function lesson(path,id) {
    const match=/^(\d+)-(\d+)$/.exec(id);
    return match ? lessonIcons.get(path)?.[Number(match[1])-1]?.[Number(match[2])-1] || '' : '';
  }
  function skill(path,{key,lessonId,chapterId}={}) {
    const enrichmentKey=path+'/'+key;
    return lesson(path,lessonId) || lesson(path,key) ||
      (Object.hasOwn(enrichment,enrichmentKey)?enrichment[enrichmentKey]:'') || chapter(path,chapterId);
  }
  function art(name) {
    return artwork.get(name);
  }
  const registry=Object.freeze({chapter,lesson,skill,art});
  globalThis.QabasCurriculumIcons=registry;
  if (typeof module==='object' && module.exports) module.exports=registry;
})();
