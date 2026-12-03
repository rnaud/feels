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
 case 'paris': {
  // A continuous city block and its pavement, not a freestanding facade.
  const facade=part('facade');
  if(facade){
   for(const [x,w,h,color] of [[-6.1,6.5,8.3,'#c69d7d'],[5.85,6.0,7.6,'#cfb480'],[-12.4,6.2,7.5,'#b7a18a'],[11.85,6,9.0,'#b39b87']]){
    box(w,h,2,x,h/2,-.6,color,facade);box(w,.15,.35,x,.10,.55,'wood',facade);
    box(w,.14,.30,x,2.35,.53,'porcelain',facade);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
     const xx=x+(col-1)*w*.27,yy=3.15+row*1.55;
     box(.66,.99,.05,xx,yy,.43,'shadow',facade);box(.81,.08,.18,xx,yy-.54,.51,'plaster',facade);
    }
    for(const dx of [-w*.26,w*.26])box(w*.33,1.6,.05,x+dx,.95,.43,'secondary',facade);
   }
  }
  // Move the curb and terrace furniture with the buildings, preserving the street.
  const street=part('paris-street');
  if(street){
   box(36,.12,4.3,2.5,-.06,-5.9,'#b3aaa0',street);
   box(36,.12,.15,2.5,-.015,-3.78,'#e1c9a1',street);
   stage('street',[street],[2.5,0,-7.3],[-1.4,0,-6.1],1,-.20);
  }
  table([.85,0,.95],.72,-.4,'secondary');
  zone('near-chairs',o=>o.userData.paintPart==='chair'&&o.position.z> -1,[0,0,0],[-.9,0,.4],1.15,.25);
  polygon([[-18,-3],[18,-3],[18,8],[-18,8]],'#697f96');
  break;
 }
 case 'train':
  // Seats face one another across a supported table within the window bay.
  // Keep the complete compartment in its authored coordinates.
  role(part('table'),'wood');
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
  // Pots stay on the benches that support them.
  polygon([[-.6,3],[-.2,-4],[.9,-4],[2.7,3]],'#e3b75e');
  vase(2.4,.75,-1.0,1.3,'secondary');
  break;
 case 'jazz':
  table([1.5,0,1.45],.8,0,'accent');
  // The piano, player and stool retain their common stage floor.
  move('bass',[.6,.43,-3.1],1.5,-.25,'ochre');
  curtain(2.65,1.8,-1.8,1.6,4.2,'accent');
  break;
 case 'rooftop':
  table([1.28,0,1.15],1.0,-.55,'secondary');move('chair',[-1.6,0,.2],1.2,.35,'accent');
  stage('clothesline',[part('rooftop-drying')],[0,0,-1.9],[-.5,0,-.65],1.15,.3);
  break;
 case 'ferry':
  zone('deck-rail',o=>o.name==='ferry-lifebuoy'||(o.position.z>=-2.31&&o.position.z<=-2.29),[0,0,-2.3],[.3,0,-.75],1.15,-.4);
  role(part('ferry-lifebuoy'),'accent');move('bench',[-1.65,0,1.2],1.25,.7,'secondary');
  break;
 case 'kitchen':
  table([-.8,0,.8],1.25,.6,'secondary');move('chair',[1.6,0,.3],1.2,-.65,'accent');
  // Keep the window clear of the wall clock and centered over the sink.
  break;
 case 'laundromat':
  stage('washer-row',parts('washer-case-0').concat(parts('washer-case-1'),parts('washer-case-2')),[0,0,-2.75],[-.25,0,-2.5],1,.10);
  // The basket and book remain on their original bench, with a clear aisle.
  role(part('laundry-basket'),'secondary');
  break;
 case 'cinema':
  // Rows, central aisle and stage share one axis. Keep their relative positions.
  break;
 case 'picnic':
  zone('blanket-still-life',o=>o.position.y< .3&&o.position.z> -1.1&&Math.abs(o.position.x)<1.5,[0,0,.35],[.65,0,.65],1.35,-.5);
  // Keep the tree trunk beneath its extended canopy.
  break;
 case 'pottery':
  move('pottery-wheel',[.85,0,.7],1.25,-.5,'wood');
  // Wall shelves retain their depth; vertical brackets carry all three shelves.
  for(const x of [-2.5,-.95])box(.08,2.7,.30,x,1.38,-3.08,'wood');
  // A small group of oversized vessels supplies a coherent blue silhouette.
  for(let i=0;i<3;i++)mesh(new THREE.CylinderGeometry(.16+i*.06,.18,.5+i*.2,24),-1.3+i*.36,.25+i*.1,.8-i*.15,i===1?'accent':'secondary');
  break;
 case 'porch':
  move('porch-swing',[.4,3.35,-.25],[1.4,1,1.4],-.6,'secondary');
  // Give the relocated swing a real frame at its suspension points.
  {const frame=new THREE.Group();frame.name='porch-swing-frame';world.add(frame);frame.position.set(.4,0,-.25);frame.rotation.y=-.6;
   box(3.5,.18,.28,0,3.43,0,'wood',frame);
   for(const x of [-1.65,1.65])box(.16,3.4,.22,x,1.7,0,'wood',frame);
  }
  flowers(-1.55,-.15,-1.8,2.4,'accent',15);
  break;
 case 'kyoto':
  table([-.95,0,1.0],1.5,.48,'wood');
  move('kyoto-maple',[.5,0,-5.3],1.55,0);
  // Shoji stays in the wall opening.
  break;
 case 'marrakech':
  {const fountain=part('marrakech-fountain');if(fountain)stage('fountain',[fountain,part('marrakech-pigeon')],fountain.position.toArray(),[1.05,0,-1.6],1.45);}
  table([-1.1,0,1.15],1.45,.3,'secondary');
  polygon([[-2.8,3],[-2.6,-3.6],[.2,-3.6],[3.8,3]],'#bd6d54');
  break;
 case 'oaxaca':
  table([.85,0,.65],1.5,.55,'secondary');
  // The doorway and climbing vine remain against the courtyard wall.
  break;
 case 'hanoi':
  // Rail, coffee tray, balcony posts and street frontage retain their shared alignments.
  break;
 case 'kenya':
  flat(6,3.0,0,.012,.55,'wood');
  table([-1.4,0,.95],1.6,.42,'wood');
  zone('left-acacia',o=>o.name==='kenya-acacia'&&o.position.x< -4,[-4.8,0,-6.8],[-3.8,0,-4.5],1.5,0);
  break;
 case 'reykjavik':
  // Keep the pool coping and bench supports aligned with the water.
  for(let i=0;i<7;i++)ball(.65,.28,.5,-2.4+i*.4,.1,-.5-i*.55,'shadow');
  break;
 case 'mumbai':
  stage('chai-stall',[part('mumbai-stall')],[0,0,.4],[-.35,0,.4],1.1,.12);
  role(part('counter'),'secondary');role(part('mumbai-tarp'),'ochre');
  break;
 case 'buenosaires':
  zone('bandoneon-table',o=>o.userData.paintPart==='table'||o.name==='buenosaires-bandoneon'||(o.userData.paintPart==='chair'&&o.position.z> -1),[-1.72,0,-.1],[-.95,0,.65],1.5,.45);
  // The instrument rests on the tabletop and travels with the nearby chair.
  polygon([[-3,2.9],[-1,-3.7],[1,-3.7],[4,2.9]],'#e1a858');
  curtain(2.9,1.7,-2.8,1.2,3.6,'accent');
  break;
 case 'lisbon':
  move('counter',[.45,0,.55],1.15,-.5,'secondary');
  move('lisbon-pigeonholes',[-.7,0,-3.72],[1.15,1,1]);
  break;
 case 'havana':
  move('havana-rocking-chair',[.65,0,-.1],1.65,-.55,'secondary');table([-1.25,0,1.05],1.3,.35,'accent');
  polygon([[-3,3],[.2,-3.55],[1.8,-3.55],[4,3]],'#e8b762');
  break;
 case 'berlin':
  // The booth, DJ and riser keep their original common floor.
  zone('near-speaker',o=>o.isGroup&&o.position.x< -2&&o.position.z< -3,[-2.2,0,-3.6],[-1.65,0,.15],1.3,.5);
  polygon([[-1,3],[.4,-3.4],[1.2,-3.4],[3,3]],'#166f8c');
  break;
 case 'car':
  // Dashboard, gauges, wipers, wheel and windshield pillars stay connected.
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
  {const old=part('darkroom-drying-line');if(old)old.visible=false;
   const point=x=>new THREE.Vector3(x,2.55-(x+1.25)*.17/.62,-.4-(x+1.25)*.3/.62);
   const cord=mesh(new THREE.TubeGeometry(new THREE.LineCurve3(point(-3.1),point(3.1)),32,.018,8,false),0,0,0,'wood');cord.name='darkroom-connected-line';
  }
  break;
 case 'observatory':
  move('pier',[.35,0,-.95],1.15,.15,'ochre');move('desk',[-1.2,0,1.15],1.4,.5,'secondary');
  {const scope=part('observatory-telescope');if(scope){const pivot=new THREE.Group();pivot.rotation.z=.20;scope.parent.add(pivot);pivot.position.copy(scope.position);scope.position.set(0,0,0);pivot.add(scope);}}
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
  stage('main-painting',[part('gallery-artwork'),...layer.children.filter(o=>o.position.z< -3.6&&o.position.z> -3.9&&o.position.y>.8)],[-.65,1.88,-3.8],[.4,1.88,-3.8],1,0);
  polygon([[-3,3],[-2.5,-3.6],[-.5,-3.6],[2.6,3]],'#f5c778');
  break;
 case 'lake':
  move('lake-boat',[-.7,.02,1.1],1.15,-.58,'wood');
  zone('lotus-bank',o=>o.name==='lake-lotus-pad'&&o.position.x>0,[1,0,-3],[1.2,0,-1.5],1.65,0);
  flowers(1.5,.05,-2,1.0,'secondary',5);
  break;
 }
}
