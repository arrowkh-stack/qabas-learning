/* Presentation rules. Published prompts, rubrics and answer data stay in the bank. */
((root)=>{
  const response=Object.freeze({
    single:'اختر الإجابة الصحيحة.', multiple:'اختر جميع الإجابات الصحيحة.', short:'اكتب إجابتك.',
    blank:'أكمل الفراغ.', blanks:'أكمل الفراغات.', truth:'حدّد ما إذا كانت العبارة صحيحة أم خاطئة.',
    match:'صِل بين العناصر المناسبة.', order:'رتّب العناصر وفق المطلوب.', classify:'صنّف العناصر وفق المطلوب.',
    compare:'قارن بين العناصر الآتية.', symbol:'ضع رمز المقارنة المناسب في الدائرة.', explain:'فسّر إجابتك.',
    reason:'اذكر السبب.', steps:'وضّح خطوات الحل.', fillTable:'أكمل الجدول.',
    draw:'ارسم وفق المطلوب.', locate:'حدّد العنصر المطلوب.'
  });
  const visual=Object.freeze({
    table:['استخدم الجدول','الجدول'], chart:['استخدم الرسم البياني','الرسم البياني|التمثيل (?:بالأعمدة|بالخطوط|بالنقاط|بالصور)'],
    image:['انظر إلى الصورة، ثم أجب','الصورة'], shape:['استخدم الشكل','الشكل|المضلع|المجسم'],
    text:['اقرأ النص، ثم أجب','النص|القصة'], experiment:['اقرأ وصف التجربة، ثم أجب','التجربة'],
    diagram:['استخدم المخطط','المخطط'], map:['استخدم الخريطة','الخريطة'], axis:['استخدم خط الأعداد','خط الأعداد']
  });
  const general='أجب عمّا يأتي.';
  const generic=/^(?:أج(?:ب|يب)\s+عن\s+جميع\s+(?:المطالب|الأجزاء|الأقسام)|نف[ّ]?ذ\s+جميع\s+المطالب|استجب\s+للمطلوب|تأم[ّ]?ل\s+المعطيات[،,]?\s+ثم\s+أجب|[أا]كتب\s+إجابتي\s+وفق\s+المطلوب\s+في\s+السؤال)\s*(?:[.:：،؛]|$)/u;
  const starts=/^(?:اختر|أختار|اكتب|أكتب|أكمل|حد[ّ]?د|صل|صِل|رت[ّ]?ب|صن[ّ]?ف|قارن|فس[ّ]?ر|عل[ّ]?ل|اشرح|اذكر|استعمل|استخدم|انظر|اقرأ|ارسم|بي[ّ]?ن|وض[ّ]?ح|أوجد|احسب|ضع|طابق|أجب|أجيب|أضف|مث[ّ]?ل|احكم|احصر)(?=\s|$)/u;
  const multiCue=/(?:جميع\s+(?:الإجابات|الخيارات|العبارات)|حد[ّ]?د\s+كل|اختر\s+(?:كل|جميع)|اختر\s+(?:إجابتين|عبارتين|خيارين)|أكثر من إجابة)/u;
  const plain=value=>String(value ?? '').replace(/<\/?[a-z][^>]*>/gi,'').replace(/[\u061c\u200e\u200f\u2066-\u2069]/g,'').trim();
  const cleanPrompt=value=>String(value ?? '').replace(generic,'').trimStart();

  function responseKind(q) {
    if (Object.hasOwn(response,q.responseKind)) return q.responseKind;
    if (q.comparison) return 'symbol';
    if (q.drawing) return 'draw';
    if (q.type==='match' || q.answerRule?.[0]==='match') return 'match';
    if (q.multiple || q.selection) return 'multiple';
    if (q.options?.length===2 && q.options.every(option=>/^(?:صح|خطأ|صواب|صحيحة|خاطئة)$/u.test(plain(option)))) return 'truth';
    if (q.options?.length) return 'single';
    return q.number!==undefined || q.answerRule || q.type==='written' || q.type==='short-answer'?'short':'';
  }

  function resolve(q,{prompt=q.prompt,parts=[],mode='screen',visualKind='',visualRequired=q.visualRequired,sourceImage=false}={}) {
    if (sourceImage) return '';
    const original=typeof q.instruction==='string'?{text:q.instruction,required:true}:q.instruction;
    if (original?.required && (!original.mode || original.mode===mode || (original.mode==='paper' && mode==='key'))) {
      const text=plain(original.text);
      if (text && !generic.test(text)) return !plain(prompt).includes(text)?text:'';
    }
    const text=plain(cleanPrompt(prompt));
    const kind=responseKind(q);
    if (kind==='multiple') return multiCue.test(text)?'':response.multiple;
    if (kind==='symbol') return /رمز المقارنة.*الدائرة/u.test(text)?'':response.symbol;
    if (starts.test(text)) return '';
    const spec=Object.hasOwn(visual,visualKind)?visual[visualKind]:null;
    const referencesVisual=spec && new RegExp(spec[1],'u').test(text);
    if (spec && (visualRequired===true || (visualRequired!==false && referencesVisual))) {
      if (referencesVisual && /[؟?]$/.test(text) && parts.length<=1) return '';
      const clause=parts.length>1?'عمّا يأتي.':'عن السؤال.';
      return spec[0]+(spec[0].endsWith('أجب')?' ':' للإجابة ')+clause;
    }
    if (parts.length>1) return text===general?'':general;
    if (/[؟?]$/.test(text) || (!q.responseKind && /(?:□|▢|☐|_{3,})/.test(text))) return '';
    return response[kind] || '';
  }

  function gameInstruction(q) {
    const kind=q.v?.kind==='qabas'?(/<table\b/.test(q.v.html)?'table':/<svg\b/.test(q.v.html)?'chart':''):q.v?.kind;
    const visualKind={table:'table',chart:'chart',bars:'chart',line:'chart',pie:'chart'}[kind] || '';
    return resolve({prompt:q.t,options:q.opts,type:q.opts?'choice':'short-answer',instruction:q.instruction,visualRequired:q.visualRequired},
      {mode:'game',visualKind});
  }

  function showGame(promptNode,q) {
    const sibling=promptNode.nextElementSibling;
    const existing=sibling?.classList.contains('qabas-question-instruction')?sibling:null;
    const text=gameInstruction(q);
    if (!text) { existing?.remove(); return; }
    const paragraph=existing || promptNode.ownerDocument.createElement('p');
    paragraph.className='qabas-question-instruction';
    paragraph.textContent=text;
    if (!existing) promptNode.after(paragraph);
  }

  const api=Object.freeze({response,visual,general,cleanPrompt,resolve,gameInstruction,showGame});
  if (typeof module!=='undefined' && module.exports) module.exports=api;
  root.QabasQuestionInstructions=api;
})(globalThis);
