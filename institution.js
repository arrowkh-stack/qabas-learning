// Bahrain mathematics textbook notation. Machine numbers and identifiers remain unchanged.

if (QabasRoles.role !== 'teacher') {
  document.querySelector('main').innerHTML='<section><h2>أدوات الإنجاز المؤسسي</h2><p>تتوفر هذه الأداة ضمن مسار المعلم.</p><button type="button" class="btn secondary" data-role-choose aria-haspopup="dialog">اختيار مسار آخر</button></section>';
} else {
const aggregateKey='qabas-next-v1-institution';
const readable=qabasNumberText;
const phases=['خط الأساس','تقويم تكويني','بعد التدخل','متابعة','جاهزية وتدريب'];
function valid(row) {
  return row && phases.includes(row.stage) && /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    [row.eligible,row.valid,row.passed].every(Number.isInteger) && row.passed>=0 &&
    row.passed<=row.valid && row.valid<=row.eligible && row.eligible>0;
}
function readRows() {
  try { const rows=JSON.parse(localStorage.getItem(aggregateKey)); return Array.isArray(rows)?rows.filter(valid):[]; }
  catch {return [];}
}
function draw() {
  const items=readRows();
  const list=document.getElementById('records');
  list.replaceChildren();
  for(const row of items) {
    const li=document.createElement('li');
    li.textContent=[row.stage,readable(row.date),readable(row.valid)+' قياسًا من '+readable(row.eligible),
      'ناقص '+readable(row.eligible-row.valid),row.valid?'نجاح '+readable(Math.round(100*row.passed/row.valid))+'٪':'اليحتاج إلى مزيد من التقييم'].join(' | ');
    list.append(li);
  }
  if (!items.length) { const li=document.createElement('li');li.textContent='تظهر المؤشرات المحفوظة هنا.';list.append(li); }
}
const form=document.getElementById('aggregate');
const notice=document.getElementById('notice');
form.addEventListener('input',()=>form.setAttribute('data-role-dirty',''));
form.addEventListener('submit',event=>{
  event.preventDefault();
  const fields=new FormData(form);
  const row={stage:fields.get('stage'),date:fields.get('date'),eligible:Number(fields.get('eligible')),
    valid:Number(fields.get('valid')),passed:Number(fields.get('passed'))};
  if (!valid(row)) {notice.textContent='راجع الأعداد. النتائج المتاحة لا تتجاوز المستهدفين، والناجحون ضمن النتائج المتاحة.';return;}
  try {localStorage.setItem(aggregateKey,JSON.stringify([row,...readRows()].slice(0,100)));form.removeAttribute('data-role-dirty');notice.textContent='حُفظ المؤشر.';draw();}
  catch {notice.textContent='تعذّر حفظ المؤشر على هذا المتصفح.';}
});
document.getElementById('clear').addEventListener('click',()=>{
  if (!confirm('حذف مؤشرات هذه الصفحة من المتصفح؟')) return;
  localStorage.removeItem(aggregateKey);
  draw();
});
function institutionPrintSheet() {
  return QabasPrint.prepare(document.getElementById('records').closest('section'),{
    title:'تقرير مؤشرات المبادرة',filename:institutionPdfOptions
  });
}
const institutionPdfOptions={type:'تقرير مؤشرات المبادرة',dated:true};
window.addEventListener('beforeprint',()=>{
  if (!document.body.classList.contains('qprint-active')) institutionPrintSheet();
  QabasPrint.suggestPreparedName();
});
function openInstitutionDocument(mode) {
  QabasDocument.open(mode,{identity:false,preview:()=>QabasReportPdf.documentPdf(source,{title:institutionPdfOptions.type,timss:false}),async action() {
    if (mode==='download') {
      const source=document.getElementById('records').closest('section');
      return QabasPdfName.download(await QabasReportPdf.documentPdf(source,{title:institutionPdfOptions.type,timss:false}),institutionPdfOptions);
    }
    const page=institutionPrintSheet();
    await QabasPrint.ready(page);
    if (page?.isConnected) QabasPdfName.print(institutionPdfOptions);
  }});
}
document.getElementById('institutionDocumentActions').innerHTML=
  QabasDocument.pair('طباعة التقرير','تنزيل PDF',"openInstitutionDocument('MODE')");
draw();
qabasObserveNumbers();

}
