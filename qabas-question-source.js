/* Shared TIMSS question-source vocabulary and provenance. */
(() => {
  const title='نوع السؤال';
  const all='جميع الأسئلة';
  const categories={
    original:{plural:'أسئلة TIMSS الأصلية',singular:'سؤال TIMSS أصلي'},
    practice:{plural:'أسئلة تدريبية',singular:'سؤال تدريبي'},
    review:{plural:'أسئلة قيد مراجعة المصدر',singular:'مصدر قيد المراجعة'}
  };
  const legacy=['official','training','mock'];
  const escape=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const legacyCategory=q=>q.questionOrigin==='official' || q.sourceType==='official'?'official':q.sourceType==='training'?'training':'mock';
  const officialHosts=new Set(['timssandpirls.bc.edu','timss.bc.edu','pirls.bc.edu','isc.bc.edu','nces.ed.gov','surveys.nces.ed.gov','www.iea.nl','iea.nl']);
  const practiceTypes=['training','mock','adapted','existing','original-aligned','original-enrichment'];
  const provenance=q=>[q.questionOrigin,q.source].filter(value=>typeof value==='string').join(' ');
  const authored=q=>practiceTypes.includes(q.sourceType)||
    (q.timssPublication?.verified===true && q.timssPublication.relationship==='adapted')||
    /تأليف|تدريب\s*مدرسي|معاد\s*(?:صياغته|التأليف)|مستلهم/.test(provenance(q));
  function verifiedPublication(q) {
    const publication=q.timssPublication;
    if (authored(q)||publication?.verified!==true||!String(publication.itemId||'').trim()||
        !Number.isInteger(publication.year)||publication.year<1995||
        (publication.relationship!=='published'&&
          !(publication.relationship==='translation'&&String(publication.translationReference||'').trim()))) return null;
    try {
      const url=new URL(publication.url);
      return url.protocol==='https:'&&!url.username&&!url.password&&officialHosts.has(url.hostname)?publication:null;
    } catch {return null;}
  }
  const classify=q=>verifiedPublication(q)?'original':authored(q)||/ق[َ]?ب[َ]?س/.test(provenance(q))?'practice':'review';
  function validFilter(value) {
    return ['original','practice',...legacy].includes(value)?value:'';
  }
  function label(value) {
    return categories[value]?.plural || (value==='official'?'مراجع تعليمية محفوظة':legacy.includes(value)?categories.practice.plural:'');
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
    const saved=legacy.includes(selected)
      ?'<option value="'+selected+'" selected hidden>'+label(selected)+' (اختيار محفوظ)</option>':'';
    return '<div class="question-source-field"><label for="'+escape(id)+'">'+title+'</label><select id="'+escape(id)+'" '+attributes+'>'+choices.map(([key,text])=>
      '<option value="'+key+'"'+(selected===key?' selected':'')+'>'+text+'</option>').join('')+saved+'</select></div>';
  }
  globalThis.QabasQuestionSources=Object.freeze({title,all,categories,classify,validFilter,label,matches,badge,field,verifiedPublication});
})();
