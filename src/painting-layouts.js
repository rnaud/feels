import * as THREE from 'three';

// These are arrangements of the models, not screen-space decoration. The outer
// authoring transform leaves each animated object's original coordinates intact.
export function recomposePainting(world,key,layer,kit){
 const {box,ball,flat,flowers,vase,curtain,mesh,role}=kit;
 const roots=()=>[...world.children.filter(o=>o!==layer),...layer.children.filter(o=>o.name!=='painted-atmosphere')];
 const parts=name=>{const found=[];world.traverse(o=>{if(o.userData.paintPart===name||o.name===name)found.push(o);});return found;};
 const part=name=>parts(name).sort((a,b)=>b.position.z-a.position.z)[0];
 const stage=(label,objects,pivot,to,scale=1,turn=0)=>{
  objects=objects.filter(Boolean);if(!objects.length)return;
  const outer=new THREE.Group(),origin=new THREE.Group();outer.name=`composition-${label}`;
  outer.userData.compositionMass=true;outer.position.fromArray(to);outer.rotation.y=turn;
  if(Array.isArray(scale))outer.scale.fromArray(scale);else outer.scale.setScalar(scale);
  origin.position.fromArray(pivot).negate();outer.add(origin);world.add(outer);
  // Keep original local coordinates so animation callbacks retain their rest poses.
  for(const o of objects){o.removeFromParent();origin.add(o);}
  return outer;
 };
 const move=(name,to,scale=1,turn=0,color)=>{const o=part(name);if(!o)return;const pivot=o.position.toArray();if(color)role(o,color);return stage(name,[o],pivot,to,scale,turn);};
 const zone=(label,predicate,pivot,to,scale=1,turn=0)=>stage(label,roots().filter(o=>!o.userData.compositionMass&&predicate(o)),pivot,to,scale,turn);
 const table=(to,scale=1,turn=0,color='wood')=>move('table',to,scale,turn,color);
 const polygon=(points,color,y=.02)=>{const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const m=mesh(new THREE.ShapeGeometry(s),0,y,0,color);m.rotation.x=-Math.PI/2;return m;};
 const portal=(x,z,w,h,color)=>{box(.35,h,.32,x-w/2,h/2,z,color);box(.35,h,.32,x+w/2,h/2,z,color);box(w+.35,.35,.32,x,h,z,color);};

 switch(key){
 case 'home': {
  // The room is a coral field, a very large blue window, and one cut-off table.
  table([-1.05,0,1.25],.82,-.35,'secondary');
  const windowParts=roots().filter(o=>o.userData.paintPart==='window'||(o.position.z< -1.45&&o.position.z> -2.05));
  stage('window',windowParts,[0,1.35,-1.9],[.72,.85,-2.7],[1.65,1.65,1],0);
  move('chair',[2.1,0,-.65],1.3,-.32,'accent');
  const t=part('table');if(t)vase(.9,.85,-.25,1.35,'accent',t);
  break;
 }
 case 'paris':
  zone('street',o=>o.position.z< -4,[2.5,0,-7.3],[-1.4,0,-6.1],1,-.38);
  table([.85,0,.95],.72,-.4,'secondary');
  zone('near-chairs',o=>o.userData.paintPart==='chair'&&o.position.z> -1,[0,0,0],[-.9,0,.4],1.4,.45);
  polygon([[-8,-3],[1,-4],[5,3],[-8,3]],'#697f96');
  break;
 case 'train':
  // A near seat is a single tall warm mass; the window continues out of frame.
  zone('compartment',o=>o.position.z> -2.1&&o.position.z< -.7,[0,0,-1.9],[.7,0,-1.9],[1.3,1,1]);
  table([.65,0,.1],1.15,-.55,'secondary');
  zone('near-seat',o=>o.isGroup&&o.position.x< -2&&o.position.z===-.1,[-2.2,0,-.1],[-.85,0,.65],[1.2,1.3,1],-.48);
  break;
 case 'cabin':
  move('hearth',[1.18,0,-2.0],1.45,0,'wood');
  move('armchair',[-1.7,0,.48],1.45,.5,'accent');table([.85,0,1.15],.75,0,'wood');
  polygon([[-2,1.8],[-1.5,-2.7],[2.5,-1.8],[3,3]],'#ad4b39');
  break;
 case 'seaside':
  table([-1.48,0,1.25],1.25,0,'secondary');move('chair',[-.72,0,-.6],1.65,.65,'secondary');
  // A sail at the far right answers the much larger near chair.
  {const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(0,2.3);s.lineTo(-1,0);s.closePath();mesh(new THREE.ShapeGeometry(s),4,.65,-15,'porcelain');}
  break;
 case 'bookstore':
  move('shelf',[-1.55,0,.1],[1.5,1,1],.58,'shadow');
  table([.64,0,1.0],1.18,-.5,'secondary');
  break;
 case 'greenhouse':
  table([1.35,0,.6],.75,-.4,'secondary');
  zone('botanical-wall',o=>o.isGroup&&o.position.x< -1&&o.position.y<1&&o.position.z<0,[-2,0,-1],[-1.4,0,.25],1.8,.3);
  polygon([[-.6,3],[-.2,-4],[.9,-4],[2.7,3]],'#e3b75e');
  flowers(1.15,.8,-1.0,2.2,'secondary',12);
  break;
 case 'jazz':
  table([1.5,0,1.45],.8,0,'accent');
  zone('piano-player',o=>o.position.x< -.7&&o.position.z< -2.3,[-1.28,0,-3],[-1.5,0,-1.8],1.25,.4);
  move('bass',[.6,.25,-2.8],1.5,-.25,'ochre');
  curtain(2.65,1.8,-1.8,1.6,4.2,'accent');
  break;
 case 'rooftop':
  table([1.28,0,1.15],1.0,-.55,'secondary');move('chair',[-1.6,0,.2],1.2,.35,'accent');
  zone('clothesline',o=>o.name==='rooftop-laundry'||o.name==='rooftop-peg'||(o.position.z===-1.9),[0,0,-1.9],[-.5,-.05,-.65],1.25,.3);
  break;
 case 'ferry':
  zone('deck-rail',o=>o.name==='ferry-lifebuoy'||(o.position.z>=-2.31&&o.position.z<=-2.29),[0,0,-2.3],[.3,0,-.75],1.15,-.4);
  role(part('ferry-lifebuoy'),'accent');move('bench',[-1.65,0,1.2],1.25,.7,'secondary');
  break;
 case 'kitchen':
  table([-.8,0,.8],1.25,.6,'secondary');move('chair',[1.6,0,.3],1.2,-.65,'accent');
  zone('night-window',o=>o.position.z< -2.85&&o.position.z>=-3.01,[.25,1.4,-3],[1.15,1.4,-3],[1.35,1.15,1]);
  break;
 case 'laundromat':
  for(const [i,o]of parts('washer-case-0').concat(parts('washer-case-1'),parts('washer-case-2')).entries())stage('washer-'+i,[o],o.position.toArray(),[-1.8+i*1.15,0,-.25-i*1.3],1.12,.55);
  move('laundry-basket',[1.38,.12,.75],1.65,-.4,'secondary');
  break;
 case 'cinema':
  zone('seating-bank',o=>o.name==='cinema-seat',[0,0,-2],[.65,0,-2],1,.28);
  move('cinema-curtain',[-1.2,0,-6.8],[.82,1,1],0,'accent');
  polygon([[-2.7,3],[-2.5,-6.7],[-.7,-6.7],[.4,3]],'#bc8b43');
  break;
 case 'picnic':
  zone('blanket-still-life',o=>o.position.y< .3&&o.position.z> -1.1&&Math.abs(o.position.x)<1.5,[0,0,.35],[.65,0,.65],1.35,-.5);
  move('picnic-tree',[-2.55,0,-.6],1.25,0);
  break;
 case 'pottery':
  move('pottery-wheel',[.85,0,.7],1.25,-.5,'wood');
  zone('vessel-shelves',o=>o.position.x< -1&&o.position.z< -2.5,[-2,0,-3],[-1.8,0,-.4],1.2,.5);
  // A small group of oversized vessels supplies a coherent blue silhouette.
  for(let i=0;i<3;i++)mesh(new THREE.CylinderGeometry(.16+i*.06,.18,.5+i*.2,24),-1.3+i*.36,.25+i*.1,.8-i*.15,i===1?'accent':'secondary');
  break;
 case 'porch':
  move('porch-swing',[.4,3.35,-.25],[1.4,1,1.4],-.6,'secondary');
  zone('near-post',o=>o.position.x< -2&&o.position.z> -2,[0,0,0],[.8,0,.7],1);
  flowers(-1.55,-.15,-1.8,2.4,'accent',15);
  break;
 case 'kyoto':
  table([-.95,0,1.0],1.5,.48,'wood');
  move('kyoto-maple',[.5,0,-5.3],1.55,0);
  box(.75,3.2,.12,-1.7,1.6,-2.2,'shadow');
  break;
 case 'marrakech':
  move('marrakech-fountain',[1.05,0,-1.6],1.45,0,'accent');table([-1.1,0,1.15],1.45,.3,'secondary');
  portal(-2.1,-.5,1.8,3.8,'secondary');
  polygon([[-2.8,3],[-2.6,-3.6],[.2,-3.6],[3.8,3]],'#bd6d54');
  break;
 case 'oaxaca':
  table([.85,0,.65],1.5,.55,'secondary');
  zone('door-vine',o=>o.position.x< -1.3&&o.position.z< -2,[-2,0,-3.7],[-1.1,0,-2.4],1.3,0);
  break;
 case 'hanoi':
  zone('street-fronts',o=>o.position.z< -3.9,[0,-1.8,-5],[.6,-1.8,-5],1,-.25);
  zone('balcony-still-life',o=>o.position.z>0&&o.position.x>.2,[.74,0,.65],[1.6,0,.7],1.25,-.4);
  box(.25,4,.25,-1.25,1,.1,'secondary');
  break;
 case 'kenya':
  flat(6,3.0,0,.012,.55,'wood');
  table([-1.4,0,.95],1.6,.42,'wood');
  zone('left-acacia',o=>o.name==='kenya-acacia'&&o.position.x< -4,[-4.8,0,-6.8],[-3.8,0,-4.5],1.5,0);
  break;
 case 'reykjavik':
  zone('pool-edge',o=>o.position.z>-.5&&o.position.y<.5,[0,0,0],[-.7,0,.25],1,.35);
  for(let i=0;i<7;i++)ball(.65,.28,.5,-2.4+i*.4,.1,-.5-i*.55,'shadow');
  break;
 case 'mumbai':
  move('counter',[-.65,0,.4],1.4,.55,'secondary');move('packets',[-.45,1.65,.4],1.25,.55);
  move('mumbai-tarp',[0,2.5,.55],[1,1,1],-.15,'ochre');
  break;
 case 'buenosaires':
  zone('bandoneon-table',o=>o.userData.paintPart==='table'||o.name==='buenosaires-bandoneon',[-1.72,0,-.1],[-.95,0,.65],1.5,.45);
  const instrument=part('buenosaires-bandoneon');if(instrument)instrument.scale.multiplyScalar(1.5);
  polygon([[-3,2.9],[-1,-3.7],[1,-3.7],[4,2.9]],'#e1a858');
  curtain(2.9,1.7,-2.8,1.2,3.6,'accent');
  break;
 case 'lisbon':
  move('counter',[.45,0,.55],1.15,-.5,'secondary');
  zone('pigeonholes',o=>o.isGroup&&Math.abs(o.position.x)<.2&&o.position.z< -3,[0,0,-3.72],[-1.3,0,-2.8],[1.35,1.2,1],.22);
  break;
 case 'havana':
  move('havana-rocking-chair',[.65,0,-.1],1.65,-.55,'secondary');table([-1.25,0,1.05],1.3,.35,'accent');
  polygon([[-3,3],[.2,-3.55],[1.8,-3.55],[4,3]],'#e8b762');
  break;
 case 'berlin':
  zone('booth-and-dj',o=>o.position.z< -3&&Math.abs(o.position.x)<1,[0,0,-3.4],[1.0,0,-2.9],1.2,-.3);
  zone('near-speaker',o=>o.isGroup&&o.position.x< -2&&o.position.z< -3,[-2.2,0,-3.6],[-1.65,0,.15],1.3,.5);
  polygon([[-1,3],[.4,-3.4],[1.2,-3.4],[3,3]],'#166f8c');
  break;
 case 'car':
  zone('dashboard',o=>o.position.z>.6&&o.position.y<1.25,[0,0,1],[0,0,.85],[1.2,1,1],-.12);
  box(.19,2.5,.18,-.95,1.3,.3,'shadow').rotation.z=.22;
  break;
 case 'lookout':
  move('stand',[.65,0,.45],1.35,-.45,'wood');
  const compass=part('stand');if(compass)for(const child of compass.children)if(child.isMesh&&child.position.y>.85)role(child,'porcelain');
  polygon([[-3,3],[-1.9,-2.4],[-.8,-2.4],[1.3,3]],'#e6b961');
  break;
 case 'aquarium': {
  const jelly=parts('aquarium-jellyfish');
  jelly.forEach((o,i)=>stage('jelly-'+i,[o],o.position.toArray(),[.3+(i%2)*.65,1.7+i*.45,-3.1-i*.9],i===0?2.8:1.15,0));
  box(.6,6,1.2,-1.5,2,-.5,'shadow');
  break;
 }
 case 'darkroom':
  move('bench',[.1,0,.45],1.05,.38,'shadow');
  for(let i=0;i<5;i++){const print=part('darkroom-print-'+i);if(print)role(print,'porcelain');}
  parts('darkroom-print-0').concat(parts('darkroom-print-1'),parts('darkroom-print-2'),parts('darkroom-print-3'),parts('darkroom-print-4')).forEach((o,i)=>stage('print-'+i,[o],o.position.toArray(),[-1.25+i*.62,2.55-i*.17,-.4-i*.3],1.65,0));
  break;
 case 'observatory':
  move('pier',[.7,0,-.65],1.28,-.6,'ochre');move('desk',[-1.2,0,1.15],1.4,.5,'secondary');
  {const scope=part('observatory-telescope');if(scope){const pivot=new THREE.Group();pivot.rotation.z=-.58;scope.parent.add(pivot);pivot.position.copy(scope.position);scope.position.set(0,0,0);pivot.add(scope);}}
  break;
 case 'bakery':
  table([-.65,0,.9],1.35,.5,'wood');move('rack',[1.3,0,-.4],1.35,-.4,'accent');
  break;
 case 'hammam':
  move('kurna',[.8,0,-1.5],1.8,-.2,'accent');move('ledge',[-1.2,0,1.15],1.4,.5,'plaster');
  polygon([[-3,2.9],[-1.4,-3.4],[-.5,-3.4],[1.6,2.9]],'#fff1c5',.015);
  break;
 case 'airport':
  parts('airport-seat').forEach((o,i)=>stage('seat-bank-'+i,[o],o.position.toArray(),i===0?[-1.4,0,-1.3]:[1.1,0,1.15],1.15,i===0?.5:-.5));
  move('parked',[1.8,.75,-9.5],.85,-.4,'porcelain');
  polygon([[-3,3],[-1,-3],[0,-3],[2.5,3]],'#e1b581');
  break;
 case 'gallery':
  move('gallery-bench',[-.75,0,.7],1.45,.65,'accent');
  zone('main-painting',o=>o.position.z< -3.6&&o.position.z> -3.9&&o.position.y> .8&&o.position.x>-2.1&&o.position.x<1.1,[-.65,1.88,-3.8],[1.05,1.95,-3.8],.85,0);
  polygon([[-3,3],[-2.5,-3.6],[-.5,-3.6],[2.6,3]],'#f5c778');
  break;
 case 'lake':
  move('lake-boat',[-.7,.02,1.1],1.15,-.58,'wood');
  zone('lotus-bank',o=>o.name==='lake-lotus-pad'&&o.position.x>0,[1,0,-3],[1.2,0,-1.5],1.65,0);
  flowers(1.5,.05,-2,1.0,'secondary',5);
  break;
 }
}
