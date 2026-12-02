(() => {
  const {base,escape}=QabasReport;
  const title='تقرير الإبلاغ عن مشكلة';
  const footer='أُنشئ هذا التقرير بواسطة نظام الإبلاغ عن المشكلات في منصة قَبَس';
  const literal=new Set(['معرّف السؤال','معرّف النشاط','إصدار المنصة','رابط المحتوى']);
  const wide=new Set(['القسم','رابط المحتوى']);
  const knownTags=new Set('div section article h2 h3 h4 p span b strong i em small code sub sup br ul ol li figure figcaption table thead tbody tr td th colgroup col img bdi math mrow mi mn mo mfrac msqrt svg g path line rect circle ellipse polygon polyline text tspan defs marker clipPath'.toLowerCase().split(' '));
  const attributes=new Set('dir class width height alt colspan rowspan role viewBox preserveAspectRatio xmlns x y x1 y1 x2 y2 cx cy r rx ry d points fill fill-opacity stroke stroke-width stroke-linejoin stroke-dasharray stroke-linecap opacity transform font-size font-weight font-family text-anchor dominant-baseline textLength lengthAdjust dx dy id marker-end marker-start markerWidth markerHeight refX refY orient clip-path'.toLowerCase().split(' '));
  const ltr=value=>'\u2066'+value+'\u2069';
  const digits=value=>QabasPrint.digits(value);
  function cleanMarkup(markup) {
    const template=document.createElement('template');
    template.innerHTML=markup||'';
    for (const node of template.content.querySelectorAll('*')) {
      if (!node.parentNode) continue;
      const tag=node.localName.toLowerCase();
      if(!knownTags.has(tag)) {node.remove();continue;}
      for (const attribute of [...node.attributes]) {
        const name=attribute.name.toLowerCase(), value=attribute.value;
        if (tag==='img'&&name==='src') {
          const src=new URL(value,base);
          const local=src.origin===base.origin&&src.pathname.startsWith(base.pathname)&&!src.search&&!src.hash;
          if (local||/^data:image\/(?:png|jpeg|webp);base64,/i.test(value)) node.setAttribute('src',src.href);
          else node.removeAttribute('src');
          continue;
        }
        if (!attributes.has(name)||/url\s*\(/i.test(value)&&!/^url\(#[\w.-]+\)$/.test(value)) node.removeAttribute(attribute.name);
      }
      if(tag==='img'&&!node.hasAttribute('src')) node.remove();
    }
    return template.content;
  }
  function fields(report) {
    return [['نوع المشكلة',report.type],...report.details,['تاريخ الإعداد (البحرين)',report.created],
      ['إصدار المنصة',report.release],['الجهاز والمتصفح',report.device],['رابط المحتوى',report.link]]
      .filter(([,value])=>value);
  }
  function sections(report) {
    const entries=[['بيانات البلاغ','<div class="qr-meta">'+fields(report).map(([label,value])=>
      `<p${wide.has(label)?' class="qr-meta-wide"':''}><b>${escape(label)}</b> | ${literal.has(label)?
      `<code dir="ltr">${escape(value)}</code>`:escape(value)}</p>`).join('')+'</div>'],
      ['وصف المشكلة',`<p class="qr-description">${escape(report.description)}</p>`]];
    if (report.context.markup) entries.push(['المحتوى محل البلاغ',report.context.markup]);
    if (report.proposal) entries.push(['التصحيح أو الحل المقترح',`<p>${escape(report.proposal)}</p>`]);
    if (report.image) entries.push(['الصورة التوضيحية المضافة',`<figure><img src="${report.image}" alt="صورة توضيحية للمشكلة"></figure>`]);
    return entries;
  }
  function preview(report) {
    const page=document.createElement('section');
    page.className='qr-document';page.dir='rtl';page.lang='ar';
    page.innerHTML=QabasPrint.header({title});
    page.querySelector('.qprint-header').insertAdjacentHTML('beforeend',`<p>الرقم المرجعي <code dir="ltr">${escape(report.reference)}</code> | ${escape(report.created)}</p>`);
    for (const [label,markup] of sections(report)) {
      const section=document.createElement('article');
      const heading=document.createElement('h2');heading.textContent=label;
      section.append(heading,cleanMarkup(markup));page.append(section);
    }
    const end=document.createElement('footer');end.className='qr-document-footer';
    end.innerHTML=QabasFooter.markup()+'<div>'+footer+'</div>';
    page.append(end);
    qabasLocalizeNumbers(page);
    return page;
  }
  function composedText(node) {
    if(node.nodeType===Node.TEXT_NODE) return node.textContent;
    if(node.localName==='br') return '\n';
    if(node.classList?.contains('qabas-comparison-slot') && !node.textContent.trim()) return ' ◯ ';
    if(node.localName==='mfrac'||node.classList?.contains('math4-fraction'))
      return ltr(Array.from(node.children,composedText).join('/'));
    const text=Array.from(node.childNodes,composedText).join('');
    return node.getAttribute?.('dir')==='ltr'||node.localName==='bdi'?ltr(text):text;
  }
  function contentBlocks(fragment) {
    const blocks=[];
    let pending='';
    function flush() {
      if(pending.trim()) blocks.push({text:pending.trim()});
      pending='';
    }
    function read(node) {
      if (node.nodeType===Node.TEXT_NODE) {pending+=node.textContent;return;}
      const tag=node.localName;
      if (node.classList?.contains('worksheet-meta')) {
        flush();
        for (const field of node.children) {
          const label=field.firstElementChild;
          if (label?.localName==='b') {
            const value=composedText(field).slice(label.textContent.length).trim();
            blocks.push({text:label.textContent+': '+value});
          }
        }
      } else if (node.matches?.('.qview-response-lines[data-answer-lines]')) {
        flush(); blocks.push({writingLines:Number(node.dataset.answerLines)});
      } else if (node.classList?.contains('math4-paper-matching')) {
        flush();
        const columns=[...node.querySelectorAll('.paper-match-column')];
        const items=columns.map(col=>[...col.querySelectorAll('li')].map(item=>composedText(item).trim()));
        const labels=columns.map(col=>col.querySelector('.paper-match-title').textContent);
        blocks.push({table:[labels,...Array.from({length:Math.max(...items.map(col=>col.length))},
          (_,i)=>items.map(col=>col[i]||''))],matching:true});
      } else if (node.classList?.contains('math4-column')) {
        flush();
        const rows=[...node.querySelectorAll('.math4-place-row')];
        blocks.push(rows.length?{table:rows.map(row=>[...row.children].map(cell=>composedText(cell).trim()))}
          :{text:[...node.children].map(composedText).join(' | ')});
      } else if (tag==='table') {
        flush();blocks.push({table:[...node.rows].map(row=>[...row.cells].map(cell=>composedText(cell).trim()))});
      } else if (tag==='img'||tag==='svg') {
        flush();blocks.push({node});
      } else if (tag==='li' && node.querySelector(':scope > :is(.qb-choice-letter,.qr-letter,.paper-match-tag)')) {
        flush();
        const label=node.querySelector(':scope > :is(.qb-choice-letter,.qr-letter,.paper-match-tag)'), letter=label.textContent;
        label.remove();
        blocks.push({letter,text:composedText(node).trim()});
        for (const image of node.querySelectorAll('img,svg')) blocks.push({node:image});
      } else if (tag==='li' && node.classList.contains('worksheet-question')) {
        flush();
        const start=blocks.length;
        readChildren(node);flush();
        if(blocks[start]) blocks[start].questionStart=true;
      } else if (/^h[1-6]$/.test(tag) && !node.querySelector('img,svg,table')) {
        flush();blocks.push({text:composedText(node).trim(),bold:true});
      } else if (['p','figure','article','section','div','ul','ol','li','figcaption','details','summary','dl','dt','dd','header','main'].includes(tag)) {
        flush();
        readChildren(node);
        flush();
      } else if (node.querySelector?.('img,svg,table')) {
        for (const child of node.childNodes) read(child);
      } else pending+=composedText(node);
    }
    function readChildren(node) {
      for (const child of node.childNodes) read(child);
    }
    for (const node of fragment.childNodes) read(node);
    flush();
    return blocks;
  }
  async function loadImage(src) {
    const image=new Image();
    image.src=src;
    await image.decode();
    return image;
  }
  async function blockImage(node) {
    if(node.localName==='img') {
      const image=await loadImage(node.src);
      const masks=[...(node.closest('.qview-source-frame')?.querySelectorAll('.qview-image-mask') || [])];
      if (!masks.length) return image;
      const canvas=document.createElement('canvas');
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const ctx=canvas.getContext('2d'), w=canvas.width/100,h=canvas.height/100;
      ctx.drawImage(image,0,0);
      for(const {style} of masks){
        ctx.fillStyle=style.backgroundColor||'#fff';
        ctx.fillRect(parseFloat(style.left)*w,parseFloat(style.top)*h,parseFloat(style.width)*w,parseFloat(style.height)*h);
      }
      return loadImage(canvas.toDataURL('image/png'));
    }
    const graphic=node.cloneNode(true);
    const [, ,width,height]=(graphic.getAttribute('viewBox')||'').trim().split(/[ ,]+/).map(Number);
    graphic.setAttribute('width',String(Math.max(1,width||Number.parseFloat(graphic.getAttribute('width'))||320)*2));
    graphic.setAttribute('height',String(Math.max(1,height||Number.parseFloat(graphic.getAttribute('height'))||180)*2));
    if (!graphic.hasAttribute('font-family')) graphic.setAttribute('font-family','Arial, sans-serif');
    if (!graphic.hasAttribute('font-size')) graphic.setAttribute('font-size','14');
    return loadImage('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(graphic)));
  }
  const prepareBlocks=blocks=>Promise.all(blocks.map(async block=>block.node?{image:await blockImage(block.node)}:block));
  async function create(report) {
    const groups=await Promise.all(sections(report).slice(1).map(async ([label,markup])=>
      [label,await prepareBlocks(contentBlocks(cleanMarkup(markup)))]));
    return renderPdf({heading:title,details:'الرقم المرجعي '+ltr(report.reference)+'  |  '+report.created,
      groups,report,notes:footer});
  }
  async function documentPdf(source,{title:heading,subject='',student,school='',timss=true}={}) {
    const copy=source.cloneNode(true);
    const originals=source.querySelectorAll('textarea');
    copy.querySelectorAll('textarea').forEach((field,index)=>{
      if (field.closest('.qb-no-print')) return;
      const paragraph=document.createElement('p');
      paragraph.textContent=originals[index].value;
      field.replaceWith(paragraph);
    });
    copy.querySelectorAll('button,form,input,textarea,select,dialog,nav,.qb-no-print,.qdoc-grid,.qprint-header,.qprint-footer,.qprint-credit-fallback,.detail-head,.qd-running,.qprint-legacy-title,.result-report-fallback,[hidden]').forEach(node=>node.remove());
    const blocks=await prepareBlocks(contentBlocks(copy));
    const details=[subject,student?.name && 'اسم الطالب: '+student.name,
      student?.section && 'الصف والشعبة: '+student.section,school && 'اسم المدرسة: '+school].filter(Boolean).join(' | ');
    return renderPdf({heading,details,groups:[['',blocks]],timss});
  }
  async function renderPdf({heading:pageTitle,details,groups,report,notes='',timss:showTimss=true}) {
    const {fonts,palette,institution,logo,timssLogo}=QabasPrint;
    const [brand,timss]=await Promise.all([loadImage(logo),showTimss?loadImage(timssLogo):null,QabasPrint.ready()]);
    const width=1240,height=1754,margin=79,right=width-margin,body=width-margin*2,bottom=height-140;
    const pages=[];
    let ctx,y;
    function rect(x,top,w,h,color) {ctx.fillStyle=color;ctx.fillRect(x,top,w,h);}
    function font(size,bold,heading=false) {ctx.font=(bold?'600 ':'400 ')+size+'px "'+(heading?fonts.heading:fonts.body)+'",Tahoma,sans-serif';}
    function text(value,x,top,{size=26,bold=false,color=palette.ink,heading=false,align='right'}={}) {
      font(size,bold,heading);ctx.direction='rtl';ctx.textBaseline='top';ctx.textAlign=align;
      ctx.fillStyle=color;ctx.fillText(QabasStudyName.isolated(value),x,top);
    }
    function imageAt(image,x,top,w,h,upscale=1) {
      const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight,upscale);
      const sw=image.naturalWidth*scale,sh=image.naturalHeight*scale;
      ctx.drawImage(image,x+(w-sw)/2,top,sw,sh);
      return sh;
    }
    function page() {
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      pages.push(canvas);ctx=canvas.getContext('2d');
      rect(0,0,width,height,'#fff');
      imageAt(brand,right-72,margin,72,70);
      if (timss) imageAt(timss,margin,margin,110,70);
      text('قَبَس للتعلّم',right-92,margin,{size:27,bold:true,heading:true});
      text(institution,right-92,margin+41,{size:20,color:palette.muted});
      y=margin+83;
      for(const part of lines(pageTitle,39,body,true)){
        text(part,right,y,{size:39,bold:true,heading:true});y+=53;
      }
      for(const part of lines(details,22,body)){
        if(part) {text(part,right,y+4,{size:22,color:palette.muted});y+=32;}
      }
      y+=12;
      rect(margin,y,body,2,palette.gold);y+=19;
    }
    function ensure(space) {if(y+space>bottom) page();}
    function lines(value,size,max,bold=false) {
      font(size,bold);
      const rows=[];
      for (const paragraph of QabasStudyName.nonbreaking(value).split('\n')) {
        let line='';
        for (const word of paragraph.split(/[^\S\u00a0]+/)) {
          const next=line?line+' '+word:word;
          if (ctx.measureText(next).width<=max) {line=next;continue;}
          if(line) rows.push(line);
          line='';
          for (const character of Array.from(word)) {
            if(line&&ctx.measureText(line+character).width>max) {rows.push(line);line='';}
            line+=character;
          }
        }
        rows.push(line);
      }
      return rows;
    }
    function table(rows,matching=false) {
      if(!rows.length) return;
      const gap=matching?140:0;
      const columns=Math.max(...rows.map(row=>row.length)), cell=(body-gap)/columns;
      const measured=rows.map((row,index)=>row.map(value=>lines(value,22,cell-20,index===0)));
      const heights=measured.map(row=>Math.max(1,...row.map(item=>item.length))*30+14);
      function draw(index) {
        const h=heights[index];
        for (let c=0;c<columns;c++) {
          const x=right-(c+1)*cell-c*gap;
          rect(x,y,cell,h,'#9fbab2');
          rect(x+1,y+1,cell-2,h-2,index===0?palette.academic:'#fff');
          measured[index][c]?.forEach((value,i)=>text(value,x+cell/2,y+7+i*30,{size:22,align:'center',bold:index===0}));
          if(matching && index && rows[index][c]){
            ctx.beginPath();ctx.arc(c?x+cell+6:x-6,y+h/2,4,0,2*Math.PI);
            ctx.fillStyle=palette.ink;ctx.fill();
          }
        }
        y+=h;
      }
      const total=heights.reduce((a,b)=>a+b,0);
      ensure(Math.min(total,heights[0]+(heights[1]||0)));
      for (let i=0;i<rows.length;i++) {
        if(y+heights[i]>bottom && i>0) {page();draw(0);}
        draw(i);
      }
      y+=12;
    }
    function heading(label) {
      ensure(110);
      rect(margin,y,body,44,palette.academic);
      text(label,right-16,y+5,{size:24,bold:true,heading:true});
      y+=58;
    }
    function metadata() {
      const gap=12;
      const columns=[];
      let row=[];
      for (const [label,value] of fields(report)) {
        const isWide=wide.has(label);
        if (isWide&&row.length) {columns.push(row);row=[];}
        row.push({label,value,isWide});
        if (isWide||row.length===2) {columns.push(row);row=[];}
      }
      if (row.length) columns.push(row);
      for (const cells of columns) {
        const cell=cells[0].isWide?body:(body-gap)/2;
        const wrapped=cells.map(({label,value})=>lines(label+' | '+(literal.has(label)?ltr(value):value),23,cell-26));
        const h=14+29*Math.max(...wrapped.map(parts=>parts.length));
        ensure(h+6);
        wrapped.forEach((parts,i)=>{
          const x=right-i*(cell+gap);
          rect(x-cell,y,cell,h,'#f3f7f5');
          parts.forEach((part,j)=>text(part,x-11,y+5+j*29,{size:23}));
        });
        y+=h+6;
      }
      y+=6;
    }
    page();
    if (report) { heading('بيانات البلاغ'); metadata(); }
    for (const [label,blocks] of groups) {
      if (label) heading(label);
      for (const block of blocks) {
        if (block.questionStart) {
          ensure(240);
          rect(margin,y,body,1,'#aabcc3');
          y+=11;
        }
        if(block.table) table(block.table,block.matching);
        else if(block.writingLines) {
          ensure(block.writingLines*30);
          for(let i=0;i<block.writingLines;i++){
            y+=27;rect(margin,y,body,1,palette.muted);
          }
          y+=8;
        }
        else if(block.image) {
          const image=block.image;
          const maxWidth=Math.min(body,Math.max(440,image.naturalWidth*1.5));
          const h=Math.min(550,maxWidth*image.naturalHeight/image.naturalWidth);
          if(y+h+14>bottom) {page();if(label) heading('تابع '+label);}
          y+=imageAt(image,(width-maxWidth)/2,y,maxWidth,h,2)+14;
        } else {
          const indent=block.letter?56:0;
          const rows=lines(block.text,26,body-indent-12,block.bold);
          ensure(Math.min(120,(rows.length+(block.bold?1:0))*38));
          if(block.letter) {
            ctx.beginPath();ctx.arc(right-19,y+17,17,0,Math.PI*2);
            ctx.fillStyle=palette.correctBg;ctx.fill();ctx.strokeStyle=palette.correct;ctx.stroke();
            text(block.letter,right-19,y+3,{size:24,color:palette.correct,bold:true,align:'center'});
          }
          for (const row of rows) {ensure(38);text(row,right-indent,y,{size:26,bold:block.bold});y+=38;}
        }
      }
      y+=9;
    }
    pages.forEach((canvas,i)=>{
      ctx=canvas.getContext('2d');
      rect(margin,height-111,body,2,palette.gold);
      if (notes) text(notes,right,height-100,{size:18,color:palette.muted});
      QabasFooter.draw(ctx,{right,top:height-(notes?70:100),ink:palette.muted,gold:palette.gold});
      text('صفحة '+digits(i+1)+' من '+digits(pages.length),margin,height-100,{size:18,color:palette.muted,align:'left'});
    });
    return QabasPrint.encodePdf(pages,width,height);
  }
  function filename(report) {
    const from=label=>report.details.find(([name])=>name===label)?.[1];
    return QabasPdfName.filename({type:'بلاغ قَبَس',subject:from('المادة'),grade:from('الصف'),
      scope:[...new Set([report.type,from('معرّف السؤال'),report.reference].filter(Boolean))].join(' - ')});
  }
  function print(report) {
    if(!report) return;
    const frame=document.createElement('iframe');
    frame.className='qr-print-frame';frame.title=title;
    const styles=['qabas-print.css?v=footer','qabas-footer.css','qabas-question-view.css','qabas-question-visuals.css','qabas-report.css']
      .map(path=>`<link rel="stylesheet" href="${new URL(path,base).href}">`).join('');
    frame.srcdoc=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>${escape(filename(report).slice(0,-4))}</title>
      ${styles}<style>@page qabas-report {size:A4;margin:14mm;@bottom-left {
      content:"صفحة " counter(page,qabas-digits) " من " counter(pages,qabas-digits);direction:rtl;font:9pt "IBM Plex Sans Arabic";
      }} body{page:qabas-report;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>${preview(report).outerHTML}</html>`;
    frame.addEventListener('load',async()=>{
      const target=frame.contentWindow;
      const resources=Promise.allSettled([target.document.fonts.ready,...[...target.document.images].map(image=>image.decode())]);
      let timer;
      await Promise.race([resources,new Promise(resolve=>{timer=setTimeout(resolve,2500);})]);
      clearTimeout(timer);
      target.addEventListener('afterprint',()=>frame.remove(),{once:true});
      target.focus();target.print();
    },{once:true});
    document.body.append(frame);
  }
  globalThis.QabasReportPdf=Object.freeze({preview,create,documentPdf,filename,print});
})();
