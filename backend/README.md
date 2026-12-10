# MAYUU GAMES realtime server

Node 20+ required.

## Run
```sh
cd backend
npm install
ALLOWED_ORIGINS=https://mayuu-p.github.io node server.js
```

The service exposes `POST /api/pair/create`, `POST /api/pair/join`, `GET /health`, and authenticated `/ws`.

Deploy this service to a persistent Node host that supports WebSockets (not GitHub Pages or serverless functions with short-lived execution). Configure `VITE_GAME_SERVER_URL` at Vite build time to its HTTPS origin, e.g. `https://game-api.example.com`. The matching WebSocket endpoint must be reachable as WSS.

## Security / prototype limits
- Pair codes expire after two minutes; session tokens are random, separate by role, and transmitted only over HTTPS/WSS in production.
- Set `ALLOWED_ORIGINS` to the exact production and preview origins.
- This is a relay prototype with in-memory sessions. Restarting the server invalidates all pairings. Add Redis-backed sessions, rate limiting, durable match state, TURN for WebRTC video and authoritative server simulation before public multiplayer release.
- The spectator panel currently shows tactical HUD values; it does not yet stream the rendered game video.
- Same-Wi-Fi and remote devices both work through this relay when both can reach the configured server. For offline LAN-only play, deploy the same server on a local host and point both clients at its LAN URL.
