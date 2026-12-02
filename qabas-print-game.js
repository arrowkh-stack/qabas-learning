/* Local PDF engine for QABAS educational games. */
(() => {
  const {palette,states,fonts,credit,institution,digits} = QabasPrint;
  const logoData = {qabas:'data:image/webp;base64,UklGRswFAABXRUJQVlA4IMAFAACQIQCdASp0AHQAPkUgjUSioiGSiZ2gKAREsYBqCMbfZ5L1l/vP4A/G745fzP7QPOiRL1zcpPaA+2b3AP0z6S3mA/Zz+q+0Z/iPVD6AH9V/yvWL+gb+2PpifuF8KX7b+lJqq/lHqLZCZtD+k4QZTZdJ3N3oBptsJz7bvia/4v8r55fyb+//9v3Cv5f/b/9twIn7JGPIxTbgFYQHBLtcBFY1y1a/iz+sRtt18XKiNt7nxO5jjclP8Yiwtndp0nEeKFVR3xvNySdBn6HmGP+4NzUqRTjH2twDQJralv19C0uAsFCIg1oDSHXJ7aLXnslr1x3ADpof+QtcXvdJrvKfaOHjNnvmckHTdb47zl8pNkSDnGPbTrKAAP72vgN1OW2u/9MW//GLf/jEL2S98LAFAAGKMfNHwJNrewx28e80a2N+qhhTALFBQl9ksgSyetJn46aGt1xhqquHM/w0s8FSdti/D34rypOOccvkNsKMWg5nP68AP/S/r4ZaD/7ENpcI1KPDj6nIO0fHGFHRHeHoeKiHOfbtDQj7XnTKXMoCp1XXer8/wCXAUxVTDEYVsJwjHWmSg8fqxvBB8xUE/MreSnlrppV1x8lri66olj7Um35DCTtOUiBzOCVYTAikf3MvpKZxMeu3BbpJw7YgLnzuNfxt61QAbrQQpcJFaui0l2U+Z1wAFFZZ5EHDCF48zDlxbggBKMHrjCHME7ENaoIgF+9D6LUGxpbXqQ69v5glOPyDSGSzzant3PIrHbBoIrCFsyR5cbGourqi1KLxsgQVc9IRQ9DNPBhIWzmr8KGpYR/EXy4VbapuGy8YROFi/iZ+TbsGdmGJoh+8+q18iyjLEeOTDhGr/duiXwx4lXigB7DtMp4peVPpiHZEMmJ0xzGDCsyN3avNp4EFNwJ3TMbQl6BIJTP0utJZ4/5q9OH/9JUW7o1FKEnrT/wUCC/0Lzcq/RkwBnLuH5zyEeEKXR/kDNbB1AwzNRYaEQrDlXqZFffJS90vk6y9HhE20HQr9KRrZuWIYsAeXNXsuxrYowo1hLX/hbY7KgwnmmsMydr+5J7IIXF1UIEa8kN+ZxFMo+r1s7BgvJPbasX0vo9aIKCs7huR7k90CwjE0iqA+PN8z2Wrn40/cfFYm3Fgmyx05PgqVsnWKSpzyCl9fxMtiZd0ssbCRVGFmdVYJ4OOSMrsN7s+7pJLYqsPcDMEInZLEWfN/H0IIzCpE//sL+eBUd1QNYSr1b5dh2avkTe1UUBnoHbkWV+CAEkLxQy2cfAT+jrrEpt7AP/GM9kXGrQN+89BBiAQxQZ2IajQ7NntUOVziwsp5ThGQluQmfsDCBQt+D2dbHr8AQ0uOqcKc+Is+3xEfI4603wTx113U/Oxfzxl/GqmeYynN28FNpAllW/hfDx6/uVk+cEBTnZJGt7UKlmYLro/emzMPr56rngh55vDcHYqAVRIaft+CZJvMyW3J0S7ukc4Y7ciJ/Q++hGHTkl+ioKxH+/Vc3xq2V9zeNgveJ8tGO60KcLQQNl3em/VLxljb+cBUCz22GHrd/W+xAuLvYS1Bf7oXfVSaYMzgNPr8SZ9b4R3dyFGEfUH6x1GVZh4FTl+davRh6AfrM3QXNRDVekdfWIbV6QCw1N193u8FsQt0/d48pDuPaCEnoIJsKN1LLsjvWPeD378GjGCrl5Ycq6X4SloCD5mKIobA245dksJHfB7Rdqa1Vq9a9BqjO/4rA79lf7uz9ccJaL5C97Rj/VRYQYPTnh2AxjHv/w7Gc0/clBemVYVMJtaWucGlV586mYguTQinLwOhR2cTVccDPuTvPbDzlWOfo3zAaRr6OwKQstV+xZnaj61LYnJW8DH3ZfOuFll2DLZbRfN0rqKvYvgn+DUY0AjH5WrojeWqhB70ABrX+hEqvSdOEwBMdcF+nPNNj7uem5vKQkVXJHQRenxiBjm6pXYekC9sYAAAAAAAA==',timss:'data:image/webp;base64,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'};

  async function images() {
    return Promise.all(Object.values(logoData).map(async source=>{
      const image=new Image();
      image.src=source;
      await image.decode();
      return image;
    }));
  }

  async function visualForPdf(markup) {
    const template=document.createElement('template');
    template.innerHTML=markup?QabasQuestionVisuals.game(markup):'';
    const svg=template.content.querySelector('svg');
    if (svg) {
      const [, ,width,height]=(svg.getAttribute('viewBox') || '0 0 280 140').trim().split(/[\s,]+/).map(Number);
      svg.setAttribute('width',width*3);
      svg.setAttribute('height',height*3);
      svg.setAttribute('font-family','Arial, sans-serif');
      svg.setAttribute('font-size',svg.getAttribute('font-size') || '14');
      svg.setAttribute('fill',svg.getAttribute('fill') || '#173e43');
      svg.removeAttribute('style');
      const image=new Image();
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
      await image.decode();
      const role=template.content.querySelector('[data-media-role]')?.dataset.mediaRole;
      const layout=QabasMediaLayout.profile('chart',{mediaRole:role});
      const scale=Math.min(3,layout.printMm*5.9/width,(layout.maxHeightMm || 110)*5.9/height);
      return {image,width:width*scale,height:height*scale};
    }
    const table=template.content.querySelector('table');
    if (table) return {rows:Array.from(table.rows,row=>Array.from(row.cells,cell=>cell.textContent.trim()))};
    const column=template.content.querySelector('.math4-column');
    if (column?.classList.contains('math4-division')) {
      return {division:[column.firstElementChild.textContent,column.lastElementChild.textContent]};
    }
    if (column) return {column:[...column.querySelectorAll('.math4-place-row')].map(row=>[...row.children].map(cell=>cell.textContent))};
    return null;
  }

  async function gamePdf(report) {
    const [[logo,timss],,visuals]=await Promise.all([images(),QabasPrint.ready(),Promise.all(report.records.map(row=>visualForPdf(row.visual)))]);
    const width=1240,height=1754,margin=83,right=width-margin,bottom=height-115;
    const pages=[];
    let context,y;

    const rect=(x,top,w,h,color)=>{context.fillStyle=color;context.fillRect(x,top,w,h);};
    function font(size,bold,heading=false) {
      context.font=(bold?'600 ':'400 ')+size+'px "'+(heading?fonts.heading:fonts.body)+'",Tahoma,sans-serif';
    }
    function text(value,x,top,{size=25,color=palette.ink,bold=false,align='right',heading=false}={}) {
      font(size,bold,heading);
      context.fillStyle=color;
      context.direction='rtl';
      context.textAlign=align;
      context.textBaseline='top';
      context.fillText(QabasStudyName.isolated(digits(value)),x,top);
    }
    function wrap(value,size,bold=false,limit=right-margin) {
      font(size,bold);
      return QabasStudyName.nonbreaking(digits(value)).split('\n').flatMap(paragraph=>{
        const lines=[];
        let line='';
        for (const word of paragraph.split(/[^\S\u00a0]+/)) {
          if (line && context.measureText(line+' '+word).width>limit) {
            lines.push(line);line=word;
          } else line+=(line?' ':'')+word;
        }
        lines.push(line);
        return lines;
      });
    }
    function logoAt(image,x,top,w,h) {
      const scale=Math.min(w/image.width,h/image.height);
      context.drawImage(image,x+(w-image.width*scale)/2,top,image.width*scale,image.height*scale);
    }
    function page() {
      const first=!pages.length;
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      context=canvas.getContext('2d');
      pages.push(canvas);
      rect(0,0,width,height,'#fff');
      logoAt(logo,right-59,margin,59,59);
      logoAt(timss,margin,margin,70,59);
      text('قَبَس للتعلّم',right-70,margin,{size:first?27:23,bold:true,heading:true});
      if (first) text(institution,right-70,margin+35,{size:19,color:palette.muted});
      text('تقرير أداء لعبة تعليمية',right,margin+(first?69:59),{size:first?40:24,bold:true,heading:true});
      text(report.game+' | الرياضيات – الصف الرابع | '+QabasStudyName.name,right,margin+(first?128:95),{size:first?25:20,color:palette.muted});
      y=margin+(first?154:117);
      rect(margin,y,right-margin,2,palette.gold);y+=19;
    }
    function ensure(space) { if (y+space>bottom) page(); }
    function paragraph(value,options={}) {
      const {size=25,bold=false,color=palette.ink,background}=options;
      const lines=wrap(value,size,bold,right-margin-(background?24:0));
      for (const line of lines) {
        ensure(size+10);
        if (background) rect(margin,y,right-margin,size+8,background);
        text(line,right-(background?12:0),y+2,{size,bold,color});
        y+=size+8;
      }
      y+=4;
    }
    function heading(title) {
      ensure(96);
      rect(margin,y,right-margin,43,palette.ink);
      text(title,right-12,y+6,{size:23,bold:true,heading:true,color:'#fff'});
      y+=49;
    }
    function drawQuestionVisual(visual) {
      if (!visual) return;
      if (visual.image) {
        ensure(visual.height+12);
        context.drawImage(visual.image,(width-visual.width)/2,y,visual.width,visual.height);
        y+=visual.height+10;
      } else if (visual.rows?.length) {
        const columns=Math.max(...visual.rows.map(row=>row.length));
        const tableWidth=Math.min(right-margin,Math.max(520,columns*185));
        const cellWidth=tableWidth/columns;
        visual.rows.forEach((row,index)=>{
          const cells=row.map(label=>wrap(label,22,index===0,cellWidth-24));
          const h=28*Math.max(...cells.map(lines=>lines.length))+10;
          ensure(h+4);
          cells.forEach((lines,i)=>{
            const x=(width+tableWidth)/2-(i+1)*cellWidth;
            rect(x,y,cellWidth,h,'#819f96');
            rect(x+1,y+1,cellWidth-2,h-2,index===0?palette.academic:'#fff');
            lines.forEach((value,j)=>text(value,x+cellWidth/2,y+4+j*28,{size:22,bold:index===0,align:'center'}));
          });
          y+=h;
        });
        y+=10;
      } else if (visual.division) {
        const x=width/2;
        ensure(62);
        text(visual.division[0],x-12,y+12,{size:30});
        text(visual.division[1],x+95,y+12,{size:30});
        rect(x,y+5,112,3,palette.ink);
        rect(x,y+5,3,44,palette.ink);
        y+=62;
      } else if (visual.column?.length) {
        const grid=visual.column;
        const left=(width-grid[0].length*29)/2;
        ensure(grid.length*34+12);
        grid.forEach((row,j)=>row.forEach((label,i)=>text(label,left+i*29+14,y+j*34,{size:29,align:'center'})));
        y+=grid.length*34;
        rect(left,y,grid[0].length*29,3,palette.ink);
        y+=12;
      }
    }
    page();
    paragraph('اسم الطالب: '+report.name,{bold:true});
    paragraph('الصف والشعبة: '+report.section+' | التاريخ: '+report.date);
    paragraph('المحطات: '+report.stages);
    paragraph('نوع الجولة: '+report.mode+' | '+QabasQuestionSources.label(report.questionSource));
    paragraph('حالة المحاولة: '+report.outcome,{bold:true});
    heading('ملخص الأداء');
    const gap=10,columns=4,cell=(right-margin-gap*(columns-1))/columns;
    for (let start=0;start<report.metrics.length;start+=columns) {
      ensure(73);
      report.metrics.slice(start,start+columns).forEach(([value,label],index)=>{
        const x=right-(index+1)*cell-index*gap;
        rect(x,y,cell,64,palette.academic);
        text(value,x+cell/2,y+5,{size:31,bold:true,align:'center'});
        text(label,x+cell/2,y+39,{size:18,color:palette.muted,align:'center'});
      });
      y+=73;
    }
    paragraph(report.coverage,{color:palette.muted});
    heading('المهارات المعرفية – الجولة الأولى');
    report.skills.forEach(([label,value])=>paragraph(label+': '+value,{size:24}));
    heading('التوصية التعليمية');
    paragraph(report.recommendation);
    paragraph('الإتقان النهائي: '+report.mastery,{bold:true});
    heading('سجل جميع الاستجابات');
    if (!report.records.length) paragraph('لا توجد استجابات مسجلة.');
    report.records.forEach((record,index)=>{
      const state=states[record.status];
      const question=QabasQuestionView.label(index+1)+' — '+QabasQuestionView.prompt(record.prompt);
      const student='إجابة الطالب: '+(record.student || state.label);
      const answer='الإجابة الصحيحة: '+record.answer;
      const feedback='التغذية الراجعة: '+record.feedback;
      const lineCount=wrap(question,25,true).length+wrap(student,24,false,right-margin-24).length+
        (record.status==='correct'?0:wrap(answer,24,false,right-margin-24).length)+wrap(feedback,23).length;
      ensure(Math.min(260,42+lineCount*34));
      const top=y, pageIndex=pages.length;
      text(state.symbol+' '+state.label+' | '+record.skill,right-13,y+3,{size:21,color:state.color,bold:true});
      y+=36;
      paragraph(question,{bold:true});
      if (record.instruction) paragraph(record.instruction,{size:22,color:palette.muted});
      drawQuestionVisual(visuals[index]);
      paragraph(student,{size:24,color:state.color,background:state.background});
      if (record.status!=='correct') paragraph(answer,{size:24,color:palette.correct,background:palette.correctBg});
      paragraph(feedback,{size:23,color:palette.muted});
      if (pages.length===pageIndex && y>=top) rect(right-2,top,2,y-top,state.color);
      y+=8;
    });
    paragraph('تقرير تدريبي محلي. نتائج اللعبة مستقلة عن نتائج دراسة TIMSS الرسمية.',{size:20,color:palette.muted});
    pages.forEach((canvas,index)=>{
      context=canvas.getContext('2d');
      rect(margin,height-margin-12,right-margin,2,palette.gold);
      text(credit,right,height-margin,{size:18,color:palette.muted});
      text('صفحة '+(index+1)+' من '+pages.length,margin,height-margin,{size:18,color:palette.muted,align:'left'});
    });
    return encodePdf(pages,width,height);
  }

  function encodePdf(pages,width,height) {
    const encoder=new TextEncoder(),parts=[],offsets=[0];
    let length=0;
    const put=value=>{
      const bytes=typeof value==='string'?encoder.encode(value):value;
      parts.push(bytes);length+=bytes.length;
    };
    const object=(id,write)=>{
      offsets[id]=length;put(id+' 0 obj\n');write();put('\nendobj\n');
    };
    put('%PDF-1.4\n');
    object(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
    object(2,()=>put('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>'));
    pages.forEach((canvas,index)=>{
      const id=3+index*3;
      const bytes=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',0.94).split(',')[1]),character=>character.charCodeAt(0));
      object(id,()=>put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>'));
      object(id+1,()=>{
        put('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');
        put(bytes);put('\nendstream');
      });
      const stream='q 595.28 0 0 841.89 0 0 cm /Im Do Q\n';
      object(id+2,()=>put('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'));
    });
    const xref=length;
    put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for (let i=1;i<offsets.length;i++) put(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
    put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
    return new Blob(parts,{type:'application/pdf'});
  }
  function gamePrintContent(report) {
    const {escape,status}=QabasPrint;
    const section=document.createElement('section');
    section.className='qprint-game-content';
    section.innerHTML=`<div class="qprint-game-meta">
      <p><b>اسم الطالب</b> ${escape(report.name)} | <b>الصف والشعبة</b> ${escape(report.section)} | <b>التاريخ</b> ${escape(report.date)}</p>
      <p><b>المحطات</b> ${escape(report.stages)} | <b>نوع الجولة</b> ${escape(report.mode)} | <b>الحالة</b> ${escape(report.outcome)} | ${QabasQuestionSources.label(report.questionSource)}</p></div>
      <h2 class="qprint-section">ملخص الأداء</h2><dl class="qprint-game-metrics">${report.metrics.map(([value,label])=>`<div><dt>${escape(label)}</dt><dd>${digits(value)}</dd></div>`).join('')}</dl>
      <p>${escape(report.coverage)}</p>
      <h2 class="qprint-section">المهارات المعرفية – الجولة الأولى</h2><p>${report.skills.map(([label,value])=>escape(label)+' '+digits(value)).join(' | ')}</p>
      <h2 class="qprint-section">التوصية التعليمية</h2><p>${escape(report.recommendation)}</p><p><b>الإتقان النهائي</b> ${digits(report.mastery)}</p>
      <h2 class="qprint-section">سجل جميع الاستجابات</h2>${report.records.length?report.records.map((row,index)=>`
      <article class="qprint-game-record ${row.status}"><h3>${QabasQuestionView.number(index+1)} | ${escape(row.skill)} ${status(row.status)}</h3>
        <p><b>${escape(QabasQuestionView.prompt(row.prompt))}</b></p>${row.instruction?`<p class="qabas-question-instruction">${escape(row.instruction)}</p>`:''}${row.visual?`<div class="qprint-game-visual">${QabasQuestionVisuals.game(row.visual)}</div>`:''}
        <p class="qprint-state-line ${row.status}"><b>إجابة الطالب</b> ${escape(row.student || states[row.status].label)}</p>
        ${row.status==='correct'?'':`<p class="qprint-state-line correct"><b>الإجابة الصحيحة</b> ${escape(row.answer)}</p>`}
        <p><b>التغذية الراجعة</b> ${escape(row.feedback)}</p></article>`).join(''):'<p>لا توجد استجابات مسجلة.</p>'}
      <p>تقرير تدريبي محلي. نتائج اللعبة مستقلة عن نتائج دراسة TIMSS الرسمية.</p>`;
    return section;
  }
  globalThis.qabasGamePrintContent=gamePrintContent;
  globalThis.qabasGamePdf=gamePdf;
})();
