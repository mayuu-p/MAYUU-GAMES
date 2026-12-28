import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => readFileSync(new URL(path, import.meta.url).pathname, 'utf8');
const html = read('../index.html');
const game = read('../src/main.ts');
const css = read('../src/style.css');
const vite = read('../vite.config.ts');
const controller = read('../controller.html');
const controllerLogic = read('../src/controller.ts');
const relay = read('../backend/server.js');
const dual = read('../src/dual-mobile.ts');
const settings = read('../src/settings.ts');

const requiredIds = [
  'game', 'start', 'startBtn', 'minimapCanvas', 'compass',
  'alive', 'kills', 'time', 'hp', 'healthbar', 'ammo',
  'joystick', 'stickKnob', 'mobileFire', 'reload',
  'slotRifle', 'slotPistol', 'slotMelee', 'slotMed'
];

for (const id of requiredIds) {
  assert.ok(html.includes(`id="${id}"`), `Missing required game UI element: #${id}`);
}

for (const feature of [
  'function startGame', 'function movePlayer', 'function updateCamera',
  'function enhancedShoot', 'function enhancedReload', 'function pickupNearby',
  'function deployGloo', 'function updateBattleSystems', 'function endMatch',
  'new THREE.WebGLRenderer', 'new THREE.AnimationMixer'
]) {
  assert.ok(game.includes(feature), `Missing required gameplay system: ${feature}`);
}

assert.ok(vite.includes("base: '/MAYUU-GAMES/'"), 'GitHub Pages base path is incorrect');
assert.ok(css.includes('.joystick') && css.includes('.fire'), 'Mobile control styles are missing');
assert.ok(html.includes('src/main.ts'), 'Game entry module is missing');
assert.ok(game.includes("import './dual-mobile';"), 'Second-screen controller must be bundled with the game entry');
assert.ok(!html.includes('src/dual-mobile.ts'), 'Second-screen controller must not be loaded as a separate raw TypeScript module');
assert.ok(controller.includes('src/controller.ts'), 'Controller entry module is missing');
assert.ok(controllerLogic.includes("sessionStorage.setItem('mayuu.controllerToken'"), 'Controller reconnect persistence is missing');
assert.ok(game.includes('function applyControllerInput(input:any)'), 'Direct remote game input bridge is missing');
assert.ok(game.includes('function setRemoteFire(active:boolean)'), 'Remote fire state handler is missing');
assert.ok(dual.includes('api.applyControllerInput(input)'), 'Second-screen input is not connected to game controls');
assert.ok(dual.includes('remote-controller-active'), 'Remote controller must automatically hide/restore game HUD');
assert.ok(controller.includes('id="moveStick"') && controller.includes('id="lookStick"'), 'Controller must expose two independent joysticks');
assert.ok(controllerLogic.includes("bindStick('moveStick'") && controllerLogic.includes("bindStick('lookStick'"), 'Both controller joysticks must be wired');
assert.ok(controllerLogic.includes("['gloo','gloo']") && controllerLogic.includes("['vehicle','vehicle']"), 'Controller utility actions must be wired');
assert.ok(game.includes('remoteMove.x') && game.includes('remoteLook.x'), 'Game must consume remote movement and camera axes');
assert.ok(game.includes('vehicleDpad') && game.includes('vehicleControls.up') && game.includes('vehicleControls.left'), 'Game must expose four working vehicle arrow controls');
assert.ok(game.includes('vehicleBlockedAt') && game.includes('vehicleState.suspension'), 'Vehicle collision and suspension handling must be present');
assert.ok(css.includes('#mobile #mobileFire') && css.includes('#mobile #jumpBtn') && css.includes('vehicle-dpad'), 'Mobile HUD must separate fire, jump and vehicle controls');
assert.ok(controller.includes('id="vehicleDpadRemote"') && controllerLogic.includes("hold('carUp','vehicleUp')"), 'Remote controller must provide four held vehicle arrows');
assert.ok(relay.includes('vehicleUp: !!input.vehicleUp') && relay.includes('vehicleRight: !!input.vehicleRight'), 'Realtime relay must allow vehicle arrows');
assert.ok(!game.includes("id='lookJoystick'"), 'Game page must keep only one movement joystick');
assert.ok(relay.includes('moveX: axis(input.moveX)'), 'Relay must validate and forward analog joystick axes');
assert.ok(relay.includes('weaponRifle: !!input.weaponRifle'), 'Relay must allowlist weapon controls');
assert.ok(relay.includes('sessionExpires'), 'Relay session expiry is missing');
assert.ok(game.includes('function chunkStaticGroup'), 'Static world cells must be spatially grouped for distance culling');
assert.ok(game.includes('Separating-axis test between the rotated vehicle footprint'), 'Vehicle collision must account for rotation');
assert.ok(game.includes('function playerBlockedAt(x:number,z:number,y=player.position.y)'), 'Character collision must account for stance and vertical position');
assert.ok(game.includes('EXIT BLOCKED · MOVE VEHICLE TO CLEAR SPACE'), 'Vehicle exit must not place the player inside blocked geometry');
assert.ok(game.includes('playerBlockedAt(player.position.x,player.position.z,nextY)'), 'Jump physics must prevent roof penetration');
assert.ok(game.includes('const hasLineOfSight='), 'Enemy ranged combat must respect line of sight');
assert.ok(game.includes('function terrainHeightAt'), 'Terrain height sampling is missing');
assert.ok(game.includes('new THREE.PlaneGeometry(300,300,120,120)'), 'Terrain mesh is not subdivided for elevation');
assert.ok(game.includes('vehicleState.health') && game.includes('VEHICLE CONDITION'), 'Vehicle condition/damage simulation is missing');
assert.ok(game.includes('function computeBotPath') && game.includes('botPathCache'), 'Obstacle-aware enemy pathfinding is missing');
assert.ok(game.includes('weaponAttachments') && game.includes("'MAGAZINE'"), 'Weapon attachment pickups are missing');
assert.ok(game.includes('function playGameSound') && game.includes('startAmbientAudio'), 'Procedural gameplay audio is missing');
assert.ok(settings.includes('data-page="audio"') && settings.includes('sfxVolume'), 'Audio settings controls are missing');


const racingPage = read('../racing.html');
const openWorldPage = read('../open-world.html');
const racing = read('../src/racing.ts');
const openWorld = read('../src/open-world.ts');
const modeCss = read('../src/modes.css');
assert.ok(html.includes('./racing.html') && html.includes('./open-world.html'), 'Main lobby must expose both additional modes');
assert.ok(racingPage.includes('./src/racing.ts') && racingPage.includes('id="raceMap"'), 'Racing page entry/HUD is missing');
assert.ok(openWorldPage.includes('./src/open-world.ts') && openWorldPage.includes('id="rideSpeed"'), 'Open-world page entry/HUD is missing');
assert.ok(racing.includes('new THREE.InstancedMesh') && racing.includes('rivals') && racing.includes('function makeCar'), 'Racing mode needs instanced stadium crowds, rivals and a car model');
assert.ok(racing.includes('PCFSoftShadowMap') && racing.includes('raceMap') && racing.includes('lap'), 'Racing shadows, minimap and lap tracking are missing');
assert.ok(openWorld.includes('function terrainTile') && openWorld.includes('updateChunks') && openWorld.includes('function heightAt'), 'Open-world terrain streaming and procedural mountains are missing');
assert.ok(openWorld.includes('const bike=new THREE.Group()') && openWorld.includes('const rider=new THREE.Group()'), 'Open-world motorcycle and rider are missing');
assert.ok(modeCss.includes('.mode-controls') && modeCss.includes('.ride-controls'), 'Mobile mode controls are missing');
console.log('MAYUU GAMES smoke tests passed: UI, gameplay entry points, mobile controls and Pages base path.');
