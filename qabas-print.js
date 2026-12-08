/* QABAS Print Design System. Document content remains local. */
(() => {
  const base = new URL('.', document.currentScript.src);
  const institution = 'وزارة التربية والتعليم | المنطقة التعليمية الرابعة | المعهد الديني الجعفري';
  const fonts = {body:'IBM Plex Sans Arabic', heading:'Noto Kufi Arabic'};
  const palette = {
    ink:'#153D50', gold:'#C99C48', muted:'#526671', academic:'#EAF2F5',
    correct:'#23776E', wrong:'#B52C3B', partial:'#795825', empty:'#56616A',
    correctBg:'#EDF6F2', wrongBg:'#FDF0F0', partialBg:'#F8F1DF', emptyBg:'#F0F2F4',
    info:'#265E87', infoBg:'#EEF5FA', reasoning:'#684A93', reasoningBg:'#F5F0FA',
    goal:'#795825', goalBg:'#FBF6E7'
  };
  const states = {
    correct:{label:'إجابة صحيحة', symbol:'✓', color:palette.correct, background:palette.correctBg},
    wrong:{label:'إجابة غير صحيحة', symbol:'✕', color:palette.wrong, background:palette.wrongBg},
    partial:{label:'إجابة صحيحة جزئيًا', symbol:'◐', color:palette.partial, background:palette.partialBg},
    empty:{label:'لم يُجب عن السؤال', symbol:'—', color:palette.empty, background:palette.emptyBg},
    incomplete:{label:'إجابة غير مكتملة', symbol:'○', color:palette.partial, background:palette.partialBg},
    unverified:{label:'تعذّر التحقق آليًا', symbol:'…', color:palette.empty, background:palette.emptyBg}
  };
  const lessonColors = Object.freeze({
    concept:{ink:palette.ink, paper:'#f4f8fa', line:'#a9c2cf'},
    example:{ink:'#155d55', paper:'#f2f8f6', line:'#a5c9bf'},
    attention:{ink:palette.goal, paper:'#fdf9ed', line:palette.gold},
    wrong:{ink:'#9d293b', paper:'#fff5f5', line:'#c98991'},
    correct:{ink:'#20654c', paper:'#f2f8f3', line:'#91bfaa'},
    practice:{ink:palette.info, paper:'#f3f8fc', line:'#a8c2d8'}
  });
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const digits = value => QabasStudyName.transform(String(value),part=>part.replace(/[0-9]/g,d => '٠١٢٣٤٥٦٧٨٩'[d]));
  const timeZone='Asia/Bahrain';
  const calendar=new Intl.DateTimeFormat('ar-BH-u-ca-gregory-nu-arab',{dateStyle:'long',timeZone});
  const clock=new Intl.DateTimeFormat('ar-BH-u-ca-gregory-nu-arab',{hour:'numeric',minute:'2-digit',hour12:true,timeZone});
  const missing='غير متاح';
  const formatDate=(formatter,value)=>Number.isFinite(value)&&Math.abs(value)<=8640000000000000?formatter.format(value):missing;
  const date=value=>formatDate(calendar,value);
  const time=value=>formatDate(clock,value);
  const elapsed=(start,end)=>Number.isFinite(start)&&Number.isFinite(end)&&end>=start?end-start:null;
  function duration(value) {
    if(!Number.isFinite(value)||value<0) return missing;
    const seconds=Math.floor(value/1000), hours=Math.floor(seconds/3600);
    const units=[Math.floor(seconds/60)%60,seconds%60];
    if(hours) units.unshift(hours);
    return digits(units.map(unit=>String(unit).padStart(2,'0')).join(':'));
  }
  const isolated=value=>'\u2066'+value+'\u2069';
  const rate=value=>Number.isFinite(value)?Math.min(100,Math.max(0,value)):null;
  const percent=value=>rate(value)===null?'—':digits(String(Math.floor(rate(value)*10+1e-8)/10).replace('.','٫'))+'٪';
  const performance=value=>rate(value)===null?'empty':'info';
  const tones=['info','correct','partial','wrong','empty','reasoning','goal'];
  const tone=value=>tones.includes(value)?value:'info';
  const glyphs={date:'▦',time:'◷',duration:'◴',score:'◉',correct:'✓',partial:'◐',incomplete:'○',wrong:'✕',empty:'—',
    info:'◆',reasoning:'✦',goal:'◇'};
  const direction=(text,ltr)=>ltr?'<bdi class="qreport-number" dir="ltr">'+escape(text)+'</bdi>':escape(text);
  const timing=(completed,durationMs)=>[
    {label:'تاريخ الإكمال',value:date(completed),icon:'date'},
    {label:'وقت الإكمال',value:time(completed),icon:'time'},
    {label:'الزمن المستغرق',value:duration(durationMs),icon:'duration',ltr:Number.isFinite(durationMs)&&durationMs>=0}
  ];
  function metrics(entries,kind='') {
    const layout={timing:' qreport-timing',criteria:' qreport-criteria',domains:' qreport-domains'}[kind]||'';
    return '<dl class="qreport-metrics'+layout+'">'+entries.map(({label,value,tone:color,ltr,icon,note})=>{
      const glyph=kind==='domains'&&!icon?'':'<span aria-hidden="true">'+(glyphs[icon||tone(color)]||glyphs.info)+'</span> ';
      return '<div data-report-tone="'+tone(color)+'"><dt>'+glyph+escape(label)+'</dt><dd>'+direction(value,ltr)+'</dd>'+
        (note?'<dd class="qreport-metric-note">'+escape(note)+'</dd>':'')+'</div>';
    }).join('')+'</dl>';
  }
  function ring(value,color=performance(value),label='نسبة الأداء') {
    const amount=rate(value), valueText=percent(value), appearance=tone(color);
    return '<div class="qreport-ring" data-report-tone="'+appearance+'" data-rate="'+(amount??'')+'" data-rate-label="'+escape(label)+'">'+
      '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke="var(--qprint-empty-bg)" stroke-width="3.5"/>'+
      (amount>0?'<circle cx="24" cy="24" r="20" fill="none" stroke="var(--report-tone)" stroke-width="3.5" pathLength="100" transform="rotate(-90 24 24)" stroke-dasharray="'+amount+' '+(100-amount)+'"/>':'')+
      '</svg><span class="qreport-sr">'+escape(label)+' </span>'+direction(valueText,true)+'</div>';
  }
  function table(title,head,rows,classes='',columnTones=[]) {
    const toneAttr=value=>tones.includes(value)?' data-report-tone="'+value+'"':'';
    const cellMarkup=(cell,index)=>{
      const {html,appearance}=cell&&typeof cell==='object'?cell:{html:cell};
      const missing=html==null||html==='—';
      const color=appearance??(missing&&columnTones[index]?'empty':columnTones[index]);
      return '<td'+toneAttr(color)+'>'+(html??'—')+'</td>';
    };
    return '<section class="qd-print-table"><h2 class="qprint-section">'+escape(title)+'</h2>'+
      '<table class="qprint-table '+escape(classes)+'"><thead><tr>'+head.map((label,index)=>
        '<th scope="col"'+toneAttr(columnTones[index])+'>'+escape(label)+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cellMarkup).join('')+'</tr>').join('')+'</tbody></table></section>';
  }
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
      ...images.map(image => image.decode?.()),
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
  const reportContext=(context,student)=>[context,student?.name&&'اسم الطالب: '+student.name,
    student?.section&&'الصف والشعبة: '+student.section].filter(Boolean).join(' | ');
  function documentContent(source) {
    const copy=source.cloneNode(true);
    const originals=source.querySelectorAll('textarea');
    copy.querySelectorAll('textarea').forEach((field,index)=>{
      const text=document.createElement('p');
      text.className='qprint-preserve-space';
      text.textContent=originals[index].value;
      if (!field.hidden && !field.closest('.qb-no-print, [hidden]')) field.replaceWith(text);
    });
    copy.querySelectorAll('button,form,input,textarea,select,dialog,nav,.btn,.noprint,.no-print,.app-only,.qb-no-print,.qdoc-grid,.qprint-header,.qprint-footer,.qprint-credit-fallback,.detail-head,.qd-running,.qprint-legacy-title,.result-report-fallback,[hidden]').forEach(node=>node.remove());
    return copy;
  }
  function preview(source,options) {
    if (!source) return;
    const sheet=document.createElement('article');
    sheet.lang='ar';sheet.dir='rtl';
    sheet.innerHTML=header(options);
    const content=documentContent(source);
    content.querySelectorAll('details').forEach(item=>item.open=true);
    if (content.tagName==='DETAILS') content.open=true;
    sheet.append(content);
    sheet.insertAdjacentHTML('beforeend',QabasFooter.printFallback());
    return sheet;
  }
  function prepare(source,options) {
    clear();
    const sheet=preview(source,options);
    if (!sheet) return;
    sheet.className='qprint-generic';
    if (options.landscape) sheet.classList.add('qprint-landscape');
    document.body.append(sheet);
    document.body.classList.add('qprint-active');
    generic=sheet;
    if (options.filename) printDetails.set(sheet,options.filename);
    return sheet;
  }
  async function print(source,options) {
    const sheet=prepare(source,options);
    await ready(sheet);
    if(sheet?.isConnected) QabasPdfName.print(options.filename);
  }
  function suggestPreparedName() {
    const options=printDetails.get(generic);
    if (options) QabasPdfName.title(window,QabasPdfName.filename(options));
  }
  function clear() {
    generic?.remove();
    generic=null;
    document.body.classList.remove('qprint-active');
  }
  window.addEventListener('beforeprint',suggestPreparedName);
  window.addEventListener('afterprint',clear);
  globalThis.QabasPrint=Object.freeze({institution,fonts,palette,states,lessonColors,logo,timssLogo,escape,digits,
    date,time,duration,elapsed,isolated,percent,performance,timing,metrics,ring,table,tone,glyphs,
    header,footer,setPageNumbers,status,ready,reportContext,documentContent,preview,prepare,print,clear,suggestPreparedName});
})();
