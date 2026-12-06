/* Import, review and analysis panels for the existing teacher classroom. */
(()=>{
  const store=QabasClassReports, transfer=QabasReportTransfer;
  const num=new Intl.NumberFormat('ar-BH-u-nu-arab'), dates=new Intl.DateTimeFormat('ar-BH',{dateStyle:'medium',timeZone:'Asia/Bahrain'});
  const n=value=>num.format(value);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date=value=>value?dates.format(value):'التاريخ غير متاح';
  const types={exam:'اختبار إلكتروني',diagnostic:'اختبار تشخيصي',paper:'اختبار ورقي مصحّح',game:'لعبة تعليمية',
    lab:'مختبر تفاعلي',practice:'تدريب أو نشاط',classroom:'تقويم صفي'};
  const issues={'different-class':'الصف أو الشعبة يختلفان عن الصف الحالي.',ambiguous:'يتطابق الاسم مع أكثر من طالب.',
    'identity-conflict':'معرّف الطالب يتعارض مع قائمة الصف.',unknown:'تعذّر تأكيد هوية الطالب.',legacy:'استُخرجت بياناته من نص تقرير سابق. تحقّق منها.',
    aggregate:'لا تتوفّر محاولات منفصلة قابلة للاستخراج.',correction:'تختلف البيانات عن نسخة محفوظة من المحاولة.',
    'missing-attempt':'تعذّر تحديد معرّف المحاولة.'};
  const failures={size:'حجم الملف خارج النطاق المتاح.',schema:'بنية التقرير غير مدعومة.',pages:'يتجاوز الملف حد صفحات قراءة التقارير السابقة.',
    unsupported:'تعذّر التعرف على التقرير.',storage:'تعذّر الحفظ المحلي.',QuotaExceededError:'مساحة التخزين المحلية غير كافية.'};
  const btn=(action,label,extra='',style='secondary')=>`<button type="button" class="btn ${style}" data-cr="${action}" ${extra}>${label}</button>`;
  const dataId=id=>'data-entry="'+esc(id)+'"';
  const details=(title,body,open=false)=>`<details class="learning-box"${open?' open':''}><summary><strong>${title}</strong></summary><div class="qcr-detail">${body}</div></details>`;
  const table=(headers,rows)=>rows.length?QabasPrint.table('',headers,rows):'<p>أدلة غير كافية.</p>';
  const pct=value=>value===null||value===undefined?'أدلة غير كافية':n(value)+'٪';
  const card=(id,icon,title,copy='')=>`<button type="button" class="card home-card" data-cr="panel" data-panel="${id}" aria-expanded="false">
    <span class="icon qabas-icon-tile" aria-hidden="true">${QabasIcons.html(icon)}</span>
    <h3>${title}</h3>${copy?`<p>${copy}</p>`:''}<span class="arrow" aria-hidden="true">←</span></button>`;
  function download(blob,name){
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url;link.download=name;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),15000);
  }
  function mount(shell,adapter){
    const {group,subject,lookup,exportDocument}=adapter;
    const students=new Map(group.students.map(row=>[row.id,row]));
    let state={entries:[],latest:'',section:''},panel='',studentId='',busy=false,summary=null;
    let filters={},selected=new Set(), currentRows=[];
    shell.innerHTML=`<div class="qabas-route-cards qcr-home" role="group" aria-label="أدوات الصف">
      ${card('import','transfer','الاستيراد الذكي للتقارير','ارفع تقارير طلبتك، وستتولى قَبَس تصنيفها وتحليلها تلقائيًا.')}
      ${card('students','family-progress','ملفات الطلبة')}
      ${card('class','map','رحلة تقدّم الصف')}</div>
      <p data-cr-message role="status"></p><section data-cr-content hidden></section>
      <details class="qcr-secondary"><summary>النسخ الاحتياطي وإعدادات التقارير</summary>
        <p>تُحفظ التقارير على هذا الجهاز وفي هذا المتصفح. قد يؤدي حذف بيانات المتصفح إلى فقدانها.</p>
        <form data-cr-section class="qb-toolbar"><label>اسم الصف والشعبة في التقارير <input name="section" maxlength="80"
          placeholder="مثال: رابع ١"></label><button class="btn secondary">حفظ</button></form>
        <div class="qb-toolbar">${btn('backup','تنزيل نسخة احتياطية كاملة')}${btn('choose-restore','استعادة نسخة احتياطية')}
        <input type="file" accept=".json,application/json" data-cr-restore hidden></div>
      </details>`;
    const target=shell.querySelector('[data-cr-content]');
    const message=shell.querySelector('[data-cr-message]');
    const available=()=>shell.isConnected&&QabasRoles.role==='teacher';
    const notice=value=>{if(available())message.textContent=value;};
    const select=(items,value='')=>items.map(([key,label])=>`<option value="${esc(key)}"${key===value?' selected':''}>${esc(label)}</option>`).join('');
    const rowsFor=id=>state.entries.filter(row=>row.student&&students.has(row.student)&&(!id||id===row.student)&&row.attempt);
    function filtered(rows){
      return rows.filter(({attempt:a})=>(!filters.path||a.path===filters.path)&&(!filters.kind||a.kind===filters.kind)&&
        (!filters.unit||a.unit===filters.unit||a.items.some(q=>q.unit===filters.unit||lookup(a.path,q.id)?.unit===filters.unit))&&
        (!filters.from||(a.date&&a.date>=Date.parse(filters.from+'T00:00:00+03:00')))&&
        (!filters.to||(a.date&&a.date<Date.parse(filters.to+'T00:00:00+03:00')+86400000)));
    }
    const summaryTiles=rows=>{
      const counters=[['added','المضافة'],['duplicate','المكررة'],['review','تحتاج إلى مراجعة'],['failed','تعذّر استيرادها']];
      return `<div class="report-metrics qcr-counts">${counters.map(([key,label])=>
        `<div><b>${n(rows[key])}</b><span>${label}</span></div>`).join('')}</div>`;
    };
    function showImport(){
      const pending=state.entries.filter(row=>!row.student);
      return `<h3>الاستيراد الذكي للتقارير</h3>
        <div class="qcr-drop" data-cr-drop>${QabasIcons.html('transfer')}
          <p>اسحب ملفات PDF أو JSON إلى هنا، أو اخترها من جهازك.</p>
          ${btn('choose','اختر ملفات التقارير','','primary')}
          <input type="file" accept=".pdf,.json,application/pdf,application/json" data-cr-files multiple hidden></div>
        <div class="qb-toolbar">${state.latest?btn('undo','التراجع عن آخر استيراد'):''}</div>
        ${summary?details('ملخّص آخر استيراد',summaryTiles(summary)+`<ul>${summary.messages.map(text=>'<li>'+esc(text)+'</li>').join('')}</ul>`):''}
        ${details('تقارير تحتاج إلى مراجعة · '+n(pending.length),pending.length?`<ul class="qcr-log">${pending.map(entry=>{
          const contact=entry.attempt?.student;
          const choices=[...students].map(([id,row])=>[id,row.name+(entry.candidates.includes(id)?' · اسم محتمل':'')]);
          return `<li><strong>${esc(entry.title)}</strong><p>${esc(contact?.name||'اسم الطالب غير متاح')} ${contact?.section?'· '+esc(contact.section):''}</p>
            <p>${esc(issues[entry.reason]||issues.unknown)}</p>
            ${entry.attempt&&entry.reason!=='different-class'&&choices.length?`<label>الطالب <select data-cr-student>${select([['','اختر الطالب'],...choices])}</select></label>
              ${btn('assign','حفظ الارتباط',dataId(entry.id))}`:''}
            ${btn('preview','معاينة البيانات',dataId(entry.id))}${btn('view','فتح الأصل',dataId(entry.id))}${btn('original','تنزيل الأصل',dataId(entry.id))}
            ${btn('remove','حذف',dataId(entry.id))}</li>`;
        }).join('')}</ul>`:'<p>لا توجد تقارير معلّقة.</p>',pending.length>0)}`;
    }
    function controls(rows){
      const paths=[...new Set(rows.map(row=>row.attempt.path).filter(Boolean))];
      const units=[...new Set(rows.flatMap(({attempt:a})=>[a.unit,...a.items.map(q=>q.unit||lookup(a.path,q.id)?.unit)]).filter(Boolean))].sort();
      return `<form data-cr-filters class="qb-toolbar qcr-filters">
        <label>من تاريخ <input type="date" name="from" value="${esc(filters.from)}"></label>
        <label>إلى تاريخ <input type="date" name="to" value="${esc(filters.to)}"></label>
        <label>المادة <select name="path">${select([['','جميع المسارات'],...paths.map(path=>[path,subject(path)])],filters.path)}</select></label>
        <label>الوحدة <select name="unit">${select([['','جميع الوحدات'],...units.map(x=>[x,x])],filters.unit)}</select></label>
        <label>نوع النشاط <select name="kind">${select([['','جميع الأنشطة'],...Object.entries(types)],filters.kind)}</select></label>
        <button class="btn secondary">تطبيق التصفية</button>${btn('reset','إعادة ضبط التصفية')}</form>`;
    }
    const axisRows=(rows,axis)=>store.indicators(rows,axis,lookup).map(item=>[esc(item.label),
      esc(item.path?subject(item.path):'غير متاح'),pct(item.rate),n(item.students),n(item.questions),n(item.attempts)]);
    const axis=(rows,key)=>table(['المجال أو المهارة','المسار','الأداء الوصفي','الطلبة','الأسئلة','المحاولات'],axisRows(rows,key));
    function progress(rows,aggregate){
      const trends=store.trends(rows);
      const points=aggregate?trends.map(series=>{
        const periods=new Map();
        for(const point of series.points){
          const key=new Date(point.date+10800000).toISOString().slice(0,10);
          if(!periods.has(key))periods.set(key,new Map());
          periods.get(key).set(point.student,point.rate);
        }
        return {...series,points:[...periods].map(([key,students])=>({date:Date.parse(key+'T09:00:00+03:00'),
          rate:Math.round([...students.values()].reduce((sum,r)=>sum+r,0)/students.size),students:students.size}))};
      }).filter(series=>series.points.length>=2):trends;
      return points.length?points.map(series=>`<h4>${esc(series.title||'محاولات قابلة للمقارنة')}</h4>
        <ul class="qcr-series">${series.points.map(point=>`<li><span>${date(point.date)}${point.students?' · '+n(point.students)+' من الطلبة':''}</span>
          <meter min="0" max="100" value="${point.rate}" aria-label="نسبة الأداء الوصفي"></meter><b>${pct(point.rate)}</b></li>`).join('')}</ul>`).join(''):
        '<p>أدلة غير كافية لرسم اتجاه زمني لمحاولات قابلة للمقارنة.</p>';
    }
    function recommendations(rows,aggregate){
      const skills=store.indicators(rows,'skill',lookup).filter(row=>row.rate!==null);
      const identified=[...students].flatMap(([id,student])=>{
        const selectedRows=rows.filter(row=>row.student===id),items=store.evidence(selectedRows,lookup);
        if(items.length<3)return [];
        const missed=items.filter(q=>q.points<q.possible);
        if(missed.length>=2)return [[esc(student.name),'يُستأنس بإجابات تحتاج إلى مراجعة لاختيار تدريب موجّه.']];
        if(!missed.length)return [[esc(student.name),'يمكن تجربة نشاط إثرائي يشمل المهارات المقاسة.']];
        return [];
      });
      const support=skills.filter(row=>row.rate<100).map(row=>'<li>'+esc(row.label)+' · '+n(row.questions)+' سؤالًا</li>');
      const strengths=skills.filter(row=>row.rate===100).map(row=>'<li>'+esc(row.label)+' · '+n(row.questions)+' سؤالًا</li>');
      return `<p>تُبنى المقترحات على أدلة الأسئلة المستقلة داخل قَبَس، وتُراجع مع المعلم في ضوء طبيعة النشاط.</p>
        <h4>أولويات المراجعة</h4>${support.length?'<ul>'+support.join('')+'</ul>':'<p>أدلة غير كافية.</p>'}
        <h4>جوانب قوة في الأسئلة المقاسة</h4>${strengths.length?'<ul>'+strengths.join('')+'</ul>':'<p>أدلة غير كافية.</p>'}
        ${aggregate?table(['الطالب','مقترح متابعة'],identified):''}`;
    }
    function log(rows){
      if(!rows.length)return '<p>لا توجد أنشطة مطابقة للتصفية.</p>';
      return `<ul class="qcr-log">${rows.slice().sort((a,b)=>(b.attempt.date??0)-(a.attempt.date??0)).map(entry=>{
        const a=entry.attempt;
        return `<li><label><input type="checkbox" data-cr-select value="${esc(entry.id)}"${selected.has(entry.id)?' checked':''}>
          <strong>${esc(a.title||entry.title)}</strong></label>
          <p>${esc(types[a.kind])} · ${date(a.date)}${a.path?' · '+esc(subject(a.path)):''}</p>
          <p>${a.possible&&a.points!==null?n(a.points)+' من '+n(a.possible):'الدرجة غير متاحة.'}</p>
          ${btn('preview','معاينة البيانات',dataId(entry.id))}${btn('view','فتح الأصل',dataId(entry.id))}${btn('original','تنزيل الأصل',dataId(entry.id))}
          ${btn('reassign','تصحيح الارتباط',dataId(entry.id))}${btn('remove','حذف',dataId(entry.id))}</li>`;
      }).join('')}</ul>`;
    }
    function detailsBody(rows,aggregate){
      const covered=new Set(rows.map(row=>row.student));
      const cards=aggregate?[['الطلبة المسجلون',students.size],['لديهم تقارير',covered.size],
        ['بلا تقارير',students.size-covered.size],['المحاولات المستوردة',rows.length]]:
        [['المحاولات',rows.length],['الأنشطة',new Set(rows.map(row=>row.attempt.activity)).size],['الأدلة المستقلة',store.evidence(rows,lookup).length]];
      return `<div class="report-metrics qcr-counts">${cards.map(([label,value])=>`<div><b>${n(value)}</b><span>${label}</span></div>`).join('')}</div>
        ${details(aggregate?'التقدم الجماعي عبر الزمن':'رحلة تقدّم الطالب',progress(rows,aggregate)+
          (!aggregate&&rows.length&&!rows.some(row=>row.attempt.kind==='diagnostic')?
            '<p>تستند صورة الأداء الأولية إلى الأنشطة المتاحة. لم يُستورد اختبار تشخيصي لهذا الطالب.</p>':''))}
        ${details('الأداء حسب مجالات المحتوى',axis(rows,'content'))}
        ${details('الأداء حسب المجالات المعرفية',axis(rows,'cognition'))}
        ${details('المهارات والوحدات والدروس',axis(rows,'skill')+axis(rows,'unit')+axis(rows,'lesson'))}
        ${details('أولويات الدعم والتطوير',recommendations(rows,aggregate))}
        ${details('سجل الأنشطة والتقارير',log(rows))}
        <div class="qb-toolbar"><label>صيغة التقرير <select data-cr-format><option value="brief">مختصر</option>
          <option value="full">مفصّل</option></select></label>${btn('print','طباعة التقرير')}${btn('pdf','تنزيل PDF')}</div>`;
    }
    function show(){
      if(!available())return;
      for(const card of shell.querySelectorAll('[data-panel]'))card.setAttribute('aria-expanded',String(card.dataset.panel===panel));
      target.hidden=!panel;
      if(panel==='import')target.innerHTML=showImport();
      if(panel==='students'){
        const name=students.get(studentId)?.name;
        if(!name){
          target.innerHTML='<h3>ملفات الطلبة</h3>'+(students.size?`<ul class="qcr-log">${[...students].map(([id,row])=>
            `<li>${btn('student',esc(row.name),'data-student="'+esc(id)+'"')}</li>`).join('')}</ul>`:'<p>أضف الطلبة من إدارة الصف لتظهر ملفاتهم هنا.</p>');
        }else{
          const rows=rowsFor(studentId);
          currentRows=filtered(rows);
          target.innerHTML=`<h3>${esc(name)}</h3>${btn('students-back','العودة إلى ملفات الطلبة')}${controls(rows)}${detailsBody(currentRows,false)}`;
        }
      }
      if(panel==='class'){
        const rows=rowsFor('');
        currentRows=filtered(rows);
        target.innerHTML='<h3>رحلة تقدّم الصف</h3>'+controls(rows)+detailsBody(currentRows,true);
      }
      shell.querySelector('[data-cr-section] input').value=state.section;
    }
    async function refresh(){
      state=await store.get(group.id);
      show();
    }
    async function importFiles(files){
      if(busy||!available()||!files.length)return;
      busy=true;
      const batch=store.unique(), result={added:0,duplicate:0,review:0,failed:0,messages:[]};
      panel='import';show();
      try{
        for(const [i,file] of files.entries()){
          if(!available())break;
          notice(`معالجة الملف ${n(i+1)} من ${n(files.length)}`);
          await new Promise(resolve=>setTimeout(resolve,0));
          try{
            const data=await transfer.read(file);
            if(!available())break;
            const counts=await store.add(group,file,data,batch);
            for(const key of ['added','duplicate','review'])result[key]+=counts[key];
          }catch(error){
            result.failed++;
            result.messages.push(file.name+' · '+(failures[error.name]||failures[error.message]||'الملف غير صالح، أو لا يمكن قراءة بياناته.'));
          }
        }
        summary=result;
        await refresh();
        notice('اكتملت معالجة الملفات.');
        if(available())QabasActionDialog.open({title:'ملخّص الاستيراد',body:htmlNode(summaryTiles(result)),
          safe:'إغلاق',accept:'عرض التفاصيل',onAccept(){target.querySelector('details')?.setAttribute('open','');}});
      }finally{busy=false;}
    }
    function htmlNode(html){
      const node=document.createElement('section');
      node.innerHTML=html;
      return node;
    }
    function confirm(title,message,label,action){
      QabasActionDialog.open({title,message,safe:'رجوع',accept:label,tone:'danger',icon:'delete',onAccept:action});
    }
    async function assign(entry,to,replace=false,fromDialog=false){
      if(!students.has(to)){notice('اختر الطالب أولًا.');return false;}
      try{
        const result=await store.assign(group.id,entry.id,to,replace);
        await refresh();notice(result==='duplicate'?'المحاولة محفوظة بالفعل في ملف الطالب.':'حُفظ ارتباط التقرير.');
      }catch(error){
        if(error.message!=='correction'||fromDialog)throw error;
        confirm('استبدال نسخة المحاولة','تختلف هذه النسخة عن التقرير المحفوظ للمحاولة نفسها.',
          'اعتماد النسخة المصحّحة',()=>assign(entry,to,true));
      }
    }
    function preview(entry){
      const a=entry.attempt;
      const rows=a?[
        ['اسم الطالب',a.student.name],['الصف والشعبة',a.student.section],['المعرّف',a.student.id],
        ['المسار',a.path&&subject(a.path)],['النوع',types[a.kind]],['العنوان',a.title],
        ['الفصل',a.term&&n(a.term)],['التاريخ',a.date&&date(a.date)],['المدة بالدقائق',a.durationMs!=null?n(a.durationMs/60000):''],
        ['مُعرّف التقرير',entry.reportId],['مُعرّف المحاولة',a.id],['النسبة',a.percent===null?'':pct(Math.round(a.percent))],
        ['النتيجة',a.possible&&a.points!==null?n(a.points)+' من '+n(a.possible):''],
        ['عدد الأسئلة',a.total==null?'':n(a.total)],['الصحيحة',a.correct==null?'':n(a.correct)],
        ['الخاطئة',a.wrong==null?'':n(a.wrong)],['المتروكة',a.empty==null?'':n(a.empty)],
      ]:[];
      const body=htmlNode(`<p>${entry.provenance==='confirmed'?'بيانات منظّمة في التقرير.':'بيانات مستخرجة من نص التقرير السابق.'}</p>
        ${table(['الحقل','البيانات'],rows.map(([k,v])=>[k,esc(v||'غير متاح')]))}
        ${a?.items.length?details('تفاصيل الأسئلة',table(['المعرّف','المهارة','الإجابة','الدرجة'],a.items.map(item=>
          [esc(item.id),esc(item.skill),esc(Array.isArray(item.answer)?item.answer.join('، '):item.answer),
            item.possible&&item.points!==null?n(item.points)+' من '+n(item.possible):'غير متاحة']))):''}`);
      QabasActionDialog.open({title:entry.title,body,safe:'إغلاق',accept:'تنزيل الأصل',onAccept:()=>original(entry)});
    }
    async function original(entry){
      const result=await store.file(entry.fileKey);
      if(!result)throw Error('storage');
      download(result.blob,result.name||'qabas-report.pdf');
    }
    async function view(entry){
      const original=await store.file(entry.fileKey);
      if(!original)throw Error('storage');
      if(original.blob.type!=='application/pdf'){preview(entry);return;}
      const task=await transfer.openPdf(new Uint8Array(await original.blob.arrayBuffer()));
      try{
        const pdf=await task.promise;
        const body=htmlNode('<div class="qb-toolbar"><button class="btn secondary" data-prev>الصفحة السابقة</button>'+
          '<p data-page role="status"></p><button class="btn secondary" data-next>الصفحة التالية</button></div>'+
          '<canvas class="qcr-original" aria-label="صفحة من التقرير"></canvas>');
        const canvas=body.querySelector('canvas'), prev=body.querySelector('[data-prev]'), next=body.querySelector('[data-next]');
        let index=1;
        async function render(){
          prev.disabled=next.disabled=true;
          const label=body.querySelector('[data-page]');
          label.textContent=n(index)+' من '+n(pdf.numPages);
          try{
            const page=await pdf.getPage(index),viewport=page.getViewport({scale:1.5});
            canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
            await page.render({canvas,viewport,annotationMode:0}).promise;
            page.cleanup();
          }catch{if(body.isConnected)label.textContent='تعذّر عرض الصفحة.';}
          prev.disabled=index<=1;next.disabled=index>=pdf.numPages;
        }
        prev.onclick=()=>{index--;render();};next.onclick=()=>{index++;render();};
        if(!available()||!QabasActionDialog.open({title:entry.title,body,safe:'إغلاق',accept:'تنزيل الأصل',
          onAccept:()=>download(original.blob,original.name||'qabas-report.pdf'),onClose:()=>task.destroy().catch(()=>{})})){
          await task.destroy();return;
        }
        await render();
      }catch(error){await task.destroy();throw error;}
    }
    function exportCurrent(mode){
      const aggregate=panel==='class', detail=target.querySelector('[data-cr-format]')?.value==='full';
      const rows=selected.size?currentRows.filter(row=>selected.has(row.id)):currentRows;
      const student=aggregate?null:students.get(studentId);
      const title=aggregate?'تقرير تقدّم الصف':'تقرير تقدّم الطالب';
      const source=htmlNode(`<p>${esc(student?.name||group.name)} · ${n(rows.length)} محاولة</p>
        <h3>الأداء في المجالات المعرفية</h3>${axis(rows,'cognition')}${detail?`<h3>مجالات المحتوى والمهارات</h3>
          ${axis(rows,'content')}${axis(rows,'skill')}<h3>سجل المحاولات</h3>
          ${table(['الطالب','النشاط','التاريخ'],rows.map(entry=>[esc(students.get(entry.student)?.name),
            esc(entry.attempt.title||entry.title),date(entry.attempt.date)]))}`:''}`);
      exportDocument(mode,source,{title,timss:false,identity:false,remember:false,subject:group.name,
        filename:{type:title,student:student?{name:student.name,section:state.section||group.name}:undefined,scope:group.name,dated:true},
        reportData:{attempts:rows.map(entry=>({...entry.attempt,student:{
          id:students.get(entry.student)?.reportId||entry.attempt.student.id,name:students.get(entry.student)?.name,
          section:entry.attempt.student.section||state.section}}))}});
    }
    shell.addEventListener('click',async event=>{
      const button=event.target.closest('button[data-cr]');
      if(!button||!available())return;
      const action=button.dataset.cr;
      const entry=state.entries.find(row=>row.id===button.dataset.entry);
      try{
        if(action==='panel'){panel=button.dataset.panel;studentId='';filters={};selected.clear();show();return;}
        if(action==='student'){studentId=button.dataset.student;filters={};selected.clear();show();return;}
        if(action==='students-back'){studentId='';show();return;}
        if(action==='reset'){filters={};selected.clear();show();return;}
        if(action==='choose'){target.querySelector('[data-cr-files]').click();return;}
        if(action==='choose-restore'){shell.querySelector('[data-cr-restore]').click();return;}
        if(busy)return;
        if(action==='backup'){
          busy=true;
          try{
            const backup=await store.exportBackup(adapter.groups());
            if(available())download(backup,'Qabas-Class-Reports-Backup.json');
          }finally{busy=false;}
          return;
        }
        if(action==='undo'){confirm('التراجع عن الاستيراد','تُزال التقارير التي أضافتها الدفعة الأخيرة، ثم تُحدّث المؤشرات.',
          'التراجع',async()=>{await store.undo(group.id);summary=null;await refresh();});return;}
        if(action==='print'||action==='pdf'){exportCurrent(action==='pdf'?'download':'print');return;}
        if(!entry)return;
        if(action==='remove'){confirm('حذف التقرير','يُحذف التقرير من سجل الاستيراد وتُحدّث المؤشرات.',
          'حذف التقرير',async()=>{await store.remove(group.id,entry.id);await refresh();});return;}
        if(action==='assign'){await assign(entry,button.closest('li').querySelector('select').value);return;}
        if(action==='reassign'){
          const field=htmlNode(`<label>اختر الطالب <select>${select([['','اختر الطالب'],...students.entries()].map(([id,row])=>
            [id,typeof row==='string'?row:row.name]),entry.student)}</select></label>`);
          let replaceWith='';
          QabasActionDialog.open({title:'تصحيح الارتباط',body:field,safe:'رجوع',accept:'حفظ',async onAccept(){
            const to=field.querySelector('select').value;
            try{return await assign(entry,to,false,true);}
            catch(error){if(error.message!=='correction')throw error;replaceWith=to;}
          },onClose(accepted){
            if(accepted&&replaceWith)confirm('استبدال نسخة المحاولة','تختلف هذه النسخة عن المحاولة المحفوظة لهذا الطالب.',
              'اعتماد النسخة المصحّحة',()=>assign(entry,replaceWith,true));
          }});
          return;
        }
        if(action==='preview'){preview(entry);return;}
        if(action==='view'){await view(entry);return;}
        if(action==='original')await original(entry);
      }catch(error){notice(failures[error.name]||'تعذّر تنفيذ الإجراء على هذا الجهاز.');}
    });
    shell.addEventListener('submit',async event=>{
      event.preventDefault();
      if(!available())return;
      if(event.target.matches('[data-cr-filters]')){
        filters=Object.fromEntries(new FormData(event.target));
        selected.clear();show();return;
      }
      if(event.target.matches('[data-cr-section]')){
        try{await store.section(group.id,event.target.elements.section.value);await refresh();notice('حُفظت بيانات الصف والشعبة.');}
        catch{notice('تعذّر حفظ بيانات الصف.');}
      }
    });
    shell.addEventListener('change',event=>{
      const field=event.target;
      if(field.matches('[data-cr-files]'))importFiles([...field.files]).catch(()=>notice('تعذّر إكمال الاستيراد.'));
      if(field.matches('[data-cr-select]'))field.checked?selected.add(field.value):selected.delete(field.value);
      if(field.matches('[data-cr-restore]')&&field.files[0]&&!busy){
        const input=field.files[0];field.value='';
        confirm('استعادة نسخة احتياطية','تُضاف الصفوف الجديدة. تبقى الصفوف الموجودة، وتُرفض النسخة إذا تكررت المعرّفات.',
          'استعادة',async()=>{
            const restored=await store.restoreBackup(input,adapter.groups());
            if(!adapter.restore(restored)){
              await Promise.allSettled(restored.map(group=>store.removeClass(group.id)));
              throw Error('storage');
            }
          });
      }
    });
    shell.addEventListener('dragover',event=>{if(event.target.closest('[data-cr-drop]'))event.preventDefault();});
    shell.addEventListener('drop',event=>{
      if(!event.target.closest('[data-cr-drop]'))return;
      event.preventDefault();
      importFiles([...event.dataTransfer.files]).catch(()=>notice('تعذّر إكمال الاستيراد.'));
    });
    refresh().catch(()=>notice('التخزين المحلي للتقارير غير متاح في هذا المتصفح.'));
  }
  globalThis.QabasClassReportUI=Object.freeze({mount});
})();
