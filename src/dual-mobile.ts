import QRCode from 'qrcode';
import './dual-mobile.css';
type Packet = { type:string; [key:string]:any };
declare global { interface Window { __MAYUU_GAME__?: {start?:()=>void;shoot?:()=>void;reload?:()=>void;applyControllerInput?:(input:any)=>void}; __mayuuGameBooted?:boolean; __mayuuBattleRequested?:boolean } }

const API_BASE = String((import.meta as any).env?.VITE_GAME_SERVER_URL || '').trim().replace(/\/$/, '');
const requireApiBase = () => {
  if (!API_BASE) throw new Error('Realtime backend URL is not configured. Set VITE_GAME_SERVER_URL in the GitHub Pages build.');
  return API_BASE;
};
const wsBase = () => requireApiBase().replace(/^http/,'ws') + '/ws';
const httpBase = () => requireApiBase();
let gameSocket: WebSocket | null = null;
let gameToken = sessionStorage.getItem('mayuu.gameToken') || '';

function send(socket:WebSocket|null, packet:Packet) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet));
}
function setRemoteMode(connected:boolean){
 document.body.classList.toggle('remote-controller-active',connected);
 const api=(window as any).__MAYUU_GAME__;
 if(!connected&&typeof api?.clearControllerInput==='function')api.clearControllerInput();
 say(connected?'EXTERNAL CONTROLLER ACTIVE · GAME TOUCH HUD HIDDEN':'CONTROLLER DISCONNECTED · GAME TOUCH HUD RESTORED');
}
function applyRemoteInput(input:any) {
 const api=(window as any).__MAYUU_GAME__;
 if(typeof api?.applyControllerInput==='function')api.applyControllerInput(input);
}
function gameState() {
  const read=(id:string)=>document.getElementById(id)?.textContent?.trim()||'';
  const map=document.getElementById('minimapCanvas') as HTMLCanvasElement|null;
  return {hp:read('hp'),ammo:read('ammo'),kills:read('kills'),alive:read('alive'),time:read('time'),zone:read('zoneNotice'),driving:!!(window as any).__MAYUU_GAME__?.isDriving?.(),map:map?.toDataURL('image/jpeg',.55)||''};
}
function connectGame(token:string) {
  let endpoint:string;
  try { endpoint=wsBase(); } catch (error:any) { say(error.message); return; }
  gameToken=token;sessionStorage.setItem('mayuu.gameToken',token);
  if(gameSocket && gameSocket.readyState< WebSocket.CLOSING) gameSocket.close();
  const socket=new WebSocket(endpoint+'?token='+encodeURIComponent(token));
  gameSocket=socket;
  socket.onopen=()=>{if(gameSocket===socket)say('CONTROLLER LINK READY');};
  socket.onmessage=e=>{if(gameSocket!==socket)return;try{const p=JSON.parse(e.data);if(p.type==='input')applyRemoteInput(p.input);if(p.type==='controller-status')setRemoteMode(!!p.connected)}catch{}};
  socket.onclose=()=>{if(gameSocket!==socket)return;gameSocket=null;setRemoteMode(false);say('CONTROLLER LINK LOST · RECONNECTING');setTimeout(()=>{if(gameToken===token && !gameSocket)connectGame(token)},1800)};
  socket.onerror=()=>{if(gameSocket===socket)say('BACKEND CONNECTION FAILED');};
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
    const res=await fetch(httpBase()+'/api/pair/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({})});
    if(!res.ok){const detail=await res.json().catch(()=>({}));throw new Error(detail.error||'Pairing server error ('+res.status+').');}
    const data=await res.json();
    connectGame(data.gameToken);
    const url=new URL('./controller.html',location.href);url.searchParams.set('code',data.code);
    const qr=QRCode.toDataURL(url.toString(),{width:220,margin:1,color:{dark:'#07131d',light:'#ffffff'}});
    const qrImage=await qr;
    document.getElementById('dualQr')!.innerHTML='<img alt="Controller pairing QR code" src="'+qrImage+'">';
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
  window.addEventListener('pagehide',()=>setRemoteMode(false));
  window.setInterval(()=>{if(gameSocket?.readyState===WebSocket.OPEN)send(gameSocket,{type:'state',state:gameState()})},1000);
}
if(document.getElementById('game')) {
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installGameUi,{once:true});else installGameUi();
}
