import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => readFileSync(new URL(path, import.meta.url).pathname, 'utf8');
const html = read('../index.html');
const game = read('../src/main.ts');
const css = read('../src/style.css');
const vite = read('../vite.config.ts');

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

console.log('MAYUU GAMES smoke tests passed: UI, gameplay entry points, mobile controls and Pages base path.');
