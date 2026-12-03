import * as THREE from 'three';

// Geometry-backed marks instead of WebGL's one-pixel Line primitives. The
// original path remains the animation source; each ribbon follows its updates.
export function paintedStroke(path,color,width=4){
 const source=path.geometry.attributes.position;
 if(!source||source.count<2)return null;
 const count=source.count,positions=new Float32Array(count*6),previous=new Float32Array(count*6),next=new Float32Array(count*6);
 const sides=new Float32Array(count*2),progress=new Float32Array(count*2),indices=[];
 for(let i=0;i<count;i++){
  sides.set([-1,1],i*2);progress.set([i/(count-1),i/(count-1)],i*2);
  if(i<count-1){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('previous',new THREE.BufferAttribute(previous,3));
 geometry.setAttribute('next',new THREE.BufferAttribute(next,3));
 geometry.setAttribute('strokeSide',new THREE.BufferAttribute(sides,1));
 geometry.setAttribute('strokeProgress',new THREE.BufferAttribute(progress,1));geometry.setIndex(indices);
 const viewport=new THREE.Vector2(1,1);
 const material=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});material.userData.painted=true;
 material.onBeforeCompile=shader=>{
  shader.uniforms.strokeViewport={value:viewport};shader.uniforms.strokeWidth={value:width};
  shader.vertexShader=`attribute vec3 previous,next;attribute float strokeSide,strokeProgress;
   uniform vec2 strokeViewport;uniform float strokeWidth;\n`+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 before=projectionMatrix*modelViewMatrix*vec4(previous,1.);
   vec4 after=projectionMatrix*modelViewMatrix*vec4(next,1.);
   vec2 direction=(after.xy/max(after.w,.001)-before.xy/max(before.w,.001))*strokeViewport;
   direction/=max(length(direction),.001);
   float taper=.65+.35*sin(strokeProgress*3.14159265);
   float pressure=taper*(.92+.08*sin(strokeProgress*19.));
   float distanceScale=clamp(5./max(-mvPosition.z,.1),.55,1.25);
   gl_Position.xy+=vec2(-direction.y,direction.x)*strokeSide*strokeWidth*pressure*distanceScale/strokeViewport*gl_Position.w;`);
 };
 material.customProgramCacheKey=()=> 'feels-painted-line-v1';
 const stroke=new THREE.Mesh(geometry,material);stroke.name='painted-path';stroke.userData.paintStrokeDerived=true;stroke.frustumCulled=false;
 let version=-1;
 const sync=()=>{
  const current=path.geometry.attributes.position;if(current.version===version)return;
  version=current.version;
  for(let i=0;i<count;i++)for(let side=0;side<2;side++){
   const at=(i*2+side)*3;
   positions.set([current.getX(i),current.getY(i),current.getZ(i)],at);
   const p=Math.max(0,i-1),n=Math.min(count-1,i+1);
   previous.set([current.getX(p),current.getY(p),current.getZ(p)],at);
   next.set([current.getX(n),current.getY(n),current.getZ(n)],at);
  }
  for(const name of ['position','previous','next'])geometry.attributes[name].needsUpdate=true;
 };
 stroke.onBeforeRender=renderer=>{const target=renderer.getRenderTarget();if(target)viewport.set(target.width,target.height);else renderer.getSize(viewport);sync();};
 sync();path.add(stroke);return stroke;
}

export function strengthenPaintedForm(object){
 const geometry=object.geometry,params=geometry?.parameters;
 if(!params||geometry.userData.paintStrengthened)return;
 const p=geometry.attributes.position;
 if(geometry.type==='CylinderGeometry'&&Math.max(params.radiusTop,params.radiusBottom)<.025&&params.height>.14){
  const radius=Math.max(params.radiusTop,params.radiusBottom),factor=Math.min(2.2,.025/Math.max(radius,.001));
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*factor,p.getY(i),p.getZ(i)*factor);
 }else if(geometry.type==='TubeGeometry'&&params.radius<.022){
  const n=geometry.attributes.normal,extra=Math.min(.012,.024-params.radius);
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*extra,p.getY(i)+n.getY(i)*extra,p.getZ(i)+n.getZ(i)*extra);
 }else if(geometry.type==='SphereGeometry'||geometry.type==='IcosahedronGeometry'){
  geometry.computeBoundingBox();const extent=geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(.5);
  // Architectural shells must keep their exact joins with walls and ceilings.
  if(Math.max(extent.x,extent.y,extent.z)>1.5)return;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=x/Math.max(extent.x,.001),ny=y/Math.max(extent.y,.001),nz=z/Math.max(extent.z,.001);
   const swell=1+.028*Math.sin(nx*4+ny*2)+.018*Math.cos(nz*5-ny*3);
   p.setXYZ(i,x*swell,y*(1+.018*Math.sin(nx*3+nz*4)),z*swell);
  }
 }else return;
 geometry.userData.paintStrengthened=true;p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
}
