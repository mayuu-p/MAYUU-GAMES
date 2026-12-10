import QRCode from 'qrcode';
import './dual-mobile.css';
type Role = 'game' | 'controller';
type Packet = { type:string; [key:string]:any };
declare global { interface Window { __MAYUU_GAME__?: {start?:()=>void;shoot?:()=>void;reload?:()=>void}; __mayuuGameBooted?:boolean; __mayuuBattleRequested?:boolean } }

const API_BASE = (import.meta as any).env?.VITE_GAME_SERVER_URL || '';
const wsBase = () => {
  if (API_BASE) return API_BASE.replace(/^http/,'ws').replace(/\/$/,'') + '/ws';
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return protocol + '//' + location.host + '/ws';
};
const httpBase = () => API_BASE.replace(/\/$/,'');
let gameSocket: WebSocket | null = null;
let lastInput:any={};
let gameToken = sessionStorage.getItem('mayuu.gameToken') || '';

function send(socket:WebSocket|null, packet:Packet) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet));
}
function pressKey(code:string, down:boolean) {
  document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
}
function trigger(id:string) {
  (document.getElementById(id) as HTMLButtonElement|null)?.click();
}
function applyRemoteInput(input:any) {
  if (!input || typeof input !== 'object') return;
  const keyMap:Record<string,string>={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'};
  for (const [name,code] of Object.entries(keyMap)) pressKey(code,!!input[name]);
  const sprint=document.getElementById('sprintBtn');
  if(!!input.sprint!==!!lastInput.sprint)sprint?.dispatchEvent(new PointerEvent(input.sprint?'pointerdown':'pointerup',{bubbles:true,pointerId:88,pointerType:'touch'}));
  if(input.jump&&!lastInput.jump)pressKey('Space',true);
  if(!input.jump&&lastInput.jump)pressKey('Space',false);
  if(input.crouch&&!lastInput.crouch)trigger('crouchBtn');
  if(input.loot&&!lastInput.loot)trigger('interactBtn');
  if(input.aim&&!lastInput.aim)trigger('aimBtn');
  const remoteFire=document.getElementById('mobileFire');
  if(!!input.fire!==!!lastInput.fire){
    remoteFire?.dispatchEvent(new PointerEvent(input.fire?'pointerdown':'pointerup',{bubbles:true,pointerId:89,pointerType:'touch',isPrimary:true}));
  }
  if(input.reload&&!lastInput.reload)trigger('reload');
  lastInput={...input};
  if (input.aimDelta && Number.isFinite(input.aimDelta.x) && Number.isFinite(input.aimDelta.y)) {
    const canvas=document.querySelector('#game canvas') as HTMLElement|null;
    if(canvas){
      const rect=canvas.getBoundingClientRect(),x=rect.left+rect.width*.5,y=rect.top+rect.height*.5;
      canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:77,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));
      canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:77,pointerType:'touch',clientX:x-input.aimDelta.x,clientY:y-input.aimDelta.y,bubbles:true}));
      canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:77,pointerType:'touch',clientX:x-input.aimDelta.x,clientY:y-input.aimDelta.y,bubbles:true}));
    }
  }
}
function gameState() {
  const read=(id:string)=>document.getElementById(id)?.textContent?.trim()||'';
  const map=document.getElementById('minimapCanvas') as HTMLCanvasElement|null;
  return {hp:read('hp'),ammo:read('ammo'),kills:read('kills'),alive:read('alive'),time:read('time'),zone:read('zoneNotice'),map:map?.toDataURL('image/jpeg',.55)||''};
}
function connectGame(token:string) {
  gameToken=token;sessionStorage.setItem('mayuu.gameToken',token);
  if(gameSocket && gameSocket.readyState< WebSocket.CLOSING) gameSocket.close();
  const socket=new WebSocket(wsBase()+'?token='+encodeURIComponent(token));
  gameSocket=socket;
  socket.onopen=()=>{if(gameSocket===socket)say('CONTROLLER LINK READY');};
  socket.onmessage=e=>{if(gameSocket!==socket)return;try{const p=JSON.parse(e.data);if(p.type==='input')applyRemoteInput(p.input);if(p.type==='controller-status')say(p.connected?'CONTROLLER CONNECTED':'CONTROLLER DISCONNECTED')}catch{}};
  socket.onclose=()=>{if(gameSocket!==socket)return;gameSocket=null;say('CONTROLLER LINK LOST · RECONNECTING');setTimeout(()=>{if(gameToken===token && !gameSocket)connectGame(token)},1800)};
}
function say(message:string){const el=document.getElementById('dualStatus');if(el)el.textContent=message}
function makePanel(){
  if(document.getElementById('dualMobilePanel'))return;
  const panel=document.createElement('section');panel.id='dualMobilePanel';panel.innerHTML='<div class="dual-card"><button class="dual-close" id="dualClose" aria-label="Close">×</button><div class="dual-kicker">MAYUU GAMES · LINK SYSTEM</div><h2>SECOND SCREEN</h2><p>Pair a second phone as a wireless controller and tactical spectator.</p><div id="dualQr">GENERATING SECURE PAIRING…</div><div class="dual-code" id="dualCode"></div><div id="dualStatus" role="status">CREATING PAIRING SESSION…</div><button id="dualCreate" class="dual-primary">NEW PAIRING CODE</button><a href="./controller.html" class="dual-link">OPEN CONTROLLER ON THIS DEVICE</a></div>';
  document.body.appendChild(panel);
  document.getElementById('dualClose')!.addEventListener('click',()=>panel.classList.remove('open'));
  document.getElementById('dualCreate')!.addEventListener('click',createPairing);
}
async function createPairing(){
  try{
    say('CREATING SECURE SESSION…');
    const res=await fetch(httpBase()+'/api/pair/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origin:location.origin})});
    if(!res.ok)throw new Error('Game server unavailable ('+res.status+'). Configure VITE_GAME_SERVER_URL.');
    const data=await res.json();
    connectGame(data.gameToken);
    const url=new URL('./controller.html',location.href);url.searchParams.set('code',data.code);
    const qr=document.getElementById('dualQr')!;
    const qrImage=await QRCode.toDataURL(url.toString(),{width:220,margin:1,color:{dark:'#07131d',light:'#ffffff'}});
    qr.innerHTML='<img alt="Controller pairing QR code" src="'+qrImage+'">';
    document.getElementById('dualCode')!.textContent='PAIR CODE  '+data.code;
    say('SCAN QR WITH PHONE 2 · EXPIRES IN 2 MINUTES');
  }catch(e:any){say(e.message||'PAIRING FAILED')}
}
function installGameUi(){
  makePanel();
  const button=document.createElement('button');button.id='dualOpen';button.className='dual-open';button.textContent='2ND SCREEN';
  button.addEventListener('click',()=>{document.getElementById('dualMobilePanel')?.classList.add('open');if(gameToken)connectGame(gameToken)});
  document.body.appendChild(button);
  if(gameToken)connectGame(gameToken);
  window.setInterval(()=>{if(gameSocket?.readyState===WebSocket.OPEN)send(gameSocket,{type:'state',state:gameState()})},1000);
}
if(document.getElementById('game')) {
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installGameUi,{once:true});else installGameUi();
}
