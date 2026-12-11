# MAYUU GAMES — Optimized Realism Upgrade Plan

## Approved product direction
- Visual target: optimized, realistic, original third-person battle royale.
- Platforms: Android and desktop browsers.
- Art pipeline: mixed licensed/CC0 ready-made GLB assets plus custom Blender assets.
- Runtime: Three.js / WebGL, Vite, TypeScript.
- Physics target: Rapier 3D, introduced behind a controlled migration rather than replacing every collision path in one risky change.
- Hosting: GitHub Pages for the client; persistent Node.js hosting for multiplayer services.

This is a staged upgrade plan, not a claim that the current prototype already has GTA V fidelity or production multiplayer.

## Current repository baseline (inspected 2026-12-11)
The existing prototype already contains:
- Three.js renderer, procedural arena and instanced tree meshes.
- A GLTF soldier loader with a procedural fallback.
- Basic player movement, hand-written obstacle checks, terrain-height sampling and a simple vehicle model.
- A first-pass bot system, weapon/inventory actions, audio synthesis and adaptive render scaling.
- A second-screen controller relay and GitHub Pages Vite build workflow.

Known gaps:
- Player/vehicle collision and suspension are custom approximations, not complete rigid-body simulation.
- Terrain is procedural and limited; current world-cell visibility is not a complete asset streaming/LOD pipeline.
- The soldier GLB currently has a remote example-model dependency; production art should be packaged locally.
- The WebSocket service relays input/state; it is not an authoritative multiplayer simulation server.
- Real Android/desktop performance testing is not evidenced by source code or CI.

## Upgrade phases and acceptance gates

### Phase 0 — Stable delivery and diagnostics
- Keep Vite as the only production entrypoint; deploy generated dist output through GitHub Pages Actions.
- Preserve the two-page game/controller build and run smoke tests before deployment.
- Add opt-in runtime diagnostics (?debug=1 or F3) for FPS, frame time, render scale, pixel ratio, triangles, draw calls, geometry count and texture count.
- Validate live game and controller entrypoints after each production deployment.

Acceptance: production HTML references Vite bundles, both pages load, smoke tests pass, and diagnostics report renderer counters without GPU readbacks.

### Phase 1 — Art and asset pipeline
- Store runtime assets under public/assets/ and load them locally; do not depend on a third-party model URL for the main player.
- Author/export GLB from Blender. Use consistent real-world scale, applied transforms, named animation clips, PBR metallic-roughness materials and explicit collision proxies.
- Use KTX2/Basis textures for GPU-friendly delivery and Meshopt/Draco compression where the loader/build pipeline supports it.
- Asset groups: characters, weapons, vehicles, buildings/interiors, vegetation, props, audio and environment maps.
- Record source, license, attribution requirements, file size, texture dimensions and target LOD in an asset manifest.
- Never bundle ripped GTA V or Free Fire proprietary assets. Use original work or assets whose licenses permit game redistribution.

Acceptance: the player, one vehicle, one building kit and one vegetation set load from the repository; missing assets fail gracefully to a known fallback; no essential gameplay model relies on an external hotlink.

### Phase 2 — Real physics migration
- Add Rapier 3D as the simulation authority for dynamic bodies.
- Use fixed-step simulation (1/60 s baseline) with accumulated frame time and interpolation for rendering.
- Create capsule/collider shapes for the player, static colliders for buildings/rocks/trees, trigger volumes for doors/loot and compound colliders for vehicles.
- Implement slope grounding, step handling, jump/fall, friction, restitution, sliding and camera obstruction against physics queries.
- Replace the current vehicle approximation incrementally with suspension rays, wheel friction, steering, braking, reverse and damage state.
- Keep render meshes separate from collision shapes; use simple colliders instead of triangle-mesh collision for every prop.

Acceptance: repeatable collision tests show no wall tunnelling at target speeds, no vehicle/building penetration, stable grounding on slopes, and valid door-only entry paths.

### Phase 3 — Animation and combat
- Use a rigged humanoid with idle, walk, run, sprint, strafe, jump, fall, land, crouch, prone, reload, fire, hit and vehicle enter/exit clips.
- Blend animation by movement state and speed; use upper-body layers for aim/fire/reload.
- Add weapon sockets, attachment compatibility, inventory capacity, ammo rules, recoil, projectile/hitscan policy and authoritative hit validation.
- Keep animation and weapon state deterministic enough to be reproduced by the server later.

Acceptance: no T-pose after load, transitions do not snap, weapon sockets remain aligned, and combat actions update ammo/health exactly once.

### Phase 4 — World streaming and rendering
- Divide the map into streaming cells with explicit load/unload lifecycle and memory budgets.
- Add LOD0/LOD1/LOD2 or impostors for vegetation, buildings and props; use instancing for repeated static assets.
- Add frustum and distance culling, occlusion where worthwhile, texture atlases and compressed textures.
- Use PBR materials, environment lighting, shadow quality tiers, fog/atmosphere and post-processing only within the active quality budget.
- Provide Smooth / Standard / High profiles with adaptive render scale and a safe fallback for WebGL context loss.

Acceptance: no unbounded asset growth while traversing the map; visual pop-in is controlled; mobile quality can reduce shadows, effects and render scale without breaking gameplay.

### Phase 5 — Audio and AI
- Replace placeholder synthesized cues with licensed/original spatial audio: footsteps by surface, weapon reports, reloads, vehicles, wind, ambience and indoor/outdoor filtering.
- Use navmesh or a bounded pathfinding grid for bots; include line-of-sight, cover seeking, perception ranges, cooldowns and difficulty profiles.
- Budget AI updates so distant bots update less frequently.

Acceptance: sound follows gameplay state and position; bots route around obstacles, stop shooting through solid walls and do not all update at maximum frequency.

### Phase 6 — Multiplayer authority
- Keep the existing pairing relay as controller transport only.
- Add a separate authoritative match simulation: server-owned player transforms, movement validation, health, ammo, loot, zone, vehicle state and hit resolution.
- Add reconnect policy, rate limits, anti-replay sequence numbers, match persistence and observability.
- Use a fixed server tick and client prediction/reconciliation only after single-player physics is stable.

Acceptance: clients cannot authoritatively set health, ammo, kills, loot or hit results; disconnect/reconnect does not duplicate actions.

### Phase 7 — Device validation and release
- Test real Android devices at low/mid/high tiers and desktop integrated/discrete GPUs.
- Record device, browser, viewport, GPU, average/1% low FPS, frame-time spikes, memory and thermal behaviour.
- Performance goals are targets, not guarantees: 60 FPS on supported mobile hardware and 120 FPS on capable desktops; 144 FPS only where the device and display sustain it.
- Test multitouch (movement + look + fire + jump), landscape changes, controller pairing, disconnect recovery and low-memory behaviour.

Acceptance: publish a device test matrix with measured results; do not label a target as achieved without measurements.

## Asset folder convention
public/assets/
  models/characters/
  models/weapons/
  models/vehicles/
  models/buildings/
  models/vegetation/
  models/props/
  textures/
  environments/
  audio/
  manifests/

Each imported asset must include a license/source record and optimized runtime export. Keep editable Blender source outside the browser payload where practical.

## Immediate next engineering tasks
1. Keep production Pages deployment on the Vite artifact and investigate stale-cache reports against live built HTML.
2. Use F3 diagnostics on actual Android and desktop hardware to identify CPU/GPU bottlenecks.
3. Replace the remotely hosted example soldier with a locally packaged, licensed production character.
4. Integrate Rapier in a dedicated physics adapter and migrate one system at a time, starting with player grounding and static collision.
5. Add repeatable physics and asset-loading tests before expanding the world.
