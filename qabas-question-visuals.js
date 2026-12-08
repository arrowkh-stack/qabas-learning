/* Shared scale and presentation for visuals that carry question information. */
(() => {
  const ink='#173e43', highlight='#17665d';
  const digits=value=>QabasStudyName.transform(value,
    part=>part.replace(/[0-9]/g,n=>'٠١٢٣٤٥٦٧٨٩'[n]).replace(/(\d|[٠-٩])\.(?=[٠-٩])/g,'$1٫'),
    QabasStudyName.isolated(QabasStudyName.name));
  const escape=value=>String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const names={axis:'خط الأعداد','raster-axis':'خط الأعداد',dot:'التمثيل بالنقاط',table:'جدول السؤال',chart:'الرسم البياني',drawing:'شبكة الرسم',diagram:'شكل السؤال',source:'صورة السؤال من المرجع'};

  function frame(kind,content,{min=0,ideal=0,zoom=false,media}={}) {
    const layout=QabasMediaLayout.profile(kind,media);
    return '<div class="qvisual qvisual-'+kind+'" data-question-visual="'+kind+'"'+QabasMediaLayout.attrs(layout)+'>'+
      (zoom && layout.zoom?zoomButton():'')+
      '<div class="qvisual-scroll" role="region" aria-label="'+(names[kind] || names.diagram)+'"'+
      (min?' tabindex="0" style="--qvisual-min:'+min+'px'+(ideal?';--qvisual-ideal:'+ideal+'px':'')+'"':'')+'>'+content+'</div></div>';
  }

  function zoomButton() {
    return '<button class="qvisual-zoom" type="button" aria-haspopup="dialog" data-visual-zoom>تكبير الرسم</button>';
  }

  function axis({labels,above={},points=[],dotCounts=[],leftArrow=false,rightArrow=true,fractions=false},alt) {
    const longest=Math.max(1,...labels.map(value=>String(value ?? '').length));
    const step=Math.max(46,Math.min(88,18+longest*11));
    const width=Math.max(300,step*Math.max(1,labels.length-1)+72);
    const stack=Math.max(0,...dotCounts);
    const top=Math.max(34,19+stack*13);
    const height=top+(fractions?55:39);
    const position=i=>36+(width-72)*i/Math.max(1,labels.length-1);
    const line=(x1,y1,x2,y2,width,color=ink)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
    const text=(x,y,label,color=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle">'+escape(digits(label))+'</text>';
    const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+highlight+'" stroke="'+ink+'" stroke-width="1.2"/>';
    let markup=line(10,top,width-10,top,2.5);
    if (rightArrow) markup+=line(width-19,top-6,width-10,top,2.5)+line(width-19,top+6,width-10,top,2.5);
    if (leftArrow) markup+=line(19,top-6,10,top,2.5)+line(19,top+6,10,top,2.5);
    labels.forEach((value,i)=>{
      const x=position(i);
      const label=String(value ?? '');
      const fraction=fractions && /^([0-9٠-٩]+)\/([0-9٠-٩]+)$/.exec(label);
      markup+=line(x,top-7,x,top+7,1.8);
      if (fraction) markup+=text(x,top+25,fraction[1])+line(x-9,top+29,x+9,top+29,1.5)+text(x,top+47,fraction[2]);
      else if (label==='□') markup+='<rect x="'+(x-9)+'" y="'+(top+13)+'" width="18" height="18" fill="white" stroke="'+ink+'" stroke-width="1.8"/>';
      else if (label) markup+=text(x,top+26,label);
      if (above[i]) markup+=text(x,top-15,above[i],highlight);
      if (points.includes(i)) markup+=circle(x,top,4.5);
      for (let count=0;count<(dotCounts[i] || 0);count++) markup+=circle(x,top-17-count*13,4.6);
    });
    const kind=dotCounts.length?'dot':'axis';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" class="qvisual-axis-svg" role="img" dir="ltr" viewBox="0 0 '+width+' '+height+
      '" aria-label="'+escape(alt || names[kind])+'" font-family="Arial, sans-serif" font-size="17" font-weight="700">'+markup+'</svg>';
    return frame(kind,svg,{min:width,ideal:width});
  }

  const sourceAxes={
    'timss4math-source-memo2-spatial-7':{labels:['١٠','١٥','٢٠','٢٥','٣٠','٣٥','٤٠','٤٥','٥٠'],rightArrow:false},
    'timss4math-source-memo2-spatial-8':{labels:['ك','ل','ز','و','هـ','د','ج','ب','أ']},
    'timss4math-source-memo2-spatial-9':{labels:['٠','','','٣','','','','□','']},
    'timss4math-source-memo2-spatial-10':{labels:['٠','','','١٢','','','','□','']},
    'timss4math-source-memo2-decimals-9':{labels:['','٢','','','','','٣',''],above:{0:'أ',5:'ب'},leftArrow:true},
    'timss4math-source-memo2-decimals-10':{labels:['٨','','','','','٩'],above:{2:'ن'},leftArrow:true},
    'timss8math-source-g8-digital-028-06':{labels:['٢٧','','','','ك','٢٨'],rightArrow:false}
  };

  function sourceAxis(id,description) {
    return Object.hasOwn(sourceAxes,id)?axis(sourceAxes[id],description):'';
  }

  // Keep the source values, category order and grid intervals.
  const pineSchool={title:'مدرسة الصنوبر',labels:['١','٢','٣','٤','٥','٦'],values:[20,25,20,25,30,25],
    maximum:35,step:5,xLabel:'الصف',yLabel:'عدد التلاميذ',fill:'#b3bdc1'};
  const flavors=['مانجو','فراولة','فانيليا','شوكولاتة'];
  const sourceBarCharts={
    'timss4math-source-memo1-data-8':[
      {title:'العدد المباع',labels:['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'],values:[25,20,30,15,35],
        maximum:45,step:5,labelStep:10,xLabel:'الأيام',yLabel:'عدد العلب',fill:'#a4a9ab'}
    ],
    'timss4math-source-memo1-data-9':[pineSchool],
    'timss4math-source-memo1-data-11':[
      {title:'اختيار الزهور',labels:['زهرة الربيع','السوسن','الزنبق','الورد','التوليب'],values:[4,5,3,7,9],
        maximum:10,step:1,yLabel:'عدد الطلاب',fill:'#b3b4b6'}
    ],
    'timss4math-source-memo1-data-19':[pineSchool],
    'timss4math-source-memo1-data-17':[
      {title:'مبيعات الآيس كريم في المتجر ب',labels:flavors,values:[40,50,30,20],maximum:50,step:10,xLabel:'النكهة',fill:'#3869af'},
      {title:'مبيعات الآيس كريم في المتجر أ',labels:flavors,values:[20,70,80,60],maximum:90,step:10,xLabel:'النكهة',fill:'#3869af'}
    ],
    'timss4math-source-memo1-data-18':[
      {title:'أقلام المعلم',labels:['أزرق','أحمر','أسود'],values:[10,16,8],maximum:20,step:2,labelStep:4,
        xLabel:'عدد الأقلام',yLabel:'لون الأقلام',fill:'#a4a9ab',horizontal:true}
    ]
  };
  const sourceLineCharts={
    'timss4math-source-memo1-data-20':{
      labels:[0,1,2,3,4,5,6,7,8],values:[0,15,30,45,60,75,90],maximum:105,step:15,
      xLabel:'الأيام',yLabel:'الصفحات المقروءة',dashed:true,emphasizeTicks:true
    },
    'timss4math-source-memo1-data-21':{
      labels:[0,8,16,24,32,40,48],values:[0,1,2,3],maximum:7,step:1,
      xLabel:'عدد الصفحات',yLabel:'الأيام',dashed:true
    },
    'timss4math-source-memo1-data-22':{
      title:'المعدل الشهري لاستهلاك الفرد للوقود خلال عام ٢٠٠٠',
      labels:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
      values:[150,300,270,300,90,150,200,100,150,200,270,250],maximum:330,step:30,
      xLabel:'الشهر',yLabel:'استهلاك الفرد (لتر)',inset:true
    }
  };

  const chartText=(value,x,y,anchor='middle',extra='')=>
    '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+extra+'>'+escape(value)+'</text>';
  const chartGrid=path=>'<path d="'+path+'" stroke="#9daeb0" stroke-width=".8"/>';
  const chartAxes=path=>'<path d="'+path+'" fill="none" stroke="'+ink+'" stroke-width="1.7"/>';
  const chartBar=(x,y,width,height,fill,value)=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+
    '" fill="'+fill+'" stroke="'+ink+'" stroke-width=".9" data-bar-value="'+value+'"/>';
  const chartSvg=(title,width,height,content,attributes='')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+
    '" role="img" aria-label="'+escape(title)+'" font-family="Tahoma, Arial, sans-serif" font-size="15" fill="'+ink+'" '+attributes+'>'+content+'</svg>';

  function horizontalBars(chart) {
    const left=78,right=306,top=33,bottom=139;
    const position=value=>left+(right-left)*value/chart.maximum;
    let content=chartText(chart.title,160,20,'middle','font-weight="700"');
    for(let tick=0;tick<=chart.maximum;tick+=chart.step){
      const x=position(tick);
      content+=chartGrid('M'+x+' '+top+'V'+bottom);
      if(tick && tick%chart.labelStep===0) content+=chartText(digits(tick),x,bottom+17);
    }
    chart.labels.forEach((label,index)=>{
      const y=top+(bottom-top)*(index+.5)/chart.labels.length;
      content+=chartText(label,left-9,y+5,'end');
      content+=chartBar(left,y-9,position(chart.values[index])-left,18,chart.fill,chart.values[index]);
    });
    return content+chartAxes('M'+left+' '+top+'V'+bottom+'H'+right)+chartText(chart.xLabel,190,178)+
      chartText(chart.yLabel,15,86,'middle','transform="rotate(-90 15 86)"');
  }

  function referenceBarChart(chart) {
    const attributes='data-chart-maximum="'+chart.maximum+'" data-chart-step="'+chart.step+'"';
    if(chart.horizontal) return chartSvg(chart.title,320,187,horizontalBars(chart),attributes);
    const left=55,right=307,top=30,bottom=chart.yLabel && chart.step!==1?142:157;
    const width=(right-left)/chart.labels.length;
    const y=value=>bottom-(bottom-top)*value/chart.maximum;
    let content=chartText(chart.title,160,20,'middle','font-weight="700"');
    for(let tick=0;tick<=chart.maximum;tick+=chart.step){
      content+=chartGrid('M'+(left-4)+' '+y(tick)+'H'+right);
      if(tick%(chart.labelStep || chart.step)===0) content+=chartText(digits(tick),left-9,y(tick)+4,'end','direction="ltr" font-size="13"');
    }
    for(const [index,label] of chart.labels.entries()){
      const x=left+width*(index+.5), value=chart.values[index];
      content+=chartBar(x-width*.24,y(value),width*.48,bottom-y(value),chart.fill,value);
      const rows=label.length>8 && width<55?label.split(' '):[label];
      rows.forEach((row,i)=>{content+=chartText(row,x,bottom+18+i*16);});
    }
    content+=chartAxes('M'+left+' '+top+'V'+bottom+'H'+right);
    if(chart.xLabel) content+=chartText(chart.xLabel,181,bottom+36);
    if(chart.yLabel) content+=chartText(chart.yLabel,16,86,'middle','transform="rotate(-90 16 86)"');
    return chartSvg(chart.title,320,bottom+43,content,attributes);
  }

  function referenceLineChart(chart,width) {
    const left=54,right=width-11,top=chart.title?31:12,bottom=169;
    const pitch=(right-left)/(chart.labels.length-(chart.inset?0:1));
    const x=i=>left+(i+(chart.inset ? .5 : 0))*pitch;
    const y=value=>bottom-(bottom-top)*value/chart.maximum;
    const tickWeight=chart.emphasizeTicks?' font-weight="700"':'';
    let content=chart.title?chartText(chart.title,width/2,19,'middle','font-weight="700"'):'';
    for(let tick=0;tick<=chart.maximum;tick+=chart.step){
      content+=chartGrid('M'+left+' '+y(tick)+'H'+right);
      content+=chartText(digits(tick),left-8,y(tick)+4,'end',
        (chart.emphasizeTicks?'font-size="15"':'font-size="13"')+tickWeight);
    }
    chart.labels.forEach((label,i)=>{
      content+=chartGrid('M'+x(i)+' '+top+'V'+bottom);
      if(chart.inset) content+=chartGrid('M'+(x(i)+pitch/2)+' '+top+'V'+bottom);
      content+=chartText(digits(label),x(i),bottom+17+(chart.inset && i%2?15:0),'middle',tickWeight);
    });
    content+=chartAxes('M'+left+' '+top+'V'+bottom+'H'+right);
    if(chart.inset)content+=chartAxes('M'+(left-4)+' '+(top+7)+'L'+left+' '+top+'L'+(left+4)+' '+(top+7)+
      'M'+(right-7)+' '+(bottom-4)+'L'+right+' '+bottom+'L'+(right-7)+' '+(bottom+4));
    content+=chartText(chart.xLabel,(left+right)/2,chart.inset?222:207);
    content+=chartText(chart.yLabel,15,100,'middle','transform="rotate(-90 15 100)"');
    const pointX=i=>x(i+(chart.offset || 0));
    content+='<polyline fill="none" stroke="#285e98" stroke-width="2.4"'+(chart.dashed?' stroke-dasharray="5 4"':'')+
      ' points="'+chart.values.map((value,i)=>pointX(i)+','+y(value)).join(' ')+'"/>';
    if(chart.dashed || chart.markers) chart.values.forEach((value,i)=>{
      content+='<circle cx="'+pointX(i)+'" cy="'+y(value)+'" r="3.5" fill="#285e98"/>';
    });
    return chartSvg(chart.title || chart.yLabel+' بحسب '+chart.xLabel,width,chart.inset?230:214,content,'data-source-line-chart');
  }

  function bookSalesRepresentations() {
    const values=[48,67,75,84,90,100];
    const total=values.reduce((sum,value)=>sum+value,0);
    const colors=['#3a6eb3','#e68035','#a7a8ac','#e6af19','#4f93be','#699a46'];
    const edge=angle=>[55+48*Math.sin(angle),55-48*Math.cos(angle)].join(' ');
    let progress=0;
    const sectors=values.map((value,i)=>{
      const start=2*Math.PI*progress/total;
      progress+=value;
      return '<path d="M55 55L'+edge(start)+'A48 48 0 0 1 '+edge(2*Math.PI*progress/total)+
        'Z" fill="'+colors[i]+'" stroke="#fff" stroke-width="1.4"/>';
    }).join('');
    const pie=chartSvg('قطاعات دائرية',110,110,sectors,'data-book-sales-pie');
    const line=referenceLineChart({
      labels:[0,1,2,3,4,5,6,7],values,maximum:120,step:20,offset:1,markers:true,xLabel:'اليوم',yLabel:'عدد الكتب المباعة'
    },350);
    const tallyRows=values.map((value,i)=>{
      const groups=Array.from({length:Math.ceil(value/5)},(_,j)=>{
        const count=Math.min(5,value-j*5);
        const strokes=Array.from({length:Math.min(4,count)},(_,k)=>'M'+(2+k*2)+' 3v11').join('');
        return '<path transform="translate('+(11*j)+' 0)" d="'+strokes+(count===5?'M0 13L10 4':'')+'"/>';
      }).join('');
      return '<tr><th scope="row">'+digits(i+1)+'</th><td><svg viewBox="0 0 220 17" role="img" aria-label="'+
        digits(value)+' إشارة" fill="none" stroke="'+ink+'" data-tally-count="'+value+'">'+groups+'</svg></td></tr>';
    }).join('');
    return '<div class="qvisual-book-sales"><figure class="qvisual-sales-pie"><figcaption>التمثيل أ</figcaption>'+pie+
      '</figure><figure class="qvisual-sales-line"><figcaption>التمثيل ب</figcaption>'+line+
      '</figure><figure class="qvisual-sales-tally"><figcaption>التمثيل ج</figcaption><table class="science4-question-table">'+
      '<thead><tr><th scope="col">اليوم</th><th scope="col">عدد الكتب المباعة</th></tr></thead><tbody>'+
      tallyRows+'</tbody></table></figure></div>';
  }

  function sourceChart(id,{zoom=false}={}) {
    const media={mediaRole:'analytical',requiresPreciseReading:true};
    if(id==='timss4math-source-memo1-data-25') return frame('chart',bookSalesRepresentations(),{zoom,media});
    if (id==='timss4math-source-memo1-data-23') {
      return frame('chart','<figure class="qvisual-reference-charts qvisual-reading-chart">'+readingChart()+'</figure>',{zoom,media});
    }
    if(Object.hasOwn(sourceLineCharts,id)){
      const chart=sourceLineCharts[id];
      const wide=chart.labels.length>9;
      return frame('chart','<figure class="qvisual-reference-charts'+(wide?' qvisual-wide-chart':'')+'">'+
        referenceLineChart(chart,wide?476:340)+'</figure>',{zoom,media,min:wide?430:0});
    }
    if (!Object.hasOwn(sourceBarCharts,id)) return '';
    const charts=sourceBarCharts[id];
    return frame('chart','<figure class="qvisual-reference-charts'+(charts.length>1?' qvisual-chart-pair':'')+'">'+
      charts.map(referenceBarChart).join('')+'</figure>',{zoom,media});
  }

  function readingChart() {
    const years=['٢٠١١','٢٠١٢','٢٠١٣','٢٠١٤'];
    const series=[
      {label:'الرجال',values:[3000,4000,10000,14000],color:'#23568a'},
      {label:'السيدات',values:[5000,8000,10000,8000],color:'#27667a',dash:' stroke-dasharray="6 4"'}
    ];
    const left=55,right=348,top=31,bottom=163,maximum=16000;
    const x=i=>75+83*i;
    const y=value=>bottom-(bottom-top)*value/maximum;
    const line=(x1,y1,x2,y2,color,weight=1,extra='')=>
      '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="'+weight+'"'+extra+'/>';
    const text=(value,x,baseline,extra='')=>'<text x="'+x+'" y="'+baseline+'" text-anchor="middle" '+extra+'>'+value+'</text>';
    let content=text('عدد الكتب المقروءة',75,17,'font-weight="700"');
    for(let tick=0;tick<=maximum;tick+=2000){
      content+=line(left-4,y(tick),right,y(tick),'#b2c5c8')+chartText(digits(tick),47,y(tick)+4,'end','direction="ltr"');
    }
    years.forEach((year,i)=>{
      content+=line(x(i),top,x(i),bottom,'#c5d4d7')+text(year,x(i),183,'direction="ltr"');
    });
    content+=line(left,top,left,bottom,ink,1.5)+line(left,bottom,right,bottom,ink,1.5)+text('العام',201,202);
    series.forEach((item,index)=>{
      content+='<g data-reading-series="'+index+'"><polyline points="'+item.values.map((value,i)=>x(i)+','+y(value)).join(' ')+
        '" fill="none" stroke="'+item.color+'" stroke-width="2.5"'+(item.dash || '')+'/>';
      item.values.forEach((value,i)=>{
        const a=x(i),b=y(value);
        if(index){
          content+='<g data-point-value="'+value+'">'+line(a-4,b-4,a+4,b+4,item.color,1.9)+line(a-4,b+4,a+4,b-4,item.color,1.9)+'</g>';
        } else {
          const points=Array.from({length:16},(_,j)=>{
            const angle=j*Math.PI/8,r=j%2?2.5:5;
            return (a+Math.cos(angle)*r)+','+(b+Math.sin(angle)*r);
          });
          content+='<polygon points="'+points.join(' ')+'" fill="'+item.color+'" data-point-value="'+value+'"/>';
        }
      });
      const legendX=176+87*index;
      content+='</g>'+line(legendX,13,legendX+22,13,item.color,2.5,item.dash || '')+text(item.label,legendX+49,17);
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 210" role="img" aria-label="رسم خطي لعدد الكتب المقروءة للرجال والسيدات من ٢٠١١ إلى ٢٠١٤" font-family="Tahoma, Arial, sans-serif" font-size="14.5" fill="'+ink+'" direction="ltr">'+content+'</svg>';
  }

  function isNumberLine(q,description='') {
    return /خط\s+(?:الأعداد|الاعداد)|تدريج منتظم/.test([q.topic,q.prompt,description].join(' '));
  }

  function game(markup,media={}) {
    const kind=/<table\b/.test(markup)?'table':/<svg\b/.test(markup) && /<text\b/.test(markup)?'chart':'diagram';
    if (/\bdata-question-visual=/.test(markup)) {
      if (/\bdata-media-role=/.test(markup)) return markup;
      return markup.replace(/data-question-visual="([\w-]+)">/g,(_match,type)=>{
        const layout=QabasMediaLayout.profile(type,media);
        return 'data-question-visual="'+type+'"'+QabasMediaLayout.attrs(layout)+'>'+ (layout.zoom?zoomButton():'');
      });
    }
    return frame(kind,markup,{zoom:true,media});
  }

  function audit(root) {
    const issues=[];
    for (const frame of root.querySelectorAll('[data-media-role]')) {
      if (!frame.getClientRects().length) continue;
      const id=frame.closest('[data-question],[data-bank-question]')?.dataset;
      const question=id?.question || id?.bankQuestion || '';
      const add=(issue,detail='')=>issues.push({question,role:frame.dataset.mediaRole,issue,detail});
      if (frame.dataset.mediaRole==='unreviewed') add('review-media');
      const scroll=frame.querySelector('.qvisual-scroll');
      for (const image of frame.querySelectorAll('img')) {
        if (!image.complete) continue;
        if (!image.naturalWidth) {add('missing-image',image.getAttribute('src'));continue;}
        const width=image.clientWidth,height=image.clientHeight;
        if (height && Math.abs(width/height-image.naturalWidth/image.naturalHeight)>.04 &&
            getComputedStyle(image).objectFit!=='contain') add('aspect-ratio',image.getAttribute('src'));
        if (scroll && width>scroll.scrollWidth+2) add('overflow',image.getAttribute('src'));
        if (width>image.naturalWidth*1.35 && !image.getAttribute('src').endsWith('.svg')) add('low-resolution',image.getAttribute('src'));
      }
      for (const svg of frame.querySelectorAll('svg')) {
        const chart=svg.closest('.qvisual-reference-charts');
        const matrix=chart && svg.getScreenCTM();
        if (matrix && matrix.d && [...svg.querySelectorAll('text')].some(label=>
          parseFloat(getComputedStyle(label).fontSize)*Math.abs(matrix.d)<11)) add('small-chart-label',svg.getAttribute('aria-label'));
        const tags=[...svg.querySelectorAll('text')].map(text=>({text:text.textContent,box:text.getBoundingClientRect()}));
        tags.forEach(({text,box},i)=>{
          if (box.width && box.height && tags.slice(i+1).some(({box:next})=>
            Math.min(box.right,next.right)-Math.max(box.left,next.left)>3 &&
            Math.min(box.bottom,next.bottom)-Math.max(box.top,next.top)>box.height*.48)) add('label-collision',text);
        });
      }
    }
    return issues;
  }

  let viewer;
  if (typeof document!=='undefined') document.addEventListener('click',event=>{
    const button=event.target.closest?.('[data-visual-zoom]');
    if (!button) return;
    const visual=button.closest('.qvisual');
    const scroll=visual.querySelector('.qvisual-scroll');
    if (!scroll || scroll.querySelector('input,select,textarea,button,[role="button"]')) return;
    if (!viewer) {
      viewer=document.createElement('dialog');
      viewer.className='qvisual-viewer';
      viewer.setAttribute('aria-label','عرض الرسم المكبّر');
      viewer.innerHTML='<form method="dialog"><button type="submit" autofocus>أغلق الرسم</button></form><div class="qvisual-viewer-body"></div>';
      document.body.append(viewer);
    }
    const copy=scroll.cloneNode(true);
    copy.classList.add('qvisual-expanded-content');
    copy.tabIndex=0;
    // Keep local SVG references valid without duplicating IDs from the question.
    for (const node of copy.querySelectorAll('[id]')) {
      const old=node.id;
      node.id='qvisual-viewer-'+old;
      for (const element of copy.querySelectorAll('*')) for (const attribute of Array.from(element.attributes)) {
        const value=attribute.value.replaceAll('url(#'+old+')','url(#'+node.id+')');
        if (value==='#'+old) element.setAttribute(attribute.name,'#'+node.id);
        else if (value!==attribute.value) element.setAttribute(attribute.name,value);
      }
    }
    const body=viewer.querySelector('.qvisual-viewer-body');
    body.replaceChildren(copy);
    viewer.addEventListener('close',()=>{body.replaceChildren();button.focus();},{once:true});
    QabasActionDialog.present(viewer);
  });

  globalThis.QabasQuestionVisuals=Object.freeze({frame,axis,sourceAxis,sourceChart,isNumberLine,game,zoomButton,audit});
})();
