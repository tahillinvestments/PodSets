import * as THREE from 'three';

function createRng(seed = 1337) {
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

export function createConcreteTextures(repeatX = 1, repeatY = 1) {
  const size = 512;
  const rng = createRng(4201);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#3b3e44';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#d4d4d4';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  // Horizontal board-formed concrete lifts
  const bands = 6;
  const bandH = size / bands;
  for (let b = 0; b < bands; b++) {
    const shade = Math.round(54 + (rng() - 0.5) * 10);
    mapCtx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
    mapCtx.fillRect(0, b * bandH, size, bandH);

    const rShade = Math.round(205 + (rng() - 0.5) * 24);
    roughCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
    roughCtx.fillRect(0, b * bandH, size, bandH);
  }

  // Organic concrete troweled clouds
  for (let i = 0; i < 140; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 64;
    const dark = rng() > 0.5;
    const alpha = 0.03 + rng() * 0.045;
    const g = mapCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dark ? `rgba(22,24,28,${alpha})` : `rgba(88,92,100,${alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mapCtx.fillStyle = g;
    mapCtx.fillRect(x - r, y - r, r * 2, r * 2);

    const rg = roughCtx.createRadialGradient(x, y, 2, x, y, r);
    const rVal = dark ? 235 : 178;
    rg.addColorStop(0, `rgba(${rVal},${rVal},${rVal},0.16)`);
    rg.addColorStop(1, 'rgba(210,210,210,0)');
    roughCtx.fillStyle = rg;
    roughCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine aggregate pitting & mineral speckles
  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const sz = 1 + rng() * 1.8;
    const isPit = rng() > 0.4;
    mapCtx.fillStyle = isPit ? 'rgba(18,20,24,0.22)' : 'rgba(108,112,120,0.14)';
    mapCtx.fillRect(x, y, sz, sz);
    bumpCtx.fillStyle = isPit ? 'rgba(62,62,62,0.35)' : 'rgba(164,164,164,0.25)';
    bumpCtx.fillRect(x, y, sz, sz);
  }

  // Subtle formwork plank seams
  for (let b = 1; b < bands; b++) {
    const y = Math.round(b * bandH);
    mapCtx.fillStyle = 'rgba(18,19,22,0.42)';
    mapCtx.fillRect(0, y - 1, size, 2);
    bumpCtx.fillStyle = 'rgba(42,42,42,0.7)';
    bumpCtx.fillRect(0, y - 1, size, 2);
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createMicrocementTextures(repeatX = 3, repeatY = 3) {
  const size = 512;
  const rng = createRng(8821);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#222429';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#5c5c5c';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  // Broad trowel movement clouds for realistic light sheen break-up
  for (let i = 0; i < 160; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 24 + rng() * 76;
    const ry = 14 + rng() * 44;
    const angle = rng() * Math.PI;
    const light = rng() > 0.48;

    mapCtx.save();
    mapCtx.translate(x, y);
    mapCtx.rotate(angle);
    const g = mapCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, light ? 'rgba(56,60,68,0.09)' : 'rgba(14,16,19,0.1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mapCtx.fillStyle = g;
    mapCtx.scale(1, ry / rx);
    mapCtx.fillRect(-rx, -rx, rx * 2, rx * 2);
    mapCtx.restore();

    roughCtx.save();
    roughCtx.translate(x, y);
    roughCtx.rotate(angle);
    const rVal = light ? 72 : 122;
    const rg = roughCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
    rg.addColorStop(0, `rgba(${rVal},${rVal},${rVal},0.18)`);
    rg.addColorStop(1, 'rgba(92,92,92,0)');
    roughCtx.fillStyle = rg;
    roughCtx.scale(1, ry / rx);
    roughCtx.fillRect(-rx, -rx, rx * 2, rx * 2);
    roughCtx.restore();
  }

  // Expansion joint grid (2x2 slabs per tile)
  const drawJoint = (isVert, pos) => {
    mapCtx.fillStyle = 'rgba(10,11,14,0.68)';
    roughCtx.fillStyle = '#c8c8c8';
    bumpCtx.fillStyle = '#383838';
    if (isVert) {
      mapCtx.fillRect(pos - 1, 0, 2, size);
      roughCtx.fillRect(pos - 1, 0, 2, size);
      bumpCtx.fillRect(pos - 1, 0, 2, size);
    } else {
      mapCtx.fillRect(0, pos - 1, size, 2);
      roughCtx.fillRect(0, pos - 1, size, 2);
      bumpCtx.fillRect(0, pos - 1, size, 2);
    }
  };
  drawJoint(true, 1);
  drawJoint(true, size / 2);
  drawJoint(false, 1);
  drawJoint(false, size / 2);

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createWalnutTextures(repeatX = 1, repeatY = 1) {
  const size = 512;
  const rng = createRng(1944);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#3a2417';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#686868';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  const planks = 5;
  const pH = size / planks;
  for (let p = 0; p < planks; p++) {
    const r = Math.round(52 + (rng() - 0.5) * 6);
    const g = Math.round(32 + (rng() - 0.5) * 4);
    const b = Math.round(21 + (rng() - 0.5) * 3);
    mapCtx.fillStyle = `rgb(${r},${g},${b})`;
    mapCtx.fillRect(0, p * pH, size, pH);
  }

  for (let i = 0; i < 340; i++) {
    const y0 = rng() * size;
    const amp = 1.5 + rng() * 4.5;
    const freq = 0.008 + rng() * 0.016;
    const phase = rng() * Math.PI * 2;
    const thickness = 0.6 + rng() * 2.0;
    const isDark = rng() > 0.35;

    mapCtx.strokeStyle = isDark
      ? `rgba(20,11,6,${0.12 + rng() * 0.25})`
      : `rgba(116,74,46,${0.08 + rng() * 0.14})`;
    mapCtx.lineWidth = thickness;
    mapCtx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) mapCtx.moveTo(x, y);
      else mapCtx.lineTo(x, y);
    }
    mapCtx.stroke();

    bumpCtx.strokeStyle = isDark ? 'rgba(56,56,56,0.34)' : 'rgba(155,155,155,0.22)';
    bumpCtx.lineWidth = thickness * 0.8;
    bumpCtx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) bumpCtx.moveTo(x, y);
      else bumpCtx.lineTo(x, y);
    }
    bumpCtx.stroke();

    roughCtx.strokeStyle = isDark ? 'rgba(130,130,130,0.24)' : 'rgba(84,84,84,0.22)';
    roughCtx.lineWidth = thickness;
    roughCtx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const y = y0 + Math.sin(x * freq + phase) * amp;
      if (x === 0) roughCtx.moveTo(x, y);
      else roughCtx.lineTo(x, y);
    }
    roughCtx.stroke();
  }

  for (let i = 0; i < 1200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 10;
    mapCtx.fillStyle = 'rgba(14,8,4,0.24)';
    mapCtx.fillRect(x, y, len, 1);
    bumpCtx.fillStyle = 'rgba(46,46,46,0.4)';
    bumpCtx.fillRect(x, y, len, 1);
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createLeatherTextures(variant = 'cognac', repeatX = 2, repeatY = 2) {
  const size = 256;
  const rng = createRng(variant === 'cognac' ? 7711 : 7799);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = variant === 'cognac' ? '#5e3620' : '#181a1e';
  mapCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = variant === 'cognac' ? '#828282' : '#8e8e8e';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#7c7c7c';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 16 + rng() * 38;
    const g = mapCtx.createRadialGradient(x, y, 2, x, y, r);
    if (variant === 'cognac') {
      g.addColorStop(0, rng() > 0.5 ? 'rgba(132,76,43,0.14)' : 'rgba(42,22,12,0.14)');
    } else {
      g.addColorStop(0, rng() > 0.5 ? 'rgba(38,41,47,0.15)' : 'rgba(12,13,15,0.16)');
    }
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mapCtx.fillStyle = g;
    mapCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 1600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1.4 + rng() * 1.8;
    const val = Math.round(135 + rng() * 55);
    bumpCtx.fillStyle = `rgba(${val},${val},${val},0.48)`;
    bumpCtx.fillRect(x, y, s, s);

    const rShade = Math.round(115 + rng() * 45);
    roughCtx.fillStyle = `rgba(${rShade},${rShade},${rShade},0.3)`;
    roughCtx.fillRect(x, y, s, s);
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    roughnessMap: finalizeTexture(roughC, { repeatX, repeatY, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createRugTextures(repeatX = 6, repeatY = 4) {
  const size = 256;
  const rng = createRng(5502);
  const [mapC, mapCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  mapCtx.fillStyle = '#14161a';
  mapCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#606060';
  bumpCtx.fillRect(0, 0, size, size);

  const step = 4;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step + y / step) | 0) % 2 === 0;
      const base = alt ? 25 : 18;
      const jitter = Math.round((rng() - 0.5) * 8);
      const c = Math.max(10, Math.min(40, base + jitter));
      mapCtx.fillStyle = `rgb(${c},${c + 1},${c + 2})`;
      mapCtx.fillRect(x, y, step - 1, step - 1);

      const b = alt ? 168 : 92;
      bumpCtx.fillStyle = `rgb(${b},${b},${b})`;
      bumpCtx.fillRect(x, y, step - 1, step - 1);
    }
  }

  return {
    map: finalizeTexture(mapC, { repeatX, repeatY, srgb: true }),
    bumpMap: finalizeTexture(bumpC, { repeatX, repeatY, srgb: false }),
  };
}

export function createFoamTextures() {
  const size = 128;
  const rng = createRng(9123);
  const [bumpC, bumpCtx] = makeCanvas(size, size);
  bumpCtx.fillStyle = '#787878';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1100; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 1.5;
    const v = rng() > 0.5 ? 42 : 165;
    bumpCtx.fillStyle = `rgba(${v},${v},${v},0.55)`;
    bumpCtx.fillRect(x, y, s, s);
  }

  return {
    bumpMap: finalizeTexture(bumpC, { repeatX: 4, repeatY: 4, srgb: false }),
  };
}

export function createBrushedMetalTextures() {
  const size = 512;
  const rng = createRng(3311);
  const [roughC, roughCtx] = makeCanvas(size, size);
  const [bumpC, bumpCtx] = makeCanvas(size, size);

  roughCtx.fillStyle = '#686868';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const y = rng() * size;
    const r = Math.round(80 + rng() * 64);
    roughCtx.fillStyle = `rgba(${r},${r},${r},0.28)`;
    roughCtx.fillRect(0, y, size, 1);

    const b = Math.round(105 + rng() * 50);
    bumpCtx.fillStyle = `rgba(${b},${b},${b},0.35)`;
    bumpCtx.fillRect(0, y, size, 1);
  }

  return {
    roughnessMap: finalizeTexture(roughC, { repeatX: 2, repeatY: 2, srgb: false }),
    bumpMap: finalizeTexture(bumpC, { repeatX: 2, repeatY: 2, srgb: false }),
  };
}

export function createBuildingWindowTexture(seed = 101) {
  const w = 256;
  const h = 512;
  const rng = createRng(seed);
  const [mapC, mapCtx] = makeCanvas(w, h);
  const [emC, emCtx] = makeCanvas(w, h);

  mapCtx.fillStyle = '#0e1116';
  mapCtx.fillRect(0, 0, w, h);
  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, w, h);

  const cols = 14;
  const rows = 44;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const floorLitChance = 0.08 + rng() * 0.26;
    for (let c = 0; c < cols; c++) {
      const px = c * cellW + 2.5;
      const py = r * cellH + 2.5;
      const pw = cellW - 5;
      const ph = cellH - 5;

      if (rng() < floorLitChance) {
        const pick = rng();
        let color;
        if (pick < 0.62) {
          const k = Math.round(165 + rng() * 65);
          color = `rgb(${k}, ${Math.round(k * 0.72)}, ${Math.round(k * 0.42)})`;
        } else if (pick < 0.88) {
          const k = Math.round(148 + rng() * 55);
          color = `rgb(${k}, ${Math.round(k * 0.92)}, ${Math.round(k * 0.84)})`;
        } else {
          color = 'rgb(122, 148, 175)';
        }
        mapCtx.fillStyle = color;
        mapCtx.fillRect(px, py, pw, ph);
        emCtx.fillStyle = color;
        emCtx.fillRect(px, py, pw, ph);
      } else {
        mapCtx.fillStyle = '#141922';
        mapCtx.fillRect(px, py, pw, ph);
      }
    }
    mapCtx.fillStyle = '#0b0d11';
    mapCtx.fillRect(0, r * cellH, w, 2);
  }

  return {
    map: finalizeTexture(mapC, { repeatX: 1, repeatY: 1.5, srgb: true, anisotropy: 4 }),
    emissiveMap: finalizeTexture(emC, { repeatX: 1, repeatY: 1.5, srgb: true, anisotropy: 4 }),
  };
}

export function createDynamicScreens() {
  // 1. Podcast Audio Console OLED
  const [conC, conCtx] = makeCanvas(512, 320);
  const consoleTex = new THREE.CanvasTexture(conC);
  consoleTex.colorSpace = THREE.SRGBColorSpace;
  consoleTex.anisotropy = 8;

  // 2. Host Laptop Show Notes
  const [lapC, lapCtx] = makeCanvas(512, 320);
  const laptopTex = new THREE.CanvasTexture(lapC);
  laptopTex.colorSpace = THREE.SRGBColorSpace;
  laptopTex.anisotropy = 8;

  // 3. Cinema Camera Field Monitor
  const [monC, monCtx] = makeCanvas(384, 216);
  const monitorTex = new THREE.CanvasTexture(monC);
  monitorTex.colorSpace = THREE.SRGBColorSpace;
  monitorTex.anisotropy = 4;

  // Static draw for Laptop Screen
  function drawLaptop() {
    lapCtx.fillStyle = '#0d0f12';
    lapCtx.fillRect(0, 0, 512, 320);

    // Subtle top bar
    lapCtx.fillStyle = '#16191f';
    lapCtx.fillRect(0, 0, 512, 34);
    lapCtx.fillStyle = '#d4a36a';
    lapCtx.font = '600 13px monospace';
    lapCtx.fillText('STUDIO 04 // SHOW NOTES', 20, 22);
    lapCtx.fillStyle = '#6c737f';
    lapCtx.fillText('48KHZ · 24-BIT', 376, 22);

    // Episode Title
    lapCtx.fillStyle = '#e6e1d8';
    lapCtx.font = '600 22px sans-serif';
    lapCtx.fillText('EP. 042 — ARCHITECTURE OF SOUND', 20, 74);
    lapCtx.fillStyle = '#333842';
    lapCtx.fillRect(20, 90, 472, 1);

    // Rundown segments
    const items = [
      ['00:00', 'COLD OPEN — CONCRETE & SILENCE', true],
      ['11:20', 'ANALOG WARMTH IN DIGITAL ROOMS', false],
      ['24:45', 'MINIMALIST SPACE & CREATIVE FOCUS', false],
      ['38:10', 'CLOSING NOTES & LISTENER Q&A', false],
    ];
    items.forEach(([ts, title, active], idx) => {
      const y = 128 + idx * 38;
      lapCtx.fillStyle = active ? '#d4a36a' : '#656c78';
      lapCtx.font = '600 13px monospace';
      lapCtx.fillText(ts, 22, y);
      lapCtx.fillStyle = active ? '#f0ece4' : '#9aa1ad';
      lapCtx.font = '500 14px sans-serif';
      lapCtx.fillText(title, 82, y);
      if (active) {
        lapCtx.fillStyle = 'rgba(212,163,106,0.16)';
        lapCtx.fillRect(16, y - 18, 480, 26);
      }
    });

    // Bottom subtle progress rule
    lapCtx.fillStyle = '#20242b';
    lapCtx.fillRect(20, 286, 472, 4);
    lapCtx.fillStyle = '#d4a36a';
    lapCtx.fillRect(20, 286, 175, 4);
    laptopTex.needsUpdate = true;
  }
  drawLaptop();

  let lastDraw = -1;
  function update(time, isOnAir) {
    if (time - lastDraw < 0.085) return;
    lastDraw = time;

    // --- Update Console OLED ---
    conCtx.fillStyle = '#090b0d';
    conCtx.fillRect(0, 0, 512, 320);

    // Header
    conCtx.fillStyle = '#13161b';
    conCtx.fillRect(0, 0, 512, 42);
    conCtx.fillStyle = isOnAir ? '#e05a47' : '#69707d';
    conCtx.beginPath();
    conCtx.arc(26, 21, 5, 0, Math.PI * 2);
    conCtx.fill();

    conCtx.fillStyle = '#e7e2d9';
    conCtx.font = '600 15px monospace';
    conCtx.fillText(isOnAir ? 'REC' : 'STBY', 40, 26);

    const secsTotal = 42 * 60 + Math.floor(time);
    const mm = String(Math.floor(secsTotal / 60) % 60).padStart(2, '0');
    const ss = String(secsTotal % 60).padStart(2, '0');
    conCtx.fillStyle = '#d4a36a';
    conCtx.font = '600 18px monospace';
    conCtx.fillText(`00:${mm}:${ss}`, 196, 27);

    conCtx.fillStyle = '#737b88';
    conCtx.font = '500 13px monospace';
    conCtx.fillText('48k / 24b', 416, 26);

    // Waveform area
    conCtx.strokeStyle = '#1d222a';
    conCtx.lineWidth = 1;
    conCtx.strokeRect(18, 56, 476, 110);
    conCtx.beginPath();
    conCtx.moveTo(18, 111);
    conCtx.lineTo(494, 111);
    conCtx.stroke();

    conCtx.strokeStyle = isOnAir ? '#d4a36a' : '#4a505b';
    conCtx.lineWidth = 2;
    conCtx.beginPath();
    for (let x = 0; x <= 468; x += 4) {
      const t = time * 4.5 + x * 0.045;
      const env = isOnAir
        ? 0.35 + 0.65 * Math.abs(Math.sin(time * 1.9 + x * 0.015) * Math.cos(time * 0.7 - x * 0.008))
        : 0.06;
      const y = 111 + (Math.sin(t) * 0.6 + Math.sin(t * 2.7) * 0.4) * 38 * env;
      if (x === 0) conCtx.moveTo(22 + x, y);
      else conCtx.lineTo(22 + x, y);
    }
    conCtx.stroke();

    // Dual Stereo VU Meters
    const drawMeter = (label, y, phase) => {
      conCtx.fillStyle = '#9ba2ae';
      conCtx.font = '600 13px monospace';
      conCtx.fillText(label, 20, y + 14);
      const level = isOnAir
        ? 0.54 + 0.32 * Math.sin(time * 5.2 + phase) * Math.cos(time * 2.1 + phase)
        : 0.08;
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const sx = 92 + i * 16.5;
        const lit = i / segs < level;
        if (lit) {
          conCtx.fillStyle = i > 20 ? '#d95745' : i > 15 ? '#e0b068' : '#7ea88f';
        } else {
          conCtx.fillStyle = '#181c22';
        }
        conCtx.fillRect(sx, y, 12, 18);
      }
    };
    drawMeter('CH1', 184, 0.2);
    drawMeter('CH2', 214, 1.9);

    // Channel pills footer
    const pills = ['HOST -12dB', 'GUEST -14dB', 'COMP ON', 'HPF 80Hz'];
    pills.forEach((p, idx) => {
      const px = 18 + idx * 121;
      conCtx.fillStyle = idx < 2 ? '#1a1e24' : '#14171c';
      conCtx.fillRect(px, 256, 112, 42);
      conCtx.strokeStyle = idx === 0 ? '#d4a36a' : '#262b33';
      conCtx.strokeRect(px, 256, 112, 42);
      conCtx.fillStyle = idx < 2 ? '#e7e2d9' : '#8b929e';
      conCtx.font = '600 12px monospace';
      conCtx.fillText(p, px + 14, 281);
    });
    consoleTex.needsUpdate = true;

    // --- Update Cinema Camera Field Monitor ---
    monCtx.fillStyle = '#0e1116';
    monCtx.fillRect(0, 0, 384, 216);

    // Subtle simulated studio frame inside monitor
    const grad = monCtx.createLinearGradient(0, 0, 384, 216);
    grad.addColorStop(0, '#181d25');
    grad.addColorStop(0.55, '#2b241d');
    grad.addColorStop(1, '#101216');
    monCtx.fillStyle = grad;
    monCtx.fillRect(14, 24, 356, 166);

    // Silhouette framing guides
    monCtx.strokeStyle = 'rgba(255,255,255,0.16)';
    monCtx.lineWidth = 1;
    monCtx.strokeRect(44, 42, 296, 130);

    // Top telemetry
    monCtx.fillStyle = isOnAir ? '#e05340' : '#6e7682';
    monCtx.beginPath();
    monCtx.arc(24, 14, 4.5, 0, Math.PI * 2);
    monCtx.fill();
    monCtx.fillStyle = '#d9d5ce';
    monCtx.font = '600 11px monospace';
    monCtx.fillText(isOnAir ? 'REC  24.00P' : 'STBY 24.00P', 35, 18);
    monCtx.fillStyle = '#9aa1ad';
    monCtx.fillText('180°  ISO800  F2.0', 225, 18);

    // Bottom audio level bar
    const lLvl = isOnAir ? 48 + Math.sin(time * 6.4) * 28 : 10;
    const rLvl = isOnAir ? 44 + Math.cos(time * 5.8) * 26 : 10;
    monCtx.fillStyle = '#20242c';
    monCtx.fillRect(16, 198, 120, 4);
    monCtx.fillRect(16, 205, 120, 4);
    monCtx.fillStyle = '#8cb69c';
    monCtx.fillRect(16, 198, lLvl, 4);
    monCtx.fillRect(16, 205, rLvl, 4);

    monCtx.fillStyle = '#d4a36a';
    monCtx.fillText('RAW 4K', 318, 206);
    monitorTex.needsUpdate = true;
  }

  update(0, true);
  return { consoleTex, laptopTex, monitorTex, update };
}
