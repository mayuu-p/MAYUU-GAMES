// @ts-nocheck
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { gameSettings, saveGameSettings } from './settings';
import './dual-mobile';
const root=document.querySelector('#game');
const bootStatus=document.createElement('div');
bootStatus.id='graphicsStatus';
bootStatus.textContent='INITIALIZING 3D GRAPHICS…';
bootStatus.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;padding:10px 14px;border:1px solid #8de3ff66;border-radius:10px;background:#07131de8;color:#c9f5ff;font:700 11px system-ui;letter-spacing:.12em;pointer-events:none';
document.body.appendChild(bootStatus);
function graphicsStatus(message,failed=false){
 bootStatus.textContent=message;
 bootStatus.style.color=failed?'#ffb5ae':'#c9f5ff';
 bootStatus.style.borderColor=failed?'#ff6b5f':'#8de3ff66';
 if(!failed)setTimeout(()=>{if(bootStatus.isConnected)bootStatus.remove()},1800);
}
window.addEventListener('error',event=>graphicsStatus('GAME ERROR · '+String(event.message||'UNKNOWN').slice(0,90),true));
window.addEventListener('unhandledrejection',event=>graphicsStatus('GAME LOAD ERROR · '+String(event.reason?.message||event.reason||'UNKNOWN').slice(0,90),true));
if(!root)throw new Error('Game canvas root #game was not found');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8bb6c5);scene.fog=new THREE.Fog(0x8bb6c5,110,320);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,300);
const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'default',stencil:false,depth:true,preserveDrawingBuffer:false});renderer.setPixelRatio(Math.min(devicePixelRatio*(gameSettings.renderScale/100),1));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.setClearColor(0x8bb6c5,1);renderer.setSize(innerWidth,innerHeight);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1;touch-action:none;background:transparent;pointer-events:auto;';renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);root.style.background='transparent';root.style.pointerEvents='none';(window as any).__mayuuGameBooted=true;graphicsStatus('3D ENGINE ONLINE');renderer.domElement.addEventListener('webglcontextlost',(event)=>{event.preventDefault();say('GRAPHICS PAUSED — RELOADING SCENE');});renderer.domElement.addEventListener('webglcontextrestored',()=>{say('GRAPHICS RESTORED');renderer.setSize(innerWidth,innerHeight);});
scene.add(new THREE.HemisphereLight(0xd9f4ff,0x34452e,2));
// Procedural positional-free audio: initialized only after a real user gesture for browser autoplay compliance.
let gameAudio:AudioContext|null=null,lastFootstepAt=0,lastEngineAt=0;
let ambienceGain:GainNode|null=null,ambienceSource:AudioBufferSourceNode|null=null;
function initGameAudio(){
 if(gameAudio)return;
 const AudioCtor=(window as any).AudioContext||(window as any).webkitAudioContext;
 if(!AudioCtor)return;
 gameAudio=new AudioCtor();
}
function startAmbientAudio(){
 if(!gameAudio||ambienceSource)return;
 const size=gameAudio.sampleRate*2,buffer=gameAudio.createBuffer(1,size,gameAudio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*.22;
 const source=gameAudio.createBufferSource(),filter=gameAudio.createBiquadFilter(),gain=gameAudio.createGain();
 source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=260;
 gain.gain.value=(Number((gameSettings as any).ambienceVolume??24)/100)*.045;
 source.connect(filter);filter.connect(gain);gain.connect(gameAudio.destination);source.start();
 ambienceSource=source;ambienceGain=gain;
}
window.addEventListener('mayuu-settings-change',()=>{if(ambienceGain)ambienceGain.gain.setTargetAtTime((Number((gameSettings as any).ambienceVolume??24)/100)*.045,gameAudio!.currentTime,.12)});
function playGameSound(kind:string){
 if(!gameAudio||gameAudio.state!=='running')return;
 const now=gameAudio.currentTime,osc=gameAudio.createOscillator(),gain=gameAudio.createGain();
 const settingsGain=Number((gameSettings as any).sfxVolume??70)/100;
 const volume=Math.max(0,Math.min(1,settingsGain));
 const presets:any={shot:[kind==='shot'?115:kind==='footstep'?68:kind==='engine'?52:180,kind==='shot'?.055:kind==='footstep'?.035:.09],reload:[420,.12],hit:[720,.07],footstep:[72,.04],engine:[48,.08],water:[240,.06]};
 const [frequency,duration]=presets[kind]||[180,.06];
 osc.type=kind==='shot'?'sawtooth':kind==='footstep'?'triangle':'sine';
 osc.frequency.setValueAtTime(frequency,now);
 osc.frequency.exponentialRampToValueAtTime(Math.max(30,frequency*.42),now+duration);
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*(kind==='shot'?.18:.075)),now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
 osc.connect(gain);gain.connect(gameAudio.destination);osc.start(now);osc.stop(now+duration+.015);
}
document.addEventListener('pointerdown',()=>{initGameAudio();gameAudio?.resume().catch(()=>{})},{once:true,capture:true});
document.addEventListener('keydown',()=>{initGameAudio();gameAudio?.resume().catch(()=>{})},{once:true,capture:true});
const sun=new THREE.DirectionalLight(0xffd9ad,2.35);sun.position.set(-35,70,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;sun.shadow.camera.near=1;sun.shadow.camera.far=190;sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;scene.add(sun);
const mat=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
function terrainNoise(x:number,z:number){
 const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,smooth=(v:number)=>v*v*(3-2*v);
 const hash=(a:number,b:number)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
 const a=hash(ix,iz),b=hash(ix+1,iz),d=hash(ix,iz+1),e=hash(ix+1,iz+1),u=smooth(fx),v=smooth(fz);
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,u),THREE.MathUtils.lerp(d,e,u),v)*2-1;
}
function terrainHeightAt(x:number,z:number){
 const settlement=Math.hypot(x,z);
 if(settlement<62||Math.abs(x)<8||Math.abs(x+43)<5||Math.abs(x-43)<5)return 0;
 const fade=THREE.MathUtils.smoothstep(settlement,58,82);
 return (terrainNoise(x*.012,z*.012)*9+terrainNoise(x*.045+31,z*.045-17)*2.8+1.35*Math.sin(x*.042)*Math.cos(z*.038)+.62*Math.sin((x+z)*.075))*fade;
}
const groundGeometry=new THREE.PlaneGeometry(300,300,120,120);
const groundPositions=groundGeometry.attributes.position;
for(let i=0;i<groundPositions.count;i++)groundPositions.setZ(i,terrainHeightAt(groundPositions.getX(i),-groundPositions.getY(i)));
groundGeometry.computeVertexNormals();
const ground=new THREE.Mesh(groundGeometry,new THREE.MeshStandardMaterial({color:0x526d4b,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
// Deterministic 96m terrain tiles stream around the player beyond the original island.
const terrainChunkSize=96,terrainChunks=new Map<string,THREE.Group>();
function createTerrainChunk(cx:number,cz:number){
 const group=new THREE.Group();group.name=`terrain-${cx}-${cz}`;group.position.set(cx*terrainChunkSize,0,cz*terrainChunkSize);
 const geo=new THREE.PlaneGeometry(terrainChunkSize,terrainChunkSize,32,32),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){const wx=group.position.x+pos.getX(i),wz=group.position.z-pos.getY(i);pos.setZ(i,terrainHeightAt(wx,wz))}geo.computeVertexNormals();
 const colors=new Float32Array(pos.count*3),grass=new THREE.Color(0x536d4b),rock=new THREE.Color(0x77786e),snow=new THREE.Color(0xd5dadd);for(let i=0;i<pos.count;i++){const h=pos.getZ(i),blend=THREE.MathUtils.smoothstep(h,7,15),white=THREE.MathUtils.smoothstep(h,16,23),color=grass.clone().lerp(rock,blend).lerp(snow,white);colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b}geo.setAttribute('color',new THREE.BufferAttribute(colors,3));const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1}));mesh.rotation.x=-Math.PI/2;mesh.receiveShadow=true;group.add(mesh);
 const seed=(a:number,b:number)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
 const trunkGeo=new THREE.CylinderGeometry(.16,.25,2.1,6),crownGeo=new THREE.ConeGeometry(1.25,3.2,7),trunkMat=new THREE.MeshStandardMaterial({color:0x59432c}),crownMat=new THREE.MeshStandardMaterial({color:0x31563a});
 for(let i=0;i<14;i++){const lx=(seed(cx*31+i,cz*17+i)-.5)*86,lz=(seed(cx*13+i+8,cz*29+i)-.5)*86,wx=group.position.x+lx,wz=group.position.z+lz;if(Math.hypot(wx,wz)<165)continue;const tree=new THREE.Group();tree.position.set(lx,terrainHeightAt(wx,wz),lz);const trunk=new THREE.Mesh(trunkGeo,trunkMat);trunk.position.y=1.05;trunk.castShadow=true;tree.add(trunk);const crown=new THREE.Mesh(crownGeo,crownMat);crown.position.y=3.05;crown.castShadow=true;tree.add(crown);group.add(tree)}
 return group;
}
function updateInfiniteTerrainChunks(){
 const pcx=Math.floor(player.position.x/terrainChunkSize),pcz=Math.floor(player.position.z/terrainChunkSize),keep=new Set<string>();
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const cx=pcx+dx,cz=pcz+dz,x0=cx*terrainChunkSize-48,x1=cx*terrainChunkSize+48,z0=cz*terrainChunkSize-48,z1=cz*terrainChunkSize+48;if(!(x0>=150||x1<=-150||z0>=150||z1<=-150))continue;const key=`${cx}:${cz}`;keep.add(key);if(!terrainChunks.has(key)){const tile=createTerrainChunk(cx,cz);terrainChunks.set(key,tile);scene.add(tile)}}
 for(const [key,tile] of terrainChunks){if(!keep.has(key)){scene.remove(tile);tile.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});terrainChunks.delete(key)}}
}
const grid=new THREE.GridHelper(300,60,0x6c8860,0x607c55);grid.position.y=-.1;grid.material.transparent=true;grid.material.opacity=.15;scene.add(grid);
const obstacles=[];function box(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);scene.add(m);obstacles.push(new THREE.Box3().setFromObject(m));return m}
for(let i=0;i<22;i++){let x=(Math.random()-.5)*150,z=(Math.random()-.5)*150;if(Math.hypot(x,z)<18)continue;let w=4+Math.random()*7,h=2+Math.random()*5,d=4+Math.random()*7;box(x,h/2,z,w,h,d,[0x78847e,0x8a806d,0x65777b][i%3]);}
const treePositions:{x:number;z:number;scale:number;turn:number}[]=[];
for(let i=0;i<65;i++){const x=(Math.random()-.5)*190,z=(Math.random()-.5)*190;if(Math.hypot(x,z)<22)continue;treePositions.push({x,z,scale:.78+Math.random()*.62,turn:Math.random()*Math.PI*2})}
for(const [x,z] of [[-16,-12],[17,-19],[-19,-32],[20,-43],[-34,-22],[32,-30]])treePositions.push({x,z,scale:.9+Math.random()*.25,turn:Math.random()*Math.PI*2});
const treeTrunkGeo=new THREE.CylinderGeometry(.22,.34,2.7,7),treeCrownGeo=new THREE.IcosahedronGeometry(1.75,1),treeTopGeo=new THREE.ConeGeometry(1.25,2.7,7);
const treeTrunks=new THREE.InstancedMesh(treeTrunkGeo,mat(0x59432c),treePositions.length);
const treeCrowns=new THREE.InstancedMesh(treeCrownGeo,mat(0x315b3b),treePositions.length);
const treeTops=new THREE.InstancedMesh(treeTopGeo,mat(0x244a32),treePositions.length);
const treeDummy=new THREE.Object3D();
treePositions.forEach((p,i)=>{
 treeDummy.position.set(p.x,1.35*p.scale,p.z);treeDummy.rotation.set(0,p.turn,0);treeDummy.scale.setScalar(p.scale);treeDummy.updateMatrix();treeTrunks.setMatrixAt(i,treeDummy.matrix);
 treeDummy.position.set(p.x,3.05*p.scale,p.z);treeDummy.scale.set(p.scale*1.12,p.scale*1.18,p.scale*1.12);treeDummy.updateMatrix();treeCrowns.setMatrixAt(i,treeDummy.matrix);
 treeDummy.position.set(p.x,4.25*p.scale,p.z);treeDummy.scale.setScalar(p.scale);treeDummy.updateMatrix();treeTops.setMatrixAt(i,treeDummy.matrix);
 obstacles.push(new THREE.Box3(new THREE.Vector3(p.x-.42*p.scale,0,p.z-.42*p.scale),new THREE.Vector3(p.x+.42*p.scale,2.8*p.scale,p.z+.42*p.scale)));
});
treeTrunks.instanceMatrix.needsUpdate=true;treeCrowns.instanceMatrix.needsUpdate=true;treeTops.instanceMatrix.needsUpdate=true;
scene.add(treeTrunks,treeCrowns,treeTops);
// distant ridges
for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(12+Math.random()*10,18+Math.random()*18,5),mat(0x637e7b));m.position.set((Math.random()-.5)*220,6,-90-Math.random()*30);scene.add(m)}

// Original battle-royale island: roads, compound buildings, fences, loot and a visible safe-zone boundary.
const mapGroup=new THREE.Group();scene.add(mapGroup);
const roadMat=new THREE.MeshPhysicalMaterial({color:0x252c30,roughness:.24,metalness:.18,clearcoat:.8,clearcoatRoughness:.16});const concrete=mat(0xaaa99a), roofMat=mat(0x6d5143), trimMat=mat(0x3d484b), glassMat=new THREE.MeshPhysicalMaterial({color:0x6d9aa5,roughness:.12,metalness:.28,transparent:true,opacity:.78,clearcoat:1});
function road(x,z,w,d){const r=new THREE.Mesh(new THREE.BoxGeometry(w,.035,d),roadMat);r.position.set(x,-.07,z);mapGroup.add(r);const dashMat=mat(0xd7cda5);for(let t=-d/2+3;t<d/2-1;t+=7){const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.045,2.8),dashMat);dash.position.set(x,.0,z+t);mapGroup.add(dash)}}
road(0,0,8,190);road(-43,-18,6,90);road(43,22,6,90);
// Curved mountain route built from a Catmull-Rom spline and draped over the procedural terrain.
const mountainRoadCurve=new THREE.CatmullRomCurve3([[92,0,110],[126,0,145],[165,0,158],[205,0,190],[250,0,235],[305,0,255],[360,0,300],[430,0,340]].map(([x,y,z])=>new THREE.Vector3(x,terrainHeightAt(x,z)+.08,z)));
const roadVertices:number[]=[],roadIndices:number[]=[];
for(let i=0;i<=220;i++){const t=i/220,p=mountainRoadCurve.getPoint(t),tan=mountainRoadCurve.getTangent(t),side=new THREE.Vector3(tan.z,0,-tan.x).normalize();for(const sign of [-1,1]){const x=p.x+side.x*3.4*sign,z=p.z+side.z*3.4*sign;roadVertices.push(x,terrainHeightAt(x,z)+.09,z)}if(i<220){const a=i*2;roadIndices.push(a,a+1,a+2,a+1,a+3,a+2)}}
const mountainRoadGeo=new THREE.BufferGeometry();mountainRoadGeo.setAttribute('position',new THREE.Float32BufferAttribute(roadVertices,3));mountainRoadGeo.setIndex(roadIndices);mountainRoadGeo.computeVertexNormals();const mountainRoad=new THREE.Mesh(mountainRoadGeo,roadMat);mountainRoad.receiveShadow=true;scene.add(mountainRoad);
function house(x,z,w=12,d=10,h=5){
 const g=new THREE.Group();g.position.set(x,0,z);mapGroup.add(g);
 // Collision is attached to the actual wall segments below, leaving the doorway opening traversable.
 const addWall=(sx,sy,sz,px,py,pz,material=concrete)=>{
  const wall=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);wall.position.set(px,py,pz);wall.castShadow=true;wall.receiveShadow=true;g.add(wall);
  if(material===concrete)obstacles.push(new THREE.Box3().setFromObject(wall));
  return wall;
 };
 const trim=mat(0x51483b),frame=mat(0x353e40),glass=new THREE.MeshStandardMaterial({color:0x79aeb9,roughness:.18,metalness:.2,emissive:0x152c34});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(w,.22,d),mat(0x827d70));floor.position.y=.02;floor.receiveShadow=true;g.add(floor);
 addWall(w,h,.32,0,h/2,-d/2);addWall(.32,h,d,-w/2,h/2,0);addWall(.32,h,d,w/2,h/2,0);
 const doorW=1.65,doorH=2.35;
 addWall((w-doorW)/2,h,.32,-(w+doorW)/4,h/2,d/2);
 addWall((w-doorW)/2,h,.32,(w+doorW)/4,h/2,d/2);
 addWall(doorW,.5,.32,0,h-.25,d/2);
 const door=new THREE.Mesh(new THREE.BoxGeometry(doorW-.12,doorH,.13),trim);door.position.set(0,doorH/2,d/2+.12);g.add(door);
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,8,8),mat(0xc5a76b));knob.position.set(.58,1.12,d/2+.21);g.add(knob);
 // A pitched two-panel roof reads as a real roof silhouette instead of a flat slab.
 const roofPanel=(side)=>{
  const panel=new THREE.Mesh(new THREE.BoxGeometry(w+1,.22,d*.58),roofMat);
  panel.position.set(0,h+.72,side*d*.235);panel.rotation.x=side*.34;panel.castShadow=true;g.add(panel);
 };
 roofPanel(-1);roofPanel(1);
 const ridge=new THREE.Mesh(new THREE.BoxGeometry(w+1,.2,.24),trim);ridge.position.set(0,h+1.02,0);g.add(ridge);
 // Front and side windows with frames, sills and visible glass.
 for(const side of [-1,1]){
  const win=new THREE.Mesh(new THREE.BoxGeometry(.09,1.25,1.85),glass);win.position.set(side*(w/2+.025),h*.58,0);g.add(win);
  for(const yy of [h*.58-.68,h*.58+.68]){
   const sill=new THREE.Mesh(new THREE.BoxGeometry(.16,.09,2.05),frame);sill.position.set(side*(w/2+.08),yy,0);g.add(sill);
  }
  const vertical=new THREE.Mesh(new THREE.BoxGeometry(.12,1.42,.1),frame);vertical.position.set(side*(w/2+.08),h*.58,0);g.add(vertical);
 }
 for(const wx of [-w*.27,w*.27]){
  const pane=new THREE.Mesh(new THREE.BoxGeometry(1.55,1.2,.07),glass);pane.position.set(wx,h*.62,d/2+.025);g.add(pane);
  for(const dx of [-.82,.82]){
   const jamb=new THREE.Mesh(new THREE.BoxGeometry(.1,1.42,.13),frame);jamb.position.set(wx+dx,h*.62,d/2+.06);g.add(jamb);
  }
  const cross=new THREE.Mesh(new THREE.BoxGeometry(1.75,.1,.13),frame);cross.position.set(wx,h*.62,d/2+.06);g.add(cross);
 }
 const porch=new THREE.Mesh(new THREE.BoxGeometry(3.6,.2,2),trim);porch.position.set(0,1.15,d/2+1);g.add(porch);
 for(const sx of [-1,1]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.16,2.4,.16),concrete);post.position.set(sx*1.55,.1,d/2+1.8);g.add(post);
 }
 const step=new THREE.Mesh(new THREE.BoxGeometry(2.2,.18,.65),concrete);step.position.set(0,.08,d/2+2.25);g.add(step);
}
[[-22,-35,13,11,5],[-42,-50,15,12,6],[28,-42,12,10,5],[48,-30,14,12,6],[-30,36,15,12,5],[35,45,13,11,5],[5,-68,18,14,7]].forEach(a=>house(...a));

// Spawn-side village landmarks placed inside the initial third-person camera view.
house(-9,-18,12,10,5.2);
house(11,-31,14,11,5.8);
house(-25,-48,16,12,6);
road(0,-27,7,58);
// Spawn-side trees are included in the instanced forest above.


// Expanded island scenery: fenced compounds, roadside lamps, rocks and a small water feature.
const detailGroup=new THREE.Group();scene.add(detailGroup);
const fenceMat=mat(0x756d5c), poleMat=mat(0x41494a), lampMat=new THREE.MeshStandardMaterial({color:0xffe7a8,emissive:0xffc76a,emissiveIntensity:1.25});
function fenceLine(x1,z1,x2,z2,segments=12){
 const dx=(x2-x1)/segments,dz=(z2-z1)/segments;
 for(let i=0;i<=segments;i++){
  const x=x1+dx*i,z=z1+dz*i;
  const post=new THREE.Mesh(new THREE.BoxGeometry(.13,1.25,.13),fenceMat);post.position.set(x,.62,z);detailGroup.add(post);
 }
 for(const y of [.38,.92]){
  const rail=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz)+0.02,.09,.09),fenceMat);
  rail.position.set((x1+x2)/2,y,(z1+z2)/2);rail.rotation.y=Math.atan2(x2-x1,z2-z1);detailGroup.add(rail);
 }
}
fenceLine(-54,-58,-27,-58,9);fenceLine(-54,-58,-54,-37,7);fenceLine(28,31,55,31,9);fenceLine(55,31,55,57,8);
for(const [x,z] of [[-16,-18],[16,-55],[55,-4],[-57,40],[14,65],[-68,-8],[68,65]]){
 const pole=new THREE.Group();pole.position.set(x,0,z);detailGroup.add(pole);
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,5.4,7),poleMat);shaft.position.y=2.7;pole.add(shaft);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.35,.09,.1),poleMat);arm.position.set(.55,5.25,0);pole.add(arm);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.17,8,8),lampMat);bulb.position.set(1.12,5.12,0);pole.add(bulb);
 const glow=new THREE.PointLight(0xffd58b,.65,12);glow.position.copy(bulb.position);pole.add(glow);
}
const rockMat=mat(0x77796d),rockDark=mat(0x555f58);
for(let i=0;i<95;i++){
 const x=(Math.random()-.5)*190,z=(Math.random()-.5)*190;
 if(Math.hypot(x,z)<14)continue;
 const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+Math.random()*1.1,0),i%3?rockMat:rockDark);
 rock.position.set(x,.15+Math.random()*.25,z);rock.scale.y=.45+Math.random()*.55;rock.rotation.set(Math.random(),Math.random()*6.28,Math.random());detailGroup.add(rock);
}
const pondMaterial=new THREE.MeshPhysicalMaterial({color:0x397f91,roughness:.12,metalness:.28,transparent:true,opacity:.9,clearcoat:1,clearcoatRoughness:.08});const pond=new THREE.Mesh(new THREE.CircleGeometry(10,48),pondMaterial);
pond.rotation.x=-Math.PI/2;pond.position.set(69,-.055,-65);pond.receiveShadow=true;detailGroup.add(pond);
const pondUniforms={uTime:{value:0}};
pondMaterial.onBeforeCompile=(shader)=>{shader.uniforms.uTime=pondUniforms.uTime;shader.vertexShader='uniform float uTime;\\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\n transformed.z += sin(position.x*2.1 + uTime*1.7)*0.035 + cos(position.y*2.7-uTime*1.2)*0.025;');};
const shore=new THREE.Mesh(new THREE.RingGeometry(10,11.5,48),mat(0x8a866c));shore.rotation.x=-Math.PI/2;shore.position.set(69,-.045,-65);detailGroup.add(shore);

// Partition static compound scenery into spatial cells. Cells are culled as a unit
// while their collision volumes remain registered, so hidden scenery never becomes a wall bypass.
function chunkStaticGroup(parent:THREE.Group,cellSize=48){
 parent.updateMatrixWorld(true);
 const source=[...parent.children],cells=new Map<string,THREE.Group>();
 for(const object of source){
  const worldPos=new THREE.Vector3();object.getWorldPosition(worldPos);
  const cx=Math.floor(worldPos.x/cellSize)*cellSize+cellSize/2;
  const cz=Math.floor(worldPos.z/cellSize)*cellSize+cellSize/2;
  const key=`${cx}:${cz}`;
  let cell=cells.get(key);
  if(!cell){cell=new THREE.Group();cell.name=`world-cell-${key}`;cell.position.set(cx,0,cz);parent.add(cell);cells.set(key,cell);parent.updateMatrixWorld(true)}
  cell.attach(object);
 }
}
chunkStaticGroup(mapGroup);
chunkStaticGroup(detailGroup);
const crateMat=mat(0x94703b), crateDark=mat(0x493a2b), lootItems=[];
function createLoot(x,z,type='SUPPLY'){
 const g=new THREE.Group();g.position.set(x,.05,z);scene.add(g);
 const base=new THREE.Mesh(new THREE.BoxGeometry(1.25,.8,1),crateMat);base.position.y=.4;base.castShadow=true;g.add(base);
 for(let y of [.12,.4,.68]){const band=new THREE.Mesh(new THREE.BoxGeometry(1.28,.08,1.03),crateDark);band.position.y=y;g.add(band)}
 const glow=new THREE.PointLight(0xffc45b,1.5,5);glow.position.y=1.3;g.add(glow);
 const tag=new THREE.Mesh(new THREE.BoxGeometry(.48,.2,.035),mat(0xe8b94f));tag.position.set(0,.43,-.52);g.add(tag);
 lootItems.push({g,type,taken:false});return g;
}
[[-5,-8,'SUPPLY'],[7,-22,'AMMO'],[-27,-28,'MEDKIT'],[24,10,'ARMOR'],[42,36,'GLOO'],[-46,20,'AMMO'],[8,54,'SUPPLY'],[17,-46,'MEDKIT'],[-55,4,'GLOO'],[55,52,'ARMOR'],[14,12,'GRENADE'],[13,-9,'OPTIC'],[-38,12,'MUZZLE'],[52,-4,'GRIP'],[-61,-18,'MAGAZINE']].forEach(p=>createLoot(p[0],p[1],p[2]));
function createWreck(x,z){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.random()*6.28;scene.add(g);const body=new THREE.Mesh(new THREE.BoxGeometry(1.1,.45,1.7),mat(0x4c554b));body.position.y=.48;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),mat(0x9b7259));head.position.set(0,.72,-.72);g.add(head);for(const sx of [-.48,.48])for(const sz of [-.55,.55]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.65),mat(0x333b35));leg.position.set(sx,.2,sz);g.add(leg)}}
createWreck(-14,-12);createWreck(32,8);
let zoneRadius=72;const zoneRing=new THREE.Mesh(new THREE.TorusGeometry(zoneRadius,.22,8,128),new THREE.MeshBasicMaterial({color:0x36c9ff,transparent:true,opacity:.85}));zoneRing.rotation.x=Math.PI/2;zoneRing.position.y=.22;scene.add(zoneRing);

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
const player=createSoldier(0x3b5667,true);player.position.set(0,0,0);player.userData.onGround=true;scene.add(player);

let vehicleState:any={driving:false,speed:0,yaw:0,suspension:0,steer:0,health:100,lastImpactAt:0};
const vehicleControls:any={up:false,down:false,left:false,right:false};
const jeep=new THREE.Group();jeep.position.set(0,0,27);jeep.visible=true;scene.add(jeep);
const jeepBody=new THREE.Mesh(new THREE.BoxGeometry(2.05,.62,3.35),new THREE.MeshPhysicalMaterial({color:0x344c3c,roughness:.23,metalness:.72,clearcoat:1,clearcoatRoughness:.12}));jeepBody.position.y=.78;jeepBody.castShadow=true;jeepBody.receiveShadow=true;jeep.add(jeepBody);
const jeepCabin=new THREE.Mesh(new THREE.BoxGeometry(1.72,.9,1.62),new THREE.MeshPhysicalMaterial({color:0x6d8790,roughness:.08,metalness:.2,transparent:true,opacity:.48,transmission:.25,clearcoat:1}));jeepCabin.position.set(0,1.48,-.12);jeep.add(jeepCabin);
const jeepNose=new THREE.Mesh(new THREE.BoxGeometry(1.92,.28,.62),new THREE.MeshPhysicalMaterial({color:0x222a27,roughness:.2,metalness:.78,clearcoat:.85}));jeepNose.position.set(0,.95,-1.72);jeepNose.castShadow=true;jeep.add(jeepNose);
const jeepWheels:THREE.Mesh[]=[];
const wheelSpring:any[]=[];
for(const x of [-1.03,1.03])for(const z of [-1.05,1.05]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.22,14),mat(0x15191b));w.rotation.z=Math.PI/2;w.position.set(x,.48,z);jeep.add(w);jeepWheels.push(w);wheelSpring.push({x,z,compression:.48,velocity:0,ground:0})}
const jeepSmoke=new THREE.Mesh(new THREE.SphereGeometry(.42,10,8),new THREE.MeshBasicMaterial({color:0x252b2d,transparent:true,opacity:.22,depthWrite:false}));
jeepSmoke.position.set(0,2.15,.95);jeepSmoke.visible=false;jeep.add(jeepSmoke);
const vehicleHealthHud=document.createElement('div');vehicleHealthHud.id='vehicleHealthHud';vehicleHealthHud.textContent='VEHICLE · 100%';vehicleHealthHud.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:25;padding:7px 12px;border-radius:9px;background:#071923dc;color:#dffaff;font:800 11px system-ui;letter-spacing:.08em;display:none;pointer-events:none';document.body.appendChild(vehicleHealthHud);
const vehicleButton=document.createElement('button');vehicleButton.className='moveAction vehicleButton';vehicleButton.id='vehicleBtn';vehicleButton.textContent='DRIVE';vehicleButton.style.display='none';vehicleButton.setAttribute('aria-label','Enter nearby vehicle');document.querySelector('.touchRight')?.appendChild(vehicleButton);
const vehicleDpad=document.createElement('div');vehicleDpad.id='vehicleDpad';vehicleDpad.className='vehicle-dpad';vehicleDpad.setAttribute('aria-label','Vehicle driving controls');
vehicleDpad.innerHTML='<button type="button" data-car="up" aria-label="Accelerate">▲</button><button type="button" data-car="left" aria-label="Steer left">◀</button><button type="button" data-car="down" aria-label="Brake and reverse">▼</button><button type="button" data-car="right" aria-label="Steer right">▶</button>';
document.body.appendChild(vehicleDpad);
vehicleDpad.querySelectorAll('[data-car]').forEach((button:any)=>{const direction=button.dataset.car;const release=()=>{vehicleControls[direction]=false;button.classList.remove('pressed')};button.addEventListener('pointerdown',(event)=>{event.preventDefault();event.stopPropagation();vehicleControls[direction]=true;try{button.setPointerCapture(event.pointerId)}catch{}button.classList.add('pressed')});['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,release));});
window.addEventListener('blur',()=>{vehicleControls.up=vehicleControls.down=vehicleControls.left=vehicleControls.right=false;vehicleDpad.querySelectorAll('.pressed').forEach((b:any)=>b.classList.remove('pressed'))});
function enterOrExitVehicle(){
 if(!started)return;
 if(vehicleState.driving){
  vehicleState.driving=false;
  vehicleHealthHud.style.display='none';
  vehicleControls.up=vehicleControls.down=vehicleControls.left=vehicleControls.right=false;
  const offsets=[new THREE.Vector3(2.25,0,0),new THREE.Vector3(-2.25,0,0),new THREE.Vector3(0,0,2.65),new THREE.Vector3(0,0,-2.65)];
  let safeExit:THREE.Vector3|null=null;
  for(const offset of offsets){
   const candidate=jeep.position.clone().add(offset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),vehicleState.yaw));candidate.y=terrainHeightAt(candidate.x,candidate.z);
   if(!playerBlockedAt(candidate.x,candidate.z,candidate.y)){safeExit=candidate;break}
  }
  if(!safeExit){vehicleState.driving=true;say('EXIT BLOCKED · MOVE VEHICLE TO CLEAR SPACE');return}
  player.visible=true;player.position.copy(safeExit);player.rotation.y=vehicleState.yaw;
  vehicleButton.textContent='DRIVE';vehicleDpad.classList.remove('active');document.body.classList.remove('vehicle-driving');say('VEHICLE EXITED');return
 }
 if(player.position.distanceTo(jeep.position)>5.5){say('MOVE CLOSER TO VEHICLE');return}
 vehicleState.driving=true;vehicleState.speed=0;vehicleState.yaw=jeep.rotation.y;vehicleState.steer=0;vehicleHealthHud.style.display='block';player.visible=false;player.position.copy(jeep.position);vehicleButton.textContent='EXIT';vehicleDpad.classList.add('active');document.body.classList.add('vehicle-driving');say('VEHICLE ENTERED · ARROWS DRIVE / STEER');
}
vehicleButton.addEventListener('click',enterOrExitVehicle);

const parachuteCanopy=new THREE.Group();parachuteCanopy.position.set(0,3.05,0);parachuteCanopy.visible=false;player.add(parachuteCanopy);
const canopyMesh=new THREE.Mesh(new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xd9e7e9,roughness:.72,side:THREE.DoubleSide}));canopyMesh.scale.set(2.05,.72,1.3);parachuteCanopy.add(canopyMesh);
for(const x of [-.8,-.35,.35,.8]){const cord=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x*.7,-.2,0),new THREE.Vector3(x*.32,-2.6,0)]),new THREE.LineBasicMaterial({color:0xeaf6f7}));parachuteCanopy.add(cord)}


const bots=[];

for(let i=0;i<6;i++){
 const g=createSoldier([0x704b36,0x4d5c42,0x51475e][i%3]);
 const spawnAngle=Math.random()*Math.PI*2;const spawnRadius=42+Math.random()*24;g.position.set(Math.cos(spawnAngle)*spawnRadius,0,Math.sin(spawnAngle)*spawnRadius);
 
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


let yaw=0,pitch=-.08,targetYaw=0,targetPitch=-.08,targetFov=gameSettings.hipFov,freeLookActive=false,freeLookMovementYaw=0,verticalVelocity=0,recoilKick=0,hp=100,ammo=30,reserve=90,kills=0,elapsed=0,started=false,reloading=false;const keys:Record<string,boolean>={},touchMove:Record<string,boolean>={};const remoteMove={x:0,y:0},remoteLook={x:0,y:0};let remoteControllerConnected=false;const ray=new THREE.Raycaster();const clock=new THREE.Clock();
function updateCamera(dt=1){
 yaw=THREE.MathUtils.damp(yaw,targetYaw,18,Math.max(0,dt));pitch=THREE.MathUtils.damp(pitch,targetPitch,18,Math.max(0,dt));camera.fov=THREE.MathUtils.damp(camera.fov,targetFov,14,Math.max(0,dt));camera.updateProjectionMatrix();
 const stance=player.userData.swimming?.82:(player.userData.prone?.62:(player.userData.crouching?1.08:1.55));const target=new THREE.Vector3(player.position.x,player.position.y+stance,player.position.z);
 const viewPitch=THREE.MathUtils.clamp(pitch+recoilKick,-.65,.35);const lookDir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(viewPitch),Math.sin(viewPitch),-Math.cos(yaw)*Math.cos(viewPitch));
 const offset=new THREE.Vector3(-lookDir.x*5.2,1.65,-lookDir.z*5.2);
 const desired=target.clone().add(offset);
 const travel=desired.clone().sub(target),distance=travel.length();
 if(distance>0){
  const direction=travel.normalize(),cameraRay=new THREE.Ray(target,direction);
  let safeDistance=distance;
  const hitPoint=new THREE.Vector3();
  for(const obstacle of nearbyObstacles){
   const hit=cameraRay.intersectBox(obstacle,hitPoint);
   if(hit){const hitDistance=target.distanceTo(hit);if(hitDistance>0.25)safeDistance=Math.min(safeDistance,Math.max(1.15,hitDistance-.32))}
  }
  desired.copy(target).addScaledVector(direction,safeDistance);
 }
 camera.position.lerp(desired,1-Math.exp(-14*dt));
 camera.lookAt(target.clone().add(lookDir.multiplyScalar(10)).add(new THREE.Vector3(0,1.2,0)));
}
let nearbyObstacles:THREE.Box3[]=obstacles;let obstacleRefreshAt=0;const moveVelocity=new THREE.Vector3();let streamRefreshAt=0;
function updateWorldStreaming(now:number){
 updateInfiniteTerrainChunks();
 if(now<streamRefreshAt)return;
 streamRefreshAt=now+250;
 const nearSq=95*95,farSq=155*155;
 for(const group of [mapGroup,detailGroup]){
  for(const cell of group.children){
   const p=new THREE.Vector3();cell.getWorldPosition(p);
   const dx=p.x-player.position.x,dz=p.z-player.position.z,d2=dx*dx+dz*dz;
   cell.visible=d2<farSq;
   cell.userData.nearby=d2<nearSq;
  }
 }
 // Instanced forest meshes remain resident; static building/detail cells are distance-culled.
}
function refreshNearbyObstacles(now:number){
 if(now<obstacleRefreshAt)return;
 obstacleRefreshAt=now+120;
 nearbyObstacles=obstacles.filter(box=>{
  const cx=(box.min.x+box.max.x)*.5,cz=(box.min.z+box.max.z)*.5;
  return Math.abs(cx-player.position.x)<22&&Math.abs(cz-player.position.z)<22;
 });
}
function jumpPlayer(){if(!started||!player.userData.onGround||player.userData.prone||player.userData.swimming||vehicleState.driving)return;player.position.y=terrainHeightAt(player.position.x,player.position.z);player.userData.onGround=false;verticalVelocity=7.2;player.userData.jumping=true;say('JUMP')}
function deployParachute(){if(!started||player.userData.onGround||player.position.y<.55){say('PARACHUTE NEEDS AIRTIME');return}player.userData.parachuteActive=!player.userData.parachuteActive;parachuteCanopy.visible=player.userData.parachuteActive;say(player.userData.parachuteActive?'PARACHUTE OPEN · SLOW DESCENT':'PARACHUTE CUT')}
function toggleProne(){player.userData.prone=!player.userData.prone;if(player.userData.prone){player.userData.crouching=false;const cb=document.getElementById('crouchBtn');if(cb)cb.textContent='CROUCH'}const pb=document.getElementById('proneBtn');if(pb)pb.textContent=player.userData.prone?'STAND':'PRONE';say(player.userData.prone?'PRONE':'STANDING')}
function playerBlockedAt(x:number,z:number,y=player.position.y){
 const standingHeight=player.userData.prone?.68:(player.userData.crouching?1.12:1.82);
 const bodyBottom=y+.035,bodyTop=y+standingHeight;
 // A rounded horizontal player footprint avoids snagging on the square corners of wall boxes.
 const radius=player.userData.prone?.32:.335,radiusSq=radius*radius;
 for(const obstacle of obstacles){
  if(obstacle.max.y<=bodyBottom||obstacle.min.y>=bodyTop)continue;
  const closestX=THREE.MathUtils.clamp(x,obstacle.min.x,obstacle.max.x);
  const closestZ=THREE.MathUtils.clamp(z,obstacle.min.z,obstacle.max.z);
  const dx=x-closestX,dz=z-closestZ;
  if(dx*dx+dz*dz<radiusSq)return true;
 }
 // Use the vehicle's rotated footprint instead of an oversized world-axis-aligned box.
 if(!vehicleState.driving&&jeep){
  const dx=x-jeep.position.x,dz=z-jeep.position.z,angle=vehicleState.yaw;
  const localX=dx*Math.cos(angle)-dz*Math.sin(angle);
  const localZ=dx*Math.sin(angle)+dz*Math.cos(angle);
  if(bodyTop>.05&&bodyBottom<2.5&&Math.abs(localX)<1.12+radius&&Math.abs(localZ)<1.86+radius)return true;
 }
 return false;
}
// Separating-axis test between the rotated vehicle footprint and static world AABBs.
function vehicleBlockedAt(x:number,z:number){
 const halfWidth=1.12,halfLength=1.86,angle=vehicleState.yaw;
 const ux=Math.cos(angle),uz=-Math.sin(angle),vx=Math.sin(angle),vz=Math.cos(angle);
 for(const obstacle of obstacles){
  if(obstacle.max.y<.05||obstacle.min.y>2.5)continue;
  const cx=(obstacle.min.x+obstacle.max.x)*.5,cz=(obstacle.min.z+obstacle.max.z)*.5;
  const bx=(obstacle.max.x-obstacle.min.x)*.5,bz=(obstacle.max.z-obstacle.min.z)*.5;
  const dx=cx-x,dz=cz-z;
  const separated=
   Math.abs(dx)>bx+halfWidth*Math.abs(ux)+halfLength*Math.abs(vx)||
   Math.abs(dz)>bz+halfWidth*Math.abs(uz)+halfLength*Math.abs(vz)||
   Math.abs(dx*ux+dz*uz)>halfWidth+bx*Math.abs(ux)+bz*Math.abs(uz)||
   Math.abs(dx*vx+dz*vz)>halfLength+bx*Math.abs(vx)+bz*Math.abs(vz);
  if(!separated)return true;
 }
 return false;
}
function movePlayer(dt){
 const forwardInput=THREE.MathUtils.clamp((keys.KeyW?1:0)-(keys.KeyS?1:0)+(touchMove.y||0)+remoteMove.y,-1,1);
 const sideInput=THREE.MathUtils.clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+(touchMove.x||0)+remoteMove.x,-1,1);
 const controlYaw=freeLookActive?freeLookMovementYaw:yaw;
 const forward=new THREE.Vector3(-Math.sin(controlYaw),0,-Math.cos(controlYaw));
 const right=new THREE.Vector3(Math.cos(controlYaw),0,-Math.sin(controlYaw));
 const direction=forward.multiplyScalar(forwardInput).add(right.multiplyScalar(sideInput));
 const moving=direction.lengthSq()>.002;
 const sprinting=!!(keys.ShiftLeft||touchMove.sprint||touchMove.autoSprint);
 if(vehicleState.driving){
  const throttle=THREE.MathUtils.clamp((vehicleControls.up?1:0)-(vehicleControls.down?1:0)+forwardInput,-1,1);
  const steering=THREE.MathUtils.clamp((vehicleControls.right?1:0)-(vehicleControls.left?1:0)+sideInput,-1,1);
  const boosting=sprinting&&throttle>0;
  const maxForward=boosting?18:12,maxReverse=5;
  const targetSpeed=throttle>=0?throttle*maxForward:throttle*maxReverse;
  vehicleState.speed=THREE.MathUtils.damp(vehicleState.speed,targetSpeed,throttle===0?2.8:(Math.sign(targetSpeed)===Math.sign(vehicleState.speed)?4.2:6.5),dt);
  const speedFactor=Math.min(1,Math.abs(vehicleState.speed)/3);
  vehicleState.steer=THREE.MathUtils.damp(vehicleState.steer,steering,8,dt);
  vehicleState.yaw-=vehicleState.steer*speedFactor*1.25*dt*(vehicleState.speed<0?-1:1);
  const heading=new THREE.Vector3(-Math.sin(vehicleState.yaw),0,-Math.cos(vehicleState.yaw));
  const distance=vehicleState.speed*dt,steps=Math.max(1,Math.ceil(Math.abs(distance)/.12));
  let collided=false;
  for(let step=0;step<steps;step++){
   const nx=jeep.position.x+heading.x*distance/steps;
   const nz=jeep.position.z+heading.z*distance/steps;
   if(vehicleBlockedAt(nx,nz)){collided=true;break}
   jeep.position.set(nx,jeep.position.y,nz);
  }
  if(collided){
   const impactSpeed=Math.abs(vehicleState.speed);
   if(impactSpeed>2.2&&performance.now()-vehicleState.lastImpactAt>550){
    vehicleState.health=Math.max(0,vehicleState.health-Math.round(impactSpeed*1.35));
    vehicleState.lastImpactAt=performance.now();
    say(vehicleState.health===0?'VEHICLE DISABLED · ENGINE DAMAGED':'VEHICLE COLLISION · '+vehicleState.health+'% CONDITION');
   }
   vehicleState.speed=0;moveVelocity.set(0,0,0);
  }
  // Independent spring-damper travel at all four tyres; the chassis reacts to the sampled ground plane.
  const cornerGround:number[]=[];
  for(let wi=0;wi<wheelSpring.length;wi++){
   const spring=wheelSpring[wi];
   const world=jeep.localToWorld(new THREE.Vector3(spring.x,0,spring.z));
   const ground=terrainHeightAt(world.x,world.z);spring.ground=ground;cornerGround.push(ground);
  }
  const avgGround=cornerGround.reduce((a,b)=>a+b,0)/cornerGround.length;
  const chassisTarget=avgGround+.04;
  vehicleState.suspension=THREE.MathUtils.damp(vehicleState.suspension,chassisTarget,7.5,dt);
  jeep.position.y=vehicleState.suspension;
  for(let wi=0;wi<wheelSpring.length;wi++){
   const spring=wheelSpring[wi];
   const target=THREE.MathUtils.clamp(.43-(spring.ground-jeep.position.y),.22,.66);
   const acceleration=(target-spring.compression)*34-spring.velocity*8.5;
   spring.velocity+=acceleration*dt;
   spring.compression=THREE.MathUtils.clamp(spring.compression+spring.velocity*dt,.22,.66);
   jeepWheels[wi].position.y=spring.compression;
  }
  const front=(cornerGround[0]+cornerGround[2])*.5,rear=(cornerGround[1]+cornerGround[3])*.5;
  const left=(cornerGround[0]+cornerGround[1])*.5,right=(cornerGround[2]+cornerGround[3])*.5;
  jeep.rotation.x=THREE.MathUtils.damp(jeep.rotation.x,THREE.MathUtils.clamp((rear-front)*.22,-.16,.16),6,dt);
  jeep.rotation.z=THREE.MathUtils.damp(jeep.rotation.z,THREE.MathUtils.clamp((right-left)*.22,-.18,.18),6,dt);
  jeepSmoke.visible=vehicleState.health<62;
  jeepSmoke.scale.setScalar(1+Math.sin(performance.now()*.004)*.12);
  (jeepSmoke.material as THREE.MeshBasicMaterial).opacity=vehicleState.health<25?.38:.18;
  vehicleHealthHud.style.display='block';vehicleHealthHud.textContent='VEHICLE CONDITION · '+vehicleState.health+'%';
  if(vehicleState.health===0)vehicleState.speed=0;
  jeep.rotation.y=vehicleState.yaw;
  jeepWheels.forEach((w,index)=>{w.rotation.x+=vehicleState.speed*dt*1.8;if(index===0||index===2)w.rotation.y=vehicleState.steer*.28});
  player.position.copy(jeep.position);player.rotation.y=vehicleState.yaw;player.userData.moving=Math.abs(vehicleState.speed)>.2;player.userData.moveSpeed=Math.abs(vehicleState.speed);
  return;
 }
 const inWater=Math.hypot(player.position.x-69,player.position.z+65)<9.4;player.userData.swimming=inWater;
 if(inWater){player.userData.onGround=true;verticalVelocity=0;player.position.y=player.userData.diving?-.18:.12}
 else if(player.position.y<=0){player.position.y=0;player.userData.diving=false}
 const speed=inWater?(player.userData.diving?1.15:2.35):(player.userData.prone?1.05:(player.userData.crouching?2.2:(sprinting?7.8:4.8)));
 if(moving)direction.normalize();
 const desiredVelocity=direction.multiplyScalar(moving?speed:0);
 moveVelocity.lerp(desiredVelocity,1-Math.exp(-(moving?13:17)*dt));
 const dx=moveVelocity.x*dt,dz=moveVelocity.z*dt;
 const distance=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(distance/.085));
 let collidedX=false,collidedZ=false;
 for(let step=0;step<steps;step++){
  const sx=dx/steps,sz=dz/steps;
  // Resolve the dominant axis first, then slide along the free axis. This prevents
  // diagonal movement from pinning the capsule against building corners.
  const tryX=()=>{const nextX=player.position.x+sx;if(!playerBlockedAt(nextX,player.position.z)){player.position.x=nextX;return true}collidedX=true;return false};
  const tryZ=()=>{const nextZ=player.position.z+sz;if(!playerBlockedAt(player.position.x,nextZ)){player.position.z=nextZ;return true}collidedZ=true;return false};
  if(Math.abs(sx)>=Math.abs(sz)){tryX();tryZ()}else{tryZ();tryX()}
 }
 // Do not keep pushing into a solid wall, but preserve tangential motion for sliding.
 if(collidedX&&Math.abs(dx)>Math.abs(dz)*.35)moveVelocity.x*=.18;
 if(collidedZ&&Math.abs(dz)>Math.abs(dx)*.35)moveVelocity.z*=.18;
 if(moving)player.rotation.y=Math.atan2(-direction.x,-direction.z);
 player.userData.moving=moving&&moveVelocity.lengthSq()>.002;
 player.userData.moveSpeed=moveVelocity.length();
 if(player.userData.onGround&&!player.userData.swimming)player.position.y=terrainHeightAt(player.position.x,player.position.z);
 if(player.userData.moving&&player.userData.onGround&&performance.now()-lastFootstepAt>(inWater?620:sprinting?300:430)){playGameSound(inWater?'water':'footstep');lastFootstepAt=performance.now()}
}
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
(document.querySelector('#fire') as HTMLButtonElement).onclick=null;(document.querySelector('#mobileFire') as HTMLButtonElement).onclick=null;(document.querySelector('#reload') as HTMLButtonElement).onclick=reload;
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='AltLeft'||e.code==='AltRight'){if(!freeLookActive)freeLookMovementYaw=yaw;freeLookActive=true}if(e.code==='KeyR')enhancedReload();if(e.code==='Space'){e.preventDefault();jumpPlayer()}if(e.code==='KeyP')deployParachute();if(e.code==='KeyC')toggleProne()});document.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='AltLeft'||e.code==='AltRight')freeLookActive=false});
// The game page intentionally has one movement joystick; camera drag is handled by #touchLookPad.
const stick=document.getElementById('joystick');const knob=document.getElementById('stickKnob');let stickPointer:number|null=null;if(stick&&knob){const resetStick=()=>{touchMove.x=0;touchMove.y=0;knob.style.transform='translate(0px,0px)';stickPointer=null};stick.addEventListener('pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e)});stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);stick.addEventListener('lostpointercapture',resetStick);function moveStick(e:PointerEvent){const r=stick!.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,lim=r.width*.34,len=Math.hypot(dx,dy)||1,k=Math.min(1,lim/len),x=dx*k,y=dy*k;touchMove.x=x/lim;touchMove.y=-y/lim;knob!.style.transform=`translate(${x}px,${y}px)`}}const sprintBtn=document.getElementById('sprintBtn');
let sprintLatched=false;
const autoRunBtn=document.createElement('button');autoRunBtn.className='moveAction autoRunButton';autoRunBtn.id='autoRunBtn';autoRunBtn.textContent='AUTO RUN';document.querySelector('.touchLeft')?.appendChild(autoRunBtn);
autoRunBtn.addEventListener('click',()=>{sprintLatched=!sprintLatched;touchMove.autoSprint=sprintLatched;autoRunBtn.classList.toggle('active',sprintLatched);autoRunBtn.textContent=sprintLatched?'RUN ON':'AUTO RUN'});
sprintBtn?.addEventListener('pointerdown',e=>{e.preventDefault();if(gameSettings.runMode==='toggle'){sprintLatched=!sprintLatched;touchMove.autoSprint=sprintLatched;sprintBtn.classList.toggle('active',sprintLatched)}else{touchMove.sprint=true;try{sprintBtn.setPointerCapture(e.pointerId)}catch{}}});
['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(ev=>sprintBtn?.addEventListener(ev,()=>{if(gameSettings.runMode==='hold')touchMove.sprint=false}));const crouchBtn=document.getElementById('crouchBtn');crouchBtn?.addEventListener('click',()=>{player.userData.crouching=!player.userData.crouching;player.userData.prone=false;crouchBtn.textContent=player.userData.crouching?'STAND':'CROUCH';const prone=document.getElementById('proneBtn');if(prone)prone.textContent='PRONE'});
const proneBtn=document.createElement('button');proneBtn.className='moveAction stanceButton';proneBtn.id='proneBtn';proneBtn.textContent='PRONE';document.querySelector('.touchRight')?.insertBefore(proneBtn,document.getElementById('mobileFire'));proneBtn.addEventListener('click',toggleProne);
const jumpBtn=document.createElement('button');jumpBtn.className='moveAction jumpButton';jumpBtn.id='jumpBtn';jumpBtn.textContent='JUMP';document.querySelector('.touchRight')?.insertBefore(jumpBtn,proneBtn);jumpBtn.addEventListener('pointerdown',e=>{e.preventDefault();jumpPlayer()});
const parachuteButton=document.createElement('button');parachuteButton.className='moveAction parachuteButton';parachuteButton.id='parachuteBtn';parachuteButton.textContent='CHUTE';parachuteButton.style.display='none';document.querySelector('.touchRight')?.appendChild(parachuteButton);parachuteButton.addEventListener('click',deployParachute);
let dragging=false,lastX=0,lastY=0;let dragPointer:number|null=null;
const touchLookPad=document.createElement('div');touchLookPad.id='touchLookPad';touchLookPad.setAttribute('aria-label','Drag to rotate camera and aim');document.body.appendChild(touchLookPad);
touchLookPad.addEventListener('pointerdown',e=>{if(!started)return;e.preventDefault();dragging=true;dragPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;try{touchLookPad.setPointerCapture(e.pointerId)}catch{}});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&started){if(e.button===2)toggleAim();else renderer.domElement.requestPointerLock?.()}else if(started){dragging=true;dragPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;try{renderer.domElement.setPointerCapture(e.pointerId)}catch{}}});document.addEventListener('mousedown',e=>{if(document.pointerLockElement===renderer.domElement&&e.button===0)enhancedShoot()});document.addEventListener('pointerup',e=>{if(dragPointer!==null&&e.pointerId===dragPointer){dragging=false;dragPointer=null}});document.addEventListener('pointercancel',e=>{if(dragPointer!==null&&e.pointerId===dragPointer){dragging=false;dragPointer=null}});document.addEventListener('pointermove',e=>{const sensitivity=(freeLookActive?gameSettings.freeLook:(aiming?gameSettings.redDot:gameSettings.general))/100*(aiming?.00145:.00235);if(document.pointerLockElement===renderer.domElement){targetYaw-=e.movementX*sensitivity;targetPitch=THREE.MathUtils.clamp(targetPitch-e.movementY*sensitivity*(gameSettings.invertY?-1:1),-.65,.35)}else if(dragging&&(dragPointer===null||e.pointerId===dragPointer)){const touchSensitivity=(freeLookActive?gameSettings.freeLook:(aiming?gameSettings.redDot:gameSettings.general))/100*(aiming?.0022:.0036);targetYaw-=(e.clientX-lastX)*touchSensitivity;targetPitch=THREE.MathUtils.clamp(targetPitch-(e.clientY-lastY)*touchSensitivity*.72*(gameSettings.invertY?-1:1),-.65,.35);lastX=e.clientX;lastY=e.clientY}});
function requestLandscape(){
 try{
  const orientation=(screen as any).orientation;
  if(orientation?.lock)orientation.lock('landscape').catch(()=>{});
 }catch{}
 try{if(innerWidth<innerHeight&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>{try{(screen as any).orientation?.lock?.('landscape')?.catch(()=>{})}catch{}}).catch(()=>{})}catch{}
}
function startGame(){
 if(started)return;
 initGameAudio();gameAudio?.resume().then(()=>startAmbientAudio()).catch(()=>{});
 requestLandscape();
 document.body.classList.add('game-started');
 started=true;
 const startScreen=document.getElementById('start');
 if(startScreen){
  startScreen.setAttribute('aria-hidden','true');
  startScreen.style.pointerEvents='none';
  startScreen.style.visibility='hidden';
  startScreen.style.display='none';
 }
 renderer.domElement.style.pointerEvents='auto';
 say('ELIMINATE HOSTILES');
 updateCamera(1/60);
 renderer.domElement.focus?.();
}
(window as any).startMayuuBattle=startGame;
window.addEventListener('mayuu-start-battle',startGame);
if((window as any).__mayuuBattleRequested) startGame();
const startButton=document.getElementById('startBtn') as HTMLButtonElement|null;
if(startButton){
 startButton.type='button';
 startButton.disabled=false;
 startButton.removeAttribute('disabled');
 startButton.style.position='relative';
 startButton.style.zIndex='10001';
 startButton.style.pointerEvents='auto';
 startButton.addEventListener('pointerdown',(event)=>{event.preventDefault();event.stopPropagation();startGame();},{capture:true});
 startButton.addEventListener('click',(event)=>{event.preventDefault();event.stopImmediatePropagation();startGame();},{capture:true});
}
document.addEventListener('pointerdown',(event)=>{
 const target=event.target as HTMLElement|null;
 if(target?.closest('#startBtn')){event.preventDefault();event.stopImmediatePropagation();startGame();}
},true);
document.addEventListener('click',(event)=>{
 const target=event.target as HTMLElement|null;
 if(target?.closest('#startBtn')){event.preventDefault();event.stopImmediatePropagation();startGame();}
},true);
document.addEventListener('keydown',(event)=>{
 const startScreen=document.getElementById('start');
 if(startScreen&&startScreen.style.display!=='none'&&(event.code==='Enter'||event.code==='Space')){
  event.preventDefault();startGame();
 }
},true);
let medKits=2,grenades=2,autoLootEnabled=gameSettings.autoLoot!==false;
const thrownGrenades:any[]=[];document.querySelectorAll<HTMLButtonElement>('.slot').forEach(slot=>slot.addEventListener('click',()=>{document.querySelectorAll('.slot').forEach(x=>x.classList.remove('active'));slot.classList.add('active')}));
function updateWorldHUD(){
 const compass=document.getElementById('compass');
 if(compass){const deg=((THREE.MathUtils.radToDeg(yaw)%360)+360)%360;const dirs=['N','NE','E','SE','S','SW','W','NW'];compass.textContent=dirs[Math.round(deg/45)%8]+'  ·  '+String(Math.round(deg)).padStart(3,'0')+'°'}
 const map=document.getElementById('minimapCanvas');
 if(map){const ctx=map.getContext('2d');if(ctx){
  const w=map.width,h=map.height,scale=1.55;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#526b55';ctx.fillRect(0,0,w,h);
  const px=w/2,py=h/2;
  ctx.save();ctx.translate(px-player.position.x*scale,py-player.position.z*scale);
  ctx.strokeStyle='#343d40';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(0,-115);ctx.lineTo(0,115);ctx.moveTo(-110,0);ctx.lineTo(110,0);ctx.stroke();
  ctx.strokeStyle='#c2b99c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-115);ctx.lineTo(0,115);ctx.moveTo(-110,0);ctx.lineTo(110,0);ctx.stroke();
  ctx.fillStyle='#b6a18a';for(const p of [[-22,-35],[-42,-50],[28,-42],[48,-30],[-30,36],[35,45],[5,-68]]){ctx.fillRect(p[0]*scale-7,p[1]*scale-6,14,12)}
  ctx.fillStyle='#f0c36a';for(const item of lootItems){if(!item.taken){ctx.beginPath();ctx.arc(item.g.position.x*scale,item.g.position.z*scale,2.8,0,Math.PI*2);ctx.fill()}}
  ctx.fillStyle='#ff655d';for(const b of bots){if(b.alive){ctx.beginPath();ctx.arc(b.g.position.x*scale,b.g.position.z*scale,3.4,0,Math.PI*2);ctx.fill()}}
  ctx.strokeStyle='#4ad8ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,zoneRadius*scale,0,Math.PI*2);ctx.stroke();
  ctx.restore();
  ctx.save();ctx.translate(px,py);ctx.rotate(yaw);ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();ctx.restore();
 }}
}
let lastFrameAt=performance.now(),frameAverage=16.7,adaptiveScale=gameSettings.renderScale/100,perfFrameCount=0,hudRefreshAt=0;
function applyLiveSettings(){
 const presetCeiling={smooth:.68,standard:.85,ultra:.95,max:1}[gameSettings.graphics]||.85;
 adaptiveScale=Math.min(gameSettings.renderScale/100,presetCeiling);
 renderer.setPixelRatio(Math.min(devicePixelRatio*adaptiveScale,1));
 renderer.setSize(innerWidth,innerHeight,false);
 renderer.toneMappingExposure=({classic:1.12,bright:1.27,vivid:1.18,ocean:1.08}[gameSettings.colorFilter]||1.12);
 document.documentElement.style.setProperty('--mayuu-hud-scale',String((gameSettings.hudScale||100)/100));document.documentElement.style.setProperty('--mayuu-hud-opacity',String((gameSettings.hudOpacity||92)/100));
 const cross=document.querySelector('.crosshair');
 if(cross){cross.textContent=({plus:'＋',dot:'•',circle:'⊙',cross:'╳'}[gameSettings.crosshair]||'＋');cross.style.fontSize=gameSettings.crosshair==='dot'?'30px':'22px'}
}
window.addEventListener('mayuu-settings-change',applyLiveSettings);
applyLiveSettings();
const botPathCache=new Map<any,{expires:number,path:THREE.Vector3[]}>();
function computeBotPath(start:THREE.Vector3,goal:THREE.Vector3){
 const cell=3, sx=Math.round(start.x/cell),sz=Math.round(start.z/cell),gx=Math.round(goal.x/cell),gz=Math.round(goal.z/cell);
 const blocked=(x:number,z:number)=>{
  const px=x*cell,pz=z*cell,body=new THREE.Box3(new THREE.Vector3(px-.42,.05,pz-.42),new THREE.Vector3(px+.42,1.9,pz+.42));
  return obstacles.some(o=>Math.abs((o.min.x+o.max.x)*.5-px)<10&&Math.abs((o.min.z+o.max.z)*.5-pz)<10&&o.intersectsBox(body));
 };
 const key=(x:number,z:number)=>x+':'+z,open=[{x:sx,z:sz,g:0,f:Math.hypot(gx-sx,gz-sz)}],came=new Map<string,string>(),cost=new Map<string,number>([[key(sx,sz),0]]),visited=new Set<string>();
 let found=false,iterations=0;
 while(open.length&&iterations++<520){
  open.sort((a,b)=>a.f-b.f);const current=open.shift()!,ck=key(current.x,current.z);
  if(visited.has(ck))continue;visited.add(ck);
  if(Math.hypot(current.x-gx,current.z-gz)<=1.1){found=true;break}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const x=current.x+dx,z=current.z+dz,k=key(x,z);
   if(Math.abs(x-sx)>18||Math.abs(z-sz)>18||visited.has(k)||blocked(x,z))continue;
   if(dx&&dz&&(blocked(current.x+dx,current.z)||blocked(current.x,current.z+dz)))continue;
   const next=current.g+(dx&&dz?1.414:1);
   if(next>=(cost.get(k)??Infinity))continue;
   cost.set(k,next);came.set(k,ck);open.push({x,z,g:next,f:next+Math.hypot(gx-x,gz-z)});
  }
 }
 if(!found)return [];
 let cursor=key(gx,gz);
 if(!came.has(cursor)){
  const candidates=[...came.keys()].map(k=>({k,dist:Math.hypot(Number(k.split(':')[0])-gx,Number(k.split(':')[1])-gz)})).sort((a,b)=>a.dist-b.dist);
  if(!candidates.length)return [];cursor=candidates[0].k;
 }
 const points:THREE.Vector3[]=[];
 while(cursor!==key(sx,sz)&&came.has(cursor)){
  const [x,z]=cursor.split(':').map(Number);points.push(new THREE.Vector3(x*cell,terrainHeightAt(x*cell,z*cell),z*cell));cursor=came.get(cursor)!;
 }
 return points.reverse();
}
// Lightweight camera-follow rain field: reused point buffers avoid per-frame allocations.
const rainCount=950,rainPositions=new Float32Array(rainCount*3),rainVelocity=new Float32Array(rainCount);
for(let i=0;i<rainCount;i++){rainPositions[i*3]=(Math.random()-.5)*58;rainPositions[i*3+1]=Math.random()*28+3;rainPositions[i*3+2]=(Math.random()-.5)*58;rainVelocity[i]=12+Math.random()*10}
const rainGeometry=new THREE.BufferGeometry();rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainMaterial=new THREE.PointsMaterial({color:0xc8e6f5,size:.075,transparent:true,opacity:.52,depthWrite:false,sizeAttenuation:true});
const rainField=new THREE.Points(rainGeometry,rainMaterial);rainField.frustumCulled=false;rainField.visible=false;scene.add(rainField);
const cloudGroup=new THREE.Group();scene.add(cloudGroup);
for(let i=0;i<9;i++){const cloud=new THREE.Mesh(new THREE.SphereGeometry(1,10,7),new THREE.MeshBasicMaterial({color:0xb9c8ca,transparent:true,opacity:.075,depthWrite:false}));cloud.scale.set(13+Math.random()*18,2.2+Math.random()*2,8+Math.random()*12);cloud.position.set((Math.random()-.5)*260,35+Math.random()*16,(Math.random()-.5)*260);cloudGroup.add(cloud)}
function updateWeather(dt:number){
 rainField.position.set(player.position.x,0,player.position.z);
 for(let i=0;i<rainCount;i++){const k=i*3;rainPositions[k+1]-=rainVelocity[i]*dt;if(rainPositions[k+1]<.1){rainPositions[k]=(Math.random()-.5)*58;rainPositions[k+1]=24+Math.random()*8;rainPositions[k+2]=(Math.random()-.5)*58}}
 (rainGeometry.attributes.position as THREE.BufferAttribute).needsUpdate=true;
 rainField.visible=started;
 cloudGroup.position.x=player.position.x*.08;cloudGroup.position.z=player.position.z*.08;
 pondUniforms.uTime.value+=dt;
}
function tick(){requestAnimationFrame(tick);const now=performance.now(),frameMs=now-lastFrameAt;lastFrameAt=now;frameAverage=frameAverage*.9+frameMs*.1;if(++perfFrameCount%30===0&&gameSettings.autoScale){const ceiling=Math.min(gameSettings.renderScale/100,({smooth:.68,standard:.85,ultra:.95,max:1}[gameSettings.graphics]||.85));const nextScale=frameAverage>18?Math.max(.55,adaptiveScale-.06):frameAverage<12?Math.min(ceiling,adaptiveScale+.025):adaptiveScale;if(Math.abs(nextScale-adaptiveScale)>.001){adaptiveScale=nextScale;renderer.setPixelRatio(Math.min(devicePixelRatio*adaptiveScale,1));renderer.setSize(innerWidth,innerHeight,false)}}const dt=Math.min(clock.getDelta(),.05);updateWeather(dt);const vehicleNear=!vehicleState.driving&&started&&hp>0&&player.position.distanceTo(jeep.position)<=5.5;vehicleButton.style.display=(vehicleState.driving||vehicleNear)?'grid':'none';vehicleButton.textContent=vehicleState.driving?'EXIT':'DRIVE';vehicleButton.setAttribute('aria-label',vehicleState.driving?'Exit vehicle':'Enter nearby vehicle');for(const actor of [player,...bots.map(b=>b.g)]){if(actor.userData.animatedLegs?.length&&!actor.userData.humanoid){const phase=elapsed* (actor===player?9:7);const amp=actor===player&&player.userData.moving?.42:.0;actor.userData.animatedLegs.forEach((leg:THREE.Mesh,index:number)=>{leg.rotation.x=Math.sin(phase+(index%2)*Math.PI)*amp})}}for(const item of soldierMixers){item.mixer.update(dt);const actorBot=item.actor===player?null:bots.find(b=>b.g===item.actor);const moving=item.actor===player?player.userData.moving:!!actorBot?.g.userData.moving;const sprint=item.actor===player?player.userData.moveSpeed>6.5:false;const desired=moving?(sprint?item.run:item.walk):item.idle;if(desired&&item.current?.getClip()!==desired){const next=item.mixer.clipAction(desired);next.reset().play();item.current?.crossFadeTo(next,.18,true);item.current=next;}}if(started&&hp>0){elapsed+=dt;if(remoteControllerConnected){const lookRate=((aiming?gameSettings.redDot:gameSettings.general)/100)*(aiming?2.35:3.35);targetYaw-=remoteLook.x*lookRate*dt;targetPitch=THREE.MathUtils.clamp(targetPitch-remoteLook.y*lookRate*dt*(gameSettings.invertY?-1:1),-.65,.35)}recoilKick*=Math.exp(-10*dt);if(!player.userData.onGround){
 const gravity=player.userData.parachuteActive?3.8:18;
 verticalVelocity-=gravity*dt;
 if(player.userData.parachuteActive)verticalVelocity=Math.max(verticalVelocity,-3.1);
 const nextY=player.position.y+verticalVelocity*dt;
 if(verticalVelocity>0&&playerBlockedAt(player.position.x,player.position.z,nextY)){
  verticalVelocity=0;
 }else{
  player.position.y=nextY;
 }
 if(player.position.y<=terrainHeightAt(player.position.x,player.position.z)){
  player.position.y=terrainHeightAt(player.position.x,player.position.z);verticalVelocity=0;player.userData.onGround=true;player.userData.jumping=false;
  player.userData.parachuteActive=false;parachuteCanopy.visible=false;
 }
}refreshNearbyObstacles(now);updateWorldStreaming(now);if(now>=hudRefreshAt){hudRefreshAt=now+120;let mm=String(Math.floor(elapsed/60)).padStart(2,'0'),ss=String(Math.floor(elapsed%60)).padStart(2,'0');document.querySelector('#time')!.textContent=String(mm+':'+ss);updateWorldHUD()}movePlayer(dt);swimButton.style.display=player.userData.swimming?'inline-flex':'none';parachuteButton.style.display=!player.userData.onGround?'inline-flex':'none';parachuteButton.textContent=player.userData.parachuteActive?'CUT CHUTE':'CHUTE';for(let bi=0;bi<bots.length;bi++){
 const b=bots[bi];if(!b.alive)continue;
 const toPlayer=new THREE.Vector3(player.position.x-b.g.position.x,0,player.position.z-b.g.position.z);
 const distance=toPlayer.length();const toward=toPlayer.clone().normalize();
 const sideSign=bi%2===0?1:-1;
 const strafe=new THREE.Vector3(-toward.z,0,toward.x).multiplyScalar(sideSign);
 const steering=new THREE.Vector3();
 if(distance>10)steering.addScaledVector(toward,1);
 else if(distance<6)steering.addScaledVector(toward,-.65);
 else steering.addScaledVector(strafe,.72);
 // Keep enemies from stacking on the same coordinate.
 for(let oi=0;oi<bots.length;oi++){
  if(oi===bi||!bots[oi].alive)continue;
  const away=new THREE.Vector3(b.g.position.x-bots[oi].g.position.x,0,b.g.position.z-bots[oi].g.position.z);
  const gap=away.length();if(gap>0.001&&gap<3.8)steering.addScaledVector(away.normalize(),(3.8-gap)/3.8*1.5);
 }
 if(steering.lengthSq()>.001)steering.normalize();
 const speed=distance>10?2.45:1.35;
 const dx=steering.x*speed*dt,dz=steering.z*speed*dt;
 const blocked=(x,z)=>{const bb=new THREE.Box3(new THREE.Vector3(x-.36,.05,z-.36),new THREE.Vector3(x+.36,1.9,z+.36));return obstacles.some(o=>Math.abs((o.min.x+o.max.x)*.5-x)<8&&Math.abs((o.min.z+o.max.z)*.5-z)<8&&o.intersectsBox(bb))};
 const nx=b.g.position.x+dx,nz=b.g.position.z+dz;
 let moved=false;
 if(!blocked(nx,b.g.position.z)){b.g.position.x=nx;moved=true}
 if(!blocked(b.g.position.x,nz)){b.g.position.z=nz;moved=true}
 if(!moved&&distance>4){
  const sideA=new THREE.Vector3(-toward.z,0,toward.x).multiplyScalar(sideSign);
  for(const detour of [sideA,sideA.clone().negate()]){
   const tx=b.g.position.x+detour.x*speed*dt,tz=b.g.position.z+detour.z*speed*dt;
   if(!blocked(tx,tz)){b.g.position.set(tx,b.g.position.y,tz);moved=true;break}
  }
 }
 if(!moved&&distance>4){
  let cached=botPathCache.get(b);
  if(!cached||cached.expires<now){cached={expires:now+1050,path:computeBotPath(b.g.position,player.position)};botPathCache.set(b,cached)}
  while(cached.path.length&&cached.path[0].distanceTo(b.g.position)<1.25)cached.path.shift();
  const waypoint=cached.path[0];
  if(waypoint){
   const route=waypoint.clone().sub(b.g.position);route.y=0;route.normalize();
   const tx=b.g.position.x+route.x*speed*dt,tz=b.g.position.z+route.z*speed*dt;
   if(!blocked(tx,tz)){b.g.position.x=tx;b.g.position.z=tz;moved=true}
  }
 }
 b.g.userData.moving=moved;
 b.g.userData.moveSpeed=b.g.userData.moving?speed*3:0;
 b.g.rotation.y=Math.atan2(-(player.position.x-b.g.position.x),-(player.position.z-b.g.position.z));
}if(aiming&&gameSettings.aimAssist)applyAimAssist(dt);if(aiming&&!vehicleState.driving)player.rotation.y=yaw;updateCamera(dt)}try{renderer.render(scene,camera);if(!((window as any).__mayuuFirstFrame)){(window as any).__mayuuFirstFrame=true;graphicsStatus('3D WORLD RENDERED')} }catch(error){console.error('MAYUU GAMES render failure:',error);graphicsStatus('3D RENDER ERROR · '+String(error?.message||error).slice(0,70),true);}}
updateCamera();tick();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio*adaptiveScale,.9))});

// ===== MAYUU GAMES: playable battle-royale systems =====
let selectedWeapon='RIFLE';
let pistolAmmo=12,pistolReserve=48,armor=50,glooCount=2;
const weaponAttachments:any={optic:false,muzzle:false,grip:false,magazine:false};
let rifleMagazine=30;

let aiming=false,safeZoneElapsed=0,zoneDamageClock=0,matchEnded=false;
function applyAimAssist(dt:number){
 if(!gameSettings.aimAssist||!aiming||!started||vehicleState.driving)return;
 const stance=player.userData.prone?.62:(player.userData.crouching?1.08:1.55);
 let best:any=null,bestScore=Infinity,bestYaw=0,bestPitch=0;
 for(const bot of bots){
  if(!bot.alive)continue;
  const dx=bot.g.position.x-player.position.x,dz=bot.g.position.z-player.position.z;
  const distance=Math.hypot(dx,dz);if(distance<2.5||distance>55)continue;
  const desiredYaw=Math.atan2(-dx,-dz);
  const yawError=Math.atan2(Math.sin(desiredYaw-targetYaw),Math.cos(desiredYaw-targetYaw));
  const desiredPitch=Math.asin(THREE.MathUtils.clamp((bot.g.position.y+1.28-(player.position.y+stance+1.2))/10,-.8,.8));
  const pitchError=desiredPitch-targetPitch;
  if(Math.abs(yawError)>.19||Math.abs(pitchError)>.24)continue;
  const score=Math.hypot(yawError,pitchError*.8)+distance*.00045;
  if(score<bestScore){best=bot;bestScore=score;bestYaw=yawError;bestPitch=pitchError}
 }
 if(best){
  const pull=Math.min(.22,dt*3.8);
  targetYaw+=bestYaw*pull;
  targetPitch=THREE.MathUtils.clamp(targetPitch+bestPitch*pull,-.65,.35);
 }
}
const glooWalls=[];
const hudAmmo=document.getElementById('ammo');
const ammoLine=document.querySelector('.ammoLine');
const zoneLabel=document.getElementById('zoneNotice');
const setText=(id,value)=>{const e=document.getElementById(id);if(e)e.textContent=value};
function refreshAmmo(){const text=selectedWeapon==='PISTOL'?(pistolAmmo+' / '+pistolReserve):(ammo+' / '+reserve);hudAmmo.textContent=text;ammoLine.textContent=selectedWeapon+' · '+text;}
function selectWeapon(which){
 selectedWeapon=which;
 document.querySelectorAll('.slot').forEach(x=>x.classList.remove('active'));
 const id=which==='RIFLE'?'slotRifle':which==='PISTOL'?'slotPistol':'slotMelee';
 document.getElementById(id)?.classList.add('active');
 refreshAmmo();say(which+' EQUIPPED');
}
document.getElementById('slotRifle')?.addEventListener('click',()=>selectWeapon('RIFLE'));
document.getElementById('slotPistol')?.addEventListener('click',()=>selectWeapon('PISTOL'));
document.getElementById('slotMelee')?.addEventListener('click',()=>selectWeapon('MELEE'));
document.getElementById('slotMed')?.addEventListener('click',()=>{if(medKits>0&&hp<100){medKits--;hp=Math.min(100,hp+40);setText('hp',String(hp));document.getElementById('healthbar').style.width=hp+'%';say('MED KIT USED · '+medKits+' LEFT')}else say(medKits===0?'NO MED KITS':'HEALTH FULL')});
const tracerMaterial=new THREE.LineBasicMaterial({color:0xffd98a,transparent:true,opacity:.9});
function makeTracer(from,to){const geo=new THREE.BufferGeometry().setFromPoints([from,to]);const line=new THREE.Line(geo,tracerMaterial);scene.add(line);setTimeout(()=>{scene.remove(line);geo.dispose()},75)}
const hitmarker=document.createElement('div');hitmarker.id='mayuuHitmarker';hitmarker.textContent='×';document.body.appendChild(hitmarker);
function showHitmarker(){if(!gameSettings.showHitmarker)return;hitmarker.classList.remove('active');void hitmarker.offsetWidth;hitmarker.classList.add('active')}
window.addEventListener('mayuu-settings-change',()=>{if(!gameSettings.showHitmarker)hitmarker.classList.remove('active')});
function enhancedShoot(){
 if(!started||hp<=0||reloading||matchEnded)return;
 if(selectedWeapon==='MELEE'){
  const targets=bots.filter(b=>b.alive&&b.g.position.distanceTo(player.position)<3.2);
  if(!targets.length){say('NO TARGET IN MELEE RANGE');return}
  const target=targets.sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];
  showHitmarker();target.hp-=65;if(target.hp<=0){target.alive=false;const p=target.g.position.clone();scene.remove(target.g);createWreck(p.x,p.z);kills++;setText('kills',String(kills));setText('alive',String(bots.filter(b=>b.alive).length+1));createLoot(p.x+1,p.z,'SUPPLY');say('ENEMY ELIMINATED · LOOT DROPPED')}else say('MELEE HIT');
  return;
 }
 if(selectedWeapon==='PISTOL'){if(pistolAmmo<=0){say('PISTOL EMPTY · RELOAD');return}pistolAmmo--;recoilKick=Math.min(.13,recoilKick+.014)}
 else {if(ammo<=0){say('RIFLE EMPTY · RELOAD');return}ammo--;recoilKick=Math.min(.13,recoilKick+(weaponAttachments.grip ? .012 : .022))}
 refreshAmmo();
 const origin=camera.position.clone(),dir=new THREE.Vector3();camera.getWorldDirection(dir);ray.set(origin,dir);
 const living=bots.filter(b=>b.alive);const hits=ray.intersectObjects(living.map(b=>b.g),true);
 const end=origin.clone().add(dir.clone().multiplyScalar(75));
 if(hits.length&&hits[0].distance<75){
  end.copy(hits[0].point);let node=hits[0].object;
  const bot=living.find(b=>{let p=node;while(p){if(p===b.g)return true;p=p.parent}return false});
  if(bot){showHitmarker();bot.hp-=selectedWeapon==='PISTOL'?34:45;if(bot.hp<=0){bot.alive=false;const p=bot.g.position.clone();scene.remove(bot.g);createWreck(p.x,p.z);createLoot(p.x+1,p.z,'AMMO');kills++;setText('kills',String(kills));setText('alive',String(bots.filter(b=>b.alive).length+1));say('ELIMINATION · SUPPLY DROPPED')}else say('HIT CONFIRMED')}
 }
 makeTracer(origin.clone().add(dir.clone().multiplyScalar(1.2)),end);playGameSound('shot');
}
const fireButtons=[document.getElementById('fire'),document.getElementById('mobileFire')].filter(Boolean) as HTMLElement[];
const leftFireButton=document.createElement('button');leftFireButton.id='leftFireBtn';leftFireButton.className='fire leftFireButton';leftFireButton.textContent='FIRE';leftFireButton.setAttribute('aria-label','Left fire');
document.querySelector('.touchLeft')?.appendChild(leftFireButton);
function syncLeftFire(){leftFireButton.style.display=gameSettings.leftFireEnabled?'grid':'none'}
syncLeftFire();window.addEventListener('mayuu-settings-change',syncLeftFire);fireButtons.push(leftFireButton);
let firingPointer=false,fireLoop:number|undefined,lastShotAt=0;
function beginFiring(event:PointerEvent){event.preventDefault();if(firingPointer)return;firingPointer=true;const firingElement=event.currentTarget as HTMLElement;if(firingElement.id!=='leftFireBtn'){dragging=true;dragPointer=event.pointerId;lastX=event.clientX;lastY=event.clientY;try{firingElement.setPointerCapture(event.pointerId)}catch{}}const now=performance.now();if(now-lastShotAt>110){enhancedShoot();lastShotAt=now}fireLoop=window.setInterval(()=>{if(firingPointer&&performance.now()-lastShotAt>=125){enhancedShoot();lastShotAt=performance.now()}},30)}
function stopFiring(){firingPointer=false;if(fireLoop!==undefined){clearInterval(fireLoop);fireLoop=undefined}}
fireButtons.forEach(button=>{button.onclick=null;button.addEventListener('pointerdown',beginFiring);button.addEventListener('pointerup',stopFiring);button.addEventListener('pointercancel',stopFiring);button.addEventListener('lostpointercapture',stopFiring);button.addEventListener('contextmenu',e=>e.preventDefault())});
window.addEventListener('blur',stopFiring);
function enhancedReload(){
 if(reloading)return;
 if(selectedWeapon==='PISTOL'){if(pistolAmmo>=12||pistolReserve<=0)return;reloading=true;say('RELOADING PISTOL');setTimeout(()=>{const n=Math.min(12-pistolAmmo,pistolReserve);pistolAmmo+=n;pistolReserve-=n;reloading=false;refreshAmmo();say('PISTOL READY')},950);return}
 if(selectedWeapon==='MELEE'){say('MELEE READY');return}
 if(ammo>=rifleMagazine||reserve<=0)return;reloading=true;say('RELOADING RIFLE');playGameSound('reload');setTimeout(()=>{const n=Math.min(rifleMagazine-ammo,reserve);ammo+=n;reserve-=n;reloading=false;refreshAmmo();say('RIFLE READY')},1250);
}

document.getElementById('reload').onclick=enhancedReload;
// Dedicated landscape HUD actions, wired to the same combat and healing functions.
const reloadHudButton=document.createElement('button');
reloadHudButton.className='moveAction reloadHudButton';reloadHudButton.id='reloadHudBtn';reloadHudButton.textContent='↻ RELOAD';
document.querySelector('.touchRight')?.appendChild(reloadHudButton);
reloadHudButton.addEventListener('pointerdown',e=>{e.preventDefault();enhancedReload()});
const medHudButton=document.createElement('button');
medHudButton.className='moveAction medHudButton';medHudButton.id='medHudBtn';medHudButton.textContent='✚ MED · '+medKits;
document.querySelector('.touchLeft')?.appendChild(medHudButton);
medHudButton.addEventListener('pointerdown',e=>{e.preventDefault();document.getElementById('slotMed')?.click()});

document.addEventListener('keydown',e=>{if(e.code==='Digit1')selectWeapon('RIFLE');if(e.code==='Digit2')selectWeapon('PISTOL');if(e.code==='Digit3')selectWeapon('MELEE');if(e.code==='KeyE'){if(player.position.distanceTo(jeep.position)<5.5||vehicleState.driving)enterOrExitVehicle();else pickupNearby()}if(e.code==='KeyF')throwGrenade();if(e.code==='KeyG')deployGloo();if(e.code==='KeyQ')toggleAim()});
function pickupNearby(){
 const item=lootItems.filter(x=>!x.taken).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position))[0];
 if(!item||item.g.position.distanceTo(player.position)>3.4){say('MOVE CLOSER TO LOOT');return}
 item.taken=true;scene.remove(item.g);
 if(item.type==='AMMO'){reserve+=30;pistolReserve+=12;say('AMMO COLLECTED')}
 else if(['OPTIC','MUZZLE','GRIP','MAGAZINE'].includes(item.type)){
  const key=item.type.toLowerCase();weaponAttachments[key]=true;
  if(key==='magazine'){rifleMagazine=40;ammo=Math.min(rifleMagazine,ammo+10)}
  say(item.type+' ATTACHMENT EQUIPPED');
 }
 else if(item.type==='MEDKIT'){medKits++;say('MED KIT COLLECTED · '+medKits)}
 else if(item.type==='ARMOR'){armor=Math.min(100,armor+30);say('ARMOR +30 · '+armor)}
 else if(item.type==='GLOO'){glooCount++;say('GLOO WALL +1 · '+glooCount)}
 else if(item.type==='GRENADE'){grenades++;say('GRENADE +1 · '+grenades)}
 else {reserve+=18;medKits++;say('SUPPLY COLLECTED · AMMO + MEDKIT')}
 refreshAmmo();
}
function deployGloo(){
 if(!started||glooCount<=0){say('NO GLOO WALLS');return}
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const pos=player.position.clone().addScaledVector(forward,3.2);
 const group=new THREE.Group();group.position.set(pos.x,0,pos.z);group.rotation.y=player.rotation.y;
 const wall=new THREE.Mesh(new THREE.BoxGeometry(4.6,2.7,.55),new THREE.MeshStandardMaterial({color:0x91d9ef,roughness:.28,metalness:.12,transparent:true,opacity:.86}));
 wall.position.y=1.35;group.add(wall);
 for(let i=0;i<5;i++){const rib=new THREE.Mesh(new THREE.BoxGeometry(.12,2.65,.62),new THREE.MeshStandardMaterial({color:0xd9f7ff,roughness:.3}));rib.position.set(-2+i,1.35,0);group.add(rib)}
 scene.add(group);glooWalls.push(group);obstacles.push(new THREE.Box3().setFromObject(wall));glooCount--;say('GLOO WALL DEPLOYED · '+glooCount+' LEFT');
}

function throwGrenade(){
 if(!started||grenades<=0||vehicleState.driving){say(grenades<=0?'NO GRENADES':'CANNOT THROW NOW');return}
 grenades--;const direction=new THREE.Vector3();camera.getWorldDirection(direction);
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshStandardMaterial({color:0x53684a,metalness:.45,roughness:.55}));
 mesh.position.copy(player.position).add(new THREE.Vector3(0,1.25,0)).addScaledVector(direction,.7);scene.add(mesh);
 thrownGrenades.push({mesh,velocity:direction.multiplyScalar(13).add(new THREE.Vector3(0,5.8,0)),life:2.15});say('GRENADE THROWN · '+grenades+' LEFT');
}
function updateThrownGrenades(dt){
 for(let i=thrownGrenades.length-1;i>=0;i--){const item=thrownGrenades[i];item.life-=dt;item.velocity.y-=10.5*dt;item.mesh.position.addScaledVector(item.velocity,dt);
  if(item.mesh.position.y<=.16){item.mesh.position.y=.16;item.life=Math.min(item.life,0)}
  if(item.life<=0){const center=item.mesh.position.clone();playGameSound('hit');scene.remove(item.mesh);item.mesh.geometry.dispose();(item.mesh.material as THREE.Material).dispose();thrownGrenades.splice(i,1);
   const blast=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),new THREE.MeshBasicMaterial({color:0xffb45c,transparent:true,opacity:.38,wireframe:true}));blast.position.copy(center);scene.add(blast);blast.scale.setScalar(7);setTimeout(()=>{scene.remove(blast);blast.geometry.dispose();(blast.material as THREE.Material).dispose()},260);
   for(const bot of bots){if(!bot.alive)continue;const distance=bot.g.position.distanceTo(center);if(distance<7){bot.hp-=Math.round(110*(1-distance/7));if(bot.hp<=0){bot.alive=false;const p=bot.g.position.clone();scene.remove(bot.g);createWreck(p.x,p.z);createLoot(p.x+1,p.z,'SUPPLY');kills++;setText('kills',String(kills));say('GRENADE ELIMINATION')}}}
  }
 }
}
function toggleAim(){aiming=!aiming;targetFov=aiming?(weaponAttachments.optic?44:gameSettings.adsFov):gameSettings.hipFov;aimButton.textContent=aiming?'AIM ON':'AIM';aimButton.classList.toggle('active',aiming);say(aiming?'AIMING · PRECISION SENSITIVITY':'THIRD-PERSON VIEW')}
const freeLookButton=document.createElement('button');freeLookButton.className='moveAction freeLookButton';freeLookButton.id='freeLookBtn';freeLookButton.textContent='EYE';
document.querySelector('.touchRight')?.insertBefore(freeLookButton,document.getElementById('mobileFire'));
function beginFreeLook(e){e.preventDefault();if(!freeLookActive)freeLookMovementYaw=yaw;freeLookActive=true;dragging=true;dragPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;try{freeLookButton.setPointerCapture(e.pointerId)}catch{}freeLookButton.classList.add('active')}
function endFreeLook(){freeLookActive=false;dragging=false;dragPointer=null;freeLookButton.classList.remove('active')}
freeLookButton.addEventListener('pointerdown',beginFreeLook);['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(ev=>freeLookButton.addEventListener(ev,endFreeLook));
const aimButton=document.createElement('button');aimButton.className='moveAction aimButton';aimButton.id='aimBtn';aimButton.textContent='AIM';document.querySelector('.touchRight')?.insertBefore(aimButton,document.getElementById('mobileFire'));aimButton.addEventListener('click',toggleAim);

const swimButton=document.createElement('button');swimButton.className='moveAction swimButton';swimButton.id='swimBtn';swimButton.textContent='DIVE';swimButton.style.display='none';document.querySelector('.touchRight')?.appendChild(swimButton);
swimButton.addEventListener('click',()=>{if(!player.userData.swimming){say('ENTER WATER TO SWIM');return}player.userData.diving=!player.userData.diving;swimButton.textContent=player.userData.diving?'SURFACE':'DIVE';say(player.userData.diving?'DIVING':'SWIMMING')});
const interactButton=document.createElement('button');interactButton.className='moveAction interactButton';interactButton.id='interactBtn';interactButton.textContent='LOOT';document.querySelector('.touchRight')?.insertBefore(interactButton,aimButton);interactButton.addEventListener('click',pickupNearby);
const glooButton=document.createElement('button');glooButton.className='moveAction glooButton';glooButton.id='glooBtn';glooButton.textContent='GLOO';document.querySelector('.touchRight')?.insertBefore(glooButton,interactButton);glooButton.addEventListener('click',deployGloo);

const grenadeButton=document.createElement('button');grenadeButton.className='moveAction grenadeButton';grenadeButton.id='grenadeBtn';grenadeButton.textContent='GREN · 2';document.querySelector('.touchRight')?.appendChild(grenadeButton);grenadeButton.addEventListener('click',throwGrenade);
const autoLootButton=document.createElement('button');autoLootButton.className='moveAction autoLootButton';autoLootButton.id='autoLootBtn';autoLootButton.textContent='AUTO LOOT · ON';document.querySelector('.touchLeft')?.appendChild(autoLootButton);
autoLootButton.addEventListener('click',()=>{autoLootEnabled=!autoLootEnabled;gameSettings.autoLoot=autoLootEnabled;saveGameSettings();autoLootButton.textContent='AUTO LOOT · '+(autoLootEnabled?'ON':'OFF');autoLootButton.classList.toggle('active',autoLootEnabled)});
window.addEventListener('mayuu-settings-change',()=>{autoLootEnabled=gameSettings.autoLoot!==false;autoLootButton.textContent='AUTO LOOT · '+(autoLootEnabled?'ON':'OFF');autoLootButton.classList.toggle('active',autoLootEnabled)});
const inventoryButton=document.createElement('button');inventoryButton.className='moveAction inventoryButton';inventoryButton.id='inventoryBtn';inventoryButton.textContent='BAG';document.querySelector('.touchRight')?.appendChild(inventoryButton);
const inventoryPanel=document.createElement('section');inventoryPanel.id='mayuuInventory';inventoryPanel.innerHTML='<header><b>BACKPACK</b><button type="button" data-inv-close>✕</button></header><div class="inventoryStats" id="inventoryStats"></div><div class="inventoryActions"><button type="button" data-med>USE MEDKIT</button><button type="button" data-grenade>THROW GRENADE</button><button type="button" data-gloo>DEPLOY GLOO</button></div>';document.body.appendChild(inventoryPanel);
function refreshInventory(){const e=document.getElementById('inventoryStats');if(e)e.textContent='MEDKITS '+medKits+' · GRENADES '+grenades+' · GLOO '+glooCount+' · RIFLE '+ammo+'/'+reserve+' · PISTOL '+pistolAmmo+'/'+pistolReserve+' · ARMOR '+armor+' · ATTACHMENTS '+Object.keys(weaponAttachments).filter(k=>weaponAttachments[k]).join(', ').toUpperCase()+' (OPTIC / MUZZLE / GRIP / EXT MAG)'}
inventoryButton.addEventListener('click',()=>{refreshInventory();inventoryPanel.classList.toggle('open')});
inventoryPanel.querySelector('[data-inv-close]')?.addEventListener('click',()=>inventoryPanel.classList.remove('open'));
inventoryPanel.querySelector('[data-med]')?.addEventListener('click',()=>{if(medKits>0&&hp<100){medKits--;hp=Math.min(100,hp+40);setText('hp',String(hp));document.getElementById('healthbar').style.width=hp+'%';say('MEDKIT USED')}else say(medKits?'HEALTH FULL':'NO MEDKITS');refreshInventory()});
inventoryPanel.querySelector('[data-grenade]')?.addEventListener('click',()=>{throwGrenade();refreshInventory()});
inventoryPanel.querySelector('[data-gloo]')?.addEventListener('click',()=>{deployGloo();refreshInventory()});
function updateBattleSystems(dt){
 if(!started||hp<=0||matchEnded)return;
 updateThrownGrenades(dt);grenadeButton.textContent='GREN · '+grenades;medHudButton.textContent='✚ MED · '+medKits;reloadHudButton.textContent=reloading?'RELOADING…':'↻ RELOAD';refreshInventory();
 safeZoneElapsed+=dt;
 const shrinkStart=22,shrinkDuration=190;
 if(safeZoneElapsed>shrinkStart){zoneRadius=Math.max(18,72-Math.min(54,(safeZoneElapsed-shrinkStart)/shrinkDuration*54));zoneRing.scale.setScalar(zoneRadius/72)}
 const outside=player.position.length()>zoneRadius;
 zoneLabel.textContent=outside?'⚠ OUTSIDE SAFE ZONE · RETURN':safeZoneElapsed>shrinkStart?'SAFE ZONE · SHRINKING':'SAFE ZONE · STABLE';
 zoneLabel.classList.toggle('danger',outside);
 if(outside){zoneDamageClock+=dt;if(zoneDamageClock>=1){zoneDamageClock=0;const damage=4;const absorbed=Math.min(armor,damage);armor-=absorbed;hp=Math.max(0,hp-(damage-absorbed));setText('hp',String(hp));document.getElementById('healthbar').style.width=hp+'%';if(hp<=0)endMatch(false)}}
 const nearest=lootItems.filter(x=>!x.taken).reduce((best,x)=>{const d=x.g.position.distanceTo(player.position);return d<best.d?{item:x,d}:{item:best.item,d:best.d}},{item:null,d:Infinity});
 interactButton.textContent=nearest.item&&nearest.d<3.4?'PICK UP':'LOOT';
 if(autoLootEnabled&&nearest.item&&nearest.d<2.0)pickupNearby();
 setText('alive',String(bots.filter(b=>b.alive).length+1));
 if(bots.every(b=>!b.alive))endMatch(true);
}
function endMatch(won){
 if(matchEnded)return;matchEnded=true;started=false;
 const panel=document.createElement('div');panel.className='endPanel';panel.innerHTML='<div class="endCard"><small>MAYUU GAMES · LAST STAND</small><h1>'+(won?'BOOYAH!':'ELIMINATED')+'</h1><p>'+(won?'All hostile players eliminated.':'You were eliminated in the arena.')+'</p><div class="endStats">KILLS <b>'+kills+'</b> · TIME <b>'+document.getElementById('time').textContent+'</b></div><button id="restartMatch">PLAY AGAIN</button></div>';document.body.appendChild(panel);
 document.getElementById('restartMatch')?.addEventListener('click',()=>location.reload());
}
let systemsLast=performance.now();
function systemsLoop(now){requestAnimationFrame(systemsLoop);const dt=Math.min((now-systemsLast)/1000,.05);systemsLast=now;updateBattleSystems(dt)}
requestAnimationFrame(systemsLoop);
refreshAmmo();



// Combat AI: enemies now fire from medium range and respect player armour.
const armourReadout=document.createElement('div');
armourReadout.className='armourReadout';
armourReadout.textContent='ARMOR · 50';
document.querySelector('.health')?.appendChild(armourReadout);
const botFireTimers=new Map();
function updateEnemyCombat(dt){
 const hasLineOfSight=(bot:any)=>{
  const from=bot.g.position.clone().add(new THREE.Vector3(0,1.35,0));
  const to=player.position.clone().add(new THREE.Vector3(0,player.userData.prone?.45:1.2,0));
  const delta=to.clone().sub(from),distance=delta.length();
  if(distance<.01)return true;
  const sightRay=new THREE.Ray(from,delta.normalize()),point=new THREE.Vector3();
  return !nearbyObstacles.some(obstacle=>{
   const hit=sightRay.intersectBox(obstacle,point);
   return !!hit&&from.distanceTo(hit)<distance-.55;
  });
 };
 const activeAttackers=bots.filter(b=>b.alive&&b.g.position.distanceTo(player.position)>5&&b.g.position.distanceTo(player.position)<30&&hasLineOfSight(b)).sort((a,b)=>a.g.position.distanceTo(player.position)-b.g.position.distanceTo(player.position)).slice(0,2);
 for(const bot of bots){
  if(!bot.alive)continue;
  const distance=bot.g.position.distanceTo(player.position);
  if(activeAttackers.includes(bot)&&distance>5&&distance<30&&elapsed>8){
   const t=(botFireTimers.get(bot)||0)+dt;
   if(t>2.8){
    botFireTimers.set(bot,0);
    if(Math.random()>.62){
     const raw=3+Math.floor(Math.random()*3),absorbed=Math.min(armor,raw);
     armor-=absorbed;hp=Math.max(0,hp-(raw-absorbed));
     setText('hp',String(hp));document.getElementById('healthbar').style.width=hp+'%';
     say('INCOMING FIRE');
     if(hp<=0)endMatch(false);
    }
   }else botFireTimers.set(bot,t);
  }else botFireTimers.set(bot,0);
 }
 armourReadout.textContent='ARMOR · '+armor;
}
const priorBattleSystems=updateBattleSystems;
updateBattleSystems=function(dt){priorBattleSystems(dt);updateEnemyCombat(dt)};

// Direct controller API: remote phone input updates the same state used by local gameplay.
let remoteFireActive=false,remoteFireTimer:number|undefined;
let remoteActionState:any={};
function setRemoteFire(active:boolean){
 if(active&&!remoteFireActive){
  remoteFireActive=true;enhancedShoot();
  remoteFireTimer=window.setInterval(()=>{if(remoteFireActive)enhancedShoot()},125);
 }else if(!active&&remoteFireActive){
  remoteFireActive=false;if(remoteFireTimer!==undefined)clearInterval(remoteFireTimer);remoteFireTimer=undefined;
 }
}
function applyControllerInput(input:any){
 if(!input||typeof input!=='object')return;
 remoteControllerConnected=true;
 remoteMove.x=THREE.MathUtils.clamp(Number(input.moveX)||0,-1,1);
 remoteMove.y=THREE.MathUtils.clamp(Number(input.moveY)||0,-1,1);
 remoteLook.x=THREE.MathUtils.clamp(Number(input.lookX)||0,-1,1);
 remoteLook.y=THREE.MathUtils.clamp(Number(input.lookY)||0,-1,1);
 keys.ShiftLeft=!!input.sprint;
 setRemoteFire(!!input.fire);
 if(input.reload&&!remoteActionState.reload)enhancedReload();
 if(input.loot&&!remoteActionState.loot)pickupNearby();
 if(input.aim&&!remoteActionState.aim)toggleAim();
 if(input.crouch&&!remoteActionState.crouch){player.userData.crouching=!player.userData.crouching;player.userData.prone=false;const button=document.getElementById('crouchBtn');if(button)button.textContent=player.userData.crouching?'STAND':'CROUCH';const prone=document.getElementById('proneBtn');if(prone)prone.textContent='PRONE'}
 if(input.jump&&!remoteActionState.jump)jumpPlayer();
 if(input.prone&&!remoteActionState.prone)toggleProne();
 if(input.parachute&&!remoteActionState.parachute)deployParachute();
 if(input.gloo&&!remoteActionState.gloo)deployGloo();
 if(input.grenade&&!remoteActionState.grenade)throwGrenade();
 if(input.med&&!remoteActionState.med)document.getElementById('slotMed')?.click();
 if(input.weaponRifle&&!remoteActionState.weaponRifle)selectWeapon('RIFLE');
 if(input.weaponPistol&&!remoteActionState.weaponPistol)selectWeapon('PISTOL');
 if(input.weaponMelee&&!remoteActionState.weaponMelee)selectWeapon('MELEE');
 vehicleControls.up=!!input.vehicleUp;vehicleControls.down=!!input.vehicleDown;vehicleControls.left=!!input.vehicleLeft;vehicleControls.right=!!input.vehicleRight;
 if(input.vehicle&&!remoteActionState.vehicle)enterOrExitVehicle();
 if(input.inventory&&!remoteActionState.inventory)inventoryButton.click();
 if(input.autoLoot&&!remoteActionState.autoLoot)autoLootButton.click();
 if(input.swim&&!remoteActionState.swim)swimButton.click();
 if(input.freeLook&&!remoteActionState.freeLook){freeLookMovementYaw=yaw;freeLookActive=true}
 if(!input.freeLook&&remoteActionState.freeLook)freeLookActive=false;
 remoteActionState={...input};
}
function clearControllerInput(){
 remoteControllerConnected=false;remoteMove.x=remoteMove.y=remoteLook.x=remoteLook.y=0;vehicleControls.up=vehicleControls.down=vehicleControls.left=vehicleControls.right=false;vehicleDpad.classList.toggle('active',!!vehicleState.driving);
 keys.KeyW=keys.KeyS=keys.KeyA=keys.KeyD=keys.ShiftLeft=false;
 setRemoteFire(false);freeLookActive=false;remoteActionState={};
}
(window as any).__MAYUU_GAME__={applyControllerInput,clearControllerInput,stopRemoteFire:()=>setRemoteFire(false),isDriving:()=>!!vehicleState.driving};
window.addEventListener('blur',()=>{keys.KeyW=keys.KeyS=keys.KeyA=keys.KeyD=keys.ShiftLeft=false;remoteMove.x=remoteMove.y=remoteLook.x=remoteLook.y=0;setRemoteFire(false)});


