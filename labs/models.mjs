import {expansion} from './expansion-models.mjs';

export const controls = {
  ...Object.fromEntries(Object.entries(expansion).map(([id,record])=>[id,record.inputs])),
  place:[['رقم',0,9,1,7],['المنزلة',0,5,1,0]],
  hundredths:[['الخلايا الملوّنة',0,100,1,20]],
  area:[['عرض المستطيل (وحدة)',1,7,1,2]],
  cells:[['العينة',0,1,1,0,['ورقة خضراء','خلية حيوانية']],['تكبير الصورة',1,2,1,1]],
  planets:[['الترتيب من الشمس',1,8,1,1]],
  water:[['درجة الحرارة (°س)',-20,120,1,20]],
  digestion:[['المحطّة',0,4,1,0,['الفم','المريء','المعدة','الأمعاء الدقيقة','الأمعاء الغليظة']]],
  solution:[['كتلة السكر الذائب (غ)',1,8,1,4],['حجم المحلول النهائي (مل)',100,400,100,200]],
  wave:[['التردد (هرتز)',1,6,1,2]],
  volume:[['الطول (سم)',1,5,1,4],['العرض (سم)',1,5,1,3],['الارتفاع (سم)',1,5,1,2]],
  linear:[['المدخل س',-3,3,1,0],['الميل أ',-2,2,1,2],['المقطع ب',-3,3,1,1]]
};
export const places=['الآحاد','العشرات','المئات','آلاف','عشرات الألوف','مئات الألوف'];
export const planets = [
  ['عطارد',58],['الزهرة',108],['الأرض',149.7],['المريخ',227.9],['المشتري',778],['زحل',1430],['أورانوس',2870],['نبتون',4500]
];
const organs=[
  'المضغ يجزّئ الطعام، ويبدأ اللعاب هضم بعض النشويات.',
  'تدفع الحركة الدودية اللقمة نحو المعدة.',
  'يختلط الطعام بالعصارة، ويبدأ هضم بعض البروتينات.',
  'يستمر الهضم وتُمتص معظم المغذّيات. يُمتص الماء هنا أيضًا.',
  'يُمتص ما تبقى من الماء وبعض الأملاح، وتتهيأ الفضلات للإخراج.'
];
const engines={
  place:(digit,place)=>({digit,place,value:digit*10**place}),
  hundredths:count=>({count,decimal:count/100}),
  area:width=>({width,length:8-width,area:width*(8-width),perimeter:16}),
  cells:(sample,zoom)=>({plant:sample===0,zoom,parts:sample===0?['جدار خلوي','غشاء خلوي','نواة','بلاستيدات خضراء']:['غشاء خلوي','نواة']}),
  planets:order=>({order,name:planets[order-1][0],distance:planets[order-1][1]}),
  water:temperature=>({temperature,state:temperature<0?'صلب':temperature===0?'حدّ الانصهار أو التجمّد':temperature<100?'سائل':temperature===100?'حدّ الغليان أو التكاثف':'غاز',
    phase:temperature<0?0:temperature===0?1:temperature<100?2:temperature===100?3:4}),
  digestion:station=>({station,name:controls.digestion[0][5][station],role:organs[station]}),
  solution:(mass,volume)=>({mass,volume,concentration:mass/(volume/1000)}),
  wave:frequency=>({frequency,speed:12,wavelength:12/frequency}),
  volume:(length,width,height)=>({length,width,height,base:length*width,volume:length*width*height}),
  linear:(x,slope,intercept)=>({x,slope,intercept,y:slope*x+intercept})
};
export function evaluate(id,values) {
  const spec=Object.hasOwn(controls,id)?controls[id]:null;
  if (!spec || !Array.isArray(values) || values.length!==spec.length ||
      !spec.every(([,min,max,step],i)=>Number.isInteger(values[i]) && values[i]>=min && values[i]<=max && (values[i]-min)%step===0)) return null;
  return (expansion[id]?.run??engines[id])(...values);
}
