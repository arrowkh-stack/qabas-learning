export const movingLabs=['uniform-motion','constant-acceleration','surface-friction'];
const deceleration=[1,2,4];
const trackLength={'uniform-motion':30,'constant-acceleration':90,'surface-friction':32};

export function motionAt(id,result,time) {
  if(!movingLabs.includes(id))return null;
  if(id==='surface-friction'){
    const braking=deceleration[result.surface];
    const stop=result.speed/braking;
    const t=Math.min(stop,Math.max(0,time));
    return {time:t,distance:result.speed*t-braking*t*t/2,speed:Math.max(0,result.speed-braking*t),stop};
  }
  const stop=result.t,t=Math.min(stop,Math.max(0,time));
  if(id==='uniform-motion')return {time:t,distance:result.speed*t,speed:result.speed,stop};
  return {time:t,distance:result.a*t*t/2,speed:result.a*t,stop};
}
export function motionMarkup(id) {
  if(!movingLabs.includes(id))return '';
  return `<div class="q-motion" data-motion-timeline>
    <svg viewBox="0 0 300 74" aria-hidden="true">
      <path d="M24 52H280" fill="none" stroke="#779199" stroke-width="6" stroke-linecap="round"/>
      <path d="M24 58v7m64-7v7m64-7v7m64-7v7m64-7v7" stroke="#779199"/>
      <g data-motion-object><rect x="-14" y="29" width="28" height="17" rx="4" fill="#27827b" stroke="#1b494d"/>
        <circle cx="-7" cy="49" r="3.6" fill="#203840"/><circle cx="7" cy="49" r="3.6" fill="#203840"/></g>
    </svg>
    <p class="q-motion-scale">طول المسار <span data-motion-track></span> م</p>
    <output data-motion-readout></output>
    <div class="q-motion-actions">
      <button type="button" class="btn secondary" data-motion-play>شغّل الحركة</button>
      <button type="button" class="btn secondary" data-motion-step>قدّم الزمن خطوة</button>
      <button type="button" class="btn secondary" data-motion-reset>أعد الجسم إلى البداية</button>
    </div>
  </div>`;
}
export function mountMotion(host,id,num) {
  const play=host.querySelector('[data-motion-play]'),object=host.querySelector('[data-motion-object]');
  const output=host.querySelector('[data-motion-readout]');
  const length=trackLength[id];
  host.querySelector('[data-motion-track]').textContent=num(length);
  let state,time=0,last=0,frame=0,running=false,active=false;
  function show(){
    if(!state)return;
    const q=motionAt(id,state,time);
    time=q.time;
    object.setAttribute('transform','translate('+(24+256*q.distance/length)+' 0)');
    output.textContent='الزمن '+num(q.time)+' ث · المسافة '+num(q.distance)+' م · السرعة '+num(q.speed)+' م/ث';
    host.dataset.motionTime=q.time.toFixed(2);
    return q;
  }
  function stop(){
    running=false;last=0;cancelAnimationFrame(frame);frame=0;
    play.textContent='شغّل الحركة';
  }
  function tick(now){
    if(!active||!host.isConnected){stop();return;}
    if(last)time+=Math.min(.05,(now-last)/1000);
    last=now;
    const current=show();
    if(current.time>=current.stop){stop();return;}
    frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>{
    if(!state)return;
    if(running){stop();return;}
    if(time>=motionAt(id,state,time).stop)time=0;
    running=true;play.textContent='أوقف الحركة';frame=requestAnimationFrame(tick);
  };
  host.querySelector('[data-motion-step]').onclick=()=>{if(state){stop();time+=.5;show();}};
  host.querySelector('[data-motion-reset]').onclick=()=>{stop();time=0;show();};
  return {setState(next){state=next;show();},setActive(next){active=next;if(!next)stop();},reset(){stop();time=0;show();}};
}
