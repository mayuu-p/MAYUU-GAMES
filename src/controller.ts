const API_BASE=String((import.meta as any).env?.VITE_GAME_SERVER_URL||'').trim().replace(/\/$/,'');
const httpBase=()=>{if(!API_BASE)throw new Error('Realtime backend URL is not configured. The game owner must set VITE_GAME_SERVER_URL.');return API_BASE};
const wsBase=()=>httpBase().replace(/^http/,'ws')+'/ws';
let socket:WebSocket|null=null,token='',input:any={},movePointer:number|null=null,lookPointer:number|null=null,lastLook={x:0,y:0},moveInterval=0;
const $=(id:string)=>document.getElementById(id)!;
function status(t:string){$('pairStatus').textContent=t;$('connection').textContent=t.toUpperCase().slice(0,24)}
function send(type:string,extra:any={}){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type,...extra}))}
function flush(){send('input',{input})}
function connect(t:string){
 let endpoint:string;try{endpoint=wsBase()}catch(e:any){status(e.message);return}
 token=t;sessionStorage.setItem('mayuu.controllerToken',token);
 if(socket && socket.readyState<WebSocket.CLOSING)socket.close();
 const active=new WebSocket(endpoint+'?token='+encodeURIComponent(token));socket=active;
 active.onopen=()=>{if(socket!==active)return;$('connectScreen').setAttribute('hidden','');$('controllerScreen').removeAttribute('hidden');$('connection').textContent='● CONNECTED';$('liveBadge').textContent='● LIVE';clearInterval(moveInterval);moveInterval=window.setInterval(flush,50)};
 active.onmessage=e=>{if(socket!==active)return;try{const p=JSON.parse(e.data);if(p.type==='state')render(p.state);if(p.type==='controller-status')$('liveBadge').textContent=p.connected?'● CONTROLLER ACTIVE':'● WAITING'}catch{}};
 active.onclose=()=>{if(socket!==active)return;socket=null;$('liveBadge').textContent='● RECONNECTING';$('connection').textContent='LINK LOST · RECONNECTING';clearInterval(moveInterval);if(token===t)window.setTimeout(()=>{if(token===t&&!socket)connect(t)},2000)};
 active.onerror=()=>{if(socket===active)status('BACKEND CONNECTION FAILED')};
}
function render(s:any){for(const id of ['hp','ammo','kills','alive','time','zone'])if(s[id]!==undefined)$(id).textContent=String(s[id]);if(s.map){const map=$('miniMap') as HTMLImageElement;if(map.src!==s.map)map.src=s.map;}const hp=parseInt(s.hp,10)||0;$('healthFill').style.width=Math.max(0,Math.min(100,hp))+'%'}
async function pair(){
 const code=($('pairCode') as HTMLInputElement).value.trim();
 if(!/^\d{6}$/.test(code)){status('Enter the six-digit pairing code.');return}
 try{status('VERIFYING PAIRING CODE…');const r=await fetch(httpBase()+'/api/pair/join',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Pairing failed');connect(d.controllerToken)}catch(e:any){status(e.message||'Cannot reach game server.')}
}
$('pairButton').addEventListener('click',pair);
const params=new URLSearchParams(location.search);const code=params.get('code');
const savedControllerToken=sessionStorage.getItem('mayuu.controllerToken');
if(savedControllerToken)connect(savedControllerToken);
else if(code){($('pairCode') as HTMLInputElement).value=code;}
function bindStick(){
 const pad=$('moveStick'),knob=$('moveKnob');
 const update=(e:PointerEvent)=>{const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),lim=r.width*.34,len=Math.hypot(dx,dy)||1,k=Math.min(1,lim/len),x=dx*k,y=dy*k;input.forward=Math.max(0,-y/lim)>.18;input.back=Math.max(0,y/lim)>.18;input.left=Math.max(0,-x/lim)>.18;input.right=Math.max(0,x/lim)>.18;knob.style.transform=`translate(${x}px,${y}px)`};
 const reset=()=>{input.forward=input.back=input.left=input.right=false;knob.style.transform='translate(0,0)';movePointer=null};
 pad.addEventListener('pointerdown',e=>{e.preventDefault();movePointer=e.pointerId;pad.setPointerCapture(e.pointerId);update(e)});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===movePointer)update(e)});
 pad.addEventListener('pointerup',reset);pad.addEventListener('pointercancel',reset);
}
bindStick();
function hold(id:string,key:string){const el=$(id);let activePointer:number|null=null;el.addEventListener('pointerdown',e=>{e.preventDefault();activePointer=e.pointerId;el.setPointerCapture?.(e.pointerId);input[key]=true;el.classList.add('pressed')});const off=(e?:PointerEvent)=>{if(e&&activePointer!==null&&e.pointerId!==activePointer)return;activePointer=null;input[key]=false;el.classList.remove('pressed')};['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,off as EventListener));}
hold('sprint','sprint');hold('fire','fire');
$('aim').addEventListener('click',()=>{input.aim=true;flush();setTimeout(()=>input.aim=false,100)});
$('fire').addEventListener('pointerup',()=>input.fire=false);
$('reload').addEventListener('click',()=>{input.reload=true;flush();setTimeout(()=>input.reload=false,100)});
$('loot').addEventListener('click',()=>{input.loot=true;flush();setTimeout(()=>input.loot=false,100)});
$('crouch').addEventListener('click',()=>{input.crouch=true;flush();setTimeout(()=>input.crouch=false,100)});
const look=$('lookPad');
look.addEventListener('pointerdown',e=>{e.preventDefault();lookPointer=e.pointerId;look.setPointerCapture(e.pointerId);lastLook={x:e.clientX,y:e.clientY}});
look.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;const dx=e.clientX-lastLook.x,dy=e.clientY-lastLook.y;lastLook={x:e.clientX,y:e.clientY};input.aimDelta={x:dx*1.4,y:dy*1.4};flush();input.aimDelta=null});
const endLook=()=>{lookPointer=null};look.addEventListener('pointerup',endLook);look.addEventListener('pointercancel',endLook);
$('disconnect').addEventListener('click',()=>{clearInterval(moveInterval);token='';sessionStorage.removeItem('mayuu.controllerToken');const old=socket;socket=null;old?.close();location.href='./controller.html'});
window.addEventListener('pagehide',()=>{clearInterval(moveInterval);socket?.close()});
