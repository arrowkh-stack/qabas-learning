const vertexSource=`
attribute vec3 point, normal, baseColor;
uniform vec3 center;
uniform vec2 orbit, scale;
uniform float depthScale;
uniform bool stroke;
varying vec3 litColor;
void main(){
  vec3 p=point-center;
  float sy=sin(orbit.x),cy=cos(orbit.x),sp=sin(orbit.y),cp=cos(orbit.y);
  float across=cy*p.x+sy*p.y;
  float toward=-sy*p.x+cy*p.y;
  float height=cp*p.z-sp*toward;
  float depth=cp*toward+sp*p.z;
  gl_Position=vec4(across*scale.x,height*scale.y,-depth*depthScale,1.0);
  vec3 light=normalize(vec3(-0.43,0.6,1.0));
  float diffuse=max(0.0,dot(normal,light));
  litColor=stroke?baseColor:baseColor*(0.54+0.43*diffuse)+vec3(0.036);
}`;
const fragmentSource=`
precision mediump float;
varying vec3 litColor;
void main(){gl_FragColor=vec4(litColor,1.0);}
`;

export function createRenderer(canvas) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,text] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,text);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const attributes=['point','normal','baseColor'].map(name=>gl.getAttribLocation(program,name));
  const uniform=Object.fromEntries(['center','orbit','scale','depthScale','stroke']
    .map(name=>[name,gl.getUniformLocation(program,name)]));
  const faces=gl.createBuffer(),edges=gl.createBuffer();
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1,1);
  gl.clearColor(0,0,0,0);
  function upload(buffer,vertices){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
  }
  function draw(buffer,mode,count,ink){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    attributes.forEach((location,index)=>{
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,3,gl.FLOAT,false,36,index*12);
    });
    gl.uniform1i(uniform.stroke,ink);
    gl.drawArrays(mode,0,count/9);
  }
  return {
    upload(model){
      upload(faces,model.triangles);
      upload(edges,model.edges);
    },
    render(model,view){
      const dpr=Math.min(window.devicePixelRatio||1,1.8);
      const width=Math.round(canvas.clientWidth*dpr),height=Math.round(canvas.clientHeight*dpr);
      if(!width||!height||gl.isContextLost())return;
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      gl.viewport(0,0,width,height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const radius=Math.hypot(...model.dimensions)/2;
      const fit=.92*view.zoom/radius,aspect=width/height;
      gl.uniform3fv(uniform.center,model.center);
      gl.uniform2f(uniform.orbit,view.yaw,view.pitch);
      gl.uniform2f(uniform.scale,fit/Math.max(1,aspect),fit*Math.min(1,aspect));
      gl.uniform1f(uniform.depthScale,.70/radius);
      draw(faces,gl.TRIANGLES,model.triangles.length,0);
      if(model.edges.length)draw(edges,gl.LINES,model.edges.length,1);
    },
    dispose(){
      gl.deleteBuffer(faces);
      gl.deleteBuffer(edges);
      gl.deleteProgram(program);
    }
  };
}
