import {buildSpatialModel} from './spatial-models.mjs';
import {createRenderer} from './spatial-renderer.mjs';

const home={yaw:.73,pitch:.48,zoom:1,separated:false,layer:-1,cut:false};
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));

export function mountSpatial(host,fallback,id,num,setControl) {
  const stack=id==='volume'||id==='cube-measure';
  const sphere=id==='measure-sphere';
  const turtle=id==='habitat-adaptation';
  const compareNet=id==='surface-net';
  let active=!compareNet&&!turtle;
  const opening=turtle?{...home,yaw:.31,pitch:.99,zoom:1.29}:home;
  let view={...opening},state,model,frame,drag,renderer;
  const choices=stack?`<button class="btn secondary" data-space="separate">افصل الطبقات</button>
    <button class="btn secondary" data-space="add">أضف طبقة</button>
    <button class="btn secondary" data-space="remove">أزل طبقة</button>`:
    sphere?'<button class="btn secondary" data-space="cut">اعرض مقطعًا يمرّ بالمركز</button>':
    turtle?`<button class="btn secondary" data-feature="0">الزعانف الأمامية</button>
      <button class="btn secondary" data-feature="1">الزعانف الخلفية</button>
      <button class="btn secondary" data-feature="2">الدرع</button>`:'';
  host.innerHTML=`
    <button class="btn secondary q-lab-view-toggle" data-space="mode">${active?'اعرض الرسم الثنائي':'اعرض المجسّم'}</button>
    <div data-viewer>
      <canvas class="q-lab-canvas" tabindex="0" aria-label="مجسّم قابل للدوران. استخدم الأسهم للتدوير وعلامتي الجمع والطرح للتكبير والتصغير."></canvas>
      <p data-mesh-info aria-live="polite"></p>
      ${choices?'<div class="q-lab-spatial-actions">'+choices+'</div>':''}
      <details>
        <summary>زاوية العرض والتكبير</summary>
        <div class="q-lab-spatial-actions">
          <button class="btn secondary" data-space="left" aria-label="دوّر يسارًا">↶</button>
          <button class="btn secondary" data-space="right" aria-label="دوّر يمينًا">↷</button>
          <button class="btn secondary" data-space="up" aria-label="ارفع زاوية الرؤية">↑</button>
          <button class="btn secondary" data-space="down" aria-label="اخفض زاوية الرؤية">↓</button>
          <button class="btn secondary" data-space="closer" aria-label="كبّر المجسّم">+</button>
          <button class="btn secondary" data-space="farther" aria-label="صغّر المجسّم">−</button>
          <button class="btn secondary" data-space="home">أعد زاوية العرض</button>
        </div>
        ${stack?'<label>اعزل طبقة <select data-layer></select></label>':''}
      </details>
    </div>`;
  const find=selector=>host.querySelector(selector);
  const canvas=find('canvas'),viewer=find('[data-viewer]'),layer=find('[data-layer]');
  const mode=find('[data-space="mode"]');
  renderer=createRenderer(canvas);
  if(!renderer){host.replaceChildren();host.hidden=true;return null;}
  const request=()=>{
    if(!renderer||!active||!model||frame!==undefined)return;
    frame=requestAnimationFrame(()=>{
      frame=undefined;
      if(canvas.isConnected) renderer?.render(model,view);
    });
  };
  const show=()=>{
    viewer.hidden=!active||!renderer;
    fallback.hidden=!viewer.hidden;
    host.hidden=false;
    host.dataset.renderer=renderer?'webgl':'fallback';
    mode.disabled=!renderer;
    mode.textContent=viewer.hidden?'اعرض المجسّم':turtle?'اعرض الصورة الميدانية':'اعرض الرسم الثنائي';
    request();
  };
  function refresh(){
    if(!state)return;
    model=buildSpatialModel(id,state,view);
    canvas.dataset.pieces=model.pieces;
    find('[data-mesh-info]').textContent=turtle?'مجسّم تعليمي للأجزاء الخارجية · الأبعاد تقريبية':stack?`${num(model.pieces)} مكعبًا ظاهرًا · ${num(state.length*state.width)} في الطبقة الواحدة`:'';
    renderer?.upload(model);
    request();
  }
  function setState(next){
    state=next;
    if(turtle)for(const feature of host.querySelectorAll('[data-feature]'))feature.setAttribute('aria-pressed',Number(feature.dataset.feature)===next.index);
    if(stack){
      if(view.layer>=next.height)view.layer=-1;
      if(layer.options.length!==next.height+1){
        layer.replaceChildren(new Option('كل الطبقات','-1'));
        for(let i=0;i<next.height;i++) layer.add(new Option(`طبقة ${num(i+1)}`,i));
      }
      layer.value=view.layer;
      find('[data-space="add"]').disabled=next.height>=5;
      find('[data-space="remove"]').disabled=next.height<=1;
    }
    refresh();
  }
  const turn=(yaw,pitch)=>{view.yaw=(view.yaw+yaw)%(2*Math.PI);view.pitch=clamp(view.pitch+pitch,-1.35,1.35);request();};
  const zoom=delta=>{view.zoom=clamp(view.zoom*delta,.66,1.65);request();};
  function orient(action){
    const moves={left:[-.22,0],right:[.22,0],up:[0,.18],down:[0,-.18]};
    if(moves[action]) turn(...moves[action]);
    else if(action==='closer') zoom(1.13);
    else if(action==='farther') zoom(1/1.13);
    else if(action==='home'){const {yaw,pitch,zoom:initialZoom}=opening;Object.assign(view,{yaw,pitch,zoom:initialZoom});request();}
  }
  host.onclick=event=>{
    const feature=event.target.closest('[data-feature]');
    if(feature){setControl(0,Number(feature.dataset.feature));return;}
    const button=event.target.closest('[data-space]');
    if(!button)return;
    const action=button.dataset.space;
    if(action==='mode'){active=!active;show();}
    else if(action==='add'||action==='remove'){
      setControl(2,state.height+(action==='add'?1:-1));
      if(button.disabled) find(`[data-space="${action==='add'?'remove':'add'}"]`).focus();
    } else if(action==='separate'||action==='cut'){
      const prop=action==='separate'?'separated':'cut';
      view[prop]=!view[prop];
      button.setAttribute('aria-pressed',view[prop]);
      button.textContent=action==='separate'?(view.separated?'ركّب الطبقات':'افصل الطبقات'):(view.cut?'أعد الكرة كاملة':'اعرض مقطعًا يمرّ بالمركز');
      refresh();
    } else orient(action);
  };
  if(layer) layer.onchange=()=>{view.layer=Number(layer.value);refresh();};
  canvas.addEventListener('keydown',event=>{
    const actions={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'closer','=':'closer','-':'farther',Home:'home'};
    const action=actions[event.key];
    if(action){event.preventDefault();orient(action);}
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    drag=[event.clientX,event.clientY];
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag||!event.isPrimary)return;
    turn((event.clientX-drag[0])*.012,(event.clientY-drag[1])*.010);
    drag=[event.clientX,event.clientY];
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('wheel',event=>{
    if(document.activeElement!==canvas)return;
    event.preventDefault();
    zoom(event.deltaY<0?1.08:1/1.08);
  },{passive:false});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer=null;
    show();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer=createRenderer(canvas);
    if(model)renderer?.upload(model);
    show();
  });
  const size=new ResizeObserver(request);
  size.observe(canvas);
  const cleanup=new MutationObserver(()=>{
    if(host.isConnected)return;
    cleanup.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    renderer?.dispose();
  });
  cleanup.observe(document.body,{childList:true,subtree:true});
  show();
  return {setState,reset(){
    view={...opening};
    const separate=find('[data-space="separate"]');
    const cut=find('[data-space="cut"]');
    if(separate){separate.textContent='افصل الطبقات';separate.setAttribute('aria-pressed','false');}
    if(cut){cut.textContent='اعرض مقطعًا يمرّ بالمركز';cut.setAttribute('aria-pressed','false');}
    if(state)setState(state);
  }};
}
