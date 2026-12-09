(() => {
  const symbols={
    print:'<path d="M6 9V3h12v6M6 17H3v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6h-3M6 14h12v7H6zM17 12h1"/>',
    download:'<path d="M12 3H5v18h14v-5M12 3v5h5l-5-5M17 9v6m-3-3 3 3 3-3m-6 6h6"/>',
    renew:'<path d="M20 8a8 8 0 1 0 1 6M20 3v5h-5"/>',
    edit:'<path d="M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    section:'<path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-5h4v5M12 8v3m-1-1h2"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
  };
  const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
  const cardIcons={print:'print',download:'download',edit:'settings',renew:'paper',transfer:'transfer'};
  const cardActions={print:'print',download:'download',edit:'settings',renew:'restart',transfer:'share'};
  function card(key,label,attrs) {
    const anchor=attrs.startsWith('href=');
    const tag=anchor?'a':'button';
    return '<'+tag+(anchor?'':' type="button"')+' class="qdoc-card" data-action-kind="'+cardActions[key]+'" '+attrs+'>'+(QabasIcons.tile(cardIcons[key])||icon(key))+'<span>'+label+'</span></'+tag+'>';
  }
  function pair(printLabel,downloadLabel,action) {
    return card('print',printLabel,'onclick="'+action.replace('MODE','print')+'"')+
      card('download',downloadLabel,'onclick="'+action.replace('MODE','download')+'"');
  }
  function options(metadata,student) {
    return {...metadata,student};
  }
  let dialog;
  function open(mode,{documentName='التقرير',identity=true,student,grade,remember=true,pdf,filename,print,html,onDownload}) {
    if(dialog?.open) return;
    if (identity) student=QabasPdfName.normalize(student ?? QabasPdfName.documentStudent());
    const gradeHint=grade||student?.section;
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
        QabasPdfName.studentField('name',{icon:icon('person')})+
        QabasPdfName.studentField('section',{grade:gradeHint,icon:icon('section')})+
        '<p class="qdoc-private">'+icon('lock')+' تُحفظ البيانات على جهازك فقط</p>':'')+
      '<div class="qdoc-actions"><button type="submit" class="qdoc-primary">'+icon(mode)+title+'</button>'+
      (pdf?'<button type="button" data-qdoc-preview>معاينة PDF</button>':'')+
      '<button type="button" data-qdoc-cancel>إلغاء</button></div><p role="status" class="qdoc-status"></p></form>'+
      '<section class="qdoc-preview" hidden><a data-preview-open class="btn secondary" target="_blank" rel="noopener noreferrer" hidden>فتح معاينة PDF</a> '+
      '<a data-preview-save class="btn secondary" hidden>حفظ PDF</a> <button type="button" data-preview-print hidden>طباعة أو حفظ من المتصفح</button>'+
      '<div data-preview-body></div></section>';
    const form=el.querySelector('form'), status=form.querySelector('[role="status"]');
    if(identity) {
      form.elements.name.value=student?.name||'';
      form.elements.section.value=student?.section||'';
    }
    document.body.append(el);
    let busy=false, previewUrl, handedOff=false, generated;
    const roleVersion=globalThis.QabasRoles?.version;
    const page=location.hash;
    const current=()=>roleVersion===globalThis.QabasRoles?.version&&page===location.hash;
    const previewSection=el.querySelector('.qdoc-preview');
    const previewButton=el.querySelector('[data-qdoc-preview]');
    const openLink=el.querySelector('[data-preview-open]');
    const saveLink=el.querySelector('[data-preview-save]');
    const browserPrint=el.querySelector('[data-preview-print]');
    const previewBody=el.querySelector('[data-preview-body]');
    const selectedFrom=values=>identity?QabasPdfName.normalize({name:values.get('name'),section:values.get('section')}):student;
    const validIdentity=()=>!identity || ['name','section'].every(key=>
      QabasPdfName.validateStudentField(form.elements[key],key==='name'&&form.elements[key].value!==student.name));
    function clearPreview() {
      if (previewUrl) {
        const url=previewUrl;
        if(handedOff) setTimeout(()=>URL.revokeObjectURL(url),60000);
        else URL.revokeObjectURL(url);
      }
      previewUrl=undefined;
      handedOff=false;
      previewSection.hidden=true;
      [openLink,saveLink,browserPrint].forEach(control=>{control.hidden=true;control.removeAttribute('href');});
      previewBody.replaceChildren();
    }
    openLink.onclick=()=>{handedOff=true;};
    function rememberStudent(selected) {
      if(identity && remember && globalThis.QabasRoles?.role!=='teacher') {
        QabasPdfName.saveProfile(selected);
        QabasPdfName.syncFields();
      }
    }
    function setBusy(value) {
      busy=value;
      el.setAttribute('aria-busy',String(value));
      form.querySelectorAll('button,input').forEach(field=>field.disabled=value);
    }
    function showHtml(selected) {
      if(!html) return false;
      const content=html(selected);
      if(!content) return false;
      content.querySelectorAll('button,nav,.btn,.noprint,.no-print,.qb-no-print,.app-only,.detail-head,[hidden]').forEach(node=>node.remove());
      content.classList.add('qdoc-html-document');
      previewBody.replaceChildren(content);
      previewSection.hidden=false;
      return true;
    }
    async function makePdf(selected) {
      if(generated) return generated;
      const file=await pdf(selected);
      if(file?.type!=='application/pdf'||await file.slice(0,5).text()!=='%PDF-') throw Error('Invalid generated PDF');
      generated=file;
      return file;
    }
    function showPdf(file,selected,saveOnly=false) {
      clearPreview();
      previewUrl=URL.createObjectURL(file);
      if(filename) {
        saveLink.href=previewUrl;
        saveLink.download=QabasPdfName.filename(filename(selected));
        saveLink.onclick=event=>{
          if(busy||!el.open||!current()) { event.preventDefault(); return; }
          handedOff=true;
          rememberStudent(selected);
          onDownload?.(file,selected);
        };
        saveLink.hidden=false;
      }
      if(!saveOnly) {
        openLink.href=previewUrl;
        openLink.hidden=false;
        if(navigator.pdfViewerEnabled) {
          const details=document.createElement('details');
          const summary=document.createElement('summary');
          summary.textContent='العرض في النافذة';
          details.append(summary);
          details.addEventListener('toggle',()=>{
            if(!details.open||!details.isConnected||details.querySelector('iframe')) return;
            const frame=document.createElement('iframe');
            frame.title='معاينة المستند PDF';
            frame.src=previewUrl;
            details.append(frame);
          });
          previewBody.append(details);
        } else showHtml(selected);
      }
      previewSection.hidden=false;
      (saveOnly?saveLink:openLink).focus();
    }
    async function runPrint(selected) {
      if(!current()) return;
      rememberStudent(selected);
      if(!print||typeof window.print!=='function') {
        clearPreview();
        showHtml(selected);
        status.textContent='الطباعة متاحة من قائمة المتصفح. افتح قَبَس في متصفح الجهاز إذا لم يظهر خيار الطباعة.';
        return;
      }
      el.close();
      try { await print(selected); }
      catch(error) {
        console.error(error);
        if(!current()) return;
        open(mode,{documentName,identity,student:selected,grade,remember,pdf,filename,print,html,onDownload});
        if(dialog) QabasActionDialog.notify(dialog.querySelector('[role="status"]'),'تعذّر فتح واجهة الطباعة. يمكنك معاينة المستند وتنزيله.','danger');
      }
    }
    function recover(error,selected) {
      console.error(error);
      if(!el.open||!current()) return;
      clearPreview();
      if(showHtml(selected)) {
        browserPrint.hidden=!print;
        browserPrint.onclick=()=>runPrint(selected);
        QabasActionDialog.notify(status,'المستند متاح للعرض. يمكنك حفظه بصيغة PDF من خيارات الطباعة.');
        if(!browserPrint.hidden) browserPrint.focus();
      } else QabasActionDialog.notify(status,'تعذّر تجهيز المستند. افتح المنصة في متصفح الجهاز ثم أعد المحاولة.','danger');
    }
    if (previewButton) {
      form.addEventListener('input',()=>{generated=undefined;clearPreview();status.textContent='';});
      previewButton.onclick=async()=>{
        if(busy) return;
        if (!validIdentity()) return;
        const selected=selectedFrom(new FormData(form));
        setBusy(true);
        status.textContent='جارٍ إعداد المعاينة…';
        try {
          const file=await makePdf(selected);
          if (!el.open||!current()) return;
          showPdf(file,selected);
          QabasActionDialog.notify(status,'المعاينة جاهزة.','positive');
        } catch(error) { recover(error,selected); }
        finally { setBusy(false); }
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
      if(busy||!current()) return;
      if (!validIdentity()) return;
      const selected=selectedFrom(new FormData(form));
      if(isPrint) {
        await runPrint(selected);
        return;
      }
      setBusy(true);
      status.textContent='جارٍ إعداد ملف PDF…';
      try {
        const file=await makePdf(selected);
        if(!el.open||!current()) return;
        if(navigator.userActivation?.isActive===false || !('download' in saveLink)) {
          showPdf(file,selected,true);
          QabasActionDialog.notify(status,'الملف جاهز للحفظ.','positive');
          return;
        }
        rememberStudent(selected);
        onDownload?.(file,selected);
        QabasPdfName.download(file,filename(selected));
        el.close();
      } catch(error) { recover(error,selected); }
      finally { setBusy(false); }
    });
    QabasActionDialog.present(el);
    el.querySelector(identity?'input':'[type="submit"]').focus({preventScroll:true});
  }
  globalThis.QabasDocument=Object.freeze({card,pair,options,open});
})();
