(() => {
  const symbols={
    print:'<path d="M6 9V3h12v6M6 17H3v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6h-3M6 14h12v7H6zM17 12h1"/>',
    download:'<path d="M12 3H5v18h14v-5M12 3v5h5l-5-5M17 9v6m-3-3 3 3 3-3m-6 6h6"/>',
    renew:'<path d="M20 8a8 8 0 1 0 1 6M20 3v5h-5"/>',
    edit:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    school:'<path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-5h4v5M12 8v3m-1-1h2"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
  const cardIcons={print:'print',download:'download',edit:'settings',renew:'paper'};
  function card(key,label,attrs) {
    const anchor=attrs.startsWith('href=');
    const tag=anchor?'a':'button';
    return '<'+tag+(anchor?'':' type="button"')+' class="qdoc-card" '+attrs+'>'+(QabasIcons.tile(cardIcons[key])||icon(key))+'<span>'+label+'</span></'+tag+'>';
  }
  function pair(printLabel,downloadLabel,action) {
    return card('print',printLabel,'onclick="'+action.replace('MODE','print')+'"')+
      card('download',downloadLabel,'onclick="'+action.replace('MODE','download')+'"');
  }
  function options(metadata,student) {
    if (!student?.name && !student?.section) return {...metadata,student};
    return {...metadata,student,subject:'',scope:'',dated:false};
  }
  let dialog;
  function open(mode,{documentName='التقرير',identity=true,student,remember=true,school,action,preview}) {
    if(dialog?.open) return;
    if (identity && student===undefined) student=QabasPdfName.profile();
    const opener=document.activeElement;
    const isPrint=mode==='print';
    const title=(isPrint?'طباعة ':'تنزيل ')+documentName+(isPrint?'':' PDF');
    const el=document.createElement('dialog');
    dialog=el;
    el.className='qdoc-dialog qb-no-print';el.dir='rtl';
    el.setAttribute('aria-labelledby','qdoc-title');
    el.innerHTML='<form><header><h2 id="qdoc-title">'+icon(mode)+title+'</h2>'+
      '<button type="button" class="qdoc-close" aria-label="إغلاق">'+icon('close')+'</button></header>'+
      (identity?'<p>أضف بيانات الطالب إلى نسخة '+documentName+' (اختياري)</p>'+
        '<label>'+icon('person')+'<span>اسم الطالب الثلاثي</span><input name="name" maxlength="60" autocomplete="off" placeholder="اكتب اسمك هنا"></label>'+
        '<label>'+icon('school')+'<span>الصف والشعبة</span><input name="section" maxlength="32" autocomplete="off" placeholder="الصف / الشعبة"></label>'+
        (school===undefined?'':'<label>'+icon('school')+'<span>اسم المدرسة (اختياري)</span><input name="school" maxlength="80" autocomplete="off" placeholder="اسم المدرسة"></label>')+
        '<p class="qdoc-private">'+icon('lock')+' تُحفظ البيانات على جهازك فقط</p>':'')+
      '<div class="qdoc-actions"><button type="submit" class="qdoc-primary">'+icon(mode)+title+'</button>'+
      (preview?'<button type="button" data-qdoc-preview>معاينة PDF</button>':'')+
      '<button type="button" data-qdoc-cancel>إلغاء</button></div><p role="status" class="qdoc-status"></p></form>'+(preview?'<section class="qdoc-preview" hidden><a class="btn secondary" target="_blank" rel="noopener noreferrer">فتح معاينة PDF</a><details hidden><summary>العرض في النافذة</summary></details></section>':'');
    const form=el.querySelector('form'), status=form.querySelector('[role="status"]');
    if(identity) {
      form.elements.name.value=student?.name||'';
      form.elements.section.value=student?.section||'';
      if(school!==undefined) form.elements.school.value=school||'';
    }
    document.body.append(el);
    let busy=false, previewUrl;
    const previewSection=el.querySelector('.qdoc-preview');
    const previewButton=el.querySelector('[data-qdoc-preview]');
    const selectedFrom=values=>identity?QabasPdfName.normalize({name:values.get('name'),section:values.get('section')}):student;
    const clearPreview=()=>{
      if (!previewUrl) return;
      URL.revokeObjectURL(previewUrl);
      previewUrl=undefined;
      previewSection.hidden=true;
      previewSection.querySelector('iframe')?.remove();
      previewSection.querySelector('a').removeAttribute('href');
    };
    if (previewButton) {
      form.addEventListener('input',clearPreview);
      previewButton.onclick=async()=>{
        if(busy) return;
        clearPreview();
        busy=true;
        const fields=[...form.querySelectorAll('button,input')];
        const values=new FormData(form);
        fields.forEach(field=>field.disabled=true);
        status.textContent='جارٍ إعداد المعاينة…';
        try {
          const file=await preview(selectedFrom(values),values.get('school')||'');
          if (!el.open) return;
          previewUrl=URL.createObjectURL(file);
          previewSection.querySelector('a').href=previewUrl;
          const inlinePreview=previewSection.querySelector('details');
          inlinePreview.open=false;
          inlinePreview.hidden=!navigator.pdfViewerEnabled;
          inlinePreview.ontoggle=()=>{
            if (!inlinePreview.open || inlinePreview.querySelector('iframe') || !previewUrl) return;
            const frame=document.createElement('iframe');
            frame.title='معاينة المستند PDF';
            frame.src=previewUrl;
            inlinePreview.append(frame);
          };
          previewSection.hidden=false;
          status.textContent='المعاينة جاهزة.';
          previewSection.querySelector('a').focus();
        } catch(error) {
          console.error(error);
          if(el.open)status.textContent='تعذّرت معاينة المستند. حاول مجددًا.';
        } finally {
          fields.forEach(field=>field.disabled=false);
          busy=false;
        }
      };
    }
    function close() { if(!busy) el.close(); }
    el.querySelector('.qdoc-close').onclick=close;
    el.querySelector('[data-qdoc-cancel]').onclick=close;
    el.addEventListener('cancel',event=>{if(busy) event.preventDefault();});
    el.addEventListener('close',()=>{
      clearPreview();
      el.remove();
      if(dialog===el) dialog=null;
      if(opener?.isConnected) opener.focus({preventScroll:true});
    },{once:true});
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(busy) return;
      busy=true;
      const values=new FormData(form);
      const selected=selectedFrom(values);
      if(identity && remember) {
        QabasPdfName.saveProfile(selected);
        QabasPdfName.syncFields();
      }
      if(isPrint) {
        const roleVersion=globalThis.QabasRoles?.version;
        el.close();
        try { await action(selected,values.get('school')||''); }
        catch(error) {
          console.error(error);
          if (roleVersion!==globalThis.QabasRoles?.version) return;
          open(mode,{documentName,identity,student:selected,remember,school:values.get('school')??school,action,preview});
          dialog?.querySelector('[role="status"]').replaceChildren('تعذّر فتح الطباعة. حاول مجددًا.');
        }
        return;
      }
      const controls=form.querySelectorAll('button,input');
      controls.forEach(control=>control.disabled=true);
      status.textContent='جارٍ إعداد ملف PDF…';
      try { await action(selected,values.get('school')||''); el.close(); }
      catch(error) { console.error(error);status.textContent='تعذّر إعداد ملف PDF. حاول مجددًا.'; }
      finally {
        busy=false;
        controls.forEach(control=>control.disabled=false);
      }
    });
    el.showModal();
    el.querySelector(identity?'input':'[type="submit"]').focus({preventScroll:true});
  }
  globalThis.QabasDocument=Object.freeze({card,pair,options,open});
})();
