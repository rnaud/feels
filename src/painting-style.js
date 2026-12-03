import * as THREE from 'three';
import { paintedStroke, strengthenPaintedForm } from './paint-strokes.js';
import { paintMaterial } from './paint-material.js';

import { artDirection } from './art-direction.js';
import { composePainting } from './painting-compositions.js';

export const paintingPalettes=Object.fromEntries(Object.entries(artDirection).map(([key,d])=>[key,d.palette]));

// Roles travel with groups, including animated children. A nearer role wins.
export function paintRole(object, role) { object.userData.paintRole = role; return object; }

export function applyPainting(world, key, kit) {
  const palette = paintingPalettes[key];
  const direction=artDirection[key];
  composePainting(world,key,kit);
  world.userData.painting = { palette, background: palette.sky };
  const materials = new Map();
  const lines = new Map(), strokes=[];
  const getMaterial = (role, variant = 0, side = THREE.FrontSide, pattern = 0) => {
    const id = role + ':' + variant + ':' + side + ':' + pattern;
    if (!materials.has(id)) {
      const pigments={porcelain:0xffedc3,ochre:0xf1b437,terracotta:0xcf663d,skin:0xde9f72,metal:0x9db9c5,ink:0x142b3d};
      const color = new THREE.Color(palette[role] ?? pigments[role] ?? (role?.startsWith('#')?role:palette.plaster));
      color.offsetHSL(variant*.012,0,variant*.028);
      const material=paintMaterial(color,palette.shadow,pattern?palette.secondary:palette.light,pattern);material.side=side;
      materials.set(id,material);
    }
    return materials.get(id);
  };
  const roleFor = object => {
    for(let node=object;node&&node!==world;node=node.parent) {
      if(node.userData.paintRole)return node.userData.paintRole;
      if(node.userData.compositionMass)continue;
      const name=node.name;
      if(/hill|grass|tree|foliage|reeds|tea-row|vine|maple|acacia/.test(name))return 'foliage';
      if(/water|pool|tank|fountain/.test(name))return 'accent';
      if(/curtain|seat|blanket|apron|laundry|apple|artwork/.test(name))return 'accent';
      if(/bench|basket|boat|shelf|table|door/.test(name))return 'wood';
    }
    return null;
  };
  let index=0;
  world.traverse(object => {
    const source=object.material;
    if(!source || Array.isArray(source) || source.userData.paintBackground)return;
    if(source.side===THREE.BackSide) { object.visible=false; return; }
    if(source.userData.isWash) {
      const wash=source.clone(); wash.color.set(palette.shadow); wash.opacity=.24;
      wash.onBeforeCompile=source.onBeforeCompile; wash.customProgramCacheKey=source.customProgramCacheKey;
      object.material=wash; return;
    }
    const role=roleFor(object);
    if(object.isLine) {
      if(object.userData.paintHatch && !/foliage/.test(role??'')) {object.visible=false;return;}
      const light=source.color.getHex()>0xeeeeee;
      const tint=role==='foliage'?palette.foliage:role==='secondary'?palette.secondary:role==='accent'?palette.accent:light?palette.light:palette.wood;
      const color=new THREE.Color(tint).lerp(new THREE.Color(palette.shadow),light?.12:.26).getHex();
      object.geometry.computeBoundingBox();const size=object.geometry.boundingBox.getSize(new THREE.Vector3());
      const points=object.geometry.attributes.position;
      const first=new THREE.Vector3().fromBufferAttribute(points,0),last=new THREE.Vector3().fromBufferAttribute(points,points.count-1);
      const open=first.distanceTo(last)>.06;
      let detail=false,organic=false;for(let node=object;node&&node!==world;node=node.parent){detail ||= !!node.userData.paintDetail;organic ||= node.name==='aquarium-jellyfish';}
      if(!detail&&(object.userData.paintStructural||organic)&&!object.isLineSegments&&!object.parent?.isLine&&open&&size.length()>.22&&!object.userData.paintHatch){
        strokes.push({object,color,width:organic?5.5:size.length()>.65?3.8:3.0});
        // Invisible material, not invisible object: animated children still render.
        object.material=new THREE.LineBasicMaterial({visible:false});
      }else{
        if(!lines.has(color))lines.set(color,new THREE.LineBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false}));
        object.material=lines.get(color);
      }
      return;
    }

    // Keep lettering and deliberate transparent effects intact.
    if(source.map || source.transparent)return;
    let surface=role;
    if(!surface){
      object.geometry.computeBoundingBox();
      const size=object.geometry.boundingBox.getSize(new THREE.Vector3());
      const horizontal=size.x>2 && size.z>1 && size.y<.25;
      const wall=size.y>2 && (size.x>3 || size.z>3);
      surface=horizontal?'ground':wall?'plaster':source===kit.ink?'ink':source===kit.dark?'accent':source===kit.shaded?'wood':'plaster';
    }
    if(source===kit.ink && !object.userData.paintRole)surface='ink';
    if(role==='secondary' && key==='aquarium')surface='secondary';
    // Tableware remains porcelain even when nested under a wooden table.
    let pattern=0;
    for(let node=object;node&&node!==world;node=node.parent){if(node.userData.paintPattern){pattern=node.userData.paintPattern;break;}}
    strengthenPaintedForm(object);
    object.material=getMaterial(surface,(index++%5-2)*.45,source.side,pattern);
    object.geometry.computeBoundingSphere();
    object.castShadow=object.geometry.boundingSphere.radius<3.5;
    object.receiveShadow=true;
  });
  for(const {object,color,width} of strokes)paintedStroke(object,color,width);
  // The drawing edition left much of the ground as bare paper. Paint needs
  // a continuous ground plane to give the furniture a place to stand.
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(160,160),getMaterial('ground',-1));
  ground.rotation.x=-Math.PI/2; ground.position.y=key==='hanoi'?-1.86:key==='porch'?-.53:-.045; ground.name='painted-ground';ground.receiveShadow=true; world.add(ground);
  if(['seaside','ferry','lake','reykjavik'].includes(key)) {
    const water=new THREE.Mesh(new THREE.PlaneGeometry(150,100,1,1),getMaterial(key==='ferry'?'#147fa8':'accent',0,THREE.FrontSide,4));
    water.rotation.x=-Math.PI/2;water.position.set(0,key==='lake'?-.015:.18,-54);water.name='painted-water';world.add(water);
  }
  const fill=new THREE.HemisphereLight(new THREE.Color(palette.sky).lerp(new THREE.Color(0xffffff),.48),palette.shadow,1.5);world.add(fill,new THREE.AmbientLight(0xffffff,.65));
  const sun=new THREE.DirectionalLight(new THREE.Color(palette.light).lerp(new THREE.Color(0xffffff),.65),2.8);sun.position.fromArray(direction.sun);
  sun.target.position.set(0,.6,-1.5);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:30});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;sun.shadow.normalBias=.035;sun.shadow.radius=5;
  sun.shadow.camera.updateProjectionMatrix();world.add(sun,sun.target);
  return world;
}
