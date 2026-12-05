import {explanations} from './learn.mjs';
import {showPrismAction} from './prism.mjs';
import {catalog} from './catalog.mjs';
import {controls,evaluate,places} from './models.mjs';
import {describe,num,visual} from './visuals.mjs';
import {wireOxygenJourney} from './oxygen-route.mjs';
import {spatialLabs} from './spatial-models.mjs';

const base=path=>'#qb-labs-'+path+'~review';
const route=(path,token)=>base(path)+(token?'='+token:'');
const completion=(history,id)=>history.some(row=>row.lab===id);
const termLabel=term=>'الفصل الدراسي '+(term===1?'الأول':'الثاني');
const searchText=value=>value.normalize('NFD').replace(/\p{Mark}|ـ/gu,'').replace(/[ىي]/g,'ي').trim();

const equipmentPhotos={
  solution:['meniscus',369,700,'مخبار مدرّج يظهر فيه سطح الماء مقعّرًا',
    'عند مستوى العين نقرأ الماء عند أسفل التقعّر. المخبار المصوّر أصغر من المخبار في المحاكاة.',
    '10_ml_water.JPG','Yuchen.li94','اقتطاع وتصغير'],
  'ph-scale':['indicator',288,602,'شريط مؤشر حموضة تظهر عليه أربع خانات ملونة',
    'تُقارَن ألوان الخانات بجدول الشركة المصنّعة. هذه عيّنة قاعدية قُدّر أسّها الهيدروجيني بنحو ١٠.',
    'Universal_Indicator_strip_indicating_alkalinity.JPG','Rupal Dugar','اقتطاع وتصغير'],
  'lens-focus':['convex',800,460,'عدسة محدبة تظهر داخلها صورة مبنى مقلوبة',
    'تظهر صورة الجسم البعيد مقلوبة بفعل العدسة المحدّبة. في المحاكاة يمكنك قياس المسافة من العدسة إلى البؤرة.',
    'Convex_lens_(magnifying_glass)_and_upside-down_image.jpg','Anton Croos','تصغير']
};

const choiceCards=(answers,name)=>answers.map((answer,i)=>`<label class="q-lab-choice">
    <input type="radio" name="${name}" value="${i}" required>
    <span class="q-lab-letter" aria-hidden="true">${'أبجد'[i]}</span><bdi dir="${/[ء-ي]/.test(answer)?'auto':'ltr'}">${answer}</bdi></label>`).join('');

export function show(container,path,token,adapter) {
  const entries=catalog.filter(lab=>lab.path===path);
  const selected=entries.find(lab=>lab.id===token);
  container.classList.add('q-lab');
  if (selected) {
    showExperiment(container,selected,adapter);
    return;
  }
  const term=token==='s2'?2:1;
  const classic={timss4math:'تحدّي مساحة المستطيل',timss4science:'تجربة تغيّر حالة الماء'}[path];
  const history=adapter.history();
  const groups=[...new Set(entries.filter(lab=>lab.term===term).map(lab=>lab.chapter))];
  container.innerHTML=`<nav class="qb-toolbar" aria-label="الفصل الدراسي">
    ${[1,2].filter(value=>entries.some(lab=>lab.term===value)).map(value=>
      `<a class="btn ${value===term?'primary':'secondary'}" href="${route(path,'s'+value)}"${value===term?' aria-current="page"':''}>${termLabel(value)}</a>`).join('')}</nav>
    ${groups.map(chapter=>`<details class="learning-box q-lab-chapter"><summary>${chapter}</summary>
      <div class="q-lab-cards">${entries.filter(lab=>lab.term===term&&lab.chapter===chapter).map(lab=>
        `<a class="card" href="${route(path,lab.id)}">${adapter.icon('lab')}<strong>${lab.title}</strong>
          ${completion(history,lab.id)?'<small>أُنجز</small>':''}</a>`).join('')}</div></details>`).join('')}
    ${classic?`<a class="btn secondary" href="#qb-labs-${path}~classic">${classic}</a>`:''}`;
  const nav=container.querySelector('nav');
  nav.insertAdjacentHTML('afterend',`<label class="q-lab-search">
    <span>ابحث في مختبرات هذا الفصل</span><input type="search" autocomplete="off"></label>
    <p data-lab-search-note role="status" hidden></p>`);
  const search=container.querySelector('input[type="search"]');
  const note=container.querySelector('[data-lab-search-note]');
  const chapters=[...container.querySelectorAll('.q-lab-chapter')];
  const records=chapters.map(chapter=>{
    const title=chapter.querySelector('summary').textContent;
    const cards=[...chapter.querySelectorAll('.q-lab-cards a')].map(link=>({
      link,keywords:searchText(title+' '+link.querySelector('strong').textContent)
    }));
    return {chapter,cards};
  });
  let previous=null;
  search.addEventListener('input',()=>{
    const query=searchText(search.value);
    if(query&&!previous)previous=chapters.map(chapter=>chapter.open);
    let visible=0;
    for(const [i,{chapter,cards}] of records.entries()){
      const results=cards.filter(({link,keywords})=>{
        link.hidden=Boolean(query)&&!keywords.includes(query);
        return !link.hidden;
      });
      visible+=results.length;
      chapter.hidden=!results.length;
      if(query)chapter.open=results.length>0;
      else if(previous)chapter.open=previous[i];
    }
    note.hidden=!query;
    note.textContent=visible?`المختبرات المطابقة ${num(visible)}`:'لا توجد مختبرات مطابقة في هذا الفصل.';
    if(!query)previous=null;
  });
}

function equipmentPhoto(id) {
  const photo=equipmentPhotos[id];
  if(!photo) return '';
  const [name,width,height,alt,note,source,credit,edit]=photo;
  const url=new URL(`./science-photos/${name}.webp`,import.meta.url);
  return `<details data-equipment-photo><summary>شاهد صورة حقيقية للأداة</summary>
    <figure><img src="${url.href}" width="${width}" height="${height}" loading="lazy" alt="${alt}">
    <figcaption><p>${note}</p>
    <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source)}" target="_blank" rel="noopener noreferrer">${credit}</a>
    · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · ${edit}</figcaption></figure>
    </details>`;
}

function showExperiment(container,lab,adapter) {
  const spec=controls[lab.id];
  const stages=['توقّع','جرّب','لاحظ','استنتج','تعلّم','تحقّق من فهمك'];
  const [observed,reason,principle,transfer,retryQuestion,retryAnswers,retryCorrect,retryFeedback,misconceptions]=explanations[lab.id];
  container.innerHTML=`
    <article class="learning-box q-lab-experiment" aria-labelledby="lab-review-title">
      <div class="q-lab-header">
        <a class="q-lab-back" href="${route(lab.path,'s'+lab.term)}">مختبرات ${termLabel(lab.term)}</a>
        <h3 id="lab-review-title" tabindex="-1">${lab.title}</h3>
        <p class="q-lab-question">${lab.question}</p>
        <p class="q-lab-task"><strong>المطلوب</strong> <span>${lab.instructions}</span></p>
      </div>
      <ol class="q-lab-steps" aria-hidden="true">${stages.map(label=>`<li>${label}</li>`).join('')}</ol>
      <p class="q-lab-stage" aria-live="polite" data-stage></p>
      <section data-panel="0">
        <label for="lab-prediction">سجّل توقّعك قبل التجربة (اختياري)</label>
        <textarea id="lab-prediction" rows="2" maxlength="200" placeholder="أتوقّع أن…"></textarea>
        <button type="button" class="btn primary" data-go="1">ابدأ التجربة</button>
      </section>
      <section data-panel="1" hidden>
        <div class="q-lab-workspace">
          <figure class="q-lab-surface">
            <div data-spatial-host hidden></div>
            <div data-visual></div>
            ${lab.id==='body-systems'?`<details data-oxygen-route><summary>تتبّع الأكسجين من الهواء إلى الجسم</summary>
              <ol></ol><p data-oxygen-readout role="status" tabindex="-1"></p>
              <div class="q-lab-spatial-actions" data-oxygen-options></div>
              <button type="button" class="btn secondary" data-oxygen-reset>أعد تتبّع المسار</button></details>`:''}
            <figcaption class="q-lab-result" data-reading aria-live="polite"></figcaption>
          </figure>
          <div class="q-lab-instruments">
            <div class="q-lab-controls">${spec.map(([name,min,max,step,value],i)=>`
              <label><span>${name}</span><output for="lab-control-${i}"></output>
              <input id="lab-control-${i}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}</div>
            ${lab.id==='wave'?`<details data-wave-ruler><summary>مسطرة القمم</summary>
              <p>حرّك العلامتين إلى قمتين متتاليتين.</p>
              <label>العلامة الأولى <input type="range" min="0" max="24" step="0.1" value="1" data-wave-range></label>
              <label>العلامة الثانية <input type="range" min="0" max="24" step="0.1" value="9" data-wave-range></label>
              <p data-wave-readout aria-live="polite"></p></details>`:''}
            ${lab.id==='work-energy'?'<p class="q-lab-tool-note">اسحب الصندوق أو غيّر الإزاحة بالمؤشر.</p>':''}
            <div class="q-lab-actions">
              <button type="button" class="btn primary" data-capture>سجّل الملاحظة</button>
              <button type="button" class="btn secondary" data-go="2" disabled>لاحظ وقارن</button>
            </div>
          </div>
        </div>
      </section>
      <section data-panel="2" hidden>
        <h4>ملاحظاتي</h4><ol class="q-lab-log" data-log></ol>
        <details data-comparison><summary>قارن إعدادات قراءتين</summary>
          <div class="q-lab-comparison-selects">
            <label>القراءة الأولى <select data-comparison-first></select></label>
            <label>القراءة الثانية <select data-comparison-second></select></label>
          </div>
          <ul data-comparison-output aria-live="polite"></ul>
        </details>
        <div class="q-lab-actions"><button type="button" class="btn secondary" data-go="1">جرّب قيمة أخرى</button>
        <button type="button" class="btn primary" data-go="3">استنتج</button></div>
      </section>
      <section data-panel="3" hidden>
        <label for="lab-conclusion">ما العلاقة التي تدعمها ملاحظاتك؟</label>
        <textarea id="lab-conclusion" rows="2" maxlength="200" placeholder="لاحظت أن…"></textarea>
        <details><summary>تلميح للاستنتاج</summary><p>اختر قراءتين تغيّرت فيهما قيمة واحدة. اذكر ما تغيّر في النتيجة وما بقي ثابتًا.</p></details>
        <div class="q-lab-actions"><button type="button" class="btn secondary" data-go="2">راجع الملاحظات</button>
        <button type="button" class="btn primary" data-go="4">تعلّم من التجربة</button></div>
      </section>
      <section data-panel="4" class="q-lab-learn" hidden>
        <h4>تعلّم وافهم</h4>
        <div class="q-lab-explanation">
          <p><strong>ماذا لاحظنا؟</strong> ${observed}</p>
          <p><strong>لماذا؟</strong> ${reason}</p>
          <p class="q-lab-rule">${principle}</p>
          ${lab.id==='volume'?'<div data-worked-prism></div>':'<details data-worked-example><summary>شاهد المثال</summary></details>'}
          ${equipmentPhoto(lab.id)}
          <p><strong>طبّق الفكرة.</strong> ${transfer}</p>
          <details data-learning-observations><summary>ملاحظات تجربتي</summary><ol data-learn-log></ol></details>
        </div>
        <button type="button" class="btn primary" data-go="5">تحقّق من فهمك</button>
      </section>
      <section data-panel="5" hidden>
        <form data-verify>
          <fieldset><legend>${retryQuestion}</legend>
          ${choiceCards(retryAnswers,'answer')}
          </fieldset>
          <button class="btn primary" type="submit">تحقّق</button>
        </form>
        <button type="button" class="btn secondary" data-go="2">راجع الملاحظات</button>
        <p data-learning-result role="status"></p>
        <p data-misconception hidden></p>
        <details data-retry-box hidden>
          <summary>جرّب سؤالًا مكافئًا</summary>
          <form data-retry>
            <fieldset><legend>${lab.check}</legend>${choiceCards(lab.answers,'retry-answer')}</fieldset>
            <button type="submit" class="btn primary">تحقّق من السؤال الإضافي</button>
          </form>
          <p data-retry-result role="status"></p>
        </details>
      </section>
      <div class="q-lab-tools">
      <details data-help><summary>طريقة الاستخدام</summary><p>غيّر قيمة وسجّل النتيجة. كرّر بقيمة أخرى وقارن القراءتين. استخدم مفاتيح الأسهم لتحريك المؤشر.</p></details>
      <button type="button" class="btn secondary" data-full hidden>ملء الشاشة</button>
      ${adapter.teacher?`<details><summary>للمعلم</summary>
        <p>${lab.teacher}</p><p>مجال التحقق: ${lab.domain}.</p><p>${lab.feedback}</p>
      </details>`:''}
      <button type="button" class="btn secondary q-lab-reset" data-reset>${QabasIcons.action('restart')} أعد التجربة</button>
      </div>
      <p class="q-lab-notice" data-save role="status"></p>
      ${adapter.reportPanel()}
    </article>`;
  const find=selector=>container.querySelector(selector);
  const variables=[...container.querySelectorAll('input[id^="lab-control-"]')];
  const observations=new Map();
  const rulerReadings=new Map();
  const conclusionField=find('#lab-conclusion');
  const reportData=()=>({date,conclusion:conclusionField.value.trim(),
    readings:[...observations].map(([key,values])=>({values,...(rulerReadings.has(key)?{marks:rulerReadings.get(key)}:{})}))});
  function refreshReport() {
    adapter.preview(find('[data-lab-report-preview]'),lab.id,reportData());
  }
  conclusionField.addEventListener('input',refreshReport);
  const oxygenRoute=find('[data-oxygen-route]');
  const resetOxygen=oxygenRoute?wireOxygenJourney(oxygenRoute):null;
  const ruler=find('[data-wave-ruler]');
  const marks=ruler?[...ruler.querySelectorAll('input')]:[];
  const prismView={rotation:2,separated:false};
  const form=find('[data-verify]');
  const retryForm=find('[data-retry]');
  const retryBox=find('[data-retry-box]');
  const steps=[...container.querySelectorAll('.q-lab-steps li')];
  let spatial,mountPending=false;
  let started=performance.now(),date=null,checks=0,firstCorrect=null,sessionOrdinal=0;
  function showStage(step,focus=true) {
    const activePanel=find(`[data-panel="${step}"]`);
    for(const panel of container.querySelectorAll('[data-panel]')) panel.hidden=panel!==activePanel;
    steps.forEach((item,index)=>item.dataset.state=index===step?'current':index<step?'done':'upcoming');
    if(step===1) {
      ensureSpatial();
      try {
        const key='qabas-lab-guide-seen';
        if(!sessionStorage.getItem(key)){
          find('[data-help]').open=true;
          sessionStorage.setItem(key,'yes');
        }
      } catch { /* The guide remains available from its summary. */ }
    }
    if(step===2) populateComparison();
    if(step===4) {
      const list=find('[data-learn-log]');
      list.replaceChildren(...[...find('[data-log]').children].map(row=>{
        const reading=document.createElement('li');
        reading.textContent=row.querySelector('span').textContent;
        return reading;
      }));
    }
    find('[data-stage]').textContent=`${stages[step]} · ${num(step+1)} من ${num(stages.length)}`;
    if(focus) {
      activePanel.tabIndex=-1;
      activePanel.focus({preventScroll:true});
      find('.q-lab-steps').scrollIntoView({block:'nearest',behavior:'instant'});
    }
  }
  const read=()=>variables.map(input=>Number(input.value));
  const optionValue=(i,value)=>lab.id==='place'&&i===1?places[value]:spec[i][5]?.[value]??num(value);
  const compareChoices=['[data-comparison-first]','[data-comparison-second]'].map(find);
  function compare(){
    const entries=[...observations.values()];
    const [first,last]=compareChoices.map(select=>entries[select.value]);
    const list=find('[data-comparison-output]');
    list.replaceChildren();
    if(!first||!last||first===last){
      const row=document.createElement('li');
      row.textContent='اختر قراءتين مختلفتين.';
      list.append(row);
      return;
    }
    first.forEach((value,i)=>{
      if(value===last[i])return;
      const row=document.createElement('li');
      row.textContent=`${spec[i][0]} تغيّر من ${optionValue(i,value)} إلى ${optionValue(i,last[i])}.`;
      list.append(row);
    });
    if(list.children.length>1){
      const tip=document.createElement('li');
      tip.textContent='لمعرفة أثر عامل واحد، ثبّت القيم الأخرى وسجّل قراءة جديدة.';
      list.append(tip);
    }
  }
  function populateComparison(){
    const values=[...observations.values()];
    compareChoices.forEach((select,i)=>{
      const prior=select.value;
      select.replaceChildren(...values.map((_,index)=>new Option(`قراءة ${num(index+1)}`,index)));
      select.value=prior!==''&&Number(prior)<values.length?prior:i;
    });
    compare();
  }
  compareChoices.forEach(select=>select.addEventListener('change',compare));
  async function ensureSpatial(){
    if(mountPending||!spatialLabs.includes(lab.id))return;
    mountPending=true;
    try {
      const {mountSpatial}=await import('./spatial-view.mjs');
      const host=find('[data-spatial-host]');
      if(!host?.isConnected)return;
      spatial=mountSpatial(host,find('[data-visual]'),lab.id,num,(index,value)=>{
        variables[index].value=value;
        update();
      });
      spatial?.setState(evaluate(lab.id,read()));
    } catch {
      // The independent SVG tools are available even when WebGL cannot initialize.
      find('[data-spatial-host]').hidden=true;
      find('[data-visual]').hidden=false;
    }
  }
  function update() {
    const values=read();
    const result=evaluate(lab.id,values);
    if(!result) return;
    for(const [i,input] of variables.entries()) {
      const value=optionValue(i,values[i]);
      input.setAttribute('aria-valuetext',lab.id==='planets'?`${value} · ${result.name}`:value);
      input.parentElement.querySelector('output').textContent=value;
    }
    const visualPanel=find('[data-visual]');
    const detail=visualPanel.querySelector('[data-visual-details]');
    const expanded=detail?.open;
    const positions=ruler?.open?marks.map(mark=>Number(mark.value)):null;
    visualPanel.innerHTML=visual(lab.id,result,positions?{ruler:positions}:prismView);
    if(positions) {
      const distance=Math.abs(positions[1]-positions[0]);
      marks.forEach((mark,index)=>mark.setAttribute('aria-valuetext',`${num(positions[index])} م`));
      find('[data-wave-readout]').textContent=`المسافة على المسطرة ${num(distance)} م.`;
    }
    if(expanded) visualPanel.querySelector('[data-visual-details]')?.setAttribute('open','');
    spatial?.setState(result);
    find('[data-reading]').textContent=positions?`التردد ${num(result.frequency)} هرتز · سرعة الانتشار ${num(result.speed)} م/ث`:describe(lab.id,result);
  }
  find('[data-visual]').addEventListener('click',event=>{
    const prismAction=event.target.closest('button[data-prism]');
    if(prismAction) {
      const action=prismAction.dataset.prism;
      showPrismAction(prismView,action);
      update();
      find(`button[data-prism="${action}"]`)?.focus({preventScroll:true});
      return;
    }
    const button=event.target.closest('[data-lab-control]');
    if(!button) return;
    const {labControl,value}=button.dataset;
    const input=variables[Number(labControl)];
    const focus=document.activeElement===button;
    const selector=`button[data-lab-control="${labControl}"]`;
    const previous=focus?[...container.querySelectorAll(selector)].indexOf(button):-1;
    input.value=value;
    update();
    if(focus) {
      const matches=[...container.querySelectorAll(selector)];
      const replacement=matches[previous];
      (replacement?.disabled?matches.find(candidate=>!candidate.disabled):replacement)?.focus({preventScroll:true});
    }
  });
  if(lab.id==='volume'||lab.id==='cube-measure') {
    const panel=find('[data-visual]');
    let dragging=null;
    panel.addEventListener('pointerdown',event=>{
      if(!event.isPrimary || event.button!==0 || !event.target.closest('.q-lab-prism-view')) return;
      dragging={id:event.pointerId,x:event.clientX};
      panel.setPointerCapture(event.pointerId);
    });
    panel.addEventListener('pointermove',event=>{
      if(dragging?.id!==event.pointerId || Math.abs(event.clientX-dragging.x)<24) return;
      showPrismAction(prismView,event.clientX>dragging.x?'forward':'back');
      dragging.x=event.clientX;
      update();
    });
    panel.addEventListener('lostpointercapture',()=>{dragging=null;});
  }
  if(ruler){
    ruler.addEventListener('toggle',update);
    for(const marker of marks) marker.addEventListener('input',update);
  }
  if(ruler||lab.id==='work-energy'||lab.id==='lens-focus'){
    const panel=find('[data-visual]');
    let drag=null;
    const coordinate=event=>{
      const matrix=panel.querySelector('svg')?.getScreenCTM();
      return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()).x:null;
    };
    panel.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      const waveMark=event.target.closest('[data-wave-marker]');
      const box=event.target.closest('[data-work-handle]');
      const screen=event.target.closest('[data-lens-screen]');
      const x=coordinate(event);
      if(x===null||(!waveMark&&!box&&!screen))return;
      drag=waveMark?{index:Number(waveMark.dataset.waveMarker)}:screen?{start:106,scale:16,min:1,max:11}:{start:49,scale:36,min:0,max:6};
      if(drag.start!==undefined) drag.offset=x-(drag.start+drag.scale*Number(variables[1].value));
      panel.setPointerCapture(event.pointerId);
    });
    panel.addEventListener('pointermove',event=>{
      if(!drag||!event.isPrimary)return;
      const x=coordinate(event);
      if(x===null)return;
      if(drag.index!==undefined) marks[drag.index].value=Math.max(0,Math.min(24,Math.round(240*(x-28)/266)/10));
      else variables[1].value=Math.max(drag.min,Math.min(drag.max,Math.round((x-drag.offset-drag.start)/drag.scale)));
      update();
    });
    panel.addEventListener('lostpointercapture',()=>{drag=null;});
  }
  for(const input of variables) input.addEventListener('input',update);
  for(const button of container.querySelectorAll('[data-go]')) button.onclick=()=>showStage(Number(button.dataset.go));
  find('[data-capture]').onclick=()=>{
    const values=read();
    const result=evaluate(lab.id,values);
    const key=(lab.id==='cells'?values.slice(0,1):values).join(',');
    if(!result || observations.has(key)) return;
    if(observations.size>=12) {
      QabasActionDialog.notify(find('[data-save]'),'سجل المقارنات ممتلئ. يمكنك متابعة التحقق أو إعادة التجربة.');
      return;
    }
    observations.set(key,values);
    if(ruler?.open) rulerReadings.set(key,marks.map(mark=>Number(mark.value)));
    const row=document.createElement('li');
    const summary=document.createElement('span');
    summary.textContent=describe(lab.id,result);
    const restore=document.createElement('button');
    restore.type='button';
    restore.className='btn secondary';
    restore.textContent='أعد هذه الإعدادات';
    restore.onclick=()=>{
      values.forEach((value,i)=>{ variables[i].value=value; });
      update();
      showStage(1);
    };
    row.append(summary,restore);
    find('[data-log]').append(row);
    find('[data-go="2"]').disabled=observations.size<2;
    QabasActionDialog.notify(find('[data-save]'),`ملاحظات مسجّلة: ${num(observations.size)}.`,'positive');
    refreshReport();
  };
  function saveResult(correct) {
    const saved=adapter.save({lab:lab.id,lesson:lab.lesson,date,sessionOrdinal,
      durationMs:Math.round(performance.now()-started),comparisons:observations.size,checks,correct,firstCorrect,
      report:reportData()});
    QabasActionDialog.notify(find('[data-save]'),saved?'حُفظ إنجاز المختبر على هذا الجهاز.':'تعذّر حفظ إنجاز المختبر على هذا الجهاز.',saved?'positive':'danger');
    refreshReport();
  }

  form.onsubmit=event=>{
    event.preventDefault();
    if(checks) return;
    const answer=new FormData(form).get('answer');
    if(answer===null || observations.size<2) return;
    firstCorrect=Number(answer)===retryCorrect;
    checks=1;
    date=Date.now();
    sessionOrdinal++;
    const result=find('[data-learning-result]');
    result.textContent=(firstCorrect?'أحسنت. ':'قارن إجابتك بالطريقة التالية. ')+retryFeedback;
    const hint=find('[data-misconception]');
    hint.textContent=firstCorrect?'':principle;
    hint.hidden=firstCorrect;
    retryBox.hidden=firstCorrect;
    for(const control of form.querySelectorAll('input,button')) control.disabled=true;
    saveResult(firstCorrect);
  };

  retryForm.onsubmit=event=>{
    event.preventDefault();
    if(checks!==1 || firstCorrect) return;
    const answer=new FormData(retryForm).get('retry-answer');
    if(answer===null) return;
    checks=2;
    const correct=Number(answer)===lab.correct;
    const feedback=correct?lab.feedback:[misconceptions[Number(answer)],lab.feedback].filter(Boolean).join(' ');
    find('[data-retry-result]').textContent=(correct?'أحسنت. ':'راجع الشرح ثم قارن المثال بملاحظاتك. ')+feedback;
    for(const control of retryForm.querySelectorAll('button,input')) control.disabled=true;
    find('[data-retry-result]').tabIndex=-1;
    find('[data-retry-result]').focus();
    saveResult(correct);
  };

  const workedExample=find('[data-worked-example]');
  if(workedExample) {
    const examples={
      place:[7,2],hundredths:[25],area:[4],cells:[0,1],planets:[3],water:[20],
      digestion:[3],solution:[4,400],wave:[3],linear:[2,2,1],'median-mode':[6],'round-wholes':[250,2]
    };
    workedExample.addEventListener('toggle',()=>{
      if(!workedExample.open || workedExample.querySelector('figure')) return;
      const values=examples[lab.id]??spec.map(([, , , ,value])=>value);
      const state=evaluate(lab.id,values);
      const figure=document.createElement('figure');
      figure.className='q-lab-surface';
      figure.innerHTML=visual(lab.id,state);
      for(const node of figure.querySelectorAll('button')){
        if(node.classList.contains('q-lab-micrograph')) {
          const image=node.querySelector('img');
          image.alt='صورة مكبّرة للعينة المجهرية';
          node.replaceWith(image);
        } else if(node.closest('.q-lab-chain')){
          const text=document.createElement('span');
          text.textContent=node.textContent;
          node.replaceWith(text);
        } else node.remove();
      }
      const caption=document.createElement('figcaption');
      caption.className='q-lab-result';
      caption.textContent=describe(lab.id,state);
      figure.append(caption);
      workedExample.append(figure);
    });
  }
  const worked=find('[data-worked-prism]');
  if(worked) {
    const workedView={rotation:2,separated:true,focusModel:true};
    const renderWorked=()=>{worked.innerHTML=visual('volume',evaluate('volume',[4,3,2]),workedView);};
    renderWorked();
    worked.onclick=event=>{
      const button=event.target.closest('button[data-prism]');
      if(!button) return;
      const {prism}=button.dataset;
      showPrismAction(workedView,prism);
      renderWorked();
      worked.querySelector(`[data-prism="${prism}"]`)?.focus({preventScroll:true});
    };
  }
  find('[data-reset]').onclick=async event=>{
    const hasWork=observations.size||checks||find('#lab-prediction').value.trim()||
      find('#lab-conclusion').value.trim()||variables.some(input=>input.value!==input.defaultValue);
    if(hasWork&&!await QabasActionDialog.ask({title:'إعادة التجربة',message:'ستبدأ التجربة من خطوتها الأولى وتُمسح مدخلات هذه الجولة.',
      safe:'متابعة التجربة',accept:'إعادة التجربة',tone:'danger',icon:'restart',trigger:event.currentTarget})) return;
    if(!container.isConnected) return;
    observations.clear();
    rulerReadings.clear();
    if(oxygenRoute){oxygenRoute.open=false;resetOxygen();}
    find('[data-comparison]').open=false;
    compareChoices.forEach(select=>select.replaceChildren());
    if(ruler){ruler.open=false;marks.forEach(mark=>{mark.value=mark.defaultValue;});}
    Object.assign(prismView,{rotation:2,separated:false});
    spatial?.reset();
    started=performance.now();
    date=null;
    checks=0;
    firstCorrect=null;
    variables.forEach(input=>{input.value=input.defaultValue;});
    form.reset();
    retryForm.reset();
    retryBox.open=false;
    workedExample?.removeAttribute('open');
    retryBox.hidden=true;
    for(const control of container.querySelectorAll('[data-verify] input,[data-verify] button,[data-retry] input,[data-retry] button')) control.disabled=false;
    for(const selector of ['[data-log]','[data-learn-log]','[data-learning-result]','[data-misconception]','[data-retry-result]','[data-save]']) find(selector).textContent='';
    find('#lab-prediction').value='';
    find('#lab-conclusion').value='';
    find('[data-go="2"]').disabled=true;
    update();
    showStage(0);
    refreshReport();
  };
  for(const button of container.querySelectorAll('[data-lab-document]')) {
    button.onclick=()=>{
      adapter.document(button.dataset.labDocument,lab.id,reportData());
    };
  }
  const full=find('[data-full]');
  if(full&&document.fullscreenEnabled) {
    full.hidden=false;
    full.onclick=async()=>{
      try {
        if(document.fullscreenElement===container) await document.exitFullscreen();
        else await container.requestFullscreen();
      } catch {
        QabasActionDialog.notify(find('[data-save]'),'تعذّر تشغيل ملء الشاشة على هذا الجهاز.','danger');
      }
    };
  }
  showStage(0,false);
  update();
  refreshReport();
}
