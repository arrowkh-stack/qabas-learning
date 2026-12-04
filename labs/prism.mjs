const angles=24;
const turn=(value)=>((value%angles)+angles)%angles;

export function prismDiagram({length,width,height},{rotation=2,separated=false,focusModel=false}={},num) {
  const theta=Math.PI*2*rotation/angles;
  const sin=Math.sin(theta),cos=Math.cos(theta);
  const dx=sin>=0?1:-1,dy=cos>=0?1:-1;
  const cube=18,gap=separated?0.54:0;
  const groundZ=-(height+gap*(height-1))/2;
  const project=([x,y,z])=>{
    const xx=x-length/2,yy=y-width/2;
    return [160+cube*(xx*cos-yy*sin),100+cube*(0.47*(xx*sin+yy*cos)-z)];
  };
  const faces=[];
  function face(points,tone) {
    const depth=points.reduce((sum,[x,y,z])=>sum+x*sin+y*cos+z*.47,0);
    const polygon=points.map(point=>project(point).map(value=>value.toFixed(2)).join(',')).join(' ');
    faces.push({depth,polygon,tone});
  }
  for(let k=0;k<height;k++) {
    const z=groundZ+k*(1+gap),top=z+1;
    for(let i=0;i<length;i++) {
      for(let j=0;j<width;j++) {
        if (separated||k===height-1) face([[i,j,top],[i+1,j,top],[i+1,j+1,top],[i,j+1,top]],'top');
        if(i===(dx>0?length-1:0)) {
          const x=i+(dx>0?1:0);
          face([[x,j,z],[x,j+1,z],[x,j+1,top],[x,j,top]],'side');
        }
        if(j===(dy>0?width-1:0)) {
          const y=j+(dy>0?1:0);
          face([[i,y,z],[i+1,y,z],[i+1,y,top],[i,y,top]],'front');
        }
      }
    }
  }
  const drawing=faces.sort((a,b)=>a.depth-b.depth)
    .map(({polygon,tone})=>`<polygon points="${polygon}" class="q-lab-prism-${tone}"/>`).join('');
  return `<div class="q-lab-prism">
    <svg class="q-lab-prism-view q-lab-visual" viewBox="${focusModel?'83 45 154 110':'0 0 320 200'}" aria-hidden="true">${drawing}</svg>
    <div class="q-lab-prism-count">عدد الطبقات ${num(height)} · مكعبات الطبقة ${num(length*width)}</div>
    <div class="q-lab-slides" role="group" aria-label="عرض المنشور">
      <button type="button" class="btn secondary" data-prism="back">دوّر يمينًا</button>
      <button type="button" class="btn secondary" data-prism="forward">دوّر يسارًا</button>
      <button type="button" class="btn secondary" data-prism="layers" aria-pressed="${separated}">${separated?'ركّب الطبقات':'افصل الطبقات'}</button>
    </div>
  </div>`;
}

export function showPrismAction(view,action) {
  if(action==='layers') view.separated=!view.separated;
  else view.rotation=turn(view.rotation+(action==='forward'?1:-1));
}
