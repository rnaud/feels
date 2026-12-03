import * as THREE from 'three';
import { tensorShader, refreshShader, poolShader, expandShader, strokesShader, paintingShader, lightShader } from './painting-shaders.js';

// Faithful pass order and Oil painting preset from Maxime Heckel's painting9.
// Compute buffers are represented by WebGL2 float render targets. Stroke records
// occupy five vertical texture bands, preserving the original five-vec4 layout.
// https://r3f.maximeheckel.com/painting9
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const oilRules=[
 [[.58,.12,.3,1],[.02,1,.08,1],[1.35,1.4,1,.65],[.2,.92,.25,26],[.3,.2,2.2,.8],[.4,0,0,.2],[0,1,0,1],[.01,0,1,0]],
 [[.16,.065,.35,1],[.025,1,.05,1],[1.35,1.05,.95,.85],[.1,1,.18,42],[.4,.18,.85,.9],[.85,0,0,0],[0,1,0,1],[.01,0,.35,0]],
 [[.075,.035,.5,1],[.08,1,.025,1],[1.2,.85,1,.75],[.15,1,.12,36],[.5,.2,.7,.8],[1,0,0,0],[0,1,0,1],[.01,0,.45,0]],
 [[.15,.09,0,.48],[.4,1,.08,1],[1,.85,1,.85],[.1,1,.05,38],[.3,.2,.8,.85],[.9,0,0,0],[0,1,0,1],[.01,0,.65,0]],
].flat().map(v=>new THREE.Vector4(...v));

export function createPaintingPipeline(renderer,{frameEnabled=false,maxResolution=1400,stableBrushes=false,fastSettle=false,painterly=false,resetOnViewChange=false}={}){
 const resolution=new THREE.Vector2(1,1),tileSize=new THREE.Vector2(1,1),strokeGrid=new THREE.Vector2(1,1);
 const target=(extra={})=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,stencilBuffer:false,...extra});
 const beauty=target({depthBuffer:true,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});
 const tensor=target(),states=[target(),target()],tiles=target(),expanded=target(),strokes=target({type:THREE.FloatType}),paintings=[target(),target()];
 const camera=new THREE.Camera(),geometry=new THREE.PlaneGeometry(2,2),passes=[];
 const uniform=value=>({value});
 const pass=(fragmentShader,uniforms)=>{
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false});
  const scene=new THREE.Scene();scene.add(new THREE.Mesh(geometry,material));passes.push(material);return {scene,uniforms};
 };
 let frame=0,brushFrame=0,read=0,lastUpdate=-Infinity,disposed=false,remaining=48,lastMoving=false;
 const paintedView=new THREE.Matrix4(),paintedProjection=new THREE.Matrix4();
 const reset=()=>{frame=0;brushFrame=0;remaining=48;lastUpdate=-Infinity;};
 // Local copies of the same paper and Mixbox lookup textures used by the demo.
 // Neutral placeholders exist only until the two local assets have loaded.
 const placeholder=new THREE.DataTexture(new Uint8Array([244,242,235,255]),1,1);placeholder.needsUpdate=true;
 let paper=placeholder,lut=placeholder;
 const tensorPass=pass(tensorShader,{source:uniform(beauty.texture),depthMap:uniform(beauty.depthTexture),resolution:uniform(resolution),cameraPlanes:uniform(new THREE.Vector2(.1,200))});
 const refreshPass=pass(refreshShader,{source:uniform(beauty.texture),history:uniform(states[0].texture),hasHistory:uniform(false)});
 const poolPass=pass(poolShader,{state:uniform(states[1].texture),resolution:uniform(resolution)});
 const expandPass=pass(expandShader,{tiles:uniform(tiles.texture),tileSize:uniform(tileSize),radius:uniform(1)});
 const strokePass=pass(strokesShader,{source:uniform(beauty.texture),tensor:uniform(tensor.texture),refreshTiles:uniform(expanded.texture),resolution:uniform(resolution),strokeGrid:uniform(strokeGrid),rules:uniform(oilRules),padding:uniform(3),time:uniform(0),hasHistory:uniform(false)});
 const paintPass=pass(paintingShader,{source:uniform(beauty.texture),strokes:uniform(strokes.texture),refreshTiles:uniform(expanded.texture),history:uniform(paintings[0].texture),paper:uniform(paper),lut:uniform(lut),resolution:uniform(resolution),strokeGrid:uniform(strokeGrid),hasHistory:uniform(false),padding:uniform(3)});
 const lightPass=pass(lightShader,{painting:uniform(paintings[0].texture),paper:uniform(paper),resolution:uniform(resolution)});
 if(typeof window!=='undefined'){
  const loader=new THREE.TextureLoader(),base=import.meta.env?.BASE_URL??'/';
  loader.load(base+'painting/paper.png',texture=>{
   if(disposed){texture.dispose();return;}
   paper=texture;paper.colorSpace=THREE.NoColorSpace;paper.wrapS=paper.wrapT=THREE.RepeatWrapping;
   paper.minFilter=paper.magFilter=THREE.LinearFilter;paper.generateMipmaps=false;paper.needsUpdate=true;
   paintPass.uniforms.paper.value=lightPass.uniforms.paper.value=paper;reset();
  });
  loader.load(base+'painting/mixbox-lut.png',texture=>{
   if(disposed){texture.dispose();return;}
   lut=texture;lut.colorSpace=THREE.NoColorSpace;lut.minFilter=lut.magFilter=THREE.LinearFilter;lut.generateMipmaps=false;lut.needsUpdate=true;
   paintPass.uniforms.lut.value=lut;reset();
  });
 }
 const frameHalfSize=new THREE.Vector2(.5,.5);
 for(const p of [strokePass,paintPass,lightPass]){p.uniforms.frameEnabled=uniform(frameEnabled);p.uniforms.painterly=uniform(painterly);p.uniforms.frameHalfSize=uniform(frameHalfSize);}
 const draw=(p,rt)=>{renderer.setRenderTarget(rt);renderer.render(p.scene,camera);};
 return {
  reset,
  get ready(){return typeof window==='undefined'||(paper!==placeholder&&lut!==placeholder);},
  get settled(){return fastSettle?remaining===0:(stableBrushes?brushFrame:frame)>=48;},
  setSize(width,height){
   // Reference runs at DPR 1. Bound large desktop buffers without changing
   // brush size: stroke dimensions are relative to the canvas, not pixels.
   const scale=Math.min(1,maxResolution/Math.max(width,height));
   const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
   if(resolution.x===w&&resolution.y===h&&frame>0)return;
   const margin=Math.min(81,(Math.min(width,height)-1)/2),fit=Math.min((width-2*margin)/4.7,(height-2*margin)/2.2);
   frameHalfSize.set(4.7*fit/(2*width),2.2*fit/(2*height));
   resolution.set(w,h);tileSize.set(Math.ceil(w/16),Math.ceil(h/16));
   for(const rt of [beauty,tensor,...states,...paintings])rt.setSize(w,h);
   for(const rt of [tiles,expanded])rt.setSize(tileSize.x,tileSize.y);
   // Bounds include all regional brushes and the base oil preset.
   const aspect=w/h,maxSize=1.35,maxLength=1.4,minThinness=.95,variation=.6;
   const hx=(.018*aspect+.01)*maxLength/(2*aspect)*maxSize*(1+1.4*variation);
   const hy=.02/(2.8*minThinness)*maxSize*(1+.7*variation);
   const footprint=Math.hypot(hx,hy)*1.6*(painterly?1.25:1);
   const padding=Math.ceil(footprint*22)+2;
   strokeGrid.set(Math.ceil(aspect*22)+2*padding,22+2*padding);
   strokes.setSize(strokeGrid.x,strokeGrid.y*5);
   strokePass.uniforms.padding.value=paintPass.uniforms.padding.value=padding;
   expandPass.uniforms.radius.value=Math.ceil(footprint*h/16)+1;
   reset();
  },
  render(scene,viewCamera,now=performance.now(),{moving=true}={}){
   const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear;
   try{
    renderer.autoClear=true;
    viewCamera.updateMatrixWorld();
    const changed=viewCamera.matrixWorld.elements.some((v,i)=>Math.abs(v-paintedView.elements[i])>1e-5)||!viewCamera.projectionMatrix.equals(paintedProjection);
    // Screen-space pigment cannot remain attached to a different camera view.
    // Production starts from the current colored source while looking around.
    if(changed&&resetOnViewChange)reset();
    if(fastSettle&&(changed||(lastMoving&&!moving)))remaining=48;
    lastMoving=moving;
    const building=fastSettle&&remaining>0;
    const due=frame===0||building||((!fastSettle||moving)&&now-lastUpdate>=1000/30);
    if(due){
     const sourceChanged=frame===0||changed||moving;
     lastUpdate=now;
     if(changed){
      if(stableBrushes)brushFrame=0;
      paintedView.copy(viewCamera.matrixWorld);paintedProjection.copy(viewCamera.projectionMatrix);
     }
     // All 48 ordered pigment layers are preserved. A static source and its
     // tensor are rendered once, then reused for four layers per display frame.
     if(!fastSettle||sourceChanged){
      renderer.setRenderTarget(beauty);renderer.render(scene,viewCamera);
      tensorPass.uniforms.cameraPlanes.value.set(viewCamera.near??.1,viewCamera.far??200);draw(tensorPass,tensor);
     }
     const count=building?Math.min(4,remaining):1;
     for(let i=0;i<count;i++){
      const next=1-read,hasHistory=frame>0;
      refreshPass.uniforms.history.value=states[read].texture;refreshPass.uniforms.hasHistory.value=hasHistory;draw(refreshPass,states[next]);
      poolPass.uniforms.state.value=states[next].texture;draw(poolPass,tiles);draw(expandPass,expanded);
      strokePass.uniforms.time.value=(stableBrushes?Math.min(brushFrame,47):frame)/60;strokePass.uniforms.hasHistory.value=hasHistory;draw(strokePass,strokes);
      paintPass.uniforms.history.value=paintings[read].texture;paintPass.uniforms.hasHistory.value=hasHistory;draw(paintPass,paintings[next]);
      lightPass.uniforms.painting.value=paintings[next].texture;read=next;frame++;brushFrame++;
      if(fastSettle)remaining=Math.max(0,remaining-1);
     }
    }
    draw(lightPass,previous);
   }finally{renderer.setRenderTarget(previous);renderer.autoClear=autoClear;}
  },
  dispose(){
   disposed=true;
   for(const rt of [beauty,tensor,...states,tiles,expanded,strokes,...paintings])rt.dispose();
   beauty.depthTexture.dispose();for(const material of passes)material.dispose();geometry.dispose();
   for(const texture of new Set([paper,lut,placeholder]))texture.dispose();
  },
 };
}
