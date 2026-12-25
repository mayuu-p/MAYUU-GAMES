import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8');
const lobby=fs.readFileSync('src/lobby.ts','utf8');
const orientation=fs.readFileSync('src/orientation.ts','utf8');
const css=fs.readFileSync('src/orientation.css','utf8');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const animation=fs.readFileSync('src/character-animation.ts','utf8');
const game=fs.readFileSync('src/main.ts','utf8');
const checks=[
 ['rig animation state machine exists',animation.includes('createCharacterAnimator')],
 ['idle walk run states are wired',/walk: clip/.test(animation)&&/run: clip/.test(animation)&&/idle: clip/.test(animation)],
 ['stance and weapon poses are wired',animation.includes('state.prone')&&animation.includes('state.crouching')&&animation.includes('state.aiming')&&animation.includes('state.reloading')],
 ['optional authored action clips are detected',animation.includes('clip(/sprint/i)')&&animation.includes('clip(/jump/i)')&&animation.includes('clip(/reload/i)')&&animation.includes('clip(/death|die|dying/i)')],
 ['procedural stance weights are smoothed',animation.includes('THREE.MathUtils.damp(weights[key]')],
 ['walk, run and sprint use distinct speed tiers',animation.includes('speed >= 5.4 ? \'run\' : \'walk\'')&&animation.includes('speed >= 5.4 ? 10.2 : 7.4')],
 ['procedural gait animates legs and counter-swings arms when clips are missing',animation.includes('gaitPhase += dt * gaitRate')&&animation.includes('bones.leftShin')&&animation.includes('bones.rightShin')&&animation.includes('counterGait * gaitAmount')],
 ['procedural gait restores lower-leg and foot pose every frame',animation.includes('bones.leftFoot')&&animation.includes('bones.rightFoot')&&animation.includes('appliedPose.clear()')],
 ['gameplay drives rig animation',game.includes('item.animator.update(')],
 ['orientation module loaded',fs.readFileSync('src/main.ts','utf8').includes("import './orientation.css'")],
 ['portrait gate is mounted by the orientation module',orientation.includes("gate.id = 'mayuuOrientationGate'")&&lobby.includes('mountGate()')],
 ['landscape lock requested',orientation.includes("orientation.lock('landscape')")],
 ['portrait gameplay blocked',css.includes('rotate(90deg)')&&css.includes('#rotateNotice,#mayuuOrientationGate')],
 ['portrait entry allowed in rotated landscape viewport',!lobby.includes('isPortraitPhone')&&!lobby.includes("Rotate your device to landscape to play.")],
 ['procedural rig offsets are restored before each mixer update',animation.includes('appliedPose.clear()')&&animation.includes('bone.rotation.x -= offset.rotation.x')],
 ['portrait rotate prompt hidden',css.includes('#rotateNotice,#mayuuOrientationGate')],
 ['PWA landscape orientation declared',manifest.orientation==='landscape'],
 ['fullscreen requested before lock',orientation.includes('requestFullscreen')]
];
for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}
