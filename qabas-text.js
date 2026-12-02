const QabasStudyName = (() => {
  const name='TIMSS 2027';
  const pattern=/\u2066?(\bTIMSS[\s\p{Bidi_Control}]+[2٢۲][0٠۰][2٢۲][7٧۷](?![0-9٠-٩۰-۹]))\u2069?/giu;
  const nonbreaking=name.replace(' ','\u00a0');
  const nodeAttributes='data-qabas-study-name lang="en" dir="ltr" style="white-space:nowrap"';
  const markup=(className='')=>'<bdi '+nodeAttributes+(className?' class="'+className+'"':'')+'>'+name+'</bdi>';
  function parts(value) {
    return String(value ?? '').split(pattern);
  }
  function transform(value,format=part=>part,replacement=name) {
    return parts(value).map((part,index)=>index%2?replacement:format(part)).join('');
  }
  function clip(value,limit,suffix='…') {
    const segments=parts(value);
    const normalized=segments.map((part,index)=>index%2?name:part).join('');
    if (normalized.length<=limit) return normalized;
    let result='';
    for (const [index,part] of segments.entries()) {
      const remaining=limit-result.length;
      if (index%2) {
        if (name.length>remaining) break;
        result+=name;
      } else {
        result+=part.slice(0,remaining);
        if (part.length>remaining) break;
      }
    }
    return result.trimEnd()+suffix;
  }
  return Object.freeze({name,markup,parts,transform,clip,
    plain:value=>transform(value),
    html:(value,escape)=>transform(value,escape,markup()),
    nonbreaking:value=>transform(value,undefined,nonbreaking),
    isolated:value=>transform(value,undefined,'\u2066'+nonbreaking+'\u2069')});
})();

const qabasArabicDigits = '٠١٢٣٤٥٦٧٨٩';
const QabasNumericAnswer = (() => {
  // Normalize grading input without changing the text rendered to the student.
  function normalize(value) {
    return String(value ?? '').replace(/\p{Bidi_Control}/gu,'').trim()
      .replace(/[٠-٩۰-۹]/g,digit=>String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)%10))
      .replace(/٫/g,'.').replace(/−/g,'-');
  }
  function decimal(value) {
    if ((typeof value!=='string'&&typeof value!=='number')||String(value).length>150) return null;
    const input=normalize(value);
    const match=/^([+-]?)(\d*|\d{1,3}([,،٬ \u00a0\u202f\u2009])\d{3}(?:\3\d{3})*)(?:\.(\d+))?$/.exec(input);
    if (!match || (!match[2]&&!match[4])) return null;
    const [,sign,integer,separator,fraction='']=match;
    const whole=(separator?integer.split(separator).join(''):integer).replace(/^0+/,'')||'0';
    const places=fraction.replace(/0+$/,'');
    const negative=sign==='-'&&(whole!=='0'||places)?'-':'';
    return negative+whole+(places?'.'+places:'');
  }
  function gradeGame(question,value) {
    // The selected option carries the original bank value, regardless of its position or direction.
    if (question.opts) return value===question.a;
    const actual=decimal(value), expected=decimal(question.a);
    return actual===null||expected===null?null:actual===expected;
  }
  return Object.freeze({normalize,decimal,gradeGame});
})();

const qabasIntegerFormat = new Intl.NumberFormat('ar-BH', {
  numberingSystem:'arab', useGrouping:false, maximumFractionDigits:0,
});

function qabasUngroupText(value) {
  return String(value)
    // Spaced enumeration (٣، ١٢٣) and mixed numbers (٢ ١٢٣/١٢٤) are separate values.
    .replace(/(?<![0-9٠-٩۰-۹.٫])[0-9٠-٩۰-۹]{1,3}(?:[٬،, \u00a0\u202f\u2009][0-9٠-٩۰-۹]{3})+(?![0-9٠-٩۰-۹]|[٬،, \u00a0\u202f\u2009][0-9٠-٩۰-۹]|[ \u00a0\u202f\u2009]*[\/⁄])/g,
      number=>number.replace(/[٬،, \u00a0\u202f\u2009]/g,''))
    .replace(/(?<=[0-9٠-٩۰-۹])٬(?=[0-9٠-٩۰-۹])/g,'')
    .replace(/(?<![0-9٠-٩۰-۹.٫])[0-9٠-٩۰-۹]{1,3}(?:[،,][0-9٠-٩۰-۹]{3})+(?![0-9٠-٩۰-۹])/g,
      number=>number.replace(/[،,]/g,''));
}

function qabasNumberText(value) {
  if (typeof value==='bigint' || Number.isInteger(value)) return qabasIntegerFormat.format(value).replace(/\u061c/g,'');
  return QabasStudyName.transform(String(value),part=>qabasUngroupText(part)
    .replace(/[0-9۰-۹]/g,digit=>qabasArabicDigits['0123456789۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)%10])
    .replace(/(?<=[٠-٩])\.(?=[٠-٩])/g,'٫'));
}

function qabasPublishedText(value) {
  return qabasNumberText(value)
    // Official English product and study names are preserved as names.
    .replace(/\bTIMSS([ \t\u00a0]+)([٠-٩]{4})(?![٠-٩])/g,(_match,space,edition)=>
      'TIMSS'+space+edition.replace(/[٠-٩]/g,digit=>String(qabasArabicDigits.indexOf(digit))))
    .replace(/\bMicrosoft([ \t\u00a0]+)٣٦٥(?![٠-٩])/g,(_match,space)=>'Microsoft'+space+'365');
}

const qabasTextAttributes=['alt','aria-label','title','placeholder'];
const qabasLiteralContent='script,style,template,code,kbd,samp';

function qabasLocalizeNumbers(node) {
  if (node.nodeType===Node.TEXT_NODE) {
    const parent=node.parentElement;
    if (!parent || parent.closest(qabasLiteralContent)) return;
    const formatted=qabasPublishedText(node.data);
    const parts=QabasStudyName.parts(formatted);
    if (parts.length>1 && !parent.closest('[data-qabas-study-name]')) {
      if (parent.namespaceURI!=='http://www.w3.org/1999/xhtml' || parent.closest('option,textarea')) {
        const isolated=QabasStudyName.isolated(formatted);
        if (isolated!==node.data) node.data=isolated;
        return;
      }
      const fragment=document.createDocumentFragment();
      parts.forEach((part,index)=>{
        if (index%2) {
          const bdi=document.createElement('bdi');
          bdi.dataset.qabasStudyName='';
          bdi.lang='en';
          bdi.dir='ltr';
          bdi.style.whiteSpace='nowrap';
          bdi.textContent=QabasStudyName.name;
          fragment.append(bdi);
        } else if (part) fragment.append(part);
      });
      node.replaceWith(fragment);
    } else if (formatted!==node.data) node.data=formatted;
    return;
  }
  if (node.nodeType!==Node.ELEMENT_NODE || node.closest(qabasLiteralContent)) return;
  for (const attribute of qabasTextAttributes) {
    const value=node.getAttribute(attribute);
    if (value===null) continue;
    const formatted=qabasPublishedText(value);
    if (formatted!==value) node.setAttribute(attribute,formatted);
  }
  for (const child of [...node.childNodes]) qabasLocalizeNumbers(child);
}

function qabasObserveNumbers() {
  qabasLocalizeNumbers(document.body);
  const title=qabasPublishedText(document.title);
  if (title!==document.title) document.title=title;
  new MutationObserver(records=>{
    for (const record of records) {
      if (record.type==='characterData' || record.type==='attributes') qabasLocalizeNumbers(record.target);
      else for (const node of record.addedNodes) qabasLocalizeNumbers(node);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:qabasTextAttributes});
}
