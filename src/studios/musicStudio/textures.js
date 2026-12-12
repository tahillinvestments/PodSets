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
 *  - dawTex: ultrawide DAW timeline, active track header, waveforms & playhead
 *  - mbTex: 24-ch console meter bridge + FFT spectrum + LUFS readout
 *  - sideTex: mastering analyzer / parametric EQ / real-time FFT underlay
 *  - padTex: 8x4 illuminated beat-pad grid controller synced to beat & bands
 *  - vuTex: warm backlit analog outboard VU meter with bouncing needle & peak LED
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

  // 5. Outboard Rack Analog VU Meter (256 x 128)
  const [vuC, vuCtx] = makeCanvas(256, 128);
  const vuTex = new THREE.CanvasTexture(vuC);
  vuTex.colorSpace = THREE.SRGBColorSpace;
  vuTex.anisotropy = 4;

  const trackDefs = [
    { name: '01 DRUMS BUS', color: '#38d9f5', band: 1 },
    { name: '02 808 SUB', color: '#f5a642', band: 0 },
    { name: '03 LEAD VOX', color: '#ff5e4d', band: 12 },
    { name: '04 VOX DUB', color: '#ff8a65', band: 14 },
    { name: '05 RHODES', color: '#52e3b6', band: 8 },
    { name: '06 ANALOG SYN', color: '#8f7aff', band: 16 },
    { name: '07 GTR AMBIENT', color: '#d4a36a', band: 10 },
    { name: '08 MASTER STEM', color: '#38d9f5', band: 5 },
  ];

  const peakCaps = new Float32Array(24);
  let lastUpdate = -1;

  function formatClock(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function truncate(str, maxLen) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
  }

  function drawDAW(time, isRecording, accentHex, telemetry) {
    const w = dawC.width;
    const h = dawC.height;
    dawCtx.fillStyle = '#070a0f';
    dawCtx.fillRect(0, 0, w, h);

    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const bpm = telemetry?.bpm || 118;
    const curT = activated ? (telemetry.currentTime || 0) : time;
    const durT = telemetry?.duration || 180;

    // Top transport bar
    dawCtx.fillStyle = activated ? '#0e141e' : '#0b0e14';
    dawCtx.fillRect(0, 0, w, 36);
    dawCtx.fillStyle = 'rgba(255,255,255,0.08)';
    dawCtx.fillRect(0, 35, w, 1);

    if (activated) {
      const srcTag = telemetry.source === 'youmix' ? 'YOU-MIX BEATS' : 'HV CATALOG';
      dawCtx.fillStyle = playing ? '#38d9f5' : '#f5a642';
      dawCtx.font = '700 12px monospace';
      dawCtx.fillText(playing ? `▶ ${srcTag}` : `❚❚ ${srcTag}`, 16, 23);

      const label = truncate(`${telemetry.title || ''} — ${telemetry.artist || ''}`, 36);
      dawCtx.fillStyle = '#eef4fa';
      dawCtx.font = '600 13px monospace';
      dawCtx.fillText(label, 165, 23);

      const beats = Math.floor((curT * bpm) / 60);
      const bar = Math.floor(beats / 4) + 1;
      const beat = (beats % 4) + 1;
      dawCtx.fillStyle = '#c5d1df';
      dawCtx.font = '700 13px monospace';
      dawCtx.fillText(
        `BAR ${String(bar).padStart(3, '0')}.${beat}  ${formatClock(curT)}/${formatClock(durT)}`,
        595,
        23
      );

      dawCtx.fillStyle = isRecording ? '#ff5c48' : accentHex;
      dawCtx.font = '700 13px monospace';
      dawCtx.fillText(`${bpm.toFixed(0)} BPM  ${isRecording ? '● REC' : 'ACTIVE'}`, 865, 23);
    } else {
      dawCtx.font = '600 13px monospace';
      dawCtx.fillStyle = isRecording ? '#ff5c48' : '#7a8494';
      dawCtx.fillText(isRecording ? '● REC READY · STANDBY' : '■ CONSOLE STANDBY', 18, 23);

      dawCtx.fillStyle = '#9aa6b8';
      dawCtx.font = '600 13px monospace';
      dawCtx.fillText('SIT AT CONSOLE & ACTIVATE FOR LIVE MUSIC', 310, 23);

      dawCtx.fillStyle = accentHex;
      dawCtx.font = '600 12px monospace';
      dawCtx.fillText('96kHz / 32-BIT  STUDIO 05', 800, 23);
    }

    const headerW = 148;
    const rowH = (h - 42) / trackDefs.length;

    // Grid lines
    dawCtx.strokeStyle = 'rgba(130, 160, 195, 0.09)';
    dawCtx.lineWidth = 1;
    for (let gx = headerW; gx < w; gx += 48) {
      dawCtx.beginPath();
      dawCtx.moveTo(gx, 38);
      dawCtx.lineTo(gx, h);
      dawCtx.stroke();
    }

    const bands = telemetry?.bands24;
    const wave64 = telemetry?.waveform64;

    trackDefs.forEach((tr, idx) => {
      const y0 = 40 + idx * rowH;
      dawCtx.fillStyle = idx % 2 === 0 ? '#0c1118' : '#0a0e14';
      dawCtx.fillRect(0, y0, headerW, rowH - 2);
      dawCtx.fillStyle = tr.color;
      dawCtx.fillRect(0, y0, 4, rowH - 2);

      dawCtx.fillStyle = '#b9c3d1';
      dawCtx.font = '600 11px monospace';
      dawCtx.fillText(tr.name, 12, y0 + rowH * 0.56);

      const bandEnergy = bands ? bands[(tr.band + idx) % 24] : 0;
      const lvl = activated && playing
        ? Math.min(1, 0.14 + bandEnergy * 0.88)
        : (activated ? 0.1 : 0.06);

      dawCtx.fillStyle = '#18202c';
      dawCtx.fillRect(headerW - 14, y0 + 6, 6, rowH - 14);
      dawCtx.fillStyle = tr.color;
      const barH = (rowH - 14) * lvl;
      dawCtx.fillRect(headerW - 14, y0 + rowH - 8 - barH, 6, barH);

      dawCtx.fillStyle = 'rgba(20, 28, 40, 0.55)';
      dawCtx.fillRect(headerW + 4, y0 + 3, w - headerW - 10, rowH - 8);

      dawCtx.strokeStyle = tr.color;
      dawCtx.globalAlpha = activated ? 0.95 : 0.42;
      dawCtx.lineWidth = 1.6;
      dawCtx.beginPath();
      const midY = y0 + rowH * 0.5;
      const ampMax = rowH * 0.36;
      const scroll = playing ? time * 3.8 : 0;

      for (let x = headerW + 8, step = 0; x < w - 10; x += 5, step++) {
        let wave;
        if (activated && playing && wave64) {
          const sample = wave64[(step + idx * 7) % 64];
          const env = 0.35 + bandEnergy * 0.9;
          wave = sample * env * ampMax;
        } else {
          const p = (x - headerW) * 0.032 + scroll + idx * 4.0;
          const env = activated ? 0.3 : 0.12;
          wave = Math.sin(p * 1.9) * Math.cos(p * 0.67) * env * ampMax;
        }
        if (x === headerW + 8) dawCtx.moveTo(x, midY + wave);
        else dawCtx.lineTo(x, midY + wave);
      }
      dawCtx.stroke();
      dawCtx.globalAlpha = 1;
    });

    // Playhead tied to real playback progress when activated
    const frac = activated && durT > 0 ? (curT % durT) / durT : 0.08;
    const playheadX = headerW + 12 + frac * (w - headerW - 24);
    dawCtx.strokeStyle = isRecording ? '#ff5c48' : accentHex;
    dawCtx.lineWidth = 2;
    dawCtx.beginPath();
    dawCtx.moveTo(playheadX, 36);
    dawCtx.lineTo(playheadX, h);
    dawCtx.stroke();
  }

  function drawMeterBridge(time, isRecording, accentHex, telemetry) {
    const w = mbC.width;
    const h = mbC.height;
    mbCtx.fillStyle = '#05070b';
    mbCtx.fillRect(0, 0, w, h);

    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const bands = telemetry?.bands24;
    const spec = telemetry?.spectrum32;

    mbCtx.fillStyle = accentHex;
    mbCtx.globalAlpha = activated ? 0.8 : 0.35;
    mbCtx.fillRect(0, 0, w, 2);
    mbCtx.globalAlpha = 1;

    // 24 Channel LED Bar-Graph Meters on Left
    const chCount = 24;
    const chW = 18;
    const gap = 8;
    const startX = 16;
    const segs = 12;
    for (let ch = 0; ch < chCount; ch++) {
      const x = startX + ch * (chW + gap);
      const raw = bands ? bands[ch] : (activated ? 0.06 : 0.03);
      if (raw >= peakCaps[ch]) {
        peakCaps[ch] = raw;
      } else {
        peakCaps[ch] = Math.max(raw, peakCaps[ch] - 0.015);
      }
      const litSegs = Math.floor(Math.min(1, raw) * segs);
      const capSeg = Math.min(segs - 1, Math.floor(peakCaps[ch] * segs));

      for (let s = 0; s < segs; s++) {
        const y = h - 22 - s * 10;
        const isLit = s < litSegs || (activated && playing && s === capSeg && peakCaps[ch] > 0.12);
        if (isLit) {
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

    // Center-Right Real-Time FFT Spectrum Curve
    mbCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    mbCtx.strokeRect(656, 14, 224, h - 28);

    mbCtx.beginPath();
    const specBaseY = h - 22;
    mbCtx.moveTo(662, specBaseY);
    for (let i = 0; i <= 32; i++) {
      const fx = 662 + (i / 32) * 212;
      const energy = spec ? Math.max(0.03, spec[Math.min(31, i)]) : 0.03;
      const fy = specBaseY - energy * (h - 50);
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

    // Far-Right LUFS & Master Readout
    mbCtx.fillStyle = '#0d131c';
    mbCtx.fillRect(892, 14, 118, h - 28);
    mbCtx.fillStyle = '#7c8b9e';
    mbCtx.font = '600 10px monospace';
    mbCtx.fillText('INTEGRATED', 904, 34);
    mbCtx.fillStyle = '#eef4fa';
    mbCtx.font = '700 24px monospace';
    const lufsVal = telemetry && Number.isFinite(telemetry.lufs) && playing
      ? telemetry.lufs.toFixed(1)
      : '-∞ ';
    mbCtx.fillText(`${lufsVal}`, 904, 68);
    mbCtx.fillStyle = accentHex;
    mbCtx.font = '600 11px monospace';
    mbCtx.fillText(activated ? `${Math.round(telemetry?.bpm || 120)} BPM` : 'LUFS  -0.3 TP', 904, 92);
    mbCtx.fillStyle = playing ? '#38d9f5' : (activated ? '#f5a642' : '#4a5566');
    mbCtx.fillText(playing ? '● ACTIVE 96K' : (activated ? '❚❚ PAUSED' : '○ STANDBY'), 904, 124);
  }

  function drawSideScreen(time, isRecording, accentHex, telemetry) {
    const w = sideC.width;
    const h = sideC.height;
    sideCtx.fillStyle = '#06090e';
    sideCtx.fillRect(0, 0, w, h);

    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const spec = telemetry?.spectrum32;
    const sub = telemetry?.sub || 0;
    const mid = telemetry?.mid || 0;
    const high = telemetry?.high || 0;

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

    sideCtx.fillStyle = accentHex;
    sideCtx.font = '600 12px monospace';
    sideCtx.fillText(
      activated ? `REAL-TIME SPECTRAL EQ · ${Math.round(telemetry.bpm || 120)} BPM` : 'MASTERING EQ · STANDBY',
      20,
      20
    );

    // Real-time FFT bar underlay
    if (spec && activated) {
      const barW = (w - 44) / 32;
      sideCtx.fillStyle = 'rgba(56, 217, 245, 0.18)';
      for (let i = 0; i < 32; i++) {
        const bh = spec[i] * (h - 70);
        sideCtx.fillRect(22 + i * barW, h - 32 - bh, barW - 3, bh);
      }
    }

    // Glowing EQ Transfer Curve
    sideCtx.beginPath();
    for (let x = 20; x <= w - 20; x += 4) {
      const t = (x - 20) / (w - 40);
      const lowShelf = Math.exp(-Math.pow((t - 0.16) / 0.12, 2)) * (26 + sub * 32);
      const midDip = -Math.exp(-Math.pow((t - 0.44) / 0.11, 2)) * (20 + mid * 24);
      const airLift = Math.exp(-Math.pow((t - 0.82) / 0.16, 2)) * (28 + high * 34);
      const mod = playing ? Math.sin(time * 2.4 + t * 5.0) * (3 + mid * 6) : 0;
      const y = h * 0.56 - (lowShelf + midDip + airLift + mod);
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
      const sIdx = Math.min(31, Math.floor(t * 32));
      const specLift = spec && playing ? spec[sIdx] * 55 : 0;
      const y = h * 0.72 - specLift;
      if (x === 20) sideCtx.moveTo(x, y);
      else sideCtx.lineTo(x, y);
    }
    sideCtx.strokeStyle = accentHex;
    sideCtx.lineWidth = 1.9;
    sideCtx.stroke();

    // Control node dots
    const nodes = [
      { x: 20 + (w - 40) * 0.16, y: h * 0.56 - (26 + sub * 32), c: '#f5a642' },
      { x: 20 + (w - 40) * 0.44, y: h * 0.56 + (20 + mid * 24), c: '#38d9f5' },
      { x: 20 + (w - 40) * 0.82, y: h * 0.56 - (28 + high * 34), c: '#ff6e54' },
    ];
    nodes.forEach((n) => {
      sideCtx.beginPath();
      sideCtx.arc(n.x, n.y, 6, 0, Math.PI * 2);
      sideCtx.fillStyle = n.c;
      sideCtx.fill();
    });
  }

  function drawPadMatrix(time, isRecording, accentHex, telemetry) {
    const w = padC.width;
    const h = padC.height;
    padCtx.fillStyle = '#090b0f';
    padCtx.fillRect(0, 0, w, h);

    const cols = 8;
    const rows = 4;
    const padW = (w - 28) / cols;
    const padH = (h - 20) / rows;
    const palette = [accentHex, '#f5a642', '#ff5e4d', '#6e7aff'];

    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const bands = telemetry?.bands24;
    const stepCol = telemetry ? telemetry.stepIndex % cols : Math.floor(time * 4) % cols;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 14 + c * padW + 3;
        const y = 10 + r * padH + 3;
        const bandIdx = (r * cols + c) % 24;
        const bEnergy = bands ? bands[bandIdx] : 0;
        const hit = activated && playing && (bEnergy > 0.42 || (c === stepCol && (telemetry.beatPulse > 0.28 || r === 0)));
        padCtx.fillStyle = hit ? palette[r % palette.length] : '#1c212b';
        padCtx.fillRect(x, y, padW - 6, padH - 6);
        padCtx.strokeStyle = hit ? '#ffffff' : 'rgba(255,255,255,0.08)';
        padCtx.lineWidth = 1;
        padCtx.strokeRect(x, y, padW - 6, padH - 6);
      }
    }
  }

  function drawAnalogVU(telemetry) {
    const w = vuC.width;
    const h = vuC.height;
    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const level = activated ? Math.min(1.0, Math.max(0, telemetry.vuLeft || 0)) : 0;

    // Warm vintage analog meter faceplate
    const bg = vuCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, activated ? '#ffcf86' : '#6c583e');
    bg.addColorStop(1, activated ? '#d98e3b' : '#4a3c2b');
    vuCtx.fillStyle = bg;
    vuCtx.fillRect(0, 0, w, h);

    // Subtle bezel border
    vuCtx.strokeStyle = '#181410';
    vuCtx.lineWidth = 6;
    vuCtx.strokeRect(3, 3, w - 6, h - 6);

    // Scale arc
    const cx = w * 0.5;
    const cy = h * 1.12;
    const r = h * 0.86;
    const startA = -Math.PI * 0.72;
    const endA = -Math.PI * 0.28;
    const redA = -Math.PI * 0.39;

    vuCtx.strokeStyle = '#241a12';
    vuCtx.lineWidth = 3;
    vuCtx.beginPath();
    vuCtx.arc(cx, cy, r, startA, redA);
    vuCtx.stroke();

    vuCtx.strokeStyle = '#b91c22';
    vuCtx.lineWidth = 4;
    vuCtx.beginPath();
    vuCtx.arc(cx, cy, r, redA, endA);
    vuCtx.stroke();

    // Scale ticks & labels
    const ticks = ['-20', '-10', '-5', '-3', '0', '+3'];
    ticks.forEach((lbl, idx) => {
      const a = startA + (idx / (ticks.length - 1)) * (endA - startA);
      const tx0 = cx + Math.cos(a) * (r - 6);
      const ty0 = cy + Math.sin(a) * (r - 6);
      const tx1 = cx + Math.cos(a) * (r + 7);
      const ty1 = cy + Math.sin(a) * (r + 7);
      vuCtx.strokeStyle = idx >= 4 ? '#b91c22' : '#241a12';
      vuCtx.lineWidth = 2;
      vuCtx.beginPath();
      vuCtx.moveTo(tx0, ty0);
      vuCtx.lineTo(tx1, ty1);
      vuCtx.stroke();

      vuCtx.fillStyle = idx >= 4 ? '#a1161c' : '#241a12';
      vuCtx.font = '700 12px monospace';
      vuCtx.textAlign = 'center';
      vuCtx.fillText(lbl, cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
    });

    vuCtx.fillStyle = '#241a12';
    vuCtx.font = '700 14px sans-serif';
    vuCtx.textAlign = 'center';
    vuCtx.fillText('VU', cx, h * 0.68);

    // Peak LED indicator
    vuCtx.beginPath();
    vuCtx.arc(w - 26, 24, 6, 0, Math.PI * 2);
    vuCtx.fillStyle = playing && level > 0.78 ? '#ff2a1f' : '#3d221c';
    vuCtx.fill();

    // Pivoting dark needle
    const needleA = startA + level * (endA - startA);
    vuCtx.strokeStyle = '#120f0c';
    vuCtx.lineWidth = 3.2;
    vuCtx.beginPath();
    vuCtx.moveTo(cx, cy);
    vuCtx.lineTo(cx + Math.cos(needleA) * (r + 5), cy + Math.sin(needleA) * (r + 5));
    vuCtx.stroke();
  }

  return {
    dawTex,
    mbTex,
    sideTex,
    padTex,
    vuTex,
    update(time, isRecording = true, accentHex = '#38d9f5', telemetry = null, force = false) {
      if (!force && lastUpdate >= 0 && time - lastUpdate < 0.033) return;
      lastUpdate = time;
      drawDAW(time, isRecording, accentHex, telemetry);
      drawMeterBridge(time, isRecording, accentHex, telemetry);
      drawSideScreen(time, isRecording, accentHex, telemetry);
      drawPadMatrix(time, isRecording, accentHex, telemetry);
      drawAnalogVU(telemetry);
      dawTex.needsUpdate = true;
      mbTex.needsUpdate = true;
      sideTex.needsUpdate = true;
      padTex.needsUpdate = true;
      vuTex.needsUpdate = true;
    },
  };
}
