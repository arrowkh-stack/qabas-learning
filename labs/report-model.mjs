import {catalog} from './catalog.mjs';
import {controls,evaluate,places} from './models.mjs';
import {expansion} from './expansion-models.mjs';
import {explanations} from './learn.mjs';
import {energyBounds,waterState} from './water-state.mjs';

export const number=new Intl.NumberFormat('ar-BH',{numberingSystem:'arab',maximumFractionDigits:4});
const num=value=>number.format(value);
const labs=new Map(catalog.map(lab=>[lab.id,lab]));
export const reportTitle='تقرير التجربة التفاعلية';
const fields={
  place:['القيمة المنزلية',r=>num(r.value)],
  hundredths:['العدد العشري',r=>num(r.decimal)],
  area:['الطول · المساحة',r=>num(r.length)+' وحدة · '+num(r.area)+' وحدة²'],
  cells:['التراكيب الظاهرة',r=>r.parts.join('، ')],
  planets:['الكوكب · متوسط البعد عن الشمس',r=>r.name+' · '+num(r.distance)+' مليون كم'],
  water:['حالة الماء في النموذج',r=>r.state],
  digestion:['وظيفة المحطة',r=>r.role],
  solution:['التركيز الكتلي (غ/ل)',r=>num(r.concentration)],
  wave:['طول الموجة في النموذج (م)',r=>num(r.wavelength)],
  volume:['الحجم (سم³)',r=>num(r.volume)],
  linear:['المخرج ص',r=>num(r.y)],
  'plant-light':['شروط البناء الضوئي في النموذج',r=>r.possible?'متاحة':'غير متاحة'],
  'dice-frequency':['تكرار ظهور الستة · التكرار النسبي',r=>num(r.sixes)+' من '+num(r.throws)+' · '+num(100*r.fraction)+'٪'],
  'soil-infiltration':['النفاذ من عمق العيّنة في النموذج',r=>num(100*r.depth)+'٪'],
};

// Each entry identifies a physical quantity and the independent control used for that comparison.
const comparisons={
  area:[0,'مساحة المستطيل (وحدة²)',r=>r.area],
  solution:[1,'التركيز (غ/ل)',r=>r.concentration],
  wave:[0,'طول الموجة (م)',r=>r.wavelength],
  volume:[2,'الحجم (سم³)',r=>r.volume],
  'soil-infiltration':[1,'النفاذ من عمق العيّنة (٪)',r=>100*r.depth],
  'uniform-motion':[1,'المسافة (م)',r=>r.distance],
  'constant-acceleration':[1,'السرعة (م/ث)',r=>r.speed],
  'pressure-area':[1,'الضغط (باسكال)',r=>r.pressure],
  'work-energy':[1,'الشغل (جول)',r=>r.work],
  'air-altitude':[0,'الضغط (كيلوباسكال)',r=>r.pressure],
};

const markPair=marks=>Array.isArray(marks)&&marks.length===2&&
  marks.every(value=>Number.isFinite(value)&&value>=0&&value<=24&&Math.abs(value*10-Math.round(value*10))<1e-8);

export function reportModel(id,{readings=[],conclusion='',date,legacyCount}={}) {
  const lab=labs.get(id);
  if(!lab) return null;
  const spec=controls[id];
  const labels=(id==='cells'?spec.slice(0,1):spec).map(([label])=>label);
  const unique=new Set();
  const samples=readings.slice(0,12).flatMap(reading=>{
    const saved=reading?.values;
    if(!Array.isArray(saved)) return [];
    // Older plant reports stored the availability of both materials in one field.
    const values=id==='plant-light'&&saved.length===2?[...saved,saved[1]]:saved;
    const measuredWater=id==='water'&&values.length===2&&Number.isInteger(values[1])&&
      values[1]>=energyBounds[0]&&values[1]<=energyBounds[1];
    const state=evaluate(id,measuredWater?values.slice(0,1):values);
    if(!state) return [];
    if(measuredWater) state.state=waterState(values[1]).phase;
    const key=(id==='cells'?values.slice(0,1):values).join(',');
    if(unique.has(key)) return [];
    unique.add(key);
    return [{values:[...values],state,marks:id==='wave'&&markPair(reading.marks)?reading.marks:null}];
  });
  const [resultLabel,result]=fields[id]??['ما يُظهره النموذج',state=>expansion[id].text(state,num)];
  const hasRuler=samples.some(sample=>sample.marks);
  const heads=['القراءة',...labels,resultLabel,...(hasRuler?['المسافة المسجّلة على المسطرة (م)']:[])];
  const rows=samples.map(({values,state,marks},index)=>[num(index+1),
    ...values.slice(0,labels.length).map((value,i)=>id==='place'&&i===1?places[value]:id==='place-millions'&&i===1?
      ['عشرات الألوف','مئات الألوف','الملايين'][value-4]:spec[i][5]?.[value]??num(value)),
    result(state),...(hasRuler?[marks?num(Math.abs(marks[1]-marks[0])):'—']:[])]);
  const principle=id==='area'?'المساحة = الطول × العرض. قد تختلف مساحتا مستطيلين لهما المحيط نفسه.':explanations[id][2];
  const [grade,subject]=[lab.path.includes('4')?'الصف الرابع الابتدائي':'الصف الثامن',lab.path.endsWith('math')?'الرياضيات':'العلوم'];
  const term='الفصل الدراسي '+(lab.term===1?'الأول':'الثاني');
  const model={lab,grade,subject,term,heads,rows,samples,date,legacyCount,principle,
    conclusion:typeof conclusion==='string'?conclusion.trim().slice(0,200):''};
  model.figure=figureFor(model,labels);
  return model;
}

function figureFor({lab,samples},labels) {
  const last=samples.at(-1);
  if(!last) return null;
  const {state}=last;
  const readout='القراءة '+num(samples.length);
  if(lab.id==='plant-light') return {kind:'plant',state,caption:readout+' · أثر إتاحة الضوء والمواد في نموذج الورقة الخضراء'};
  if(comparisons[lab.id]&&samples.length>1) {
    const [axis,resultLabel,result]=comparisons[lab.id];
    const groups=new Map();
    for(const sample of samples) {
      const key=sample.values.filter((_,index)=>index!==axis).join(',');
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push([sample.values[axis],result(sample.state)]);
    }
    const points=[...groups.values()].sort((a,b)=>b.length-a.length)[0];
    if(points?.length>1&&points.every(point=>point.every(Number.isFinite))) return {kind:'plot',points,
      caption:labels[axis]+' / '+resultLabel+' · القراءات التي بقيت عندها بقية الإعدادات ثابتة'};
  }
  if(lab.id==='area') return {kind:'rectangle',width:state.length,height:state.width,
    caption:readout+' · مستطيل '+num(state.length)+' × '+num(state.width)+'، كل مربع وحدة مساحة'};
  if(state.kind==='triangle'||state.kind==='sides') return {kind:'triangle',state,
    caption:readout+' · تمثيل المثلث بأطوال الأضلاع المسجّلة'};
  if(state.kind==='angle') return {kind:'angle',state,caption:readout+' · زاوية قياسها '+num(state.angle)+'°'};
  if(state.kind==='circle'||state.kind==='measure-sphere') return {kind:'radius',state,
    caption:readout+' · '+(state.kind==='circle'?'نصف قطر الدائرة':'نصف قطر المقطع الدائري للكرة')+' يساوي '+num(state.radius)};
  if(state.kind==='kite-diagonals') return {kind:'kite',state,
    caption:readout+' · القطران المتعامدان المستخدَمان في حساب المساحة'};
  if(state.kind==='surface-net') return {kind:'net',state,
    caption:readout+' · القاعدتان بالذهبي والسطح الجانبي بالأخضر'};
  if(state.kind==='composite-area') return {kind:'cutout',state,
    caption:readout+' · المستطيل المقتطع بالذهبي والأجزاء الباقية بالأخضر'};
  if(state.kind==='triangle-construction'&&state.phase===2) return {kind:'constructed',state,
    caption:readout+' · مثلث بأطوال وزوايا مشتقة من إعدادات البناء المسجّلة'};
  if(lab.id==='volume'||state.kind==='prism') return {kind:'prism',state,
    caption:readout+' · نموذج منشور أبعاده '+[state.length,state.width,state.height].map(num).join(' × ')};
  if(lab.id==='hundredths') return {kind:'hundredths',count:state.count,caption:readout+' · الجزء الملوّن من شبكة أجزاء المئة'};
  if(state.kind==='polygon-similarity') {
    const points=([a,b])=>[[0,0],[a,0],[0,b]];
    return {kind:'transform',before:points(state.original),after:points(state.scaled),
      caption:readout+' · مثلثان متشابهان، عامل القياس '+num(state.factor)};
  }
  if(state.kind==='transform-grid') return {kind:'transform',before:state.original,after:state.image,
    caption:readout+' · الشكل الأصلي بالأخضر والصورة بعد التحويل بالكحلي'};
  if(state.kind==='scatter') return {kind:'plot',points:state.points,caption:readout+' · أزواج القيم في مخطط الانتشار'};
  if(state.kind==='box-plot') return {kind:'box',summary:state.summary,
    caption:readout+' · الصندوق من الربيع الأدنى إلى الأعلى والخط الذهبي عند الوسيط'};
  if(state.kind==='graph') return {kind:'plot',points:state.points,line:true,second:state.second,cursor:state.cursor,
    caption:readout+' · '+state.xUnit+' / '+state.yUnit+' · التمثيل الرياضي النموذجي'};
  if(lab.id==='dice-frequency') return {kind:'bars',values:state.values,labels:state.labels,
    caption:readout+' · التكرار لكل وجه من وجوه المكعب في الجولة المحاكاة'};
  if(state.kind==='frequency-table') return {kind:'bars',values:state.counts,labels:state.names,
    caption:readout+' · تكرارات الفئات وفق اختيارات النموذج'};
  if(state.kind==='frequency-plan8') return {kind:'bars',values:state.bins,
    labels:state.bins.map((_,i)=>num(10+5*i)+'–'+num(14+5*i)),caption:readout+' · تكرارات فئات الجدول المنظّم'};
  if(state.kind==='bars') return {kind:'bars',values:state.values,labels:state.labels,
    caption:readout+' · قيم الفئات في النموذج'};
  if(state.kind==='dots'||state.kind==='histogram') return {kind:'bars',values:state.counts,
    labels:state.counts.map((_,index)=>state.kind==='histogram'?num(10+5*index)+'–'+num(14+5*index):num(index+1)),
    caption:readout+' · تكرار القيم'};
  if(state.kind==='probability-bag') return {kind:'bars',values:[state.red,state.blue],labels:['أحمر','أزرق'],
    caption:readout+' · محتويات الكيس؛ الأعمدة تمثّل أعداد الكرات'};
  if(state.kind==='probability-plan'||state.kind==='compound-events') {
    const favorable=state.count??state.success, total=state.outcomes?.length??16;
    return {kind:'bars',values:[favorable,total-favorable],labels:['نواتج توافق الشرط','نواتج أخرى'],
      caption:readout+' · النواتج الممكنة في النموذج النظري'};
  }
  if(state.kind==='pie') return {kind:'sector',state,caption:readout+' · الجزء المحدد من المجموعة، '+num(state.degrees)+'°'};
  if(state.kind==='blood'||state.kind==='body-systems'||state.kind==='chain'||state.kind==='life-stages') {
    const labels=state.kind==='body-systems'?state.steps:(state.names??state.stages);
    if(labels?.length) return {kind:'sequence',labels,active:state.index,
      caption:readout+' · الموضع المسجّل مميّز باللون الأخضر'};
  }
  return null;
}
