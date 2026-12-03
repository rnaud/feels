import * as THREE from 'three';
import { createNightStyle } from './night-style.js';

// Two in the morning, at the edge of a concrete dance floor. One model, drawn
// twice: in the collection's black ink, and in neon on black (night-style.js).
export const BEATS_PER_SECOND=128/60;
export const beatPulse=t=>Math.exp(-((t*BEATS_PER_SECOND)%1)*4.5);

export function createBerlinScene(h){
 const {root,animations,group,mesh,box,ball,cyl,line,rod,ellipse,rect,shadow,person,occasion,ink,paper,shaded,dark,hatch,wallHatch,rnd}=h;
 const ring=(p,x,y,z,r,heavy=false)=>{const pts=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z]);}return line(p,pts,heavy,false,true);};

 function build(key,night){
  const g=group(root);g.name=night?'berlin-neon':'berlin';
  const animate=fn=>animations[key].push(fn);
  const room={x:4.6,top:3.62,back:-4.3,front:4.2};

  // A concrete box: board-marked walls, a low ceiling, a worn floor.
  box(g,9.6,.10,9.2,0,-.05,-.1,paper,.01);
  box(g,9.6,3.7,.20,0,1.82,room.back-.1,shaded,.01);
  for(const side of [-1,1])box(g,.20,3.7,9.2,side*(room.x+.1),1.82,-.1,shaded,.01);
  box(g,9.6,.12,9.2,0,room.top+.06,-.1,shaded,.01);
  {const seg=[];
   for(let i=0;i<=7;i++){const x=-4.2+i*1.2;seg.push([[x,.02,room.back+.012],[x,room.top,room.back+.012]]);}
   for(const y of [1.2,2.4])seg.push([[-room.x,y,room.back+.012],[room.x,y,room.back+.012]]);
   for(let i=0;i<7;i++){const z=-3.4+i*1.1;for(const side of [-1,1])seg.push([[side*(room.x-.012),.02,z],[side*(room.x-.012),room.top,z]]);}
   hatch(g,seg);
   for(let i=0;i<7;i++)for(const y of [.6,1.8,3.0])ball(g,.022,.022,.008,-3.6+i*1.2,y,room.back+.01,ink);
   const scuffs=[];for(let i=0;i<70;i++){const x=(rnd()-.5)*7.6,z=-3.4+rnd()*5.6,l=.10+rnd()*.25;scuffs.push([[x,.006,z],[x+l,.006,z+(rnd()-.5)*.08]]);}
   hatch(g,scuffs);
  }
  // Pipes and a cable tray under the ceiling.
  for(const [z,r]of [[-1.9,.05],[-.35,.035]])rod(g,[-room.x,3.36,z],[room.x,3.36,z],r,shaded);
  for(let i=0;i<6;i++){const x=-3.9+i*1.56;line(g,[[x,room.top,-1.9],[x,3.41,-1.9]],true);}

  // Two pillars frame the floor; the left one has collected stickers.
  for(const side of [-1,1]){box(g,.56,3.62,.56,side*2.95,1.81,-.75,dark,.02);wallHatch(g,side*2.95,1.5,-.465,.40,2.2,30);}
  for(const [x,y,w,hh,r]of [[-3.02,1.42,.20,.13,.15],[-2.86,1.60,.14,.14,-.2],[-2.98,1.78,.22,.09,.05],[-2.84,1.30,.11,.16,.3]]){const s=group(g,x,y,-.462);s.rotation.z=r;box(s,w,hh,.006,0,0,0,paper,.002);line(s,[[-w*.3,0,.006],[w*.3,0,.006]],true);}

  // The booth: two decks, a mixer, a small lamp, and someone who is not in a hurry.
  const booth=group(g,0,0,-3.25);booth.userData.paintPart="booth";
  box(booth,2.4,1.02,.78,0,.51,0,dark,.015);rect(booth,0,.52,.40,2.1,.78,.02,true);
  for(let i=0;i<9;i++)line(booth,[[-.92+i*.23,.18,.40],[-.92+i*.23,.86,.40]]);
  box(booth,2.56,.05,.90,0,1.045,0,shaded,.01);
  const platters=[];
  for(const x of [-.66,.66]){
   box(booth,.52,.05,.50,x,1.095,.02,shaded,.01);
   const platter=group(booth,x-.03,1.13,.02);cyl(platter,.19,.19,.016,0,0,0,ink);ellipse(platter,.19,.19,0,.012,0,true);cyl(platter,.06,.06,.006,0,.012,0,paper);line(platter,[[0,.018,0],[.17,.018,0]],false,true);
   rod(booth,[x+.20,1.14,-.16],[x+.08,1.15,.06],.006,ink);platters.push(platter);
  }
  animate(t=>platters.forEach((p,i)=>p.rotation.y=-t*(3.4+i*.12)));
  box(booth,.44,.06,.48,0,1.10,.02,shaded,.01);
  for(let i=0;i<4;i++){ball(booth,.016,.012,.016,-.15+i*.10,1.14,-.12,ink);line(booth,[[-.15+i*.10,1.135,.02],[-.15+i*.10,1.135,.18]],true);}
  {const lamp=new THREE.CatmullRomCurve3([[1.02,1.07,-.2],[1.03,1.30,-.2],[.94,1.42,-.14],[.84,1.38,-.06]].map(a=>new THREE.Vector3(...a)));mesh(booth,new THREE.TubeGeometry(lamp,20,.007,6,false),0,0,0,ink,false);ball(booth,.035,.022,.035,.83,1.365,-.05,ink);}
  box(g,1.5,.24,.7,0,.12,-3.98,shaded,.01);
  const dj=person(g,0,.24,-3.95,1.34,true,false);dj.rotation.y=-Math.PI/2;
  {const head=dj.userData.head;line(head,[[0,.03,-.068],[0,.115,0],[0,.03,.068]],true);for(const side of [-1,1])ball(head,.028,.04,.018,0,0,side*.068,ink);}
  animate(t=>{dj.userData.head.rotation.z=-.10-beatPulse(t)*.10;dj.userData.upper.rotation.x=Math.sin(t*BEATS_PER_SECOND*Math.PI)*.035;});

  // Speaker stacks. The cones move with the kick.
  const cones=[];
  for(const side of [-1,1]){
   const stack=group(g,side*2.2,0,-3.6);stack.rotation.y=-side*.16;
   box(stack,.98,1.10,.72,0,.55,0,dark,.02);box(stack,.98,.86,.72,0,1.54,0,dark,.02);box(stack,.92,.40,.66,0,2.18,0,shaded,.02);
   for(const [y,r]of [[.55,.36],[1.54,.29]]){ring(stack,0,y,.368,r,true);ring(stack,0,y,.37,r*.72);const cone=mesh(stack,new THREE.CircleGeometry(r*.5,24),0,y,.366,ink,false);cones.push(cone);}
   rect(stack,0,2.18,.335,.72,.20,.03,true);for(let i=0;i<7;i++)line(stack,[[-.30+i*.10,2.10,.336],[-.30+i*.10,2.26,.336]]);
   for(const [x,y]of [[-.40,.10],[.40,.10],[-.40,1.00],[.40,1.00]])ball(stack,.018,.018,.008,x,y,.362,ink);
   line(g,[[side*1.72,.02,-3.3],[side*1.45,.05,-3.0],[side*1.22,.02,-3.1],[side*1.15,.30,-2.9]],true);
  }
  animate(t=>{const k=1+beatPulse(t)*.16;for(const cone of cones)cone.scale.set(k,k,1);});

  // A lighting truss with four cans that wander over the crowd.
  const truss=group(g,0,3.12,-2.55);
  for(const [y,z]of [[.10,-.10],[.10,.10],[-.10,0]])rod(truss,[-3.9,y,z],[3.9,y,z],.016,shaded);
  {const seg=[];for(let i=0;i<26;i++){const x=-3.9+i*.3;seg.push([[x,.10,.10],[x+.15,-.10,0]],[[x+.15,-.10,0],[x+.3,.10,.10]],[[x,.10,-.10],[x+.15,-.10,0]]);}hatch(truss,seg);}
  for(const x of [-3.3,3.3])rod(truss,[x,.10,0],[x,.50,0],.012,ink);
  const cans=[];
  for(let i=0;i<4;i++){
   const pivot=group(truss,-2.55+i*1.7,-.20,0);
   rod(pivot,[0,.10,0],[0,0,0],.012,ink);cyl(pivot,.085,.11,.26,0,-.13,0,dark);ellipse(pivot,.11,.11,0,-.26,0,true);
   for(const [dx,dz]of [[-.42,0],[.42,0],[0,.30]])line(pivot,[[dx*.2,-.27,dz*.2],[dx,-2.9,dz]]);
   cans.push(pivot);
  }
  animate(t=>cans.forEach((pivot,i)=>{pivot.rotation.x=-.42+Math.sin(t*.43+i*1.9)*.30;pivot.rotation.z=Math.sin(t*.31+i*2.4)*.42;}));

  // The mirror ball turns slowly, whatever the tempo is.
  const mirror=group(g,0,2.82,-1.15);rod(g,[0,room.top,-1.15],[0,3.10,-1.15],.006,ink);
  const turning=group(mirror);ball(turning,.27,.27,.27,0,0,0,paper);
  for(let i=1;i<6;i++){const a=i/6*Math.PI,y=Math.cos(a)*.272,r=Math.sin(a)*.272;ellipse(turning,r,r,0,y,0,i===3);}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,pts=[];for(let j=0;j<=8;j++){const b=j/8*Math.PI;pts.push([Math.cos(a)*Math.sin(b)*.273,Math.cos(b)*.273,Math.sin(a)*Math.sin(b)*.273]);}line(turning,pts);}
  animate(t=>turning.rotation.y=t*.25);

  // Lasers fan out from above the booth and sway across the room.
  const fan=group(g,0,3.30,room.back+.25);cyl(fan,.05,.05,.12,0,0,0,ink);
  for(let i=0;i<7;i++)line(fan,[[0,0,0],[(i-3)*1.25,-.95-Math.abs(i-3)*.06,7.4]]);
  animate(t=>{fan.rotation.z=Math.sin(t*.23)*.20;fan.rotation.x=Math.sin(t*.37)*.05;});

  // The floor: a few people, each in their own night.
  const dancers=[[-1.75,-1.95,1.24,1.45,0,true,false],[-.72,-2.35,1.30,1.75,1.3,false,true],[.95,-1.70,1.22,1.30,2.2,true,false],[1.55,-2.45,1.32,1.9,.6,false,false],[2.0,-1.45,1.20,1.55,3.1,true,true],[-1.15,-.95,1.26,1.62,4.0,false,false]];
  for(const [x,z,s,turn,phase,coat,reaching]of dancers){
   const d=person(g,x,0,z,s,coat,false);d.rotation.y=turn;
   const {upper,head,arms}=d.userData;let arm=null;
   if(reaching){arm=group(upper,.02,.30,.08);rod(arm,[0,0,0],[.06,.20,.03],.017,coat?shaded:paper);rod(arm,[.06,.20,.03],[.03,.42,.01],.014,coat?shaded:paper);ball(arm,.024,.03,.02,.03,.45,.01,paper);}
   animate(t=>{
    const b=t*BEATS_PER_SECOND*Math.PI*2+phase;
    d.position.y=(.5-.5*Math.cos(b))*.035*s;d.rotation.y=turn+Math.sin(b*.25)*.22;
    upper.rotation.z=Math.sin(b*.5)*.07;upper.rotation.x=Math.sin(b*.5+1)*.04;
    head.rotation.z=-.06-Math.sin(b)*.06;arms.rotation.x=Math.sin(b*.5)*.25;
    if(arm)arm.rotation.z=Math.sin(b*.5)*.22;
   });
  }
  // Someone resting against the right pillar, only nodding.
  const leaner=person(g,2.52,0,-.42,1.26,true,false);leaner.rotation.y=2.6;leaner.rotation.z=-.07;
  animate(t=>leaner.userData.head.rotation.z=-.05-beatPulse(t)*.07);

  // Low fog drifts between ankles.
  const wisps=[];
  for(let k=0;k<7;k++){const x=-3.4+rnd()*4.6,y=.10+rnd()*.42,z=-2.9+rnd()*3.2,len=1.3+rnd()*1.5;const w=line(g,[[x,y,z],[x+len*.5,y,z],[x+len,y,z]]);wisps.push({a:w.geometry.attributes.position,x,y,z,len,k});}
  animate(t=>{for(const {a,x,y,z,len,k}of wisps){const drift=Math.sin(t*.11+k*1.7)*.55;for(let i=0;i<a.count;i++){const u=i/(a.count-1);a.setXYZ(i,x+drift+u*len,y+Math.sin(u*7+t*.45+k*2.1)*.05*Math.sin(u*Math.PI),z+Math.cos(u*5+t*.3+k)*.05);}a.needsUpdate=true;}});
  // Every so often the smoke machine beside the booth breathes out.
  const fog=group(g,-1.55,.34,-2.95);fog.name='berlin-fog';
  for(let i=0;i<6;i++){const cx=(rnd()-.5)*.7,cy=(rnd()-.3)*.34,r=.16+rnd()*.20,pts=[];for(let j=0;j<12;j++){const a=j/12*Math.PI*2,rr=r*(.82+.18*Math.sin(j*2.4+i));pts.push([cx+Math.cos(a)*rr*1.5,cy+Math.sin(a)*rr,(i-3)*.10]);}line(fog,pts,i%3===0,false,true);}
  box(g,.34,.24,.30,-1.55,.12,-3.45,dark,.02);cyl(g,.05,.065,.10,-1.55,.20,-3.27,ink);
  occasion(g,key,'smoke-machine',(u,e)=>{fog.visible=u>=0;const v=Math.max(0,u);fog.scale.setScalar(Math.max(.001,e*(.8+v*1.1)));fog.position.set(-1.55+v*.5,.34+v*.26,-2.95+v*.9);},{start:14,duration:10,period:46,sound:'hiss',pan:-.3});

  // Within reach: a cable-drum table, two bottles, a cloakroom tag, earplugs.
  const table=group(g,.62,0,1.42);table.userData.paintPart="table";
  cyl(table,.64,.64,.05,0,.025,0,shaded);cyl(table,.25,.25,.70,0,.40,0,shaded);cyl(table,.64,.64,.05,0,.775,0,paper);ellipse(table,.64,.64,0,.802,0,true);ellipse(table,.07,.07,0,.802,0,true);
  for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;ball(table,.018,.008,.018,Math.cos(a)*.18,.803,Math.sin(a)*.18,ink);}
  for(let i=0;i<9;i++){const a=i*.7;line(table,[[Math.cos(a)*.25,.08,Math.sin(a)*.25],[Math.cos(a)*.25,.72,Math.sin(a)*.25]]);}
  shadow(g,.50,.004,1.50,.72,.42,60);
  function bottle(x,z,mat,empty){
   const b=group(table,x,.80,z);cyl(b,.046,.046,.19,0,.095,0,mat);cyl(b,.017,.044,.085,0,.232,0,mat);cyl(b,.019,.019,.045,0,.295,0,mat);ellipse(b,.02,.02,0,.318,0,true);
   rect(b,0,.10,.048,.07,.085,.012);if(!empty)cyl(b,.021,.021,.012,0,.322,0,ink);
   shadow(table,x-.05,.803,z+.03,.10,.06,14);return b;
  }
  bottle(-.34,.10,shaded,true).scale.setScalar(.9);bottle(.12,-.26,dark,false).scale.setScalar(.9);
  const tag=group(table,.26,.806,.16);tag.rotation.y=.5;box(tag,.085,.006,.13,0,0,0,paper,.002);line(tag,[[-.022,.005,-.02],[.022,.005,-.02]],true);line(tag,[[-.022,.005,.01],[.012,.005,.01]]);ellipse(tag,.008,.008,0,.005,-.048);line(tag,[[0,.004,-.05],[-.05,.004,-.12],[.03,.004,-.17],[.09,.004,-.10]]);
  for(const [x,z]of [[.10,.30],[.15,.33]])ball(table,.016,.014,.022,x,.815,z,ink);
  // A tired sofa along the left, with a jacket somebody will come back for.
  const sofa=group(g,-2.55,0,.85);sofa.rotation.y=.42;
  box(sofa,1.7,.34,.82,0,.26,0,shaded,.10);box(sofa,1.7,.80,.24,0,.66,-.36,shaded,.11);for(const x of [-.86,.86])box(sofa,.20,.50,.84,x,.40,0,shaded,.09);
  line(sofa,[[-.70,.44,.38],[0,.42,.42],[.70,.44,.38]],true);line(sofa,[[0,.43,-.22],[0,.43,.40]]);
  ball(sofa,.30,.11,.24,.36,.50,.02,dark);line(sofa,[[.14,.56,.12],[.36,.62,.06],[.60,.54,.14]],true);
  shadow(g,-2.45,.004,1.0,.95,.5,60);

  if(night)lightUp(g,key,{cans,mirror,room,fan});
  return g;
 }

 // Only the neon version owns coloured light: beams, laser glow, mirror-ball spots.
 function lightUp(g,key,{cans,mirror,room,fan}){
  const style=createNightStyle();style.apply(g,h);
  const animate=fn=>{animations[key].push(fn);fn(0);};
  animate(t=>{style.uniforms.time.value=t;style.uniforms.beat.value=beatPulse(t);});
  const colors=[0xff2a94,0x7a5cff,0x24d8ff,0xff2a94];
  const beams=cans.map((pivot,i)=>{
   const geo=new THREE.ConeGeometry(.62,3.3,28,1,true);geo.translate(0,-1.65-.26,0);
   const beam=new THREE.Mesh(geo,style.light(colors[i],.11));pivot.add(beam);
   const lens=new THREE.Mesh(new THREE.CircleGeometry(.10,20),style.light(colors[i],.9));lens.rotation.x=Math.PI/2;lens.position.y=-.262;pivot.add(lens);
   return beam;
  });
  animate(t=>beams.forEach((beam,i)=>beam.material.opacity=.07+.07*beatPulse(t)+.02*Math.sin(t*.7+i)));
  // A thin sheet of light in the plane of the lasers.
  {const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(-3.75,7.4);shape.lineTo(3.75,7.4);shape.closePath();const sheet=new THREE.Mesh(new THREE.ShapeGeometry(shape),style.light(0x24d8ff,.035));sheet.rotation.x=Math.PI/2+.135;fan.add(sheet);}
  // Mirror-ball spots, cast on the real walls, floor and ceiling.
  const count=90,center=mirror.position,dirs=[];
  for(let i=0;i<count;i++){const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=i*2.399963;dirs.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
  const positions=new THREE.Float32BufferAttribute(new Float32Array(count*3),3);
  const spots=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',positions),new THREE.PointsMaterial({color:0xfff2ff,size:4.5,sizeAttenuation:false,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));
  spots.name='berlin-mirror-spots';spots.frustumCulled=false;g.add(spots);
  const lo=[-room.x,0,room.back],hi=[room.x,room.top,room.front],c=[center.x,center.y,center.z];
  animate(t=>{
   const a=t*.25,ca=Math.cos(a),sa=Math.sin(a);
   for(let i=0;i<count;i++){
    const d=[dirs[i][0]*ca+dirs[i][2]*sa,dirs[i][1],dirs[i][2]*ca-dirs[i][0]*sa];let reach=Infinity;
    for(let axis=0;axis<3;axis++){if(Math.abs(d[axis])<1e-6)continue;const hit=((d[axis]>0?hi[axis]:lo[axis])-c[axis])/d[axis];if(hit<reach)reach=hit;}
    reach*=.994;positions.setXYZ(i,c[0]+d[0]*reach,c[1]+d[1]*reach,c[2]+d[2]*reach);
   }
   positions.needsUpdate=true;
  });
 }

 return {ink:()=>build('berlinStudy',false),neon:()=>build('berlinNeonStudy',true)};
}
