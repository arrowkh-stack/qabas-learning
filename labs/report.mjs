import {number,reportModel,reportTitle} from './report-model.mjs';
import {inferenceDomain} from './inference-domain.mjs';
import {explanations} from './learn.mjs';

const ink='#153d50', green='#23776e', gold='#c99c48', line='#a6c3b7';
const cream='#fff7e5', mint='#e4f0e9';
const n=value=>number.format(value);
const escape=value=>QabasPrint.escape(value);
const rect=(x,y,w,h,fill,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
const svg=(width,height,body)=>`<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true" font-family="IBM Plex Sans Arabic">${body}</svg>`;
function text(x,y,value) {
  const glyphs=[...String(value).replace(/\p{Bidi_Control}/gu,'')];
  const widths=glyphs.map(glyph=>/[٫٬ ]/u.test(glyph)?4:7.4);
  let left=x-widths.reduce((sum,width)=>sum+width,0)/2;
  // Explicit glyph origins keep numerals in mathematical order in both SVG and vector PDF.
  return glyphs.map((glyph,index)=>{
    const center=left+widths[index]/2;
    left+=widths[index];
    return `<text x="${center}" y="${y}" text-anchor="middle" fill="${ink}" font-size="13">${escape(glyph)}</text>`;
  }).join('');
}
const point=([x,y],color=green,r=3.8)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white"/>`;
const path=(d,color,width=1.6)=>`<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
const bounds=xs=>[Math.min(...xs),Math.max(...xs)];
const at=(value,min,max,length)=>max===min?length/2:(value-min)*length/(max-min);
const axisTicks=(minimum,maximum)=>minimum===maximum?[minimum]:[minimum,(minimum+maximum)/2,maximum];

function graph(figure) {
  const {points,second=[],cursor}=figure;
  const all=[...points,...second,...(cursor?[cursor]:[])];
  const [dataMinX,dataMaxX]=bounds(all.map(p=>p[0])), [dataMinY,dataMaxY]=bounds(all.map(p=>p[1]));
  const minX=figure.line?Math.min(dataMinX,0):dataMinX, maxX=figure.line?Math.max(dataMaxX,0):dataMaxX;
  const minY=figure.line?Math.min(dataMinY,0):dataMinY, maxY=figure.line?Math.max(dataMaxY,0):dataMaxY;
  const position=([x,y])=>[61+at(x,minX,maxX,253),120-at(y,minY,maxY,99)];
  const xTicks=axisTicks(minX,maxX).map(x=>{
    const [atX]=position([x,minY]);return path(`M${atX} 21 V120`,line,0.75)+text(atX,139,n(x));
  });
  const yTicks=axisTicks(minY,maxY).map(y=>{
    const [ ,atY]=position([minX,y]);return path(`M61 ${atY} H314`,line,0.75)+text(28,atY+4,n(y));
  });
  const series=(points,color)=>`<polyline points="${points.map(x=>position(x).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.4"/>`;
  const mark=figure.line?series(points,green)+(second.length?series(second,gold):''):(points.map(p=>point(position(p))).join(''));
  return svg(330,148,rect(60,20,255,101,'#f9fcfa')+xTicks.join('')+yTicks.join('')+
    path('M61 20 V120 H315',ink)+mark+(cursor?point(position(cursor),gold,4.8):''));
}

function bars({values,labels}) {
  const max=Math.max(...values,1);
  const slot=284/values.length;
  return svg(324,118,path('M18 87 H308',ink)+values.map((value,i)=>{
    const height=58*value/max, x=20+(i+.5)*slot;
    const label=labels[i];
    const numeric=typeof label==='number'||/^[٠-٩–]+$/u.test(label);
    return rect(x-slot*.28,87-height,slot*.56,height,i%2?gold:green)+text(x,81-height,n(value))+
      text(x,106,numeric?(typeof label==='number'?n(label):label):n(i+1));
  }).join(''));
}

function shapes(data) {
  if(data.kind==='hundredths') {
    return svg(135,135,Array.from({length:100},(_,index)=>
      rect(7+(index%10)*12,7+Math.floor(index/10)*12,12,12,index<data.count?green:cream,'#fff')).join(''));
  }
  if(data.kind==='rectangle') {
    const unit=17, w=data.width*unit,h=data.height*unit;
    const columns=Array.from({length:data.width+1},(_,i)=>path(`M${15+i*unit} 10 v${h}`,green,0.8));
    const rows=Array.from({length:data.height+1},(_,i)=>path(`M15 ${10+i*unit} h${w}`,green,0.8));
    return svg(w+41,h+42,rect(15,10,w,h,mint)+columns.join('')+rows.join('')+
      text(15+w/2,h+30,n(data.width))+text(w+29,16+h/2,n(data.height)));
  }
  if(data.kind==='prism') {
    const {length,width,height}=data.state;
    const scale=95/Math.max(length,width,height), l=length*scale,h=height*scale, dx=width*scale*.43, dy=width*scale*.28;
    const front=`22,${h+42} ${22+l},${h+42} ${22+l},42 22,42`;
    const upper=`22,42 ${22+l},42 ${22+l+dx},${42-dy} ${22+dx},${42-dy}`;
    const side=`${22+l},42 ${22+l+dx},${42-dy} ${22+l+dx},${42+h-dy} ${22+l},${42+h}`;
    const face=(points,fill)=>`<polygon points="${points}" stroke="${ink}" fill="${fill}"/>`;
    return svg(l+dx+54,h+62,face(front,mint)+face(upper,cream)+face(side,'#bdd4cf')+
      text(22+l/2,h+57,n(length))+text(l+dx+36,h/2+42,n(height))+text(l+22+dx/2,17,n(width)));
  }
  if(data.kind==='triangle'||data.kind==='constructed') {
    const state=data.state;
    const width=state.base??state.c;
    const offset=state.offset??(state.a**2+width**2-state.b**2)/(2*width);
    const height=state.height??Math.sqrt(Math.max(0,state.a**2-offset**2));
    const scale=86/Math.max(width,height);
    const left=23, right=left+width*scale, peak=left+offset*scale, top=106-height*scale;
    const outline=`<polygon points="${left},106 ${right},106 ${peak},${top}" fill="${mint}" stroke="${green}" stroke-width="2"/>`;
    const labels=text((left+right)/2,123,n(width))+(data.kind==='triangle'?
      text((left+peak)/2-12,(106+top)/2,n(state.a))+text((right+peak)/2+13,(106+top)/2,n(state.b)):
      text(left+13,101,n(state.left)+'°')+text(right-13,101,n(state.right)+'°'));
    return svg(139,128,outline+labels);
  }
  if(data.kind==='angle') {
    const a=data.state.angle*Math.PI/180;
    const x=113+68*Math.cos(a),y=101-68*Math.sin(a),ax=113+27*Math.cos(a),ay=101-27*Math.sin(a);
    return svg(204,121,path(`M181 101 H113 L${x} ${y}`,green,2.4)+path(`M140 101 A27 27 0 0 0 ${ax} ${ay}`,gold,2.4));
  }
  if(data.kind==='radius') {
    return svg(128,127,`<circle cx="64" cy="59" r="46" fill="${mint}" stroke="${green}" stroke-width="2"/>`+
      path('M64 59 h46',gold,2)+point([64,59],green,3)+text(85,51,n(data.state.radius)));
  }
  if(data.kind==='kite') {
    const {width,height,shape}=data.state, scale=93/Math.max(width,height);
    const w=width*scale/2, h=height*scale, join=14+h*(shape?.36:.5);
    return svg(150,123,`<polygon points="75,14 ${75+w},${join} 75,${14+h} ${75-w},${join}" fill="${mint}" stroke="${green}" stroke-width="2"/>`+
      path(`M75 14 v${h} M${75-w} ${join} h${2*w}`,gold)+text(75,118,n(width)+' × '+n(height)));
  }
  if(data.kind==='net') {
    const {shape,base,height,perimeter}=data.state, cap=shape?2*base:2;
    const scale=Math.min(236/perimeter,108/(height+2*cap));
    const side=height*scale, w=perimeter*scale, d=cap*scale, y=8+d;
    if(shape) {
      const circle=cy=>`<circle cx="${12+w/2}" cy="${cy}" r="${d/2}" fill="${cream}" stroke="${gold}"/>`;
      return svg(w+24,side+2*d+16,rect(12,y,w,side,mint,green)+circle(8+d/2)+circle(y+side+d/2));
    }
    const b=base*scale;
    return svg(w+24,side+2*d+16,rect(12,y,w,side,mint,green)+
      [b,b+d,2*b+d].map(offset=>path(`M${12+offset} ${y} v${side}`,green)).join('')+
      rect(12,8,b,d,cream,gold)+rect(12,y+side,b,d,cream,gold));
  }
  if(data.kind==='cutout') {
    const {width,height,cut}=data.state, scale=90/Math.max(width,height);
    const w=width*scale,h=height*scale,c=cut*scale,d=2*scale;
    return svg(w+24,h+28,rect(12,10,w,h,mint,green)+rect(12+w-c,10,c,d,cream,gold)+
      text(12+w/2,h+24,n(width)+' × '+n(height)));
  }
  if(data.kind==='box') {
    const [min,q1,median,q3,max]=data.summary;
    const x=value=>18+at(value,min,max,260);
    return svg(296,85,path(`M${x(min)} 24 v18 m0 -9 H${x(max)} m0 -9 v18`,ink)+
      rect(x(q1),18,x(q3)-x(q1),30,mint,green)+path(`M${x(median)} 18 v30`,gold,2)+
      text(x(min),68,n(min))+text(x(median),68,n(median))+text(x(max),68,n(max)));
  }
  if(data.kind==='sector') {
    const ratio=data.state.degrees/360;
    const x=60+48*Math.sin(2*Math.PI*ratio),y=60-48*Math.cos(2*Math.PI*ratio);
    const outline=`<circle cx="60" cy="60" r="48" fill="${ratio===1?green:cream}" stroke="${green}"/>`;
    const slice=ratio>0&&ratio<1?`<path d="M60 60 L60 12 A48 48 0 ${ratio>.5?1:0} 1 ${x} ${y} Z" fill="${green}"/>`:'';
    return svg(120,120,outline+slice);
  }
  const {before,after}=data;
  const pts=[...before,...after];
  const scale=52/Math.max(1,...pts.flat().map(Math.abs));
  const position=([x,y])=>[113+x*scale,67-y*scale];
  const shape=(rows,fill,stroke)=>`<polygon points="${rows.map(p=>position(p).join(',')).join(' ')}" fill="${fill}" fill-opacity=".56" stroke="${stroke}" stroke-width="2"/>`;
  return svg(226,134,path('M8 67 H218 M113 8 V126',line,1)+shape(before,mint,green)+shape(after,'#dce7ef',ink));
}

function plant({state}) {
  const leaf='M137 86 C113 49 142 32 188 34 C191 69 172 96 137 86 Z';
  return svg(320,120,
    `<circle cx="57" cy="47" r="20" fill="${state.light?gold:'#deded8'}"/>`+
    path('M77 47 H113',state.light?gold:line,3)+
    `<path d="${leaf}" fill="${state.possible?green:'#a6b8a0'}" stroke="${ink}" stroke-width="1.6"/>`+
    path('M132 95 L167 53',mint,2)+
    `<path d="M258 17 Q273 35 269 44 Q259 59 248 46 Q242 36 258 17 Z" fill="${state.water?'#528eab':'#d9e2e5'}" stroke="${ink}"/>`+
    path('M240 39 L199 49',state.water?green:line,3)+
    `<circle cx="258" cy="84" r="15" fill="${state.carbon?'#9bb99d':'#d9e2e5'}" stroke="${ink}"/>`+
    path('M238 79 L196 67',state.carbon?green:line,3));
}

function figureMarkup(figure) {
  if(!figure) return '';
  const {kind}=figure;
  let art, key='';
  if(kind==='plot') art=graph(figure);
  else if(kind==='bars') {
    art=bars(figure);
    if(figure.labels.some(label=>/[\p{L}]/u.test(String(label)))) key='<p>'+figure.labels.map((label,i)=>n(i+1)+' · '+escape(label)).join(' | ')+'</p>';
  }
  else if(kind==='plant') {
    art=plant(figure);
    key='<p>الضوء · الورقة الخضراء · إتاحة الماء وثاني أكسيد الكربون</p>';
  }
  else if(kind==='sequence') {
    art='<ol class="lab-report-sequence">'+figure.labels.map((label,i)=>`<li${i===figure.active?' aria-current="step"':''}>${escape(label)}</li>`).join('')+'</ol>';
  }
  else art=shapes(figure);
  return '<figure class="lab-report-figure">'+art+'<figcaption>'+escape(figure.caption)+'</figcaption>'+key+'</figure>';
}

const section=(title,body,tone)=>`<section class="lab-report-section" data-report-tone="${tone}"><h2 class="qprint-section">${title}</h2>${body}</section>`;

export function createLabReport(id,readings,format='brief') {
  const model=reportModel(id,readings);
  if(!model) return null;
  const {lab,grade,subject,term,heads,rows,conclusion,principle,figure,date,legacyCount}=model;
  const detailed=format==='full';
  const visibleRows=detailed?rows:rows.slice(-2);
  const responses=Array.isArray(readings?.responses)?readings.responses:[];
  const [,,,,retryQuestion,retryAnswers,retryCorrect]=explanations[id];
  const [answer,retry]=responses;
  const evidence=responses.length?section('الاستنتاج',
    '<p>مجال السؤال: '+escape(inferenceDomain(lab))+' · '+(answer===lab.correct?'إجابة صحيحة':'إجابة تحتاج إلى مراجعة')+'</p>'+
    (detailed?'<p>'+escape(lab.check)+'</p><p>اختيار الطالب: '+escape(lab.answers[answer])+'</p>'+
      (Number.isInteger(retry)?'<p>السؤال المكافئ: '+escape(retryQuestion)+'</p><p>اختيار الطالب: '+escape(retryAnswers[retry])+
        ' · '+(retry===retryCorrect?'صحيح':'يحتاج إلى مراجعة')+'</p>':''):''),
    answer===lab.correct?'correct':'partial'):'';
  const source=document.createElement('article');
  source.className='lab-report-content';
  source.dir='rtl';
  source.innerHTML='<div class="lab-report-intro"><h2 class="lab-report-name">'+escape(lab.title)+'</h2>'+
    '<p>'+escape(lab.chapter)+(date?' · '+QabasPrint.date(date):'')+' · '+(detailed?'مفصّل':'مختصر')+'</p></div>'+
    section('هدف التجربة','<p>'+escape(lab.question)+'</p>','info')+
    (visibleRows.length?QabasPrint.table('نتائج تجربتي',heads,visibleRows.map(row=>row.map(escape)),'lab-report-table',
      [null,...heads.slice(1,-1).map(()=>null),'info']):
      '<p class="lab-report-record-status">'+(legacyCount?'القراءات الأصلية غير متاحة في هذا السجل السابق. عدد الملاحظات المحفوظ: '+n(legacyCount)+'.':
        'لم تُسجّل قراءات لهذه التجربة.')+'</p>')+
    (visibleRows.length<rows.length?'<p>القراءات المسجّلة: '+n(rows.length)+'</p>':'')+
    (detailed?figureMarkup(figure):'')+
    (conclusion?section('ملاحظتي','<p class="lab-report-conclusion">'+escape(conclusion)+'</p>','partial'):'')+
    evidence+
    (answer===lab.correct||Number.isInteger(retry)||!Array.isArray(readings?.responses)?
      section('ماذا تعلّمت؟','<p>'+escape(principle)+'</p>','correct'):'');
  const attempt=globalThis.QabasReportExport?.lab({lab:id,path:lab.path,term:lab.term,title:lab.title,
    lesson:lab.lesson,unit:lab.chapter,date,openedAt:readings?.openedAt,sessionOrdinal:readings?.sessionOrdinal,durationMs:readings?.durationMs,
    responses,firstCorrect:lab.correct,retryCorrect,cognition:inferenceDomain(lab)});
  return {source,model,options:{title:reportTitle,subject:[subject,grade,term].join(' | '),
    ...(attempt&&{reportData:{attempts:[attempt]}}),
    filename:{type:reportTitle,subject,grade,scope:lab.title,dated:true}}};
}
