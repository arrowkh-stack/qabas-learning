(() => {
  const phases = ['تذكّر','تعلّم','انتبه','طبّق'];
  const phaseTargets = ['remember','learn','error','practice'];
  const phaseIcons = ['review','companion','warning','training'];
  const contentCache = new Map();
  const views = new WeakMap();
  const revision = '2026-12-08-arabic-labels';
  const contentRevision = '2026-12-10-lesson-concepts';
  const file = (path,skill,extension) => './lesson-summaries/'+path+'/'+encodeURIComponent(skill)+'.'+extension+'?v='+(extension==='json'?contentRevision:revision);
  function lesson(path, skill) {
    return Object.hasOwn(QabasLearnMasterLessons,path+'|'+skill)?QabasLearnMasterLessons[path+'|'+skill]:undefined;
  }
  function verified(data,path,skill) {
    return data?.status==='approved' && data.path===path && data.skill===skill &&
      data.references?.student?.reviewed===true && Boolean(data.references.student.pages);
  }
  function load(path,skill) {
    const key=path+'|'+skill;
    if (!contentCache.has(key)) {
      const pending=fetch(file(path,skill,'json')).then(async response=>{
        if(!response.ok) throw Error('Lesson summary unavailable');
        const data=await response.json();
        if(!verified(data,path,skill)) throw Error('Lesson summary does not match the reviewed index');
        return data;
      }).catch(error=>{contentCache.delete(key);throw error;});
      contentCache.set(key,pending);
    }
    return contentCache.get(key);
  }
  const route = (path,skill,phase='') => 'qb-lessons-'+path+'~learn='+encodeURIComponent(skill)+(phase?'&phase='+phase:'');
  const link = (path,skill,label,phase='') => lesson(path,skill) ? actionButton(route(path,skill,phase),label) : '';
  const math = expression => '<span class="qlm-equation" dir="rtl">'+expression.split(/(\s+|[،])/)
    .filter(part=>part.trim()).map(part=>'<bdi dir="ltr">'+qbEscape(part)+'</bdi>').join(' ')+'</span>';
  const para = input => '<p>'+qbEscape(input)+'</p>';
  const choiceValue = value => /^[+−-]?[0-9٠-٩۰-۹]+(?:[./٫][0-9٠-٩۰-۹]+)?$/u.test(value)
    ? '<bdi dir="ltr">'+qbEscape(value)+'</bdi>' : qbEscape(value);
  const button = (action,label,attrs='',primary=false) => '<button type="button" class="btn '+(primary?'primary':'secondary')+'" data-qlm="'+action+'" '+attrs+'>'+label+'</button>';
  const actionLabel = (icon,label) => QabasIcons.action(icon)+'<span>'+label+'</span>';
  const phaseIcon = icon => icon==='warning'?
    '<span class="qabas-icon-tile qlm-warning-icon" data-qabas-art="warning" aria-hidden="true">'+
      QabasIcons.action(icon)+'</span>':QabasIcons.tile(icon);
  function toneStyle(tone) {
    const {ink,paper,line}=QabasPrint.lessonColors[tone];
    return '--qls-ink:'+ink+';--qls-paper:'+paper+';--qls-line:'+line;
  }
  const tone = (variant,content) => '<div class="qlm-teaching-card" data-qlm-tone="'+variant+'" style="'+toneStyle(variant)+'">'+content+'</div>';
  const glossary = data => '<dl class="qlm-terms">'+data.terms.map(([term,meaning])=>
    '<div class="qlm-teaching-card" data-qlm-tone="concept" style="'+toneStyle('concept')+'"><dt>'+qbEscape(term)+
      '</dt><dd>'+qbEscape(meaning)+'</dd></div>').join('')+'</dl>';
  const stepMath=(step,method)=>step.expandedPlaceValue?QabasQuestionView.expandedPlaceValue(method.diagram.number):
    step.equation?math(step.equation):'';
  const exampleMath=(example,method)=>example.expression?math(example.expression):
    method.diagram?.type==='place'?'<bdi class="qlm-equation" dir="ltr">'+qbEscape(arNum(method.diagram.number))+'</bdi>':'';
  const stepsMarkup = (steps,method) => steps.length?'<ol class="qlm-steps" role="list">'+steps.map((step,index)=>
    '<li><b class="qlm-summary-number" aria-hidden="true">'+arNum(index+1)+'</b><div>'+
      (step.verify?'<strong class="qlm-step-check">تحقّق من صحة الحل</strong>':'')+
      para(step.text)+stepMath(step,method)+'</div></li>').join('')+'</ol>':'';
  function printModel(model) {
    const dots=(count,start)=>Array.from({length:count},(_,i)=>
      '<circle cx="'+(start+i%5*36)+'" cy="'+(35+Math.floor(i/5)*40)+'" r="11"/>').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="115" viewBox="0 0 600 115" role="img" aria-label="نموذج طرفَي المعادلة" data-report-size="wide">'+
      '<g fill="none" stroke="#9bbcb3" stroke-width="2"><rect x="8" y="8" width="260" height="98" rx="9"/><rect x="332" y="8" width="260" height="98" rx="9"/></g>'+
      '<g fill="#17645a">'+dots(model.total,66)+dots(model.known,400)+'</g>'+
      '<rect x="555" y="61" width="28" height="28" rx="4" fill="#fff" stroke="#17645a" stroke-width="2"/>'+
      '<path d="M285 47h30m-30 14h30" stroke="#17645a" stroke-width="3"/>'+
      '<text x="569" y="79" text-anchor="middle" font-size="18" fill="#163b40">'+qbEscape(model.variable)+'</text></svg>';
  }
  function geometryVisual(diagram,svg,label) {
    const shape=(d,fill='none',stroke='#17645a',weight=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+weight+'"/>';
    const circle=(x,y,r,fill='#17645a')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
    const box=(x,y,w,h,fill='#def0eb')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="#17645a" stroke-width="2"/>';
    const arrow=(x,y,d)=>shape('M'+(x-8*d)+' '+(y-5)+'l'+8*d+' 5l'+(-8*d)+' 5','none','#153d50',2);
    const segments=(x,y,n,fn)=>Array.from({length:n},(_,i)=>fn(x,y,i)).join('');
    const shaped=' data-pdf-shaped-labels font-size="23"';
    let body='',height=166;
    if(diagram.kind==='number-line'){
      const axis=68,left=42,last=438,spacing=(last-left)/(diagram.labels.length-1);
      body=shape('M33 '+axis+'H447','none','#153d50',3)+arrow(33,axis,-1)+arrow(447,axis,1);
      diagram.labels.forEach((value,index)=>{
        const x=left+index*spacing;
        body+=shape('M'+x+' '+(axis-6)+'v12','none','#153d50',3);
        if(value.includes('/')){
          const [numerator,denominator]=value.split('/');
          body+=label(numerator,x,98,19)+shape('M'+(x-10)+' 103h20','none','#153d50',1)+label(denominator,x,122,19);
        }else body+=label(value,x,103,23);
        if(index===diagram.point&&!diagram.direction)body+=circle(x,axis,6)+label('ن',x,46,23);
      });
      if(diagram.direction){
        const x=left+diagram.point*spacing;
        const right=diagram.direction==='right',end=right?448:32;
        body+=shape('M'+x+' '+axis+'H'+end,'none','#17645a',5)+arrow(end,axis,right?1:-1)+
          '<circle cx="'+x+'" cy="'+axis+'" r="7" fill="'+(diagram.closed?'#17645a':'#fff')+'" stroke="#17645a" stroke-width="3"/>';
      }
      height=134;
    }else if(diagram.kind==='crossed-lines'){
      const rise=55,run=rise/Math.tan(68*Math.PI/180);
      body=shape('M100 83H380M'+(240-run)+' 138L'+(240+run)+' 28')+
        label('٦٨°',277,71,22)+label('٦٨°',201,107,22)+label('١١٢°',198,59,22);
    }else if(diagram.kind==='cube-net'){
      body=[[-1,0],[0,0],[1,0],[2,0],[0,-1],[0,1]].map(([x,y])=>box(182+50*x,59+50*y,50,50)).join('');
    }else if(diagram.kind==='plane-shapes'){
      body=shape('M41 116l46-76 45 76z','#def0eb')+box(201,40,75,75)+
        '<circle cx="378" cy="78" r="39" fill="#e3eef6" stroke="#426f9f" stroke-width="3"/>'+
        label('مثلث',87,145,23)+label('مربع',238,145,23)+label('دائرة',378,145,23);
    }else if(diagram.kind==='pattern'){
      body=segments(51,43,6,(x,y,i)=>box(x+i*64,y,52,66,i%3?'#f5d982':'#8fbcd9'));
      height=127;
    }else if(diagram.kind==='angle-types'){
      body=shape('M128 53l-51 58H143M188 43v68h76M312 42l47 69h67')+
        shape('M188 95h16v16','none','#9d293b',2)+label('حادّة',89,143,23)+label('قائمة',222,143,23)+label('منفرجة',375,143,23);
    }else if(diagram.kind==='quadrilaterals'){
      body=box(46,36,77,77)+box(174,53,125,59)+shape('M384 39l58 38-58 38-58-38z','#def0eb')+
        label('مربع',85,145,23)+label('مستطيل',237,145,23)+label('معيّن',383,145,23);
    }else if(diagram.kind==='line-types'){
      body=shape('M35 37H320 M35 82H320 M35 127H320','none','#153d50',3)+
        arrow(35,37,-1)+arrow(320,37,1)+circle(35,82,5)+circle(320,82,5)+circle(35,127,5)+arrow(320,127,1)+
        label('مستقيم',394,43,23)+label('قطعة',394,90,23)+label('شعاع',394,134,23);
    }else if(diagram.kind==='coordinate'){
      const [px,py]=diagram.point;
      const originX=126,originY=199,unit=31;
      body=segments(originX,originY,6,(x,y,i)=>{
        const offset=i*unit;
        return shape('M'+(x+offset)+' '+(y-155)+'v155 M'+x+' '+(y-offset)+'h155','none','#9bbcb3',1)+
          label(arNum(i),x+offset,y+25,19)+(i?label(arNum(i),x-16,y-offset+6,19):'');
      })+shape('M126 38v161h167 M120 43l6-10 6 10 M286 193l10 6-10 6','none','#153d50',2)+
        shape('M126 199h'+(px*unit)+'v'+(-py*unit),'none','#265e87',4)+circle(originX+px*unit,originY-py*unit,7);
      height=234;
    }else if(diagram.kind==='transformations'){
      body=shape('M239 24v118','none','#426f9f',2)+
        shape('M156 42v84h52z','#def0eb')+shape('M322 42v84h-52z','#def0eb')+
        label('الأصل',177,153,23)+label('الصورة',304,153,23);
    }else if(diagram.kind==='congruent'){
      body=box(78,58,128,64)+box(310,25,64,128);
    }else if(diagram.kind==='symmetry'){
      body=box(134,30,212,111)+
        '<path d="M240 15v142 M118 85h245" stroke="#426f9f" stroke-width="3" stroke-dasharray="9 5"/>';
    }else if(diagram.kind==='perpendicular'||diagram.kind==='parallel'){
      const upright=diagram.kind==='perpendicular';
      body=shape('M74 123H406','none','#153d50',3)+arrow(74,123,-1)+arrow(406,123,1)+
        (upright?shape('M237 21v126 M237 109h14v14','none','#17645a',3):
          shape('M74 55H406')+arrow(74,55,-1)+arrow(406,55,1))+
        circle(237,55,5)+label('م',253,43,23);
    }else if(diagram.kind==='rectangle'||diagram.kind==='square'||diagram.kind==='area-grid'){
      const [horizontal,vertical]=diagram.dimensions;
      const w=Number(QabasNumericAnswer.decimal(horizontal)),h=Number(QabasNumericAnswer.decimal(vertical));
      const scale=Math.min(258/w,105/h),width=w*scale,rise=h*scale,left=240-width/2;
      body=box(left,24,width,rise);
      if(diagram.kind==='area-grid'){
        body+=segments(left,24,w,(x,y,i)=>shape('M'+(x+i*scale)+' '+y+'v'+rise,'none','#17645a',1))+
          segments(left,24,h,(x,y,i)=>shape('M'+x+' '+(y+i*scale)+'h'+width,'none','#17645a',1));
      }else{
        body+=shape('M'+left+' 37h13V24','none','#9d293b',2)+label(arNum(horizontal)+' سم',240,52+rise,23)+
          label(arNum(vertical)+' سم',left-45,30+rise/2,23);
      }
    }else if(diagram.kind==='blocks'){
      const [columns,depth,layers]=diagram.dimensions;
      const w=30*columns,offset=15*depth,rise=24*layers,left=120,top=82;
      body=shape('M'+left+' '+top+'h'+w+'l'+offset+' '+(-offset)+'h'+(-w)+'z','#eef5f7')+
        shape('M'+(left+w)+' '+top+'l'+offset+' '+(-offset)+'v'+rise+'l'+(-offset)+' '+offset+'z','#bdd5de')+
        box(left,top,w,rise)+
        segments(left,top,columns,(x,y,i)=>shape('M'+(x+i*30)+' '+y+'v'+rise+' M'+(x+i*30)+' '+y+'l'+offset+' '+(-offset),'none','#17645a',1))+
        segments(left,top,depth,(x,y,i)=>shape('M'+(x+15*i)+' '+(y-15*i)+'h'+w+'v'+rise,'none','#17645a',1))+
        segments(left,top,layers,(x,y,i)=>shape('M'+x+' '+(y+24*i)+'h'+w+'l'+offset+' '+(-offset),'none','#17645a',1));
    }else if(diagram.kind==='clock'){
      const [hour,minute]=diagram.time,cx=240,cy=99;
      const point=(turn,r)=>[cx+Math.sin(turn*Math.PI*2)*r,cy-Math.cos(turn*Math.PI*2)*r];
      body='<circle cx="240" cy="99" r="86" fill="#f4f9fb" stroke="#17645a" stroke-width="3"/>'+
        segments(0,0,12,(_x,_y,i)=>{
          const [x,y]=point(i/12,62);
          return label(arNum(i||12),x,y+8,23);
        })+shape('M240 99L'+point((hour+minute/60)/12,37).join(' '),'none','#153d50',6)+
        shape('M240 99L'+point(minute/60,51).join(' '),'none','#17645a',4)+circle(cx,cy,4);
      height=196;
    }
    return body?svg(diagram.label,body,height,shaped):'';
  }
  function coordinateVisual(diagram,svg,label) {
    const transforming=diagram.type==='grid-transform';
    const moved=transforming?diagram.points.map(([x,y])=>diagram.mode==='reflect'
      ?[-x,y]:[x+diagram.offset[0],y+diagram.offset[1]]):[];
    const points=[...diagram.points,...moved];
    const left=Math.min(-3,...points.map(([x])=>x)),right=Math.max(4,...points.map(([x])=>x));
    const bottom=Math.min(-2,...points.map(([,y])=>y)),top=Math.max(4,...points.map(([,y])=>y));
    const unit=Math.min(48,174/(top-bottom),328/(right-left));
    const x=value=>240+(value-(right+left)/2)*unit;
    const y=value=>28+(top-value)*unit;
    const line=(a,b,color,width,dash='')=>'<path d="M'+x(a[0])+' '+y(a[1])+'L'+x(b[0])+' '+y(b[1])+
      '" fill="none" stroke="'+color+'" stroke-width="'+width+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
    const dot=([a,b])=>'<circle cx="'+x(a)+'" cy="'+y(b)+'" r="4.3" fill="#17645a" stroke="#fff" stroke-width="1"/>';
    const numeral=value=>arNum(value).replace('-','−');
    let body='';
    for(let a=left;a<=right;a++){
      body+=line([a,bottom],[a,top],'#c2d4db',1);
      if(a&&Math.abs(a)%2===0)body+=label(numeral(a),x(a),y(0)+17,15);
    }
    for(let b=bottom;b<=top;b++){
      body+=line([left,b],[right,b],'#c2d4db',1);
      if(b&&Math.abs(b)%2===0)body+=label(numeral(b),x(0)-16,y(b)+5,15);
    }
    body+=line([left,0],[right,0],'#153d50',2)+line([0,bottom],[0,top],'#153d50',2)+
      label('س',x(right)+16,y(0)+6,20)+label('ص',x(0),20,20)+label('٠',x(0)-12,y(0)+16,16);
    if(transforming){
      const polygon=(vertices,color,fill)=>'<polygon points="'+vertices.map(([a,b])=>x(a)+','+y(b)).join(' ')+
        '" stroke="'+color+'" stroke-width="2.5" fill="'+fill+'" fill-opacity=".70"/>';
      body+=polygon(diagram.points,'#17645a','#b7dcd0')+polygon(moved,'#426f9f','#c3d8ee')+
        label('الأصل',189,y(bottom)+28,19).replace('#153d50','#17645a')+
        label('الصورة',286,y(bottom)+28,19).replace('#153d50','#426f9f');
    }else{
      (diagram.equations||[]).forEach(([slope,intercept],index)=>{
        const crossings=[left,right];
        if(slope)crossings.push((bottom-intercept)/slope,(top-intercept)/slope);
        const inside=crossings.filter(a=>a>=left-1e-6&&a<=right+1e-6&&
          slope*a+intercept>=bottom-1e-6&&slope*a+intercept<=top+1e-6).sort((a,b)=>a-b);
        if(inside.length>=2)body+=line([inside[0],slope*inside[0]+intercept],
          [inside.at(-1),slope*inside.at(-1)+intercept],index?'#9d5926':'#426f9f',3,diagram.kind==='scatter'?'6 5':'');
      });
      body+=diagram.points.map(dot).join('');
    }
    const names={reflect:'انعكاس المضلع حول محور الصادات',translate:'المضلع وصورته بعد الانسحاب',
      line:'نقاط ومستقيم في المستوى الإحداثي',system:'مستقيمان ونقطة تقاطعهما',scatter:'شكل انتشار وخط اتجاه تقريبي'};
    return svg(names[diagram.mode||diagram.kind],body,y(bottom)+40,' data-pdf-shaped-labels font-size="19"');
  }
  function constructionVisual(diagram,svg,label) {
    const outline=(points,fill='#e6f2ef')=>'<polygon points="'+points.map(point=>point.join(',')).join(' ')+
      '" stroke="#17645a" stroke-width="3" fill="'+fill+'"/>';
    if(diagram.type==='constructed-triangle'){
      const [a,b]=diagram.angles;
      const tan=angle=>Math.tan(angle*Math.PI/180);
      const rise=216/(1/tan(a)+1/tan(b)),peak=132+rise/tan(a);
      return svg('مثلث شُيّد بزاويتين معلومتين وطول الضلع بينهما',
        outline([[132,138],[348,138],[peak,138-rise]])+label(arNum(a)+'°',153,130,19)+
        label(arNum(b)+'°',320,130,19)+label(diagram.base,240,162,22),175,' data-pdf-shaped-labels font-size="22"');
    }
    const vertices=Array.from({length:diagram.sides},(_,i)=>{
      const angle=Math.PI*2*i/diagram.sides-Math.PI/2;
      return [240+76*Math.cos(angle),88+76*Math.sin(angle)];
    });
    return svg('مضلع مقسّم إلى مثلثات بأقطار تنطلق من رأس واحد',
      outline(vertices)+vertices.slice(2,-1).map(([x,y])=>
        '<path d="M240 12L'+x+' '+y+'" stroke="#426f9f" stroke-width="2.5"/>').join(''),170);
  }
  function solidVisual(diagram,svg,label) {
    const path=(d,fill='#e6f2ef',color='#17645a',dash='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+color+
      '" stroke-width="2.5"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
    const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#e6f2ef" stroke="#17645a" stroke-width="2.5"/>';
    const shaped=' data-pdf-shaped-labels font-size="21"';
    if(diagram.kind==='cylinder-net'){
      const r=22,run=2*Math.PI*r,left=240-run/2;
      return svg(diagram.label,path('M'+left+' 56h'+run+'v55h-'+run+'z')+
        circle(240,34,r)+circle(240,133,r)+label('قاعدتان دائريتان وسطح جانبي',240,180,21),192,shaped);
    }
    if(diagram.kind==='square-pyramid-net'){
      return svg(diagram.label,path('M213 55h54v54h-54z M213 55l27-45 27 45z M267 55l45 27-45 27z M267 109l-27 45-27-45z M213 109l-45-27 45-27z'),166);
    }
    if(diagram.kind==='sphere'){
      return svg(diagram.label,circle(240,79,65)+path('M175 79a65 18 0 0 0 130 0','none','#426f9f')+
        path('M175 79a65 18 0 0 1 130 0','none','#426f9f','5 4')+path('M240 79h65','none')+
        '<circle cx="240" cy="79" r="4" fill="#153d50"/>'+label('نصف القطر',273,62,19),155,shaped);
    }
    return svg(diagram.label,path('M77 118l55-95 56 95a56 15 0 0 1-111 0z')+
      path('M77 118a56 15 0 0 1 111 0 M132 23v95h38','none','#426f9f','5 4')+
      path('M278 107l57-82 68 85-51 25z M335 25l17 110','none')+
      path('M278 107l49-15 76 18 M335 25v87l26-7','none','#426f9f','5 4')+
      path('M132 108h9v10 M335 103l8-2v9','none','#9d293b')+
      label('مخروط',132,158,21)+label('هرم',340,158,21),169,shaped);
  }
  function statisticalVisual(diagram,svg,label) {
    if(diagram.type==='box-plot'){
      const [minimum,lower,median,upper,maximum]=diagram.values;
      const x=value=>54+(value-minimum)*372/(maximum-minimum);
      const ticks=Array.from({length:maximum-minimum+1},(_,index)=>{
        const value=minimum+index,at=x(value);
        return '<path d="M'+at+' 98v10" stroke="#153d50"/>'+label(arNum(value),at,129,20);
      }).join('');
      return svg(diagram.label,'<path d="M40 103H440 M'+x(minimum)+' 51H'+x(maximum)+' M'+
        x(minimum)+' 38v26 M'+x(maximum)+' 38v26" stroke="#153d50" stroke-width="2"/>'+
        '<rect x="'+x(lower)+'" y="28" width="'+(x(upper)-x(lower))+'" height="46" fill="#e6f2ef" stroke="#17645a" stroke-width="3"/>'+
        '<path d="M'+x(median)+' 28v46" stroke="#17645a" stroke-width="3"/>'+ticks,140);
    }
    const colors=['#82bcac','#e4bd62','#8fbcd9'];
    const point=angle=>[150+70*Math.cos(angle),80+70*Math.sin(angle)].join(' ');
    let angle=-Math.PI/2;
    const wedges=diagram.parts.map((percent,index)=>{
      const last=angle,next=last+percent/100*Math.PI*2;
      angle=next;
      return '<path d="M150 80L'+point(last)+'A70 70 0 '+(percent>50?1:0)+' 1 '+point(next)+
        'Z" fill="'+colors[index]+'" stroke="#153d50" stroke-width="1.5"/>';
    }).join('');
    const legend=diagram.labels.map((name,index)=>
      '<rect x="276" y="'+(26+index*37)+'" width="18" height="18" fill="'+colors[index]+'" stroke="#153d50"/>'+
      label(name,345,42+index*37,20)+label(arNum(diagram.parts[index])+'٪',427,42+index*37,20)).join('');
    return svg(diagram.label,wedges+legend,161,' data-pdf-shaped-labels font-size="20"');
  }
  function methodVisual(method) {
    if(method.model) return printModel(method.model);
    if(!method.diagram) return '';
    const svg=(label,body,height,attributes='')=>'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="'+height+
      '" viewBox="0 0 480 '+height+'" role="img" aria-label="'+qbEscape(label)+'" data-report-size="wide"'+attributes+'>'+body+'</svg>';
    const text=(value,x,y,ink='#153d50')=>'<text x="'+x+'" y="'+y+'" text-anchor="end" font-size="28" fill="'+ink+'">'+
      qbEscape(value)+'</text>';
    const diagram=method.diagram;
    const label=(value,x,y,size=17)=>{
      const numeric=/^[+−-]?[٠-٩0-9]+(?:[٫.–/][٠-٩0-9]+)?[°٪]?$/u.test(value);
      const direction=numeric?' direction="ltr" unicode-bidi="isolate-override" data-label-direction="ltr"':'';
      return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="#153d50"'+direction+'>'+qbEscape(value)+'</text>';
    };
    if(diagram.type==='geometry')return geometryVisual(diagram,svg,label);
    if(diagram.type==='coordinate-series'||diagram.type==='grid-transform')return coordinateVisual(diagram,svg,label);
    if(diagram.type==='constructed-triangle'||diagram.type==='polygon-fan')return constructionVisual(diagram,svg,label);
    if(diagram.type==='solid')return solidVisual(diagram,svg,label);
    if(diagram.type==='sectors'||diagram.type==='box-plot')return statisticalVisual(diagram,svg,label);
    if(diagram.type==='fraction-strips'){
      const strips=diagram.parts.map((parts,i)=>{
        const width=372/parts;
        return Array.from({length:parts},(_,j)=>'<rect x="'+(426-width*(j+1))+'" y="'+(17+i*47)+'" width="'+width+
          '" height="32" fill="'+(j<diagram.filled[i]?'#82bcac':'#f4f9fb')+'" stroke="#17645a" stroke-width="1.6"/>').join('');
      });
      return svg(diagram.label,strips.join(''),diagram.parts.length*47+17);
    }
    if(diagram.type==='hundred-grid'){
      const shades=[diagram.shaded].flat(),side=15;
      const squares=shades.flatMap((shaded,grid)=>Array.from({length:100},(_,i)=>{
        const x=(shades.length===1?165:68+grid*193)+(i%10)*side,y=14+Math.floor(i/10)*side;
        return '<rect x="'+x+'" y="'+y+'" width="'+side+'" height="'+side+'" fill="'+
          (i<shaded?'#82bcac':'#f4f9fb')+'" stroke="#17645a" stroke-width=".8"/>';
      })).join('');
      return svg(diagram.label,squares,178);
    }
    if(diagram.type==='columns') {
      const digits=(value,y,color)=>Array.from(value,(digit,index)=>label(digit,330-(value.length-index-1)*32,y,24)).join('')
        .replaceAll('#153d50',color);
      const partials=(diagram.parts||[]).map((part,i)=>digits(part,123+i*31,'#265e87')).join('');
      const end=diagram.parts?.length ? 112+diagram.parts.length*31 : 94;
      return svg(diagram.label,label(diagram.operator,355,81,24)+digits(diagram.top,43,'#153d50')+
        digits(diagram.bottom,81,'#265e87')+'<path d="M100 94H370" stroke="#17645a" stroke-width="2"/>'+partials+
        (partials?label('+',355,end-20,24)+'<path d="M100 '+end+'H370" stroke="#17645a" stroke-width="2"/>':'')+
        digits(diagram.result,end+30,'#17645a'),end+49);
    }
    if(diagram.type==='data-table') {
      const rows=[diagram.headings,...diagram.rows];
      const width=448/diagram.headings.length;
      return svg(diagram.label,rows.map((row,y)=>row.map((value,x)=>{
        const left=464-width*(x+1),top=9+y*35;
        return '<rect x="'+left+'" y="'+top+'" width="'+width+'" height="35" fill="'+(y?'#f7fbfc':'#deeee9')+
          '" stroke="#9bbcb3"/>'+label(value,left+width/2,top+23);
      }).join('')).join(''),18+rows.length*35,' data-pdf-shaped-labels font-size="17"');
    }
    if(diagram.type==='dot-plot') {
      const x=index=>55+index*370/Math.max(1,diagram.labels.length-1);
      const baseline=36+Math.max(...diagram.counts)*21;
      return svg(diagram.label,'<path d="M35 '+baseline+'H445" stroke="#153d50" stroke-width="2"/>'+
        diagram.labels.map((value,i)=>{
          const at=x(i);
          return '<path d="M'+at+' '+(baseline-4)+'v8" stroke="#153d50" stroke-width="2"/>'+
            label(value,at,baseline+24,19)+Array.from({length:diagram.counts[i]},(_,j)=>{
              const y=baseline-(j+1)*21;
              return '<path d="M'+(at-5)+' '+(y-5)+'l10 10m0-10l-10 10" stroke="#17645a" stroke-width="3"/>';
            }).join('');
        }).join(''),baseline+34);
    }
    if(diagram.type==='venn') {
      const [first,second,universe]=diagram.labels;
      const [left,shared,right,rest]=diagram.counts;
      return svg(first+' و'+second+': منطقتا الانتماء الفردي والتقاطع والخارج',
        '<rect x="25" y="29" width="430" height="174" rx="8" fill="#fff" stroke="#265e87" stroke-width="2"/>'+
        '<circle cx="180" cy="113" r="70" fill="#cbe8df" stroke="#17645a" stroke-width="2"/>'+
        '<circle cx="278" cy="113" r="70" fill="#bdcfe5" fill-opacity=".69" stroke="#426f9f" stroke-width="2"/>'+
        label(universe,240,23,23)+label(first,155,90,23)+label(second,303,90,23)+
        label(left,155,135,23)+label(shared,229,135,23)+label(right,303,135,23)+label(rest,410,182,23),
        216,' data-pdf-shaped-labels font-size="23"');
    }
    if(diagram.type==='right-triangle') {
      const [vertical,horizontal]=diagram.legs;
      const v=Number(QabasNumericAnswer.decimal(vertical));
      const h=Number(QabasNumericAnswer.decimal(horizontal));
      const scale=Math.min(218/h,132/v);
      const rise=v*scale,run=h*scale;
      const left=240-run/2,top=157-rise;
      return svg('مثلث قائم، طولا الضلعين '+vertical+' و'+horizontal+'، والوتر '+diagram.hypotenuse,
        '<path d="M'+left+' '+top+'v'+rise+'h'+run+'z" fill="#e6f2ef" stroke="#17645a" stroke-width="3"/>'+
        '<path d="M'+left+' 140h17v17" fill="none" stroke="#153d50" stroke-width="2"/>'+
        label(vertical,left-22,157-rise/2,24)+label(horizontal,240,185,24)+
        label(diagram.hypotenuse,252,147-rise/2,24),199);
    }
    if(diagram.type==='chart') {
      const baseline=160,left=62,width=390,max=diagram.step*diagram.ticks;
      const x=index=>left+(index+.5)*width/diagram.labels.length;
      const y=value=>baseline-value/max*125;
      const grid=Array.from({length:diagram.ticks+1},(_,i)=>{
        const value=i*diagram.step;
        return '<path d="M'+left+' '+y(value)+'H452" stroke="#abbfc9" stroke-width="1"/>'+label(arNum(value),41,y(value)+7,24);
      }).join('');
      const colors=['#17645a','#426f9f'];
      const series=diagram.series.map((values,band)=>{
        const color=colors[band];
        if(diagram.style==='line') return '<polyline points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+
          '" fill="none" stroke="'+color+'" stroke-width="3"/>'+values.map((v,i)=>
          '<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="'+color+'"/>').join('');
        const histogram=diagram.style==='histogram';
        const bar=histogram?width/diagram.labels.length:diagram.series.length===1?25:17;
        return values.map((v,i)=>'<rect x="'+(x(i)+(band-diagram.series.length/2)*bar)+
          '" y="'+y(v)+'" width="'+bar+'" height="'+(baseline-y(v))+'" fill="'+color+'"'+
          (histogram?' stroke="#153d50" stroke-width="1"':'')+'/>').join('');
      }).join('');
      return svg(diagram.label,grid+'<path d="M62 27V160H452" fill="none" stroke="#153d50" stroke-width="2"/>'+series+
        diagram.labels.map((name,i)=>label(name,x(i),189,24)).join('')+(diagram.legend||[]).map((name,i)=>
          '<circle cx="'+(211+i*155)+'" cy="216" r="6" fill="'+colors[i]+'"/>'+label(name,145+i*155,222,24)).join(''),
        diagram.legend?233:201,' data-pdf-shaped-labels font-size="24"');
    }
    if(diagram.type==='division') {
      const numeral=(value,x,y,ink)=>Array.from(value,(digit,index)=>
        text(digit,x-(value.length-index-1)*22,y,ink)).join('');
      if (Array.isArray(diagram.rows)) {
        const start=300-(diagram.dividend.length-1)*22;
        const work=diagram.rows.map(([value,column,line],index)=>{
          const y=108+index*28,x=start+column*22;
          return numeral(value,x,y,index===diagram.rows.length-1?'#20654c':undefined)+
            (line?text('−',x+27,y,'#9d293b')+'<path d="M'+(x-value.length*22)+' '+(y+5)+'H'+(x+5)+'" stroke="#17645a" stroke-width="2"/>':'');
        }).join('');
        const hook=start-24;
        return svg('القسمة المطولة: المقسوم إلى يمين القوس والمقسوم عليه إلى يساره',
          '<path d="M'+hook+' 86V48H316" fill="none" stroke="#17645a" stroke-width="2"/>'+
          numeral(diagram.quotient,300,36,'#17645a')+numeral(diagram.dividend,300,81)+
          numeral(diagram.divisor,hook-12,81)+work,105+diagram.rows.length*28);
      }
      return svg('القسمة المطوّلة، المقسوم يمين القوس والمقسوم عليه يساره',
        '<path d="M180 100V48H320 M199 107H300 M199 172H300" fill="none" stroke="#17645a" stroke-width="2"/>'+
        numeral(diagram.divisor,163,81)+numeral(diagram.dividend,297,81)+numeral(diagram.quotient,297,36,'#17645a')+
        numeral(diagram.firstProduct,275,103)+numeral(diagram.brought,297,137)+numeral(diagram.lastProduct,297,166)+
        numeral(diagram.remainder,297,205,'#20654c'),218);
    }
    if(diagram.type==='circle') {
      return svg('قطر الدائرة يمرّ بالمركز ونصف القطر يمتدّ من المركز إلى المحيط',
        '<circle cx="240" cy="103" r="81" fill="#eef5fa" stroke="#265e87" stroke-width="3"/>'+
        '<path d="M159 103h162" stroke="#265e87" stroke-width="4"/>'+
        '<path d="M240 103V22" stroke="#17645a" stroke-width="4"/>'+
        '<circle cx="240" cy="103" r="4" fill="#153d50"/>'+
        text('ق',338,137,'#265e87')+text('نق',229,56,'#17645a'),202);
    }
    if(diagram.type==='place') {
      const numerals=arNum(diagram.number),cycles=Math.ceil(numerals.length/3);
      const names=['الآحاد','الألوف','الملايين'];
      const colors=['#e1f1e7','#fbf0ce','#e3edf5'];
      const places=['مئات','عشرات','آحاد'];
      const column=450/(cycles*3),digits=numerals.padStart(cycles*3,' ');
      const groups=Array.from({length:cycles},(_,index)=>{
        const cycle=cycles-index-1,x=15+index*3*column;
        return '<rect x="'+x+'" y="12" width="'+(column*3)+'" height="106" rx="5" fill="'+colors[cycle]+
          '" stroke="#9bbcb3"/>'+label('دورة '+names[cycle],x+1.5*column,36,20)+
          places.map((place,i)=>{
            const left=x+i*column,middle=left+column/2;
            return '<path d="M'+left+' 50h'+column+' M'+left+' 50v68" stroke="#9bbcb3"/>'+
              label(place,middle,74,17)+label(digits[index*3+i].trim(),middle,102,22);
          }).join('');
      }).join('');
      return svg('جدول المنازل للعدد '+numerals,groups,129,' data-pdf-shaped-labels font-size="18"');
    }
    if(diagram.type==='kite') {
      return svg('معيّن يبيّن القطرين المتعامدين',
        '<path d="M98 95L240 17l142 78-142 78z" fill="#eef5fa" stroke="#265e87" stroke-width="3"/>'+
        '<path d="M98 95h284M240 17v156" fill="none" stroke="#17645a" stroke-width="3" stroke-dasharray="6 4"/>'+
        '<path d="M240 108h13V95" fill="none" stroke="#153d50" stroke-width="2"/>',185);
    }
    if(diagram.type==='wave') {
      return svg('موجة مستعرضة وموضع السكون والمسافة بين قمتين',
        '<path d="M32 94h421" stroke="#899fa5" stroke-width="2" stroke-dasharray="4 4"/>'+
        '<path d="M32 94C71 2 92 2 132 94S194 186 233 94s62-92 100 0 61 92 100 0" fill="none" stroke="#265e87" stroke-width="4"/>'+
        '<path d="M82 23v20m201-20v20M82 29h201" stroke="#795825" stroke-width="2"/>'+
        text('طول موجي',229,18,'#795825'),170);
    }
    return '';
  }
  const misconception = item => '<article class="qlm-misconception">'+
    tone('attention',para(item.prompt)+(item.equation?math(item.equation):''))+
    '<div class="qlm-compare">'+
    tone('wrong','<strong>✕ خطأ</strong>'+(item.wrongEquation?math(item.wrongEquation):'')+para(item.wrong))+
    tone('correct','<strong>✓ صحيح</strong>'+para(item.right)+(item.fix?math(item.fix):''))+'</div></article>';
  const cited = data => qbEscape(data.references.student.title)+'، ص '+qbEscape(data.references.student.pages)+
    (data.references.student.exploration?' · الاستكشاف، ص '+qbEscape(data.references.student.exploration):'')+
    (data.references.student.lesson?' · رمز الدرس في المصدر '+qbEscape(arNum(data.references.student.lesson)):'')+
    (data.references.teacher?.reviewed?' · دليل المعلم، ص '+qbEscape(data.references.teacher.pages):'');
  const solution = q => q.type==='choice'?q.feedback[q.answer]:q.success;
  function printable(data,grade,includeAnswers=true) {
    const body = document.createElement('div');
    body.className = 'qlm-summary';
    body.dataset.lessonGrade = grade;
    body.dir = 'rtl';
    const row = (...cards) => '<div class="qlm-summary-row" data-lesson-row>'+cards.join('')+'</div>';
    function card(tone,title,content,{number='',icon=''}={}) {
      return '<article data-lesson-card="'+tone+'" data-lesson-number="'+number+'"'+(icon?' data-lesson-icon':'')+' style="'+toneStyle(tone)+'">'+
        '<h2 data-lesson-title>'+(icon?'<span class="qlm-summary-icon" aria-hidden="true">'+QabasIcons.html(icon)+'</span>':'')+
        (number?'<b class="qlm-summary-number" aria-hidden="true">'+number+'</b>':'')+'<span>'+qbEscape(title)+'</span></h2>'+
        '<div data-lesson-content>'+content+'</div></article>';
    }
    const concepts=data.terms.map(([term,meaning])=>card('concept',term,para(meaning)));
    const steps=method=>method.steps.map((step,index)=>
      '<div data-lesson-step="'+arNum(index+1)+'"'+(step.verify?' data-lesson-verify':'')+'>'+
      '<b class="qlm-summary-number" aria-hidden="true">'+arNum(index+1)+'</b>'+
      '<div>'+(step.verify?'<strong data-lesson-check>تحقّق من صحة الحل</strong>':'')+para(step.text)+stepMath(step,method)+'</div></div>').join('');
    body.innerHTML = row(card('attention','تذكّر · فكرة الدرس',para(data.idea),{icon:'companion'}))+
      concepts.reduce((html,card,index)=>index%2?html:html+row(...concepts.slice(index,index+2)),'')+
      data.examples.map(example=>example.methods.map(method=>row(card('example',example.title+' · '+method.title,
        exampleMath(example,method)+methodVisual(method)+steps(method),{icon:'math'}))).join('')).join('')+
      data.misconceptions.map(item=>'<section class="qlm-summary-comparison" data-lesson-comparison>'+
        row(card('attention','انتبه',para(item.prompt)+(item.equation?math(item.equation):''),{icon:'review'}))+
        row(card('wrong','✕ خطأ',(item.wrongEquation?math(item.wrongEquation):'')+para(item.wrong)),
            card('correct','✓ صحيح',para(item.right)+(item.fix?math(item.fix):'')))+'</section>').join('')+
      data.practice.map((q,index)=>row(card('practice','تدريب · '+q.domain,para(q.prompt)+(q.equation?math(q.equation):'')+
        (q.options?'<div class="qb-choice-references">'+q.options.map((option,i)=>QabasChoices.reference(i,choiceValue(option))).join('')+'</div>':
          '<div class="qview-response-lines" data-answer-lines="1"><span></span></div>'),{number:arNum(index+1)}))).join('')+
      (includeAnswers&&data.practice.length?row(card('correct','الإجابات والتفسيرات',data.practice.map((q,index)=>
        '<p><strong>'+arNum(index+1)+'.</strong> '+qbEscape(solution(q))+'</p>').join(''))):'')+
      '<p class="qlm-summary-reference" data-lesson-reference><strong>المرجع المدرسي</strong> '+cited(data)+'</p>';
    body.querySelectorAll('.qlm-equation').forEach(node=>node.classList.add('qview-math-standalone'));
    return body;
  }
  function documentFor(mode,data,path) {
    const title='ملخص درس '+data.title;
    const options={title,subject:subjectTitle(path),context:'تعلّم وأتقن',timss:false};
    const filenameOptions={type:title,dated:false};
    const filename=()=>filenameOptions;
    const output=()=>printable(data,Number(path[5]));
    QabasDocument.open(mode,{documentName:'ملخص الدرس',identity:false,filename,
      pdf:async()=>{
        const response=await fetch(file(path,data.skill,'pdf')).catch(()=>null);
        if(!response?.ok) return QabasReportPdf.documentPdf(output(),options);
        const blob=await response.blob();
        if(await blob.slice(0,5).text()!=='%PDF-') throw Error('Invalid lesson PDF');
        return blob.type==='application/pdf'?blob:new Blob([blob],{type:'application/pdf'});
      },
      html:()=>QabasPrint.preview(output(),options),
      print:()=>QabasPrint.print(output(),{...options,filename:filenameOptions})});
  }
  const valid = (value,count) => Number.isInteger(value) && value>=0 && value<count;
  function open(path,skill,phase) {
    if (!lesson(path,skill)) return false;
    const address=location.href;
    const retained=QabasNavigation.retained?.learnMaster;
    qbPage(path,'تعلّم وأتقن','<div class="q-learning-workspace qlm"><p role="status">جارٍ فتح ملخص الدرس…</p></div>','companion');
    const root=document.querySelector('.qlm');
    QabasNavigation.waitFor(load(path,skill).then(data=>{
      if(root.isConnected&&location.href===address)render(root,path,skill,phase,data,retained);
    }).catch(()=>{
      if(root.isConnected&&location.href===address)root.innerHTML='<p role="status">تعذّر فتح الملخص. حاول مجددًا عند توفّر الاتصال.</p>'+
        lessonBack(path,skill);
    }));
    return true;
  }
  function lessonBack(path,skill) {
    return '<a class="btn secondary qlm-action" data-qabas-back href="#'+qbEscape(qbCompanionRoute(path,skill))+'">'+
      actionLabel('back','العودة إلى الدرس')+'</a>';
  }
  function render(root,path,skill,phase,data,retained) {
    const course = qbCurriculum(path).lessons.find(entry=>entry.id===skill);
    if (!course) return false;
    const storage='learn-master:'+path+'|'+skill;
    const restored=retained?.path===path&&retained?.skill===skill?retained:null;
    const prior=restored?.state||qbRead(storage,{})||{};
    const requestedPhase=phaseTargets.indexOf(phase);
    const state={phase:!restored&&requestedPhase>=0?requestedPhase:valid(prior.phase,phases.length)?prior.phase:0,
      example:valid(prior.example,data.examples.length)?prior.example:0,method:0,step:0,paired:0,question:0};
    const syncMethod=()=>{
      const methods=data.examples[state.example].methods;
      state.method=valid(prior.method,methods.length)?prior.method:0;
      const method=methods[state.method];
      state.step=valid(prior.step,method.steps.length+1)?prior.step:0;
      state.paired=method.model && valid(prior.paired,method.model.known+1)?prior.paired:0;
    };
    syncMethod();
    state.question=valid(prior.question,data.practice.length)?prior.question:0;
    const emptyAttempt=()=>({choice:null,value:'',feedback:'',correct:false,submitted:false});
    let attempt=restored?.attempt||emptyAttempt();
    const save=()=>qbWrite(storage,state);
    const label=qbEscape(course.chapter)+' · '+(data.term===1?'الفصل الدراسي الأول':'الفصل الدراسي الثاني');
    root.innerHTML='<header><h3>'+qbEscape(course.title)+'</h3><p>'+label+'</p></header>'+
      (QabasRoles.role==='parent'&&data.family?'<p>'+qbEscape(data.family)+'</p>':'')+
      '<ol class="qabas-ordered-cards qlm-phases q-lab-directory" data-qlm-phases aria-label="مراحل الدرس">'+phases.map((name,i)=>
        '<li><button type="button" class="q-lab-card qlm-phase-card" data-qlm="phase" data-index="'+i+
        '" aria-controls="qlm-stage">'+phaseIcon(phaseIcons[i])+'<strong>'+name+'</strong></button></li>').join('')+'</ol>'+
      '<section class="learning-box qlm-stage" id="qlm-stage" aria-labelledby="qlm-title">'+
      '<div data-qlm-stage></div><nav class="qlm-stage-nav" aria-label="التنقل بين المراحل">'+
      button('previous-phase',actionLabel('back','المرحلة السابقة'))+
      '<span data-qlm-progress aria-live="polite"></span>'+
      button('next-phase',actionLabel('next','المرحلة التالية'))+'</nav></section>'+
      '<section class="learning-box qlm-summary-panel" aria-label="ملخص الدرس"><details class="qlm-reader" id="qlm-reader">'+
      '<summary>'+QabasIcons.html('library')+' <span>عرض ملخص الدرس</span></summary><div data-qlm-summary></div></details>'+
      '<details class="qlm-source" id="qlm-source"><summary>المرجع المدرسي · ص '+qbEscape(data.references.student.pages)+'</summary>'+
      '<p>'+cited(data)+'</p></details><div class="q-workspace-actions qlm-summary-actions">'+
      button('print',actionLabel('print','طباعة ملخص الدرس'))+
      button('download',actionLabel('download','تنزيل الملخص PDF'))+lessonBack(path,skill)+'</div></section>';
    const stage=root.querySelector('[data-qlm-stage]');
    const reader=root.querySelector('.qlm-reader');
    function buildSummary(){
      const target=reader.querySelector('[data-qlm-summary]');
      if(reader.open&&!target.firstChild){
        const summary=printable(data,Number(path[5]),false);
        summary.querySelector('[data-lesson-reference]').remove();
        target.append(summary);
      }
    }
    reader.open=Boolean(restored?.reader);
    buildSummary();
    reader.addEventListener('toggle',buildSummary);
    views.set(root,()=>({path,skill,state:{...state},attempt:{...attempt},reader:reader.open}));
    const modelMarkup = (model,interactive) => {
      const tokens=count=>Array.from({length:count},(_,index)=>'<span class="qlm-token'+(interactive&&index<state.paired?' paired':'')+'"></span>').join('');
      return '<div class="qlm-model"><div class="qlm-model-sides"><div><strong>الطرف الأول</strong><div class="qlm-tokens" aria-label="'+arNum(model.known)+' قطع وعلبة مجهولة">'+
        tokens(model.known)+'<span class="qlm-box">'+qbEscape(model.variable)+'</span></div></div>'+
        '<span class="qlm-model-equals">=</span><div><strong>الطرف الثاني</strong><div class="qlm-tokens" aria-label="'+arNum(model.total)+' قطع">'+tokens(model.total)+'</div></div></div>'+
        (interactive?'<p role="status">'+(state.paired===model.known?'عُدّ القطع المتبقية لمعرفة قيمة '+qbEscape(model.variable)+'.':'قطع جرت مقابلتها: '+arNum(state.paired))+'</p>'+
          '<div class="q-workspace-actions">'+button('pair','قابِل قطعةً من كل طرف',state.paired===model.known?'disabled':'')+
          button('unpair','أعِد النموذج',state.paired?'':'disabled')+'</div>':'')+'</div>';
    };
    const estimatePilot=path==='timss4math'&&skill==='2-2';
    const prismPilot=path==='timss8math'&&skill==='7-5';
    let playback=null;
    const roundingExamples=[
      {numbers:[1842,2377],bounds:[[1800,1900],[2300,2400]],rounded:[1800,2400],operation:'+'},
      {numbers:[8210,3740],bounds:[[8000,9000],[3000,4000]],rounded:[8000,4000],operation:'−'}
    ];
    function roundingVisual() {
      if(!estimatePilot||!state.step)return '';
      const {numbers,bounds,rounded,operation}=roundingExamples[state.example];
      const lines=bounds.map(([low,high],i)=>{
        const mid=(low+high)/2,x=16+288*(numbers[i]-low)/(high-low);
        const selected=rounded[i]===low?16:304;
        const label='العدد '+arNum(numbers[i])+' أقرب إلى '+arNum(rounded[i]);
        return '<div><p>'+label+'</p><svg viewBox="0 0 320 42" role="img" aria-label="'+label+'">'+
          '<path d="M16 22H304 M16 17V27 M160 17V27 M304 17V27" fill="none" stroke="currentColor" stroke-width="2"/>'+
          '<circle cx="'+x+'" cy="22" r="4" fill="currentColor"/><circle cx="'+selected+'" cy="22" r="7" fill="none" stroke="currentColor" stroke-width="2"/>'+
          '</svg><div class="qlm-round-ticks" dir="ltr"><bdi>'+arNum(low)+'</bdi><bdi>'+arNum(mid)+'</bdi><bdi>'+arNum(high)+'</bdi></div></div>';
      }).join('');
      const result=operation==='+'?rounded[0]+rounded[1]:rounded[0]-rounded[1];
      return '<div class="qlm-rounding">'+lines+(state.step>=2?'<p dir="ltr" class="qlm-round-result">'+
        [arNum(rounded[0]),operation,arNum(rounded[1]),'=',arNum(result)].join(' ')+'</p>':'')+'</div>';
    }
    function prismVisual() {
      return '<details class="qlm-prism"><summary>استكشف المنشور المستطيل</summary>'+
        '<div class="qlm-prism-scene" role="img" aria-label="منشور مستطيل، ستة أوجه وثمانية رؤوس واثنا عشر حرفًا">'+
        '<div class="qlm-prism-solid">'+Array.from({length:6},()=>'<span></span>').join('')+'</div></div>'+
        '<label>زاوية الدوران <input type="range" min="0" max="360" step="5" value="25" data-prism-angle></label>'+
        '<output data-prism-output>٢٥°</output><p>أدر المنشور ولاحظ الأوجه المستطيلة المتقابلة.</p></details>';
    }
    function pausePlayback() { clearTimeout(playback); playback=null; }
    function playSteps() {
      const length=data.examples[state.example].methods[state.method].steps.length;
      if(state.step>=length)state.step=0;
      const advance=()=>{
        if(!root.isConnected||state.phase!==1||document.hidden){pausePlayback();return;}
        state.step++;
        if(state.step<length)playback=setTimeout(advance,2400);
        else pausePlayback();
        save();
        updateStage();
      };
      playback=setTimeout(advance,2400);
      updateStage('[data-qlm="pause-steps"]');
    }
    function learn() {
      const example=data.examples[state.example],method=example.methods[state.method];
      const matching=Boolean(method.model)&&state.step>=2;
      const blocked=matching&&state.paired!==method.model.known;
      const visible=method.steps.slice(0,state.step).map(step=>step.model&&blocked?{text:step.text}:step);
      if(blocked) visible.splice(2);
      const examplePicker=data.examples.length>1?'<div class="q-workspace-actions">'+data.examples.map((e,i)=>
        button('example',qbEscape(e.title),'data-index="'+i+'" aria-pressed="'+(i===state.example)+'"')).join('')+'</div>':'';
      return examplePicker+tone('example','<h4>'+qbEscape(example.title)+'</h4>'+
        (estimatePilot?'':exampleMath(example,method))+
        (example.methods.length>1?'<div class="q-workspace-actions">'+example.methods.map((m,i)=>button('method',qbEscape(m.title),'data-index="'+i+'" aria-pressed="'+(i===state.method)+'"')).join('')+'</div>':'')+
        '<p class="qlm-method-title">'+qbEscape(method.title)+'</p>'+
        stepsMarkup(visible,method)+(method.model&&state.step?modelMarkup(method.model,matching):
          state.step&&method.diagram?'<div class="qv3-lesson-diagram">'+methodVisual(method)+'</div>':'')+
        (method.labRoute?actionButton(method.labRoute,'افتح التجربة المرتبطة'):'')+roundingVisual()+(prismPilot?prismVisual():'')+
        (estimatePilot?'<div class="q-workspace-actions">'+(playback?button('pause-steps','إيقاف العرض'):button('play-steps','تشغيل الشرح'))+
          button('reset-steps','إعادة الشرح')+'</div>':'')+
        (state.step<method.steps.length?'<div class="q-workspace-actions">'+button('step',state.step?'أظهر الخطوة التالية':'أظهر الخطوة الأولى',blocked?'disabled':'',true)+'</div>':''));
    }
    function practice() {
      const q=data.practice[state.question];
      const options=q.type==='choice'?'<div class="qlm-options">'+q.options.map((value,index)=>button('choice',
        QabasChoices.content(index,choiceValue(value)),'data-index="'+index+'" aria-pressed="'+(attempt.choice===index)+'" '+(attempt.submitted?'disabled':''))).join('')+'</div>':
        '<label>إجابتك <input name="qlm-answer" inputmode="'+(Number.isInteger(q.answer)?'numeric':'decimal')+'" dir="auto" autocomplete="off" value="'+qbEscape(attempt.value)+'" '+(attempt.submitted?'disabled':'')+'></label>';
      return '<p class="qlm-domain">'+qbEscape(q.domain)+' · '+arNum(state.question+1)+' من '+arNum(data.practice.length)+'</p>'+para(q.prompt)+
        (q.equation?math(q.equation):'')+'<form data-qlm-form>'+options+
        '<div class="q-workspace-actions"><button class="btn primary" type="submit" '+(attempt.submitted||(q.type==='choice'&&attempt.choice===null)?'disabled':'')+'>تأكيد الإجابة</button>'+
        (attempt.submitted&&!attempt.correct?button('retry','أعد المحاولة'):'')+'</div></form>'+
        (attempt.feedback?tone(attempt.correct?'correct':'wrong','<div class="qv3-feedback">'+
          (globalThis.QabasVisualV2?.pose(attempt.correct?'achievement':'retry')||'')+'<p role="status">'+
          (attempt.correct?'✓ ':'✕ ')+qbEscape(attempt.feedback)+(attempt.correct&&q.verification?' '+math(q.verification):'')+'</p></div>'):'')+
        (attempt.submitted&&!attempt.correct?'<details><summary>الإجابة والتفسير</summary>'+para(solution(q))+'</details>':'')+
        '<div class="q-workspace-actions">'+(state.question>0?button('previous-question','السؤال السابق'):'')+
        (state.question<data.practice.length-1?button('next-question','السؤال التالي'):'')+
        actionButton(QabasDiagnostics.route(path,[skill],'setup'),'انتقل إلى تقويم مستقل')+'</div>';
    }
    function updateStage(focus) {
      root.querySelectorAll('[data-qlm="phase"]').forEach((card,i)=>{
        if(i===state.phase)card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      });
      root.querySelector('[data-qlm="previous-phase"]').disabled=state.phase===0;
      root.querySelector('[data-qlm="next-phase"]').disabled=state.phase===phases.length-1;
      root.querySelector('[data-qlm-progress]').textContent='المرحلة '+arNum(state.phase+1)+' من '+arNum(phases.length);
      const view=state.phase===0?tone('attention','<h4>فكرة الدرس</h4>'+para(data.idea)+
        (data.recall!==data.idea?para(data.recall):''))+glossary(data):
        state.phase===1?learn():state.phase===2?data.misconceptions.map(misconception).join(''):practice();
      stage.innerHTML='<h3 id="qlm-title" tabindex="-1">'+phases[state.phase]+'</h3>'+view;
      if(focus) (root.querySelector(focus)||stage.querySelector('h3')).focus({preventScroll:true});
    }
    root.addEventListener('input',event=>{
      if(event.target.name==='qlm-answer') attempt.value=event.target.value;
      if(event.target.matches('[data-prism-angle]')){
        const angle=Number(event.target.value);
        const model=event.target.closest('.qlm-prism');
        model.querySelector('.qlm-prism-solid').style.setProperty('--prism-angle',angle+'deg');
        model.querySelector('[data-prism-output]').value=arNum(angle)+'°';
      }
    });
    root.addEventListener('submit',event=>{
      if(!event.target.matches('[data-qlm-form]')) return;
      event.preventDefault();
      const q=data.practice[state.question];
      if (attempt.submitted || (q.type==='choice'?attempt.choice===null:!attempt.value.trim())) return;
      attempt.correct=q.type==='choice'?attempt.choice===q.answer:
        QabasNumericAnswer.gradeGame({a:q.answer},attempt.value)===true;
      attempt.feedback=q.type==='choice'?q.feedback[attempt.choice]:attempt.correct?q.success:q.hint;
      attempt.submitted=true;
      updateStage(attempt.correct?'[data-qlm="next-question"]':'[data-qlm="retry"]');
    });
    root.addEventListener('click',event=>{
      const target=event.target.closest('[data-qlm]');
      if(!target||target.disabled) return;
      const {qlm:action,index}=target.dataset, i=Number(index);
      if(action==='play-steps')return playSteps();
      if(action==='pause-steps'){pausePlayback();return updateStage('[data-qlm="play-steps"]');}
      if(action==='reset-steps'){pausePlayback();state.step=0;save();return updateStage('[data-qlm="play-steps"]');}
      if(['phase','previous-phase','next-phase','example','method','step'].includes(action))pausePlayback();
      if (action==='print'||action==='download') return documentFor(action,data,path);
      if (action==='phase'||action==='previous-phase'||action==='next-phase') {
        const next=action==='phase'?i:state.phase+(action==='next-phase'?1:-1);
        if(next===state.phase||!valid(next,phases.length))return;
        state.phase=next;
        save();
        updateStage(action==='phase'?'[data-qlm="phase"][data-index="'+i+'"]':'#qlm-title');
        if(action!=='phase'){
          const title=stage.querySelector('h3');
          const bounds=title.getBoundingClientRect();
          if(bounds.top<0||bounds.bottom>innerHeight)title.scrollIntoView({block:'start',behavior:'instant'});
        }
        return;
      }
      if (action==='step') state.step++;
      if (action==='example'||action==='method') {
        if (action==='example') { state.example=i; state.method=0; }
        else state.method=i;
        state.step=state.paired=0;
      }
      if (action==='pair') state.paired++;
      if (action==='unpair') { state.paired=0; state.step=2; }
      if (action==='choice') attempt.choice=i;
      if (['previous-question','next-question','retry'].includes(action)) {
        if (action!=='retry') state.question+=action==='next-question'?1:-1;
        attempt=emptyAttempt();
      }
      save();
      const selector='[data-qlm="'+action+'"]'+(index===undefined?'':'[data-index="'+i+'"]');
      updateStage(action==='retry'?'input[name="qlm-answer"],[data-qlm="choice"]':selector);
    });
    updateStage();
    return true;
  }
  async function conceptReview(path,skill) {
    const indexed=lesson(path,skill);
    if(!indexed) return null;
    const data=await load(path,skill);
    if(data.term!==indexed.term || data.chapter!==indexed.chapter || data.title!==indexed.title) return null;
    const terms=(data.reviewTerms??data.terms)?.filter(term=>Array.isArray(term)&&term.length===2&&
      term.every(value=>typeof value==='string'&&value.trim()));
    if(!terms?.length) return null;
    const example=data.examples?.[0];
    const method=example?.methods?.[0];
    const illustration=method?methodVisual(method):'';
    const application=method?.steps?.length?
      '<details class="qb-concept-example"><summary>مثال من الدرس</summary><h4>'+qbEscape(example.title)+'</h4>'+
      exampleMath(example,method)+illustration+stepsMarkup(method.steps,method)+'</details>':'';
    const html=glossary({terms})+application+'<p class="qb-concept-source">'+cited(data)+'</p>';
    return {idea:data.idea,html};
  }

  const snapshot=container=>views.get(container.querySelector('.qlm'))?.();
  globalThis.QabasLearnMaster=Object.freeze({lesson,verified,route,link,open,conceptReview,snapshot,summary:printable});
})();
