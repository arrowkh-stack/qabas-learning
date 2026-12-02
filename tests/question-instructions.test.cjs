const test=require('node:test');
const assert=require('node:assert/strict');
const {resolve,response,cleanPrompt,gameInstruction}=require('../qabas-question-instructions.js');

test('leaves clear single questions and authored actions in place',()=>{
  assert.equal(resolve({prompt:'ما ناتج ٤ + ٣؟',options:['٦','٧']}),'');
  assert.equal(resolve({prompt:'فسّر لماذا يطفو الجسم.'}),'');
  assert.equal(resolve({prompt:'اذكر السبب.'}),'');
  assert.equal(resolve({prompt:'وضّح خطوات الحل.'}),'');
});
test('uses response metadata without changing answers',()=>{
  for(const [kind,text] of Object.entries(response)){
    const q=Object.freeze({responseKind:kind,prompt:'المعطيات',answer:'قيمة محفوظة'});
    assert.equal(resolve(q),text);
    assert.equal(q.answer,'قيمة محفوظة');
  }
  assert.equal(resolve({prompt:'أيّ العبارات الآتية صحيحة؟',selection:['أ','ب']}),response.multiple);
  assert.equal(resolve({prompt:'اختر جميع العبارات الصحيحة.',selection:['أ','ب']}),'');
  assert.equal(resolve({prompt:'يذوب الملح في الماء.',options:['صح','خطأ']}),response.truth);
});
test('gives purpose to essential media and keeps decorative images silent',()=>{
  const parts=[{},{}];
  assert.equal(resolve({prompt:'يبين الجدول الأسعار.'},{parts,visualKind:'table'}),'استخدم الجدول للإجابة عمّا يأتي.');
  assert.equal(resolve({prompt:'يبين الرسم البياني النتائج.'},{parts,visualKind:'chart'}),'استخدم الرسم البياني للإجابة عمّا يأتي.');
  assert.equal(resolve({prompt:'معطيات التمرين'},{parts,visualKind:'image',visualRequired:true}),'انظر إلى الصورة، ثم أجب عمّا يأتي.');
  assert.equal(resolve({prompt:'معطيات التمرين'},{parts,visualKind:'image'}),'أجب عمّا يأتي.');
  assert.equal(resolve({prompt:'ما قيمة ن على خط الأعداد؟'},{visualKind:'axis'}),'');
  assert.equal(resolve({prompt:'النقاط المبيّنة على خط الأعداد.'},{parts,visualKind:'axis'}),'استخدم خط الأعداد للإجابة عمّا يأتي.');
});
test('keeps mandatory source wording, removes obsolete boilerplate and abstains on untranscribed scans',()=>{
  assert.equal(cleanPrompt('أجب عن جميع المطالب. طول الطريق ١٢ مترًا.'),'طول الطريق ١٢ مترًا.');
  assert.equal(resolve({prompt:'المعطيات',instruction:{text:'استخدم المسطرة فقط.',required:true,mode:'paper'}},{mode:'paper'}),'استخدم المسطرة فقط.');
  assert.equal(resolve({prompt:'استخدم المسطرة فقط.',instruction:'استخدم المسطرة فقط.'}),'');
  assert.equal(resolve({prompt:'نص غير مفرغ',options:['أ','ب']},{sourceImage:true}),'');
});
test('serves the standalone game through the shared rules',()=>{
  assert.equal(gameInstruction({t:'ما العدد الأول؟',opts:['١','٢']}),'');
  assert.equal(gameInstruction({t:'الجدول يبين المسافات.',opts:['٢'],v:{kind:'table'},visualRequired:true}),
    'استخدم الجدول للإجابة عن السؤال.');
});
