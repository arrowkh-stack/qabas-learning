const stat=result=>({values:result,sorted:[...result].sort((a,b)=>a-b)});
const fraction=(n,d)=>({n,d});
const series=n=>Array.from({length:n},(_,i)=>i);
const graph=(points,maxX,maxY,xUnit,yUnit,cursor=points.at(-1),minY=0)=>({kind:'graph',points,maxX,maxY,minY,xUnit,yUnit,cursor});
const bars=(values,max,labels)=>({kind:'bars',values,max,labels});
const groups=(sizes,columns,rows)=>({kind:'grids',groups:sizes,columns,rows});

const digits=(value,count)=>series(count).map(i=>Math.floor(value/10**i)%10);
function columnCalculation(a,b,operator) {
  const top=digits(a,3),bottom=digits(b,3),adjusted=[...top],carry=[0,0,0];
  for(let i=0;i<3;i++) {
    if(operator==='+'&&i<2) carry[i+1]=Math.floor((top[i]+bottom[i]+carry[i])/10);
    if(operator==='−'&&adjusted[i]<bottom[i]){
      let donor=i+1;
      while(adjusted[donor]===0) donor++;
      adjusted[donor]--;
      while(donor>i) adjusted[--donor]+=donor===i?10:9;
    }
  }
  const total=operator==='+'?a+b:a-b;
  return {kind:'column-calculation',top,bottom,adjusted,carry,operator,total,a,b};
}
const operationText=(r,n)=>`${n(r.a)} ${r.operator} ${n(r.b)} = ${n(r.total)}`;
function wholeProduct(tens,ones,factor) {
  const whole=10*tens+ones,partials=[tens*10*factor,ones*factor];
  return {kind:'partial-product',a:whole,b:factor,partsA:[tens*10,ones],partsB:[factor],partials,total:whole*factor,
    regroup:Math.floor(ones*factor/10)};
}
const productText=(r,n)=>`${n(r.a)} × ${n(r.b)} = ${n(r.total)} · عشرات ناتج الآحاد ${n(r.regroup??0)}`;
const measures=(kind,label,value,toUnit)=>({kind,label,value,toUnit});
const bloodStations=['البطين الأيمن','الرئتان','الأذين الأيسر','البطين الأيسر','أنسجة الجسم','الأذين الأيمن'];
const bloodNotes=[
  'يُضخّ الدم إلى الرئتين عبر الشرايين الرئوية.',
  'يكتسب الدم الأكسجين ويطرح ثاني أكسيد الكربون.',
  'يعود الدم من الرئتين عبر الأوردة الرئوية.',
  'يُضخّ الدم إلى أنسجة الجسم عبر الشرايين.',
  'تتبادل الشعيرات المواد والغازات مع الأنسجة.',
  'يعود الدم من الجسم ويُمرَّر إلى البطين الأيمن.'
];

const moonPhases=['محاق','هلال متزايد','التربيع الأول','أحدب متزايد','بدر','أحدب متناقص','التربيع الأخير','هلال متناقص'];


function gcd(a,b) {
  return b===0?Math.abs(a):gcd(b,a%b);
}
function reduced(n,d) {
  const factor=gcd(n,d)*Math.sign(d);
  return [n/factor,d/factor];
}
const fractionText=([a,b],n)=>b===1?n(a):`${n(a)}/${n(b)}`;
const realExamples=[['٣','طبيعي',0],['٠','كلي',1],['−٣','صحيح',2],['٢/٥','نسبي',3],['√٢','غير نسبي',4],['ط','غير نسبي',4]];


const kingdoms=[
  ['ورقة الإيلوديا','نبات','تستعمل الضوء لصنع سكريات كما تفعل النباتات الخضراء.','../cell-photos/leaf.webp','أجزاء من خلايا الإيلوديا تحت المجهر'],
  ['السلحفاة الخضراء','حيوان','تحصل على غذائها من كائنات أخرى.','turtle.webp','سلحفاة خضراء تسبح في موطنها'],
  ['عيش الغراب','فطر','يمتص المغذّيات من المواد المحيطة به.','mushroom.webp','صورة لعيش الغراب']
];
const systems=[
  ['الهضم',['الفم','المعدة','الأمعاء الدقيقة'],['يُقطّع الطعام ويُخلط باللعاب.','تخلط المعدة الطعام وتُسهم في هضمه.','يُمتص معظم المغذّيات إلى الجسم.']],
  ['التنفّس',['دخول الهواء','القصبة الهوائية','الرئتان'],['يدخل الهواء من الأنف أو الفم.','يمرّ الهواء إلى الشعب ثم الرئتين.','يحدث تبادل الأكسجين وثاني أكسيد الكربون.']],
  ['الدوران',['القلب','الأوعية الدموية','أجزاء الجسم'],['يدفع القلب الدم.','تنقل الأوعية الدم من القلب وإليه.','يزوّد الدم الأنسجة بالأكسجين والمغذّيات.']],
  ['الإخراج',['الدم','الكليتان','المثانة'],['يحمل الدم فضلات ذائبة.','تزيل الكليتان جزءًا من الفضلات وتكوّنان البول.','تخزّن المثانة البول قبل طرحه.']]
];
const minerals=[
  ['الكالسيوم','يسهم في تكوين العظام والأسنان','الحليب وبعض الخضروات الورقية'],
  ['الحديد','يدخل في تكوين الهيموغلوبين الذي يحمل الأكسجين','اللحوم والبقول'],
  ['الفوسفور','يسهم مع الكالسيوم في تكوين العظام والأسنان','الحليب والسمك']
];
const adaptations=[
  ['الزعانف الأمامية','يدفع تحريكها الجسم خلال الماء.'],
  ['الزعانف الخلفية','تساهم في توجيه حركة السلحفاة في الماء.'],
  ['الدرع','يغطي أجزاء من الجسم ويوفر لها حماية.'],
  ['الرأس','تساعد العينان السلحفاة على رؤية ما حولها في الماء.']
];
const fossilStages=[
  ['سطح رسوبي','يضغط الجسم على رسوبيات رخوة وقد يُدفن تحت طبقة جديدة.'],
  ['تكوّن الطبعة','يترك الجسم أثرًا غائرًا، وقد يتحلل الجسم وتتصلب الرسوبيات المحيطة.'],
  ['عينة حفرية','قد تكشف التعرية الأثر الغائر في الصخر، فيدرسه الباحثون.']
];
const bodyAges=[
  ['الرضاعة','تزداد القدرة على الحركة تدريجيًا ويعتمد الرضيع كثيرًا على من يرعاه.'],
  ['الطفولة','تتطور المهارات الحركية واللغوية أثناء النمو والتعلّم.'],
  ['المراهقة','تحدث تغيرات البلوغ في أوقات مختلفة بين الأفراد.'],
  ['الرشد','يكتمل معظم نمو الجسم الطولي ويستمر تغير الجسم مع العمر.'],
  ['التقدّم في السن','قد تتغير قوة العضلات وسرعة الحركة تدريجيًا، ويختلف ذلك بين الأشخاص.']
];


const solids4=[['مكعّب','أوجهه الستة مربعات'],['أسطوانة','قاعدتان دائريتان متطابقتان'],
  ['مخروط','قاعدة دائرية ورأس واحد'],['كرة','سطح منحنٍ من كل جهة']];
const quadrilaterals4=[['مربّع','أربعة أضلاع متساوية وأربع زوايا قائمة'],['مستطيل','أربع زوايا قائمة ويتساوى كل ضلعين متقابلين'],
  ['متوازي أضلاع','كل ضلعين متقابلين في هذا الرسم متوازيان'],['شبه منحرف','في هذا الشكل زوج واحد من الأضلاع المتوازية']];
const tile4=[[1,1],[3,1],[1,3]];
const rulerPhases=['ارسم القاعدة','ارسم ضلعًا عموديًا','أغلق الشكل'];
const construction4=(width,height,phase)=>({kind:'construction4',width,height,phase});
const constructionText4=(r,n)=>`${n(r.width)} سم × ${n(r.height)} سم · ${rulerPhases[r.phase]}`;


const rounding10=value=>10*Math.round(value/10);
function placeProducts(whole,factor) {
  const parts=String(whole).split('').map((digit,i,all)=>Number(digit)*10**(all.length-i-1));
  return {kind:'products-by-place',whole,factor,parts,products:parts.map(v=>v*factor),total:whole*factor};
}
function divideByPlace(dividend,divisor) {
  let remainder=0;
  const steps=String(dividend).split('').map(digit=>{
    const partial=remainder*10+Number(digit),value=Math.floor(partial/divisor);
    remainder=partial%divisor;
    return {partial,digit:value,remainder};
  });
  return {kind:'division-display',dividend,divisor,steps,remainder,quotient:Math.floor(dividend/divisor)};
}
const divisionText=(r,n)=>`${n(r.dividend)} ÷ ${n(r.divisor)} · الناتج ${n(r.quotient)} والباقي ${n(r.remainder)}`;
function splitProduct(a,b) {
  const tens=b-b%10,ones=b%10;
  return {kind:'products-by-factor',whole:a,factor:b,parts:[tens,ones],products:[a*tens,a*ones],total:a*b};
}
const productTextByPlace=(r,n)=>`${n(r.whole)} × ${n(r.factor)} = ${n(r.total)}`;


const problemSteps=['أفهم المعطيات','أختار خطة','أحسب','أتحقّق'];
const setOfSize=amount=>series(amount).map(i=>i+1);
const geometryClues=[['زاوية قائمة وضلعان متساويان','المثلث القائم متساوي الساقين',1],
  ['ثلاث زوايا متساوية','المثلث المتساوي الأضلاع',0],
  ['زاوية قائمة والضلعان المحيطان بها غير متساويين','المثلث القائم المختلف الأضلاع',2]];


const shapeCycle=['أصفر','أزرق','أخضر','أحمر'];
const planList=Array.from({length:6},(_,i)=>i+1);
function shapeKey(points) {
  const minX=Math.min(...points.map(p=>p[0])),minY=Math.min(...points.map(p=>p[1]));
  return points.map(([x,y])=>[x-minX,y-minY]).sort(([a,b],[c,d])=>a-c||b-d).map(p=>p.join(',')).join(';');
}
function freeShapeKey(points) {
  return Array.from({length:8},(_,turn)=>{
    const mirrored=turn>=4;
    const rotated=points.map(([x,y])=>{
      const a=mirrored?-x:x;
      return [[a,y],[-y,a],[-a,-y],[y,-a]][turn%4];
    });
    return shapeKey(rotated);
  }).sort()[0];
}
function buildShapes() {
  const all=[[],[[[0,0]]]];
  for(let amount=2;amount<=5;amount++) {
    const shapes=new Map();
    for(const points of all[amount-1]) {
      for(const [x,y] of points) {
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const next=[x+dx,y+dy];
          if(points.some(([a,b])=>a===next[0]&&b===next[1])) continue;
          const key=freeShapeKey([...points,next]);
          if(!shapes.has(key)) shapes.set(key,key.split(';').map(p=>p.split(',').map(Number)));
        }
      }
    }
    all[amount]=[...shapes.values()];
  }
  return all;
}
const connectedShapes=buildShapes();
const destinationSamples=['أقصر من ١٥٠ سم','أطول من ١٥٠ سم','الأقرب إلى ١٠٠ سم'];

const balanceReading=(r,n)=>`عند س = ${n(r.trial)} · الطرف الأول ${n(r.left)} · الطرف الثاني ${n(r.right)} · ${r.left===r.right?'الطرفان متساويان':'الطرفان مختلفان'}`;

export const expansion={
  'compare-whole':{
    inputs:[['العشرات في العدد الأول',0,9,1,2],['العشرات في العدد الثاني',0,9,1,5]],
    run:(a,b)=>{
      const left=3500+10*a,right=3500+10*b;
      return {left,right,kind:'compare',compare:left===right?'=':left<right?'<':'>',changed:2};
    },
    text:(r,n)=>`${n(r.left)} ${r.compare} ${n(r.right)}`
  },
  'median-mode':{
    inputs:[['القياس الخامس',1,6,1,3]],
    run:value=>{
      const {values,sorted}=stat([2,3,4,4,value]);
      const counts=series(6).map(i=>values.filter(v=>v===i+1).length);
      const mode=counts.flatMap((count,i)=>count===Math.max(...counts)?[i+1]:[]);
      return {kind:'dots',counts,median:sorted[2],mode};
    },
    text:(r,n)=>`الوسيط ${n(r.median)} · المنوال ${r.mode.map(n).join(' و')}`
  },
  'dot-plot':{
    inputs:[['عدد الكتب للقارئ الخامس',0,6,1,0,['بدون تسجيل','١','٢','٣','٤','٥','٦']],['عدد الكتب للقارئ السادس',0,6,1,0,['بدون تسجيل','١','٢','٣','٤','٥','٦']]],
    run:(a,b)=>{
      const counts=series(6).map(i=>[1,2,2,4,a,b].filter(v=>v===i+1).length);
      return {kind:'dots',counts,atTwo:counts[1],a,b};
    },
    text:(r,n)=>`عدد التسجيلات ${n(4+Number(Boolean(r.a))+Number(Boolean(r.b)))} · تكرار العدد ٢ هو ${n(r.atTwo)}`
  },
  'division-remainder':{
    inputs:[['عدد القطع',5,32,1,17],['عدد المجموعات',2,5,1,4]],
    run:(pieces,divisor)=>{
      const quotient=Math.floor(pieces/divisor),remaining=pieces%divisor;
      return {kind:'groups',groups:[...Array(divisor).fill(quotient),remaining],pieces,divisor,quotient,remaining};
    },
    text:(r,n)=>`لكل مجموعة ${n(r.quotient)} · الباقي ${n(r.remaining)}`
  },
  'rectangle-perimeter':{
    inputs:[['الطول (وحدة)',1,8,1,5],['العرض (وحدة)',1,6,1,3]],
    run:(length,width)=>({kind:'border',length,width,perimeter:2*(length+width)}),
    text:(r,n)=>`الطول ${n(r.length)} · العرض ${n(r.width)} · المحيط ${n(r.perimeter)} وحدة طول`
  },
  'cube-measure':{
    inputs:[['الطول (وحدة)',1,5,1,3],['العرض (وحدة)',1,5,1,2],['عدد الطبقات',1,5,1,2]],
    run:(length,width,height)=>({kind:'prism',length,width,height,total:length*width*height}),
    text:(r,n)=>`في كل طبقة ${n(r.length*r.width)} · الحجم ${n(r.total)} وحدة مكعبة`
  },
  'equal-fractions':{
    inputs:[['عدد الأجزاء المظللة من ثلاثة',1,3,1,2],['عامل التقسيم',2,4,1,2]],
    run:(n,k)=>({kind:'fractions',parts:[fraction(n,3),fraction(n*k,3*k)],n,k}),
    text:(r,n)=>`${n(r.n)} من ٣ تساوي ${n(r.n*r.k)} من ${n(3*r.k)}`
  },
  'tenths-to-hundredths':{
    inputs:[['عدد الأعشار',0,10,1,3]],
    run:n=>({kind:'fractions',parts:[fraction(n,10),fraction(n*10,100)],n}),
    text:(r,n)=>`${n(r.n)} أعشار = ${n(r.n*10)} من مئة · العدد ${n(r.n/10)}`
  },
  'square-root':{
    inputs:[['طول ضلع المربع',1,11,1,8]],
    run:side=>({kind:'grids',...groups([side*side],side,side),side,area:side*side}),
    text:(r,n)=>`المساحة ${n(r.area)} · الجذر التربيعي الرئيس ${n(r.side)}`
  },
  'pythagoras':{
    inputs:[['الضلع الأفقي',1,12,1,6],['الضلع الرأسي',1,12,1,8]],
    run:(a,b)=>({kind:'triangle',a,b,c:Math.hypot(a,b)}),
    text:(r,n)=>`مجموع المربعين ${n(r.a*r.a+r.b*r.b)} · الوتر ${Number.isInteger(r.c)?'':'نحو '}${n(r.c)} وحدة`
  },
  'percentage-change':{
    inputs:[['القيمة الأصلية',20,100,10,80],['القيمة الجديدة',10,140,10,100]],
    run:(old,next)=>({...bars([old,next],140,['الأصل','الجديد']),old,next,percent:100*(next-old)/old}),
    text:(r,n)=>`الفرق ${n(Math.abs(r.next-r.old))} · التغير ${n(r.percent)}٪ (مقرب عند الحاجة)`
  },
  'circle-measures':{
    inputs:[['نصف القطر (سم)',1,10,1,4]],
    run:radius=>({kind:'circle',radius,area:Math.PI*radius**2,perimeter:2*Math.PI*radius}),
    text:(r,n)=>`القطر ${n(r.radius*2)} سم · المحيط نحو ${n(r.perimeter)} سم · المساحة نحو ${n(r.area)} سم²`
  },
  'sequence-step':{
    inputs:[['الحد الأول',1,8,1,3],['الفرق المشترك',1,5,1,4],['رقم الحد',2,6,1,5]],
    run:(start,step,index)=>{
      const values=series(index).map(i=>start+i*step);
      return {...bars(values,33,series(index).map(i=>i+1)),start,step,index,value:values.at(-1)};
    },
    text:(r,n)=>`الفرق ${n(r.step)} · الحد رقم ${n(r.index)} يساوي ${n(r.value)}`
  },
  'slope-rise-run':{
    inputs:[['التغير الأفقي',1,8,1,4],['التغير الرأسي',-8,8,1,6]],
    run:(dx,dy)=>({...graph([[0,0],[dx,dy]],8,8,'س','ص',[dx,dy],-8),dx,dy,slope:dy/dx}),
    text:(r,n)=>`التغير الرأسي ${n(r.dy)} ÷ الأفقي ${n(r.dx)} · الميل ${n(r.slope)} (مقرب عند الحاجة)`
  },
  'direct-variation':{
    inputs:[['ثابت التغير',1,5,1,3],['قيمة س',1,6,1,4]],
    run:(k,x)=>({...graph([[0,0],[6,6*k]],6,30,'س','ص',[x,k*x]),k,x,y:k*x}),
    text:(r,n)=>`س ${n(r.x)} · ص ${n(r.y)} · النسبة ص ÷ س = ${n(r.k)}`
  },
  'plant-light':{
    inputs:[['الضوء',0,1,1,1,['غائب','متاح']],['الماء',0,1,1,1,['غائب','متاح']],['ثاني أكسيد الكربون',0,1,1,1,['غائب','متاح']]],
    run:(light,water,carbon)=>({kind:'plant',light,water,carbon,possible:Boolean(light&&water&&carbon)}),
    text:r=>[r.light?'الضوء متاح':'الضوء غائب',r.water?'الماء متاح':'الماء غائب',r.carbon?'ثاني أكسيد الكربون متاح':'ثاني أكسيد الكربون غائب',r.possible?'عوامل النموذج متاحة':'ينقص عامل في النموذج'].join(' · ')
  },
  'food-chain':{
    inputs:[['موضع التتبّع',0,3,1,0,['العشب','الجرادة','الضفدع','طائر جارح']]],
    run:index=>({kind:'chain',index,names:['العشب','الجرادة','الضفدع','طائر جارح']}),
    text:r=>r.index===0?'العشب · منتج':`${r.names[r.index]} · مستهلك يحصل على طاقة من ${r.names[r.index-1]}`
  },
  'ph-scale':{
    inputs:[['الرقم الهيدروجيني (عينة افتراضية)',1,13,1,7]],
    run:ph=>({kind:'ph',ph,type:ph<7?'حمضي':ph===7?'متعادل':'قاعدي'}),
    text:(r,n)=>`pH ${n(r.ph)} · ${r.type} عند ٢٥ °س`
  },
  'pressure-area':{
    inputs:[['القوة العمودية (نيوتن)',5,40,5,20],['مساحة التلامس (سم²)',1,8,1,4]],
    run:(force,area)=>({kind:'pressure',force,area,pressure:force*10000/area}),
    text:(r,n)=>`${n(r.force)} نيوتن ÷ ${n(r.area)} سم² · الضغط نحو ${n(r.pressure)} باسكال`
  },
  'uniform-motion':{
    inputs:[['السرعة (م/ث)',1,5,1,2],['الزمن (ث)',1,6,1,4]],
    run:(speed,t)=>({...graph([[0,0],[6,6*speed]],6,30,'الزمن (ث)','المسافة (م)',[t,t*speed]),t,speed,distance:t*speed}),
    text:(r,n)=>`بعد ${n(r.t)} ث · المسافة ${n(r.distance)} م بسرعة ${n(r.speed)} م/ث`
  },
  'constant-acceleration':{
    inputs:[['التسارع (م/ث²)',0,5,1,2],['الزمن (ث)',1,6,1,4]],
    run:(a,t)=>({...graph([[0,0],[6,6*a]],6,30,'الزمن (ث)','السرعة (م/ث)',[t,t*a]),a,t,speed:a*t}),
    text:(r,n)=>`بعد ${n(r.t)} ث · السرعة ${n(r.speed)} م/ث · التسارع ${n(r.a)} م/ث²`
  },
  'place-millions':{
    inputs:[['الرقم',0,9,1,7],['المنزلة',4,6,1,6]],
    run:(digit,place)=>({kind:'place-strip',digit,place,value:digit*10**place}),
    text:(r,n)=>`قيمة ${n(r.digit)} في المنزلة المختارة · ${n(r.value)}`
  },
  'sort-wholes':{
    inputs:[['العدد أ',100,200,1,122],['العدد ب',100,200,1,185],['العدد ج',100,200,1,151]],
    run:(a,b,c)=>({kind:'number-line',min:100,max:200,count:5,markers:[a,b,c],sorted:[a,b,c].sort((x,y)=>x-y)}),
    text:(r,n)=>`من الأصغر إلى الأكبر · ${r.sorted.map(n).join('، ')}`
  },
  'round-wholes':{
    inputs:[['العدد',210,340,1,238],['منزلة التقريب',1,2,1,2,[null,'العشرات','المئات']]],
    run:(value,place)=>{
      const size=10**place,min=Math.floor(value/size)*size,max=min+size;
      return {kind:'number-line',min,max,count:2,markers:[value],rounded:Math.round(value/size)*size,value};
    },
    text:(r,n)=>`العدد ${n(r.value)} · بعد التقريب ${n(r.rounded)}`
  },
  'factor-arrays':{
    inputs:[['عدد القطع',12,36,1,24],['عدد الأعمدة',2,9,1,6]],
    run:(total,columns)=>({kind:'factor',total,columns,rows:Math.ceil(total/columns),remaining:total%columns}),
    text:(r,n)=>`العامل المقترح ${n(r.columns)} · الباقي ${n(r.remaining)} · ${r.remaining===0?'يقسم العدد':'لا يقسم العدد'}`
  },
  'powers-of-ten':{
    inputs:[['العدد',1,80,1,34],['عدد النقلات',1,3,1,2]],
    run:(coefficient,power)=>({kind:'power-ten',coefficient,power,value:coefficient*10**power}),
    text:(r,n)=>`${n(r.coefficient)} × ${n(10**r.power)} = ${n(r.value)}`
  },
  'fractions-of-whole':{
    inputs:[['عدد الأجزاء المظللة',0,4,1,3],['عدد الأجزاء الكلي',4,10,1,5]],
    run:(n,d)=>({kind:'fractions',parts:[fraction(n,d)],n,d}),
    text:(r,n)=>`المظلّل ${n(r.n)} من ${n(r.d)} أجزاء متساوية`
  },
  'fraction-numberline':{
    inputs:[['عدد الفواصل من الصفر',0,4,1,3],['عدد الفواصل في الوحدة',4,10,1,5]],
    run:(n,d)=>({kind:'number-line',min:0,max:1,count:d,markers:[n/d],n,d,fractionTicks:true}),
    text:(r,n)=>`النقطة عند ${n(r.n)} أجزاء من ${n(r.d)}`
  },
  'compare-fractions':{
    inputs:[['بسط الكسر الأول',1,5,1,3],['بسط الكسر الثاني',1,5,1,4]],
    run:(a,b)=>({kind:'fractions',parts:[fraction(a,5),fraction(b,5)],a,b}),
    text:(r,n)=>`${n(r.a)} من ٥ · ${r.a===r.b?'يساوي':r.a<r.b?'أصغر من':'أكبر من'} · ${n(r.b)} من ٥`
  },
  'add-like-fractions':{
    inputs:[['الأجزاء في الحد الأول',0,4,1,2],['الأجزاء في الحد الثاني',0,4,1,3]],
    run:(a,b)=>({kind:'part-operation',n:a+b,d:8,split:a,a,b,operator:'+'}),
    text:(r,n)=>`${n(r.a)} من ٨ + ${n(r.b)} من ٨ = ${n(r.n)} من ٨`
  },
  'subtract-like-fractions':{
    inputs:[['الأجزاء قبل الطرح',4,8,1,7],['الأجزاء المطروحة',0,4,1,4]],
    run:(a,b)=>({kind:'part-operation',n:a-b,d:8,split:a,a,b,operator:'−'}),
    text:(r,n)=>`${n(r.a)} من ٨ − ${n(r.b)} من ٨ = ${n(r.n)} من ٨`
  },
  'decimal-line':{
    inputs:[['أجزاء المئة',0,100,1,43]],
    run:n=>({kind:'number-line',min:0,max:1,count:10,markers:[n/100],n}),
    text:(r,n)=>`${n(r.n)} من ١٠٠ تساوي ${n(r.n/100)}`
  },
  'add-decimals':{
    inputs:[['أجزاء المئة الأولى',0,50,1,35],['أجزاء المئة المضافة',0,50,1,40]],
    run:(a,b)=>({kind:'part-operation',n:a+b,d:100,split:a,a,b,operator:'+'}),
    text:(r,n)=>`${n(r.a/100)} + ${n(r.b/100)} = ${n(r.n/100)}`
  },
  'subtract-decimals':{
    inputs:[['أجزاء المئة قبل الطرح',50,100,1,75],['أجزاء المئة المطروحة',0,50,1,40]],
    run:(a,b)=>({kind:'part-operation',n:a-b,d:100,split:a,a,b,operator:'−'}),
    text:(r,n)=>`${n(r.a/100)} − ${n(r.b/100)} = ${n(r.n/100)}`
  },
  'power-tiles':{
    inputs:[['الأساس',2,5,1,3],['الأس',1,5,1,4]],
    run:(base,power)=>({kind:'power-tiles',base,power,value:base**power}),
    text:(r,n)=>`الأساس ${n(r.base)} · الأس ${n(r.power)} · حاصل الضرب ${n(r.value)}`
  },
  'scientific-notation':{
    inputs:[['معامل بأجزاء من عشرة',10,99,1,32],['أس العشرة',-1,5,1,4]],
    run:(tenths,power)=>({kind:'power-ten',coefficient:tenths/10,power,value:tenths*10**(power-1)}),
    text:(r,n)=>`${n(r.coefficient)} × ١٠ أس ${n(r.power)} · يساوي ${n(r.value)}`
  },
  'linear-system':{
    inputs:[['مقطع المستقيم الصاعد',0,6,2,2],['مقطع المستقيم الهابط',6,12,2,8]],
    run:(a,b)=>{
      const x=(b-a)/2,y=x+a;
      return {...graph([[0,a],[6,a+6]],6,12,'س','ص',[x,y]),second:[[0,b],[6,b-6]],x,y};
    },
    text:(r,n)=>`نقطة التقاطع · س = ${n(r.x)} · ص = ${n(r.y)}`
  },
  'ecosystem-factors':{
    inputs:[['العنصر',0,3,1,0,['النباتات المائية','الماء','ضوء الشمس','الهواء']]],
    run:index=>({kind:'ecosystem',index,names:['النباتات المائية','الماء','ضوء الشمس','الهواء'],living:index===0}),
    text:r=>`${r.names[r.index]} · ${r.living?'مكوّن حي':'مكوّن غير حي'} في هذا الرصد`
  },
  'direction-of-heat':{
    inputs:[['درجة الجسم أ (°س)',15,65,5,40],['درجة الجسم ب (°س)',15,65,5,25]],
    run:(a,b)=>({kind:'heat',a,b,direction:a===b?'تعادل حراري':a>b?'من أ إلى ب':'من ب إلى أ'}),
    text:(r,n)=>`أ ${n(r.a)} °س · ب ${n(r.b)} °س · ${r.direction}`
  },
  'whole-add':{
    inputs:[['العدد الأول',210,490,1,248],['العدد المضاف',101,499,1,175]],
    run:(a,b)=>columnCalculation(a,b,'+'),text:operationText
  },
  'whole-subtract':{
    inputs:[['العدد الأول',200,599,1,352],['العدد المطروح',101,199,1,167]],
    run:(a,b)=>columnCalculation(a,b,'−'),text:operationText
  },
  'zero-borrow':{
    inputs:[['عدد المئات',1,9,1,5],['العدد المطروح',1,99,1,27]],
    run:(a,b)=>columnCalculation(a*100,b,'−'),text:operationText
  },
  'multiply-no-carry':{
    inputs:[['العشرات',1,3,1,2],['الآحاد',0,3,1,3],['عامل الضرب',2,3,1,3]],
    run:wholeProduct,text:productText
  },
  'multiply-carry':{
    inputs:[['العشرات',1,4,1,2],['الآحاد',5,9,1,7],['عامل الضرب',2,5,1,3]],
    run:wholeProduct,text:productText
  },
  'partial-products':{
    inputs:[['العامل الأول',10,49,1,23],['العامل الثاني',10,49,1,14]],
    run:(a,b)=>{
      const partsA=[a-a%10,a%10],partsB=[b-b%10,b%10];
      return {kind:'partial-product',a,b,partsA,partsB,partials:partsB.flatMap(v=>partsA.map(w=>w*v)),total:a*b};
    },
    text:(r,n)=>`${r.partials.map(n).join(' + ')} = ${n(r.total)}`
  },
  'classify-angle':{
    inputs:[['الزاوية (درجة)',20,160,5,90]],
    run:angle=>({kind:'angle',angle,type:angle<90?'حادّة':angle===90?'قائمة':'منفرجة'}),
    text:(r,n)=>`${n(r.angle)}° · زاوية ${r.type}`
  },
  'classify-triangle':{
    inputs:[['الضلع الأول',4,7,1,5],['الضلع الثاني',4,7,1,5],['الضلع الثالث',4,7,1,6]],
    run:(a,b,c)=>({kind:'sides',a,b,c,type:a===b&&b===c?'متساوي الأضلاع':a===b||b===c||a===c?'متساوي الساقين':'مختلف الأضلاع'}),
    text:(r,n)=>`${[r.a,r.b,r.c].map(n).join('، ')} · مثلث ${r.type}`
  },
  'length-scale':{
    inputs:[['الطول (سم)',1,12,1,4]],
    run:cm=>measures('ruler','سم',cm,10*cm),
    text:(r,n)=>`${n(r.value)} سم = ${n(r.toUnit)} مم`
  },
  'capacity-scale':{
    inputs:[['المقدار (أرباع لتر)',1,8,1,3]],
    run:quarters=>measures('cylinder','ل',quarters/4,quarters*250),
    text:(r,n)=>`${n(r.value)} لتر = ${n(r.toUnit)} مل`
  },
  'mass-scale':{
    inputs:[['الكتلة (أنصاف كيلوجرام)',1,8,1,3]],
    run:halves=>measures('scale','كجم',halves/2,halves*500),
    text:(r,n)=>`${n(r.value)} كجم = ${n(r.toUnit)} جرام`
  },
  'elapsed-time':{
    inputs:[['المدة (دقيقة)',0,100,5,45]],
    run:duration=>({kind:'clocks',start:500,end:500+duration,duration}),
    text:(r,n)=>`بعد ${n(r.duration)} دقيقة · الساعة ${n(Math.floor(r.end/60))}:${String(r.end%60).padStart(2,'0').replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)])}`
  },
  'histogram-bins':{
    inputs:[['قيمة القراءة العاشرة',10,29,1,15]],
    run:value=>{
      const counts=[0,0,0,0];
      for(const read of [11,12,13,15,16,17,18,22,24,value]) counts[Math.floor((read-10)/5)]++;
      return {kind:'histogram',counts,value,bin:10+5*Math.floor((value-10)/5)};
    },
    text:(r,n)=>`القراءة ${n(r.value)} في الفئة ${n(r.bin)} إلى أقل من ${n(r.bin+5)} · التكرارات ${r.counts.map(n).join('، ')}`
  },
  'center-range':{
    inputs:[['القراءة الخامسة',1,20,1,6]],
    run:value=>{
      const {sorted}=stat([2,3,4,5,value]);
      return {...bars(sorted,20,['١','٢','٣','٤','٥']),median:sorted[2],mean:(14+value)/5,range:sorted[4]-sorted[0]};
    },
    text:(r,n)=>`الوسط ${n(r.mean)} · الوسيط ${n(r.median)} · المدى ${n(r.range)}`
  },
  'dice-frequency':{
    inputs:[['عدد الرميات',6,72,1,18],['سلسلة المحاولات',1,9,1,1]],
    run:(throws,seed)=>{
      const counts=[0,0,0,0,0,0],ceiling=4294967292;
      let state=seed;
      for(let i=0;i<throws;i++) {
        do { state=(Math.imul(1664525,state)+1013904223)>>>0; } while(state>=ceiling);
        counts[Math.floor(state/(ceiling/6))]++;
      }
      return {...bars(counts,throws,[1,2,3,4,5,6]),throws,sixes:counts[5],fraction:counts[5]/throws};
    },
    text:(r,n)=>`ظهر الوجه ٦ عدد ${n(r.sixes)} من ${n(r.throws)} رمية · النظري ١ من ٦`
  },
  'blood-flow':{
    inputs:[['المحطة',0,5,1,0,bloodStations]],
    run:index=>({kind:'blood',index,names:bloodStations,reading:bloodNotes[index]}),
    text:r=>`${r.names[r.index]} · ${r.reading}`
  },
  'rational-order':{
    inputs:[['بسط الكسر من أرباع',-4,4,1,-2],['بسط الكسر من أثمان',-8,8,1,-3]],
    run:(a,b)=>({kind:'rational-order',a,b,left:a/4,right:b/8,compare:2*a===b?'=':2*a<b?'<':'>'}),
    text:(r,n)=>`${n(r.left)} ${r.compare} ${n(r.right)}`
  },
  'unit-rate':{
    inputs:[['المسافة (كم)',40,180,20,120],['الزمن (ساعات)',1,5,1,3]],
    run:(distance,hours)=>({kind:'ratio-table',head:['الساعات','المسافة (كم)'],rows:[[hours,distance],[1,distance/hours]],distance,hours}),
    text:(r,n)=>`${n(r.distance)} كم في ${n(r.hours)} ساعة · نحو ${n(r.rows[1][1])} كم/ساعة`
  },
  'cross-products':{
    inputs:[['البسط الأول',1,10,1,3],['معامل التكبير',2,5,1,2]],
    run:(numerator,k)=>({kind:'ratio-table',head:['البسط','المقام'],rows:[[numerator,4],[numerator*k,4*k]],product:numerator*4*k}),
    text:(r,n)=>`${n(r.rows[0][0])} من ${n(4)} = ${n(r.rows[1][0])} من ${n(r.rows[1][1])} · حاصل الضرب التبادلي ${n(r.product)}`
  },
  'drawing-scale':{
    inputs:[['طول الخط على الخريطة (سم)',1,8,1,4],['الكيلومترات لكل سنتيمتر',1,8,1,5]],
    run:(cm,km)=>({kind:'drawing-scale',cm,km,distance:cm*km}),
    text:(r,n)=>`${n(r.cm)} سم على الخريطة · ${n(r.distance)} كم في الواقع`
  },
  'like-terms':{
    inputs:[['معامل س الأول',1,6,1,2],['معامل س الثاني',1,6,1,3],['الثابت',0,6,1,4]],
    run:(a,b,c)=>({kind:'like-terms',a,b,c,total:a+b}),
    text:(r,n)=>`${n(r.a)}س + ${n(r.b)}س + ${n(r.c)} = ${n(r.total)}س + ${n(r.c)}`
  },
  'two-step-balance':{
    inputs:[['معامل س',2,5,1,3],['الثابت في الطرف الأول',1,9,1,4],['مثال من المجموعة',1,9,1,4],['قيمة س التي أجرّبها',0,10,1,2]],
    run:(a,b,x,trial)=>({kind:'algebra',a,b,c:0,d:a*x+b,x,trial,left:a*trial+b,right:a*x+b}),
    text:(r,n)=>balanceReading(r,n)
  },
  'both-sides':{
    inputs:[['الفرق بين المعاملين',1,5,1,3],['معامل س في الطرف الثاني',1,4,1,2],['مثال من المجموعة',1,8,1,4],['قيمة س التي أجرّبها',0,10,1,2]],
    run:(gap,c,x,trial)=>({kind:'algebra',a:gap+c,b:3,c,d:gap*x+3,x,trial,left:(gap+c)*trial+3,right:c*trial+gap*x+3}),
    text:(r,n)=>balanceReading(r,n)
  },
  'pie-sectors':{
    inputs:[['عدد تفضيلات الفئة الأولى',1,19,1,5]],
    run:count=>({kind:'pie',count,rest:20-count,degrees:count*18,percent:count*5}),
    text:(r,n)=>`الفئة الأولى ${n(r.count)} من ٢٠ · ${n(r.percent)}٪ · ${n(r.degrees)}°`
  },
  'box-plot':{
    inputs:[['القراءة التاسعة',9,20,1,11]],
    run:last=>({kind:'box-plot',data:[1,2,3,4,5,6,7,8,last],summary:[1,2.5,5,7.5,last]}),
    text:(r,n)=>`الصغرى، الربيع الأدنى، الوسيط، الربيع الأعلى، العظمى · ${r.summary.map(n).join('، ')}`
  },
  'stem-leaves':{
    inputs:[['القراءة السادسة',10,39,1,27]],
    run:value=>{
      const {sorted}=stat([12,17,24,24,31,value]);
      const rows=series(3).map(i=>sorted.filter(v=>Math.floor(v/10)===i+1).map(v=>v%10));
      return {kind:'stem',rows,value};
    },
    text:(r,n)=>`أُدرجت قراءة ${n(r.value)}. الساق ${n(Math.floor(r.value/10))} والورقة ${n(r.value%10)}`
  },
  'count-outcomes':{
    inputs:[['عدد أصناف الطعام',1,4,1,3],['عدد المشروبات',1,4,1,2]],
    run:(food,drinks)=>({kind:'outcomes',food,drinks,count:food*drinks}),
    text:(r,n)=>`${n(r.food)} أصناف × ${n(r.drinks)} مشروبات = ${n(r.count)} أزواج ممكنة`
  },
  'earth-rotation':{
    inputs:[['الساعة الشمسية في النموذج',0,23,1,12]],
    run:hour=>{
      const part=hour===6?'شروق تقريبي':hour===18?'غروب تقريبي':hour>6&&hour<18?'نهار':'ليل';
      return {kind:'earth-rotation',hour,part};
    },
    text:(r,n)=>`الساعة ${n(r.hour)} · ${r.part} في الموقع المحدد`
  },
  'surface-friction':{
    inputs:[['خشونة السطح (افتراضية)',0,2,1,0,['أقل خشونة','متوسطة','أكثر خشونة']],['السرعة الابتدائية (م/ث)',2,8,2,4]],
    run:(surface,speed)=>{
      const deceleration=[1,2,4][surface];
      return {kind:'surface-friction',surface,speed,meters:speed*speed/(2*deceleration)};
    },
    text:(r,n)=>`سرعة البداية ${n(r.speed)} م/ث · مسافة الانزلاق ${n(r.meters)} م`
  },
  'heat-contact':{
    inputs:[['اللقطة الزمنية',0,4,1,1]],
    run:step=>{
      const difference=20*0.5**step;
      return {kind:'heat-contact',step,hot:40+difference,cool:40-difference};
    },
    text:(r,n)=>`لقطة ${n(r.step)} · أ ${n(r.hot)} °س · ب ${n(r.cool)} °س`
  },
  'lens-focus':{
    inputs:[['البعد البؤري للعدسة (سم)',2,10,1,6],['موضع الشاشة من العدسة (سم)',1,11,1,3]],
    run:(focal,screen)=>({kind:'lens-focus',focal,screen,gap:3*Math.abs(1-screen/focal)}),
    text:(r,n)=>`الشاشة على بُعد ${n(r.screen)} سم · ${r.gap===0?'تلتقي الأشعة على الشاشة':`تباعد الأشعة ${n(r.gap)} سم · ${r.screen<r.focal?'قبل نقطة الالتقاء':'بعد نقطة الالتقاء'}`}`
  },
  'lung-volume':{
    inputs:[['طور التنفّس الهادئ',0,1,1,0,['شهيق','زفير']]],
    run:phase=>({kind:'lung-volume',phase,expands:phase===0}),
    text:r=>r.expands?'شهيق · الحجاب الحاجز يهبط · يتسع تجويف الصدر ويدخل الهواء':'زفير هادئ · الحجاب الحاجز يرتخي ويرتفع · يضيق التجويف ويخرج الهواء'
  },
  'limb-lever':{
    inputs:[['حركة الساعد',0,1,1,0,['ثَنْي الساعد','بَسْط الساعد']]],
    run:phase=>({kind:'arm-motion',angle:phase===0?75:150,phase,highlight:true}),
    text:r=>r.phase===0?'ثني الساعد · تسحب العضلة ذات الرأسين الساعد إلى أعلى في هذه الحركة':'بسط الساعد · تسحب العضلة ثلاثية الرؤوس لتزيد زاوية المرفق'
  },
  'joint-motion':{
    inputs:[['الزاوية بين العضد والساعد (درجة)',35,155,5,115]],
    run:angle=>({kind:'arm-motion',angle,highlight:false}),
    text:(r,n)=>`زاوية المرفق في المقطع الجانبي ${n(r.angle)}°`
  },
  'bar-reading':{
    inputs:[['رصد الفئة ب',0,10,1,7]],
    run:value=>({...bars([4,value,6],10,['أ','ب','ج']),value}),
    text:(r,n)=>`الفئة ب: ${n(r.value)} قراءات على تدريج من صفر إلى عشرة`
  },
  'double-bars':{
    inputs:[['قراءة الصف الأول في اليوم الثاني',2,10,1,8],['قراءة الصف الثاني في اليوم الثاني',2,10,1,5]],
    run:(first,second)=>({kind:'paired-bars',first:[3,first,7],second:[5,second,6],difference:Math.abs(first-second)}),
    text:(r,n)=>`اليوم الثاني: الأول ${n(r.first[1])} · الثاني ${n(r.second[1])} · الفرق ${n(r.difference)}`
  },
  'line-readings':{
    inputs:[['قراءة اليوم الرابع',3,10,1,8]],
    run:value=>({...graph([[1,3],[2,5],[3,4],[4,value]],4,10,'اليوم','عدد القراءات'),change:value-4}),
    text:(r,n)=>`اليوم الرابع ${n(r.cursor[1])} · التغير منذ اليوم الثالث ${n(r.change)}`
  },
  'addition-function':{
    inputs:[['العدد الداخل',4,12,1,7],['مقدار القاعدة',1,4,1,3],['عملية القاعدة',0,1,1,0,['جمع','طرح']]],
    run:(input,step,subtract)=>{
      const output=n=>subtract?n-step:n+step;
      return {kind:'ratio-table',head:['المدخلة','المخرجة'],rows:[[input,output(input)],[input+1,output(input+1)]],input,result:output(input),step,subtract};
    },
    text:(r,n)=>`${n(r.input)} ${r.subtract?'−':'+'} ${n(r.step)} = ${n(r.result)}`
  },
  'product-function':{
    inputs:[['عدد المجموعات',2,9,1,5],['عامل القاعدة',2,5,1,4],['عملية القاعدة',0,1,1,0,['ضرب','قسمة']]],
    run:(groups,factor,division)=>{
      const rows=[groups,groups+1].map(g=>division?[g*factor,g]:[g,g*factor]);
      return {kind:'ratio-table',head:['المدخلة','المخرجة'],rows,factor,division};
    },
    text:(r,n)=>`${n(r.rows[0][0])} ${r.division?'÷':'×'} ${n(r.factor)} = ${n(r.rows[0][1])}`
  },
  'whole-equation':{
    inputs:[['المجموع',8,18,1,11],['العدد المعلوم',1,7,1,4]],
    run:(total,known)=>({kind:'equation-blocks',total,known,unknown:total-known}),
    text:(r,n)=>`س + ${n(r.known)} = ${n(r.total)} · س = ${n(r.unknown)}`
  },
  'coordinate-point':{
    inputs:[['الإحداثي الأفقي',0,8,1,4],['الإحداثي الرأسي',0,8,1,3]],
    run:(column,row)=>({kind:'coordinate-point',column,row}),
    text:(r,n)=>`الإحداثي الأفقي ${n(r.column)} · الرأسي ${n(r.row)}`
  },
  'vertical-line':{
    inputs:[['موقع النقطة الأفقي',1,8,1,5],['خطوة الإنشاء',0,2,1,2,['حدّد النقطة','ضع الزاوية القائمة','مدّ المستقيم']]],
    run:(position,phase)=>({kind:'line-construction',position,phase,parallel:false}),
    text:(r,n)=>`الموقع ${n(r.position)} · ${['نقطة','زاوية قائمة ٩٠°','مستقيم عمودي بزاوية ٩٠°'][r.phase]}`
  },
  'parallel-line':{
    inputs:[['عدد الوحدات بين المستقيمين',1,5,1,3],['خطوة الإنشاء',0,2,1,2,['حدّد النقطة','حرّك دليل الرسم','مدّ المستقيم']]],
    run:(position,phase)=>({kind:'line-construction',position,phase,parallel:true}),
    text:(r,n)=>`الفاصل ${n(r.position)} وحدات · ${['نقطة','دليل رأسي للحركة','مستقيمان متوازيان'][r.phase]}`
  },
  'mixed-number':{
    inputs:[['عدد الوحدات الكاملة',1,3,1,2],['الأجزاء الملوّنة من الوحدة الأخيرة',1,3,1,1]],
    run:(whole,parts)=>({kind:'mixed-number',whole,parts,numerator:whole*4+parts}),
    text:(r,n)=>`${n(r.whole)} كاملة و ${n(r.parts)} من ٤ = ${n(r.numerator)} من ٤`
  },
  'decimal-order':{
    inputs:[['الأجزاء من مئة في القيمة الأولى',40,70,1,50],['الأجزاء من مئة في القيمة الثانية',40,70,1,57]],
    run:(a,b)=>({kind:'decimal-measure',markers:[a,b],left:2+a/100,right:2+b/100,compare:a===b?'=':a<b?'<':'>'}),
    text:(r,n)=>`${n(r.left)} ${r.compare} ${n(r.right)}`
  },
  'decimal-rounding':{
    inputs:[['الأجزاء من مئة بعد الجزء الصحيح ٢',40,60,1,56]],
    run:parts=>{
      const target=Math.floor((parts+5)/10)*10;
      return {kind:'decimal-measure',markers:[parts,target],value:2+parts/100,result:2+target/100};
    },
    text:(r,n)=>`${n(r.value)} ≈ ${n(r.result)} إلى أقرب عُشر`
  },
  'animal-groups':{
    inputs:[['العينة الحيوانية',0,1,1,0,['السلحفاة الخضراء','نجم البحر']]],
    run:index=>({kind:'animal-groups',index,vertebrate:index===0}),
    text:r=>r.vertebrate?'السلحفاة الخضراء · درع وزعانف':'نجم البحر · أذرع حول مركز الجسم'
  },
  'matter-properties':{
    inputs:[['حجم كل عينة (سم³)',10,50,10,20],['عينة الميزان',0,1,1,0,['العينة أ','العينة ب']]],
    run:(volume,sample)=>({kind:'matter-properties',volume,sample,mass:volume*(sample===0?0.5:2)}),
    text:(r,n)=>`الحجم ${n(r.volume)} سم³ · كتلة العينة ${r.sample===0?'أ':'ب'} ${n(r.mass)} جرامًا`
  },
  'work-energy':{
    inputs:[['قوة السحب (نيوتن)',2,12,2,6],['المسافة (م)',0,6,1,3]],
    run:(force,distance)=>({kind:'work-energy',force,distance,work:force*distance}),
    text:(r,n)=>`${n(r.force)} نيوتن × ${n(r.distance)} م · الشغل ${n(r.work)} جول`
  },
  'lunar-phases':{
    inputs:[['موضع القمر بحسب الطور',0,7,1,2,moonPhases]],
    run:phase=>({kind:'lunar-phases',phase,percent:Math.round((1-Math.cos(phase*Math.PI/4))*50),label:moonPhases[phase]}),
    text:(r,n)=>`${r.label} · الجزء المضيء المرئي نحو ${n(r.percent)}٪`
  },
  'light-years':{
    inputs:[['بُعد نجم افتراضي (سنة ضوئية)',1,12,1,4]],
    run:years=>({kind:'light-years',years}),
    text:(r,n)=>`بعد ${n(r.years)} سنة ضوئية · يصل الضوء بعد ${n(r.years)} سنوات في النموذج`
  },
  'sound-pitch':{
    inputs:[['تردد النغمة (هرتز)',200,800,100,400]],
    run:frequency=>({kind:'sound-pitch',frequency,cycles:frequency/100}),
    text:(r,n)=>`${n(r.frequency)} هرتز · ${n(r.cycles)} دورات خلال ١٠ ملّي ثانية`
  },
  'air-altitude':{
    inputs:[['الارتفاع (أمتار)',0,3000,250,1000]],
    run:altitude=>({kind:'air-altitude',altitude,pressure:101.29*((288.14-0.00649*altitude)/288.08)**5.256}),
    text:(r,n)=>`الارتفاع ${n(r.altitude)} م · الضغط التقريبي ${n(Math.round(r.pressure*10)/10)} كيلوباسكال`
  },
  'kite-diagonals':{
    inputs:[['القطر الأفقي (سم)',3,10,1,6],['القطر الرأسي (سم)',3,9,1,8],['الشكل',0,1,1,1,['معيّن','طائرة ورقية']]],
    run:(width,height,shape)=>({kind:'kite-diagonals',width,height,shape,area:width*height/2}),
    text:(r,n)=>`القطران ${n(r.width)} و${n(r.height)} سم · المساحة ${n(r.area)} سم²`
  },
  'composite-area':{
    inputs:[['عرض المستطيل الكبير (سم)',5,12,1,8],['ارتفاع المستطيل الكبير (سم)',4,9,1,6],['عرض الجزء المقتطع (سم)',1,4,1,3]],
    run:(width,height,cut)=>({kind:'composite-area',width,height,cut,area:width*height-2*cut}),
    text:(r,n)=>`${n(r.width*r.height)} − ${n(r.cut*2)} = ${n(r.area)} سم²`
  },
  'solid-parts':{
    inputs:[['المجسّم',0,2,1,0,['مكعّب','منشور ثلاثي','هرم رباعي']]],
    run:index=>{
      const [faces,edges,vertices]=[[6,12,8],[5,9,6],[5,8,5]][index];
      return {kind:'solid-parts',index,faces,edges,vertices};
    },
    text:(r,n)=>`الأوجه ${n(r.faces)} · الأحرف ${n(r.edges)} · الرؤوس ${n(r.vertices)}`
  },
  'pyramid-cone':{
    inputs:[['قياس القاعدة (سم)',2,6,1,4],['الارتفاع (سم)',3,12,3,6],['المجسّم',0,1,1,0,['هرم رباعي','مخروط']]],
    run:(length,height,shape)=>{
      const base=length*length*(shape?Math.PI:1);
      return {kind:'pyramid-cone',shape,length,height,base,volume:base*height/3};
    },
    text:(r,n)=>`مساحة القاعدة ${n(r.base)} سم² · الحجم ${n(r.volume)} سم³`
  },
  'surface-net':{
    inputs:[['طول القاعدة أو نصف قطرها (سم)',2,5,1,4],['الارتفاع (سم)',2,6,1,3],['المجسّم',0,1,1,0,['منشور مستطيل عرضه ٢ سم','أسطوانة مغلقة']]],
    run:(base,height,shape)=>{
      const perimeter=shape?2*Math.PI*base:2*(base+2);
      const cap=shape?Math.PI*base**2:base*2;
      return {kind:'surface-net',shape,base,height,perimeter,cap,area:2*cap+perimeter*height};
    },
    text:(r,n)=>`القاعدتان ${n(2*r.cap)} سم² · الجانبية ${n(r.perimeter*r.height)} سم² · الكلية ${n(r.area)} سم²`
  },
  'pyramid-surface':{
    inputs:[['ضلع القاعدة المربعة (سم)',2,6,1,4],['الارتفاع المائل (سم)',4,7,1,5]],
    run:(base,slant)=>({kind:'pyramid-surface',base,slant,triangle:base*slant/2,area:base*base+2*base*slant}),
    text:(r,n)=>`وجه جانبي ${n(r.triangle)} سم² · سطح الهرم ${n(r.area)} سم²`
  },
  'measure-sphere':{
    inputs:[['نصف القطر (سم)',1,7,1,3]],
    run:radius=>({kind:'measure-sphere',radius,area:4*Math.PI*radius**2,volume:4*Math.PI*radius**3/3}),
    text:(r,n)=>`نصف القطر ${n(r.radius)} سم · السطح نحو ${n(r.area)} سم² · الحجم نحو ${n(r.volume)} سم³`
  },
  'partial-sums-properties':{
    inputs:[['العدد الأول',2,20,1,8],['العدد الثاني',2,20,1,5],['العدد الثالث',2,20,1,12],
      ['تجميع الحدين',0,2,1,1,['الأول والثاني','الأول والثالث','الثاني والثالث']]],
    run:(a,b,c,group)=>{
      const indexes=[[0,1,2],[0,2,1],[1,2,0]][group], all=[a,b,c];
      const [left,right,other]=indexes.map(i=>all[i]);
      return {kind:'partial-sums-properties',all,left,right,other,first:left+right,total:a+b+c};
    },
    text:(r,n)=>`(${n(r.left)} + ${n(r.right)}) + ${n(r.other)} = ${n(r.total)} · مجموع المجموعة ${n(r.first)}`
  },
  'estimate-sums':{
    inputs:[['العدد الأول',51,99,1,67],['العدد الثاني',15,45,1,25],['العملية',0,1,1,0,['جمع','طرح']]],
    run:(a,b,subtract)=>{
      const round=x=>Math.round(x/10)*10;
      const combine=(first,second)=>subtract?first-second:first+second;
      return {kind:'estimate-sums',a,b,rounded:[round(a),round(b)],exact:combine(a,b),approx:combine(round(a),round(b)),subtract};
    },
    text:(r,n)=>`التقدير ${n(r.approx)} · الناتج الدقيق ${n(r.exact)}`
  },
  'frequency-table':{
    inputs:[['اختيار المشارك الثامن',0,2,1,0,['القراءة','الرسم','السباحة']]],
    run:value=>{
      const names=['القراءة','الرسم','السباحة'],votes=[0,1,0,1,2,2,2,value];
      const counts=names.map((_,i)=>votes.filter(v=>v===i).length);
      return {kind:'frequency-table',names,votes,counts};
    },
    text:(r,n)=>r.names.map((name,i)=>`${name} ${n(r.counts[i])}`).join(' · ')
  },
  'outcome-table-grade4':{
    inputs:[['عدد خانات القرص',2,5,1,3]],
    run:spaces=>({kind:'coin-outcomes',spaces,count:2*spaces}),
    text:(r,n)=>`${n(r.spaces)} خانات ولكل خانة وجهان محتملان للعملة · ${n(r.count)} أزواج`
  },
  'probability-bag':{
    inputs:[['عدد الكرات الحمراء',0,8,1,5]],
    run:red=>({kind:'probability-bag',red,blue:8-red,classification:['مستحيل','أقل احتمالًا','متساوي الاحتمال','أكثر احتمالًا','مؤكّد'][red===0?0:red<4?1:red===4?2:red<8?3:4]}),
    text:(r,n)=>`أحمر ${n(r.red)} من ٨ · سحب الأحمر ${r.classification}`
  },
  'divide-tens':{
    inputs:[['ناتج الجزء الصحيح',1,9,1,6],['المقسوم عليه',2,5,1,4],['عدد أصفار المضاعف',1,3,1,2]],
    run:(part,divisor,zeros)=>({kind:'divide-tens',base:part*divisor,divisor,zeros,part,whole:part*divisor*10**zeros,quotient:part*10**zeros}),
    text:(r,n)=>`${n(r.whole)} ÷ ${n(r.divisor)} = ${n(r.quotient)}`
  },
  'division-estimate':{
    inputs:[['المقسوم',100,480,1,238],['المقسوم عليه',3,8,1,6]],
    run:(amount,divisor)=>{
      const estimate=10*Math.round(amount/(10*divisor));
      return {kind:'division-estimate',amount,divisor,estimate,compatible:estimate*divisor};
    },
    text:(r,n)=>`${n(r.amount)} قريب من ${n(r.compatible)} · التقدير ${n(r.estimate)}`
  },
  'division-zero':{
    inputs:[['رقم المئات في الناتج',1,2,1,1],['رقم الآحاد في الناتج',1,9,1,4],['المقسوم عليه',2,4,1,3]],
    run:(hundreds,ones,divisor)=>{
      const dividend=(100*hundreds+ones)*divisor;
      let remainder=0;
      const steps=String(dividend).split('').map(digit=>{
        const partial=10*remainder+Number(digit), digitResult=Math.floor(partial/divisor);
        remainder=partial%divisor;
        return {partial,digit:digitResult,remainder};
      });
      return {kind:'division-zero',dividend,divisor,quotient:100*hundreds+ones,steps};
    },
    text:(r,n)=>`${n(r.dividend)} ÷ ${n(r.divisor)} = ${n(r.quotient)} · خانة العشرات تحتاج إلى صفر`
  },
  'coordinate-distance':{
    inputs:[['الإزاحة الأفقية (وحدات)',1,7,1,3],['الإزاحة الرأسية (وحدات)',1,7,1,4]],
    run:(dx,dy)=>({kind:'coordinate-distance',dx,dy,distance:Math.hypot(dx,dy)}),
    text:(r,n)=>`أفقيًا ${n(r.dx)} · رأسيًا ${n(r.dy)} · المسافة ${n(r.distance)} وحدة تقريبًا`
  },
  'polygon-similarity':{
    inputs:[['عامل التشابه (أنصاف)',1,6,1,4],['الضلع الأول للمثلث (سم)',2,6,1,3]],
    run:(half,a)=>{
      const factor=half/2,original=[a,4,Math.hypot(a,4)],scaled=original.map(x=>x*factor);
      return {kind:'polygon-similarity',factor,original,scaled};
    },
    text:(r,n)=>`عامل التشابه ${n(r.factor)} · الضلعان المتناظران ${n(r.original[0])} و${n(r.scaled[0])} سم`
  },
  'dilation-grid':{
    inputs:[['عامل التمدد (أنصاف)',1,6,1,3]],
    run:half=>{
      const factor=half/2,original=[[1,1],[3,1],[1,2]];
      return {kind:'transform-grid',original,image:original.map(([x,y])=>[x*factor,y*factor]),factor};
    },
    text:(r,n)=>`عامل التمدد ${n(r.factor)} · صورة الرأس الأول (${r.image[0].map(n).join('، ')})`
  },
  'line-angles':{
    inputs:[['زاوية عند التقاطع (درجة)',25,155,5,50]],
    run:angle=>({kind:'line-angles',angle,opposite:angle,supplement:180-angle}),
    text:(r,n)=>`الزاوية ${n(r.angle)}° · المقابلة ${n(r.opposite)}° · المجاورة على مستقيم ${n(r.supplement)}°`
  },
  'polygon-interior':{
    inputs:[['عدد الأضلاع',3,10,1,5]],
    run:sides=>({kind:'polygon-interior',sides,triangles:sides-2,total:180*(sides-2)}),
    text:(r,n)=>`عدد الأضلاع ${n(r.sides)} · المثلثات ${n(r.triangles)} · مجموع الزوايا ${n(r.total)}°`
  },
  'mirror-coordinates':{
    inputs:[['محور الانعكاس',0,1,1,0,['المحور الرأسي','المحور الأفقي']],['إزاحة الشكل يمينًا',0,4,1,1]],
    run:(axis,offset)=>{
      const original=[[1+offset,1],[3+offset,1],[1+offset,3]];
      return {kind:'transform-grid',original,image:original.map(([x,y])=>axis?[x,-y]:[-x,y]),axis};
    },
    text:(r,n)=>`حول المحور ${r.axis?'الأفقي':'الرأسي'} · صورة الرأس الأول (${r.image[0].map(n).join('، ')})`
  },
  'translate-grid':{
    inputs:[['الإزاحة الأفقية',-4,5,1,3],['الإزاحة الرأسية',-4,5,1,2]],
    run:(dx,dy)=>{
      const original=[[1,1],[4,1],[1,3]];
      return {kind:'transform-grid',original,image:original.map(([x,y])=>[x+dx,y+dy]),dx,dy};
    },
    text:(r,n)=>`إزاحة أفقية ${n(r.dx)} · إزاحة رأسية ${n(r.dy)} · الرأس الأول (${r.image[0].map(n).join('، ')})`
  },
  'figure-symmetry':{
    inputs:[['الشكل',0,2,1,0,['مستطيل غير مربع','مربع','مثلث متساوي الأضلاع']],
      ['اتجاه المحور',0,7,1,0,['٠°','٣٠°','٤٥°','٦٠°','٩٠°','١٢٠°','١٣٥°','١٥٠°']]],
    run:(shape,index)=>{
      const angle=[0,30,45,60,90,120,135,150][index];
      const axes=[[0,90],[0,45,90,135],[30,90,150]][shape];
      return {kind:'figure-symmetry',shape,angle,isAxis:axes.includes(angle)};
    },
    text:(r,n)=>`${['مستطيل غير مربع','مربع','مثلث متساوي الأضلاع'][r.shape]} · الخط بزاوية ${n(r.angle)}° ${r.isAxis?'محور تماثل':'خارج محاور تماثل الشكل'}`
  },
  'represent-rational':{
    inputs:[['البسط',-10,10,1,3],['المقام',0,4,1,3,['٢','٤','٥','٨','١٠']]],
    run:(a,i)=>{
      const b=[2,4,5,8,10][i];
      return {kind:'rational-equivalence',source:[a,b],decimal:a/b};
    },
    text:(r,n)=>`${fractionText(r.source,n)} = ${n(r.decimal)} · عدد نسبي`
  },
  'multiply-rational':{
    inputs:[['بسط الكسر الأول',-5,5,1,-3],['بسط الكسر الثاني',-5,5,1,2]],
    run:(a,b)=>({kind:'rational-operation',left:[a,4],right:[b,3],symbol:'×',parts:[a*b,12],result:reduced(a*b,12)}),
    text:(r,n)=>`${fractionText(r.left,n)} × ${fractionText(r.right,n)} = ${fractionText(r.result,n)}`
  },
  'divide-rational':{
    inputs:[['بسط الكسر المقسوم',-5,5,1,3],['المقسوم عليه',0,5,1,4,['−٤/٥','−٣/٥','−٢/٥','١/٥','٢/٥','٣/٥']]],
    run:(a,i)=>{
      const b=[-4,-3,-2,1,2,3][i], reciprocal=[5*Math.sign(b),Math.abs(b)];
      return {kind:'rational-operation',left:[a,4],right:[b,5],symbol:'÷',parts:[a*reciprocal[0],4*reciprocal[1]],result:reduced(a*5,4*b),reciprocal};
    },
    text:(r,n)=>`${fractionText(r.left,n)} ÷ ${fractionText(r.right,n)} = ${fractionText(r.result,n)}`
  },
  'add-rational':{
    inputs:[['بسط الكسر الأول',-5,5,1,3],['بسط الكسر الثاني',-5,5,1,-2],['العملية',0,1,1,0,['جمع','طرح']]],
    run:(a,b,subtract)=>{
      const sum=3*a+(subtract?-1:1)*2*b;
      return {kind:'rational-operation',left:[a,4],right:[b,6],symbol:subtract?'−':'+',
        common:[[a*3,12],[b*2,12]],parts:[sum,12],result:reduced(sum,12)};
    },
    text:(r,n)=>`${fractionText(r.left,n)} ${r.symbol} (${fractionText(r.right,n)}) = ${fractionText(r.result,n)}`
  },
  'solve-rational':{
    inputs:[['بسط الحد المضاف',-5,5,1,1],['بسط الطرف الأيمن',-8,8,1,3]],
    run:(a,b)=>({kind:'rational-equation',added:[a,4],right:[b,4],result:reduced(b-a,4)}),
    text:(r,n)=>`س + (${fractionText(r.added,n)}) = ${fractionText(r.right,n)} · س = ${fractionText(r.result,n)}`
  },
  'bound-square-root':{
    inputs:[['عدد تحت الجذر',11,63,1,27]],
    run:value=>{
      const low=Math.floor(Math.sqrt(value));
      return {kind:'root-bounds',value,low,high:low+1,exact:low*low===value};
    },
    text:(r,n)=>r.exact?`جذر ${n(r.value)} يساوي ${n(r.low)}`:
      `جذر ${n(r.value)} بين ${n(r.low)} و${n(r.high)}`
  },
  'number-families':{
    inputs:[['العدد',0,5,1,0,realExamples.map(x=>x[0])]],
    run:index=>{
      const [example,label,group]=realExamples[index];
      return {kind:'number-families',example,label,group,rational:group!==4};
    },
    text:r=>`${r.example} · أصغر مجموعة ظاهرة له: ${r.label}`
  },
  'percent-models':{
    inputs:[['الخلايا الملوّنة من ١٠٠',0,100,1,25]],
    run:count=>({kind:'percent-models',count,decimal:count/100,fraction:reduced(count,100)}),
    text:(r,n)=>`${n(r.count)} من ١٠٠ = ${fractionText(r.fraction,n)} = ${n(r.decimal)} = ${n(r.count)}٪`
  },
  'kingdom-evidence':{
    inputs:[['العينة',0,2,1,0,kingdoms.map(row=>row[0])]],
    run:index=>({kind:'kingdom-evidence',index,sample:kingdoms[index]}),
    text:r=>r.sample[0]+' · سجّل العيّنة التي فحصتها'
  },
  'body-systems':{
    inputs:[['الجهاز',0,3,1,0,systems.map(row=>row[0])],['محطة التتبع',1,3,1,1]],
    run:(index,step)=>({kind:'body-systems',system:systems[index][0],steps:systems[index][1],reading:systems[index][2][step-1],index:step-1}),
    text:r=>`${r.system} · ${r.steps[r.index]} · ${r.reading}`
  },
  'balanced-food':{
    inputs:[['المعدن في الغذاء',0,2,1,0,minerals.map(row=>row[0])]],
    run:index=>({kind:'nutrient-role',values:minerals[index]}),
    text:r=>r.values.join(' · ')
  },
  'habitat-adaptation':{
    inputs:[['البنية التي أراقبها',0,3,1,0,adaptations.map(row=>row[0])]],
    run:index=>({kind:'habitat-adaptation',index,part:adaptations[index][0],role:adaptations[index][1]}),
    text:r=>`${r.part} · ${r.role}`
  },
  'ecosystem-changes':{
    inputs:[['حالة الماء',0,2,1,0,['كمية معتادة','انخفاض الماء','جفاف شديد']]],
    run:index=>({kind:'wetland-water',index,states:['مساحة مائية متاحة','مساحة مائية أقل','تقل أماكن العيش المائية بشدة']}),
    text:r=>r.states[r.index]
  },
  'soil-infiltration':{
    inputs:[['العينة',0,1,1,0,['تربة رملية','تربة طينية كثيفة']],['لقطة المقارنة',1,4,1,2]],
    run:(soil,time)=>({kind:'soil-infiltration',soil,time,depth:Math.min(1,(soil?0.13:0.29)*time)}),
    text:(r,n)=>`${r.soil?'تربة طينية كثيفة':'تربة رملية'} · اللقطة ${n(r.time)} · ${r.depth===1?'بلغت الجبهة أسفل العينة':'الماء ينفذ داخل العينة'}`
  },
  'fossil-imprint':{
    inputs:[['المرحلة',0,2,1,2,fossilStages.map(row=>row[0])]],
    run:phase=>({kind:'fossil-imprint',phase,values:fossilStages[phase]}),
    text:r=>r.values.join(' · ')
  },
  'defense-barriers':{
    inputs:[['حالة الحاجز',0,1,1,0,['جلد سليم','انقطاع في الجلد']]],
    run:index=>({kind:'skin-barrier',broken:index===1}),
    text:r=>r.broken?'انقطاع في الحاجز · يمكن أن تعبر بعض المخلوقات الدقيقة، ويستجيب الجسم فطريًا':'الجلد سليم · يعوق دخول كثير من المخلوقات الدقيقة'
  },
  'endocrine-signal':{
    inputs:[['حالة سكر الدم في نموذج الدرس',0,2,1,1,['أقرب إلى المعتاد','ارتفع بعد الوجبة','انخفض عن المعتاد']]],
    run:index=>({kind:'endocrine-signal',index,signal:['تنظيم مستمر','إنسولين','غلوكاغون'][index]}),
    text:r=>`استجابة البنكرياس في المثال · ${r.signal}`
  },
  'life-stages':{
    inputs:[['المرحلة بعد الولادة',0,4,1,1,bodyAges.map(row=>row[0])]],
    run:index=>({kind:'life-stages',index,stages:bodyAges.map(row=>row[0]),reading:bodyAges[index][1]}),
    text:r=>`${r.stages[r.index]} · ${r.reading}`
  },
  'runoff-path':{
    inputs:[['مسار الماء السطحي',0,1,1,0,['رصيف ممهد','غطاء نباتي مناسب']],['المطر',0,1,1,1,['متوقف','يهطل']]],
    run:(vegetation,rain)=>({kind:'runoff-path',vegetation,rain}),
    text:r=>!r.rain?'المطر متوقّف · لا جريان من المطر في هذه اللقطة':
      r.vegetation?'الغطاء النباتي · يبطئ الجريان ويمكنه حجز جزء من الرواسب':'الرصيف · جريان سطحي ينقل الرواسب إلى جهة التصريف'
  },
  'solid-match':{
    inputs:[['المجسّم',0,3,1,1,solids4.map(row=>row[0])]],
    run:index=>({kind:'solid-match',index,attributes:solids4[index]}),
    text:r=>r.attributes.join(' · ')
  },
  'flat-shapes':{
    inputs:[['الشكل',0,6,1,3,['دائرة','مثلث','رباعي','خماسي','سداسي','سباعي','ثماني']]],
    run:index=>({kind:'flat-shapes',sides:index?index+2:0,circle:index===0}),
    text:(r,n)=>r.circle?'دائرة · حدّ منحنٍ ولا أضلاع مستقيمة':`مضلع · ${n(r.sides)} أضلاع مستقيمة · ${n(r.sides)} رؤوس`
  },
  'quadrilateral-edges':{
    inputs:[['الشكل الرباعي',0,3,1,1,quadrilaterals4.map(row=>row[0])]],
    run:index=>({kind:'quadrilateral-edges',index,attributes:quadrilaterals4[index]}),
    text:r=>r.attributes.join(' · ')
  },
  'points-number-line':{
    inputs:[['موقع النقطة من الصفر',0,12,1,6]],
    run:number=>({kind:'points-number-line',number}),
    text:(r,n)=>`النقطة عند ${n(r.number)} · على بُعد ${n(r.number)} وحدات عن الصفر`
  },
  'line-ray-segment':{
    inputs:[['نوع الشكل',0,2,1,1,['مستقيم','قطعة مستقيمة','شعاع']],['بُعد النقطة ب عن أ',2,8,1,4]],
    run:(type,length)=>({kind:'line-ray-segment',type,length,endpoints:[0,2,1][type]}),
    text:(r,n)=>`${['مستقيم','قطعة مستقيمة','شعاع'][r.type]} · عدد النهايات ${n(r.endpoints)} · المسافة أ إلى ب ${n(r.length)} وحدات`
  },
  'transform-tiles':{
    inputs:[['التحويل',0,2,1,0,['ربع دورة عكس عقارب الساعة','انعكاس عن المحور الرأسي','انسحاب أفقي']],['موضع الشكل الأفقي قبل التحويل',0,4,1,0]],
    run:(mode,offset)=>{
      const original=tile4.map(([x,y])=>[x+offset,y]);
      const image=original.map(([x,y])=>mode===0?[-y,x]:mode===1?[-x,y]:[x+3,y+1]);
      return {kind:'transform-grid',original,image,mode,axis:mode===1?0:undefined};
    },
    text:(r,n)=>`${['دوران','انعكاس','انسحاب'][r.mode]} · الرأس الأول (${r.image[0].map(n).join('، ')})`
  },
  'congruent-tiles':{
    inputs:[['ما يحدث للصورة',0,2,1,0,['انسحاب','دوران','تكبير']]],
    run:mode=>{
      const image=tile4.map(([x,y])=>mode===0?[x+3,y+1]:mode===1?[-y,x]:[2*x,2*y]);
      return {kind:'transform-grid',original:tile4,image,congruent:mode<2,mode};
    },
    text:r=>`${['انسحاب','دوران','تكبير'][r.mode]} · ${r.congruent?'الشكلان متطابقان':'الشكلان مختلفان في الحجم'}`
  },
  'mirror-fold':{
    inputs:[['موقع النقطة على اليسار',1,6,1,3],['موقع النقطة على اليمين',1,6,1,3]],
    run:(left,right)=>({kind:'mirror-fold',left,right,symmetric:left===right}),
    text:(r,n)=>`عن المحور ${n(r.left)} يسارًا و${n(r.right)} يمينًا · ${r.symmetric?'تتطابق النقطتان بعد الطي':'تختلف النقطتان بعد الطي'}`
  },
  'construct-square':{
    inputs:[['ضلع المربّع (سم)',2,8,1,4],['خطوة الإنشاء',0,2,1,2,rulerPhases]],
    run:(size,phase)=>construction4(size,size,phase),
    text:constructionText4
  },
  'construct-rectangle':{
    inputs:[['طول المستطيل (سم)',5,9,1,7],['عرض المستطيل (سم)',2,4,1,3],['خطوة الإنشاء',0,2,1,2,rulerPhases]],
    run:construction4,
    text:constructionText4
  },
  'build-two-step':{
    inputs:[['السعر لكل وحدة',2,6,1,3],['الرسم الثابت',1,9,1,4],['عدد الوحدات',1,8,1,5]],
    run:(rate,fee,units)=>({kind:'ratio-table',head:['البند','الكلفة'],rows:[['الوحدات',rate*units],['الرسم الثابت',fee]],
      rate,fee,units,total:rate*units+fee}),
    text:(r,n)=>`ص = ${n(r.rate)}س + ${n(r.fee)} · عند س = ${n(r.units)} تصبح ص = ${n(r.total)}`
  },
  'inequality-line':{
    inputs:[['الحدّ',-4,4,1,2],['العلاقة',0,3,1,0,['أكبر من','أكبر أو يساوي','أصغر من','أصغر أو يساوي']]],
    run:(limit,mode)=>({kind:'inequality-line',limit,positive:mode<2,closed:Boolean(mode%2),symbol:['>','≥','<','≤'][mode]}),
    text:(r,n)=>`س ${r.symbol} ${n(r.limit)} · الحد ${r.closed?'داخل الحل':'خارج الحل'}`
  },
  'solve-inequality':{
    inputs:[['المعامل السالب',2,5,1,2],['الحد في الحل',-4,4,1,3],['الرمز قبل القسمة',0,1,1,0,['أصغر من','أصغر أو يساوي']]],
    run:(a,limit,closed)=>({kind:'inequality-line',limit,positive:true,closed:Boolean(closed),symbol:closed?'≥':'>',a,right:-a*limit}),
    text:(r,n)=>`${n(-r.a)}س ${r.closed?'≤':'<'} ${n(r.right)} · س ${r.symbol} ${n(r.limit)}`
  },
  'function-mapping':{
    inputs:[['مخرج الزوج الأول',1,7,1,4],['مدخل الزوج الثاني',1,2,1,2]],
    run:(output,input)=>{
      const pairs=[[1,output],[input,5],[3,5]];
      return {kind:'function-map',pairs,valid:input!==1||output===5};
    },
    text:(r,n)=>`الأزواج ${r.pairs.map(pair=>`(${pair.map(n).join('، ')})`).join(' · ')} · ${r.valid?'تمثل دالة':'لها مدخل بمخرجين'}`
  },
  'slope-intercept':{
    inputs:[['الميل',-2,2,1,2],['المقطع الصادي',-3,3,1,1]],
    run:(slope,b)=>({...graph([[0,b],[4,4*slope+b]],4,12,'س','ص',[0,b],-12),slope,b}),
    text:(r,n)=>`الميل ${n(r.slope)} · المقطع ${n(r.b)} · ص = ${n(r.slope)}س ${r.b<0?'−':'+'} ${n(Math.abs(r.b))}`
  },
  'scatter-trends':{
    inputs:[['مجموعة المشاهدات',0,2,1,0,['مجموعة أ','مجموعة ب','مجموعة ج']]],
    run:index=>{
      const values=[[2,4,3,6,5,7],[7,5,6,3,4,2],[4,7,4,4,7,4]][index];
      return {kind:'scatter',points:values.map((value,i)=>[i+1,value]),trend:['موجب','سالب','لا يظهر اتجاه خطي واضح'][index]};
    },
    text:r=>`الاتجاه في المشاهدات · ${r.trend}`
  },
  'monomial-product':{
    inputs:[['أس المتغيّر الأول',1,5,1,2],['أس المتغيّر الثاني',1,5,1,3]],
    run:(a,b)=>({kind:'monomial',mode:'product',a,b,coefficient:6,exponent:a+b}),
    text:(r,n)=>`المعامل ${n(r.coefficient)} · الأس ${n(r.exponent)} بعد جمع ${n(r.a)} و${n(r.b)}`
  },
  'monomial-quotient':{
    inputs:[['الفرق بين الأسين',0,5,1,3],['أس المقام',1,4,1,2]],
    run:(gap,b)=>({kind:'monomial',mode:'quotient',a:gap+b,b,coefficient:4,exponent:gap}),
    text:(r,n)=>`المعامل ${n(r.coefficient)} · الأس ${n(r.exponent)} بعد طرح ${n(r.b)} من ${n(r.a)}`
  },
  'monomial-power':{
    inputs:[['الأس داخل القوس',1,5,1,3],['الأس خارج القوس',2,4,1,2]],
    run:(a,b)=>({kind:'monomial',mode:'power',a,b,coefficient:2**b,exponent:a*b}),
    text:(r,n)=>`المعامل ${n(r.coefficient)} · الأس ${n(r.exponent)} بعد ضرب ${n(r.a)} في ${n(r.b)}`
  },
  'deviation-spread':{
    inputs:[['القراءة السابعة في المجموعة المرتّبة',9,13,1,11]],
    run:value=>{
      const q3=(value+13)/2;
      return {kind:'box-plot',data:[1,3,4,5,8,9,value,13,15],summary:[1,3.5,8,q3,15],iqr:q3-3.5};
    },
    text:(r,n)=>`الربيع الأدنى ${n(r.summary[1])} · الأعلى ${n(r.summary[3])} · المدى الربيعي ${n(r.iqr)}`
  },
  'display-choice':{
    inputs:[['هدف العرض',0,1,1,0,['مقارنة ثلاث فئات','تتبّع أربع قراءات زمنية']],['الرسم المعروض',0,1,1,0,['أعمدة','تمثيل خطي']]],
    run:(goal,method)=>{
      const values=goal?[3,4,6,5]:[7,4,6];
      const choice=method?graph(values.map((y,x)=>[x+1,y]),values.length,8,'الترتيب','القيمة'):bars(values,8,values.map((_,i)=>i+1));
      return {...choice,goal,method,preferred:goal===method};
    },
    text:r=>`${r.goal?'تغيّر القيمة بمرور الزمن':'مقارنة الفئات'} · ${r.method?'تمثيل خطي':'أعمدة'} · ${r.preferred?'اختيار مناسب في هذا المثال':'جرّب العرض الآخر وقارن'}`
  },
  'compound-events':{
    inputs:[['الخانات الموافقة في القرص الأول',1,3,1,2],['الخانات الموافقة في القرص الثاني',1,3,1,1]],
    run:(first,second)=>({kind:'compound-events',first,second,success:first*second,probability:reduced(first*second,16)}),
    text:(r,n)=>`نواتج مشتركة موافقة ${n(r.success)} من ١٦ · الاحتمال ${fractionText(r.probability,n)}`
  },
  'sample-predict':{
    inputs:[['حجم المجتمع',100,1000,100,500],['اختيار العينة',0,1,1,0,['عينة تمثيلية افتراضية','عينة من مجموعة مهتمة بالنشاط']]],
    run:(population,biased)=>({kind:'sample-predict',population,biased,supports:biased?17:12,
      prediction:population*(biased?17:12)/20}),
    text:(r,n)=>`العينة ${n(r.supports)} من ٢٠ · تقدير المجتمع ${n(r.prediction)} من ${n(r.population)}`
  },
  'write-number-sentence':{
    inputs:[['المجموعة الأولى',2,12,1,7],['المجموعة الثانية',1,12,1,5]],
    run:(a,b)=>({kind:'sentence-groups',a,b,total:a+b}),
    text:(r,n)=>`${n(r.a)} + ${n(r.b)} = ${n(r.total)}`
  },
  'expression-sentence':{
    inputs:[['العدد الأول',9,19,1,12],['العدد الثاني',2,8,1,5],['العرض',0,1,1,0,['تعبير عددي','جملة عددية']]],
    run:(first,second,sentence)=>({kind:'expression-label',a:first,b:second,symbol:'−',total:first-second,sentence}),
    text:(r,n)=>`${n(r.a)} − ${n(r.b)}${r.sentence?' = '+n(r.total):''} · ${r.sentence?'جملة عددية':'تعبير عددي'}`
  },
  'translate-additive':{
    inputs:[['قيمة المتغيّر',6,20,1,12],['مقدار التغيّر',1,6,1,4],['الحركة',0,1,1,0,['زاد','نقص']]],
    run:(a,b,sub)=>({kind:'translate-operation',a,b,symbol:sub?'−':'+',total:sub?a-b:a+b}),
    text:(r,n)=>`س ${r.symbol} ${n(r.b)} · عند س = ${n(r.a)} الناتج ${n(r.total)}`
  },
  'translate-multiplicative':{
    inputs:[['عدد المجموعات',2,10,1,5],['العدد في كل مجموعة',2,6,1,3],['العملية',0,1,1,0,['ضرب','قسمة']]],
    run:(a,b,div)=>({kind:'translate-operation',a:div?a*b:a,b,symbol:div?'÷':'×',total:div?a:a*b}),
    text:(r,n)=>`س ${r.symbol} ${n(r.b)} · عند س = ${n(r.a)} الناتج ${n(r.total)}`
  },
  'table-rule':{
    inputs:[['المقدار الثابت',1,9,1,4],['المدخلة في السطر الثاني',4,9,1,5],['القاعدة',0,1,1,0,['جمع المقدار','ضرب بالمقدار']]],
    run:(value,second,mult)=>{
      const fn=input=>mult?input*value:input+value;
      return {kind:'ratio-table',head:['المدخلة','المخرجة'],rows:[[3,fn(3)],[second,fn(second)]],
        value,second,mult,total:fn(second)};
    },
    text:(r,n)=>`${n(r.second)} ${r.mult?'×':'+'} ${n(r.value)} = ${n(r.total)}`
  },
  'estimate-product-one':{
    inputs:[['العامل من رقمين',15,89,1,47],['العامل من رقم واحد',2,8,1,6]],
    run:(a,b)=>({kind:'estimate-product',a,b,rounded:[rounding10(a),b],total:a*b,estimate:rounding10(a)*b}),
    text:(r,n)=>`التقدير ${n(r.estimate)} · الناتج الدقيق ${n(r.total)}`
  },
  'multiply-large-one':{
    inputs:[['العدد من أربع منازل',1100,9899,1,1234],['العامل',2,8,1,3]],
    run:placeProducts,text:productTextByPlace
  },
  'multiply-zero':{
    inputs:[['عدد المئات',1,9,1,1],['عدد الآحاد',1,9,1,8],['العامل',2,8,1,6]],
    run:(a,b,c)=>placeProducts(100*a+b,c),text:productTextByPlace
  },
  'multiply-multiple-ten':{
    inputs:[['العامل الأول',12,79,1,25],['عدد العشرات في العامل الثاني',2,9,1,2]],
    run:(a,b)=>({kind:'ten-product',whole:a,factor:10*b,multiplier:b,base:a*b,total:10*a*b}),
    text:productTextByPlace
  },
  'estimate-product-two':{
    inputs:[['العامل الأول',15,89,1,24],['العامل الثاني',15,89,1,32]],
    run:(a,b)=>({kind:'estimate-product',a,b,rounded:[rounding10(a),rounding10(b)],total:a*b,estimate:rounding10(a)*rounding10(b)}),
    text:(r,n)=>`التقدير ${n(r.estimate)} · الناتج الدقيق ${n(r.total)}`
  },
  'multiply-three-two':{
    inputs:[['العامل من ثلاثة أرقام',103,999,1,275],['العامل من رقمين',11,49,1,12]],
    run:splitProduct,text:productTextByPlace
  },
  'multiply-large-two':{
    inputs:[['العامل من أربع منازل',1000,9999,1,2765],['العامل من رقمين',11,49,1,14]],
    run:splitProduct,text:productTextByPlace
  },
  'division-two-digits':{
    inputs:[['المقسوم',50,179,1,65],['المقسوم عليه',2,5,1,5]],
    run:divideByPlace,text:divisionText
  },
  'division-three-digits':{
    inputs:[['خارج القسمة الكامل',101,190,1,113],['المقسوم عليه',2,5,1,3],['باقٍ اختياري (٠ أو ١)',0,1,1,0]],
    run:(whole,divisor,extra)=>divideByPlace(whole*divisor+extra,divisor),text:divisionText
  },
  'decimal-mixed':{
    inputs:[['الوحدات الكاملة',1,3,1,2],['الأعشار',0,9,1,5]],
    run:(whole,count)=>({kind:'mixed-decimal-display',whole,count,hundredths:count*10,denominator:10,decimal:whole+count/10}),
    text:(r,n)=>`${n(r.whole)} و${n(r.count)} من ${n(r.denominator)} = ${n(r.decimal)}`
  },
  'fraction-decimal-mixed':{
    inputs:[['الوحدات الكاملة',0,3,1,1],['الأجزاء من مئة',0,99,1,25]],
    run:(whole,count)=>({kind:'mixed-decimal-display',whole,count,hundredths:count,denominator:100,
      decimal:whole+count/100,simplified:reduced(count,100)}),
    text:(r,n)=>`${n(r.decimal)} = ${n(r.whole)} و${fractionText(r.simplified,n)}`
  },
  'estimate-decimal':{
    inputs:[['الكمية الأولى (أعشار)',22,36,1,27],['الكمية الثانية (أعشار)',11,21,1,14],['العملية',0,1,1,0,['جمع','طرح']]],
    run:(a,b,sub)=>{
      const op=(x,y)=>sub?x-y:x+y;
      const ra=Math.round(a/10),rb=Math.round(b/10);
      return {kind:'estimate-sums',a:a/10,b:b/10,rounded:[ra,rb],exact:op(a,b)/10,approx:op(ra,rb),subtract:sub,roundingLabel:'إلى أقرب عدد صحيح'};
    },
    text:(r,n)=>`التقدير ${n(r.approx)} · الناتج الدقيق ${n(r.exact)}`
  },
  'four-step-grade8':{
    inputs:[['مسافة الرحلة (كم)',1,10,1,5],['خطوة المسألة',0,3,1,2,problemSteps]],
    run:(km,phase)=>({kind:'four-step-cost',km,phase,first:2+3*km,second:7+2*km}),
    text:(r,n)=>`${problemSteps[r.phase]} · ${n(r.km)} كم · أ ${n(r.first)} · ب ${n(r.second)}`
  },
  'set-builder':{
    inputs:[['أكبر عنصر في العالم',6,12,1,9],['الصفة',0,2,1,0,['زوجي','من مضاعفات ٣','أكبر من ٤']]],
    run:(max,rule)=>{
      const universe=setOfSize(max),tests=[x=>x%2===0,x=>x%3===0,x=>x>4];
      return {kind:'set-tiles',universe,selected:universe.filter(tests[rule]),rule};
    },
    text:(r,n)=>`العالم من ١ إلى ${n(r.universe.length)} · عناصر المجموعة ${r.selected.map(n).join('، ')}`
  },
  'subset-check':{
    inputs:[['الزوج المرشح',0,3,1,0,['٢، ٤','٢، ٥','٤، ٦','٥، ٦']]],
    run:index=>{
      const candidate=[[2,4],[2,5],[4,6],[5,6]][index],target=[2,4,6];
      return {kind:'set-tiles',universe:setOfSize(7),selected:target,candidate,
        subset:candidate.every(x=>target.includes(x))};
    },
    text:(r,n)=>`المرشح ${r.candidate.map(n).join('، ')} · ${r.subset?'كل العناصر موجودة':'عنصر خارج المجموعة'}`
  },
  'set-difference':{
    inputs:[['العملية',0,1,1,0,['الفرق أ − ب','متممة أ']],['أكبر عنصر في العالم',6,12,1,8]],
    run:(complement,max)=>{
      const universe=setOfSize(max),a=universe.filter(x=>x%2===0),b=universe.filter(x=>x%3===0);
      return {kind:'set-tiles',universe,selected:complement?universe.filter(x=>!a.includes(x)):a.filter(x=>!b.includes(x)),complement};
    },
    text:(r,n)=>`${r.complement?'متممة أ':'أ − ب'} داخل عالم من ${n(r.universe.length)} · ${r.selected.map(n).join('، ')}`
  },
  'venn-plan':{
    inputs:[['عدد المشاركين في النشاطين',1,8,1,3],['خارج النشاطين',0,5,1,2]],
    run:(both,neither)=>({kind:'venn-plan',both,neither,left:7,right:4,combined:11+both,total:11+both+neither}),
    text:(r,n)=>`في النشاطين ${n(r.both)} · في أحدهما على الأقل ${n(r.combined)} · الكل ${n(r.total)}`
  },
  'number-pattern-plan':{
    inputs:[['عدد الطبقات المضافة إلى النمط',1,7,1,4]],
    run:size=>({kind:'odd-pattern',size,sum:size*size,last:2*size-1}),
    text:(r,n)=>`الحد الأخير ${n(r.last)} · مجموع ${n(r.size)} حدود ${n(r.sum)}`
  },
  'reverse-plan':{
    inputs:[['المخرج النهائي',10,28,2,18],['المضاف في آخر خطوة',2,8,2,4]],
    run:(output,added)=>({kind:'reverse-plan',output,added,mid:output-added,start:(output-added)/2}),
    text:(r,n)=>`من ${n(r.output)} ← بعد طرح ${n(r.added)} يصبح ${n(r.mid)} ← البداية ${n(r.start)}`
  },
  'linear-relation':{
    inputs:[['نمط المخرجات',0,1,1,0,['فرق ثابت','فرق متغيّر']],['عامل التكبير',1,3,1,2]],
    run:(nonlinear,factor)=>{
      const values=[1,2,3,4].map(x=>nonlinear?factor*x*x:factor*x+1);
      return {kind:'relation-differences',values,nonlinear,diffs:values.slice(1).map((y,i)=>y-values[i])};
    },
    text:(r,n)=>`الفروق ${r.diffs.map(n).join('، ')} · العلاقة ${r.nonlinear?'غير خطية':'خطية'}`
  },
  'drawing-plan':{
    inputs:[['عدد الصفوف',2,7,1,4],['عدد المواضع في الصف',4,9,1,6],['مواضع الممر في الصف',1,2,1,1]],
    run:(rows,cols,aisle)=>({kind:'seating-plan',rows,cols,aisle,count:rows*(cols-aisle)}),
    text:(r,n)=>`${n(r.rows)} صفوف × ${n(r.cols-r.aisle)} مقاعد في الصف = ${n(r.count)} مقعدًا`
  },
  'percent-proportion':{
    inputs:[['النسبة المئوية',5,50,5,25],['الكل',80,400,20,120]],
    run:(percent,whole)=>({kind:'ratio-table',head:['الجزء','الكل'],rows:[[percent,100],[whole*percent/100,whole]],percent,whole,
      result:whole*percent/100}),
    text:(r,n)=>`${n(r.percent)}٪ من ${n(r.whole)} = ${n(r.result)}`
  },
  'mental-percent':{
    inputs:[['الكل',40,200,20,80],['النسبة',0,1,1,0,['١٥٪','٢٥٪']]],
    run:(whole,quarter)=>({kind:'mental-percent',whole,quarter,parts:quarter?[whole/4]:[whole/10,whole/20],
      result:whole*(quarter?25:15)/100}),
    text:(r,n)=>`${r.quarter?'٢٥٪':'١٥٪'} من ${n(r.whole)} = ${n(r.result)}`
  },
  'estimate-percent':{
    inputs:[['النسبة المئوية',11,39,1,19],['الكل',350,649,1,490]],
    run:(percentage,whole)=>{
      const roundedPercent=rounding10(percentage),roundedWhole=Math.round(whole/100)*100;
      return {kind:'estimate-percent',percentage,whole,roundedPercent,roundedWhole,
        rounded:roundedPercent*roundedWhole/100,exact:percentage*whole/100};
    },
    text:(r,n)=>`التقدير ${n(r.rounded)} · القيمة الدقيقة ${n(r.exact)}`
  },
  'reasonable-percent':{
    inputs:[['الكل',80,400,20,160],['الجواب المقترح',10,100,5,40]],
    run:(whole,answer)=>({kind:'reasonable-percent',whole,answer,min:whole/5,max:3*whole/10,
      fits:answer>=whole/5&&answer<=3*whole/10}),
    text:(r,n)=>`الجواب ${n(r.answer)} · المجال ${n(r.min)} إلى ${n(r.max)} · ${r.fits?'معقول ضمن التقدير':'خارج المجال'}`
  },
  'logic-plan-grade8':{
    inputs:[['الشرط الذي نطبّقه',0,2,1,0,geometryClues.map(x=>x[0])]],
    run:index=>({kind:'logic-plan-grade8',clue:geometryClues[index][0],result:geometryClues[index][1],index:geometryClues[index][2]}),
    text:r=>`${r.clue} · ${r.result}`
  },
  'construct-triangle':{
    inputs:[['طول القاعدة (سم)',4,8,1,6],['الزاوية اليسرى',30,75,5,45],['الزاوية اليمنى',30,75,5,45],
      ['خطوة الإنشاء',0,2,1,2,['ارسم القاعدة','ارسم الشعاع الأول','حدّد التقاطع']]],
    run:(base,left,right,phase)=>{
      const cot=angle=>1/Math.tan(Math.PI*angle/180),height=base/(cot(left)+cot(right));
      return {kind:'triangle-construction',base,left,right,phase,height,offset:height*cot(left)};
    },
    text:(r,n)=>`${n(r.base)} سم · زاويتان ${n(r.left)}° و${n(r.right)}° · الخطوة ${n(r.phase+1)}`
  },
  'congruent-polygons':{
    inputs:[['التحويل في الصورة',0,2,1,0,['تدوير','انعكاس','تكبير']]],
    run:mode=>{
      const original=[[1,1],[4,1],[1,3]];
      const image=original.map(([x,y])=>mode===0?[-y,x]:mode===1?[-x,y]:[2*x,2*y]);
      return {kind:'transform-grid',original,image,mode,congruent:mode<2};
    },
    text:r=>`${['تدوير','انعكاس','تكبير'][r.mode]} · ${r.congruent?'الأضلاع والزوايا المناظرة متساوية':'الأطوال المناظرة تضاعفت'}`
  },
  'four-step-grade4':{
    inputs:[['سعر القطعة الأولى',6,20,1,12],['سعر القطعة الثانية',4,15,1,8],['خطوة الحل',0,3,1,2,problemSteps]],
    run:(a,b,phase)=>({kind:'shop-steps4',a,b,phase,total:a+b}),
    text:(r,n)=>`${problemSteps[r.phase]} · القطعتان ${n(r.a)} و${n(r.b)} · المجموع ${n(r.total)}`
  },
  'choose-place-plan':{
    inputs:[['ادّخار اليوم الواحد (دنانير تعليمية)',2,8,1,5],['الأيام',1,8,1,6]],
    run:(daily,days)=>({kind:'savings-plan',daily,days,amount:daily*days,goal:30}),
    text:(r,n)=>`بعد ${n(r.days)} أيام · ${n(r.amount)} من ${n(r.goal)} دينارًا`
  },
  'exact-or-estimate':{
    inputs:[['السعر الأول',12,39,1,18],['السعر الثاني',11,39,1,23],
      ['حاجة المسألة',0,1,1,0,['تخطيط الميزانية','الدفع بالمبلغ الصحيح']]],
    run:(a,b,exact)=>({kind:'estimate-sums',a,b,rounded:[rounding10(a),rounding10(b)],exact:a+b,
      approx:rounding10(a)+rounding10(b),subtract:false,usesExact:Boolean(exact)}),
    text:(r,n)=>`السعران ${n(r.a)} و${n(r.b)} · ${r.usesExact?'للدفع بدقة '+n(r.exact):'للتخطيط تقريبًا '+n(r.approx)}`
  },
  'organized-table-grade4':{
    inputs:[['البطاقات المضافة يوميًا',2,8,1,4],['اليوم الأخير في الجدول',3,7,1,5]],
    run:(daily,days)=>({kind:'daily-table',daily,days,rows:[days-2,days-1,days].map(x=>[x,daily*x]),total:daily*days}),
    text:(r,n)=>`اليوم ${n(r.days)} · ${n(r.total)} بطاقة · إضافة ${n(r.daily)} يوميًا`
  },
  'represent-parts':{
    inputs:[['الكل',16,35,1,24],['الجزء المعروف',3,14,1,9]],
    run:(whole,known)=>({kind:'parts-tape',whole,known,left:whole-known}),
    text:(r,n)=>`الكل ${n(r.whole)} · الجزء المعروف ${n(r.known)} · الجزء المجهول ${n(r.left)}`
  },
  'check-product':{
    inputs:[['العامل الذي نقدّره',21,79,1,43],['العامل الثابت',3,7,1,6],['جواب مقترح',170,550,10,250]],
    run:(number,factor,guess)=>{
      const low=Math.floor(number/10)*10*factor,high=Math.ceil(number/10)*10*factor;
      return {kind:'product-bounds',number,factor,guess,low,high,valid:guess>=low&&guess<=high};
    },
    text:(r,n)=>`${n(r.number)} × ${n(r.factor)} · المجال ${n(r.low)} إلى ${n(r.high)} · ${r.valid?'الجواب في المجال':'الجواب خارج المجال'}`
  },
  'choose-grouping-plan':{
    inputs:[['عدد الصفوف',2,7,1,4],['الوحدات في كل صف',2,9,1,6],['طريقة العمل',0,1,1,0,['رسم صفوف','جملة ضرب']]],
    run:(rows,cols,math)=>({kind:'grouping-choice',rows,cols,math,total:rows*cols}),
    text:(r,n)=>`${r.math?'جملة ضرب':'رسم صفوف'} · ${n(r.rows)} × ${n(r.cols)} = ${n(r.total)}`
  },
  'represent-product':{
    inputs:[['عدد الكتب في الحزمة',12,39,1,24],['عدد الحزم',11,29,1,13]],
    run:splitProduct,text:productTextByPlace
  },
  'guess-check-grade4':{
    inputs:[['عدد الهدايا الأغلى في التخمين',0,4,1,2],['الميزانية المطلوبة',12,20,2,16]],
    run:(guess,target)=>({kind:'guess-check4',guess,target,total:5*guess+3*(4-guess)}),
    text:(r,n)=>`تخمين ${n(r.guess)} من النوع الأغلى · الكلفة ${n(r.total)} · الهدف ${n(r.target)} · ${r.total===r.target?'تطابق':'عدّل التخمين'}`
  },
  'choose-division-plan':{
    inputs:[['عدد الركاب',15,55,1,28],['سعة المركبة',4,9,1,6]],
    run:(people,seats)=>({...divideByPlace(people,seats),kind:'transport-plan',people,seats,vehicles:Math.ceil(people/seats)}),
    text:(r,n)=>`${n(r.people)} راكبًا · ${n(r.quotient)} مركبات ممتلئة وباقٍ ${n(r.remainder)} · نحتاج ${n(r.vehicles)}`
  },
  'shape-pattern-plan':{
    inputs:[['موضع البلاطة',1,16,1,7]],
    run:index=>({kind:'shape-pattern-plan',index,color:shapeCycle[(index-1)%4]}),
    text:(r,n)=>`الموضع ${n(r.index)} · اللون ${r.color} · دورة من ٤ بلاطات`
  },
  'ordered-list-plan':{
    inputs:[['عدد الألوان',3,6,1,4]],
    run:amount=>{
      const items=planList.slice(0,amount);
      const pairs=items.flatMap((a,i)=>items.slice(i+1).map(b=>[a,b]));
      return {kind:'ordered-list-plan',amount,pairs};
    },
    text:(r,n)=>`${n(r.amount)} ألوان · ${n(r.pairs.length)} أزواج مختلفة دون تكرار الترتيب`
  },
  'measurement-logic':{
    inputs:[['طول أ بالمتر',1,4,1,2],['الشرط',0,2,1,0,destinationSamples]],
    run:(meters,condition)=>{
      const lengths=[meters*100,175,120],names=['أ','ب','ج'];
      const nearest=Math.min(...lengths.map(length=>Math.abs(length-100)));
      const allowed=length=>condition===0?length<150:condition===1?length>150:Math.abs(length-100)===nearest;
      return {kind:'measurement-logic',lengths,names,condition,result:names.filter((_,i)=>allowed(lengths[i]))};
    },
    text:(r,n)=>`${destinationSamples[r.condition]} · ${r.lengths.map(n).join('، ')} سم · الموافق ${r.result.join(' و')}`
  },
  'fraction-drawing-plan':{
    inputs:[['عدد المجموعات المتساوية',0,2,1,1,['٢','٤','٥']],['كم مجموعة آخذ؟',1,2,1,1]],
    run:(index,chosen)=>{
      const parts=[2,4,5][index];
      return {kind:'fraction-share',parts,chosen,whole:20,result:20*chosen/parts};
    },
    text:(r,n)=>`${n(r.chosen)} من ${n(r.parts)} مجموعات من ٢٠ · ${n(r.result)} عناصر`
  },
  'choose-fraction-plan':{
    inputs:[['مقام الجزء المطلوب من ٤٢',0,2,1,1,['٣','٦','٧']],['التمثيل',0,1,1,0,['مجموعات','قسمة']]],
    run:(index,division)=>{
      const parts=[3,6,7][index];
      return {kind:'fraction-share',parts,chosen:1,whole:42,result:42/parts,division};
    },
    text:(r,n)=>`${r.division?'بالقسمة':'بالمجموعات'} · واحد من ${n(r.parts)} من ٤٢ = ${n(r.result)}`
  },
  'decimal-model-plan':{
    inputs:[['الكمية الأولى (أعشار لتر)',2,9,1,6],['الكمية الثانية (أعشار لتر)',2,9,1,7]],
    run:(a,b)=>({kind:'decimal-model-plan',a,b,sum:(a+b)/10,limit:1.5,fit:a+b<=15}),
    text:(r,n)=>`${n(r.a/10)} + ${n(r.b/10)} = ${n(r.sum)} لتر · ${r.fit?'ضمن سعة ١٫٥ لتر':'فوق السعة'}`
  },
  'simpler-area-plan':{
    inputs:[['طول ضلع الشبكة',2,7,1,4],['حجم المربع الذي نعدّه',1,2,1,2]],
    run:(n,k)=>({kind:'square-count-plan',n,k,small:(n-k+1)**2,all:series(n).reduce((sum,i)=>sum+(i+1)**2,0)}),
    text:(r,n)=>`${n(r.n)} × ${n(r.n)} · مربعات الحجم ${n(r.k)} عددها ${n(r.small)} · الكل ${n(r.all)}`
  },
  'guess-check-grade8':{
    inputs:[['قيمة س المرشحة',2,10,1,6],['المجموع المطلوب',17,45,4,29]],
    run:(guess,target)=>({kind:'guess-check8',guess,target,total:4*guess+5}),
    text:(r,n)=>`٤ × ${n(r.guess)} + ٥ = ${n(r.total)} · الهدف ${n(r.target)} · ${r.total===r.target?'صحيح':'عدّل التخمين'}`
  },
  'algebra-model-plan':{
    inputs:[['عدد المربعات المتصلة',1,5,1,5]],
    run:count=>({kind:'polyomino-model',count,shapes:connectedShapes[count]}),
    text:(r,n)=>`${n(r.count)} مربعات · ${n(r.shapes.length)} أشكال مختلفة بعد حذف الدوران والانعكاس`
  },
  'organized-table-grade8':{
    inputs:[['قياس العنصر السابع',10,29,1,18]],
    run:value=>{
      const values=[12,15,17,18,21,22,value],bins=[0,0,0,0];
      values.forEach(x=>bins[Math.floor((x-10)/5)]++);
      return {kind:'frequency-plan8',values,bins,value};
    },
    text:(r,n)=>`الحالة السابعة ${n(r.value)} · تكرارات الفئات ${r.bins.map(n).join('، ')} · مجموعها ٧`
  },
  'probability-model-plan':{
    inputs:[['عدد النجاحات المطلوب من أربع محاولات',0,4,1,2]],
    run:success=>{
      const outcomes=series(16).map(mask=>series(4).map(i=>Boolean(mask&(1<<i))));
      const count=outcomes.filter(list=>list.filter(Boolean).length===success).length;
      return {kind:'probability-plan',success,outcomes,count};
    },
    text:(r,n)=>`${n(r.success)} نجاحات · ${n(r.count)} حالات من ١٦ · الاحتمال ${fractionText(reduced(r.count,16),n)}`
  }
};
