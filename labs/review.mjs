import {labGlyph,labTile} from './lab-identity.mjs';
import {explanations} from './learn.mjs';
import {wireDirectTools} from './direct-tools.mjs';
import {wireLabSound} from './lab-sound.mjs';
import {showPrismAction} from './prism.mjs';
import {catalog} from './catalog.mjs';
import {chapterNumber,unitIcon,experimentIcon} from './card-icons.mjs';
import {controls,evaluate,places,planets} from './models.mjs';
import {updateScene} from './scene-update.mjs';
import {mountWater,waterMarkup} from './water-lab.mjs';
import {mountSpecimenTools,specimenTools} from './living-lab.mjs';
import {mountMotion,motionMarkup} from './motion-timeline.mjs';
import {mountWave} from './wave-motion.mjs';
import {describe,num,visual} from './visuals.mjs';
import {wireOxygenJourney} from './oxygen-route.mjs';
import {spatialLabs} from './spatial-models.mjs';

export const automaticObservations=new Set(["place","place-millions","hundredths","powers-of-ten","scientific-notation","compare-whole","whole-add","whole-subtract","zero-borrow","multiply-no-carry","multiply-carry","partial-products","like-terms","estimate-sums","estimate-decimal","exact-or-estimate","divide-tens","division-estimate","division-zero","rational-order","represent-rational","multiply-rational","divide-rational","add-rational","monomial-product","monomial-quotient","monomial-power","expression-sentence","translate-additive","translate-multiplicative","multiply-large-one","multiply-zero","multiply-multiple-ten","estimate-product-one","estimate-product-two","multiply-three-two","multiply-large-two","division-two-digits","division-three-digits","mental-percent","estimate-percent","decimal-mixed","fraction-decimal-mixed","number-families"]);
const base=path=>'#qb-labs-'+path+'~review';
const route=(path,token)=>base(path)+(token?'='+token:'');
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

const classicExperiments={
  timss4math:{id:'area',title:'تحدّي مساحة المستطيل'},
  timss4science:{id:'water',title:'تجربة تغيّر حالة الماء'},
};
const unitRoute=lab=>route(lab.path,'s'+lab.term+'-c'+chapterNumber(lab));
const safeText=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function labCard({title,icon,href,attributes='',done=false},adapter) {
  const tag=href?'a':'button';
  return `<${tag} class="q-lab-card" ${href?`href="${safeText(href)}"`:'type="button"'} ${attributes}>
    ${adapter.icon(icon)}<strong>${safeText(title)}</strong>
    ${done?'<span class="q-lab-completed">أُنجز</span>':''}</${tag}>`;
}

export function show(container,path,token,adapter) {
  const entries=catalog.filter(lab=>lab.path===path);
  const selected=entries.find(lab=>lab.id===token);
  container.classList.add('q-lab');
  if (selected) return showExperiment(container,selected,adapter);
  const [,termNumber,chapter]=/^s([12])(?:-c(\d+))?$/.exec(token) || [];
  const term=Number(termNumber || 1);
  const legacy=classicExperiments[path];
  const groups=new Map();
  const ordered=entries.filter(lab=>lab.term===term).sort((a,b)=>a.lesson.localeCompare(b.lesson,'en',{numeric:true}));
  for (const lab of ordered) {
    const number=chapterNumber(lab);
    if (!groups.has(number)) groups.set(number,{number,title:lab.chapter,labs:[]});
    groups.get(number).labs.push(lab);
    if (lab.id===legacy?.id) groups.get(number).labs.push({...lab,title:legacy.title,classic:true});
  }
  const completed=new Set(adapter.history().map(row=>row.lab));
  const renderCards=labs=>`<div class="q-lab-cards">${labs.map(lab=>labCard({
    title:lab.title,icon:experimentIcon(lab),
    href:lab.classic?'#qb-labs-'+path+'~classic':route(path,lab.id),
    done:!lab.classic && completed.has(lab.id),
  },adapter)).join('')}</div>`;
  container.innerHTML=`<div class="q-lab-directory">
    <nav class="q-lab-terms" aria-label="الفصل الدراسي">
      ${[1,2].filter(value=>entries.some(lab=>lab.term===value)).map(value=>labCard({
        title:termLabel(value),icon:'library',href:route(path,'s'+value),attributes:value===term?'aria-current="page"':'',
      },adapter)).join('')}
    </nav>
    <label class="q-lab-search">
      ${adapter.icon('diagnostic')}<span class="q-lab-visually-hidden">ابحث في مختبرات هذا الفصل</span>
      <input type="search" autocomplete="off" placeholder="ابحث عن تجربة أو درس">
    </label>
    <p class="q-lab-visually-hidden" data-lab-search-note role="status"></p>
    <div class="q-lab-unit-grid" role="group" aria-label="الفصول في الكتاب">
      ${[...groups.values()].map(group=>labCard({
        title:group.title,icon:unitIcon(path,group.number),
        attributes:`data-lab-unit="${group.number}" aria-expanded="false" aria-controls="qLabExperiments"`,
      },adapter)).join('')}
    </div>
    <section id="qLabExperiments" class="q-lab-experiments" aria-labelledby="qLabExperimentsTitle" hidden>
      <h3 id="qLabExperimentsTitle" tabindex="-1"></h3><div data-lab-experiments></div>
    </section>
    <div data-lab-search-results hidden></div>
  </div>`;
  const units=container.querySelector('.q-lab-unit-grid');
  const panel=container.querySelector('#qLabExperiments');
  const title=panel.querySelector('h3');
  const cards=panel.querySelector('[data-lab-experiments]');
  const buttons=[...units.querySelectorAll('[data-lab-unit]')];
  const results=container.querySelector('[data-lab-search-results]');
  const status=container.querySelector('[data-lab-search-note]');
  const search=container.querySelector('input[type="search"]');
  let active=0;
  function selectUnit(number,moveFocus=false) {
    active=number===active?0:number;
    for (const button of buttons) button.setAttribute('aria-expanded',String(Number(button.dataset.labUnit)===active));
    panel.hidden=!active;
    const group=groups.get(active);
    title.textContent=group?.title || '';
    cards.innerHTML=group?renderCards(group.labs):'';
    if (group && moveFocus) title.focus();
  }
  units.addEventListener('click',event=>{
    const button=event.target.closest('[data-lab-unit]');
    if (button) selectUnit(Number(button.dataset.labUnit),true);
  });
  if (groups.has(Number(chapter))) selectUnit(Number(chapter),true);
  search.addEventListener('input',()=>{
    const query=searchText(search.value);
    units.hidden=Boolean(query);
    panel.hidden=Boolean(query)||!active;
    results.hidden=!query;
    if (!query) {
      status.textContent='';
      results.replaceChildren();
      return;
    }
    const terms=query.split(/\s+/u);
    const matched=[...groups.values()].map(group=>({...group,labs:group.labs.filter(lab=>{
      const keywords=searchText([group.title,lab.title,adapter.lessonTitle?.(lab.lesson)].filter(Boolean).join(' '));
      return terms.every(term=>keywords.includes(term));
    })})).filter(group=>group.labs.length);
    const count=matched.reduce((total,group)=>total+group.labs.length,0);
    status.textContent=count?`المختبرات المطابقة ${num(count)}`:'لا توجد مختبرات مطابقة في هذا الفصل.';
    results.innerHTML=count?matched.map(group=>`<section class="q-lab-experiments"><h3>${safeText(group.title)}</h3>
      ${renderCards(group.labs)}</section>`).join(''):'<p>لا توجد مختبرات مطابقة في هذا الفصل.</p>';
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

function controlNames(id,index,labels) {
  if(id==='planets')return Object.fromEntries(planets.map(([name],i)=>[i+1,name]));
  if(id==='place'&&index===1)return places;
  if(id==='plant-light'&&index===0)return ['غائب','متاح'];
  return labels;
}
function controlMarkup(id,[name,min,max,step,value,labels],i) {
  const names=controlNames(id,i,labels);
  const controlId='lab-control-'+i;
  if(['planets','animal-groups','kingdom-evidence','plant-light','solution'].includes(id)){
    return `<input id="${controlId}" data-lab-setting type="hidden" value="${value}">`;
  }
  if(names){
    const options=[];
    for(let n=min;n<=max;n+=step)options.push(`<option value="${n}"${n===value?' selected':''}>${names[n]??num(n)}</option>`);
    return `<label><span>${name}</span><select id="${controlId}" data-lab-setting>${options.join('')}</select></label>`;
  }
  return `<label><span>${name}</span><output for="${controlId}"></output>
    <input id="${controlId}" data-lab-setting type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
}
function showExperiment(container,lab,adapter) {
  const spec=controls[lab.id];
  const stages=['جرّب','اكتشف','تحقّق'];
  const phaseByPanel=[0,0,1,1,1,2];
  const automatic=automaticObservations.has(lab.id);
  const [observed,reason,principle,transfer,retryQuestion,retryAnswers,retryCorrect,retryFeedback,misconceptions]=explanations[lab.id];
  container.innerHTML=`
    <article class="learning-box q-lab-experiment" aria-labelledby="lab-review-title">
      <div class="q-lab-header">
        <a class="q-lab-back" href="${unitRoute(lab)}">العودة إلى ${safeText(lab.chapter)}</a>
        <h3 id="lab-review-title" tabindex="-1">${lab.title}</h3>
        <p class="q-lab-question">${labGlyph('question')}<span>${lab.question}</span></p>
        <p class="q-lab-task">${labGlyph('hand')}<strong>ماذا أفعل؟</strong> <span>${lab.instructions}</span></p>
      </div>
      <ol class="q-lab-steps" aria-label="مراحل المختبر">${stages.map((label,i)=>`
        <li data-phase="${i}"><button type="button" data-phase-target="${i}" aria-label="مرحلة ${label}">${labGlyph(['hand','light','check'][i])}<span>${label}</span><span data-done aria-label="مكتملة" hidden>${labGlyph('check')}</span></button></li>`).join('')}</ol>
      <p class="q-lab-stage" aria-live="polite" data-stage></p>
      <section data-panel="1">
        <details class="q-lab-prediction" data-prediction><summary>اكتب توقّعك (اختياري)</summary>
          <label for="lab-prediction">ماذا تتوقّع أن يحدث؟</label>
          <textarea id="lab-prediction" rows="2" maxlength="200" placeholder="أتوقّع أن…"></textarea>
        </details>

        <div class="q-lab-workspace">
          <figure class="q-lab-surface">
            <div data-spatial-host hidden></div>
            <div data-visual>${lab.id==='water'?waterMarkup():''}</div>
            ${lab.id==='body-systems'?`<details data-oxygen-route><summary>تتبّع الأكسجين من الهواء إلى الجسم</summary>
              <ol></ol><p data-oxygen-readout role="status" tabindex="-1"></p>
              <div class="q-lab-spatial-actions" data-oxygen-options></div>
              <button type="button" class="btn secondary" data-oxygen-reset>أعد تتبّع المسار</button></details>`:''}
            ${motionMarkup(lab.id)}
            ${specimenTools(lab.id)}
            ${lab.id==='probability-bag'?'<div class="q-lab-draw" data-bag><button type="button" class="btn secondary">اسحب كرة ثم أعدها</button><p data-bag-result role="status"></p></div>':''}
            <figcaption class="q-lab-result q-lab-observation"><strong>${labGlyph('eye')} ماذا ألاحظ؟</strong><span data-reading aria-live="polite" dir="auto"></span></figcaption>
          </figure>
          <div class="q-lab-instruments">
            <div class="q-lab-controls">${spec.map((control,i)=>controlMarkup(lab.id,control,i)).join('')}</div>
            ${lab.id==='wave'?`<button type="button" class="btn secondary" data-wave-play aria-pressed="false">شغّل الموجة</button><details data-wave-ruler><summary>مسطرة القمم</summary>
              <p>حرّك العلامتين إلى قمتين متتاليتين.</p>
              <label>العلامة الأولى <input type="range" min="0" max="24" step="0.1" value="1" data-wave-range></label>
              <label>العلامة الثانية <input type="range" min="0" max="24" step="0.1" value="9" data-wave-range></label>
              <p data-wave-readout aria-live="polite"></p></details>`:''}
            ${lab.id==='work-energy'?'<p class="q-lab-tool-note">اسحب الصندوق أو غيّر الإزاحة بالمؤشر.</p>':''}
            <div class="q-lab-actions">
              <button type="button" class="btn primary" data-capture${automatic?' hidden':''}>سجّل الملاحظة</button>
              ${automatic?'<p class="q-lab-autonote">تُسجّل القراءة تلقائيًا بعد تغيير الإعداد.</p>':''}
              <button type="button" class="btn secondary" data-go="2" disabled>اكتشف من ملاحظاتك</button>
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
        <h4>ما الذي تستنتجه؟</h4>
        <label for="lab-conclusion">ما العلاقة التي تدعمها ملاحظاتك؟</label>
        <textarea id="lab-conclusion" rows="2" maxlength="200" placeholder="لاحظت أن…"></textarea>
        <details><summary>تلميح للاستنتاج</summary><p>اختر قراءتين تغيّرت فيهما قيمة واحدة. اذكر ما تغيّر في النتيجة وما بقي ثابتًا.</p></details>
        <div class="q-lab-actions"><button type="button" class="btn secondary" data-go="1">جرّب قيمة أخرى</button>
        <button type="button" class="btn primary" data-go="4">تعلّم من التجربة</button></div>
      </section>
      <section data-panel="4" class="q-lab-learn" hidden>
        <h4 class="q-lab-section-title">${labGlyph('light')} ماذا تعلّمت؟</h4>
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
        <h4 class="q-lab-section-title q-lab-check-title">${labGlyph('check')} تحقّق من فهمك</h4>
        <form data-verify>
          <fieldset><legend>${retryQuestion}</legend>
          ${choiceCards(retryAnswers,'answer')}
          </fieldset>
          <button class="btn primary" type="submit">${QabasQuestionView.confirmAnswerLabel}</button>
        </form>
        <button type="button" class="btn secondary" data-go="2">راجع الملاحظات</button>
        <p data-learning-result role="status"></p>
        <p data-misconception hidden></p>
        <details data-retry-box hidden>
          <summary>جرّب سؤالًا مكافئًا</summary>
          <form data-retry>
            <fieldset><legend>${lab.check}</legend>${choiceCards(lab.answers,'retry-answer')}</fieldset>
            <button type="submit" class="btn primary">${QabasQuestionView.confirmAnswerLabel}</button>
          </form>
          <p data-retry-result role="status"></p>
        </details>
      </section>
      <div class="q-lab-tools">
      <details data-help><summary>طريقة الاستخدام</summary><p>غيّر قيمة وسجّل النتيجة. كرّر بقيمة أخرى وقارن القراءتين. استخدم مفاتيح الأسهم لتحريك المؤشر.</p><button type="button" class="btn secondary" data-lab-sound aria-pressed="false" hidden>فعّل صوت تسجيل الملاحظة</button></details>
      <button type="button" class="btn secondary" data-full hidden>ملء الشاشة</button>
      ${adapter.teacher?`<details data-teacher-guide><summary>للمعلم</summary>
        <div data-curriculum-note></div><p>${lab.teacher}</p><p>مجال التحقق: ${lab.domain}.</p><p>${lab.feedback}</p>
      </details>`:''}
      <button type="button" class="btn secondary q-lab-reset" data-reset>${QabasIcons.action('restart')} أعد التجربة</button>
      </div>
      <p class="q-lab-notice" data-save role="status"></p>
      ${adapter.reportPanel()}
    </article>`;
  const find=selector=>container.querySelector(selector);
  const variables=[...container.querySelectorAll('[data-lab-setting]')];
  const observations=new Map();
  const rulerReadings=new Map();
  const conclusionField=find('#lab-conclusion');
  const reportData=()=>({date,conclusion:conclusionField.value.trim(),
    readings:[...observations].map(([key,values])=>({values,...(rulerReadings.has(key)?{marks:rulerReadings.get(key)}:{})}))});
  function refreshReport() {
    adapter.preview(find('[data-lab-report-preview]'),lab.id,reportData());
  }
  conclusionField.addEventListener('input',refreshReport);
  const teacherGuide=find('[data-teacher-guide]');
  if(teacherGuide)teacherGuide.addEventListener('toggle',async()=>{
    if(!teacherGuide.open||teacherGuide.dataset.loaded)return;
    teacherGuide.dataset.loaded='true';
    const note=find('[data-curriculum-note]');
    try{
      const {alignment,editions}=await import('./curriculum-alignment.mjs');
      const [lesson,bookLesson,goal,vocabulary,key,bookPages,guidePages]=alignment[lab.id];
      const [bookEdition,guideEdition]=editions[key];
      const doc=note.ownerDocument;
      const add=text=>{const p=doc.createElement('p');p.textContent=text;note.append(p);return p;};
      const refs=(label,edition,pages)=>{
        const paragraph=add(label+' · '+edition);
        if(!pages.length){paragraph.append(' · لم تثبت مطابقة صفحة الدليل لهذا النشاط.');return;}
        for(const [page,url] of pages){
          const a=doc.createElement('a');a.href=url;a.textContent=page;
          a.target='_blank';a.rel='noopener noreferrer';paragraph.append(' · ',a);
        }
      };
      add(lab.chapter+' · '+lesson+' · '+termLabel(lab.term));
      if(bookLesson!==lesson)add('في مرجع المواءمة · '+bookLesson);
      add('الهدف · '+goal);
      add('مفردات النشاط · '+vocabulary.join('، '));
      refs('كتاب الطالب',bookEdition,bookPages);
      refs('دليل المعلم',guideEdition,guidePages);
    }catch{
      note.textContent='تعذّر تحميل بيانات المواءمة.';
      delete teacherGuide.dataset.loaded;
    }
  });
  const bag=find('[data-bag]');
  let bagTotal=0,bagRed=0,bagMixture;
  function clearDraws(){
    bagTotal=0;
    bagRed=0;
    if(bag)bag.querySelector('[data-bag-result]').textContent='';
  }
  if(bag)bag.querySelector('button').onclick=()=>{
    const [red]=read();
    const isRed=Math.random()*8<red;
    bagTotal++;
    bagRed+=Number(isRed);
    bag.querySelector('[data-bag-result]').textContent=
      (isRed?'كرة حمراء':'كرة زرقاء')+' · حمراء '+num(bagRed)+' من '+num(bagTotal)+' سحبة';
  };
  const sound=wireLabSound(find('[data-lab-sound]'));
  wireDirectTools(find('[data-visual]'),variables,spec,update);
  const water=lab.id==='water'?mountWater(find('[data-visual]'),spec[0][4],num,sample=>{
    const temperature=Math.round(sample.temperature);
    variables[0].value=temperature;
    variables[0].setAttribute('aria-valuetext',num(temperature)+' °س');
    variables[0].parentElement.querySelector('output').textContent=num(temperature);
    find('[data-reading]').textContent=water.reading(sample);
  }):null;
  const specimen=find('[data-specimen-experiment]');
  const living=specimen?mountSpecimenTools(specimen,lab.id):null;
  const oxygenRoute=find('[data-oxygen-route]');
  const resetOxygen=oxygenRoute?wireOxygenJourney(oxygenRoute):null;
  const timeline=find('[data-motion-timeline]');
  const motion=timeline?mountMotion(timeline,lab.id,num):null;
  const ruler=find('[data-wave-ruler]');
  const waveform=ruler?mountWave(find('[data-visual]'),find('[data-wave-play]'),update):null;
  const marks=ruler?[...ruler.querySelectorAll('input')]:[];
  const prismView={rotation:2,separated:false};
  const form=find('[data-verify]');
  const retryForm=find('[data-retry]');
  const retryBox=find('[data-retry-box]');
  const steps=[...container.querySelectorAll('.q-lab-steps li')];
  let spatial,mountPending=false,panelNumber=1,discoverPanel=2,hasLearned=false,visit=0,autoPending;
  let started=performance.now(),date=null,checks=0,firstCorrect=null,sessionOrdinal=0;
  function showStage(step,focus=true) {
    panelNumber=step;
    if(step===4){discoverPanel=4;hasLearned=true;}
    const activePanel=find(`[data-panel="${step}"]`);
    for(const panel of container.querySelectorAll('[data-panel]')) panel.hidden=panel!==activePanel;
    const phase=phaseByPanel[step];
    visit=Math.max(visit,phase);
    refreshPhases();
    find('.q-lab-task').hidden=step!==1;
    find('.q-lab-question').hidden=step!==1;
    water?.setActive(step===1);
    motion?.setActive(step===1);
    waveform?.setActive(step===1);
    if(step!==1)spatial?.pause();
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
    find('[data-stage]').textContent=`المرحلة ${num(phase+1)} من ${num(stages.length)}`;
    if(focus) {
      activePanel.tabIndex=-1;
      activePanel.focus({preventScroll:true});
      find('.q-lab-steps').scrollIntoView({block:'nearest',behavior:'instant'});
    }
  }
  function refreshPhases(){
    const phase=phaseByPanel[panelNumber];
    steps.forEach((item,index)=>{
      const button=item.querySelector('button');
      item.dataset.state=index===phase?'current':index<visit||index===2&&checks?'done':'upcoming';
      item.querySelector('[data-done]').hidden=item.dataset.state!=='done';
      button.disabled=index===1?observations.size<2:index===2&&!hasLearned;
      if(index===phase)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
    });
  }
  steps.forEach((item,i)=>item.querySelector('button').onclick=()=>{
    const target=[1,discoverPanel,5][i];
    if(target!==panelNumber)showStage(target);
  });
  const read=()=>variables.map(input=>Number(input.value));
  const optionValue=(i,value)=>controlNames(lab.id,i,spec[i][5])?.[value]??num(value);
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
      if(i>=spec.length||value===last[i])return;
      const row=document.createElement('li');
      row.textContent=`${spec[i][0]} تغيّر من ${optionValue(i,value)} إلى ${optionValue(i,last[i])}.`;
      list.append(row);
    });
    if(water&&first[0]===last[0]&&first[1]!==last[1]){
      const row=document.createElement('li');
      row.textContent='الحرارة ثابتة تقريبًا مع تغيّر كمية كل حالة.';
      list.append(row);
    }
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
    if(water){water.setTemperature(values[0]);return;}
    const result=evaluate(lab.id,values);
    if(!result) return;
    if(bag&&bagMixture!==values[0]){
      bagMixture=values[0];
      clearDraws();
    }
    for(const [i,input] of variables.entries()) {
      const value=optionValue(i,values[i]);
      if(input.type==='range'){
        input.setAttribute('aria-valuetext',value);
        input.parentElement.querySelector('output').textContent=value;
      }
    }
    const visualPanel=find('[data-visual]');
    const positions=ruler?.open?marks.map(mark=>Number(mark.value)):null;
    if(waveform)waveform.setWavelength(result.wavelength);
    const view=waveform?{ruler:positions,offset:waveform.offset()}:prismView;
    updateScene(visualPanel,visual(lab.id,result,view));
    if(positions) {
      const distance=Math.abs(positions[1]-positions[0]);
      marks.forEach((mark,index)=>mark.setAttribute('aria-valuetext',`${num(positions[index])} م`));
      find('[data-wave-readout]').textContent=`المسافة على المسطرة ${num(distance)} م.`;
    }
    living?.show(values[0]);
    motion?.setState(result);
    spatial?.setState(result);
    if(automatic&&panelNumber===1){
      clearTimeout(autoPending);
      autoPending=setTimeout(()=>{if(container.isConnected&&panelNumber===1)recordObservation(false);},180);
    }
    find('[data-reading]').textContent=positions?`التردد ${num(result.frequency)} هرتز · سرعة الانتشار ${num(result.speed)} م/ث`:describe(lab.id,result);
  }
  find('[data-visual]').addEventListener('click',event=>{
    const part=event.target.closest('[data-part]')?.dataset.part;
    if(part!==undefined){variables[0].value=part;update();return;}
    const dotValue=event.target.closest('[data-dot-value]')?.dataset.dotValue;
    if(dotValue){
      const index=read()[0]===0?0:1;
      variables[index].value=dotValue;
      update();
      return;
    }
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
    ruler.addEventListener('toggle',()=>{waveform.ruler(ruler.open);update();});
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
    const dragReading=event=>{
      if(!drag||!event.isPrimary)return;
      const x=coordinate(event);
      if(x===null)return;
      if(drag.index!==undefined) marks[drag.index].value=Math.max(0,Math.min(24,Math.round(240*(x-28)/266)/10));
      else variables[1].value=Math.max(drag.min,Math.min(drag.max,Math.round((x-drag.offset-drag.start)/drag.scale)));
      update();
    };
    panel.addEventListener('pointermove',dragReading);
    panel.addEventListener('pointerup',dragReading);
    panel.addEventListener('touchmove',event=>{
      if(drag&&event.cancelable)event.preventDefault();
    },{passive:false});
    panel.addEventListener('lostpointercapture',()=>{drag=null;});
  }
  const numberAxes=['points-number-line','fraction-numberline','decimal-line','sort-wholes','round-wholes','uniform-motion','constant-acceleration'];
  if(lab.id==='area'||lab.id==='linear'||numberAxes.includes(lab.id)){
    const panel=find('[data-visual]');
    let start=null;
    const position=event=>{
      const matrix=panel.querySelector('svg')?.getScreenCTM();
      return matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
    };
    panel.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      const handle=event.target.closest('[data-math-drag]');
      if(!handle)return;
      const point=position(event);
      if(!point)return;
      start={id:event.pointerId,y:point.y,width:Number(variables[0].value)};
      if(numberAxes.includes(lab.id)){
        const index=Number(handle.dataset.mathDrag);
        const [,min,max,step]=spec[index];
        const state=evaluate(lab.id,read());
        const range=state.fractionTicks?[0,state.d]:lab.id==='decimal-line'?[0,100]:[state.min,state.max];
        start.axis=lab.id==='points-number-line'?[35,20,0]:state.kind==='graph'?[42,246/state.maxX,0]:
          [40,240/(range[1]-range[0]),range[0]];
        start.index=index;start.min=min;start.max=max;start.step=step;
      }
      panel.setPointerCapture(event.pointerId);
    });
    panel.addEventListener('pointermove',event=>{
      if(start?.id!==event.pointerId)return;
      const point=position(event);
      if(!point)return;
      if(start.axis){
        const [zero,scale,minimum]=start.axis;
        const raw=minimum+(point.x-zero)/scale;
        const nearest=start.min+Math.round((raw-start.min)/start.step)*start.step;
        const next=Math.min(start.max,Math.max(start.min,nearest));
        if(Number(variables[start.index].value)!==next){variables[start.index].value=next;update();}
      }else{
        const raw=lab.id==='area'?start.width+(point.y-start.y)/10:(point.x-160)/38;
        const [,min,max]=spec[0];
        const next=Math.min(max,Math.max(min,Math.round(raw)));
        if(Number(variables[0].value)!==next){variables[0].value=next;update();}
      }
    });
    panel.addEventListener('lostpointercapture',()=>{start=null;});
  }
  for(const input of variables) input.addEventListener('input',update);
  for(const button of container.querySelectorAll('[data-go]')) button.onclick=()=>showStage(Number(button.dataset.go));
  function recordObservation(manual){
    clearTimeout(autoPending);
    const values=read();
    const result=evaluate(lab.id,values);
    const sample=water?.sample();
    if(sample)values.push(Math.round(sample.energy));
    const key=(lab.id==='cells'?values.slice(0,1):values).join(',');
    if(!result || observations.has(key)) return;
    if(observations.size>=12) {
      QabasActionDialog.notify(find('[data-save]'),'سجل المقارنات ممتلئ. يمكنك متابعة التحقق أو إعادة التجربة.');
      return;
    }
    observations.set(key,values);
    if(ruler?.open) rulerReadings.set(key,marks.map(mark=>Number(mark.value)));
    if(manual)void sound();
    const row=document.createElement('li');
    const summary=document.createElement('span');
    summary.textContent=sample?water.reading(sample):describe(lab.id,result);
    const restore=document.createElement('button');
    restore.type='button';
    restore.className='btn secondary';
    restore.textContent='أعد هذه الإعدادات';
    restore.onclick=()=>{
      variables.forEach((input,i)=>{ input.value=values[i]; });
      if(water)water.restore(values[1]);
      else update();
      showStage(1);
    };
    row.append(summary,restore);
    find('[data-log]').append(row);
    find('[data-go="2"]').disabled=observations.size<2;
    QabasActionDialog.notify(find('[data-save]'),`ملاحظات مسجّلة: ${num(observations.size)}.`,'positive');
    refreshReport();
    refreshPhases();
  }
  find('[data-capture]').onclick=()=>recordObservation(true);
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
    refreshPhases();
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
    clearTimeout(autoPending);
    discoverPanel=2;hasLearned=false;visit=0;
    clearDraws();
    living?.reset();
    motion?.reset();
    waveform?.reset();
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
    variables.forEach((input,i)=>{input.value=spec[i][4];});
    water?.reset(spec[0][4]);
    form.reset();
    retryForm.reset();
    retryBox.open=false;
    workedExample?.removeAttribute('open');
    retryBox.hidden=true;
    for(const control of container.querySelectorAll('[data-verify] input,[data-verify] button,[data-retry] input,[data-retry] button')) control.disabled=false;
    for(const selector of ['[data-log]','[data-learn-log]','[data-learning-result]','[data-misconception]','[data-retry-result]','[data-save]']) find(selector).textContent='';
    find('#lab-prediction').value='';
    find('[data-prediction]').open=false;
    find('#lab-conclusion').value='';
    find('[data-go="2"]').disabled=true;
    update();
    showStage(1);
    if(automatic)recordObservation(false);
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
  showStage(1,false);
  update();
  refreshReport();
  if(automatic)recordObservation(false);
}
