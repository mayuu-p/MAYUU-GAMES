(function(w){
'use strict';
const G={scene:null,camera:null,renderer:null,composer:null,bloom:null,grade:null,dust:null,clock:0,shake:0,shakeTime:0,stepClock:0,materials:{},
canvasTexture(kind,mode){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 const seed={grass:['#456b38','#71894a'],dirt:['#6b5138','#a17b50'],concrete:['#777a78','#b1b2a8'],metal:['#414b50','#a0a9aa'],asphalt:['#303638','#777d7b'],water:['#1d6073','#6bb8c4']}[kind]||['#777','#aaa'];
 x.fillStyle=mode==='normal'?'#8080ff':(mode==='roughness'?'#bcbcbc':seed[0]);x.fillRect(0,0,256,256);
 for(let i=0;i<8500;i++){let v=Math.random(),px=Math.random()*256,py=Math.random()*256,s=1+Math.random()*3;
 if(mode==='normal'){let nx=118+Math.random()*44,ny=118+Math.random()*44;x.fillStyle='rgb('+nx+','+ny+',255)'}
 else if(mode==='roughness'||mode==='ao'){let n=mode==='ao'?Math.floor(125+v*100):Math.floor(100+v*150);x.fillStyle='rgb('+n+','+n+','+n+')'}
 else{x.fillStyle=v>.48?seed[1]:seed[0]}
 x.globalAlpha=.12+v*.2;x.fillRect(px,py,s,s)}
 x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='grass'?5:2,kind==='grass'?5:2);t.anisotropy=4;
 if(mode==='color')t.encoding=THREE.sRGBEncoding;return t;
},
pbr(kind,base){
 if(this.materials[kind])return this.materials[kind].clone();
 const m=new THREE.MeshStandardMaterial({color:base||0xffffff,map:this.canvasTexture(kind,'color'),normalMap:this.canvasTexture(kind,'normal'),normalScale:new THREE.Vector2(.28,.28),roughnessMap:this.canvasTexture(kind,'roughness'),aoMap:this.canvasTexture(kind,'ao'),aoMapIntensity:.7,roughness:1,metalness:kind==='metal'?.72:kind==='asphalt'?.08:0});
 this.materials[kind]=m;return m.clone();
},
apply(mesh,kind,base){if(!mesh||!mesh.isMesh)return mesh;mesh.material=this.pbr(kind,base);if(mesh.geometry&&mesh.geometry.attributes.uv&&!mesh.geometry.attributes.uv2)mesh.geometry.setAttribute('uv2',mesh.geometry.attributes.uv);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;},
init(scene,camera,renderer){
 this.scene=scene;this.camera=camera;this.renderer=renderer;
 scene.fog=new THREE.FogExp2(0x9aabb0,.00245);
 const count=850,positions=new Float32Array(count*3),vel=new Float32Array(count*3);
 for(let i=0;i<count;i++){positions[i*3]=(Math.random()-.5)*650;positions[i*3+1]=Math.random()*65+1;positions[i*3+2]=(Math.random()-.5)*650;vel[i*3]=(Math.random()-.5)*.35;vel[i*3+1]=.04+Math.random()*.13;vel[i*3+2]=(Math.random()-.5)*.35}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));this.dustVelocity=vel;
 this.dust=new THREE.Points(geo,new THREE.PointsMaterial({color:0xd8d0b3,size:.24,transparent:true,opacity:.28,depthWrite:false,sizeAttenuation:true}));scene.add(this.dust);
 this.setupPost();
 return this;
},
setupPost(){
 if(!w.THREE.EffectComposer||!w.THREE.RenderPass||!w.THREE.ShaderPass)return;
 try{
  this.composer=new THREE.EffectComposer(this.renderer);this.composer.addPass(new THREE.RenderPass(this.scene,this.camera));
  if(w.THREE.UnrealBloomPass){this.bloom=new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.42,.7,.82);this.composer.addPass(this.bloom)}
  const shader={uniforms:{tDiffuse:{value:null},uBlur:{value:0},uTime:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform sampler2D tDiffuse;uniform float uBlur;uniform float uTime;varying vec2 vUv;void main(){vec2 d=vec2(.0018,0.0)*uBlur;vec4 c=texture2D(tDiffuse,vUv)*.4;c+=texture2D(tDiffuse,vUv+d)*.15;c+=texture2D(tDiffuse,vUv-d)*.15;c+=texture2D(tDiffuse,vUv+vec2(0.0,d.x))*.15;c+=texture2D(tDiffuse,vUv-vec2(0.0,d.x))*.15;float vig=smoothstep(.88,.22,length((vUv-.5)*vec2(1.0,.86)));c.rgb*=mix(.78,1.0,vig);c.rgb=pow(max(c.rgb,vec3(0.0)),vec3(.96));c.rgb*=vec3(1.035,1.0,.965);gl_FragColor=c;}'};
  this.grade=new THREE.ShaderPass(shader);this.composer.addPass(this.grade);
 }catch(e){console.warn('Post processing unavailable; using standard renderer.',e);this.composer=null}
},
surfaceAt(x,z){
 if(Math.abs(z)<8||Math.abs(x+80)<7||Math.abs(x-140)<7||Math.abs(z-110)<7)return 'asphalt';
 if(Math.hypot(x-140,z-100)<38)return 'metal';
 return 'dirt';
},
playFootstep(surface){
 const A=w.MayuuAudio;if(!A)return;
 if(surface==='metal'){A.tone&&A.tone(115,.075,'triangle',.12,.65);A.noise&&A.noise(.045,.045,1800)}
 else if(surface==='water'){A.noise&&A.noise(.13,.055,650);A.tone&&A.tone(260,.09,'sine',.04,.6)}
 else{A.noise&&A.noise(.07,.055,950);A.tone&&A.tone(78,.055,'sine',.045,.65)}
},
cameraImpulse(intensity=.12,duration=.2){this.shake=Math.max(this.shake,intensity);this.shakeTime=Math.max(this.shakeTime,duration)},
update(dt,player,speed,ads){
 this.clock+=dt;
 if(this.dust){const p=this.dust.geometry.attributes.position.array,v=this.dustVelocity;for(let i=0;i<p.length;i+=3){p[i]+=v[i]*dt;p[i+1]+=v[i+1]*dt;p[i+2]+=v[i+2]*dt;if(p[i+1]>75){p[i+1]=1;p[i]=((Math.random()-.5)*650);p[i+2]=(Math.random()-.5)*650}}this.dust.geometry.attributes.position.needsUpdate=true}
 if(this.shakeTime>0){this.shakeTime=Math.max(0,this.shakeTime-dt);this.shake*=Math.exp(-dt*10);if(this.camera){this.camera.position.x+=(Math.random()-.5)*this.shake;this.camera.position.y+=(Math.random()-.5)*this.shake*.7}}
 if(this.grade)this.grade.uniforms.uBlur.value=Math.min(.75,Math.max(0,speed-7)*.018);
 if(this.composer)this.composer.render();else this.renderer.render(this.scene,this.camera);
},
resize(){if(this.composer)this.composer.setSize(innerWidth,innerHeight)}
};
w.MayuuGraphics=G;
})(window);