import fs from 'node:fs';
const html=fs.readFileSync('index.html','utf8');
const lobby=fs.readFileSync('src/lobby.ts','utf8');
const orientation=fs.readFileSync('src/orientation.ts','utf8');
const css=fs.readFileSync('src/orientation.css','utf8');
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
const checks=[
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
