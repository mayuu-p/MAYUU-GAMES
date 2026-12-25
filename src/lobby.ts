import './lobby.css';
import { requestLandscape, isPortraitPhone, mountGate } from './orientation';

type GameWindow = Window & {
  startMayuuBattle?: () => void;
  __mayuuBattleRequested?: boolean;
};

const w = window as GameWindow;
const existing = document.getElementById('mayuuLobby');
if (!existing) {
  const root = document.createElement('section');
  root.id = 'mayuuLobby';
  root.innerHTML = `
    <div class="ml-backdrop"></div>
    <div class="ml-grain"></div>
    <header class="ml-top"><div class="ml-brand"><span class="ml-mark">M</span><span>MAYUU <b>GAMES</b><small>LAST STAND · BATTLE ROYALE</small></span></div><div class="ml-online"><i></i> COMBAT SYSTEMS READY</div></header>
    <main class="ml-main">
      <div class="ml-copy"><p class="ml-kicker">THE ISLAND IS WAITING</p><h1>LAST<br><em>STAND.</em></h1><p class="ml-desc">Drop into the island. Gear up. Survive the fight.</p>
        <div class="ml-actions"><button class="ml-primary" id="mlStart">ENTER BATTLE <span>↗</span></button><button class="ml-secondary" id="mlTraining">TRAINING RANGE</button></div>
        <div class="ml-mode"><span>MODE</span><button class="selected" data-mode="SOLO">SOLO</button><button data-mode="DUO">DUO</button><button data-mode="SQUAD">SQUAD</button></div>
      </div>
      <div class="ml-soldier" aria-hidden="true"><div class="ml-soldier-glow"></div><div class="ml-soldier-label">SURVIVE THE DROP <span>01 / 04</span></div></div>
    </main>
    <nav class="ml-nav">
      <button data-panel="MULTIPLAYER"><b>01</b> MULTIPLAYER <small>ONLINE</small></button>
      <button data-panel="CHARACTER"><b>02</b> CHARACTER <small>LOADOUT</small></button>
      <button data-panel="INVENTORY"><b>03</b> INVENTORY <small>GEAR</small></button>
      <button data-panel="MISSIONS"><b>04</b> MISSIONS <small>COMING SOON</small></button>
      <button data-panel="SETTINGS"><b>05</b> SETTINGS <small>OPTIONS</small></button>
    </nav>
    <footer class="ml-footer"><span>© MAYUU GAMES</span><span>PRE-RELEASE BUILD · FEATURES IN DEVELOPMENT</span><span>PC / ANDROID / WEB</span></footer>
    <div class="ml-toast" role="status" aria-live="polite"></div>
    <div class="ml-intro"><div class="ml-intro-logo">MAYUU <b>GAMES</b></div><div class="ml-intro-line"></div><p>ORIGINAL BATTLE ROYALE EXPERIENCE</p></div>
  `;
  document.body.appendChild(root);
  mountGate();

  const toast = (message: string) => {
    const el = root.querySelector('.ml-toast') as HTMLElement;
    el.textContent = message;
    el.classList.add('show');
    window.setTimeout(() => el.classList.remove('show'), 2600);
  };
  const enter = (training = false) => {
    if (isPortraitPhone()) { toast('Rotate your device to landscape to play.'); void requestLandscape(); return; }
    const start = () => {
      root.classList.add('ml-leaving');
      window.setTimeout(() => {
        root.remove();
        w.startMayuuBattle?.();
        if (training) window.dispatchEvent(new CustomEvent('mayuu-training-requested'));
      }, 550);
    };
    if (w.startMayuuBattle) enterFullscreen().then(() => { if (!isPortraitPhone()) start(); else toast('Landscape orientation is required.'); });
    else {
      window.addEventListener('mayuu-start-battle', start, { once: true });
      enterFullscreen().then(() => {
        if (isPortraitPhone()) toast('Landscape orientation is required.');
        else if (w.startMayuuBattle) start();
        else toast('Game is still loading. Please wait a moment.');
      });
    }
  };
  const enterFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    } catch { /* Fullscreen is optional and browser-controlled. */ }
    try { await (screen.orientation as any)?.lock?.('landscape'); } catch { /* Not supported on every browser. */ }
  };

  root.querySelector('#mlStart')?.addEventListener('click', () => enter(false));
  root.querySelector('#mlTraining')?.addEventListener('click', () => enter(true));
  root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => {
    button.addEventListener('click', () => {
      root.querySelectorAll('[data-mode]').forEach(el => el.classList.remove('selected'));
      button.classList.add('selected');
      const mode = button.dataset.mode || 'SOLO';
      toast(mode === 'SOLO' ? 'Solo mode selected.' : mode + ' matchmaking is not yet available in this build.');
    });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-panel]').forEach(button => {
    button.addEventListener('click', () => {
      const panel = button.dataset.panel || '';
      if (panel === 'SETTINGS') {
        document.getElementById('mayuuSettingsToggle')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        toast('Open the in-game settings after entering battle.');
      } else if (panel === 'MULTIPLAYER') toast('Online matchmaking is under development. This build currently runs local bot matches.');
      else toast(panel + ' customization is planned for a future update.');
    });
  });
  window.setTimeout(() => root.classList.add('ml-ready'), 1800);
}
