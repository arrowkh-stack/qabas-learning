/* QABAS Print Design System. Document content remains local. */
(() => {
  const base = new URL('.', document.currentScript.src);
  const institution = 'وزارة التربية والتعليم | المنطقة التعليمية الرابعة | المعهد الديني الجعفري';
  const fonts = {body:'IBM Plex Sans Arabic', heading:'Noto Kufi Arabic'};
  const palette = {
    ink:'#153D50', gold:'#C99C48', muted:'#526671', academic:'#EAF2F5',
    correct:'#23776E', wrong:'#B52C3B', partial:'#A37A28', empty:'#89939B',
    correctBg:'#EDF6F2', wrongBg:'#FDF0F0', partialBg:'#F8F1DF', emptyBg:'#F0F2F4'
  };
  const states = {
    correct:{label:'إجابة صحيحة', symbol:'✓', color:palette.correct, background:palette.correctBg},
    wrong:{label:'إجابة غير صحيحة', symbol:'✕', color:palette.wrong, background:palette.wrongBg},
    partial:{label:'إجابة صحيحة جزئيًا', symbol:'◐', color:palette.partial, background:palette.partialBg},
    empty:{label:'لم يُجب عن السؤال', symbol:'—', color:palette.empty, background:palette.emptyBg},
    incomplete:{label:'إجابة غير مكتملة', symbol:'○', color:palette.partial, background:palette.partialBg},
    unverified:{label:'تعذّر التحقق آليًا', symbol:'…', color:palette.empty, background:palette.emptyBg}
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const digits = value => QabasStudyName.transform(String(value),part=>part.replace(/[0-9]/g,d => '٠١٢٣٤٥٦٧٨٩'[d]));
  const logo = new URL('icons/qabas-print-mark.svg',base).href;
  const timssLogo = new URL('icons/timss-2027.webp',base).href;
  function header({title, subject='', variant='', context='', first=true, timss=true}) {
    const detail = [subject,variant].filter(Boolean).join(' | ');
    const text = value => QabasStudyName.html(value,escape);
    return '<div class="qprint-header'+(first?'':' qprint-header-short')+'">'+
      '<div class="qprint-masthead"><div class="qprint-brand"><img class="qprint-logo" src="'+logo+'" alt="شعار قَبَس"><div>'+
      '<strong>قَبَس للتعلّم</strong>'+(first?'<small>'+institution+'</small>':'')+'</div></div>'+
      (timss?'<img class="qprint-timss" src="'+timssLogo+'" alt="شعار '+QabasStudyName.name+'">':'')+'</div>'+
      '<'+(first?'h1':'h2')+'>'+text(title)+'</'+(first?'h1':'h2')+'>'+
      (detail?'<p>'+text(detail)+'</p>':'')+(first&&context?'<p>'+text(context)+'</p>':'')+'</div>';
  }
  function footer() {
    return '<footer class="qprint-footer">'+QabasFooter.markup()+'<span class="qd-folio"></span></footer>';
  }
  function setPageNumbers(pages) {
    for (const [index,page] of pages.entries())
      page.querySelector('.qd-folio').textContent = 'صفحة '+digits(index+1)+' من '+digits(pages.length);
  }
  function status(key) {
    const state=states[key];
    return '<span class="qprint-status '+key+'"><span aria-hidden="true">'+state.symbol+'</span> '+state.label+'</span>';
  }
  async function ready(root) {
    const images=Array.from(root?.querySelectorAll('img') || []);
    for (const image of images) image.loading='eager';
    const resources=Promise.allSettled([
      document.fonts?.load('600 15pt "'+fonts.heading+'"','قَبَس'),
      document.fonts?.load('400 11pt "'+fonts.body+'"',QabasFooter.credit),
      document.fonts?.load('700 11pt "'+fonts.body+'"',QabasFooter.credit),
      document.fonts?.ready,
      ...images.map(image => image.decode()),
    ]);
    let timeout;
    try {
      await Promise.race([resources,new Promise(resolve=>{ timeout=setTimeout(resolve,3000); })]);
    } finally {
      clearTimeout(timeout);
    }
  }
  for (const [key,value] of Object.entries(palette)) {
    const property=key.replace(/[A-Z]/g,char=>'-'+char.toLowerCase());
    document.documentElement.style.setProperty('--qprint-'+property,value);
  }
  let generic;
  const printDetails=new WeakMap();
  function prepare(source,options) {
    clear();
    if (!source) return;
    const sheet=document.createElement('article');
    sheet.className='qprint-generic';
    sheet.lang='ar';sheet.dir='rtl';
    if (options.landscape) sheet.classList.add('qprint-landscape');
    sheet.innerHTML=header(options);
    const content=source.cloneNode(true);
    content.querySelectorAll('details').forEach(item=>item.open=true);
    if (content.tagName==='DETAILS') content.open=true;
    const sourceFields=source.querySelectorAll('textarea');
    content.querySelectorAll('textarea').forEach((field,index)=>{
      const text=document.createElement('p');
      text.className='qprint-preserve-space';
      text.textContent=sourceFields[index].value;
      field.replaceWith(text);
    });
    content.querySelectorAll('.qprint-legacy-title').forEach(element=>element.remove());
    sheet.append(content);
    sheet.insertAdjacentHTML('beforeend',QabasFooter.printFallback());
    document.body.append(sheet);
    document.body.classList.add('qprint-active');
    generic=sheet;
    if (options.filename) printDetails.set(sheet,options.filename);
    return sheet;
  }
  function suggestPreparedName() {
    const options=printDetails.get(generic);
    if (options) QabasPdfName.title(window,QabasPdfName.filename(options));
  }
  function encodePdf(pages,width,height) {
    const encoder=new TextEncoder(),parts=[],offsets=[0];
    let length=0;
    const put=value=>{
      const bytes=typeof value==='string'?encoder.encode(value):value;
      parts.push(bytes);length+=bytes.length;
    };
    const object=(id,write)=>{
      offsets[id]=length;put(id+' 0 obj\n');write();put('\nendobj\n');
    };
    put('%PDF-1.4\n');
    object(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
    object(2,()=>put('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'));
    pages.forEach((canvas,index)=>{
      const id=3+index*3;
      const bytes=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',0.94).split(',')[1]),character=>character.charCodeAt(0));
      object(id,()=>put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>'));
      object(id+1,()=>{
        put('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');
        put(bytes);put('\nendstream');
      });
      const stream='q 595.28 0 0 841.89 0 0 cm /Im Do Q\n';
      object(id+2,()=>put('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'));
    });
    const xref=length;
    put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for (let i=1;i<offsets.length;i++) put(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  function clear() {
    generic?.remove();
    generic=null;
    document.body.classList.remove('qprint-active');
  }
  window.addEventListener('beforeprint',suggestPreparedName);
  window.addEventListener('afterprint',clear);
  globalThis.QabasPrint=Object.freeze({institution,fonts,palette,states,logo,timssLogo,escape,digits,
    header,footer,setPageNumbers,status,ready,prepare,clear,encodePdf,suggestPreparedName});
})();
