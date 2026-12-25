const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
function lobbyRoot(): HTMLElement | null { return document.getElementById('mayuuLobby'); }

function isPortraitPhone(): boolean {
  return coarsePointer && window.innerWidth < window.innerHeight;
}
function syncOrientationGate(): void {
  document.body.classList.toggle('mayuu-portrait-blocked', isPortraitPhone());
  const gate = document.getElementById('mayuuOrientationGate');
  if (gate) gate.setAttribute('aria-hidden', String(!isPortraitPhone()));
}
async function requestLandscape(): Promise<boolean> {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    const orientation = screen.orientation as ScreenOrientation & { lock?: (value: string) => Promise<void> };
    if (orientation?.lock) await orientation.lock('landscape');
  } catch { /* Browser may require an installed PWA or user activation. */ }
  syncOrientationGate();
  return !isPortraitPhone();
}
function mountGate(): void {
  const root = lobbyRoot();
  if (!root || document.getElementById('mayuuOrientationGate')) return;
  const gate = document.createElement('div');
  gate.id = 'mayuuOrientationGate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-label', 'Landscape orientation required');
  gate.innerHTML = '<div class="mo-card"><div class="mo-icon">↻</div><p class="mo-kicker">MAYUU GAMES · LANDSCAPE ONLY</p><h2>ROTATE YOUR DEVICE</h2><p>Turn your phone sideways to enter the island. Portrait gameplay is disabled.</p><button type="button" id="moRetry">TRY LANDSCAPE MODE</button></div>';
  root.appendChild(gate);
  gate.querySelector('#moRetry')?.addEventListener('click', () => { void requestLandscape(); });
}
syncOrientationGate();
void requestLandscape();
window.addEventListener('resize', syncOrientationGate, { passive: true });
window.addEventListener('orientationchange', () => { window.setTimeout(syncOrientationGate, 180); }, { passive: true });
document.addEventListener('fullscreenchange', syncOrientationGate);
document.addEventListener('pointerdown', () => {
  if (isPortraitPhone()) void requestLandscape();
}, { passive: true });
export { requestLandscape, isPortraitPhone, mountGate };
