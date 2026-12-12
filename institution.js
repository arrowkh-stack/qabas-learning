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
    const available=readable(row.valid)+' نتيجة متاحة من '+readable(row.eligible)+' مستهدفًا';
    const missing=readable(row.eligible-row.valid)+' دون نتيجة';
    const outcome=row.valid
      ?'بلغوا معيار النجاح المحدد للقياس: '+readable(row.passed)+' من '+readable(row.valid)+' ('+
        readable(Math.round(100*row.passed/row.valid))+'٪)'
      :'لا تتوفر نتائج لهذا القياس';
    li.textContent=[row.stage,readable(row.date),available,missing,outcome].join(' | ');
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
  if (!valid(row)) {notice.textContent='راجع الأعداد. عدد من بلغوا المعيار لا يتجاوز النتائج المتاحة، وعدد النتائج المتاحة لا يتجاوز المستهدفين.';return;}
  try {localStorage.setItem(aggregateKey,JSON.stringify([row,...readRows()].slice(0,100)));form.removeAttribute('data-role-dirty');notice.textContent='حُفظ المؤشر.';draw();}
  catch {notice.textContent='تعذّر حفظ المؤشر على هذا المتصفح.';}
});
document.getElementById('clear').addEventListener('click',async ()=>{
  if (!await QabasActionDialog.ask({title:'حذف مؤشرات المبادرة',message:'ستُحذف المؤشرات المحفوظة لهذه الصفحة من المتصفح.',safe:'الاحتفاظ بالمؤشرات',accept:'حذف المؤشرات',tone:'danger',icon:'delete'})) return;
  localStorage.removeItem(aggregateKey);
  draw();
});
const institutionPdfOptions={type:'تقرير مؤشرات المبادرة',dated:true};
const institutionLayout={title:institutionPdfOptions.type,filename:institutionPdfOptions,timss:false};
function institutionPrintSheet() {
  return QabasPrint.prepare(document.getElementById('records').closest('section'),institutionLayout);
}
window.addEventListener('beforeprint',()=>{
  if (!document.body.classList.contains('qprint-active')) institutionPrintSheet();
  QabasPrint.suggestPreparedName();
});
function openInstitutionDocument(mode) {
  const source=document.getElementById('records').closest('section');
  QabasDocument.open(mode,{identity:false,filename:()=>institutionPdfOptions,
    pdf:()=>QabasReportPdf.documentPdf(source,institutionLayout),
    html:()=>QabasPrint.preview(source,institutionLayout),
    print:()=>QabasPrint.print(source,institutionLayout)});
}
document.getElementById('institutionDocumentActions').innerHTML=
  QabasDocument.pair('طباعة التقرير','تنزيل PDF',"openInstitutionDocument('MODE')");
draw();
qabasObserveNumbers();

}
