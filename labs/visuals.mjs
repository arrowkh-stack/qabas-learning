import {expansion} from './expansion-models.mjs';
import {expansionVisual} from './expansion-visuals.mjs';
import {prismDiagram} from './prism.mjs';
import {evaluate,places,planets} from './models.mjs';
import {wavePath} from './wave-motion.mjs';
const label=(x,y,text,more='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${more}>${text}</text>`;
const rect=(x,y,w,h,style='',attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${style}" ${attrs}/>`;
const dot=(x,y,r,style='')=>`<circle cx="${x}" cy="${y}" r="${r}" class="${style}"/>`;
const path=(d,style='axis')=>`<path d="${d}" class="${style}"/>`;
const integer=new Intl.NumberFormat('ar-BH-u-nu-arab',{useGrouping:false,maximumFractionDigits:2});
export const num=n=>integer.format(n);
const grid=(n,columns,x,y,size,filled)=>Array.from({length:n},(_,i)=>rect(x+(i%columns)*size,y+Math.floor(i/columns)*size,size-1,size-1,i<filled?'filled':'grid')).join('');
const planetPhotos=[
  ['mercury','تغطي سطحه فوهات كثيرة.'],
  ['venus','تحجب سحب كثيفة سطحه.'],
  ['earth','تظهر المحيطات والقارات تحت السحب.'],
  ['mars','يبدو سطحه مائلًا إلى الحمرة، ويظهر فيه وادٍ طويل.'],
  ['jupiter','تظهر أشرطة من السحب والبقعة الحمراء الكبيرة.'],
  ['saturn','تحيط به حلقات واسعة من الجليد والصخور.'],
  ['uranus','يبدو قرصه أزرق مخضرًا، وتفاصيل سحبه خافتة.'],
  ['neptune','تظهر سحب لامعة فوق غلافه الجوي الأزرق.']
];
const photo=file=>new URL(`./planet-photos/${file}.webp`,import.meta.url).href;

function planetVisual({name,order}) {
  const [file,feature]=planetPhotos[order-1];
  return `<div class="q-lab-planets">
    <div class="q-lab-planet-focus">
      <img src="${photo(file)}" alt="" width="460" height="360">
      <div>
        <div class="q-lab-planet-order">الترتيب ${num(order)} من الشمس</div>
        <div class="q-lab-planet-name">${name}</div>
        <div>${feature}</div>
      </div>
    </div>
    <ul class="q-lab-planet-strip" role="list" aria-label="الشمس والكواكب بترتيبها">
      <li><img src="${photo('sun')}" alt="" width="460" height="360"><span>الشمس</span></li>
      ${planets.map(([planet],i)=>`<li${i+1===order?' aria-current="true"':''}>
        <button type="button" data-lab-control="0" data-value="${i+1}" aria-pressed="${i+1===order}">
          <img src="${photo(planetPhotos[i][0])}" alt="" width="460" height="360">
          <span>${num(i+1)} ${planet}</span>
        </button>
      </li>`).join('')}
    </ul>
    <div class="q-lab-planet-credit">الصور الرصدية من ناسا وشركائها.</div>
  </div>`;
}

const cellSamples=[
  ['leaf','ورقة الإيلوديا','تظهر جدران الخلايا والبلاستيدات الخضراء.','~delta · CC BY-SA 4.0'],
  ['cheek','بطانة الخدّ','تظهر النوى الداكنة وحدود بعض الخلايا.','Aholderfield · CC BY 4.0']
];

function cellsVisual(state) {
  const sample=Number(!state.plant);
  const [file,name,detail,credit]=cellSamples[sample];
  const source=new URL(`./cell-photos/${file}.webp`,import.meta.url).href;
  return `<div class="q-lab-microscope">
    <button type="button" class="q-lab-micrograph" data-lab-control="1" data-value="${3-state.zoom}"
      aria-label="${state.zoom===1?'كبّر':'صغّر'} صورة ${name}">
      <img src="${source}" alt="" width="825" height="1100" class="${state.zoom===2?'is-zoomed':''}">
      <span dir="ltr">${num(state.zoom)}×</span>
    </button>
    <div class="q-lab-sample-note"><strong>${name}</strong><div>${detail}</div></div>
    <div class="q-lab-slides" role="group" aria-label="اختر شريحة المجهر">
      ${cellSamples.map(([,title],index)=>`<button type="button" class="btn secondary" data-lab-control="0"
        data-value="${index}" aria-pressed="${index===sample}">${title}</button>`).join('')}
    </div>
    <details data-visual-details>
      <summary>مخطط التراكيب</summary>
      ${diagram('cells',{...state,zoom:1})}
      <div>${state.parts.join('، ')}. الرسم تخطيطي.</div>
    </details>
    <div class="q-lab-micro-credit" dir="ltr">${credit} · Wikimedia Commons</div>
  </div>`;
}

function placeVisual({digit,place,value}) {
  return `<div class="q-lab-place">
    <div class="q-lab-place-rack" role="group" aria-label="لوحة المنازل">
      ${places.map((name,i)=>`<button type="button" data-lab-control="1" data-value="${i}" aria-pressed="${i===place}">
        <span class="q-lab-place-slot">${i===place?num(digit):''}</span><span>${name}</span>
      </button>`).join('')}
    </div>
    <div class="q-lab-place-count" aria-hidden="true">${Array.from({length:digit},()=>'<span></span>').join('')}</div>
    <div dir="ltr">${num(digit)} × ${num(10**place)} = ${num(value)}</div>
  </div>`;
}

function areaVisual(state) {
  const {length,width}=state;
  return `<div class="q-lab-area">
    ${diagram('area',state)}
    <div class="q-lab-slides" role="group" aria-label="حرّك جانب المستطيل">
      <button type="button" class="btn secondary" data-lab-control="0" data-value="${width-1}" ${width===1?'disabled':''}>ضيّق المستطيل</button>
      <button type="button" class="btn secondary" data-lab-control="0" data-value="${width+1}" ${width===7?'disabled':''}>وسّع المستطيل</button>
    </div>
    <div>${num(length)} أعمدة × ${num(width)} صفوف</div>
  </div>`;
}

function linearVisual(state) {
  return `<div class="q-lab-linear">
    ${diagram('linear',state)}
    <table aria-label="جدول أزواج الدالة">
      <tbody>
        <tr><th scope="row">س</th>${Array.from({length:7},(_,i)=>i-3).map(x=>`<td><button type="button"
          data-lab-control="0" data-value="${x}" aria-pressed="${x===state.x}" aria-label="س يساوي ${num(x)}">${num(x)}</button></td>`).join('')}</tr>
        <tr><th scope="row">ص</th>${Array.from({length:7},(_,i)=>i-3).map(x=>`<td${x===state.x?' class="is-selected"':''}>${num(evaluate('linear',[x,state.slope,state.intercept]).y)}</td>`).join('')}</tr>
      </tbody>
    </table>
  </div>`;
}

const organs=[
  ['الفم',34,17],
  ['المريء',50,39],
  ['المعدة',65,59],
  ['الأمعاء الدقيقة',53,79],
  ['الأمعاء الغليظة',22,73]
];

function digestiveVisual(state) {
  const src=new URL('./anatomy/digestive.webp',import.meta.url).href;
  return `<div class="q-lab-digestive">
    <div class="q-lab-anatomy">
      <img src="${src}" alt="" width="330" height="772">
      ${organs.map(([name,x,y],i)=>`<button type="button" style="left:${x}%;top:${y}%"
        data-lab-control="0" data-value="${i}" aria-label="${num(i+1)}. ${name}"
        aria-pressed="${state.station===i}">${num(i+1)}</button>`).join('')}
    </div>
    <div class="q-lab-organ-label">
      <strong>${num(state.station+1)}. ${state.name}</strong>
      <div>المواضع تقريبية في هذا المخطط.</div>
      <small dir="ltr">Mariana Ruiz · Wikimedia Commons</small>
    </div>
  </div>`;
}

function solutionVisual(state) {
  const {mass,volume}=state;
  return `<div class="q-lab-solution">
    <div class="q-lab-vessel" data-dose-target>
      ${diagram('solution',state)}
    </div>
    <p class="q-lab-tool-note">اسحب الملعقة أو الماء إلى المخبار. يمكنك أيضًا الضغط على الأداة.</p>
    <div class="q-lab-solution-tools">
      <div role="group" aria-label="ضبط كتلة السكر">
        <strong>${num(mass)} غ من السكر</strong>
        <div class="q-lab-slides">
          <button type="button" class="btn secondary" data-lab-control="0" data-value="${mass-1}" ${mass===1?'disabled':''}>أنقص ١ غ</button>
          <button type="button" class="btn secondary" data-lab-control="0" data-value="${mass+1}" ${mass===8?'disabled':''} data-dose="0"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M5 12c0-5 8-7 11-3 2 3 1 4-2 6-4 3-9 0-9-3zm10-1 14-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>أضف ١ غ</button>
        </div>
      </div>
      <div role="group" aria-label="ضبط حجم المحلول النهائي">
        <strong>${num(volume)} مل من المحلول</strong>
        <div class="q-lab-slides">
          <button type="button" class="btn secondary" data-lab-control="1" data-value="${volume-100}" ${volume===100?'disabled':''}>أنقص ١٠٠ مل</button>
          <button type="button" class="btn secondary" data-lab-control="1" data-value="${volume+100}" ${volume===400?'disabled':''} data-dose="1"><svg viewBox="0 0 32 24" aria-hidden="true"><path d="M16 3c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Z" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>زد ١٠٠ مل</button>
        </div>
      </div>
    </div>
  </div>`;
}

const displays={
  hundredths:r=>Array.from({length:100},(_,i)=> {
    const value=i+1===r.count?i:i+1;
    const style=i<r.count?'q-lab-hundredth filled':'q-lab-hundredth grid';
    return rect(85+(i%10)*15,10+Math.floor(i/10)*15,14,14,style,`data-lab-control="0" data-value="${value}"`);
  }).join(''),
  area:r=>grid(r.area,r.length,(320-r.length*20)/2,(170-r.width*20)/2,20,r.area)+
    `<g data-math-drag="width"><rect x="135" y="${85+r.width*10-7}" width="50" height="14" rx="7" class="highlight"/>
      <path d="M153 ${85+r.width*10}h14" class="axis"/></g>`,
  cells:r=>{
    const rim=r.plant?'<rect x="-62" y="-46" width="124" height="92" rx="16" class="grid"/>':'';
    return `<g transform="translate(160 85) scale(${r.zoom*.82})">${rim}${r.plant?
      '<rect x="-55" y="-39" width="110" height="78" rx="13" class="cell"/>':
      '<ellipse rx="58" ry="42" class="cell"/>'}
      <ellipse cx="-16" cy="3" rx="13" ry="11" class="highlight"/>
      ${r.plant?[[-31,-23],[25,-19],[30,17]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="9" ry="4" class="filled"/>`).join(''):''}
      </g>`;
  },
  water:r=>{
    if (r.phase===1||r.phase===3) return rect(40,30,240,104,'grid')+label(160,85,'حدّ تحوّل الحالة')+label(160,108,'قد تتعايش حالتان','class="small"');
    const layout=r.phase===0?Array.from({length:20},(_,i)=>[124+(i%5)*18,52+Math.floor(i/5)*18]):
      r.phase===2?Array.from({length:20},(_,i)=>[90+(i%8)*19+(i*7)%11,78+Math.floor(i/8)*15+(i*3)%8]):
      [[52,41],[84,63],[119,43],[161,51],[192,37],[235,60],[260,96],[224,120],[178,88],[135,106],[86,111],[60,125],[103,86],[143,70],[195,116],[251,37],[113,132],[166,127],[207,73],[266,126]];
    return rect(34,21,252,128,'grid')+layout.map(([x,y])=>dot(x,y,4,'filled')).join('');
  },
  solution:r=>{
    const level=137-r.volume/4;
    const sampleDots=Array.from({length:Math.ceil(r.concentration/2)},(_,i)=>{
      const cell=(17*i+14)%40;
      return dot(239+(cell%5)*11,49+Math.floor(cell/5)*8,1.65,'filled');
    }).join('');
    return `<path class="q-lab-glass-fill" d="M126 ${level} Q149 ${level+7} 172 ${level} V140 Q149 150 126 140 Z"/>
      <path class="q-lab-glass" d="M122 19 Q148 25 176 19 M124 20 V143 Q150 156 174 143 V20 M149 151 V158 M127 159 H170"/>
      <path class="q-lab-glass-measure" d="M126 ${level} Q149 ${level+7} 172 ${level}"/>
      ${[100,200,300,400].map(v=>path(`M159 ${140.5-v/4} H173`)+label(194,144-v/4,num(v),'class="small"')).join('')}
      ${label(202,22,'مل','class="small"')}
      ${label(263,28,'تمثيل التركيز','class="small"')}
      <rect x="231" y="39" width="61" height="75" rx="8" class="q-lab-sample-box"/>
      ${sampleDots}${label(263,135,'حجم عيّنة ثابت','class="small"')}`;
  },
  wave:(r,view)=>{
    const span=24, left=28, right=294, plot=x=>left+x*(right-left)/span;
    const offset=view?.offset??0;
    const a=(r.wavelength/4+offset)%r.wavelength,b=a+r.wavelength;
    const curve=path('M28 79 H294')+`<path d="${wavePath(r.wavelength,offset)}" class="trace" data-wave-trace/>`;
    if(view?.ruler){
      const [first,last]=view.ruler;
      const marks=[first,last].map((v,i)=>`<g data-wave-marker="${i}">${path(`M${plot(v)} 35 V132`,'measure')}
        <circle cx="${plot(v)}" cy="35" r="10" class="highlight"/></g>`).join('');
      return curve+`<path d="M${plot(first)} 29 H${plot(last)}" class="measure"/>`+marks+
        [0,6,12,18,24].map(v=>path(`M${plot(v)} 132 v7`)+label(plot(v),151,num(v),'class="small"')).join('');
    }
    return curve+'<g class="q-wave-reference">'+path(`M${plot(a)} 48 V30 H${plot(b)} V48`,'measure')+
      dot(plot(a),48,3,'highlight')+dot(plot(b),48,3,'highlight')+
      label((plot(a)+plot(b))/2,22,'λ')+'</g>'+label(28,128,'٠','class="small"')+label(285,128,'٢٤ م','class="small"');
  },
  linear:r=>{
    const x=v=>160+v*38,y=v=>83-v*7.5;
    return path('M30 83 H290 M160 12 V154')+label(299,86,'س')+label(174,15,'ص')+
      [-3,-2,-1,0,1,2,3].map(i=>path(`M${x(i)} 79 v8`)+label(x(i),98,num(i),'class="small"')).join('')+
      [-8,-4,4,8].map(i=>path(`M156 ${y(i)} h8`)+label(149,y(i)+3,num(i),'class="small"')).join('')+
      path(`M${x(-3)} ${y(r.intercept-3*r.slope)} L${x(3)} ${y(r.intercept+3*r.slope)}`,'trace')+
      path(`M${x(r.x)} 83 V${y(r.y)} H160`,'measure')+
      `<g data-math-drag="point">${dot(x(r.x),y(r.y),8,'highlight')}</g>`;
  }
};
export function visual(id,state,view) {
  if(Object.hasOwn(expansion,id)) return expansionVisual(state,view,num);
  if (id==='volume') return prismDiagram(state,view,num);
  if (id==='planets') return planetVisual(state);
  if (id==='cells') return cellsVisual(state);
  if (id==='area') return areaVisual(state);
  if (id==='place') return placeVisual(state);
  if (id==='digestion') return digestiveVisual(state);
  if (id==='solution') return solutionVisual(state);
  if (id==='linear') return linearVisual(state);
  return diagram(id,state,view);
}
function diagram(id,state,view) {
  return `<svg class="q-lab-visual" viewBox="0 0 320 170" aria-hidden="true" focusable="false">${displays[id](state,view)}</svg>`;
}
const summaries={
  place:r=>`${places[r.place]} · القيمة ${num(r.value)}`,
  hundredths:r=>`${num(r.count)} من ١٠٠ خلية · العدد العشري ${num(r.decimal)}`,
  area:r=>`${num(r.length)} × ${num(r.width)} · المحيط ${num(r.perimeter)} وحدة · المساحة ${num(r.area)} وحدة مربعة`,
  cells:r=>`${r.plant?'عينة ورقة خضراء':'خلية حيوانية نموذجية'} · ${r.parts.join('، ')}`,
  planets:r=>`${r.name} · متوسط البُعد نحو ${num(r.distance)} مليون كم`,
  water:r=>`${num(r.temperature)} °س · ${r.state}`,
  digestion:r=>`${r.name} · ${r.role}`,
  solution:r=>`${num(r.mass)} غ في ${num(r.volume)} مل · نحو ${num(r.concentration)} غ/ل`,
  wave:r=>`${num(r.frequency)} هرتز · سرعة الانتشار ${num(r.speed)} م/ث · طول الموجة ${num(r.wavelength)} م`,
  volume:r=>`${num(r.base)} سم² مساحة القاعدة · ${num(r.height)} سم ارتفاع · ${num(r.volume)} سم³ حجم`,
  linear:r=>`عند المدخل ${num(r.x)} يكون الناتج ${num(r.y)} · الميل ${num(r.slope)} · المقطع ${num(r.intercept)}`
};
export const describe=(id,state)=>Object.hasOwn(expansion,id)?expansion[id].text(state,num):summaries[id](state);
