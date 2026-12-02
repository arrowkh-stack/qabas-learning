/* Shared TIMSS question-source vocabulary and provenance. */
(() => {
  const title='مصدر الأسئلة';
  const all='جميع الأسئلة';
  const categories={
    original:{plural:'أسئلة أصلية',singular:'سؤال أصلي',definition:'أسئلة من المراجع المعتمدة في بنك قَبَس، وتشمل البنود المنشورة من اختبارات TIMSS السابقة عند توثيقها.'},
    practice:{plural:'أسئلة تدريبية',singular:'سؤال تدريبي',definition:'أسئلة أُعدّت وفق مهارات اختبارات TIMSS وأنماطها لتنمية المعرفة والتطبيق والاستدلال.'},
    review:{plural:'أسئلة قيد مراجعة المصدر',singular:'مصدر قيد المراجعة'}
  };
  const legacy=['official','training','mock'];
  const escape=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const legacyCategory=q=>q.questionOrigin==='official' || q.sourceType==='official'?'official':q.sourceType==='training'?'training':'mock';
  function verifiedPublication(q) {
    const publication=q.timssPublication;
    if (publication?.verified===true && publication.itemId && publication.year && /^https:\/\//i.test(publication.url) &&
      (publication.relationship==='published' || publication.relationship==='translation' && publication.translationReference)) return publication;
    return null;
  }
  const classify=q=>{
    if (legacyCategory(q)==='official' || verifiedPublication(q)) return 'original';
    if (['training','mock','adapted','existing','original-aligned','original-enrichment'].includes(q.sourceType)) return 'practice';
    const provenance=[q.questionOrigin,q.source].filter(value=>typeof value==='string').join(' ');
    return /ق[َ]?ب[َ]?س|تأليف|معاد\s*التأليف|تدريب\s*مدرسي/.test(provenance)?'practice':'review';
  };
  function validFilter(value) {
    return ['original','practice',...legacy].includes(value)?value:'';
  }
  function label(value) {
    return categories[value]?.plural || (value==='official'?categories.original.plural:legacy.includes(value)?categories.practice.plural:'');
  }
  function matches(q,value) {
    if (!value) return true;
    if (legacy.includes(value)) {
      // Preserve the scope of saved drafts and links using the old internal values.
      return legacyCategory(q)===value;
    }
    return classify(q)===value;
  }
  function badge(question) {
    const key=typeof question==='string'?question:classify(question);
    const source=categories[key];
    return source?'<span class="assessment-origin" data-origin="'+key+'">'+source.singular+'</span>':'';
  }
  function field(id,selected='',attributes='') {
    const choices=[['',all],['original',categories.original.plural],['practice',categories.practice.plural]];
    if (legacy.includes(selected)) choices.push([selected,label(selected)+' (اختيار محفوظ)']);
    const help='<details class="question-source-help"><summary aria-label="توضيح مصادر الأسئلة">ⓘ</summary><dl>'+
      '<dt>الأسئلة الأصلية</dt><dd>'+categories.original.definition+'</dd>'+
      '<dt>الأسئلة التدريبية</dt><dd>'+categories.practice.definition+'</dd>'+
      '<dt>'+all+'</dt><dd>مجموعة متنوعة تجمع بين الأسئلة الأصلية والتدريبية.</dd></dl></details>';
    return '<div class="question-source-field"><div class="question-source-heading"><label for="'+escape(id)+'">'+title+'</label>'+help+
      '</div><select id="'+escape(id)+'" '+attributes+'>'+choices.map(([key,text])=>
      '<option value="'+key+'"'+(selected===key?' selected':'')+'>'+text+'</option>').join('')+'</select></div>';
  }
  globalThis.QabasQuestionSources=Object.freeze({title,all,categories,classify,validFilter,label,matches,badge,field,verifiedPublication});
})();
