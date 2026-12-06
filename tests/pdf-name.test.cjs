const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const read=path=>fs.readFileSync(require.resolve(path),'utf8');
const context={TextEncoder,setTimeout,clearTimeout};
vm.runInNewContext(read('../qabas-text.js')+read('../qabas-pdf-name.js')+read('../qabas-document.js'),context);
const {filename,normalize,title,gameKey}=context.QabasPdfName;
const date=Date.parse('2026-12-01T21:30:00Z');

test('keeps the issue date for anonymous documents and uses the student filename format',()=>{
  const metadata={type:'تقرير تشخيصي',subject:'العلوم',grade:'الصف الرابع',scope:'دورة الماء',dated:true,date};
  const name=student=>filename(context.QabasDocument.options(metadata,student));
  assert.equal(name({name:'متعلّم',section:'رابع 1'}),'متعلّم - رابع-١.pdf');
  assert.equal(name({name:'',section:''}),'تقرير تشخيصي - العلوم - الصف الرابع - دورة الماء - ٢٠٢٦-١٢-٠٢.pdf');
});

test('uses the same learner prefix across worksheets, reports and games',()=>{
  const student={name:' محمد\u00a0  أحمد  علي ',section:'الصف الرابع الابتدائي / شعبة ۱'};
  assert.equal(filename({student,type:'اختبار ورقي',subject:'رياضيات',grade:'الصف الرابع',scope:'الكسور العشرية'}),
    'محمد أحمد علي - رابع-١.pdf');
  for(const type of ['تقرير تشخيصي','تقرير اختبار إلكتروني','تقرير تدريبي','تقرير سباق المعرفة',
    'تقرير مغامرة كنوز الأعداد','رحلة التقدم التعليمي','تقرير إتقان المهارات','تقارير رحلة التقدم الكاملة']) {
    assert.equal(filename({student,type,date}),'محمد أحمد علي - رابع-١.pdf');
  }
  assert.equal(normalize({section:'الثاني الإعدادي - 2'}).section,'ثامن/٢');
  assert.equal(normalize({section:'رابع۲'}).section,'رابع/٢');
});

test('handles incomplete, anonymous and general documents without repeating components',()=>{
  const details={type:'اختبار ورقي',subject:'الرياضيات',grade:'الصف الرابع',scope:'رياضيات'};
  assert.equal(filename({...details,student:{name:'رحّال'}}),'رحّال.pdf');
  assert.equal(filename({...details,student:{section:'رابع/2'}}),'رابع-٢.pdf');
  assert.equal(filename(details),'اختبار ورقي - الرياضيات - الصف الرابع.pdf');
  assert.equal(filename({...details,scope:'رابع'}),'اختبار ورقي - الرياضيات - الصف الرابع.pdf');
  assert.equal(filename({...details,scope:'الرياضيات | الصف الرابع الابتدائي | الكسور العشرية',student:{section:'شعبة ٢'}}),
    'اختبار ورقي - الرياضيات - الصف الرابع - الكسور العشرية.pdf');
  assert.equal(filename({...details,student:{section:'٢'}}),'اختبار ورقي - الرياضيات - الصف الرابع.pdf');
  assert.equal(filename({...details,student:{section:'شعبة هـ'}}),'اختبار ورقي - الرياضيات - الصف الرابع.pdf');
  assert.equal(filename({type:'قَبَس للتعلّم'}),'مستند تعليمي.pdf');
  assert.equal(filename({type:'نموذج إجابة',subject:'علوم',grade:'الصف الثامن',dated:true,date}),
    'نموذج إجابة - علوم - الصف الثامن.pdf');
});

test('uses the selected family identity and opens general teacher documents without a student',()=>{
  const learner={name:'اسم الطالب',section:'رابع/١'};
  const parent={name:'اسم الابن',section:'ثامن/٢'};
  const store=value=>({getItem:()=>JSON.stringify(value)});
  context.QabasRoles={role:'teacher',storage:store({name:'طالب في سجل المعلم'}),
    familyStores:{learner:store(learner),parent:store(parent)}};
  try {
    assert.equal(context.QabasPdfName.documentStudent().name,'');
    assert.deepEqual({...context.QabasPdfName.profile('learner')},learner);
    assert.deepEqual({...context.QabasPdfName.profile('parent')},parent);
  } finally {delete context.QabasRoles;}
});

test('cleans path separators, control characters and repeated extensions, keeping TIMSS 2027 intact',()=>{
  assert.equal(filename({type:'  تقرير:  TIMSS ۲۰۲۷.pdf.PDF  ',scope:'  فرضية / تجربة | 9?\u2069  ',date}),
    'تقرير TIMSS 2027 - فرضية تجربة - ٩ - ٢٠٢٦-١٢-٠٢.pdf');
  assert.equal(filename({type:'بلاغ قَبَس',scope:'QB-2AF5B6C1DEAD07B3'}),'بلاغ قَبَس - QB-2AF5B6C1DEAD07B3.pdf');
  const bounded=filename({type:'تقرير',student:{name:'ع'.repeat(60),section:'رابع ١'},scope:'ب'.repeat(300),dated:true,date});
  assert.ok(Buffer.byteLength(bounded)<=240);
  assert.ok(bounded.endsWith(' - رابع-١.pdf'));
  const longIdentity=filename({type:'تقرير تشخيصي',student:{name:'𝒜'.repeat(60),section:'ثامن ٣'},scope:'ب'.repeat(400),date});
  assert.ok(Buffer.byteLength(longIdentity)<=240);
  assert.match(longIdentity,/ثامن-٣\.pdf$/u);
});

test('restores the original title after print or cancellation',()=>{
  const browser=new EventTarget();
  browser.document={title:'قَبَس للتعلّم'};
  browser.matchMedia=()=>new EventTarget();
  title(browser,'تقرير تدريبي.pdf');
  title(browser,'اسم آخر.pdf');
  assert.equal(browser.document.title,'تقرير تدريبي');
  browser.dispatchEvent(new Event('afterprint'));
  assert.equal(browser.document.title,'قَبَس للتعلّم');
});

test('finds an established game record saved before section normalization',()=>{
  const base='pearls-v1:',version=':run-v14-audit1';
  const previous=base+'["رحّال","الرابع / 1"]';
  const saved=new Map([[previous+version,'{}']]);
  context.localStorage={length:saved.size,key:i=>[...saved.keys()][i],getItem:key=>saved.get(key)??null};
  assert.equal(gameKey(base,['رحّال','رابع ١'],version),previous);
  assert.equal(gameKey(base,['مسافر','رابع ١'],version),base+'["مسافر","رابع ١"]');
});

test('rejects invalid stored identity and builds empty, route-aware fields',()=>{
  for(const value of ['٣٤٢','Q23','01234','12 62','رابع/٠','ثامن/٢٨٣','ثامن/أ']){
    assert.equal(normalize({name:'٣٤٢',section:value}).name,'');
    assert.equal(normalize({section:value}).section,'');
  }
  assert.equal(filename({student:{name:'محمد أحمد علي',section:'رابع/2'}}),'محمد أحمد علي - رابع-٢.pdf');
  assert.equal(filename({student:{name:'CON'}}),'CON_.pdf');
  const nameField=context.QabasPdfName.studentField('name');
  const sectionField=context.QabasPdfName.studentField('section',{grade:'timss8science'});
  assert.match(nameField,/placeholder="محمد أحمد علي"/);
  assert.match(sectionField,/placeholder="ثامن\/٢"/);
  assert.doesNotMatch(nameField+sectionField,/\s(?:value|checked)=|\srequired[ >]/);
});
