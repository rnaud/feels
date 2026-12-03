import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { paintedStroke, strengthenPaintedForm } from '../src/paint-strokes.js';

test('painted marks follow animated paths without replacing their animation buffers',()=>{
 const geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(.1,.4,0),new THREE.Vector3(0,.8,0)]);
 const path=new THREE.Line(geometry,new THREE.LineBasicMaterial()),source=geometry.attributes.position;
 const stroke=paintedStroke(path,0x88aaaa),renderer={getRenderTarget:()=>({width:800,height:600})};
 assert.equal(path.geometry.attributes.position,source);
 assert.equal(stroke.geometry.index.count,12);
 source.setX(1,.3);source.needsUpdate=true;stroke.onBeforeRender(renderer);
 const p=stroke.geometry.attributes.position;
 assert(Math.abs(p.getX(2)-.3)<1e-6);assert.equal(p.getX(2),p.getX(3));
 const version=p.version;stroke.onBeforeRender(renderer);assert.equal(p.version,version,'unchanged paths are not uploaded again');
 source.setX(1,.1);source.needsUpdate=true;stroke.onBeforeRender(renderer);
 assert(Math.abs(p.getX(2)-.1)<1e-6,'returning to the same animation time returns the same mark');
});

test('thin supports grow in cross-section while retaining their anchors and are only changed once',()=>{
 const geometry=new THREE.CylinderGeometry(.008,.008,2,12),mesh=new THREE.Mesh(geometry);
 geometry.computeBoundingBox();const original=geometry.boundingBox.clone();strengthenPaintedForm(mesh);
 assert(geometry.boundingBox.max.x>original.max.x*1.5);
 assert.equal(geometry.boundingBox.min.y,original.min.y);assert.equal(geometry.boundingBox.max.y,original.max.y);
 const once=Array.from(geometry.attributes.position.array);strengthenPaintedForm(mesh);assert.deepEqual(Array.from(geometry.attributes.position.array),once);
});


test('large architectural shells keep their exact boundary while small organic forms are shaped once',()=>{
 const dome=new THREE.Mesh(new THREE.SphereGeometry(4,20,12,0,Math.PI*2,0,Math.PI/2));
 const before=Array.from(dome.geometry.attributes.position.array);strengthenPaintedForm(dome);
 assert.deepEqual(Array.from(dome.geometry.attributes.position.array),before,'dome must still meet its rim');
 const stone=new THREE.Mesh(new THREE.SphereGeometry(.4,20,12)),original=Array.from(stone.geometry.attributes.position.array);
 strengthenPaintedForm(stone);const shaped=Array.from(stone.geometry.attributes.position.array);
 assert.notDeepEqual(shaped,original);assert(shaped.every(Number.isFinite));
 strengthenPaintedForm(stone);assert.deepEqual(Array.from(stone.geometry.attributes.position.array),shaped);
});
