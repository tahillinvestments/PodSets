import fs from 'node:fs';
import path from 'node:path';
import esbuild from 'esbuild';

const outDir = path.resolve('dist');
fs.mkdirSync(outDir, { recursive: true });

const STUDIOS = [
  {
    id: 'music',
    code: 'STUDIO 05',
    title: 'STUDIO 05 — Modern Urban Music & Recording Studio (Three.js 3D)',
    subtitle: 'URBAN MUSIC & RECORDING STUDIO',
    fileName: 'index.html',
    entryPoint: 'src/studios/musicStudio/main.js',
    statusBtnId: 'btn-rec',
    statusLabel: 'RECORDING',
    statusTitle: 'Toggle RECORDING status [Space]',
    hintText: 'WASD / Click floor to walk · E Console · P Play/Pause · [ ] Prev/Next · 1–8 Cams',
    accent: '#38d9f5',
    description:
      'Urban masculine minimalist music studio with selectable 3D producer avatars (HV & AC), animated digital LEDs, 24-ch real-music reactive mixing console & outboard racks (You-Mix Beats & HV Catalog), cozy lounge, and glass recording booth.',
    tags: ['Music Studio', '3D Avatar', 'Real Audio Reactive', 'Booth & Lounge', '7 Cameras'],
    cams: [
      { key: 'wide', label: 'Wide', active: true },
      { key: 'console', label: 'Console' },
      { key: 'lounge', label: 'Lounge' },
      { key: 'booth', label: 'Booth' },
      { key: 'gear', label: 'Rack & Gear' },
      { key: 'overview', label: 'Overview' },
      { key: 'follow', label: 'Follow' },
      { key: 'cinematic', label: 'Cinematic' },
      { key: 'ar', label: 'A&R Room' },
      { key: 'hvlab', label: 'HV Lab' },
      { key: 'ride', label: 'Drive' },
      { key: 'skate', label: 'Skate' },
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

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="referrer" content="strict-origin-when-cross-origin" />
<link rel="icon" href="icon-192.png" type="image/png" />
<link rel="manifest" href="manifest.webmanifest" />
<meta name="theme-color" content="#06080c" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="Studio 05" />
<link rel="apple-touch-icon" href="apple-touch-icon.png" />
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
    background: rgba(12, 14, 18, 0.50);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.12);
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
    background: rgba(12, 14, 18, 0.46);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.10);
    font-size: 11px;
    color: #b4bac4;
    letter-spacing: 0.04em;
  }
  .icon-btn {
    padding: 7px 12px;
    border-radius: 8px;
    background: rgba(12, 14, 18, 0.48);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.13);
    color: #dcd7cf;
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
    background: rgba(12, 14, 18, 0.48);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.13);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.42);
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
    background: rgba(12, 14, 18, 0.48);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #ece7df;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }

  #hud-corner-tools {
    position: fixed;
    top: max(20px, env(safe-area-inset-top, 0px) + 12px);
    right: max(24px, env(safe-area-inset-right, 0px) + 14px);
    z-index: 25;
    display: flex;
    align-items: center;
    gap: 8px;
    pointer-events: none;
  }
  #btn-gfx-quick {
    opacity: 0;
    pointer-events: none;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    letter-spacing: 0.06em;
    color: #d8e4ec;
    transition: opacity 0.25s ease, border-color 0.2s ease, background 0.2s ease;
  }
  #btn-gfx-quick.is-perf {
    border-color: rgba(255, 184, 58, 0.45);
    color: #ffd88a;
  }
  body.ui-hidden #btn-gfx-quick {
    opacity: 1;
    pointer-events: auto;
  }
  #btn-show {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.25s ease;
  }

  body.ui-hidden .hud-top,
  body.ui-hidden .dock-wrap,
  body.ui-hidden .char-dock,
  body.ui-hidden .compact-bar,
  body.ui-hidden .console-panel,
  body.ui-hidden .booth-panel,
  body.ui-hidden .hvlab-panel,
  body.ui-hidden .ar-console-panel,
  body.ui-hidden .minimized-consoles-bar {
    opacity: 0;
    pointer-events: none;
    transform: translateY(8px);
  }
  body.ui-hidden .dock-wrap,
  body.ui-hidden .char-dock {
    transform: translate(-50%, 14px);
  }
  body.ui-hidden .ar-quick-vote {
    bottom: 20px;
  }
  body.ui-hidden #btn-show {
    opacity: 1;
    pointer-events: auto;
  }

  /* RIDE Mode — pure cinematic cut vibe, only mini scrub / AR quick menu + Return to Studio */
  .ride-exit-btn {
    position: fixed;
    top: max(18px, env(safe-area-inset-top, 0px) + 12px);
    right: max(20px, env(safe-area-inset-right, 0px) + 14px);
    z-index: 30;
    display: none;
    align-items: center;
    gap: 7px;
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(12, 14, 18, 0.42);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.22);
    color: #f4efe8;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
    cursor: pointer;
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
  }
  .ride-exit-btn:hover {
    background: rgba(12, 14, 18, 0.62);
    border-color: rgba(255, 184, 58, 0.68);
  }
  .ride-exit-btn:active { transform: scale(0.96); }
  body.ride-mode .ride-exit-btn,
  body.skate-mode .ride-exit-btn { display: inline-flex; }
  body.ride-mode .hud-top,
  body.ride-mode .dock-wrap,
  body.ride-mode .char-dock,
  body.ride-mode .compact-bar,
  body.ride-mode .vjoy,
  body.ride-mode .world-tags-layer,
  body.ride-mode .console-panel,
  body.ride-mode .booth-panel,
  body.ride-mode .hvlab-panel,
  body.ride-mode .ar-console-panel,
  body.ride-mode .minimized-consoles-bar,
  body.ride-mode #btn-show,
  body.ride-mode #hud-corner-tools,
  body.skate-mode .hud-top,
  body.skate-mode .dock-wrap,
  body.skate-mode .char-dock,
  body.skate-mode .compact-bar,
  body.skate-mode .vjoy,
  body.skate-mode .world-tags-layer,
  body.skate-mode .console-panel,
  body.skate-mode .booth-panel,
  body.skate-mode .hvlab-panel,
  body.skate-mode .ar-console-panel,
  body.skate-mode .minimized-consoles-bar,
  body.skate-mode #btn-show,
  body.skate-mode #hud-corner-tools {
    opacity: 0 !important;
    pointer-events: none !important;
    display: none !important;
  }
  body.ride-mode .mini-transport.open,
  body.skate-mode .mini-transport.open {
    opacity: 1 !important;
    pointer-events: auto !important;
    transform: translateX(-50%) translateY(0) !important;
    bottom: max(12px, env(safe-area-inset-bottom, 0px) + 10px) !important;
    transition: opacity 0.24s ease, transform 0.24s ease !important;
  }
  body.ride-mode .ar-quick-vote.open,
  body.skate-mode .ar-quick-vote.open {
    display: flex !important;
    opacity: 1 !important;
    pointer-events: auto !important;
    transform: translateX(-50%) translateY(0) !important;
    bottom: max(12px, env(safe-area-inset-bottom, 0px) + 10px) !important;
    transition: opacity 0.24s ease, transform 0.24s ease !important;
  }
  body.ride-mode .ride-exit-btn,
  body.skate-mode .ride-exit-btn {
    opacity: 1;
    pointer-events: auto;
    transition: opacity 0.24s ease, background 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
  }
  /* Auto-fade quick menu & exit pill after 8s idle in Drive / Skate mode; tap/move wakes them back up */
  body.ride-mode.ride-ui-idle .mini-transport.open,
  body.ride-mode.ride-ui-idle .ar-quick-vote.open,
  body.skate-mode.skate-ui-idle .mini-transport.open,
  body.skate-mode.skate-ui-idle .ar-quick-vote.open {
    opacity: 0 !important;
    pointer-events: none !important;
    transform: translateX(-50%) translateY(8px) !important;
    transition: opacity 0.65s ease, transform 0.65s ease !important;
  }
  body.ride-mode.ride-ui-idle .ride-exit-btn,
  body.skate-mode.skate-ui-idle .ride-exit-btn {
    opacity: 0 !important;
    pointer-events: none !important;
    transition: opacity 0.65s ease !important;
  }
  body.ride-mode #btn-mini-cinema,
  body.ride-mode #btn-ar-quick-cinema,
  body.ride-mode #btn-mini-drive,
  body.ride-mode #btn-ar-quick-drive,
  body.skate-mode #btn-mini-cinema,
  body.skate-mode #btn-ar-quick-cinema,
  body.skate-mode #btn-mini-skate,
  body.skate-mode #btn-ar-quick-skate {
    display: none !important;
  }
  #btn-mini-lights,
  #btn-ar-quick-lights,
  #btn-mini-step-speed,
  #btn-ar-quick-step-speed,
  #btn-mini-free-skate,
  #btn-ar-quick-free-skate,
  #btn-mini-skate-dir,
  #btn-ar-quick-skate-dir,
  #btn-mini-skate-ctrl,
  #btn-ar-quick-skate-ctrl,
  #btn-mini-skate-fpv,
  #btn-ar-quick-skate-fpv {
    display: none;
  }
  body.skate-mode #btn-mini-free-skate,
  body.skate-mode #btn-ar-quick-free-skate {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 11px;
    min-width: 48px;
    white-space: nowrap;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.24);
    background: rgba(14, 16, 22, 0.76);
    color: #f4efe8;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.03em;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease, transform 0.14s ease;
  }
  body.skate-mode #btn-mini-free-skate.active,
  body.skate-mode #btn-ar-quick-free-skate.active {
    border-color: #c8a951;
    background: rgba(200, 169, 81, 0.22);
    color: #ffe8a3;
  }
  body.skate-mode.free-skate-mode #btn-mini-skate-dir,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-dir,
  body.skate-mode.free-skate-mode #btn-mini-skate-ctrl,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-ctrl,
  body.skate-mode.free-skate-mode #btn-mini-skate-fpv,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-fpv {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 10px;
    min-width: 46px;
    white-space: nowrap;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid rgba(56, 217, 245, 0.38);
    background: rgba(14, 16, 22, 0.78);
    color: #e6f9ff;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.03em;
    transition: border-color 0.2s ease, background 0.2s ease, color 0.2s ease, transform 0.14s ease;
  }
  body.skate-mode.free-skate-mode #btn-mini-skate-ctrl.active,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-ctrl.active,
  body.skate-mode.free-skate-mode #btn-mini-skate-fpv.active,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-fpv.active {
    border-color: #c8a951;
    background: rgba(200, 169, 81, 0.22);
    color: #ffe8a3;
  }
  body.skate-mode.free-skate-mode #btn-mini-skate-dir.backward,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-dir.backward {
    border-color: #ff9f2e;
    background: rgba(255, 159, 46, 0.20);
    color: #ffd9a3;
  }
  body.skate-mode #btn-mini-free-skate:active,
  body.skate-mode #btn-ar-quick-free-skate:active,
  body.skate-mode.free-skate-mode #btn-mini-skate-dir:active,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-dir:active,
  body.skate-mode.free-skate-mode #btn-mini-skate-ctrl:active,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-ctrl:active,
  body.skate-mode.free-skate-mode #btn-mini-skate-fpv:active,
  body.skate-mode.free-skate-mode #btn-ar-quick-skate-fpv:active {
    transform: scale(0.95);
  }
  /* Show touch/virtual steering joystick cleanly in Free Skate (hidden in Auto-buttons mode) */
  body.skate-mode.free-skate-mode .vjoy {
    display: block !important;
    opacity: 0.88 !important;
    pointer-events: auto !important;
    bottom: max(76px, env(safe-area-inset-bottom, 0px) + 68px);
  }
  body.skate-mode.free-skate-mode.free-skate-alt-ctrl .vjoy,
  body.skate-mode.free-skate-mode.free-skate-alt-ctrl .free-skate-touch-zone {
    display: none !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }
  /* Full lower-half floating D-pad activation zone during Free Skate */
  .free-skate-touch-zone {
    display: none;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    height: 54vh;
    z-index: 18;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  body.skate-mode.free-skate-mode .free-skate-touch-zone {
    display: block;
  }
  /* Alternate Auto-Speed Free Skate controls: Left on left side, Right + Rev on right side, clear of menus */
  .free-skate-alt-controls {
    display: none;
    position: fixed;
    left: max(18px, env(safe-area-inset-left, 0px) + 12px);
    right: max(18px, env(safe-area-inset-right, 0px) + 12px);
    bottom: max(78px, env(safe-area-inset-bottom, 0px) + 72px);
    z-index: 26;
    align-items: flex-end;
    justify-content: space-between;
    pointer-events: none;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
  }
  body.skate-mode.free-skate-mode.free-skate-alt-ctrl .free-skate-alt-controls {
    display: flex;
  }
  .alt-ctrl-group {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    pointer-events: none;
  }
  .alt-ctrl-btn {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.24);
    background: rgba(12, 13, 20, 0.66);
    color: #f4efe8;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    pointer-events: auto;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.1s ease, border-color 0.16s ease, background 0.16s ease, color 0.16s ease;
  }
  .alt-ctrl-btn.rev {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border-color: rgba(56, 217, 245, 0.42);
  }
  .alt-ctrl-btn.active {
    transform: scale(0.93);
    border-color: #c8a951;
    background: rgba(200, 169, 81, 0.28);
    color: #ffe8a3;
  }
  .alt-ctrl-btn.rev.backward {
    border-color: #ff9f2e;
    background: rgba(255, 159, 46, 0.24);
    color: #ffd9a3;
  }
  body.skate-mode.free-skate-mode .vjoy.active {
    opacity: 1 !important;
  }
  /* Allow menus to fade smoothly on inactivity during Free Skate, leaving steering controls active */
  body.skate-mode.free-skate-mode.skate-ui-idle .mini-transport.open,
  body.skate-mode.free-skate-mode.skate-ui-idle .ar-quick-vote.open,
  body.skate-mode.free-skate-mode.skate-ui-idle .ride-exit-btn {
    opacity: 0 !important;
    pointer-events: none !important;
    transition: opacity 0.65s ease, transform 0.65s ease !important;
  }
  body.skate-mode.free-skate-mode.skate-ui-idle .ride-exit-btn {
    transform: none !important;
  }
  /* Subtle gold mimic-sync indicator pill when Free Skating near group above outer lane */
  #skate-mimic-pill {
    position: fixed;
    top: max(16px, env(safe-area-inset-top, 0px) + 12px);
    left: 50%;
    transform: translateX(-50%) translateY(-6px);
    padding: 5px 12px;
    border-radius: 999px;
    border: 1px solid rgba(200, 169, 81, 0.55);
    background: rgba(12, 12, 20, 0.82);
    color: #f7df94;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    pointer-events: none;
    opacity: 0;
    z-index: 46;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  body.skate-mode.free-skate-mode.skate-mimicking #skate-mimic-pill {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  body.skate-mode #btn-mini-step-speed,
  body.skate-mode #btn-ar-quick-step-speed {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 9px;
    min-width: 34px;
    white-space: nowrap;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(14, 16, 22, 0.72);
    color: #f4efe8;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    transition: border-color 0.2s ease, background 0.2s ease, transform 0.14s ease;
  }
  body.skate-mode #btn-mini-step-speed:hover,
  body.skate-mode #btn-ar-quick-step-speed:hover {
    border-color: var(--ride-light-swatch, #38d9f5);
    background: rgba(24, 26, 34, 0.88);
  }
  body.skate-mode #btn-mini-step-speed:active,
  body.skate-mode #btn-ar-quick-step-speed:active {
    transform: scale(0.95);
  }
  body.ride-mode #btn-mini-lights,
  body.ride-mode #btn-ar-quick-lights,
  body.skate-mode #btn-mini-lights,
  body.skate-mode #btn-ar-quick-lights {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 11px;
    min-width: 36px;
    white-space: nowrap;
    flex-shrink: 0;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(14, 16, 22, 0.72);
    color: #f4efe8;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    transition: border-color 0.2s ease, background 0.2s ease, transform 0.14s ease;
  }
  body.ride-mode #btn-mini-lights:hover,
  body.ride-mode #btn-ar-quick-lights:hover,
  body.skate-mode #btn-mini-lights:hover,
  body.skate-mode #btn-ar-quick-lights:hover {
    border-color: var(--ride-light-swatch, #e2e8f0);
    background: rgba(24, 26, 34, 0.88);
  }
  body.ride-mode #btn-mini-lights:active,
  body.ride-mode #btn-ar-quick-lights:active,
  body.skate-mode #btn-mini-lights:active,
  body.skate-mode #btn-ar-quick-lights:active {
    transform: scale(0.95);
  }
  .ride-light-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--ride-light-swatch, #e2e8f0);
    box-shadow: 0 0 8px var(--ride-light-swatch, #e2e8f0);
    flex-shrink: 0;
    transition: background 0.2s ease, box-shadow 0.2s ease;
  }

  /* Virtual Joystick (Circular D-Pad) */
  .vjoy {
    position: fixed;
    left: max(24px, env(safe-area-inset-left, 0px) + 14px);
    bottom: max(28px, env(safe-area-inset-bottom, 0px) + 16px);
    width: 136px;
    height: 136px;
    border-radius: 50%;
    z-index: 19;
    opacity: 1;
    pointer-events: auto;
    transform: scale(1);
    transition: opacity 0.28s ease, transform 0.28s ease, bottom 0.25s ease;
    touch-action: none;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  /* Generous invisible touch cushion (~204x204 effective capture area) */
  .vjoy::before {
    content: "";
    position: absolute;
    inset: -34px;
    border-radius: 50%;
  }
  body.ui-hidden .vjoy {
    z-index: 22;
    opacity: 1;
    pointer-events: auto;
    transform: scale(1);
  }
  /* Invisible at rest; wakes up smoothly on touch/pointer activation */
  .vjoy .vjoy-ring,
  .vjoy .vjoy-tick,
  .vjoy .vjoy-knob,
  .vjoy .vjoy-hint {
    opacity: 0;
    transition: opacity 0.2s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, border-color 0.18s ease;
  }
  .vjoy.active .vjoy-ring,
  .vjoy.active .vjoy-tick,
  .vjoy.active .vjoy-knob,
  .vjoy.active .vjoy-hint {
    opacity: 1;
  }
  .vjoy-ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: rgba(10, 12, 16, 0.22);
    border: 1px solid rgba(255, 255, 255, 0.13);
    box-shadow: inset 0 0 18px rgba(0, 0, 0, 0.24), 0 6px 20px rgba(0, 0, 0, 0.22);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    transition: border-color 0.2s ease, background 0.2s ease;
  }
  .vjoy.active .vjoy-ring {
    background: rgba(10, 12, 16, 0.34);
    border-color: rgba(56, 217, 245, 0.42);
  }
  .vjoy-tick {
    position: absolute;
    background: rgba(255, 255, 255, 0.22);
    border-radius: 1px;
    pointer-events: none;
  }
  .vjoy-tick.n { top: 8px; left: 50%; width: 2px; height: 7px; transform: translateX(-50%); }
  .vjoy-tick.s { bottom: 8px; left: 50%; width: 2px; height: 7px; transform: translateX(-50%); }
  .vjoy-tick.w { left: 8px; top: 50%; width: 7px; height: 2px; transform: translateY(-50%); }
  .vjoy-tick.e { right: 8px; top: 50%; width: 7px; height: 2px; transform: translateY(-50%); }
  .vjoy-glow {
    position: absolute;
    inset: -1px;
    border-radius: 50%;
    pointer-events: none;
    opacity: 0;
    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(56, 217, 245, 0.34), transparent 58%);
    transition: opacity 0.18s ease;
  }
  .vjoy.active .vjoy-glow { opacity: 1; }
  .vjoy-knob {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 44px;
    height: 44px;
    margin: -22px 0 0 -22px;
    border-radius: 50%;
    background: rgba(236, 231, 223, 0.13);
    border: 1px solid rgba(255, 255, 255, 0.26);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.20);
    pointer-events: none;
    transform: translate3d(0, 0, 0);
    transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, border-color 0.18s ease;
    will-change: transform;
  }
  .vjoy.active .vjoy-knob {
    transition: background 0.15s ease, border-color 0.15s ease;
    background: rgba(56, 217, 245, 0.22);
    border-color: rgba(56, 217, 245, 0.72);
  }
  .vjoy-hint {
    position: absolute;
    left: 50%;
    bottom: -19px;
    transform: translateX(-50%);
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.14em;
    color: rgba(236, 231, 223, 0.45);
    text-transform: uppercase;
    white-space: nowrap;
    pointer-events: none;
  }

  /* Smart World-Space Action Tags */
  .world-tags-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 18;
    opacity: 1;
    transition: opacity 0.28s ease;
    overflow: hidden;
  }
  .world-tag {
    position: absolute;
    left: 0;
    top: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0;
    margin: 0;
    border: 0;
    background: transparent;
    color: #efeae2;
    cursor: pointer;
    pointer-events: none;
    opacity: 0;
    transform: translate3d(-9999px, -9999px, 0);
    will-change: transform, opacity;
    transition: opacity 0.22s ease;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .world-tag.visible {
    pointer-events: auto;
  }
  .wt-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 10px;
    border-radius: 999px;
    background: rgba(10, 12, 16, 0.46);
    border: 1px solid rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.04em;
    color: rgba(244, 239, 232, 0.90);
    white-space: nowrap;
    transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
  }
  .wt-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.45);
    flex-shrink: 0;
    transition: background 0.18s ease, box-shadow 0.18s ease;
  }
  .wt-stem {
    width: 1px;
    height: 14px;
    background: linear-gradient(to bottom, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.06));
    pointer-events: none;
  }
  .wt-anchor {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.50);
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.45);
    pointer-events: none;
  }
  .world-tag.near .wt-pill {
    background: rgba(12, 16, 22, 0.64);
    border-color: rgba(56, 217, 245, 0.52);
    color: #ffffff;
  }
  .world-tag.near .wt-dot {
    background: #38d9f5;
    box-shadow: 0 0 8px rgba(56, 217, 245, 0.8);
  }
  .world-tag.near .wt-stem {
    background: linear-gradient(to bottom, rgba(56, 217, 245, 0.55), rgba(56, 217, 245, 0.10));
  }
  .world-tag.near .wt-anchor {
    background: #38d9f5;
  }
  .world-tag.active .wt-pill {
    background: rgba(56, 217, 245, 0.20);
    border-color: rgba(56, 217, 245, 0.78);
    color: #ffffff;
  }
  .world-tag.active .wt-dot {
    background: #38d9f5;
    box-shadow: 0 0 10px rgba(56, 217, 245, 0.95);
  }
  .world-tag.locked .wt-dot {
    background: #d4a36a;
  }
  .world-tag.locked.near .wt-pill {
    border-color: rgba(212, 163, 106, 0.68);
  }
  .world-tag:hover .wt-pill,
  .world-tag:focus-visible .wt-pill {
    background: rgba(12, 16, 22, 0.80);
    border-color: rgba(56, 217, 245, 0.85);
    color: #ffffff;
    transform: translateY(-1px);
  }
  .world-tag:focus-visible { outline: none; }
  .world-tag:active .wt-pill { transform: scale(0.95); }

  body.perf-lite .vjoy-ring,
  body.perf-lite .wt-pill {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: rgba(10, 12, 16, 0.68);
  }

  body.perf-lite .brand-card,
  body.perf-lite .hint-chip,
  body.perf-lite .icon-btn,
  body.perf-lite .dock,
  body.perf-lite .char-dock,
  body.perf-lite .console-panel,
  body.perf-lite .booth-panel,
  body.perf-lite .ar-quick-vote {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    box-shadow: none;
    transition: none;
    background: rgba(12, 14, 18, 0.68);
  }

  /* Studio 05 Character Action Bar */
  .char-dock {
    position: fixed;
    bottom: 72px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 21;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 6px 10px;
    border-radius: 12px;
    background: rgba(12, 14, 18, 0.48);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.13);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.42);
    max-width: calc(100vw - 24px);
    overflow-x: auto;
    transition: opacity 0.3s ease, transform 0.3s ease;
  }
  .char-switcher {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.09);
  }
  .char-switcher .pill-btn {
    padding: 5px 10px;
    font-size: 11px;
    font-weight: 600;
  }
  .char-switcher .pill-btn.active {
    color: #081216;
    background: #38d9f5;
    border-color: #38d9f5;
  }
  .add-avatar-btn {
    padding: 5px 9px !important;
    color: #9ae9f8 !important;
    border: 1px dashed rgba(56, 217, 245, 0.42) !important;
  }
  .add-avatar-btn:hover {
    background: rgba(56, 217, 245, 0.16) !important;
    color: #ffffff !important;
  }
  .custom-avatar-wrap {
    display: inline-flex;
    align-items: center;
    gap: 1px;
  }
  .custom-avatar-del {
    padding: 3px 6px;
    border: none;
    background: transparent;
    color: rgba(235, 229, 220, 0.72);
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    border-radius: 4px;
  }
  .custom-avatar-del:hover {
    color: #ef5944;
    background: rgba(239, 89, 68, 0.16);
  }
  .custom-avatar-remove-btn {
    margin-left: 4px;
    padding: 3px 8px;
    border-radius: 6px;
    border: 1px solid rgba(239, 89, 68, 0.38);
    background: rgba(239, 89, 68, 0.12);
    color: #f49b8f;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .custom-avatar-remove-btn:hover {
    color: #ffffff;
    background: rgba(239, 89, 68, 0.35);
    border-color: rgba(239, 89, 68, 0.75);
  }
  .custom-color-bar {
    display: none;
    align-items: center;
    gap: 4px;
    padding: 2px 4px;
  }
  .custom-color-bar.visible { display: inline-flex; }
  .av-swatch {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.24);
    background: linear-gradient(135deg, var(--sw-primary, #1b1f29) 60%, var(--sw-accent, #dce3ee) 60%);
    cursor: pointer;
    padding: 0;
    transition: transform 0.15s ease, border-color 0.15s ease;
  }
  .av-swatch:hover { transform: scale(1.12); }
  .av-swatch.active {
    border-color: #38d9f5;
    box-shadow: 0 0 0 2px rgba(56, 217, 245, 0.32);
    transform: scale(1.1);
  }
  /* Avatar Studio Modal */
  .avatar-modal {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: rgba(6, 8, 12, 0.80);
    backdrop-filter: blur(8px);
  }
  .avatar-modal.open { display: flex; }
  .avatar-card {
    width: min(440px, 100%);
    max-height: calc(100dvh - 32px);
    overflow-y: auto;
    border-radius: 16px;
    background: rgba(13, 16, 22, 0.98);
    border: 1px solid rgba(56, 217, 245, 0.28);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.75);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    color: #ece7df;
  }
  .av-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .av-title {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #38d9f5;
  }
  .av-cam-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 4 / 3;
    max-height: 220px;
    border-radius: 12px;
    overflow: hidden;
    background: #090b10;
    border: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .av-cam-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scaleX(-1);
  }
  .av-capture-preview {
    display: none;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #38d9f5;
    box-shadow: 0 0 24px rgba(56, 217, 245, 0.25);
  }
  .av-face-guide {
    position: absolute;
    width: 132px;
    height: 164px;
    border-radius: 50%;
    border: 2px dashed rgba(56, 217, 245, 0.72);
    box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.34);
    pointer-events: none;
  }
  .av-cam-status {
    position: absolute;
    inset: 0;
    display: none;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 16px;
    font-size: 12px;
    color: #b7becb;
    background: rgba(9, 11, 16, 0.85);
  }
  .av-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .av-label {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #9ba3b0;
  }
  .av-gear-hint {
    font-size: 11px;
    line-height: 1.4;
    color: #9ba3b0;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 8px;
    padding: 7px 10px;
  }
  .av-swatches {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .av-swatches .av-swatch {
    width: 24px;
    height: 24px;
  }
  .activate-btn {
    padding: 6px 13px;
    border-radius: 7px;
    border: 1px solid rgba(56, 217, 245, 0.42);
    background: rgba(56, 217, 245, 0.12);
    color: #9ae9f8;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.04em;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .activate-btn:hover {
    background: rgba(56, 217, 245, 0.22);
    color: #ffffff;
  }
  .activate-btn.active {
    background: rgba(56, 217, 245, 0.26);
    border-color: #38d9f5;
    color: #ffffff;
    box-shadow: 0 0 16px rgba(56, 217, 245, 0.26);
  }

  /* Studio 05 Activated Console Music Panel */
  .console-panel {
    position: fixed;
    top: 74px;
    right: 24px;
    width: 344px;
    max-height: calc(100vh - 208px);
    max-height: calc(100dvh - 208px);
    display: none;
    flex-direction: column;
    border-radius: 12px;
    /* No backdrop-filter: blurring the live WebGL canvas every frame starves the GPU/main thread
       and causes audio (YouTube stream) rebuffering, worse the larger the panel is. */
    background: rgba(11, 13, 18, 0.99);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.62);
    contain: layout paint;
    z-index: 22;
    overflow: hidden;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .console-panel.open { display: flex; }
  .cp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 11px 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(16, 20, 27, 0.98);
  }
  .cp-title-wrap { display: flex; align-items: center; gap: 8px; }
  .cp-led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #38d9f5;
    box-shadow: 0 0 10px rgba(56, 217, 245, 0.85);
  }
  .cp-title {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #ece7df;
  }
  .cp-head-btns { display: flex; gap: 6px; }
  .cp-mini-btn {
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(255, 255, 255, 0.04);
    color: #9ba3b0;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
  }
  .cp-mini-btn:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.25); }
  .cp-mini-btn.off:hover { color: #ff8e80; border-color: rgba(239, 89, 68, 0.5); }

  .cp-tabs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5px;
    padding: 10px 14px 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  }
  .cp-tab {
    padding: 7px 5px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.03);
    color: #8f97a4;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: all 0.18s ease;
  }
  .cp-tab:hover { color: #ece7df; }
  .cp-tab.active {
    color: #f3e4cf;
    background: rgba(212, 163, 106, 0.18);
    border-color: rgba(212, 163, 106, 0.5);
  }

  .cp-now {
    padding: 11px 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(8, 10, 14, 0.94);
  }
  .cp-np-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }
  .cp-badges { display: flex; align-items: center; gap: 6px; }
  .cp-badge {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.09em;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(56, 217, 245, 0.14);
    color: #7ee6f8;
    border: 1px solid rgba(56, 217, 245, 0.30);
  }
  .cp-badge.bpm {
    background: rgba(212, 163, 106, 0.15);
    color: #e8be8b;
    border-color: rgba(212, 163, 106, 0.35);
  }
  .cp-bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 14px;
  }
  .cp-bars span {
    width: 3px;
    height: 3px;
    border-radius: 2px;
    background: #38d9f5;
    transition: height 0.08s ease;
  }
  .cp-track-title {
    font-size: 13px;
    font-weight: 600;
    color: #f4efe8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cp-track-artist {
    font-size: 11px;
    color: #88909c;
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cp-status {
    margin-top: 6px;
    font-size: 10px;
    color: #f0b26c;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    display: none;
  }
  .cp-status.visible { display: block; }

  .cp-prog-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 9px;
  }
  .cp-prog-bar {
    flex: 1;
    height: 6px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.10);
    cursor: pointer;
    overflow: hidden;
  }
  .cp-prog-fill {
    width: 0%;
    height: 100%;
    background: linear-gradient(90deg, #d4a36a, #38d9f5);
  }
  .cp-time {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    color: #8f98a6;
    min-width: 72px;
    text-align: right;
  }
  .cp-transport {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 10px;
  }
  .cp-tbtns { display: flex; align-items: center; gap: 6px; }
  .cp-tbtn {
    padding: 6px 10px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: rgba(255, 255, 255, 0.05);
    color: #ece7df;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  .cp-tbtn:hover:not(:disabled) { border-color: #d4a36a; color: #ffffff; }
  .cp-tbtn:disabled { opacity: 0.35; cursor: not-allowed; }
  .cp-tbtn.play {
    background: rgba(56, 217, 245, 0.20);
    border-color: rgba(56, 217, 245, 0.45);
    color: #ffffff;
    min-width: 68px;
  }
  .cp-vol {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 10px;
    color: #88909c;
  }
  .cp-vol input[type="range"] {
    width: 72px;
    accent-color: #38d9f5;
    cursor: pointer;
  }

  .cp-body {
    flex: 1;
    overflow-y: auto;
    padding: 11px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .console-panel.minimized .cp-tabs,
  .console-panel.minimized .cp-body {
    display: none;
  }
  .cp-input {
    width: 100%;
    padding: 7px 10px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.10);
    background: rgba(0, 0, 0, 0.35);
    color: #ece7df;
    font-size: 12px;
    outline: none;
    user-select: text;
  }
  .cp-input:focus { border-color: rgba(56, 217, 245, 0.55); }
  .cp-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 235px;
    overflow-y: auto;
  }
  .cp-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 9px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: rgba(255, 255, 255, 0.03);
    color: #c8cdd6;
    font-size: 12px;
    text-align: left;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .cp-row:hover { background: rgba(255, 255, 255, 0.07); color: #ffffff; }
  .cp-row.active {
    background: rgba(212, 163, 106, 0.17);
    border-color: rgba(212, 163, 106, 0.45);
    color: #f6e7d3;
  }
  .cp-row-meta {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    color: #828a97;
    white-space: nowrap;
  }
  .ar-lock { flex-direction: column; align-items: center; gap: 10px; padding: 6px 0; }
  .ar-dots { display: flex; gap: 10px; justify-content: center; margin: 4px 0; }
  .ar-dots i { width: 12px; height: 12px; border-radius: 50%; border: 1px solid #d4a36a; background: transparent; transition: background .12s; }
  .ar-dots i.on { background: #d4a36a; }
  .ar-dots.err i { border-color: #ef5944; background: #ef5944; }
  .ar-msg { text-align: center; font-size: 11px; color: #8f97a4; min-height: 14px; }
  .ar-keypad { display: grid; grid-template-columns: repeat(3, 64px); gap: 8px; justify-content: center; }
  .ar-keypad button { height: 42px; border-radius: 9px; border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.05); color: #f3e4cf; font-size: 16px; font-weight: 700; cursor: pointer; }
  .ar-keypad button:hover { border-color: #d4a36a; }
  .ar-keypad button.alt { font-size: 11px; color: #8f97a4; }
  .ar-actions { display: flex; gap: 8px; }
  .ar-modal { position: fixed; inset: 0; z-index: 60; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 150px; background: rgba(0,0,0,.28); }
  .ar-modal-card { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 20px 14px; border-radius: 14px; background: rgba(13,16,20,.94); border: 1px solid rgba(200,154,96,.55); box-shadow: 0 16px 50px rgba(0,0,0,.6); }
  .ar-thumb { flex: 1; padding: 10px; border-radius: 9px; font-size: 13px; font-weight: 700; cursor: pointer; border: 1px solid rgba(255,255,255,.15); background: rgba(255,255,255,.05); color: #f3e4cf; }
  .ar-thumb.up.on { border-color: #4cd58a; background: rgba(76,213,138,.18); }
  .ar-thumb.down.on { border-color: #ef5944; background: rgba(239,89,68,.18); }
  @media (hover: hover) and (pointer: fine) {
    .ar-thumb.up:hover { border-color: #4cd58a; background: rgba(76,213,138,.18); }
    .ar-thumb.down:hover { border-color: #ef5944; background: rgba(239,89,68,.18); }
  }
  .ar-thumb:disabled { opacity: .35; cursor: not-allowed; }
  .ar-quick-vote {
    position: fixed;
    bottom: 124px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 21;
    display: none;
    align-items: center;
    gap: 8px;
    padding: 6px 10px;
    border-radius: 12px;
    background: rgba(12, 14, 18, 0.40);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(200, 154, 96, 0.34);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.34);
    max-width: calc(100vw - 24px);
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .ar-quick-vote.open { display: flex; }
  .ar-quick-label {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #c89a60;
    white-space: nowrap;
  }
  .ar-quick-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 68px;
    padding: 6px 12px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.07);
    color: #f3e4cf;
    font-size: 12px;
    font-weight: 700;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
  }
  .ar-quick-btn:active:not(:disabled) { transform: scale(0.96); }
  .ar-quick-btn.up.on { border-color: #4cd58a; background: rgba(76, 213, 138, 0.22); }
  .ar-quick-btn.down.on { border-color: #ef5944; background: rgba(239, 89, 68, 0.22); }
  @media (hover: hover) and (pointer: fine) {
    .ar-quick-btn.up:hover:not(:disabled) { border-color: #4cd58a; background: rgba(76, 213, 138, 0.22); }
    .ar-quick-btn.down:hover:not(:disabled) { border-color: #ef5944; background: rgba(239, 89, 68, 0.22); }
    .ar-quick-btn.next:hover:not(:disabled),
    .ar-quick-btn.icon:hover:not(:disabled) { border-color: #d4a36a; background: rgba(212, 163, 106, 0.18); }
  }
  .ar-quick-btn.icon { min-width: 36px; padding: 6px 9px; font-size: 13px; line-height: 1; }
  .ar-quick-btn.icon.on { border-color: #d4a36a; background: rgba(212, 163, 106, 0.22); }
  .ar-quick-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  /* Hidden-HUD Mini Transport & Scrub Menu */
  .mini-transport {
    position: fixed;
    bottom: max(28px, env(safe-area-inset-bottom, 0px) + 18px);
    left: 50%;
    transform: translateX(-50%) translateY(12px);
    z-index: 23;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 5px;
    padding: 7px 11px 6px;
    border-radius: 18px;
    background: rgba(12, 14, 18, 0.40);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.18);
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.34);
    opacity: 0;
    pointer-events: none;
    max-width: calc(100vw - 24px);
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .mini-transport-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .mini-scrub {
    position: relative;
    height: 10px;
    display: flex;
    align-items: center;
    cursor: pointer;
    touch-action: none;
  }
  .mini-scrub-track {
    width: 100%;
    height: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.22);
    overflow: hidden;
  }
  .mini-scrub-fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: linear-gradient(90deg, #38d9f5, #ffb83a);
    transition: width 0.12s linear;
  }
  body.ui-hidden .mini-transport.open {
    opacity: 1;
    pointer-events: auto;
    transform: translateX(-50%) translateY(0);
  }
  .mini-transport-title {
    font-size: 11px;
    font-weight: 600;
    color: #cfe8ef;
    max-width: 130px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 0 4px;
  }
  .mini-transport .ar-quick-btn.icon { min-width: 36px; border-radius: 999px; }

  /* Seamless Marquee for Long Titles in Quick Menu & Console */
  .mini-transport-title.is-marquee,
  .cp-track-title.is-marquee {
    text-overflow: clip;
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 8px, #000 calc(100% - 8px), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 8px, #000 calc(100% - 8px), transparent 100%);
  }
  .ui-marquee-track {
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
    will-change: transform;
    animation: ui-marquee-scroll var(--marquee-dur, 12s) linear infinite;
  }
  .mini-transport-title.is-marquee:hover .ui-marquee-track,
  .cp-track-title.is-marquee:hover .ui-marquee-track {
    animation-play-state: paused;
  }
  .ui-marquee-copy {
    display: inline-block;
    padding-right: 28px;
  }
  @keyframes ui-marquee-scroll {
    0% { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ui-marquee-track { animation: none; }
    .mini-transport-title.is-marquee,
    .cp-track-title.is-marquee {
      text-overflow: ellipsis;
      -webkit-mask-image: none;
      mask-image: none;
    }
  }

  /* Dedicated HV Lab Simple Controls Panel */
  .hvlab-panel,
  .ar-console-panel {
    position: fixed;
    top: 84px;
    left: 24px;
    width: 336px;
    max-width: calc(100vw - 32px);
    max-height: calc(100vh - 200px);
    max-height: calc(100dvh - 200px);
    z-index: 22;
    display: none;
    flex-direction: column;
    border-radius: 14px;
    background: rgba(12, 15, 20, 0.94);
    border: 1px solid rgba(56, 217, 245, 0.26);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
    overflow: hidden;
    transition: opacity 0.28s ease, transform 0.28s ease;
  }
  .ar-console-panel {
    top: 74px;
    left: 24px;
    right: auto;
    border-color: rgba(200, 154, 96, 0.42);
  }
  .hvlab-panel.open,
  .ar-console-panel.open { display: flex; }
  .ar-console-panel .cp-body { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow-y: auto; }
  .console-panel.minimized,
  .booth-panel.minimized,
  .hvlab-panel.minimized,
  .ar-console-panel.minimized { display: none !important; }

  /* Minimized Console Pill Tray (shared desktop & mobile, zero overlap) */
  .minimized-consoles-bar {
    position: fixed;
    top: 74px;
    left: 24px;
    z-index: 24;
    display: none;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    max-width: calc(100vw - 48px);
    pointer-events: auto;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .minimized-consoles-bar.has-items { display: flex; }
  .min-console-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 12px;
    border-radius: 999px;
    background: rgba(12, 15, 22, 0.44);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(56, 217, 245, 0.34);
    color: #eef3fa;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48);
    transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
  }
  .min-console-pill:hover {
    transform: translateY(-1px);
    border-color: rgba(56, 217, 245, 0.72);
    background: rgba(18, 24, 34, 0.98);
  }
  .min-console-pill[data-panel="booth"] { border-color: rgba(239, 89, 68, 0.45); }
  .min-console-pill[data-panel="ar"] { border-color: rgba(200, 154, 96, 0.48); }
  .min-console-pill .mcp-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #38d9f5;
    box-shadow: 0 0 8px rgba(56, 217, 245, 0.8);
    flex-shrink: 0;
  }
  .min-console-pill[data-panel="booth"] .mcp-dot {
    background: #ef5944;
    box-shadow: 0 0 8px rgba(239, 89, 68, 0.8);
  }
  .min-console-pill[data-panel="ar"] .mcp-dot {
    background: #d4a36a;
    box-shadow: 0 0 8px rgba(212, 163, 106, 0.8);
  }
  .min-console-pill .mcp-caret {
    font-size: 10px;
    opacity: 0.72;
  }

  /* Compact Dropdown Bar for Phones & Tablets */
  .compact-bar {
    display: none;
    position: fixed;
    bottom: max(12px, env(safe-area-inset-bottom, 0px) + 8px);
    left: 50%;
    transform: translateX(-50%);
    z-index: 22;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 14px;
    background: rgba(12, 14, 18, 0.46);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 16px 38px rgba(0, 0, 0, 0.42);
    max-width: calc(100vw - 16px);
    overflow-x: auto;
    scrollbar-width: none;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .compact-bar::-webkit-scrollbar { display: none; }
  .compact-select {
    appearance: none;
    -webkit-appearance: none;
    padding: 7px 22px 7px 9px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%239ba1ac' d='M0 0l5 6 5-6z'/%3E%3C/svg%3E") no-repeat right 7px center;
    color: #ece7df;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }
  .compact-select option { background: #101318; color: #ece7df; }
  .compact-btn {
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06);
    color: #ece7df;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
  }
  .compact-btn.active {
    color: #081216;
    background: #38d9f5;
    border-color: #38d9f5;
  }
  .cp-section-label {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #7c8492;
    text-transform: uppercase;
  }
  .cp-chip-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .cp-chip {
    padding: 5px 9px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(255, 255, 255, 0.03);
    color: #9ba2ae;
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
  }
  .cp-chip:hover { color: #ffffff; background: rgba(255, 255, 255, 0.08); }
  .cp-chip.active {
    color: #081216;
    background: #38d9f5;
    border-color: #38d9f5;
    font-weight: 700;
  }
  .cp-bpm-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .cp-bpm-center { text-align: center; }
  .cp-bpm-main {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 16px;
    font-weight: 700;
    color: #f4efe8;
  }
  .cp-bpm-sub {
    font-size: 10px;
    color: #838c99;
    margin-top: 2px;
  }
  .cp-random-btn {
    width: 100%;
    padding: 8px 12px;
    border-radius: 7px;
    border: 1px solid rgba(212, 163, 106, 0.45);
    background: rgba(212, 163, 106, 0.16);
    color: #f3e4cf;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .cp-random-btn:hover { background: rgba(212, 163, 106, 0.28); color: #ffffff; }

  /* Studio 05 Vocal Booth Mic Recorder Panel */
  .booth-panel {
    position: fixed;
    top: 74px;
    left: 24px;
    width: 344px;
    max-height: calc(100vh - 208px);
    max-height: calc(100dvh - 208px);
    display: none;
    flex-direction: column;
    border-radius: 12px;
    background: rgba(11, 13, 18, 0.99);
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.62);
    z-index: 23;
    overflow: hidden;
    transition: opacity 0.25s ease, transform 0.25s ease;
  }
  .booth-panel.open { display: flex; }
  .booth-panel.minimized .bp-body { display: none; }
  .bp-led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ef5944;
    box-shadow: 0 0 10px rgba(239, 89, 68, 0.85);
  }
  .bp-body {
    flex: 1;
    overflow-y: auto;
    padding: 11px 14px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bp-box {
    padding: 8px 10px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .bp-track-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .bp-track-text {
    min-width: 0;
    flex: 1;
  }
  .bp-track-main {
    font-size: 12px;
    font-weight: 600;
    color: #f4efe8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bp-track-sub {
    font-size: 10px;
    color: #88909c;
    margin-top: 2px;
  }
  .bp-tip {
    font-size: 10px;
    line-height: 1.4;
    color: #a9b2c0;
    padding: 6px 9px;
    border-radius: 7px;
    background: rgba(56, 217, 245, 0.08);
    border: 1px solid rgba(56, 217, 245, 0.20);
  }
  .bp-meter-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .bp-meter-track {
    flex: 1;
    height: 8px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
  }
  .bp-meter-fill {
    width: 0%;
    height: 100%;
    background: linear-gradient(90deg, #27d980 0%, #f5a642 75%, #ef5944 100%);
    transition: width 0.05s linear;
  }
  .bp-clip {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 9px;
    font-weight: 700;
    padding: 2px 5px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.06);
    color: #6f7785;
  }
  .bp-clip.hot {
    background: rgba(239, 89, 68, 0.28);
    color: #ff8e80;
    box-shadow: 0 0 8px rgba(239, 89, 68, 0.55);
  }
  .bp-wave {
    display: block;
    width: 100%;
    height: 30px;
    border-radius: 6px;
    background: rgba(5, 8, 12, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.06);
  }
  .bp-transport {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .bp-rec-btn {
    flex: 1;
    padding: 8px 12px;
    border-radius: 7px;
    border: 1px solid rgba(239, 89, 68, 0.55);
    background: rgba(239, 89, 68, 0.20);
    color: #ffd3cc;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .bp-rec-btn:hover { background: rgba(239, 89, 68, 0.32); color: #ffffff; }
  .bp-rec-btn.live {
    background: #ef5944;
    border-color: #ff8676;
    color: #ffffff;
    box-shadow: 0 0 18px rgba(239, 89, 68, 0.48);
  }
  .bp-rec-time {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 13px;
    font-weight: 700;
    color: #f4efe8;
    min-width: 54px;
    text-align: right;
  }
  .bp-summary-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 6px 9px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.03);
    color: #9ba3b0;
    font-size: 10px;
    font-weight: 500;
    cursor: pointer;
    text-align: left;
  }
  .bp-summary-bar:hover { color: #eef3f9; border-color: rgba(56, 217, 245, 0.35); }
  .bp-drawer {
    display: none;
    flex-direction: column;
    gap: 8px;
    padding: 9px 10px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.34);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .bp-drawer.open { display: flex; }
  .bp-quick-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .bp-status-note {
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 10px;
    color: #8ee6f8;
    display: none;
  }
  .bp-status-note.visible { display: block; }
  .bp-error {
    font-size: 11px;
    color: #ff9c8e;
    background: rgba(239, 89, 68, 0.14);
    border: 1px solid rgba(239, 89, 68, 0.36);
    border-radius: 7px;
    padding: 7px 9px;
    display: none;
  }
  .bp-error.visible { display: block; }
  .bp-nudge-row {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }
  .bp-slider-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    color: #9ba3b0;
  }
  .bp-slider-row input[type="range"] {
    flex: 1;
    accent-color: #38d9f5;
    cursor: pointer;
  }
  .bp-take-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 9px;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .bp-take-row.active {
    border-color: rgba(56, 217, 245, 0.45);
    background: rgba(56, 217, 245, 0.08);
  }
  .bp-take-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    font-weight: 600;
    color: #eef3f9;
    cursor: pointer;
  }
  .bp-take-actions {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  #yt-beats-host {
    position: fixed;
    bottom: 0;
    right: 0;
    width: 200px;
    height: 200px;
    opacity: 0.004;
    pointer-events: none;
    overflow: hidden;
    /* Keep 200x200 inside viewport bounds so YouTube/browsers do not throttle playback, while staying visually transparent. */
    z-index: 1;
  }

  @media (pointer: coarse) {
    .vjoy {
      width: 122px;
      height: 122px;
      left: max(20px, env(safe-area-inset-left, 0px) + 12px);
      bottom: max(28px, env(safe-area-inset-bottom, 0px) + 18px);
    }
    .vjoy-knob {
      width: 48px;
      height: 48px;
      margin: -24px 0 0 -24px;
    }
    .wt-pill {
      min-height: 36px;
      padding: 7px 13px;
      font-size: 12px;
    }
  }
  @media (pointer: coarse) and (orientation: portrait) {
    body.ui-hidden .ar-quick-vote,
    body.ui-hidden .mini-transport {
      bottom: max(14px, env(safe-area-inset-bottom, 0px) + 10px);
    }
    body.ui-hidden .vjoy {
      bottom: calc(max(14px, env(safe-area-inset-bottom, 0px) + 10px) + 74px);
    }
  }
  @media (max-width: 1024px) {
    .hint-chip { display: none; }
    .dock-label { display: none; }
    body:has(.compact-bar) .dock-wrap,
    body:has(.compact-bar) .char-dock { display: none !important; }
    .compact-bar { display: flex; }
    .ar-quick-vote { bottom: 68px; }
    .vjoy { bottom: calc(max(12px, env(safe-area-inset-bottom, 0px) + 8px) + 66px); }
    body.ui-hidden .vjoy { bottom: max(26px, env(safe-area-inset-bottom, 0px) + 18px); }
  }
  @media (max-width: 680px) {
    .hud-top { top: 12px; left: 12px; right: 12px; }
    .brand-card { padding: 8px 12px; gap: 10px; }
    .brand-sub { display: none; }
    .dock-wrap { bottom: 12px; width: calc(100vw - 24px); }
    .char-dock { bottom: 58px; padding: 5px 8px; }
    /* Portrait phones: panels fit between the HUD and the bottom docks and never overlap */
    .console-panel,
    .booth-panel,
    .hvlab-panel,
    .ar-console-panel {
      top: 60px;
      left: 8px;
      right: 8px;
      width: auto;
      max-width: none;
      max-height: calc(100vh - 132px);
      max-height: calc(100dvh - 132px);
      -webkit-overflow-scrolling: touch;
    }
    .console-panel .cp-body,
    .booth-panel .bp-body,
    .hvlab-panel .cp-body,
    .ar-console-panel .cp-body {
      overscroll-behavior: contain;
      padding-bottom: 20px;
    }
    .cp-tabs { padding: 8px 10px 6px; gap: 4px; }
    .cp-tab { font-size: 9.5px; padding: 8px 2px; }
    .cp-head { padding-left: 10px; padding-right: 10px; }
    .minimized-consoles-bar {
      top: 60px;
      left: 8px;
      right: 8px;
      max-width: none;
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      gap: 5px;
    }
    .minimized-consoles-bar::-webkit-scrollbar { display: none; }
    .min-console-pill {
      padding: 6px 10px;
      font-size: 9.5px;
      letter-spacing: 0.05em;
      gap: 5px;
      min-height: 32px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .booth-panel .cp-chip,
    .booth-panel .cp-tbtn,
    .booth-panel .cp-mini-btn,
    .booth-panel .bp-summary-bar,
    .booth-panel .bp-rec-btn { min-height: 38px; }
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
    .dock {
      overflow-x: hidden;
      overflow-y: auto;
      max-height: calc(100vh - 150px);
      max-height: calc(100dvh - 150px);
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
    }
    .dock .pill-btn { min-height: 36px; }
    .ar-quick-vote,
    body.ui-hidden .ar-quick-vote,
    body.ui-hidden .mini-transport {
      bottom: max(12px, env(safe-area-inset-bottom, 0px) + 8px);
      padding: 6px 8px;
      gap: 6px;
    }
    .ar-quick-btn { min-height: 36px; min-width: 62px; padding: 6px 10px; }
    .ar-quick-btn.icon { min-width: 34px; padding: 6px 8px; }
    .vjoy { left: 14px; bottom: calc(max(12px, env(safe-area-inset-bottom, 0px) + 8px) + 64px); width: 102px; height: 102px; }
    body.ui-hidden .vjoy { left: 14px; bottom: calc(max(12px, env(safe-area-inset-bottom, 0px) + 8px) + 72px); }
    .vjoy-knob { width: 40px; height: 40px; margin: -20px 0 0 -20px; }
    .wt-pill { padding: 5px 9px; font-size: 10.5px; }
    .wt-stem { height: 10px; }
  }

  /* Track Start Marquee (One-Pass Right -> Left Across Upper Screen) */
  .track-marquee {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 15;
  }
  .track-marquee-inner {
    position: fixed;
    left: 0;
    top: 16%;
    display: inline-flex;
    align-items: baseline;
    gap: 0.42em;
    white-space: nowrap;
    opacity: 0;
    transform: translate3d(100vw, -50%, 0);
    will-change: transform, opacity;
    font-family: "Space Grotesk", "SF Pro Display", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: clamp(3.6rem, 11.5vw, 10rem);
    font-weight: 900;
    letter-spacing: -0.025em;
    line-height: 1;
    user-select: none;
    -webkit-user-select: none;
  }
  .track-marquee-inner.active {
    opacity: 1;
    animation: track-marquee-rtl 11.5s linear 1 forwards;
  }
  .tm-title {
    color: rgba(244, 239, 232, 0.44);
    -webkit-text-stroke: 1px rgba(255, 255, 255, 0.14);
    text-shadow: 0 6px 32px rgba(0, 0, 0, 0.50), 0 2px 10px rgba(0, 0, 0, 0.36);
  }
  .tm-sep {
    color: rgba(56, 217, 245, 0.44);
    font-size: 0.56em;
    font-weight: 700;
    transform: translateY(-0.1em);
    text-shadow: 0 4px 20px rgba(0, 0, 0, 0.42);
  }
  .tm-artist {
    color: rgba(226, 230, 238, 0.36);
    font-size: 0.78em;
    font-weight: 700;
    -webkit-text-stroke: 0.6px rgba(255, 255, 255, 0.10);
    text-shadow: 0 6px 28px rgba(0, 0, 0, 0.46), 0 2px 8px rgba(0, 0, 0, 0.34);
  }
  .tm-bpm {
    color: rgba(232, 190, 139, 0.52);
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 0.64em;
    font-weight: 800;
    letter-spacing: 0.04em;
    -webkit-text-stroke: 0.6px rgba(232, 190, 139, 0.20);
    text-shadow: 0 6px 28px rgba(0, 0, 0, 0.46), 0 2px 8px rgba(0, 0, 0, 0.34);
  }
  @keyframes track-marquee-rtl {
    0% {
      transform: translate3d(100vw, -50%, 0);
    }
    100% {
      transform: translate3d(-100%, -50%, 0);
    }
  }
  @media (max-width: 720px) {
    .track-marquee-inner {
      top: 15%;
      font-size: clamp(2.8rem, 13vw, 4.8rem);
    }
    .track-marquee-inner.active {
      animation-duration: 9.5s;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .track-marquee-inner {
      left: 50%;
      font-size: clamp(1.4rem, 4.5vw, 3.2rem);
      white-space: normal;
      text-align: center;
      max-width: 88vw;
      transform: translate3d(-50%, -50%, 0);
    }
    .track-marquee-inner.active {
      animation: track-marquee-fade 4s ease 1 forwards;
    }
    @keyframes track-marquee-fade {
      0%, 100% { opacity: 0; }
      18%, 78% { opacity: 1; }
    }
  }
</style>
</head>
<body class="ui-hidden">
  <div id="canvas-wrap"></div>
  ${studio.id === 'music' ? `<div id="track-marquee" class="track-marquee" aria-hidden="true"><div id="track-marquee-inner" class="track-marquee-inner"></div></div>` : ''}

  <div id="ar-door-modal" class="ar-modal" style="display:none;" role="dialog" aria-label="A&amp;R door keypad">
    <div class="ar-modal-card">
      <div class="cp-section-label" style="text-align:center;">A&amp;R DOOR &middot; RESTRICTED</div>
      <div class="ar-dots" aria-label="Passcode entry"></div>
      <div class="ar-msg">Enter passcode</div>
      <div class="ar-keypad">
          <button type="button" data-k="1">1</button><button type="button" data-k="2">2</button><button type="button" data-k="3">3</button>
          <button type="button" data-k="4">4</button><button type="button" data-k="5">5</button><button type="button" data-k="6">6</button>
          <button type="button" data-k="7">7</button><button type="button" data-k="8">8</button><button type="button" data-k="9">9</button>
          <button type="button" data-k="clr" class="alt">CLR</button><button type="button" data-k="0">0</button><button type="button" data-k="del" class="alt">&#9003;</button>
        </div>
      <button id="ar-modal-close" class="cp-mini-btn" type="button">Close</button>
    </div>
  </div>

  ${studio.id === 'music' ? `
  <div id="avatar-modal" class="avatar-modal" aria-hidden="true" role="dialog" aria-label="Create Local Studio Avatar">
    <div class="avatar-card">
      <div class="av-head">
        <span class="av-title">Create Local Avatar &middot; Feature Match</span>
        <button id="btn-avatar-close" class="cp-mini-btn" type="button">Close</button>
      </div>
      <div class="av-cam-wrap">
        <video id="avatar-cam-video" class="av-cam-video" playsinline muted autoplay></video>
        <img id="avatar-capture-preview" class="av-capture-preview" alt="Captured face preview" />
        <div id="avatar-face-guide" class="av-face-guide"></div>
        <div id="avatar-cam-status" class="av-cam-status">Starting camera...</div>
      </div>
      <div class="av-row">
        <div style="display:flex; gap:6px;">
          <button id="btn-avatar-capture" class="activate-btn" type="button">Capture Face</button>
          <button id="btn-avatar-retake" class="cp-mini-btn" type="button" style="display:none;">Retake</button>
        </div>
        <div>
          <input id="avatar-file-input" type="file" accept="image/*" capture="user" style="display:none;" />
          <button id="btn-avatar-upload" class="cp-mini-btn" type="button">Upload Photo</button>
        </div>
      </div>
      <div class="av-row">
        <span class="av-label">Style / Gender</span>
        <div class="char-switcher" role="group" aria-label="Choose avatar gender">
          <button class="pill-btn active" type="button" data-av-gender="male" aria-pressed="true">Male</button>
          <button class="pill-btn" type="button" data-av-gender="female" aria-pressed="false">Female</button>
        </div>
      </div>
      <div id="avatar-gear-hint" class="av-gear-hint"></div>
      <div class="av-row">
        <span class="av-label">Outfit Color Preset</span>
        <span id="avatar-color-name" class="cp-row-meta">Midnight Onyx</span>
      </div>
      <div id="avatar-color-swatches" class="av-swatches" role="group" aria-label="Outfit color presets"></div>
      <div class="av-row">
        <span class="av-label">Eyewear</span>
        <div class="char-switcher" role="group" aria-label="Choose eyewear">
          <button class="pill-btn active" type="button" data-av-eyewear="none" aria-pressed="true">None</button>
          <button class="pill-btn" type="button" data-av-eyewear="aviator" aria-pressed="false">Aviators</button>
          <button class="pill-btn" type="button" data-av-eyewear="wayfarer" aria-pressed="false">Wayfarers</button>
        </div>
      </div>
      <div class="av-row">
        <span class="av-label">Hair</span>
        <div class="char-switcher" role="group" aria-label="Choose hair style">
          <button class="pill-btn" type="button" data-av-hair="bald" aria-pressed="false">Bald</button>
          <button class="pill-btn" type="button" data-av-hair="buzz" aria-pressed="false">Buzz</button>
          <button class="pill-btn active" type="button" data-av-hair="fade" aria-pressed="true">Fade</button>
          <button class="pill-btn" type="button" data-av-hair="curly" aria-pressed="false">Curly</button>
          <button class="pill-btn" type="button" data-av-hair="long" aria-pressed="false">Long</button>
        </div>
      </div>
      <div class="av-row">
        <span class="av-label">Facial Hair</span>
        <div class="char-switcher" role="group" aria-label="Choose facial hair">
          <button class="pill-btn active" type="button" data-av-facialhair="none" aria-pressed="true">None</button>
          <button class="pill-btn" type="button" data-av-facialhair="stubble" aria-pressed="false">Stubble</button>
          <button class="pill-btn" type="button" data-av-facialhair="goatee" aria-pressed="false">Goatee</button>
          <button class="pill-btn" type="button" data-av-facialhair="beard" aria-pressed="false">Beard</button>
        </div>
      </div>
      <div class="av-row">
        <span class="av-label">Headwear</span>
        <div class="char-switcher" role="group" aria-label="Choose headwear style" style="flex-wrap:wrap;">
          <button class="pill-btn active" type="button" data-av-hat="none" aria-pressed="true">None</button>
          <button class="pill-btn" type="button" data-av-hat="cap" aria-pressed="false">Cap</button>
          <button class="pill-btn" type="button" data-av-hat="backwards" aria-pressed="false">Backwards</button>
          <button class="pill-btn" type="button" data-av-hat="beanie" aria-pressed="false">Beanie</button>
          <button class="pill-btn" type="button" data-av-hat="bucket" aria-pressed="false">Bucket</button>
          <button class="pill-btn" type="button" data-av-hat="fedora" aria-pressed="false">Fedora</button>
          <button class="pill-btn" type="button" data-av-hat="bandana" aria-pressed="false">Bandana</button>
        </div>
      </div>
      <div class="av-row">
        <label class="av-label" for="avatar-name-input">Avatar Tag</label>
        <input id="avatar-name-input" class="cp-input" type="text" maxlength="12" placeholder="ME" style="width:140px;" />
      </div>
      <button id="btn-avatar-create" class="activate-btn" type="button" style="width:100%; padding:9px 14px;">Create &amp; Enter Studio</button>
    </div>
  </div>
  ` : ''}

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
      <div class="hint-chip">${studio.hintText}</div>
      <button id="btn-hide" class="icon-btn" type="button" title="Hide interface [H]">Hide HUD</button>
    </div>
  </header>

  <div id="hud-corner-tools">
    <button id="btn-gfx-quick" class="icon-btn" type="button" title="Cycle graphics quality (Auto / Perf / Bal / High)">GFX: Auto</button>
    <button id="btn-show" class="icon-btn" type="button">Show HUD [H]</button>
  </div>
  <button id="btn-ride-exit" class="ride-exit-btn" type="button" title="Return to Studio [Esc]">&#8592; Return to Studio</button>

  ${studio.id === 'music' ? `
  <div id="char-dock" class="char-dock" aria-label="Character actions and console activation">
    <span class="dock-label">Avatar</span>
    <div id="char-switcher" class="char-switcher" role="group" aria-label="Choose Studio Character">
      <button class="pill-btn active" type="button" data-avatar="troy" aria-pressed="true">HV</button>
      <button class="pill-btn" type="button" data-avatar="ac" aria-pressed="false">AC</button>
      <span id="custom-avatar-buttons" style="display:contents;"></span>
      <button id="btn-add-avatar" class="pill-btn add-avatar-btn" type="button" title="Create Local Avatar from Camera">+ New</button>
    </div>
    <div id="custom-color-bar" class="custom-color-bar" role="group" aria-label="Outfit Color Presets"></div>
    <div class="dock-sep"></div>
    <button class="pill-btn active" type="button" data-char="walk">Walk</button>
    <button class="pill-btn" type="button" data-char="lounge">Lounge</button>
    <button class="pill-btn" type="button" data-char="perform">Perform</button>
    <button class="pill-btn" type="button" data-char="console">Console</button>
    <button class="pill-btn" type="button" data-char="hvLab">HV Lab</button>
    <button class="pill-btn" type="button" data-char="hvDesk">HV Desk</button>
    <button class="pill-btn" type="button" data-char="hvCouch">HV Couch</button>
    <button id="btn-char-ar" class="pill-btn" type="button" data-char="ar" style="display:none;">AR</button>
    <div class="dock-sep"></div>
    <button id="btn-activate-console" class="activate-btn" type="button" title="Sit at console & activate music [E]">Activate Console</button>
  </div>

  <div id="compact-bar" class="compact-bar" aria-label="Compact Studio Controls">
    <select id="compact-cam" class="compact-select" aria-label="Camera view">
      ${studio.cams.map((c) => `<option value="${c.key}"${c.active ? ' selected' : ''}>Cam: ${c.label}</option>`).join('')}
    </select>
    <select id="compact-mood" class="compact-select" aria-label="Lighting mood">
      ${studio.moods.map((m) => `<option value="${m.key}"${m.active ? ' selected' : ''}>${m.label}</option>`).join('')}
    </select>
    <select id="compact-pose" class="compact-select" aria-label="Avatar vibe">
      <option value="walk" selected>Vibe: Walk</option>
      <option value="lounge">Vibe: Lounge</option>
      <option value="perform">Vibe: Perform</option>
      <option value="console">Vibe: Console</option>
      <option value="hvLab">Vibe: HV Lab</option>
      <option value="hvDesk">Vibe: HV Desk</option>
      <option value="hvCouch">Vibe: HV Couch</option>
      <option value="ar" id="compact-pose-ar" style="display:none;">Vibe: A&amp;R</option>
    </select>
    <button id="compact-avatar" class="compact-btn" type="button" title="Switch Avatar">HV</button>
    <button id="compact-del-avatar" class="compact-btn" type="button" title="Delete Custom Avatar" style="display:none; color:#f49b8f; border-color:rgba(239,89,68,0.45); background:rgba(239,89,68,0.14);">Del</button>
    <button id="compact-console" class="compact-btn" type="button" title="Activate Console">Mix</button>
    <select id="compact-fx" class="compact-select" aria-label="Scene options">
      <option value="">FX ▾</option>
      <option value="new-avatar">+ New Avatar</option>
      <option value="delete-avatar" id="compact-fx-del-avatar" style="display:none;">Delete Current Avatar</option>
      <option value="haze">Toggle Haze</option>
      <option value="drift">Toggle Drift</option>
    </select>
  </div>

  <div id="ar-quick-vote" class="ar-quick-vote" role="group" aria-label="A&amp;R quick curation">
    <span class="ar-quick-label">A&amp;R</span>
    <button id="btn-ar-quick-up" class="ar-quick-btn up" type="button" title="Editor's Pick &mdash; keeps playing">&#128077; Pick</button>
    <button id="btn-ar-quick-down" class="ar-quick-btn down" type="button" title="Filter out &mdash; skips to next">&#128078; Skip</button>
    <button id="btn-ar-quick-prev" class="ar-quick-btn icon" type="button" title="Previous track" aria-label="Previous track">&#9198;</button>
    <button id="btn-ar-quick-play" class="ar-quick-btn icon" type="button" title="Play" aria-label="Play">&#9654;</button>
    <button id="btn-ar-quick-next" class="ar-quick-btn icon next" type="button" title="Next track without rating" aria-label="Next track">&#9197;</button>
    <button id="btn-ar-quick-cinema" class="ar-quick-btn icon" type="button" title="Cinematic View" aria-label="Cinematic View" aria-pressed="false">&#127916;</button>
    <button id="btn-ar-quick-drive" class="ar-quick-btn icon" type="button" title="Drive Mode" aria-label="Drive Mode"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M3.2 10.5 9.8 11.6M20.8 10.5 14.2 11.6M12 14.2V21"/></svg></button>
    <button id="btn-ar-quick-skate" class="ar-quick-btn icon" type="button" title="Skate Mode" aria-label="Skate Mode"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h5v8l6 2.5a2 2 0 0 1 1 1.7V17H6V4Z"/><circle cx="8" cy="19.5" r="1.5"/><circle cx="16" cy="19.5" r="1.5"/></svg></button>
    <button id="btn-ar-quick-free-skate" class="ar-quick-btn" type="button" title="Toggle Free Skate [F]" aria-label="Toggle Free Skate" aria-pressed="false">Free Skate</button>
    <button id="btn-ar-quick-skate-dir" class="ar-quick-btn" type="button" title="Toggle Forward / Backward [B]" aria-label="Toggle Forward or Backward skating" aria-pressed="false">Fwd</button>
    <button id="btn-ar-quick-skate-ctrl" class="ar-quick-btn" type="button" title="Switch Pad / Auto Controls [M]" aria-label="Switch between D-pad and Auto Left/Right controls" aria-pressed="false">Pad</button>
    <button id="btn-ar-quick-skate-fpv" class="ar-quick-btn" type="button" title="Switch Third-Person / First-Person View [V]" aria-label="Toggle First-Person View in Free Skate" aria-pressed="false">3P</button>
    <button id="btn-ar-quick-step-speed" class="ar-quick-btn" type="button" title="Skate Step Speed: 1x" aria-label="Cycle skate step speed">1x</button>
    <button id="btn-ar-quick-lights" class="ar-quick-btn" type="button" title="Interior Lighting: Platinum [L]" aria-label="Cycle interior lighting scheme"><span class="ride-light-dot" aria-hidden="true"></span><span class="ride-light-label">Platinum</span></button>
  </div>
  <div id="skate-mimic-pill" role="status" aria-live="polite">In Sync · Crew Routine</div>
  <div id="free-skate-touch-zone" class="free-skate-touch-zone" aria-hidden="true"></div>
  <div id="free-skate-alt-controls" class="free-skate-alt-controls" role="group" aria-label="Free Skate Steering">
    <div class="alt-ctrl-group">
      <button id="btn-alt-left" class="alt-ctrl-btn" type="button" aria-label="Turn Left">&#8249;</button>
    </div>
    <div class="alt-ctrl-group">
      <button id="btn-alt-rev" class="alt-ctrl-btn rev" type="button" aria-label="Reverse direction" aria-pressed="false">Rev</button>
      <button id="btn-alt-right" class="alt-ctrl-btn" type="button" aria-label="Turn Right">&#8250;</button>
    </div>
  </div>

  <div id="mini-transport" class="mini-transport" role="group" aria-label="Playback controls">
    <div class="mini-transport-row">
      <button id="btn-mini-prev" class="ar-quick-btn icon" type="button" title="Previous track" aria-label="Previous track">&#9198;</button>
      <button id="btn-mini-play" class="ar-quick-btn icon" type="button" title="Play" aria-label="Play">&#9654;</button>
      <button id="btn-mini-next" class="ar-quick-btn icon" type="button" title="Next track" aria-label="Next track">&#9197;</button>
      <button id="btn-mini-cinema" class="ar-quick-btn icon" type="button" title="Cinematic View" aria-label="Cinematic View" aria-pressed="false">&#127916;</button>
      <button id="btn-mini-drive" class="ar-quick-btn icon" type="button" title="Drive Mode" aria-label="Drive Mode"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M3.2 10.5 9.8 11.6M20.8 10.5 14.2 11.6M12 14.2V21"/></svg></button>
      <button id="btn-mini-skate" class="ar-quick-btn icon" type="button" title="Skate Mode" aria-label="Skate Mode"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h5v8l6 2.5a2 2 0 0 1 1 1.7V17H6V4Z"/><circle cx="8" cy="19.5" r="1.5"/><circle cx="16" cy="19.5" r="1.5"/></svg></button>
      <button id="btn-mini-free-skate" class="ar-quick-btn" type="button" title="Toggle Free Skate [F]" aria-label="Toggle Free Skate" aria-pressed="false">Free Skate</button>
      <button id="btn-mini-skate-dir" class="ar-quick-btn" type="button" title="Toggle Forward / Backward [B]" aria-label="Toggle Forward or Backward skating" aria-pressed="false">Fwd</button>
      <button id="btn-mini-skate-ctrl" class="ar-quick-btn" type="button" title="Switch Pad / Auto Controls [M]" aria-label="Switch between D-pad and Auto Left/Right controls" aria-pressed="false">Pad</button>
      <button id="btn-mini-skate-fpv" class="ar-quick-btn" type="button" title="Switch Third-Person / First-Person View [V]" aria-label="Toggle First-Person View in Free Skate" aria-pressed="false">3P</button>
      <button id="btn-mini-step-speed" class="ar-quick-btn" type="button" title="Skate Step Speed: 1x" aria-label="Cycle skate step speed">1x</button>
      <button id="btn-mini-lights" class="ar-quick-btn" type="button" title="Interior Lighting: Platinum [L]" aria-label="Cycle interior lighting scheme"><span class="ride-light-dot" aria-hidden="true"></span><span class="ride-light-label">Platinum</span></button>
      <span id="mini-transport-title" class="mini-transport-title">&#8734; Beats</span>
    </div>
    <div id="mini-scrub" class="mini-scrub" role="slider" aria-label="Seek track position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="mini-scrub-track"><div id="mini-scrub-fill" class="mini-scrub-fill"></div></div>
    </div>
  </div>

  <div id="minimized-consoles-bar" class="minimized-consoles-bar" aria-label="Minimized consoles"></div>

  <aside id="console-panel" class="console-panel" aria-label="Studio 05 Console Music Engine">
    <div class="cp-head">
      <div class="cp-title-wrap">
        <span class="cp-led"></span>
        <span class="cp-title">CONSOLE · LIVE AUDIO</span>
      </div>
      <div class="cp-head-btns">
        <button id="btn-panel-min" class="cp-mini-btn" type="button" title="Minimize console panel">Minimize</button>
        <button id="btn-panel-off" class="cp-mini-btn off" type="button" title="Deactivate console">Power Off</button>
      </div>
    </div>

    <div class="cp-tabs">
      <button id="tab-youmix" class="cp-tab active" type="button" data-source="youmix">&#8734; Beats</button>
      <button id="tab-picks" class="cp-tab" type="button" data-source="picks">&#128293; Editor's Picks</button>
      <button id="tab-favorites" class="cp-tab" type="button" data-source="favorites">&#9733; Favorites (0)</button>
      <button id="tab-takes" class="cp-tab" type="button" data-source="takes">My Takes (0)</button>
    </div>

    <div class="cp-now">
      <div class="cp-np-top">
        <div class="cp-badges">
          <span id="np-source" class="cp-badge">&#8734; BEATS</span>
          <span id="np-bpm" class="cp-badge bpm">130 BPM</span>
        </div>
        <div id="np-bars" class="cp-bars">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>
      </div>
      <div id="np-title" class="cp-track-title">Ready (HIP HOP · 130 BPM)</div>
      <div id="np-artist" class="cp-track-artist">Instrumental Beats Engine</div>
      <div id="np-status" class="cp-status"></div>

      <div class="cp-prog-row">
        <div id="np-progress-wrap" class="cp-prog-bar" title="Seek track">
          <div id="np-progress-fill" class="cp-prog-fill"></div>
        </div>
        <div id="np-time" class="cp-time">0:00 / 0:00</div>
      </div>

      <div class="cp-transport">
        <div class="cp-tbtns">
          <button id="btn-prev" class="cp-tbtn" type="button" title="Previous Track">Prev</button>
          <button id="btn-play" class="cp-tbtn play" type="button">Play</button>
          <button id="btn-next" class="cp-tbtn" type="button" title="Next Track">Next</button>
          <button id="btn-fav" class="cp-tbtn" type="button" title="Favorite this instrumental" aria-pressed="false">&#9734;</button>
        </div>
        <label class="cp-vol">
          <span>Vol</span>
          <input id="vol-slider" type="range" min="0" max="100" value="78" />
        </label>
      </div>
    </div>

    <div class="cp-body">
      <div id="panel-youmix" style="display:flex; flex-direction:column; gap:10px;">
        <div>
          <div class="cp-section-label" style="margin-bottom:6px;">Target BPM (±5 Match)</div>
          <div class="cp-bpm-box">
            <button id="btn-bpm-dec" class="cp-tbtn" type="button">-10</button>
            <div class="cp-bpm-center">
              <div id="youmix-bpm-val" class="cp-bpm-main">130 BPM</div>
              <div id="youmix-bpm-range" class="cp-bpm-sub">125–135 BPM</div>
            </div>
            <button id="btn-bpm-inc" class="cp-tbtn" type="button">+10</button>
          </div>
        </div>

        <button id="btn-youmix-random" class="cp-random-btn" type="button">Load Random Beat</button>

        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <span class="cp-section-label">&#8734; Queue</span>
            <div style="display:flex; align-items:center; gap:6px;">
              <span id="youmix-session-count" class="cp-row-meta">0 / 0</span>
              <button id="btn-youmix-clear" class="cp-mini-btn off" type="button" title="Clear queue" disabled>Clear Queue</button>
            </div>
          </div>
          <div id="youmix-history" class="cp-list" style="max-height:140px;"></div>
        </div>
      </div>

      <div id="panel-picks" style="display:none; flex-direction:column; gap:8px;">
        <div class="cp-section-label">&#128293; Editor's Picks &middot; hand-selected beats</div>
        <div id="picks-list" class="cp-list" style="max-height:300px;"></div>
      </div>

      <div id="panel-favorites" style="display:none; flex-direction:column; gap:8px;">
        <div class="cp-section-label">Favorite Instrumentals</div>
        <div id="favorites-list" class="cp-list" style="max-height:300px;"></div>
      </div>

      <div id="panel-takes" style="display:none; flex-direction:column; gap:10px;">
        <div class="bp-box bp-track-bar">
          <div class="bp-track-text">
            <div class="cp-section-label">Latest Vocal Booth Settings</div>
            <div id="console-takes-settings" class="bp-track-sub">Studio Polish ON · Vocal 92% · Beat 78%</div>
          </div>
          <button id="btn-console-go-booth" class="cp-mini-btn" type="button" title="Go to Vocal Booth to record or tweak settings">Booth</button>
        </div>
        <div id="console-takes-list" class="cp-list" style="max-height:240px;"></div>
      </div>
    </div>
  </aside>

  <aside id="hvlab-panel" class="hvlab-panel" aria-label="HV Lab Track Player">
    <div class="cp-head">
      <div class="cp-title-wrap">
        <span class="cp-led"></span>
        <span class="cp-title">HV LAB · HV TRACKS</span>
      </div>
      <div class="cp-head-btns">
        <button id="btn-hvlab-min" class="cp-mini-btn" type="button">Minimize</button>
      </div>
    </div>
    <div class="cp-now">
      <div class="cp-np-top">
        <div class="cp-badges">
          <span class="cp-badge">HV CATALOG</span>
          <span id="hv-bpm" class="cp-badge bpm">92 BPM</span>
        </div>
      </div>
      <div id="hv-title" class="cp-track-title">Select an HV Track</div>
      <div id="hv-artist" class="cp-track-artist">HV Music · HV Lab</div>
      <div class="cp-prog-row">
        <div id="hv-progress-wrap" class="cp-prog-bar" title="Seek track">
          <div id="hv-progress-fill" class="cp-prog-fill"></div>
        </div>
        <div id="hv-time" class="cp-time">0:00 / 0:00</div>
      </div>
      <div class="cp-transport">
        <div class="cp-tbtns">
          <button id="btn-hv-prev" class="cp-tbtn" type="button">Prev</button>
          <button id="btn-hv-play" class="cp-tbtn play" type="button">Play</button>
          <button id="btn-hv-next" class="cp-tbtn" type="button">Next</button>
        </div>
        <label class="cp-vol">
          <span>Vol</span>
          <input id="hv-vol-slider" type="range" min="0" max="100" value="78" />
        </label>
      </div>
    </div>
    <div class="cp-body">
      <input id="catalog-filter" class="cp-input" type="search" placeholder="Filter 45 HV tracks..." style="margin-bottom:8px;" />
      <div id="catalog-list" class="cp-list"></div>
    </div>
  </aside>

  <aside id="ar-console-panel" class="ar-console-panel" aria-label="A&amp;R Room Curation Console">
    <div class="cp-head">
      <div class="cp-title-wrap">
        <span class="cp-led" style="background:#c89a60; box-shadow:0 0 8px #c89a60;"></span>
        <span class="cp-title">A&amp;R CONSOLE · CURATION</span>
      </div>
      <div class="cp-head-btns">
        <button id="btn-ar-min" class="cp-mini-btn" type="button">Minimize</button>
        <button id="btn-ar-lock" class="cp-mini-btn off" type="button">Lock AR</button>
      </div>
    </div>
    <div class="cp-body">
      <div class="cp-section-label">A&amp;R ROOM &middot; Curate &#8734; Beats</div>
      <div id="ar-now-title" class="cp-track-title" style="font-size:13px;">Ready</div>
      <div class="ar-actions">
        <button id="btn-ar-up" class="ar-thumb up" type="button" title="Editor's Pick &mdash; keeps playing">&#128077; Editor's Pick</button>
        <button id="btn-ar-down" class="ar-thumb down" type="button" title="Remove from catalog for all users &mdash; skips to next">&#128078; Filter out</button>
      </div>
      <div id="ar-stats" class="cp-row-meta"></div>
      <div class="cp-section-label">&#128293; Editor's Picks</div>
      <div id="ar-picks" class="cp-list" style="max-height:140px;"></div>
      <div class="cp-section-label">Global Sync (GitHub)</div>
      <div class="ar-actions">
        <input id="ar-sync-token" class="cp-input" type="password" autocomplete="off" placeholder="AR sync token" style="flex:1; min-width:0;" />
        <button id="btn-ar-sync" class="cp-mini-btn" type="button">Sync now</button>
      </div>
      <div id="ar-sync-status" class="cp-row-meta"></div>
      <div class="ar-actions">
        <button id="btn-ar-export" class="cp-mini-btn" type="button">Copy curation JSON</button>
      </div>
    </div>
  </aside>

  <aside id="booth-panel" class="booth-panel" aria-label="Studio 05 Vocal Booth Mic Recorder">
    <div class="cp-head">
      <div class="cp-title-wrap">
        <span id="booth-led" class="bp-led"></span>
        <span class="cp-title">VOCAL BOOTH</span>
        <span id="booth-status-pill" class="cp-badge">READY</span>
      </div>
      <div class="cp-head-btns">
        <button id="btn-booth-settings" class="cp-mini-btn" type="button" title="Audio &amp; recording settings">Settings</button>
        <button id="btn-booth-min" class="cp-mini-btn" type="button" title="Minimize booth panel">Minimize</button>
      </div>
    </div>

    <div class="bp-body">
      <div class="bp-box bp-track-bar">
        <div class="bp-track-text">
          <div id="booth-track-title" class="bp-track-main">Acapella Mode</div>
          <div id="booth-track-sub" class="bp-track-sub">Tap Start Beat or record voice only</div>
        </div>
        <button id="btn-booth-start-beat" class="cp-mini-btn" type="button" title="Activate console &amp; load You-Mix beat">Start Beat</button>
      </div>

      <div class="bp-box" style="display:flex; flex-direction:column; gap:8px;">
        <div>
          <div class="bp-meter-row">
            <span class="cp-section-label">Mic</span>
            <div class="bp-meter-track">
              <div id="booth-meter-fill" class="bp-meter-fill"></div>
            </div>
            <span id="booth-clip-led" class="bp-clip">CLIP</span>
          </div>
          <canvas id="booth-wave-canvas" class="bp-wave" width="310" height="30"></canvas>
        </div>

        <div class="bp-transport">
          <button id="btn-booth-rec" class="bp-rec-btn" type="button">● Record</button>
          <button id="btn-booth-arm" class="cp-tbtn" type="button" title="Check mic input or disarm">Mic</button>
          <div id="booth-rec-time" class="bp-rec-time">0:00.0</div>
        </div>

        <button id="btn-booth-summary" class="bp-summary-bar" type="button" title="Show or hide recording settings">
          Headphones · 1-Bar Count-In · From Start ▾
        </button>

        <div id="booth-status-note" class="bp-status-note"></div>
        <div id="booth-error" class="bp-error"></div>
      </div>

      <div id="booth-settings-drawer" class="bp-drawer">
        <div>
          <div class="cp-section-label" style="margin-bottom:5px;">Audio Setup</div>
          <div class="cp-chip-grid">
            <button id="btn-mic-headphones" class="cp-chip active" type="button">Headphones · Best</button>
            <button id="btn-mic-speaker" class="cp-chip" type="button">Phone Speakers</button>
            <button id="btn-mic-monitor" class="cp-chip" type="button" title="Direct mic monitoring (use wired headphones only)">Monitor: Off</button>
          </div>
        </div>

        <div>
          <div class="cp-section-label" style="margin-bottom:5px;">Count-In &amp; Beat Start</div>
          <div style="display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap;">
            <div class="cp-chip-grid">
              <button id="btn-countin-1" class="cp-chip active" type="button">1-Bar</button>
              <button id="btn-countin-0" class="cp-chip" type="button">Off</button>
            </div>
            <div class="cp-chip-grid">
              <button id="btn-start-begin" class="cp-chip active" type="button">From Start</button>
              <button id="btn-start-punch" class="cp-chip" type="button">Punch-In</button>
            </div>
          </div>
        </div>

        <div id="booth-mobile-tip" class="bp-tip">
          Tip: Wired headphones prevent bleed and Bluetooth delay. Stopping one-tap Record restores Bluetooth stereo automatically.
        </div>
      </div>

      <div id="booth-quick-mix" class="bp-quick-bar" style="display:none;">
        <button id="btn-booth-fx" class="cp-chip active" type="button">Studio Polish</button>
        <button id="btn-booth-snap" class="cp-chip" type="button">Snap to Beat</button>
        <button id="btn-booth-mix-toggle" class="cp-mini-btn" type="button" style="margin-left:auto;">Mix &amp; Sync ▾</button>
      </div>

      <div id="booth-sync-box" class="bp-drawer">
        <div id="booth-sync-info" class="cp-row-meta">Anchored @ 0:00.00</div>
        <div class="bp-nudge-row">
          <button class="cp-mini-btn" type="button" data-nudge="-25">-25ms</button>
          <button class="cp-mini-btn" type="button" data-nudge="-5">-5ms</button>
          <button id="btn-nudge-reset" class="cp-mini-btn" type="button">0</button>
          <button class="cp-mini-btn" type="button" data-nudge="5">+5ms</button>
          <button class="cp-mini-btn" type="button" data-nudge="25">+25ms</button>
        </div>
        <div class="bp-slider-row">
          <span>Sync</span>
          <input id="booth-nudge-slider" type="range" min="-300" max="300" step="5" value="0" />
          <span id="booth-nudge-val" class="cp-row-meta" style="min-width:44px; text-align:right;">0 ms</span>
        </div>
        <div class="bp-slider-row">
          <span>Vocal</span>
          <input id="booth-vocal-vol" type="range" min="0" max="140" value="92" />
          <span>Beat</span>
          <input id="booth-beat-vol" type="range" min="0" max="100" value="78" />
        </div>
      </div>

      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
          <span class="cp-section-label">Takes</span>
          <span id="booth-takes-count" class="cp-row-meta">0 takes</span>
        </div>
        <div id="booth-takes" class="cp-list" style="max-height:150px;"></div>
      </div>
    </div>
  </aside>

  <div id="yt-beats-host"></div>

  <div id="world-tags" class="world-tags-layer" aria-label="Interactive studio actions"></div>

  <div id="vjoy" class="vjoy" role="application" aria-label="Character movement joystick">
    <div class="vjoy-ring"></div>
    <div class="vjoy-glow"></div>
    <span class="vjoy-tick n"></span>
    <span class="vjoy-tick s"></span>
    <span class="vjoy-tick w"></span>
    <span class="vjoy-tick e"></span>
    <div id="vjoy-knob" class="vjoy-knob"></div>
    <span class="vjoy-hint">Move</span>
  </div>
  ` : ''}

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
      <div class="dock-sep"></div>
      <div class="dock-group" role="group" aria-label="Graphics quality">
        <span class="dock-label">GFX</span>
        <button class="pill-btn" type="button" data-quality="auto" title="Auto mode: detect device performance and adapt quality">Auto</button>
        <button class="pill-btn" type="button" data-quality="performance" title="Performance mode: 1x DPR max, shadows &amp; bloom off">Perf</button>
        <button class="pill-btn" type="button" data-quality="balanced" title="Balanced mode: adaptive DPR, shadows &amp; bloom on">Bal</button>
        <button class="pill-btn" type="button" data-quality="high" title="High mode: max crispness with adaptive DPR">High</button>
      </div>
    </nav>
  </div>

  <script>${bundledJs}</script>

<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
</script>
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
    define: {
      'import.meta.url': 'location.href',
    },
    minify: true,
    legalComments: 'none',
    write: false,
  });

  const bundledJs = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = renderStudioHtml(studio, bundledJs);
  const outPath = path.join(outDir, studio.fileName);
  fs.writeFileSync(outPath, html, 'utf8');
  const aliasPath = path.join(outDir, 'music_studio.html');
  fs.writeFileSync(aliasPath, html, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${outPath} & ${aliasPath} (${sizeKb} KB)`);
}

// Remove legacy Studio 04 build artifact if present
const legacyPodcastPath = path.join(outDir, 'podcast_studio.html');
if (fs.existsSync(legacyPodcastPath)) {
  fs.unlinkSync(legacyPodcastPath);
}

// Copy PWA assets (manifest, service worker, icons) into dist
const publicDir = path.resolve('public');
if (fs.existsSync(publicDir)) {
  for (const f of fs.readdirSync(publicDir)) {
    fs.cpSync(path.join(publicDir, f), path.join(outDir, f), { recursive: true });
  }
}
