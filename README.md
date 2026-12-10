# MAYUU GAMES

Browser-first 3D battle royale prototype.

## Stack
- HTML5: document shell
- CSS3: responsive HUD and menus
- TypeScript: game systems and input
- Three.js / WebGL: real-time 3D rendering
- GLSL: future custom GPU shaders
- Node.js + TypeScript: planned authoritative API and multiplayer services
- PostgreSQL: planned persistent player and match data (`backend/schema.sql`)
- GLB/glTF: planned 3D asset format

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite.

## Production build
Run `npm run build`; Vite outputs the website to `dist/`.

## Current scope
The current browser prototype includes a basic 3D arena, player movement, bot enemies, shooting, reload, health and a survival timer. It is not yet a production battle royale, has no online multiplayer, and has not been device-tested.

## Dual-mobile controller (experimental)

The game page now includes a **2ND SCREEN** pairing launcher. The second device uses `/MAYUU-GAMES/controller.html` for movement, camera look, fire, ADS, sprint, crouch, reload, loot, and a tactical HUD/minimap.

### Realtime server
1. Deploy `backend/server.js` to a persistent Node.js 20+ host with WebSocket support.
2. Follow `backend/README.md` and restrict `ALLOWED_ORIGINS` to your Pages origin.
3. Set the Vite build variable `VITE_GAME_SERVER_URL` to the backend HTTPS origin before building the Pages site.
4. Rebuild and publish both `index.html` and `controller.html` from `dist/`.

Both phones use the relay, so same-Wi-Fi and remote-network use are supported as long as both have internet access. A LAN-only setup needs the frontend and realtime server served from a local HTTPS origin.

### Current limitations
This is a first dual-device control prototype, not a finished online battle royale. The current relay is in-memory and must be upgraded to Redis-backed sessions, rate limiting and an authoritative match server before public matches. The spectator is tactical HUD/minimap only; it does not stream the 3D game video. The existing game remains a prototype and needs GLB character/animation, world art, server-authoritative combat, and physical-device performance testing.
