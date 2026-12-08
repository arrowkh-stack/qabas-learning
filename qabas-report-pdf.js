(() => {
  const {base,escape}=QabasReport;
  const title='تقرير الإبلاغ عن مشكلة';
  const footer='أُنشئ هذا التقرير بواسطة نظام الإبلاغ عن المشكلات في منصة قَبَس';
  const literal=new Set(['معرّف السؤال','معرّف النشاط','إصدار المنصة','رابط المحتوى']);
  const wide=new Set(['القسم','رابط المحتوى']);
  const knownTags=new Set('div section article h2 h3 h4 p span b strong i em small code sub sup br ul ol li figure figcaption table thead tbody tr td th colgroup col img bdi math mrow mi mn mo mfrac msqrt svg g path line rect circle ellipse polygon polyline text tspan defs marker clipPath'.toLowerCase().split(' '));
  const attributes=new Set('dir class width height alt colspan rowspan role viewBox preserveAspectRatio xmlns data-answer-width data-pdf-shaped-labels data-label-direction direction unicode-bidi x y x1 y1 x2 y2 cx cy r rx ry d points fill fill-opacity stroke stroke-width stroke-linejoin stroke-dasharray stroke-linecap opacity transform font-size font-weight font-family text-anchor dominant-baseline alignment-baseline baseline-shift textLength lengthAdjust dx dy rotate id marker-end marker-start markerWidth markerHeight refX refY orient clip-path'.toLowerCase().split(' '));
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
  const cellBlocks=new Set(['p','div','section','ul','ol','li','dl','dt','dd','figure','figcaption','h2','h3','h4']);
  function compose(node,cell=false) {
    if(node.nodeType===Node.TEXT_NODE) return node.textContent;
    if(node.localName==='br') return '\n';
    if(node.classList?.contains('qview-answer-slot')) return QabasQuestionView.slotMarker(node.dataset.answerWidth);
    if(node.classList?.contains('qview-inline-math')) return Array.from(node.childNodes,child=>compose(child,cell)).join('').replace(/ /g,'\u00a0');
    if(node.classList?.contains('qabas-comparison-slot') && !node.textContent.trim()) return ' ◯ ';
    if(node.localName==='mfrac'||node.classList?.contains('math4-fraction'))
      return ltr(Array.from(node.children,composedText).join('/'));
    const text=Array.from(node.childNodes,child=>compose(child,cell)).join('');
    if(cell&&cellBlocks.has(node.localName)&&text.trim()) return '\n'+text.trim()+'\n';
    return node.getAttribute?.('dir')==='ltr'?ltr(text):text;
  }
  const composedText=node=>compose(node);
  const tableCellText=node=>compose(node,true).split('\n').map(line=>line.trim()).filter(Boolean).join('\n');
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
      if (node.matches?.('[data-lesson-comparison]')) {
        flush();
        blocks.push({lessonComparison:contentBlocks(node)});
      } else if (node.matches?.('[data-lesson-row]')) {
        flush();
        blocks.push({lessonCards:[...node.children].map(card=>({
          tone:card.dataset.lessonCard,number:card.dataset.lessonNumber,icon:card.hasAttribute('data-lesson-icon'),
          title:card.querySelector('[data-lesson-title] > span:last-child').textContent,
          parts:contentBlocks(card.querySelector('[data-lesson-content]'))
        })),lessonGrade:node.closest('[data-lesson-grade]')?.dataset.lessonGrade});
      } else if (node.matches?.('[data-lesson-step]')) {
        flush();
        blocks.push({lessonStep:node.dataset.lessonStep,verify:node.hasAttribute('data-lesson-verify'),
          parts:contentBlocks(node.lastElementChild)});
      } else if (node.matches?.('[data-lesson-check]')) {
        flush();
        blocks.push({text:composedText(node).trim(),bold:true});
      } else if (node.matches?.('[data-lesson-reference]')) {
        flush();
        blocks.push({text:composedText(node).trim(),lessonReference:true});
      } else if (node.matches?.('.qview-expanded-card')) {
        flush();
        blocks.push({expandedPlace:composedText(node).trim()});
      } else if (node.matches?.('.qview-math-standalone')) {
        flush();
        blocks.push({text:composedText(node).trim(),equation:true});
      } else if (node.matches?.('.worksheet-question-label,.qd-tags,.assessment-origin[data-origin]')) {
        flush();
        const isolated=node.matches('.assessment-origin[data-origin]');
        const badge=isolated?node:node.querySelector('.assessment-origin[data-origin]');
        const copy=node.cloneNode(true);
        copy.querySelector('.assessment-origin')?.remove();
        const title=isolated?'':composedText(copy).trim();
        if(title||badge) blocks.push({
          text:title,bold:node.matches('.worksheet-question-label'),
          keepNext:node.matches('.worksheet-question-label'),
          sourceBadge:badge?{text:badge.textContent.trim(),official:badge.dataset.origin==='original',icon:badge.querySelector('svg')}:null,
        });
      } else if (node.classList?.contains('qreport-summary')) {
        flush();
        const ring=node.querySelector('.qreport-ring');
        read(ring);
        blocks.at(-1).ring.summary=[...node.querySelectorAll('p')].map(composedText);
      } else if (node.classList?.contains('qreport-ring')) {
        flush();
        blocks.push({ring:{value:node.dataset.rate===''?null:Number(node.dataset.rate),
          label:node.dataset.rateLabel,tone:node.dataset.reportTone}});
      } else if (node.classList?.contains('qreport-metrics')) {
        flush();
        blocks.push({metrics:[...node.children].map(cell=>({
          label:cell.querySelector('dt')?.textContent.trim()||'',
          value:composedText(cell.querySelector('dd')).trim(),
          note:cell.querySelector('.qreport-metric-note')?.textContent.trim(),tone:cell.dataset.reportTone})),
          columns:node.classList.contains('qreport-criteria')?2:node.matches('.qreport-timing,.qreport-domains')?3:4});
      } else if (node.classList?.contains('qd-group-head')||node.classList?.contains('qd-qhead')) {
        flush();
        blocks.push({text:[...node.children].map(composedText).join(' · '),bold:true,
          tone:node.parentElement.dataset.reportTone,
          state:Object.keys(QabasPrint.states).find(key=>node.parentElement.classList.contains(key))});
      } else if (node.classList?.contains('worksheet-meta')) {
        flush();
        for (const field of node.children) {
          const label=field.firstElementChild;
          if (label?.localName==='b') {
            const value=composedText(field).slice(label.textContent.length).trim();
            blocks.push({text:label.textContent+': '+value});
          }
        }
      } else if (node.matches?.('.qview-response-lines[data-answer-lines]')) {
        flush(); blocks.push({writingLines:Number(node.dataset.answerLines),lineStep:node.closest('[data-grade="4"]')?39:34});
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
        if(node.classList.contains('math4-division')) blocks.push({division:[...node.children].map(composedText)});
        else blocks.push(rows.length?{table:rows.map(row=>[...row.children].map(cell=>composedText(cell).trim()))}
          :{text:[...node.children].map(composedText).join(' | ')});
      } else if (tag==='table') {
        flush();
        const rows=[...node.rows];
        blocks.push({table:rows.map(row=>[...row.cells].map(tableCellText)),
          cellTones:rows.map(row=>[...row.cells].map(cell=>cell.dataset.reportTone)),
          skills:node.classList.contains('qreport-skills'),plan:node.classList.contains('qd-plan-table'),journey:node.classList.contains('qprogress-report-table')});
      } else if (tag==='img'||tag==='svg') {
        flush();blocks.push({node});
      } else if (node.matches?.('.qd-strip,.qd-steps,.qreport-legend')) {
        flush();
        blocks.push({chips:[...node.children].map(item=>({text:composedText(item).trim(),
          state:[...item.classList].find(key=>QabasPrint.states[key])})),
          legend:node.classList.contains('qreport-legend'),
          columns:node.classList.contains('qd-strip')?12:node.classList.contains('qreport-legend')?4:3});
      } else if (node.matches?.('.worksheet-options') && !node.querySelector('img,svg,table')) {
        flush();
        const columns=node.matches('.qprint-columns-4')?4:node.matches('.qprint-columns-1,.qb-choice-stack')?1:2;
        blocks.push({columns,options:[...node.children].map(option=>readOption(option))});
      } else if (node.matches?.('.qb-choice-references,.qb-choice-reference')) {
        flush();
        const options=node.matches('.qb-choice-reference')?[node]:[...node.children];
        const correct=Boolean(node.closest('.qprint-model,.qprint-state-line.correct'));
        if (node.parentElement?.matches('.qprint-model,.qprint-state-line')&&blocks.at(-1)?.text) {
          blocks.at(-1).keepNext=true;
          if (correct) blocks.at(-1).state='correct';
        }
        if (node.querySelector('img,svg,table')) for (const option of options) readVisualOption(option,correct);
        else blocks.push({compact:true,options:options.map(option=>readOption(option,correct))});
      } else if (node.matches?.('.qprint-model,.qprint-state-line') && node.querySelector('.qb-choice-reference')) {
        flush();
        readChildren(node);
        flush();
      } else if (node.matches?.('.qprint-section,.qprint-practice-note h3,.qprint-practice-note p,.qprint-feedback,.qprint-model,.qprint-state-line,.qreport-scale-note')) {
        flush();
        const state=['correct','wrong','partial','empty','incomplete','unverified'].find(key=>node.classList.contains(key));
        blocks.push({text:composedText(node).trim(),bold:node.matches('.qprint-section,h3'),
          section:node.matches('.qprint-section,h3'),tone:node.closest('[data-report-tone]')?.dataset.reportTone,
          state:node.classList.contains('qprint-model')?'correct':state,
          note:node.matches('.qprint-feedback,.qprint-practice-note p,.qreport-scale-note')});
      } else if (tag==='li' && node.querySelector(':scope > :is(.qb-choice-letter,.paper-match-tag)')) {
        flush();
        readVisualOption(node,node.matches('.qprint-choice-correct'));
      } else if (node.matches?.('.qreport-answer')) {
        flush();
        const start=blocks.length;
        readChildren(node);flush();
        if(blocks[start]) blocks[start].answerLength=blocks.length-start;
      } else if (node.matches?.('.family-activity,.qd-question,.qprint-game-record,.qreport-keep')) {
        flush();
        const start=blocks.length;
        readChildren(node);flush();
        if (blocks[start]) {
          blocks[start].questionStart=true;
          if(node.matches('.qd-question,.qprint-game-record'))
            blocks[start].questionTitle=blocks[start].text;
          blocks.at(-1).groupEnd=true;
        }
      } else if (tag==='li' && node.classList.contains('worksheet-question')) {
        flush();
        const start=blocks.length;
        readChildren(node);flush();
        if(blocks[start]) blocks[start].questionStart=true;
      } else if (/^h[1-6]$/.test(tag) && !node.querySelector('img,svg,table')) {
        flush();blocks.push({text:composedText(node).trim(),bold:true,keepNext:true});
      } else if (['p','figure','article','section','div','ul','ol','li','figcaption','details','summary','dl','dt','dd','header','main'].includes(tag)) {
        flush();
        readChildren(node);
        flush();
      } else if (node.querySelector?.('img,svg,table')) {
        for (const child of node.childNodes) read(child);
      } else pending+=composedText(node);
    }
    function readOption(node,correct=node.matches('.qprint-choice-correct')) {
      const copy=node.cloneNode(true);
      const badge=copy.querySelector(':scope > :is(.qb-choice-letter,.paper-match-tag)');
      const letter=badge?.textContent.trim()||'';
      badge?.remove();
      const note=copy.querySelector('.qreport-choice-note');
      const noteText=note?.textContent.trim();
      note?.remove();
      const media=[...copy.querySelectorAll('img,svg,table')];
      const fallback=media.map(item=>item.getAttribute('alt')||'').filter(Boolean).join(' ');
      for (const item of media) item.remove();
      return {letter,text:composedText(copy).trim()||fallback,note:noteText,correct,selected:node.matches('.qreport-selected')};
    }
    function readVisualOption(node,correct) {
      const media=[...node.querySelectorAll('img,svg,table')];
      blocks.push({columns:1,options:[readOption(node,correct)],keepNext:media.length>0});
      for (const item of media) read(item);
    }
    function readChildren(node) {
      for (const child of node.childNodes) read(child);
    }
    for (const node of fragment.childNodes) read(node);
    flush();
    return blocks;
  }
  let vectorReady;
  function vectorEngine() {
    if(vectorReady) return vectorReady;
    const load=path=>new Promise((resolve,reject)=>{
      const element=document.createElement('script');
      element.src=new URL(path,base).href;
      const finish=error=>{
        clearTimeout(timer);
        element.onload=element.onerror=null;
        if(error){element.remove();reject(error);}
        else resolve();
      };
      const fail=()=>finish(Error('Unable to load PDF script: '+path));
      const timer=setTimeout(fail,12000);
      element.onload=()=>finish();
      element.onerror=fail;
      document.head.append(element);
    });
    const script=path=>load(path).catch(()=>load(path));
    vectorReady=Promise.all([
      globalThis.PDFDocument||script('vendor/educational-pdf/pdfkit.js'),
      globalThis.bidi_js||script('vendor/educational-pdf/bidi.js'),
      globalThis.SVGtoPDF||script('vendor/educational-pdf/svg-to-pdfkit.js?v=arabic-labels')
    ]).then(()=>globalThis.QabasVectorPdf||script('qabas-vector-pdf.js?v=arabic-labels')).then(()=>QabasVectorPdf)
      .catch(error=>{vectorReady=null;throw error;});
    return vectorReady;
  }
  async function blockImage(node,vector) {
    if(node.localName==='img') {
      const masks=[...(node.closest('.qview-source-frame')?.querySelectorAll('.qview-image-mask') || [])];
      if(!masks.length && /\.svg(?:[?#]|$)/i.test(node.src)) return vector.svgAsset(node.src);
      return vector.bitmap(node.src,masks);
    }
    const graphic=node.cloneNode(true);
    if (!graphic.hasAttribute('font-family')) graphic.setAttribute('font-family','IBM Plex Sans Arabic');
    if (!graphic.hasAttribute('font-size')) graphic.setAttribute('font-size','14');
    return vector.svg(graphic);
  }
  const prepareBlocks=(blocks,allowMissingArtwork=false)=>Promise.all(blocks.map(async block=>{
    if (block.lessonComparison) return {...block,lessonComparison:await prepareBlocks(block.lessonComparison,allowMissingArtwork)};
    if (block.lessonCards) return {...block,lessonCards:await Promise.all(block.lessonCards.map(async card=>({
      ...card,parts:await prepareBlocks(card.parts,allowMissingArtwork)
    })))};
    if (block.lessonStep) return {...block,parts:await prepareBlocks(block.parts,allowMissingArtwork)};
    const {node}=block;
    if (!node) return block;
    const vector=await vectorEngine();
    try {
      return {...block,image:await blockImage(node,vector)};
    } catch(error) {
      if (!allowMissingArtwork || node.localName!=='img') throw error;
      const description=node.alt.trim();
      return {...block,text:description?'تعذّر تحميل الشكل المرفق: '+description:'تعذّر تحميل الشكل المرفق.',note:true};
    }
  }));
  async function create(report) {
    const groups=await Promise.all(sections(report).slice(1).map(async ([label,markup])=>
      [label,await prepareBlocks(contentBlocks(cleanMarkup(markup)))]));
    return renderPdf({heading:title,details:'الرقم المرجعي '+ltr(report.reference)+'  |  '+report.created,
      groups,report,notes:footer});
  }
  async function documentPdf(source,{title:heading,subject='',context='',student,timss=true,allowMissingArtwork=false,reportData}={}) {
    const copy=QabasPrint.documentContent(source);
    const blocks=await prepareBlocks(contentBlocks(copy),allowMissingArtwork);
    const details=[subject,QabasPrint.reportContext(context,student)].filter(Boolean).join(' | ');
    const machineData=reportData?await QabasReportTransfer.encode({...reportData,title:heading},student):'';
    return renderPdf({heading,details,groups:[['',blocks]],timss,machineData});
  }
  async function renderPdf({heading:pageTitle,details,groups,report,notes='',timss:showTimss=true,machineData=''}) {
    const {fonts,palette,institution,logo,timssLogo}=QabasPrint;
    const vector=await vectorEngine();
    const [brand,timss,pdf]=await Promise.all([vector.svgAsset(logo),showTimss?vector.bitmap(timssLogo):null,vector.create(pageTitle)]);
    const width=1240,height=1754,margin=79,right=width-margin,body=width-margin*2,bottom=height-140;
    let pageCount=0;
    let ctx,y,activeQuestion;
    function rect(x,top,w,h,color) {ctx.fillStyle=color;ctx.fillRect(x,top,w,h);}
    function font(size,bold,heading=false) {ctx.font=(bold?'600 ':'400 ')+size+'px "'+(heading?fonts.heading:fonts.body)+'",Tahoma,sans-serif';}
    function text(value,x,top,{size=26,bold=false,color=palette.ink,heading=false,align='right',maxWidth,direction='rtl'}={}) {
      font(size,bold,heading);ctx.direction=direction;ctx.textBaseline='top';ctx.textAlign=align;
      ctx.fillStyle=color;ctx.fillText(QabasStudyName.isolated(value),x,top,maxWidth);
    }
    function imageAt(image,x,top,w,h,upscale=1) {
      const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight,upscale);
      const sw=image.naturalWidth*scale,sh=image.naturalHeight*scale;
      ctx.drawImage(image,x+(w-sw)/2,top,sw,sh);
      return sh;
    }
    function page() {
      ctx=pdf.page(width,height);
      const first=++pageCount===1;
      if (first) {
        imageAt(brand,right-94,margin,94,72);
        if (timss) {
          const pixelsPerUnit=300*595.28/(72*width);
          imageAt(timss,margin,margin,Math.min(110,timss.naturalWidth/pixelsPerUnit),70);
        }
        text('قَبَس للتعلّم',right-108,margin,{size:27,bold:true,heading:true});
        text(institution,right-108,margin+41,{size:20,color:palette.muted});
      } else {
        imageAt(brand,right-54,margin,54,42);
      }
      y=first?margin+83:margin;
      const titleSize=first?39:25;
      const titleInset=first?0:68;
      for(const part of lines(pageTitle,titleSize,body-titleInset,true,true)){
        text(part,right-titleInset,y,{size:titleSize,bold:true,heading:true});y+=first?53:34;
      }
      if(!first) y=Math.max(y,margin+43);
      if (first) for(const part of lines(details,22,body)){
        if(part) {text(part,right,y+4,{size:22,color:palette.muted});y+=32;}
      }
      y+=12;
      rect(margin,y,body,2,palette.gold);y+=19;
      if(activeQuestion) {
        const continuation=lines('تابع · '+activeQuestion,22,body-18,true);
        rect(margin,y,body,continuation.length*30+6,palette.infoBg);
        continuation.forEach((line,index)=>text(line,right-9,y+index*30+3,{size:22,bold:true,color:palette.info}));
        y+=continuation.length*30+13;
      }
    }
    function ensure(space) {if(y+space>bottom) page();}
    function lines(value,size,max,bold=false,heading=false) {
      font(size,bold,heading);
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
    function tableLayout({table:rows,matching,skills,plan,journey}) {
      const columns=Math.max(...rows.map(row=>row.length)),gap=matching?140:0;
      const widths=skills&&columns===8?[.24,.08,.09,.11,.07,.10,.21,.10].map(part=>body*part):
        plan&&columns===4?[.15,.22,.35,.28].map(part=>body*part):
        journey&&columns===4?[.36,.22,.14,.28].map(part=>body*part):
        Array(columns).fill((body-gap)/columns);
      const measured=rows.map((row,index)=>row.map((value,c)=>lines(value,22,widths[c]-20,index===0)));
      const heights=measured.map(row=>Math.max(1,...row.map(item=>item.length))*30+14);
      return {widths,gap,measured,heights};
    }
    function table(block) {
      const rows=block.table;
      if(!rows.length) return;
      const {widths,gap,measured,heights}=tableLayout(block);
      function draw(index) {
        const h=heights[index];let x=right;
        for (const [c,cell] of widths.entries()) {
          x-=cell;
          rect(x,y,cell,h,'#9fbab2');
          const tone=block.cellTones?.[index]?.[c];
          const background=tone?palette[QabasPrint.tone(tone)+'Bg']:index===0?palette.academic:index%2===0?'#f6f8f9':'#fff';
          rect(x+1,y+1,cell-2,h-2,background);
          measured[index][c]?.forEach((value,i)=>text(value,x+cell/2,y+7+i*30,{size:22,align:'center',
            bold:index===0,color:tone?palette[QabasPrint.tone(tone)]:palette.ink}));
          if(block.matching && index && rows[index][c]){
            ctx.beginPath();ctx.arc(c?x+cell+6:x-6,y+h/2,4,0,2*Math.PI);
            ctx.fillStyle=palette.ink;ctx.fill();
          }
          x-=gap;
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
    function heading(label,color) {
      ensure(58);
      rect(margin,y,body,44,color?palette[color+'Bg']:palette.academic);
      rect(right-3,y,3,44,color?palette[color]:palette.gold);
      text(label,right-16,y+5,{size:24,bold:true,heading:true,color:color?palette[color]:palette.ink});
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
    function imageSize(image) {
      const w=Math.min(body,Math.max(440,image.naturalWidth*1.5));
      return [w,Math.min(550,w*image.naturalHeight/image.naturalWidth)];
    }
    function optionRows(block,span=body) {
      const gap=12, rows=[];
      const columnWidth=block.compact?0:(span-gap*(block.columns-1))/block.columns;
      let cells=[], occupied=0;
      const nextRow=()=>{
        if (!cells.length) return;
        rows.push({cells,height:12+Math.max(34,...cells.map(item=>34*item.lines.length+(item.note?24:0)))});
        cells=[];occupied=0;
      };
      for (const option of block.options) {
        font(24,false);
        const cell=block.compact?Math.min(span,Math.max(88,Math.ceil(ctx.measureText(option.text).width)+56)):columnWidth;
        if (cells.length && occupied+gap+cell>span+.001) nextRow();
        occupied+=cell+(cells.length?gap:0);
        cells.push({...option,cell,lines:lines(option.text,24,cell-56)});
      }
      nextRow();
      return rows;
    }
    const writingStep=block=>block.lineStep||31;
    function badgeWidth(badge) {
      font(21,true);
      return Math.ceil(ctx.measureText(badge.text).width)+50;
    }
    function sourceTitleRows(block) {
      return block.text?lines(block.text,26,body-badgeWidth(block.sourceBadge)-24,block.bold):[''];
    }
    function drawSourceBadge(badge,x,top) {
      const ink=badge.official?palette.correct:palette.info;
      const fill=badge.official?palette.correctBg:palette.infoBg;
      const size=badgeWidth(badge);
      rect(x-size,top,size,31,fill);
      if (badge.icon) {
        const icon=badge.icon.cloneNode(true);
        icon.setAttribute('stroke',ink);
        ctx.drawImage(vector.svg(icon),x-25,top+6,18,18);
      }
      text(badge.text,x-28,top+1,{size:21,bold:true,color:ink});
    }
    function blockHeight(block) {
      if(block.sourceBadge) return 38*sourceTitleRows(block).length;
      if(block.metrics) return metricLayout(block).reduce((height,row)=>height+row.height+9,8);
      if(block.ring) return ringHeight(block.ring);
      if(block.division) return 70;
      if(block.table) return 12+tableLayout(block).heights.reduce((sum,height)=>sum+height,0);
      if(block.image) {
        const [w,h]=imageSize(block.image);
        return 14+block.image.naturalHeight*Math.min(w/block.image.naturalWidth,h/block.image.naturalHeight,2);
      }
      if(block.chips) return 41*Math.ceil(block.chips.length/block.columns)+8;
      if(block.writingLines) return writingStep(block)*block.writingLines+8;
      if(block.options) return optionRows(block).reduce((sum,row)=>sum+row.height,0);
      if(block.section) return 58;
      if(block.expandedPlace) return 54;
      if(block.equation) return 38;
      return lines(block.text,26,body-12,block.bold).length*38;
    }
    function circle(letter,x,top,correct) {
      ctx.beginPath(); ctx.arc(x,top+17,17,0,Math.PI*2);
      ctx.fillStyle=correct?palette.correctBg:palette.partialBg;ctx.fill();
      // Filling consumes the path in the PDF backend.
      ctx.beginPath();ctx.arc(x,top+17,17,0,Math.PI*2);
      ctx.strokeStyle=correct?palette.correct:palette.gold;
      ctx.lineWidth=2;ctx.stroke();ctx.lineWidth=1;
      font(23,true);ctx.direction='rtl';ctx.fillStyle=correct?palette.correct:palette.ink;
      ctx.fillCenteredText(letter,x,top+17);
    }
    const color=key=>palette[QabasPrint.tone(key)];
    const lessonGap=9, lessonPadding=13;
    function drawExpandedPlace(value,x,top,span,size) {
      const colors=QabasPrint.lessonColors.correct;
      font(size,true);
      ctx.direction='ltr';
      const width=Math.min(span,Math.ceil(ctx.measureText(value).width)+34);
      const center=x-span/2;
      ctx.roundedRect(center-width/2,top,width,size+17,8,colors.paper,colors.line);
      text(value,center,top+6,{size,bold:true,color:colors.ink,align:'center',direction:'ltr',maxWidth:width-26});
    }
    function lessonParts(blocks,span,size,accent) {
      return blocks.flatMap(part=>{
        if(part.expandedPlace)return [{height:size+26,draw:(x,top)=>drawExpandedPlace(part.expandedPlace,x,top,span,size+5)}];
        if (part.lessonStep) {
          const stepColor=part.verify?QabasPrint.lessonColors.correct:accent;
          const content=lessonParts(part.parts,span-42,size,stepColor);
          const height=Math.max(34,content.reduce((sum,item)=>sum+item.height,0))+7;
          return [{height,draw:(x,top)=>{
            if(part.verify) rect(x-span,top,span,height-4,stepColor.paper);
            circle(part.lessonStep,x-18,top,part.verify);
            let offset=top+2;
            for(const item of content){item.draw(x-42,offset);offset+=item.height;}
          }}];
        }
        if (part.image) {
          const height=Math.min(210,span*part.image.naturalHeight/part.image.naturalWidth);
          return [{height:height+8,draw:(x,top)=>imageAt(part.image,x-span,top,span,height,2)}];
        }
        if (part.options) return optionRows(part,span).map(row=>({height:row.height,draw:(rightEdge,top)=>{
          let x=rightEdge;
          for(const option of row.cells) {
            if(option.letter) circle(option.letter,x-19,top,false);
            option.lines.forEach((line,index)=>text(line,x-47,top+2+index*34,{size:24}));
            x-=option.cell+12;
          }
        }}));
        if (part.writingLines) return [{height:39,draw:(x,top)=>rect(x-Math.min(300,span),top+31,Math.min(300,span),1,palette.muted)}];
        if (part.table) return part.table.flatMap((cells,index)=>lessonParts([
          {text:cells.join('   |   '),bold:index===0}
        ],span,size,accent));
        const typeSize=part.equation?size+5:size;
        const bold=Boolean(part.equation||part.bold);
        return lines(part.text||'',typeSize,span,bold).map(line=>({
          height:typeSize+7,draw:(x,top)=>text(line,x,top,{size:typeSize,bold,
            color:bold?accent.ink:palette.ink,maxWidth:span})
        }));
      });
    }
    function lessonLayout(card,span,size) {
      const accent=QabasPrint.lessonColors[card.tone]||QabasPrint.lessonColors.concept;
      const inset=card.number||card.icon?43:0;
      const title=lines(card.title,27,span-2*lessonPadding-inset,true);
      const header=title.length*32+lessonPadding+6;
      const content=lessonParts(card.parts,span-2*lessonPadding,size,accent);
      const frame=header+lessonPadding;
      return {accent,title,header,content,frame,span,card,inset,height:frame+content.reduce((sum,item)=>sum+item.height,0)};
    }
    function drawLesson(layout,x,top,height) {
      const {accent,title,header,content,span,card,inset}=layout;
      rect(x-span,top,span,height,accent.paper);
      rect(x-span,top+height-1,span,1,accent.line);
      rect(x-4,top,4,height,accent.line);
      if(card.number) circle(card.number,x-lessonPadding-17,top+11,false);
      else if(card.icon) {
        const offset=x-lessonPadding-29;
        if(card.tone==='attention') {
          rect(offset+11,top+14,3,14,accent.ink);
          rect(offset+11,top+32,3,3,accent.ink);
        } else {
          rect(offset,top+14,25,21,accent.line);
          rect(offset+2,top+16,21,17,accent.paper);
          rect(offset+12,top+16,1,17,accent.ink);
        }
      }
      title.forEach((line,index)=>text(line,x-lessonPadding-inset,top+8+index*32,{size:27,bold:true,color:accent.ink}));
      let offset=top+header;
      for(const item of content) {item.draw(x-lessonPadding,offset);offset+=item.height;}
    }
    function lessonRowLayout(block) {
      const size=block.lessonGrade==='8'?24:25;
      const columns=block.lessonCards.length;
      const span=(body-(columns-1)*lessonGap)/columns;
      const row=block.lessonCards.map(card=>lessonLayout(card,span,size));
      const height=Math.max(...row.map(card=>card.height));
      return {height,row,span,size};
    }
    const lessonPageLimit=bottom-margin-120;
    function lessonRow(block) {
      const {height,row,span,size}=lessonRowLayout(block);
      if(height<=lessonPageLimit) {
        ensure(height+lessonGap);
        row.forEach((card,index)=>drawLesson(card,right-index*(span+lessonGap),y,height));
        y+=height+lessonGap;
        return;
      }
      for(const card of block.lessonCards) {
        const layout=lessonLayout(card,body,size);
        let content=[],height=layout.frame;
        const flush=()=>{
          ensure(height+lessonGap);
          drawLesson({...layout,content},right,y,height);
          y+=height+lessonGap;content=[];height=layout.frame;
        };
        for(const item of layout.content) {
          if(content.length && height+item.height>lessonPageLimit) flush();
          content.push(item);height+=item.height;
        }
        flush();
      }
    }
    function metricLayout(block) {
      const gap=9, cell=(body-gap*(block.columns-1))/block.columns;
      const rows=[];
      for(let i=0;i<block.metrics.length;i+=block.columns) {
        const cells=block.metrics.slice(i,i+block.columns).map(metric=>({
          tone:metric.tone,label:lines(metric.label,19,cell-23),value:lines(metric.value,26,cell-23,true),
          note:metric.note?lines(metric.note,18,cell-23):[]
        }));
        const height=Math.max(66,...cells.map(row=>12+row.label.length*24+row.value.length*31+row.note.length*23));
        rows.push({cell,gap,cells,height});
      }
      return rows;
    }
    function metricCells(block) {
      for(const row of metricLayout(block)) {
        ensure(row.height+9);
        row.cells.forEach((item,column)=>{
          const x=right-column*(row.cell+row.gap);
          rect(x-row.cell,y,row.cell,row.height,palette[item.tone+'Bg']||palette.infoBg);
          rect(x-3,y,3,row.height,color(item.tone));
          let offset=y+5;
          for(const [parts,size,step,bold] of [[item.label,19,24,false],[item.value,26,31,true],[item.note,18,23,false]]) {
            for(const part of parts) {
              text(part,x-11,offset,{size,bold,color:color(item.tone)});
              offset+=step;
            }
          }
        });
        y+=row.height+9;
      }
      y+=8;
    }
    function drawRing(ring) {
      const height=ringHeight(ring);
      ensure(height);
      const x=right-56,cy=y+54;
      ctx.lineWidth=8; ctx.strokeStyle=palette.emptyBg;
      ctx.beginPath();ctx.arc(x,cy,44,0,Math.PI*2);ctx.stroke();
      if(ring.value>0) {
        ctx.strokeStyle=color(ring.tone);
        ctx.beginPath();ctx.arc(x,cy,44,-Math.PI/2,-Math.PI/2+Math.PI*2*ring.value/100);ctx.stroke();
      }
      ctx.save();
      font(24,true);ctx.fillStyle=color(ring.tone);ctx.direction='ltr';ctx.textAlign='center';
      const value=QabasPrint.percent(ring.value);
      ctx.textBaseline='alphabetic';
      const {actualBoundingBoxAscent:ascent,actualBoundingBoxDescent:descent}=ctx.measureText(value);
      ctx.fillText(value,x,cy+(ascent-descent)/2);
      ctx.restore();
      const items=ring.summary?.length?ring.summary:[ring.label];
      let offset=ring.summary?.length?5:38;
      for(const [index,item] of items.entries()) {
        for(const row of lines(item,index===0?27:23,body-128,index===0)) {
          text(row,right-123,y+offset,{size:index===0?27:23,bold:index===0,color:index===0?color(ring.tone):palette.ink});
          offset+=31;
        }
      }
      y+=height;
    }
    const ringHeight=ring=>Math.max(116,12+(ring.summary||[]).reduce((n,item,i)=>
      n+31*lines(item,i===0?27:23,body-128,i===0).length,0));
    function firstHeight(block) {
      if(!block) return 0;
      if(block.table) return blockHeight({...block,table:block.table.slice(0,2)});
      if(block.metrics) return (metricLayout(block)[0]?.height??0)+9;
      if(block.options) return optionRows(block)[0]?.height||0;
      if(block.chips) return 41;
      return block.image||block.ring?blockHeight(block):Math.min(110,blockHeight(block));
    }
    function groupHeight(blocks,index) {
      let end=index+1;
      while(end<blocks.length&&!blocks[end-1].groupEnd&&!blocks[end].questionStart&&!blocks[end].section) end++;
      const height=12+blocks.slice(index,end).reduce((sum,part)=>sum+blockHeight(part),0);
      return height<=bottom-margin-180?height:Math.min(height,220);
    }
    page();
    if (report) { ensure(135); heading('بيانات البلاغ'); metadata(); }
    for (const [label,blocks] of groups) {
      if (label) {ensure(58+firstHeight(blocks[0]));heading(label);}
      for (const [i,block] of blocks.entries()) {
        if (block.questionStart) {
          activeQuestion=null;
          ensure(groupHeight(blocks,i));
          activeQuestion=block.questionTitle;
          rect(margin,y,body,1,'#aabcc3');y+=11;
        }
        if(block.answerLength) {
          const height=blocks.slice(i,i+block.answerLength).reduce((sum,part)=>sum+blockHeight(part),0);
          if(height<bottom-margin-180) ensure(height);
        }
        if (block.lessonReference) {
          const reference=lines(block.text,19,body-12);
          ensure(reference.length*24);
          reference.forEach(line=>{text(line,right,y,{size:19,color:palette.muted});y+=24;});
        } else if (block.lessonComparison) {
          const height=block.lessonComparison.reduce((sum,row)=>sum+lessonRowLayout(row).height+lessonGap,0);
          if(height<=lessonPageLimit) ensure(height);
          block.lessonComparison.forEach(lessonRow);
        } else if (block.lessonCards) {
          const next=blocks[i+1];
          if(next?.lessonReference) {
            const referenceHeight=lines(next.text,19,body-12).length*24;
            const height=lessonRowLayout(block).height+lessonGap+referenceHeight;
            if(height<=lessonPageLimit) ensure(height);
          }
          lessonRow(block);
        } else if (block.section) {
          ensure(58+(blocks[i+1]?.questionStart?groupHeight(blocks,i+1):firstHeight(blocks[i+1])));
          heading(block.text,block.tone);
        } else if(block.ring) drawRing(block.ring);
        else if(block.metrics) metricCells(block);
        else if(block.chips) {
          const gap=8, cell=(body-(block.columns-1)*gap)/block.columns;
          for(const [index,chip] of block.chips.entries()){
            const column=index%block.columns;
            if(column===0) ensure(41);
            const left=right-(column+1)*cell-column*gap;
            const state=QabasPrint.states[chip.state];
            rect(left,y,cell,35,state?.background||palette.academic);
            const ink=['empty','unverified'].includes(chip.state)?color('empty'):state?.color||palette.ink;
            if(block.legend) rect(left+cell-3,y,3,35,ink);
            text(chip.text,left+cell/2,y+4,{size:21,color:ink,align:'center'});
            if(column===block.columns-1||index===block.chips.length-1)y+=41;
          }
          y+=8;
        } else if(block.table) table(block);
        else if(block.division) {
          ensure(70);
          const x=width/2;
          text(block.division[0],x-14,y+14,{size:29});
          text(block.division[1],x+100,y+14,{size:29});
          rect(x,y+6,117,2,palette.ink);rect(x,y+6,2,43,palette.ink);y+=70;
        }
        else if(block.options) {
          const rows=optionRows(block);
          if(block.keepNext) ensure(rows[0].height+firstHeight(blocks[i+1]));
          for (const row of rows) {
            ensure(row.height);
            const highlighted=block.compact&&row.cells.every(option=>option.correct);
            if(highlighted) rect(margin,y,body,row.height-2,palette.correctBg);
            let x=right;
            for (const option of row.cells) {
              if(!highlighted&&(option.correct||option.selected))rect(x-option.cell,y,option.cell,row.height-2,option.correct?palette.correctBg:palette.infoBg);
              if(option.letter) circle(option.letter,x-19,y,option.correct);
              option.lines.forEach((line,j)=>text(line,x-47,y+2+j*34,{size:24,color:option.correct?palette.correct:palette.ink}));
              if(option.note) text(option.note,x-47,y+2+option.lines.length*34,{size:17,color:option.correct?palette.correct:palette.info});
              x-=option.cell+12;
            }
            y+=row.height;
          }
        } else if(block.writingLines) {
          const step=writingStep(block);
          ensure(block.writingLines*step+8);
          for(let i=0;i<block.writingLines;i++) {
            y+=step;rect(margin,y,body,1,palette.muted);
          }
          y+=8;
        } else if(block.image) {
          const [maxWidth,h]=imageSize(block.image);
          if(y+h+14>bottom) {page();if(label) heading('تابع '+label);}
          y+=imageAt(block.image,(width-maxWidth)/2,y,maxWidth,h,2)+14;
        } else if(block.expandedPlace) {
          ensure(54);drawExpandedPlace(block.expandedPlace,right,y,body,31);y+=54;
        } else if(block.equation) {
          ensure(38);text(block.text,right,y,{maxWidth:body});y+=38;
        } else if (block.sourceBadge) {
          const rows=sourceTitleRows(block);
          ensure(38*rows.length+(block.keepNext?firstHeight(blocks[i+1]):0));
          rows.forEach((row,index)=>{
            if (row) text(row,right,y,{size:26,bold:block.bold});
            if (!index) {
              font(26,block.bold);
              drawSourceBadge(block.sourceBadge,right-(row?Math.ceil(ctx.measureText(row).width)+16:0),y);
            }
            y+=38;
          });
        } else {
          const rows=lines(block.text,26,body-12,block.bold);
          ensure(Math.min(120,(rows.length+(block.bold?1:0))*38)+(block.keepNext?firstHeight(blocks[i+1]):0));
          const status=QabasPrint.states[block.state];
          for (const row of rows) {
            ensure(38);
            if(status||block.note) rect(margin,y,body,37,status?.background||(block.tone?palette[block.tone+'Bg']:palette.partialBg));
            text(row,right-(status||block.note?9:0),y,{size:26,bold:block.bold,color:status?.color||(block.tone?color(block.tone):palette.ink)});
            y+=38;
          }
        }
        if(block.groupEnd) activeQuestion=null;
      }
      y+=9;
    }
    for(let index=0;index<pageCount;index++) {
      QabasFooter.drawPage(pdf.switchToPage(index),{
        width,height,margin,index,count:pageCount,note:notes,ink:palette.ink,gold:palette.gold
      });
    }
    if(machineData)pdf.setReport(machineData);
    return pdf.finish();
  }
  function filenameOptions(report) {
    const from=label=>report.details.find(([name])=>name===label)?.[1];
    return {type:'بلاغ قَبَس',subject:from('المادة'),grade:from('الصف'),
      scope:[...new Set([report.type,from('معرّف السؤال'),report.reference].filter(Boolean))].join(' - ')};
  }
  const filename=report=>QabasPdfName.filename(filenameOptions(report));
  function print(report) {
    if(!report) return;
    const frame=document.createElement('iframe');
    frame.className='qr-print-frame';frame.title=title;
    const styles=['qabas-print.css?v=print-mark','qabas-footer.css','qabas-question-view.css','qabas-question-visuals.css','qabas-report.css']
      .map(path=>`<link rel="stylesheet" href="${new URL(path,base).href}">`).join('');
    frame.srcdoc=`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>${escape(filename(report).slice(0,-4))}</title>
      ${styles}<style>${QabasFooter.nativeRules('qabas-report')} body{page:qabas-report;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>${preview(report).outerHTML}</html>`;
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
  globalThis.QabasReportPdf=Object.freeze({preview,create,documentPdf,filename,filenameOptions,print});
})();
