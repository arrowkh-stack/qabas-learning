let context;
export function wireLabSound(toggle) {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return ()=>{};
  toggle.hidden=false;
  let enabled=false;
  const key='qabas-lab-sound';
  try{enabled=localStorage.getItem(key)==='on';}catch{}
  function render(){
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.textContent=enabled?'أوقف صوت تسجيل الملاحظة':'فعّل صوت تسجيل الملاحظة';
  }
  render();
  toggle.onclick=()=>{
    enabled=!enabled;
    try{localStorage.setItem(key,enabled?'on':'off');}catch{}
    if(enabled){
      try{context??=new Audio();void context.resume().catch(()=>{});}catch{}
    }else if(context?.state==='running')void context.suspend().catch(()=>{});
    render();
  };
  return async ()=>{
    if(!enabled)return;
    try{
      context??=new Audio();
      await context.resume();
      if(!enabled||!toggle.isConnected)return;
      const at=context.currentTime,tone=context.createOscillator(),volume=context.createGain();
      tone.frequency.setValueAtTime(620,at);
      tone.frequency.exponentialRampToValueAtTime(740,at+.095);
      volume.gain.setValueAtTime(.001,at);
      volume.gain.exponentialRampToValueAtTime(.045,at+.015);
      volume.gain.exponentialRampToValueAtTime(.001,at+.13);
      tone.connect(volume).connect(context.destination);
      tone.onended=()=>{tone.disconnect();volume.disconnect();};
      tone.start(at);
      tone.stop(at+.14);
    }catch{}
  };
}
