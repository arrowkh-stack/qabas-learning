export function wavePath(wavelength,offset=0){
  return Array.from({length:145},(_,i)=>{
    const x=i/6,px=28+266*x/24;
    const y=79-31*Math.cos(2*Math.PI*(x-wavelength/4-offset)/wavelength);
    return (i?'L':'M')+px.toFixed(2)+' '+y.toFixed(2);
  }).join(' ');
}
export function mountWave(visual,button,refresh){
  let active=false,running=false,last=0,frame=0,offset=0,wavelength=6;
  const stop=()=>{
    running=false;
    last=0;cancelAnimationFrame(frame);frame=0;
    visual.classList.remove('q-wave-moving');
    button.textContent='شغّل الموجة';
    button.setAttribute('aria-pressed','false');
  };
  function tick(now){
    if(!active||!visual.isConnected){stop();return;}
    if(last)offset=(offset+3*Math.min(.05,(now-last)/1000))%24; // a 4× slower view of 12 m/s
    last=now;
    visual.querySelector('[data-wave-trace]')?.setAttribute('d',wavePath(wavelength,offset));
    frame=requestAnimationFrame(tick);
  }
  button.onclick=()=>{
    if(running){stop();refresh();return;}
    running=true;last=0;button.textContent='أوقف الموجة';
    button.setAttribute('aria-pressed','true');
    visual.classList.add('q-wave-moving');
    frame=requestAnimationFrame(tick);
  };
  return {offset:()=>offset,setWavelength(v){wavelength=v;},setActive(next){active=next;if(!next)stop();},
    ruler(open){if(open)stop();button.disabled=open;},reset(){stop();offset=0;}};
}
