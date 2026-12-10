import http from 'node:http';
import { randomInt, randomBytes, createHash } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';

const PORT=Number(process.env.PORT||8787);
const ORIGINS=(process.env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);
const pairs=new Map(),sessions=new Map();
const json=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':'*','access-control-allow-headers':'content-type'});res.end(JSON.stringify(data))};
const cleanExpired=()=>{const now=Date.now();for(const [code,p] of pairs){if(p.sessionExpires<now||(!p.paired&&p.expires<now)){pairs.delete(code);sessions.delete(p.gameToken);sessions.delete(p.controllerToken)}}};
const server=http.createServer((req,res)=>{
 if(req.method==='OPTIONS'){res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-methods':'POST,GET,OPTIONS','access-control-allow-headers':'content-type'});return res.end()}
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/health')return json(res,200,{ok:true,service:'MAYUU GAMES realtime',activePairs:pairs.size});
 if(req.method==='POST'&&url.pathname==='/api/pair/create'){
  cleanExpired();let code;do{code=String(randomInt(100000,1000000))}while(pairs.has(code));
  const gameToken=randomBytes(32).toString('base64url'),controllerToken=randomBytes(32).toString('base64url');
  const now=Date.now();
  const pair={code,gameToken,controllerToken,expires:now+120000,sessionExpires:now+8*60*60*1000,game:null,controller:null,paired:false};
  pairs.set(code,pair);sessions.set(gameToken,{pair,role:'game'});sessions.set(controllerToken,{pair,role:'controller'});
  return json(res,201,{code,gameToken,expiresAt:pair.expires});
 }
 if(req.method==='POST'&&url.pathname==='/api/pair/join'){
  let body='';req.on('data',c=>body+=c);req.on('end',()=>{try{cleanExpired();const {code}=JSON.parse(body||'{}');const pair=pairs.get(String(code||''));if(!pair||pair.paired||pair.expires<Date.now())return json(res,404,{error:'Pairing code is invalid, already used or expired'});pair.paired=true;return json(res,200,{controllerToken:pair.controllerToken})}catch{return json(res,400,{error:'Invalid request'})}});
  return;
 }
 return json(res,404,{error:'Not found'});
});
const wss=new WebSocketServer({noServer:true,maxPayload:16*1024});
server.on('upgrade',(req,socket,head)=>{
 const origin=req.headers.origin;
 if(ORIGINS.length&&origin&&!ORIGINS.includes(origin)){socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');return socket.destroy()}
 const url=new URL(req.url,'http://localhost');if(url.pathname!=='/ws'){socket.destroy();return}
 const session=sessions.get(url.searchParams.get('token')||'');if(!session||session.pair.sessionExpires<Date.now()){socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');return socket.destroy()}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,session));
});
const send=(ws,data)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
wss.on('connection',(ws,session)=>{
 const {pair,role}=session;
 if(role==='game'){pair.game?.close(4001,'Replaced');pair.game=ws;send(pair.controller,{type:'controller-status',connected:true})}
 else{pair.controller?.close(4001,'Replaced');pair.controller=ws;send(pair.game,{type:'controller-status',connected:true})}
 ws.on('message',raw=>{
  let msg;try{msg=JSON.parse(raw.toString())}catch{return}
  if(role==='controller'&&msg.type==='input'){
   const i=msg.input||{};const safe={forward:!!i.forward,back:!!i.back,left:!!i.left,right:!!i.right,sprint:!!i.sprint,fire:!!i.fire,reload:!!i.reload,jump:!!i.jump,jumpReleased:!i.jump,crouch:!!i.crouch,loot:!!i.loot,aim:!!i.aim,aimDelta:i.aimDelta&&Number.isFinite(i.aimDelta.x)&&Number.isFinite(i.aimDelta.y)?{x:Math.max(-160,Math.min(160,i.aimDelta.x)),y:Math.max(-160,Math.min(160,i.aimDelta.y))}:null};
   send(pair.game,{type:'input',input:safe});
  }
  if(role==='game'&&msg.type==='state')send(pair.controller,{type:'state',state:msg.state});
 });
 ws.on('close',()=>{if(role==='game'&&pair.game===ws){pair.game=null;send(pair.controller,{type:'controller-status',connected:false})}if(role==='controller'&&pair.controller===ws){pair.controller=null;send(pair.game,{type:'controller-status',connected:false})}});
});
server.listen(PORT,'0.0.0.0',()=>console.log('MAYUU realtime server listening on '+PORT));
