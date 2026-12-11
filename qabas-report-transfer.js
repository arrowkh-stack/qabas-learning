/* Machine-readable educational reports. The printable document is independent. */
((root)=>{
  const format='qabas-education-report',schema=1;
  const kinds=['diagnostic','exam','paper','game','lab','practice','classroom'];
  const phases=['خط أساس','تقويم تكويني','بعد التدخل','متابعة'];
  const paths=['timss4math','timss4science','timss8math','timss8science'];
  const maxFile=25*1024*1024,maxAttempts=5000,maxQuestions=500,maxLegacyText=1000000;
  const marker='QABAS_REPORT_V1:';
  const scriptUrl=root.document?.currentScript?.src;
  const clean=(s,max=200)=>typeof s==='string'?s.replace(/\p{Cf}/gu,'').replace(/[\u0000-\u001f\u007f]/gu,' ').trim().slice(0,max):'';
  const number=(n,max=1e6)=>Number.isFinite(n)&&n>=0&&n<=max?n:null;
  const timestamp=n=>Number.isSafeInteger(n)&&n>=Date.UTC(2000,0,1)&&n<=Date.UTC(2100,0,1)?n:null;
  const digits=s=>String(s).replace(/[٠-٩۰-۹]/gu,c=>String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(c)%10));
  const normalized=s=>digits(String(s??'').normalize('NFKC')).replace(/\p{Cf}/gu,'');
  const canonical=s=>normalized(s).slice(0,240).replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu,'')
    .replace(/[أإآٱ]/gu,'ا').replace(/ى/gu,'ي').replace(/[\p{P}\p{S}\s]+/gu,' ').trim();
  const uuid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/iu;
  const idKey=value=>{
    const key=normalized(value).trim().slice(0,100);
    return uuid.test(key)?key.toLowerCase():key;
  };
  const idScope=(value,key)=>['local','external'].includes(value)?value:uuid.test(key)?'local':'';
  const identity=s=>{
    const id=clean(s?.id,100);
    const profile={id,name:clean(s?.name),section:clean(s?.section)};
    if(s?.idScope==='local'||s?.idScope==='external')profile.idScope=s.idScope;
    return profile;
  };
  const grades=['اول','ثاني','ثالث','رابع','خامس','سادس','سابع','ثامن','تاسع','عاشر','حادي عشر','ثاني عشر'];
  const ordinals=['اولي','ثانية','ثالثة','رابعة','خامسة','سادسة','سابعة','ثامنة','تاسعة','عاشرة'];
  function sectionKey(value){
    const input=canonical(value).toLowerCase().replace(/^(?:الصف|صف)\s+/u,'').replace(/([ا-ي])(?=\d)/gu,'$1 ');
    if(!input)return {grade:null,section:'',key:''};
    const compact=/^(\d{1,2})(?:\s*[bب]\s*(\d+)|\s*([a-fا-ي]))$/u.exec(input);
    const spaced=/^(\d{1,2})(?:\s+(.*))?$/u.exec(input);
    const prefix=grades.findIndex(label=>input===label||input==='ال'+label||input.startsWith(label+' ')||input.startsWith('ال'+label+' '));
    const preparatory=/^(?:الثاني|ثاني)\s+(?:الاعدادي|اعدادي)(?:\s+|$)/u.exec(input);
    const grade=compact?Number(compact[1]):spaced?Number(spaced[1]):preparatory?8:prefix>=0?prefix+1:null;
    const remainder=compact?(compact[2]||compact[3]):spaced?(spaced[2]||''):preparatory?input.slice(preparatory[0].length):
      prefix>=0?input.replace(new RegExp('^(?:ال)?'+grades[prefix]+'(?:\\s+|$)','u'),''):input;
    const text=remainder.replace(/(?:^|\s)(?:الابتدائي|ابتدائي|الاعدادي|اعدادي|الشعبة|شعبة)(?=\s|$)/gu,' ').trim();
    const ordinal=ordinals.indexOf(text.replace(/^ال/u,''));
    const letters={a:'ا',b:'ب',c:'ج',d:'د',e:'ه',f:'و'};
    const section=ordinal>=0?String(ordinal+1):/^\d+$/u.test(text)?String(Number(text)):Object.hasOwn(letters,text)?letters[text]:text;
    return {grade,section,key:(grade??'')+'|'+section};
  }
  const b64=bytes=>{
    let binary='';
    for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(binary);
  };
  const bytes=encoded=>Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
  async function digest(value){
    const input=typeof value==='string'?new TextEncoder().encode(value):value;
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',input)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function answer(value){
    const scalar=value=>typeof value==='string'?clean(value,240):
      typeof value==='number'&&Number.isFinite(value)?String(value):'';
    if(Array.isArray(value))return value.slice(0,40).map(item=>Array.isArray(item)?item.slice(0,40).map(scalar):scalar(item));
    return typeof value==='string'?clean(value,1800):typeof value==='number'&&Number.isFinite(value)?value:null;
  }
  function item(row){
    if(!row||typeof row!=='object')return null;
    const possible=number(row.possible,100),points=number(row.points,possible??0);
    return {id:clean(row.id,140),skill:clean(row.skill),unit:clean(row.unit),lesson:clean(row.lesson),promptKey:clean(row.promptKey,24),
      content:clean(row.content),cognition:clean(row.cognition),origin:['original','practice'].includes(row.origin)?row.origin:'',
      status:['correct','wrong','partial','empty','incomplete','unverified','absent','assisted'].includes(row.status)?row.status:'unverified',
      points:possible&&points!==null?points:null,possible:possible||null,hints:number(row.hints,40),answer:answer(row.answer)};
  }
  function attempt(row){
    if(!row||!kinds.includes(row.kind))return null;
    const total=number(row.total,10000),possible=number(row.possible),points=number(row.points,possible??0);
    const activity=clean(row.activity,180),path=paths.includes(row.path)?row.path:'';
    return {id:clean(row.id,320),activity,title:clean(row.title),kind:row.kind,path,
      phase:phases.includes(row.phase)?row.phase:'',
      term:[1,2].includes(row.term)?row.term:null,date:timestamp(row.date),durationMs:number(row.durationMs,604800000),
      unit:clean(row.unit),lesson:clean(row.lesson),ordinal:number(row.ordinal,10000),student:identity(row.student),
      total,correct:number(row.correct,total??10000),wrong:number(row.wrong,total??10000),empty:number(row.empty,total??10000),
      points:possible&&points!==null?points:null,possible:possible||null,percent:number(row.percent,100)??(possible&&points!==null?100*points/possible:null),
      comparable:clean(row.comparable,100),comparisonPossible:number(row.comparisonPossible),
      comparisonPoints:number(row.comparisonPoints,number(row.comparisonPossible)??0),
      items:Array.isArray(row.items)?row.items.slice(0,maxQuestions).map(item).filter(Boolean):[]};
  }
  const fallbackId=row=>JSON.stringify([row.kind,row.path,row.term,row.activity,row.date,row.ordinal]);
  function packet(data,student){
    if(!data||typeof data!=='object'||!Array.isArray(data.attempts)||data.attempts.length>maxAttempts)return null;
    const profile=identity(student??data.student);
    const attempts=data.attempts.map(v=>{
      const row=attempt(v);
      if(!row)return null;
      row.student={id:row.student.id||profile.id,name:row.student.name||profile.name,section:row.student.section||profile.section,
        ...((row.student.id?row.student.idScope:profile.idScope)&&{idScope:row.student.id?row.student.idScope:profile.idScope})};
      return row;
    });
    if(attempts.some(row=>!row))return null;
    return {format,schema,id:clean(data.id,120),title:clean(data.title),student:profile,attempts};
  }
  async function encode(data,student){
    const payload=packet(data,student);
    if(!payload||!payload.attempts.length)return '';
    for(const row of payload.attempts)if(!row.id&&row.date&&row.activity)row.id=await digest(fallbackId(row));
    payload.id=await digest(JSON.stringify(payload.attempts));
    const encoded=marker+b64(new TextEncoder().encode(JSON.stringify(payload)));
    if(encoded.length>maxFile)throw Error('size');
    return encoded;
  }
  function decode(value){
    if(typeof value!=='string'||!value.startsWith(marker)||value.length>maxFile)return null;
    const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes(value.slice(marker.length))));
    if(parsed.format!==format||parsed.schema!==schema)return null;
    return packet(parsed);
  }
  let pdfModule;
  async function openPdf(data){
    pdfModule??=import('./vendor/pdf-reader/pdf.min.mjs?v=6.2.108').then(api=>{
      api.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf-reader/pdf.worker.min.mjs?v=6.2.108',scriptUrl||document.baseURI).href;
      return api;
    }).catch(error=>{pdfModule=null;throw error;});
    const api=await pdfModule;
    return api.getDocument({data,stopAtErrors:true,disableFontFace:true,isEvalSupported:false,enableScripting:false,
      useWorkerFetch:false,useWasm:false,enableXfa:false,disableAutoFetch:true,maxImageSize:8000000});
  }
  async function readPdf(data){
    const task=await openPdf(data);
    try{
      const doc=await task.promise;
      const {info}=await doc.getMetadata();
      const attachments=await doc.getAttachments();
      const attachmentName='qabas-report-v1.txt';
      const attachment=attachments?.has(attachmentName)?await doc.getAttachmentContent(attachmentName):null;
      if(attachment?.byteLength>maxFile)throw Error('size');
      const encoded=attachment?new TextDecoder('utf-8',{fatal:true}).decode(attachment):
        info?.Custom?.QabasReport??info?.QabasReport;
      if(encoded!==undefined){
        const result=decode(encoded);
        if(!result||!result.attempts.length)throw Error('schema');
        return {report:result,provenance:'confirmed'};
      }
      if(doc.numPages>100)throw Error('pages');
      const lines=[];
      let textLength=0;
      for(let i=1;i<=doc.numPages;i++){
        const page=await doc.getPage(i),content=await page.getTextContent();
        let line='',previous;
        for(const token of content.items){
          if(typeof token.str!=='string')continue;
          textLength+=token.str.length;
          if(textLength>maxLegacyText)throw Error('text-limit');
          const [, , , , x,y]=token.transform;
          if(line&&previous&&Math.abs(previous.y-y)>3){
            lines.push(line.trim());line='';previous=null;
          }
          if(line&&previous){
            const gap=Math.max(x-previous.right,previous.x-x-token.width);
            if(gap>Math.min(token.height,previous.height)*.14)line+=' ';
          }
          line+=token.str;
          if(token.str.trim())previous={x,y,right:x+token.width,height:token.height};
          if(token.hasEOL){lines.push(line.trim());line='';previous=null;}
        }
        if(line.trim())lines.push(line.trim());
        page.cleanup();
      }
      return {report:legacy(lines,info?.Title),provenance:'legacy'};
    }finally{await task.destroy();}
  }
  function legacy(lines,title=''){
    const text=digits(lines.join('\n')).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,'');
    if(!/قَبَس|قَبْس|قبس|qabas/i.test(text+' '+title))return null;
    const heading=clean(title)||lines.find(x=>/تقرير/.test(x))||'تقرير سابق';
    const label=canonical(heading+' '+text.slice(0,700));
    const kind=/جلسة التقويم|جميع التقارير|رحلة تقدم|التقارير بالترتيب/.test(label)?null:
      /مختبر|التجربة التفاعلية/.test(label)?'lab':/لعبة|الكنوز|سباق المعرفة/.test(label)?'game':
      /تشخيص/.test(label)?'diagnostic':/ورقي|صفي فردي/.test(label)?'paper':
      /التدريب|تحدي اليوم/.test(label)?'practice':/الاختبار الالكتروني/.test(label)?'exam':null;
    const value=pattern=>clean(text.match(pattern)?.[1]||'');
    const name=value(/(?:اسم الطالب|اسم الطالبة|الاسم)\s*[:：]?\s*([^|\n]+)/u);
    const section=value(/الصف\s*(?:و|\/)\s*الشعبة\s*[:：]?\s*([^|\n]+)/u);
    const level=/الصف (?:الثامن|8)/.test(label)?8:/الصف (?:الرابع|4)/.test(label)?4:null;
    const subject=/الرياضيات/.test(label)?'math':/العلوم/.test(label)?'science':'';
    const rawDate=text.match(/(?:تاريخ الإكمال|تاريخ النشاط|تاريخ الاختبار)\s*[:：]?\s*(\d{1,2})[/-](\d{1,2})[/-](\d{4})/u);
    let date=null;
    if(rawDate){
      const [,d,m,y]=rawDate.map(Number), candidate=new Date(Date.UTC(y,m-1,d,9));
      if(candidate.getUTCDate()===d&&candidate.getUTCMonth()===m-1)date=candidate.valueOf();
    }
    const score=text.match(/(?:النتيجة|الدرجة)\s*[:：]\s*(\d+(?:[.٫]\d+)?)\s*(?:من|\/)\s*(\d+(?:[.٫]\d+)?)/u);
    const numeric=value=>value?Number(value.replace('٫','.')):null;
    return packet({title:heading,student:{name,section},attempts:kind?[{kind,title:heading,date,
      path:subject&&level?'timss'+level+subject:'',term:/الفصل الدراسي الثاني/.test(label)?2:/الفصل الدراسي الاول/.test(label)?1:null,
      points:numeric(score?.[1]),possible:numeric(score?.[2])}]:[]});
  }
  async function read(file){
    if(!file||!Number.isFinite(file.size)||file.size<8||file.size>maxFile)throw Error('size');
    const data=new Uint8Array(await file.arrayBuffer()),fingerprint=await digest(data);
    let result;
    if(new TextDecoder().decode(data.subarray(0,5))==='%PDF-'){
      result=await readPdf(data);
      result.mime='application/pdf';
    }else{
      const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));
      if(raw?.format!==format||raw.schema!==schema)throw Error('unsupported');
      result={report:packet(raw),provenance:'confirmed',mime:'application/json'};
    }
    if(!result.report)throw Error('unsupported');
    const candidate=clean(file.name?.split(/\s+-\s+/u)[0],80);
    const filenameHint=candidate&&candidate!==file.name&&canonical(candidate).split(' ').length>=3?candidate:'';
    return {...result,fingerprint,filenameHint};
  }
  const api=Object.freeze({format,schema,kinds,paths,maxFile,canonical,idKey,idScope,sectionKey,identity,attempt,packet,encode,decode,legacy,read,openPdf,digest,b64,bytes});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.QabasReportTransfer=api;
})(globalThis);
