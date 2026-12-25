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
 ['idle walk run states are wired',animation.includes('actions.walk')&&animation.includes('actions.run')&&animation.includes('actions.idle')],
 ['stance and weapon poses are wired',animation.includes('state.prone')&&animation.includes('state.crouching')&&animation.includes('state.aiming')&&animation.includes('state.reloading')],
 ['gameplay drives rig animation',game.includes('item.animator.update(')],
 ['orientation module loaded',fs.readFileSync('src/main.ts','utf8').includes("import './orientation.css'")],
 ['portrait gate is mounted by the orientation module',orientation.includes("gate.id = 'mayuuOrientationGate'")&&lobby.includes('mountGate()')],
 ['landscape lock requested',orientation.includes("orientation.lock('landscape')")],
 ['portrait gameplay blocked',css.includes('orientation:portrait')&&css.includes('#mayuuOrientationGate')],
 ['game entry blocked in portrait',lobby.includes('if (isPortraitPhone())')],
 ['rotate guidance available',html.includes('ROTATE YOUR DEVICE TO LANDSCAPE')],
 ['PWA landscape orientation declared',manifest.orientation==='landscape'],
 ['fullscreen requested before lock',orientation.includes('requestFullscreen')]
];
for(const [name,ok] of checks){console.log((ok?'PASS ':'FAIL ')+name);if(!ok)process.exitCode=1;}
