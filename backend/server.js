import http from 'node:http';
import { randomInt, randomBytes, createHash } from 'node:crypto';
import { Pool } from 'pg';
import { WebSocketServer, WebSocket } from 'ws';

const PORT = Number(process.env.PORT || 8787);
const DATABASE_URL = process.env.DATABASE_URL;
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://mayuu-p.github.io')
  .split(',').map(value => value.trim()).filter(Boolean);
if (!DATABASE_URL) throw new Error('DATABASE_URL is required (Neon PostgreSQL connection string).');

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});
const sockets = new Map();
const json = (res, status, data) => {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': res.reqOrigin || 'https://mayuu-p.github.io',
    'vary': 'Origin',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS'
  });
  res.end(JSON.stringify(data));
};
const hash = value => createHash('sha256').update(value).digest('hex');
const allowedOrigin = origin => !origin || ORIGINS.includes(origin);

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  res.reqOrigin = allowedOrigin(origin) ? (origin || ORIGINS[0]) : ORIGINS[0];
  if (!allowedOrigin(origin)) return json(res, 403, { error: 'Origin not allowed' });
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': res.reqOrigin,
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      'vary': 'Origin'
    });
    return res.end();
  }

  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/health') {
    try {
      await pool.query('SELECT 1');
      return json(res, 200, { ok: true, service: 'MAYUU GAMES realtime', database: 'connected' });
    } catch {
      return json(res, 503, { ok: false, service: 'MAYUU GAMES realtime', database: 'unavailable' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/pair/create') {
    try {
      let code;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = String(randomInt(100000, 1000000));
        const gameToken = randomBytes(32).toString('base64url');
        const expiresAt = new Date(Date.now() + 120_000);
        const sessionExpiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
        try {
          await pool.query(
            'INSERT INTO public.game_pair_sessions (code, game_token_hash, expires_at, session_expires_at) VALUES ($1,$2,$3,$4)',
            [candidate, hash(gameToken), expiresAt, sessionExpiresAt]
          );
          code = candidate;
          return json(res, 201, { code, gameToken, expiresAt: expiresAt.toISOString() });
        } catch (error) {
          if (error.code !== '23505') throw error;
        }
      }
      return json(res, 503, { error: 'Could not allocate a pairing code. Try again.' });
    } catch (error) {
      console.error('pair/create failed:', error.message);
      return json(res, 503, { error: 'Pairing service or Neon database unavailable.' });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/pair/join') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 4096) req.destroy();
    });
    req.on('end', async () => {
      try {
        const { code } = JSON.parse(body || '{}');
        if (!/^\d{6}$/.test(String(code || ''))) return json(res, 400, { error: 'Enter a valid six-digit code.' });
        const controllerToken = randomBytes(32).toString('base64url');
        const result = await pool.query(
          `UPDATE public.game_pair_sessions
             SET controller_token_hash = $2, paired_at = now(), last_seen_at = now()
           WHERE code = $1 AND paired_at IS NULL AND expires_at > now() AND session_expires_at > now()
           RETURNING id`,
          [String(code), hash(controllerToken)]
        );
        if (!result.rowCount) return json(res, 404, { error: 'Pairing code is invalid, expired or already used.' });
        return json(res, 200, { controllerToken });
      } catch (error) {
        console.error('pair/join failed:', error.message);
        return json(res, 400, { error: 'Invalid pairing request or database unavailable.' });
      }
    });
    return;
  }

  return json(res, 404, { error: 'Not found' });
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
server.on('upgrade', async (req, socket, head) => {
  try {
    const origin = req.headers.origin || '';
    if (!allowedOrigin(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      return socket.destroy();
    }
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/ws') return socket.destroy();
    const token = url.searchParams.get('token') || '';
    if (token.length < 32) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      return socket.destroy();
    }
    const result = await pool.query(
      `SELECT id, game_token_hash, controller_token_hash
         FROM public.game_pair_sessions
        WHERE session_expires_at > now()
          AND (game_token_hash = $1 OR controller_token_hash = $1)
        LIMIT 1`,
      [hash(token)]
    );
    if (!result.rowCount) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      return socket.destroy();
    }
    const row = result.rows[0];
    const role = row.game_token_hash.trim() === hash(token) ? 'game' : 'controller';
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, { pairId: row.id, role }));
    await pool.query('UPDATE public.game_pair_sessions SET last_seen_at = now() WHERE id = $1', [row.id]);
  } catch (error) {
    console.error('websocket auth failed:', error.message);
    socket.write('HTTP/1.1 503 Service Unavailable\r\n\r\n');
    socket.destroy();
  }
});

const send = (ws, packet) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(packet));
};
wss.on('connection', (ws, session) => {
  const { pairId, role } = session;
  const pair = sockets.get(pairId) || { game: null, controller: null };
  if (role === 'game') {
    pair.game?.close(4001, 'Replaced');
    pair.game = ws;
    send(pair.game, { type: 'controller-status', connected: !!pair.controller });
    send(pair.controller, { type: 'controller-status', connected: true });
  } else {
    pair.controller?.close(4001, 'Replaced');
    pair.controller = ws;
    send(pair.game, { type: 'controller-status', connected: true });
  }
  sockets.set(pairId, pair);

  ws.on('message', raw => {
    let packet;
    try { packet = JSON.parse(raw.toString()); } catch { return; }
    if (role === 'controller' && packet.type === 'input') {
      const input = packet.input || {};
      const axis = value => Number.isFinite(Number(value)) ? Math.max(-1, Math.min(1, Number(value))) : 0;
      const safe = {
        moveX: axis(input.moveX), moveY: axis(input.moveY),
        lookX: axis(input.lookX), lookY: axis(input.lookY),
        sprint: !!input.sprint, fire: !!input.fire, reload: !!input.reload,
        jump: !!input.jump, crouch: !!input.crouch, prone: !!input.prone,
        loot: !!input.loot, aim: !!input.aim, gloo: !!input.gloo, grenade: !!input.grenade,
        med: !!input.med, vehicle: !!input.vehicle, parachute: !!input.parachute,
        swim: !!input.swim, inventory: !!input.inventory, autoLoot: !!input.autoLoot,
        freeLook: !!input.freeLook,
        weaponRifle: !!input.weaponRifle, weaponPistol: !!input.weaponPistol,
        weaponMelee: !!input.weaponMelee,
        vehicleUp: !!input.vehicleUp, vehicleDown: !!input.vehicleDown,
        vehicleLeft: !!input.vehicleLeft, vehicleRight: !!input.vehicleRight
      };
      send(pair.game, { type: 'input', input: safe });
    }
    if (role === 'game' && packet.type === 'state') send(pair.controller, { type: 'state', state: packet.state });
  });

  ws.on('close', () => {
    if (role === 'game' && pair.game === ws) {
      pair.game = null;
      send(pair.controller, { type: 'controller-status', connected: false });
    }
    if (role === 'controller' && pair.controller === ws) {
      pair.controller = null;
      send(pair.game, { type: 'controller-status', connected: false });
    }
    if (!pair.game && !pair.controller) sockets.delete(pairId);
  });
});

const cleanup = setInterval(() => {
  pool.query('DELETE FROM public.game_pair_sessions WHERE session_expires_at < now()')
    .catch(error => console.error('session cleanup failed:', error.message));
}, 5 * 60 * 1000);
cleanup.unref();

await pool.query('SELECT 1');
server.listen(PORT, '0.0.0.0', () => console.log('MAYUU GAMES realtime server listening on ' + PORT));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    clearInterval(cleanup);
    server.close();
    await pool.end();
    process.exit(0);
  });
}
