import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createReferenceScenes} from '../src/reference-scenes.js';
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
function fixture(key){const animations={},definitions=createReferenceScenes({root:new THREE.Group(),animations}),view=definitions[key],world=view.make();for(const f of animations[view.animation])f(0);world.updateMatrixWorld(true);return {world,view};}
const bounds=o=>new THREE.Box3().setFromObject(o);

test('train seats face across a supported table and stay in the same window bay',()=>{
 const {world}=fixture('train'),left=world.getObjectByName('train-seat-left'),right=world.getObjectByName('train-seat-right'),table=world.getObjectByName('train-table');
 const l=bounds(left),r=bounds(right),t=bounds(table),post=bounds(world.getObjectByName('train-table-support'));
 assert(l.max.x<t.min.x&&r.min.x>t.max.x,'seats must leave room for the table');
 assert(Math.abs(l.min.y)<.06&&Math.abs(r.min.y)<.06,'bench bases reach the floor');
 assert(post.min.y<.03&&post.max.y>.83,'table support connects the floor and tabletop');
 assert(new THREE.Vector3(0,0,1).applyQuaternion(left.quaternion).x>.99);
 assert(new THREE.Vector3(0,0,1).applyQuaternion(right.quaternion).x<-.99);
 assert(Math.abs(left.position.z-right.position.z)<.001);
});

test('Paris is a continuous grounded street block and retains its cyclist event',()=>{
 const {world}=fixture('paris'),street=world.getObjectByName('paris-street');let facade;street.traverse(o=>{if(o.userData.paintPart==='facade')facade=o;});
 const b=bounds(facade);assert(b.max.x-b.min.x>25,'neighboring buildings extend the city block');
 assert(Math.abs(b.min.y)<.1,'facades meet the pavement');
 assert(world.userData.events.some(e=>e.name==='cyclist'||e.name.includes('cycl')));
});

test('drying prints remain clipped to their replacement line',()=>{
 const {world}=fixture('darkroom'),line=world.getObjectByName('darkroom-connected-line');
 const curve=line.geometry.parameters.path,segment=new THREE.Line3(curve.v1.clone().applyMatrix4(line.matrixWorld),curve.v2.clone().applyMatrix4(line.matrixWorld));
 for(let i=0;i<5;i++){const point=world.getObjectByName('darkroom-print-'+i).getWorldPosition(new THREE.Vector3());assert(segment.closestPointToPoint(point,true,new THREE.Vector3()).distanceTo(point)<.001);}
 assert.equal(world.getObjectByName('darkroom-drying-line').visible,false);
});

test('all scenes have a surrounding sky without exposed backdrop edges when looking around',()=>{
 const definitions=createReferenceScenes({root:new THREE.Group(),animations:{}}),ray=new THREE.Raycaster();
 for(const [key,view] of Object.entries(definitions)){
  const world=view.make(),sky=world.getObjectByName('painted-atmosphere');world.updateMatrixWorld(true);
  for(const yaw of [-1.35,-.78,0,.78,1.35])for(const pitch of [-.4,0,.6]){
   ray.set(new THREE.Vector3(...view.eye),new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)));
   const hits=ray.intersectObject(sky,false);assert(hits.length>0&&hits[0].distance<120,`${key}: sky missing from a permitted viewing direction`);
  }
 }
});
