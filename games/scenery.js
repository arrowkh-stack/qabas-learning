/* Decorative canvas layer. Stage controls, colliders, and game timers never depend on image loading. */
(() => {
  const root=new URL('../assets/visual-v2/places/',document.currentScript.src);
  const places={0:'bahrain-fort.webp',2:'pearling-coast.webp'};
  const images=new Map();
  function scene(stage){
    if(!Object.hasOwn(places,stage))return null;
    if(!images.has(stage)){
      const img=new Image();
      img.decoding='async';
      img.src=new URL(places[stage],root).href;
      images.set(stage,img);
    }
    const img=images.get(stage);
    return img.complete&&img.naturalWidth>0?img:null;
  }
  function paint(ctx,stage,width,height,ground){
    const img=scene(stage);
    if(!img)return false;
    if(stage===0){
      const h=Math.min(height*.75,width*.24);
      const w=h*img.naturalWidth/img.naturalHeight;
      const x=width*.58,y=(height-h)/2;
      ctx.save();
      ctx.fillStyle='#665744';
      for(const offset of [w*.17,w*.83])ctx.fillRect(x+offset-3,y+h,6,height-y-h);
      ctx.fillStyle='#f2dfbc';
      ctx.fillRect(x-4,y-4,w+8,h+8);
      ctx.drawImage(img,x,y,w,h);
      ctx.restore();
      return true;
    }
    const crop=Math.min(img.naturalHeight, img.naturalWidth*height/width);
    const top=(img.naturalHeight-crop)*.38;
    ctx.drawImage(img,0,top,img.naturalWidth,crop,0,0,width,height);
    if(ground){
      ctx.save();
      const fade=ctx.createLinearGradient(0,height*.8,0,height);
      fade.addColorStop(0,'transparent');
      fade.addColorStop(1,ground);
      ctx.fillStyle=fade;
      ctx.fillRect(0,height*.8,width,height*.2);
      ctx.restore();
    }
    return true;
  }
  globalThis.QabasGameScenery=Object.freeze({paint});
})();
