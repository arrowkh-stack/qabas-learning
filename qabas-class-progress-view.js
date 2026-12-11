/* Teacher dashboard figures share the same SVG and data tables in screen and PDF reports. */
(()=>{
  const mastery=QabasMastery, model=QabasClassProgress;
  const escape=QabasPrint.escape;
  const number=new Intl.NumberFormat('ar-BH-u-nu-arab',{maximumFractionDigits:1});
  const calendar=new Intl.DateTimeFormat('ar-BH-u-ca-gregory-nu-arab',{dateStyle:'medium',timeZone:'Asia/Bahrain'});
  const date=t=>t?calendar.format(t):'التاريخ غير متاح';
  const n=x=>number.format(x);
  const fmt=x=>x==null?'أدلة غير كافية':n(x)+'٪';
  const deltaText=x=>(x>0?'+':x<0?'−':'')+n(Math.abs(x));
  const delta=x=>x==null?'—':'<bdi dir="ltr">'+deltaText(x)+'</bdi>';
  const change=x=>delta(x)+' نقطة مئوية';
  const range=([a,b])=>model.day(a)===model.day(b)?date(a):date(a)+' إلى '+date(b);
  const descriptions={
    up:['↑','ارتفاع الأداء المقاس'],steady:['↔','عدم تغير الأداء المقاس'],down:['↓','انخفاض الأداء المقاس'],
    insufficient:['○','أدلة غير كافية للمقارنة'],none:['—','لا توجد نتائج']
  };
  const disclaimer='تعرض المؤشرات تغيرًا وصفيًا في أداء البنود المقاسة محليًا وفق إطار TIMSS 2027. لا تُعبّر عن درجة دولية أو دلالة إحصائية.';
  const typeLabel={short:'اختبار إلكتروني',full:'اختبار إلكتروني شامل',filtered:'اختبار إلكتروني محدد النطاق',
    skills:'تشخيص مهارة',diagnostic:'اختبار تشخيصي',practice:'تدريب مؤهّل',classroom:'تقويم صفي',paper:'اختبار ورقي مصحّح'};
  const table=(labels,rows)=>rows.length?QabasPrint.table('',labels,rows).replace('<h2 class="qprint-section"></h2>',''):
    '<p>أدلة غير كافية.</p>';
  const cards=values=>'<div class="qcr-counts">'+values.map(([label,value])=>
    '<div><b>'+value+'</b><span>'+label+'</span></div>').join('')+'</div>';
  const datePeriod=pair=>pair.ranges?pair.ranges.map(range).join(' ← '):date(pair.date)+' ← '+date(pair.currentDate);
  const direction=key=>'<span class="qcp-direction" data-direction="'+key+'"><span aria-hidden="true">'+descriptions[key][0]+
    '</span> '+descriptions[key][1]+'</span>';
  function status(view){
    const results=view.scored;
    if(!results)return 'أضف تقريرًا يتضمن نتيجة مقوّمة لتظهر نقطة الأداء الأولى.';
    if(view.students)return 'يلزم لكل طالب قياسان مستقلان متكافئان في المحتوى والصعوبة قبل احتساب التغير الجماعي.';
    const suffix=' يلزم قياس لاحق مستقل مماثل في المحتوى والصعوبة وتوزيع الأسئلة لتحديد مقدار التقدّم.';
    return view.latestResult?'أحدث نتيجة متاحة '+fmt(model.score(view.latestResult.attempt))+' · '+date(view.latestResult.attempt.date)+'.'+suffix:suffix.trim();
  }
  function summary(view,subject,print=false){
    const p=view.primary,group=!!view.students;
    const totals=group?[['الطلبة المسجلون',n(view.students.size)],['لديهم نتائج',n(view.scored)],
      ['لديهم قياسان قابلان للمقارنة',n(view.comparable)]]:[];
    const metrics=p?[['الأداء الأولي المقارن',fmt(p.initial)],['الأداء الحالي المقارن',fmt(p.current)],
      ['مقدار التغير',print?deltaText(p.change)+' نقطة مئوية':change(p.change)]]:[];
    const coverage=!p?'':group?n(p.participants.length)+' من الطلبة ضمن القياس المعروض · '+n(p.questions)+' بندًا في القياسين':
      typeLabel[p.source]+' · '+n(p.first.count+p.last.count)+' بندًا مستقلًا في القياسين';
    const values=[...totals,...metrics];
    return (values.length?(print?QabasPrint.metrics(values.map(([label,value])=>({label,value,tone:'info'}))):cards(values)):'')+
      (p?'<p class="qcp-scope">'+escape(subject(p.path))+' · '+datePeriod(p)+' · '+coverage+'</p>'+
        (group&&view.students.size>p.participants.length?'<p>خارج هذه المقارنة · بلا نتائج '+n(view.students.size-view.scored)+
          ' · بلا قياسين متكافئين '+n(view.scored-view.comparable)+' · في نطاق آخر '+n(view.comparable-p.participants.length)+'.</p>':''):
        '<p class="qcp-scope">'+status(view)+'</p>');
  }
  const ink='#245364',firstColor='#a4752d',lastColor='#20766b';
  const axisY=value=>160-value*1.26;
  const axis=(left,right)=>[0,25,50,75,100].map(value=>'<line class="qcp-gridline" x1="'+left+'" x2="'+right+'" y1="'+axisY(value)+
    '" y2="'+axisY(value)+'" stroke="#c5d6d7"/><text x="'+(left-10)+'" y="'+(axisY(value)+4)+
    '" text-anchor="end" data-label-direction="ltr">'+n(value)+'٪</text>').join('');
  const svg=(width,height,label,markup,interactive=false)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+
    '" width="'+width+'" height="'+height+'" class="qcp-chart" data-pdf-shaped-labels role="'+(interactive?'group':'img')+'" aria-label="'+escape(label)+
    '" font-family="IBM Plex Sans Arabic, sans-serif" font-size="13" fill="'+ink+'">'+markup+'</svg>';
  const timePoints=(view,p)=>{
    if(view.students)return p?[{title:'الأداء الأولي للطلبة المشتركين',date:p.date,span:p.ranges[0],rate:p.initial,
      n:p.participants.length},{title:'الأداء الحالي للطلبة أنفسهم',date:p.currentDate,span:p.ranges[1],rate:p.current,n:p.participants.length}]:[];
    if(p)return p.series.map(item=>({title:item.row.title||typeLabel[item.source],date:item.date,rate:model.score(item),
      n:item.count,points:item.points,max:item.possible}));
    const a=view.latestResult?.attempt;
    return a?.date?[{title:a.title||'نتيجة أولية',date:a.date,rate:model.score(a),n:a.total,points:a.points,max:a.possible}]:[];
  };
  function plot(points,current=0,print=false,group=false){
    if(!points.length)return '';
    const first=points[0].date,last=points.at(-1).date,span=last-first;
    const x=index=>span?68+424*(points[index].date-first)/span:280;
    const y=index=>axisY(points[index].rate);
    const details=point=>group?n(point.n)+' من الطلبة':
      n(point.points)+' من '+n(point.max)+(point.n==null?'':' · '+n(point.n)+' سؤالًا');
    const path=points.length>1?'<polyline points="'+points.map((_,i)=>x(i)+','+y(i)).join(' ')+
      '" fill="none" stroke="'+lastColor+'" stroke-width="3"/>':'';
    const dots=points.map((point,i)=>'<circle '+(print?'':('data-qcp-point="'+i+'" tabindex="0" role="button" aria-label="'+
      escape(date(point.date)+' · '+fmt(point.rate))+'" aria-pressed="'+(i===current)+'" '))+
      'cx="'+x(i)+'" cy="'+y(i)+'" r="'+(print?5:8)+'" fill="'+(i===0?firstColor:lastColor)+'" stroke="#fff" stroke-width="2"/>').join('');
    const marks=points.flatMap((point,i)=>i===0||i===points.length-1?[i]:[]).map(i=>
      '<text x="'+x(i)+'" y="184" text-anchor="'+(points.length===1?'middle':i===0?'start':'end')+'"'+
      (group?'':' data-label-direction="ltr"')+'>'+
      escape(group?(i===0?'فترة القياس الأول':'فترة القياس اللاحق'):date(points[i].date))+'</text>').join('');
    const rows=points.map(point=>[escape(point.title),escape(point.span?range(point.span):date(point.date)),fmt(point.rate),details(point)]);
    return svg(530,200,'القياسات المؤرخة للأداء الوصفي',axis(55,507)+path+dots+marks,!print)+
      (print?table(['النشاط أو القياس','التاريخ','الأداء','حجم الأدلة'],rows):
        '<p class="qcp-point-info" data-qcp-point-info aria-live="polite">'+rows[current].join(' · ')+'</p>'+
        '<details><summary>بيانات الرسم البياني</summary>'+table(['النشاط أو القياس','التاريخ','الأداء','حجم الأدلة'],rows)+'</details>');
  }
  function timeline(view,print=false,subject){
    const group=!!view.students,compare=view.primary;
    const first=timePoints(view,compare);
    const series=!group&&view.series.length>1?view.series.slice(1):[];
    const one=(data,active)=>plot(data,active,false,group);
    const supplementary=series.map(p=>{
      const name=escape(subject(p.path))+' · '+typeLabel[p.source]+' · '+datePeriod(p)+' · '+change(p.change);
      return print?'':'<details><summary>'+name+'</summary><div data-qcp-chart>'+one(timePoints(view,p),0)+'</div></details>';
    }).join('');
    if(!first.length)return '';
    return '<section class="learning-box qcp-figure"><h3>'+(compare?'القياسات عبر الزمن':'نقطة الأداء المتوفرة')+'</h3>'+
      '<div data-qcp-chart>'+plot(first,0,print,group)+'</div>'+
      (group&&compare?'<p>تمثل النقطتان متوسطَي القياس الأول واللاحق للطلبة أنفسهم، خلال الفترتين المبينتين.</p>':'')+
      supplementary+'</section>';
  }
  function activatePoint(container,index){
    const dots=Array.from(container.querySelectorAll('[data-qcp-point]')),row=container.querySelectorAll('tbody tr')[index];
    if(!dots[index]||!row)return;
    dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));
    container.querySelector('[data-qcp-point-info]').textContent=Array.from(row.cells,cell=>cell.textContent.trim()).join(' · ');
  }
  function bars(rows){
    if(!rows.some(row=>row.current!==null))return '';
    const width=550,column=460/rows.length;
    const rect=(x,value,color,id)=>value===null?'':'<rect x="'+x+'" y="'+axisY(value)+'" width="21" height="'+Math.max(value*1.26,2)+
      '" rx="2" fill="'+color+'"><title>'+escape(id+' '+fmt(value))+'</title></rect>';
    return svg(width,210,'الأعمدة المزدوجة للأداء الأولي والحالي',axis(52,530)+rows.map((row,i)=>{
      const x=60+i*column+column/2;
      return rect(x-25,row.initial,firstColor,'أولي')+rect(x+4,row.current,lastColor,'حالي')+
        '<text text-anchor="middle" x="'+x+'" y="186">'+escape(row.label)+'</text>';
    }).join('')+'<rect x="12" y="196" width="11" height="11" fill="'+firstColor+'"/><text x="29" y="207">أولي</text>'+
      '<rect x="83" y="196" width="11" height="11" fill="'+lastColor+'"/><text x="101" y="207">حالي</text>');
  }
  function domains(view,path,axis,print=false){
    const rows=model.summaries(view,axis,path,mastery);
    const data=table(['المجال','الأداء الأولي','الأداء الحالي','التغير بالنقاط المئوية','الطلبة المقارنون','الأسئلة المستقلة'],
      rows.map(row=>[escape(row.label),row.initial===null?'—':fmt(row.initial),fmt(row.current),delta(row.change),
        row.participants?n(row.participants):'—',
        n(row.change===null?row.questions:row.pairedQuestions)]));
    return bars(rows)+(print?data:'<div class="qcp-table">'+data+'</div>');
  }
  function skills(view,path,print=false){
    const columns=['الدرس','المهارة','أسئلة مستقلة','محاولات','الأداء','التغير بالنقاط المئوية','آخر قياس'];
    const byUnit=new Map();
    for(const item of model.summaries(view,'skill',path,mastery)){
      const unit=item.unit||'الوحدة غير محددة';
      if(!byUnit.has(unit))byUnit.set(unit,[]);
      byUnit.get(unit).push([escape(item.lessonTitle||'الدرس غير محدد'),escape(item.label),n(item.questions),n(item.attempts),
        fmt(item.current),delta(item.change),date(item.date)]);
    }
    return [...byUnit].map(([unit,rows])=>print?'<h4>'+escape(unit)+'</h4>'+table(columns,rows):
      '<details><summary>'+escape(unit)+'</summary><div class="qcp-table">'+table(columns,rows)+'</div></details>').join('')||
        '<p>لا تتوفر أسئلة موثّقة لهذا النطاق.</p>';
  }
  function support(view,path,practice,{print=false,roster}={}){
    const students=view.students?[...view.students]:[[null,view]];
    const results=model.summaries(view,'skill',path,mastery).map(skill=>{
      const items=students.flatMap(([id,student])=>{
        const rows=student.observed.filter(row=>row.path===path&&row.skill===skill.key);
        const evaluation=mastery.assessment(rows);
        if(!evaluation.independent)return [];
        return [{id,kind:mastery.suggest(rows).kind}];
      });
      return {...skill,repeated:items.filter(item=>item.kind==='examples'||item.kind==='review').map(item=>item.id),
        enrichment:items.filter(item=>item.kind==='extend').map(item=>item.id),
        qualified:items.filter(item=>item.kind!=='explore').length};
    });
    const review=results.filter(row=>row.repeated.length).sort((a,b)=>b.repeated.length-a.repeated.length).slice(0,4);
    const enrich=results.filter(row=>row.enrichment.length).sort((a,b)=>b.enrichment.length-a.enrichment.length).slice(0,3);
    const make=(row,ids,review=false)=>{
      const link=!print&&practice?.(path,row.lesson||row.key);
      const names=!print&&roster?ids.map(id=>roster.get(id)?.name).filter(Boolean):[];
      const scope=!review?'فرصة إثراء':ids.length===1?'متابعة فردية':ids.length===students.length?'متابعة جماعية':'متابعة مجموعة';
      const group=view.students?' · '+scope+' · '+n(ids.length)+' من '+n(students.length)+' من الطلبة':'';
      return '<li>'+escape(row.label)+group+(link?' · <a href="'+escape(link)+'">افتح التدريب المرتبط</a>':'')+
        ' · '+n(row.questions)+' من الأدلة المستقلة'+
        (row.date?' · آخر قياس '+date(row.date):'')+
        (names.length?'<details><summary>أسماء الطلبة</summary><ul>'+names.map(name=>'<li>'+escape(name)+'</li>').join('')+'</ul></details>':'')+'</li>';
    };
    const missing=model.summaries(view,'cognition',path,mastery).filter(row=>row.current===null).map(row=>row.label);
    const insufficient=results.filter(row=>!row.qualified).slice(0,6).map(row=>escape(row.label));
    return (review.length?'<h4>مجموعات المراجعة حسب المهارة</h4><ul>'+review.map(row=>make(row,row.repeated,true)).join('')+'</ul>':'')+
      (enrich.length?'<h4>جوانب قوة وفرص إثراء</h4><ul>'+enrich.map(row=>make(row,row.enrichment)).join('')+'</ul>':'')+
      (insufficient.length?'<p><strong>مهارات تحتاج إلى أدلة إضافية</strong> '+insufficient.join('، ')+'.</p>':'')+
      (missing.length?'<p>اجمع أدلة إضافية في '+escape(missing.join('، '))+'.</p>':'')+
      (!review.length&&!enrich.length?'<p>تتضح أولويات الدعم مع ورود إجابات مستقلة إضافية.</p>':'');
  }
  function directionChart(view,roster){
    const all=[...view.students];
    return '<div class="qcp-directions">'+Object.keys(descriptions).map(key=>{
      const rows=all.filter(([,student])=>student.direction===key);
      return '<details><summary>'+direction(key)+' <b>'+n(rows.length)+'</b><meter min="0" max="'+Math.max(1,all.length)+
        '" value="'+rows.length+'" aria-label="'+descriptions[key][1]+'"></meter></summary><ul>'+
        rows.map(([id,profile])=>'<li><button class="btn secondary" type="button" data-cr="student" data-student="'+escape(id)+'">'+
          escape(roster.get(id)?.name)+'</button>'+ (profile.primary?' '+change(profile.primary.change):'')+'</li>').join('')+
        (rows.length?'':'<li>لا يوجد طلبة في هذه الفئة.</li>')+'</ul></details>';
    }).join('')+'</div><p>الاتجاه يصف الفرق الحسابي بين القياسين المؤهلين.</p>';
  }
  function intervention(view,subject,detailed){
    const p=view.intervention;
    if(!p)return view.interventionPending?'<p>بانتظار القياس بعد التدخل</p>':'';
    const labels=['قبل التدخل','بعد التدخل'];
    const graph=svg(400,198,'الأداء قبل التدخل '+fmt(p.initial)+'، وبعد التدخل '+fmt(p.current),axis(55,379)+
      [p.initial,p.current].map((value,i)=>{
        const x=i?300:135,y=axisY(value);
        return '<rect x="'+(x-29)+'" y="'+Math.min(y,158)+'" width="58" height="'+Math.max(160-y,2)+
          '" rx="2" fill="'+(i?lastColor:firstColor)+'"/>'+
          '<text x="'+x+'" y="'+(y-9)+'" text-anchor="middle" font-size="16" data-label-direction="ltr">'+fmt(value)+'</text>'+
          '<text x="'+x+'" y="185" text-anchor="middle" font-size="17">'+labels[i]+'</text>';
      }).join(''));
    const matches=p.participants?p.participants.map(({id,pair})=>({profile:view.students.get(id),pair})):[{profile:view,pair:p}];
    const skills=new Map();
    for(const {profile,pair} of matches)for(const item of pair.breakdown.filter(item=>item.axis==='skill')){
      const match=session=>session.profile.find(row=>row.axis==='skill'&&row.label===item.label&&row.n>=mastery.minimum);
      if(!match(pair.first)||!match(pair.last))continue;
      if(!skills.has(item.label))skills.set(item.label,{label:profile?.skillMeta.get(pair.path+'|'+item.label)?.label||item.label,rows:[]});
      skills.get(item.label).rows.push(item);
    }
    const mean=(rows,fn)=>rows.reduce((sum,row)=>sum+fn(row),0)/rows.length;
    const stats=[...skills.values()].map(({label,rows})=>[escape(label),fmt(mean(rows,row=>row.from)),fmt(mean(rows,row=>row.to)),
      delta(mean(rows,row=>row.to-row.from)),n(rows.length)]);
    return graph+'<p>التغير المرصود بعد التدخّل '+change(p.change)+' · '+escape(subject(p.path))+' · '+datePeriod(p)+
      (p.participants?' · '+n(p.participants.length)+' من الطلبة':'')+'</p>'+
      '<p>لا يكفي الفرق وحده لتحديد أثر التدخّل سببيًا.</p>'+(detailed&&stats.length?
        '<div class="qcp-table">'+table(['المهارة',...labels,'التغيّر بالنقاط المئوية',
          ...(p.participants?['الطلبة المقارنون']:[])],p.participants?stats:stats.map(row=>row.slice(0,-1)))+'</div>':'');
  }
  globalThis.QabasClassProgressView=Object.freeze({summary,status,timeline,activatePoint,domains,skills,support,direction,directionChart,
    intervention,delta,change,fmt,date,disclaimer});
})();
