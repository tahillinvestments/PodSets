import * as THREE from 'three';
import { HV_LAB } from './studioNav.js';

// =============================================================================
// HV LAB — spacious dark luxury listening & mastering suite south of the main
// studio, entered through an open architectural portal in the back wall.
// =============================================================================

const H = 3.85;

function makeTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hvSignTexture(label = 'HV LAB', sub = '') {
  return makeTex(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = sub
      ? '800 132px "Helvetica Neue", Arial, sans-serif'
      : '800 180px "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = '#38d9f5';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#d4f7ff';
    ctx.fillText(label, w / 2, sub ? h * 0.42 : h / 2 + 6);
    if (sub) {
      ctx.shadowColor = '#e6b85c';
      ctx.shadowBlur = 12;
      ctx.font = '700 42px "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = '#f2d084';
      ctx.fillText(sub, w / 2, h * 0.78);
    }
    ctx.shadowBlur = 0;
    const borderGrad = ctx.createLinearGradient(0, 0, w, h);
    borderGrad.addColorStop(0, '#38d9f5');
    borderGrad.addColorStop(0.5, '#f0ca72');
    borderGrad.addColorStop(1, '#38d9f5');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 6;
    roundRect(ctx, 14, 14, w - 28, h - 28, 34);
    ctx.stroke();
  });
}

// High-res fallback of the golden circular HV emblem (replaced automatically by ./icon-512.png on load)
function createFallbackEmblemTexture() {
  return makeTex(1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, w * 0.52);
    bg.addColorStop(0, '#181a20');
    bg.addColorStop(1, '#090a0d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const gold = ctx.createLinearGradient(160, 140, 860, 880);
    gold.addColorStop(0, '#ffeaa0');
    gold.addColorStop(0.32, '#e2b653');
    gold.addColorStop(0.6, '#b8872b');
    gold.addColorStop(1, '#f0cc72');

    ctx.strokeStyle = gold;
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.arc(cx, cy, 370, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = gold;
    ctx.fillRect(cx - 210, cy - 230, 68, 460);
    ctx.fillRect(cx + 100, cy - 260, 68, 520);
    ctx.fillRect(cx - 150, cy - 88, 260, 56);
    ctx.fillRect(cx - 150, cy + 28, 260, 56);

    ctx.beginPath();
    ctx.ellipse(cx + 218, cy + 128, 42, 28, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + 244, cy - 75, 22, 200);
    ctx.beginPath();
    ctx.moveTo(cx + 244, cy - 75);
    ctx.quadraticCurveTo(cx + 335, cy - 20, cx + 312, cy + 75);
    ctx.quadraticCurveTo(cx + 298, cy + 5, cx + 244, cy - 22);
    ctx.closePath();
    ctx.fill();
  });
}

function createLiveMainMonitor(defaultTitle = 'HV CATALOG · LAB', defaultSub = '45 Original HV Music Tracks · Mastering Suite', accent = '#38d9f5') {
  const w = 768;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const peaks = new Float32Array(32);

  function draw(time, telemetry, playing) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#09121a');
    g.addColorStop(1, '#04070b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const barGrad = ctx.createLinearGradient(0, 0, w, 0);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(0.55, '#f0ca72');
    barGrad.addColorStop(1, accent);
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, w, 7);

    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 48; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 148);
      ctx.lineTo(x, h - 28);
      ctx.stroke();
    }
    for (let y = 160; y < h - 24; y += 44) {
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(w - 36, y);
      ctx.stroke();
    }

    const title = (playing && telemetry?.trackTitle) ? telemetry.trackTitle.slice(0, 26).toUpperCase() : defaultTitle;
    const bpmTxt = (playing && telemetry?.bpm) ? `${Math.round(telemetry.bpm)} BPM · ` : '';
    const sub = playing ? `${bpmTxt}LIVE MASTERING SPECTRUM` : defaultSub;

    ctx.textAlign = 'left';
    ctx.font = '800 38px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#eef8fc';
    ctx.fillText(title, 36, 80);
    ctx.font = '600 21px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#d4b26a';
    ctx.fillText(sub, 36, 118);

    const spec = telemetry?.spectrum32;
    const beat = playing ? (telemetry?.beatPulse || 0) : 0;
    const barCount = 32;
    const barStep = (w - 84) / barCount;
    for (let i = 0; i < barCount; i++) {
      let val = 0.08 + 0.04 * Math.sin(time * 1.6 + i * 0.4);
      if (playing) {
        const raw = spec && spec.length > i ? spec[i] : (0.3 + 0.55 * Math.abs(Math.sin(time * 4.2 + i * 0.55)));
        val = Math.min(1, Math.max(0.06, raw * (0.85 + beat * 0.35)));
      }
      if (val > peaks[i]) peaks[i] = val;
      else peaks[i] = Math.max(val, peaks[i] - 0.025);

      const bx = 42 + i * barStep;
      const bh = val * 145;
      const py = h - 38 - peaks[i] * 145;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(240, 202, 114, 0.52)' : 'rgba(56, 217, 245, 0.45)';
      ctx.fillRect(bx, h - 38 - bh, barStep - 6, bh);
      ctx.fillStyle = i % 3 === 0 ? '#f6d88a' : '#7ae8ff';
      ctx.fillRect(bx, py - 3, barStep - 6, 3);
    }

    // Live scrolling waveform
    const wf = telemetry?.waveform64;
    ctx.strokeStyle = playing ? '#38d9f5' : accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    const pts = 64;
    for (let i = 0; i < pts; i++) {
      const x = 36 + (i / (pts - 1)) * (w - 72);
      let amp = 0;
      if (playing && wf && wf.length === pts) {
        amp = wf[i] * 68;
      } else if (playing) {
        amp = Math.sin(i * 0.35 + time * 10) * (24 + beat * 36) * Math.cos(i * 0.09);
      } else {
        amp = Math.sin(i * 0.28 + time * 1.4) * 14 * Math.cos(i * 0.08);
      }
      const y = 248 + amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Progress bar at bottom
    const dur = telemetry?.duration || 0;
    const cur = telemetry?.currentTime || 0;
    const prog = playing && dur > 0 ? Math.min(1, cur / dur) : 0;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(36, h - 20, w - 72, 5);
    if (prog > 0) {
      ctx.fillStyle = '#f0ca72';
      ctx.fillRect(36, h - 20, (w - 72) * prog, 5);
    }

    tex.needsUpdate = true;
  }

  draw(0, null, false);
  return { tex, draw };
}

function createLiveAnalyzerMonitor() {
  const w = 384;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const colPeaks = [0, 0, 0, 0];

  function draw(time, telemetry, playing) {
    ctx.fillStyle = '#070c12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f0ca72';
    ctx.fillRect(0, 0, w, 6);
    ctx.font = '700 26px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#d7f4ff';
    ctx.fillText('MASTERING METERS', 24, 50);

    const rms = playing ? (telemetry?.rms || 0.3) : 0;
    const lufs = playing ? (-14 + (1 - rms) * -2 + rms * 6.5).toFixed(1) : '-INF';
    const tp = playing ? (-0.2 - (1 - Math.max(telemetry?.vuLeft || 0, telemetry?.vuRight || 0)) * 4).toFixed(1) : '-INF';
    ctx.font = '600 18px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#e5be69';
    ctx.fillText(`LUFS ${lufs}   TP ${tp} dB`, 24, 84);

    const vals = playing
      ? [
          Math.min(1, (telemetry?.bass || 0.4) * 1.1),
          Math.min(1, (telemetry?.mid || 0.4) * 1.1),
          Math.min(1, (telemetry?.high || 0.35) * 1.15),
          Math.min(1, Math.max(telemetry?.vuLeft || 0, telemetry?.vuRight || 0, rms)),
        ]
      : [0.12, 0.10, 0.08, 0.11];

    const cols = [44, 108, 198, 262];
    const labels = ['LOW', 'MID', 'HI', 'OUT'];
    for (let cIdx = 0; cIdx < cols.length; cIdx++) {
      const v = vals[cIdx];
      if (v > colPeaks[cIdx]) colPeaks[cIdx] = v;
      else colPeaks[cIdx] = Math.max(v, colPeaks[cIdx] - 0.02);

      const litCount = Math.round(v * 22);
      const peakSeg = Math.min(21, Math.round(colPeaks[cIdx] * 22));
      for (let seg = 0; seg < 22; seg++) {
        const y = h - 56 - seg * 15;
        const lit = seg < litCount || seg === peakSeg;
        let col = '#2ee6a6';
        if (seg >= 17) col = '#ef5944';
        else if (seg >= 13) col = '#f0ca72';
        ctx.fillStyle = lit ? col : 'rgba(255,255,255,0.08)';
        ctx.fillRect(cols[cIdx], y, 44, 10);
      }
      ctx.font = '600 14px ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#9db4c8';
      ctx.fillText(labels[cIdx], cols[cIdx] + 8, h - 22);
    }

    tex.needsUpdate = true;
  }

  draw(0, null, false);
  return { tex, draw };
}

function rackFaceplateTexture(label, accent = '#f0ca72') {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#12151b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    for (let i = 0; i < 2; i++) {
      const mx = 28 + i * 138;
      const g = ctx.createLinearGradient(mx, 28, mx, 118);
      g.addColorStop(0, '#ffe39a');
      g.addColorStop(1, '#d98a2b');
      ctx.fillStyle = g;
      roundRect(ctx, mx, 28, 118, 76, 8);
      ctx.fill();
      ctx.strokeStyle = '#3d2407';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx + 59, 98, 46, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx + 59, 98);
      ctx.lineTo(mx + 59 + (i === 0 ? 22 : 14), 46);
      ctx.stroke();
    }

    ctx.font = '700 22px ui-monospace, Menlo, monospace';
    ctx.fillStyle = accent;
    ctx.fillText(label, 316, 48);
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k < 3 ? '#38d9f5' : '#f0ca72';
      ctx.beginPath();
      ctx.arc(330 + k * 42, 92, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#07090d';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  });
}

function recordPlaqueTexture(title, edition, isGold) {
  return makeTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#0b0d11';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isGold ? '#d4a64a' : '#cfd8e3';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    const cx = w / 2;
    const cy = 248;
    const discGrad = ctx.createRadialGradient(cx - 40, cy - 40, 18, cx, cy, 176);
    if (isGold) {
      discGrad.addColorStop(0, '#fff2b0');
      discGrad.addColorStop(0.35, '#e2b857');
      discGrad.addColorStop(0.7, '#a87a24');
      discGrad.addColorStop(1, '#f3cf74');
    } else {
      discGrad.addColorStop(0, '#ffffff');
      discGrad.addColorStop(0.35, '#d7e0ea');
      discGrad.addColorStop(0.7, '#8f9aa8');
      discGrad.addColorStop(1, '#e6edf5');
    }
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 174, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5;
    for (let r = 68; r < 168; r += 8) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#111419';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isGold ? '#f0ca72' : '#38d9f5';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 34px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = isGold ? '#f4d37e' : '#eaf4ff';
    ctx.fillText('HV', cx, cy + 2);

    const plateGrad = ctx.createLinearGradient(86, 470, 426, 568);
    plateGrad.addColorStop(0, isGold ? '#f3d17c' : '#e5edf6');
    plateGrad.addColorStop(0.5, isGold ? '#b9892c' : '#9aa6b4');
    plateGrad.addColorStop(1, isGold ? '#f0ca72' : '#dce5f0');
    ctx.fillStyle = plateGrad;
    roundRect(ctx, 84, 466, w - 168, 108, 8);
    ctx.fill();

    ctx.fillStyle = '#101216';
    ctx.font = '800 26px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(title, cx, 504);
    ctx.font = '700 18px ui-monospace, Menlo, monospace';
    ctx.fillText(edition, cx, 544);
  });
}

function hvRugTexture() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0e131b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.strokeStyle = 'rgba(226, 184, 87, 0.52)';
    ctx.lineWidth = 8;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = 'rgba(56, 217, 245, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, w - 76, h - 76);

    ctx.strokeStyle = 'rgba(226, 184, 87, 0.20)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function createHvLab(textures) {
  const group = new THREE.Group();
  group.name = 'HvLabRoom';

  const { minX, maxX, minZ, maxZ, wallZ, wallT, doorX0, doorX1, doorH } = HV_LAB;
  const cx = (minX + maxX) / 2; // 0.0
  const cz = (minZ + maxZ) / 2; // 7.47
  const iw = maxX - minX; // 7.0m wide
  const id = maxZ - minZ; // 6.3m deep

  // Darker, moodier studio materials so LEDs & emblem pop cleanly
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.01,
    color: 0x1a1e26,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    color: 0x12151b,
    roughness: 0.94,
    metalness: 0.03,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    color: 0x3b2c22,
    roughness: 0.62,
    metalness: 0.04,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.oakFloor.map,
    roughnessMap: textures.oakFloor.roughnessMap,
    bumpMap: textures.oakFloor.bumpMap,
    bumpScale: 0.005,
    color: 0x38322c,
    roughness: 0.54,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.42, metalness: 0.82 });
  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd9ae4e,
    roughness: 0.34,
    metalness: 0.85,
    emissive: new THREE.Color('#3a2605'),
    emissiveIntensity: 0.18,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: new THREE.Color('#f0be52'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const cyanTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38d9f5,
    emissive: new THREE.Color('#38d9f5'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x0c0e12, roughness: 0.95, metalness: 0.02 });
  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    color: 0x111720,
    roughness: 0.94,
  });
  const blackLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.blackLeather.map,
    roughnessMap: textures.blackLeather.roughnessMap,
    bumpMap: textures.blackLeather.bumpMap,
    bumpScale: 0.005,
    color: 0x1b1e24,
    roughness: 0.52,
  });

  const add = (geo, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // ---- Shell ----------------------------------------------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.002, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, H, cz);
  group.add(ceiling);

  // West, East, South walls
  add(new THREE.BoxGeometry(0.22, H, id + 0.44), concreteMat, minX - 0.11, H / 2, cz);
  add(new THREE.BoxGeometry(0.22, H, id + 0.44), concreteMat, maxX + 0.11, H / 2, cz);
  add(new THREE.BoxGeometry(iw + 0.44, H, 0.22), concreteMat, cx, H / 2, maxZ + 0.11);

  // ---- Moving LED Lines & Architectural Strips -----------------------------
  // 1. Ceiling rail channels + animated gliding LED light-packets
  add(new THREE.BoxGeometry(0.08, 0.03, id - 0.6), steelMat, minX + 0.72, H - 0.02, cz);
  add(new THREE.BoxGeometry(0.08, 0.03, id - 0.6), steelMat, maxX - 0.72, H - 0.02, cz);
  add(new THREE.BoxGeometry(0.03, 0.015, id - 0.65), cyanTrimMat, minX + 0.72, H - 0.038, cz);
  add(new THREE.BoxGeometry(0.03, 0.015, id - 0.65), cyanTrimMat, maxX - 0.72, H - 0.038, cz);

  const ceilingRunners = [];
  for (let i = 0; i < 4; i++) {
    const isGold = i % 2 === 1;
    const mat = new THREE.MeshStandardMaterial({
      color: isGold ? 0xffe49e : 0xbef5ff,
      emissive: new THREE.Color(isGold ? '#f0be52' : '#38d9f5'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const mL = add(new THREE.BoxGeometry(0.065, 0.024, 0.72), mat, minX + 0.72, H - 0.044, cz);
    const mR = add(new THREE.BoxGeometry(0.065, 0.024, 0.72), mat, maxX - 0.72, H - 0.044, cz);
    ceilingRunners.push({ meshL: mL, meshR: mR, mat, phase: i * 0.25 });
  }

  // 2. Side-wall horizontal moving LED chase lines (14 segments per side)
  const wallChaseSegments = [];
  const segCount = 14;
  const segLen = (id - 0.9) / segCount;
  for (let i = 0; i < segCount; i++) {
    const sz = minZ + 0.45 + (i + 0.5) * segLen;
    const matL = new THREE.MeshStandardMaterial({
      color: 0x38d9f5,
      emissive: new THREE.Color('#38d9f5'),
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const matR = new THREE.MeshStandardMaterial({
      color: 0xf0be52,
      emissive: new THREE.Color('#f0be52'),
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    add(new THREE.BoxGeometry(0.025, 0.028, segLen * 0.76), matL, minX + 0.02, 3.35, sz);
    add(new THREE.BoxGeometry(0.025, 0.028, segLen * 0.76), matR, maxX - 0.02, 3.35, sz);
    // Lower cove chase line
    add(new THREE.BoxGeometry(0.022, 0.022, segLen * 0.76), matL, minX + 0.02, 0.05, sz);
    add(new THREE.BoxGeometry(0.022, 0.022, segLen * 0.76), matR, maxX - 0.02, 0.05, sz);
    wallChaseSegments.push({ matL, matR, idx: i });
  }

  // 3. South-wall flanking animated equalizer LED columns (framing the big HV logo)
  const eqBars = [];
  for (const side of [-1, 1]) {
    for (let col = 0; col < 3; col++) {
      const bx = cx + side * (1.58 + col * 0.22);
      const eqMat = new THREE.MeshStandardMaterial({
        color: col === 1 ? 0xf5d073 : 0x38d9f5,
        emissive: new THREE.Color(col === 1 ? '#f0be52' : '#38d9f5'),
        emissiveIntensity: 1.6,
        roughness: 0.25,
      });
      const bar = add(new THREE.BoxGeometry(0.036, 1.4, 0.025), eqMat, bx, 2.45, maxZ - 0.065);
      eqBars.push({ mesh: bar, mat: eqMat, col, side });
    }
  }

  // ---- Portal frame & HV LAB plaque (main-room side) -----------------------
  const doorCx = (doorX0 + doorX1) / 2;
  const doorW = doorX1 - doorX0;
  const wallMidZ = wallZ + wallT / 2;
  add(new THREE.BoxGeometry(0.055, doorH, wallT + 0.05), steelMat, doorX0 + 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(0.055, doorH, wallT + 0.05), steelMat, doorX1 - 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(doorW, 0.055, wallT + 0.05), steelMat, doorCx, doorH - 0.025, wallMidZ);
  add(new THREE.BoxGeometry(doorW - 0.08, 0.022, 0.022), goldGlowMat, doorCx, doorH - 0.05, wallZ - 0.012);
  add(new THREE.BoxGeometry(0.018, doorH - 0.12, 0.018), cyanTrimMat, doorX0 + 0.055, doorH / 2 - 0.03, wallZ - 0.01);
  add(new THREE.BoxGeometry(0.018, doorH - 0.12, 0.018), cyanTrimMat, doorX1 - 0.055, doorH / 2 - 0.03, wallZ - 0.01);

  const signTex = hvSignTexture('HV LAB');
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 1.45,
  });
  const portalPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.31), signMat);
  portalPlaque.rotation.y = Math.PI;
  portalPlaque.position.set(doorCx, doorH + 0.30, wallZ - 0.015);
  group.add(portalPlaque);

  // ---- South wall: dark walnut slats + BIG MATTE-CLEAR HV LOGO EMBLEM ------
  for (let x = minX + 0.2; x < maxX - 0.15; x += 0.15) {
    add(new THREE.BoxGeometry(0.075, 3.45, 0.05), walnutMat, x, 1.80, maxZ - 0.03);
  }

  // Hero Big Golden Logo Emblem — bigger (2.16m diameter) & matte/glare-free so it's crystal clear
  const emblemGroup = new THREE.Group();
  emblemGroup.name = 'HvLabHeroEmblem';
  emblemGroup.position.set(cx, 2.52, maxZ - 0.12);
  group.add(emblemGroup);

  const emblemFallbackTex = createFallbackEmblemTexture();
  const emblemFaceMat = new THREE.MeshStandardMaterial({
    map: emblemFallbackTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: emblemFallbackTex,
    emissiveIntensity: 0.55,
    roughness: 0.90, // Matte finish eliminates specular hotspot/glare
    metalness: 0.04,
  });

  // Load the exact app logo emblem (./icon-512.png) used on app loadup
  try {
    const loader = new THREE.TextureLoader();
    loader.load(
      './icon-512.png',
      (loadedTex) => {
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 4;
        emblemFaceMat.map = loadedTex;
        emblemFaceMat.emissiveMap = loadedTex;
        emblemFaceMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
  } catch (_) {}

  const emblemRadius = 1.08;
  const emblemDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(emblemRadius + 0.04, emblemRadius + 0.07, 0.08, 64),
    steelMat
  );
  emblemDrum.rotation.x = Math.PI / 2;
  emblemDrum.position.z = 0.015;
  emblemGroup.add(emblemDrum);

  const emblemFace = new THREE.Mesh(new THREE.CircleGeometry(emblemRadius, 64), emblemFaceMat);
  emblemFace.rotation.y = Math.PI;
  emblemFace.position.z = -0.028;
  emblemGroup.add(emblemFace);

  const emblemBezel = new THREE.Mesh(new THREE.TorusGeometry(emblemRadius + 0.02, 0.038, 20, 72), brushedGoldMat);
  emblemBezel.position.z = -0.024;
  emblemGroup.add(emblemBezel);

  // Soft backlit golden halo behind the medallion
  const emblemHaloMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: new THREE.Color('#f4c458'),
    emissiveIntensity: 1.45,
    roughness: 0.3,
  });
  const emblemHalo = new THREE.Mesh(new THREE.TorusGeometry(emblemRadius + 0.09, 0.020, 16, 72), emblemHaloMat);
  emblemHalo.position.z = 0.045;
  emblemGroup.add(emblemHalo);

  // Sleek HV LAB nameplate below the hero emblem
  const subSignTex = hvSignTexture('HV LAB', 'MASTERING & ARCHIVE');
  const subSignMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: subSignTex,
    emissiveIntensity: 1.2,
  });
  const subSign = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.38), subSignMat);
  subSign.rotation.y = Math.PI;
  subSign.position.set(cx, 1.18, maxZ - 0.07);
  group.add(subSign);

  // ---- Corner Acoustic Bass Traps with Animated LED Strips -----------------
  for (const side of [-1, 1]) {
    const bx = side < 0 ? minX + 0.18 : maxX - 0.18;
    const trap = add(new THREE.BoxGeometry(0.36, 3.3, 0.36), fabricMat, bx, 1.65, maxZ - 0.18);
    trap.rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(0.024, 3.15, 0.024), goldGlowMat, bx - side * 0.12, 1.65, maxZ - 0.32);
  }

  // ---- Acoustic panels + Gold & Platinum Record Plaques on Side Walls ------
  for (let i = 0; i < 4; i++) {
    const pz = minZ + 0.85 + i * 1.38;
    add(new THREE.BoxGeometry(0.07, 1.48, 0.92), fabricMat, minX + 0.04, 2.02, pz);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, minX + 0.075, 2.02, pz - 0.46);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, minX + 0.075, 2.02, pz + 0.46);

    add(new THREE.BoxGeometry(0.07, 1.48, 0.92), fabricMat, maxX - 0.04, 2.02, pz);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, maxX - 0.075, 2.02, pz - 0.46);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, maxX - 0.075, 2.02, pz + 0.46);
  }

  // Framed RIAA-style Gold & Platinum Record Awards mounted on East & West walls
  const plaques = [
    { x: minX + 0.085, z: minZ + 1.54, rotY: Math.PI / 2, title: 'HV MUSIC', sub: 'PLATINUM EDITION', gold: false },
    { x: minX + 0.085, z: minZ + 4.30, rotY: Math.PI / 2, title: 'HV LAB VOL. 1', sub: 'GOLD CERTIFIED', gold: true },
    { x: maxX - 0.085, z: minZ + 1.54, rotY: -Math.PI / 2, title: 'STUDIO 05', sub: 'GOLD CERTIFIED', gold: true },
    { x: maxX - 0.085, z: minZ + 2.92, rotY: -Math.PI / 2, title: 'NIGHT SESSIONS', sub: 'PLATINUM AWARD', gold: false },
    { x: maxX - 0.085, z: minZ + 4.30, rotY: -Math.PI / 2, title: 'MASTERING SUITE', sub: 'DIAMOND EDITION', gold: false },
  ];
  plaques.forEach((p) => {
    const pMat = new THREE.MeshStandardMaterial({
      map: recordPlaqueTexture(p.title, p.sub, p.gold),
      roughness: 0.45,
      metalness: 0.25,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.60, 0.03), steelMat);
    frame.position.set(p.x, 2.15, p.z);
    frame.rotation.y = p.rotY;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56), pMat);
    face.position.z = 0.017;
    frame.add(face);
    group.add(frame);
  });

  // ---- HV Lab Studio Couch & Smoked-Glass Coffee Table (West Side) ----------
  const couchGroup = new THREE.Group();
  couchGroup.name = 'HvLabCouch';
  couchGroup.position.set(-2.75, 0, 6.90);
  // Dark walnut plinth base + gold trim strip
  add(new THREE.BoxGeometry(0.92, 0.14, 2.36), walnutMat, 0, 0.07, 0, couchGroup);
  add(new THREE.BoxGeometry(0.015, 0.02, 2.36), brushedGoldMat, 0.465, 0.11, 0, couchGroup);
  // Under-couch cyan LED glow
  add(new THREE.BoxGeometry(0.02, 0.015, 2.20), cyanTrimMat, 0.42, 0.02, 0, couchGroup);
  // Plush black leather seat cushions (3 seats)
  for (let s = -1; s <= 1; s++) {
    add(new THREE.BoxGeometry(0.84, 0.20, 0.74), blackLeatherMat, 0.04, 0.24, s * 0.76, couchGroup);
    add(new THREE.BoxGeometry(0.20, 0.48, 0.74), blackLeatherMat, -0.32, 0.52, s * 0.76, couchGroup);
  }
  // Low wide armrests
  add(new THREE.BoxGeometry(0.90, 0.42, 0.16), blackLeatherMat, 0, 0.35, -1.16, couchGroup);
  add(new THREE.BoxGeometry(0.90, 0.42, 0.16), blackLeatherMat, 0, 0.35, 1.16, couchGroup);
  group.add(couchGroup);

  // Low modern coffee table in front of couch
  const tableX = -1.25;
  const tableZ = 6.90;
  add(new THREE.BoxGeometry(0.56, 0.04, 1.46), walnutMat, tableX, 0.38, tableZ);
  add(new THREE.BoxGeometry(0.57, 0.012, 1.47), brushedGoldMat, tableX, 0.398, tableZ);
  add(new THREE.BoxGeometry(0.05, 0.36, 0.05), steelMat, tableX - 0.22, 0.18, tableZ - 0.62);
  add(new THREE.BoxGeometry(0.05, 0.36, 0.05), steelMat, tableX + 0.22, 0.18, tableZ - 0.62);
  add(new THREE.BoxGeometry(0.05, 0.36, 0.05), steelMat, tableX - 0.22, 0.18, tableZ + 0.62);
  add(new THREE.BoxGeometry(0.05, 0.36, 0.05), steelMat, tableX + 0.22, 0.18, tableZ + 0.62);

  // ---- HV Listening & Mastering Desk (south end, facing +Z) ----------------
  const deskX = cx;
  const deskZ = 9.40;
  add(new THREE.BoxGeometry(2.50, 0.06, 0.94), walnutMat, deskX, 0.76, deskZ);
  add(new THREE.BoxGeometry(2.50, 0.014, 0.014), brushedGoldMat, deskX, 0.785, deskZ - 0.47);
  add(new THREE.BoxGeometry(2.20, 0.016, 0.016), cyanTrimMat, deskX, 0.72, deskZ - 0.43);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.82), steelMat, deskX - 1.14, 0.37, deskZ);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.82), steelMat, deskX + 1.14, 0.37, deskZ);
  add(new THREE.BoxGeometry(2.28, 0.46, 0.03), steelMat, deskX, 0.48, deskZ + 0.39);

  const monitors = [];
  const liveMainMonitor = createLiveMainMonitor('HV CATALOG · LAB', '45 Original HV Music Tracks · Mastering Suite', '#38d9f5');
  const monFrame = add(new THREE.BoxGeometry(1.16, 0.56, 0.04), steelMat, deskX - 0.14, 1.24, deskZ + 0.18);
  const monMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: liveMainMonitor.tex,
    emissiveIntensity: 1.2,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.50), monMat);
  scr.rotation.y = Math.PI;
  scr.position.set(0, 0, -0.022);
  monFrame.add(scr);
  add(new THREE.BoxGeometry(0.06, 0.42, 0.06), steelMat, deskX - 0.14, 0.98, deskZ + 0.20);
  monitors.push(monMat);

  const liveAnalyzerMonitor = createLiveAnalyzerMonitor();
  const sideMonFrame = add(new THREE.BoxGeometry(0.38, 0.50, 0.035), steelMat, deskX + 0.70, 1.22, deskZ + 0.10);
  sideMonFrame.rotation.y = -0.34;
  const sideMonMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: liveAnalyzerMonitor.tex,
    emissiveIntensity: 1.15,
  });
  const sideScr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), sideMonMat);
  sideScr.rotation.y = Math.PI;
  sideScr.position.set(0, 0, -0.02);
  sideMonFrame.add(sideScr);
  add(new THREE.BoxGeometry(0.045, 0.38, 0.045), steelMat, deskX + 0.70, 0.96, deskZ + 0.12);
  monitors.push(sideMonMat);

  // Dual Angled Desktop 19" Outboard Mastering Racks
  const rackMats = [];
  const makeOutboardRack = (rx, label, rotY) => {
    const rack = new THREE.Group();
    rack.position.set(rx, 0.87, deskZ + 0.12);
    rack.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), steelMat);
    body.rotation.x = 0.22;
    rack.add(body);
    const faceMat = new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: rackFaceplateTexture(label),
      emissiveIntensity: 0.95,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.135), faceMat);
    face.rotation.y = Math.PI;
    face.position.set(0, 0.002, -0.122);
    body.add(face);
    rackMats.push(faceMat);
    group.add(rack);
  };
  makeOutboardRack(deskX - 0.92, 'TUBE COMP', 0.28);
  makeOutboardRack(deskX + 0.92, 'MASTER EQ', -0.28);

  // Beat-reactive MPC / Pad Controller on desk center
  add(new THREE.BoxGeometry(0.68, 0.032, 0.32), steelMat, deskX - 0.04, 0.806, deskZ - 0.17);
  add(new THREE.BoxGeometry(0.60, 0.008, 0.25), feltMat, deskX - 0.04, 0.824, deskZ - 0.17);
  const padMats = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const isGoldPad = (row + col) % 3 === 0;
      const pm = new THREE.MeshStandardMaterial({
        color: isGoldPad ? 0xf2c96b : 0x38d9f5,
        emissive: new THREE.Color(isGoldPad ? '#f0be52' : '#38d9f5'),
        emissiveIntensity: 0.75,
        roughness: 0.3,
      });
      padMats.push(pm);
      add(
        new THREE.BoxGeometry(0.055, 0.008, 0.055),
        pm,
        deskX - 0.24 + col * 0.08,
        0.831,
        deskZ - 0.22 + row * 0.09
      );
    }
  }

  // Studio Headphone Stand + Headphones
  const hpX = deskX + 0.58;
  const hpZ = deskZ - 0.22;
  add(new THREE.CylinderGeometry(0.055, 0.06, 0.014, 24), brushedGoldMat, hpX, 0.797, hpZ);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 14), steelMat, hpX, 0.915, hpZ);
  add(new THREE.BoxGeometry(0.07, 0.012, 0.025), brushedGoldMat, hpX, 1.035, hpZ);
  const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 12, 28, Math.PI), blackLeatherMat);
  hpBand.position.set(hpX, 0.975, hpZ);
  group.add(hpBand);
  add(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 20), steelMat, hpX - 0.074, 0.95, hpZ).rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 20), steelMat, hpX + 0.074, 0.95, hpZ).rotation.z = Math.PI / 2;
  add(new THREE.TorusGeometry(0.033, 0.005, 10, 20), brushedGoldMat, hpX - 0.088, 0.95, hpZ).rotation.y = Math.PI / 2;
  add(new THREE.TorusGeometry(0.033, 0.005, 10, 20), brushedGoldMat, hpX + 0.088, 0.95, hpZ).rotation.y = Math.PI / 2;

  // Matte-black HV Studio Tumbler
  add(new THREE.CylinderGeometry(0.036, 0.03, 0.14, 20), steelMat, deskX - 0.64, 0.86, deskZ - 0.24);
  add(new THREE.TorusGeometry(0.036, 0.004, 10, 20), brushedGoldMat, deskX - 0.64, 0.925, deskZ - 0.24).rotation.x = Math.PI / 2;

  // ---- Studio Reference Monitors (L & R) -----------------------------------
  const wooferMeshes = [];
  const speaker = (x) => {
    add(new THREE.BoxGeometry(0.48, 1.12, 0.44), steelMat, x, 0.56, deskZ + 0.14);
    add(new THREE.BoxGeometry(0.49, 0.014, 0.45), brushedGoldMat, x, 1.115, deskZ + 0.14);
    add(new THREE.BoxGeometry(0.49, 0.018, 0.45), brushedGoldMat, x, 0.02, deskZ + 0.14);
    const woofer = add(new THREE.CylinderGeometry(0.145, 0.145, 0.03, 28), feltMat, x, 0.42, deskZ - 0.085);
    woofer.rotation.x = Math.PI / 2;
    wooferMeshes.push(woofer);
    const wooferRing = add(new THREE.TorusGeometry(0.152, 0.011, 12, 32), brushedGoldMat, x, 0.42, deskZ - 0.092);
    wooferRing.rotation.y = Math.PI;
    const tweeter = add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), cyanTrimMat, x, 0.82, deskZ - 0.085);
    tweeter.rotation.x = Math.PI / 2;
  };
  speaker(deskX - 1.72);
  speaker(deskX + 1.72);

  // ---- Custom Woven HV Lab Rug with Gold Inlay Border ----------------------
  const rugMat = new THREE.MeshStandardMaterial({
    map: hvRugTexture(),
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    roughness: 0.94,
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.2), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.25, 0.006, 7.20);
  group.add(rug);

  // ---- Producer Chair facing +Z toward the desk ----------------------------
  const hvChair = new THREE.Group();
  hvChair.name = 'HvLabChair';
  hvChair.position.set(deskX, 0, 8.40);
  hvChair.rotation.y = 0.12;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.30), steelMat);
    arm.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    hvChair.add(arm);
  }
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.38, 14), brushedGoldMat);
  piston.position.y = 0.26;
  hvChair.add(piston);
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.085, 0.50), blackLeatherMat);
  chairSeat.position.y = 0.48;
  chairSeat.castShadow = true;
  hvChair.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.08), blackLeatherMat);
  chairBack.position.set(0, 0.82, -0.22);
  chairBack.rotation.x = -0.12;
  chairBack.castShadow = true;
  hvChair.add(chairBack);
  group.add(hvChair);

  // ---- Atmospheric Dark Lighting (no harsh frontal glare on emblem) --------
  const mainLight = new THREE.PointLight(0x88d8f0, 22, 13, 1.6);
  mainLight.position.set(cx, 3.35, cz - 0.5);
  group.add(mainLight);

  const warmFill = new THREE.PointLight(0xffcb8c, 16, 11, 1.7);
  warmFill.position.set(cx, 2.40, 5.6);
  group.add(warmFill);

  let lastScreenDraw = -1;
  let wasPlayingScreens = false;

  function update(time, { dt = 0.016, telemetry = null, characterInHvLab = false, characterSeatedAtHvDesk = false, lightsActive = true } = {}) {
    if (mainLight.visible !== lightsActive) {
      mainLight.visible = lightsActive;
      warmFill.visible = lightsActive;
    }
    const playing = Boolean(telemetry && telemetry.activated && telemetry.playing);
    const beat = playing ? telemetry.beatPulse || 0 : 0;
    const step = playing ? telemetry.stepIndex || 0 : 0;

    if ((playing && time - lastScreenDraw >= 0.033) || (!playing && wasPlayingScreens)) {
      liveMainMonitor.draw(time, telemetry, playing);
      liveAnalyzerMonitor.draw(time, telemetry, playing);
      lastScreenDraw = time;
    }
    wasPlayingScreens = playing;

    signMat.emissiveIntensity = 1.35 + beat * 0.65;
    subSignMat.emissiveIntensity = 1.15 + beat * 0.55;
    emblemHaloMat.emissiveIntensity = 1.45 + beat * 1.1 + Math.sin(time * 1.6) * 0.15;
    emblemFaceMat.emissiveIntensity = 0.52 + beat * 0.18;

    // Moving ceiling LED runners gliding back & forth
    const spanZ = id - 1.5;
    ceilingRunners.forEach((r, idx) => {
      const t = (time * 0.24 + r.phase) % 1;
      const pingPong = idx % 2 === 0 ? t : 1 - t;
      const zPos = minZ + 0.75 + pingPong * spanZ;
      r.meshL.position.z = zPos;
      r.meshR.position.z = maxZ - 0.75 - pingPong * spanZ;
      r.mat.emissiveIntensity = 1.9 + beat * 1.2;
    });

    // Traveling wall chase LED waves
    wallChaseSegments.forEach(({ matL, matR, idx }) => {
      const waveL = Math.max(0.18, 0.5 + 0.5 * Math.sin(time * 3.4 - idx * 0.52));
      const waveR = Math.max(0.18, 0.5 + 0.5 * Math.sin(time * 3.4 - idx * 0.52 + Math.PI * 0.5));
      matL.emissiveIntensity = waveL * (1.7 + beat * 1.1);
      matR.emissiveIntensity = waveR * (1.7 + beat * 1.1);
    });

    // Animated equalizer bars flanking the hero HV emblem
    eqBars.forEach(({ mesh, mat, col, side }) => {
      const wave = 0.45 + 0.55 * Math.abs(Math.sin(time * 3.8 + col * 0.95 + (side > 0 ? 0.6 : 0)));
      const level = Math.min(1.35, wave * (0.65 + beat * 0.85));
      mesh.scale.y = level;
      mat.emissiveIntensity = 1.1 + level * 0.9;
    });

    monitors.forEach((m) => {
      m.emissiveIntensity = 1.15 + beat * 0.35;
    });
    rackMats.forEach((m) => {
      m.emissiveIntensity = 0.9 + beat * 0.35;
    });
    padMats.forEach((m, idx) => {
      const lit = playing && ((step + idx) % 6 === 0);
      m.emissiveIntensity = lit ? 1.85 : 0.55 + beat * 0.35;
    });
    wooferMeshes.forEach((w) => {
      const s = 1 + beat * 0.055;
      w.scale.set(s, 1, s);
    });

    const targetChairZ = characterSeatedAtHvDesk ? 8.48 : characterInHvLab ? 8.42 : 8.40;
    const targetChairRot = characterSeatedAtHvDesk ? 0 : 0.12;
    hvChair.position.z = THREE.MathUtils.lerp(hvChair.position.z, targetChairZ, Math.min(1, dt * 7));
    hvChair.rotation.y = THREE.MathUtils.lerp(hvChair.rotation.y, targetChairRot, Math.min(1, dt * 7));
  }

  return {
    group,
    floor,
    update,
  };
}
