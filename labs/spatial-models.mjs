import {turtleGeometry} from './spatial-turtle.mjs';

const gold=[0.94,0.69,0.29], teal=[0.20,0.64,0.63], sky=[0.37,0.64,0.82];
const subtract=(a,b)=>a.map((value,index)=>value-b[index]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=vector=>{const length=Math.hypot(...vector)||1;return vector.map(value=>value/length);};

function geometry() {
  const triangles=[],edges=[];
  const vertex=(target,point,normal,color)=>target.push(...point,...normal,...color);
  function face(points,color,{outline=true,normals}={}) {
    const normal=unit(cross(subtract(points[1],points[0]),subtract(points[2],points[0])));
    for(let i=1;i<points.length-1;i++) {
      for(const n of [0,i,i+1]) vertex(triangles,points[n],normals?.[n]??normal,color);
    }
    if(outline) {
      points.forEach((point,i)=>line(point,points[(i+1)%points.length]));
    }
  }
  function line(a,b,color=[0.12,0.26,0.29]) {
    vertex(edges,a,[0,0,0],color);
    vertex(edges,b,[0,0,0],color);
  }
  return {face,line,triangles,edges};
}
function box(mesh,[x,y,z],[X,Y,Z],color) {
  const a=[x,y,z],b=[X,y,z],c=[X,Y,z],d=[x,Y,z];
  const e=[x,y,Z],f=[X,y,Z],g=[X,Y,Z],h=[x,Y,Z];
  for(const points of [[a,d,c,b],[e,f,g,h],[a,b,f,e],[b,c,g,f],[c,d,h,g],[d,a,e,h]]) mesh.face(points,color);
}
function radial(radius,z,n,index) {
  const a=2*Math.PI*index/n;
  return [radius*Math.cos(a),radius*Math.sin(a),z];
}
function ring(mesh,radius,z,n){
  const points=Array.from({length:n},(_,i)=>radial(radius,z,n,i));
  points.forEach((point,i)=>mesh.line(point,points[(i+1)%n]));
  return points;
}
function pointed(mesh,length,height,circular) {
  const tip=[0,0,height/2],z=-height/2;
  const r=length/2;
  const base=circular?ring(mesh,length,z,64):[[-r,-r,z],[r,-r,z],[r,r,z],[-r,r,z]];
  for(const [i,a] of base.entries()){
    const b=base[(i+1)%base.length];
    const normals=circular?[unit([a[0],a[1],length*length/height]),unit([b[0],b[1],length*length/height]),
      unit([a[0]+b[0],a[1]+b[1],2*length*length/height])]:undefined;
    mesh.face([a,b,tip],circular?sky:gold,{outline:!circular,normals});
  }
  mesh.face([...base].reverse(),teal,{outline:!circular});
}
function column(mesh,radius,height){
  const lower=ring(mesh,radius,-height/2,64),upper=ring(mesh,radius,height/2,64);
  lower.forEach((a,i)=>{
    const j=(i+1)%lower.length,b=lower[j];
    const n1=unit([a[0],a[1],0]),n2=unit([b[0],b[1],0]);
    mesh.face([a,b,upper[j],upper[i]],sky,{outline:false,normals:[n1,n2,n2,n1]});
  });
  mesh.face([...lower].reverse(),teal,{outline:false});
  mesh.face(upper,teal,{outline:false});
}
function ball(mesh,radius,cut){
  const bands=24,slices=48,extent=cut?Math.PI/2:Math.PI;
  const point=(i,j)=>{
    const theta=extent*i/bands,az=2*Math.PI*j/slices;
    return [radius*Math.sin(theta)*Math.cos(az),radius*Math.sin(theta)*Math.sin(az),radius*Math.cos(theta)];
  };
  for(let i=0;i<bands;i++) for(let j=0;j<slices;j++){
    const quad=[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
    mesh.face(i===0?[quad[0],quad[1],quad[2]]:quad,sky,{outline:false,normals:quad.map(unit)});
  }
  if(cut){
    mesh.face(ring(mesh,radius,0,slices).reverse(),gold,{outline:false});
    mesh.line([0,0,-0.01],[radius,0,-0.01],[0.12,0.26,0.29]);
  }
}
function unitLayers(mesh,{length,width,height},{separated=false,layer=-1}){
  const gap=separated?.48:0;
  const bottom=-(height+gap*(height-1))/2;
  for(let k=0;k<height;k++){
    if(layer!==-1&&k!==layer)continue;
    const z=bottom+k*(1+gap);
    const color=k%2===0?gold:sky;
    for(let i=0;i<length;i++) for(let j=0;j<width;j++){
      const x=i-length/2,y=j-width/2;
      box(mesh,[x+.008,y+.008,z+.008],[x+.992,y+.992,z+.992],color);
    }
  }
}
export const spatialLabs=['volume','cube-measure','solid-parts','pyramid-cone','surface-net','measure-sphere','matter-properties','habitat-adaptation'];
export function buildSpatialModel(id,state,view={}) {
  const mesh=geometry();
  let dimensions,center=[0,0,0],pieces=1;
  if(id==='volume'||id==='cube-measure'){
    unitLayers(mesh,state,view);
    const {length,width,height}=state;
    const stack=height+(view.separated?.48*(height-1):0);
    dimensions=[length,width,stack];
    pieces=length*width*(view.layer>=0?1:height);
    if(view.layer>=0)center=[0,0,-stack/2+view.layer*(view.separated?1.48:1)+.5];
  } else if(id==='solid-parts') {
    if(state.index===0)box(mesh,[-1,-1,-1],[1,1,1],gold);
    else if(state.index===1){
      const a=[-1,-1,-1],b=[1,-1,-1],c=[0,-1,1],d=[-1,1,-1],e=[1,1,-1],f=[0,1,1];
      for(const face of [[a,b,c],[d,f,e],[a,d,e,b],[a,c,f,d],[b,e,f,c]]) mesh.face(face,teal);
    } else pointed(mesh,2,2.4,false);
    dimensions=[2,2,2.4];
  } else if(id==='pyramid-cone'){
    const {length,height,shape}=state;
    pointed(mesh,length,height,Boolean(shape));
    dimensions=[shape?length*2:length,shape?length*2:length,height];
  } else if(id==='surface-net'){
    const {base,height,shape}=state;
    if(shape)column(mesh,base,height);
    else box(mesh,[-base/2,-1,-height/2],[base/2,1,height/2],gold);
    dimensions=shape?[2*base,2*base,height]:[base,2,height];
  } else if(id==='measure-sphere'){
    ball(mesh,state.radius,view.cut);
    dimensions=Array(3).fill(2*state.radius);
  } else if(id==='matter-properties'){
    const half=Math.cbrt(state.volume)/2;
    box(mesh,[-half,-half,-half],[half,half,half],state.sample===0?gold:teal);
    dimensions=Array(3).fill(2*half);
  } else if(id==='habitat-adaptation'){
    turtleGeometry(mesh,state.index);
    dimensions=[4.24,4.32,1.1];
  } else return null;
  return {...mesh,dimensions,center,pieces};
}
