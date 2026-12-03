import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createReferenceScenes } from '../src/reference-scenes.js';
import { sceneDefinitions } from '../src/scene-catalog.js';
import { paintingPalettes, applyPainting, paintRole } from '../src/painting-style.js';
import { createPaintingPipeline } from '../src/painting-pipeline.js';

globalThis.document = {createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};

test('all 37 places have a complete palette and render opaque surfaces as paint',()=>{
  assert.deepEqual(Object.keys(paintingPalettes).sort(),Object.keys(sceneDefinitions).sort());
  const definitions=createReferenceScenes({root:new THREE.Group(),animations:{}});
  for(const [key,definition] of Object.entries(definitions)){
    const world=definition.make();let count=0;
    assert.equal(world.userData.painting.background,paintingPalettes[key].sky);
    world.traverseVisible(object=>{
      const material=object.material;
      if(!object.isMesh || material.map || material.transparent || material.userData.paintBackground)return;
      assert.notEqual(material.side,THREE.BackSide,`${key}: visible ink outline`);
      assert(material.userData.painted,`${key}: unpainted surface`);count++;
    });
    assert(count>10,`${key}: missing scene surfaces`);
  }
});

test('painting keeps double-sided cloth, role overrides, and animated visibility',()=>{
  const world=new THREE.Group(),wood=paintRole(new THREE.Group(),'wood');world.add(wood);
  const paper=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const cloth=new THREE.Mesh(new THREE.PlaneGeometry(),paper);wood.add(cloth);
  const cup=paintRole(new THREE.Mesh(new THREE.SphereGeometry(),paper),'porcelain');wood.add(cup);
  cup.visible=false;
  applyPainting(world,'home',{paper});
  assert.equal(cloth.material.side,THREE.DoubleSide);
  assert.equal(cup.visible,false);
  assert.notEqual(cup.material.color.getHex(),cloth.material.color.getHex());
  cup.visible=true;assert(cup.material.userData.painted);
});

test('paint passes bound render size and restore renderer state after a failure',()=>{
  const initialTarget={name:'host target'},calls=[];
  const renderer={autoClear:false,current:initialTarget,
    getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
    render(){calls.push(this.current);},
  };
  const pipeline=createPaintingPipeline(renderer);
  pipeline.setSize(3840,2160,3);
  pipeline.render(new THREE.Scene(),new THREE.Camera());
  assert.equal(calls.length,8);
  assert(calls[0].width<=1800);
  assert.equal(calls.at(-1),initialTarget);
  assert.equal(renderer.autoClear,false);
  pipeline.reset();
  renderer.render=()=>{throw new Error('context interrupted');};
  assert.throws(()=>pipeline.render(new THREE.Scene(),new THREE.Camera()),/interrupted/);
  assert.equal(renderer.current,initialTarget);
  assert.equal(renderer.autoClear,false);
  pipeline.dispose();
});


test('paint history survives camera motion and resets only for a new canvas',()=>{
  const records=[];
  const renderer={autoClear:false,current:null,
    getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
    render(scene){const u=scene.children[0]?.material?.uniforms;
      if(u?.strokes)records.push({history:u.history.value,hasHistory:u.hasHistory.value,target:this.current});
    },
  };
  const pipeline=createPaintingPipeline(renderer),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  pipeline.setSize(800,600);pipeline.render(scene,camera,0);
  camera.position.x=1;pipeline.render(scene,camera,34);
  assert.equal(records[0].hasHistory,false);
  assert.equal(records[1].hasHistory,true);
  assert.equal(records[1].history,records[0].target.texture);
  assert.notEqual(records[1].target,records[0].target);
  pipeline.render(scene,camera,40);assert.equal(records.length,2,'paint update is bounded to 30 Hz');
  pipeline.reset();pipeline.render(scene,camera,41);assert.equal(records[2].hasHistory,false);
  assert.equal(renderer.current,null);assert.equal(renderer.autoClear,false);
  pipeline.dispose();
});

test('stable brush placement stops wandering while scene motion continues, and new views regain coverage',()=>{
  const seeds=[],histories=[];
  const renderer={autoClear:true,current:null,
    getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
    render(scene){const u=scene.children[0]?.material?.uniforms;
      if(u?.time)seeds.push(u.time.value);
      if(u?.strokes)histories.push(u.hasHistory.value);
    },
  };
  const pipeline=createPaintingPipeline(renderer,{stableBrushes:true});
  const scene=new THREE.Scene(),object=new THREE.Object3D(),camera=new THREE.PerspectiveCamera();scene.add(object);
  pipeline.setSize(800,600);
  for(let i=0;i<80;i++){object.position.x=i*.01;pipeline.render(scene,camera,i*34);}
  assert.equal(seeds[0],0);assert.equal(seeds[47],47/60);
  assert(seeds.slice(48).every(seed=>seed===47/60),'object animation must not scatter new stroke placements');
  assert.equal(pipeline.settled,true);
  camera.position.x=1;pipeline.render(scene,camera,80*34);
  assert.equal(seeds.at(-1),0,'newly exposed areas receive the full coverage sequence');
  assert.equal(histories.at(-1),true,'looking around preserves accumulated paint');
  assert.equal(pipeline.settled,false);
  pipeline.reset();pipeline.render(scene,camera,81*34);
  assert.equal(histories.at(-1),false);assert.equal(seeds.at(-1),0);
  pipeline.dispose();
});

test('fast settling preserves all 48 stroke layers, reuses a static source, and idles after completion',()=>{
 const calls=[],seeds=[];
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
 const renderer={autoClear:false,current:null,getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
  render(s){calls.push(s);const u=s.children[0]?.material?.uniforms;if(u?.time)seeds.push(u.time.value);}};
 const p=createPaintingPipeline(renderer,{stableBrushes:true,fastSettle:true});p.setSize(900,600);
 for(let i=0;i<12;i++)p.render(scene,camera,i*16,{moving:false});
 assert.equal(p.settled,true);assert.equal(seeds.length,48);
 assert.deepEqual(seeds,Array.from({length:48},(_,i)=>i/60));
 assert.equal(calls.filter(s=>s===scene).length,1,'static geometry is rendered once');
 const done=calls.length;p.render(scene,camera,220,{moving:false});
 assert.equal(calls.length-done,1,'only the finished painting is displayed');
 camera.position.x=.3;p.render(scene,camera,236,{moving:false});
 assert.equal(p.settled,false);assert.equal(seeds.at(-4),0);
 assert.equal(calls.filter(s=>s===scene).length,2,'a changed view refreshes the source');
 assert.equal(renderer.current,null);assert.equal(renderer.autoClear,false);p.dispose();
});

test('pausing a moving source completes its repaint budget without discarding paint',()=>{
 const history=[];const renderer={autoClear:true,current:null,getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
  render(s){const u=s.children[0]?.material?.uniforms;if(u?.strokes)history.push(u.hasHistory.value);}};
 const p=createPaintingPipeline(renderer,{stableBrushes:true,fastSettle:true}),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();p.setSize(600,400);
 for(let i=0;i<12;i++)p.render(scene,camera,i*16,{moving:true});
 assert.equal(p.settled,true);
 p.render(scene,camera,200,{moving:false});assert.equal(p.settled,false);assert.equal(history.at(-1),true);
 for(let i=1;i<12;i++)p.render(scene,camera,200+i*16,{moving:false});assert.equal(p.settled,true);
 assert.equal(history.filter(v=>!v).length,1);p.dispose();
});


test('composition group labels do not override the materials of their children',()=>{
 const colors=[];
 for(const name of ['neutral','composition-street']){
  const world=new THREE.Group(),assembly=new THREE.Group();assembly.name=name;assembly.userData.compositionMass=true;world.add(assembly);
  const paper=new THREE.MeshBasicMaterial(),wall=new THREE.Mesh(new THREE.BoxGeometry(4,3,.1),paper);assembly.add(wall);
  applyPainting(world,'paris',{paper});colors.push(wall.material.color.getHex());
 }
 assert.equal(colors[0],colors[1],'street is an arrangement label, not a tree/foliage material');
});


test('production camera changes discard paint from the previous view, including projection changes',()=>{
 const layers=[];
 const renderer={autoClear:true,current:null,getRenderTarget(){return this.current;},setRenderTarget(rt){this.current=rt;},
  render(s){const u=s.children[0]?.material?.uniforms;if(u?.strokes)layers.push(u.hasHistory.value);}};
 const p=createPaintingPipeline(renderer,{stableBrushes:true,fastSettle:true,painterly:true,resetOnViewChange:true});
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();p.setSize(800,600);
 for(let i=0;i<12;i++)p.render(scene,camera,i*16,{moving:false});
 assert(p.settled);assert.deepEqual(layers.slice(0,4),[false,true,true,true]);
 for(let i=0;i<8;i++){
  camera.rotation.y+=.04;p.render(scene,camera,200+i*16,{moving:false});
  assert.deepEqual(layers.slice(-4),[false,true,true,true],'each changed view starts on its own colored source');
 }
 for(let i=0;i<11;i++)p.render(scene,camera,400+i*16,{moving:false});assert(p.settled);
 const count=layers.length;p.render(scene,camera,600,{moving:false});assert.equal(layers.length,count,'settled views remain idle');
 camera.fov=42;camera.updateProjectionMatrix();p.render(scene,camera,601,{moving:false});
 assert.deepEqual(layers.slice(-4),[false,true,true,true]);p.dispose();
});
