import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { penPaper, PAPER_HEX, INK_HEX } from './pen-material.js';
import { eventPhase, eventEnvelope } from './scene-events.js';
import { createNewScenes } from './new-scenes.js';
import { createWorldScenes } from './world-scenes.js';
import { createMoreScenes } from './more-scenes.js';
import { createBerlinScene } from './berlin-scene.js';
import { nightBackground } from './night-style.js';
import { applyPainting, paintRole } from './painting-style.js';
import { paintingViews } from './art-direction.js';

// Actual volumes, recolored as pigment by applyPainting. The early drawings are only
// references: no image planes, cutouts or projected artwork enter these worlds.
export function createReferenceScenes({root,animations}) {
  const ink=new THREE.MeshBasicMaterial({color:INK_HEX});
  const plain=new THREE.MeshBasicMaterial({color:PAPER_HEX});
  const paper=penPaper(), shaded=penPaper(.34), dark=penPaper(.68);
  function atmosphericLine(hex,farMix=.68){
    const mat=new THREE.LineBasicMaterial({color:hex});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying float lineDist;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvec4 lineMv=modelViewMatrix*vec4(position,1.0);lineDist=-lineMv.z;'
      );
      shader.fragmentShader='varying float lineDist;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float lFade=smoothstep(4.5,17.5,lineDist)*${farMix.toFixed(2)};
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.28,.25),lFade);`
      );
    };
    mat.customProgramCacheKey=()=>`feels-sempe-line-v2-${hex}-${farMix}`;
    return mat;
  }
  const lineInk=atmosphericLine(INK_HEX,.70);
  const lineFaint=atmosphericLine(0x6e6961,.78);
  const lineWhite=new THREE.LineBasicMaterial({color:PAPER_HEX});
  // Soft, uneven watercolor shadow wash disc placed beneath furniture and cups.
  const washMat=new THREE.MeshBasicMaterial({color:0x6d675f,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide});
  washMat.userData={isWash:true};
  washMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 wUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwUv=uv;');
    shader.fragmentShader='varying vec2 wUv;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec2 q=(wUv-.5)*2.;
      float r=length(q);
      float blotch=.82+.24*sin(q.x*7.3+q.y*5.1)+.14*cos(q.y*11.7-q.x*4.3);
      float a=smoothstep(1.0,.18,r*blotch);
      diffuseColor.a*=a*a;`
    );
  };
  washMat.customProgramCacheKey=()=>'feels-sempe-wash';
  const outline=new THREE.MeshBasicMaterial({color:INK_HEX,side:THREE.BackSide});
  const viewport=new THREE.Vector2(1000,700);
  outline.onBeforeCompile=shader=>{
    shader.uniforms.penViewport={value:viewport};
    shader.vertexShader='uniform vec2 penViewport; varying float outDist;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      outDist=-mvPosition.z;
      vec2 d=(projectionMatrix*vec4(normalMatrix*normal,0.)).xy*penViewport;
      d/=max(length(d),.001);
      float distShrink=mix(1.0,.48,smoothstep(4.0,16.0,outDist));
      float pressure=(.40+.26*sin(position.y*21.+position.x*29.+position.z*17.))*distShrink;
      gl_Position.xy+=d*pressure/penViewport*gl_Position.w;`);
    shader.fragmentShader='varying float outDist;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.22,.195),smoothstep(4.5,17.0,outDist)*.72);`
    );
  };
  outline.customProgramCacheKey=()=>'reference-pen-outline-sempe-2';
  let seed=418;
  const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  const V=(a)=>new THREE.Vector3(...a);
  const group=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;};
  function mesh(p,geo,x=0,y=0,z=0,mat=paper,edge=true){
    const a=geo.attributes.position;
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);a.setXYZ(i,x+Math.sin(y*8.3+z*3.7)*.0042+Math.cos(z*13.1)*.0015,y+Math.sin(x*7.1+z*5.3)*.0034,z+Math.sin(x*9.2+y*4.1)*.0038);}
    geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);
    if(edge&&mat!==ink){const e=new THREE.Mesh(geo,outline);e.onBeforeRender=r=>r.getSize(viewport);m.add(e);}
    return m;
  }
  const box=(p,w,h,d,x,y,z,mat=paper,r=.015)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.23,h*.23,d*.23)),x,y,z,mat);
  function ball(p,rx,ry,rz,x,y,z,mat=paper){const geo=new THREE.SphereGeometry(1,28,18);geo.scale(rx,ry,rz);return mesh(p,geo,x,y,z,mat);}
  function cyl(p,rt,rb,h,x,y,z,mat=paper){return mesh(p,new THREE.CylinderGeometry(rt,rb,h,36),x,y,z,mat);}
  // Sharp polygons (like tatami mats or wall panels) should sketch cleanly edge by edge
  // rather than ballooning through a closed Catmull-Rom spline.
  function hasSharpCorners(vecs,closed){
    if(vecs.length<3)return false;
    const n=vecs.length;
    const count=closed?n:n-2;
    for(let i=0;i<count;i++){
      const a=vecs[i],b=vecs[(i+1)%n],c=vecs[(i+2)%n];
      const d1=b.clone().sub(a),d2=c.clone().sub(b);
      if(d1.lengthSq()<1e-6||d2.lengthSq()<1e-6)continue;
      if(d1.normalize().dot(d2.normalize())<.30)return true;
    }
    return false;
  }
  function line(p,points,heavy=false,white=false,closed=false){
    const vecs=points.map(V);
    let samples;
    if(vecs.length===2||hasSharpCorners(vecs,closed)){
      samples=[];
      const segs=closed?vecs.length:vecs.length-1;
      for(let s=0;s<segs;s++){
        const a=vecs[s],b=vecs[(s+1)%vecs.length];
        const len=a.distanceTo(b);
        const steps=Math.max(4,Math.min(10,Math.round(len*7)+3));
        const bow=(rnd()-.5)*Math.min(.008,len*.012);
        for(let k=0;k<steps;k++){
          const u=k/steps;
          const pt=a.clone().lerp(b,u);
          const arch=Math.sin(u*Math.PI);
          pt.x+=bow*arch+(rnd()-.5)*.0018*arch;
          pt.y+=(rnd()-.5)*.0018*arch;
          samples.push(pt);
        }
      }
      samples.push((closed?vecs[0]:vecs[vecs.length-1]).clone());
    }else{
      const curve=new THREE.CatmullRomCurve3(vecs,closed,'centripetal');
      samples=curve.getPoints(Math.max(16,points.length*9));
    }
    const g=new THREE.BufferGeometry().setFromPoints(samples);
    const m=new THREE.Line(g,white?lineWhite:lineInk);m.userData.paintStructural=heavy&&!white;p.add(m);
    if(heavy&&!white){
      const second=samples.map((v,i)=>v.clone().add(new THREE.Vector3(Math.sin(i*.7+1.2)*.0045,.0028+Math.cos(i*.9)*.0018,Math.cos(i*.5)*.0025)));
      m.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(second),lineFaint));
    }
    return m;
  }
  function segment(p,a,b,heavy=false){return line(p,[a,b],heavy);}
  function rod(p,a,b,r=.015,mat=paper){const av=V(a),bv=V(b),d=bv.clone().sub(av);const m=cyl(p,r,r,d.length(),...av.clone().add(bv).multiplyScalar(.5).toArray(),mat);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
  function ellipse(p,rx,rz,x,y,z,heavy=false){const pts=[];for(let i=0;i<=60;i++){const a=i/60*Math.PI*2;pts.push([x+Math.sin(a)*rx,y+Math.sin(a*7)*.0015,z+Math.cos(a)*rz]);}return line(p,pts,heavy);}
  function rect(p,x,y,z,w,h,r=.025,heavy=false){
    const shape=new THREE.Shape(),l=x-w/2,rr=x+w/2,b=y-h/2,t=y+h/2;
    shape.moveTo(l+r,b);shape.lineTo(rr-r,b);shape.quadraticCurveTo(rr,b,rr,b+r);shape.lineTo(rr,t-r);shape.quadraticCurveTo(rr,t,rr-r,t);shape.lineTo(l+r,t);shape.quadraticCurveTo(l,t,l,t-r);shape.lineTo(l,b+r);shape.quadraticCurveTo(l,b,l+r,b);
    const pts=shape.getPoints(10).map(v=>[v.x,v.y,z]);return line(p,pts,heavy);
  }
  function hatch(p,segments,faint=false){const positions=[];for(const [a,b] of segments){const mid=V(a).lerp(V(b),.5);mid.x+=(rnd()-.5)*.007;mid.y+=(rnd()-.5)*.005;positions.push(...a,...mid.toArray(),...mid.toArray(),...b);}const m=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3)),faint?lineFaint:lineInk);m.userData.paintHatch=true;p.add(m);return m;}
  // Sempé cast shadow: soft pale watercolor puddle + rhythmic parallel diagonal pen strokes.
  function shadow(p,x,y,z,rx,rz,count=50){
    const g=group(p,x,y,z);
    const wash=new THREE.Mesh(new THREE.PlaneGeometry(rx*2.25,rz*2.25),washMat);
    wash.rotation.x=-Math.PI/2;wash.position.set(-.04*rx,.001,.04*rz);g.add(wash);
    const seg=[];
    const rows=Math.max(9,Math.min(26,Math.round(count*.42)));
    for(let i=0;i<rows;i++){
      const v=-.92+i/(rows-1)*1.84+(rnd()-.5)*.06;
      const span=Math.sqrt(Math.max(0,1-v*v));
      if(span<.12)continue;
      const x0=-span*rx*(.82+rnd()*.22);
      const x1=span*rx*(.72+rnd()*.28);
      const zz=v*rz;
      const tilt=.14*rx;
      seg.push([[x0,.002,zz-tilt*.2],[x1,.002,zz+tilt*.2]]);
      // Tighter core shadow strokes near the center-left contact rim.
      if(Math.abs(v)<.62&&i%2===0){
        seg.push([[x0*.78,.0025,zz+.015],[x0*.05+x1*.35,.0025,zz+.015+tilt*.12]]);
      }
    }
    hatch(g,seg,false);
    return g;
  }
  // Delicate clustered vertical architectural pen shading (never floating diagonal slashes).
  function wallHatch(p,x,y,z,w,h,count=50){
    const seg=[];
    const strokes=Math.max(8,Math.round(count*.55));
    for(let i=0;i<strokes;i++){
      const u=(i+.5)/strokes-.5+(rnd()-.5)*.06;
      const xx=x+u*w;
      const len=(.14+rnd()*.28)*Math.min(h,.95);
      const yy=y+(rnd()-.5)*Math.max(.05,h-len);
      const lean=.012+rnd()*.016;
      seg.push([[xx,yy,z],[xx+lean,yy+len,z+.001]]);
    }
    return hatch(p,seg,true);
  }
  function window(p,x,y,z,w,h,{cross=false,rounded=.025}={}){
    p=group(p);p.userData.paintPart="window";
    for(const dx of [-1,1])box(p,.075,h,.11,x+dx*w/2,y,z+.025,shaded);for(const dy of [-1,1])box(p,w,.075,.11,x,y+dy*h/2,z+.025,shaded);
    rect(p,x,y,z,w,h,rounded,true);rect(p,x,y,z+.018,w-.10,h-.10,Math.max(.02,rounded-.05));rect(p,x,y,z+.032,w-.21,h-.21,Math.max(.015,rounded-.10),true);
    // Geometry outside the opening is hidden by the white wall around it.
    for(const [ww,hh,xx,yy]of [[20,15,x-w/2-10,y],[20,15,x+w/2+10,y],[w,15,x,y+h/2+7.5],[w,15,x,y-h/2-7.5]])mesh(p,new THREE.PlaneGeometry(ww,hh),xx,yy,z-.012,plain,false);
    const sill=box(p,w+.16,.10,.40,x,y-h/2-.025,z+.13,shaded,.015);
    for(let i=0;i<3;i++)line(p,[[x-w/2-.08,y-h/2-.025-i*.035,z+.33],[x,y-h/2-.02-i*.035,z+.35],[x+w/2+.08,y-h/2-.025-i*.035,z+.33]],i===0);
    if(cross){box(p,.065,h-.15,.07,x,y,z+.05);box(p,w-.17,.045,.07,x,y+.1,z+.05);}
    return sill;
  }
  function rain(p,key,x,y,z,w,h,count=20,snow=false){const drops=[];for(let i=0;i<count;i++){const u=rnd(),v=rnd(),g=group(p,x+(u-.5)*w,y+(v-.5)*h,z);if(snow){const pts=[];for(let a=0;a<=6;a++)pts.push([Math.cos(a/6*6.28)*.012,Math.sin(a/6*6.28)*.012,0]);line(g,pts);}else line(g,[[0,.022,0],[-.008,0,.001],[-.022,-.025,0]]);drops.push({g,u,v});}animations[key].push(t=>drops.forEach(({g,u,v})=>{g.position.y=y+(((v-t*(snow?.012:.038))%1+1)%1-.5)*h;g.position.x=x+(u-.5)*w+(snow?Math.sin(t*.5+v*8)*.015:0);}));}
  function saucer(p,x,y,z,r=.34){const profile=[[0,.012],[r*.35,.012],[r*.60,.018],[r*.85,.04],[r,.055],[r*.99,.042],[r*.82,.018],[r*.36,0]].map(a=>new THREE.Vector2(...a));const m=mesh(p,new THREE.LatheGeometry(profile.reverse(),64),x,y,z);ellipse(p,r,r,x,y+.05,z,true);shadow(p,x-.10,y-.003,z+.04,r*1.2,r*.75,65);paintRole(m,"porcelain");return m;}
  function cup(p,x,y,z,key,scale=1,tall=false){const g=group(p,x,y,z);paintRole(g,"porcelain");g.scale.setScalar(scale);const h=tall?.32:.255,r=tall?.13:.205;
    const profile=new THREE.CubicBezierCurve(new THREE.Vector2(r*.66,0),new THREE.Vector2(r*.84,.02),new THREE.Vector2(r*.98,h*.48),new THREE.Vector2(r,h)).getPoints(22);
    profile.push(new THREE.Vector2(r*.94,h),new THREE.Vector2(r*.93,h-.065));
    mesh(g,new THREE.LatheGeometry(profile,60),0,.015,0);
    cyl(g,r*.91,r*.91,.003,0,h-.048,0,ink);ellipse(g,r,r,0,h+.015,0,true);ellipse(g,r*.91,r*.91,0,h-.013,0);
    const handlePts=[[r*.98,h*.78,0],[r*1.42,h*.80,0],[r*1.57,h*.58,0],[r*1.4,h*.32,0],[r*.88,h*.23,0]];
    const handle=new THREE.CatmullRomCurve3(handlePts.map(V));mesh(g,new THREE.TubeGeometry(handle,36,.022,10,false),0,0,0);
    const marks=[];for(let i=0;i<18;i++){const a=2.05+i/17*1.05+(rnd()-.5)*.04,xx=Math.cos(a)*r*1.015,zz=Math.sin(a)*r*1.015;marks.push([[xx*.92,h*.16,zz*.92],[xx,h*(.55+rnd()*.32),zz]]);}hatch(g,marks,true);
    const steam=group(g,0,h+.03,0),wisps=[];
    for(let strand=0;strand<2;strand++){const w=line(steam,[[strand*.06-.03,0,0],[0,.13,0],[0,.30,0]]);wisps.push(w.geometry.attributes.position);}
    animations[key].push(t=>wisps.forEach((positions,strand)=>{for(let i=0;i<positions.count;i++){const u=i/(positions.count-1);positions.setXYZ(i,strand*.06-.03+Math.sin(u*9-t*1.5+strand)*.04*u,.30*u,Math.cos(u*7-t*1.1+strand)*.035*u);}positions.needsUpdate=true;}));return g;
  }
  function coffee(p,x,y,z,key,scale=1){const g=group(p,x,y,z);g.scale.setScalar(scale);saucer(g,0,0,0);cup(g,0,.025,0,key);return g;}
  function book(p,x,y,z,w=.53,d=.38,angle=0){const g=group(p,x,y,z);g.userData.paintDetail=true;paintRole(g,"accent");g.rotation.y=angle;box(g,w,.065,d,0,0,0,shaded,.008);box(g,w+.02,.012,d+.02,0,.04,0);box(g,w+.02,.012,d+.02,0,-.04,0);for(let i=0;i<4;i++)line(g,[[-w*.46,-.025+i*.014,d*.505],[0,-.025+i*.014,d*.505],[w*.46,-.026+i*.014,d*.505]]);return g;}
  function bistroTable(p,x,z,r=.9,h=.82){const g=group(p,x,0,z);g.userData.paintPart="table";paintRole(g,"wood");cyl(g,r,r,.035,0,h,0);ellipse(g,r,r,0,h+.018,0,true);cyl(g,.045,.065,h-.06,0,h/2,0,shaded);for(let i=0;i<3;i++){const a=i*2.094;line(g,[[0,.24,0],[Math.sin(a)*.13,.12,Math.cos(a)*.13],[Math.sin(a)*.44,.04,Math.cos(a)*.44]],true);rod(g,[0,.24,0],[Math.sin(a)*.43,.04,Math.cos(a)*.43],.018,shaded);}shadow(g,-.10,.012,.06,r*.7,r*.42,55);return g;}
  function bentChair(p,x,z,angle=0,home=false){const g=group(p,x,0,z);g.userData.paintPart="chair";paintRole(g,"wood");g.rotation.y=angle;cyl(g,.27,.28,.04,0,.48,0,shaded);ellipse(g,.28,.28,0,.50,0,true);
    for(const xx of [-.22,.22])for(const zz of [-.20,.20])rod(g,[xx,.49,zz],[xx*1.3,.02,zz*1.3],.013,shaded);
    const path=new THREE.CatmullRomCurve3([[-.27,.48,-.20],[-.29,1.03,-.23],[-.20,1.20,-.24],[.20,1.20,-.24],[.29,1.03,-.23],[.27,.48,-.20]].map(V));mesh(g,new THREE.TubeGeometry(path,70,.023,10,false),0,0,0,shaded);
    if(home){for(const xx of [-.14,.14])rod(g,[xx,.50,-.23],[xx,1.17,-.23],.008,shaded);for(const yy of [.66,.84,1.01])line(g,[[-.27,yy,-.225],[0,yy+.006,-.225],[.27,yy,-.225]]);for(const xx of [-.28,.28])ball(g,.038,.045,.038,xx,1.22,-.23,shaded);}
    else{const inner=new THREE.CatmullRomCurve3([[-.19,.50,-.23],[-.19,.96,-.25],[0,1.10,-.25],[.19,.96,-.25],[.19,.50,-.23]].map(V));mesh(g,new THREE.TubeGeometry(inner,48,.013,8,false),0,0,0,shaded);}
    return g;
  }
  function upholstered(p,x,z,angle=0){const g=group(p,x,0,z);g.userData.paintPart="armchair";paintRole(g,"accent");g.rotation.y=angle;box(g,1.0,.25,.91,0,.46,0,shaded,.12);const back=box(g,1.04,1.05,.23,0,.94,-.37,shaded,.17);back.rotation.x=-.08;for(const xx of [-.49,.49]){box(g,.21,.42,.88,xx,.67,.0,shaded,.10);line(g,[[xx,.89,-.29],[xx,.91,.05],[xx,.85,.34]],true);}rect(g,0,1.02,-.23,.77,.75,.18);line(g,[[-.39,.61,.31],[0,.59,.36],[.39,.61,.31]],true);for(const xx of [-.37,.37])for(const zz of [-.30,.30])rod(g,[xx,.37,zz],[xx*1.12,.02,zz*1.12],.033,shaded);shadow(g,0,.01,.08,.6,.43,75);return g;}
  function readingLamp(p,x,y,z,s=1){const g=group(p,x,y,z);g.scale.setScalar(s);cyl(g,.12,.15,.025,0,.012,0,ink);const path=new THREE.CatmullRomCurve3([[0,0,0],[-.03,.32,0],[-.16,.64,0],[-.28,.78,0],[-.40,.78,0],[-.47,.68,0]].map(V));mesh(g,new THREE.TubeGeometry(path,40,.010,8,false),0,0,0,ink,false);const profile=new THREE.CubicBezierCurve(new THREE.Vector2(.14,0),new THREE.Vector2(.13,.07),new THREE.Vector2(.07,.12),new THREE.Vector2(.025,.12)).getPoints(15);mesh(g,new THREE.LatheGeometry(profile,36),-.47,.55,0,dark);return g;}
  function tree(p,x,y,z,s=1,leaves=true){const g=group(p,x,y,z);paintRole(g,"foliage");g.scale.setScalar(s);
    const trunk=new THREE.CatmullRomCurve3([[0,0,0],[.035,.7,.01],[-.035,1.45,0],[.07,2.15,.02]].map(V));paintRole(mesh(g,new THREE.TubeGeometry(trunk,32,.038,9,false),0,0,0,shaded),"wood");line(g,[[-.035,0,.04],[-.01,.8,.05],[-.06,1.4,.04],[.025,2.12,.05]],true);
    const twigs=[];for(let i=0;i<12;i++){const a=i*2.399,r=.48+rnd()*.45,cx=Math.cos(a)*r,cy=2.2+Math.sin(a)*r*.62,cz=(rnd()-.5)*.55;line(g,[[0,1.1+i*.045,0],[cx*.45,1.8,cz*.4],[cx,cy,cz]],i<4);for(let j=0;j<3;j++){const tx=cx+(rnd()-.5)*.40,ty=cy+(rnd()-.3)*.35,tz=cz+(rnd()-.5)*.22;line(g,[[cx*.6,1.95,cz*.7],[cx,cy,cz],[tx,ty,tz]]);twigs.push([tx,ty,tz]);}}
    if(leaves){
      // Airy Sempé curly ink-tuft foliage grouped in sunlit & shaded puffs rather than geometric triangles.
      const darkSeg=[],lightSeg=[];
      for(let c=0;c<18;c++){
        const ca=c*2.399,cr=Math.sqrt((c+.5)/18)*.92;
        const ccx=Math.cos(ca)*cr*1.04,ccy=2.24+Math.sin(ca)*cr*.72,ccz=(rnd()-.5)*.48;
        const shadedPuff=ccx<.15||ccy<2.18;
        const foliage=ball(g,.28+rnd()*.12,.23+rnd()*.1,.24,ccx,ccy,ccz,shadedPuff?shaded:paper);paintRole(foliage,"foliage");
        const tufts=shadedPuff?22:14;
        for(let i=0;i<tufts;i++){
          const a=rnd()*6.283,rad=rnd()*.28;
          const xx=Math.max(-1.12,Math.min(1.12,ccx+Math.cos(a)*rad));
          const yy=ccy+Math.sin(a)*rad*.85;
          const zz=Math.max(-.32,Math.min(.32,ccz+(rnd()-.5)*.16));
          const sz=.026+rnd()*.034,ang=rnd()*6.283;
          const p0=[xx,yy,zz];
          const p1=[xx+Math.cos(ang)*sz,yy+Math.sin(ang)*sz*.9,zz+.008];
          const p2=[p1[0]+Math.cos(ang+1.3)*sz*.85,p1[1]+Math.sin(ang+1.3)*sz*.8,zz];
          const p3=[p2[0]+Math.cos(ang+2.6)*sz*.75,p2[1]+Math.sin(ang+2.6)*sz*.75,zz-.006];
          (shadedPuff?darkSeg:lightSeg).push([p0,p1],[p1,p2],[p2,p3]);
        }
      }
      hatch(g,darkSeg,false);hatch(g,lightSeg,true);
    }
    return g;
  }
  function fir(p,x,y,z,s=1){const g=group(p,x,y,z);paintRole(g,"foliage");g.scale.setScalar(s);rod(g,[0,0,0],[0,1.6,0],.018,shaded);for(let tier=0;tier<4;tier++){const crown=mesh(g,new THREE.ConeGeometry(.42-tier*.08,.68,9),0,.45+tier*.33,0,shaded);paintRole(crown,'foliage');}const seg=[];for(let k=0;k<14;k++){const yy=.18+k*.095,width=(1.65-yy)*.27;for(let j=0;j<7;j++){const a=j/7*6.283;const xx=Math.cos(a)*width,zz=Math.sin(a)*width;seg.push([[0,yy+.15,0],[xx,yy-.025,zz]]);for(let n=1;n<5;n++){const u=n/5;seg.push([[xx*u,yy+.15-.175*u,zz*u],[xx*u*1.07,yy+.15-.175*u-.08,zz*u*1.1]]);}}}hatch(g,seg);return g;}
  function person(p,x,y,z,s=1,coat=false,seated=false){
    const g=group(p,x,y,z);g.scale.setScalar(s);
    const upper=group(g,0,.70,0),head=group(upper,0,.45,0),arms=group(upper);g.userData={upper,head,arms};paintRole(g,"accent");paintRole(head,"skin");
    ball(head,.065,.09,.055,0,0,0);ball(head,.035,.018,.025,.06,0,.015);ball(head,.075,.024,.06,0,.09,0,shaded);
    const torso=box(upper,.18,.37,.12,-.01,.18,0,coat?dark:paper,.05);torso.rotation.z=.06;
    line(arms,[[-.08,.31,.03],[-.16,.13,.04],[-.03,.10,.1]],true);
    for(const side of [-1,1]){const a=[side*.04,.70,0],b=[side*.075,seated?.50:.39,seated?.15:0],c=[side*.11,seated?.12:.03,seated?.18:.035];rod(g,a,b,.020,coat?shaded:paper);rod(g,b,c,.017,shaded);ball(g,.065,.025,.045,c[0]+.025,c[1],c[2],ink);}return g;
  }
  function pastry(p,x,y,z,s=1){const g=group(p,x,y,z);paintRole(g,"ochre");g.scale.setScalar(s);const pts=[[-.19,0,.09],[-.14,.035,-.035],[0,.07,-.09],[.14,.035,-.035],[.19,0,.09]];const path=new THREE.CatmullRomCurve3(pts.map(V));const geo=new THREE.TubeGeometry(path,60,.065,12,false),a=geo.attributes.position;
    for(let i=0;i<a.count;i++){const u=Math.floor(i/13)/60,c=path.getPointAt(u),k=.2+.8*Math.sin(Math.PI*u);a.setXYZ(i,c.x+(a.getX(i)-c.x)*k,c.y+(a.getY(i)-c.y)*k,c.z+(a.getZ(i)-c.z)*k);}mesh(g,geo);
    for(let i=1;i<9;i++){const u=i/10,c=path.getPointAt(u),t=path.getTangentAt(u),side=new THREE.Vector3(-t.z,0,t.x),r=.065*(.2+.8*Math.sin(Math.PI*u));const fold=[];for(let j=0;j<12;j++){const q=j/11*Math.PI;fold.push(c.clone().addScaledVector(side,Math.cos(q)*r*1.015).add(new THREE.Vector3(0,Math.sin(q)*r*1.015,0)).toArray());}line(g,fold,i%3===0);}shadow(g,0,-.04,0,.23,.12,50);return g;
  }
  function cat(p,x,y,z,key){const g=group(p,x,y,z);paintRole(g,"shadow");g.rotation.y=-.18;ball(g,.32,.13,.20,0,0,0,dark);const head=group(g);head.name="home-cat-head";ball(head,.145,.105,.12,.24,-.006,.10,dark);for(const xx of [.15,.33]){const shape=new THREE.Shape();shape.moveTo(-.055,0);shape.lineTo(0,.135);shape.lineTo(.055,0);shape.closePath();mesh(head,new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false}),xx,.055,.1,dark);}
    const tailPath=new THREE.CatmullRomCurve3([[-.24,0,.1],[-.36,-.04,.20],[-.43,-.1,.28],[-.54,-.11,.29]].map(V));const tailPivot=group(g,-.24,0,.1);const tailGeometry=new THREE.TubeGeometry(tailPath,35,.026,8,false);tailGeometry.translate(.24,0,-.1);mesh(tailPivot,tailGeometry,0,0,0,dark);animations[key].push(t=>tailPivot.rotation.y=Math.sin(t*.75)*.38);
    for(const xx of [.19,.29])line(head,[[xx-.025,.015,.218],[xx,.001,.225],[xx+.025,.013,.218]],true);
    for(let i=0;i<3;i++)for(const side of [-1,1])line(head,[[.25,-.025,.223],[.25+side*.13,-.025+i*.022,.25]]);
    line(head,[[.19,-.07,.21],[.30,-.075,.25],[.35,-.064,.23]],true);shadow(p,x-.03,y-.12,z+.03,.4,.16,55);
    animations[key].push(t=>g.scale.y=1+Math.sin(t*1.1)*.035);g.userData.head=head;return g;
  }
  function flutterInk(object,key,{top=0,length=.8,amplitude=.10,speed=.8,page=false}={}){
    const seen=new Set(),surfaces=[];
    object.traverse(part=>{
      const geo=part.geometry;if(!geo||seen.has(geo)||part.isLineSegments)return;
      seen.add(geo);const position=geo.attributes.position;
      surfaces.push({geo,position,rest:position.array.slice(),mesh:part.isMesh,offsetX:part.position.x});
    });
    animations[key].push(t=>{
      for(const {geo,position,rest,mesh,offsetX}of surfaces){
        for(let i=0;i<position.count;i++){
          const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2];
          if(page){const lift=Math.pow(Math.max(0,x)/.47,1.7)*amplitude*(.55+.45*Math.sin(t*speed+z*2));position.setXYZ(i,x,y+lift,z);}
          else{const free=THREE.MathUtils.clamp((top-y)/length,0,1);const wave=Math.sin(t*speed+(x+offsetX)*4+free*2)*amplitude*free*free;position.setXYZ(i,x,y+Math.abs(wave)*.10,z+wave);}
        }
        position.needsUpdate=true;if(mesh)geo.computeVertexNormals();
      }
    });
  }
  // One small occurrence at a time, with long quiet intervals between visits.
  function occasion(world,key,name,update,{start=12,duration=5,period=43,sound='rustle',pan=0}={}){
    const event={name,start,duration,period,sound,pan};
    (world.userData.events??=[]).push(event);
    animations[key].push(t=>{const u=eventPhase(t,event);update(u,eventEnvelope(u));});
    update(-1,0);
  }
  function droplets(world,key,x,y,z,name){
    const drops=group(world,x,y,z);drops.name=name;
    for(let i=0;i<3;i++)ball(drops,.012,.025,.012,0,-i*.08,0,ink);
    occasion(world,key,name,(u)=>{drops.visible=u>=0;drops.position.y=y-(u<0?0:(u*4%1)*.28);},{duration:2.4,sound:'drip',pan:x*.25});
  }
  function cyclist(world,key){
    const bike=group(world,0,0,-3.6);bike.name='paris-cyclist';
    const wheels=[];
    for(const x of [-.43,.43]){const w=group(bike,x,.32,0);mesh(w,new THREE.TorusGeometry(.29,.014,8,36),0,0,0,ink,false);for(let i=0;i<8;i++){const a=i*Math.PI/4;segment(w,[0,0,0],[Math.cos(a)*.28,Math.sin(a)*.28,0]);}wheels.push(w);}
    for(const [a,b]of [[[-.43,.32,0],[-.12,.72,0]],[[-.12,.72,0],[.12,.32,0]],[[.12,.32,0],[-.43,.32,0]],[[-.12,.72,0],[.33,.72,0]],[[.33,.72,0],[.12,.32,0]],[[.33,.72,0],[.43,.32,0]]])rod(bike,a,b,.014,shaded);
    rod(bike,[.33,.72,0],[.29,.91,0],.015);rod(bike,[.29,.91,0],[.42,.94,0],.015);box(bike,.21,.035,.12,-.13,.79,0,ink);
    ball(bike,.09,.11,.08,.06,1.34,0);rod(bike,[-.14,.88,0],[-.04,1.20,0],.07,shaded);rod(bike,[-.04,1.17,0],[.28,.93,0],.025);
    const legs=[];for(const side of [-1,1]){const knee=group(bike,-.14,.86,side*.06);rod(knee,[0,0,0],[.24,-.25,0],.024);rod(knee,[.24,-.25,0],[.13,-.48,0],.02);legs.push(knee);}
    occasion(world,key,'cyclist',(u)=>{bike.visible=u>=0;bike.position.x=-9+18*Math.max(0,u);wheels.forEach(w=>w.rotation.z=-u*60);legs.forEach((l,i)=>l.rotation.z=Math.sin(u*45+i*Math.PI)*.20);},{start:9,duration:10,period:49,sound:'bicycle',pan:-.5});
  }
  function passingTrain(world,key){
    const cars=group(world,0,.38,-5.2);cars.name='passing-train';
    for(let i=0;i<3;i++){const c=group(cars,i*3.1);box(c,3,1.3,.65,0,.8,0,plain,.12);for(let j=0;j<4;j++)rect(c,-1.05+j*.68,1.0,.335,.48,.46,.07,true);line(c,[[-1.4,.48,.34],[1.4,.48,.34]],true);for(const x of [-.9,.9]){const w=cyl(c,.14,.14,.10,x,.13,0,ink);w.rotation.x=Math.PI/2;}}
    occasion(world,key,'passing-train',(u)=>{cars.visible=u>=0;cars.position.x=18-43*Math.max(0,u);},{start:15,duration:6,period:58,sound:'train',pan:.5});
  }
  function embers(world,key,fire){
    const sparks=group(fire);sparks.name='cabin-embers';for(let i=0;i<5;i++)ball(sparks,.009,.017,.01,(i-2)*.065,.44,.25,plain);
    occasion(world,key,'embers',(u,amount)=>{sparks.visible=u>=0;sparks.children.forEach((spark,i)=>{spark.position.y=.44+Math.max(0,u)*(.4+i*.06);spark.position.x=(i-2)*.065+Math.sin(u*5+i)*.04;spark.scale.setScalar(amount);});},{start:11,duration:3,period:29,sound:'fire',pan:.1});
  }
  function home(){const key='homeStudy',g=group(root);window(g,0,2.35,-1.9,3.5,2.0);for(const xx of [-1.58,1.58])box(g,.055,2.0,.14,xx,2.35,-1.81,shaded);box(g,.055,2.0,.14,.93,2.35,-1.81,shaded);
    // Short retraced marks describe the sash and wood grain, not a clean diagram.
    wallHatch(g,-1.65,2.3,-1.72,.055,1.9,35);wallHatch(g,1.55,2.4,-1.72,.055,1.9,30);
    for(let i=0;i<11;i++){const xx=-1.8+rnd()*3.6;line(g,[[xx,1.24-rnd()*.12,-1.56],[xx+.15+rnd()*.35,1.25-rnd()*.12,-1.55]]);}
    for(const [xx,yy,ww]of [[-1.3,2.9,.45],[.2,3.0,.4],[1.5,3.2,.4]]){rect(g,xx,yy,-4.7,ww,.73,.025);wallHatch(g,xx-ww*.36,yy,-4.69,ww*.10,.65,12);line(g,[[xx-ww*.65,yy-.41,-4.65],[xx+ww*.65,yy-.41,-4.65]]);}
    for(const [bx,bh,bw]of [[-1.7,4.1,1.45],[0,4.55,1.6],[1.7,4.25,1.45]]){
      box(g,bw,bh,.3,bx,bh/2,-5.5,shaded);
      for(const wy of [1.8,2.8,3.8])for(const wx of [-.34,.34])box(g,.32,.56,.035,bx+wx,wy,-5.32,dark);
    }
    rain(g,key,0,2.35,-2.03,3.12,1.76,28);const sleeper=cat(g,-.56,1.53,-1.62,key);occasion(g,key,'cat-wakes',(u,e)=>{sleeper.userData.head.position.y=e*.09;sleeper.userData.head.rotation.y=e*.55;},{start:10,duration:8,period:47,sound:'fabric',pan:-.2});
    const t=bistroTable(g,.08,.95,1.6);coffee(t,0,.85,.05,key,1.34);const c=bentChair(g,1.40,-.95,-.10,true);c.scale.setScalar(1.35);return g;}
  function cafeFacade(p,x,z){const f=group(p,x,0,z);f.userData.paintPart="facade";f.rotation.y=-.10;box(f,5.7,6.8,.8,0,3.4,0,paper,.008);
    // Shopfront recess, glazing bars, pilasters and the sloped canvas canopy.
    box(f,5.25,1.65,.08,0,.91,.45,dark);for(let i=0;i<6;i++){const xx=-2.35+i*.94;box(f,.055,1.58,.12,xx,.91,.56,shaded);rect(f,xx+.40,.93,.53,.72,1.40,.015);}
    for(const xx of [-2.7,2.7]){box(f,.18,2.14,.28,xx,1.07,.52,shaded);box(f,.29,.12,.36,xx,2.12,.56);box(f,.29,.12,.36,xx,.08,.56);}
    const awning=box(f,5.9,.045,1.65,0,2.26,1.05,shaded,.006);awning.rotation.x=.20;awning.name="paris-awning";box(f,5.9,.24,.04,0,2.0,1.86,paper,.012);
    line(f,[[-2.95,1.89,1.89],[-1.4,1.90,1.9],[0,1.89,1.89],[1.5,1.9,1.9],[2.95,1.89,1.89]],true);
    for(let i=0;i<10;i++)segment(f,[-2.8+i*.6,2.40,.27],[-2.8+i*.6,2.08,1.82]);
    const lettering=document.createElement('canvas');lettering.width=1024;lettering.height=100;const ctx=lettering.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1024,100);ctx.fillStyle='#171717';ctx.font='50px Georgia';ctx.textAlign='center';ctx.fillText('C A F É   D U   C O I N',512,69);const texture=new THREE.CanvasTexture(lettering);texture.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(3.5,.24),new THREE.MeshBasicMaterial({map:texture}));label.position.set(0,2.015,1.887);f.add(label);
    for(const yy of [2.65,4.45,6.26]){box(f,6.0,.11,1.02,0,yy,.18,shaded);line(f,[[-3,yy+.07,.71],[0,yy+.075,.71],[3,yy+.07,.71]],true);}
    for(const yy of [3.52,5.38])for(const xx of [-1.85,0,1.85]){
      box(f,.82,1.24,.08,xx,yy,.44,dark);rect(f,xx,yy,.52,.97,1.35,.02,true);rect(f,xx,yy,.54,.83,1.21,.015);
      box(f,.033,1.19,.08,xx,yy,.57);box(f,.79,.033,.08,xx,yy-.02,.57);box(f,.13,1.30,.09,xx-.57,yy,.49,shaded);
      for(let j=0;j<14;j++)segment(f,[xx-.63,yy-.57+j*.087,.55],[xx-.51,yy-.56+j*.087,.55]);
      box(f,1.14,.09,.30,xx,yy-.72,.62,shaded);for(let j=0;j<7;j++){const fx=xx-.42+j*.14;line(f,[[fx,yy-.7,.72],[fx+.035,yy-.54-rnd()*.08,.72]]);ball(f,.035,.04,.03,fx,yy-.52-rnd()*.1,.72,shaded);}
    }
    for(const yy of [4.55,6.34]){segment(f,[-2.94,yy+.55,1.04],[2.94,yy+.55,1.04],true);for(let i=0;i<27;i++){const xx=-2.85+i*.22;line(f,[[xx,yy,1.04],[xx+.02,yy+.42,1.04],[xx+.08,yy+.48,1.04],[xx+.15,yy+.42,1.04],[xx+.15,yy,1.04]]);}for(const xx of [-2.3,-.7,.7,2.3]){box(f,.14,.28,.35,xx,yy-.18,.54,shaded);}}
    // A handful of masonry joints keep the facade specific but leave it airy.
    for(let row=0;row<13;row++){const yy=2.8+row*.30;for(const xx of [-2.6,2.58])line(f,[[xx-.18,yy,.415],[xx+.18,yy+.003,.415]]);}
    wallHatch(f,-2.67,3.8,.52,.1,2.1,70);wallHatch(f,2.5,1.1,.60,.3,1.2,55);return f;}
  function paris(){const key='parisStudy',g=group(root),street=group(g);street.name='paris-street';street.userData.compositionMass=true;cyclist(street,key);g.userData.events=street.userData.events;cafeFacade(street,2.5,-7.3);const tr=tree(street,-3.8,0,-7.6,1.83,true);animations[key].push(t=>tr.rotation.z=Math.sin(t*.55)*.016);
    // Terrace furniture and seated customers give the street its human scale.
    for(let i=0;i<4;i++){const xx=.3+i*1.18,zz=-4.95+(i%2)*.20;const t=bistroTable(street,xx,zz,.32,.64);const c=bentChair(street,xx-.38,zz+.06,.7);c.scale.setScalar(.67);const d=bentChair(street,xx+.37,zz-.07,-.7);d.scale.setScalar(.67);if(i!==1)person(street,xx+.35,0,zz-.04,.70,i%2===0,true);cyl(t,.045,.045,.09,.05,.70,0,paper);}
    const waiter=person(street,.1,0,-4.30,.90,false);box(waiter,.17,.24,.015,-.01,.72,.075,plain,.01);animations[key].push(t=>{waiter.userData.head.rotation.y=Math.sin(t*.5)*.45;waiter.userData.upper.rotation.y=Math.sin(t*.35)*.10;});
    person(street,-2.9,0,-6.2,.92,true);person(street,-4.9,0,-6.8,.85,false);person(street,-1.4,0,-8.0,.72,false);
    for(const x of [-4.8,-3.1]){rod(street,[x,0,-7.35],[x,3.0,-7.35],.026,shaded);cyl(street,.10,.15,.14,x,.08,-7.35,shaded);ball(street,.10,.14,.10,x,3.1,-7.35);}
    line(street,[[-7,.06,-4.0],[-2,.08,-4.1],[3,.06,-4.08],[7,.07,-4.05]],true);line(street,[[-7,.0,-3.8],[-2,.01,-3.9],[3,.0,-3.88],[7,.0,-3.85]]);for(let i=0;i<35;i++){const xx=-7+i*.4;segment(street,[xx,.025,-3.86],[xx+.06,.055,-4.03]);}shadow(street,-3.85,.013,-7.35,1.0,.5,95);
    const t=bistroTable(g,0,1.15,1.60);coffee(t,.22,.85,.12,key,1.16);pastry(t,-.54,.91,.13,1.0);pastry(t,-.24,.91,-.06,.86).rotation.y=.6;
    const l=bentChair(g,-1.44,.16,.24);l.scale.setScalar(1.12);const r=bentChair(g,1.85,-.35,-.25);r.scale.setScalar(1.12);return g;}
  function train(){const key='trainStudy',g=group(root);passingTrain(g,key);window(g,0,2.10,-1.9,4.15,2.65,{rounded:.36});
    // The wide curved gasket has drawn shading instead of a uniform black rim.
    const marks=[];for(let i=0;i<150;i++){const x=-1.78+rnd()*3.56;marks.push([[x,3.33,-1.82],[x+.035,3.40,-1.82]],[[x,.79,-1.81],[x+.035,.85,-1.81]]);}for(let i=0;i<75;i++){const y=.98+rnd()*2.10;marks.push([[-2.04,y,-1.82],[-1.99,y+.055,-1.82]],[[2.00,y,-1.82],[2.04,y+.055,-1.82]]);}hatch(g,marks);
    const period=24;
    function landscape(name,z,speed,base,amplitude,phase,details){
      const moving=group(g);moving.name=name;
      const height=x=>base+amplitude*Math.sin(x/period*Math.PI*2+phase)+amplitude*.22*Math.sin(x/period*Math.PI*4+phase);
      // Identical neighbouring sections meet with the same height and slope.
      for(const offset of [-period,0,period]){
        const tile=group(moving,offset,0,z),ridge=[];
        for(let i=0;i<=96;i++){const x=-period/2+i*period/96;ridge.push([x,height(x),0]);}
        const terrain=new THREE.PlaneGeometry(period,6,96,6);terrain.rotateX(-Math.PI/2);
        const pos=terrain.attributes.position;
        for(let i=0;i<pos.count;i++){const x=pos.getX(i),depth=pos.getZ(i)+3;pos.setXYZ(i,x,height(x)-depth*.18,depth);}
        terrain.computeVertexNormals();tile.add(new THREE.Mesh(terrain,plain));const ridgeLine=line(tile,ridge,true);ridgeLine.name='train-ridge';
        if(details){
          for(const x of [-10,-6.7,-2.7,1.1,4.9,9.1]){const y=height(x);rod(tile,[x,y,0],[x,y+.25,0],.012,shaded);ball(tile,.13,.18,.12,x,y+.39,0,shaded);}
          const house=group(tile,-4.5,height(-4.5),.05);house.name="train-house";box(house,.46,.25,.25,0,.125,0);line(house,[[-.28,.25,.14],[0,.42,.14],[.28,.25,.14]],true);rect(house,.05,.12,.14,.08,.16,.005);box(house,.06,.18,.07,-.13,.36,0,shaded);
        }
      }
      animations[key].push(t=>moving.position.x=-(t*speed%period));return moving;
    }
    landscape('train-distant-hills',-14,.22,1.22,.35,.9,false);
    landscape('train-near-hills',-8.6,.58,.67,.30,0,true);
    const verge=group(g);verge.name='train-grass';
    const grass=[];for(let i=0;i<230;i++){const x=-12+rnd()*24,y=.12+rnd()*.29;grass.push([[x,y,-6.4],[x+.03,y+.04,-6.4]]);}
    const grassInk=hatch(verge,grass);for(const x of [-24,24]){const copy=grassInk.clone();copy.position.x=x;verge.add(copy);}
    animations[key].push(t=>verge.position.x=-(t*.90%24));
    const clouds=group(g);clouds.name='train-clouds';
    for(const offset of [-24,0,24]){const tile=group(clouds,offset);for(const [x,y,size]of [[-4,2.5,.42],[3.8,2.2,.55],[10,2.6,.30]])line(tile,[[x-size,y,-18],[x-size*.4,y+.09,-18],[x,y+.16,-18],[x+size*.4,y+.04,-18],[x+size,y,-18],[x-size,y,-18]]);}
    animations[key].push(t=>clouds.position.x=-((t*.035)%24));
    const t=group(g,0,0,-.75);t.userData.paintPart="table";t.name='train-table';
    box(t,1.18,.065,1.35,0,.86,0,shaded,.055);
    const support=cyl(t,.055,.075,.82,0,.43,0,shaded);support.name='train-table-support';box(t,.72,.065,.62,0,.035,0,shaded,.02);
    cup(t,-.29,.90,-.20,key,.85,true);book(t,.20,.96,.16,.48,.35,-.18);
    for(const side of [-1,1]){
      const seat=group(g,side*1.65,0,-.65);seat.name=side<0?'train-seat-left':'train-seat-right';seat.userData.paintRole='accent';seat.rotation.y=side<0?Math.PI/2:-Math.PI/2;
      box(seat,1.5,1.28,.20,0,1.05,0,paper,.16);box(seat,1.5,.18,1.10,0,.50,.46,shaded,.09);
      box(seat,1.34,.40,.86,0,.22,.45,shaded,.04);
      for(const x of [-.77,.77]){box(seat,.07,.07,.98,x,.73,.43,shaded,.025);rod(seat,[x,.50,.80],[x,.72,.80],.022,shaded);}
    }
    box(g,5.0,.08,5.5,0,-.04,.8,shaded);box(g,5.0,.12,5.5,0,3.55,.8,paper);
    for(const side of [-1,1])box(g,.12,3.55,5.5,side*2.5,1.775,.8,paper);
    return g;}
  function archGeometry(w,h,depth){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h-w/2);s.absarc(0,h-w/2,w/2,Math.PI,0,true);s.lineTo(w/2,0);s.closePath();return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:32});}
  function cabin(){const key='cabinStudy',g=group(root);window(g,-2.20,2.15,-3.2,1.85,2.48);fir(g,-2.8,.20,-4.6,1.45);fir(g,-1.65,.2,-4.6,1.0);rain(g,key,-2.20,2.15,-3.30,1.55,2.18,20,true);
    const f=group(g,.20,0,-2.7);f.userData.paintPart="hearth";mesh(f,archGeometry(1.58,2.40,.36),0,.12,-.30,shaded);mesh(f,archGeometry(.96,1.36,.06),0,.17,.09,ink);box(f,1.82,.10,.68,0,.10,.1,shaded);box(f,1.69,.07,.53,0,.19,.10);
    for(let i=0;i<29;i++){const y=.27+i*.068,width=y<1.72?.75:Math.sqrt(Math.max(0,.79*.79-(y-1.73)**2));if(width<.05)continue;for(const side of [-1,1]){const inner=y<1.05?.50:y<1.53?Math.sqrt(Math.max(0,.48*.48-(y-1.05)**2)):.03;if(width>inner)segment(f,[side*inner,y,.071],[side*width,y,.071]);}}
    const rim=[];for(let i=0;i<27;i++){const a=i/26*Math.PI;rim.push([Math.cos(a)*.76,1.72+Math.sin(a)*.76,.072]);}line(f,rim,true);
    for(let i=0;i<4;i++){const log=cyl(f,.055,.055,.55,(i-1.5)*.08,.31,.22,shaded);log.rotation.z=.9+i*.3;}
    for(let i=0;i<3;i++){const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(-.18,.14,-.025,.32,.02,.51);sh.bezierCurveTo(.10,.31,.19,.12,0,0);const flame=mesh(f,new THREE.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:false}),-.13+i*.13,.37,.19,plain,false);paintRole(flame,'ochre');animations[key].push(t=>{flame.scale.y=.72+(i===1?.35:0)+Math.sin(t*2.2+i)*.20;flame.rotation.z=Math.sin(t*1.7+i)*.09;});}
    embers(g,key,f);upholstered(g,1.95,-.05,-.30);const t=bistroTable(g,-.82,.92,.60);coffee(t,0,.85,0,key,.85);shadow(g,.3,.015,-2.3,1.1,.36,95);return g;}
  function foldingChair(p,x,z,angle=0){const g=group(p,x,0,z);g.userData.paintPart="chair";g.rotation.y=angle;for(const xx of [-.28,.28]){rod(g,[xx,.02,.35],[xx,1.25,-.30],.014,shaded);rod(g,[xx,.02,-.32],[xx,.55,.28],.014,shaded);ball(g,.025,.025,.025,xx,.47,.02,ink);}
    for(let i=0;i<4;i++)box(g,.60,.024,.12,0,.52,-.18+i*.14,shaded,.008);for(let i=0;i<3;i++)box(g,.60,.12,.022,0,.88+i*.15,-.23-i*.036,shaded,.008);shadow(g,-.05,.011,.02,.40,.35,75);
    const geo=new THREE.PlaneGeometry(.39,.77,16,30),a=geo.attributes.position;for(let i=0;i<a.count;i++){const xx=a.getX(i),v=(a.getY(i)+.385)/.77;a.setXYZ(i,xx,1.22-v*.69,-.27+.08*Math.sin(v*Math.PI)+.018*Math.cos(xx*65));}const cloth=group(g);g.userData.cloth=cloth;const clothPaper=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});mesh(cloth,geo,.16,0,.06,clothPaper,false);
    for(let i=0;i<6;i++){const xx=-.01+i*.063;const pts=[];for(let j=0;j<=20;j++){const v=j/20;pts.push([xx,1.22-v*.69,-.204+.08*Math.sin(v*Math.PI)+.018*Math.cos((xx-.16)*65)]);}line(cloth,pts,i%3===0);}
    const hem=[];for(const [xx,start,end]of [[-.035,0,1],[.355,1,0]])for(let i=0;i<=24;i++){const v=start+(end-start)*i/24;hem.push([xx,1.22-v*.69,-.204+.08*Math.sin(v*Math.PI)+.018*Math.cos((xx-.16)*65)]);}line(cloth,hem,false,false,true);return g;}
  function movingWater(p,key,name,speed=.20){
    const geometry=new THREE.BufferGeometry(),vertices=new Float32Array(230*6),strokes=[];
    for(let i=0;i<230;i++)strokes.push({x:(rnd()-.5)*34,z:-30+rnd()*25,length:.10+rnd()*.40,phase:rnd()*6.28});
    geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
    const water=new THREE.LineSegments(geometry,lineInk);water.name=name;p.add(water);
    const update=t=>{for(let i=0;i<strokes.length;i++){const s=strokes[i],z=-30+((s.z+30+t*speed)%25),y=.30+Math.sin(z*.7-t*.65+s.phase)*.028;vertices.set([s.x,y,z,s.x+s.length,y+.004,z+.015],i*6);}geometry.attributes.position.needsUpdate=true;geometry.computeBoundingSphere();};
    update(0);animations[key].push(update);return water;
  }
  function gullFlight(p,key,x,y,z,scale=1){
    const bird=group(p,x,y,z);bird.scale.setScalar(scale);ball(bird,.025,.016,.06,0,0,0,ink);
    const wings=[];for(const side of [-1,1]){const wing=group(bird);line(wing,[[0,0,0],[side*.12,.035,0],[side*.25,-.015,-.02]],true);wings.push({wing,side});}
    const phase=rnd()*6.28;animations[key].push(t=>{bird.position.x=((x+18+t*.32)%36)-18;bird.position.y=y+Math.sin(t*.45+phase)*.08;for(const {wing,side}of wings)wing.rotation.z=side*Math.sin(t*2.3+phase)*.22;});return bird;
  }
  function seaside(){const key='seasideStudy',g=group(root);
    line(g,[[-20,1.1,-24],[-7,1.115,-24],[7,1.10,-24],[20,1.12,-24]],true);
    movingWater(g,key,'seaside-water',.18);
    const boat=group(g,-5.2,1.10,-24);rod(boat,[0,0,0],[0,.95,0],.008);const sh=new THREE.Shape();sh.moveTo(-.34,.10);sh.lineTo(-.025,.92);sh.lineTo(-.025,.10);sh.closePath();mesh(boat,new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:false}));line(boat,[[-.4,0,0],[0,-.08,0],[.35,0,0]],true);animations[key].push(t=>{boat.rotation.z=Math.sin(t*.85)*.14;boat.rotation.y=Math.sin(t*.38)*.18;boat.position.y=1.10+Math.sin(t*.85)*.04;boat.position.x=((-5.2+30+t*.10)%60)-30;});
    occasion(g,key,'sail-catches-wind',(u,e)=>{boat.rotation.z+=e*.16;boat.rotation.y+=e*.35;},{start:14,duration:7,period:39,sound:'wave',pan:-.3});
    box(g,10,.15,.16,0,.09,-2.50,shaded);for(let i=0;i<10;i++){const zz=-2.5+i*.48;rod(g,[2.35,.15,zz],[2.35,1.15,zz],.023,shaded);}box(g,.09,.055,4.65,2.35,1.17,-.26,shaded);box(g,.16,.15,4.7,2.35,.10,-.26,shaded);
    const t=bistroTable(g,.1,.15,.61);coffee(t,0,.85,-.05,key,.78);const chair=foldingChair(g,1.27,-.06,-.25);chair.userData.cloth.name="seaside-striped-cloth";flutterInk(chair.userData.cloth,key,{top:1.22,length:.69,amplitude:.13,speed:.9});
    for(let i=0;i<7;i++)line(g,[[-3.3+i*.72,.34,-5.4-i*.10],[-3.1+i*.72,.35,-5.4-i*.10],[-2.8+i*.72,.34,-5.4-i*.10]]);
    for(let i=0;i<3;i++)gullFlight(g,key,-3+i*2.5,1.9+i*.18,-13,.65);return g;}
  function openBook(p,x,y,z,w=.94,d=.62){const g=group(p,x,y,z);g.userData.paintDetail=true;g.rotation.y=-.06;
    for(const side of [-1,1]){const page=group(g);if(side>0)g.userData.turningPage=page;const geo=new THREE.PlaneGeometry(w/2,d,18,20);geo.rotateX(-Math.PI/2);const a=geo.attributes.position;
      for(let i=0;i<a.count;i++){const u=(a.getX(i)+w/4)/(w/2),xx=side*u*w/2,zz=a.getZ(i);a.setXYZ(i,xx,.025+Math.sin(u*Math.PI)*.045+u*.02,zz);}if(side<0){const idx=geo.index;for(let j=0;j<idx.count;j+=3){const b=idx.getX(j+1);idx.setX(j+1,idx.getX(j+2));idx.setX(j+2,b);}}geo.computeVertexNormals();if(side>0)mesh(g,geo.clone(),0,-.005,0,paper,false);const pageMat=penPaper();pageMat.side=THREE.DoubleSide;mesh(page,geo,0,.012,0,pageMat,false);
      for(let layer=0;layer<3;layer++)line(g,[[0,.018-layer*.010,-d/2],[side*w*.25,.055-layer*.010,-d/2],[side*w*.5,.03-layer*.010,-d/2],[side*w*.5,.03-layer*.010,d/2],[side*w*.25,.055-layer*.010,d/2],[0,.018-layer*.010,d/2]],layer===2);
      for(let row=0;row<8;row++){const zz=-d*.31+row*d*.075,pts=[];for(let k=1;k<7;k++){const u=.12+k*.105;pts.push([side*u*w*.5,.04+Math.sin(u*Math.PI)*.045+u*.02,zz+Math.sin(k)*.001]);}line(page,pts);}
      line(page,[[0,.039,-d/2],[side*w*.25,.094,-d/2],[side*w*.5,.059,-d/2],[side*w*.5,.059,d/2],[side*w*.25,.094,d/2],[0,.039,d/2]]);}
    line(g,[[0,.032,-d/2],[0,.034,0],[0,.032,d/2]],true);shadow(g,-.04,-.014,.03,w*.55,d*.44,70);return g;}
  function bookstore(){const key='bookstoreStudy',g=group(root);const shelf=group(g,-1.65,0,-2.6);shelf.userData.paintPart="shelf";shelf.rotation.y=.08;box(shelf,1.06,3.30,.12,0,1.65,-.20,dark);for(const x of [-.56,.56])box(shelf,.075,3.42,.42,x,1.71,0,shaded);
    for(let row=0;row<6;row++){const yy=.20+row*.61;box(shelf,1.20,.065,.48,0,yy,.02,shaded);if(row===5)continue;let xx=-.48;for(let i=0;i<10;i++){const bw=.065+rnd()*.045,bh=.38+rnd()*.14;const b=box(shelf,bw,bh,.28,xx+bw/2,yy+.045+bh/2,.045,i%6===row?dark:paper,.005);b.name="bookshop-spine";b.rotation.z=(rnd()-.5)*.13;line(b,[[-bw*.32,-bh*.37,.145],[-bw*.32,bh*.35,.145]]);for(const by of [-bh*.29,bh*.30])segment(b,[-bw*.43,by,.147],[bw*.43,by,.147]);xx+=bw+.008;if(xx>.44)break;}}
    window(g,1.70,2.30,-2.9,1.72,2.63,{cross:true});book(g,1.87,1.06,-2.57,.32,.24,-.12);cyl(g,.055,.075,.23,1.30,1.15,-2.63,paper);
    const outside=group(g,3.1,0,-3.7);outside.name='bookshop-outside-tree';
    const bough=new THREE.CatmullRomCurve3([[0,0,0],[-.10,1.2,.01],[-.32,1.9,0],[-.9,2.35,.02],[-1.95,2.65,0]].map(V));
    const bg=new THREE.TubeGeometry(bough,60,.034,8,false),bp=bg.attributes.position;
    for(let i=0;i<bp.count;i++){const u=Math.floor(i/9)/60,c=bough.getPointAt(u),k=1-u*.82;bp.setXYZ(i,c.x+(bp.getX(i)-c.x)*k,c.y+(bp.getY(i)-c.y)*k,c.z+(bp.getZ(i)-c.z)*k);}mesh(outside,bg);
    for(const points of [[[-.42,2.0,0],[-.9,2.72,0],[-1.1,3.12,0]],[[-.92,2.35,0],[-1.4,2.12,.02],[-1.92,2.18,.02]],[[-1.5,2.55,0],[-1.72,2.9,0],[-2.0,3.02,0]]])line(outside,points,true);
    const bird=group(outside,-1.36,2.59,.05);ball(bird,.075,.045,.043,0,0,0,shaded);const head=group(bird,.05,.04,0);ball(head,.035,.035,.03,0,0,0,shaded);line(head,[[.025,0,.01],[.06,-.01,.01]]);line(bird,[[-.05,0,0],[-.12,-.025,0]],true);for(const x of [-.025,.025])line(bird,[[x,-.025,0],[x,-.06,0]]);
    animations[key].push(t=>{outside.rotation.z=Math.sin(t*.5)*.009;head.rotation.y=Math.sin(t*.8)*.45;});
    occasion(g,key,'bird-hop',(u,e)=>{bird.position.x=-1.36+e*.10;bird.position.y=2.59+e*.025+Math.abs(Math.sin(Math.max(0,u)*Math.PI*4))*e*.09;},{start:13,duration:3,period:36,sound:'bird',pan:.5});
    const t=bistroTable(g,.13,.76,.82);const pages=openBook(t,.03,.88,.12);pages.name="bookshop-open-book";flutterInk(pages.userData.turningPage,key,{page:true,amplitude:.085,speed:.75});readingLamp(t,-.46,.86,-.29,.86).rotation.y=Math.PI;for(let i=0;i<3;i++)book(g,1.18,.07+i*.09,-1.65,.46,.32,(i-1)*.12);
    line(g,[[-2.4,.01,-2.8],[-.4,.01,-2.8],[2.6,.01,-2.8],[2.8,.01,-1.6]],true);shadow(g,1.95,.013,-2.25,.75,.45,85);wallHatch(g,2.64,1.8,-2.85,.09,2.1,75);return g;}
  // The next five places share the same modeled ink vocabulary as the six studies.
  function leaf(p,a,b,width=.10){
    const av=V(a),bv=V(b),len=av.distanceTo(bv),s=new THREE.Shape();
    s.moveTo(0,0);s.bezierCurveTo(-width,len*.24,-width,len*.70,0,len);s.bezierCurveTo(width,len*.68,width,len*.22,0,0);
    const m=mesh(p,new THREE.ExtrudeGeometry(s,{depth:.008,bevelEnabled:false,curveSegments:10}),...a,paper);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());
    line(m,[[0,.015,.012],[.005,len*.5,.016],[0,len-.02,.012]]);paintRole(m,"foliage");return m;
  }
  function potPlant(p,x,y,z,scale=1,fern=false,key=null){
    const g=group(p,x,y,z);paintRole(g,"terracotta");g.scale.setScalar(scale);cyl(g,.22,.15,.32,0,.16,0,shaded);cyl(g,.23,.23,.055,0,.32,0);cyl(g,.20,.20,.009,0,.35,0,ink);ellipse(g,.23,.23,0,.35,0);
    const foliage=group(g);
    for(let i=0;i<(fern?7:6);i++){const a=i*2.399,ex=Math.cos(a)*.36,ez=Math.sin(a)*.27,ey=.85+rnd()*.5;line(foliage,[[0,.35,0],[ex*.4,.68,ez*.4],[ex,ey,ez]],true);
      if(fern){for(let j=1;j<8;j++){const u=j/9,c=[ex*u,.35+(ey-.35)*u,ez*u];for(const sign of [-1,1])leaf(foliage,c,[c[0]+sign*(1-u)*.29,c[1]+.12,c[2]+.06],.04);}}
      else{leaf(foliage,[ex*.3,.55,ez*.3],[ex,ey,ez],.12);leaf(foliage,[ex*.2,.48,ez*.2],[-ex*.65,.85,ez+.1],.09);}
    }if(key){foliage.position.y=.35;for(const child of foliage.children)child.position.y-=.35;const phase=rnd()*6.28;animations[key].push(t=>{foliage.rotation.z=Math.sin(t*.75+phase)*.055;foliage.rotation.x=Math.sin(t*.6+phase)*.045;});}return g;
  }
  function greenhouse(){const key='greenhouseStudy',g=group(root);
    // Narrow steel ribs and a pitched roof, with no opaque wall behind the leaves.
    for(const xx of [-2.7,-1.35,0,1.35,2.7]){rod(g,[xx,.12,-3.5],[xx,2.7,-3.5],.018,shaded);rod(g,[xx,2.7,-3.5],[xx,3.75-Math.abs(xx)*1.05/2.7,-3.5],.018);}
    for(const yy of [.15,1.35,2.7])rod(g,[-2.7,yy,-3.5],[2.7,yy,-3.5],.018);
    for(const zz of [-3.5,-1.8,.1])for(const side of [-1,1]){rod(g,[side*2.7,0,zz],[side*2.7,2.7,zz],.018,shaded);rod(g,[side*2.7,2.7,zz],[0,3.75,zz],.016);}
    for(const side of [-1,1]){rod(g,[side*2.7,2.7,.1],[side*2.7,2.7,-3.5],.018);box(g,.50,.06,3.3,side*2.4,.71,-1.5,shaded);for(const zz of [-2.8,-1.3,-.2])potPlant(g,side*2.4,.75,zz,.75+ rnd()*.25,zz< -2,key);}
    for(const side of [-1,1])for(const z of [-2.85,-.15])for(const dx of [-.18,.18])rod(g,[side*2.4+dx,.70,z],[side*2.4+dx,.02,z],.035,shaded);
    rain(g,key,0,1.7,-3.7,5.0,2.6,65);potPlant(g,-1.55,0,-2.9,1.45,true,key);potPlant(g,1.7,0,-2.7,1.35,false,key);
    const t=bistroTable(g,-.15,.6,.92);coffee(t,-.22,.85,.20,key,.93);book(t,.30,.9,-.13,.42,.31,.12);
    const can=group(g,.90,.1,-1.80);cyl(can,.19,.19,.36,0,.18,0,shaded);rod(can,[.14,.1,0],[.5,.48,0],.045);const sp=cyl(can,.085,.045,.06,.52,.49,0);sp.rotation.z=-.7;line(can,[[-.18,.30,0],[-.37,.43,0],[-.40,.13,0],[-.18,.08,0]],true);
    droplets(g,key,-1.35,2.05,-2.7,'greenhouse-drips');
    const basket=group(g,-1.35,3.1,-2.7);potPlant(basket,0,-1.1,0,.70,true,key);for(const xx of [-.17,.17])line(basket,[[xx,-.9,0],[0,0,0]],true);animations[key].push(t=>{basket.rotation.z=Math.sin(t*.7)*.065;basket.rotation.x=Math.sin(t*.55)*.035;});
    for(let i=0;i<8;i++)line(g,[[-2.8,.01,-3.2+i*.5],[0,.01,-3.2+i*.5],[2.8,.01,-3.2+i*.5]]);return g;
  }
  function candle(p,x,y,z,key){const g=group(p,x,y,z);paintRole(g,"ochre");cyl(g,.085,.10,.17,0,.085,0,shaded);ellipse(g,.08,.08,0,.175,0);const flame=ball(g,.022,.058,.015,0,.235,0,ink);paintRole(flame,"ochre");animations[key].push(t=>{flame.scale.y=.86+Math.sin(t*3.1)*.09;flame.rotation.z=Math.sin(t*2.3)*.13;});return g;}
  function jazz(){const key='jazzStudy',g=group(root);
    box(g,5.9,.16,2.1,0,.08,-3.4,shaded);for(let i=0;i<19;i++)line(g,[[-2.85+i*.31,.17,-4.4],[-2.85+i*.31,.17,-2.35]]);
    // Small upright piano: lid, exposed keys, pedals, and a player seen in profile.
    const piano=group(g,-1.28,.17,-3.55);piano.userData.paintPart="piano";piano.rotation.y=.12;box(piano,1.82,1.28,.47,0,.65,0,shaded);box(piano,1.94,.07,.56,0,1.32,.01);box(piano,1.80,.11,.48,0,.76,.38);box(piano,1.67,.025,.37,0,.835,.40);
    for(let i=0;i<25;i++){const xx=-.79+i*.065;line(piano,[[xx,.852,.26],[xx,.852,.56]]);if(![2,6].includes(i%7))box(piano,.034,.035,.18,xx,.863,.31,ink,.003);}
    for(const xx of [-.8,.8])box(piano,.08,.75,.10,xx,.38,.48,shaded);for(const xx of [-.1,.1])rod(piano,[xx,.14,.25],[xx,.08,.52],.018,shaded);
    const player=person(g,-1.23,.19,-2.50,.98,true,true);player.rotation.y=Math.PI;player.userData.arms.visible=false;
    const upper=player.userData.upper;for(const side of [-1,1]){const arm=group(upper,side*.10,.28,0);rod(arm,[0,0,0],[side*.07,-.12,.25],.018);rod(arm,[side*.07,-.12,.25],[side*.02,-.13,.50],.015);ball(arm,.035,.018,.04,side*.02,-.13,.50);animations[key].push(t=>arm.rotation.x=Math.sin(t*3+side)*.025);}
    animations[key].push(t=>{upper.rotation.z=Math.sin(t*.9)*.025;player.userData.head.rotation.x=Math.sin(t*1.4)*.055;});box(g,.55,.08,.36,-1.23,.84,-2.5,shaded);for(const xx of [-1.45,-1.01])rod(g,[xx,.82,-2.5],[xx,.18,-2.5],.025);
    occasion(g,key,'pianist-glance',(u,e)=>{player.userData.head.rotation.y=e*.65;},{start:18,duration:5,period:42,sound:'jazz',pan:-.4});
    // A shaped double-bass body, strings and scroll, resting between songs.
    const bass=group(g,1.20,.34,-3.40);bass.userData.paintPart="bass";bass.rotation.z=-.10;const shape=new THREE.Shape();shape.moveTo(0,0);shape.bezierCurveTo(-.55,0,-.52,.52,-.24,.60);shape.bezierCurveTo(-.12,.68,-.43,.91,-.25,1.08);shape.bezierCurveTo(-.10,1.19,.10,1.19,.25,1.08);shape.bezierCurveTo(.43,.91,.12,.68,.24,.60);shape.bezierCurveTo(.52,.52,.55,0,0,0);
    mesh(bass,new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2,steps:1}),0,0,0,shaded);box(bass,.09,.85,.10,0,1.32,.10,ink);ball(bass,.08,.09,.055,0,1.79,.10,shaded);rod(bass,[0,0,.08],[0,-.18,.08],.012,ink);
    for(let i=0;i<4;i++)line(bass,[[-.027+i*.018,.16,.21],[-.027+i*.018,1.72,.16]]);for(const xx of [-.18,.18])line(bass,[[xx-.02,.34,.20],[xx+.02,.48,.21],[xx,.62,.20]],true);box(bass,.25,.03,.04,0,.36,.22,shaded);
    rod(g,[.5,.17,-2.65],[.5,1.67,-2.65],.012,ink);rod(g,[.5,1.67,-2.65],[.84,1.74,-2.65],.012,ink);ball(g,.07,.026,.026,.85,1.74,-2.65,ink);for(const dx of [-.18,.18])rod(g,[.5,.35,-2.65],[.5+dx,.17,-2.5],.012);
    // A few curtain folds frame an otherwise empty stage.
    for(const side of [-1,1])for(let i=0;i<9;i++){const xx=side*(2.6+i*.055);line(g,[[xx,3.0,-4.2],[xx+side*.04,1.7,-4.15],[xx-.04,.25,-4.2]],i%3===0);}line(g,[[-3,3,-4.2],[0,2.86,-4.25],[3,3,-4.2]],true);
    const t=bistroTable(g,.12,1.0,1.08);candle(t,.1,.85,-.06,key);cyl(t,.10,.075,.24,-.4,.98,.24);ellipse(t,.096,.096,-.4,1.105,.24);book(t,.49,.88,.19,.30,.21,-.12);bentChair(g,1.75,.40,-.18);return g;
  }
  function skyline(p,z,width=18){for(let i=0;i<11;i++){const x=-width/2+i*width/10,h=.75+rnd()*1.15,w=width/11*.83;box(p,w,h,.8,x,h/2,z+(i%3)*.5,plain,.005);line(p,[[x-w*.54,h,z+.42],[x,h+.26,z+.42],[x+w*.54,h,z+.42]],true);for(let j=0;j<3;j++){const wx=x-w*.3+j*w*.3;rect(p,wx,h*.55,z+.43,.12,.22,.005);}box(p,.16,.45,.20,x+.2,h+.2,z,shaded);}}
  function rooftop(){const key='rooftopStudy',g=group(root);skyline(g,-10,18);box(g,7.5,.75,.28,0,.38,-3.2,shaded);box(g,7.7,.07,.45,0,.80,-3.2);
    const drying=group(g);drying.name='rooftop-drying';
    for(const xx of [-2.65,2.65])rod(drying,[xx,0,-1.9],[xx,3.1,-1.9],.018,shaded);line(drying,[[-2.65,2.94,-1.9],[0,2.78,-1.9],[2.65,2.94,-1.9]],true);
    for(let i=0;i<3;i++){const clothX=-1.65+i*1.08,clothY=2.78+.16*(clothX/2.65)**2;const cloth=group(drying,clothX,clothY,-1.9);cloth.name="rooftop-laundry";const s=new THREE.Shape();if(i===1){s.moveTo(-.28,0);s.lineTo(.28,0);s.lineTo(.29,-.88);s.lineTo(-.27,-.88);}else{s.moveTo(-.16,0);s.lineTo(-.42,-.12);s.lineTo(-.34,-.35);s.lineTo(-.20,-.27);s.lineTo(-.22,-.80);s.lineTo(.23,-.80);s.lineTo(.21,-.27);s.lineTo(.35,-.35);s.lineTo(.43,-.12);s.lineTo(.16,0);s.quadraticCurveTo(0,-.15,-.16,0);}s.closePath();mesh(cloth,new THREE.ExtrudeGeometry(s,{depth:.013,bevelEnabled:false}));line(cloth,s.getPoints(18).map(v=>[v.x,v.y,.025]),true);for(const xx of [-.16,.16]){const peg=box(drying,.04,.11,.04,clothX+xx,2.78+.16*((clothX+xx)/2.65)**2,-1.88,shaded,.004);peg.name="rooftop-peg";}for(const xx of [-.10,.05,.15])line(cloth,[[xx,-.18,.025],[xx-.02,-.45,.035],[xx+.02,-.73,.025]]);flutterInk(cloth,key,{top:0,length:.8,amplitude:.16,speed:.75+i*.08});}
    const t=bistroTable(g,.05,.8,.88);const radio=group(t,-.12,.87,-.04);box(radio,.62,.35,.20,0,.175,0,shaded,.035);for(let i=0;i<12;i++)line(radio,[[-.26+i*.027,.08,.107],[-.26+i*.027,.27,.107]]);for(const yy of [.10,.25]){const dial=cyl(radio,.045,.045,.02,.22,yy,.12);dial.rotation.x=Math.PI/2;}rod(radio,[.17,.33,0],[.40,.86,0],.005,ink);book(t,.30,.9,.27,.35,.25,-.18);
    const chair=foldingChair(g,1.42,.05,-.30);chair.userData.cloth.name="seaside-striped-cloth";flutterInk(chair.userData.cloth,key,{top:1.22,length:.69,amplitude:.10});potPlant(g,-2.05,0,-.75,.9,false,key);for(let i=0;i<7;i++)line(g,[[-3,.01,-2.8+i*.55],[3,.01,-2.8+i*.55]]);
    const bird=group(g,-1.2,.92,-3.2);ball(bird,.10,.08,.13,0,0,0,shaded);ball(bird,.06,.06,.06,.08,.10,0);line(bird,[[.13,.1,0],[.18,.08,0]]);animations[key].push(t=>bird.rotation.y=Math.sin(t*.23)*.25);occasion(g,key,'rooftop-bird-hop',(u,e)=>{bird.position.x=-1.2+e*.26;bird.position.y=.92+Math.abs(Math.sin(Math.max(0,u)*Math.PI*3))*e*.13;},{start:11,duration:3,period:34,sound:'bird',pan:-.4});return g;}
  function ferry(){const key='ferryStudy',g=group(root);
    line(g,[[-25,1.0,-26],[0,1.03,-26],[25,1.0,-26]]);movingWater(g,key,'ferry-water',.8);
    for(let i=0;i<13;i++){const xx=-3.6+i*.6;rod(g,[xx,0,-2.3],[xx,1.25,-2.3],.02,shaded);}for(const yy of [.47,.88,1.28])rod(g,[-3.7,yy,-2.3],[3.7,yy,-2.3],.024,shaded);
    const hanger=group(g,1.45,1.28,-2.15);hanger.name='ferry-lifebuoy';const buoy=group(hanger,0,-.45,0);animations[key].push(t=>{hanger.rotation.z=Math.sin(t*.80)*.13;hanger.rotation.x=Math.sin(t*.65)*.09;});mesh(buoy,new THREE.TorusGeometry(.39,.10,12,64));for(let i=0;i<4;i++){const a=i*Math.PI/2;const band=mesh(buoy,new THREE.TorusGeometry(.39,.103,8,12,.26),0,0,.003,ink,false);band.rotation.z=a-.13;}const rope=[];for(let i=0;i<=64;i++){const a=i/64*6.283;rope.push([Math.cos(a)*.53,Math.sin(a)*.53,0]);}line(buoy,rope,true);
    // Lighthouse on a tiny headland, far beyond the deck.
    const land=group(g,-4.4,.75,-21);land.name='ferry-shore';animations[key].push(t=>land.position.x=((35.6-t*.12)%80+80)%80-40);line(land,[[-2.3,0,0],[-1.5,.18,0],[-.4,.30,0],[.9,.22,0],[2.2,0,0]],true);cyl(land,.17,.29,1.4,0,.88,0);cyl(land,.30,.30,.09,0,1.61,0,shaded);cyl(land,.19,.19,.30,0,1.8,0);mesh(land,new THREE.ConeGeometry(.30,.21,20),0,2.05,0,shaded);for(const xx of [-.13,.13])rod(land,[xx,1.66,.16],[xx,1.96,.16],.01,ink);rect(land,0,.57,.28,.13,.28,.02);
    const crossing=group(g,0,.43,-13);crossing.name='ferry-fishing-boat';box(crossing,1.1,.19,.36,0,0,0,shaded,.08);box(crossing,.34,.31,.29,-.13,.25,0);rod(crossing,[.1,.1,0],[.1,.85,0],.012);line(crossing,[[-.42,.1,0],[.1,.8,0],[.47,.1,0]]);
    occasion(g,key,'fishing-boat',(u)=>{crossing.visible=u>=0;crossing.position.x=-17+34*Math.max(0,u);crossing.position.y=.43+Math.sin(u*30)*.025;},{start:17,duration:22,period:74,sound:'horn',pan:-.4});
    const bench=group(g,-1.65,0,.05);bench.userData.paintPart="bench";bench.rotation.y=.10;for(let i=0;i<5;i++){box(bench,1.40,.055,.10,0,.50,-.25+i*.12,shaded);box(bench,1.40,.10,.055,0,.79+i*.13,-.31,shaded);}for(const xx of [-.55,.55]){rod(bench,[xx,.48,.20],[xx,.03,.25],.025);rod(bench,[xx,.03,-.30],[xx,1.32,-.30],.025);}book(bench,.12,.59,.03,.42,.29,.05);
    const bollard=group(g,1.9,0,.8);cyl(bollard,.13,.18,.34,0,.17,0,shaded);rod(bollard,[-.25,.30,0],[.25,.30,0],.055,shaded);for(let i=0;i<5;i++)ellipse(g,.38-i*.04,.30-i*.03,1.65,.02+i*.008,1.15,true);
    for(let i=0;i<11;i++)line(g,[[-4,.003,-2+i*.42],[4,.003,-2+i*.42]]);for(let i=0;i<3;i++)gullFlight(g,key,-2+i*2.3,2.3+i*.20,-9,.8);return g;}
  function kitchen(){const key='kitchenStudy',g=group(root);
    // Midnight is a small patch of black beyond an otherwise white room.
    const nightWindow=group(g);nightWindow.name='kitchen-window';
    box(nightWindow,1.72,1.55,.05,.25,2.23,-3.0,ink);rect(nightWindow,.25,2.23,-2.95,1.82,1.66,.02,true);rod(nightWindow,[.25,1.43,-2.90],[.25,3.04,-2.90],.022);rod(nightWindow,[-.63,2.23,-2.9],[1.13,2.23,-2.9],.022);
    const moon=mesh(nightWindow,new THREE.CircleGeometry(.15,40),.69,2.68,-2.91,plain,false);mesh(nightWindow,new THREE.CircleGeometry(.14,40),.75,2.72,-2.89,ink,false);for(const [x,y]of [[-.39,2.77],[.12,2.53],[.84,1.98],[-.3,1.81]]){line(nightWindow,[[x-.025,y,-2.89],[x+.025,y,-2.89]],false,true);line(nightWindow,[[x,y-.025,-2.89],[x,y+.025,-2.89]],false,true);}
    box(g,4.2,.08,.85,.15,.91,-2.58,shaded);box(g,4.10,.84,.73,.15,.44,-2.61);for(const xx of [-1.4,-.4,.6,1.6]){rect(g,xx,.46,-2.235,.86,.70,.015);rod(g,[xx-.1,.70,-2.20],[xx+.1,.70,-2.20],.012,ink);}
    box(g,.91,.015,.54,.15,.963,-2.57,ink,.07);box(g,.82,.018,.46,.15,.972,-2.57,paper,.06);const tap=new THREE.CatmullRomCurve3([[.42,.96,-2.82],[.42,1.28,-2.82],[.22,1.36,-2.82],[.16,1.25,-2.69]].map(V));mesh(g,new THREE.TubeGeometry(tap,30,.022,9,false));
    droplets(g,key,.16,1.22,-2.69,'kitchen-drip');
    const fridge=group(g,-2.50,0,-2.65);box(fridge,.82,2.16,.72,0,1.08,0,paper,.07);line(fridge,[[-.38,1.54,.37],[.38,1.54,.37]],true);for(const yy of [1.25,1.80])rod(fridge,[.27,yy-.1,.42],[.27,yy+.1,.42],.018,shaded);rect(fridge,-.07,1.18,.37,.24,.30,.003);line(fridge,[[-.15,1.20,.38],[.03,1.20,.38],[-.1,1.14,.38],[.02,1.14,.38]]);
    const clock=group(g,1.95,2.4,-2.9);const face=cyl(clock,.27,.27,.035,0,0,0);face.rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i/12*6.283;line(clock,[[Math.sin(a)*.21,Math.cos(a)*.21,.025],[Math.sin(a)*.23,Math.cos(a)*.23,.025]]);}line(clock,[[0,.15,.03],[0,0,.03],[.13,-.03,.03]],true);box(clock,.42,.42,.07,0,-.40,-.04,shaded,.03);const pendulum=group(clock,0,-.18,.025);rod(pendulum,[0,0,0],[0,-.35,0],.009,ink);ball(pendulum,.07,.07,.018,0,-.35,.015);animations[key].push(t=>pendulum.rotation.z=Math.sin(t*2.1)*.24);
    const t=bistroTable(g,.10,.85,1.20);coffee(t,-.35,.85,.24,key,1.0);const kettle=group(t,.43,.86,-.20);ball(kettle,.23,.22,.22,0,.22,0,shaded);cyl(kettle,.14,.16,.025,0,.42,0);ball(kettle,.04,.03,.04,0,.46,0,ink);rod(kettle,[-.18,.20,0],[-.40,.40,0],.045);line(kettle,[[.16,.10,0],[.39,.15,0],[.40,.36,0],[.17,.40,0]],true);
    saucer(t,.33,.85,.36,.27);box(t,.28,.035,.24,.33,.92,.36,shaded,.045);for(let i=0;i<18;i++){const xx=.22+rnd()*.22,zz=.28+rnd()*.17;line(t,[[xx,.94,zz],[xx+.012,.94,zz+.02]]);}bentChair(g,1.65,-.28,-.18,true);
    line(g,[[-3.2,.01,-2.1],[3.2,.01,-2.1]],true);return g;}

  // Shared drawing kit: the five newest scenes may also use the weather,
  // hatching and foliage helpers that the first scenes were built with.
  const helpers={root,animations,group,mesh,box,ball,cyl,line,rod,ellipse,rect,shadow,window,coffee,book,tree,person,potPlant,flutterInk,occasion,ink,plain,paper,shaded,dark,rain,hatch,wallHatch,leaf,candle,rnd,bistroTable,bentChair};
  const added=createNewScenes(helpers);
  const world=createWorldScenes(helpers);
  const more=createMoreScenes(helpers);
  const berlin=createBerlinScene(helpers);
  const factories={home,paris,train,cabin,seaside,bookstore,greenhouse,jazz,rooftop,ferry,kitchen,...added,...world,berlin:berlin.ink,...more};
  const views={home:{eye:[0,1.45,3.15],pitch:-.10,fov:47},paris:{eye:[0,1.45,3.15],pitch:-.08,fov:47},train:{eye:[0,1.45,2.8],pitch:-.10,fov:49},cabin:{eye:[0,1.45,3.15],pitch:-.09,fov:48},seaside:{eye:[0,1.45,3.15],pitch:-.04,fov:49},bookstore:{eye:[0,1.45,3.0],pitch:-.08,fov:48}};
  for(const key of ['greenhouse','jazz','rooftop','ferry','kitchen'])views[key]={eye:[0,1.45,3.15],pitch:-.08,fov:49};
  Object.assign(views,{laundromat:{eye:[0,1.35,3.1],pitch:-.08,fov:49},cinema:{eye:[0,1.30,3.0],pitch:.02,fov:52},picnic:{eye:[0,.82,2.65],pitch:-.12,fov:52},pottery:{eye:[0,1.37,2.8],pitch:-.14,fov:49},porch:{eye:[0,1.28,2.7],pitch:-.10,fov:52}});
  Object.assign(views,{kyoto:{eye:[0,1.10,3.0],pitch:-.11,fov:48},marrakech:{eye:[0,1.28,3.1],pitch:-.08,fov:49},oaxaca:{eye:[0,1.26,3.15],pitch:-.09,fov:50},hanoi:{eye:[0,1.34,2.6],pitch:-.23,fov:54},kenya:{eye:[0,1.36,3.1],pitch:-.03,fov:50},reykjavik:{eye:[0,1.15,2.05],pitch:-.16,fov:50},mumbai:{eye:[0,1.20,3.15],pitch:-.11,fov:51},buenosaires:{eye:[0,1.32,3.2],pitch:-.14,fov:52},lisbon:{eye:[0,1.30,3.15],pitch:-.10,fov:49},havana:{eye:[0,1.22,3.0],pitch:-.12,fov:50},berlin:{eye:[0,1.30,3.1],pitch:-.07,fov:52}});
  Object.assign(views,{car:{eye:[0,1.24,2.25],pitch:-.08,fov:52},lookout:{eye:[0,1.38,2.65],pitch:-.05,fov:53},aquarium:{eye:[0,1.24,3.05],pitch:.01,fov:51},darkroom:{eye:[0,1.36,2.75],pitch:-.11,fov:49},observatory:{eye:[0,1.34,2.95],pitch:.04,fov:52},bakery:{eye:[0,1.30,2.85],pitch:-.09,fov:50},hammam:{eye:[0,1.25,2.85],pitch:.03,fov:53},airport:{eye:[0,1.28,2.95],pitch:-.05,fov:52},gallery:{eye:[0,1.30,3.10],pitch:-.03,fov:50},lake:{eye:[0,1.04,2.35],pitch:-.09,fov:52}});
  const result={};for(const [key,make] of Object.entries(factories)){animations[key+'Study']=[];result[key]={make:()=>{seed=418+Object.keys(factories).indexOf(key)*7919;return applyPainting(make(),key,{paper,shaded,dark,plain,ink});},...views[key],...paintingViews[key],reference:['home','paris','train','cabin','seaside','bookstore'].includes(key)?'references/midjourney/'+key+'.png':null,animation:key+'Study'};}
  // Berlin can also be drawn in neon on black: same model, same seed, its own clock list.
  animations.berlinNeonStudy=[];
  result.berlin.styles={ink:{label:'Paint'},neon:{label:'Neon',make:()=>{seed=418+Object.keys(factories).indexOf('berlin')*7919;return berlin.neon();},animation:'berlinNeonStudy',background:nightBackground}};
  return result;
}
