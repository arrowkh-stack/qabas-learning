const tau=2*Math.PI;
const dark=[.28,.33,.20],horn=[.43,.40,.25],shell=[.50,.36,.19],belly=[.77,.71,.50],ink=[.065,.071,.047];
const mix=(color,amount)=>color.map(v=>Math.max(0,Math.min(1,v+amount)));
const unit=p=>{const r=Math.hypot(...p)||1;return p.map(v=>v/r);};

function shellSurface(mesh,selected) {
  const azimuth=64,rings=24;
  function surface(t,angle,top){
    const axis=Math.cos(angle);
    const width=1.16*(1+.09*axis-.08*axis*axis);
    const x=t*width*Math.sin(angle);
    const y=1.58*t*axis;
    const bulge=Math.pow(Math.max(0,1-t*t),.68);
    return [x,y,top?.56*bulge:-.23*bulge];
  }
  const point=(r,j,top)=>surface(r/rings,tau*j/azimuth,top);
  function lacquer([x,y],t,top){
    if(!top)return mix(belly,.014*Math.cos(16*y)*Math.sin(13*x));
    const central=Math.abs(x)<.32+.045*Math.cos(11*y);
    const divisions=central?[-.96,-.44,.08,.64]:[-.81,-.08,.67];
    const seam=divisions.some((v,i)=>Math.abs(y-v-.11*Math.cos(3*x+i))<.017)
      ||Math.abs(Math.abs(x)-(.32+.045*Math.cos(11*y)))<.017;
    const radiate=.045*Math.sin(27*x+19*y)*Math.cos(2*x-7*y);
    const ring=t>.89;
    if(seam&&!ring)return mix(shell,-.15);
    if(ring)return mix(horn,.14+.035*Math.sin(Math.atan2(x,y)*25));
    return mix(shell,radiate+(central?.065:0)+(selected?.10:0));
  }
  for(const top of [true,false])for(let r=0;r<rings;r++)for(let j=0;j<azimuth;j++){
    const a=point(r,j,top),b=point(r+1,j,top),c=point(r+1,j+1,top),d=point(r,j+1,top);
    const color=lacquer([(b[0]+c[0])/2,(b[1]+c[1])/2],r/rings,top);
    const quad=r===0?[a,c,b]:[a,d,c,b];
    const normals=quad.map(([x,y,z])=>unit([x/1.45,y/2.4,top?.37+z:-(.47-z)]));
    mesh.face(quad,color,{outline:false,normals});
  }
}
function skin(mesh,sections,color,pattern=true) {
  const sides=22;
  const rings=sections.map(([x,y,z,width,height],i)=>{
    const prev=sections[Math.max(0,i-1)],next=sections[Math.min(i+1,sections.length-1)];
    const dx=next[0]-prev[0],dy=next[1]-prev[1],norm=Math.hypot(dx,dy)||1;
    return Array.from({length:sides},(_,j)=>{
      const a=tau*j/sides,wide=Math.cos(a),up=Math.sin(a);
      const normal=[-dy/norm*wide,dx/norm*wide,up];
      return [[x+normal[0]*width,y+normal[1]*width,z+up*height],normal];
    });
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const n=(j+1)%sides;
    const patch=[rings[i-1][j],rings[i][j],rings[i][n],rings[i-1][n]];
    const stain=pattern?.049*Math.cos(i*1.8+j*1.3)+.027*Math.sin(j*2.7-i):0;
    mesh.face(patch.map(([p])=>p),mix(color,stain),{outline:false,normals:patch.map(([,normal])=>normal)});
  }
}
export function turtleGeometry(mesh,feature) {
  shellSurface(mesh,feature===2);
  const shoulder=[[.76,.83,-.07,.24,.12],[1.04,.76,-.08,.33,.12],[1.37,.61,-.12,.32,.09],
    [1.68,.35,-.20,.25,.07],[1.92,.06,-.28,.14,.05],[2.07,-.24,-.34,.015,.014]];
  const hip=[[.61,-1.05,-.07,.18,.10],[.87,-1.20,-.09,.26,.09],[1.06,-1.40,-.12,.24,.07],
    [1.11,-1.58,-.15,.17,.052],[1.04,-1.75,-.17,.03,.02]];
  for(const side of [-1,1])skin(mesh,hip.map(([x,...rest])=>[side*x,...rest]),feature===1?mix(horn,.19):dark);
  const first=mesh.triangles.length/9;
  for(const side of [-1,1])skin(mesh,shoulder.map(([x,...rest])=>[side*x,...rest]),feature===0?mix(horn,.19):dark);
  mesh.foreflippers=[first,mesh.triangles.length/9];
  skin(mesh,[[0,1.34,.01,.21,.12],[0,1.57,.04,.22,.135],[0,1.77,.11,.24,.19],
    [0,1.98,.13,.265,.21],[0,2.20,.108,.235,.163],[0,2.36,.075,.146,.080],[0,2.417,.039,.02,.019]],feature===3?mix(horn,.27):horn);
  for(const side of [-1,1]){
    skin(mesh,[[side*.236,2.09,.18,.012,.017],[side*.245,2.13,.181,.058,.045],
      [side*.237,2.18,.173,.009,.012]],ink,false);
    mesh.line([side*.172,2.36,.035],[side*.241,2.20,.004],ink);
  }
  skin(mesh,[[0,-1.35,-.10,.105,.052],[0,-1.59,-.11,.075,.032],[0,-1.75,-.14,.008,.012]],dark);
}
