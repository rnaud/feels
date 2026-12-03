import * as THREE from 'three';

// Broad painted light/shadow families. Cast shadows still locate the objects,
// but their values and temperatures are authored rather than photographically shaded.
export function paintMaterial(color, shadow = 0x253c69, highlight = 0xffe6a0, pattern = 0) {
  const material = new THREE.MeshLambertMaterial({ color });
  material.userData.painted = true;
  material.onBeforeCompile = shader => {
    shader.uniforms.paintShadow = { value: new THREE.Color(shadow) };
    shader.uniforms.paintLight = { value: new THREE.Color(highlight) };
    shader.uniforms.paintSecondary = { value: new THREE.Color(highlight) };
    shader.uniforms.paintPattern = { value: pattern };
    shader.vertexShader = 'varying vec3 paintPosition; varying vec3 paintWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      paintPosition = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
      paintWorld = (modelMatrix * vec4(position,1.)).xyz;`);
    shader.fragmentShader = `
      varying vec3 paintPosition; varying vec3 paintWorld;
      uniform vec3 paintSecondary, paintShadow, paintLight; uniform float paintPattern;
      float pigmentHash(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float pigmentNoise(vec3 p) {
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(pigmentHash(i),pigmentHash(i+vec3(1,0,0)),f.x),mix(pigmentHash(i+vec3(0,1,0)),pigmentHash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(pigmentHash(i+vec3(0,0,1)),pigmentHash(i+vec3(1,0,1)),f.x),mix(pigmentHash(i+vec3(0,1,1)),pigmentHash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float pigmentPatch = pigmentNoise(paintPosition * vec3(1.8,2.5,1.8));
      float brokenColor = smoothstep(.33,.67,pigmentPatch);
      diffuseColor.rgb = mix(diffuseColor.rgb*.96, diffuseColor.rgb*1.025, brokenColor);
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
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Quantize illumination into connected cool shadow and warm light masses.
      // Feather their boundary with object-anchored pigment, not screen noise.
      float sourceValue=max(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),.015);
      float illumination=dot(reflectedLight.directDiffuse,vec3(.2126,.7152,.0722))/sourceValue;
      float lit=smoothstep(.16,.48,illumination+(pigmentPatch-.5)*.16);
      vec3 shade=mix(diffuseColor.rgb*.62,paintShadow*.85,.26);
      vec3 light=mix(diffuseColor.rgb,paintLight,.075);
      outgoingLight=mix(shade,light,lit)+totalEmissiveRadiance;
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'feels-pigment-v3';
  return material;
}
