(function(w){
'use strict';
const W={textures:new Map(),foliage:[],wind:0,
makeTexture(type){
 if(this.textures.has(type))return this.textures.get(type);
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
 const palettes={grass:['#315b32','#557d3e'],dirt:['#66513a','#92734e'],asphalt:['#30383a','#596064'],concrete:['#77766d','#aaa69a'],metal:['#39464a','#78858a'],gloo:['#78dff5','#d7fbff']};
 const p=palettes[type]||palettes.grass;x.fillStyle=p[0];x.fillRect(0,0,512,512);
 for(let i=0;i<14000;i++){const v=Math.random();x.globalAlpha=.08+v*.18;x.fillStyle=v>.5?p[1]:'#101820';x.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*4,1+Math.random()*3)}
 x.globalAlpha=1;
 if(type==='asphalt'){x.strokeStyle='#e4d49a';x.lineWidth=7;x.setLineDash([40,28]);x.beginPath();x.moveTo(256,0);x.lineTo(256,512);x.stroke();x.setLineDash([]);x.strokeStyle='#eee';x.lineWidth=5;x.strokeRect(18,0,476,512)}
 if(type==='metal'){for(let i=0;i<512;i+=24){x.fillStyle='#aab4b5';x.fillRect(i,0,3,512)}}
 if(type==='gloo'){x.strokeStyle='#d9ffff';x.lineWidth=3;for(let y=0;y<512;y+=54)for(let xx=0;xx<512;xx+=62){x.beginPath();x.moveTo(xx+15,y);x.lineTo(xx+45,y);x.lineTo(xx+60,y+27);x.lineTo(xx+45,y+54);x.lineTo(xx+15,y+54);x.lineTo(xx,y+27);x.closePath();x.stroke()}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace||THREE.sRGBEncoding;t.anisotropy=4;this.textures.set(type,t);return t;
},
getTerrainHeight(x,z){const h=Math.sin(x*.018)*3+Math.cos(z*.022)*2+Math.sin((x+z)*.011)*4;const flat=[[ -80,-60,52],[90,-110,48],[140,100,52],[-160,110,48],[0,190,42]].some(([a,b,r])=>Math.hypot(x-a,z-b)<r);return flat?h*.18:h},
buildMap(scene){
 const colliders=[],barrels=[],animated=[];
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900,80,80),new THREE.MeshStandardMaterial({map:this.makeTexture('grass'),roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.02;ground.receiveShadow=true;scene.add(ground);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshStandardMaterial({color:0x145b78,roughness:.22,metalness:.35,transparent:true,opacity:.9}));water.rotation.x=-Math.PI/2;water.position.y=-.6;scene.add(water);
 const wallMat=new THREE.MeshStandardMaterial({map:this.makeTexture('concrete'),roughness:.92});
 const addBox=(x,y,z,sx,sy,sz,mat,solid)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);if(solid)colliders.push({minX:x-sx/2,maxX:x+sx/2,minY:y-sy/2,maxY:y+sy/2,minZ:z-sz/2,maxZ:z+sz/2});return m};
 const pois=[['CLOCK TOWER',-80,-60],['PEAK',90,-110],['FACTORY',140,100],['SHIPYARD',-160,110],['POCHINOK',0,190]];
 pois.forEach(([name,cx,cz],idx)=>{for(let n=0;n<4;n++){const x=cx+(n%2)*17-8,z=cz+Math.floor(n/2)*17-8,y=this.getTerrainHeight(x,z),w=12,d=11,h=5;
 addBox(x,y+h/2,z-d/2,w,h,.45,wallMat,true);addBox(x-w/2,y+h/2,z,.45,h,d,wallMat,true);addBox(x+w/2,y+h/2,z,.45,h,d,wallMat,true);
 addBox(x+3.5,y+h/2,z+d/2,w-7,h,.45,wallMat,true);addBox(x,y+h+.2,z,w+1,.4,d+1,new THREE.MeshStandardMaterial({color:idx%2?0x59656a:0x55483d}),false);
 }});
 const trunkMat=new THREE.MeshStandardMaterial({color:0x60452d}),leafMat=new THREE.MeshStandardMaterial({color:0x285b38,roughness:1});
 for(let i=0;i<130;i++){const a=Math.random()*Math.PI*2,r=65+Math.random()*320,x=Math.cos(a)*r,z=Math.sin(a)*r,y=this.getTerrainHeight(x,z),g=new THREE.Group();g.position.set(x,y,z);scene.add(g);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.2,.38,3.4,7),trunkMat);trunk.position.y=1.7;g.add(trunk);
 const leaves=[];for(let j=0;j<3;j++){const l=new THREE.Mesh(new THREE.IcosahedronGeometry(2.1-j*.25,1),leafMat);l.position.set((Math.random()-.5)*.25,3.5+j*1.15,0);l.scale.set(1,1.05,.9);l.castShadow=true;g.add(l);leaves.push(l)}
 animated.push({g,leaves,phase:Math.random()*6.28});colliders.push({minX:x-.55,maxX:x+.55,minY:y,maxY:y+6,minZ:z-.55,maxZ:z+.55});
 }
 const barrelMat=new THREE.MeshStandardMaterial({color:0xa51f22,metalness:.72,roughness:.28});
 for(let i=0;i<16;i++){const a=Math.random()*Math.PI*2,r=70+Math.random()*280,x=Math.cos(a)*r,z=Math.sin(a)*r,y=this.getTerrainHeight(x,z);const m=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,1.25,16),barrelMat);m.position.set(x,y+.62,z);m.castShadow=true;scene.add(m);barrels.push({mesh:m,hp:100,exploded:false})}
 const grassGeo=new THREE.ConeGeometry(.045,.7,3);grassGeo.translate(0,.35,0);const grassMat=new THREE.MeshStandardMaterial({color:0x6d9c4c,roughness:1,side:THREE.DoubleSide});const count=1800,grass=new THREE.InstancedMesh(grassGeo,grassMat,count),dummy=new THREE.Object3D();for(let i=0;i<count;i++){const x=(Math.random()-.5)*820,z=(Math.random()-.5)*820;dummy.position.set(x,this.getTerrainHeight(x,z),z);dummy.rotation.y=Math.random()*6.28;dummy.scale.setScalar(.55+Math.random()*.8);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix)}scene.add(grass);
 return {colliders,barrels,updateFoliage:(time)=>{animated.forEach(t=>{t.leaves.forEach((l,i)=>{l.rotation.z=Math.sin(time*.8+t.phase+i)*.035;l.rotation.x=Math.cos(time*.65+t.phase)*.025})});grass.rotation.z=Math.sin(time*.6)*.002}};
},
createSoldier(color=0x536c52,isEnemy=false){const root=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color}),dark=new THREE.MeshStandardMaterial({color:0x202d2c}),skin=new THREE.MeshStandardMaterial({color:0x9d765f});const part=(geo,m,x,y,z,parent=root)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o};const pelvis=new THREE.Group();pelvis.position.y=1;root.add(pelvis);const torso=new THREE.Group();torso.position.y=.5;pelvis.add(torso);part(new THREE.BoxGeometry(.78,.95,.42),mat,0,.1,0,torso);part(new THREE.BoxGeometry(.88,.58,.48),dark,0,.12,-.03,torso);const head=new THREE.Group();head.position.y=.75;torso.add(head);part(new THREE.SphereGeometry(.25,14,12),skin,0,.05,0,head);part(new THREE.SphereGeometry(.29,14,8),dark,0,.2,0,head);const joints={pelvis,torso,head,armL:new THREE.Group(),armR:new THREE.Group(),legL:new THREE.Group(),legR:new THREE.Group()};[['armL',-.48,.48],['armR',.48,.48],['legL',-.22,-.42],['legR',.22,-.42]].forEach(([k,x,y])=>{const j=joints[k];j.position.set(x,y,0);(k.startsWith('arm')?torso:pelvis).add(j);part(new THREE.CylinderGeometry(k.startsWith('arm')?.12:.15,.13,.72,9),k.startsWith('arm')?mat:dark,0,-.32,0,j)});const gun=part(new THREE.BoxGeometry(.16,.15,.85),dark,.42,.35,-.48,torso);const muzzleFlash=new THREE.PointLight(0xffa33d,0,5);muzzleFlash.position.set(.42,.35,-.95);torso.add(muzzleFlash);const chute=new THREE.Group();chute.visible=false;root.add(chute);const canopy=part(new THREE.SphereGeometry(2,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xc64c3f,side:THREE.DoubleSide}),0,4,0,chute);canopy.scale.y=.45;const hpBar=new THREE.Group();hpBar.position.y=3;root.add(hpBar);part(new THREE.BoxGeometry(1,.08,.04),new THREE.MeshBasicMaterial({color:0x25db8a}),0,0,0,hpBar);return {group:root,pelvis,torso,head,...joints,gun,muzzleFlash,chute,hpBar,isEnemy};},
createVehicle(color=0x526348){const root=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({color,metalness:.5,roughness:.55}),dark=new THREE.MeshStandardMaterial({color:0x171d20,roughness:.85}),metal=new THREE.MeshStandardMaterial({color:0x929da0,metalness:.85,roughness:.22});const box=(x,y,z,a,b,c,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=true;root.add(o);return o};box(0,.85,0,2.1,.65,3.4,bodyMat);box(0,1.55,.1,1.9,.12,2.6,metal);const wheels=[];for(const x of [-1.12,1.12])for(const z of [-1.15,1.15]){const steerPivot=new THREE.Group();steerPivot.position.set(x,.48,z);root.add(steerPivot);const spinMesh=new THREE.Group();steerPivot.add(spinMesh);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.28,18),dark);tire.rotation.z=Math.PI/2;spinMesh.add(tire);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.3,12),metal);rim.rotation.z=Math.PI/2;spinMesh.add(rim);wheels.push({steerPivot,spinMesh})}const roll=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.25,.12),metal);roll.position.set(0,1.7,.1);root.add(roll);return {group:root,wheels,speed:0,hp:100};},
createSmokePuff(){const g=new THREE.Group();for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.5+Math.random()*.45,8,7),new THREE.MeshStandardMaterial({color:0xadb7ba,transparent:true,opacity:.25,depthWrite:false}));m.position.set((Math.random()-.5)*1.5,Math.random()*1.3,(Math.random()-.5)*1.5);g.add(m)}return g;},
createShellCasing(){const m=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.13,8),new THREE.MeshStandardMaterial({color:0xc99a43,metalness:.85,roughness:.22}));return m;},
createExplosionRing(){const m=new THREE.Mesh(new THREE.RingGeometry(.5,1,32),new THREE.MeshBasicMaterial({color:0xffa34b,transparent:true,opacity:.9,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;return m;}
};
const A=w.MayuuAudio||{};
A.playGun=A.playGun||function(slot){if(A.playGunshot)A.playGunshot(slot===1?'sniper':slot===2?'smg':slot===3?'pan':'rifle')};
A.playHit=A.playHit||function(){A.playHitMarker&&A.playHitMarker()};
A.playExplosion=A.playExplosion||function(){if(A.tone){A.tone(58,.55,'sawtooth',.24,.22);A.noise&&A.noise(.4,.2,500)}};
A.playPinPull=A.playPinPull||function(){A.tone&&A.tone(900,.07,'square',.05,.5)};
A.playSmokeHiss=A.playSmokeHiss||function(){A.noise&&A.noise(1,.09,900)};
A.playCarHorn=A.playCarHorn||function(){A.tone&&A.tone(220,.35,'sawtooth',.12,1.05)};
A.playFootstep=A.playFootstep||function(){};
A.playGunshot=A.playGunshot||function(){};
w.MayuuAudio=A;
w.MayuuWorld=W;
})(window);