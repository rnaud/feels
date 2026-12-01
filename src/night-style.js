import * as THREE from 'three';

// A second way of drawing the same geometry: black paper, light instead of
// shadow. Silhouettes and ink lines become neon that runs from magenta on the
// left to cyan on the right; surfaces only show hatching where one of the two
// coloured lights reaches them. Everything breathes softly with the beat —
// there is deliberately no hard strobe.
export const nightBackground=0x040408;
const MAGENTA='vec3(1.,.16,.58)',CYAN='vec3(.12,.85,1.)';

export function createNightStyle(){
 const uniforms={beat:{value:.6},time:{value:0}};
 const gradient=(shader,gain)=>{
  shader.uniforms.nightBeat=uniforms.beat;shader.uniforms.nightTime=uniforms.time;
  shader.vertexShader='varying vec3 nightW;\n'+shader.vertexShader.replace('#include <project_vertex>','nightW=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  shader.fragmentShader='varying vec3 nightW; uniform float nightBeat; uniform float nightTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float nightK=smoothstep(-3.4,3.4,nightW.x+sin(nightTime*.21+nightW.y*.7)*1.3);
      vec3 neon=mix(${MAGENTA},${CYAN},nightK);
      neon=mix(neon,vec3(.80,.62,1.),.45*(1.-abs(nightK*2.-1.)));
      diffuseColor.rgb=neon*${gain.toFixed(2)}*(.66+.34*nightBeat);`);
 };
 function glow(material,gain,name){
  material.onBeforeCompile=shader=>gradient(shader,gain);
  material.customProgramCacheKey=()=>'feels-night-'+name;
  return material;
 }
 const line=glow(new THREE.LineBasicMaterial({color:0xffffff}),.78,'line');
 const solid=glow(new THREE.MeshBasicMaterial({color:0xffffff}),.95,'solid');
 const black=new THREE.MeshBasicMaterial({color:nightBackground});
 const lineBlack=new THREE.LineBasicMaterial({color:nightBackground});
 function surface(density){
  const material=new THREE.MeshBasicMaterial({color:0x000000});
  material.onBeforeCompile=shader=>{
   shader.uniforms.nightBeat=uniforms.beat;shader.uniforms.nightDensity={value:density};
   shader.vertexShader='varying vec3 penP; varying vec3 penN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      penP=position;
      penN=inverseTransformDirection(normalize(normalMatrix*normal),viewMatrix);`);
   shader.fragmentShader='varying vec3 penP; varying vec3 penN; uniform float nightBeat; uniform float nightDensity;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=normalize(penN); vec3 an=abs(n);
      vec2 p=an.y>an.x&&an.y>an.z?penP.xz:(an.x>an.z?penP.zy:penP.xy);
      float wobble=sin(p.y*113.+p.x*49.)*.055+sin(p.x*207.)*.025;
      float a=(p.x+p.y*.38)*65.+wobble;
      float b=(p.x-p.y*.77)*59.+wobble;
      float stroke=1.-smoothstep(.047,.047+max(fwidth(a)*.48,.03),abs(fract(a)-.5));
      float cross=1.-smoothstep(.040,.040+max(fwidth(b)*.48,.03),abs(fract(b)-.5));
      float reach=1.-nightDensity*.4;
      float uneven=sin(p.x*5.7+p.y*3.1)*.06;
      float fromLeft=stroke*smoothstep(.30,.55,dot(n,normalize(vec3(-1.,.25,.45)))*reach+uneven);
      float fromRight=cross*smoothstep(.30,.55,dot(n,normalize(vec3(1.,.25,.45)))*reach-uneven);
      float fade=1.-smoothstep(.75,1.6,fwidth(a));
      vec3 lit=${MAGENTA}*fromLeft+${CYAN}*fromRight;
      diffuseColor.rgb=vec3(.010,.010,.020)+lit*fade*(.40+.60*nightBeat)*.72;`);
  };
  material.customProgramCacheKey=()=>`feels-night-surface-${density}`;
  return material;
 }
 // Re-ink a world built with the ordinary pen kit.
 function apply(world,{paper,shaded,dark,plain,ink}){
  const swap=new Map([[paper,surface(0)],[shaded,surface(.34)],[dark,surface(.68)],[plain,black],[ink,solid]]);
  const nightWash=new THREE.MeshBasicMaterial({color:nightBackground,transparent:true,opacity:0,depthWrite:false});
  let outline=null;
  world.traverse(object=>{
   const material=object.material;if(!material)return;
   if(swap.has(material))object.material=swap.get(material);
   else if(material.userData?.isWash){object.material=nightWash;object.visible=false;}
   else if(material.isLineBasicMaterial)object.material=material.color.r>.5?lineBlack:line;
   else if(material.side===THREE.BackSide){
    if(!outline){
     // Keep the pen kit's screen-space silhouette and only change its colour.
     outline=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide});
     outline.onBeforeCompile=shader=>{material.onBeforeCompile(shader);gradient(shader,.9);};
     outline.customProgramCacheKey=()=>'feels-night-outline';
    }
    object.material=outline;
   }
  });
 }
 const light=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 return {uniforms,apply,light};
}
