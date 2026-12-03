import * as THREE from 'three';
import { recomposePainting } from './painting-layouts.js';
import { artDirection } from './art-direction.js';

const role=(object,color,pattern=0)=>{object.userData.paintRole=color;object.userData.paintPattern=pattern;return object;};

// Scene-specific art direction happens on the modeled world before materials
// are assigned. New forms are real geometry and travel with their scene.
export function composePainting(world,key,kit){
 const d=artDirection[key],p=d.palette;
 const layer=new THREE.Group();layer.name=`painting-${key}-${d.motif}`;world.add(layer);
 world.userData.composition={motif:d.motif,note:d.note};
 const group=(parent=layer,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const mesh=(geo,x,y,z,color,parent=layer)=>{const m=role(new THREE.Mesh(geo,kit.paper),color);m.position.set(x,y,z);parent.add(m);return m;};
 const box=(w,h,depth,x,y,z,color,parent=layer)=>mesh(new THREE.BoxGeometry(w,h,depth),x,y,z,color,parent);
 const ball=(rx,ry,rz,x,y,z,color,parent=layer)=>{const geo=new THREE.IcosahedronGeometry(1,2);geo.scale(rx,ry,rz);return mesh(geo,x,y,z,color,parent);};
 const plane=(w,h,x,y,z,color,parent=layer)=>mesh(new THREE.PlaneGeometry(w,h),x,y,z,color,parent);
 const disk=(r,x,y,z,color,parent=layer)=>mesh(new THREE.CircleGeometry(r,32),x,y,z,color,parent);
 const tags=(pattern,color)=>world.traverse(o=>{if(pattern.test(o.name))role(o,color);});
 const flat=(w,h,x,y,z,color,parent=layer)=>{const m=plane(w,h,x,y,z,color,parent);m.rotation.x=-Math.PI/2;return m;};
 const stem=(a,b,r=.012,parent=layer)=>{
  const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
  const m=mesh(new THREE.CylinderGeometry(r,r,delta.length(),6),...av.clone().add(bv).multiplyScalar(.5).toArray(),'foliage',parent);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;
 };
 const flowers=(x,y,z,scale=1,color='secondary',count=9,parent=layer)=>{
  const g=group(parent,x,y,z);g.scale.setScalar(scale);
  for(let i=0;i<count;i++){
   const a=i*2.399,r=.12+Math.sqrt(i/count)*.24,xx=Math.cos(a)*r,zz=Math.sin(a)*r,yy=.28+(i%3)*.12;
   stem([0,0,0],[xx,yy,zz],.008,g);
   ball(.10,.035,.055,xx*.6,yy*.45,zz*.6,'foliage',g).rotation.z=a;
   for(let petal=0;petal<5;petal++){const t=petal*1.256;ball(.045,.025,.035,xx+Math.cos(t)*.035,yy,zz+Math.sin(t)*.035,color,g);}
   ball(.018,.022,.018,xx,yy+.018,zz,'ochre',g);
  }
  return g;
 };
 const vase=(x,y,z,scale=1,color='accent',parent=layer)=>{
  const g=group(parent,x,y,z);g.scale.setScalar(scale);
  mesh(new THREE.CylinderGeometry(.13,.10,.25,16),0,.125,0,color,g);
  flowers(0,.24,0,.85,'secondary',7,g);return g;
 };
 const ridge=(z,height,phase,color,width=70)=>{
  const shape=new THREE.Shape();shape.moveTo(-width/2,-7);
  for(let i=0;i<=80;i++){const x=-width/2+i*width/80;shape.lineTo(x,height+Math.sin(x*.16+phase)*.9+Math.sin(x*.39+phase)*.35);}
  shape.lineTo(width/2,-7);shape.closePath();return mesh(new THREE.ShapeGeometry(shape),0,0,z,color);
 };
 const landscape=()=>{ridge(-42,3.5,.4,'#719bc1');ridge(-32,2.2,1.5,'#3a7b98');ridge(-23,1.2,2.6,'foliage');};
 const stripeCloth=(x,y,z,w,h,parent=layer)=>{const cloth=plane(w,h,x,y,z,'porcelain',parent);role(cloth,'porcelain',2);return cloth;};
 const tileFloor=(width,depth,y=.013)=>{const m=flat(width,depth,0,y,-.2,'plaster');role(m,'plaster',1);return m;};
 const curtain=(x,y,z,w,h,color)=>{
  const geo=new THREE.PlaneGeometry(w,h,32,8),a=geo.attributes.position;
  for(let i=0;i<a.count;i++)a.setZ(i,Math.cos(a.getX(i)*18)*.045);
  geo.computeVertexNormals();return mesh(geo,x,y,z,color);
 };
 const extendWall=(z,width,height,color='plaster')=>{
  // Continue the architecture beyond the frame without closing its windows.
  for(const side of [-1,1])plane(40,40,side*(width/2+20),height/2,z,color);
  plane(width,30,0,height+15,z,color);
 };
 const ceiling=(height,color='plaster')=>box(80,.08,80,0,height,0,color);
 const sunset=(z=-55,y=5)=>{disk(1.5,12,y,z,'ochre');};

 // Quiet colored air, rather than one flat clear color. It is behind all
 // modeled scenery, so windows retain their real openings and silhouettes.
 const skyMat=new THREE.ShaderMaterial({depthWrite:false,side:THREE.BackSide,
  uniforms:{top:{value:new THREE.Color(p.sky)},horizon:{value:new THREE.Color(p.light)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=vec2(atan(position.x,-position.z)/6.2831853+.5,(position.y-6.)/130.+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform vec3 top,horizon;
   void main(){float t=smoothstep(.35,.63,vUv.y);vec3 c=mix(horizon*.72,top,t);
    float cloud=sin(vUv.x*39.+sin(vUv.x*17.)*2.+vUv.y*8.)*.5+.5;
    c=mix(c,horizon,.10*cloud*(1.-smoothstep(.48,.68,vUv.y)));
    gl_FragColor=vec4(c,1.);}`});
 skyMat.userData={painted:true,paintBackground:true};
 const sky=new THREE.Mesh(new THREE.SphereGeometry(95,48,24),skyMat);sky.name='painted-atmosphere';layer.add(sky);

 switch(key){
  case 'home':
   vase(1.30,1.39,-1.65,.70,'accent');
   curtain(-1.92,2.30,-1.62,.42,2.55,'secondary');
   // A blue rain haze sets the street back from the warm windowsill.
   world.traverse(o=>{if(o.isMesh&&o.position.z<-5&&o.position.z>-6)role(o,o.position.y>2?'#6c9aab':'#6791a4');});
   break;
  case 'paris':
   world.traverse(o=>{if(o.name==='paris-awning')role(o,'porcelain',2);});
   break;
  case 'train':
   tags(/distant-hills/,'#4a96a1');tags(/near-hills/,'foliage');
   world.traverse(o=>{if(o.isMesh&&o.position.y>.5&&Math.abs(o.parent?.position.x??0)>2&&o.parent?.position.z===-.1)role(o,'accent');});
   break;
  case 'cabin':
   flat(2.6,1.7,.05,.022,-.4,'accent');
   for(let i=0;i<5;i++)flat(.08,1.58,-1.1+i*.55,.024,-.4,'ochre');
   ridge(-18,.5,1,'#87bcd4');
   break;
  case 'seaside':
   for(let i=0;i<6;i++){const m=flat(80,3+i,0,.205,-10-i*8,i%2?'#159db6':'#287eaf');m.rotation.z=.012;}
   world.traverse(o=>{if(o.name==='seaside-striped-cloth')role(o,'porcelain',2);});
   flowers(-1.75,.08,-1.2,1.6,'secondary',13);
   break;
  case 'bookstore':
   let spine=0;world.traverse(o=>{if(o.name==='bookshop-spine')role(o,['accent','secondary','ochre','foliage'][spine++%4]);});
   tags(/bookshop-open-book/,'porcelain');
   vase(1.68,.99,-2.56,.70,'accent');
   break;
  case 'greenhouse':
   vase(-2.4,.75,-2.0,1.4,'secondary');vase(2.4,.75,-2.3,1.15,'ochre');
   flat(1.1,2.9,-.1,.015,-.4,'#797b56');
   break;
  case 'jazz':
   plane(60,30,0,10,-4.7,'plaster');
   curtain(-2.65,1.65,-4.35,.65,3.2,'accent');curtain(2.65,1.65,-4.35,.65,3.2,'accent');
   plane(5.5,3,0,1.6,-4.5,'#172b58');
   disk(.38,1.23,1.55,-4.38,'ochre');
   break;
  case 'rooftop':
   sunset();ridge(-45,1.1,1,'#755b9b');ridge(-30,.6,2,'#b07589');
   world.traverse(o=>{if(o.name==='rooftop-laundry')role(o,o.position.x<0?'secondary':o.position.x>.3?'accent':'porcelain',o.position.x>.3?2:0);});
   break;
  case 'ferry':
   tags(/ferry-lifebuoy/,'accent');
   for(let i=0;i<7;i++)flat(80,4,0,.205,-9-i*6,i%2?'#248fae':'#2978a5');
   {let bench;world.traverse(o=>{if(o.userData.paintPart==='bench')bench=o;});if(bench)stripeCloth(.23,.76,.04,.50,.45,bench).rotation.x=-.35;}
   break;
  case 'kitchen':
   plane(60,30,0,10,-3.12,'plaster');
   tileFloor(6,6);
   vase(-1.25,.96,-2.6,.60,'secondary');
   break;
  case 'laundromat':
   tileFloor(7,7);tags(/washer-case/,'accent');tags(/washer-drum/,'secondary');tags(/laundry-basket/,'ochre');
   box(5.2,.12,.06,0,1.60,-3.70,'secondary');
   break;
  case 'cinema':
   plane(60,30,0,10,-7.4,'plaster');
   tags(/cinema-curtain/,'accent');tags(/cinema-seat/,'#522344');
   flat(1.50,7,0,.012,-1.8,'#b58031');
   for(let i=0;i<6;i++)for(const side of [-1,1])flat(.06,.20,side*.83,.02,-4.6+i*1.1,'ochre');
   break;
  case 'picnic':
   for(let i=0;i<22;i++){const crown=ball(.65,.46,.52,-3.5+i*.34,3.05+Math.sin(i*1.6)*.20,-2.4-(i%3)*.4,'foliage');crown.rotation.z=i*.35;}
   tags(/picnic-blanket/,'accent');tags(/picnic-apple/,'accent');
   for(let i=0;i<6;i++)flat(.10,2.12,-1.12+i*.44,.07,.35,'porcelain');
   landscape();flowers(1.9,.02,-1.6,1.8,'ochre',18);flowers(-1.4,.02,-3.3,1.3,'porcelain',12);
   break;
  case 'pottery':
   tags(/pottery-apron/,'secondary');tags(/pottery-platter/,'terracotta');
   for(const y of [1.30,2.0,2.7])for(let i=0;i<5;i++){
    const x=-2.48+i*.37;mesh(new THREE.CylinderGeometry(.105,.105,.018,18),x,y+.22,-2.92,i%2?'accent':'secondary');
   }
   vase(1.55,1.19,-3.03,.65,'secondary');
   break;
  case 'porch':
   tags(/porch-swing/,'secondary');landscape();flat(6,4,0,-.01,.2,'wood');
   flowers(-2.35,-.45,-3.8,2,'accent',18);flowers(2.6,-.45,-4,1.6,'ochre',15);
   break;
  case 'kyoto':
   extendWall(-3.51,6.31,3.2);flat(30,6.8,0,.008,-.4,'#b9ad70');
   world.traverse(o=>{if(o.name==='kyoto-maple')o.traverse(c=>{if(c.userData.paintRole==='foliage')role(c,'accent');});});ridge(-16,.1,2,'#6da189');ridge(-22,1.0,.6,'#87b2b7');
   for(let i=0;i<8;i++)ball(.25,.08,.18,-2+i*.55,.05,-5.4+Math.sin(i)*.3,'foliage');
   break;
  case 'marrakech':
   plane(60,30,0,10,-3.97,'plaster');
   tileFloor(7,7);const mosaic=plane(6.6,.76,0,.56,-3.70,'accent');role(mosaic,'accent',3);
   tags(/marrakech-fountain/,'accent');
   for(let i=0;i<6;i++)ball(.07,.07,.07,-2.6+Math.cos(i*2.4)*.45,2.2+Math.sin(i)*.35,-2.93,'ochre');
   break;
  case 'oaxaca':
   box(1.13,2.35,.03,-1.95,1.23,-3.64,'secondary');
   flowers(-2.58,.8,-2.85,2.7,'accent',22);
   world.traverse(o=>{if(o.name.startsWith('oaxaca-flag-'))role(o,['accent','secondary','ochre'][Number(o.name.slice(-1))%3]);});
   break;
  case 'hanoi':
   for(let i=0;i<7;i++){const facade=box(.28,1.0,.025,-3+i*.95,.7+(i%2)*.4,-5.85,i%2?'secondary':'accent');facade.rotation.z=.02;}
   vase(-1.25,.87,.65,.70,'secondary');
   break;
  case 'kenya':
   // Filled curved terraces replace the old hatching-only tea plantation.
   for(let row=0;row<11;row++){
    const geo=new THREE.PlaneGeometry(22,.7,60,2);geo.rotateX(-Math.PI/2);const a=geo.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i);a.setY(i,.07+row*.105+.24*Math.sin(x*.22+row*.7)+.065*Math.sin(x*.55+row));}
    geo.computeVertexNormals();mesh(geo,0,0,-3-row*1.16,row%2?'#3d913f':'#8fb943');
   }
   landscape();break;
  case 'reykjavik':
   ridge(-24,1.8,1,'#3b4e7f');ridge(-16,.6,2,'#283b69');
   flat(6.4,5.8,0,.045,-3,'#137a94');
   for(let i=0;i<18;i++)plane(.60,.05,-6+i*.7,3.0+Math.sin(i*.3)*.6,-14,'#49a99c');
   break;
  case 'mumbai':
   tags(/mumbai-tarp/,'ochre');world.traverse(o=>{if(o.name.startsWith('mumbai-packet-'))role(o,Number(o.name.slice(-1))%2?'secondary':'accent');});
   break;
  case 'buenosaires':
   plane(60,30,0,10,-4.05,'plaster');
   for(let i=0;i<11;i++){const plank=flat(.28,7,-3.8+i*.7,.011,-.45,i%2?'wood':'ochre');plank.rotation.z=.10;}
   for(const x of [-2.8,0,2.8])plane(1.75,2.6,x,1.55,-3.76,'#3e9294');
   break;
  case 'lisbon':
   extendWall(-3.85,7.19,3.59);
   const azulejo=plane(6.0,.75,0,.48,-3.68,'accent');role(azulejo,'accent',3);
   break;
  case 'havana':
   extendWall(-3.72,6.79,3.19);
   tileFloor(6.7,6.3);tags(/havana-rocking-chair/,'secondary');tags(/havana-domino/,'porcelain');
   box(1.12,1.03,.035,1.62,1.55,-3.50,'accent');
   for(let i=0;i<7;i++)box(1.08,.035,.04,1.62,1.12+i*.14,-3.47,'#0c6c73');
   break;
  case 'berlin':
   for(const [x,c]of [[-1.6,'accent'],[1.6,'secondary']]){
    const glow=disk(1.2,x,.022,-2.2,c);glow.rotation.x=-Math.PI/2;glow.scale.y=1.7;
   }
   break;
  case 'car':
   const road=flat(3.7,30,0,.025,-13,'#41677e');road.rotation.z=.02;
   for(let i=0;i<8;i++)flat(.09,.8,0,.028,-3-i*2.5,'ochre');
   box(1.35,.42,.03,-2.25,2.55,-10.12,'secondary');
   break;
  case 'lookout':
   landscape();ridge(-52,5.2,2,'#588fbe');
   break;
  case 'aquarium':
   world.traverse(o=>{if(o.isMesh&&o.material===kit.dark)role(o,'shadow');});tags(/aquarium-jellyfish/,'secondary');
   plane(13,7,0,2.2,-7.55,'accent');
   for(let i=0;i<12;i++){
    const x=(i<6?-2:1.8)+Math.sin(i*2.4)*.28,z=-3.5-(i%3)*.3;
    const leaf=ball(.08,.65,.05,x,.8+(i%4)*.25,z,'foliage');leaf.rotation.z=Math.sin(i)*.30;
   }
   break;
  case 'darkroom':
   ceiling(3.35);
   ball(.135,.135,.135,-1.48,2.26,-1.12,'accent');
   const prints=[];world.traverse(o=>{if(o.name.startsWith('darkroom-print-'))prints.push(o);});
   prints.forEach((o,i)=>plane(.27,.32,0,-.26,.012,i%2?'#974e44':'#3b405c',o));
   break;
  case 'observatory':
   extendWall(-4.36,6.9,5.35);
   tags(/observatory-telescope/,'ochre');
   for(let i=0;i<22;i++)disk(.012+(i%3)*.006,Math.sin(i*2.4)*1.5,2.3+(i%9)*.26,-5.62,'porcelain');
   break;
  case 'bakery':
   ceiling(3.40);world.traverse(o=>{if(o.name==='bakery-shutter')role(o,'secondary');});
   break;
  case 'hammam':
   const dome=mesh(new THREE.SphereGeometry(4.05,40,20,0,Math.PI*2,0,Math.PI/2),0,3.55,-.4,'plaster');
   dome.material=kit.paper.clone();dome.material.side=THREE.DoubleSide;
   const rimShape=new THREE.Shape();rimShape.moveTo(-20,-20);rimShape.lineTo(20,-20);rimShape.lineTo(20,20);rimShape.lineTo(-20,20);rimShape.closePath();
   const opening=new THREE.Path();opening.absarc(0,0,4.04,0,Math.PI*2,true);rimShape.holes.push(opening);
   const rim=mesh(new THREE.ShapeGeometry(rimShape,64),0,3.55,-.4,'plaster');rim.rotation.x=Math.PI/2;
   const border=plane(6,.48,0,.55,-3.65,'accent');role(border,'accent',3);
   world.traverse(o=>{if(o.name==='hammam-towel')role(o,'porcelain',2);});
   break;
  case 'airport':
   tags(/airport-seat/,'accent');
   sunset(-55,2.4);
   for(let i=0;i<9;i++)flat(.12,.38,-5+i*1.2,.025,-9,'ochre');
   ridge(-50,.1,2,'#7f89b1');break;
  case 'gallery':
   tags(/gallery-bench/,'accent');
   // A painting inside the painting: filled sea, sky, sail and sunset.
   plane(2.82,1.72,-.65,1.88,-3.70,'#2587ad');
   plane(2.82,.81,-.65,1.45,-3.68,'#1e577e');
   disk(.19,-1.35,2.31,-3.66,'ochre');
   const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(0,.60);sail.lineTo(.32,0);sail.closePath();
   mesh(new THREE.ShapeGeometry(sail),-.30,1.74,-3.65,'porcelain');
   for(let i=0;i<12;i++)plane(.12+(i%3)*.12,.025,-1.8+(i%6)*.43,1.20+Math.floor(i/6)*.26,-3.64,i%2?'#4db2c1':'ochre');
   break;
  case 'lake':
   ridge(-32,1.8,2,'#7f7cad');ridge(-23,.6,.4,'#447f91');
   const pads=[];world.traverse(o=>{if(o.name==='lake-lotus-pad'){role(o,'foliage');pads.push(o);}});
   pads.slice(0,4).forEach(o=>flowers(0,.03,0,.42,'secondary',4,o));
   break;
 }

 // Arrange the main masses after the scene has been filled in, before pigment assignment.
 recomposePainting(world,key,layer,{box,ball,flat,flowers,vase,curtain,mesh,role});
}
