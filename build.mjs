import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const outDir = path.resolve('dist');
fs.mkdirSync(outDir, { recursive: true });

const result = await esbuild.build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: true,
  legalComments: 'none',
  write: false,
});

const bundledJs = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html>
<!-- build:pending -->
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>STUDIO 04 — Modern Masculine Urban Podcast Set (Three.js 3D)</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #06080c;
    color: #ece7df;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }
  #canvas-wrap {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  #canvas-wrap canvas {
    display: block;
    width: 100%;
    height: 100%;
    outline: none;
    cursor: grab;
  }
  #canvas-wrap canvas:active { cursor: grabbing; }

  /* Editorial HUD Overlay */
  .hud-top {
    position: fixed;
    top: 20px;
    left: 24px;
    right: 24px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    pointer-events: none;
    z-index: 20;
    transition: opacity 0.35s ease, transform 0.35s ease;
  }
  .brand-card {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 16px;
    background: rgba(12, 14, 18, 0.72);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
  }
  .brand-title {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.22em;
    color: #efeae2;
    line-height: 1.2;
  }
  .brand-sub {
    font-size: 10px;
    letter-spacing: 0.14em;
    color: #888e99;
    margin-top: 3px;
  }
  .onair-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(24, 27, 33, 0.8);
    color: #7c828d;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    cursor: pointer;
    transition: all 0.25s ease;
  }
  .onair-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #555b66;
    transition: all 0.25s ease;
  }
  .onair-pill.live {
    color: #f3c4ba;
    border-color: rgba(224, 88, 67, 0.45);
    background: rgba(224, 88, 67, 0.14);
  }
  .onair-pill.live .onair-dot {
    background: #ef5944;
    box-shadow: 0 0 8px rgba(239, 89, 68, 0.85);
    animation: pulse-live 2s infinite ease-in-out;
  }
  @keyframes pulse-live {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.55; transform: scale(0.85); }
  }

  .hud-actions-top {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .hint-chip {
    padding: 7px 12px;
    border-radius: 8px;
    background: rgba(12, 14, 18, 0.64);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.07);
    font-size: 11px;
    color: #8b919c;
    letter-spacing: 0.04em;
  }
  .icon-btn {
    padding: 7px 12px;
    border-radius: 8px;
    background: rgba(12, 14, 18, 0.72);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.09);
    color: #c9c4bc;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.06em;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .icon-btn:hover {
    color: #ffffff;
    border-color: rgba(212, 163, 106, 0.45);
  }

  /* Bottom Floating Control Dock */
  .dock-wrap {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 20;
    max-width: calc(100vw - 32px);
    transition: opacity 0.35s ease, transform 0.35s ease;
  }
  .dock {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 7px 10px;
    border-radius: 12px;
    background: rgba(12, 14, 18, 0.78);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border: 1px solid rgba(255, 255, 255, 0.09);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.55);
    overflow-x: auto;
  }
  .dock-group {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
  .dock-label {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.14em;
    color: #6b717c;
    padding: 0 6px;
    text-transform: uppercase;
  }
  .dock-sep {
    width: 1px;
    height: 20px;
    background: rgba(255, 255, 255, 0.09);
    margin: 0 4px;
    flex-shrink: 0;
  }
  .pill-btn {
    padding: 6px 11px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    color: #9ba1ac;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .pill-btn:hover {
    color: #ece7df;
    background: rgba(255, 255, 255, 0.05);
  }
  .pill-btn.active {
    color: #f3e4cf;
    background: rgba(212, 163, 106, 0.16);
    border-color: rgba(212, 163, 106, 0.42);
  }

  .mobile-toggle {
    display: none;
    margin: 0 auto 8px auto;
    padding: 8px 14px;
    border-radius: 8px;
    background: rgba(12, 14, 18, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #ece7df;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }

  #btn-show {
    position: fixed;
    top: 20px;
    right: 24px;
    z-index: 25;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.25s ease;
  }

  body.ui-hidden .hud-top,
  body.ui-hidden .dock-wrap {
    opacity: 0;
    pointer-events: none;
    transform: translateY(8px);
  }
  body.ui-hidden .dock-wrap {
    transform: translate(-50%, 14px);
  }
  body.ui-hidden #btn-show {
    opacity: 1;
    pointer-events: auto;
  }

  body.perf-lite .brand-card,
  body.perf-lite .hint-chip,
  body.perf-lite .icon-btn,
  body.perf-lite .dock {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: rgba(12, 14, 18, 0.90);
  }

  @media (max-width: 900px) {
    .hint-chip { display: none; }
    .dock-label { display: none; }
  }
  @media (max-width: 680px) {
    .hud-top { top: 12px; left: 12px; right: 12px; }
    .brand-card { padding: 8px 12px; gap: 10px; }
    .brand-sub { display: none; }
    .dock-wrap { bottom: 12px; width: calc(100vw - 24px); }
    .mobile-toggle { display: block; }
    .dock {
      display: none;
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
      padding: 10px;
    }
    .dock.open { display: flex; }
    .dock-group { flex-wrap: wrap; }
    .dock-sep { width: 100%; height: 1px; margin: 2px 0; }
  }
</style>
</head>
<body>
  <div id="canvas-wrap"></div>

  <header class="hud-top">
    <div class="brand-card">
      <div>
        <div class="brand-title">STUDIO 04</div>
        <div class="brand-sub">URBAN LOFT PODCAST SET</div>
      </div>
      <button id="btn-onair" class="onair-pill live" type="button" title="Toggle ON AIR status [Space]">
        <span class="onair-dot"></span>
        <span class="onair-text">ON AIR</span>
      </button>
    </div>

    <div class="hud-actions-top">
      <div class="hint-chip">Drag to orbit · Scroll to zoom · Keys 1–5</div>
      <button id="btn-hide" class="icon-btn" type="button" title="Hide interface [H]">Hide HUD</button>
    </div>
  </header>

  <button id="btn-show" class="icon-btn" type="button">Show HUD [H]</button>

  <div class="dock-wrap">
    <button id="btn-drawer" class="mobile-toggle" type="button">Studio Controls</button>
    <nav id="dock" class="dock" aria-label="Studio camera and lighting controls">
      <div class="dock-group">
        <span class="dock-label">Cam</span>
        <button class="pill-btn active" type="button" data-cam="wide">Wide</button>
        <button class="pill-btn" type="button" data-cam="host">Host POV</button>
        <button class="pill-btn" type="button" data-cam="guest">Guest POV</button>
        <button class="pill-btn" type="button" data-cam="console">Console</button>
        <button class="pill-btn" type="button" data-cam="overhead">Rig</button>
      </div>
      <div class="dock-sep"></div>
      <div class="dock-group">
        <span class="dock-label">Mood</span>
        <button class="pill-btn active" type="button" data-mood="lateNight">Late Night</button>
        <button class="pill-btn" type="button" data-mood="goldenHour">Golden Hour</button>
        <button class="pill-btn" type="button" data-mood="noir">Noir</button>
        <button class="pill-btn" type="button" data-mood="daylight">Daylight</button>
      </div>
      <div class="dock-sep"></div>
      <div class="dock-group">
        <button id="btn-haze" class="pill-btn active" type="button">Haze</button>
        <button id="btn-drift" class="pill-btn active" type="button">Drift</button>
      </div>
    </nav>
  </div>

  <script>${bundledJs}</script>
</body>
</html>
`;

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
for (const fileName of ['index.html', 'podcast_studio.html']) {
  const outPath = path.join(outDir, fileName);
  fs.writeFileSync(outPath, html, 'utf8');
  console.log(`Built ${outPath} (${sizeKb} KB)`);
}
