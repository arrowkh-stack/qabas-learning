const stops=[
  ['هواء الشهيق','يدخل الهواء إلى الرئتين عبر الممرات الهوائية.'],
  ['الحويصلات في الرئتين','ينتقل الأكسجين من هواء الحويصلات إلى الشعيرات الدموية حولها.'],
  ['الدم الخارج من الرئتين','تحمل كريات الدم الحمراء معظم الأكسجين، ويعود الدم من الرئتين إلى القلب.'],
  ['الجانب الأيسر من القلب','يضخ القلب الدم الغني بالأكسجين إلى أجزاء الجسم.'],
  ['أنسجة الجسم','ينتقل الأكسجين من الدم إلى خلايا الجسم.']
];
const choices=[[3,1,4],[2,4,0],[4,0,3],[1,4,2]];
const hints=[
  'ابدأ بالجهاز الذي يصل إليه هواء الشهيق.',
  'ابحث عن وسيلة نقل الأكسجين بين الرئتين والقلب.',
  'فكّر في العضو الذي يضخ الدم.',
  'اختر الموضع الذي تستفيد فيه الخلايا من الأكسجين.'
];
export function oxygenStep(current,choice){
  if(!Number.isInteger(current)||current<0||current>=stops.length)return null;
  if(current===stops.length-1)return {current,complete:true,message:stops[current][1]};
  const correct=choice===current+1;
  const next=correct?current+1:current;
  return {current:next,complete:next===stops.length-1,message:correct?stops[next-1][1]:hints[current]};
}
export function wireOxygenJourney(panel) {
  const list=panel.querySelector('ol');
  const options=panel.querySelector('[data-oxygen-options]');
  const feedback=panel.querySelector('[data-oxygen-readout]');
  let current=0;
  function render(){
    list.innerHTML=stops.slice(0,current+1).map(([label],index)=>`<li${index===current?' aria-current="step"':''}>${label}</li>`).join('');
    options.innerHTML=current===stops.length-1?'':choices[current].map(i=>
      `<button type="button" class="btn secondary" data-oxygen-to="${i}">${stops[i][0]}</button>`).join('');
  }
  function reset(){
    current=0;
    feedback.textContent='أين يذهب الأكسجين أولًا؟';
    render();
  }
  options.addEventListener('click',event=>{
    const button=event.target.closest('[data-oxygen-to]');
    if(!button)return;
    const result=oxygenStep(current,Number(button.dataset.oxygenTo));
    feedback.textContent=result.message+(result.complete?' '+stops[current+1][1]:'');
    if(result.current===current)return;
    current=result.current;
    render();
    feedback.focus({preventScroll:true});
  });
  panel.querySelector('[data-oxygen-reset]').onclick=reset;
  reset();
  return reset;
}
