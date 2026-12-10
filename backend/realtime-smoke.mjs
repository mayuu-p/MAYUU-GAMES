import assert from 'node:assert/strict';
import { WebSocket } from 'ws';

const base = (process.env.GAME_SERVER_URL || 'https://mayuu-games-realtime-production.up.railway.app').replace(/\/$/, '');
const wsBase = base.replace(/^http/, 'ws') + '/ws';
const timeout = (ms, label) => new Promise((_, reject) => setTimeout(() => reject(new Error(label + ' timed out')), ms));
async function jsonPost(path, body) {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  assert.equal(response.ok, true, path + ' failed: ' + JSON.stringify(data));
  return data;
}
function openSocket(token) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsBase + '?token=' + encodeURIComponent(token));
    const timer = setTimeout(() => { socket.terminate(); reject(new Error('WebSocket open timed out')); }, 8000);
    socket.once('open', () => { clearTimeout(timer); resolve(socket); });
    socket.once('error', error => { clearTimeout(timer); reject(error); });
  });
}
function nextPacket(socket, predicate, label) {
  return Promise.race([
    new Promise((resolve, reject) => {
      const onMessage = raw => {
        let packet;
        try { packet = JSON.parse(raw.toString()); } catch { return; }
        if (predicate(packet)) { socket.off('message', onMessage); resolve(packet); }
      };
      socket.on('message', onMessage);
      socket.once('error', reject);
      socket.once('close', () => reject(new Error(label + ': socket closed early')));
    }),
    timeout(8000, label)
  ]);
}

const healthResponse = await fetch(base + '/health');
assert.equal(healthResponse.status, 200, 'health endpoint must return 200');
const health = await healthResponse.json();
assert.equal(health.ok, true, 'backend health must be ok');
assert.equal(health.database, 'connected', 'Neon database must be connected');

const created = await jsonPost('/api/pair/create', {});
assert.match(created.code, /^\d{6}$/, 'pair code must be six digits');
assert.ok(created.gameToken, 'game token missing');
const joined = await jsonPost('/api/pair/join', { code: created.code });
assert.ok(joined.controllerToken, 'controller token missing');

const game = await openSocket(created.gameToken);
let controller;
try {
  const pairedWait = nextPacket(game, p => p.type === 'controller-status' && p.connected === true, 'controller pairing');
  controller = await openSocket(joined.controllerToken);
  const paired = await pairedWait;
  assert.equal(paired.connected, true);

  const inputWait = nextPacket(game, p => p.type === 'input', 'controller input relay');
  controller.send(JSON.stringify({ type: 'input', input: {
    forward: true, back: false, left: false, right: true, sprint: true,
    fire: true, reload: false, loot: false, aim: false, crouch: false,
    aimDelta: { x: 12, y: -4 }
  }}));
  const relayed = await inputWait;
  assert.equal(relayed.input.forward, true);
  assert.equal(relayed.input.right, true);
  assert.equal(relayed.input.fire, true);
  assert.deepEqual(relayed.input.aimDelta, { x: 12, y: -4 });

  const stateWait = nextPacket(controller, p => p.type === 'state' && p.state?.hp === '100', 'spectator state relay');
  game.send(JSON.stringify({ type: 'state', state: { hp: '100', ammo: '30 / 90', kills: '0', alive: '10', time: '00:01', zone: 'SAFE' } }));
  const state = await stateWait;
  assert.equal(state.state.alive, '10');
  console.log('PASS: Railway health + Neon DB + create/join pairing + authenticated WebSockets + input/state relay');
} finally {
  game.close();
  controller?.close();
}
