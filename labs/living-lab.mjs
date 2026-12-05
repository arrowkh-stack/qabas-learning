const reference='https://commons.wikimedia.org/wiki/File:';
const sample=(file,label,credit,link,width=600,height=400)=>({file,label,credit,link:reference+link,width,height});
const plant=sample('elodea-water.webp','نبات الإيلوديا في قاع بحيرة','Michel Royon · CC0 1.0','Elodea_canadiensis.jpg',1200,900);
const turtle=sample('turtle.webp','سلحفاة خضراء تسبح قرب القاع','Profmauri · CC BY-SA 3.0 · نسخة مصغرة؛ تعديل ألوان Togabi','Green_turtle_swimming.JPG',1200,851);
const fungus=sample('mushroom.webp','عيش الغراب؛ يظهر الجزء الثمري فوق الوسط','Mars 2002 · CC BY-SA 3.0 · نسخة مصغرة','Agaricus-bisporus-1291.jpg',810,1080);
const seastar=sample('seastar.webp','نجم بحر ظاهر الأذرع على صخرة مبللة','D. Gordon E. Robertson · CC BY-SA 3.0 · مصغّرة','Ochre_sea_star.jpg',600,450);
const url=asset=>new URL('./science-photos/'+asset.file,import.meta.url).href;
const kingdoms=[[plant,'الإيلوديا'],[turtle,'السلحفاة الخضراء'],[fungus,'عيش الغراب']];
const animals=[[turtle,'السلحفاة الخضراء'],[seastar,'نجم البحر']];
const labels=['نبات','حيوان','فطر'];
function picture(asset){
  const version=/CC BY-SA ([\d.]+)/.exec(asset.credit)?.[1];
  const license=version?'https://creativecommons.org/licenses/by-sa/'+version+'/':null;
  return `<figure class="q-lab-animal q-organism-photo"><img src="${url(asset)}" alt="${asset.label}" width="${asset.width}" height="${asset.height}">
  <figcaption><details data-visual-details><summary>مصدر الصورة وحقوقها</summary><a href="${asset.link}" target="_blank" rel="noopener noreferrer" dir="ltr">${asset.credit}</a>${license?` · <a href="${license}" target="_blank" rel="noopener noreferrer">الرخصة</a>`:''}</details></figcaption></figure>`;
}
export function organismScene(id,index){
  const set=id==='kingdom-evidence'?kingdoms:animals;
  const [asset]=set[index];
  return `<div class="q-organism">
    <div class="q-organism-samples" role="group" aria-label="اختر عيّنة">
      ${set.map(([photo,label],i)=>`<button type="button" data-lab-control="0" data-value="${i}" aria-pressed="${index===i}">
        <img src="${url(photo)}" alt="" width="104" height="66"><span>${label}</span></button>`).join('')}
    </div>
    ${picture(asset)}
  </div>`;
}
export function classifySpecimen(id,index,choice){
  const set=id==='kingdom-evidence'?kingdoms:animals;
  if(!set[index]||!Number.isInteger(choice)||choice<0||choice>=set.length)return null;
  const evidence=id==='kingdom-evidence'?
    ['تستخدم الأجزاء الخضراء الضوء لصنع الغذاء.','تأكل السلحفاة مواد من بيئتها.','يمتص الغزل الفطري المغذّيات بعد تفكيكها في الوسط.'] :
    ['للسلاحف عمود فقري متصل بهيكلها الداخلي.','أذرع نجم البحر ليست فقرات. لا عمود فقري له.'];
  return {correct:choice===index,evidence:evidence[index]};
}
export function plantScene(state){
  const factors=[[state.light,'مصباح','الضوء'],[state.water,'قطرة','الماء'],[state.carbon,'فقاعة','ثاني أكسيد الكربون']];
  return `<div class="q-plant" data-light="${Boolean(state.light)}">
    ${picture(plant)}
    <div class="q-plant-controls" role="group" aria-label="غيّر عوامل البناء الضوئي">
      ${factors.map(([enabled,,label],i)=>`<button type="button" class="btn secondary"
        data-lab-control="${i}" data-value="${1-enabled}" aria-pressed="${Boolean(enabled)}">${label} · ${enabled?'متاح':'غائب'}</button>`).join('')}
    </div></div>`;
}
const probes=[
  ['نبات أخضر','اختر عاملًا وأزلْه مؤقتًا لترى ماذا يتغيّر في النموذج.'],
  ['سلحفاة خضراء','قارن المرعى الساحلي لسلحفاة بالغة بمجتمع عائم في المحيط لصغيرة.'],
  ['عيش الغراب','اختر الموضع الذي تصل إليه المغذّيات بعد تفكيكها خارج الخيوط.']
];

export function specimenTools(id){
  if(id==='habitat-adaptation')return '<details data-specimen-experiment><summary>استكشف غذاء السلحفاة</summary><div data-specimen-task></div><p data-specimen-feedback role="status"></p></details>';
  if(id==='animal-groups'||id==='kingdom-evidence')return '<div data-specimen-experiment><div data-specimen-task></div><p data-specimen-feedback role="status"></p></div>';
  return '';
}
const foods=['أعشاب بحرية وطحالب ساحلية','نباتات عائمة ولافقاريات صغيرة','صخور وأصداف'];
export function foodEvidence(age,choice){
  if(choice===2)return 'الصخور والأصداف لا تمثّلان غذاء السلحفاة في هذين المشهدين.';
  if(age===1)return choice===0?
    'هذا هو الغذاء الغالب للسلحفاة البالغة في المرعى الساحلي.' :
    'قد تأكل بعض المواد الحيوانية، لكن الأعشاب البحرية والطحالب هي غذاؤها الغالب في هذا المثال.';
  return choice===1?'تجد الصغيرة في المجتمع العائم غذاءً نباتيًا وحيوانيًا.':'في هذه المرحلة البحرية المبكرة اختبر ما تعثر عليه في المجتمع العائم.';
}
function fungalProbe(){
  return `<details class="q-fungal-probe"><summary>افحص ما تحت الفطر</summary>
    <svg viewBox="0 0 296 112" role="img" aria-label="مخطط لغزل فطري منتشر في مادة عضوية">
      <rect x="6" y="7" width="284" height="98" rx="12" fill="#493b32"/>
      <g stroke="#eadbc1" stroke-width="2" fill="none">
        <path d="M146 8q-6 35 -47 47T28 92 M146 23q12 16 40 27t78 36 M146 34q-1 41 28 63 M95 55l-25 -26m19 30L58 71m126 -21 38 -24m-17 34 45 -8m-100 9 -24 28"/>
      </g><g fill="#e2a865"><circle cx="78" cy="81" r="5"/><circle cx="219" cy="74" r="5"/><circle cx="123" cy="40" r="5"/></g>
    </svg>
    <p>حبيبات اللون الذهبي تمثّل مواد في الوسط.</p>
    <button type="button" class="btn secondary" data-fungal="0">إلى الخيوط الفطرية</button>
    <button type="button" class="btn secondary" data-fungal="1">إلى فم الفطر</button>
    </details>`;
}
export function mountSpecimenTools(root,id){
  const task=root.querySelector('[data-specimen-task]'),response=root.querySelector('[data-specimen-feedback]');
  let index=-1,age=1,rendered=false;
  function render(){
    const classify=id!=='habitat-adaptation';
    const choices=id==='kingdom-evidence'?labels:['فقاري','لافقاري'];
    task.innerHTML=classify?`<p>جرّب تصنيف هذه العيّنة.</p><div class="q-organism-actions">${choices.map((label,i)=>
      `<button class="btn secondary" data-sort-organism="${i}" type="button">${label}</button>`).join('')}</div>`:'';
    if(id==='habitat-adaptation'||id==='kingdom-evidence'&&index===1){
      task.insertAdjacentHTML('beforeend',`<details class="q-diet"${classify?'':' open'}><summary>قارن الغذاء</summary>
        <label>مرحلة الحياة <select data-turtle-age><option value="0">صغيرة في المحيط المفتوح</option>
        <option value="1" selected>بالغة قرب الساحل</option></select></label>
        <div class="q-organism-actions">${foods.map((label,i)=>`<button type="button" class="btn secondary" data-food="${i}">${label}</button>`).join('')}</div>
        </details>`);
    }
    if(id==='kingdom-evidence'&&index===2)task.insertAdjacentHTML('beforeend',fungalProbe());
    response.textContent='';
    age=1;
  }
  root.addEventListener('change',event=>{
    if(event.target.matches('[data-turtle-age]')){
      age=Number(event.target.value);
      response.textContent='';
    }
  });
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-sort-organism')){
      const result=classifySpecimen(id,index,Number(button.dataset.sortOrganism));
      response.textContent=result.correct?result.evidence:'جرّب اختيارًا آخر بعد مراقبة العيّنة.';
      [...task.querySelectorAll('[data-sort-organism]')].forEach(choice=>choice.setAttribute('aria-pressed',choice===button));
    }else if(button.hasAttribute('data-food')){
      response.textContent=foodEvidence(age,Number(button.dataset.food));
    }else if(button.hasAttribute('data-fungal')){
      root.querySelector('.q-fungal-probe').dataset.absorb=button.dataset.fungal==='0';
      response.textContent=button.dataset.fungal==='0'?
        'تفكّك الخيوط المادّة خارجها، ثم تمتص المغذّيات الناتجة. ما فوق السطح ليس الفطر كله.':
        'انظر إلى الخيوط تحت السطح؛ هي التي تمتص المغذّيات.';
    }
  });
  return {show(next){if(!rendered||index!==next){index=next;rendered=true;render();}},
    reset(){rendered=false;if(root.tagName==='DETAILS')root.open=false;}
  };
}
