(() => {
  const letters=['أ','ب','ج','د','هـ','و','ز','ح','ط','ي','ك','ل','م','ن','س','ع','ف','ص','ق','ر','ش','ت','ث','خ','ذ','ض','ظ','غ'];
  function letter(index) {
    if (!Number.isSafeInteger(index) || index<0) return '';
    let result='';
    for (let current=index;current>=0;current=Math.floor(current/letters.length)-1) {
      result=letters[current%letters.length]+result;
    }
    return result;
  }
  function content(index,markup) {
    const label=letter(index);
    return (label?'<span class="qb-choice-letter"><bdi class="qb-choice-glyph" dir="rtl">'+label+'</bdi></span>':'')+
      '<span class="qb-choice-value">'+markup+'</span>';
  }
  function reference(index,markup) {
    return '<span class="qb-choice-reference">'+content(index,markup)+'</span>';
  }
  function references(items) {
    return items.length?'<span class="qb-choice-references" dir="rtl">'+items.map(([index,markup])=>reference(index,markup)).join('')+'</span>':'';
  }
  globalThis.QabasChoices=Object.freeze({content,reference,references});
})();
