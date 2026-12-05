import {energyBounds,energyForTemperature,moleculePhase,phaseEdges,waterState} from './water-state.mjs';

const COUNT=48;
const WIDTH=308,HEIGHT=174;
const fract=x=>x-Math.floor(x);
const bounce=x=>1-Math.abs(2*fract(x/2)-1);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const seeds=Array.from({length:COUNT},(_,i)=>[fract(i*.618+.21),fract(i*.414+.36)]);
const stops=[energyBounds[0],...phaseEdges,energyBounds[1]];
const chartX=q=>25+244*(q-stops[0])/(stops.at(-1)-stops[0]);
const chartY=t=>100-(t+20)*.62;
const curve=stops.map(q=>chartX(q)+','+chartY(waterState(q).temperature)).join(' ');

export function waterMarkup(){
  return `<div class="q-water" data-water>
    <div class="q-water-scenes">
      <div class="q-water-apparatus">
        <svg viewBox="0 0 290 190" class="q-water-bench" aria-hidden="true">
          <defs>
            <linearGradient id="q-water-glass"><stop stop-color="#deeaf1" stop-opacity=".6"/><stop offset=".42" stop-color="#d6e6ef" stop-opacity=".1"/><stop offset="1" stop-color="#88adbe" stop-opacity=".4"/></linearGradient>
            <linearGradient id="q-water-fluid" x2="0" y2="1"><stop stop-color="#82cedc"/><stop offset="1" stop-color="#277891"/></linearGradient>
            <linearGradient id="q-water-metal"><stop stop-color="#40545c"/><stop offset=".54" stop-color="#84939c"/><stop offset="1" stop-color="#31444c"/></linearGradient>
          </defs>
          <rect x="35" y="146" width="220" height="24" rx="7" fill="url(#q-water-metal)" stroke="#50616a"/>
          <path d="M41 171 H251 M58 171 v9 M235 171 v9" stroke="#52676d" stroke-width="4"/>
          <rect data-water-plate x="58" y="146" width="156" height="5" rx="2" fill="#899ba2"/>
          <path d="M67 123 C67 141 210 141 210 123 V36 H67 Z" fill="url(#q-water-glass)" stroke="#7395a1" stroke-width="2"/>
          <rect data-water-fluid x="71" y="111" width="134" height="20" rx="5" fill="url(#q-water-fluid)" opacity=".76"/>
          <path data-water-ice d="M105 102 l18 -10 23 8 3 18 -18 10 -24 -7 Z M144 109 l13 -12 21 7 3 14 -16 10 -23 -7 Z" fill="#d4f4ff" stroke="#7fc2d6" stroke-width="2"/>
          <ellipse cx="138.5" cy="36" rx="72" ry="9" fill="#bccbd4" stroke="#64818d" stroke-width="2"/>
          <path d="M85 40 V119 M193 40 V119" fill="none" stroke="#fff" opacity=".42" stroke-width="3"/>
          <path d="M182 47 h20 m-20 14 h20 m-20 14 h20 m-20 14 h20 m-20 14 h20" opacity=".46" stroke="#4e7185"/>
          <path d="M230 43 v72" stroke="#718c94" stroke-width="12" stroke-linecap="round"/>
          <circle cx="230" cy="118" r="10" fill="#bf6147"/>
          <path data-water-mercury d="M230 113 V90" stroke="#bf6147" stroke-width="5" stroke-linecap="round"/>
          <path d="M243 49 h8 m-8 20 h8 m-8 20 h8 m-8 20 h8" stroke="#71919a" stroke-width="2"/>
          <circle cx="229" cy="158" r="4" fill="#dabc79"/>
        </svg>
        <div class="q-water-tools" role="group" aria-label="لوح التسخين والتبريد">
          <button type="button" class="btn secondary" data-heat="-1" aria-pressed="false">برّد</button>
          <button type="button" class="btn secondary" data-heat="0" aria-pressed="true">أوقف</button>
          <button type="button" class="btn secondary" data-heat="1" aria-pressed="false">سخّن</button>
        </div>
      </div>
      <div class="q-water-close">
        <span class="q-water-label">تكبير جزيئات الماء</span>
        <canvas data-water-motion width="308" height="174" role="img" aria-label="نموذج تقريبي لحركة جزيئات الماء"></canvas>
        <button type="button" class="btn secondary" data-water-pause aria-pressed="false">أوقف حركة الجزيئات</button>
      </div>
    </div>
    <details class="q-water-details"><summary>معلومات علمية</summary>
      <p>يمثّل الوعاء عينة مغلقة من الماء النقي مع ضغط قريب من الضغط الجوي. المواضع والسرعات مكبّرة لأغراض التوضيح. عند الصفر أو المئة يمكن أن تجتمع حالتان، وتحدّد الطاقة نسبتيهما.</p>
      <p>يحدث التبخّر من سطح الماء دون غليان أيضًا. يُظهر الرسم الغليان في كامل السائل، ولا يحسب التبخّر السطحي. بخار الماء نفسه لا يُرى؛ السحابة البيضاء قطرات ماء دقيقة.</p>
      <svg data-water-chart class="q-lab-visual" viewBox="0 0 286 129" role="img" aria-label="الحرارة ثابتة أثناء الانصهار والغليان">
        <path d="M25 8V104H271" class="axis" fill="none"/>
        <polyline points="${curve}" class="trace" fill="none"/>
        <circle data-water-dot cx="25" cy="100" r="4" class="highlight"/>
        <text x="22" y="89" text-anchor="end">٠</text><text x="22" y="27" text-anchor="end">١٠٠</text>
        <text x="150" y="124" text-anchor="middle">الطاقة المضافة</text>
      </svg>
    </details>
  </div>`;
}
export function mountWater(host,temperature,num,changed){
  const root=host.querySelector('[data-water]');
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const ice=root.querySelector('[data-water-ice]'),fluid=root.querySelector('[data-water-fluid]');
  const tube=root.querySelector('[data-water-mercury]'),plate=root.querySelector('[data-water-plate]');
  const dot=root.querySelector('[data-water-dot]'),pause=root.querySelector('[data-water-pause]');
  const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  const particles=seeds.map(([x,y])=>({x:14+280*x,y:12+148*y}));
  let energy=energyForTemperature(temperature),state=waterState(energy);
  let active=false,paused=motionQuery.matches,mode=0,clock=0,frame=0,previous=null;
  let signature='',initialized=false;
  function paint(dt){
    if(!ctx)return;
    const density=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==WIDTH*density||canvas.height!==HEIGHT*density){
      canvas.width=WIDTH*density;canvas.height=HEIGHT*density;
    }
    ctx.setTransform(density,0,0,density,0,0);
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    const floor=162;
    const speed=Math.sqrt((273.15+state.temperature)/273.15);
    particles.forEach((p,i)=>{
      const [a,b]=seeds[i],phase=moleculePhase(i,COUNT,state);
      let x,y;
      if(phase==='ice'){
        // A schematic open lattice, not a crystal projection.
        const rank=i,row=Math.floor(rank/8),col=rank%8;
        x=80+col*18+(row%2)*9+(paused?0:1.25*speed*Math.sin(clock*15+a*30));
        y=floor-row*19+(paused?0:1.25*speed*Math.sin(clock*18+b*30));
      } else if(phase==='liquid'){
        const t=paused?0:clock*.46*speed;
        x=36+237*bounce(a*2+t*(.6+b));y=103+59*bounce(b*2+t*(.9+a));
      } else{
        const t=paused?0:clock*.88*speed;
        x=14+280*bounce(a*2+t*(.7+b));y=13+148*bounce(b*2+t*(.9+a));
      }
      const step=initialized&&active&&!paused?1-Math.exp(-dt*16):1;
      p.x+=(x-p.x)*step;p.y+=(y-p.y)*step;
      ctx.beginPath();ctx.arc(p.x,p.y,3.35,0,Math.PI*2);
      ctx.fillStyle='#70d2e4';ctx.fill();ctx.strokeStyle='#245469';ctx.lineWidth=1;ctx.stroke();
    });
    initialized=true;
  }
  function render(force=false){
    state=waterState(energy);
    const t=Math.round(state.temperature);
    fluid.setAttribute('opacity',(.76*state.liquid).toFixed(3));
    fluid.setAttribute('y',131-26*state.liquid);
    fluid.setAttribute('height',26*state.liquid);
    ice.setAttribute('opacity',state.ice.toFixed(3));
    tube.setAttribute('d','M230 113 V'+(113-(t+20)*.50));
    dot.setAttribute('cx',chartX(state.energy));
    dot.setAttribute('cy',chartY(state.temperature));
    const key=[t,state.phase,Math.round(state.liquid*10),Math.round(state.gas*10)].join(':');
    if(key!==signature||force){
      signature=key;
      root.dataset.phase=state.phase;
      root.dataset.temperature=t;
      changed(state);
    }
  }
  function request(){
    if(active&&!frame&&(!paused||mode))frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!active||!canvas.isConnected){previous=null;return;}
    const dt=previous===null?0:Math.min(.05,(now-previous)/1000);
    previous=now;
    if(!paused)clock+=dt;
    if(mode){
      // Fixed, accelerated heat input/output. The model does not prescribe temperature.
      energy=clamp(energy+mode*285*dt,...energyBounds);
      if(energy===energyBounds[0]||energy===energyBounds[1])setMode(0);
      render();
    }
    paint(dt);
    request();
  }
  function setMode(value){
    mode=value;
    for(const button of root.querySelectorAll('[data-heat]'))button.setAttribute('aria-pressed',Number(button.dataset.heat)===mode);
    plate.setAttribute('fill',mode>0?'#e29359':mode<0?'#6dc0da':'#899ba2');
    request();
  }
  function pauseMotion(value){
    paused=value;
    pause.textContent=paused?'شغّل حركة الجزيئات':'أوقف حركة الجزيئات';
    pause.setAttribute('aria-pressed',paused);
    paint(0);
    request();
  }
  root.addEventListener('click',event=>{
    const heat=event.target.closest('[data-heat]');
    if(heat)setMode(Number(heat.dataset.heat));
  });
  pause.onclick=()=>pauseMotion(!paused);
  pauseMotion(paused);
  return {
    setActive(next){
      active=next;previous=null;
      if(!next){cancelAnimationFrame(frame);frame=0;setMode(0);return;}
      render(true);paint(0);request();
    },
    setTemperature(t){setMode(0);energy=energyForTemperature(t);render();paint(1/60);},
    restore(q){setMode(0);energy=q;render(true);paint(1/60);},
    reset(t){clock=0;initialized=false;this.setTemperature(t);},
    sample:()=>state,
    reading(snapshot){
      const t=num(Math.round(snapshot.temperature));
      const portions=snapshot.ice&&snapshot.liquid?' · الماء السائل '+num(Math.round(snapshot.liquid*100))+'٪':
        snapshot.liquid&&snapshot.gas?' · البخار '+num(Math.round(snapshot.gas*100))+'٪':'';
      return t+' °س · '+snapshot.phase+portions;
    }
  };
}
