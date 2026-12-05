(() => {
  const cues={
    gem:[980,1320], collision:[118,57], correct:[523,659,784],
    wrong:[330,247], stage:[392,523,659], win:[523,659,784,1047], loss:[294,220,147]
  };
  const preference='bahrain-drive-v1:audio';
  function create(storage) {
    let enabled=true,context,master,engine,pulse,filter,road,roadGain,driveGain,compressor;
    let resumeAt=-Infinity,interruptedAt=null,allowed=true,driving=false,speed=0,pedal=0,voice=[];
    try { enabled=storage.getItem(preference)!=='off'; } catch {}
    const smooth=(param,value,time,delay=.07)=>param.setTargetAtTime(value,time,delay);
    function initialise() {
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio) return false;
      context=new Audio();
      master=context.createGain();
      compressor=context.createDynamicsCompressor();
      compressor.threshold.value=-14;
      master.gain.value=enabled&&allowed ? .55 : 0;
      master.connect(compressor).connect(context.destination);
      driveGain=context.createGain();
      driveGain.gain.value=0;
      driveGain.connect(master);
      filter=context.createBiquadFilter();
      filter.type='lowpass';
      filter.frequency.value=200;
      filter.connect(driveGain);
      engine=context.createOscillator();
      engine.frequency.value=31;
      engine.setPeriodicWave(context.createPeriodicWave(
        new Float32Array([0,0,0,0,0,0,0]),
        new Float32Array([0,1,.56,.31,.17,.18,.07])));
      engine.connect(filter);
      pulse=context.createOscillator();
      pulse.type='triangle';
      pulse.frequency.value=62;
      const pulseGain=context.createGain();
      pulseGain.gain.value=.22;
      pulse.connect(pulseGain).connect(filter);
      const noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
      const data=noise.getChannelData(0);
      let seed=0x4999;
      for(let i=0;i<data.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[i]=seed/2147483648-1;
      }
      road=context.createBufferSource();
      road.buffer=noise;
      road.loop=true;
      const roadFilter=context.createBiquadFilter();
      roadFilter.type='bandpass';
      roadFilter.frequency.value=1150;
      roadFilter.Q.value=.5;
      roadGain=context.createGain();
      roadGain.gain.value=0;
      road.connect(roadFilter).connect(roadGain).connect(driveGain);
      engine.start(); pulse.start(); road.start();
      sync();
      return true;
    }
    function unlock() {
      if(!enabled||!allowed||document.hidden) return;
      try {
        if(context?.state==='interrupted'){
          interruptedAt??=performance.now();
          if(performance.now()-interruptedAt>1500){
            clearCue();
            master.disconnect();
            compressor.disconnect();
            context.close().catch(()=>{});
            context=null;
            resumeAt=-Infinity;
            interruptedAt=null;
          }
        }else interruptedAt=null;
        if((!context||context.state==='closed')&&!initialise()) return;
        if(context.state!=='running'&&performance.now()-resumeAt>180) {
          resumeAt=performance.now();
          // Call resume inside the gesture. Safari can leave the promise pending when interrupted.
          const current=context;
          current.resume().then(()=>{if(context===current)sync();},()=>{});
        }
        sync();
      } catch {}
    }
    function sync() {
      if(!context||context.state==='closed'||!driveGain) return;
      const t=context.currentTime;
      const audible=enabled&&allowed&&!document.hidden;
      smooth(master.gain,audible ? .55 : 0,t,.018);
      smooth(driveGain.gain,audible&&driving ? .043+speed*.048+Math.max(pedal,0)*.018 : 0,t,.031);
      smooth(engine.frequency,31+speed*77+Math.max(0,pedal)*10,t);
      smooth(pulse.frequency,62+speed*147,t);
      smooth(filter.frequency,145+speed*385+Math.max(0,pedal)*145,t);
      smooth(roadGain.gain,pedal<0 ? .13+speed*.34 : speed*.12,t,.075);
    }
    function clearCue(){
      for(const node of voice) try { node.stop(); } catch {}
      voice=[];
    }
    function play(name) {
      const notes=cues[name];
      if(!notes||!enabled||!allowed||document.hidden||context?.state!=='running') return;
      clearCue();
      const beat=name==='gem' ? .052 : .095;
      notes.forEach((frequency,i)=>{
        const t=context.currentTime+.006+beat*i;
        const tone=context.createOscillator(), gain=context.createGain();
        const duration=i===notes.length-1 ? .16 : .10;
        tone.type=name==='collision'?'sawtooth':'triangle';
        tone.frequency.setValueAtTime(frequency,t);
        if(name==='collision') tone.frequency.exponentialRampToValueAtTime(frequency*.64,t+duration);
        gain.gain.setValueAtTime(.001,t);
        gain.gain.linearRampToValueAtTime(name==='collision' ? .10 : .095,t+.012);
        gain.gain.exponentialRampToValueAtTime(.001,t+duration);
        tone.connect(gain).connect(master);
        tone.start(t);tone.stop(t+duration+.015);
        voice.push(tone);
        tone.onended=()=>{tone.disconnect();gain.disconnect();voice=voice.filter(node=>node!==tone);};
      });
    }
    return Object.freeze({
      unlock,play,enabled:()=>enabled,
      setEnabled(value){enabled=value;try{storage.setItem(preference,value?'on':'off');}catch{}if(!value)clearCue();sync();},
      setAvailable(value){if(allowed===value)return;allowed=value;if(!value)clearCue();sync();},
      drive(on,rpm=0,input=0){
        rpm=Math.max(0,Math.min(1,rpm));
        if(driving===on&&speed===rpm&&pedal===input)return;
        driving=on;speed=rpm;pedal=input;sync();
      }
    });
  }
  globalThis.QabasDriveAudio=Object.freeze({create});
})();
