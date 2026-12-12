(() => {
  const root=new URL('.',document.currentScript.src);
  const config=Object.freeze({recipient:'900307846@moe.bh',chat:'https://teams.microsoft.com/l/chat/0/0',release:'V9'});
  const types=new Map([
    ['answer','خطأ في السؤال أو الإجابة الصحيحة'],['content','خطأ في المحتوى العلمي أو الرياضي'],
    ['grading','مشكلة في التصحيح الإلكتروني'],['feedback','مشكلة في الشرح أو التغذية الراجعة'],
    ['language','خطأ إملائي أو لغوي'],['function','خلل في إحدى وظائف المنصة'],
    ['visual','مشكلة في عرض الصور أو الأشكال أو الرسوم البيانية'],['links','مشكلة في الروابط أو الفيديوهات'],
    ['game','مشكلة في الألعاب التعليمية'],['lab','مشكلة في المختبرات التفاعلية'],
    ['assessment','مشكلة في الاختبارات'],['reports','مشكلة في التقارير أو الطباعة أو الاستيراد'],
    ['identity','مشكلة في الهوية البصرية'],['access','صعوبة في الاستخدام أو الوصول'],
    ['idea','اقتراح لتطوير المنصة'],['other','مشكلة أخرى']
  ]);
  const detailed=new Set(['answer','grading','visual','lab','game','assessment']);
  const technical=new Set(['function','links','visual','game','lab','assessment','grading','reports','identity','access']);
  const icon=QabasIcons.html('issue');
  const escape=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const dates=new Intl.DateTimeFormat('ar-BH-u-nu-arab',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bahrain'});
  const formButton=(action,label,extra='')=>`<button type="button" data-qr-action="${action}" ${extra}>${label}</button>`;
  let dialog, form, opener, context, scope, footerButton, reference, created, selectedImage, previewReport, pdf, busy=false, adapter;
  function referenceId() {
    const values=crypto.getRandomValues(new Uint8Array(8));
    return 'QB-'+Array.from(values,n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function safeLink() {
    const url=new URL(location.href);
    if (url.origin!==root.origin||!url.pathname.startsWith(root.pathname)) return '';
    url.search='';
    const route=url.hash.slice(1).split(/[~?&]/,1)[0];
    url.hash=/^[a-z][a-z0-9-]{0,72}$/.test(route)?route:'';
    return url.href;
  }
  function chat() {
    const url=new URL(config.chat);
    url.searchParams.set('users',config.recipient);
    return url.href;
  }
  function device() {
    const ua=navigator.userAgent;
    const system=/iPad|iPhone|iPod/.test(ua)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1?'iOS / iPadOS':
      /Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'';
    const browser=/Edg(?:A|iOS)?\//.test(ua)?'Edge':/Firefox\/|FxiOS\//.test(ua)?'Firefox':
      /(?:Chrome|CriOS)\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'';
    const type=/iPad/.test(ua)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1?'جهاز لوحي':
      /Mobile|iPhone|iPod/.test(ua)?'هاتف':/Android/.test(ua)?'جهاز لوحي':'حاسوب';
    return [type,system,browser].filter(Boolean).join(' / ');
  }
  function data() {
    const fields=Object.fromEntries(new FormData(form));
    const about=context.fields||{};
    return {reference,created,link:context.link||safeLink(),release:config.release,type:types.get(fields.type),
      description:fields.description.trim(),proposal:fields.proposal.trim(),method:fields.method,
      context,device:technical.has(fields.type)?device():'',image:selectedImage,
      details:[['الصف',about.grade],['المادة',about.subject],['الفصل الدراسي',about.term],['القسم',context.section],
        ['المسار التعليمي',about.path],['الفصل أو الوحدة',about.unit],['الدرس',about.lesson],['المهارة',about.skill],
        ['معرّف السؤال',about.questionId],['معرّف النشاط',about.activityId],['المرحلة',about.stage],['كتاب الطالب',about.book]]
        .filter(([,value])=>value)};
  }
  function message(report,withPdf=false) {
    const head=['بلاغ من منصة قَبَس','نوع المشكلة: '+report.type];
    const entries=report.details.filter(([label])=>['القسم','المادة','معرّف السؤال','معرّف النشاط'].includes(label));
    const description=withPdf?QabasStudyName.clip(report.description,240):report.description;
    return QabasStudyName.isolated([...head,...entries.map(([label,value])=>label+': '+value),'وصف المشكلة:',description,
      !withPdf&&report.proposal?'التصحيح أو الحل المقترح: '+report.proposal:'',
      report.link?'رابط المحتوى: '+report.link:'','الرقم المرجعي: '+report.reference,
      'تاريخ الإعداد (البحرين): '+report.created,'إصدار المنصة: '+report.release,
      report.device?'الجهاز والمتصفح: '+report.device:'',
      withPdf?'أُنشئ تقرير PDF تفصيلي لهذا البلاغ.':''].filter(Boolean).join('\n'));
  }
  const query=selector=>dialog.querySelector(selector);
  const state=text=>QabasActionDialog.notify(query('[data-qr-status]'),text,
    /^(?:تعذّر|لم يُ)/u.test(text)?'danger':/^تم /u.test(text)?'positive':'notice');
  function invalidate() {
    if (pdf) URL.revokeObjectURL(pdf.url);
    pdf=null;previewReport=null;
    query('[data-qr-preview]').replaceChildren();
    query('[data-qr-ready]').hidden=true;
    query('[data-qr-links]').hidden=true;
    query('[data-qr-download]').hidden=true;
    query('[data-qr-privacy]').hidden=true;
    query('[data-qr-attach]').hidden=true;
    query('[data-qr-copy]').hidden=true;
    state('');
  }
  function changeMethod() {
    const fields=new FormData(form);
    const isPdf=fields.get('method')==='pdf';
    query('[data-qr-image-controls]').hidden=!isPdf;
    query('[data-qr-recommend]').hidden=!detailed.has(fields.get('type'))||isPdf;
  }
  function moveTo(selector) {
    query(selector)?.scrollIntoView({block:'nearest'});
    query(selector)?.focus({preventScroll:true});
  }
  function showLinks(report,withPdf) {
    const text=message(report,withPdf);
    const link=query('[data-qr-teams]');
    link.href=chat();
    link.textContent=withPdf?'فتح المحادثة الخاصة في Teams':'متابعة الإبلاغ عبر Teams';
    query('[data-qr-paste]').textContent='راجع نص البلاغ، ثم انسخه والصقه في المحادثة إذا اخترت مشاركته.';
    query('[data-qr-links]').hidden=false;
    query('[data-qr-privacy]').hidden=false;
    query('[data-qr-attach]').hidden=!withPdf;
    query('[data-qr-copy]').hidden=false;
    query('[data-qr-message]').value=text;
  }
  async function attach(file) {
    if (!file) return;
    invalidate();
    if (!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024) {
      state('اختر صورة PNG أو JPEG أو WebP بحجم يصل إلى ٨ ميغابايت.');
      return;
    }
    setBusy(true);
    const url=URL.createObjectURL(file);
    try {
      const image=new Image();
      image.src=url;
      await image.decode();
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      selectedImage=canvas.toDataURL('image/png');
      query('[data-qr-image]').src=selectedImage;
      query('[data-qr-image-preview]').hidden=false;
    } catch {
      state('تعذّر فتح الصورة. جرّب صورة أخرى.');
    } finally {
      URL.revokeObjectURL(url);setBusy(false);
    }
  }
  function setBusy(value) {
    busy=value;
    form.querySelector('fieldset').disabled=value;
    dialog.setAttribute('aria-busy',String(value));
    query('[data-qr-download]').disabled=value;
    query('[data-qr-document]').disabled=value;
    query('[data-qr-copy]').disabled=value;
  }
  function publishPdf(report,file) {
    if(report!==previewReport) return;
    const filename=QabasReportPdf.filename(report);
    if (pdf) URL.revokeObjectURL(pdf.url);
    pdf={file,filename,url:URL.createObjectURL(file)};
    const link=query('[data-qr-file-link]');
    link.href=pdf.url;
    link.download=filename;
    query('[data-qr-file-preview]').href=pdf.url;
    query('[data-qr-share]').hidden=!navigator.canShare?.({files:[new File([file],filename,{type:'application/pdf'})]});
    query('[data-qr-ready]').hidden=false;
    showLinks(report,true);
    state('تم إنشاء تقرير المشكلة. التقرير جاهز للتنزيل.');
  }
  async function copy() {
    if (busy) return;
    const field=query('[data-qr-message]');
    try {
      await navigator.clipboard.writeText(field.value);
      state('تم نسخ البلاغ.');
    } catch {
      field.focus();field.select();
      state('حُدّد نص البلاغ. استخدم أمر النسخ في جهازك.');
    }
  }
  function downloadText(report) {
    const url=URL.createObjectURL(new Blob([query('[data-qr-message]').value],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='بلاغ قَبَس - '+report.reference+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    state('تم تجهيز الملف النصي للتنزيل.');
  }
  function submit(event) {
    event.preventDefault();
    if(busy) return;
    invalidate();
    const report=data();
    if (!report.description) {
      form.querySelector('[name=description]').setCustomValidity('اكتب وصفًا للمشكلة.');
      form.querySelector('[name=description]').reportValidity();
      return;
    }
    previewReport=report;
    query('[data-qr-message]').value=message(report);
    query('[data-qr-copy]').hidden=false;
    if (report.method==='pdf') {
      query('[data-qr-preview]').append(QabasReportPdf.preview(report));
      query('[data-qr-download]').hidden=false;
    } else showLinks(report,false);
    state('تم تجهيز نص البلاغ.');
    moveTo('[data-qr-message]');
  }
  function open(trigger) {
    if (!dialog) mount();
    if (dialog.open) return;
    opener=trigger;
    form.reset();
    scope=adapter?.() || {resolve:()=>({section:QabasPdfName.pageTitle()})};
    const targets=scope.targets||[];
    const picker=query('[data-qr-target]');
    picker.replaceChildren(new Option('الصفحة أو النشاط عمومًا',''),
      ...targets.map(({label},index)=>new Option(label,String(index))));
    picker.value=scope.current===undefined?'':String(scope.current);
    picker.parentElement.hidden=!targets.length;
    chooseContext();
    reference=referenceId();created=dates.format(new Date());
    selectedImage=null;
    invalidate();
    form.elements.type.value='';
    form.querySelector('[name=description]').setCustomValidity('');
    query('[data-qr-image]').removeAttribute('src');
    query('[data-qr-image-preview]').hidden=true;
    query('[data-qr-message]').value='';
    changeMethod();
    QabasActionDialog.present(dialog);
    scope.pause?.();
  }
  function chooseContext() {
    const target=query('[data-qr-target]').value;
    const input=form.elements.type;
    const prior=input.value;
    context=scope.resolve(target===''?undefined:Number(target));
    const order=[...new Set([...(context.priority||[]),...types.keys()])];
    const groups=[
      ['content','الأسئلة والشرح',['answer','content','grading','feedback','language']],
      ['tools','العرض والأدوات',['function','visual','links','game','lab','assessment','reports','identity']],
      ['other','سهولة الاستخدام والمقترحات',['access','idea','other']]
    ];
    const picker=form.elements.topic;
    const topic=picker.value;
    const sorted=groups.slice().sort((a,b)=>Math.min(...a[2].map(key=>order.indexOf(key)))-
      Math.min(...b[2].map(key=>order.indexOf(key))));
    picker.replaceChildren(new Option('اختر فئة عامة',''),...sorted.map(([key,name])=>new Option(name,key)));
    picker.value=topic;
    const keys=groups.find(([key])=>key===topic)?.[2]||[];
    input.parentElement.hidden=!keys.length;
    input.disabled=!keys.length;
    input.replaceChildren(new Option('اختر نوع المشكلة',''),
      ...order.filter(type=>keys.includes(type)).map(type=>new Option(types.get(type),type)));
    input.value=keys.includes(prior)?prior:'';
  }
  function mount() {
    dialog=document.createElement('dialog');
    dialog.className='qr-dialog';dialog.dir='rtl';
    dialog.setAttribute('aria-labelledby','qr-title');
    dialog.innerHTML=`<header><h2 id="qr-title">الإبلاغ عن مشكلة</h2>${formButton('close','إغلاق')}</header>
      <div class="qr-body">
      <p>بملاحظاتك نطوّر قَبَس ونرتقي بتجربة التعلّم.</p>
      <form><fieldset>
        <label hidden>السؤال المرتبط بالمشكلة <select name="target" data-qr-target></select></label>
        <label>فئة المشكلة<select name="topic" required></select></label>
        <label hidden>نوع المشكلة<select name="type" required disabled></select></label>
        <label>وصف المشكلة<textarea name="description" required rows="3" maxlength="2500" placeholder="ما الخطوات؟ ماذا حدث؟ وما الذي توقّعته؟" aria-describedby="qr-private-note"></textarea></label>
        <small id="qr-private-note">اكتب خطوات إعادة المشكلة دون أسماء أو إجابات أو نتائج شخصية. راجع النص قبل التنزيل أو المشاركة.</small>
        <details><summary>التصحيح أو الحل المقترح <small>(اختياري)</small></summary>
          <textarea name="proposal" aria-label="التصحيح أو الحل المقترح" rows="2" maxlength="1200"></textarea></details>
        <fieldset class="qr-method"><legend>طريقة الإبلاغ</legend>
          <label><input type="radio" name="method" value="text" checked><span><b>رسالة نصية</b><small>وصف المشكلة ومعلومات الصفحة.</small></span></label>
          <label><input type="radio" name="method" value="pdf"><span><b>رسالة نصية مع تقرير PDF</b><small>تفاصيل المحتوى والصور المرتبطة بالمشكلة.</small></span></label>
        </fieldset>
        <p data-qr-recommend hidden>يمكن أن يساعد التقرير المصوّر في توضيح هذا النوع من المشكلات.</p>
        <div data-qr-image-controls hidden>
          <label>صورة توضيحية اختيارية <input data-qr-image-file type="file" accept="image/png,image/jpeg,image/webp"></label>
          <small>أزل اسم الطالب وأي معلومات شخصية من الصورة قبل إضافتها.</small>
          <div data-qr-image-preview hidden><img data-qr-image alt="معاينة الصورة المضافة">${formButton('remove','حذف الصورة')}</div>
        </div>
        <button type="submit" class="qr-primary">معاينة البلاغ</button>
      </fieldset></form>
      <div data-qr-preview></div>
      <div data-qr-copy hidden>
        <label>معاينة نص البلاغ<textarea data-qr-message readonly rows="5"></textarea></label>
        ${formButton('copy','نسخ البلاغ')}
        ${formButton('save-text','تنزيل البلاغ النصي')}
      </div>
      <div data-qr-download hidden><div class="qdoc-grid">${QabasDocument.card('download','تنزيل PDF','data-qr-action="download"')}
        ${QabasDocument.card('print','طباعة البلاغ','data-qr-action="print" data-qr-document')}</div></div>
      <div data-qr-ready hidden>
        <a data-qr-file-link>تنزيل الملف مجددًا</a>
        <a data-qr-file-preview target="_blank" rel="noopener noreferrer">معاينة ملف PDF</a>
        ${formButton('share','مشاركة الملف','data-qr-share hidden')}
      </div>
      <p data-qr-privacy hidden>ستنتقل إلى محادثة خاصة مع مسؤول المنصة عبر Teams لمراجعة البلاغ وإرساله. قد تظهر معلومات حسابك للمعلم داخل Teams.</p>
      <p data-qr-attach hidden>في المحادثة، اختر رمز الإرفاق أو علامة الإضافة، وحدّد الملف الذي نزّلته، ثم أرسل البلاغ.</p>
      <div data-qr-links hidden><a data-qr-teams class="qr-primary" target="_blank" rel="noopener noreferrer"></a>
        <p data-qr-paste></p><small>قد تقيّد مؤسستك بدء المحادثات الخاصة في Teams.</small>
      </div>
      <p data-qr-status role="status" aria-live="polite"></p></div>`;
    form=query('form');
    document.body.append(dialog);
    form.addEventListener('submit',submit);
    form.addEventListener('input',event=>{
      if (['target','topic'].includes(event.target.name)) chooseContext();
      if (event.target.name==='description') event.target.setCustomValidity('');
      if (event.target.name) { invalidate();changeMethod(); }
    });
    query('[data-qr-image-file]').addEventListener('change',event=>{
      attach(event.target.files[0]);event.target.value='';
    });
    dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    dialog.addEventListener('close',()=>{
      scope?.resume?.();
      invalidate();selectedImage=null;context=null;scope=null;
      if (opener?.isConnected) opener.focus({preventScroll:true});
    });
    dialog.addEventListener('click',async event=>{
      if(busy) return;
      const action=event.target.closest('[data-qr-action]')?.dataset.qrAction;
      if(action==='close') dialog.close();
      if(action==='copy') copy();
      if(action==='save-text'&&previewReport) downloadText(previewReport);
      if(action==='download' || action==='print'){
        const report=previewReport;
        if (report) QabasDocument.open(action,{documentName:'البلاغ',identity:false,pdf:()=>QabasReportPdf.create(report),
          filename:()=>QabasReportPdf.filenameOptions(report),html:()=>QabasReportPdf.preview(report),
          onDownload:file=>publishPdf(report,file),print:()=>QabasReportPdf.print(report)});
      }
      if(action==='remove') {
        selectedImage=null;query('[data-qr-image]').removeAttribute('src');query('[data-qr-image-preview]').hidden=true;invalidate();
      }
      if(action==='share'&&pdf) {
        try { await navigator.share({files:[new File([pdf.file],pdf.filename,{type:'application/pdf'})]}); }
        catch(error) { if(error.name!=='AbortError') state('تعذّرت المشاركة. يمكنك تنزيل الملف أو فتح معاينته.'); }
      }
      if(event.target.closest('[data-qr-teams]')) {
        try { context.save?.(); } catch { /* Keep the activity open in its own tab. */ }
      }
    });
  }
  function mountFooterTrigger() {
    if (footerButton?.isConnected) return footerButton;
    const section=document.createElement('div');
    section.className='qr-page-trigger qb-no-print';
    section.innerHTML=`<button type="button" class="qr-trigger" aria-haspopup="dialog" data-qreport>${icon} واجهت مشكلة؟ أبلغنا</button>`;
    footerButton=section.firstElementChild;
    footerButton.addEventListener('click',()=>open(footerButton));
    const footer=document.querySelector('body > .qabas-site-footer');
    if (footer) footer.before(section);
    else document.body.append(section);
    return footerButton;
  }
  function openFromFooter() {
    open(mountFooterTrigger());
  }
  document.addEventListener('DOMContentLoaded',mountFooterTrigger,{once:true});
  function configureGame({id,title,snapshot}) {
    adapter=()=>{
      const {question,questions=[],stage,stageFor,reveal,pause,resume,save,scope}=snapshot();
      const key=q=>q.j+'-'+q.k;
      const items=[...new Map([...(question?[question]:[]),...questions].map(q=>[key(q),q])).values()];
      const targets=items.map((q,index)=>({label:'السؤال '+qabasNumberText(index+1)+' | '+
        QabasStudyName.clip(QabasQuestionInstructions.cleanPrompt(q.t),85)}));
      function resolve(index) {
        const q=items[index];
        const fields={activityId:scope?.id||id,grade:scope?.path==='timss8science'?'الثامن':'الرابع الابتدائي',subject:scope?'العلوم':'الرياضيات',stage:q?stageFor?.(q)||stage:stage,
          questionId:q?(scope?q.itemId:id+'-'+q.j+'-'+q.k):'',skill:q?.competency||q?.skill};
        let markup='';
        if(q) {
          const instruction=QabasQuestionInstructions.gameInstruction(q);
          const options=(q.opts||[]).map((option,index)=>'<li>'+QabasChoices.content(index,QabasQuestionView.embeddedText(option,{},'option'))+'</li>').join('');
          markup='<p>'+QabasQuestionView.embeddedText(QabasQuestionInstructions.cleanPrompt(q.t))+'</p>'+
            (instruction?'<p>'+escape(instruction)+'</p>':'')+(q.v?.kind==='qabas'?q.v.html:'')+
            (options?'<ul class="worksheet-options qb-choice-paper">'+options+'</ul>':'')+
            (q===question&&reveal?'<p><b>الإجابة المعتمدة</b> | '+escape(q.a)+'</p><p>'+escape(q.e)+'</p>':'');
        }
        return {section:title,fields,markup,priority:['game','answer','visual'],save};
      }
      return {targets,current:question?0:undefined,resolve,pause,resume};
    };
  }
  globalThis.QabasReport=Object.freeze({configure:fn=>{adapter=fn;},configureGame,openFromFooter,base:root,escape});
})();
