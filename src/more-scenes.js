import * as THREE from 'three';
import { paintRole } from './painting-style.js';

// Ten additional quiet places built in the shared geometry kit: real volumes,
// painted surfaces, continuous gentle motion, and one recurring event.
export function createMoreScenes(h){
 const {root,animations,group,mesh,box,ball,cyl,line,rod,ellipse,rect,shadow,coffee,book,person,flutterInk,occasion,ink,plain,paper,shaded,dark,rain,hatch,wallHatch,rnd}=h;

 function steam(parent,key,x,y,z,height=.30,spread=.04,white=false){
  const g=group(parent,x,y,z),wisps=[];
  for(let k=0;k<2;k++){const w=line(g,[[k*spread-.02,0,0],[0,height*.45,0],[0,height,0]],false,white);wisps.push(w.geometry.attributes.position);}
  animations[key].push(t=>{for(let k=0;k<wisps.length;k++){const p=wisps[k];for(let i=0;i<p.count;i++){const u=i/(p.count-1);p.setXYZ(i,k*spread-.02+Math.sin(u*9-t*1.5+k)*.035*u,height*u,Math.cos(u*7-t*1.1+k)*.03*u);}p.needsUpdate=true;}});
  return g;
 }
 function pine(parent,x,y,z,s=1){
  const g=group(parent,x,y,z);g.scale.setScalar(s);paintRole(g,"foliage");
  rod(g,[0,0,0],[0,1.7,0],.020,shaded);
  for(let tier=0;tier<4;tier++)mesh(g,new THREE.ConeGeometry(.44-tier*.085,.70,9),0,.45+tier*.34,0,shaded);
  const seg=[];
  for(let k=0;k<12;k++){
   const yy=.22+k*.115,w=(1.75-yy)*.30;
   for(let j=0;j<6;j++){
    const a=j/6*Math.PI*2+k*.35,xx=Math.cos(a)*w,zz=Math.sin(a)*w;
    seg.push([[0,yy+.16,0],[xx,yy-.02,zz]],[[xx*.55,yy+.07,zz*.55],[xx*.72,yy-.04,zz*.72]]);
   }
  }
  hatch(g,seg);return g;
 }
 function ringXY(parent,x,y,z,r,heavy=false,white=false){
  const pts=[];for(let i=0;i<28;i++){const a=i/28*Math.PI*2;pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z]);}
  return line(parent,pts,heavy,white,true);
 }
 function clockPendulum(parent,key,x,y,z,scale=1){
  const c=group(parent,x,y,z);c.scale.setScalar(scale);
  const face=cyl(c,.24,.24,.035,0,0,0,paper);face.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;line(c,[[Math.sin(a)*.18,Math.cos(a)*.18,.024],[Math.sin(a)*.21,Math.cos(a)*.21,.024]]);}
  line(c,[[0,.13,.028],[0,0,.028],[.10,-.04,.028]],true);
  box(c,.36,.44,.07,0,-.42,-.04,shaded,.025);
  const pend=group(c,0,-.20,.025);rod(pend,[0,0,0],[0,-.34,0],.008,ink);ball(pend,.06,.06,.016,0,-.34,.014,paper);
  animations[key].push(t=>pend.rotation.z=Math.sin(t*2.0)*.22);
  return c;
 }

 // 1. Waiting out the storm — seated inside a parked car during heavy rain.
 function car(){
  const key='carStudy',g=group(root);g.name='car';
  // Exterior wet road, fence posts, diner sign and swaying pines beyond the windshield.
  line(g,[[-9,.02,-2.2],[9,.02,-2.2]],false);
  line(g,[[-2.4,.02,-1.6],[-.55,.68,-18]],true);line(g,[[2.4,.02,-1.6],[.55,.68,-18]],true);
  for(let i=0;i<7;i++){const u=i/6,z=-2.8-u*12.5,y=.02+u*.58;line(g,[[0,y,z],[0,y+.03,z-.75]],true);}
  for(const side of [-1,1])for(let i=0;i<5;i++){const z=-3.2-i*2.4;rod(g,[side*(2.6-i*.18),.02,z],[side*(2.6-i*.18),.56,z],.03,shaded);}
  const pines=[];
  for(const [x,z,s]of [[-3.8,-6.2,1.9],[-2.5,-8.6,1.6],[-4.6,-10.8,2.2],[3.2,-6.5,1.8],[4.4,-9.2,2.1],[2.3,-11.5,1.5]]){
   const tr=pine(g,x,.02,z,s);pines.push({tr,phase:x*1.1+z*.4});
  }
  animations[key].push(t=>pines.forEach(({tr,phase})=>{tr.rotation.z=Math.sin(t*.9+phase)*.045;tr.rotation.x=Math.cos(t*.65+phase)*.02;}));
  // Distant roadside diner sign on the left shoulder.
  const sign=group(g,-2.25,0,-10.2);
  rod(sign,[0,.02,0],[0,2.75,0],.05,shaded);
  box(sign,1.55,.62,.10,0,2.55,0,paper,.04);rect(sign,0,2.55,.06,1.42,.50,.03,true);
  for(let i=0;i<5;i++)line(sign,[[-.52+i*.25,2.45,.07],[-.42+i*.25,2.65,.07]],true);
  // Slanting rain just outside the windshield.
  rain(g,key,0,1.42,.26,3.2,1.55,52);
  // Car cabin frame: roof header, A-pillars, side doors, curved dashboard.
  box(g,3.2,.18,.60,0,2.04,1.02,dark,.03);
  box(g,3.2,.10,2.2,0,2.10,2.1,shaded,.02);
  for(const side of [-1,1]){
   rod(g,[side*1.38,.86,.56],[side*1.26,1.98,.96],.07,dark);
   box(g,.16,1.15,2.2,side*1.46,.52,1.62,shaded,.03);
   line(g,[[side*1.36,.92,.64],[side*1.36,.92,2.55]],true);
  }
  // Curved dashboard, instrument hood, gauges, radio and glovebox.
  box(g,2.85,.34,.72,0,.70,.84,shaded,.06);
  box(g,2.85,.08,.76,0,.88,.82,paper,.03);
  box(g,.82,.22,.40,-.54,.96,.92,dark,.05);
  for(const dx of [-.70,-.38]){ringXY(g,dx,.96,1.13,.095,true);line(g,[[dx,.96,1.135],[dx+.055,.99,1.135]],true);}
  box(g,.56,.22,.06,.12,.76,1.19,paper,.02);rect(g,.12,.76,1.225,.48,.15,.012,true);
  for(const dx of [-.10,.34])ball(g,.022,.022,.020,dx,.76,1.225,ink);
  for(let i=0;i<6;i++)line(g,[[-.02+i*.05,.79,1.23],[-.02+i*.05,.73,1.23]]);
  rect(g,.86,.64,1.21,.68,.24,.02,true);
  // Steering wheel on the left, sleek rim leaving both dashboard gauges clearly readable.
  const wheel=group(g,-.54,.89,1.38);wheel.rotation.x=.36;
  mesh(wheel,new THREE.TorusGeometry(.25,.015,10,44),0,0,0,ink,false);
  cyl(wheel,.068,.068,.038,0,0,0,dark);
  for(const a of [Math.PI,0,-Math.PI/2])rod(wheel,[0,0,0],[Math.cos(a)*.235,Math.sin(a)*.235,0],.011,ink);
  // Paper bakery bag and warm coffee cup on the passenger dash.
  const bag=group(g,.76,.93,.82);bag.rotation.y=-.24;
  box(bag,.24,.28,.16,0,.14,0,paper,.015);
  line(bag,[[-.12,.24,.082],[0,.22,.084],[.12,.24,.082]],true);
  line(bag,[[-.09,.06,.082],[-.04,.16,.082],[.03,.08,.082]]);
  const cup=group(g,.44,.92,.88);
  cyl(cup,.055,.042,.15,0,.075,0,paper);cyl(cup,.059,.059,.020,0,.156,0,shaded);
  ellipse(cup,.058,.058,0,.167,0,true);steam(cup,key,0,.17,0,.22,.025);
  // Rearview mirror and swaying paper pine tree.
  rod(g,[0,1.98,.94],[0,1.80,.92],.012,ink);
  box(g,.44,.11,.045,0,1.78,.92,dark,.02);rect(g,0,1.78,.946,.39,.08,.012,true);
  const charm=group(g,0,1.72,.92);charm.name='car-freshener';
  line(charm,[[0,0,0],[0,-.16,0]],true);
  const pineShape=new THREE.Shape();
  pineShape.moveTo(0,-.15);pineShape.lineTo(-.06,-.24);pineShape.lineTo(-.03,-.24);pineShape.lineTo(-.08,-.32);
  pineShape.lineTo(.08,-.32);pineShape.lineTo(.03,-.24);pineShape.lineTo(.06,-.24);pineShape.closePath();
  mesh(charm,new THREE.ExtrudeGeometry(pineShape,{depth:.005,bevelEnabled:false}),0,0,0,paper);
  animations[key].push(t=>{charm.rotation.z=Math.sin(t*.85)*.09;charm.rotation.y=Math.sin(t*.42)*.22;});
  // Windshield wipers resting along the cowl.
  const wipers=[];
  for(const x of [-.66,.12]){
   const w=group(g,x,.92,.54);rod(w,[0,0,0],[.70,.05,0],.010,ink);rod(w,[.36,.025,.01],[.74,.055,.01],.014,ink);wipers.push(w);
  }
  // Event: a passing car sweeps headlights across the road, then wipers make one lazy pass.
  const passing=group(g,0,.25,-6.2);passing.name='car-passing';passing.visible=false;
  box(passing,1.55,.46,.62,0,.32,0,dark,.08);box(passing,.85,.32,.56,-.06,.66,0,dark,.08);
  for(const dx of [-.48,.48])ball(passing,.15,.15,.08,dx,.14,.30,ink);
  for(const dy of [.28,.38]){
   line(passing,[[.78,dy,.16],[2.9,dy+.12,.55]],true);
   line(passing,[[.78,dy,-.16],[2.9,dy+.04,.12]],false);
  }
  occasion(g,key,'passing-car',(u,e)=>{
   passing.visible=u>=0;
   const t=u<0?0:u;
   passing.position.set(-10+t*20,.25,-6.2);
   const wipe=u>=.45&&u<=.92?Math.sin((u-.45)/.47*Math.PI):0;
   for(const w of wipers)w.rotation.z=wipe*1.45;
  },{start:11,duration:7.2,period:41,sound:'wiper',pan:-.2});
  return g;
 }

 // 2. The fire lookout — glass-walled timber tower above pine ridges.
 function lookout(){
  const key='lookoutStudy',g=group(root);g.name='lookout';
  // Layered distant mountain ridges and sea of pine crowns far below eye level.
  for(const [z,yBase,amp,freq,phase]of [[-24,1.15,.95,.22,.4],[-16,.62,.68,.31,1.6],[-9.5,.08,.42,.44,2.8]]){
   const pts=[];for(let i=0;i<=40;i++){const x=-16+i*.8;pts.push([x,yBase+Math.sin(x*freq+phase)*amp+Math.cos(x*freq*1.7)*.22,z]);}
   line(g,pts,z>-12);
  }
  const clouds=[];
  for(let i=0;i<4;i++){
   const c=group(g,-6+i*4.2,2.65+(i%2)*.45,-19);
   line(c,[[-1.3,0,0],[-.6,.22,0],[.2,.28,0],[.9,.18,0],[1.4,0,0]],false);
   line(c,[[-1.1,-.04,0],[1.2,-.04,0]],false);
   clouds.push({c,x0:-6+i*4.2,speed:.14+i*.03});
  }
  animations[key].push(t=>clouds.forEach(({c,x0,speed})=>{c.position.x=((x0+t*speed+14)%28)-14;}));
  const crowns=[];
  for(let i=0;i<10;i++){
   const x=-5.6+i*1.25,z=-5.2-(i%3)*1.8,tr=pine(g,x,-1.65-(i%2)*.35,z,1.35+(i%3)*.22);
   crowns.push({tr,phase:i*.9});
  }
  animations[key].push(t=>crowns.forEach(({tr,phase})=>{tr.rotation.z=Math.sin(t*.55+phase)*.032;}));
  // Lookout cab floor, low timber wainscoting, corner posts and wraparound glass mullions.
  box(g,5.2,.10,5.0,0,-.05,.4,paper,.01);
  for(let i=0;i<11;i++)line(g,[[-2.5,.006,-1.9+i*.44],[2.5,.006,-1.9+i*.44]]);
  box(g,5.0,.86,.16,0,.43,-2.05,shaded,.015);
  for(const side of [-1,1])box(g,.16,.86,4.8,side*2.42,.43,.35,shaded,.015);
  for(const x of [-2.38,-.82,.82,2.38])box(g,.11,2.65,.11,x,1.32,-2.02,shaded,.01);
  for(const side of [-1,1])for(const z of [-.55,1.05])box(g,.11,2.65,.11,side*2.38,1.32,z,shaded,.01);
  box(g,5.2,.10,.20,0,2.60,-2.02,shaded,.01);
  for(const side of [-1,1])box(g,.20,.10,5.0,side*2.38,2.60,.40,shaded,.01);
  for(const y of [1.72,2.52])rod(g,[-2.38,y,-2.02],[2.38,y,-2.02],.014,shaded);
  // Overhead timber rafters.
  for(let i=0;i<4;i++)rod(g,[-2.38,2.62,-1.6+i*1.1],[2.38,2.62,-1.6+i*1.1],.028,shaded);
  // Exterior catwalk railing and spinning 3-cup anemometer.
  rod(g,[-3.1,1.02,-2.72],[3.1,1.02,-2.72],.020,shaded);
  rod(g,[-3.1,.56,-2.72],[3.1,.56,-2.72],.016,shaded);
  for(let i=0;i<9;i++){const x=-2.8+i*.7;rod(g,[x,0,-2.72],[x,1.04,-2.72],.016,shaded);}
  const anemo=group(g,1.52,1.62,-2.72);
  rod(anemo,[0,-.58,0],[0,.02,0],.012,ink);
  const cups=group(anemo,0,.02,0);cups.name='lookout-anemometer';
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3,arm=group(cups);arm.rotation.y=a;
   rod(arm,[0,0,0],[.18,0,0],.007,ink);ball(arm,.042,.042,.028,.19,0,.015,paper);
  }
  animations[key].push(t=>cups.rotation.y=t*3.8);
  // Centerpiece Osborne firefinder compass table.
  const stand=group(g,.08,0,.35);stand.userData.paintPart="stand";
  box(stand,.62,.86,.62,0,.43,0,shaded,.02);
  for(let i=0;i<3;i++)rect(stand,0,.22+i*.22,.32,.48,.16,.012,true);
  cyl(stand,.46,.46,.045,0,.89,0,paper);ellipse(stand,.46,.46,0,.916,0,true);
  ellipse(stand,.36,.36,0,.918,0,false);ellipse(stand,.20,.20,0,.918,0,false);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;line(stand,[[Math.cos(a)*.37,.919,Math.sin(a)*.37],[Math.cos(a)*.45,.919,Math.sin(a)*.45]]);}
  const alidade=group(stand,0,.92,0);
  rod(alidade,[-.44,.01,0],[.44,.01,0],.010,ink);
  rod(alidade,[-.42,.01,0],[-.42,.18,0],.008,ink);rod(alidade,[.42,.01,0],[.42,.18,0],.008,ink);
  // Side ledge with binoculars, field notebook, tin mug, and fluttering pinned map.
  box(g,.82,.05,.46,-1.18,.88,1.15,shaded,.012);
  const bino=group(g,-1.30,.95,1.14);bino.rotation.y=.35;
  for(const dx of [-.065,.065])cyl(bino,.038,.048,.20,dx,0,0,dark).rotation.x=Math.PI/2;
  box(bino,.13,.025,.05,0,.01,-.02,ink,.004);
  coffee(g,-.94,.91,1.18,key,.48);
  book(g,-.58,.93,1.22,.32,.24,-.18);
  const map=group(g,-1.55,1.52,-1.94);
  mesh(map,new THREE.PlaneGeometry(.46,.58,8,10),0,-.29,0,paper,false);
  rect(map,0,-.29,.005,.44,.56,.008,true);
  line(map,[[-.16,-.18,.008],[0,-.28,.008],[.15,-.22,.008],[-.08,-.42,.008],[.12,-.46,.008]]);
  flutterInk(map,key,{top:0,length:.58,amplitude:.055,speed:1.1});
  // Event: a hawk glides silently across the glass at eye level.
  const hawk=group(g,0,1.62,-4.1);hawk.name='lookout-hawk';hawk.visible=false;
  ball(hawk,.14,.055,.075,0,0,0,dark);
  const tailS=new THREE.Shape();tailS.moveTo(-.12,0);tailS.lineTo(-.30,-.06);tailS.lineTo(-.30,.06);tailS.closePath();
  mesh(hawk,new THREE.ExtrudeGeometry(tailS,{depth:.008,bevelEnabled:false}),0,0,0,shaded).rotation.x=Math.PI/2;
  const hWings=[];
  for(const side of [-1,1]){
   const w=group(hawk,0,.01,side*.04);
   const ws=new THREE.Shape();ws.moveTo(.06,0);ws.quadraticCurveTo(.04,side*.46,-.06,side*.62);ws.lineTo(-.16,side*.48);ws.quadraticCurveTo(-.10,side*.20,-.10,0);ws.closePath();
   const m=mesh(w,new THREE.ExtrudeGeometry(ws,{depth:.009,bevelEnabled:false}),0,0,0,shaded);m.rotation.x=Math.PI/2;
   hWings.push({w,side});
  }
  occasion(g,key,'lookout-hawk',(u,e)=>{
   hawk.visible=u>=0;const t=u<0?0:u;
   hawk.position.set(-7.5+t*15,1.52+Math.sin(t*Math.PI)*.32,-4.1+Math.sin(t*Math.PI)*-.5);
   hawk.rotation.z=Math.sin(t*Math.PI*2)*.14;hawk.rotation.x=-.12+Math.cos(t*Math.PI)*.10;
   hWings.forEach(({w,side})=>w.rotation.x=side*(.08+Math.sin(t*18)*.09));
  },{start:13,duration:8.0,period:44,sound:'hawk',pan:.25});
  return g;
 }

 // 3. The deep glass — quiet aquarium bench facing a towering luminous tank.
 function aquarium(){
  const key='aquariumStudy',g=group(root);g.name='aquarium';
  // Dark viewing gallery framing the luminous white tank wall.
  box(g,8.6,.10,7.2,0,-.05,.4,dark,.01);
  for(let i=0;i<14;i++)line(g,[[-3.4+i*.52,.006,-1.9],[-3.4+i*.52,.006,2.8]]);
  box(g,1.9,3.7,.28,-3.55,1.85,-2.02,dark,.01);box(g,1.9,3.7,.28,3.55,1.85,-2.02,dark,.01);
  box(g,8.6,.85,.28,0,3.28,-2.02,dark,.01);box(g,8.6,.44,.28,0,.22,-2.02,dark,.01);
  for(const side of [-1,1])box(g,.24,3.7,7.2,side*4.2,1.85,.4,dark,.01);
  box(g,8.6,.14,7.2,0,3.62,.4,dark,.01);
  rect(g,0,1.64,-1.87,5.24,2.44,.04,true);
  // Low protective handrail in front of the glass.
  rod(g,[-2.8,.84,-1.42],[2.8,.84,-1.42],.018,shaded);
  for(const x of [-2.4,-.8,.8,2.4])rod(g,[x,0,-1.42],[x,.84,-1.42],.018,shaded);
  // Low viewing bench with your folded coat and paperback within reach.
  const bench=group(g,0,0,1.52);bench.userData.paintPart="bench";
  box(bench,2.45,.075,.56,0,.44,0,shaded,.02);
  for(const x of [-.95,.95])box(bench,.10,.42,.48,x,.21,0,dark,.015);
  ball(bench,.26,.095,.22,.64,.52,.02,paper);
  line(bench,[[.42,.56,.08],[.66,.60,.02],[.86,.54,.08]],true);
  book(bench,-.72,.51,.03,.32,.22,.16);
  // Underwater seabed, boulders, and swaying kelp fronds inside the bright tank.
  mesh(g,new THREE.PlaneGeometry(14,8),0,2.2,-7.6,plain,false);
  box(g,8.2,.30,5.2,0,.22,-4.6,paper,.08);
  for(const [x,z,rx,ry]of [[-2.0,-3.4,.55,.28],[1.7,-4.2,.72,.38],[-.4,-5.4,.85,.42]])ball(g,rx,ry,rx*.7,x,.34,z,shaded);
  const kelps=[];
  for(const [x,z,h]of [[-2.15,-2.9,2.1],[-1.85,-3.2,2.4],[1.85,-3.1,2.2],[2.15,-3.5,1.9],[1.52,-4.0,2.3]]){
   const pts=[];for(let i=0;i<=12;i++)pts.push([x,.30+i/12*h,z]);
   const stem=line(g,pts,true);
   const blade=mesh(g,new THREE.PlaneGeometry(.28,h,2,20),0,0,0,paper,false);blade.userData.paintRole='foliage';blade.frustumCulled=false;
   blade.material=paper.clone();blade.material.side=THREE.DoubleSide;
   kelps.push({p:stem.geometry.attributes.position,blade:blade.geometry.attributes.position,x,z,h,phase:x*1.7+z});
  }
  animations[key].push(t=>kelps.forEach(({p,blade,x,z,h,phase})=>{
   for(let i=0;i<p.count;i++){const u=i/(p.count-1);p.setXYZ(i,x+Math.sin(t*.75+u*4.5+phase)*.16*u,0.30+u*h,z+Math.cos(t*.55+u*3.2+phase)*.07*u);}
   p.needsUpdate=true;
   for(let i=0;i<blade.count;i++){
    const u=1-Math.floor(i/3)/20,side=i%3-1,width=.12*Math.pow(Math.sin(u*Math.PI),.65)+.012;
    blade.setXYZ(i,x+Math.sin(t*.75+u*4.5+phase)*.16*u+side*width,.30+u*h,z+Math.cos(t*.55+u*3.2+phase)*.07*u);
   }blade.needsUpdate=true;
  }));
  // Five translucent pulsing jellyfish.
  const jellies=[];
  for(const [x,y,z,s,ph]of [[-1.15,1.85,-3.1,.95,0],[-.22,2.15,-3.8,.78,1.3],[.88,1.62,-3.3,1.05,2.4],[1.42,2.18,-4.3,.72,3.6],[-1.65,1.28,-4.1,.68,4.9]]){
   const jf=group(g,x,y,z);jf.name="aquarium-jellyfish";jf.scale.setScalar(s);
   const bell=mesh(jf,new THREE.SphereGeometry(.22,20,12,0,Math.PI*2,0,Math.PI*.55),0,0,0,paper);
   ellipse(jf,.21,.21,0,.02,0,true);
   const tents=[];
   for(let k=0;k<4;k++){
    const tx=(k-1.5)*.07,w=line(jf,[[tx,.01,0],[tx,-.20,0],[tx,-.42,0]]);
    tents.push({p:w.geometry.attributes.position,tx,k});
   }
   jellies.push({jf,bell,tents,x,y,z,ph});
  }
  animations[key].push(t=>jellies.forEach(({jf,bell,tents,x,y,z,ph})=>{
   const pulse=Math.sin(t*1.35+ph);
   jf.position.set(x+Math.sin(t*.25+ph)*.14,y+Math.sin(t*.48+ph)*.18,z);
   bell.scale.set(1+.12*pulse,1-.10*pulse,1+.12*pulse);
   for(const {p,tx,k}of tents){
    for(let i=0;i<p.count;i++){const u=i/(p.count-1);p.setXYZ(i,tx+Math.sin(t*1.9-u*5+ph+k)*.045*u,.01-u*.46,Math.cos(t*1.5-u*4+k)*.03*u);}
    p.needsUpdate=true;
   }
  }));
  // Rising bubble threads and small schooling fish.
  const bubbles=[];
  for(let i=0;i<16;i++){
   const bx=-2.2+(i%4)*1.45+(rnd()-.5)*.25,bz=-2.9-rnd()*1.6,by0=rnd();
   const b=ringXY(g,0,0,0,.020+rnd()*.018);bubbles.push({b,bx,bz,by0,spd:.16+rnd()*.09});
  }
  animations[key].push(t=>bubbles.forEach(({b,bx,bz,by0,spd})=>{
   const u=((by0+t*spd)%1+1)%1;b.position.set(bx+Math.sin(t*2+by0*9)*.04,.35+u*2.45,bz);
  }));
  const school=group(g,0,1.25,-4.9);
  for(let i=0;i<7;i++){
   const fx=(i-3)*.22,fy=(i%3-.8)*.10,fz=(i%2)*.14;
   ball(school,.055,.022,.015,fx,fy,fz,ink);line(school,[[fx-.05,fy,fz],[fx-.095,fy+.025,fz],[fx-.095,fy-.025,fz],[fx-.05,fy,fz]],false);
  }
  animations[key].push(t=>{school.position.x=Math.sin(t*.18)*1.5;school.position.y=1.22+Math.cos(t*.27)*.14;});
  // Event: a wide manta ray glides silently across the full glass wall.
  const manta=group(g,0,1.72,-3.45);manta.name='aquarium-manta';manta.visible=false;
  ball(manta,.34,.065,.18,0,0,0,dark);
  line(manta,[[-.32,0,0],[-.85,-.03,0],[-1.18,-.05,0]],true);
  const mWings=[];
  for(const side of [-1,1]){
   const w=group(manta,0,0,side*.08);
   const ws=new THREE.Shape();ws.moveTo(.28,0);ws.quadraticCurveTo(.04,side*.68,-.18,side*.78);ws.lineTo(-.30,side*.32);ws.lineTo(-.24,0);ws.closePath();
   mesh(w,new THREE.ExtrudeGeometry(ws,{depth:.014,bevelEnabled:false}),0,0,0,dark).rotation.x=Math.PI/2;
   mWings.push({w,side});
  }
  occasion(g,key,'aquarium-manta',(u,e)=>{
   manta.visible=u>=0;const t=u<0?0:u;
   manta.position.set(-4.6+t*9.2,1.62+Math.sin(t*Math.PI)*.32,-3.45);
   manta.rotation.z=Math.sin(t*Math.PI*2)*.06;
   mWings.forEach(({w,side})=>w.rotation.x=side*Math.sin(t*14)*.24);
  },{start:14,duration:11.0,period:49,sound:'deep',pan:-.15});
  return g;
 }

 // 4. Waiting for the print — photographer's darkroom with enlarger, trays and drying prints.
 function darkroom(){
  const key='darkroomStudy',g=group(root);g.name='darkroom';
  // Intimate hatched darkroom walls and wet bench.
  box(g,6.4,.08,5.8,0,-.04,.2,shaded,.01);
  box(g,6.4,3.3,.20,0,1.65,-2.65,dark,.01);
  for(const side of [-1,1])box(g,.20,3.3,5.8,side*3.1,1.65,.2,dark,.01);
  wallHatch(g,0,1.8,-2.52,4.4,1.8,55);
  // Wet bench counter across the room.
  const bench=group(g,0,0,.05);bench.userData.paintPart="bench";
  box(bench,4.8,.08,1.25,0,.84,0,shaded,.018);
  for(const x of [-2.0,2.0])for(const z of [-.45,.45])rod(bench,[x,.82,z],[x,.02,z],.032,dark);
  box(bench,4.5,.16,.08,0,.95,-.58,shaded,.01);
  // Chemical shelves along the back wall.
  box(g,2.2,.05,.32,.85,1.62,-2.35,shaded,.01);
  for(let i=0;i<5;i++){
   const bx=.02+i*.40,h=.24+(i%2)*.06;
   cyl(g,.065,.072,h,bx,1.65+h/2,-2.35,i%2?dark:shaded);
   cyl(g,.026,.030,.05,bx,1.65+h+.025,-2.35,ink);
   rect(g,bx,1.65+h*.52,-2.27,.08,.09,.005,true);
  }
  // Hanging safelight globe on the left.
  const safe=group(g,-1.48,2.28,-1.15);
  rod(safe,[0,.70,0],[0,.14,0],.008,ink);cyl(safe,.07,.10,.10,0,.11,0,dark);
  ball(safe,.12,.12,.12,0,-.02,0,plain);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;line(safe,[[Math.cos(a)*.17,Math.sin(a)*.17-.02,0],[Math.cos(a)*.25,Math.sin(a)*.25-.02,0]]);}
  // Photo enlarger on the left of the bench.
  const enl=group(bench,-.96,.88,-.12);
  box(enl,.68,.04,.58,0,.02,0,paper,.008);rect(enl,0,.045,0,.46,.36,.005,true);
  rod(enl,[0,.04,-.24],[0,1.24,-.24],.028,ink);
  rod(enl,[0,.82,-.24],[0,.82,.04],.020,ink);
  box(enl,.28,.24,.28,0,.92,.04,dark,.02);
  for(let i=0;i<4;i++)box(enl,.20-i*.02,.04,.20-i*.02,0,.76-i*.045,.04,shaded,.006);
  cyl(enl,.045,.032,.08,0,.55,.04,ink);
  for(const [dx,dz]of [[-.22,.16],[.22,.16],[-.22,-.16],[.22,-.16]])line(enl,[[0,.52,.04],[dx,.05,dz]]);
  // Mechanical darkroom timer on the right of the bench.
  const timer=group(bench,.98,.88,.14);timer.rotation.y=-.26;
  box(timer,.28,.30,.12,0,.15,0,paper,.025);
  ringXY(timer,0,.16,.065,.10,true);
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;line(timer,[[Math.sin(a)*.075,.16+Math.cos(a)*.075,.066],[Math.sin(a)*.092,.16+Math.cos(a)*.092,.066]]);}
  const hand=group(timer,0,.16,.068);line(hand,[[0,0,0],[0,.082,0]],true);
  animations[key].push(t=>hand.rotation.z=-t*(Math.PI*2/30));
  // Central developing tray with dark liquid, submerged print paper and wooden tongs.
  const tray=group(bench,.08,.88,.16);tray.userData.paintRole="metal";
  box(tray,.78,.07,.58,0,.035,0,paper,.012);
  mesh(tray,new THREE.PlaneGeometry(.70,.50),0,.072,0,ink,false).rotation.x=-Math.PI/2;
  mesh(tray,new THREE.PlaneGeometry(.46,.34),0,.075,0,paper,false).rotation.x=-Math.PI/2;
  rod(tray,[.32,.08,-.12],[.54,.09,.18],.009,shaded);rod(tray,[.34,.08,-.10],[.56,.09,.15],.009,shaded);
  const ambientRing=ellipse(tray,.09,.07,0,.077,0,false);
  animations[key].push(t=>{const s=.85+Math.sin(t*1.6)*.15;ambientRing.scale.set(s,1,s);});
  // Overhead drying line with five clipped wet prints swaying in the vent draft.
  line(g,[[-2.4,2.08,-.75],[0,1.96,-.75],[2.4,2.08,-.75]],true).name='darkroom-drying-line';
  const prints=[];
  for(let i=0;i<5;i++){
   const px=-1.4+i*.70,py=1.96+.12*(px/2.4)**2;
   const pr=group(g,px,py,-.75);pr.name="darkroom-print-"+i;
   box(pr,.03,.08,.025,0,-.02,0,shaded,.004);
   box(pr,.34,.44,.008,0,-.26,0,paper,.004);
   rect(pr,0,-.26,.007,.28,.38,.004,true);
   line(pr,[[-.11,-.32,.009],[-.02,-.24,.009],[.06,-.28,.009],[.12,-.20,.009]],i%2===0);
   prints.push({pr,phase:i*1.3});
  }
  animations[key].push(t=>prints.forEach(({pr,phase})=>{
   pr.rotation.y=Math.sin(t*.55+phase)*.16;pr.rotation.z=Math.sin(t*.72+phase)*.04;
  }));
  // Event: a water drop falls into the tray, sending out white rings as an image emerges.
  const dropGroup=group(tray,0,0,0);dropGroup.name='darkroom-drop';dropGroup.visible=false;
  const droplet=ball(dropGroup,.014,.026,.014,0,.95,0,ink);
  const ring1=ellipse(dropGroup,.14,.11,0,.078,0,false);
  const ring2=ellipse(dropGroup,.22,.17,0,.078,0,false);
  const emerged=group(dropGroup,0,.077,0);
  line(emerged,[[-.17,0,.05],[-.06,0,-.06],[.03,0,-.01],[.11,0,-.08],[.18,0,.04]],true);
  line(emerged,[[-.15,0,.08],[.16,0,.08]],false);
  occasion(g,key,'darkroom-drop',(u,e)=>{
   dropGroup.visible=u>=0;
   const t=u<0?0:u;
   const fall=Math.min(1,t/.18);
   droplet.visible=t<.18;droplet.position.y=.98-fall*.90;
   const rip=Math.max(0,(t-.18)/.82);
   const s1=Math.max(.001,.2+rip*1.6),s2=Math.max(.001,Math.max(0,rip-.18)*1.5);
   ring1.visible=t>=.18;ring1.scale.set(s1,1,s1);
   ring2.visible=t>=.33;ring2.scale.set(s2,1,s2);
   emerged.visible=t>=.22;const es=Math.max(.001,e);emerged.scale.set(es,1,es);
  },{start:10,duration:7.0,period:37,sound:'drip',pan:.05});
  return g;
 }

 // 5. Between the stars — observatory dome with brass refractor and open black sky slit.
 function observatory(){
  const key='observatoryStudy',g=group(root);g.name='observatory';
  // Stark black night sky slice behind the open dome slit, dotted with crisp white stars.
  mesh(g,new THREE.PlaneGeometry(5.2,9.2),0,3.2,-5.8,ink,false);
  const stars=[];
  for(const [x,y,r]of [[-1.0,2.2,.03],[-.55,3.4,.045],[.12,4.1,.035],[.62,2.7,.04],[1.05,3.6,.03],[-.22,2.55,.028],[.42,1.85,.032],[-.82,4.3,.038],[.88,4.45,.03],[.05,3.15,.05]]){
   const st=group(g,x,y,-5.72);
   line(st,[[-r,0,0],[r,0,0]],false,true);line(st,[[0,-r,0],[0,r,0]],false,true);
   stars.push({st,ph:x*4+y*2});
  }
  animations[key].push(t=>stars.forEach(({st,ph})=>{const s=.75+.35*Math.sin(t*1.9+ph);st.scale.setScalar(s);}));
  // Thin wispy white night clouds drifting slowly across the slit.
  const nightClouds=[];
  for(let i=0;i<2;i++){
   const nc=line(g,[[-.7,0,0],[0,.07,0],[.75,0,0]],false,true);
   nc.position.set(0,2.35+i*1.25,-5.68);nightClouds.push({nc,i});
  }
  animations[key].push(t=>nightClouds.forEach(({nc,i})=>{nc.position.x=((t*(.18+i*.06)+i*3.2)%6)-3;}));
  // Circular wooden floor and curved dome walls leaving a crisp vertical open slit.
  cyl(g,4.3,4.3,.10,0,-.05,-.6,paper);
  for(let r=1.0;r<=3.8;r+=.9)ellipse(g,r,r,0,.008,-.6,false);
  for(const side of [-1,1]){
   box(g,4.4,5.4,.18,side*3.45,2.65,-4.35,paper,.01);
   wallHatch(g,side*2.35,1.85,-4.22,1.2,2.4,28);
   // Vertical shutter lips framing the open slit.
   box(g,.16,5.4,.28,side*1.24,2.65,-4.24,shaded,.02);
  }
  // Curved dome ribs arching overhead inside the dome shell.
  for(const xOff of [-3.1,-2.2,-1.26,1.26,2.2,3.1]){
   const pts=[];for(let i=0;i<=16;i++){const a=i/16*Math.PI*.55,y=1.1+Math.sin(a)*3.4,z=-4.18+Math.cos(a)*4.6;pts.push([xOff*(1-Math.sin(a)*.25),y,z]);}
   line(g,pts,Math.abs(xOff)<1.4);
  }
  for(const y of [1.2,2.35,3.45]){
   const pts=[];for(let i=0;i<=24;i++){const a=-Math.PI*.85+i/24*Math.PI*1.7;if(Math.abs(Math.sin(a))<.29&&Math.cos(a)<0)continue;pts.push([Math.sin(a)*4.1,y,-.6+Math.cos(a)*3.6]);}
   if(pts.length>2)line(g,pts,y===1.2);
  }
  // Cast-iron equatorial pier and long brass refractor telescope aimed through the slit.
  const pier=group(g,.32,0,-1.25);pier.userData.paintPart="pier";
  cyl(pier,.32,.44,.14,0,.07,0,dark);cyl(pier,.16,.24,1.38,0,.82,0,shaded);
  box(pier,.36,.28,.34,0,1.62,0,dark,.04);
  const mount=group(pier,0,1.72,0);mount.name='observatory-telescope';
  // Counterweight shaft + weight.
  rod(mount,[0,0,0],[.58,-.42,.18],.018,ink);cyl(mount,.11,.11,.14,.46,-.33,.14,dark);
  // Main refractor optical tube, objective hood, finder scope and brass eyepiece.
  const tube=group(mount,0,0,0);tube.rotation.x=-.62;tube.rotation.y=.08;
  cyl(tube,.10,.115,2.75,0,.35,0,paper);
  cyl(tube,.12,.11,.36,0,1.82,0,shaded);ellipse(tube,.12,.12,0,2.0,0,true);
  cyl(tube,.055,.085,.32,0,-1.16,0,shaded);cyl(tube,.032,.032,.20,0,-1.40,0,ink);
  // Finder scope parallel to tube.
  cyl(tube,.026,.028,.75,-.16,.38,.04,shaded);
  for(const dy of [.12,.64])rod(tube,[-.10,dy,.02],[-.16,dy,.04],.008,ink);
  // Slow tracking creep of the telescope mount.
  animations[key].push(t=>{mount.rotation.y=Math.sin(t*.16)*.06;mount.rotation.x=Math.cos(t*.12)*.025;});
  // Small wooden step stool near the eyepiece.
  const stool=group(g,.72,0,.35);
  box(stool,.44,.05,.32,0,.52,0,shaded,.01);box(stool,.40,.04,.22,0,.26,.16,shaded,.008);
  for(const dx of [-.18,.18])for(const dz of [-.12,.12])rod(stool,[dx,.50,dz],[dx*1.12,.02,dz*1.12],.016,shaded);
  // Foreground astronomer's desk with star chart, magnifying glass and thermos.
  const desk=group(g,-.78,0,1.08);desk.userData.paintPart="desk";desk.rotation.y=.22;
  box(desk,1.18,.06,.68,0,.76,0,shaded,.015);
  for(const dx of [-.50,.50])for(const dz of [-.26,.26])rod(desk,[dx,.74,dz],[dx,.02,dz],.024,shaded);
  box(desk,.58,.012,.42,-.12,.80,.02,paper,.004);
  ellipse(desk,.16,.16,-.12,.812,.02,true);
  line(desk,[[-.22,.814,-.04],[-.14,.814,.05],[-.05,.814,-.02],[.01,.814,.06]],true);
  // Magnifying glass and thermos cup.
  ellipse(desk,.065,.065,.24,.812,.10,true);rod(desk,[.29,.81,.15],[.38,.81,.24],.010,ink);
  const thermos=group(desk,.40,.79,-.16);
  cyl(thermos,.052,.052,.26,0,.13,0,shaded);cyl(thermos,.055,.055,.065,0,.28,0,dark);
  coffee(desk,.22,.79,-.14,key,.44);
  // Tall sidereal clock on the left wall.
  clockPendulum(g,key,-2.15,2.05,-3.95,1.0);
  // Event: a clean white meteor streaks diagonally across the open black sky slit.
  const meteor=group(g,0,3.8,-5.64);meteor.name='observatory-meteor';meteor.visible=false;
  line(meteor,[[0,0,0],[.55,.32,0]],false,true);
  ball(meteor,.028,.028,.015,0,0,0,plain);
  occasion(g,key,'observatory-meteor',(u,e)=>{
   meteor.visible=u>=0;const t=u<0?0:u;
   meteor.position.set(1.05-t*2.1,4.35-t*1.25,-5.64);
   meteor.scale.setScalar(Math.max(.001,e*1.1));
  },{start:12,duration:2.8,period:35,sound:'chime',pan:.1});
  return g;
 }

 // 6. Four in the morning — quiet neighborhood bakery before the shutters open.
 function bakery(){
  const key='bakeryStudy',g=group(root);g.name='bakery';
  // Tiled bakehouse floor and brick-hatched side walls.
  box(g,7.2,.08,6.8,0,-.04,-.3,paper,.01);
  for(let x=-3.2;x<=3.2;x+=.8)line(g,[[x,.006,-3.5],[x,.006,2.8]]);
  for(let z=-3.4;z<=2.8;z+=.8)line(g,[[-3.4,.006,z],[3.4,.006,z]]);
  box(g,.20,3.4,6.8,-3.4,1.7,-.3,paper,.01);box(g,.20,3.4,6.8,3.4,1.7,-.3,paper,.01);
  // Brick deck oven along the left wall with arched iron doors and wooden peel.
  const oven=group(g,-2.65,0,-1.35);
  box(oven,1.35,2.55,2.5,0,1.28,0,shaded,.03);
  wallHatch(oven,.69,1.8,0,.04,1.6,35);
  for(const dz of [-.58,.58]){
   box(oven,.08,.48,.82,.68,1.18,dz,dark,.02);
   const doorFrame=group(oven,.73,1.18,dz);doorFrame.rotation.y=Math.PI/2;
   rect(doorFrame,0,0,0,.70,.38,.02,true);
   rod(oven,[.74,1.02,dz-.22],[.74,1.02,dz+.22],.014,ink);
  }
  // Wooden baker's peel leaning beside the oven.
  rod(g,[-1.85,.04,-2.55],[-1.92,2.15,-2.65],.018,shaded);
  box(g,.32,.40,.025,-1.84,.24,-2.52,paper,.04);
  // Front shopfront window with half-raised corrugated rolling shutter letting dawn in.
  box(g,1.5,3.4,.20,-2.65,1.7,-3.55,paper,.01);box(g,1.5,3.4,.20,2.65,1.7,-3.55,paper,.01);
  box(g,3.9,.55,.20,0,3.12,-3.55,paper,.01);
  // Corrugated shutter lowered to y = 1.05, leaving a bright low dawn gap below.
  box(g,3.8,1.88,.10,0,1.98,-3.50,shaded,.01).name="bakery-shutter";
  for(let y=1.10;y<=2.84;y+=.11)line(g,[[-1.88,y,-3.44],[1.88,y,-3.44]],y<1.16);
  rect(g,0,1.55,-3.46,3.82,2.80,.02,true);
  // Diagonal shafts of early dawn light under the shutter and drifting flour motes.
  for(const x of [-1.25,-.35,.55,1.35])line(g,[[x,1.02,-3.42],[x-.35,.01,-1.1]],false);
  const motes=[];
  for(let i=0;i<14;i++){
   const mx=-1.6+rnd()*3.2,my=.25+rnd()*1.5,mz=-2.8+rnd()*2.8;
   const m=ball(g,.010,.010,.010,mx,my,mz,ink);motes.push({m,mx,my,mz,ph:rnd()*6.28});
  }
  animations[key].push(t=>motes.forEach(({m,mx,my,mz,ph})=>{
   m.position.set(mx+Math.sin(t*.42+ph)*.14,my+Math.cos(t*.33+ph)*.10,mz+Math.sin(t*.28+ph)*.08);
  }));
  // Tall rolling baker's rack on the right filled with crusty loaves and baguettes.
  const rack=group(g,1.58,0,-1.45);rack.userData.paintPart="rack";rack.rotation.y=-.24;
  for(const dx of [-.52,.52])for(const dz of [-.34,.34])rod(rack,[dx,.04,dz],[dx,2.15,dz],.016,ink);
  for(let tier=0;tier<4;tier++){
   const y=.48+tier*.48;
   box(rack,1.06,.035,.70,0,y,0,shaded,.006);
   for(let j=0;j<3;j++){
    const lx=-.30+j*.30;
    paintRole(ball(rack,.12,.075,.16,lx,y+.075,0,paper),"ochre");
    line(rack,[[lx-.05,y+.14,-.06],[lx+.05,y+.14,.06]],true);
   }
  }
  steam(rack,key,-.18,1.56,0,.34,.04);steam(rack,key,.24,1.08,0,.30,.04);
  // Foreground baker's table dusted with flour, cooling rack of boules, proofing bowl, espresso.
  const table=group(g,-.08,0,.72);table.userData.paintPart="table";
  box(table,2.35,.08,1.02,0,.82,0,paper,.018);
  for(const dx of [-1.02,1.02])for(const dz of [-.38,.38])rod(table,[dx,.80,dz],[dx,.02,dz],.032,shaded);
  shadow(g,-.08,.006,.78,1.25,.55,50);
  // Flour dusting hatch on table.
  const flour=[];for(let i=0;i<36;i++){const fx=-.8+rnd()*1.6,fz=-.3+rnd()*.6;flour.push([[fx,.865,fz],[fx+.04+rnd()*.05,.865,fz+(rnd()-.5)*.04]]);}
  hatch(table,flour);
  // Wire cooling rack with two fresh scored sourdough boules.
  box(table,.74,.022,.44,-.36,.875,-.02,shaded,.004);
  for(let i=0;i<7;i++)line(table,[[-.70+i*.115,.89,-.22],[-.70+i*.115,.89,.18]]);
  for(const bx of [-.54,-.18]){
   paintRole(ball(table,.145,.095,.145,bx,.955,-.02,paper),"ochre");
   line(table,[[bx-.07,1.035,-.06],[bx+.07,1.035,.06]],true);
   line(table,[[bx-.06,1.035,.05],[bx+.06,1.035,-.05]]);
  }
  steam(table,key,-.54,1.06,-.02,.28,.03);steam(table,key,-.18,1.06,-.02,.26,.03);
  // Stoneware proofing bowl with draped linen cloth and espresso cup.
  const bowl=group(table,.38,.86,-.10);
  cyl(bowl,.17,.11,.15,0,.075,0,shaded);ball(bowl,.18,.08,.18,0,.16,0,paper);
  const clothEdge=group(bowl,0,.16,0);
  line(clothEdge,[[-.22,-.04,.10],[-.08,.02,.20],[.10,-.03,.19],[.22,-.05,.08]],true);
  animations[key].push(t=>clothEdge.rotation.z=Math.sin(t*.6)*.025);
  coffee(table,.76,.86,.18,key,.48);
  // Wall clock on the far right pier.
  clockPendulum(g,key,2.45,2.22,-3.36,.88);
  // Event: a stray cat crouches to peer under the cracked street shutter, then trots along.
  const stray=group(g,0,.16,-3.65);stray.name='bakery-cat';stray.visible=false;
  ball(stray,.20,.11,.11,0,0,0,dark);ball(stray,.09,.085,.085,.17,.06,.04,dark);
  for(const dx of [.13,.21]){const ear=new THREE.Shape();ear.moveTo(-.028,0);ear.lineTo(0,.075);ear.lineTo(.028,0);ear.closePath();mesh(stray,new THREE.ExtrudeGeometry(ear,{depth:.02,bevelEnabled:false}),dx,.12,.04,dark);}
  const sTail=group(stray,-.18,.04,0);
  line(sTail,[[0,0,0],[-.12,.10,0],[-.16,.24,0]],true);
  occasion(g,key,'bakery-cat',(u,e)=>{
   stray.visible=u>=0;const t=u<0?0:u;
   const pause=t<.30?t/.30*.45:(t<.70?.45:.45+(t-.70)/.30*.55);
   stray.position.set(-2.4+pause*4.8,.16+Math.abs(Math.sin(t*14))*.015,-3.62+(t>=.30&&t<=.70?Math.sin((t-.30)/.40*Math.PI)*.28:0));
   stray.rotation.y=t>=.30&&t<=.70?Math.sin((t-.30)/.40*Math.PI)*-.55:0;
   sTail.rotation.z=Math.sin(t*16)*.22;
  },{start:11,duration:7.5,period:42,sound:'fabric',pan:-.15});
  return g;
 }

 // 7. The stone dome — vaulted Istanbul hammam with star oculi, light shafts and marble basin.
 function hammam(){
  const key='hammamStudy',g=group(root);g.name='hammam';
  // Warm marble floor and central octagonal heated slab (göbek taşı).
  box(g,7.8,.08,7.4,0,-.04,-.4,paper,.01);
  for(let x=-3.6;x<=3.6;x+=.9)line(g,[[x,.006,-3.8],[x,.006,3.0]]);
  for(let z=-3.6;z<=3.0;z+=.9)line(g,[[-3.6,.006,z],[3.6,.006,z]]);
  cyl(g,1.35,1.42,.34,0,.17,-.55,paper);
  const slabRing=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI*2;slabRing.push([Math.cos(a)*1.34,.348,-.55+Math.sin(a)*1.34]);}
  line(g,slabRing,true);
  // Pointed stone alcoves along the back and side walls.
  box(g,7.8,3.6,.22,0,1.8,-3.75,shaded,.01);
  for(const side of [-1,1])box(g,.22,3.6,7.4,side*3.85,1.8,-.4,shaded,.01);
  function pointedArch(parent,x,y,z,w,h){
   const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h*.55);s.quadraticCurveTo(-w/2,h*.88,0,h);s.quadraticCurveTo(w/2,h*.88,w/2,h*.55);s.lineTo(w/2,0);s.closePath();
   line(parent,s.getPoints(36).map(v=>[x+v.x,y+v.y,z]),true,false,true);
  }
  for(const x of [-2.2,0,2.2]){
   box(g,1.65,2.55,.10,x,1.28,-3.60,paper,.02);
   pointedArch(g,x,.04,-3.52,1.52,2.45);
  }
  for(const x of [-3.15,-1.1,1.1,3.15])box(g,.26,3.2,.36,x,1.6,-3.48,shaded,.02);
  // Vaulted dome ribs overhead pierced with bright star-shaped oculi and crisp diagonal light shafts.
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2,pts=[];
   for(let j=0;j<=12;j++){const b=j/12*Math.PI*.48,r=3.7*Math.cos(b),y=2.8+Math.sin(b)*1.95;pts.push([Math.cos(a)*r,y,-.7+Math.sin(a)*r]);}
   line(g,pts,i%2===0);
  }
  ellipse(g,3.65,3.65,0,2.82,-.7,true);ellipse(g,2.2,2.2,0,4.15,-.7,false);
  // Star oculi in the dome vault throwing diagonal shafts of light down through the steam.
  for(const [ox,oy,oz,tx,tz]of [[-.95,4.15,-1.65,-.15,-.55],[.85,4.20,-1.45,.55,-.35],[0,4.45,-1.15,-.35,-.95],[-1.55,3.75,-2.15,-.88,-2.55]]){
   const star=new THREE.Shape();
   for(let k=0;k<10;k++){const a=k*Math.PI/5,r=k%2?.07:.15;k===0?star.moveTo(Math.cos(a)*r,Math.sin(a)*r):star.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
   star.closePath();
   const m=mesh(g,new THREE.ShapeGeometry(star),ox,oy,oz,plain,false);m.rotation.x=Math.PI/2;
   line(g,[[ox-.08,oy-.04,oz],[tx-.22,.35,tz]],false);
   line(g,[[ox+.08,oy-.04,oz],[tx+.22,.35,tz]],false);
  }
  // Carved marble wall basin (kurna) with brass taps and thin running water stream.
  const kurna=group(g,-1.02,0,-2.95);kurna.userData.paintPart="kurna";
  box(kurna,.52,.55,.46,0,.28,0,shaded,.02);
  cyl(kurna,.36,.24,.28,0,.68,0,paper);ellipse(kurna,.35,.35,0,.82,0,true);
  mesh(kurna,new THREE.CircleGeometry(.29,28),0,.79,0,ink,false).rotation.x=-Math.PI/2;
  for(const dx of [-.12,.12])rod(kurna,[dx,1.12,-.22],[dx,1.06,-.04],.016,dark);
  const stream=line(kurna,[[-.12,1.05,-.04],[-.12,.92,-.03],[-.12,.80,-.04]],false);
  const basinRing=group(kurna,-.12,.80,-.04);ellipse(basinRing,.09,.09,0,0,0,false);
  animations[key].push(t=>{
   const s=.7+((t*.55)%1)*1.4;basinRing.scale.set(s,1,s);
   stream.position.x=Math.sin(t*7)*.004;
  });
  // Layered rising steam curls drifting lazily through the light beams.
  for(const [sx,sy,sz,h]of [[-.98,.85,-2.95,1.5],[0,.42,-.55,2.1],[.75,.42,-.35,1.8],[-.55,.42,-.95,1.9],[.45,.42,-1.35,1.6]])steam(g,key,sx,sy,sz,h,.08);
  // Foreground marble ledge beside you with folded pestemal towel and brass bathing bowl (tas).
  const ledge=group(g,.95,0,1.38);ledge.userData.paintPart="ledge";ledge.rotation.y=-.26;
  box(ledge,1.35,.44,.62,0,.22,0,paper,.02);
  box(ledge,.44,.075,.32,-.26,.48,.02,shaded,.02).name="hammam-towel";
  for(let i=0;i<5;i++)line(ledge,[[-.46,.52,-.08+i*.045],[-.06,.52,-.08+i*.045]],i%2===0);
  cyl(ledge,.12,.085,.08,.30,.48,-.02,shaded);ellipse(ledge,.12,.12,.30,.522,-.02,true);
  // Event: a single droplet falls from the high dome into the marble basin with expanding ripples.
  const drop=group(kurna,0,0,0);drop.name='hammam-drop';drop.visible=false;
  const bead=ball(drop,.016,.032,.016,.04,3.2,0,ink);
  const splash=group(drop,.04,.805,0);ellipse(splash,.16,.16,0,0,0,true);
  occasion(g,key,'hammam-drop',(u,e)=>{
   drop.visible=u>=0;const t=u<0?0:u;
   const fall=Math.min(1,t/.32);
   bead.visible=t<.32;bead.position.y=3.3-fall*fall*2.48;
   const rip=Math.max(0,(t-.32)/.68);
   splash.visible=t>=.32;const s=Math.max(.001,.15+rip*1.65);splash.scale.set(s,1,s);
  },{start:9,duration:3.5,period:31,sound:'echo-drip',pan:-.25});
  return g;
 }

 // 8. First departure — quiet pre-dawn airport gate facing tall angled terminal glass.
 function airport(){
  const key='airportStudy',g=group(root);g.name='airport';
  // Polished terrazzo terminal floor and distant tarmac horizon.
  box(g,9.6,.08,7.2,0,-.04,.2,paper,.01);
  for(let i=0;i<9;i++)line(g,[[-4.6,.006,-2.8+i*.75],[4.6,.006,-2.8+i*.75]]);
  for(let i=0;i<11;i++)line(g,[[-4.5+i*.9,.006,-2.8],[-4.5+i*.9,.006,2.8]]);
  line(g,[[-26,.04,-22],[26,.04,-22]],false);
  // Tall angled floor-to-ceiling terminal glass wall with steel mullions.
  for(const x of [-4.2,-2.8,-1.4,0,1.4,2.8,4.2])rod(g,[x,0,-2.95],[x,3.6,-3.35],.042,dark);
  for(const y of [.22,1.65,3.25])rod(g,[-4.5,y,-2.95-y*.11],[4.5,y,-2.95-y*.11],.028,shaded);
  box(g,9.6,.18,6.8,0,3.62,.1,shaded,.01);
  // Subtle rain streaks on the tall terminal glass.
  rain(g,key,0,1.85,-3.12,7.6,2.8,34);
  // Gate podium on the right.
  const podium=group(g,2.35,0,-1.45);podium.rotation.y=-.34;
  box(podium,.85,1.08,.52,0,.54,0,shaded,.02);
  box(podium,.36,.24,.04,0,1.22,-.08,dark,.01);
  rod(podium,[.28,1.08,-.16],[.28,1.68,-.16],.014,ink);
  box(podium,.42,.22,.03,.28,1.76,-.16,paper,.01);rect(podium,.28,1.76,-.14,.36,.16,.008,true);
  // Row of linked gate chairs in midground and foreground.
  function chairRow(parent,x,z,count){
   const r=group(parent,x,0,z);r.name="airport-seat";
   rod(r,[-(count-.5)*.34,.40,0],[(count-.5)*.34,.40,0],.028,dark);
   for(const lx of [-(count-.6)*.34,(count-.6)*.34])rod(r,[lx,.40,0],[lx,.02,0],.028,dark);
   for(let i=0;i<count;i++){
    const cx=(i-(count-1)/2)*.68;
    box(r,.54,.06,.50,cx,.46,.04,shaded,.02);
    const back=box(r,.54,.52,.06,cx,.74,-.20,shaded,.02);back.rotation.x=-.10;
    for(const ax of [-.31,.31])rod(r,[cx+ax,.46,.22],[cx+ax,.62,-.16],.014,ink);
   }
   return r;
  }
  chairRow(g,-1.45,-.85,4);
  const myRow=chairRow(g,.35,1.38,3);
  // Paperback with sticking-out boarding pass and paper coffee cup on the adjacent empty seat.
  book(myRow,.34,.52,.06,.30,.21,.12);
  box(myRow,.18,.006,.075,.42,.55,.04,paper,.002);
  const cup=group(myRow,.68,.50,.10);
  cyl(cup,.048,.038,.14,0,.07,0,paper);cyl(cup,.052,.052,.018,0,.145,0,shaded);
  steam(cup,key,0,.16,0,.22,.025);
  // Canvas carry-on bag standing by your feet on the left.
  const bag=group(g,-.88,0,1.48);bag.rotation.y=.28;
  box(bag,.40,.54,.24,0,.30,0,shaded,.035);
  rect(bag,0,.28,.125,.30,.32,.015,true);
  for(const dx of [-.12,.12])rod(bag,[dx,.56,-.06],[dx,.88,-.06],.009,ink);
  rod(bag,[-.12,.88,-.06],[.12,.88,-.06],.012,ink);
  for(const dx of [-.15,.15])ball(bag,.035,.035,.025,dx,.035,0,ink);
  // Parked airliner nose and swept wing outside the glass with blinking wingtip beacon.
  const parked=group(g,-2.2,.95,-8.6);parked.userData.paintPart="parked";parked.rotation.y=.24;
  cyl(parked,.58,.58,3.4,0,.45,0,paper).rotation.z=Math.PI/2;
  ball(parked,.85,.56,.56,1.72,.42,0,paper);
  for(let i=0;i<5;i++)ball(parked,.05,.07,.04,.85-i*.42,.56,.56,ink);
  // Swept wing and engine pod.
  const wing=box(parked,3.4,.12,.95,1.15,.22,1.65,shaded,.02);wing.rotation.y=-.38;
  cyl(parked,.24,.22,.82,1.05,.04,1.15,dark).rotation.z=Math.PI/2;
  const beaconPivot=group(parked,2.48,.30,2.52);
  const beacon=ball(beaconPivot,.055,.055,.055,0,0,0,ink);
  const beaconHalo=ringXY(beaconPivot,0,0,.02,.14,false);
  animations[key].push(t=>{const on=((t*1.1)%1)<.22;beaconHalo.scale.setScalar(on?1.1:.001);beacon.scale.setScalar(on?1.35:.75);});
  // Distant baggage tug crawling smoothly across the wet tarmac.
  const tug=group(g,0,.20,-11.5);
  box(tug,.72,.40,.36,0,.20,0,dark,.04);box(tug,.62,.32,.34,-.95,.18,0,shaded,.03);
  rod(tug,[-.36,.12,0],[-.64,.12,0],.014,ink);
  animations[key].push(t=>{tug.position.x=((t*.55+4)%22)-11;});
  // Event: a distant aircraft lifts cleanly off the far runway into low clouds.
  const jet=group(g,0,.4,-17.5);jet.name='airport-takeoff';jet.visible=false;
  cyl(jet,.16,.16,1.6,0,0,0,dark).rotation.z=Math.PI/2;
  box(jet,.46,.04,1.5,.05,-.02,0,dark,.01);
  box(jet,.26,.42,.04,-.68,.20,0,dark,.01);
  occasion(g,key,'airport-takeoff',(u,e)=>{
   jet.visible=u>=0;const t=u<0?0:u;
   const lift=Math.max(0,t-.35)/.65;
   jet.position.set(-14+t*28,.35+lift*lift*6.2,-17.5);
   jet.rotation.z=lift*.24;
  },{start:15,duration:10.0,period:50,sound:'chime-jet',pan:.3});
  return g;
 }

 // 9. The empty gallery — museum bench facing a monumental framed seascape under a skylight.
 function gallery(){
  const key='galleryStudy',g=group(root);g.name='gallery';
  // Quiet parquet floor, crisp baseboards, high walls and right arched doorway.
  box(g,8.6,.08,7.8,0,-.04,-.4,paper,.01);
  const parquet=[];
  for(let x=-3.6;x<=3.6;x+=.65)for(let z=-3.6;z<=2.8;z+=.65){
   parquet.push([[x,.006,z],[x+.62,.006,z+.02]],[[x,.006,z+.32],[x+.62,.006,z+.34]]);
  }
  hatch(g,parquet);
  // Back wall with an open arched doorway on the right into the adjacent gallery.
  box(g,6.1,4.0,.22,-1.15,2.0,-3.95,paper,.01);
  box(g,1.2,4.0,.22,3.7,2.0,-3.95,paper,.01);
  box(g,1.8,1.3,.22,2.5,3.35,-3.95,paper,.01);
  box(g,.22,4.0,7.8,-4.2,2.0,-.4,paper,.01);
  box(g,.22,4.0,7.8,4.2,2.0,-.4,paper,.01);
  // Crisp doorway jambs and subtle sightline into the next room.
  rect(g,2.5,1.36,-3.83,1.26,2.70,.02,true);
  box(g,2.4,3.4,.14,2.6,1.7,-5.25,paper,.01);
  rect(g,2.55,1.82,-5.16,1.10,.82,.015,false);
  // Baseboard molding.
  box(g,6.0,.16,.06,-1.15,.08,-3.82,shaded,.006);
  // Overhead recessed skylight with cross-mullions and drifting overcast light patch.
  box(g,8.6,.18,2.4,0,3.96,-2.9,shaded,.01);box(g,8.6,.18,2.6,0,3.96,2.1,shaded,.01);
  for(const side of [-1,1])box(g,2.2,.18,2.8,side*3.2,3.96,-.4,shaded,.01);
  for(const x of [-.9,0,.9])rod(g,[x,3.92,-1.7],[x,3.92,.9],.020,shaded);
  for(const z of [-1.05,.25])rod(g,[-2.1,3.92,z],[2.1,3.92,z],.020,shaded);
  const lightPatch=group(g,-.35,.009,-.65);
  line(lightPatch,[[-1.4,0,-.85],[1.4,0,-.85],[1.4,0,.85],[-1.4,0,.85],[-1.4,0,-.85]],false);
  animations[key].push(t=>{lightPatch.position.x=-.35+Math.sin(t*.18)*.42;lightPatch.position.z=-.65+Math.cos(t*.14)*.18;});
  // Floating dust motes suspended in the skylight column.
  const dust=[];
  for(let i=0;i<12;i++){
   const dx=-1.5+rnd()*3.0,dy=.9+rnd()*2.4,dz=-1.8+rnd()*2.2;
   const d=ball(g,.009,.009,.009,dx,dy,dz,ink);dust.push({d,dx,dy,dz,ph:rnd()*6.28});
  }
  animations[key].push(t=>dust.forEach(({d,dx,dy,dz,ph})=>{d.position.set(dx+Math.sin(t*.3+ph)*.10,dy+Math.cos(t*.25+ph)*.08,dz);}));
  // Monumental framed ink seascape on the main wall.
  const artwork=group(g);artwork.name='gallery-artwork';
  const frame=group(artwork,-.65,1.88,-3.80);
  box(frame,3.15,2.05,.12,0,0,0,shaded,.025);
  box(frame,2.86,1.76,.14,0,0,.01,paper,.01);
  rect(frame,0,0,.085,2.86,1.76,.01,true);
  // Seascape drawing inside the canvas: quiet horizon, clouds, lone sailboat and dark waves.
  line(frame,[[-1.36,-.12,.09],[1.36,-.12,.09]],true);
  line(frame,[[-1.1,.45,.09],[-.4,.62,.09],[.3,.54,.09],[.95,.46,.09]],false);
  line(frame,[[.28,-.10,.09],[.46,-.10,.09],[.40,-.16,.09],[.32,-.16,.09],[.28,-.10,.09]],true);
  line(frame,[[.37,-.10,.09],[.37,.32,.09],[.52,-.04,.09],[.37,-.10,.09]],true);
  const waves=[];for(let i=0;i<38;i++){const wx=-1.28+rnd()*2.4,wy=-.82+rnd()*.64;waves.push([[wx,wy,.09],[wx+.14+rnd()*.22,wy,.09]]);}
  hatch(frame,waves);
  // Small wall placard beside the painting.
  box(artwork,.24,.18,.015,1.24,1.32,-3.82,paper,.004);rect(artwork,1.24,1.32,-3.805,.20,.14,.003,true);
  // Two low brass stanchions and a gently swaying velvet rope in front of the painting.
  for(const sx of [-2.25,.95]){
   cyl(artwork,.12,.14,.04,sx,.02,-2.65,shaded);rod(artwork,[sx,.04,-2.65],[sx,.86,-2.65],.018,shaded);ball(artwork,.042,.042,.042,sx,.88,-2.65,shaded);
  }
  const ropePts=[];for(let i=0;i<=16;i++){const u=i/16;ropePts.push([-2.25+u*3.2,.84-Math.sin(u*Math.PI)*.22,-2.65]);}
  const rope=line(artwork,ropePts,true);
  const ropePos=rope.geometry.attributes.position;
  animations[key].push(t=>{
   for(let i=0;i<ropePos.count;i++){const u=i/(ropePos.count-1);ropePos.setXYZ(i,-2.25+u*3.2,.84-Math.sin(u*Math.PI)*.22,-2.65+Math.sin(t*.65)*Math.sin(u*Math.PI)*.045);}
   ropePos.needsUpdate=true;
  });
  // Foreground tufted leather bench with folded pamphlet and leaning umbrella.
  const bench=group(g,0,0,1.75);bench.userData.paintPart="bench";bench.name="gallery-bench";
  box(bench,2.45,.18,.74,0,.44,0,shaded,.05);
  for(const dx of [-.78,0,.78])ball(bench,.028,.015,.028,dx,.535,0,ink);
  for(const dx of [-1.02,1.02])for(const dz of [-.24,.24])rod(bench,[dx,.36,dz],[dx,.02,dz],.026,dark);
  shadow(bench,0,.006,.07,1.32,.48,55);
  const pamphlet=group(bench,.62,.54,.04);pamphlet.rotation.y=-.35;
  box(pamphlet,.22,.008,.30,0,0,0,paper,.002);line(pamphlet,[[0,.006,-.14],[0,.006,.14]],true);
  // Closed umbrella leaning against the left end of the bench.
  rod(bench,[-1.12,.03,.13],[-.82,.72,-.13],.016,dark);
  const hook=new THREE.CatmullRomCurve3([[-.82,.72,-.13],[-.78,.80,-.16],[-.72,.80,-.18],[-.70,.74,-.18]].map(a=>new THREE.Vector3(...a)));
  mesh(bench,new THREE.TubeGeometry(hook,14,.012,7,false),0,0,0,ink,false);
  // Event: a museum guard crosses behind the open doorway, pauses briefly, and walks on.
  const guard=person(g,2.5,0,-4.55,1.15,true,false);guard.name='gallery-guard';guard.visible=false;
  occasion(g,key,'gallery-guard',(u,e)=>{
   guard.visible=u>=0;const t=u<0?0:u;
   const prog=t<.35?t/.35*.5:(t<.65?.5:.5+(t-.65)/.35*.5);
   guard.position.set(1.3+prog*2.4,0,-4.55);
   guard.rotation.y=t>=.35&&t<=.65?-Math.PI/2*Math.sin((t-.35)/.30*Math.PI):Math.PI/2;
   guard.userData.head.rotation.y=t>=.35&&t<=.65?.35*Math.sin((t-.35)/.30*Math.PI):0;
  },{start:13,duration:9.0,period:46,sound:'footsteps',pan:.55});
  return g;
 }

 // 10. Among the reeds — moored wooden skiff/shikara among lakeside reeds at dawn.
 function lake(){
  const key='lakeStudy',g=group(root);g.name='lake';
  // Calm dawn lake horizon and distant soft hills.
  line(g,[[-24,.04,-21],[24,.04,-21]],false);
  const hills=[];for(let i=0;i<=36;i++){const x=-20+i*1.12;hills.push([x,.04+Math.max(0,Math.sin(x*.18+.6)*.85+Math.cos(x*.33)*.32),-20.8]);}
  line(g,hills,true);
  // Gentle water ripples across the open lake.
  const ripples=[];
  for(let i=0;i<22;i++){
   const rx=-8+rnd()*16,rz=-2.2-rnd()*13,len=.5+rnd()*1.1;
   const r=line(g,[[rx,.01,rz],[rx+len,.01,rz]],false);ripples.push({r,rx,rz,ph:rnd()*6.28});
  }
  animations[key].push(t=>ripples.forEach(({r,rx,rz,ph})=>{r.position.x=Math.sin(t*.45+ph)*.14;}));
  // Low morning mist ribbons drifting over the dark lake surface.
  const mists=[];
  for(let i=0;i<5;i++){
   const mx=-5+i*2.6,my=.28+(i%2)*.18,mz=-5.5-i*2.1;
   const m=line(g,[[-1.8,0,0],[0,.08,0],[1.8,0,0]],false);m.position.set(mx,my,mz);mists.push({m,mx,spd:.16+i*.03});
  }
  animations[key].push(t=>mists.forEach(({m,mx,spd})=>{m.position.x=((mx+t*spd+10)%20)-10;}));
  // Wooden skiff / shikara hull gently rocking beneath you, tapering to a pointed prow.
  const boat=group(g,0,.02,.75);boat.name='lake-boat';
  for(const side of [-1,1]){
   const gunwale=new THREE.CatmullRomCurve3([[side*.78,.42,1.85],[side*.74,.40,.65],[side*.56,.42,-.55],[side*.26,.47,-1.55],[0,.58,-2.15]].map(a=>new THREE.Vector3(...a)));
   mesh(boat,new THREE.TubeGeometry(gunwale,32,.038,8,false),0,0,0,shaded);
   const chine=new THREE.CatmullRomCurve3([[side*.62,.10,1.75],[side*.58,.08,.65],[side*.42,.10,-.55],[side*.18,.18,-1.52],[0,.42,-2.10]].map(a=>new THREE.Vector3(...a)));
   line(boat,chine.getPoints(20).map(v=>v.toArray()),true);
  }
  // Boat floor planks, structural ribs, forward thwart bench and resting wooden oars.
  box(boat,1.15,.05,2.45,0,.10,.35,paper,.01);
  for(const rz of [1.25,.55,-.15,-.85,-1.45]){
   const w=Math.max(.26,.74-Math.max(0,-.35-rz)*.38);
   line(boat,[[-w,.40,rz],[-w*.82,.12,rz],[w*.82,.12,rz],[w,.40,rz]],true);
  }
  box(boat,1.12,.05,.32,0,.38,-.42,shaded,.012);
  // Resting wooden oars tucked along both gunwales.
  for(const side of [-1,1]){
   rod(boat,[side*.56,.44,1.15],[side*.38,.47,-1.25],.018,shaded);
   box(boat,.13,.022,.44,side*.36,.47,-1.44,paper,.015);
  }
  // Small brass cup of tea with steam and a woven basket of lotus blossoms near the bow.
  const cup=group(boat,.28,.41,-.42);
  cyl(cup,.055,.044,.10,0,.05,0,shaded);ellipse(cup,.055,.055,0,.102,0,true);
  steam(cup,key,0,.11,0,.22,.025);
  const basket=group(boat,-.22,.41,-.44);
  cyl(basket,.15,.11,.13,0,.065,0,shaded);ellipse(basket,.15,.15,0,.132,0,true);
  for(const [dx,dz]of [[-.05,.02],[.05,-.02],[0,.05]])ball(basket,.055,.038,.055,dx,.14,dz,paper);
  animations[key].push(t=>{boat.rotation.z=Math.sin(t*.62)*.028;boat.rotation.x=Math.cos(t*.48)*.015;boat.position.y=.02+Math.sin(t*.75)*.018;});
  // Clusters of tall reeds and cattails framing both sides of the moored skiff.
  const reeds=[];
  for(const side of [-1,1])for(let i=0;i<11;i++){
   const rx=side*(1.15+rnd()*1.6),rz=-.2-i*.42+(rnd()-.5)*.2,h=1.35+rnd()*.95;
   const pts=[];for(let j=0;j<=8;j++)pts.push([rx,j/8*h,rz]);
   const stalk=line(g,pts,i%3===0);
   const cattail=i%3===0?paintRole(cyl(g,.022,.022,.16,rx,h*.84,rz,dark),"wood"):null;
   reeds.push({p:stalk.geometry.attributes.position,cattail,rx,rz,h,ph:rx*2.1+rz});
  }
  // Filled stalks survive the brush pass and follow the same wind as the line study.
  const reedPaint=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.018,1,6),paper,reeds.length*8);
  paintRole(reedPaint,'foliage');g.add(reedPaint);
  const reedTransform=new THREE.Object3D(),reedA=new THREE.Vector3(),reedB=new THREE.Vector3(),reedUp=new THREE.Vector3(0,1,0);
  animations[key].push(t=>reeds.forEach(({p,cattail,rx,rz,h,ph},reedIndex)=>{
   const bend=Math.sin(t*.75+ph)*.14;
   for(let i=0;i<p.count;i++){const u=i/(p.count-1);p.setXYZ(i,rx+bend*u*u,u*h,rz+Math.cos(t*.55+ph)*.05*u*u);}
   p.needsUpdate=true;
   if(cattail)cattail.position.set(rx+bend*.70,h*.84,rz+Math.cos(t*.55+ph)*.035);
   for(let j=0;j<8;j++){
    reedA.fromBufferAttribute(p,Math.round(j/8*(p.count-1)));reedB.fromBufferAttribute(p,Math.round((j+1)/8*(p.count-1)));
    reedTransform.position.copy(reedA).add(reedB).multiplyScalar(.5);
    reedB.sub(reedA);reedTransform.scale.set(1,reedB.length(),1);
    reedTransform.quaternion.setFromUnitVectors(reedUp,reedB.normalize());reedTransform.updateMatrix();
    reedPaint.setMatrixAt(reedIndex*8+j,reedTransform.matrix);
   }
   reedPaint.instanceMatrix.needsUpdate=true;
  }));
  // Floating lotus pads gently bobbing on the water ahead.
  const pads=[];
  for(const [px,pz,r]of [[-.95,-2.3,.28],[.88,-2.7,.32],[-.25,-3.6,.24],[1.25,-3.9,.26],[-1.45,-4.2,.30],[.35,-4.8,.22]]){
   const pad=group(g,px,.02,pz);pad.name="lake-lotus-pad";
   mesh(pad,new THREE.CircleGeometry(r,20,0,Math.PI*1.85),0,0,0,paper,false).rotation.x=-Math.PI/2;
   ellipse(pad,r,r,0,.005,0,true);
   pads.push({pad,ph:px*2+pz});
  }
  animations[key].push(t=>pads.forEach(({pad,ph})=>{pad.position.y=.02+Math.sin(t*.9+ph)*.012;pad.rotation.y=Math.sin(t*.3+ph)*.12;}));
  // Event: a small kingfisher skims low across the glassy water and dips near a lotus pad.
  const kf=group(g,0,.55,-3.1);kf.name='lake-kingfisher';kf.visible=false;
  ball(kf,.075,.045,.045,0,0,0,dark);ball(kf,.04,.038,.038,.065,.02,0,shaded);
  line(kf,[[.095,.02,0],[.175,.01,0]],true);
  const kfWings=[];
  for(const side of [-1,1]){
   const w=group(kf,0,.02,side*.03);
   const ws=new THREE.Shape();ws.moveTo(.03,0);ws.lineTo(-.04,side*.16);ws.lineTo(-.09,side*.06);ws.closePath();
   mesh(w,new THREE.ExtrudeGeometry(ws,{depth:.005,bevelEnabled:false}),0,0,0,dark).rotation.x=Math.PI/2;
   kfWings.push({w,side});
  }
  const dipRing=group(g,.10,.025,-3.1);ellipse(dipRing,.16,.16,0,0,0,true);dipRing.visible=false;
  occasion(g,key,'lake-kingfisher',(u,e)=>{
   kf.visible=u>=0;const t=u<0?0:u;
   const dip=Math.exp(-Math.pow((t-.52)*8,2));
   kf.position.set(-5.2+t*10.4,.62-dip*.48+Math.sin(t*14)*.05,-3.1+Math.sin(t*Math.PI)*.45);
   kf.rotation.z=-.08+Math.cos(t*Math.PI*2)*.15;
   kfWings.forEach(({w,side})=>w.rotation.x=side*Math.sin(t*58)*.65);
   dipRing.visible=u>=0&&t>.50;
   const rs=Math.max(.001,(t-.50)*2.8);dipRing.scale.set(rs,1,rs);
  },{start:11,duration:5.5,period:39,sound:'kingfisher',pan:-.2});
  return g;
 }

 return {car,lookout,aquarium,darkroom,observatory,bakery,hammam,airport,gallery,lake};
}
