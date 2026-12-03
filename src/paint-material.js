import * as THREE from 'three';

// Matte pigment with real cast shadows. The brush pass describes the paint;
// the lights describe the subject, so large masses remain clear at a distance.
export function paintMaterial(color, shadow = 0x253c69, highlight = 0xffe6a0, pattern = 0) {
  const material = new THREE.MeshLambertMaterial({ color });
  material.userData.painted = true;
  material.onBeforeCompile = shader => {
    shader.uniforms.paintSecondary = { value: new THREE.Color(highlight) };
    shader.uniforms.paintPattern = { value: pattern };
    shader.vertexShader = 'varying vec3 paintPosition; varying vec3 paintWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      paintPosition = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
      paintWorld = (modelMatrix * vec4(position,1.)).xyz;`);
    shader.fragmentShader = `
      varying vec3 paintPosition; varying vec3 paintWorld;
      uniform vec3 paintSecondary; uniform float paintPattern;
      float pigmentHash(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float pigmentNoise(vec3 p) {
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(pigmentHash(i),pigmentHash(i+vec3(1,0,0)),f.x),mix(pigmentHash(i+vec3(0,1,0)),pigmentHash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(pigmentHash(i+vec3(0,0,1)),pigmentHash(i+vec3(1,0,1)),f.x),mix(pigmentHash(i+vec3(0,1,1)),pigmentHash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pigmentPatch = pigmentNoise(paintPosition * 3.1);
      diffuseColor.rgb *= .90 + pigmentPatch*.20;
      float patternMask=0.;
      if(paintPattern>.5 && paintPattern<1.5){
        vec2 cell=floor(paintWorld.xz*1.25);
        patternMask=mod(cell.x+cell.y,2.)*.42;
      }else if(paintPattern>1.5 && paintPattern<2.5){
        patternMask=step(.5,fract(paintPosition.x*5.))*.80;
      }else if(paintPattern>2.5 && paintPattern<3.5){
        vec2 tile=abs(fract(paintWorld.xy*2.2)-.5);
        patternMask=step(tile.x+tile.y,.30)*.82;
      }else if(paintPattern>3.5){
        float streak=sin(paintWorld.x*1.4+sin(paintWorld.z*2.)*.5);
        patternMask=smoothstep(.55,.9,streak)*.25;
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,paintSecondary,patternMask);`);
  };
  material.customProgramCacheKey = () => 'feels-pigment-v2';
  return material;
}
