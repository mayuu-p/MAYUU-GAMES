import { existsSync, readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';

for (const file of ['dist/index.html', 'dist/controller.html']) {
  assert.ok(existsSync(file), `Missing production output: ${file}`);
}
const index = readFileSync('dist/index.html', 'utf8');
const controller = readFileSync('dist/controller.html', 'utf8');
const bundlePattern = /assets\/[^"']+\.js/;
assert.ok(bundlePattern.test(index), 'Game bundle is not referenced by built index');
assert.ok(!index.includes('src/dual-mobile.ts'), 'Unbundled dual-mobile source URL remains in production HTML');
assert.ok(!index.includes('src/main.ts'), 'Production game page still requests raw TypeScript instead of a Vite bundle');
assert.ok(!controller.includes('src/controller.ts'), 'Production controller page still requests raw TypeScript instead of a Vite bundle');
assert.ok(bundlePattern.test(controller), 'Controller bundle is not referenced by built controller page');
const assets = readdirSync('dist/assets');
assert.ok(assets.some((file) => file.endsWith('.js')), 'No JavaScript bundles were emitted');
console.log('Production build verified: game page, controller page and JS assets are present.');
