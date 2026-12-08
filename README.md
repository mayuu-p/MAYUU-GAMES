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
