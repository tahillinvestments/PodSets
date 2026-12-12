import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const outDir = path.resolve('dist');
fs.mkdirSync(outDir, { recursive: true });

const STUDIOS = [
  {
    id: 'podcast',
    code: 'STUDIO 04',
    title: 'STUDIO 04 — Modern Masculine Urban Podcast Set (Three.js 3D)',
    subtitle: 'URBAN LOFT PODCAST SET',
    fileName: 'podcast_studio.html',
    entryPoint: 'src/main.js',
    statusBtnId: 'btn-onair',
    statusLabel: 'ON AIR',
    statusTitle: 'Toggle ON AIR status [Space]',
    hintText: 'Drag to orbit · Scroll to zoom · Keys 1–5',
    accent: '#d4a36a',
    description:
      'Board-formed concrete loft with smoked-walnut acoustic slats, Crittall skyline window, cognac leather broadcast chairs, dual SM7B booms, CNC audio console, and cinema camera rigs.',
    tags: ['Podcast Loft', 'Concrete & Walnut', '4 Moods', '5 Cameras'],
    cams: [
      { key: 'wide', label: 'Wide', active: true },
      { key: 'host', label: 'Host POV' },
      { key: 'guest', label: 'Guest POV' },
      { key: 'console', label: 'Console' },
      { key: 'overhead', label: 'Rig' },
    ],
    moods: [
      { key: 'lateNight', label: 'Late Night', active: true },
      { key: 'goldenHour', label: 'Golden Hour' },
      { key: 'noir', label: 'Noir' },
      { key: 'daylight', label: 'Daylight' },
    ],
  },
  {
    id: 'music',
    code: 'STUDIO 05',
    title: 'STUDIO 05 — Modern Urban Music & Recording Studio (Three.js 3D)',
    subtitle: 'URBAN MUSIC & RECORDING STUDIO',
    fileName: 'music_studio.html',
    entryPoint: 'src/studios/musicStudio/main.js',
    statusBtnId: 'btn-rec',
    statusLabel: 'RECORDING',
    statusTitle: 'Toggle RECORDING status [Space]',
    hintText: 'Drag to orbit · Scroll to zoom · Keys 1–6',
    accent: '#38d9f5',
    description:
      'Urban masculine minimalist music studio with animated architectural LEDs & digital lines, 32-ch hybrid mixing console, live DAW & meter bridge, dual outboard mastering racks, cozy cognac-leather lounge, and a large glass-walled recording booth.',
    tags: ['Music Studio', 'Large Recording Booth', 'Digital LEDs', 'Cozy Lounge', '6 Cameras'],
    cams: [
      { key: 'wide', label: 'Wide', active: true },
      { key: 'console', label: 'Console' },
      { key: 'lounge', label: 'Lounge' },
      { key: 'booth', label: 'Booth' },
      { key: 'gear', label: 'Rack & Gear' },
      { key: 'overview', label: 'Overview' },
    ],
    moods: [
      { key: 'midnight', label: 'Midnight Session', active: true },
      { key: 'amberAnalog', label: 'Amber Analog' },
      { key: 'cyberNoir', label: 'Cyber Noir' },
      { key: 'goldenDusk', label: 'Golden Dusk' },
    ],
  },
];

function renderStudioHtml(studio, bundledJs) {
  const camButtons = studio.cams
    .map(
      (c) =>
        `<button class="pill-btn${c.active ? ' active' : ''}" type="button" data-cam="${c.key}">${c.label}</button>`
    )
    .join('\n        ');

  const moodButtons = studio.moods
    .map(
      (m) =>
        `<button class="pill-btn${m.active ? ' active' : ''}" type="button" data-mood="${m.key}">${m.label}</button>`
    )
    .join('\n        ');

  const switcherLinks = STUDIOS.map(
    (s) =>
      `<a class="switch-link${s.id === studio.id ? ' current' : ''}" href="./${s.fileName}">${s.code}</a>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${studio.title}</title>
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
  .collection-switch {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 3px;
    border-radius: 8px;
    background: rgba(12, 14, 18, 0.72);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .switch-link {
    padding: 4px 9px;
    border-radius: 6px;
    color: #8f96a3;
    text-decoration: none;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.1em;
    transition: all 0.2s ease;
  }
  .switch-link:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.06);
  }
  .switch-link.current {
    color: #f3e4cf;
    background: rgba(212, 163, 106, 0.18);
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
  body.perf-lite .collection-switch,
  body.perf-lite .dock {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: rgba(12, 14, 18, 0.90);
  }

  @media (max-width: 1020px) {
    .hint-chip { display: none; }
    .dock-label { display: none; }
  }
  @media (max-width: 680px) {
    .hud-top { top: 12px; left: 12px; right: 12px; }
    .brand-card { padding: 8px 12px; gap: 10px; }
    .brand-sub { display: none; }
    .collection-switch { display: none; }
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
        <div class="brand-title">${studio.code}</div>
        <div class="brand-sub">${studio.subtitle}</div>
      </div>
      <button id="${studio.statusBtnId}" class="onair-pill live" type="button" title="${studio.statusTitle}">
        <span class="onair-dot"></span>
        <span class="onair-text">${studio.statusLabel}</span>
      </button>
    </div>

    <div class="hud-actions-top">
      <nav class="collection-switch" aria-label="Switch 3D studio model">
        <a class="switch-link" href="./index.html">ALL</a>
        ${switcherLinks}
      </nav>
      <div class="hint-chip">${studio.hintText}</div>
      <button id="btn-hide" class="icon-btn" type="button" title="Hide interface [H]">Hide HUD</button>
    </div>
  </header>

  <button id="btn-show" class="icon-btn" type="button">Show HUD [H]</button>

  <div class="dock-wrap">
    <button id="btn-drawer" class="mobile-toggle" type="button">Studio Controls</button>
    <nav id="dock" class="dock" aria-label="Studio camera and lighting controls">
      <div class="dock-group">
        <span class="dock-label">Cam</span>
        ${camButtons}
      </div>
      <div class="dock-sep"></div>
      <div class="dock-group">
        <span class="dock-label">Mood</span>
        ${moodButtons}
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
}

function renderCollectionIndexHtml() {
  const cards = STUDIOS.map(
    (s, idx) => `
      <a class="card" href="./${s.fileName}" style="--accent:${s.accent}">
        <div class="card-top">
          <span class="card-index">0${idx + 1}</span>
          <span class="card-badge">THREE.JS · INTERACTIVE 3D</span>
        </div>
        <div class="card-code">${s.code}</div>
        <h2 class="card-title">${s.subtitle}</h2>
        <p class="card-desc">${s.description}</p>
        <div class="card-tags">
          ${s.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
        </div>
        <div class="card-cta">
          <span>Enter 3D Space</span>
          <span class="arrow">→</span>
        </div>
      </a>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>PodSets — Interactive 3D Studio Architecture Collection</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    min-height: 100%;
    background: radial-gradient(circle at 20% 0%, #141923 0%, #07090d 55%, #050609 100%);
    color: #ece7df;
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .wrap {
    max-width: 1120px;
    margin: 0 auto;
    padding: 64px 24px 80px;
  }
  header {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-bottom: 48px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    padding-bottom: 32px;
  }
  .eyebrow {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    letter-spacing: 0.22em;
    color: #d4a36a;
    text-transform: uppercase;
  }
  h1 {
    margin: 0;
    font-size: clamp(28px, 4vw, 44px);
    font-weight: 600;
    letter-spacing: -0.02em;
    color: #f4efe8;
  }
  .lead {
    margin: 0;
    max-width: 680px;
    font-size: 15px;
    line-height: 1.65;
    color: #939aa6;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
    gap: 24px;
  }
  .card {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 28px;
    border-radius: 14px;
    text-decoration: none;
    color: inherit;
    background: rgba(15, 18, 24, 0.76);
    border: 1px solid rgba(255, 255, 255, 0.08);
    overflow: hidden;
    transition: transform 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;
  }
  .card::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--accent), transparent);
    opacity: 0.7;
  }
  .card:hover {
    transform: translateY(-4px);
    border-color: rgba(255, 255, 255, 0.22);
    box-shadow: 0 24px 54px rgba(0, 0, 0, 0.55);
  }
  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 22px;
  }
  .card-index {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: #6b7280;
  }
  .card-badge {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    padding: 4px 8px;
    border-radius: 6px;
    color: var(--accent);
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .card-code {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.22em;
    color: var(--accent);
    margin-bottom: 6px;
  }
  .card-title {
    margin: 0 0 12px;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: #f3eee7;
  }
  .card-desc {
    margin: 0 0 22px;
    font-size: 14px;
    line-height: 1.6;
    color: #9ba2ae;
    flex: 1;
  }
  .card-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 24px;
  }
  .tag {
    font-size: 11px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    color: #c2c7d0;
    border: 1px solid rgba(255, 255, 255, 0.07);
  }
  .card-cta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.07);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #f3eee7;
  }
  .arrow {
    color: var(--accent);
    transition: transform 0.2s ease;
  }
  .card:hover .arrow {
    transform: translateX(4px);
  }
</style>
</head>
<body>
  <main class="wrap">
    <header>
      <div class="eyebrow">PODSETS · 3D ARCHITECTURAL COLLECTION</div>
      <h1>Interactive Studio Sets</h1>
      <p class="lead">
        Zero-CDN, self-contained Three.js 3D architectural environments built with procedural PBR materials,
        real-time animated displays, curated lighting moods, and cinematic camera presets.
      </p>
    </header>
    <section class="grid">
      ${cards}
    </section>
  </main>
</body>
</html>
`;
}

for (const studio of STUDIOS) {
  const result = await esbuild.build({
    entryPoints: [studio.entryPoint],
    bundle: true,
    format: 'iife',
    target: ['es2022'],
    minify: true,
    legalComments: 'none',
    write: false,
  });

  const bundledJs = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = renderStudioHtml(studio, bundledJs);
  const outPath = path.join(outDir, studio.fileName);
  fs.writeFileSync(outPath, html, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${outPath} (${sizeKb} KB)`);
}

const indexHtml = renderCollectionIndexHtml();
const indexPath = path.join(outDir, 'index.html');
fs.writeFileSync(indexPath, indexHtml, 'utf8');
console.log(`Built ${indexPath} (${(Buffer.byteLength(indexHtml, 'utf8') / 1024).toFixed(1)} KB)`);
