// @ts-nocheck
// Persistent, live-applied settings for MAYUU GAMES.
const KEY = 'mayuu-game-settings-v1';
export const DEFAULT_SETTINGS = {
  general: 100, redDot: 92, scope2x: 82, scope4x: 68, sniper: 42, freeLook: 100,
  adsFov: 48, hipFov: 68, renderScale: 85, autoScale: true,
  graphics: 'standard', colorFilter: 'classic', crosshair: 'plus', sfxVolume: 70, ambienceVolume: 24,
  invertY: false, showHitmarker: true, leftFireEnabled: true, runMode: 'hold', autoLoot: true, aimAssist: true, hudScale: 100, hudOpacity: 92,
};
function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch { return { ...DEFAULT_SETTINGS }; }
}
export const gameSettings = readSettings();
export function saveGameSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(gameSettings)); } catch {}
  window.dispatchEvent(new CustomEvent('mayuu-settings-change', { detail: { ...gameSettings } }));
}
const clamp = (v,min,max) => Math.min(max,Math.max(min,Number(v)||min));
const fields = [
  ['general','General sensitivity',0,200,1],['redDot','Red Dot sensitivity',0,200,1],
  ['scope2x','2x scope sensitivity',0,200,1],['scope4x','4x scope sensitivity',0,200,1],
  ['sniper','Sniper sensitivity',0,200,1],['freeLook','Free look sensitivity',0,200,1],
  ['adsFov','Aim FOV',35,65,1],['renderScale','Render resolution',55,100,5]
];
function fieldMarkup([key,label,min,max,step]) {
  return `<label class="mayuu-setting"><span>${label}<b data-value="${key}">${gameSettings[key]}</b></span><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${gameSettings[key]}"></label>`;
}
function addSettingsUI() {
  if (document.getElementById('mayuuSettingsToggle')) return;
  const style = document.createElement('style');
  style.textContent = `
  #mayuuSettingsToggle{position:fixed;right:16px;top:16px;z-index:30;pointer-events:auto;border:1px solid #9beaff88;background:#071923e8;color:#e8faff;border-radius:10px;padding:9px 12px;font:800 11px system-ui;letter-spacing:.1em}
  #mayuuSettings{position:fixed;inset:0;z-index:10020;display:none;place-items:center;padding:16px;background:#020910dc;backdrop-filter:blur(12px);pointer-events:auto}
  #mayuuSettings.open{display:grid}
  .mayuu-settings-card{width:min(560px,96vw);max-height:min(88dvh,760px);overflow:auto;border:1px solid #8de3ff66;border-radius:18px;background:#081923;color:#e8faff;padding:18px;box-shadow:0 25px 90px #000b;font:13px system-ui}
  .mayuu-settings-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
  .mayuu-settings-head h2{font-size:18px;letter-spacing:.1em;margin:0}
  .mayuu-settings-head button,.mayuu-settings-actions button{border:1px solid #9beaff66;background:#102b38;color:#fff;border-radius:9px;padding:9px 12px;font-weight:800}
  .mayuu-settings-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
  .mayuu-settings-tabs button{border:1px solid #9beaff44;background:#0d202b;color:#c9e5ee;border-radius:8px;padding:8px 10px;font-weight:800}
  .mayuu-settings-tabs button.active{background:#12617b;border-color:#8de3ff}
  .mayuu-settings-page{display:none;gap:12px}.mayuu-settings-page.active{display:grid}
  .mayuu-setting{display:grid;gap:7px;padding:9px 0;border-bottom:1px solid #b5eaff1c}
  .mayuu-setting span{display:flex;justify-content:space-between;gap:10px;color:#cfe7ef}
  .mayuu-setting b{color:#8de3ff;font-variant-numeric:tabular-nums}
  .mayuu-setting input[type=range]{width:100%;accent-color:#37c8ed}
  .mayuu-setting select,.mayuu-setting input[type=checkbox]{accent-color:#37c8ed}
  .mayuu-setting select{width:100%;padding:9px;border:1px solid #8de3ff44;border-radius:8px;background:#102b38;color:#fff}
  .mayuu-settings-actions{display:flex;justify-content:space-between;gap:8px;margin-top:16px}
  .mayuu-settings-note{font-size:11px;line-height:1.5;color:#91aeb9}
  @media(max-width:800px),(pointer:coarse){#mayuuSettingsToggle{top:auto;right:10px;bottom:172px;padding:8px 10px}.mayuu-settings-card{padding:14px}}
  `;
  document.head.appendChild(style);
  const toggle = document.createElement('button');
  toggle.id='mayuuSettingsToggle'; toggle.textContent='⚙ SETTINGS';
  document.body.appendChild(toggle);
  const modal = document.createElement('div');
  modal.id='mayuuSettings';
  modal.innerHTML = `
    <section class="mayuu-settings-card" role="dialog" aria-modal="true" aria-label="Game settings">
      <header class="mayuu-settings-head"><h2>MAYUU SETTINGS</h2><button type="button" data-close>✕ CLOSE</button></header>
      <nav class="mayuu-settings-tabs">
        <button class="active" data-tab="sensitivity">SENSITIVITY</button>
        <button data-tab="controls">CONTROLS</button>
        <button data-tab="graphics">GRAPHICS</button>
        <button data-tab="display">DISPLAY</button><button data-tab="audio">AUDIO</button>
      </nav>
      <div class="mayuu-settings-page active" data-page="sensitivity">
        ${[0,1,5,6].map(i=>fieldMarkup(fields[i])).join('')}
        <label class="mayuu-setting"><span>Invert vertical look</span><input type="checkbox" data-setting="invertY" ${gameSettings.invertY?'checked':''}></label>
        <p class="mayuu-settings-note">Sensitivity changes are applied immediately. Touch and mouse input remain independently scaled by their device interaction.</p>
      </div>
      <div class="mayuu-settings-page" data-page="controls">
        <label class="mayuu-setting"><span>Left fire button</span><input type="checkbox" data-setting="leftFireEnabled"></label>
        <label class="mayuu-setting"><span>Run button mode</span><select data-setting="runMode"><option value="hold">Hold to sprint</option><option value="toggle">Toggle sprint</option></select></label>
        <label class="mayuu-setting"><span>Show hitmarker</span><input type="checkbox" data-setting="showHitmarker" ${gameSettings.showHitmarker?'checked':''}></label>
        <label class="mayuu-setting"><span>ADS aim assist</span><input type="checkbox" data-setting="aimAssist" ${gameSettings.aimAssist?'checked':''}></label>
        <label class="mayuu-setting"><span>Auto loot nearby supplies</span><input type="checkbox" data-setting="autoLoot" ${gameSettings.autoLoot?'checked':''}></label>
        <label class="mayuu-setting"><span>HUD size <b data-value="hudScale">${gameSettings.hudScale}%</b></span><input type="range" data-setting="hudScale" min="70" max="120" step="5" value="${gameSettings.hudScale}"></label>
        <label class="mayuu-setting"><span>HUD opacity <b data-value="hudOpacity">${gameSettings.hudOpacity}%</b></span><input type="range" data-setting="hudOpacity" min="30" max="100" step="5" value="${gameSettings.hudOpacity}"></label>
        <p class="mayuu-settings-note">Only controls currently supported by the prototype are shown here. Additional Free Fire-style controls will be exposed when their gameplay systems are implemented.</p>
      </div>
      <div class="mayuu-settings-page" data-page="graphics">
        <label class="mayuu-setting"><span>Graphics preset</span><select data-setting="graphics"><option value="smooth">Smooth</option><option value="standard">Standard</option><option value="ultra">Ultra</option><option value="max">Max</option></select></label>
        ${fieldMarkup(fields[7])}
        <label class="mayuu-setting"><span>Adaptive render scale</span><input type="checkbox" data-setting="autoScale" ${gameSettings.autoScale?'checked':''}></label>
        <p class="mayuu-settings-note">Preset changes adjust the render-resolution ceiling. Dedicated 2x, 4x and sniper sensitivity controls will become active when those scoped weapons are added. Device performance still depends on GPU, memory and thermal limits.</p>
      </div>
      <div class="mayuu-settings-page" data-page="display">
        <label class="mayuu-setting"><span>Colour filter</span><select data-setting="colorFilter"><option value="classic">Classic</option><option value="bright">Bright</option><option value="vivid">Vivid</option><option value="ocean">Ocean</option></select></label>
        <label class="mayuu-setting"><span>Crosshair</span><select data-setting="crosshair"><option value="plus">Plus</option><option value="dot">Dot</option><option value="circle">Circle</option><option value="cross">Cross</option></select></label>
      </div>
      <div class="mayuu-settings-page" data-page="audio">
        <label class="mayuu-setting"><span>Sound effects volume <b data-value="sfxVolume">${gameSettings.sfxVolume}%</b></span><input type="range" data-setting="sfxVolume" min="0" max="100" step="5" value="${gameSettings.sfxVolume}"></label>
        <label class="mayuu-setting"><span>Environmental ambience <b data-value="ambienceVolume">${gameSettings.ambienceVolume}%</b></span><input type="range" data-setting="ambienceVolume" min="0" max="100" step="5" value="${gameSettings.ambienceVolume}"></label>
        <p class="mayuu-settings-note">These sliders control the prototype procedural sound effects and environmental ambience.</p>
      </div>
      <div class="mayuu-settings-actions"><button type="button" data-reset>RESET DEFAULTS</button><button type="button" data-close>SAVE & CLOSE</button></div>
    </section>`;
  document.body.appendChild(modal);
  const sync = () => {
    modal.querySelectorAll('[data-setting]').forEach(el => {
      const key=el.dataset.setting;
      if(el.type==='checkbox')el.checked=!!gameSettings[key]; else el.value=String(gameSettings[key]);
      const out=modal.querySelector('[data-value="'+key+'"]');if(out)out.textContent=(key.startsWith('hud')||key.toLowerCase().includes('volume'))?String(gameSettings[key])+'%':String(gameSettings[key]);
    });
  };
  const close=()=>modal.classList.remove('open');
  toggle.addEventListener('click',()=>{sync();modal.classList.add('open')});
  modal.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',close));
  modal.addEventListener('click',e=>{if(e.target===modal)close()});
  modal.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{
    modal.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));
    modal.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===b.dataset.tab));
  }));
  modal.querySelectorAll('[data-setting]').forEach(el=>el.addEventListener('input',()=>{
    const key=el.dataset.setting;
    gameSettings[key]=el.type==='checkbox'?el.checked:(el.type==='range'?clamp(el.value,Number(el.min),Number(el.max)):el.value);
    const out=modal.querySelector('[data-value="'+key+'"]');if(out)out.textContent=String(gameSettings[key]);
    saveGameSettings();
  }));
  modal.querySelector('[data-reset]').addEventListener('click',()=>{
    Object.assign(gameSettings,DEFAULT_SETTINGS);saveGameSettings();sync();
  });
  sync();
  modal.querySelector('[data-setting="runMode"]').value=gameSettings.runMode;
  modal.querySelector('[data-setting="graphics"]').value=gameSettings.graphics;
  modal.querySelector('[data-setting="colorFilter"]').value=gameSettings.colorFilter;
  modal.querySelector('[data-setting="crosshair"]').value=gameSettings.crosshair;
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',addSettingsUI); else addSettingsUI();
