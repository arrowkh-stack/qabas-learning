export function wireDirectTools(host,settings,spec,update) {
  let gesture,suppressClick;
  function point(event,svg) {
    const transform=svg.getScreenCTM();
    return transform?new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse()):null;
  }
  function apply(index,value) {
    const [,min,max,step]=spec[index];
    const next=Math.min(max,Math.max(min,min+Math.round((value-min)/step)*step));
    if(next===Number(settings[index].value))return false;
    settings[index].value=next;
    return true;
  }
  function slide(event){
    const p=point(event,gesture.svg);
    if(!p)return;
    const {index,axis,origin,scale,pair}=gesture;
    if(pair){
      const [x,y,scaleX,scaleY]=pair;
      const horizontal=apply(0,(p.x-x)/scaleX);
      const vertical=apply(1,(p.y-y)/scaleY);
      if(horizontal||vertical)update();
      return;
    }
    if(axis==='clock'){
      const angle=Math.atan2(p.x-origin,scale-p.y);
      if(gesture.previous!==undefined){
        const turn=Math.atan2(Math.sin(angle-gesture.previous),Math.cos(angle-gesture.previous));
        const [,min,max]=spec[index];
        gesture.value=Math.min(max,Math.max(min,gesture.value+turn*30/Math.PI));
        if(apply(index,gesture.value))update();
      }
      gesture.previous=angle;
      return;
    }
    const raw=axis==='angle'?Math.atan2(139-p.y,p.x-160)*180/Math.PI:(p[axis]-origin)/scale;
    if(apply(index,raw))update();
  }
  host.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    suppressClick=undefined;
    const target=event.target.closest('[data-direct-axis],[data-direct-pair],button[data-dose]');
    if(!target||target.disabled)return;
    if(target.hasAttribute('data-dose')){
      gesture={id:event.pointerId,dose:Number(target.dataset.dose),button:target,startX:event.clientX,startY:event.clientY};
      host.dataset.dosing='ready';
      target.setPointerCapture(event.pointerId);
      return;
    }
    const [index,axis,origin,scale]=(target.dataset.directAxis||'0:point').split(':');
    gesture={id:event.pointerId,axis,index:Number(index),origin:Number(origin),scale:Number(scale),svg:target.ownerSVGElement,value:Number(settings[index].value),
      pair:target.dataset.directPair?.split(':').map(Number)};
    host.setPointerCapture(event.pointerId);
    slide(event);
  });
  host.addEventListener('pointermove',event=>{
    if(gesture?.id!==event.pointerId)return;
    if(gesture.axis)slide(event);
    else {
      gesture.moved ||= Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)>8;
      if(gesture.moved){
        const target=host.ownerDocument.elementFromPoint(event.clientX,event.clientY);
        host.dataset.dosing=target?.closest('[data-dose-target]')?'over':'ready';
      }
    }
  });
  host.addEventListener('touchmove',event=>{
    if(gesture?.axis&&event.cancelable)event.preventDefault();
  },{passive:false});
  host.addEventListener('pointerup',event=>{
    if(gesture?.id!==event.pointerId)return;
    if(gesture.axis){slide(event);return;}
    const {dose,moved,button}=gesture;
    if(!moved)return;
    const target=host.ownerDocument.elementFromPoint(event.clientX,event.clientY);
    if(target?.closest('[data-dose-target]')&&apply(dose,Number(settings[dose].value)+spec[dose][3]))update();
    suppressClick=button;
  });
  host.addEventListener('lostpointercapture',()=>{
    gesture=undefined;
    delete host.dataset.dosing;
  });
  host.addEventListener('click',event=>{
    if(event.detail>0&&suppressClick&&event.target.closest('button[data-dose]')===suppressClick){
      suppressClick=undefined;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
}
