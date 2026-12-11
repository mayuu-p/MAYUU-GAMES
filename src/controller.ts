const API_BASE=String((import.meta as any).env?.VITE_GAME_SERVER_URL||'').trim().replace(/\/$/,'');
const httpBase=()=>{if(!API_BASE)throw new Error('Realtime backend URL is not configured. The game owner must set VITE_GAME_SERVER_URL.');return API_BASE};
const wsBase=()=>httpBase().replace(/^http/,'ws')+'/ws';
let socket:WebSocket|null=null,token='',movePointer:number|null=null,lookPointer:number|null=null,flushTimer=0;
const input:any={moveX:0,moveY:0,lookX:0,lookY:0,vehicleUp:false,vehicleDown:false,vehicleLeft:false,vehicleRight:false};
const $=(id:string)=>document.getElementById(id)!;
function status(message:string){$('pairStatus').textContent=message;$('connectionBadge').textContent=message.toUpperCase().slice(0,28)}
function send(type:string,extra:any={}){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type,...extra}))}
function flush(){send('input',{input})}
function requestLandscape(){try{const o=(screen as any).orientation;if(o?.lock)o.lock('landscape').catch(()=>{})}catch{}}
function connect(t:string){
 let endpoint:string;try{endpoint=wsBase()}catch(e:any){status(e.message);return}
 token=t;sessionStorage.setItem('mayuu.controllerToken',token);
 if(socket&&socket.readyState<WebSocket.CLOSING)socket.close();
 const active=new WebSocket(endpoint+'?token='+encodeURIComponent(token));socket=active;
 active.onopen=()=>{if(socket!==active)return;requestLandscape();$('connectScreen').setAttribute('hidden','');$('controllerScreen').removeAttribute('hidden');$('connectionBadge').textContent='● CONNECTED';$('connection').textContent='● CONNECTED';$('liveBadge').textContent='● LIVE';clearInterval(flushTimer);flushTimer=window.setInterval(flush,33);flush()};
 active.onmessage=e=>{if(socket!==active)return;try{const p=JSON.parse(e.data);if(p.type==='state')render(p.state);if(p.type==='controller-status')$('liveBadge').textContent=p.connected?'● LINKED TO GAME':'● GAME WAITING'}catch{}};
 active.onclose=()=>{if(socket!==active)return;socket=null;clearInterval(flushTimer);$('liveBadge').textContent='● RECONNECTING';$('connection').textContent='LINK LOST · RECONNECTING';if(token===t)window.setTimeout(()=>{if(token===t&&!socket)connect(t)},1500)};
 active.onerror=()=>{if(socket===active)$('connection').textContent='BACKEND CONNECTION FAILED'};
}
function render(s:any){for(const id of ['hp','ammo','kills','alive','time','zone'])if(s[id]!==undefined)$(id).textContent=String(s[id]);$('vehicleDpadRemote').hidden=!s.driving;$('controllerScreen').classList.toggle('vehicle-mode',!!s.driving);if(s.map){const map=$('miniMap') as HTMLImageElement;if(map.src!==s.map)map.src=s.map}const hp=parseInt(s.hp,10)||0;$('healthFill').style.width=Math.max(0,Math.min(100,hp))+'%'}
async function pair(){
 requestLandscape();
 const code=($('pairCode') as HTMLInputElement).value.trim();
 if(!/^\d{6}$/.test(code)){status('Enter the six-digit pairing code.');return}
 try{status('VERIFYING PAIRING CODE…');const r=await fetch(httpBase()+'/api/pair/join',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Pairing failed');connect(d.controllerToken)}catch(e:any){status(e.message||'Cannot reach game server.')}
}
$('pairButton').addEventListener('click',pair);
const params=new URLSearchParams(location.search),code=params.get('code'),savedControllerToken=sessionStorage.getItem('mayuu.controllerToken');
if(savedControllerToken)connect(savedControllerToken);else if(code){($('pairCode') as HTMLInputElement).value=code}
function bindStick(padId:string,knobId:string,xKey:string,yKey:string,kind:'move'|'look'){
 const pad=$(padId),knob=$(knobId);
 const update=(e:PointerEvent)=>{
  const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),limit=r.width*.34,length=Math.hypot(dx,dy)||1,scale=Math.min(1,limit/length),x=dx*scale,y=dy*scale;
  input[xKey]=x/limit;input[yKey]=kind==='move'?-y/limit:y/limit;
  knob.style.transform=`translate(${x}px,${y}px)`;flush();
 };
 const reset=()=>{input[xKey]=0;input[yKey]=0;knob.style.transform='translate(0,0)';flush();if(kind==='move')movePointer=null;else lookPointer=null};
 pad.addEventListener('pointerdown',e=>{e.preventDefault();if(kind==='move')movePointer=e.pointerId;else lookPointer=e.pointerId;pad.setPointerCapture(e.pointerId);update(e)});
 pad.addEventListener('pointermove',e=>{if((kind==='move'?movePointer:lookPointer)===e.pointerId)update(e)});
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>pad.addEventListener(ev,reset));
}
bindStick('moveStick','moveKnob','moveX','moveY','move');
bindStick('lookStick','lookKnob','lookX','lookY','look');
function hold(id:string,key:string){const el=$(id);let activePointer:number|null=null;const off=(e?:PointerEvent)=>{if(e&&activePointer!==null&&e.pointerId!==activePointer)return;activePointer=null;input[key]=false;el.classList.remove('pressed');flush()};el.addEventListener('pointerdown',e=>{e.preventDefault();activePointer=e.pointerId;el.setPointerCapture(e.pointerId);input[key]=true;el.classList.add('pressed');flush()});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,off as EventListener))}
function pulse(id:string,key:string){$(id).addEventListener('pointerdown',e=>{e.preventDefault();input[key]=true;$(id).classList.add('pressed');flush();window.setTimeout(()=>{input[key]=false;$(id).classList.remove('pressed');flush()},90)})}
hold('sprint','sprint');hold('fire','fire');hold('leftFire','fire');hold('freeLook','freeLook');
hold('carUp','vehicleUp');hold('carDown','vehicleDown');hold('carLeft','vehicleLeft');hold('carRight','vehicleRight');
for(const [id,key] of [
 ['aim','aim'],['reload','reload'],['jump','jump'],['crouch','crouch'],['prone','prone'],['loot','loot'],
 ['gloo','gloo'],['grenade','grenade'],['med','med'],['vehicle','vehicle'],['parachute','parachute'],
 ['swim','swim'],['bag','inventory'],['autoLoot','autoLoot'],['autoLootQuick','autoLoot'],['weaponRifle','weaponRifle'],
 ['weaponPistol','weaponPistol'],['weaponMelee','weaponMelee']
] as string[][])pulse(id,key);
$('disconnect').addEventListener('click',()=>{clearInterval(flushTimer);token='';sessionStorage.removeItem('mayuu.controllerToken');input.moveX=input.moveY=input.lookX=input.lookY=0;input.vehicleUp=input.vehicleDown=input.vehicleLeft=input.vehicleRight=false;flush();const old=socket;socket=null;old?.close();location.href='./controller.html'});
window.addEventListener('pagehide',()=>{clearInterval(flushTimer);input.moveX=input.moveY=input.lookX=input.lookY=0;flush();socket?.close()});
