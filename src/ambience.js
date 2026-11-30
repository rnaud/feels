import { eventPhase, eventCycle } from './scene-events.js';

// Locally synthesized, softly positioned sound. No downloads or autoplay.
const layers={
 home:[[1500,'lowpass',.40,.08,-.35],[3100,'highpass',.10,.13,.35],[140,'lowpass',.018,0,0]],
 paris:[[430,'lowpass',.10,.18,.5],[850,'bandpass',.035,.7,-.55],[1500,'bandpass',.018,1.1,.65]],
 train:[[150,'lowpass',.34,1.3,0],[1600,'lowpass',.11,.12,-.4],[700,'bandpass',.025,.7,.5]],
 cabin:[[650,'lowpass',.22,.18,.15],[2700,'highpass',.035,.25,.1],[250,'lowpass',.025,.09,-.65]],
 seaside:[[1100,'lowpass',.36,.12,-.35],[2500,'highpass',.08,.14,.4]],
 bookstore:[[280,'lowpass',.025,0,-.2],[1100,'bandpass',.009,.16,.65]],
 greenhouse:[[1500,'lowpass',.30,.10,-.5],[3100,'highpass',.08,.17,.5],[650,'bandpass',.025,.21,0]],
 jazz:[[500,'lowpass',.018,.3,.65],[4200,'highpass',.008,.8,-.5]],
 rooftop:[[680,'lowpass',.12,.09,-.4],[330,'bandpass',.025,.21,.5]],
 ferry:[[110,'lowpass',.25,.45,0],[1200,'lowpass',.20,.13,-.6],[2300,'highpass',.055,.15,.6]],
 kitchen:[[100,'lowpass',.035,0,-.65],[2100,'highpass',.006,.11,.3]],
 laundromat:[[130,'lowpass',.10,.48,-.5],[190,'bandpass',.055,.38,.5],[1100,'lowpass',.025,.1,0]],
 cinema:[[150,'lowpass',.025,0,.6],[650,'bandpass',.009,.12,-.5]],
 picnic:[[1100,'lowpass',.055,.14,-.5],[2600,'highpass',.025,.19,.4]],
 pottery:[[180,'lowpass',.045,.38,0],[1200,'bandpass',.015,.12,.5]],
 porch:[[800,'lowpass',.035,.12,-.5],[2400,'highpass',.018,.16,.5]],
 kyoto:[[420,'lowpass',.040,.14,-.4],[2400,'highpass',.050,.11,.25],[120,'lowpass',.018,0,0]],
 marrakech:[[900,'lowpass',.050,.18,-.2],[300,'bandpass',.020,.33,.5],[2600,'highpass',.020,.20,-.4]],
 oaxaca:[[4200,'highpass',.018,.65,-.4],[520,'lowpass',.045,.18,.3],[180,'lowpass',.020,0,0]],
 hanoi:[[260,'lowpass',.070,.32,-.3],[950,'bandpass',.018,.22,.4],[3200,'highpass',.015,.15,0]],
 kenya:[[700,'lowpass',.045,.14,-.2],[2800,'highpass',.020,.18,.5],[1500,'lowpass',.025,.10,0]],
 reykjavik:[[500,'lowpass',.050,.16,-.4],[1800,'highpass',.025,.12,.35],[1200,'bandpass',.020,.35,0]],
 mumbai:[[700,'lowpass',.090,.32,-.3],[3200,'highpass',.030,.22,.3],[180,'lowpass',.025,0,0]],
 buenosaires:[[300,'lowpass',.040,.12,-.3],[1200,'bandpass',.015,.18,.4],[4200,'highpass',.012,.20,-.4]],
 lisbon:[[900,'lowpass',.040,.13,-.4],[2800,'highpass',.020,.18,.3],[220,'lowpass',.015,0,0]],
 havana:[[450,'lowpass',.050,.20,-.2],[1600,'bandpass',.020,.25,.5],[3000,'highpass',.015,.15,-.5]],
 berlin:[[90,'lowpass',.085,2.1333,0],[520,'bandpass',.016,.13,-.4],[5200,'highpass',.006,.27,.4]],
 car:[[620,'lowpass',.34,.09,0],[1900,'bandpass',.085,.15,-.35],[260,'lowpass',.09,.06,.35]],
 lookout:[[540,'lowpass',.14,.11,-.4],[1700,'bandpass',.045,.17,.45],[3100,'highpass',.025,.22,0]],
 aquarium:[[130,'lowpass',.16,.07,0],[460,'bandpass',.028,.18,-.3],[1600,'highpass',.014,.25,.35]],
 darkroom:[[190,'lowpass',.055,0,-.45],[1250,'bandpass',.022,.14,.35],[2800,'highpass',.010,.19,.1]],
 observatory:[[340,'lowpass',.040,.08,0],[2400,'highpass',.014,.16,.4],[110,'lowpass',.018,0,-.35]],
 bakery:[[165,'lowpass',.065,0,-.5],[950,'bandpass',.016,.12,.3],[2900,'highpass',.014,.20,.2]],
 hammam:[[760,'lowpass',.075,.12,-.25],[1850,'bandpass',.032,.19,.35],[260,'lowpass',.030,.08,0]],
 airport:[[155,'lowpass',.075,.05,0],[740,'bandpass',.022,.11,-.4],[2600,'highpass',.014,.15,.4]],
 gallery:[[210,'lowpass',.024,0,-.2],[1350,'bandpass',.008,.10,.4]],
 lake:[[640,'lowpass',.070,.16,-.35],[1950,'bandpass',.024,.21,.4],[3200,'highpass',.012,.14,0]]
};
export class Ambience {
 constructor(){this.ctx=null;this.enabled=false;this.volume=.4;this.nodes=[];this.spatial=new Set();this.timer=null;this.heading=0;this.eventHistory=new Map();}
 init(){
  if(this.ctx)return;
  this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=0;
  const limiter=this.ctx.createDynamicsCompressor();limiter.threshold.value=-15;limiter.ratio.value=5;
  this.master.connect(limiter);limiter.connect(this.ctx.destination);
  const length=this.ctx.sampleRate*5;this.noise=this.ctx.createBuffer(1,length,this.ctx.sampleRate);
  const data=this.noise.getChannelData(0);let brown=0;
  for(let i=0;i<length;i++){brown=(brown+(Math.random()*2-1)*.025)/1.025;data[i]=brown*8;}
 }
 position(input,pan=0,bus=this.bus){
  const node=this.ctx.createStereoPanner(),entry={node,pan};
  node.pan.value=this.panValue(pan);input.connect(node);node.connect(bus);this.spatial.add(entry);
  return ()=>{this.spatial.delete(entry);node.disconnect();};
 }
 panValue(pan){return Math.sin(Math.asin(Math.max(-.95,Math.min(.95,pan)))-this.heading)*.85;}
 setHeading(heading){
  if(Math.abs(heading-this.heading)<.002)return;this.heading=heading;
  if(!this.ctx)return;
  for(const {node,pan}of this.spatial)node.pan.setTargetAtTime(this.panValue(pan),this.ctx.currentTime,.08);
 }
 layer(frequency,type,gain,swell=0,pan=0){
  const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),level=this.ctx.createGain();
  source.buffer=this.noise;source.loop=true;filter.type=type;filter.frequency.value=frequency;
  filter.Q.value=.55;level.gain.value=swell?gain*.65:gain;
  source.connect(filter);filter.connect(level);const dispose=this.position(level,pan);
  source.start(0,Math.random()*4);this.nodes.push(source,filter,level,{disconnect:dispose});
  if(swell){const lfo=this.ctx.createOscillator(),depth=this.ctx.createGain();lfo.frequency.value=swell;depth.gain.value=gain*.35;lfo.connect(depth);depth.connect(level.gain);lfo.start();this.nodes.push(lfo,depth);}
 }
 rustle(frequency,duration,gain,pan=0){
  if(!this.enabled||document.hidden)return;
  const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),amp=this.ctx.createGain(),now=this.ctx.currentTime;
  source.buffer=this.noise;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.7;
  amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(gain,now+Math.min(.15,duration*.2));amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
  source.connect(filter);filter.connect(amp);const dispose=this.position(amp,pan);
  source.start(now,Math.random()*2);source.stop(now+duration);source.onended=()=>{source.disconnect();filter.disconnect();amp.disconnect();dispose();};
 }
 tone(frequency,duration,gain,type='sine',pan=0,slide=1){
  if(!this.enabled||document.hidden)return;
  const now=this.ctx.currentTime,osc=this.ctx.createOscillator(),amp=this.ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(frequency*slide,now+duration);
  amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(gain,now+.015);amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(amp);const dispose=this.position(amp,pan);osc.start();osc.stop(now+duration);osc.onended=()=>{osc.disconnect();amp.disconnect();dispose();};
 }
 setScene(name){
  this.scene=name;if(!this.ctx||!this.enabled)return;
  this.musicStep=0;clearTimeout(this.timer);
  const old=this.nodes,oldBus=this.bus;
  if(oldBus){oldBus.gain.setTargetAtTime(0,this.ctx.currentTime,.15);setTimeout(()=>{for(const n of old){if(n.stop)try{n.stop();}catch{}n.disconnect();}oldBus.disconnect();},900);}
  this.nodes=[];this.bus=this.ctx.createGain();this.bus.gain.value=0;this.bus.connect(this.master);this.bus.gain.setTargetAtTime(1,this.ctx.currentTime,.3);
  // A short, very quiet room reflection distinguishes interiors from open air.
  if(['home','cabin','bookstore','jazz','kitchen','laundromat','cinema','pottery','kyoto','marrakech','oaxaca','berlin','car','aquarium','darkroom','observatory','bakery','hammam','airport','gallery'].includes(name)){
   const delay=this.ctx.createDelay(.3),reflection=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();
   delay.delayTime.value=name==='hammam'||name==='gallery'||name==='airport'?.22:name==='jazz'?.13:name==='berlin'?.19:.065;reflection.gain.value=name==='hammam'?.18:.12;filter.type='lowpass';filter.frequency.value=1800;
   this.bus.connect(delay);delay.connect(filter);filter.connect(reflection);reflection.connect(this.master);this.nodes.push(delay,filter,reflection);
  }
  for(const args of layers[name]||layers.home)this.layer(...args);this.schedule(name);
 }
 updateEvents(scene,time,events){
  for(const event of events){
   const id=scene+':'+event.name,cycle=eventCycle(time,event),previous=this.eventHistory.get(id);
   this.eventHistory.set(id,cycle);
   if(cycle>=0&&cycle!==previous&&eventPhase(time,event)>=0&&this.enabled)this.eventSound(event);
  }
 }
 eventSound({sound,pan}){
  if(sound==='laundry-done'){this.tone(880,.35,.010,'sine',pan);this.tone(1320,.6,.005,'sine',pan);}
  if(sound==='footsteps')this.rustle(380,2,.024,pan);
  if(sound==='breeze')this.rustle(1500,4,.045,pan);
  if(sound==='bicycle'){this.rustle(1400,6,.045,pan);this.tone(2400,.5,.012,'sine',pan);}
  if(sound==='train'){this.rustle(450,5.8,.22,pan);this.rustle(1700,4,.08,-pan);}
  if(sound==='fire')this.rustle(1900,.18,.10,pan);
  if(sound==='wave')this.rustle(1400,5,.13,pan);
  if(sound==='bird'){this.tone(2100,.16,.012,'sine',pan,1.25);this.tone(2700,.3,.006,'sine',pan,.82);}
  if(sound==='drip'){this.tone(1350,.16,.018,'sine',pan,.55);this.rustle(2500,.12,.009,pan);}
  if(sound==='fabric')this.rustle(1200,.7,.025,pan);
  if(sound==='horn'){this.tone(146.83,2.4,.014,'sine',pan);this.tone(220,2.2,.006,'sine',pan);}
  if(sound==='jazz')this.rustle(4500,.8,.016,pan);
  if(sound==='clack'){this.tone(640,.09,.018,'square',pan,1.45);this.tone(860,.05,.007,'square',pan,.9);}
  if(sound==='water'){this.rustle(1500,2.8,.040,pan);this.tone(900,.40,.006,'sine',pan,.70);}
  if(sound==='hum'){this.rustle(3600,.7,.005,pan);this.tone(280,.35,.003,'sawtooth',pan,1.35);}
  if(sound==='tango'){this.tone(196,1.9,.008,'triangle',pan);this.tone(246.94,1.5,.006,'sine',pan,1.01);this.tone(293.66,1.2,.004,'sine',pan,.99);}
  if(sound==='hiss')this.rustle(5200,3.6,.030,pan);
  if(sound==='bell'){this.tone(1480,1.4,.006,'sine',pan,.99);this.tone(2220,.8,.003,'sine',pan,1.0);}
  if(sound==='wiper'){this.rustle(520,2.8,.075,pan);this.tone(420,.45,.006,'sine',0,1.25);}
  if(sound==='hawk'){this.rustle(1600,2.6,.032,pan);this.tone(2450,.55,.009,'sine',pan,.78);}
  if(sound==='deep'){this.tone(72,4.2,.024,'sine',pan,.92);this.rustle(320,4.5,.030,pan);}
  if(sound==='chime'){this.tone(1760,1.6,.007,'sine',pan,.98);this.tone(2637,1.2,.004,'sine',pan,1.01);}
  if(sound==='echo-drip'){this.tone(1280,.28,.016,'sine',pan,.58);this.tone(1280,.55,.006,'sine',-pan,.58);}
  if(sound==='chime-jet'){this.tone(587.33,.9,.007,'sine',-.3);this.tone(739.99,1.1,.006,'sine',-.2);this.rustle(380,4.8,.045,pan);}
  if(sound==='kingfisher'){this.tone(3100,.14,.010,'sine',pan,1.18);this.tone(2950,.18,.008,'sine',pan,.85);this.rustle(1400,.6,.018,pan);}
 }
 schedule(name){
  if(!this.enabled)return;
  const delays={home:()=>600+Math.random()*1500,paris:()=>2600+Math.random()*5000,train:()=>690,cabin:()=>350+Math.random()*1400,seaside:()=>9000+Math.random()*8000,bookstore:()=>4000+Math.random()*6000,greenhouse:()=>600+Math.random()*1500,jazz:()=>900,rooftop:()=>7000+Math.random()*7000,ferry:()=>15000+Math.random()*9000,kitchen:()=>1000,laundromat:()=>2300,cinema:()=>7000+Math.random()*5000,picnic:()=>7000+Math.random()*6000,pottery:()=>4100,porch:()=>1700+Math.random()*2600,kyoto:()=>3600+Math.random()*4000,marrakech:()=>2400+Math.random()*3800,oaxaca:()=>3000+Math.random()*4500,hanoi:()=>1400+Math.random()*2600,kenya:()=>2600+Math.random()*3500,reykjavik:()=>4200+Math.random()*4500,mumbai:()=>1800+Math.random()*3000,buenosaires:()=>2400+Math.random()*3200,lisbon:()=>3000+Math.random()*3600,havana:()=>2200+Math.random()*3000,berlin:()=>234,car:()=>750+Math.random()*1400,lookout:()=>2400+Math.random()*3600,aquarium:()=>2800+Math.random()*3500,darkroom:()=>1000,observatory:()=>1000,bakery:()=>1400+Math.random()*2400,hammam:()=>2200+Math.random()*3200,airport:()=>5200+Math.random()*6500,gallery:()=>6500+Math.random()*7000,lake:()=>2600+Math.random()*3800};
  this.timer=setTimeout(()=>{
   if(name==='laundromat')this.rustle(260,.16,.028,-.45);
   if(name==='cinema')this.rustle(900,.7,.012,.6);
   if(name==='picnic')this.tone(2400,.20,.006,'sine',-.5,1.2);
   if(name==='pottery')this.rustle(600,.6,.018,0);
   if(name==='porch')this.tone(1400,.11,.008,'sine',-.6,.6);
   if(name==='home')this.tone(900+Math.random()*600,.08,.009,'sine',-.3, .65);
   if(name==='paris'){this.tone(2100,.30,.014,'sine',-.3);this.tone(3100,.16,.004,'sine',-.3);this.rustle(650,1.1,.02,.6);}
   if(name==='train'){this.tone(85,.11,.04,'sine',.2);this.rustle(380,.09,.065,-.3);}
   if(name==='cabin')this.rustle(1200+Math.random()*1800,.025+Math.random()*.08,.075,.1);
   if(name==='seaside')this.tone(1300+Math.random()*300,.5,.008,'sine',.6,.75);
   if(name==='bookstore')this.rustle(1700,.5,.022,-.5);
   if(name==='greenhouse')this.tone(1100+Math.random()*1700,.10,.009,'sine',Math.random()-.5,.7);
   if(name==='jazz'){
    const chords=[[130.81,164.81,196,246.94],[110,130.81,164.81,196],[146.83,174.61,220,261.63],[98,123.47,146.83,174.61]];
    const step=this.musicStep++,chord=chords[Math.floor(step/8)%4];
    if(step%2===0){this.tone(chord[0]/2,.65,.035,'triangle',.3);this.rustle(4400,.21,.014,.15);}
    if(step%4===1)for(const f of chord.slice(1))this.tone(f*2,1.25,.008,'sine',-.4);
    if(step%4===3)this.tone(chord[(Math.floor(step/4)%3)+1]*2,.8,.012,'sine',-.4);
   }
   if(name==='rooftop')this.tone(2100,.15,.006,'sine',-.6,1.2);
   if(name==='ferry')this.rustle(1400,3,.045,.5);
   if(name==='kitchen')this.tone(700,.018,.004,'sine',.55);
   if(name==='kyoto'){this.tone(1180,.15,.006,'sine',-.4,.65);this.rustle(1800,.35,.012,-.2);}
   if(name==='marrakech'){this.rustle(1100,2.2,.028,-.3);this.tone(2100,.20,.005,'sine',.4,1.2);}
   if(name==='oaxaca'){this.rustle(4800,.9,.008,-.4);this.tone(196,1.4,.006,'triangle',.3);}
   if(name==='hanoi'){this.rustle(420,.8,.030,-.4);this.tone(210,.25,.006,'sine',.5,1.1);}
   if(name==='kenya'){this.tone(2500,.22,.006,'sine',.5,1.3);this.rustle(1800,1.2,.020,-.1);}
   if(name==='reykjavik'){this.rustle(900,3.2,.026,-.4);this.tone(1800,.20,.004,'sine',.3,1.2);}
   if(name==='mumbai'){this.rustle(1200,1.8,.030,-.3);this.tone(2200,.30,.006,'sine',.2,.9);}
   if(name==='buenosaires'){this.tone(196,1.8,.006,'triangle',-.3);this.tone(246.94,1.4,.004,'sine',.3,.99);this.rustle(900,.5,.012,.1);}
   if(name==='lisbon'){this.rustle(1800,1.2,.020,-.4);this.tone(1150,.16,.004,'sine',.3,.65);}
   if(name==='havana'){this.tone(196,1.2,.006,'triangle',.4);this.tone(293.66,.9,.004,'sine',-.2,.99);this.rustle(800,.7,.018,.2);}
   if(name==='berlin'){
    // Eighth notes at 128 bpm, heard from the side of the room.
    const step=this.musicStep++,bass=[55,55,65.41,55,49,55,73.42,55];
    if(step%2===0)this.tone(110,.24,.050,'sine',0,.36);
    else{this.rustle(7500,.06,.010,.35);this.tone(bass[(step>>1)%8],.19,.020,'triangle',-.15);}
    if(step%8===4)this.rustle(1900,.13,.018,-.2);
    if(step%64===0)for(const f of [220,261.63,329.63])this.tone(f,3.6,.0035,'sine',.3);
   }
   if(name==='car'){this.tone(680+Math.random()*380,.07,.008,'sine',Math.random()-.5,.68);this.rustle(1100,.25,.014,-.2);}
   if(name==='lookout'){this.rustle(1350,1.9,.024,-.3);this.tone(520,.04,.005,'triangle',.45,.92);}
   if(name==='aquarium'){this.tone(420+Math.random()*280,.18,.006,'sine',Math.random()-.5,1.45);this.rustle(280,1.8,.018,0);}
   if(name==='darkroom'){this.tone(760,.022,.004,'sine',.45);if(Math.random()<.28)this.tone(1420,.10,.007,'sine',0,.62);}
   if(name==='observatory'){this.tone(620,.020,.004,'sine',-.45);if(Math.random()<.25)this.tone(3600,.14,.003,'sine',.35,1.02);}
   if(name==='bakery'){this.rustle(3200,.06,.016,-.15);if(Math.random()<.35)this.tone(1850,.04,.005,'sine',.1,.75);}
   if(name==='hammam'){this.rustle(1450,1.6,.022,-.25);this.tone(1180,.18,.006,'sine',-.3,.62);}
   if(name==='airport'){this.rustle(520,2.2,.018,.35);if(Math.random()<.35){this.tone(523.25,.8,.005,'sine',-.4);this.tone(659.25,1.0,.004,'sine',-.4);}}
   if(name==='gallery'){this.rustle(420,.45,.009,.5);this.tone(240,.10,.003,'sine',.5,.85);}
   if(name==='lake'){this.rustle(980,1.4,.022,-.4);this.tone(310,.22,.005,'sine',.2,.75);}
   this.schedule(name);
  },(delays[name]||delays.home)());
 }
 async toggle(scene){this.init();await this.ctx.resume();this.enabled=!this.enabled;this.master.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx.currentTime,.25);if(this.enabled)this.setScene(scene);else clearTimeout(this.timer);return this.enabled;}
 setVolume(value){this.volume=Math.max(0,Math.min(1,value));if(this.ctx)this.master.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx.currentTime,.1);}
}
