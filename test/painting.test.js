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
      if(!object.isMesh || material.map || material.transparent)return;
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
