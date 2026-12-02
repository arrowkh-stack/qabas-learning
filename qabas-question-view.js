/* Question number, prompt and response presentation shared by platform and games. */
(() => {
  const digits=value=>String(value).replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]);
  const latin=value=>String(value).replace(/[٠-٩۰-۹]/g,n=>String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(n)%10));
  const escape=value=>String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const label=n=>'السؤال '+digits(n);

  function number(n,total) {
    const quantity=total==null?'':'<span class="qview-total"><span> من </span><bdi dir="ltr">'+escape(digits(total))+'</bdi></span>';
    return '<span class="qview-number" dir="rtl"><span>السؤال </span><bdi class="qview-number-value" dir="ltr">'+escape(digits(n))+'</bdi>'+quantity+'</span>';
  }

  function prompt(text,question={}) {
    const value=String(text ?? '');
    const prefix=/^[\s\u061c\u200e\u200f]*(?:السؤال|سؤال)\s*([0-9٠-٩۰-۹]{1,3})\s*(?:[:：.)\u060C\-\u2013]\s*|\n+)(?=\S)/u;
    if (prefix.test(value)) return value.replace(prefix,'');
    const reference=question.sourceQuestionNumber ?? question.number ?? question.originalItemId;
    const numbered=/^[\s\u061c\u200e\u200f]*(?:\(([0-9٠-٩۰-۹]{1,3})\)|([0-9٠-٩۰-۹]{1,3})[).:-])\s+(?=[\u0621-\u064a])/u.exec(value);
    return numbered && reference!=null && latin(numbered[1]||numbered[2])===latin(reference)
      ? value.slice(numbered[0].length) : value;
  }

  function rawSource(q) {
    return !!(q.sourceQuestionImage && !q.answerRule && !q.options && !q.selection);
  }

  function answerStyle(q,part=null) {
    const entry=part || q;
    if (entry.options || entry.selection || entry.type==='match' || entry.answerRule?.[0]==='match') return 'none';
    if (!part && rawSource(q)) return 'embedded';
    const text=String(entry.prompt || '')+' '+String(entry.response || '');
    if (entry.embeddedAnswerSpace || /□|▢|☐|_{3,}|\.{3,}|…{2,}|\(\s{2,}\)/u.test(text)) return 'embedded';
    const rules=entry.answerRule;
    if (/خطوات (?:الحل|حل[ّ]?ك)|اكتب (?:العملية|العمليات)|أظهر حل|بي[ّ]?ن (?:الحل|طريقة الحل)|وض[ّ]?ح طريقة الحل/u.test(text)) return 'steps';
    if (entry.criterion!=null || /فس[ّ]?ر|عل[ّ]?ل|بر[ّ]?ر|استدل|اشرح|اذكر السبب|كيف عرفت|بم تفس[ّ]?ر|ما سبب|لماذا|(?:ادعم|وض[ّ]?ح) إجابتك/u.test(text)) return 'reasoning';
    if ((part && entry.number!==undefined) || ['numeric','short-answer'].includes(entry.type) || rules || /(?:^|\s)(?:كم|احسب|أوجد|ما قيمة|ما ناتج)(?:\s|$)/u.test(text)) return 'short';
    return 'written';
  }

  function paperSpace(q,part=null) {
    const style=answerStyle(q,part);
    const count={short:1,steps:3,reasoning:4,written:3}[style] || 0;
    return count?'<div class="qview-response-lines qview-response-'+style+'" data-answer-lines="'+count+'" aria-hidden="true">'+
      '<span></span>'.repeat(count)+'</div>':'';
  }

  function textRows(q,part=null) {
    const style=answerStyle(q,part);
    return style==='reasoning'?4:style==='short'?1:3;
  }

  function image(src,alt) {
    const filename=src.split('/').at(-1);
    const marks=globalThis.qabasQuestionDisplayMarks?.[filename];
    const layers=marks?marks.map(mark=>'<span aria-hidden="true" class="qview-image-mask" style="left:'+mark[0]+
      '%;top:'+mark[1]+'%;width:'+mark[2]+'%;height:'+mark[3]+'%;background:#'+(mark[4] || 'fff')+'"></span>').join(''):'';
    return '<span class="qview-source-frame"><img src="'+escape(src)+'" alt="'+escape(alt)+'">'+layers+'</span>';
  }

  const comparisonSymbols=['>','<','='];
  const comparisonNames={'>':'أكبر من','<':'أصغر من','=':'يساوي'};

  function comparisonPart(left,right,sign,feedback,options={}) {
    const values=options.values || Object.fromEntries(comparisonSymbols.map(symbol=>[symbol,symbol]));
    const comparison={left,right,values,caption:options.prompt || ''};
    return {prompt:options.prompt || left+' … '+right,options:comparisonSymbols.map(symbol=>values[symbol]),
      key:values[sign],feedback,comparison};
  }

  function comparisonGlyph(comparison,value) {
    const symbol=comparisonSymbols.find(sign=>comparison.values[sign]===value);
    return symbol || '';
  }

  function comparison(comparison,{id='',onInput='',answer='',status=''}={}) {
    const {left,right,values}=comparison;
    const glyph=comparisonGlyph(comparison,answer);
    const name='رمز المقارنة بين '+left+' و'+right+'، من اليسار إلى اليمين';
    const state=['correct','wrong','unverified','empty'].includes(status)?' qabas-comparison-'+status:'';
    const slot=id?'<select id="'+escape(id)+'" class="qabas-comparison-slot qabas-comparison-input" data-comparison-input dir="ltr" aria-label="'+
      escape(name)+'" onchange="'+escape(onInput)+'"><option value="" aria-label="اختر رمز المقارنة"></option>'+
      comparisonSymbols.map(sign=>'<option value="'+escape(values[sign])+'" aria-label="'+comparisonNames[sign]+'">'+escape(sign)+'</option>').join('')+'</select>':
      '<span class="qabas-comparison-slot'+state+'" role="img" aria-label="'+(comparisonNames[glyph] || 'دائرة فارغة لرمز المقارنة')+'">'+escape(glyph)+'</span>';
    return '<span class="qabas-comparison-scroll"><span class="qabas-comparison" dir="ltr"><bdi class="qabas-comparison-left" dir="auto">'+escape(left)+
      '</bdi>'+slot+'<bdi class="qabas-comparison-right" dir="auto">'+escape(right)+'</bdi></span></span>';
  }

  const confirmAnswerLabel='تأكيد الإجابة';
  function confirmAnswerButton({id='',onClick='',disabled=false,submit=false}={}) {
    return '<button class="qabas-confirm-answer" type="'+(submit?'submit':'button')+'"'+
      (id?' id="'+escape(id)+'"':'')+(onClick?' onclick="'+escape(onClick)+'"':'')+
      (disabled?' disabled':'')+'>'+confirmAnswerLabel+'</button>';
  }

  globalThis.QabasQuestionView=Object.freeze({label,number,prompt,rawSource,answerStyle,paperSpace,textRows,image,confirmAnswerLabel,confirmAnswerButton,
    get comparisonInstruction(){return globalThis.QabasQuestionInstructions.response.symbol;},
    comparisonPart,comparison,comparisonGlyph});
})();
