import * as THREE from 'three';
import { Ambience } from './ambience.js';
import { createReferenceScenes } from './reference-scenes.js';
import { sceneDefinitions } from './scene-catalog.js';
import { sceneIcons } from './scene-icons.js';
import './style.css';
import { setupImmersive } from './immersive.js';
import { framedFov } from './view-framing.js';
import { createPaintingPipeline } from './painting-pipeline.js';
import { PAPER_HEX } from './pen-material.js';

const canvas = document.querySelector('#scene');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
catch { document.querySelector('#loading').textContent = 'This little world needs a browser with WebGL enabled.'; throw new Error('WebGL is unavailable'); }
renderer.setClearColor(PAPER_HEX);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const painting = createPaintingPipeline(renderer, { stableBrushes: true, fastSettle: true, painterly: true, resetOnViewChange: true });
let movementEnabled = !reducedMotion && new URLSearchParams(location.search).get('motion') === 'moving';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, 1, .04, 120);
const root = new THREE.Group();
scene.add(root);
const animations={};
let activeScene='home';
const referenceStudies=createReferenceScenes({root,animations});
const studyWorlds={home:referenceStudies.home.make()};
const sceneList=document.querySelector('#scene-list');
Object.entries(sceneDefinitions).forEach(([key,d],index)=>{
 const button=document.createElement('button');button.className='place'+(key==='home'?' active':'');button.dataset.scene=key;button.setAttribute('aria-pressed',key==='home');
 button.innerHTML=`<span class="place-index"><span class="place-number">${String(index+1).padStart(2,'0')}</span>${sceneIcons[key]||''}</span><span class="place-copy"><strong>${d.title}</strong><small>${d.subtitle}</small></span><span class="place-arrow">↗</span>`;
 sceneList.append(button);
});
// Each scene has a fixed seated eye position. Only gaze rotates: never orbit.
const cameraTarget = new THREE.Vector3();
let yaw=0,pitch=0,targetYaw=0,targetPitch=0,pointerX=0,pointerY=0,dragging=false,lastX=0,lastY=0;
let viewWidth=0,viewHeight=0;
function resize(){const rect=canvas.getBoundingClientRect();viewWidth=rect.width;viewHeight=rect.height;renderer.setSize(viewWidth,viewHeight,false);painting.setSize(viewWidth,viewHeight,renderer.getPixelRatio());camera.aspect=viewWidth/viewHeight;const study=referenceStudies[activeScene];const base=study?study.fov:64;camera.fov=framedFov(base,camera.aspect);camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas.parentElement);resize();
function clampGaze(){targetYaw=THREE.MathUtils.clamp(targetYaw,-.78,.78);targetPitch=THREE.MathUtils.clamp(targetPitch,-.4,.43);}
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;pointerX=pointerY=0;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(dragging){targetYaw-=(e.clientX-lastX)*.0025;targetPitch+=(e.clientY-lastY)*.0025;clampGaze();lastX=e.clientX;lastY=e.clientY;}else if(e.pointerType!=='touch'){const r=canvas.getBoundingClientRect();pointerX=(e.clientX-r.left)/r.width-.5;pointerY=(e.clientY-r.top)/r.height-.5;}});
function release(){dragging=false;}canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;});
function reset(immediate=false){targetYaw=targetPitch=pointerX=pointerY=0;if(immediate){yaw=pitch=0;}dragging=false;}
document.querySelector('#reset-view').addEventListener('click',()=>reset());
canvas.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home')reset();if(e.key==='ArrowUp')targetPitch+=.06;if(e.key==='ArrowDown')targetPitch-=.06;clampGaze();});
const studySwitch=document.querySelector('#study-switch');
const referenceDialog=document.querySelector('#reference-dialog');
// A place may offer more than one drawing style of the same model. Each style
// is its own world with its own animation list; the choice is kept per place.
const styleSwitch=document.querySelector('#style-switch');
const chosenStyle={};
let current={worldKey:'home',animation:referenceStudies.home.animation};
function styleName(){const styles=referenceStudies[activeScene].styles;return styles?(styles[chosenStyle[activeScene]]?chosenStyle[activeScene]:Object.keys(styles)[0]):null;}
function updateViewUrl(){
 const params=new URLSearchParams({scene:activeScene}),name=styleName();
 if(name&&name!==Object.keys(referenceStudies[activeScene].styles)[0])params.set('style',name);
 params.set('motion',movementEnabled?'moving':'still');
 history.replaceState(null,'','?'+params);
}
function updateMotionButtons(){
 for(const button of document.querySelectorAll('[data-motion]'))button.setAttribute('aria-pressed',String((button.dataset.motion==='moving')===movementEnabled));
 canvas.dataset.motion=movementEnabled?'moving':'still';
 document.querySelector('.look-hint>span').textContent=movementEnabled?'Move slowly. Look around.':'Drag slowly. Look around.';
}
for(const button of document.querySelectorAll('[data-motion]'))button.addEventListener('click',()=>{
 movementEnabled=button.dataset.motion==='moving';
 // Hold the current gaze when pausing; only deliberate dragging moves a still painting.
 targetYaw=yaw;targetPitch=pitch;pointerX=pointerY=0;
 updateMotionButtons();updateViewUrl();
});
updateMotionButtons();


 function applyLook(){
 painting.reset();
  const study=referenceStudies[activeScene],name=styleName(),style=name?study.styles[name]:null;
  current={worldKey:style?.make?activeScene+':'+name:activeScene,animation:style?.animation||study.animation};
  if(!studyWorlds[current.worldKey])studyWorlds[current.worldKey]=(style?.make||study.make)();
  for(const [key,g]of Object.entries(studyWorlds))g.visible=key===current.worldKey;
  renderer.setClearColor(style?.background??studyWorlds[current.worldKey].userData.painting.background);
 studySwitch.hidden=!study.reference;
 styleSwitch.hidden=!study.styles;
 styleSwitch.replaceChildren(...Object.entries(study.styles||{}).map(([key,{label}])=>{const button=document.createElement('button');button.dataset.style=key;button.textContent=label;button.setAttribute('aria-pressed',key===name);return button;}));
 updateViewUrl();
 resize();reset(true);
}
styleSwitch.addEventListener('click',event=>{const button=event.target.closest('[data-style]');if(!button||button.getAttribute('aria-pressed')==='true')return;chosenStyle[activeScene]=button.dataset.style;const restore=[targetYaw,targetPitch,yaw,pitch];applyLook();[targetYaw,targetPitch,yaw,pitch]=restore;styleSwitch.querySelector('[aria-pressed="true"]').focus({preventScroll:true});});
function selectScene(key){
 if(!sceneDefinitions[key])return;
 activeScene=key;const definition=sceneDefinitions[key];applyLook();
 document.querySelector('.edition-link').href=import.meta.env.BASE_URL+'illustrated/?scene='+(key==='paris'?'paris':'home');
 for(const button of sceneList.querySelectorAll('[data-scene]')){const selected=button.dataset.scene===key;button.classList.toggle('active',selected);button.setAttribute('aria-pressed',selected);}
 const selectedButton=sceneList.querySelector('.active');
 if(matchMedia('(min-width: 701px)').matches){
  const top=selectedButton.offsetTop-sceneList.offsetTop;
  if(top<sceneList.scrollTop||top+selectedButton.offsetHeight>sceneList.scrollTop+sceneList.clientHeight)sceneList.scrollTop=Math.max(0,top-sceneList.clientHeight/2+selectedButton.offsetHeight/2);
 }
 document.querySelector('#scene-coordinate').textContent=definition.place;
 document.querySelector('#scene-weather').textContent=definition.caption;
 document.querySelector('#moment-title').textContent=definition.moment;
 document.querySelector('#immersive-title').textContent=definition.title;
 document.querySelector('#moment-index').textContent='FIG. '+String(Object.keys(sceneDefinitions).indexOf(key)+1).padStart(2,'0');
 canvas.setAttribute('aria-label',definition.description+' Drag to look around. Left and right arrows change the feel; up and down arrows tilt the view.');
 sound.setScene(key);
 if(!document.body.classList.contains('immersive')&&matchMedia('(max-width: 700px)').matches)canvas.parentElement.scrollIntoView({behavior:reducedMotion?'instant':'smooth',block:'start'});
}
sceneList.addEventListener('click',event=>{const button=event.target.closest('[data-scene]');if(button)selectScene(button.dataset.scene);});
// Left/right select a place from anywhere on the page, except while using a
// form control or dialog. One physical key press advances exactly one feel.
const sceneKeys=Object.keys(sceneDefinitions);
document.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 if(document.querySelector('dialog[open]')||event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))return;
 event.preventDefault();
 if(event.repeat)return;
 const direction=event.key==='ArrowRight'?1:-1;
 selectRelative(direction);
});
function selectRelative(direction){selectScene(sceneKeys[(sceneKeys.indexOf(activeScene)+direction+sceneKeys.length)%sceneKeys.length]);}
document.querySelector('#show-reference').addEventListener('click',()=>{
 const study=referenceStudies[activeScene];if(!study?.reference)return;
 document.querySelector('#reference-title').textContent=sceneDefinitions[activeScene].title;
 document.querySelector('#reference-image').src=import.meta.env.BASE_URL+study.reference;
 document.querySelector('#reference-image').alt='Generated ink reference for '+sceneDefinitions[activeScene].title.toLowerCase();referenceDialog.showModal();
});
referenceDialog.querySelector('.close-dialog').addEventListener('click',()=>referenceDialog.close());
referenceDialog.addEventListener('click',event=>{if(event.target===referenceDialog){const r=referenceDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)referenceDialog.close();}});

// All ambience is synthesized locally. No audio files or requests are needed.
const sound=new Ambience();
async function toggleSound(){try{
 const enabled=await sound.toggle(activeScene);document.body.classList.toggle('sound-on',enabled);
 document.querySelector('#sound-toggle').setAttribute('aria-pressed',enabled);
 document.querySelector('#immersive-sound').setAttribute('aria-pressed',enabled);
 document.querySelector('#immersive-sound').textContent=enabled?'Sound on':'Sound off';
 document.querySelector('#sound-label').textContent=enabled?'A little atmosphere':'Sound is off';
 document.querySelector('.sound-state').textContent=enabled?'ON':'OFF';document.querySelector('#volume').hidden=!enabled;
}catch{document.querySelector('#sound-label').textContent='Sound unavailable';document.querySelector('#immersive-sound').textContent='Sound unavailable';}}
document.querySelector('#sound-toggle').addEventListener('click',toggleSound);
setupImmersive({canvas,selectRelative,soundToggle:toggleSound});
document.querySelector('#volume').addEventListener('input',e=>sound.setVolume(Number(e.target.value)/100));
document.addEventListener('visibilitychange',()=>{if(!sound.ctx)return;if(document.hidden)sound.ctx.suspend();else if(sound.enabled)sound.ctx.resume();});
const about=document.querySelector('#about');document.querySelector('#about-button').addEventListener('click',()=>about.showModal());about.querySelector('.close-dialog').addEventListener('click',()=>about.close());about.addEventListener('click',e=>{if(e.target===about){const r=about.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)about.close();}});
const clock=new THREE.Clock();
const sceneTimes=Object.fromEntries(sceneKeys.map(key=>[key,0]));
function render(){
 requestAnimationFrame(render);const delta=Math.min(clock.getDelta(),.05);if(document.hidden)return;
 const elapsed=sceneTimes[activeScene]+(movementEnabled?delta:0);sceneTimes[activeScene]=elapsed;
 const px=reducedMotion||!movementEnabled?0:pointerX*.22,py=reducedMotion||!movementEnabled?0:-pointerY*.14;
 const smoothing=reducedMotion?1:.065;
 yaw+=(targetYaw+px-yaw)*smoothing;pitch+=(targetPitch+py-pitch)*smoothing;
 const study=referenceStudies[activeScene];
 const view=study,heading=view.yaw+yaw+(view.portraitYaw??0)*THREE.MathUtils.clamp((1.35-camera.aspect)/.45,0,1),elevation=view.pitch+pitch;
 camera.position.fromArray(view.eye);
 cameraTarget.set(Math.sin(heading)*Math.cos(elevation),Math.sin(elevation),-Math.cos(heading)*Math.cos(elevation)).add(camera.position);
 camera.lookAt(cameraTarget);
 sound.setHeading(heading);
 for(const fn of animations[current.animation])fn(elapsed);
 sound.updateEvents(activeScene,elapsed,studyWorlds[current.worldKey]?.userData.events||[]);
 painting.render(scene,camera,performance.now(),{moving:movementEnabled});
 canvas.dataset.paintingReady=String(painting.ready&&painting.settled);
}
render();document.querySelector('#loading').classList.add('loaded');

const requestedScene=new URLSearchParams(location.search).get('scene');
if(referenceStudies[requestedScene]?.styles)chosenStyle[requestedScene]=new URLSearchParams(location.search).get('style');
selectScene(sceneDefinitions[requestedScene]?requestedScene:'home');
