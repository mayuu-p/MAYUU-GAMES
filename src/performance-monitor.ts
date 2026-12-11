import type { WebGLRenderer } from 'three';

/** Opt-in runtime diagnostics. Open with ?debug=1 or press F3. */
export function createPerformanceMonitor(renderer: WebGLRenderer) {
  const panel = document.createElement('output');
  panel.id = 'mayuu-performance-monitor';
  panel.setAttribute('aria-live', 'off');
  panel.style.cssText = [
    'position:fixed','left:10px','top:10px','z-index:20050','display:none',
    'pointer-events:none','padding:8px 10px','border:1px solid #8de3ff66',
    'border-radius:8px','background:#06131de8','color:#d9f7ff',
    'font:700 11px/1.55 ui-monospace,monospace','white-space:pre',
    'font-variant-numeric:tabular-nums','backdrop-filter:blur(8px)'
  ].join(';');
  document.body.appendChild(panel);

  let visible = new URLSearchParams(location.search).get('debug') === '1';
  let frames = 0;
  let sampleStart = performance.now();
  let previousFrame = sampleStart;
  let averageFrameMs = 16.7;

  const render = () => { panel.style.display = visible ? 'block' : 'none'; };
  render();

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code !== 'F3' || event.repeat) return;
    event.preventDefault();
    visible = !visible;
    render();
  };
  window.addEventListener('keydown', onKeyDown);

  function update(now: number, renderScale: number) {
    const frameMs = Math.max(0, now - previousFrame);
    previousFrame = now;
    averageFrameMs = averageFrameMs * 0.9 + frameMs * 0.1;
    frames++;
    if (!visible || now - sampleStart < 500) return;

    const elapsed = Math.max(1, now - sampleStart);
    const fps = Math.round((frames * 1000) / elapsed);
    const info = renderer.info;
    const memory = info.memory as { geometries?: number; textures?: number };
    panel.textContent = [
      'MAYUU · PERFORMANCE',
      'FPS       ' + String(fps).padStart(3, ' '),
      'FRAME     ' + averageFrameMs.toFixed(1) + ' ms',
      'SCALE     ' + Math.round(renderScale * 100) + '%',
      'PIXEL R   ' + renderer.getPixelRatio().toFixed(2),
      'TRIANGLES ' + (info.render.triangles || 0).toLocaleString(),
      'DRAWCALLS ' + (info.render.calls || 0),
      'GEOMETRY  ' + (memory.geometries ?? '—'),
      'TEXTURES  ' + (memory.textures ?? '—'),
      'F3        TOGGLE'
    ].join('\n');
    frames = 0;
    sampleStart = now;
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    panel.remove();
  }
  return { update, dispose };
}
