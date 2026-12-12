(() => {
  const paths=['timss4science','timss8science'];
  const flavors={
    drive:{name:'سباق المعرفة – طرق البحرين',file:'bahrain-knowledge-drive.html',icon:'race',version:':drive-audit1',
      description:'قد السيارة بين المحطات البحرينية واجمع الجواهر لتفتح أسئلة العلوم.'},
    treasures:{name:'مغامرة كنوز العلوم',file:'number-treasures.html',icon:'science',version:':run-v14-audit1',
      description:'رافق محمدًا بين البيئات البحرينية وحل تحديات العلوم لتجمع الكنوز.'}
  };
  const grade=path=>path==='timss4science'?'الرابع':'الثامن';
  const semester=term=>term===1?'الأول':'الثاني';
  const route=(path,term)=>'science-games-'+path+'-s'+term;
  const context=(path,term)=>'العلوم – الصف '+grade(path)+' – الفصل الدراسي '+semester(term);
  const routes=paths.flatMap(path=>[1,2].map(term=>({path,term,route:route(path,term)})));
  const keys=Object.fromEntries(routes.flatMap(({path,term})=>Object.entries(flavors).map(([kind,game])=>
    ['science-'+path+'-'+term+'-'+kind,['qabas-science-'+path+'-'+term+'-'+kind+':',game.version]])));
  function identify(id) {
    const match=/^science-(timss[48]science)-([12])-(drive|treasures)$/.exec(id);
    return match?{path:match[1],term:Number(match[2]),kind:match[3],...flavors[match[3]]}:null;
  }
  const url=(kind,path,term)=>'./games/'+flavors[kind].file+'?science='+path+'&term='+term;
  function open(kind,stages) {
    const params=new URLSearchParams(location.search);
    if(!params.has('science')) return null;
    const path=params.get('science'), raw=params.get('term'), term=Number(raw);
    if(!paths.includes(path)||!['1','2'].includes(raw)||params.getAll('science').length!==1||params.getAll('term').length!==1) {
      stages.splice(0);
      return {invalid:true};
    }
    const id='science-'+path+'-'+term+'-'+kind;
    const deck=globalThis.QabasScienceDecks?.[path+'-'+term];
    if(!deck?.length) {stages.splice(0);return {invalid:true};}
    stages.splice(0,stages.length,...deck);
    return {id,path,term,kind,context:context(path,term),prefix:keys[id][0],...flavors[kind]};
  }
  const localNumber=value=>qabasNumberText(value);
  const append=(tag,text,where)=>{
    const node=document.createElement(tag);node.textContent=text;where?.append(node);return node;
  };
  function stageCard(button,stage,index,done,kind) {
    const image=append('img','',button);
    image.className='game-stage-scene';
    image.alt='';
    image.width=416;
    image.height=234;
    image.decoding='async';
    image.loading='lazy';
    const scene={0:'places/bahrain-fort.webp',2:'places/pearling-coast.webp'}[index];
    image.src='../assets/visual-v2/'+(scene||'game-stages/'+kind+'-'+(index+1)+'.webp');
    const number=append('span','',button);
    number.className='stage-no';
    append('span','المرحلة '+localNumber(index+1),number);
    if(done) {
      const badge=append('span','مكتملة',number);
      badge.className='game-stage-done';
      badge.insertAdjacentHTML('afterbegin',QabasIcons.action('check'));
    }
    append('strong',stage.title,button);
    append('span',stage.topic,button).className='stage-place';
    const details=append('small','',button);
    details.append(localNumber(stage.qs.length)+' أسئلة · ');
    details.insertAdjacentHTML('beforeend',QabasIcons.html('gem'));
    details.append(' '+localNumber([5,4,3,2,2,1][index])+' للسؤال');
  }
  function stageProgress(label,meter,stages,progress) {
    const complete=stages.filter((_,index)=>progress[index]?.done).length;
    label.textContent='المراحل المكتملة: '+localNumber(complete)+' من '+localNumber(stages.length);
    meter.max=stages.length;
    meter.value=complete;
  }
  function decorate(config,kind) {
    if(!config) {
      mountGuide(document.getElementById('menu'),false,kind);
      return;
    }
    const menu=document.getElementById('menu');
    if(config.invalid) {
      document.getElementById('home').hidden=true;
      menu.replaceChildren();
      append('h1','تعذّر فتح مسار العلوم',menu);
      append('p','اختر الصف والفصل الدراسي من قسم الألعاب في قَبَس.',menu);
      append('a','العودة إلى الألعاب',menu).href='../index.html#games';
      return;
    }
    document.documentElement.dataset.qabasScienceGame='true';
    if(QabasRoles.role==='parent') {
      document.getElementById('home').hidden=true;
      menu.replaceChildren();
      append('h1',config.name,menu);
      append('p','يمكنك متابعة نتائج ابنك في هذا المسار من رحلة التقدّم.',menu);
      append('a','رحلة تقدّم ابني',menu).href='../index.html#progress~family-'+config.path;
      return;
    }
    document.title=config.name+' | '+config.context;
    menu.querySelector('.game-welcome h1').textContent=config.name;
    menu.querySelector('.game-welcome .tag').textContent=config.context;
    const intro=menu.querySelector('.game-welcome p');
    intro.textContent=config.description;
    const header=document.querySelector('header');
    header.querySelector('b').textContent=config.name;
    const subtitle=header.querySelector('.brandcopy small');
    if(subtitle) subtitle.textContent='المعهد الديني الجعفري | العلوم';
    const back=header.querySelector('.qabas-back')||append('a','العودة إلى الألعاب',header.lastElementChild);
    back.classList.add('secondary','qabas-back');
    back.href='../index.html#'+route(config.path,config.term);
    document.querySelector('.qabas-footer-note').textContent=config.context+' · أسئلة تدريبية من بنك العلوم في قَبَس.';
    document.getElementById('seaCanvas').setAttribute('aria-label','مسار لعبة العلوم وجمع الجواهر');
    if(config.kind==='treasures') document.getElementById('diveHint').textContent='اجمع الجواهر وافتح سؤال العلوم، واقفز فوق العوائق.';
    const share=document.querySelector('.sharebox');
    const shareHeader=share.querySelector('b');
    shareHeader.textContent='تقرير أداء اللعبة';
    share.querySelector('p').textContent='اطبع تقريرك أو نزّله بصيغة PDF. تُحفظ سجلات اللعب في هذا المتصفح.';
    document.getElementById('copyReport').hidden=true;
    const guide=menu.querySelector('.guide');
    guide.lastElementChild.replaceChildren();
    append('b','متابعة التقدّم',guide.lastElementChild);
    append('p','تسجّل قَبَس الجولة المكتملة وتُميّز الإجابة المستقلة من الإجابة بعد تلميح.',guide.lastElementChild);
    mountGuide(menu,true,config.kind);
  }
  function mountGuide(menu,science,kind) {
    const rules=menu.querySelector('[data-game-rules]');
    const instructions=rules.querySelector('.guide').firstElementChild;
    const controls=[...instructions.childNodes].filter(node=>node.nodeName!=='B')
      .map(node=>node.textContent.trim()).filter(Boolean).join(' ');
    const touch=kind==='drive'
      ?'استخدم زرَّي يمين ويسار لتغيير المسار، وزرَّي تسارع وفرملة للتحكّم في السرعة.'
      :'استخدم زرَّي يمين ويسار للحركة، وزر القفز لتجاوز العوائق.';
    instructions.replaceChildren(instructions.querySelector('b'),document.createElement('br'));
    append('span',controls,instructions).dataset.gameControls='keyboard';
    append('span',touch,instructions).dataset.gameControls='touch';
    append('p','ابدأ بالإجابة بنفسك أو استخدم أحد التلميحات الثلاثة بالترتيب.',rules);
    connectGuide(menu,rules,'qabas-game-guide:'+location.pathname+location.search,
      science?'game-help qabas-science-guide':'game-help');
  }
  function mountStarGuide(menu) {
    connectGuide(menu,menu.querySelector('[data-game-rules]'),'qabas-game-guide:'+location.hash,'game-help');
  }
  function connectGuide(menu,rules,key,className) {
    const dialog=document.createElement('dialog');
    dialog.className=className;
    dialog.setAttribute('aria-labelledby','game-how-title');
    append('h2','كيف ألعب؟',dialog).id='game-how-title';
    dialog.append(...rules.childNodes);
    rules.remove();
    const close=append('button','فهمت طريقة اللعب',dialog);
    close.type='button';close.onclick=()=>dialog.close();
    menu.append(dialog);
    const trigger=append('button','كيف ألعب؟',menu.querySelector('.game-intro-actions'));
    trigger.type='button';trigger.className='secondary btn';trigger.dataset.actionIcon='info';
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.onclick=()=>QabasActionDialog.present(dialog);
    if(!QabasRoles.initial) return;
    try {
      if(sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key,'1');
    } catch { /* The guide remains available when session storage is disabled. */ }
    QabasActionDialog.present(dialog);
  }
  function hintText(q,step,grade) {
    return QabasLearningFeedback.guidance(q,{step,grade});
  }
  function question(config,q,onSave,{independent=false}={}) {
    if(config?.invalid) return;
    if(config) {
      document.getElementById('skill').textContent=q.competency+' · '+q.skill;
      document.getElementById('sourceNote').textContent='بنك العلوم في قَبَس · '+q.domain+' · '+q.curriculumLesson+' ('+localNumber(q.lessonId)+')';
    }
    const body=document.getElementById('qbody');
    body.querySelector('.qabas-science-hints')?.remove();
    if (independent) return;
    const panel=document.createElement('div');
    panel.className='qabas-science-hints';
    const button=append('button','',panel);
    button.type='button';button.className='secondary';
    const message=append('p','',panel);
    message.setAttribute('role','status');
    const refresh=()=>{
      const used=q.hintsUsed||0;
      button.disabled=used>=3;
      button.textContent=used===3?'عُرضت التلميحات الثلاثة':'اعرض التلميح '+localNumber(used+1)+' من ٣';
      message.textContent=used?hintText(q,used-1,config?.path==='timss8science'?8:4):'';
    };
    button.onclick=()=>{if(button.disabled)return;q.hintsUsed=(q.hintsUsed||0)+1;refresh();onSave();};
    refresh();
    document.getElementById('answers').before(panel);
  }
  function fresh(questions,j,profile,shuffle,read,save) {
    const key=profile+':last-order:'+j, previous=read(key), slots={};
    const next=shuffle(questions.map((q,k)=>({...q,j,k})));
    if(next.length>1&&next[0].k===previous.order?.[0]) next.push(next.shift());
    for(const q of next) {
      q.choiceOrder=shuffle([q.a,...q.opts]);
      const current=q.choiceOrder.indexOf(q.a);
      if(current===previous.slots?.[q.k]) {
        const alternative=(current+1)%q.choiceOrder.length;
        [q.choiceOrder[current],q.choiceOrder[alternative]]=[q.choiceOrder[alternative],q.choiceOrder[current]];
      }
      slots[q.k]=q.choiceOrder.indexOf(q.a);
    }
    save(key,{order:next.map(q=>q.k),slots});
    return next;
  }
  const independent=entry=>entry.ok&&!entry.hints;
  function completed(config,profile,started,log,selection,durationMs) {
    if(!config||config.invalid) return;
    QabasProgress.recordGame(config.id,profile,{started,date:Date.now(),total:log.length,score:log.filter(row=>row.ok).length,durationMs,
      skills:selection.map(stage=>{
        const rows=log.filter(row=>row.q.j===stage);
        return {stage,total:rows.length,score:rows.filter(row=>row.ok).length};
      }),
      items:log.map(row=>({id:row.q.itemId,stage:row.q.j,ok:row.ok,hints:row.hints||0}))});
  }
  globalThis.QabasScienceGames=Object.freeze({paths,flavors,route,context,routes,keys,identify,url,open,decorate,
    stageCard,stageProgress,mountStarGuide,hintText,question,fresh,independent,completed});
})();
