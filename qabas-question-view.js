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

  const answerSlots=/[□▢☐]|_{3,}/gu;
  const slotWidths=[1.52,1.86,2.42,2.98,3.54,4.10,4.66,5.22];
  const slotBase=0xe100;
  const slotNumber=n=>Math.max(1,Math.min(slotWidths.length,Number(n)||2));
  const slotMarker=n=>String.fromCharCode(slotBase+slotNumber(n)-1);
  const markerWidth=glyph=>slotWidths[glyph.charCodeAt(0)-slotBase]||0;
  const mathMarks=/[+−×÷=<>≤≥*/⁄-]|&(?:lt|gt);/u;
  const leadingInstruction=/(?:[.؟?:：؛]|\n)\s*$/u;

  const isolateMath=(text,direction)=> (direction==='rtl'?'\u2067':'\u2066')+text+'\u2069';
  const placeValueTerms=value=>{
    const whole=latin(value);
    if(!/^\d+$/u.test(whole))return [];
    return [...whole].flatMap((digit,index)=>digit==='0'?[]:[digits(digit+'0'.repeat(whole.length-index-1))]);
  };
  const horizontalTokens=/<\/?[a-z][^>]*>|&(?:lt|gt);|[()+−×÷=<>≤≥*/-]/giu;
  const numberOnly=/^[\d٠-٩۰-۹□▢☐_\s.,،٫٬⁄/%٪()+−×÷=<>≤≥*⁰¹²³⁴⁵⁶⁷⁸⁹-]+$/u;

  // Isolate each operand so its digits keep their order in the reading direction.
  function horizontalMath(source,direction) {
    const tokens=[];
    let depth=0,start=0;
    for(const match of source.matchAll(horizontalTokens)) {
      const value=match[0],index=match.index;
      if(value==='(') {depth++;continue;}
      if(value===')') {if(--depth<0) return '';continue;}
      if(depth || /^<\/?[a-z]/iu.test(value)) continue;
      if(value==='/'&&!/\s\/\s/u.test(source.slice(index-1,index+2))) continue;
      const term=source.slice(start,index).trim();
      if(!term) continue; // A leading sign belongs to its operand.
      tokens.push(term,value==='<'?'&lt;':value==='>'?'&gt;':value);
      start=index+value.length;
    }
    const last=source.slice(start).trim();
    if(depth||!tokens.length||!last) return '';
    tokens.push(last);
    const expression=tokens.map((token,index)=>{
      if(index%2) return direction==='rtl'?'\u200f '+token+' \u200f':'\u200e '+token+' \u200e';
      if(token.startsWith('(')&&token.endsWith(')')) {
        const group=horizontalMath(token.slice(1,-1),direction);
        if(group) return isolateMath('('+group+')',direction);
      }
      return isolateMath(token,'ltr');
    }).join('');
    return isolateMath(expression,direction);
  }

  function expressionOrder(value,requested) {
    const wrapped=/^[\u2066-\u2068][\s\S]*\u2069$/u.test(value);
    const inner=wrapped?value.slice(1,-1):value;
    const override=/^([\u202a\u202b\u202d\u202e])([\s\S]*)\u202c$/u.exec(inner);
    const original=override?override[2]:inner;
    const explicit=requested==='ltr'||requested==='rtl'?requested:'';
    const authoredDirection=/[\u202a-\u202e]/u.test(original) || /^<[^>]+\sdir=["'](?:rtl|ltr)["']/iu.test(original);
    const groupedRtl=value.startsWith('\u2067') && /[\u2066-\u2068]/u.test(inner);
    if (!explicit && (authoredDirection || groupedRtl)) return value;
    const logical=original.replace(/\p{Bidi_Control}/gu,'');
    const text=logical.replace(/<\/?[a-z][^>]*>/giu,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    if(!explicit && !numberOnly.test(text)) return value;
    const direction=explicit || (override && /[\u202a\u202d]/u.test(override[1])?'ltr':'rtl');
    return horizontalMath(logical,direction) || value;
  }

  // The addition string is authored in descending place order. Keep that order in Arabic text.
  const expandedCandidate=/[0-9٠-٩۰-۹□▢☐_]+(?:\s*\+\s*[0-9٠-٩۰-۹□▢☐_]+)+(?:\s*=\s*[0-9٠-٩۰-۹□▢☐_]+)?/gu;
  const expandedRun=value=>horizontalMath(digits(value),'ltr')||isolateMath(digits(value),'ltr');
  function expandedNumberText(value,{equation=false}={}) {
    const terms=placeValueTerms(value);
    const total=latin(value);
    const text=terms.join(' + ')||(/^0+$/u.test(total)?'٠':'');
    return text?expandedRun(equation?text+' = '+total:text):'';
  }
  const expandedPlaceValue=value=>'<div class="qview-expanded-card"><bdi class="qview-expanded-math" dir="ltr">'+
    expandedNumberText(value)+'</bdi></div>';

  function embeddedMarkup(value,question={},mode='prompt') {
    const text=String(value??'');
    const expanded=question.mathNotation==='expanded-place-value';
    if (!expanded&&!text.match(answerSlots)) return text;
    const plain=text.replace(/<[^>]*>|\p{Bidi_Control}/gu,'');
    const count=(plain.match(answerSlots)||[]).length;
    const rule=question.answerRule;
    const scalar=['number','decimal','fraction','rational','g8-equivalent','g8-decimal','g8-decimal-value'].includes(rule?.[0]);
    const values=mode==='option'?[]:count===1 && (scalar || question.number!==undefined)
      ?[scalar?rule[1]:question.number]:rule?.[0]==='any-list' && Array.isArray(rule[1])?rule[1]:[];
    const oneCharacter=/(?:رقمًا? (?:واحدًا?|مفقودًا?)|رقم واحد|رمز العملية|علامة العملية|(?:ضع|اختر|اكتب) (?:العملية|عمليتين))/u.test(plain) ||
      ['symbol','operation','operator','compare'].includes(rule?.[0]);
    let index=0;
    function slots(part) {
      return part.replace(answerSlots,(match,offset,chunk)=>{
        const sample=String(values[index++]??'').trim();
        const packed=/[٠-٩۰-۹\d□▢☐]/u.test((chunk[offset-1]||'')+(chunk[offset+match.length]||''));
        const numeric=/^[-−+]?\d+(?:[./٫]\d+)?$/u.test(latin(sample));
        const size=slotNumber(packed||oneCharacter?1:numeric?Array.from(sample).length:2);
        const compact=packed?' qview-slot-packed':'';
        return '<span class="qview-answer-slot'+compact+'" data-answer-width="'+size+'" style="--q-slot-width:'+
          slotWidths[size-1]+'em" role="img" aria-label="خانة إجابة فارغة"></span>';
      });
    }
    function boxes(value) {
      return value.split(/(<[^>]*>)/u).map(part=>{
        if(part.startsWith('<')) return part;
        let previous=0,result='';
        for(const run of part.matchAll(/[\d٠-٩۰-۹□▢☐]{2,}/gu)) {
          if(!run[0].match(answerSlots) || !/[\d٠-٩۰-۹]/u.test(run[0])) continue;
          result+=slots(part.slice(previous,run.index))+'<bdi class="qview-packed-number" dir="ltr">\u202d'+slots(run[0])+'\u202c</bdi>';
          previous=run.index+run[0].length;
        }
        return result+slots(part.slice(previous));
      }).join('');
    }
    function expression(value,standalone,punctuation='') {
      const text=expressionOrder(value,question.mathDirection);
      return '<span class="qview-math-scroll'+(standalone?' qview-math-standalone':'')+'">'+
        '<span class="qview-inline-math">'+boxes(text)+'</span>'+punctuation+'</span>';
    }
    if(expanded)return text.split(/(<[^>]*>)/u).map(part=>part.startsWith('<')?part:
      boxes(part.replace(/\p{Bidi_Control}/gu,'').replace(expandedCandidate,run=>
        '<bdi class="qview-expanded-math" dir="ltr">'+expandedRun(run)+'</bdi>'))).join('');
    let start=0,previous=0,output='';
    const ends=[];
    for(let i=0;i<text.length;i++) {
      const character=text[i];
      if (/[\u2066-\u2068\u202a\u202b\u202d\u202e]/u.test(character)) {
        if(!ends.length) start=i;
        ends.push(character>='\u2066'?'\u2069':'\u202c');
      } else if(character===ends.at(-1)) {
        ends.pop();
        if(ends.length) continue;
        const token=text.slice(start,i+1);
        if (!token.match(answerSlots) || !mathMarks.test(token)) continue;
        const before=text.slice(previous,start);
        const standalone=mode==='prompt'&&leadingInstruction.test(before);
        const trailing=standalone&&/^[.،؛؟!?]/u.test(text.slice(i+1))?text[i+1]:'';
        output+=boxes(before)+expression(token,standalone,trailing);
        previous=i+1+trailing.length;
      }
    }
    if (previous) return output+boxes(text.slice(previous));
    // Some source transcriptions use ordinary spaces instead of directional isolates.
    const candidate=/(?:[+−-]?[0-9٠-٩۰-۹□▢☐_]+(?:[٫.,][0-9٠-٩۰-۹]+)?\s*)(?:(?:[+−×÷=<>≤≥*/⁄-]|&(?:lt|gt);)\s*[+−-]?[0-9٠-٩۰-۹□▢☐_]+(?:[٫.,][0-9٠-٩۰-۹]+)?\s*)+/gu;
    return text.split(/(<[^>]*>)/u).map(part=>{
      if(part.startsWith('<')) return part;
      let start=0,result='';
      for(const match of part.matchAll(candidate)) {
        const value=match[0];
        if(!value.match(answerSlots)) continue;
        const before=part.slice(start,match.index);
        result+=boxes(before)+expression(digits(value.trimEnd()),mode==='prompt'&&leadingInstruction.test(before))+value.slice(value.trimEnd().length);
        start=match.index+value.length;
      }
      return result+boxes(part.slice(start));
    }).join('');
  }

  const embeddedText=(value,question,mode)=>embeddedMarkup(escape(value),question,mode);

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
      (disabled?' disabled':'')+'>'+(globalThis.QabasIcons?.action('check')||'')+confirmAnswerLabel+'</button>';
  }

  globalThis.QabasQuestionView=Object.freeze({label,number,prompt,rawSource,embeddedMarkup,embeddedText,
    placeValueTerms,expandedNumberText,expandedPlaceValue,slotMarker,markerWidth,answerStyle,paperSpace,textRows,image,confirmAnswerLabel,confirmAnswerButton,
    get comparisonInstruction(){return globalThis.QabasQuestionInstructions.response.symbol;},
    comparisonPart,comparison,comparisonGlyph});
})();
