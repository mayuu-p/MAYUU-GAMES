// @ts-nocheck
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
const root=document.querySelector('#game');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8bb6c5);scene.fog=new THREE.Fog(0x8bb6c5,65,180);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,300);
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.setSize(innerWidth,innerHeight);renderer.domElement.style.touchAction='none';renderer.domElement.style.display='block';renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9f4ff,0x34452e,2));const sun=new THREE.DirectionalLight(0xffe3ba,2.2);sun.position.set(-35,60,25);scene.add(sun);
const mat=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat(0x526d4b));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;scene.add(ground);
const grid=new THREE.GridHelper(220,44,0x6c8860,0x607c55);grid.position.y=-.1;grid.material.transparent=true;grid.material.opacity=.15;scene.add(grid);
const obstacles=[];function box(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);scene.add(m);obstacles.push(new THREE.Box3().setFromObject(m));return m}
for(let i=0;i<22;i++){let x=(Math.random()-.5)*150,z=(Math.random()-.5)*150;if(Math.hypot(x,z)<18)continue;let w=4+Math.random()*7,h=2+Math.random()*5,d=4+Math.random()*7;box(x,h/2,z,w,h,d,[0x78847e,0x8a806d,0x65777b][i%3]);}
for(let i=0;i<65;i++){let x=(Math.random()-.5)*190,z=(Math.random()-.5)*190;if(Math.hypot(x,z)<22)continue;const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.35,2.4,5),mat(0x59432c));trunk.position.set(x,1.1,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.ConeGeometry(1.6,4,6),mat(0x315b3b));crown.position.set(x,3.5,z);scene.add(crown)}
// distant ridges
for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(12+Math.random()*10,18+Math.random()*18,5),mat(0x637e7b));m.position.set((Math.random()-.5)*220,6,-90-Math.random()*30);scene.add(m)}

// Original battle-royale island: roads, compound buildings, fences, loot and a visible safe-zone boundary.
const mapGroup=new THREE.Group();scene.add(mapGroup);
const roadMat=mat(0x343b3d), concrete=mat(0xaaa99a), roofMat=mat(0x6d5143), trimMat=mat(0x3d484b), glassMat=new THREE.MeshStandardMaterial({color:0x6d9aa5,roughness:.25,metalness:.25});
function road(x,z,w,d){const r=new THREE.Mesh(new THREE.BoxGeometry(w,.035,d),roadMat);r.position.set(x,-.07,z);mapGroup.add(r);const dashMat=mat(0xd7cda5);for(let t=-d/2+3;t<d/2-1;t+=7){const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.045,2.8),dashMat);dash.position.set(x,.0,z+t);mapGroup.add(dash)}}
road(0,0,8,190);road(-43,-18,6,90);road(43,22,6,90);
function house(x,z,w=12,d=10,h=5){
 const g=new THREE.Group();g.position.set(x,0,z);mapGroup.add(g);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),concrete);wall.position.y=h/2;wall.castShadow=true;g.add(wall);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1,.45,d+1),roofMat);roof.position.y=h+.2;roof.castShadow=true;g.add(roof);
 for(const sx of [-1,1]){const win=new THREE.Mesh(new THREE.BoxGeometry(.12,1.25,2),glassMat);win.position.set(sx*(w/2+.065),h*.62,0);g.add(win);const door=new THREE.Mesh(new THREE.BoxGeometry(1.2,2.3,.15),trimMat);door.position.set(0,1.15,d/2+.08);g.add(door)}
 const porch=new THREE.Mesh(new THREE.BoxGeometry(3,.2,1.8),trimMat);porch.position.set(0,1.2,d/2+1);g.add(porch);
 for(const sx of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(.16,2.4,.16),concrete);post.position.set(sx*1.3,.1,d/2+1.7);g.add(post)}
 obstacles.push(new THREE.Box3().setFromObject(wall));
}
[[-22,-35,13,11,5],[-42,-50,15,12,6],[28,-42,12,10,5],[48,-30,14,12,6],[-30,36,15,12,5],[35,45,13,11,5],[5,-68,18,14,7]].forEach(a=>house(...a));
const crateMat=mat(0x94703b), crateDark=mat(0x493a2b), lootItems=[];
function createLoot(x,z,type='SUPPLY'){
 const g=new THREE.Group();g.position.set(x,.05,z);scene.add(g);
 const base=new THREE.Mesh(new THREE.BoxGeometry(1.25,.8,1),crateMat);base.position.y=.4;base.castShadow=true;g.add(base);
 for(let y of [.12,.4,.68]){const band=new THREE.Mesh(new THREE.BoxGeometry(1.28,.08,1.03),crateDark);band.position.y=y;g.add(band)}
 const glow=new THREE.PointLight(0xffc45b,1.5,5);glow.position.y=1.3;g.add(glow);
 const tag=new THREE.Mesh(new THREE.BoxGeometry(.48,.2,.035),mat(0xe8b94f));tag.position.set(0,.43,-.52);g.add(tag);
 lootItems.push({g,type,taken:false});return g;
}
[[-5,-8],[7,-22],[-27,-28],[24,10],[42,36],[-46,20],[8,54]].forEach((p,i)=>createLoot(p[0],p[1],i%2?'AMMO':'SUPPLY'));
function createWreck(x,z){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.random()*6.28;scene.add(g);const body=new THREE.Mesh(new THREE.BoxGeometry(1.1,.45,1.7),mat(0x4c554b));body.position.y=.48;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat(0x9b7259));head.position.set(0,.72,-.72);g.add(head);for(const sx of [-.48,.48])for(const sz of [-.55,.55]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.65),mat(0x333b35));leg.position.set(sx,.2,sz);g.add(leg)}}
createWreck(-14,-12);createWreck(32,8);
const zoneRadius=72;const zoneRing=new THREE.Mesh(new THREE.TorusGeometry(zoneRadius,.22,8,128),new THREE.MeshBasicMaterial({color:0x36c9ff,transparent:true,opacity:.85}));zoneRing.rotation.x=Math.PI/2;zoneRing.position.y=.22;scene.add(zoneRing);

// Detailed original soldier meshes: layered clothing, body proportions, hands and a rifle held in a two-hand ready pose.
function createSoldier(teamColor:number, isPlayer=false){
 const g=new THREE.Group();const animatedLegs:THREE.Mesh[]=[];
 const skin=mat(0xb98262), cloth=mat(teamColor), dark=mat(0x202831), fabric=mat(0x343d43), metal=mat(0x171c22,.48), glass=mat(0x253d42,.18);
 const mesh=(geo:THREE.BufferGeometry, material:THREE.Material, x:number,y:number,z:number, parent=g)=>{
  const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 };
 const limb=(a:THREE.Vector3,b:THREE.Vector3,r1:number,r2:number,material:THREE.Material)=>{
  const d=new THREE.Vector3().subVectors(b,a);const m=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),10),material,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;
 };
 // boots, articulated legs and knee pads
 for(const side of [-1,1]){
  const x=side*.19;
  mesh(new THREE.BoxGeometry(.25,.18,.38),dark,x,.12,-.035);
  const lower=limb(new THREE.Vector3(x,.22,0),new THREE.Vector3(x,.72,.015),.105,.14,fabric);animatedLegs.push(lower);
  mesh(new THREE.SphereGeometry(.14,12,10),dark,x,.72,.015);
  const upper=limb(new THREE.Vector3(x,.76,.015),new THREE.Vector3(x,1.02,0),.14,.17,cloth);animatedLegs.push(upper);
  mesh(new THREE.BoxGeometry(.22,.16,.2),dark,x,.72,.04);
 }
 // torso with tactical vest, shoulder plates, belt and pouches
 mesh(new THREE.CapsuleGeometry(.34,.48,5,12),cloth,0,1.28,0);
 mesh(new THREE.BoxGeometry(.57,.58,.25),fabric,0,1.32,-.055);
 mesh(new THREE.BoxGeometry(.43,.16,.28),dark,0,1.04,0);
 for(const x of [-.24,.24]){
  mesh(new THREE.SphereGeometry(.16,12,10),cloth,x,1.52,0);
  mesh(new THREE.BoxGeometry(.15,.19,.13),dark,x*.72,1.22,-.19);
 }
 mesh(new THREE.CylinderGeometry(.095,.11,.16,10),skin,0,1.66,0);
 // head, ears, hair/helmet and facial features
 mesh(new THREE.SphereGeometry(.205,16,14),skin,0,1.91,-.005);
 mesh(new THREE.SphereGeometry(.215,14,10,0,Math.PI*2,0,Math.PI*.52),dark,0,2.015,0);
 mesh(new THREE.BoxGeometry(.34,.07,.27),dark,0,1.99,-.005);
 for(const x of [-.075,.075]) mesh(new THREE.SphereGeometry(.018,8,6),glass,x,1.925,-.194);
 mesh(new THREE.BoxGeometry(.11,.035,.025),skin,0,1.86,-.195);
 // arms angled forward so both hands support the weapon
 for(const side of [-1,1]){
  const shoulder=new THREE.Vector3(side*.34,1.49,0);
  const elbow=new THREE.Vector3(side*.43,1.26,-.25);
  const wrist=new THREE.Vector3(side*.28,1.28,-.53);
  limb(shoulder,elbow,.115,.095,cloth);
  mesh(new THREE.SphereGeometry(.105,10,8),dark,elbow.x,elbow.y,elbow.z);
  limb(elbow,wrist,.085,.065,fabric);
  mesh(new THREE.SphereGeometry(.075,10,8),skin,wrist.x,wrist.y,wrist.z);
 }
 // original compact assault rifle: receiver, barrel, stock, magazine, sights and grip
 const weapon=new THREE.Group();g.add(weapon);weapon.position.set(.22,1.29,-.57);
 const part=(geo:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{
  const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;weapon.add(m);return m;
 };
 part(new THREE.BoxGeometry(.17,.16,.56),metal,0,0,-.12);
 part(new THREE.CylinderGeometry(.027,.027,.63,10),metal,0,.015,-.62).rotation.x=Math.PI/2;
 part(new THREE.BoxGeometry(.12,.12,.23),dark,0,-.13,-.12);
 part(new THREE.BoxGeometry(.11,.23,.13),dark,0,-.2,-.02);
 part(new THREE.BoxGeometry(.12,.11,.25),fabric,0,.015,.25);
 part(new THREE.BoxGeometry(.035,.06,.06),metal,0,.12,-.43);
 part(new THREE.BoxGeometry(.04,.07,.05),metal,0,.12,.02);
 g.userData.weapon=weapon;
 g.userData.animatedLegs=animatedLegs;
 g.userData.body=g.children[0];
 return g;
}
const player=createSoldier(0x3b5667,true);player.position.set(0,0,0);scene.add(player);
const bots=[];

for(let i=0;i<6;i++){
 const g=createSoldier([0x704b36,0x4d5c42,0x51475e][i%3]);
 g.position.set((Math.random()-.5)*55,0,(Math.random()-.5)*55);
 if(g.position.length()<15)g.position.x+=24;
 scene.add(g);bots.push({g,hp:100,attack:0,alive:true});
}
// Load a rigged humanoid soldier with real skeletal animation. Keep the custom mesh as a fallback.
const soldierLoader=new GLTFLoader();
const soldierMixers=[];
soldierLoader.load('https://threejs.org/examples/models/gltf/Soldier.glb',(gltf)=>{
 const source=gltf.scene;
 const attach=(actor,isLocal=false)=>{
  const humanoid=cloneSkeleton(source);
  humanoid.scale.setScalar(1.0);
  humanoid.position.set(0,0,0);
  humanoid.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  // Remove the block-built mannequin but preserve its original rifle.
  const rifle=actor.userData.weapon;
  while(actor.children.length) actor.remove(actor.children[0]);
  actor.add(humanoid);
  // Tactical backpack mounted behind the soldier's upper torso.
  const pack=new THREE.Group();const packBody=new THREE.Mesh(new THREE.BoxGeometry(.48,.55,.24),new THREE.MeshStandardMaterial({color:0x34483b,roughness:.95}));packBody.position.set(0,1.28,.2);pack.add(packBody);for(const side of [-1,1]){const strap=new THREE.Mesh(new THREE.BoxGeometry(.07,.52,.08),new THREE.MeshStandardMaterial({color:0x8a7955,roughness:1}));strap.position.set(side*.19,1.3,.055);pack.add(strap)}humanoid.add(pack);
  // Attach the rifle to the rig's right hand when the GLB exposes a hand bone.
  const hand=humanoid.getObjectByName('mixamorigRightHand')||humanoid.getObjectByName('RightHand')||humanoid.getObjectByName('rightHand');
  if(hand&&rifle){actor.remove(rifle);hand.add(rifle);rifle.position.set(.02,-.06,-.16);rifle.rotation.set(0,Math.PI,0);rifle.scale.setScalar(.72);}
  else if(rifle){actor.add(rifle);rifle.position.set(.22,1.15,-.35)}
  const mixer=new THREE.AnimationMixer(humanoid);
  const clips=gltf.animations;
  const preferred=clips.find(a=>/idle/i.test(a.name))||clips[0];
  if(preferred)mixer.clipAction(preferred).play();
  const idle=clips.find(a=>/idle/i.test(a.name))||clips[0];const walk=clips.find(a=>/walk/i.test(a.name));const run=clips.find(a=>/run/i.test(a.name));const idleAction=idle?mixer.clipAction(idle):null;if(idleAction)idleAction.play();soldierMixers.push({mixer,actor,clips,idle,walk,run,current:idleAction});
  actor.userData.humanoid=humanoid;
 };
 attach(player,true);
 for(const bot of bots)attach(bot.g,false);
},undefined,(err)=>console.warn('Rigged soldier model unavailable; procedural soldier fallback active.',err));


let yaw=0,pitch=-.18,hp=100,ammo=30,reserve=90,kills=0,elapsed=0,started=false,reloading=false;const keys:Record<string,boolean>={},touchMove:Record<string,boolean>={};const ray=new THREE.Raycaster();const clock=new THREE.Clock();
function updateCamera(dt=1){const target=new THREE.Vector3(player.position.x,player.position.y+(player.userData.crouching?1.15:1.55),player.position.z);const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));const desired=target.clone().add(new THREE.Vector3(-dir.x*6,2.05,-dir.z*6));camera.position.lerp(desired,1-Math.exp(-12*dt));camera.lookAt(target.clone().add(dir.multiplyScalar(12)))}
function movePlayer(dt){const f=(keys.KeyW?1:0)-(keys.KeyS?1:0)+(touchMove.y||0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+(touchMove.x||0);const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const v=forward.multiplyScalar(f).add(right.multiplyScalar(s));const moving=v.lengthSq()>.002;if(moving){v.normalize();const speed=player.userData.crouching?2.2:(keys.ShiftLeft||touchMove.sprint?7.8:4.8);const step=v.multiplyScalar(speed*dt);const next=player.position.clone().add(step);const box=new THREE.Box3(new THREE.Vector3(next.x-.32,.05,next.z-.32),new THREE.Vector3(next.x+.32,1.9,next.z+.32));if(!obstacles.some(o=>o.intersectsBox(box)))player.position.copy(next);player.rotation.y=Math.atan2(-v.x,-v.z)}player.userData.moving=moving;player.userData.moveSpeed=moving?(keys.ShiftLeft||touchMove.sprint?10.5:6.6):0;player.position.x=THREE.MathUtils.clamp(player.position.x,-100,100);player.position.z=THREE.MathUtils.clamp(player.position.z,-100,100)}
function shoot(){
 if(!started||hp<=0||reloading)return;
 if(ammo<=0){say('OUT OF AMMO — RELOAD');return}
 ammo--;
 document.querySelector('#ammo')!.textContent=String(ammo+' / '+reserve);
 const origin=camera.position.clone();
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);
 ray.set(origin,dir);
 const living=bots.filter(b=>b.alive);
 const hits=ray.intersectObjects(living.map(b=>b.g),true);
 if(hits.length&&hits[0].distance<65){
  let node=hits[0].object;
  const bot=living.find(b=>{let p=node;while(p){if(p===b.g)return true;p=p.parent}return false});
  if(bot){
   bot.hp-=50;
   if(bot.hp<=0){
    bot.alive=false;const fallen=bot.g.position.clone();scene.remove(bot.g);createWreck(fallen.x,fallen.z);kills++;
    document.querySelector('#kills')!.textContent=String(kills);
    document.querySelector('#alive')!.textContent=String(Math.max(1,bots.filter(b=>b.alive).length+1));
    say('TARGET ELIMINATED');
   }
  }
 }
}
function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;say('RELOADING');setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;document.querySelector('#ammo').textContent=ammo+' / '+reserve;say('')} ,1300)}
function say(t:string){document.querySelector('#message')!.textContent=t}
(document.querySelector('#fire') as HTMLButtonElement).onclick=shoot;(document.querySelector('#mobileFire') as HTMLButtonElement).onclick=shoot;(document.querySelector('#reload') as HTMLButtonElement).onclick=reload;
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR')reload()});document.addEventListener('keyup',e=>keys[e.code]=false);
const stick=document.getElementById('joystick');const knob=document.getElementById('stickKnob');let stickPointer:number|null=null;if(stick&&knob){const resetStick=()=>{touchMove.x=0;touchMove.y=0;knob.style.transform='translate(0px,0px)';stickPointer=null};stick.addEventListener('pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e)});stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);function moveStick(e:PointerEvent){const r=stick!.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,lim=r.width*.34,len=Math.hypot(dx,dy)||1,k=Math.min(1,lim/len),x=dx*k,y=dy*k;touchMove.x=x/lim;touchMove.y=-y/lim;knob!.style.transform=`translate(${x}px,${y}px)`}}const sprintBtn=document.getElementById('sprintBtn');sprintBtn?.addEventListener('pointerdown',e=>{e.preventDefault();touchMove.sprint=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>sprintBtn?.addEventListener(ev,()=>touchMove.sprint=false));const crouchBtn=document.getElementById('crouchBtn');crouchBtn?.addEventListener('click',()=>{player.userData.crouching=!player.userData.crouching;crouchBtn.textContent=player.userData.crouching?'STAND':'CROUCH'});
let dragging=false,lastX=0,lastY=0;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&started){renderer.domElement.requestPointerLock?.()}else{dragging=true;lastX=e.clientX;lastY=e.clientY}});document.addEventListener('pointerup',()=>dragging=false);document.addEventListener('pointermove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.003;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.003,-.65,.35)}else if(dragging){yaw-=(e.clientX-lastX)*.006;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.004,-.65,.35);lastX=e.clientX;lastY=e.clientY}});
(document.querySelector('#startBtn') as HTMLButtonElement).onclick=()=>{started=true;(document.querySelector('#start') as HTMLElement).style.display='none';say('ELIMINATE HOSTILES')};
let medKits=2;document.querySelector('#slotMed')?.addEventListener('click',()=>{if(medKits>0&&hp<100){medKits--;hp=Math.min(100,hp+35);document.querySelector('#hp')!.textContent=String(hp);(document.querySelector('#healthbar') as HTMLElement).style.width=hp+'%';say('MED KIT USED')}else say(medKits<=0?'NO MED KITS':'HEALTH FULL')});document.querySelectorAll<HTMLButtonElement>('.slot').forEach(slot=>slot.addEventListener('click',()=>{document.querySelectorAll('.slot').forEach(x=>x.classList.remove('active'));slot.classList.add('active')}));
function updateWorldHUD(){
 const compass=document.getElementById('compass');
 if(compass){const deg=((THREE.MathUtils.radToDeg(yaw)%360)+360)%360;const dirs=['N','NE','E','SE','S','SW','W','NW'];compass.textContent=dirs[Math.round(deg/45)%8]+'  ·  '+String(Math.round(deg)).padStart(3,'0')+'°'}
 const map=document.getElementById('minimapCanvas') as HTMLCanvasElement|null;
 if(map){const ctx=map.getContext('2d');if(ctx){const w=map.width,h=map.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#657d58';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#c6c1a6';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(w*.5,0);ctx.lineTo(w*.5,h);ctx.moveTo(0,h*.5);ctx.lineTo(w,h*.5);ctx.stroke();ctx.fillStyle='#b6a18a';for(const p of [[.27,.24],[.72,.3],[.32,.72],[.76,.72]])ctx.fillRect(w*p[0]-5,h*p[1]-4,10,8);ctx.strokeStyle='#42d7ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w/2,h/2,Math.max(12,zoneRadius*1.05),0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(w/2,h/2,4,0,Math.PI*2);ctx.fill();}}
}
let lastFrameAt=performance.now(),frameAverage=16.7,adaptiveScale=1,perfFrameCount=0;function tick(){requestAnimationFrame(tick);const now=performance.now(),frameMs=now-lastFrameAt;lastFrameAt=now;frameAverage=frameAverage*.9+frameMs*.1;if(++perfFrameCount%30===0){const nextScale=frameAverage>12?Math.max(.72,adaptiveScale-.08):frameAverage<7.5?Math.min(1,adaptiveScale+.04):adaptiveScale;if(Math.abs(nextScale-adaptiveScale)>.001){adaptiveScale=nextScale;renderer.setPixelRatio(Math.min(devicePixelRatio*adaptiveScale,1.25));renderer.setSize(innerWidth,innerHeight,false)}}const dt=Math.min(clock.getDelta(),.033);for(const actor of [player,...bots.map(b=>b.g)]){if(actor.userData.animatedLegs?.length&&!actor.userData.humanoid){const phase=elapsed* (actor===player?9:7);const amp=actor===player&&player.userData.moving?.42:.0;actor.userData.animatedLegs.forEach((leg:THREE.Mesh,index:number)=>{leg.rotation.x=Math.sin(phase+(index%2)*Math.PI)*amp})}}for(const item of soldierMixers){item.mixer.update(dt);const moving=item.actor===player?player.userData.moving:false;const sprint=item.actor===player?player.userData.moveSpeed>8:false;const desired=moving?(sprint?item.run:item.walk):item.idle;if(desired&&item.current?.getClip()!==desired){const next=item.mixer.clipAction(desired);next.reset().play();item.current?.crossFadeTo(next,.18,true);item.current=next;}}if(started&&hp>0){elapsed+=dt;let mm=String(Math.floor(elapsed/60)).padStart(2,'0'),ss=String(Math.floor(elapsed%60)).padStart(2,'0');document.querySelector('#time')!.textContent=String(mm+':'+ss);movePlayer(dt);updateWorldHUD();for(const b of bots){if(!b.alive)continue;const d=b.g.position.distanceTo(player.position);if(d>2.2){const chase=new THREE.Vector3(player.position.x,0,player.position.z).sub(b.g.position).normalize();b.g.position.addScaledVector(chase,2.35*dt);b.g.rotation.y=Math.atan2(-chase.x,-chase.z)}else{b.attack+=dt;if(b.attack>1.4){hp=Math.max(0,hp-5);b.attack=0;document.querySelector('#hp')!.textContent=String(hp);(document.querySelector('#healthbar') as HTMLElement).style.width=hp+'%';if(hp<=0)say('YOU ARE DOWN · RESTART TO TRY AGAIN')}}}updateCamera(dt)}renderer.render(scene,camera)}
updateCamera();tick();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.25))});