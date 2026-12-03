(() => {
  const title='رحلة تقدّم ابني';
  const types={exam:'الاختبارات الإلكترونية',diagnostic:'التشخيص التعليمي',practice:'التدريبات التفاعلية',
    daily:'تحديات TIMSS 2027',game:'الألعاب التعليمية',lab:'مختبرات قَبَس'};
  const paths=['timss4math','timss4science','timss8math','timss8science'];
  const games={treasures:'مغامرة كنوز الأعداد',drive:'سباق المعرفة – طرق البحرين'};
  const gameTopics={
    treasures:["القيمة المنزلية","الجمع والطرح","تنظيم البيانات وتفسيرها","الأنماط والجبر","مهارات الضرب","الضرب والقسمة"],
    drive:["القيمة المنزلية والتقريب","الجمع والطرح","البيانات وتفسيرها","الأنماط والجبر","مهارات الضرب","الضرب والقسمة"]
  };
  const status=QabasMastery.labels;
  const independent=new Set(['lesson','independent','reasoning','review','guided','prerequisite','bank']);
  const number=new Intl.NumberFormat('ar-BH-u-nu-arab',{maximumFractionDigits:1});
  const civil=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Bahrain'});
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const pct=(score,total)=>total>0?100*score/total:null;
  const percent=value=>value===null?'لم يُقيّم بعد':number.format(Math.floor(value*10)/10)+'٪';
  const scoreText=row=>row.total>0?number.format(row.score)+' من '+number.format(row.total)+' · '+percent(pct(row.score,row.total)):'لم تُسجّل درجة';
  const dateText=date=>date===null?'التاريخ غير محفوظ':QabasPrint.date(date);
  const day=date=>{const parts=Object.fromEntries(civil.formatToParts(date).map(({type,value})=>[type,value]));return parts.year+'-'+parts.month+'-'+parts.day;};
  const dedup=(rows,key)=>[...new Map(rows.map(row=>[key(row),row])).values()];
  const content=text=>QabasStudyName.html(text,esc);
  const evidenceScore=row=>row.max?{score:row.points,total:row.max}:{score:Number(row.correct),total:1};
  const badges=items=>items.map(item=>'<span class="family-badge">'+content(item)+'</span>').join('');
  const link=(route,label,main=false)=>'<a class="btn '+(main?'primary':'secondary')+'" href="#'+esc(route)+'"><span>'+content(label)+'</span></a>';

  function build(data,path,adapter) {
    const skills=new Map(adapter.skills(path).map(({key,label,chapterId,chapter,semester})=>[key,{
      key,label,unit:Number.isInteger(chapterId)&&chapter&&[1,2].includes(semester)?{id:chapterId,title:chapter,semester}:null
    }]));
    const label=key=>skills.get(key)?.label||adapter.skillLabel(path,key);
    const scoreRows=(items)=>dedup(items,item=>item.key+'|'+item.identity);
    const fromEvidence=row=>({key:row.skill,label:label(row.skill),identity:row.item,
      ...evidenceScore(row),date:row.date,hint:row.hint});
    const evidence=dedup(data.evidence.filter(row=>row.path===path),row=>row.transferId||[row.item,row.date,row.origin].join('|'));
    const byDate=new Map();
    for(const row of evidence) {
      if (!byDate.has(row.date)) byDate.set(row.date,[]);
      byDate.get(row.date).push(row);
    }
    const consumed=new Set();
    const attempts=dedup(data.attempts.filter(row=>row.id===path),row=>row.transferId||
      [row.mode,row.kind??'',row.date,row.score,row.total].join('|'));
    const activities=attempts.map(row=>{
      const type=row.mode==='simulation'?(['diagnostic','skills'].includes(row.kind)?'diagnostic':'exam'):
        ({games:'game',daily:'daily',practice:'practice'})[row.mode];
      const kind=row.kind||row.mode;
      const matched=(byDate.get(row.date)||[]).filter(entry=>entry.origin===kind||entry.origin===row.mode||
        row.mode==='simulation'&&entry.origin==='short');
      matched.forEach(entry=>consumed.add(entry));
      const results=scoreRows(matched.map(fromEvidence));
      for (const skill of row.skillResults||[]) {
        if (!results.some(item=>item.key===skill.key)&&skill.max>0) {
          results.push({key:skill.key,label:skill.label,identity:skill.key,score:skill.points,total:skill.max,date:row.date});
        }
      }
      const legacy=(row.assessed||[]).map(index=>adapter.legacySkill(path,index)).filter(Boolean);
      const score=row.pointsEarned??row.points??row.score;
      return {id:'attempt:'+row.date+':'+kind,type,date:row.date,durationMs:row.durationMs,kind,score,total:row.pointsPossible??(row.evaluatedTotal??row.total),
        title:adapter.attemptTitle(row,type),skills:results,legacy,legacyMissed:row.missed.map(index=>adapter.legacySkill(path,index)).filter(Boolean)};
    });
    for(const row of evidence) {
      if (consumed.has(row)||!independent.has(row.origin)) continue;
      const skill=fromEvidence(row);
      if (!skill.label) continue;
      activities.push({id:'exercise:'+row.date+':'+row.item,type:'practice',date:row.date,
        kind:'exercise',title:'تدريب تفاعلي · '+skill.label,skills:[skill],...evidenceScore(row)});
    }
    if(path.startsWith('timss4')) {
      const trials=data.labHistory?.filter(row=>row.path===path)||[];
      for(const row of trials) {
        activities.push({id:'lab:'+row.date+':'+row.trial,type:'lab',date:row.date,title:adapter.lab(path,row.trial),skills:[]});
      }
      for(const trial of data.labs[path]||[]) {
        if(!trials.some(row=>row.trial===trial)) activities.push({id:'lab:previous:'+trial,type:'lab',date:null,title:adapter.lab(path,trial),skills:[]});
      }
    }
    const gameSummary=[];
    for(const [key,game] of Object.entries(data.games)) {
      const scope=globalThis.QabasScienceGames?.identify(key);
      if(scope ? scope.path!==path : path!=='timss4math'||!games[key]) continue;
      const subject=scope?globalThis.QabasScienceGames.context(scope.path,scope.term):'';
      const title=scope?scope.name+' · '+subject:games[key];
      const stages=Object.values(game.stages);
      if(stages.length||game.history?.length) gameSummary.push({key,title,
        stages:stages.filter(stage=>stage.done).length,best:stages.length?Math.max(...stages.map(stage=>stage.best)):null});
      for(const row of game.history||[]) {
        const skills=scope? (row.items||[]).flatMap(item=>{
          const skill=adapter.gameScienceSkill?.(path,item.id,scope.term);
          return skill?[{...skill,identity:item.id,score:Number(item.ok),total:1,date:row.date,hint:item.hints>0}]:[];
        }):row.skills.map(skill=>({...skill,key:'game:'+key+':'+skill.stage,label:gameTopics[key][skill.stage]}));
        activities.push({...row,id:'game:'+key+':'+row.started,type:'game',kind:key,title,shortTitle:scope?.name,skills});
      }
    }
    const ordered=activities.sort((a,b)=>(b.date??-1)-(a.date??-1));
    const book=adapter.masteryBook?adapter.masteryBook(path,data):QabasMastery.collect({
      path,evidence,games:data.games,question:adapter.question,gameIdentity:adapter.gameIdentity
    });
    const all=[...skills.values()].map(skill=>{
      const samples=book.get(skill.key)||[];
      const mastery=QabasMastery.assessment(samples);
      const dates=[...new Set(samples.filter(row=>!row.hint&&!row.solution).map(row=>row.date))].sort((a,b)=>a-b);
      const first=QabasMastery.assessment(samples.filter(row=>row.date===dates[0]));
      const last=QabasMastery.assessment(samples.filter(row=>row.date===dates.at(-1)));
      const change=dates.length>=2&&first.percentage!==null&&last.percentage!==null?last.percentage-first.percentage:null;
      return {key:skill.key,id:skill.key,label:skill.label,unit:skill.unit,...mastery,value:mastery.percentage,level:mastery.status,change,attempts:dates.length};
    });
    const assessed=all.filter(skill=>skill.percentage!==null),unassessed=all.filter(skill=>skill.percentage===null);
    return {activities:ordered,assessed,unassessed,all,gameSummary,legacySkills:ordered.some(row=>row.legacy?.length)};
  }

  function cards(path,data,adapter) {
    return [4,8].map(grade=>'<section class="family-grade"><h3>'+QabasIcons.tile(grade===4?'grade-four':'grade-eight')+
      (grade===4?'الصف الرابع':'الصف الثامن')+'</h3><div class="family-cards">'+paths.filter(key=>key.startsWith('timss'+grade)).map(key=>{
        const found=data.attempts.some(row=>row.id===key)||data.evidence.some(row=>row.path===key&&independent.has(row.origin))||
          data.labs[key]?.length||data.labHistory?.some(row=>row.path===key)||
          Object.entries(data.games).some(([id,game])=>(globalThis.QabasScienceGames?.identify(id)?.path||
            (games[id]?'timss4math':''))===key&&(Object.keys(game.stages).length||game.history?.length));
        const route='progress~family-'+key;
        return '<a class="card home-card family-path" href="#'+route+'" '+(key===path?'aria-current="page"':'')+'>'+
          '<span class="icon qabas-icon-tile">'+QabasIcons.html(key.endsWith('math')?'math':'science')+'</span>'+
          '<h4>'+content(adapter.subject(key))+'</h4><p>'+ (found?'أنشطة محفوظة':'لا نتائج محفوظة')+
          '</p><span class="arrow" aria-hidden="true">←</span></a>';
      }).join('')+'</div></section>').join('');
  }
  function introduction() {
    return '<details class="learning-box family-guide"><summary>كيف أتابع تقدّم ابني؟</summary><ol class="guide-list">'+
      '<li>افتح منصة «قَبَس» على الجهاز والمتصفح اللذين يستخدمهما ابنك.</li><li>غيّر دور المستخدم إلى «ولي أمر».</li>'+
      '<li>اختر «رحلة تقدّم ابني».</li><li>اختر الصف والمادة للاطلاع على النتائج والتوصيات التربوية.</li></ol>'+
      '<p>إذا كان ابنك يستخدم جهازًا آخر، يمكنك استيراد تقدّمه التعليمي باستخدام خاصية نقل التقدّم.</p></details>';
  }
  function empty(path) {
    return '<section class="learning-box family-empty">'+QabasIcons.tile('family-progress')+
      '<h3>رحلة التقدّم تبدأ بخطوة</h3><p>'+ (path?'لا توجد نتائج تعليمية محفوظة في هذا المسار حتى الآن.':
      'لا توجد نتائج تعليمية محفوظة في هذا المتصفح حتى الآن.')+' ستظهر هنا نتائج ابنك بعد مشاركته في الأنشطة التعليمية.</p>'+
      '<p>قد لا تظهر النتائج المحفوظة في جهاز أو متصفح آخر.</p><div class="family-actions">'+
      link('progress-transfer','استيراد تقدّم ابني',true)+
      '<button class="btn secondary" type="button" data-family-student>'+QabasIcons.html('student')+' الانتقال إلى دور الطالب</button></div></section>';
  }
  function summary(model,exporting=false) {
    const {activities,assessed,all,gameSummary}=model;
    const mastery=QabasMastery.summary(all);
    const graded=activities.filter(row=>row.total>0);
    const latest=activities.find(row=>row.date!==null);
    const count=type=>activities.filter(row=>row.type===type).length;
    const cards=[
      ['الأنشطة المنجزة',number.format(activities.length)],
      ['الاختبارات المكتملة',number.format(count('exam')+count('diagnostic'))],
      ['التدريبات المنجزة',number.format(count('practice'))],
      ['جولات الألعاب المسجّلة',number.format(count('game'))],
      ...(graded.length?[['متوسط الأداء',percent(graded.reduce((n,row)=>n+pct(row.score,row.total),0)/graded.length)]]:[]),
      ['تغطية المهارات بالتقييم',percent(mastery.coverage)],
      ...(assessed.length?[['متوسط إتقان المهارات المقاسة',percent(mastery.average)]]:[])
    ];
    const metrics=QabasPrint.metrics(cards.map(([label,value],index)=>({label,value,tone:index===4?'goal':'info',ltr:value.endsWith('٪')})));
    return '<section class="learning-box family-summary"><h3>نظرة عامة على الأداء</h3>'+metrics+
      (latest?'<p><strong>آخر نشاط تعليمي:</strong> '+content(latest.title)+' · '+dateText(latest.date)+'</p>':'')+
      gameSummary.map(game=>'<p>'+content(game.title)+' · '+number.format(game.stages)+' من ٦ مراحل متقنة'+
        (game.best!==null?' · أفضل نتيجة مرحلة '+percent(game.best):'')+'</p>').join('')+'</section>';
  }
  function mastery(model) {
    const available=model.all.filter(skill=>skill.n||skill.assisted);
    const table=available.length?QabasPrint.table('مستوى إتقان المهارات',['المهارة','التقييم','صحيحة / محتسبة','النسبة أو المطلوب'],
      available.map(skill=>[content(skill.label),status[skill.status][0]+(skill.preliminary?' · تقييم أولي':''),
        number.format(skill.correct)+' / '+number.format(skill.n),
        skill.percentage===null?'المتبقي '+number.format(skill.remaining):'<bdi class="qreport-number" dir="ltr">'+QabasPrint.percent(skill.percentage)+'</bdi>']),
      'qreport-family-skills'):'<h3 class="qprint-section">مستوى إتقان المهارات</h3><p>لا توجد بعد نتائج مفصّلة تكفي لحساب إتقان المهارات.</p>';
    return '<section class="learning-box">'+table+
      '<p>مهارات لم تُقيّم بعد · '+number.format(model.all.filter(skill=>skill.status==='neutral').length)+'</p></section>';
  }

  const unitIconIndex={
    'add-subtract':0,patterns:1,multiplication:2,division:3,solids:4,
    measurement:5,fractions:6,decimals:7,sets:8,'number-line':9,
    pythagoras:10,proportion:11,percent:12,volume:13,equations:14,
    'linear-functions':15,chance:16,'solar-system':17,digestion:18,'soil-fossils':19,
    adaptation:20,'force-motion':21,'thermal-energy':22,weather:23,mixtures:24,
    fluids:25,'waves-optics':26,'bones-muscles':27,circulation:28,cells:29,
    'place-value':30,statistics:31,'area-multiplication':32,'spatial-rotation':33,'pond-ecosystem':34,
    'plants-animals':35,'body-systems':36,'human-development':37,'phase-changes':38
  };
  const unitIcons={
    timss4math:['place-value','add-subtract','statistics','patterns','multiplication','area-multiplication','division','solids','spatial-rotation','measurement','fractions','decimals'],
    timss8math:['sets','number-line','pythagoras','proportion','percent','spatial-rotation','volume','equations','linear-functions','statistics','chance'],
    timss4science:['cells','plants-animals','phase-changes','solar-system','body-systems','pond-ecosystem','adaptation','force-motion','thermal-energy','soil-fossils'],
    timss8science:['mixtures','circulation','digestion','solar-system','fluids','waves-optics','bones-muscles','human-development','weather','force-motion']
  };
  function unitIcon(path,chapterId) {
    const art=unitIcons[path]?.[chapterId-1];
    const index=unitIconIndex[art];
    if(index===undefined) return QabasIcons.tile(path.endsWith('math')?'math':'science');
    const x=(index%8)*100/7;
    const y=Math.floor(index/8)*25;
    return `<span class="qabas-icon-tile" aria-hidden="true"><span class="qabas-art family-unit-art" data-family-unit-art="${art}"
      style="--family-unit-x:${x}%;--family-unit-y:${y}%"></span></span>`;
  }

  function unitCard(unit,path,index) {
    const totals=QabasMastery.summary(unit.rows);
    const counts=totals.counts;
    const items=[
      ['total','إجمالي المهارات',totals.total],
      ['master','متقن',counts.master],
      ['reinforce','يحتاج إلى تعزيز',counts.reinforce],
      ['support','يحتاج إلى تدخل علاجي',counts.support],
      ['thin','يحتاج إلى مزيد من التقييم',counts.thin],
      ['neutral','لم تُقيّم بعد',counts.neutral]
    ];
    return `<button class="family-unit-card" type="button" data-family-unit="${index}"
        data-unit-term="${unit.semester}" data-unit-chapter="${unit.id}" data-unit-total="${totals.total}"
        aria-expanded="false" aria-controls="family-unit-skills">
      <span class="family-unit-title">${unitIcon(path,unit.id)}
        <strong>${content(unit.title)}</strong><span class="family-unit-arrow" aria-hidden="true">⌄</span></span>
      <span class="family-unit-counts">${items.map(([tone,label,n])=>`
        <span class="family-unit-count ${tone}"><span>${label}</span> <b>${number.format(n)}</b></span>`).join('')}</span>
      <span class="family-unit-coverage"><span>التغطية بالتقييم</span> <b>${percent(totals.coverage)}</b>
        <meter min="0" max="100" value="${totals.coverage}" aria-label="التغطية بالتقييم"></meter></span>
      <span class="family-unit-match" hidden></span></button>`;
  }

  function mountMastery(root,rows,path) {
    const groups=new Map();
    const supplements=[];
    for(const row of rows) {
      const unit=row.unit;
      if(!unit) {
        supplements.push(row);
        continue;
      }
      const key=unit.semester+':'+unit.id;
      if(!groups.has(key)) groups.set(key,{...unit,rows:[]});
      groups.get(key).rows.push(row);
    }
    const units=[...groups.values()].sort((a,b)=>a.semester-b.semester||a.id-b.id);
    let selectedTerm=0, filter='all', opened=null;
    const matches=row=>filter==='all'||row.status===filter;
    const matchedRows=index=>(index==='extra'?supplements:units[Number(index)]?.rows||[]).filter(matches);
    function displayPanel() {
      const panel=root.querySelector('#family-unit-skills');
      const active=opened===null?[]:matchedRows(opened);
      panel.hidden=!active.length;
      if(!active.length) {
        panel.replaceChildren();
        return;
      }
      const title=opened==='extra'?'مهارات بلا وحدة مرتبطة':units[Number(opened)].title;
      panel.innerHTML=`<div class="family-unit-panel-content"><h4 id="family-unit-heading">${content(title)}</h4>
        ${QabasDiagnostics.skillGrid(active,path)}</div>`;
    }
    function refresh() {
      for(const button of root.querySelectorAll('[data-mastery-filter]'))
        button.setAttribute('aria-pressed',String(button.dataset.masteryFilter===filter));
      let hasMatch=false;
      for(const button of root.querySelectorAll('[data-family-unit]')) {
        const index=button.dataset.familyUnit;
        const matching=matchedRows(index);
        button.hidden=!matching.length;
        if(button.hidden&&opened===index) opened=null;
        hasMatch||=!button.hidden;
        button.setAttribute('aria-expanded',String(!button.hidden&&opened===index));
        const label=button.querySelector('.family-unit-match');
        label.hidden=filter==='all'||button.hidden;
        label.textContent=label.hidden?'':`مهارات مطابقة: ${number.format(matching.length)}`;
      }
      root.querySelector('.qmaster-filter-status').hidden=hasMatch;
      displayPanel();
    }
    function draw() {
      const termRows=selectedTerm?rows.filter(row=>row.unit?.semester===selectedTerm):rows;
      const cards=units.map((unit,index)=>!selectedTerm||unit.semester===selectedTerm?unitCard(unit,path,index):'').join('');
      const extra=!selectedTerm&&supplements.length?`<button class="btn secondary family-unit-extra" type="button"
        data-family-unit="extra" aria-expanded="false" aria-controls="family-unit-skills">
        مهارات بلا وحدة مرتبطة <b>${number.format(supplements.length)}</b>
        <span class="family-unit-arrow" aria-hidden="true">⌄</span><span class="family-unit-match" hidden></span></button>`:'';
      root.querySelector('[data-family-unit-board]').innerHTML=QabasDiagnostics.cards(termRows,path,{results:
        `<div class="family-unit-grid">${cards}</div>${extra}
        <section id="family-unit-skills" class="family-unit-panel" aria-labelledby="family-unit-heading" hidden></section>`});
      refresh();
    }
    if(!rows.length) return;
    root.innerHTML=`<label class="family-unit-term">الفصل الدراسي
      <select data-family-unit-term><option value="0">الفصلان الدراسيان</option>
        <option value="1">الفصل الأول</option><option value="2">الفصل الثاني</option></select></label>
      <div data-family-unit-board></div>`;
    root.querySelector('[data-family-unit-term]').addEventListener('change',event=>{
      selectedTerm=Number(event.target.value);
      opened=null;
      draw();
    });
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-mastery-filter],[data-family-unit]');
      if(!button) return;
      const unit=button.dataset.familyUnit;
      if(unit===undefined) filter=button.dataset.masteryFilter;
      else opened=opened===unit?null:unit;
      refresh();
      if(unit!==undefined&&opened!==null&&event.detail>0) {
        const panel=root.querySelector('#family-unit-skills');
        if(panel.getBoundingClientRect().top>window.innerHeight-110)
          panel.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }
    });
    draw();
  }

  function trends(model) {
    const graded=model.activities.filter(row=>row.date!==null&&row.total>0).slice(0,8).reverse();
    const bars=graded.length?'<ol class="family-trend">'+graded.map(row=>{
      const rate=pct(row.score,row.total);
      return '<li><span>'+content(row.title)+' · '+dateText(row.date)+'</span><meter min="0" max="100" value="'+rate+'" aria-label="'+
        esc(row.title)+'">'+percent(rate)+'</meter><strong>'+percent(rate)+'</strong></li>';
    }).join('')+'</ol>':'<p>يظهر الرسم عند حفظ نتائج لها تاريخ ودرجة.</p>';
    const changes=[];
    const previous=new Map();
    for(const row of graded) {
      const key=row.type+'|'+row.kind, prior=previous.get(key);
      if(prior) changes.push({title:row.title,change:pct(row.score,row.total)-pct(prior.score,prior.total)});
      previous.set(key,row);
    }
    const movement=changes.slice(-3).reverse().map(item=>'<li>'+content(item.title)+' · '+
      (item.change===0?'نتيجة مماثلة للمحاولة السابقة من النوع نفسه':(item.change>0?'ارتفعت':'انخفضت')+' النتيجة '+number.format(Math.abs(item.change))+' نقطة مئوية')+'</li>').join('');
    const week=Array.from({length:4},(_,i)=>{
      const start=Date.now()-(i+1)*7*86400000;
      const count=model.activities.filter(row=>row.date!==null&&row.date>=start&&row.date<start+7*86400000).length;
      return {start,count};
    }).reverse();
    return '<section class="learning-box"><h3>تطوّر الأداء</h3>'+bars+
      (movement?'<h4>التغيّر بين المحاولات من النوع نفسه</h4><ul>'+movement+'</ul>':'')+
      (week.some(row=>row.count)?'<h4>انتظام النشاط خلال آخر أربعة أسابيع</h4><ul class="family-weeks">'+week.map(row=>
        '<li><span>من '+dateText(row.start)+'</span><strong>'+number.format(row.count)+'</strong></li>').join('')+'</ul>':'')+'</section>';
  }
  function recommendations(model,path,adapter,exporting=false) {
    const improved=model.assessed.filter(skill=>skill.attempts>=2&&skill.change>=10).sort((a,b)=>b.change-a.change).slice(0,3);
    const enrichment=path.endsWith('science')&&model.activities.some(row=>row.kind?.startsWith('science-'))?
      model.assessed.filter(skill=>skill.attempts>=2&&skill.level==='master').slice(0,2):[];
    const support=model.assessed.filter(skill=>skill.attempts>=2&&skill.level!=='master').sort((a,b)=>a.value-b.value).slice(0,3);
    const items=(skills,lead)=>skills.map(skill=>'<li><p>'+lead+' <strong>'+content(skill.label)+'</strong>.</p>'+
      (exporting?'':link(adapter.practice(path,skill.key),'افتح التدريب المقترح'))+'</li>').join('');
    const next=enrichment.map(skill=>'<li><p>وسّعوا التدرّب على <strong>'+content(skill.label)+'</strong> بسؤال استدلال.</p>'+
      (exporting?'':link(adapter.enrich(path,skill.key),'استعرض أسئلة الاستدلال'))+'</li>').join('');
    return '<section class="learning-box"><h3>توصيات تربوية للأسرة</h3>'+
      (improved.length||support.length||enrichment.length?'<ul class="family-tips">'+items(improved,'ظهر تحسّن بين المحاولات في')+
        items(support,'خصّصوا وقتًا قصيرًا لمراجعة')+next+'</ul>':'<p>تتضح فرص الدعم بعد حفظ نتائج أكثر من محاولة في المهارة نفسها.</p>')+
      '<p>جلسات قصيرة ومنتظمة تساعد ابنك في الاستعداد لـ '+QabasStudyName.html('TIMSS 2027')+'.</p>'+
      (exporting?'':link('qb-lessons-'+path,'اختر نشاطًا مع رفيق التعلّم'))+'</section>';
  }
  function matchRows(model,filters) {
    return model.activities.filter(row=>(!filters.type||row.type===filters.type)&&
      (!filters.skill||row.skills.some(skill=>skill.key===filters.skill)||row.legacy?.includes(filters.skill.replace(/^label:/,'')))&&
      (!filters.from&&!filters.to||row.date!==null&&(!filters.from||day(row.date)>=filters.from)&&(!filters.to||day(row.date)<=filters.to)));
  }
  const documentActions=(key,single=false)=>documentReportCards("QabasFamily.export('MODE','"+key+"')",
    single?'طباعة النشاط':'طباعة تقرير التقدّم',single?'تنزيل النشاط PDF':'تنزيل تقرير التقدّم PDF');
  let state;
  function read(source) {
    return QabasProgress.family(source).collect().data;
  }
  function show(path,adapter) {
    let data,sourceAvailable;
    try {data=read();}
    catch {adapter.show('<p role="status">تعذّر قراءة التقدّم المحلي. تحقّق من إعدادات التخزين في هذا المتصفح.</p>'+introduction(),title);return;}
    try {sourceAvailable=QabasRoles.familySource()==='parent'||QabasProgress.family('parent').hasProgress(read('parent'));}
    catch {sourceAvailable=false;}
    const model=path?build(data,path,adapter):null;
    const models=path?[]:paths.map(key=>[key,build(data,key,adapter)])
      .filter(([,value])=>value.activities.length||value.gameSummary.length);
    state={path,adapter,model,models};
    const hasResults=model?Boolean(model.activities.length||model.gameSummary.length):Boolean(models.length);
    const skillFilters=model?[
      ...model.assessed.map(skill=>[skill.key,skill.label]),
      ...dedup(model.activities.flatMap(row=>row.skills.filter(skill=>skill.key&&!model.assessed.some(item=>item.key===skill.key))
        .map(skill=>[skill.key,skill.label])),item=>item[0]),
      ...[...new Set(model.activities.flatMap(row=>row.legacy||[]))].map(label=>['label:'+label,label])
    ]:[];
    adapter.show('<div class="family-progress"><p>يعرض قَبَس سجلّ التقدّم المحلي الحالي على هذا المتصفح. إذا استخدم أكثر من طالب هذا المتصفح، فتأكّد من أن السجل المعروض يخص ابنك. عند وجود ملفات لعب متعددة، تُعرض نتائج ملف اللعب النشط.</p>'+
      '<div class="family-actions">'+(hasResults?link('progress-transfer','استيراد التقدّم أو تصدير نسخة احتياطية'):'')+
      (sourceAvailable?'<button class="btn secondary" type="button" data-family-source>اختيار سجل المتابعة المحلي</button>':'')+'</div>'+
      (sourceAvailable?'<p>السجل المعروض: '+(QabasRoles.familySource()==='parent'?'سجل الأسرة السابق.':'سجل الطالب على هذا المتصفح.')+'</p>':'')+
      introduction()+(path?'<p>'+link('progress','تغيير الصف أو المادة')+'</p>':'<h3>اختر الصف والمادة</h3>'+cards(path,data,adapter))+
      (!model?(models.length?documentActions('all'):empty(false)):model.activities.length||model.gameSummary.length?
        '<h3>'+content(adapter.label(path))+'</h3><div class="family-panels">'+summary(model)+'<div data-family-unit-view></div>'+
        '<div class="family-insights">'+trends(model)+recommendations(model,path,adapter)+'</div></div>'+adapter.certificate(path,data.evidence)+
        '<section class="learning-box family-log"><h3>سجل الأنشطة التعليمية</h3><form class="family-filters qb-no-print">'+
        '<label>نوع النشاط<select name="type"><option value="">جميع الأنشطة</option>'+Object.entries(types).map(([id,name])=>
          '<option value="'+id+'">'+esc(name)+'</option>').join('')+'</select></label>'+
        '<label>المهارة<select name="skill"><option value="">جميع المهارات</option>'+skillFilters.map(([key,label])=>
          '<option value="'+esc(key)+'">'+esc(label)+'</option>').join('')+'</select></label>'+
        '<label>من تاريخ<input type="date" name="from"></label><label>إلى تاريخ<input type="date" name="to"></label></form>'+
        '<p class="family-log-status" aria-live="polite"></p><div data-family-report-actions>'+documentActions('filtered')+'</div>'+
        '<div data-family-activities></div></section>':empty(true)+'<div data-family-unit-view></div>')+'</div>',title);
    const page=document.querySelector('.family-progress');
    if (!page) return;
    const units=page.querySelector('[data-family-unit-view]');
    if(units) mountMastery(units,model.all,path);
    page.querySelector('[data-family-student]')?.addEventListener('click',adapter.student);
    page.querySelector('[data-family-source]')?.addEventListener('click',()=>{
      const next=QabasRoles.familySource()==='parent'?'learner':'parent';
      const label=next==='learner'?'سجل الطالب على هذا المتصفح':'سجل الأسرة السابق';
      if(window.confirm('هل تريد عرض '+label+'؟ ستبقى السجلات منفصلة.')) {
        if(QabasRoles.save({familyProgressSource:next})) show(path,adapter);
      }
    });
    if (page.querySelector('.family-filters')) {
      page.querySelector('.family-filters').addEventListener('submit',event=>event.preventDefault());
      page.querySelector('.family-filters').addEventListener('change',()=>refreshLog(page));
      refreshLog(page);
    }
  }
  function activity(row) {
    const grouped=new Map();
    for(const part of row.skills) {
      const key=part.key??part.stage;
      const current=grouped.get(key)||{label:part.label,score:0,total:0};
      current.score+=part.score;current.total+=part.total;
      grouped.set(key,current);
    }
    const skills=[...grouped.values()];
    const duration=row.durationMs??(row.type==='game'?QabasPrint.elapsed(row.started,row.date):null);
    return '<section class="family-activity"><h4>'+content(row.title)+'</h4>'+
      QabasPrint.metrics(QabasPrint.timing(row.date,duration),'timing')+'<p>'+scoreText(row)+'</p>'+
      (row.items?.length?'<p>صحيحة مستقلة: '+number.format(row.items.filter(item=>item.ok&&!item.hints).length)+
        ' · صحيحة بمساعدة: '+number.format(row.items.filter(item=>item.ok&&item.hints).length)+
        ' · التلميحات: '+number.format(row.items.reduce((sum,item)=>sum+item.hints,0))+'</p>':'')+
      (skills.length?'<ul class="family-scores">'+skills.map(skill=>{
        const ratio=pct(skill.score,skill.total);
        const checked=ratio===100?'correct':ratio===0?'wrong':'partial';
        return '<li class="qprint-state-line '+checked+'">'+content(skill.label)+' · '+scoreText(skill)+'</li>';
      }).join('')+'</ul>':row.legacy?.length?'<p>نطاق المهارات: '+badges(row.legacy)+'</p>':'')+
      (row.legacyMissed?.length?'<p>مهارات للمراجعة في هذه المحاولة: '+badges(row.legacyMissed)+'</p>':'')+'</section>';
  }
  function refreshLog(page,limit=12) {
    const form=page.querySelector('.family-filters');
    const filters=Object.fromEntries(new FormData(form));
    const rows=matchRows(state.model,filters);
    const target=page.querySelector('[data-family-activities]');
    const invalid=filters.from&&filters.to&&filters.from>filters.to;
    page.querySelector('.family-log-status').textContent=invalid?'اختر تاريخ نهاية يساوي تاريخ البداية أو يليه.':
      rows.length?'أنشطة مطابقة: '+number.format(rows.length):'لا توجد أنشطة تطابق عوامل التصفية.';
    page.querySelector('[data-family-report-actions]').hidden=!(rows.length||!Object.values(filters).some(Boolean));
    target.innerHTML=rows.slice(0,limit).map(row=>'<article class="family-log-row"><details><summary>'+content(row.title)+
      '<span>'+dateText(row.date)+'</span></summary>'+activity(row)+documentActions('activity-'+state.model.activities.indexOf(row),true)+'</details></article>').join('')+
      (rows.length>limit?'<button type="button" class="btn secondary" data-family-more>عرض أنشطة أخرى</button>':'');
    target.querySelector('[data-family-more]')?.addEventListener('click',()=>{
      refreshLog(page,limit+12);
      target.querySelectorAll('summary')[limit]?.focus();
    });
  }
  function exportReport(mode,key) {
    if (QabasRoles.role!=='parent'||!state||!document.querySelector('.family-progress')) return;
    const {model,path,adapter,models}=state;
    if(key==='all' && models.length) {
      const source=document.createElement('article');
      source.innerHTML=models.map(([subject,report])=>'<section><h3 class="qprint-section">'+content(adapter.label(subject))+
        '</h3>'+summary(report,true)+mastery(report)+recommendations(report,subject,adapter,true)+report.activities.map(activity).join('')+'</section>').join('');
      adapter.export(mode,source,'رحلة تقدّم ابني | التقرير الكامل','','تقرير رحلة تقدّم ابني','');
      return;
    }
    if(!model) return;
    const form=document.querySelector('.family-filters');
    const filters=Object.fromEntries(new FormData(form));
    const single=key.startsWith('activity-');
    const chosen=single?model.activities[Number(key.slice(9))]:null;
    const rows=single?(chosen?[chosen]:[]):matchRows(model,filters);
    const filtered=Object.values(filters).some(Boolean);
    if(!rows.length&&(single||filtered||!model.gameSummary.length)) return;
    const reportTitle=single?'تقرير نشاط | '+(chosen.shortTitle||chosen.title):filtered?'تقرير التقدّم حسب عوامل التصفية':'رحلة تقدّم ابني | تقرير التقدّم الكامل';
    const source=document.createElement('article');
    source.innerHTML=(!single?(filtered?'<p>الأنشطة المطابقة: '+number.format(rows.length)+'</p>':summary(model,true)+mastery(model)+recommendations(model,path,adapter,true)):'')+
      rows.map(activity).join('');
    const scope=filters.from||filters.to?[filters.from&&dateText(Date.parse(filters.from)),filters.to&&dateText(Date.parse(filters.to))].filter(Boolean).join(' إلى '):'';
    adapter.export(mode,source,reportTitle,path,single?'تقرير نشاط':'تقرير رحلة تقدّم ابني',single?'':scope);
  }

  globalThis.QabasFamily=Object.freeze({title,build,matchRows,show,export:exportReport});
})();
