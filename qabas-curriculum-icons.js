(() => {
  // Textbook IDs are stable across banks, the companion, diagnostics and labs.
  // Array positions follow the canonical chapter and lesson IDs, including across semesters.
  const chapters = {
    timss4math:'place-value add-subtract statistics patterns multiply-one-digit multiply-two-digits division plane-shapes spatial-rotation measurement fractions hundred-grid-decimal',
    timss8math:'sets number-line pythagoras proportion percent angles prism-cylinder equations linear-functions histogram chance',
    timss4science:'cells plants-animals phase-changes solar-system body-systems pond-ecosystem adaptation force-motion thermal-energy fossil',
    timss8science:'mixtures circulation digestion star-galaxy fluids waves-optics bones-muscles human-development weather acceleration',
  };
  const lessons = {
    timss4math:[
      'place-value place-value checklist compare-number number-line estimation table-data',
      'add-subtract estimate-sum estimate-sum column-add column-subtract column-subtract',
      'tally-data center-data table-data dot-data statistics double-bars line-data outcome-table probability-bag',
      'equations algebra-expression tape-model function-table function-table algebra-add equations algebra-multiply function-table',
      'factor-array decimal-shift estimate-product estimate-product multiply-one-digit multiply-one-digit factor-array multiply-one-digit multiply-one-digit',
      'decimal-shift estimate-product tape-model multiply-two-digits multiply-two-digits multiply-two-digits',
      'division-remainder decimal-division checklist estimate-division long-division division-remainder long-division long-division',
      'solid-collection plane-shapes patterns angles triangle quadrilateral',
      'number-line line-ray ordered-pairs coordinate-grid transformations congruence reflection perpendicular parallel square-construction rectangle-construction',
      'measurement perimeter area-multiplication cylinder-measure logic-filter mass-scale cuboid clock-face',
      'fraction-strip fraction-groups fraction-line fraction-equivalence fraction-compare fraction-add fraction-subtract mixed-fraction fraction-groups',
      'hundred-grid-decimal mixed-decimal decimal-grid decimal-line decimal-compare fraction-decimal fraction-decimal estimation estimate-sum decimal-add decimal-subtract',
    ],
    timss8math:[
      'checklist set-builder subset set-difference sets',
      'fraction-decimal fraction-line fraction-multiply fraction-divide fraction-add equations patterns powers scientific-notation',
      'square-root square-root reverse-plan number-sets pythagoras coordinate-distance',
      'ratio-table linear-functions proportion ordered-pairs proportion dilation measurement',
      'percent-equivalence percent percent percent percent percent-change',
      'angle-crossing logic-filter triangle polygon-angles congruence reflection reflection translation',
      'circle-measure kite-area area-multiplication composite-area solid-collection prism-cylinder pyramid-cone prism-net pyramid-net sphere-measure',
      'algebra-expression equations equations equations checklist inequality inequality',
      'sequence function-map linear-functions slope direct-variation slope-intercept equation-system scatter-data composite-area monomial-multiply monomial-divide powers',
      'table-data histogram pie-chart center-data box-plot box-plot stem-and-leaf chart-choice',
      'outcome-tree outcome-table chance outcome-table survey-sample',
    ],
    timss4science:[
      'cells kingdoms',
      'photosynthesis marine-animals',
      'density phase-changes',
      'earth-moon-cycle solar-system',
      'body-systems balanced-diet',
      'pond-ecosystem food-chain',
      'adaptation ecosystem-change',
      'force-motion work-energy',
      'thermal-energy optics',
      'soil-water fossil',
    ],
    timss8science:[
      'solution acid-base',
      'circulation immunity',
      'digestion lungs-kidney',
      'lunar-cycle star-galaxy',
      'thermal-energy fluid-pressure',
      'waves-optics sound-wave',
      'muscle-arm joint',
      'endocrine life-stages',
      'air-pressure runoff-pollution',
      'uniform-motion acceleration',
    ],
  };
  // Each experiment is bound to its canonical lesson; a suffix specifies a narrower motif.
  const experiments = {
    timss4math:[
      'place place-millions four-step-grade4 compare-whole sort-wholes round-wholes choose-place-plan',
      'partial-sums-properties estimate-sums exact-or-estimate whole-add whole-subtract zero-borrow',
      'frequency-table median-mode organized-table-grade4 dot-plot bar-reading double-bars line-readings outcome-table-grade4 probability-bag',
      'write-number-sentence expression-sentence represent-parts addition-function product-function translate-additive whole-equation:balance-scale translate-multiplicative table-rule',
      'factor-arrays powers-of-ten check-product estimate-product-one multiply-no-carry multiply-carry choose-grouping-plan multiply-large-one multiply-zero',
      'multiply-multiple-ten estimate-product-two represent-product partial-products multiply-three-two multiply-large-two',
      'division-remainder divide-tens guess-check-grade4 division-estimate division-two-digits choose-division-plan division-three-digits division-zero',
      'solid-match flat-shapes shape-pattern-plan classify-angle classify-triangle quadrilateral-edges',
      'points-number-line line-ray-segment ordered-list-plan coordinate-point transform-tiles congruent-tiles mirror-fold vertical-line parallel-line construct-square construct-rectangle',
      'length-scale rectangle-perimeter area capacity-scale measurement-logic mass-scale cube-measure:cube-units elapsed-time',
      'fractions-of-whole fraction-drawing-plan fraction-numberline equal-fractions compare-fractions add-like-fractions subtract-like-fractions mixed-number choose-fraction-plan',
      'tenths-to-hundredths:decimal-grid decimal-mixed decimal-model-plan decimal-line decimal-order hundredths fraction-decimal-mixed decimal-rounding estimate-decimal add-decimals subtract-decimals',
    ],
    timss8math:[
      'four-step-grade8 set-builder subset-check set-difference venn-plan',
      'represent-rational rational-order multiply-rational divide-rational add-rational solve-rational number-pattern-plan power-tiles scientific-notation',
      'square-root bound-square-root reverse-plan number-families pythagoras coordinate-distance',
      'unit-rate linear-relation cross-products drawing-plan:seating-plan polygon-similarity dilation-grid drawing-scale',
      'percent-models percent-proportion mental-percent estimate-percent reasonable-percent percentage-change',
      'line-angles logic-plan-grade8 construct-triangle polygon-interior congruent-polygons figure-symmetry mirror-coordinates translate-grid',
      'circle-measures kite-diagonals simpler-area-plan composite-area solid-parts volume:prism-layers pyramid-cone surface-net pyramid-surface measure-sphere',
      'like-terms two-step-balance:balance-scale build-two-step both-sides:balance-scale guess-check-grade8 inequality-line solve-inequality',
      'sequence-step function-mapping linear slope-rise-run direct-variation slope-intercept linear-system scatter-trends algebra-model-plan monomial-product monomial-quotient monomial-power',
      'organized-table-grade8 histogram-bins pie-sectors center-range deviation-spread box-plot stem-leaves display-choice',
      'count-outcomes compound-events dice-frequency probability-model-plan sample-predict',
    ],
    timss4science:[
      'cells kingdom-evidence',
      'plant-light animal-groups',
      'matter-properties water',
      'earth-rotation:day-night planets',
      'body-systems balanced-food',
      'ecosystem-factors food-chain',
      'habitat-adaptation ecosystem-changes',
      'surface-friction:friction work-energy',
      'heat-contact lens-focus',
      'soil-infiltration fossil-imprint',
    ],
    timss8science:[
      'solution ph-scale',
      'blood-flow defense-barriers',
      'digestion lung-volume:lungs',
      'lunar-phases light-years:star-light',
      'direction-of-heat pressure-area:force-pressure',
      'wave:wave-length sound-pitch',
      'limb-lever joint-motion',
      'endocrine-signal life-stages',
      'air-altitude runoff-path',
      'uniform-motion constant-acceleration',
    ],
  };
  const enrichment = {
    "timss4math/skill:إكمال قطاعات من علاقات بين التكرارات":'pie-chart',
    "timss4math/skill:ترجمة جدول تكرار إلى قطاعات":'pie-chart',
    "timss8science/skill:تفسير تجاذب الأقطاب وتنافرها":'magnetism',
    "timss8science/skill:اختبار المغناطيسية بالتنافر":'magnetism',
    "timss8science/skill:تمثيل مسار تدفق الطاقة":'food-chain',
    "timss8science/skill:تحليل تغيرات مجتمع حيوي عند غياب المفترس":'food-chain',
    "timss8science/skill:تفسير أثر التمويه في البقاء":'adaptation',
    "timss8science/skill:تمييز تركيب طبقات الأرض":'rock-layers',
    "timss8science/skill:ربط مراحل دورة الصخور بعملياتها":'rock-cycle',
    "timss8science/skill:مقارنة آليات التجوية الفيزيائية والكيميائية":'soil-erosion',
    "timss8science/skill:مقارنة مجرى النهر في المنحدر والسهل":'soil-erosion',
    "timss8science/skill:تحولات الطاقة من الخزان إلى العجلة":'energy-transfer',
    "timss8science/skill:تصنيف موارد متجددة وغير متجددة":'resource-kinds',
    "timss8math/skill:الكسور المتكافئة":'fraction-equivalence',
    "timss8math/skill:مساحة المثلث":'triangle',
    "timss8math/skill:قراءة تدريج أداة قياس":'measurement',
    "timss8math/skill:اختيار وحدة قياس الكتلة":'mass-scale',
    "timss8math/skill:تفسير دقة تدريج المسطرة":'measurement',
    "timss8math/skill:تقريب عدد السيارات لأقرب مائة":'estimation',
    "timss8math/skill:تحليل عدد إلى عوامله الأولية":'area-multiplication',
    "timss8math/skill:ترتيب أرقام لتعظيم حاصل الضرب":'multiplication',
    "timss8math/skill:الاستدلال على طول قبل التقريب":'estimation',
    "timss8math/skill:قراءة قياس عشري من تدريج":'hundred-grid-decimal',
    "timss8math/skill:قراءة عدد في منزلة الملايين":'place-value',
    "timss8math/skill:قراءة عداد سرعة":'motion-speed',
    "timss8math/skill:تحليل ٣٦ إلى عوامل أولية":'area-multiplication',
    "timss8math/skill:مقارنة مدد زمنية بوحدات مختلفة":'daily',
    "timss8math/skill:تحديد قياسين يعطيان التقريب نفسه":'estimation',
    "timss8math/skill:إضافة مدة إلى وقت معلوم":'daily',
    "timss8math/skill:استنتاج مضاعف من قيود عددية":'multiplication',
    "timss8math/skill:تقريب عدد عشري لأقرب جزء من مئة":'hundred-grid-decimal',
    "timss4science/skill:الاستدلال من نموذج على قوة الرياح":'weather',
    "timss4science/skill:ربط الحرارة بالارتفاع عن سطح الأرض":'thermal-energy',
    "timss4science/skill:قراءة نموذج لطبقات الأرض":'rock-layers',
    "timss4science/skill:تمييز الطاقة الصوتية":'sound-wave',
    "timss4science/skill:تحديد الوسط الذي لا ينتقل فيه الصوت":'sound-wave',
    "timss4science/skill:تفسير صدى الصوت":'sound-wave',
    "timss4science/skill:ربط الاهتزاز بظهور الصوت":'sound-wave',
    "timss8science/skill:تمييز التغيّر الكيميائي":'chemical-change',
    "timss8science/skill:العلاقة بين القوة والتسارع":'acceleration',
    "timss8science/skill:تحديد المتغيّر المستقل":'diagnostic',
    "timss8science/skill:ضبط المتغيرات":'diagnostic',
    "timss8science/skill:سرعة التفاعل":'chemical-change',
    "timss8science/skill:الدوائر الكهربائية":'electricity',
    "timss8science/skill:تصنيف الحيوانات":'animal',
    "timss8science/skill:انجراف التربة":'soil-erosion',
    "timss8science/skill:مستويات التنظيم في المخلوقات الحية":'body-systems',
    "timss8science/skill:طبقات الأرض":'rock-layers',
    "timss8science/skill:توزيع المياه العذبة":'water',
    "timss8science/skill:طاقة وضع الجاذبية":'potential-energy',
    "timss8science/skill:تمييز العمليات الفيزيائية والكيميائية":'chemical-change',
    "timss8science/skill:تصنيف خصائص المادة":'phase-changes',
    "timss8science/skill:ترتيب العناصر في الجدول الدوري":'periodic-table',
    "timss8science/skill:تحديد مواقع العناصر في الجدول الدوري":'periodic-table',
    "timss8science/skill:التعرّف إلى الغاز المشارك في الصدأ":'solution',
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
    "timss8science/skill:توقع أثر تغير هرم الطاقة":'energy-pyramid',
    "timss8science/skill:تمييز صفة الثدييات":'animal',
    "timss8science/skill:تصنيف حيوان من صفاته":'animal',
    "timss8science/skill:تحديد وظيفة حيوية في مخلوق وحيد الخلية":'cells',
    "timss8science/skill:تصنيف الحيوانات الفقارية":'animal',
    "timss8science/skill:قراءة نموذج لطبقات الأرض":'rock-layers',
    "timss8science/skill:تفسير أثر الجذور في حماية التربة":'soil-fossils',
    "timss8science/skill:الاستدلال بالأحافير على اتصال القارات":'fossil',
    "timss8science/skill:تفسير الثقوب في صخر بركاني":'earth',
    "timss8science/skill:تفسير التشقق بتجمد الماء":'phase-changes',
    "timss8science/skill:ربط البراكين بحركة الصفائح":'plate-boundary',
    "timss8science/skill:تحديد أثر المطر الحمضي":'acid-base',
    "timss8science/skill:تصنيف أمثلة على التجوية":'soil-fossils',
    "timss8science/skill:ترتيب أشكال الطاقة في مصباح يعمل بالبطارية":'electricity',
    "timss8science/skill:ربط موضع الكرة بالطاقة الحركية":'kinetic-energy',
    "timss8science/skill:تمييز الوقود الأحفوري من مصادر الطاقة":'fuel-source',
    "timss8science/skill:تمييز مورد طاقة غير متجدد":'fuel-source',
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

  const experimentIcons=new Map(Object.entries(experiments).map(([path,rows])=>[path,rows.map(row=>row.split(" "))]));

  function experiment(path,lessonId,id) {
    const match=/^(\d+)-(\d+)$/.exec(lessonId);
    if (!match) return "";
    const record=experimentIcons.get(path)?.[Number(match[1])-1]?.[Number(match[2])-1];
    if (!record) return "";
    const [expected,override]=record.split(":");
    return id===expected?(override||lesson(path,lessonId)):"";
  }
  function chapter(path,id) {
    return chapterIcons.get(path)?.[Number(id)-1] || '';
  }
  function lesson(path,id) {
    const match=/^(\d+)-(\d+)$/.exec(id);
    return match ? lessonIcons.get(path)?.[Number(match[1])-1]?.[Number(match[2])-1] || '' : '';
  }
  function skill(path,{key,lessonId,chapterId}={}) {
    const enrichmentKey=path+'/'+key;
    return (Object.hasOwn(enrichment,enrichmentKey)?enrichment[enrichmentKey]:'') || lesson(path,lessonId) || lesson(path,key) || chapter(path,chapterId);
  }
  function art(name) {
    return artwork.get(name);
  }
  const registry=Object.freeze({chapter,lesson,skill,experiment,art});
  globalThis.QabasCurriculumIcons=registry;
  if (typeof module==='object' && module.exports) module.exports=registry;
})();
