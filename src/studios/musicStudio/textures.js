import * as THREE from 'three';

export {
  createConcreteTextures,
  createMicrocementTextures,
  createWalnutTextures,
  createLeatherTextures,
  createRugTextures,
  createFoamTextures,
  createBrushedMetalTextures,
  createBuildingWindowTexture,
} from '../../scene/textures.js';

function createRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = false, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTravertineTextures(repeatX = 1, repeatY = 1) {
  const size = 512;
  const rng = createRng(9104);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#332f2b';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#9a9a9a';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  // Dark honed silver-travertine horizontal mineral veins
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.045) * 8 + Math.cos(y * 0.017) * 10;
    const shade = Math.round(46 + wave + (rng() - 0.5) * 8);
    mapCtx.fillStyle = `rgb(${shade + 4}, ${shade}, ${shade - 4})`;
    mapCtx.fillRect(0, y, size, 2);

    const rShade = Math.round(145 + (rng() - 0.5) * 35);
    roughCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    roughCtx.fillRect(0, y, size, 2);
  }

  // Travertine pores & crystalline streaks
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 10 + rng() * 52;
    const h = 1 + rng() * 2.5;
    const isLight = rng() > 0.65;
    mapCtx.fillStyle = isLight ? 'rgba(116,108,98,0.16)' : 'rgba(20,18,16,0.32)';
    mapCtx.fillRect(x, y, w, h);
    bumpCtx.fillStyle = isLight ? 'rgba(155,155,155,0.28)' : 'rgba(48,48,48,0.45)';
    bumpCtx.fillRect(x, y, w, h);
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createOakFloorTextures(repeatX = 2, repeatY = 2) {
  const size = 512;
  const rng = createRng(5531);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#473322';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#929292';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  const planks = 8;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const tone = (rng() - 0.5) * 16;
    const r = Math.round(78 + tone);
    const g = Math.round(55 + tone * 0.75);
    const b = Math.round(37 + tone * 0.55);
    mapCtx.fillStyle = `rgb(${r},${g},${b})`;
    mapCtx.fillRect(0, y0, size, plankH);

    // Fine horizontal wood fibers
    for (let s = 0; s < 26; s++) {
      const sy = y0 + rng() * plankH;
      mapCtx.fillStyle = rng() > 0.5 ? 'rgba(30,18,10,0.22)' : 'rgba(128,96,68,0.12)';
      mapCtx.fillRect(0, sy, size, 1 + rng() * 1.5);
    }

    // Plank seam
    mapCtx.fillStyle = 'rgba(14,10,7,0.75)';
    mapCtx.fillRect(0, y0, size, 2);
    bumpCtx.fillStyle = 'rgba(28,28,28,0.85)';
    bumpCtx.fillRect(0, y0, size, 2);

    // Staggered vertical butt joint
    const vx = Math.round(((p * 173 + 91) % size));
    mapCtx.fillRect(vx, y0, 2, plankH);
    bumpCtx.fillRect(vx, y0, 2, plankH);

    const rv = Math.round(132 + (rng() - 0.5) * 28);
    roughCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    roughCtx.fillRect(0, y0, size, plankH);
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createMusicPlaqueTexture() {
  const [c, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = '#141312';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(206, 158, 98, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#d4a36a';
  ctx.font = '600 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S T U D I O   0 5', 256, 52);

  ctx.fillStyle = '#8b96a3';
  ctx.font = '500 13px monospace';
  ctx.fillText('MASTERING · LIVE ROOM · ANALOG & DIGITAL', 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createRecordingSignTexture(active = true) {
  const [c, ctx] = makeCanvas(512, 144);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = active ? 'rgba(239, 89, 68, 0.72)' : 'rgba(72, 78, 88, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 124);

  // Subtle status dot
  ctx.beginPath();
  ctx.arc(64, 72, 14, 0, Math.PI * 2);
  ctx.fillStyle = active ? '#ff4a36' : '#2d3138';
  ctx.fill();

  ctx.fillStyle = active ? '#ff5d47' : '#32363e';
  ctx.font = '700 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RECORDING', 278, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Live animated displays for Studio 05:
 *  - dawTexture: ultrawide DAW timeline, multi-track waveforms, piano roll & playhead
 *  - meterBridgeTexture: 32-ch console meter bridge + FFT spectrum + phase scope
 *  - sideScreenTexture: mastering analyzer / parametric EQ / LUFS readout
 *  - padMatrixTexture: 8x4 illuminated beat-pad grid controller
 */
export function createMusicStudioScreens() {
  // 1. Main Ultrawide DAW Display (1024 x 384)
  const [dawC, dawCtx] = makeCanvas(1024, 384);
  const dawTex = new THREE.CanvasTexture(dawC);
  dawTex.colorSpace = THREE.SRGBColorSpace;
  dawTex.anisotropy = 4;

  // 2. Console Digital Meter Bridge (1024 x 160)
  const [mbC, mbCtx] = makeCanvas(1024, 160);
  const mbTex = new THREE.CanvasTexture(mbC);
  mbTex.colorSpace = THREE.SRGBColorSpace;
  mbTex.anisotropy = 4;

  // 3. Side Mastering / Synth Analyzer Screen (512 x 320)
  const [sideC, sideCtx] = makeCanvas(512, 320);
  const sideTex = new THREE.CanvasTexture(sideC);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = 4;

  // 4. Pad Controller Grid (256 x 128)
  const [padC, padCtx] = makeCanvas(256, 128);
  const padTex = new THREE.CanvasTexture(padC);
  padTex.colorSpace = THREE.SRGBColorSpace;
  padTex.anisotropy = 4;

  const trackDefs = [
    { name: '01 DRUMS BUS', color: '#38d9f5', seed: 1.1 },
    { name: '02 808 SUB', color: '#f5a642', seed: 2.3 },
    { name: '03 LEAD VOX', color: '#ff5e4d', seed: 3.7 },
    { name: '04 VOX DUB', color: '#ff8a65', seed: 4.5 },
    { name: '05 RHODES', color: '#52e3b6', seed: 5.9 },
    { name: '06 ANALOG SYN', color: '#8f7aff', seed: 7.2 },
    { name: '07 GTR AMBIENT', color: '#d4a36a', seed: 8.4 },
    { name: '08 MASTER STEM', color: '#38d9f5', seed: 9.8 },
  ];

  let lastUpdate = -1;

  function drawDAW(time, isRecording, accentHex) {
    const w = dawC.width;
    const h = dawC.height;
    dawCtx.fillStyle = '#070a0f';
    dawCtx.fillRect(0, 0, w, h);

    // Top transport bar
    dawCtx.fillStyle = '#0e131b';
    dawCtx.fillRect(0, 0, w, 34);
    dawCtx.fillStyle = 'rgba(255,255,255,0.08)';
    dawCtx.fillRect(0, 33, w, 1);

    // Transport status & timecode
    const sec = Math.floor(time) % 60;
    const min = Math.floor(time / 60) % 60;
    const bars = (Math.floor(time * 2) % 64) + 1;
    const beats = (Math.floor(time * 4) % 4) + 1;
    dawCtx.font = '600 13px monospace';
    dawCtx.fillStyle = isRecording ? '#ff5c48' : '#7a8494';
    dawCtx.fillText(isRecording ? '● REC  96kHz / 32-BIT' : '■ STANDBY  96kHz', 18, 22);

    dawCtx.fillStyle = '#e7edf5';
    dawCtx.font = '700 15px monospace';
    dawCtx.fillText(
      `BAR ${String(bars).padStart(3, '0')}.${beats}  |  00:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`,
      310,
      22
    );

    dawCtx.fillStyle = accentHex;
    dawCtx.font = '600 13px monospace';
    dawCtx.fillText('118.0 BPM   4/4   STUDIO 05 MASTER', 730, 22);

    // Left track header sidebar
    const headerW = 148;
    const rowH = (h - 40) / trackDefs.length;

    // Grid lines
    dawCtx.strokeStyle = 'rgba(130, 160, 195, 0.09)';
    dawCtx.lineWidth = 1;
    for (let gx = headerW; gx < w; gx += 48) {
      dawCtx.beginPath();
      dawCtx.moveTo(gx, 36);
      dawCtx.lineTo(gx, h);
      dawCtx.stroke();
    }

    trackDefs.forEach((tr, idx) => {
      const y0 = 38 + idx * rowH;
      // Track sidebar
      dawCtx.fillStyle = idx % 2 === 0 ? '#0c1118' : '#0a0e14';
      dawCtx.fillRect(0, y0, headerW, rowH - 2);
      dawCtx.fillStyle = tr.color;
      dawCtx.fillRect(0, y0, 4, rowH - 2);

      dawCtx.fillStyle = '#b9c3d1';
      dawCtx.font = '600 11px monospace';
      dawCtx.fillText(tr.name, 12, y0 + rowH * 0.56);

      // Tiny track activity meter
      const lvl = isRecording
        ? 0.35 + 0.55 * Math.abs(Math.sin(time * (2.6 + idx * 0.43) + tr.seed))
        : 0.12;
      dawCtx.fillStyle = '#18202c';
      dawCtx.fillRect(headerW - 14, y0 + 6, 6, rowH - 14);
      dawCtx.fillStyle = tr.color;
      const barH = (rowH - 14) * lvl;
      dawCtx.fillRect(headerW - 14, y0 + rowH - 8 - barH, 6, barH);

      // Clip background
      dawCtx.fillStyle = 'rgba(20, 28, 40, 0.55)';
      dawCtx.fillRect(headerW + 4, y0 + 3, w - headerW - 10, rowH - 8);

      // Glowing multi-track waveform
      dawCtx.strokeStyle = tr.color;
      dawCtx.lineWidth = 1.6;
      dawCtx.beginPath();
      const midY = y0 + rowH * 0.5;
      const ampMax = rowH * 0.34;
      const scroll = isRecording ? time * 3.8 : 0;
      for (let x = headerW + 8; x < w - 10; x += 5) {
        const p = (x - headerW) * 0.032 + scroll + tr.seed * 4.0;
        const env = 0.45 + 0.55 * Math.sin(p * 0.23 + idx);
        const wave = Math.sin(p * 1.9) * Math.cos(p * 0.67) * env * ampMax;
        if (x === headerW + 8) dawCtx.moveTo(x, midY + wave);
        else dawCtx.lineTo(x, midY + wave);
      }
      dawCtx.stroke();
    });

    // Glowing scrolling playhead
    const playheadX = headerW + 12 + ((time * (isRecording ? 76 : 0)) % (w - headerW - 24));
    dawCtx.strokeStyle = isRecording ? '#ff5c48' : accentHex;
    dawCtx.lineWidth = 2;
    dawCtx.beginPath();
    dawCtx.moveTo(playheadX, 34);
    dawCtx.lineTo(playheadX, h);
    dawCtx.stroke();
  }

  function drawMeterBridge(time, isRecording, accentHex) {
    const w = mbC.width;
    const h = mbC.height;
    mbCtx.fillStyle = '#05070b';
    mbCtx.fillRect(0, 0, w, h);

    // Subtle top cyan/amber digital hairline
    mbCtx.fillStyle = accentHex;
    mbCtx.globalAlpha = 0.65;
    mbCtx.fillRect(0, 0, w, 2);
    mbCtx.globalAlpha = 1;

    // 24 Channel LED Bar-Graph Meters on Left (0..640)
    const chCount = 24;
    const chW = 18;
    const gap = 8;
    const startX = 16;
    const segs = 12;
    for (let ch = 0; ch < chCount; ch++) {
      const x = startX + ch * (chW + gap);
      const raw = isRecording
        ? 0.25 +
          0.68 *
            Math.abs(
              Math.sin(time * (3.1 + (ch % 5) * 0.7) + ch * 0.65) *
                Math.cos(time * 1.45 + ch * 0.3)
            )
        : 0.08 + 0.05 * Math.sin(time * 1.2 + ch);
      const litSegs = Math.floor(raw * segs);

      for (let s = 0; s < segs; s++) {
        const y = h - 22 - s * 10;
        if (s < litSegs) {
          if (s >= 10) mbCtx.fillStyle = '#ff4b3a';
          else if (s >= 7) mbCtx.fillStyle = '#f5a642';
          else mbCtx.fillStyle = accentHex;
        } else {
          mbCtx.fillStyle = '#131922';
        }
        mbCtx.fillRect(x, y, chW - 4, 7);
      }

      mbCtx.fillStyle = '#536073';
      mbCtx.font = '600 9px monospace';
      mbCtx.fillText(String(ch + 1).padStart(2, '0'), x, h - 6);
    }

    // Center-Right Real-Time FFT Spectrum Curve (660..885)
    mbCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    mbCtx.strokeRect(656, 14, 224, h - 28);

    mbCtx.beginPath();
    const specBaseY = h - 22;
    mbCtx.moveTo(662, specBaseY);
    for (let i = 0; i <= 32; i++) {
      const fx = 662 + (i / 32) * 212;
      const fNorm = i / 32;
      const energy = isRecording
        ? Math.max(
            0.08,
            (1 - fNorm * 0.55) *
              (0.45 + 0.52 * Math.sin(time * 4.2 + i * 0.55) * Math.cos(time * 2.1 - i * 0.22))
          )
        : 0.08;
      const fy = specBaseY - energy * (h - 54);
      mbCtx.lineTo(fx, fy);
    }
    mbCtx.lineTo(874, specBaseY);
    mbCtx.closePath();
    const grad = mbCtx.createLinearGradient(0, 20, 0, specBaseY);
    grad.addColorStop(0, 'rgba(56, 217, 245, 0.55)');
    grad.addColorStop(1, 'rgba(56, 217, 245, 0.02)');
    mbCtx.fillStyle = grad;
    mbCtx.fill();

    mbCtx.strokeStyle = accentHex;
    mbCtx.lineWidth = 2;
    mbCtx.stroke();

    // Far-Right LUFS & Master Readout (892..1010)
    mbCtx.fillStyle = '#0d131c';
    mbCtx.fillRect(892, 14, 118, h - 28);
    mbCtx.fillStyle = '#7c8b9e';
    mbCtx.font = '600 10px monospace';
    mbCtx.fillText('INTEGRATED', 904, 34);
    mbCtx.fillStyle = '#eef4fa';
    mbCtx.font = '700 24px monospace';
    const lufs = isRecording ? (-9.2 + Math.sin(time * 1.4) * 0.4).toFixed(1) : '-∞ ';
    mbCtx.fillText(`${lufs}`, 904, 68);
    mbCtx.fillStyle = accentHex;
    mbCtx.font = '600 11px monospace';
    mbCtx.fillText('LUFS  -0.3 TP', 904, 92);
    mbCtx.fillStyle = isRecording ? '#ff5c48' : '#4a5566';
    mbCtx.fillText(isRecording ? '● LOCKED 96K' : '○ IDLE', 904, 124);
  }

  function drawSideScreen(time, isRecording, accentHex) {
    const w = sideC.width;
    const h = sideC.height;
    sideCtx.fillStyle = '#06090e';
    sideCtx.fillRect(0, 0, w, h);

    // Parametric EQ Grid
    sideCtx.strokeStyle = 'rgba(130, 165, 200, 0.11)';
    sideCtx.lineWidth = 1;
    for (let x = 24; x < w; x += 48) {
      sideCtx.beginPath();
      sideCtx.moveTo(x, 28);
      sideCtx.lineTo(x, h - 32);
      sideCtx.stroke();
    }
    for (let y = 32; y < h - 28; y += 44) {
      sideCtx.beginPath();
      sideCtx.moveTo(20, y);
      sideCtx.lineTo(w - 20, y);
      sideCtx.stroke();
    }

    // Header
    sideCtx.fillStyle = accentHex;
    sideCtx.font = '600 12px monospace';
    sideCtx.fillText('MASTERING EQ · DYNAMIC SPECTRAL ENGINE', 20, 20);

    // Glowing EQ Transfer Curve
    sideCtx.beginPath();
    for (let x = 20; x <= w - 20; x += 4) {
      const t = (x - 20) / (w - 40);
      const lowShelf = Math.exp(-Math.pow((t - 0.16) / 0.12, 2)) * 34;
      const midDip = -Math.exp(-Math.pow((t - 0.44) / 0.11, 2)) * 26;
      const airLift = Math.exp(-Math.pow((t - 0.82) / 0.16, 2)) * 42;
      const mod = isRecording ? Math.sin(time * 2.4 + t * 5.0) * 6 : 0;
      const y = h * 0.54 - (lowShelf + midDip + airLift + mod);
      if (x === 20) sideCtx.moveTo(x, y);
      else sideCtx.lineTo(x, y);
    }
    sideCtx.strokeStyle = '#f5a642';
    sideCtx.lineWidth = 2.6;
    sideCtx.stroke();

    // Secondary Cyan Real-Time Harmonic Line
    sideCtx.beginPath();
    for (let x = 20; x <= w - 20; x += 6) {
      const t = (x - 20) / (w - 40);
      const wave = isRecording
        ? Math.sin(time * 5.0 + t * 18) * 18 * Math.sin(t * Math.PI)
        : 2;
      const y = h * 0.62 - wave - Math.sin(t * 7 + time * 1.6) * (isRecording ? 14 : 2);
      if (x === 20) sideCtx.moveTo(x, y);
      else sideCtx.lineTo(x, y);
    }
    sideCtx.strokeStyle = accentHex;
    sideCtx.lineWidth = 1.8;
    sideCtx.stroke();

    // Control node dots
    const nodes = [
      { x: 20 + (w - 40) * 0.16, y: h * 0.54 - 34, c: '#f5a642' },
      { x: 20 + (w - 40) * 0.44, y: h * 0.54 + 26, c: '#38d9f5' },
      { x: 20 + (w - 40) * 0.82, y: h * 0.54 - 42, c: '#ff6e54' },
    ];
    nodes.forEach((n) => {
      sideCtx.beginPath();
      sideCtx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      sideCtx.fillStyle = n.c;
      sideCtx.fill();
    });
  }

  function drawPadMatrix(time, isRecording, accentHex) {
    const w = padC.width;
    const h = padC.height;
    padCtx.fillStyle = '#090b0f';
    padCtx.fillRect(0, 0, w, h);

    const cols = 8;
    const rows = 4;
    const padW = (w - 28) / cols;
    const padH = (h - 20) / rows;
    const palette = [accentHex, '#f5a642', '#ff5e4d', '#6e7aff'];

    const activeStep = Math.floor(time * 5.2) % cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 14 + c * padW + 3;
        const y = 10 + r * padH + 3;
        const hit = isRecording && (c === activeStep || (c + r * 3) % 5 === Math.floor(time * 2) % 5);
        padCtx.fillStyle = hit ? palette[r % palette.length] : '#1c212b';
        padCtx.fillRect(x, y, padW - 6, padH - 6);
        padCtx.strokeStyle = hit ? '#ffffff' : 'rgba(255,255,255,0.08)';
        padCtx.lineWidth = 1;
        padCtx.strokeRect(x, y, padW - 6, padH - 6);
      }
    }
  }

  return {
    dawTex,
    mbTex,
    sideTex,
    padTex,
    update(time, isRecording = true, accentHex = '#38d9f5') {
      if (lastUpdate >= 0 && time - lastUpdate < 0.065) return;
      lastUpdate = time;
      drawDAW(time, isRecording, accentHex);
      drawMeterBridge(time, isRecording, accentHex);
      drawSideScreen(time, isRecording, accentHex);
      drawPadMatrix(time, isRecording, accentHex);
      dawTex.needsUpdate = true;
      mbTex.needsUpdate = true;
      sideTex.needsUpdate = true;
      padTex.needsUpdate = true;
    },
  };
}
