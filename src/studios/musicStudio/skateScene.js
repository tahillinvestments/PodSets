import { sampleFormation, alignedLaneS } from './skateFormation.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getSharedDracoLoader } from '../../scene/draco.js';
import { buildQuadSkateMesh } from './skateModel.js';
import {
  settleWeight,
  captureSkaterFootAnchors,
  groundSkaterToLowestFoot,
  applyWorldPelvisIsolation,
  computeFlatFootCompensation,
} from './skaterMechanics.js';

// =============================================================================
// SKATE MODE — Urban Cinematic American Roller Skating Rink
// Classic oval honey-maple floor + urban architectural atmosphere, beat-locked
// synchronized outer crew (user front-and-center + 5 stylish streetwear skaters),
// 28 slower inner-rink casual skaters, physics-grounded push-off / stride /
// shuffle / backward-pivot / crossover / T-stop mechanics, and a 9-shot
// music-video / action cinematic cut director.
// =============================================================================

const STRAIGHT_LEN = 72.0;
const HALF_STRAIGHT = STRAIGHT_LEN * 0.5;
const RINK_OUTER_R = 11.4;
const OUTER_LANE_LINE_R = 7.55;
const USER_LANE_R = 9.15;
const FREE_SKATE_MAX_R = RINK_OUTER_R - 0.58;
const SKATE_HEIGHT = 0.085;
const WHEEL_RADIUS = 0.031;

// 5 curated roller rink lighting themes + Auto mode that cycles all 5 (cycled with [L] or quick-menu button)
const RINK_LIGHT_THEMES = [
  {
    key: 'neonJam',
    label: 'Neon Jam',
    swatch: '#ff2e93',
    primary: '#ff2e93',
    secondary: '#26e6ff',
    accent: '#ffb83a',
    bgColor: '#0e0b18',
    fogColor: '#120e20',
    hemiSky: '#7e6cb8',
    hemiGround: '#593d24',
    hemiInt: 1.38,
    keyColor: '#ffe4c4',
    keyInt: 2.15,
    fillColor: '#9ec5ff',
    fillInt: 0.95,
    apronS: 24,
    apronN: 22,
    spotA: '#ff2e93',
    spotB: '#26e6ff',
    spotC: '#ffb83a',
    spotD: '#b44cff',
    ledColor: '#ff2e93',
    railGlow: '#26e6ff',
    discoDotA: '#ff5cad',
    discoDotB: '#4ceeff',
    discoDotC: '#ffd666',
    woodTint: '#f7d8af',
    exposure: 1.12,
    wheelRim: '#26e6ff',
    cosmic: false,
  },
  {
    key: 'goldenMaple',
    label: 'Golden Maple',
    swatch: '#ffb83a',
    primary: '#ffb83a',
    secondary: '#ff7b29',
    accent: '#fff0d6',
    bgColor: '#140d08',
    fogColor: '#1c120b',
    hemiSky: '#c49b6c',
    hemiGround: '#5c3b1e',
    hemiInt: 1.48,
    keyColor: '#ffe7c4',
    keyInt: 2.35,
    fillColor: '#ffd1a3',
    fillInt: 0.95,
    apronS: 26,
    apronN: 22,
    spotA: '#ffae34',
    spotB: '#ff7b29',
    spotC: '#ffe099',
    spotD: '#e85d38',
    ledColor: '#ff9f2e',
    railGlow: '#ffd26b',
    discoDotA: '#ffeba8',
    discoDotB: '#ffb642',
    discoDotC: '#ff8a3d',
    woodTint: '#ffe3bc',
    exposure: 1.14,
    wheelRim: '#ffb83a',
    cosmic: false,
  },
  {
    key: 'midnightUv',
    label: 'Midnight UV',
    swatch: '#8b5cf6',
    primary: '#8b5cf6',
    secondary: '#38d9f5',
    accent: '#f43f5e',
    bgColor: '#090717',
    fogColor: '#0f0c24',
    hemiSky: '#6855b8',
    hemiGround: '#2f2042',
    hemiInt: 1.28,
    keyColor: '#dfd4ff',
    keyInt: 1.95,
    fillColor: '#7be3ff',
    fillInt: 0.95,
    apronS: 18,
    apronN: 18,
    spotA: '#8b5cf6',
    spotB: '#38d9f5',
    spotC: '#f43f5e',
    spotD: '#6366f1',
    ledColor: '#8b5cf6',
    railGlow: '#38d9f5',
    discoDotA: '#b69eff',
    discoDotB: '#5ce3ff',
    discoDotC: '#ff7a92',
    woodTint: '#e3d5f0',
    exposure: 1.14,
    wheelRim: '#a78bfa',
    cosmic: false,
  },
  {
    key: 'crimsonHeat',
    label: 'Crimson Heat',
    swatch: '#e63946',
    primary: '#e63946',
    secondary: '#ff7b29',
    accent: '#fbbf24',
    bgColor: '#13090b',
    fogColor: '#1a0c0e',
    hemiSky: '#9c5a5a',
    hemiGround: '#4a261c',
    hemiInt: 1.32,
    keyColor: '#ffd9c8',
    keyInt: 2.15,
    fillColor: '#ffae85',
    fillInt: 0.88,
    apronS: 20,
    apronN: 18,
    spotA: '#e63946',
    spotB: '#ff7b29',
    spotC: '#fbbf24',
    spotD: '#ff2b56',
    ledColor: '#e63946',
    railGlow: '#ff7b29',
    discoDotA: '#ff5c69',
    discoDotB: '#ffa04d',
    discoDotC: '#ffdc73',
    woodTint: '#f5d2b5',
    exposure: 1.12,
    wheelRim: '#ff4d5a',
    cosmic: false,
  },
  {
    key: 'cosmic',
    label: 'Cosmic',
    swatch: '#00f0ff',
    primary: '#ff1f8f',
    secondary: '#00f0ff',
    accent: '#a855f7',
    bgColor: '#020206',
    fogColor: '#03030a',
    hemiSky: '#2a1858',
    hemiGround: '#0d0914',
    hemiInt: 0.14,
    keyColor: '#a8c7ff',
    keyInt: 0.22,
    fillColor: '#8b5cf6',
    fillInt: 0.10,
    apronS: 2.5,
    apronN: 2.5,
    spotA: '#00f0ff',
    spotB: '#ff1f8f',
    spotC: '#a855f7',
    spotD: '#ffe066',
    ledColor: '#ff1f8f',
    railGlow: '#00f0ff',
    discoDotA: '#00f0ff',
    discoDotB: '#ff2ea6',
    discoDotC: '#fff2a6',
    woodTint: '#596387',
    exposure: 1.24,
    wheelRim: '#00f0ff',
    cosmic: true,
    ledFloor: false,
  },
  {
    key: 'ledFloor',
    label: 'LED Floor',
    swatch: '#00e5ff',
    primary: '#00e5ff',
    secondary: '#ff2e93',
    accent: '#c8a951',
    bgColor: '#03040a',
    fogColor: '#04060f',
    hemiSky: '#1c2444',
    hemiGround: '#08090f',
    hemiInt: 0.28,
    keyColor: '#b7d4ff',
    keyInt: 0.42,
    fillColor: '#4a7fc1',
    fillInt: 0.22,
    apronS: 5.0,
    apronN: 4.5,
    spotA: '#00e5ff',
    spotB: '#ff2e93',
    spotC: '#c8a951',
    spotD: '#38bdf8',
    ledColor: '#00e5ff',
    railGlow: '#ff2e93',
    discoDotA: '#00e5ff',
    discoDotB: '#ff2e93',
    discoDotC: '#ffe082',
    woodTint: '#161a26',
    exposure: 1.22,
    wheelRim: '#00e5ff',
    cosmic: false,
    ledFloor: true,
  },
];

const AUTO_MODE_LABEL = 'Auto';
const AUTO_CYCLE_SECONDS = 14.0;
const AUTO_BLEND_SECONDS = 1.6;
const TOTAL_THEME_SLOTS = RINK_LIGHT_THEMES.length + 1; // last slot = Auto

// =============================================================================
// EXACT ARC-LENGTH COUNTER-CLOCKWISE OVAL TRACK MATH
// =============================================================================
function ovalPerimeter(laneR) {
  return 2 * STRAIGHT_LEN + 2 * Math.PI * laneR;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sampleOval(sRaw, laneR, out = {}) {
  const arcLen = Math.PI * laneR;
  const total = 2 * STRAIGHT_LEN + 2 * arcLen;
  const s = ((sRaw % total) + total) % total;

  let x = 0;
  let z = 0;
  let tx = 1;
  let tz = 0;
  let ix = 0;
  let iz = -1;
  let curvature = 0;
  let onTurn = false;
  const ramp = 1.6;

  if (s < STRAIGHT_LEN) {
    // Segment 0: South straightaway going +X at z = +laneR
    x = -HALF_STRAIGHT + s;
    z = laneR;
    tx = 1;
    tz = 0;
    ix = 0;
    iz = -1;
    const distFromEnd = Math.min(s, STRAIGHT_LEN - s);
    curvature = (1 - smoothstep(0, ramp, distFromEnd)) * (0.5 / laneR);
  } else if (s < STRAIGHT_LEN + arcLen) {
    // Segment 1: East turn centered at (+HALF_STRAIGHT, 0), theta: +PI/2 -> -PI/2
    const u = s - STRAIGHT_LEN;
    const theta = Math.PI * 0.5 - u / laneR;
    x = HALF_STRAIGHT + Math.cos(theta) * laneR;
    z = Math.sin(theta) * laneR;
    tx = Math.sin(theta);
    tz = -Math.cos(theta);
    ix = -Math.cos(theta);
    iz = -Math.sin(theta);
    onTurn = true;
    const distFromEnd = Math.min(u, arcLen - u);
    const blend = smoothstep(0, ramp, distFromEnd);
    curvature = (0.5 + 0.5 * blend) / laneR;
  } else if (s < 2 * STRAIGHT_LEN + arcLen) {
    // Segment 2: North straightaway going -X at z = -laneR
    const u = s - (STRAIGHT_LEN + arcLen);
    x = HALF_STRAIGHT - u;
    z = -laneR;
    tx = -1;
    tz = 0;
    ix = 0;
    iz = 1;
    const distFromEnd = Math.min(u, STRAIGHT_LEN - u);
    curvature = (1 - smoothstep(0, ramp, distFromEnd)) * (0.5 / laneR);
  } else {
    // Segment 3: West turn centered at (-HALF_STRAIGHT, 0), theta: -PI/2 -> -3*PI/2
    const u = s - (2 * STRAIGHT_LEN + arcLen);
    const theta = -Math.PI * 0.5 - u / laneR;
    x = -HALF_STRAIGHT + Math.cos(theta) * laneR;
    z = Math.sin(theta) * laneR;
    tx = Math.sin(theta);
    tz = -Math.cos(theta);
    ix = -Math.cos(theta);
    iz = -Math.sin(theta);
    onTurn = true;
    const distFromEnd = Math.min(u, arcLen - u);
    const blend = smoothstep(0, ramp, distFromEnd);
    curvature = (0.5 + 0.5 * blend) / laneR;
  }

  out.x = x;
  out.z = z;
  out.tangentX = tx;
  out.tangentZ = tz;
  out.inwardX = ix;
  out.inwardZ = iz;
  out.headingY = Math.atan2(tx, tz);
  out.curvature = curvature;
  out.onTurn = onTurn;
  out.totalLen = total;
  return out;
}

// Exact oval SDF distance & outward normal from the rink centerline segment [-HALF_STRAIGHT, +HALF_STRAIGHT] on Z=0
function sampleOvalSdf(x, z, out = {}) {
  const cx = Math.max(-HALF_STRAIGHT, Math.min(HALF_STRAIGHT, x));
  const dx = x - cx;
  const dz = z;
  const r = Math.hypot(dx, dz);
  if (r > 1e-5) {
    out.r = r;
    out.nx = dx / r;
    out.nz = dz / r;
  } else {
    out.r = 0;
    out.nx = 0;
    out.nz = 1;
  }
  out.cx = cx;
  return out;
}

// =============================================================================
// PROCEDURAL TEXTURES: MAPLE FLOOR, MEDALLION, MURALS, DISCO DOTS, DJ EQ
// =============================================================================
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function createMapleFloorTextures() {
  const size = 1024;
  const [cColor, ctx] = makeCanvas(size, size);
  const [cRough, rCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#cf9452';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, size, size);

  const plankH = 26;
  const rows = Math.ceil(size / plankH);
  for (let r = 0; r < rows; r++) {
    const y = r * plankH;
    const offset = (r * 137) % 240;
    let x = -offset;
    while (x < size) {
      const w = 135 + ((r * 53 + x * 17) % 160);
      const tone = ((r * 29 + Math.round(x) * 11) % 38) - 19;
      const cr = Math.min(242, Math.max(158, 212 + tone));
      const cg = Math.min(198, Math.max(114, 156 + Math.round(tone * 0.85)));
      const cb = Math.min(132, Math.max(60, 92 + Math.round(tone * 0.6)));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(x, y, w, plankH);

      // Rich organic wood grain ribbons
      ctx.strokeStyle = `rgba(${cr - 32},${cg - 26},${cb - 20},0.32)`;
      ctx.lineWidth = 1.1;
      for (let g = 4; g < plankH; g += 5) {
        ctx.beginPath();
        ctx.moveTo(x, y + g);
        ctx.bezierCurveTo(
          x + w * 0.35,
          y + g + (((r + g) % 3) - 1) * 1.5,
          x + w * 0.68,
          y + g - (((r + g) % 3) - 1) * 1.3,
          x + w,
          y + g
        );
        ctx.stroke();
      }

      // Glossy urethane roughness variation per plank
      const rv = 36 + ((r * 19 + Math.round(x) * 7) % 26);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, w, plankH);

      // Tight maple plank joints
      ctx.strokeStyle = 'rgba(72, 42, 16, 0.36)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, plankH);
      rCtx.strokeStyle = '#686868';
      rCtx.strokeRect(x, y, w, plankH);

      x += w;
    }
  }

  const albedo = new THREE.CanvasTexture(cColor);
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1, 1);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const rough = new THREE.CanvasTexture(cRough);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(1, 1);
  rough.colorSpace = THREE.NoColorSpace;

  return { albedo, rough };
}

function createWoodSlatTexture() {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#141118';
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    const shade = ((x * 7) % 18) - 9;
    ctx.fillStyle = `rgb(${94 + shade},${62 + Math.round(shade * 0.7)},${38 + Math.round(shade * 0.5)})`;
    ctx.fillRect(x + 2, 0, 11, 256);
    ctx.fillStyle = 'rgba(255,214,160,0.08)';
    ctx.fillRect(x + 2, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDiscoDotTexture() {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.32, 'rgba(255, 255, 255, 0.85)');
  g.addColorStop(0.65, 'rgba(255, 255, 255, 0.22)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function drawCenterMedallion(ctx, size, logoImg) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  const s = size / 1024;
  ctx.scale(s, s);

  // Outer inlaid maple striping rings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 486, 0, Math.PI * 2);
  ctx.stroke();

  // Metallic gold brushed outer ring
  const goldRing = ctx.createLinearGradient(-440, -440, 440, 440);
  goldRing.addColorStop(0.0, '#fff0b3');
  goldRing.addColorStop(0.3, '#e6b850');
  goldRing.addColorStop(0.65, '#b68324');
  goldRing.addColorStop(1.0, '#f7d87c');
  ctx.strokeStyle = goldRing;
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(0, 0, 446, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp inner obsidian circle housing the official HV Music emblem
  const bg = ctx.createRadialGradient(0, 0, 40, 0, 0, 424);
  bg.addColorStop(0, '#14161e');
  bg.addColorStop(1, '#08090d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, 424, 0, Math.PI * 2);
  ctx.fill();

  // Clip cleanly inside circular inlay so zero square edges appear on maple floor
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 412, 0, Math.PI * 2);
  ctx.clip();

  if (logoImg) {
    // Draw the official HV Music emblem (./icon-512.png) centered to fill the circular inlay cleanly (logo only, no text)
    const drawSize = 1040;
    ctx.drawImage(logoImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  } else {
    // Instant high-res vector fallback matching ./icon-512.png until image loads
    const gold = ctx.createLinearGradient(-340, -340, 340, 340);
    gold.addColorStop(0, '#ffeaa0');
    gold.addColorStop(0.32, '#e2b653');
    gold.addColorStop(0.6, '#b8872b');
    gold.addColorStop(1, '#f0cc72');

    ctx.strokeStyle = gold;
    ctx.lineWidth = 38;
    ctx.beginPath();
    ctx.arc(0, 0, 326, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = gold;
    ctx.fillRect(-185, -204, 60, 408);
    ctx.fillRect(88, -230, 60, 460);
    ctx.fillRect(-132, -78, 228, 50);
    ctx.fillRect(-132, 24, 228, 50);

    ctx.beginPath();
    ctx.ellipse(192, 114, 38, 26, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(216, -66, 20, 178);
    ctx.beginPath();
    ctx.moveTo(216, -66);
    ctx.quadraticCurveTo(296, -18, 276, 66);
    ctx.quadraticCurveTo(264, 4, 216, -20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle recessed inner specular ring (logo only — no text)
  ctx.strokeStyle = 'rgba(255, 232, 166, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 412, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function createCenterMedallionTexture() {
  const size = 1024;
  const [c, ctx] = makeCanvas(size, size);
  drawCenterMedallion(ctx, size, null);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  // Upgrade to the exact official HV Music logo emblem (./icon-512.png) once loaded
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawCenterMedallion(ctx, size, img);
      tex.needsUpdate = true;
    };
    img.src = './icon-512.png';
  } catch (_) {}

  return tex;
}

function createUrbanMuralTexture(title, accentA, accentB) {
  const [c, ctx] = makeCanvas(640, 256);
  const bg = ctx.createLinearGradient(0, 0, 640, 256);
  bg.addColorStop(0, '#161322');
  bg.addColorStop(1, '#231b30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 256);

  // Subtle architectural concrete block grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 640; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
  }

  // Bold geometric diagonal paint slashes (urban rink mural vibe)
  ctx.fillStyle = accentA;
  ctx.globalAlpha = 0.28;
  ctx.beginPath(); ctx.moveTo(0, 210); ctx.lineTo(290, 0); ctx.lineTo(390, 0); ctx.lineTo(95, 256); ctx.closePath(); ctx.fill();
  ctx.fillStyle = accentB;
  ctx.beginPath(); ctx.moveTo(260, 256); ctx.lineTo(540, 0); ctx.lineTo(640, 0); ctx.lineTo(380, 256); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;

  // Stylized graphic ring motif
  ctx.strokeStyle = accentB;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(110, 128, 66, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(110, 128, 48, 0, Math.PI * 2); ctx.stroke();

  // Crisp editorial stencil typography
  ctx.fillStyle = '#f8f5ef';
  ctx.font = '900 66px "Arial Black", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 200, 118);

  ctx.fillStyle = accentA;
  ctx.font = '700 20px ui-monospace, Menlo, monospace';
  ctx.fillText('LATE NIGHT RHYTHM · STUDIO 05', 202, 168);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeonSignTexture(text, colorHex, subText = '') {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.clearRect(0, 0, 512, 160);
  ctx.fillStyle = 'rgba(14, 11, 22, 0.90)';
  ctx.fillRect(8, 8, 496, 144);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 484, 132);

  ctx.save();
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px "Trebuchet MS", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, subText ? 68 : 84);
  ctx.restore();

  if (subText) {
    ctx.fillStyle = colorHex;
    ctx.font = '700 22px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(subText, 256, 122);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDjEqDisplay() {
  const [c, ctx] = makeCanvas(512, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function update(now, title, bpm, telemetry, theme) {
    ctx.fillStyle = '#0a0812';
    ctx.fillRect(0, 0, 512, 192);

    const playing = Boolean(telemetry?.playing);
    const beatPulse = playing ? telemetry.beatPulse || 0 : 0;
    const bars = 24;
    const barW = 15;
    const gap = 5;
    const startX = (512 - (bars * barW + (bars - 1) * gap)) * 0.5;
    const baseY = 148;

    const grad = ctx.createLinearGradient(0, 32, 0, baseY);
    grad.addColorStop(0, theme.accent);
    grad.addColorStop(0.45, theme.secondary);
    grad.addColorStop(1, theme.primary);

    for (let i = 0; i < bars; i++) {
      const band = telemetry?.bands24?.[i] ?? 0;
      const idleWave = 0.08 + 0.04 * Math.sin(now * 2.2 + i * 0.5);
      const val = playing ? Math.max(0.08, Math.min(1, band + beatPulse * 0.25)) : idleWave;
      const h = Math.round(val * 102);
      ctx.fillStyle = grad;
      ctx.fillRect(startX + i * (barW + gap), baseY - h, barW, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(startX + i * (barW + gap), baseY - h - 4, barW, 3);
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'left';
    const label = (title || 'ROLL & BOUNCE').slice(0, 26);
    ctx.fillText(label, 22, 28);

    ctx.fillStyle = theme.secondary;
    ctx.textAlign = 'right';
    ctx.fillText(playing ? `${Math.round(bpm || 120)} BPM · LIVE` : 'PAUSED', 490, 28);

    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = '600 13px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RHYTHM SESSION · SHUFFLE & JAM', 256, 174);

    tex.needsUpdate = true;
  }

  return { tex, update };
}

function createOvalShape(halfStraight, radius, segsPerTurn = 48) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfStraight, radius);
  for (let i = 1; i <= segsPerTurn; i++) {
    const a = Math.PI * 0.5 + (i / segsPerTurn) * Math.PI;
    shape.lineTo(-halfStraight + Math.cos(a) * radius, Math.sin(a) * radius);
  }
  shape.lineTo(halfStraight, -radius);
  for (let i = 1; i <= segsPerTurn; i++) {
    const a = -Math.PI * 0.5 + (i / segsPerTurn) * Math.PI;
    shape.lineTo(halfStraight + Math.cos(a) * radius, Math.sin(a) * radius);
  }
  shape.closePath();
  return shape;
}

function createOvalPathPoints(halfStraight, radius, segsPerTurn = 40) {
  const pts = [];
  const straightSegs = 8;
  for (let i = 0; i < straightSegs; i++) {
    const t = i / straightSegs;
    pts.push(new THREE.Vector2(-halfStraight + t * halfStraight * 2, radius));
  }
  for (let i = 0; i < segsPerTurn; i++) {
    const a = Math.PI * 0.5 - (i / segsPerTurn) * Math.PI;
    pts.push(new THREE.Vector2(halfStraight + Math.cos(a) * radius, Math.sin(a) * radius));
  }
  for (let i = 0; i < straightSegs; i++) {
    const t = i / straightSegs;
    pts.push(new THREE.Vector2(halfStraight - t * halfStraight * 2, -radius));
  }
  for (let i = 0; i < segsPerTurn; i++) {
    const a = -Math.PI * 0.5 - (i / segsPerTurn) * Math.PI;
    pts.push(new THREE.Vector2(-halfStraight + Math.cos(a) * radius, Math.sin(a) * radius));
  }
  return pts;
}

function createContactShadowTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// =============================================================================
// VOLUMETRIC SPOTLIGHT CONE SHADER
// =============================================================================
function createVolumetricBeam(colorHex) {
  const geo = new THREE.CylinderGeometry(0.18, 3.8, 10.6, 24, 1, true);
  geo.translate(0, -5.3, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.085 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.35);
        float fade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
        gl_FragColor = vec4(uColor, edge * fade * uOpacity);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// =============================================================================
// URBAN STYLIZED ROLLER SKATER BUILDER (CREW & INNER-RINK CAST)
// Sculpted varsity jackets, hoodies, puffer vests, cargo/track pants, chains,
// realistic urban hair/headwear, and detailed high-top suede quad skates.
// Exact same joint hierarchy & proportions as character.js!
// =============================================================================
function buildNpcSkater(cfg, shadowTex) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.58, metalness: 0.04 });
  const topMat = new THREE.MeshStandardMaterial({ color: cfg.top, roughness: 0.72, metalness: 0.06 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: cfg.sleeve || cfg.top, roughness: 0.70, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.52, metalness: 0.16 });
  const pantMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.80, metalness: 0.05 });
  const ribMat = new THREE.MeshStandardMaterial({ color: cfg.rib || cfg.accent, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair || 0x1a1514, roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: cfg.boot || 0xf4f4f6, roughness: 0.46, metalness: 0.08 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ec, roughness: 0.82 });
  const metalMat = new THREE.MeshStandardMaterial({ color: cfg.goldChain ? 0xe5c158 : 0xdbe2ea, metalness: 0.92, roughness: 0.18 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: cfg.wheelRim,
    emissive: cfg.wheelRim,
    emissiveIntensity: cfg.isCrew ? 0.95 : 0.48,
    roughness: 0.25,
  });

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.02),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  root.add(shadow);

  const rig = new THREE.Group();
  rig.scale.setScalar(cfg.heightScale || 1.0);
  rig.position.y = SKATE_HEIGHT;
  root.add(rig);

  // Pelvis at y = 0.92 (exact match to character.js!)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  rig.add(pelvis);

  const hipsMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.11, 6, 12), pantMat);
  hipsMesh.rotation.z = Math.PI / 2;
  hipsMesh.scale.set(1.0, 1.0, 0.88);
  hipsMesh.position.y = 0.025;
  hipsMesh.castShadow = true;
  pelvis.add(hipsMesh);

  // Spine & sculpted streetwear torso (bomber / hoodie / varsity)
  const spine = new THREE.Group();
  spine.position.set(0, 0.10, 0);
  pelvis.add(spine);

  const waistBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.150, 0.055, 16), ribMat);
  waistBand.scale.set(1.08, 1.0, 0.72);
  waistBand.position.y = 0.022;
  spine.add(waistBand);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.154, 0.39, 16), topMat);
  chestMesh.scale.set(1.08, 1.0, 0.70);
  chestMesh.position.y = 0.22;
  chestMesh.castShadow = true;
  spine.add(chestMesh);

  // Varsity / hoodie front seam & accent trim
  if (cfg.style === 'varsity') {
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.38, 0.018), accentMat);
    placket.position.set(0, 0.22, 0.122);
    spine.add(placket);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.014), accentMat);
    patch.position.set(0.092, 0.30, 0.122);
    spine.add(patch);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 8, 18), ribMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.425, 0);
    spine.add(collar);
  } else if (cfg.style === 'hoodie') {
    const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.036, 8, 16), topMat);
    hoodCollar.rotation.x = Math.PI / 2 + 0.18;
    hoodCollar.position.set(0, 0.43, -0.022);
    spine.add(hoodCollar);
    const kangaroo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.03), accentMat);
    kangaroo.position.set(0, 0.13, 0.112);
    spine.add(kangaroo);
    for (const dx of [-0.045, 0.045]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6), soleMat);
      cord.position.set(dx, 0.33, 0.126);
      spine.add(cord);
    }
  } else {
    // Puffer / utility chest stripe & angled pockets
    for (let i = 0; i < 3; i++) {
      const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.182 - i * 0.006, 0.180 - i * 0.006, 0.092, 16), i === 1 ? accentMat : topMat);
      baffle.scale.set(1.08, 1.0, 0.74);
      baffle.position.y = 0.13 + i * 0.115;
      spine.add(baffle);
    }
  }

  // Cuban / iced chain necklace
  if (cfg.chain) {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.009, 8, 20), metalMat);
    chain.rotation.x = Math.PI / 2 + 0.45;
    chain.position.set(0, 0.39, 0.035);
    spine.add(chain);
    const pendant = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.010), metalMat);
    pendant.position.set(0, 0.315, 0.128);
    spine.add(pendant);
  }

  // Neck & sculpted head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.058, 0.095, 12), skinMat);
  neck.position.y = 0.47;
  spine.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.57, 0);
  spine.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.08, 1.00);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.056, 0.068, 12), skinMat);
  jaw.scale.set(1.0, 1.0, 0.92);
  jaw.position.set(0, -0.062, 0.016);
  head.add(jaw);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.72);
    ear.position.set(sx * 0.102, 0.002, -0.005);
    head.add(ear);
    if (cfg.hoops) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 6, 12), metalMat);
      hoop.position.set(sx * 0.106, -0.025, 0.002);
      hoop.rotation.y = Math.PI / 2;
      head.add(hoop);
    }
  }

  // Nose & stylized brow line for crisp face readability under rink lights
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.028), skinMat);
  nose.position.set(0, -0.004, 0.106);
  head.add(nose);

  // Urban hair & headwear options
  if (cfg.hat === 'cap') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), accentMat);
    crown.position.set(0, 0.026, 0);
    head.add(crown);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.015, 0.125), accentMat);
    brim.position.set(0, 0.040, cfg.capBack ? -0.116 : 0.116);
    brim.rotation.x = cfg.capBack ? -0.10 : 0.10;
    head.add(brim);
  } else if (cfg.hat === 'beanie') {
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.60), accentMat);
    beanie.position.set(0, 0.030, -0.004);
    head.add(beanie);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.024, 8, 18), ribMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.042, 0);
    head.add(cuff);
  } else if (cfg.hat === 'afro') {
    const afro = new THREE.Mesh(new THREE.SphereGeometry(0.146, 14, 12), hairMat);
    afro.position.set(0, 0.060, -0.016);
    head.add(afro);
  } else if (cfg.hat === 'locs') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.114, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    cap.position.y = 0.024;
    head.add(cap);
    for (let i = 0; i < 8; i++) {
      const a = -1.2 + (i / 7) * 2.4;
      const loc = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.24, 8), hairMat);
      loc.position.set(Math.sin(a) * 0.095, -0.04, -Math.cos(a) * 0.092 - 0.01);
      loc.rotation.x = 0.18;
      head.add(loc);
    }
  } else if (cfg.hat === 'durag') {
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), accentMat);
    wrap.position.set(0, 0.022, 0);
    head.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.18, 0.018), accentMat);
    tail.position.set(0, -0.075, -0.105);
    tail.rotation.x = 0.22;
    head.add(tail);
  } else {
    // Crisp urban fade
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.113, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    hair.position.set(0, 0.032, -0.008);
    head.add(hair);
  }

  // Sleek wrap/aviator shades
  if (cfg.shades) {
    const shadesMat = new THREE.MeshStandardMaterial({ color: 0x10131c, metalness: 0.90, roughness: 0.12 });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.034, 0.034), shadesMat);
    shades.position.set(0, 0.016, 0.098);
    head.add(shades);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.007, 0.018), metalMat);
    brow.position.set(0, 0.032, 0.112);
    head.add(brow);
  }

  // Sculpted articulated arms with shoulder/elbow spheres & ribbed cuffs
  const buildArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.388, 0);
    spine.add(shoulder);

    const delt = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), sleeveMat);
    shoulder.add(delt);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.052, 0.26, 12), sleeveMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const eBall = new THREE.Mesh(new THREE.SphereGeometry(0.050, 10, 8), sleeveMat);
    elbow.add(eBall);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.041, 0.23, 12), cfg.shortSleeve ? skinMat : sleeveMat);
    fore.position.y = -0.115;
    fore.castShadow = true;
    elbow.add(fore);

    if (!cfg.shortSleeve) {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.041, 0.032, 12), ribMat);
      cuff.position.y = -0.22;
      elbow.add(cuff);
    }

    const hand = new THREE.Group();
    hand.position.set(0, -0.255, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.048, 6, 8), skinMat);
    palm.scale.set(0.85, 1.0, 1.05);
    palm.position.y = -0.028;
    hand.add(palm);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Tapered baggy cargo / track pants + high-top suede quad skates
  const wheels = [];
  const buildLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.102, -0.015, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.40, 12), pantMat);
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    hip.add(thigh);

    if (cfg.cargo) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.13, 0.11), pantMat);
      pocket.position.set(side * 0.072, -0.20, 0.0);
      hip.add(pocket);
    }
    if (cfg.trackStripe) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.39, 0.028), accentMat);
      stripe.position.set(side * 0.074, -0.20, 0);
      hip.add(stripe);
    }

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const kBall = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), pantMat);
    knee.add(kBall);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.056, 0.365, 12), pantMat);
    shin.position.y = -0.182;
    shin.castShadow = true;
    knee.add(shin);

    if (cfg.trackStripe) {
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.35, 0.024), accentMat);
      stripeL.position.set(side * 0.060, -0.18, 0);
      knee.add(stripeL);
    }

    const ankleCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.058, 0.038, 12), pantMat);
    ankleCuff.position.y = -0.345;
    knee.add(ankleCuff);

    const foot = new THREE.Group();
    foot.position.set(0, -0.365, 0);
    knee.add(foot);

    const skateObj = buildQuadSkateMesh(bootMat, accentMat, rimMat, soleMat);
    foot.add(skateObj.group);
    wheels.push(...skateObj.wheels);

    return { hip, knee, foot };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    root,
    rig,
    pelvis,
    spine,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    wheels,
    rimMat,
    shadow,
  };
}

function applyPoseToNpc(npc, p) {
  if (npc.isGlb) {
    // Reset Eulers each frame so restQuat never compounds
    const { pelvis, spine, head, leftArm, rightArm, leftLeg, rightLeg } = npc;
    const allJoints = [
      pelvis, spine, head,
      leftArm.shoulder, leftArm.elbow, leftArm.hand,
      rightArm.shoulder, rightArm.elbow, rightArm.hand,
      leftLeg.hip, leftLeg.knee, leftLeg.foot,
      rightLeg.hip, rightLeg.knee, rightLeg.foot,
    ];
    for (const j of allJoints) if (j) j.rotation.set(0, 0, 0);

    pelvis.position.set(
      pelvis.userData.restPos.x,
      pelvis.userData.restPos.y + (p.pelvisYOffset || 0),
      pelvis.userData.restPos.z + (p.pelvisZ || 0)
    );
    // Keep torso/spine/arm ranges natural & fabric-safe for puffy Meshy hoodies & vests
    // Shape lateral pelvis roll with OurWorld's hold-and-shift settle curve & stabilize head horizon
    const pelvisRotX = (p.pelvisRotX || 0) * 0.65;
    const pelvisRotY = (p.pelvisRotY || 0) * 0.60;
    const pelvisRotZ = settleWeight((p.pelvisRotZ || 0) * 0.68, 0.16, 1.85);
    pelvis.rotation.set(pelvisRotX, pelvisRotY, pelvisRotZ);
    spine.rotation.set((p.spineRotX || 0) * 0.52, (p.spineRotY || 0) * 0.55, (p.spineRotZ || 0) * 0.50);
    // Limit head twist on skinned GLBs & stabilize roll (headZ * 0.30) like OurWorld dance studio
    head.rotation.set(
      THREE.MathUtils.clamp((p.headRotX || 0) * 0.8, -0.3, 0.3),
      THREE.MathUtils.clamp((p.headRotY || 0) * 0.55, -0.32, 0.32),
      THREE.MathUtils.clamp((p.headRotZ || 0) * 0.32, -0.12, 0.12)
    );

    // Isolate legs cleanly in character space before restQuat conversion
    // (avoids 180° flip caused by stale parent world matrices on skater GLBs)
    const hipIsoX = -pelvisRotX * 0.42;
    const hipIsoZ = -pelvisRotZ * 0.55;
    const lHipX = (p.lHipX || 0) * 0.78 + hipIsoX;
    const lKneeX = (p.lKneeX || 0) * 0.80;
    const rHipX = (p.rHipX || 0) * 0.78 + hipIsoX;
    const rKneeX = (p.rKneeX || 0) * 0.80;

    leftLeg.hip.rotation.set(lHipX, (p.lHipY || 0) * 0.72, (p.lHipZ || 0) * 0.75 + hipIsoZ);
    leftLeg.knee.rotation.set(lKneeX, 0, 0);
    leftLeg.foot.rotation.set(
      computeFlatFootCompensation(pelvisRotX, lHipX, lKneeX, (p.lFootX || 0) * 0.75, 0.42),
      (p.lFootY || 0) * 0.65,
      (p.lFootZ || 0) * 0.75
    );

    rightLeg.hip.rotation.set(rHipX, (p.rHipY || 0) * 0.72, (p.rHipZ || 0) * 0.75 + hipIsoZ);
    rightLeg.knee.rotation.set(rKneeX, 0, 0);
    rightLeg.foot.rotation.set(
      computeFlatFootCompensation(pelvisRotX, rHipX, rKneeX, (p.rFootX || 0) * 0.75, 0.42),
      (p.rFootY || 0) * 0.65,
      (p.rFootZ || 0) * 0.75
    );

    // Relaxed natural skating arm swing (keeps sleeves clear of hoodie torso & prevents armpit/forearm spikes)
    leftArm.shoulder.rotation.set((p.lShX || 0) * 0.44, (p.lShY || 0) * 0.40, (p.lShZ || 0) * 0.42 - 0.04);
    leftArm.elbow.rotation.set((p.lElX || 0) * 0.50, (p.lElY || 0) * 0.40, 0);
    leftArm.hand.rotation.set((p.lHaX || 0) * 0.45, 0, (p.lHaZ || 0) * 0.45);

    rightArm.shoulder.rotation.set((p.rShX || 0) * 0.44, (p.rShY || 0) * 0.40, (p.rShZ || 0) * 0.42 + 0.04);
    rightArm.elbow.rotation.set((p.rElX || 0) * 0.50, (p.rElY || 0) * 0.40, 0);
    rightArm.hand.rotation.set((p.rHaX || 0) * 0.45, 0, (p.rHaZ || 0) * 0.45);

    const qChar = npc._qChar || (npc._qChar = new THREE.Quaternion());
    const qLocal = npc._qLocal || (npc._qLocal = new THREE.Quaternion());
    for (const j of allJoints) {
      if (!j?.userData?.restQuat) continue;
      qChar.setFromEuler(j.rotation);
      qLocal.copy(j.userData.invRestWorldQuat).multiply(qChar).multiply(j.userData.restWorldQuat);
      j.quaternion.copy(j.userData.restQuat).multiply(qLocal);
    }

    // Dynamic lowest-skate grounding so bent knees drop the body flush onto the maple floor
    if (npc.footAnchors) {
      groundSkaterToLowestFoot(npc.rig, npc.footAnchors, SKATE_HEIGHT, 0, 0.85);
    }
    if (p.wheelSpinDelta) {
      for (const w of npc.wheels) w.rotation.x += p.wheelSpinDelta;
    }
    return;
  }

  npc.pelvis.position.y = 0.92 + (p.pelvisYOffset || 0);
  npc.pelvis.position.z = p.pelvisZ || 0;
  npc.pelvis.rotation.set(p.pelvisRotX || 0, p.pelvisRotY || 0, p.pelvisRotZ || 0);
  npc.spine.rotation.set(p.spineRotX || 0, p.spineRotY || 0, p.spineRotZ || 0);
  npc.head.rotation.set(p.headRotX || 0, p.headRotY || 0, p.headRotZ || 0);

  npc.leftLeg.hip.rotation.set(p.lHipX || 0, p.lHipY || 0, p.lHipZ || 0);
  npc.leftLeg.knee.rotation.set(p.lKneeX || 0, 0, 0);
  npc.leftLeg.foot.rotation.set(p.lFootX || 0, p.lFootY || 0, p.lFootZ || 0);

  npc.rightLeg.hip.rotation.set(p.rHipX || 0, p.rHipY || 0, p.rHipZ || 0);
  npc.rightLeg.knee.rotation.set(p.rKneeX || 0, 0, 0);
  npc.rightLeg.foot.rotation.set(p.rFootX || 0, p.rFootY || 0, p.rFootZ || 0);

  npc.leftArm.shoulder.rotation.set(p.lShX || 0, p.lShY || 0, p.lShZ || 0);
  npc.leftArm.elbow.rotation.set(p.lElX || 0, p.lElY || 0, 0);
  npc.leftArm.hand.rotation.set(p.lHaX || 0, 0, p.lHaZ || 0);

  npc.rightArm.shoulder.rotation.set(p.rShX || 0, p.rShY || 0, p.rShZ || 0);
  npc.rightArm.elbow.rotation.set(p.rElX || 0, p.rElY || 0, 0);
  npc.rightArm.hand.rotation.set(p.rHaX || 0, 0, p.rHaZ || 0);

  if (p.wheelSpinDelta) {
    for (const w of npc.wheels) w.rotation.x += p.wheelSpinDelta;
  }
}

// =============================================================================
// PHYSICS-GROUNDED ROLLER SKATING BIOMECHANICS
// =============================================================================
// =============================================================================
// SINGLE FIGURE-8 CROSSOVER / CROSS-SLIDE (Left-over-Right OR Right-over-Left)
// Thorough, silky figure-8 motion with all 8 wheels gliding flat on the floor:
//   - Pelvis & shoulders stay square forward (no torso twist!)
//   - Exact ankle counter-roll cancels hipZ + pelvisRotZ so sides never lift off
//   - Tiny optional edge lift only when actually carving through a turn
// =============================================================================
function applySingleCrossMove(p, u, crossLeft = true, grooveW = 0, isBackward = false, turnAmt = 0) {
  if (u <= 0.005 || u >= 0.995) return 0;
  const L = THREE.MathUtils.lerp;

  // Continuous raised-cosine bell for smooth entry -> deep cross apex -> smooth exit
  const env = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.86, 1.0, u));
  const cross = 0.5 - 0.5 * Math.cos(u * Math.PI * 2); // 0 -> 1 (at u=0.5) -> 0
  const open = Math.max(0, Math.sin(u * Math.PI) * (1 - cross * 1.25)); // wide lobe in & out

  // Sign: +1 when Left crosses in front of Right, -1 when Right crosses in front of Left
  const lead = crossLeft ? 'l' : 'r';
  const trail = crossLeft ? 'r' : 'l';
  const sLead = crossLeft ? 1 : -1;

  // Symmetric figure-8 lateral path: wide outward -> deep opposite-side cross -> wide outward
  // Equal |hipZ| on both legs keeps both skates at the exact same floor height
  const targetPelvisZ = sLead * 0.022 * cross;
  const leadHipZ = sLead * (0.20 * open - 0.46 * cross);
  const trailHipZ = -sLead * (0.20 * open - 0.46 * cross);

  // Subtle front/back stagger purely for boot clearance (NO kick!)
  const leadHipX = -0.02 * open - 0.12 * cross;
  const trailHipX = -0.02 * open + 0.09 * cross;
  const leadHipY = sLead * (0.06 * open - 0.07 * cross);
  const trailHipY = -sLead * (0.06 * open - 0.05 * cross);

  // Gentle symmetric knee bend + exact floor-flat ankle pitch & roll
  const turnLift = THREE.MathUtils.clamp((turnAmt - 0.30) / 0.55, 0, 1);
  const leadKneeX = 0.04 * open + 0.09 * cross + 0.08 * turnLift * cross;
  const trailKneeX = 0.04 * open + 0.07 * cross;
  const leadFootX = -(leadHipX + leadKneeX) * 0.88;
  const trailFootX = -(trailHipX + trailKneeX) * 0.88;

  // Exact counter-roll cancels hipZ + pelvisRotZ so all 8 wheels stay FLAT on the maple floor
  // (Releases slightly only on the crossing side during an actual turn carve)
  const rollCancelLead = 0.94 - 0.16 * turnLift;
  const leadFootZ = -(leadHipZ + targetPelvisZ) * rollCancelLead;
  const trailFootZ = -(trailHipZ + targetPelvisZ) * 0.94;

  const w = Math.min(1, Math.max(cross, open * 0.9)) * env;

  p[lead + 'HipX'] = L(p[lead + 'HipX'], leadHipX, w * 0.94);
  p[lead + 'HipZ'] = L(p[lead + 'HipZ'], leadHipZ, w * 0.96);
  p[lead + 'HipY'] = L(p[lead + 'HipY'], leadHipY, w * 0.84);
  p[lead + 'KneeX'] = L(p[lead + 'KneeX'], leadKneeX, w * 0.90);
  p[lead + 'FootX'] = L(p[lead + 'FootX'], leadFootX, w * 0.92);
  p[lead + 'FootZ'] = L(p[lead + 'FootZ'], leadFootZ, w * 0.94);

  p[trail + 'HipX'] = L(p[trail + 'HipX'], trailHipX, w * 0.94);
  p[trail + 'HipZ'] = L(p[trail + 'HipZ'], trailHipZ, w * 0.96);
  p[trail + 'HipY'] = L(p[trail + 'HipY'], trailHipY, w * 0.84);
  p[trail + 'KneeX'] = L(p[trail + 'KneeX'], trailKneeX, w * 0.90);
  p[trail + 'FootX'] = L(p[trail + 'FootX'], trailFootX, w * 0.92);
  p[trail + 'FootZ'] = L(p[trail + 'FootZ'], trailFootZ, w * 0.94);

  // Keep pelvis & torso SQUARE facing forward (no twisting!)
  p.pelvisRotY = L(p.pelvisRotY, -sLead * 0.04 * cross, w * 0.85);
  p.pelvisRotZ = L(p.pelvisRotZ, targetPelvisZ, w * 0.82);
  const leanTarget = isBackward ? 0.045 + 0.02 * cross : 0.10 + 0.025 * cross;
  p.spineRotX = L(p.spineRotX, leanTarget, w * 0.80);
  p.spineRotY = L(p.spineRotY, sLead * 0.045 * cross, w * 0.82);
  p.spineRotZ = L(p.spineRotZ, -sLead * 0.024 * cross, w * 0.78);

  // Calm stabilizing arms (normal) or subtle relaxed groove carriage (music)
  if (grooveW > 0.05) {
    p.lShZ = L(p.lShZ, 0.44 + 0.16 * cross, w * 0.55 * grooveW);
    p.rShZ = L(p.rShZ, -0.44 - 0.16 * cross, w * 0.55 * grooveW);
    p.headRotZ = L(p.headRotZ, sLead * 0.035 * cross, w * 0.5 * grooveW);
  } else {
    p.lShX = L(p.lShX, -0.06, w * 0.65);
    p.rShX = L(p.rShX, -0.06, w * 0.65);
    p.lShZ = L(p.lShZ, 0.64 + 0.16 * cross, w * 0.68);
    p.rShZ = L(p.rShZ, -0.64 - 0.16 * cross, w * 0.68);
    p.lElX = L(p.lElX, -0.26, w * 0.65);
    p.rElX = L(p.rElX, -0.26, w * 0.65);
  }

  // Smooth symmetric knee-bend drop matches cos(0.46) floor reach so both skates stay glued down
  return (0.072 * cross + 0.016 * open) * env;
}

const formationScratch = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];

function computeSkatePose(sk, beatPhase, routineIdx, routineBeat, beatPulse, now, dt, theme) {
  const isCrew = sk.isCrew;
  const phase = isCrew ? beatPhase : sk.personalPhase;
  const speedRatio = THREE.MathUtils.clamp(sk.speed / Math.max(0.5, sk.targetSpeed), 0, 1.25);

  const v = sk.styleVar || 0;
  const halfPhase = phase * 0.5;
  const beatSin = Math.sin(phase);
  const strideSin = Math.sin(halfPhase);
  const barSway = Math.sin(phase * 0.25);
  const downbeatBounce = Math.pow(Math.max(0, Math.sin(phase * 0.5 + 0.2)), 1.6);

  const p = sk.pose;
  p.pelvisYOffset = 0;
  p.pelvisZ = 0;
  p.pelvisRotX = 0;
  p.pelvisRotY = 0;
  p.pelvisRotZ = 0;
  p.spineRotX = 0;
  p.spineRotY = 0;
  p.spineRotZ = 0;
  p.headRotX = 0;
  p.headRotY = 0;
  p.headRotZ = 0;
  p.lHipX = 0; p.lHipY = 0; p.lHipZ = 0; p.lKneeX = 0; p.lFootX = 0; p.lFootY = 0; p.lFootZ = 0;
  p.rHipX = 0; p.rHipY = 0; p.rHipZ = 0; p.rKneeX = 0; p.rFootX = 0; p.rFootY = 0; p.rFootZ = 0;
  p.lShX = 0; p.lShY = 0; p.lShZ = 0; p.lElX = 0; p.lElY = 0; p.lHaX = 0; p.lHaZ = 0;
  p.rShX = 0; p.rShY = 0; p.rShZ = 0; p.rElX = 0; p.rElY = 0; p.rHaX = 0; p.rHaZ = 0;
  p.wheelSpinDelta = (sk.speed * dt) / WHEEL_RADIUS * Math.cos(sk.spinYaw);
  p.wheelRimHex = sk.isUser ? theme.wheelRim : null;

  const activeWeight = sk.skateBlend;
  let drop = 0.028;

  if (isCrew) {
    if (routineIdx === 0) {
      // Routine 0: Signature Rhythm Stride & Bounce
      drop = 0.032 + downbeatBounce * 0.044 + beatPulse * 0.016;
      const pushL = Math.max(0, strideSin);
      const pushR = Math.max(0, -strideSin);

      p.pelvisRotY = strideSin * 0.14;
      p.pelvisRotZ = strideSin * 0.045;
      p.spineRotX = 0.10 + downbeatBounce * 0.05;
      p.spineRotY = -strideSin * 0.18 + barSway * 0.06;
      p.spineRotZ = -strideSin * 0.055 + barSway * 0.04;
      p.headRotX = -0.04 + beatSin * 0.085 + beatPulse * 0.035;
      p.headRotY = strideSin * 0.09 + barSway * 0.07;

      p.lHipZ = 0.06 + pushL * 0.24;
      p.lHipY = 0.10 + pushL * 0.22;
      p.lHipX = -0.06 + pushL * 0.20;
      p.lKneeX = 0.10 + pushL * 0.18;
      p.lFootX = -pushL * 0.14;

      p.rHipZ = -0.06 - pushR * 0.24;
      p.rHipY = -0.10 - pushR * 0.22;
      p.rHipX = -0.06 + pushR * 0.20;
      p.rKneeX = 0.10 + pushR * 0.18;
      p.rFootX = -pushR * 0.14;

      p.lShX = -0.28 - strideSin * 0.44 + v * 0.06;
      p.lShZ = 0.18 + Math.abs(strideSin) * 0.14;
      p.lElX = -0.82 - pushR * 0.34;
      p.lElY = -0.18;
      p.lHaX = beatSin * 0.16;

      p.rShX = -0.28 + strideSin * 0.44 - v * 0.06;
      p.rShZ = -0.18 - Math.abs(strideSin) * 0.14;
      p.rElX = -0.82 - pushL * 0.34;
      p.rElY = 0.18;
      p.rHaX = -beatSin * 0.16;
    } else if (routineIdx === 1) {
      // Routine 1: Smooth Half-Time Pocket Glide & Sway (relaxed, buttery rhythm shuffle — NO frantic jitter!)
      const glide = Math.sin(phase * 0.25);      // 4-beat lazy S-carve
      const step = Math.sin(phase * 0.5);        // half-time 2-beat weight transfer
      const stepSoft = Math.cos(phase * 0.5);
      drop = 0.036 + Math.pow(Math.max(0, stepSoft), 1.4) * 0.026 + beatPulse * 0.010;

      p.pelvisRotY = glide * 0.14;
      p.pelvisRotZ = glide * 0.055;
      p.spineRotX = 0.08 + Math.abs(step) * 0.025;
      p.spineRotY = -glide * 0.16;
      p.spineRotZ = -glide * 0.055;
      p.headRotX = -0.02 + Math.sin(halfPhase) * 0.045 + beatPulse * 0.02;
      p.headRotY = glide * 0.12;

      // Wide, unhurried scissor-glide stance alternating gently every 2 beats
      const lLead = Math.max(0, step);
      const rLead = Math.max(0, -step);
      p.lHipX = -0.14 * lLead + 0.06 * rLead;
      p.lHipZ = 0.09 + 0.10 * Math.abs(glide) * (glide > 0 ? 1 : 0.35);
      p.lHipY = 0.08 + lLead * 0.10;
      p.lKneeX = 0.12 + lLead * 0.12;
      p.lFootX = -lLead * 0.08;

      p.rHipX = -0.14 * rLead + 0.06 * lLead;
      p.rHipZ = -0.09 - 0.10 * Math.abs(glide) * (glide < 0 ? 1 : 0.35);
      p.rHipY = -0.08 - rLead * 0.10;
      p.rKneeX = 0.12 + rLead * 0.12;
      p.rFootX = -rLead * 0.08;

      // Cool, low-slung flowing arms riding the pocket instead of pumping fast
      p.lShX = -0.26 + glide * 0.18;
      p.lShZ = 0.28 + Math.max(0, -glide) * 0.14;
      p.lElX = -0.78 - Math.abs(step) * 0.16;
      p.lElY = -0.16;
      p.lHaX = step * 0.08;

      p.rShX = -0.26 - glide * 0.18;
      p.rShZ = -0.28 - Math.max(0, glide) * 0.14;
      p.rElX = -0.78 - Math.abs(step) * 0.16;
      p.rElY = 0.16;
      p.rHaX = -step * 0.08;
    } else if (routineIdx === 2) {
      // Routine 2: Synchronized Slow Stylish 180° Pivot -> Backward Cruise -> 180° Pivot Forward
      const pump = Math.sin(halfPhase);
      const backActive = Math.abs(Math.sin(sk.spinYaw * 0.5));
      const pivotMid = Math.abs(Math.sin(sk.spinYaw));
      const pivotDir = sk.pivotDir || 1;
      drop = 0.036 + Math.abs(pump) * 0.032 + beatPulse * 0.014 + pivotMid * 0.048;

      p.pelvisRotY = pump * 0.20 + pivotDir * 0.14 * pivotMid;
      p.pelvisRotZ = -pump * 0.04 - pivotDir * 0.05 * pivotMid;
      p.spineRotX = 0.06 + downbeatBounce * 0.04 + pivotMid * 0.06;
      p.spineRotY = -pump * 0.14 - backActive * 0.34 * pivotDir + pivotDir * 0.30 * pivotMid;
      p.spineRotZ = pump * 0.05 + pivotDir * 0.09 * pivotMid;
      p.headRotX = -0.02 + beatSin * 0.07;
      p.headRotY = -backActive * 0.62 * pivotDir + pivotDir * 0.24 * pivotMid + pump * 0.08;

      p.lHipZ = 0.09 + Math.max(0, pump) * 0.22 + 0.14 * pivotMid;
      p.lHipY = -pump * 0.24 + 0.36 * pivotMid;
      p.lHipX = -0.08 - Math.max(0, pump) * 0.12 - 0.06 * pivotMid;
      p.lKneeX = 0.16 + Math.abs(pump) * 0.16 + 0.22 * pivotMid;

      p.rHipZ = -0.09 - Math.max(0, -pump) * 0.22 - 0.14 * pivotMid;
      p.rHipY = pump * 0.24 - 0.36 * pivotMid;
      p.rHipX = -0.08 - Math.max(0, -pump) * 0.12 - 0.06 * pivotMid;
      p.rKneeX = 0.16 + Math.abs(pump) * 0.16 + 0.22 * pivotMid;

      p.lShX = -0.22 + beatSin * 0.18 - (pivotDir > 0 ? 0.32 : 0.08) * pivotMid;
      p.lShZ = 0.34 + Math.abs(pump) * 0.14 + 0.42 * pivotMid;
      p.lElX = -0.68 - downbeatBounce * 0.28 + 0.18 * pivotMid;
      p.lElY = -0.18;

      p.rShX = -0.22 - beatSin * 0.18 - (pivotDir < 0 ? 0.32 : 0.08) * pivotMid;
      p.rShZ = -0.34 - Math.abs(pump) * 0.14 - 0.42 * pivotMid;
      p.rElX = -0.68 - downbeatBounce * 0.28 + 0.18 * pivotMid;
      p.rElY = 0.18;
    } else if (routineIdx === 3) {
      // Routine 3: Low Dip & Synced Arm Wave
      const wave = Math.sin(phase * 0.5);
      const dipEnv = 0.5 - 0.5 * Math.cos((routineBeat / 16) * Math.PI * 2);
      drop = 0.055 + dipEnv * 0.068 + downbeatBounce * 0.028;

      p.pelvisRotY = barSway * 0.14;
      p.pelvisRotZ = wave * 0.06;
      p.spineRotX = 0.18 + dipEnv * 0.12;
      p.spineRotY = -barSway * 0.16;
      p.spineRotZ = -wave * 0.075;
      p.headRotX = -0.10 + beatSin * 0.09;
      p.headRotY = barSway * 0.14;

      p.lHipZ = 0.14;
      p.lHipX = -0.12 + wave * 0.10;
      p.lHipY = 0.14;
      p.lKneeX = 0.22;

      p.rHipZ = -0.14;
      p.rHipX = 0.08 - wave * 0.10;
      p.rHipY = -0.14;
      p.rKneeX = 0.18;

      p.lShX = -0.58 + Math.sin(phase * 0.5 + 0.4) * 0.36;
      p.lShZ = 0.28 + Math.max(0, wave) * 0.22;
      p.lElX = -0.92 + Math.cos(phase * 0.5) * 0.30;
      p.lElY = -0.22;

      p.rShX = -0.58 + Math.sin(phase * 0.5 - 0.4) * 0.36;
      p.rShZ = -0.28 - Math.max(0, -wave) * 0.22;
      p.rElX = -0.92 - Math.cos(phase * 0.5) * 0.30;
      p.rElY = 0.22;
    } else if (routineIdx === 4) {
      // Routine 4 (Second Half Opener): Wide Cross-Step Groove & Shoulder Pop
      const cross = Math.sin(halfPhase);
      const pop = Math.max(0, beatSin);
      const pushL = Math.max(0, cross);
      const pushR = Math.max(0, -cross);
      drop = 0.042 + downbeatBounce * 0.038 + pop * 0.018;

      p.pelvisRotY = cross * 0.22;
      p.pelvisRotZ = cross * 0.06;
      p.spineRotX = 0.11 + downbeatBounce * 0.04;
      p.spineRotY = -cross * 0.26;
      p.spineRotZ = -cross * 0.065;
      p.headRotX = -0.05 + pop * 0.095 + beatPulse * 0.03;
      p.headRotY = cross * 0.15;

      p.lHipZ = 0.08 + pushL * 0.26 - pushR * 0.10;
      p.lHipY = 0.12 + pushL * 0.24 - pushR * 0.12;
      p.lHipX = -0.10 + pushL * 0.22;
      p.lKneeX = 0.14 + pushL * 0.20;
      p.lFootX = -pushL * 0.12;

      p.rHipZ = -0.08 - pushR * 0.26 + pushL * 0.10;
      p.rHipY = -0.12 - pushR * 0.24 + pushL * 0.12;
      p.rHipX = -0.10 + pushR * 0.22;
      p.rKneeX = 0.14 + pushR * 0.20;
      p.rFootX = -pushR * 0.12;

      p.lShX = -0.34 - pop * 0.28 + cross * 0.18;
      p.lShZ = 0.26 + pushL * 0.22;
      p.lElX = -0.96 - pushR * 0.22;
      p.lElY = -0.24;
      p.lHaX = beatSin * 0.18;

      p.rShX = -0.34 - pop * 0.28 - cross * 0.18;
      p.rShZ = -0.26 - pushR * 0.22;
      p.rElX = -0.96 - pushL * 0.22;
      p.rElY = 0.24;
      p.rHaX = -beatSin * 0.18;
    } else if (routineIdx === 5) {
      // Routine 5: Smooth Criss-Cross Lean & Half-Time Pocket Glide
      const carve = Math.sin(phase * 0.25);     // slow 4-beat S-carve across the lane
      const drift = Math.cos(phase * 0.25);
      const step = Math.sin(phase * 0.5);       // unhurried 2-beat weight transfer
      drop = 0.042 + Math.abs(carve) * 0.022 + beatPulse * 0.008;

      p.pelvisRotY = carve * 0.16;
      p.pelvisRotZ = carve * 0.065;
      p.spineRotX = 0.09 + Math.abs(carve) * 0.03;
      p.spineRotY = -carve * 0.22;
      p.spineRotZ = -carve * 0.07;
      p.headRotX = -0.02 + drift * 0.035 + beatPulse * 0.015;
      p.headRotY = carve * 0.18;

      // Fluid scissor-glide stance with subtle angled edge lean
      const lLead = Math.max(0, step);
      const rLead = Math.max(0, -step);
      p.lHipX = -0.16 * lLead + 0.08 * rLead;
      p.lHipZ = 0.08 + Math.max(0, carve) * 0.12;
      p.lHipY = 0.08 + lLead * 0.14;
      p.lKneeX = 0.14 + lLead * 0.10;
      p.lFootX = -lLead * 0.06;

      p.rHipX = -0.16 * rLead + 0.08 * lLead;
      p.rHipZ = -0.08 - Math.max(0, -carve) * 0.12;
      p.rHipY = -0.08 - rLead * 0.14;
      p.rKneeX = 0.14 + rLead * 0.10;
      p.rFootX = -rLead * 0.06;

      // Cool, unhurried low-to-mid sweeping arms flowing with the carve
      p.lShX = -0.32 + carve * 0.22;
      p.lShZ = 0.30 + Math.max(0, -carve) * 0.18;
      p.lElX = -0.82 - Math.abs(carve) * 0.14;
      p.lElY = -0.20;
      p.lHaX = drift * 0.08;

      p.rShX = -0.32 - carve * 0.22;
      p.rShZ = -0.30 - Math.max(0, carve) * 0.18;
      p.rElX = -0.82 - Math.abs(carve) * 0.14;
      p.rElY = 0.20;
      p.rHaX = -drift * 0.08;
    } else if (routineIdx === 6) {
      // Routine 6: Backward Showcase Slow Stylish Pivot -> Reverse Wave -> 180° Pivot Forward
      const pump = Math.sin(halfPhase);
      const backActive = Math.abs(Math.sin(sk.spinYaw * 0.5));
      const pivotMid = Math.abs(Math.sin(sk.spinYaw));
      const pivotDir = sk.pivotDir || 1;
      const wave = Math.sin(phase * 0.5 + 0.6);
      drop = 0.040 + Math.abs(pump) * 0.036 + beatPulse * 0.014 + pivotMid * 0.052;

      p.pelvisRotY = pump * 0.22 + pivotDir * 0.15 * pivotMid;
      p.pelvisRotZ = -pump * 0.045 - pivotDir * 0.055 * pivotMid;
      p.spineRotX = 0.08 + downbeatBounce * 0.045 + pivotMid * 0.065;
      p.spineRotY = -pump * 0.16 - backActive * 0.38 * pivotDir + pivotDir * 0.32 * pivotMid;
      p.spineRotZ = pump * 0.055 + pivotDir * 0.10 * pivotMid;
      p.headRotX = -0.04 + beatSin * 0.075;
      p.headRotY = -backActive * 0.66 * pivotDir + pivotDir * 0.26 * pivotMid + pump * 0.10;

      p.lHipZ = 0.10 + Math.max(0, pump) * 0.24 + 0.15 * pivotMid;
      p.lHipY = -pump * 0.26 + 0.38 * pivotMid;
      p.lHipX = -0.10 - Math.max(0, pump) * 0.12 - 0.06 * pivotMid;
      p.lKneeX = 0.18 + Math.abs(pump) * 0.16 + 0.24 * pivotMid;

      p.rHipZ = -0.10 - Math.max(0, -pump) * 0.24 - 0.15 * pivotMid;
      p.rHipY = pump * 0.26 - 0.38 * pivotMid;
      p.rHipX = -0.10 - Math.max(0, -pump) * 0.12 - 0.06 * pivotMid;
      p.rKneeX = 0.18 + Math.abs(pump) * 0.16 + 0.24 * pivotMid;

      p.lShX = -0.46 + wave * 0.32 - (pivotDir > 0 ? 0.34 : 0.08) * pivotMid;
      p.lShZ = 0.38 + Math.max(0, pump) * 0.18 + 0.44 * pivotMid;
      p.lElX = -0.84 - downbeatBounce * 0.26 + 0.22 * pivotMid;
      p.lElY = -0.22;

      p.rShX = -0.46 - wave * 0.32 - (pivotDir < 0 ? 0.34 : 0.08) * pivotMid;
      p.rShZ = -0.38 - Math.max(0, -pump) * 0.18 - 0.44 * pivotMid;
      p.rElX = -0.84 - downbeatBounce * 0.26;
      p.rElY = 0.22;
    } else {
      // Routine 7 (Finale): Power Dip, Synced Arm Pump & Smooth Recovery
      const wave = Math.sin(phase * 0.5);
      const dipEnv = 0.5 - 0.5 * Math.cos((routineBeat / 16) * Math.PI * 2);
      const pumpUp = Math.pow(Math.max(0, Math.sin(phase)), 1.3);
      drop = 0.048 + dipEnv * 0.072 + pumpUp * 0.024;

      p.pelvisRotY = barSway * 0.16;
      p.pelvisRotZ = wave * 0.065;
      p.spineRotX = 0.16 + dipEnv * 0.14;
      p.spineRotY = -barSway * 0.14;
      p.spineRotZ = -wave * 0.07;
      p.headRotX = -0.12 + pumpUp * 0.11;
      p.headRotY = barSway * 0.12;

      p.lHipZ = 0.16;
      p.lHipX = -0.14 + wave * 0.10;
      p.lHipY = 0.16;
      p.lKneeX = 0.24;

      p.rHipZ = -0.16;
      p.rHipX = 0.08 - wave * 0.10;
      p.rHipY = -0.16;
      p.rKneeX = 0.20;

      p.lShX = -0.72 + pumpUp * -0.42 + wave * 0.18;
      p.lShZ = 0.30 + dipEnv * 0.24;
      p.lElX = -0.98 + pumpUp * 0.28;
      p.lElY = -0.24;

      p.rShX = -0.72 + pumpUp * -0.42 - wave * 0.18;
      p.rShZ = -0.30 - dipEnv * 0.24;
      p.rElX = -0.98 + pumpUp * 0.28;
      p.rElY = 0.24;
    }
  } else {
    // Inner-rink casual skater: relaxed glide stride
    drop = 0.020 + Math.abs(strideSin) * 0.016;
    const pushL = Math.max(0, strideSin);
    const pushR = Math.max(0, -strideSin);

    p.pelvisRotY = strideSin * 0.09;
    p.pelvisRotZ = strideSin * 0.03;
    p.spineRotX = 0.08;
    p.spineRotY = -strideSin * 0.10;
    p.spineRotZ = -strideSin * 0.03;
    p.headRotX = -0.02 + Math.sin(now * 1.1 + sk.seed) * 0.03;
    p.headRotY = Math.sin(now * 0.55 + sk.seed) * 0.12;

    p.lHipZ = 0.05 + pushL * 0.17;
    p.lHipY = 0.08 + pushL * 0.14;
    p.lHipX = -0.04 + pushL * 0.15;
    p.lKneeX = 0.08 + pushL * 0.12;

    p.rHipZ = -0.05 - pushR * 0.17;
    p.rHipY = -0.08 - pushR * 0.14;
    p.rHipX = -0.04 + pushR * 0.15;
    p.rKneeX = 0.08 + pushR * 0.12;

    p.lShX = -0.14 - strideSin * 0.24;
    p.lShZ = 0.14;
    p.lElX = -0.45 - pushR * 0.18;

    p.rShX = -0.14 + strideSin * 0.24;
    p.rShZ = -0.14;
    p.rElX = -0.45 - pushL * 0.18;
  }

  // Turn crossovers (forward skating around CCW rink curves)
  const forwardFactor = Math.max(0, Math.cos(sk.spinYaw));
  const turnAmt = THREE.MathUtils.clamp((sk.curvature - 0.015) / 0.075, 0, 1);
  const crossWeight = turnAmt * forwardFactor * speedRatio * (isCrew ? 0.85 : 0.45) * (routineIdx === 3 || routineIdx === 7 ? 0.35 : 1.0);
  if (crossWeight > 0.02) {
    const xPhase = Math.sin(halfPhase);
    const rCross = Math.max(0, xPhase);
    const lUnder = Math.max(0, -xPhase);

    p.rHipZ = THREE.MathUtils.lerp(p.rHipZ, 0.20 * rCross - 0.06 * lUnder, crossWeight);
    p.rHipX = THREE.MathUtils.lerp(p.rHipX, -0.34 * rCross + 0.12 * lUnder, crossWeight);
    p.rHipY = THREE.MathUtils.lerp(p.rHipY, 0.22 * rCross, crossWeight);
    p.rKneeX = THREE.MathUtils.lerp(p.rKneeX, 0.36 * rCross + 0.14, crossWeight);

    p.lHipZ = THREE.MathUtils.lerp(p.lHipZ, -0.12 * rCross + 0.10 * lUnder, crossWeight);
    p.lHipX = THREE.MathUtils.lerp(p.lHipX, 0.14 * rCross - 0.10 * lUnder, crossWeight);
    p.lKneeX = THREE.MathUtils.lerp(p.lKneeX, 0.20 + 0.18 * lUnder, crossWeight);

    p.spineRotY += 0.14 * crossWeight;
    p.rShZ += 0.12 * crossWeight;
    p.lShZ += 0.10 * crossWeight;
  }

  // Natural push-off acceleration when music resumes
  const pushW = sk.pushoffBlend;
  if (pushW > 0.01) {
    const poStride = Math.sin(sk.pushoffTimer * 5.4);
    p.spineRotX = THREE.MathUtils.lerp(p.spineRotX, 0.22, pushW * 0.75);
    p.lHipX = THREE.MathUtils.lerp(p.lHipX, -0.22 + poStride * 0.28, pushW * 0.7);
    p.lHipZ = THREE.MathUtils.lerp(p.lHipZ, 0.12 + Math.max(0, poStride) * 0.22, pushW * 0.7);
    p.rHipX = THREE.MathUtils.lerp(p.rHipX, -0.22 - poStride * 0.28, pushW * 0.7);
    p.rHipZ = THREE.MathUtils.lerp(p.rHipZ, -0.12 - Math.max(0, -poStride) * 0.22, pushW * 0.7);
    p.lShX = THREE.MathUtils.lerp(p.lShX, -0.35 - poStride * 0.48, pushW * 0.7);
    p.rShX = THREE.MathUtils.lerp(p.rShX, -0.35 + poStride * 0.48, pushW * 0.7);
    p.lElX = THREE.MathUtils.lerp(p.lElX, -0.95, pushW * 0.6);
    p.rElX = THREE.MathUtils.lerp(p.rElX, -0.95, pushW * 0.6);
    drop = Math.max(drop, 0.055 * pushW);
  }

  // Natural T-stop brake when music pauses
  const brakeW = sk.brakeBlend;
  if (brakeW > 0.01) {
    p.spineRotX = THREE.MathUtils.lerp(p.spineRotX, 0.12, brakeW);
    p.spineRotY = THREE.MathUtils.lerp(p.spineRotY, -0.16, brakeW);
    p.spineRotZ = THREE.MathUtils.lerp(p.spineRotZ, 0.04, brakeW);
    p.lHipX = THREE.MathUtils.lerp(p.lHipX, -0.18, brakeW);
    p.lHipY = THREE.MathUtils.lerp(p.lHipY, 0.04, brakeW);
    p.lHipZ = THREE.MathUtils.lerp(p.lHipZ, 0.04, brakeW);
    p.lKneeX = THREE.MathUtils.lerp(p.lKneeX, 0.26, brakeW);
    p.rHipX = THREE.MathUtils.lerp(p.rHipX, 0.24, brakeW);
    p.rHipY = THREE.MathUtils.lerp(p.rHipY, -0.78, brakeW);
    p.rHipZ = THREE.MathUtils.lerp(p.rHipZ, -0.10, brakeW);
    p.rKneeX = THREE.MathUtils.lerp(p.rKneeX, 0.22, brakeW);
    p.rFootX = THREE.MathUtils.lerp(p.rFootX, 0.14, brakeW);
    p.lShX = THREE.MathUtils.lerp(p.lShX, -0.18, brakeW);
    p.lShZ = THREE.MathUtils.lerp(p.lShZ, 0.36, brakeW);
    p.lElX = THREE.MathUtils.lerp(p.lElX, -0.52, brakeW);
    p.rShX = THREE.MathUtils.lerp(p.rShX, -0.14, brakeW);
    p.rShZ = THREE.MathUtils.lerp(p.rShZ, -0.34, brakeW);
    p.rElX = THREE.MathUtils.lerp(p.rElX, -0.48, brakeW);
    drop = THREE.MathUtils.lerp(drop, 0.040, brakeW);
  }

  // Relaxed idle standing stance when stopped
  const idleW = 1 - activeWeight;
  if (idleW > 0.005) {
    const breath = Math.sin(now * 1.55 + sk.seed);
    const weightShift = Math.sin(now * 0.65 + sk.seed * 1.7);
    const lookAround = Math.sin(now * 0.42 + sk.seed * 2.1);

    p.pelvisRotY = THREE.MathUtils.lerp(p.pelvisRotY, 0.06 * weightShift, idleW);
    p.pelvisRotZ = THREE.MathUtils.lerp(p.pelvisRotZ, 0.03 * weightShift, idleW);
    p.spineRotX = THREE.MathUtils.lerp(p.spineRotX, 0.02 + breath * 0.012, idleW);
    p.spineRotY = THREE.MathUtils.lerp(p.spineRotY, -0.05 * weightShift + lookAround * 0.08, idleW);
    p.spineRotZ = THREE.MathUtils.lerp(p.spineRotZ, -0.025 * weightShift, idleW);
    p.headRotX = THREE.MathUtils.lerp(p.headRotX, 0.02 + breath * 0.014, idleW);
    p.headRotY = THREE.MathUtils.lerp(p.headRotY, lookAround * 0.22, idleW);

    p.lHipX = THREE.MathUtils.lerp(p.lHipX, -0.04, idleW);
    p.lHipY = THREE.MathUtils.lerp(p.lHipY, 0.14, idleW);
    p.lHipZ = THREE.MathUtils.lerp(p.lHipZ, 0.07, idleW);
    p.lKneeX = THREE.MathUtils.lerp(p.lKneeX, 0.05, idleW);

    p.rHipX = THREE.MathUtils.lerp(p.rHipX, 0.05, idleW);
    p.rHipY = THREE.MathUtils.lerp(p.rHipY, -0.18, idleW);
    p.rHipZ = THREE.MathUtils.lerp(p.rHipZ, -0.07, idleW);
    p.rKneeX = THREE.MathUtils.lerp(p.rKneeX, 0.06, idleW);

    p.lShX = THREE.MathUtils.lerp(p.lShX, -0.06 + breath * 0.015, idleW);
    p.lShZ = THREE.MathUtils.lerp(p.lShZ, 0.12, idleW);
    p.lElX = THREE.MathUtils.lerp(p.lElX, -0.22, idleW);
    p.lElY = THREE.MathUtils.lerp(p.lElY, 0, idleW);

    p.rShX = THREE.MathUtils.lerp(p.rShX, -0.04 + breath * 0.015, idleW);
    p.rShZ = THREE.MathUtils.lerp(p.rShZ, -0.12, idleW);
    p.rElX = THREE.MathUtils.lerp(p.rElX, -0.26, idleW);
    p.rElY = THREE.MathUtils.lerp(p.rElY, 0, idleW);

    drop = THREE.MathUtils.lerp(drop, 0.008 + Math.abs(breath) * 0.003, idleW);
  }

  // Soul Train line groove (routine 5): bounce, hip sway and a beat clap while the columns hold
  if (isCrew && routineIdx === 5) {
    const soul = smoothstep(3, 6.5, routineBeat) * (1 - smoothstep(9.5, 13, routineBeat)) * activeWeight;
    if (soul > 0.01) {
      const clap = Math.pow(Math.max(0, Math.sin(phase + 0.4)), 2);
      const sway = Math.sin(phase * 0.5);
      drop += soul * (0.024 + clap * 0.026);
      p.pelvisRotZ += sway * 0.07 * soul;
      p.spineRotZ -= sway * 0.05 * soul;
      p.headRotZ += sway * 0.04 * soul;
      p.lShX = THREE.MathUtils.lerp(p.lShX, -0.95 + clap * 0.22, soul * 0.85);
      p.rShX = THREE.MathUtils.lerp(p.rShX, -0.95 + clap * 0.22, soul * 0.85);
      p.lShZ = THREE.MathUtils.lerp(p.lShZ, 0.05 - clap * 0.08, soul * 0.85);
      p.rShZ = THREE.MathUtils.lerp(p.rShZ, -0.05 + clap * 0.08, soul * 0.85);
      p.lElX = THREE.MathUtils.lerp(p.lElX, -1.25, soul * 0.85);
      p.rElX = THREE.MathUtils.lerp(p.rElX, -1.25, soul * 0.85);
    }
  }

  // ---------------------------------------------------------------------------
  // JAM-SKATE MOVE LAYER (cues from Chicago JB / Soul Train rink reference clips)
  // Style lives in knees, hips and arms; the path stays clean.
  // ---------------------------------------------------------------------------
  if (isCrew && activeWeight > 0.05) {
    const L = THREE.MathUtils.lerp;
    const bump = (x, c, w) => Math.max(0, 1 - Math.abs(x - c) / w);
    const fwdW = Math.max(0, Math.cos(sk.spinYaw)) * activeWeight;
    const rb = routineBeat;

    // 4: BUCKY WALK. Tight alternating crossover steps, small foot lift each beat,
    // knees pigeon-toe in then out, hip bounce on every beat, arms low pumping opposite the legs.
    if (routineIdx === 4) {
      const e = smoothstep(0, 1.5, rb) * (1 - smoothstep(14.5, 16, rb)) * fwdW;
      if (e > 0.01) {
        const cL = Math.max(0, Math.sin(phase));
        const cR = Math.max(0, -Math.sin(phase));
        const knees = Math.sin(phase);
        p.lHipX -= 0.26 * cL * e;
        p.lKneeX += 0.42 * cL * e;
        p.lHipZ -= 0.16 * cL * e;                 // plant crosses the midline
        p.lFootY += (-0.16 * knees) * e;
        p.rHipX -= 0.26 * cR * e;
        p.rKneeX += 0.42 * cR * e;
        p.rHipZ += 0.16 * cR * e;
        p.rFootY += (-0.16 * knees) * e;
        drop += (0.020 + 0.026 * Math.abs(Math.cos(phase * 0.5 + 0.2))) * e;
        p.pelvisRotZ += Math.sin(phase) * 0.05 * e;
        p.spineRotX += 0.07 * e;
        p.lShX = L(p.lShX, -0.20 + (cR - cL) * 0.26, e * 0.8);
        p.rShX = L(p.rShX, -0.20 + (cL - cR) * 0.26, e * 0.8);
        p.lShZ = L(p.lShZ, 0.16, e * 0.7);
        p.rShZ = L(p.rShZ, -0.16, e * 0.7);
        p.lElX = L(p.lElX, -0.70, e * 0.7);
        p.rElX = L(p.rElX, -0.70, e * 0.7);
      }
    }

    // 0: SHORT-LONG. Quick catch-step with a high knee snap, then a long single-leg glide.
    if (routineIdx === 0) {
      const e = smoothstep(3, 4.5, rb) * (1 - smoothstep(13, 15, rb)) * fwdW;
      if (e > 0.01) {
        const c = rb % 4;
        const side = Math.floor(rb / 4) % 2 === 0 ? 1 : -1;      // +1: left leg snaps up
        const short = bump(c, 0.25, 0.45);
        const long = smoothstep(0.7, 1.3, c) * (1 - smoothstep(3.0, 3.9, c));
        const lS = side > 0 ? 1 : 0;
        const rS = side > 0 ? 0 : 1;
        // snapping leg: thigh up on the short step, then reaches long and forward
        p.lHipX -= (0.80 * short + 0.30 * long) * lS * e;
        p.lKneeX += (0.95 * short + 0.05 * long) * lS * e;
        p.rHipX -= (0.80 * short + 0.30 * long) * rS * e;
        p.rKneeX += (0.95 * short + 0.05 * long) * rS * e;
        // support leg sinks into the long glide
        p.lKneeX += 0.18 * long * rS * e;
        p.rKneeX += 0.18 * long * lS * e;
        drop += (0.020 * short + 0.060 * long) * e;
        p.spineRotX += (-0.06 * short + 0.12 * long) * e;
        p.spineRotZ += side * -0.08 * long * e;
        p.pelvisRotZ += side * 0.04 * long * e;
        // one arm high (snap side), opposite arm low and counterbalancing
        const hi = Math.min(1, short + long) * e;
        const hiSh = side > 0 ? 'l' : 'r';
        const loSh = side > 0 ? 'r' : 'l';
        p[hiSh + 'ShX'] = L(p[hiSh + 'ShX'], -1.45, hi * 0.85);
        p[hiSh + 'ElX'] = L(p[hiSh + 'ElX'], -1.10, hi * 0.7);
        p[loSh + 'ShX'] = L(p[loSh + 'ShX'], 0.10, hi * 0.6);
        p[loSh + 'ElX'] = L(p[loSh + 'ElX'], -0.35, hi * 0.6);
      }
    }

    // 1: Single smooth Left-over-Right figure-8 cross (beats 2-6) before Misstep Stutter.
    if (routineIdx === 1) {
      const crewTurn = THREE.MathUtils.clamp((sk.curvature - 0.015) / 0.075, 0, 1);
      if (fwdW > 0.25 && rb >= 2.0 && rb <= 6.2) {
        const u = (rb - 2.0) / 4.2;
        drop += applySingleCrossMove(p, u, true, 0.85, false, crewTurn);
      }
      const e = smoothstep(7.5, 9, rb) * (1 - smoothstep(13.5, 15, rb)) * fwdW;
      if (e > 0.01) {
        const c = rb % 2;
        const side = Math.floor(rb / 2) % 2 === 0 ? 1 : -1;
        const hitch = bump(c, 0.12, 0.22);
        const tap = bump(c, 0.55, 0.12) + bump(c, 0.8, 0.12);
        const lS = side > 0 ? 1 : 0;
        const rS = 1 - lS;
        p.lHipX -= (0.50 * hitch + 0.14 * tap) * lS * e;
        p.lKneeX += (0.70 * hitch + 0.20 * tap) * lS * e;
        p.rHipX -= (0.50 * hitch + 0.14 * tap) * rS * e;
        p.rKneeX += (0.70 * hitch + 0.20 * tap) * rS * e;
        p.lHipZ -= 0.10 * tap * lS * e;
        p.rHipZ += 0.10 * tap * rS * e;
        drop += (0.020 * hitch + 0.034 * tap) * e;
        p.spineRotX += 0.05 * tap * e;
        p.headRotX += 0.06 * tap * e;
        p.lShZ += (0.22 * hitch + 0.10 * tap) * e;     // arms flare to "catch" the balance
        p.rShZ -= (0.22 * hitch + 0.10 * tap) * e;
        p.lHaX += 0.30 * tap * e;
        p.rHaX -= 0.30 * tap * e;
      }
    }

    // 3: HIGH-KNEE MARCH (beats 0-5) into a SNARE CLAP (beats 6-8).
    if (routineIdx === 3) {
      const m = smoothstep(0, 1, rb) * (1 - smoothstep(5, 6, rb)) * fwdW;
      if (m > 0.01) {
        const cL = Math.pow(Math.max(0, Math.sin(phase)), 0.8);
        const cR = Math.pow(Math.max(0, -Math.sin(phase)), 0.8);
        p.lHipX -= 0.85 * cL * m;
        p.lKneeX += 1.00 * cL * m;
        p.rHipX -= 0.85 * cR * m;
        p.rKneeX += 1.00 * cR * m;
        drop += 0.014 * m;
        p.spineRotX -= 0.05 * m;                  // tall, bouncy carriage
        p.lShX = L(p.lShX, -1.25 + (cR - cL) * 0.30, m * 0.85);
        p.rShX = L(p.rShX, -1.25 + (cL - cR) * 0.30, m * 0.85);
        p.lShZ = L(p.lShZ, 0.30, m * 0.7);
        p.rShZ = L(p.rShZ, -0.30, m * 0.7);
        p.lElX = L(p.lElX, -1.35, m * 0.85);
        p.rElX = L(p.rElX, -1.35, m * 0.85);
      }
      const k = smoothstep(5.5, 6.2, rb) * (1 - smoothstep(8, 8.6, rb)) * fwdW;
      if (k > 0.01) {
        const hit = Math.pow(Math.max(0, Math.sin(phase * 2 + 0.4)), 3);   // snare on the off-beat
        drop += 0.020 * hit * k;
        p.lShX = L(p.lShX, -1.00, k * 0.9);
        p.rShX = L(p.rShX, -1.00, k * 0.9);
        p.lShZ = L(p.lShZ, 0.02 - hit * 0.10, k * 0.9);
        p.rShZ = L(p.rShZ, -0.02 + hit * 0.10, k * 0.9);
        p.lElX = L(p.lElX, -1.55, k * 0.9);
        p.rElX = L(p.rElX, -1.55, k * 0.9);
        p.spineRotX += 0.06 * hit * k;
      }
    }

    // 0: Single smooth Left-over-Right figure-8 cross (beats 11.8-15.8) near end of Routine 0.
    const crewTurnAmt = THREE.MathUtils.clamp((sk.curvature - 0.015) / 0.075, 0, 1);
    if (routineIdx === 0 && fwdW > 0.25 && rb >= 11.8 && rb <= 15.8) {
      const u = (rb - 11.8) / 4.0;
      drop += applySingleCrossMove(p, u, true, 0.80, false, crewTurnAmt);
    }

    // 5: Single smooth Right-over-Left figure-8 cross (beats 1.0-5.0) before Soul Train clap line.
    if (routineIdx === 5 && fwdW > 0.25 && rb >= 1.0 && rb <= 5.0) {
      const u = (rb - 1.0) / 4.0;
      drop += applySingleCrossMove(p, u, false, 0.80, false, crewTurnAmt);
    }

    // 7: Single smooth Right-over-Left figure-8 cross (beats 1.5-5.5) opening the finale.
    if (routineIdx === 7 && fwdW > 0.25 && rb >= 1.5 && rb <= 5.5) {
      const u = (rb - 1.5) / 4.0;
      drop += applySingleCrossMove(p, u, false, 0.85, false, crewTurnAmt);
    }

    // 2 & 6: TURNAROUND FINISH while skating backward: leg sweep with a back lean,
    // deep two-foot squat glide, then rise (beats 9-15).
    if (routineIdx === 2 || routineIdx === 6) {
      const back = Math.max(0, -Math.cos(sk.spinYaw)) * activeWeight;
      const sweep = bump(rb, 10, 1.1) * back;
      const squat = smoothstep(10.8, 11.8, rb) * (1 - smoothstep(13.4, 14.4, rb)) * back;
      const sweepL = routineIdx === 6;
      if (sweep > 0.01) {
        const ph = sweepL ? 'l' : 'r';
        p[ph + 'HipX'] -= 0.65 * sweep;
        p[ph + 'KneeX'] = L(p[ph + 'KneeX'], 0.04, sweep);   // straight leg reaching forward
        p[ph + 'FootX'] += 0.35 * sweep;
        p.spineRotX -= 0.20 * sweep;                         // backward lean to counterbalance
        p.lShX = L(p.lShX, -1.70, sweep * 0.8);              // arms lift overhead
        p.rShX = L(p.rShX, -1.70, sweep * 0.8);
        p.lShZ = L(p.lShZ, 0.35, sweep * 0.6);
        p.rShZ = L(p.rShZ, -0.35, sweep * 0.6);
      }
      if (squat > 0.01) {
        drop = Math.max(drop, 0.145 * squat + drop * (1 - squat));
        p.lHipZ = L(p.lHipZ, 0.10, squat);                   // feet parallel, shoulder width
        p.rHipZ = L(p.rHipZ, -0.10, squat);
        p.lHipY = L(p.lHipY, 0, squat);
        p.rHipY = L(p.rHipY, 0, squat);
        p.lHipX = L(p.lHipX, -0.04, squat * 0.6);
        p.rHipX = L(p.rHipX, -0.04, squat * 0.6);
        p.spineRotX += 0.10 * squat;
        p.rShX = L(p.rShX, -0.95, squat * 0.85);             // one arm reaches forward and low
        p.rElX = L(p.rElX, -0.25, squat * 0.85);
        p.lShX = L(p.lShX, 0.50, squat * 0.85);              // other trails behind
        p.lElX = L(p.lElX, -0.30, squat * 0.85);
      }
    }
  }

  // Exact geometric knee flexion keeping skate wheels planted flush on y = 0
  const kneeHip = drop > 0.0005 ? Math.sqrt((2 * drop) / 0.765) : 0;
  p.pelvisYOffset = -drop;
  p.lHipX -= kneeHip;
  p.rHipX -= kneeHip;
  p.lKneeX += kneeHip * 2.0;
  p.rKneeX += kneeHip * 2.0;
  p.lFootX -= kneeHip;
  p.rFootX -= kneeHip;

  // Inward curve bank (ALWAYS leans toward rink center forward OR backward)
  const leanMag = Math.min(0.24, sk.speed * sk.speed * sk.curvature * 0.115);
  p.leanRoll = -leanMag * Math.cos(sk.spinYaw);

  if (sk.motionState === 'coasting') {
    p.spineRotX = THREE.MathUtils.lerp(p.spineRotX, 0.09, 0.35);
    p.lShZ = THREE.MathUtils.lerp(p.lShZ, 0.24, 0.25);
    p.rShZ = THREE.MathUtils.lerp(p.rShZ, -0.24, 0.25);
  }

  // ---------------------------------------------------------------------------
  // FLOW LAYER: overlapping follow-through + temporal smoothing for silky motion
  // ---------------------------------------------------------------------------
  if (activeWeight > 0.05) {
    const flowAmt = (isCrew ? 1 : 0.6) * activeWeight;
    const wv = Math.sin(phase * 0.5 - 0.9);   // delayed wave travels shoulder -> elbow -> hand
    const wv2 = Math.sin(phase * 0.5 - 1.8);
    // Hands trail the arms (wrist whip / follow-through)
    p.lHaX += wv2 * 0.20 * flowAmt;
    p.rHaX -= wv2 * 0.20 * flowAmt;
    p.lHaZ += wv * 0.12 * flowAmt;
    p.rHaZ += wv * 0.12 * flowAmt;
    p.lElX += (wv - 0.0) * 0.06 * flowAmt;
    p.rElX -= wv * 0.06 * flowAmt;
    // Chest leads, head lags: spine -> head wave and hip/shoulder counter-rotation
    p.headRotY += Math.sin(phase * 0.25 - 0.7) * 0.05 * flowAmt;
    p.headRotZ += -Math.sin(phase * 0.5 - 0.6) * 0.035 * flowAmt;
    p.spineRotZ += Math.sin(phase * 0.5 - 0.5) * 0.02 * flowAmt;
    p.pelvisRotY -= Math.sin(phase * 0.5 - 0.3) * 0.03 * flowAmt;
    // Soft body-roll through the knees
    p.lKneeX += Math.max(0, Math.sin(phase - 0.6)) * 0.03 * flowAmt;
    p.rKneeX += Math.max(0, Math.sin(phase - 0.6 + Math.PI * 0.5)) * 0.03 * flowAmt;
  }

  // Exponential smoothing per joint; ease longer across routine changes
  const flow = sk._flow || (sk._flow = { last: null, routine: routineIdx, ease: 0 });
  if (flow.routine !== routineIdx) {
    flow.routine = routineIdx;
    flow.ease = 1.6; // seconds of extra-soft blending
  }
  flow.ease = Math.max(0, flow.ease - dt);
  const tau = 0.055 + 0.22 * Math.min(1, flow.ease / 1.6);
  const a = 1 - Math.exp(-Math.max(0, dt) / tau);
  if (!flow.last) {
    flow.last = {};
    for (const k of FLOW_KEYS) flow.last[k] = p[k] || 0;
  } else {
    for (const k of FLOW_KEYS) {
      const prev = flow.last[k];
      const next = prev + ((p[k] || 0) - prev) * a;
      flow.last[k] = next;
      p[k] = next;
    }
  }

  return p;
}

const FLOW_KEYS = [
  'pelvisYOffset', 'pelvisZ', 'pelvisRotX', 'pelvisRotY', 'pelvisRotZ',
  'spineRotX', 'spineRotY', 'spineRotZ', 'headRotX', 'headRotY', 'headRotZ',
  'lHipX', 'lHipY', 'lHipZ', 'lKneeX', 'lFootX', 'lFootY', 'lFootZ',
  'rHipX', 'rHipY', 'rHipZ', 'rKneeX', 'rFootX', 'rFootY', 'rFootZ',
  'lShX', 'lShY', 'lShZ', 'lElX', 'lElY', 'lHaX', 'lHaZ',
  'rShX', 'rShY', 'rShZ', 'rElX', 'rElY', 'rHaX', 'rHaZ',
];

// =============================================================================
// FREE SKATE BIOMECHANICS POSE (Normal Flow vs. Milky Top-to-Bottom Beat Groove)
// =============================================================================
function computeFreeSkatePose(sk, beatPhase, beatPulse, sub, rms, playing, now, dt, theme, freeInput) {
  const L = THREE.MathUtils.lerp;
  const p = sk.freePose || (sk.freePose = {});
  for (const k of FLOW_KEYS) p[k] = 0;
  p.leanRoll = 0;

  const speed = Math.abs(sk.speed);
  const maxSpd = Math.max(1.0, sk.maxSpeed || 5.8);
  const speedRatio = THREE.MathUtils.clamp(speed / maxSpd, 0, 1.25);
  const skateActive = THREE.MathUtils.clamp(speed / 0.55, 0, 1);
  const backAmount = (1 - Math.cos(sk.spinYaw)) * 0.5;     // 0 = forward, 1 = backward for ANY signed spinYaw
  const backW = smoothstep(0.08, 0.92, backAmount);        // 0 = forward, 1 = backward
  const pivotMid = Math.abs(Math.sin(sk.spinYaw));         // peaks at 1.0 at ±90° mid-transition
  const pivotDir = sk.pivotDir || 1;                       // +1 = left/CCW pivot, -1 = right/CW pivot
  const turn = THREE.MathUtils.clamp(sk.turnRate || 0, -2.8, 2.8);
  const turnAbs = Math.min(1, Math.abs(turn) / 1.45);
  const turnDir = Math.sign(turn); // +1 = turning left (CCW), -1 = turning right (CW)
  const throttle = freeInput?.throttle || 0;
  const braking = Boolean(freeInput?.braking);
  const coasting = speed > 0.35 && throttle <= 0.08 && !braking;
  const strideP = sk.freeStridePhase || 0;

  // Base wheel spin follows actual signed ground velocity relative to boot facing
  p.wheelSpinDelta = ((sk.speed * dt) / WHEEL_RADIUS) * Math.cos(sk.spinYaw);
  p.wheelRimHex = theme.wheelRim;

  let drop = 0.022;

  if (playing) {
    // -------------------------------------------------------------------------
    // MUSIC ON:
    //   - Lower body: NO dance movement — exact same fluid skating mechanics
    //     as non-music at a smooth half-speed (~0.5x) cadence, settling calmly
    //     to a grounded stand when stopped.
    //   - Upper body: Drives the main groove (head nod/sway/tilt, torso, arms),
    //     smoothly alternating between 1.0x and 0.5x beat speed to mix it up.
    // -------------------------------------------------------------------------
    const lastBP = sk._lastFreeBeatPhase === undefined ? beatPhase : sk._lastFreeBeatPhase;
    let dBeat = beatPhase - lastBP;
    if (dBeat < -1 || dBeat > 6) dBeat = 0;
    sk._lastFreeBeatPhase = beatPhase;

    // Smoothly alternate upper-body groove tempo between 1.0x and 0.5x every ~8 beats
    const altCycle = 0.5 + 0.5 * Math.sin(beatPhase / 16.0);
    const upperRateMix = smoothstep(0.32, 0.68, altCycle);
    const upperRate = L(0.5, 1.0, upperRateMix);
    sk.freeUpperPhase = (sk.freeUpperPhase === undefined ? beatPhase : sk.freeUpperPhase) + dBeat * upperRate;

    const uPhase = sk.freeUpperPhase;
    const uHalf = uPhase * 0.5;
    const waveSpine = Math.sin(uHalf - 0.55);
    const waveArm = Math.sin(uHalf - 0.90);
    const waveWrist = Math.sin(uHalf - 1.35);
    const waveHead = Math.sin(uPhase - 0.18);
    const carveSway = Math.sin(uPhase * 0.25);
    const bounce = Math.pow(0.5 + 0.5 * Math.sin(uPhase - 0.10), 1.45);
    const energy = 0.65 + 0.35 * THREE.MathUtils.clamp(rms * 1.6 + beatPulse * 0.55, 0, 1);

    // Lower body: pure fluid skating stride (identical to non-music), mostly half-time (0.25)
    // with ~40% less single-time (0.5) bursts (~30% single-time / ~70% half-time)
    const legActive = smoothstep(0.06, 0.72, skateActive);
    const legAltCycle = 0.5 + 0.5 * Math.cos(beatPhase / 16.0);
    const legRateMix = smoothstep(0.66, 0.90, legAltCycle);
    const lowerStrideRate = L(0.25, 0.5, legRateMix);
    sk.freeLowerStridePhase = (sk.freeLowerStridePhase === undefined ? beatPhase * 0.5 : sk.freeLowerStridePhase) + dBeat * lowerStrideRate;
    const smoothCadenceP = sk.freeLowerStridePhase;
    const sSin = Math.sin(smoothCadenceP);
    const sCos = Math.cos(smoothCadenceP);
    const pushL = Math.max(0, sSin) * (throttle > 0 ? 1 : 0.35) * legActive;
    const pushR = Math.max(0, -sSin) * (throttle > 0 ? 1 : 0.35) * legActive;
    const hipShift = settleWeight(sSin, 1.0, 1.75) * legActive;

    drop = (0.010 + bounce * 0.008 * energy) * (1 - legActive) +
           (0.024 + (throttle > 0 ? 0.020 : 0.008) + Math.abs(sSin) * 0.016 * (1 - (coasting ? 0.65 : 0)) + turnAbs * 0.022) * legActive;

    // Calm, grounded pelvis following the fluid skate push (zero dance bounce in legs)
    p.pelvisRotY = hipShift * 0.11;
    p.pelvisRotZ = hipShift * 0.038;
    p.pelvisRotX = L(0.045 * throttle, -0.02, backW) * legActive;

    // Shared contextual balance flare (wider arms when carving, backward, coasting, or transitioning)
    const balanceFlare = (coasting ? 0.12 : 0) + turnAbs * 0.24 + backW * 0.18 + pivotMid * 0.26;
    const lookThrough = turn * (1 - 2 * backW);

    // Upper body drives the main groove (keeps grooving softly even when stopped!)
    const upperGroove = 0.58 + 0.42 * legActive;
    p.spineRotX = L(0.065 + throttle * 0.055, 0.015, backW) * legActive + 0.018 + bounce * 0.042 * energy * upperGroove;
    p.spineRotY = -waveSpine * 0.19 * upperGroove - backW * turnDir * 0.22 * legActive + lookThrough * 0.13 * legActive;
    p.spineRotZ = -waveSpine * 0.068 * energy * upperGroove - turn * 0.04 * legActive;

    // Expressive head movement riding the 1x / 0.5x upper-body groove + turn anticipation
    const lookBackYaw = backW * (turnDir !== 0 ? -turnDir * 0.76 : -0.68);
    p.headRotX = -0.025 + waveHead * (0.15 + beatPulse * 0.055) * energy;
    p.headRotY = lookBackYaw + Math.sin(uHalf - 0.30) * 0.15 * energy + turn * 0.19 * (1 - backW) * legActive;
    p.headRotZ = -Math.sin(uHalf - 0.12) * 0.075 * energy;

    // Exact non-music fluid skating leg mechanics (scissor glide when coasting, push-off when accelerating)
    const coastSplit = (coasting ? 0.14 : 0) * legActive;
    p.lHipZ = L(0.065, 0.06 + pushL * 0.21 * (1 - backW) + (Math.max(0, sSin) * 0.16 + 0.05) * backW, legActive);
    p.lHipY = L(0.11, 0.08 + pushL * 0.17 * (1 - backW) - Math.max(0, sSin) * 0.18 * backW, legActive);
    p.lHipX = L(-0.02, -0.06 + pushL * 0.21 * (1 - backW) - coastSplit - Math.abs(sSin) * 0.10 * backW, legActive);
    p.lKneeX = L(0.05, 0.10 + pushL * 0.13 + Math.abs(sCos) * 0.04, legActive);
    p.lFootX = -pushL * 0.11 * (1 - backW) * legActive;

    p.rHipZ = L(-0.065, -0.06 - pushR * 0.21 * (1 - backW) - (Math.max(0, -sSin) * 0.16 + 0.05) * backW, legActive);
    p.rHipY = L(-0.12, -0.08 - pushR * 0.17 * (1 - backW) + Math.max(0, -sSin) * 0.18 * backW, legActive);
    p.rHipX = L(0.01, -0.06 + pushR * 0.21 * (1 - backW) + coastSplit - Math.abs(sSin) * 0.10 * backW, legActive);
    p.rKneeX = L(0.055, 0.10 + pushR * 0.13 + Math.abs(sCos) * 0.04, legActive);
    p.rFootX = -pushR * 0.11 * (1 - backW) * legActive;

    // Loose upper-body arm groove alternating smoothly between 1x and 0.5x + balance flare
    p.lShX = L(-0.08, -0.20, legActive) - waveArm * (0.16 + 0.16 * legActive) + carveSway * 0.07 * upperGroove;
    p.lShZ = 0.20 + balanceFlare * legActive + Math.max(0, -waveArm) * 0.14 * upperGroove;
    p.lShY = -0.10 - turnAbs * 0.12 * legActive;
    p.lElX = L(-0.40, -0.62, legActive) - Math.max(0, -waveArm) * 0.22 * energy * upperGroove + balanceFlare * 0.16 * legActive;
    p.lElY = -0.16 * upperGroove - balanceFlare * 0.12 * legActive;
    p.lHaX = waveWrist * 0.18 * energy * upperGroove;
    p.lHaZ = waveArm * 0.10 * upperGroove;

    p.rShX = L(-0.08, -0.20, legActive) + waveArm * (0.16 + 0.16 * legActive) - carveSway * 0.07 * upperGroove;
    p.rShZ = -0.20 - balanceFlare * legActive - Math.max(0, waveArm) * 0.14 * upperGroove;
    p.rShY = 0.10 + turnAbs * 0.12 * legActive;
    p.rElX = L(-0.40, -0.62, legActive) - Math.max(0, waveArm) * 0.22 * energy * upperGroove + balanceFlare * 0.16 * legActive;
    p.rElY = 0.16 * upperGroove + balanceFlare * 0.12 * legActive;
    p.rHaX = -waveWrist * 0.18 * energy * upperGroove;
    p.rHaZ = waveArm * 0.10 * upperGroove;

    // Single smooth figure-8 crossover infused once every ~10 beats while rolling forward
    // OR backward with music on (alternates Left-over-Right / Right-over-Left each occurrence).
    if (legActive > 0.30 && pivotMid < 0.35 && turnAbs < 0.72 && !braking) {
      const totalB = beatPhase / (Math.PI * 2);
      const cycleIdx = Math.floor(totalB / 10);
      const posInCycle = ((totalB % 10) + 10) % 10;
      const crossDur = 4.0; // ~2.0s at 120 BPM for one clean, deep cross
      if (posInCycle >= 2.0 && posInCycle <= 2.0 + crossDur) {
        const u = (posInCycle - 2.0) / crossDur;
        const crossLeft = (cycleIdx % 2) === 0;
        drop += applySingleCrossMove(p, u, crossLeft, 0.88, backW > 0.5, turnAbs);
      }
    }
  } else {
    // -------------------------------------------------------------------------
    // NO MUSIC: Authentic, grounded roller skating mechanics driven by ground speed!
    // -------------------------------------------------------------------------
    const sSin = Math.sin(strideP);
    const sCos = Math.cos(strideP);
    const pushL = Math.max(0, sSin) * Math.max(0.2, throttle > 0 ? 1 : 0.35);
    const pushR = Math.max(0, -sSin) * Math.max(0.2, throttle > 0 ? 1 : 0.35);
    const balanceFlare = ((coasting ? 0.14 : 0) + turnAbs * 0.26 + backW * 0.20 + pivotMid * 0.28) * skateActive;
    const lookThrough = turn * (1 - 2 * backW);

    drop = (0.024 + (throttle > 0 ? 0.022 : 0.008) + Math.abs(sSin) * 0.018 * (1 - (coasting ? 0.65 : 0)) + turnAbs * 0.022) * skateActive;

    const hipShift = settleWeight(sSin, 1.0, 1.75);
    p.pelvisRotY = hipShift * 0.11 * skateActive;
    p.pelvisRotZ = hipShift * 0.04 * skateActive;
    p.pelvisRotX = L(0.045 * throttle, -0.02, backW) * skateActive;

    // Quiet, athletic spine with natural counter-rotation & turn anticipation
    p.spineRotX = L(0.08 + throttle * 0.08, 0.02, backW) * skateActive;
    p.spineRotY = -sSin * 0.16 * skateActive - backW * turnDir * 0.24 * skateActive + lookThrough * 0.14 * skateActive;
    p.spineRotZ = -hipShift * 0.036 * skateActive - turn * 0.045 * skateActive;

    const lookBackYaw = backW * (turnDir !== 0 ? -turnDir * 0.76 : -0.68);
    p.headRotX = -0.025 * skateActive;
    p.headRotY = lookBackYaw + turn * 0.20 * (1 - backW) * skateActive;

    // Scissor glide when coasting, classic 45° push-off stride when accelerating
    const coastSplit = coasting ? 0.14 : 0;
    p.lHipZ = (0.06 + pushL * 0.22 * (1 - backW) + (Math.max(0, sSin) * 0.18 + 0.05) * backW) * skateActive;
    p.lHipY = (0.08 + pushL * 0.18 * (1 - backW) - Math.max(0, sSin) * 0.20 * backW) * skateActive;
    p.lHipX = (-0.06 + pushL * 0.22 * (1 - backW) - coastSplit - Math.abs(sSin) * 0.10 * backW) * skateActive;
    p.lKneeX = (0.10 + pushL * 0.14 + Math.abs(sCos) * 0.04) * skateActive;
    p.lFootX = -pushL * 0.12 * (1 - backW) * skateActive;

    p.rHipZ = (-0.06 - pushR * 0.22 * (1 - backW) - (Math.max(0, -sSin) * 0.18 + 0.05) * backW) * skateActive;
    p.rHipY = (-0.08 - pushR * 0.18 * (1 - backW) + Math.max(0, -sSin) * 0.20 * backW) * skateActive;
    p.rHipX = (-0.06 + pushR * 0.22 * (1 - backW) + coastSplit - Math.abs(sSin) * 0.10 * backW) * skateActive;
    p.rKneeX = (0.10 + pushR * 0.14 + Math.abs(sCos) * 0.04) * skateActive;
    p.rFootX = -pushR * 0.12 * (1 - backW) * skateActive;

    // Relaxed natural balance arms: swing opposite legs during push, flare wider on turns/coasting/backward
    const armPump = (throttle > 0 ? 0.30 : 0.12) * skateActive;
    p.lShX = (-0.14 - sSin * armPump) * skateActive;
    p.lShZ = 0.20 * skateActive + balanceFlare;
    p.lShY = (-0.08 - turnAbs * 0.12) * skateActive;
    p.lElX = (-0.48 - pushR * 0.18 - throttle * 0.14) * skateActive + balanceFlare * 0.18;
    p.lElY = (-0.10 - balanceFlare * 0.25) * skateActive;

    p.rShX = (-0.14 + sSin * armPump) * skateActive;
    p.rShZ = -0.20 * skateActive - balanceFlare;
    p.rShY = (0.08 + turnAbs * 0.12) * skateActive;
    p.rElX = (-0.48 - pushL * 0.18 - throttle * 0.14) * skateActive + balanceFlare * 0.18;
    p.rElY = (0.10 + balanceFlare * 0.25) * skateActive;

    // Single smooth figure-8 crossover infused once every ~6.5s during forward OR backward cruising
    // (alternates Left-over-Right / Right-over-Left each occurrence).
    if (skateActive > 0.35 && pivotMid < 0.35 && turnAbs < 0.72 && !braking) {
      const cycleIdx = Math.floor(now / 6.5);
      const posInCycle = ((now % 6.5) + 6.5) % 6.5;
      const crossDur = 2.3; // one full, silky cross -> deep apex -> uncross glide
      if (posInCycle >= 1.4 && posInCycle <= 1.4 + crossDur) {
        const u = (posInCycle - 1.4) / crossDur;
        const crossLeft = (cycleIdx % 2) === 0;
        drop += applySingleCrossMove(p, u, crossLeft, 0.0, backW > 0.5, turnAbs);
      }
    }
  }

  // Stylish open-hip Mohawk / heel-to-toe flare with torso lead, head spot & sweeping arms
  if (pivotMid > 0.02) {
    const pSmooth = pivotMid * pivotMid * (3 - 2 * pivotMid);
    const leadIsLeft = pivotDir > 0;
    drop = Math.max(drop, 0.088 * pSmooth);
    p.pelvisRotY += pivotDir * 0.16 * pSmooth;
    p.pelvisRotZ -= pivotDir * 0.055 * pSmooth;
    p.spineRotX += 0.06 * pSmooth;
    p.spineRotY += pivotDir * 0.34 * pSmooth;
    p.spineRotZ += pivotDir * 0.10 * pSmooth;
    p.headRotY += pivotDir * 0.28 * pSmooth;
    p.lHipY += 0.42 * pSmooth;
    p.rHipY -= 0.42 * pSmooth;
    p.lHipZ += 0.16 * pSmooth;
    p.rHipZ -= 0.16 * pSmooth;
    p.lKneeX = L(p.lKneeX, 0.28, pSmooth * 0.55);
    p.rKneeX = L(p.rKneeX, 0.28, pSmooth * 0.55);
    p.lShZ = L(p.lShZ, leadIsLeft ? 0.78 : 0.54, pSmooth * 0.72);
    p.rShZ = L(p.rShZ, leadIsLeft ? -0.54 : -0.78, pSmooth * 0.72);
    p.lShX = L(p.lShX, leadIsLeft ? -0.52 : -0.22, pSmooth * 0.58);
    p.rShX = L(p.rShX, leadIsLeft ? -0.22 : -0.52, pSmooth * 0.58);
    p.lElX = L(p.lElX, -0.34, pSmooth * 0.55);
    p.rElX = L(p.rElX, -0.34, pSmooth * 0.55);
    p.lHaX = L(p.lHaX, 0.10 * pivotDir, pSmooth * 0.5);
    p.rHaX = L(p.rHaX, -0.10 * pivotDir, pSmooth * 0.5);
  }

  // Dynamic turning crossovers (forward over-under) & backward C-cut sculls
  const crossW = turnAbs * speedRatio * 0.82 * (1 - pivotMid * 0.65);
  if (crossW > 0.03) {
    const xPhase = Math.sin(playing ? beatPhase * 0.5 : strideP * 1.1);
    const over = Math.max(0, xPhase);
    const under = Math.max(0, -xPhase);
    const isLeftTurn = turnDir > 0;
    const outKey = isLeftTurn ? 'r' : 'l';
    const inKey = isLeftTurn ? 'l' : 'r';
    const sOut = isLeftTurn ? 1 : -1;

    if (backW < 0.5) {
      // Forward crossover: outer skate arcs over inner skate while inner skate pushes under
      p[outKey + 'HipZ'] = L(p[outKey + 'HipZ'], sOut * (0.18 * over - 0.05 * under), crossW);
      p[outKey + 'HipX'] = L(p[outKey + 'HipX'], -0.32 * over + 0.10 * under, crossW);
      p[outKey + 'HipY'] = L(p[outKey + 'HipY'], sOut * 0.20 * over, crossW);
      p[outKey + 'KneeX'] = L(p[outKey + 'KneeX'], 0.34 * over + 0.14, crossW);
      p[inKey + 'HipZ'] = L(p[inKey + 'HipZ'], -sOut * 0.12 * over + sOut * 0.08 * under, crossW);
      p[inKey + 'HipX'] = L(p[inKey + 'HipX'], 0.12 * over - 0.10 * under, crossW);
      p.spineRotY += sOut * 0.16 * crossW;
    } else {
      // Backward crossover / C-cut: inner skate carves wider while outer pulls back smoothly
      p[outKey + 'HipZ'] = L(p[outKey + 'HipZ'], -sOut * 0.20 * over, crossW * 0.8);
      p[outKey + 'HipY'] = L(p[outKey + 'HipY'], -sOut * 0.22 * over, crossW * 0.8);
      p[inKey + 'HipZ'] = L(p[inKey + 'HipZ'], sOut * 0.16 * under, crossW * 0.8);
      p.spineRotY -= sOut * 0.14 * crossW;
    }
    p.lShZ += 0.10 * crossW;
    p.rShZ -= 0.10 * crossW;
  }

  // Natural T-stop stance when braking strongly
  const brakeW = braking && speed > 0.28 ? THREE.MathUtils.clamp(speed / 1.4, 0, 1) * (1 - pivotMid * 0.5) : 0;
  if (brakeW > 0.02) {
    p.spineRotX = L(p.spineRotX, backW < 0.5 ? 0.14 : -0.06, brakeW * 0.78);
    p.spineRotY = L(p.spineRotY, -0.18, brakeW * 0.72);
    p.lHipX = L(p.lHipX, -0.16, brakeW * 0.75);
    p.lKneeX = L(p.lKneeX, 0.26, brakeW * 0.75);
    p.rHipX = L(p.rHipX, 0.22, brakeW * 0.78);
    p.rHipY = L(p.rHipY, -0.74, brakeW * 0.78);
    p.rHipZ = L(p.rHipZ, -0.10, brakeW * 0.78);
    p.rKneeX = L(p.rKneeX, 0.22, brakeW * 0.75);
    p.rFootX = L(p.rFootX, 0.14, brakeW * 0.75);
    p.lShZ = L(p.lShZ, 0.36, brakeW * 0.72);
    p.rShZ = L(p.rShZ, -0.34, brakeW * 0.72);
    drop = L(drop, 0.044, brakeW * 0.75);
  }

  // Relaxed idle stand when stopped without music (music mode keeps upper-body groove!)
  const idleW = playing ? 0 : 1 - skateActive;
  if (idleW > 0.01) {
    const breath = Math.sin(now * 1.55 + sk.seed);
    const shift = Math.sin(now * 0.65 + sk.seed);
    p.pelvisRotY = L(p.pelvisRotY, 0.05 * shift, idleW);
    p.pelvisRotZ = L(p.pelvisRotZ, 0.028 * shift, idleW);
    p.spineRotX = L(p.spineRotX, 0.02 + breath * 0.012, idleW);
    p.headRotY = L(p.headRotY, backW * -0.55 + Math.sin(now * 0.45) * 0.14, idleW);
    p.lHipZ = L(p.lHipZ, 0.065, idleW);
    p.rHipZ = L(p.rHipZ, -0.065, idleW);
    p.lHipY = L(p.lHipY, 0.12, idleW);
    p.rHipY = L(p.rHipY, -0.14, idleW);
    p.lKneeX = L(p.lKneeX, 0.05, idleW);
    p.rKneeX = L(p.rKneeX, 0.06, idleW);
    p.lShX = L(p.lShX, -0.05 + breath * 0.014, idleW);
    p.rShX = L(p.rShX, -0.04 + breath * 0.014, idleW);
    p.lShZ = L(p.lShZ, 0.12, idleW);
    p.rShZ = L(p.rShZ, -0.12, idleW);
    p.lElX = L(p.lElX, -0.22, idleW);
    p.rElX = L(p.rElX, -0.24, idleW);
    drop = L(drop, 0.010 + Math.abs(breath) * 0.003, idleW);
  }

  // Geometric knee flexion keeps wheels planted flush on maple floor (y = 0)
  const kneeHip = drop > 0.0005 ? Math.sqrt((2 * drop) / 0.765) : 0;
  p.pelvisYOffset = -drop;
  p.lHipX -= kneeHip;
  p.rHipX -= kneeHip;
  p.lKneeX += kneeHip * 2.0;
  p.rKneeX += kneeHip * 2.0;
  p.lFootX -= kneeHip;
  p.rFootX -= kneeHip;

  // Authentic carving lean bank (ALWAYS leans INTO the curve, forward OR backward)
  const leanMag = THREE.MathUtils.clamp(sk.leanAngle || 0, -0.44, 0.44);
  p.leanRoll = leanMag * Math.cos(sk.spinYaw);

  // Per-joint exponential smoothing for liquid, zero-snap motion
  const flow = sk._freeFlow || (sk._freeFlow = { last: null });
  const tau = playing ? 0.052 : 0.068;
  const a = 1 - Math.exp(-Math.max(0, dt) / tau);
  if (!flow.last) {
    flow.last = {};
    for (const k of FLOW_KEYS) flow.last[k] = p[k] || 0;
  } else {
    for (const k of FLOW_KEYS) {
      const prev = flow.last[k];
      const next = prev + ((p[k] || 0) - prev) * a;
      flow.last[k] = next;
      p[k] = next;
    }
  }
  return p;
}

function blendSkatePoses(poseA, poseB, t, out = {}) {
  const f = THREE.MathUtils.clamp(t, 0, 1);
  if (f <= 0.001) return poseA;
  if (f >= 0.999) return poseB;
  for (const k of FLOW_KEYS) {
    out[k] = THREE.MathUtils.lerp(poseA[k] || 0, poseB[k] || 0, f);
  }
  out.leanRoll = THREE.MathUtils.lerp(poseA.leanRoll || 0, poseB.leanRoll || 0, f);
  out.wheelSpinDelta = THREE.MathUtils.lerp(poseA.wheelSpinDelta || 0, poseB.wheelSpinDelta || 0, f);
  out.wheelRimHex = f > 0.5 ? poseB.wheelRimHex : poseA.wheelRimHex;
  return out;
}

// =============================================================================
// CINEMATIC CUT DIRECTOR (9 ACTION / MUSIC-VIDEO TRACK-LOCKED SHOTS)
// =============================================================================
const SKATE_SHOTS = [
  // 0: Hero Front 3/4 Pack Shot — dynamic push-in, user front & center with crew trailing in V!
  {
    id: 'packHeroFront34',
    duration: 5.8,
    fov: 46,
    roll: 0.035,
    beatZoom: 2.2,
    shake: 0.028,
    hideHead: false,
    compute: (t, frame, now) => {
      const ease = t * t * (3 - 2 * t);
      const fwd = THREE.MathUtils.lerp(4.7, 3.35, ease);
      const inw = THREE.MathUtils.lerp(2.4, 1.35, ease) + Math.sin(now * 1.1) * 0.28;
      const h = THREE.MathUtils.lerp(0.84, 1.16, ease);
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        h,
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x - frame.tangentX * 0.55,
        1.06,
        frame.z - frame.tangentZ * 0.55
      );
      return { pos, target };
    },
  },
  // 1: Low Skate & Wheel Whip Tracking Shot (maple floor reflections + kinetic pass!)
  {
    id: 'skateLowAngle',
    duration: 4.8,
    fov: 50,
    roll: -0.055,
    beatZoom: 3.0,
    shake: 0.022,
    hideHead: false,
    compute: (t, frame, _now) => {
      const fwd = THREE.MathUtils.lerp(2.9, -1.1, t);
      const inw = THREE.MathUtils.lerp(2.55, 1.75, t);
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        THREE.MathUtils.lerp(0.28, 0.44, t),
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x + frame.tangentX * 0.2,
        0.36,
        frame.z + frame.tangentZ * 0.2
      );
      return { pos, target };
    },
  },
  // 2: Gimbal Hero Orbit Sweep (180° music-video arc around the lead skater!)
  {
    id: 'orbitHeroSweep',
    duration: 5.4,
    fov: 44,
    roll: 0.04,
    beatZoom: 2.6,
    shake: 0.03,
    hideHead: false,
    compute: (t, frame, _now) => {
      const ease = t * t * (3 - 2 * t);
      const angle = THREE.MathUtils.lerp(-0.9, 1.95, ease);
      const radius = THREE.MathUtils.lerp(4.1, 3.3, Math.sin(t * Math.PI));
      const fwd = Math.cos(angle) * radius;
      const inw = Math.sin(angle) * radius;
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        THREE.MathUtils.lerp(1.42, 0.92, Math.sin(t * Math.PI)),
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x,
        1.04,
        frame.z
      );
      return { pos, target };
    },
  },
  // 3: Rail-Side Profile Roller (telephoto parallax + crew line!)
  {
    id: 'railSideProfile',
    duration: 5.0,
    fov: 38,
    roll: 0.0,
    beatZoom: 1.8,
    shake: 0.02,
    hideHead: false,
    compute: (t, frame, _now) => {
      const fwd = THREE.MathUtils.lerp(-1.9, 1.4, t);
      const inw = THREE.MathUtils.lerp(5.4, 4.3, t);
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        THREE.MathUtils.lerp(1.12, 1.36, t),
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x - frame.tangentX * 0.7,
        0.98,
        frame.z - frame.tangentZ * 0.7
      );
      return { pos, target };
    },
  },
  // 4: Dutch-Angle Low Outside Carve (action-film attitude!)
  {
    id: 'dutchCornerDrop',
    duration: 4.4,
    fov: 54,
    roll: -0.095,
    beatZoom: 3.4,
    shake: 0.04,
    hideHead: false,
    compute: (t, frame, _now) => {
      const fwd = THREE.MathUtils.lerp(2.6, 0.6, t);
      const inw = THREE.MathUtils.lerp(-1.55, -1.95, t);
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        THREE.MathUtils.lerp(0.62, 0.92, t),
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x - frame.tangentX * 0.6,
        1.08,
        frame.z - frame.tangentZ * 0.6
      );
      return { pos, target };
    },
  },
  // 5: Rear 3/4 Pack Chase (dynamic lane weave!)
  {
    id: 'packChaseRear',
    duration: 5.2,
    fov: 50,
    roll: 0.045,
    beatZoom: 2.8,
    shake: 0.032,
    hideHead: false,
    compute: (t, frame, now) => {
      const fwd = THREE.MathUtils.lerp(-4.9, -3.5, t);
      const inw = THREE.MathUtils.lerp(2.0, -0.95, t) + Math.sin(now * 1.4) * 0.25;
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        THREE.MathUtils.lerp(1.42, 1.05, t),
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x + frame.tangentX * 3.8,
        1.06,
        frame.z + frame.tangentZ * 3.8
      );
      return { pos, target };
    },
  },
  // 6: Overhead Crane Dive (swoops down from the rafters toward the lead skater!)
  {
    id: 'craneDive',
    duration: 4.8,
    fov: 50,
    roll: 0.03,
    beatZoom: 2.4,
    shake: 0.02,
    hideHead: false,
    compute: (t, frame, _now) => {
      const ease = 1 - Math.pow(1 - t, 2.2);
      const fwd = THREE.MathUtils.lerp(5.8, 2.6, ease);
      const inw = THREE.MathUtils.lerp(4.6, 1.6, ease);
      const h = THREE.MathUtils.lerp(5.4, 1.25, ease);
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * fwd + frame.inwardX * inw,
        h,
        frame.z + frame.tangentZ * fwd + frame.inwardZ * inw
      );
      const target = new THREE.Vector3(
        frame.x - frame.tangentX * 0.4,
        THREE.MathUtils.lerp(0.85, 1.08, ease),
        frame.z - frame.tangentZ * 0.4
      );
      return { pos, target };
    },
  },
  // 7: First-Person Skater POV (clean eye-level view forward of face/headphones — NEVER headless spike!)
  {
    id: 'skaterFpv',
    duration: 3.4,
    fov: 70,
    roll: 0.0,
    beatZoom: 3.2,
    shake: 0.02,
    hideHead: false,
    hideSelf: true,
    compute: (_t, frame, now) => {
      const bob = frame.pelvisYOffset || 0;
      const sway = Math.sin(now * 2.4) * 0.03;
      const pos = new THREE.Vector3(
        frame.x + frame.tangentX * 0.28 + frame.inwardX * sway,
        1.64 + bob + SKATE_HEIGHT,
        frame.z + frame.tangentZ * 0.28 + frame.inwardZ * sway
      );
      const lookFwd = 8.5;
      const target = new THREE.Vector3(
        frame.x + frame.tangentX * lookFwd + frame.inwardX * (frame.curvature * 14),
        1.28 + bob * 0.5,
        frame.z + frame.tangentZ * lookFwd + frame.inwardZ * (frame.curvature * 14)
      );
      return { pos, target };
    },
  },
  // 8: Sweeping Elevated Arena Wide
  {
    id: 'arenaWideSweep',
    duration: 4.0,
    fov: 52,
    roll: 0.0,
    beatZoom: 1.6,
    shake: 0.012,
    hideHead: false,
    compute: (t, frame, now) => {
      const a = now * 0.22 + t * 0.48;
      const pos = new THREE.Vector3(
        Math.cos(a) * 46.0,
        THREE.MathUtils.lerp(6.4, 8.6, t),
        Math.sin(a) * 16.5
      );
      const target = new THREE.Vector3(frame.x * 0.5, 1.0, frame.z * 0.42);
      return { pos, target };
    },
  },
];

// =============================================================================
// MAIN FACTORY
// =============================================================================
export function createSkateScene(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(RINK_LIGHT_THEMES[0].bgColor);
  scene.fog = new THREE.FogExp2(RINK_LIGHT_THEMES[0].fogColor, 0.0072);

  const STEP_SPEEDS = [
    { value: 0.5, label: '1/2' },
    { value: 1.0, label: '1x' },
    { value: 2.0, label: '2x' },
  ];

  const state = {
    themeIndex: 0,
    autoMode: true,
    autoTimer: 0,
    blendFromIdx: 0,
    blendToIdx: 0,
    blendProgress: 1,
    shotIndex: 0,
    shotElapsed: 0,
    currentShot: SKATE_SHOTS[0],
    beatPhase: 0,
    totalBeats: 0,
    routineIdx: 0,
    wasPlaying: false,
    lastDjUpdate: 0,
    baseCruiseSpeed: 4.55,
    strobeFlash: 0,
    lastBeatIdx: -1,
    stepSpeedIdx: 1, // default 1x
    lastSongKey: '',
    // Free Skate state
    freeSkate: false,
    freeFpv: false,
    backwardMode: false,
    crewLeaderS: 5.5,
    crewLeaderSpeed: 0,
    mimicActive: false,
    mimicBlend: 0,
    rejoinBlend: 1, // 1 = locked in formation, < 1 = smoothly gliding back to lead slot
    rejoinStartX: 0,
    rejoinStartZ: 0,
    rejoinStartYaw: 0,
    rejoinStartSpinYaw: 0,
    freeCamPos: new THREE.Vector3(),
    freeCamTarget: new THREE.Vector3(),
    freeCamYaw: 0,
    freeCamInitialized: false,
  };

  const freeInput = {
    throttle: 0,
    steer: 0,
    braking: false,
  };
  const freeSdfScratch = { r: 0, nx: 0, nz: 1, cx: 0 };
  const blendPoseScratch = {};

  function setFreeInput(input) {
    if (!input) {
      freeInput.throttle = 0;
      freeInput.steer = 0;
      freeInput.braking = false;
      return;
    }
    freeInput.throttle = THREE.MathUtils.clamp(input.throttle || 0, 0, 1);
    freeInput.steer = THREE.MathUtils.clamp(input.steer || 0, -1, 1);
    freeInput.braking = Boolean(input.braking);
  }

  function isFreeSkate() {
    return state.freeSkate;
  }

  function isBackwardMode() {
    return state.backwardMode;
  }

  function isFreeFpv() {
    return state.freeFpv;
  }

  function setFreeFpv(enabled) {
    if (!state.freeSkate) {
      state.freeFpv = false;
      return false;
    }
    state.freeFpv = Boolean(enabled);
    if (!state.freeFpv) {
      state.freeCamInitialized = false;
    }
    return state.freeFpv;
  }

  function toggleFreeFpv() {
    if (!state.freeSkate) return false;
    return setFreeFpv(!state.freeFpv);
  }

  function isMimicking() {
    return state.mimicActive;
  }

  function setFreeSkate(enabled) {
    const next = Boolean(enabled);
    if (next === state.freeSkate) return state.freeSkate;
    state.freeSkate = next;
    if (next) {
      // Smoothly break away from the main group preserving EXACT world position, velocity, & heading
      state.crewLeaderS = userSkater.s;
      state.crewLeaderSpeed = userSkater.speed;
      userSkater.freeX = userSkater.sample.x;
      userSkater.freeZ = userSkater.sample.z;
      userSkater.freeHeading = userSkater.sample.headingY;
      userSkater.freeVx = Math.sin(userSkater.freeHeading) * userSkater.speed;
      userSkater.freeVz = Math.cos(userSkater.freeHeading) * userSkater.speed;
      userSkater.leanAngle = 0;
      userSkater.turnRate = 0;
      userSkater.freeStridePhase = state.beatPhase * 0.5;
      state.backwardMode = Math.cos(userSkater.spinYaw) < 0;
      state.mimicActive = false;
      state.mimicBlend = 0;
      state.rejoinBlend = 0;
      state.freeCamYaw = userSkater.freeHeading;
      state.freeCamInitialized = false;
    } else {
      // Smoothly glide back to lock into the previous formation mode (no teleport!)
      state.rejoinStartX = userSkater.freeX ?? userSkater.sample.x;
      state.rejoinStartZ = userSkater.freeZ ?? userSkater.sample.z;
      state.rejoinStartYaw = userSkater.freeHeading ?? userSkater.sample.headingY;
      state.rejoinStartSpinYaw = userSkater.spinYaw;
      state.rejoinBlend = 0;
      state.mimicActive = false;
      state.mimicBlend = 0;
      state.backwardMode = false;
      state.freeFpv = false;
      userSkater.s = state.crewLeaderS;
      userSkater.laneR = USER_LANE_R;
    }
    return state.freeSkate;
  }

  function toggleFreeSkate() {
    return setFreeSkate(!state.freeSkate);
  }

  function triggerFreePivot(toBackward) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    const cur = userSkater.spinYaw || 0;
    const targetMod = toBackward ? Math.PI : 0;
    // Choose a clean ±180° path in the randomized direction
    let delta = Math.atan2(Math.sin(targetMod - cur), Math.cos(targetMod - cur));
    if (Math.abs(delta) < 0.08) return;
    if (Math.abs(Math.abs(delta) - Math.PI) < 0.2) {
      delta = dir * Math.PI;
    } else {
      delta = dir * Math.abs(delta);
    }
    userSkater.pivotDir = dir;
    userSkater.freePivotFrom = cur;
    userSkater.freePivotTo = cur + delta;
    userSkater.freePivotT = 0;
    userSkater.freePivotDur = 1.08;
  }

  function setBackwardMode(enabled) {
    const next = Boolean(enabled);
    if (next !== state.backwardMode) {
      state.backwardMode = next;
      triggerFreePivot(next);
    }
    return state.backwardMode;
  }

  function toggleBackwardMode() {
    if (!state.freeSkate) return false;
    state.backwardMode = !state.backwardMode;
    triggerFreePivot(state.backwardMode);
    return state.backwardMode;
  }

  function getStepSpeed() {
    return STEP_SPEEDS[state.stepSpeedIdx] || STEP_SPEEDS[1];
  }

  function resetStepSpeed() {
    state.stepSpeedIdx = 1; // 1x default
    return getStepSpeed();
  }

  function cycleStepSpeed() {
    // 1x -> 2x -> 1/2 -> 1x
    state.stepSpeedIdx = (state.stepSpeedIdx + 1) % STEP_SPEEDS.length;
    return getStepSpeed();
  }

  // Balanced cinematic rink lighting (rich shadows + crisp readable urban silhouettes!)
  const hemiLight = new THREE.HemisphereLight('#7e6cb8', '#593d24', 1.38);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#ffe4c4', 2.15);
  keyLight.position.set(12, 19, 14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 96;
  keyLight.shadow.camera.left = -60;
  keyLight.shadow.camera.right = 60;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#9ec5ff', 0.95);
  fillLight.position.set(-14, 11, -12);
  scene.add(fillLight);

  const rimLightA = new THREE.PointLight('#ff2e93', 18, 52, 1.45);
  rimLightA.position.set(-14, 8.8, -6);
  scene.add(rimLightA);

  const rimLightB = new THREE.PointLight('#26e6ff', 18, 52, 1.45);
  rimLightB.position.set(14, 8.8, 6);
  scene.add(rimLightB);

  const centerPoolLight = new THREE.PointLight('#ffb83a', 14, 44, 1.4);
  centerPoolLight.position.set(0, 9.5, 0);
  scene.add(centerPoolLight);

  // Subtle warm apron bounce lights so outer dasher wall & crowd always pop
  const apronFillS = new THREE.PointLight('#ffd6ad', 14, 38, 1.4);
  apronFillS.position.set(0, 6.4, 14.5);
  scene.add(apronFillS);

  const apronFillN = new THREE.PointLight('#c7d9ff', 13, 38, 1.4);
  apronFillN.position.set(0, 6.4, -14.5);
  scene.add(apronFillN);

  // Dark patterned perimeter carpet deck outside the doubled oval rink
  const outerApron = new THREE.Mesh(
    new THREE.PlaneGeometry(156, 60),
    new THREE.MeshStandardMaterial({ color: 0x191524, roughness: 0.92, metalness: 0.05 })
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.y = -0.025;
  outerApron.receiveShadow = true;
  scene.add(outerApron);

  // ── FIX: Honey-maple oval floor with CORRECT +Y upward normal! ──
  const mapleTex = createMapleFloorTextures();
  const ovalFloorShape = createOvalShape(HALF_STRAIGHT, RINK_OUTER_R, 48);
  const floorGeo = new THREE.ShapeGeometry(ovalFloorShape, 1);
  // Rotate -PI/2 around X so XY front face normal (+Z) rotates UP to +Y!
  floorGeo.rotateX(-Math.PI / 2);
  const posAttr = floorGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = posAttr.getX(i) * 0.14;
    uvArr[i * 2 + 1] = posAttr.getZ(i) * 0.14;
  }
  floorGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  floorGeo.computeVertexNormals();

  const mapleMat = new THREE.MeshPhysicalMaterial({
    map: mapleTex.albedo,
    roughnessMap: mapleTex.rough,
    color: new THREE.Color(RINK_LIGHT_THEMES[0].woodTint),
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.22,
    clearcoatRoughness: 0.48,
  });
  const mapleFloor = new THREE.Mesh(floorGeo, mapleMat);
  mapleFloor.receiveShadow = true;
  mapleFloor.position.y = 0;
  scene.add(mapleFloor);

  // Dark animated LED floor overlay (fades in smoothly during the "LED Floor" lighting cycle!)
  const ledFloorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBeatPhase: { value: 0 },
      uPulse: { value: 0 },
      uIntensity: { value: 0 },
      uColorA: { value: new THREE.Color('#00e5ff') },
      uColorB: { value: new THREE.Color('#ff2e93') },
      uColorC: { value: new THREE.Color('#c8a951') },
      uHalfStraight: { value: HALF_STRAIGHT },
      uOuterR: { value: RINK_OUTER_R },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBeatPhase;
      uniform float uPulse;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      uniform float uHalfStraight;
      uniform float uOuterR;
      varying vec3 vWorldPos;

      void main() {
        if (uIntensity < 0.005) discard;
        float cx = clamp(vWorldPos.x, -uHalfStraight, uHalfStraight);
        float dx = vWorldPos.x - cx;
        float dz = vWorldPos.z;
        float r = length(vec2(dx, dz));
        float rNorm = r / uOuterR;

        // Crisp subtle grid tiles underneath LED traces
        vec2 tile = abs(fract(vWorldPos.xz * 0.5) - 0.5);
        float gridLine = smoothstep(0.47, 0.495, max(tile.x, tile.y)) * 0.20;

        // Traveling oval chase rings pulsing outward on the beat
        float ringWave = sin(r * 1.45 - uTime * 2.4 - uBeatPhase * 0.5);
        float ring = smoothstep(0.84, 0.99, ringWave);

        // Dual sweeping energy bars gliding down the doubled straightaways
        float trackS = vWorldPos.x * 0.16 + sin(vWorldPos.z * 0.25) * 0.6;
        float sweepA = smoothstep(0.82, 0.985, sin(trackS * 2.2 - uTime * 2.8));
        float sweepB = smoothstep(0.85, 0.99, sin(trackS * 3.1 + uTime * 2.1 + uBeatPhase * 0.25));

        // Edge lane & outer rim chase glow
        float outerGlow = smoothstep(0.86, 0.99, rNorm) * (0.55 + 0.45 * uPulse);
        float laneLine = (1.0 - smoothstep(0.0, 0.18, abs(r - 7.55))) * (0.55 + 0.45 * sin(vWorldPos.x * 0.35 - uTime * 3.5));

        vec3 col = vec3(0.0);
        col += uColorA * (ring * (0.58 + 0.48 * uPulse) + laneLine * 0.72 + gridLine * 0.55);
        col += uColorB * (sweepA * (0.48 + 0.55 * uPulse) + outerGlow * 0.75);
        col += uColorC * (sweepB * (0.30 + 0.35 * uPulse));

        // Subtle center dark medallion pocket so HV logo stays crisp and readable
        float centerMask = smoothstep(2.4, 3.6, length(vWorldPos.xz));
        col *= mix(0.28, 1.0, centerMask);

        gl_FragColor = vec4(col, uIntensity * 0.92);
      }
    `,
  });
  const ledFloorMesh = new THREE.Mesh(floorGeo, ledFloorMat);
  ledFloorMesh.position.y = 0.004;
  ledFloorMesh.visible = false;
  scene.add(ledFloorMesh);

  // Painted rink lane markings (double retro-modern fast/slow lane stripes + inlaid center medallion)
  const makeLaneLine = (r, colorHex, opacity = 0.72) => {
    const pts2 = createOvalPathPoints(HALF_STRAIGHT, r, 48);
    const pts3 = pts2.map((p) => new THREE.Vector3(p.x, 0.006, p.y));
    return new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts3),
      new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity })
    );
  };
  const outerLaneLine = makeLaneLine(7.55, RINK_LIGHT_THEMES[0].secondary, 0.78);
  const outerLaneAccent = makeLaneLine(7.42, '#ffffff', 0.35);
  const innerLaneLine = makeLaneLine(3.25, RINK_LIGHT_THEMES[0].primary, 0.62);
  const railEdgeLine = makeLaneLine(RINK_OUTER_R - 0.18, RINK_LIGHT_THEMES[0].accent, 0.78);
  scene.add(outerLaneLine, outerLaneAccent, innerLaneLine, railEdgeLine);

  const centerMedallionTex = createCenterMedallionTexture();
  const centerMedallionMat = new THREE.MeshStandardMaterial({
    map: centerMedallionTex,
    emissive: new THREE.Color('#ffda88'),
    emissiveMap: centerMedallionTex,
    emissiveIntensity: 0.26,
    roughness: 0.56,
    metalness: 0.08,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
  const centerMedallion = new THREE.Mesh(
    new THREE.PlaneGeometry(5.85, 5.85),
    centerMedallionMat
  );
  centerMedallion.rotation.x = -Math.PI / 2;
  centerMedallion.position.y = 0.007;
  scene.add(centerMedallion);

  const centerMedallionGlowMat = new THREE.MeshStandardMaterial({
    color: RINK_LIGHT_THEMES[0].accent,
    emissive: RINK_LIGHT_THEMES[0].accent,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });
  const centerMedallionRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.86, 0.032, 10, 96),
    centerMedallionGlowMat
  );
  centerMedallionRing.rotation.x = Math.PI / 2;
  centerMedallionRing.position.y = 0.012;
  centerMedallionRing.scale.set(1, 1, 0.45);
  scene.add(centerMedallionRing);

  // Upgraded two-tone padded dasher wall + vertical stanchions + chrome handrail + neon kickplate
  const railPts = createOvalPathPoints(HALF_STRAIGHT, RINK_OUTER_R, 44);
  const railVec3 = railPts.map((p) => new THREE.Vector3(p.x, 0, p.y));
  const railCurve = new THREE.CatmullRomCurve3(railVec3, true, 'catmullrom', 0.06);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x201c2c, roughness: 0.54, metalness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x322b42, roughness: 0.42, metalness: 0.12 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: RINK_LIGHT_THEMES[0].ledColor,
    emissive: RINK_LIGHT_THEMES[0].ledColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const railGlowMat = new THREE.MeshStandardMaterial({
    color: RINK_LIGHT_THEMES[0].railGlow,
    emissive: RINK_LIGHT_THEMES[0].railGlow,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });

  const wallSegs = railPts.length;
  for (let i = 0; i < wallSegs; i++) {
    const a = railPts[i];
    const b = railPts[(i + 1) % wallSegs];
    const len = Math.hypot(b.x - a.x, b.y - a.y) + 0.04;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.y + b.y) * 0.5;
    const yaw = Math.atan2(b.x - a.x, b.y - a.y);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, len), wallMat);
    panel.position.set(midX, 0.51, midZ);
    panel.rotation.y = yaw;
    panel.receiveShadow = true;
    scene.add(panel);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, len), padMat);
    cap.position.set(midX, 1.04, midZ);
    cap.rotation.y = yaw;
    scene.add(cap);

    // Chrome handrail stanchion every 4 segments
    if (i % 4 === 0) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 8), chromeMat);
      post.position.set(a.x, 1.11, a.y);
      scene.add(post);
    }
  }

  const topRail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 128, 0.038, 10, true), chromeMat);
  topRail.position.y = 1.18;
  scene.add(topRail);

  const kickLedCurve = new THREE.CatmullRomCurve3(
    createOvalPathPoints(HALF_STRAIGHT, RINK_OUTER_R - 0.12, 44).map((p) => new THREE.Vector3(p.x, 0.075, p.y)),
    true,
    'catmullrom',
    0.06
  );
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(kickLedCurve, 128, 0.024, 6, true), ledStripMat));

  const railLedCurve = new THREE.CatmullRomCurve3(
    createOvalPathPoints(HALF_STRAIGHT, RINK_OUTER_R - 0.12, 44).map((p) => new THREE.Vector3(p.x, 0.96, p.y)),
    true,
    'catmullrom',
    0.06
  );
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(railLedCurve, 128, 0.018, 6, true), railGlowMat));

  // Urban architectural shell + warm wood slat acoustic wainscoting (full grand doubled rink!)
  const arenaMat = new THREE.MeshStandardMaterial({ color: 0x191524, roughness: 0.90, metalness: 0.16, side: THREE.BackSide });
  const arenaShell = new THREE.Mesh(new THREE.BoxGeometry(126, 13.5, 40), arenaMat);
  arenaShell.position.y = 6.7;
  scene.add(arenaShell);

  const slatTex = createWoodSlatTexture();
  slatTex.repeat.set(22, 1);
  const slatMat = new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.72, metalness: 0.08 });
  const northSlat = new THREE.Mesh(new THREE.BoxGeometry(125.2, 3.2, 0.25), slatMat);
  northSlat.position.set(0, 1.6, -19.6);
  scene.add(northSlat);
  const southSlat = new THREE.Mesh(new THREE.BoxGeometry(125.2, 3.2, 0.25), slatMat);
  southSlat.position.set(0, 1.6, 19.6);
  scene.add(southSlat);

  // Structural steel columns & exposed roof trusses with LED light bars across doubled length
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x262236, metalness: 0.68, roughness: 0.42 });
  for (let x = -56; x <= 56; x += 8) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 39), trussMat);
    beam.position.set(x, 10.6, 0);
    scene.add(beam);

    // Overhead truss LED strip accents
    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 18),
      Math.abs(x) % 16 === 0 ? railGlowMat : ledStripMat
    );
    lightBar.position.set(x, 10.34, 0);
    scene.add(lightBar);

    for (const sz of [-19.2, 19.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11.2, 0.45), trussMat);
      col.position.set(x, 5.6, sz);
      scene.add(col);
      // Vertical architectural wall neon tube accent every other bay
      if (Math.abs(x) % 16 === 8) {
        const wallTube = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 4.4, 0.08),
          (x + sz > 0) ? railGlowMat : ledStripMat
        );
        wallTube.position.set(x, 5.2, sz + (sz < 0 ? 0.34 : -0.34));
        scene.add(wallTube);
      }
    }
  }
  for (const z of [-11.5, 11.5]) {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(116, 0.36, 0.32), trussMat);
    sideBeam.position.set(0, 10.6, z);
    scene.add(sideBeam);
  }

  // Elevated urban DJ booth (wood slat fascia, dual turntables, live EQ wall, line-array stacks)
  const djBooth = new THREE.Group();
  djBooth.position.set(0, 0, -RINK_OUTER_R - 2.35);
  scene.add(djBooth);

  const djBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 2.25, 2.8),
    new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.62, metalness: 0.16 })
  );
  djBase.position.y = 1.125;
  djBooth.add(djBase);

  const djTrim = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.08, 0.08), railGlowMat);
  djTrim.position.set(0, 2.26, 1.42);
  djBooth.add(djTrim);

  // Dual turntables & mixer silhouette on top
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x161822, metalness: 0.72, roughness: 0.3 });
  for (const tx of [-1.15, 1.15]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.72), deckMat);
    deck.position.set(tx, 2.32, 0.65);
    djBooth.add(deck);
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18), chromeMat);
    platter.position.set(tx, 2.40, 0.65);
    djBooth.add(platter);
  }
  const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.72), deckMat);
  mixer.position.set(0, 2.33, 0.65);
  djBooth.add(mixer);

  const djEq = createDjEqDisplay();
  const djScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 2.25),
    new THREE.MeshBasicMaterial({ map: djEq.tex })
  );
  djScreen.position.set(0, 3.65, 1.38);
  djBooth.add(djScreen);

  const djScreenFrame = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.52, 0.16), trussMat);
  djScreenFrame.position.set(0, 3.65, 1.29);
  djBooth.add(djScreenFrame);

  for (const sx of [-4.65, 4.65]) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.4, 1.15), new THREE.MeshStandardMaterial({ color: 0x14141c, roughness: 0.68 }));
    stack.position.set(sx, 1.7, 0.2);
    djBooth.add(stack);
    const wooferRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 8, 20), railGlowMat);
    wooferRing.position.set(sx, 2.35, 0.79);
    djBooth.add(wooferRing);
    const subRing = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.034, 8, 20), ledStripMat);
    subRing.position.set(sx, 1.10, 0.79);
    djBooth.add(subRing);
  }

  // Urban graffiti / graphic mural panels along east/west/south walls
  const muralEast = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 4.4),
    new THREE.MeshBasicMaterial({ map: createUrbanMuralTexture('BOUNCE', '#ff2e93', '#26e6ff') })
  );
  muralEast.position.set(62.2, 4.6, -7.2);
  muralEast.rotation.y = -Math.PI / 2;
  scene.add(muralEast);

  const muralWest = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 4.4),
    new THREE.MeshBasicMaterial({ map: createUrbanMuralTexture('GROOVE', '#ffb83a', '#ff2e93') })
  );
  muralWest.position.set(-62.2, 4.6, 7.2);
  muralWest.rotation.y = Math.PI / 2;
  scene.add(muralWest);

  // Vintage Neon Rink Wall Signs
  const neonSkate = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.1),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('SKATE', '#ff2e93', 'ROLL & BOUNCE'), transparent: true })
  );
  neonSkate.position.set(-59.0, 5.6, -1.5);
  neonSkate.rotation.y = Math.PI / 2;
  scene.add(neonSkate);

  const neonJam = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.1),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('JAM', '#26e6ff', 'SHUFFLE SESSION'), transparent: true })
  );
  neonJam.position.set(59.0, 5.6, 1.5);
  neonJam.rotation.y = -Math.PI / 2;
  scene.add(neonJam);

  const neonRoll = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.85),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('ROLL', '#ffb83a', 'LATE NIGHT RINK'), transparent: true })
  );
  neonRoll.position.set(0, 5.6, 19.0);
  neonRoll.rotation.y = Math.PI;
  scene.add(neonRoll);

  // North-East Skate Rental & Snack Counter facade (gives rich depth along the long straightaway!)
  const rentalGroup = new THREE.Group();
  rentalGroup.position.set(36.0, 0, -17.6);
  scene.add(rentalGroup);

  const counterBody = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 1.15, 2.2),
    new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.65, metalness: 0.14 })
  );
  counterBody.position.y = 0.575;
  rentalGroup.add(counterBody);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(10.7, 0.12, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x2a2638, roughness: 0.35, metalness: 0.25 })
  );
  counterTop.position.y = 1.18;
  rentalGroup.add(counterTop);

  const rentalBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 3.6, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x161220, roughness: 0.8 })
  );
  rentalBackWall.position.set(0, 2.4, -1.35);
  rentalGroup.add(rentalBackWall);

  const rentalSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 1.55),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('RENTAL', '#c8a951', 'SKATES · SNACKS · LOUNGE'), transparent: true })
  );
  rentalSign.position.set(0, 3.85, -1.12);
  rentalGroup.add(rentalSign);

  // Glowing shelf strip inside rental booth
  const shelfGlow = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, 0.08, 0.12),
    new THREE.MeshBasicMaterial({ color: '#ffdfaa' })
  );
  shelfGlow.position.set(0, 2.3, -1.1);
  rentalGroup.add(shelfGlow);

  // East & West elevated mezzanine viewing deck rails for architectural parallax
  for (const dir of [-1, 1]) {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.28, 22),
      new THREE.MeshStandardMaterial({ color: 0x221d2e, roughness: 0.6, metalness: 0.35 })
    );
    deck.position.set(dir * 60.2, 3.6, 0);
    scene.add(deck);
    const mezzRail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.05, 22), trussMat);
    mezzRail.position.set(dir * 58.55, 4.2, 0);
    scene.add(mezzRail);
    const mezzGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 21.6), railGlowMat);
    mezzGlow.position.set(dir * 58.50, 3.62, 0);
    scene.add(mezzGlow);
  }

  // Tufted leather spectator benches with steel frames along the full south deck
  const benchLeatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2c3d, roughness: 0.48, metalness: 0.12 });
  for (const bx of [-34, -22.5, -11.2, 0, 11.2, 22.5, 34]) {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, RINK_OUTER_R + 2.6);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.86), benchLeatherMat);
    seat.position.y = 0.44;
    bench.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.56, 0.15), benchLeatherMat);
    back.position.set(0, 0.78, 0.36);
    bench.add(back);
    for (const lx of [-1.65, 1.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.74), trussMat);
      leg.position.set(lx, 0.22, 0);
      bench.add(leg);
    }
    scene.add(bench);
  }

  // High-top lounge cocktail tables flanking the south benches
  const tableTopMat = new THREE.MeshStandardMaterial({ color: 0x262234, roughness: 0.32, metalness: 0.45 });
  for (const tx of [-41.5, -28.0, -16.8, 16.8, 28.0, 41.5]) {
    const table = new THREE.Group();
    table.position.set(tx, 0, RINK_OUTER_R + 3.8);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.05, 10), trussMat);
    ped.position.y = 0.525;
    table.add(ped);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 16), tableTopMat);
    top.position.y = 1.07;
    table.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 6, 20), ledStripMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.07;
    table.add(rim);
    scene.add(table);
  }

  // Warm Edison string bulbs draped across the doubled south spectator lounge
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffdfaa' });
  for (let i = -28; i <= 28; i++) {
    const bx = i * 1.7;
    const sag = Math.sin(((i + 28) / 56) * Math.PI) * 0.56;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), bulbMat);
    bulb.position.set(bx, 4.45 - sag, RINK_OUTER_R + 2.6);
    scene.add(bulb);
  }

  // Glowing retro-urban arcade cabinets near the north-west wall
  const arcadeMat = new THREE.MeshStandardMaterial({ color: 0x1e1a2c, roughness: 0.48 });
  for (let i = 0; i < 10; i++) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.08, 0.9), arcadeMat);
    cab.position.set(-46.0 + i * 1.52, 1.04, -18.0);
    scene.add(cab);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.52),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#26e6ff' : i % 3 === 1 ? '#ff2e93' : '#ffb83a' })
    );
    scr.position.set(-46.0 + i * 1.52, 1.45, -17.53);
    scene.add(scr);
  }

  // Faceted rotating mirror disco ball suspended over center rink
  const discoGroup = new THREE.Group();
  discoGroup.position.set(0, 7.6, 0);
  scene.add(discoGroup);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), chromeMat);
  cable.position.y = 2.1;
  discoGroup.add(cable);

  const discoBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 2),
    new THREE.MeshStandardMaterial({ color: 0xf4f7ff, metalness: 0.96, roughness: 0.12, flatShading: true })
  );
  discoGroup.add(discoBall);

  // ── FIX: Soft circular mirror-ball light dots (no sharp squares!) ──
  const discoDotTex = createDiscoDotTexture();
  const fleckCount = 190;
  const fleckPos = new Float32Array(fleckCount * 3);
  const fleckColors = new Float32Array(fleckCount * 3);
  const fleckBase = [];
  for (let i = 0; i < fleckCount; i++) {
    const ang = (i / fleckCount) * Math.PI * 2 + (i % 7) * 0.21;
    const rad = 2.4 + ((i * 37) % 100) / 100 * 17.5;
    fleckBase.push({ ang, rad, speed: 0.14 + ((i * 13) % 10) * 0.011 });
    fleckPos[i * 3] = Math.cos(ang) * rad * 2.55;
    fleckPos[i * 3 + 1] = 0.02;
    fleckPos[i * 3 + 2] = Math.sin(ang) * rad * 0.62;
  }
  const fleckGeo = new THREE.BufferGeometry();
  fleckGeo.setAttribute('position', new THREE.BufferAttribute(fleckPos, 3));
  fleckGeo.setAttribute('color', new THREE.BufferAttribute(fleckColors, 3));
  const fleckMat = new THREE.PointsMaterial({
    size: 0.56,
    map: discoDotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.68,
    alphaTest: 0.01,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(fleckGeo, fleckMat));

  // Subtle floating atmospheric arena dust motes catching light
  const moteCount = 120;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.sin(i * 12.7) * 0.5) * 68;
    motePos[i * 3 + 1] = 1.2 + ((i * 7.3) % 8.2);
    motePos[i * 3 + 2] = (Math.cos(i * 9.1) * 0.5) * 28;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.14,
    map: discoDotTex,
    color: '#ffe8cc',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(moteGeo, moteMat));

  // 8 sweeping volumetric spotlight cones across the doubled rink (6 overhead + 2 cross-rink lasers)
  const beamConfigs = [
    { x: -34, y: 10.4, z: -4, phase: 0.0, cosmicOnly: false },
    { x: 0,   y: 10.4, z: -4, phase: 1.0, cosmicOnly: false },
    { x: 34,  y: 10.4, z: -4, phase: 2.0, cosmicOnly: false },
    { x: -34, y: 10.4, z: 4,  phase: 3.1, cosmicOnly: false },
    { x: 0,   y: 10.4, z: 4,  phase: 4.1, cosmicOnly: false },
    { x: 34,  y: 10.4, z: 4,  phase: 5.1, cosmicOnly: false },
    { x: -52, y: 9.8,  z: 0,  phase: 0.8, cosmicOnly: true },
    { x: 52,  y: 9.8,  z: 0,  phase: 3.9, cosmicOnly: true },
  ];
  const spotBeams = beamConfigs.map((bc) => {
    const mesh = createVolumetricBeam(RINK_LIGHT_THEMES[0].spotA);
    const pivot = new THREE.Group();
    pivot.position.set(bc.x, bc.y, bc.z);
    pivot.add(mesh);
    pivot.visible = !bc.cosmicOnly;
    scene.add(pivot);
    return { pivot, mesh, phase: bc.phase, cosmicOnly: bc.cosmicOnly };
  });

  // Dynamic sweeping & flashing PointLights (drive illumination in Cosmic dark mode!)
  const sweepLights = [0, 1, 2, 3].map((i) => {
    const pl = new THREE.PointLight(RINK_LIGHT_THEMES[0].spotA, 0, 26, 1.35);
    pl.position.set(Math.cos(i * Math.PI * 0.5) * 9, 4.4, Math.sin(i * Math.PI * 0.5) * 7);
    scene.add(pl);
    return { light: pl, phase: i * 1.57 };
  });
  const strobeLight = new THREE.PointLight('#eef6ff', 0, 42, 1.2);
  strobeLight.position.set(0, 8.2, 0);
  scene.add(strobeLight);

  // =============================================================================
  // SKATER CAST: USER FRONT & CENTER + 5 URBAN CREW + 28 INNER CASUAL SKATERS
  // =============================================================================
  const shadowTex = createContactShadowTexture();
  const userShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 1.08),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.58 })
  );
  userShadow.rotation.x = -Math.PI / 2;
  userShadow.position.y = 0.009;
  scene.add(userShadow);

  const userMount = new THREE.Group();
  scene.add(userMount);

  const userSkater = {
    isUser: true,
    isCrew: true,
    laneR: USER_LANE_R,
    dsOffset: 0,
    s: 5.5,
    targetSpeed: state.baseCruiseSpeed,
    speed: 0,
    motionState: 'idle',
    stateTimer: 0,
    pushoffTimer: 0,
    pushoffBlend: 0,
    brakeBlend: 0,
    skateBlend: 0,
    spinYaw: 0,
    styleVar: 0,
    seed: 0.3,
    personalPhase: 0,
    reactionDelay: 0,
    decelRate: 1.95,
    curvature: 0,
    pose: {},
    sample: {},
  };

  // Independent track cursor that leads the crew formation while the user breaks away in Free Skate
  const crewLeadSkater = {
    isUser: false,
    isCrew: true,
    laneR: USER_LANE_R,
    dsOffset: 0,
    s: 5.5,
    targetSpeed: state.baseCruiseSpeed,
    speed: 0,
    motionState: 'idle',
    stateTimer: 0,
    pushoffTimer: 0,
    pushoffBlend: 0,
    brakeBlend: 0,
    skateBlend: 0,
    spinYaw: 0,
    styleVar: 0,
    seed: 0.3,
    personalPhase: 0,
    reactionDelay: 0,
    decelRate: 1.95,
    curvature: 0,
    pose: {},
    sample: { x: 0, z: USER_LANE_R },
  };

  // ── FIX: Crew arranged in a staggered V / trailing diamond so the USER is ALWAYS
  // front-and-center unobstructed in packHeroFront34! ──
  const CREW_SPECS = [
    // Right flank slightly behind user (varsity oxblood / cream sleeves, gold chain, backwards cap)
    { laneR: 10.15, dsOffset: -1.15, style: 'varsity', skin: 0x7a4e32, top: 0x7f1d2d, sleeve: 0xede7db, accent: 0xf5c451, rib: 0x261c22, pants: 0x2e3b52, boot: 0xf6f3ee, wheelRim: '#ff2e93', hat: 'cap', capBack: true, shades: true, chain: true, goldChain: true, cargo: true, heightScale: 1.02, styleVar: 0.38, seed: 1.1 },
    // Left flank slightly behind user (oversized slate-blue hoodie, white track stripes, cuffed beanie)
    { laneR: 8.15, dsOffset: -1.25, style: 'hoodie', skin: 0x99633e, top: 0x2e4a6e, sleeve: 0x2e4a6e, accent: 0x26e6ff, rib: 0x182538, pants: 0x1f2430, boot: 0xf4f6f9, wheelRim: '#26e6ff', hat: 'beanie', chain: true, trackStripe: true, heightScale: 0.98, styleVar: -0.35, seed: 2.3 },
    // Center rear anchor (camel/tan puffer vest feel, black cargos, locs + shades)
    { laneR: 9.15, dsOffset: -2.85, style: 'puffer', skin: 0x5c3924, top: 0xc28a49, sleeve: 0x24232c, accent: 0x38d9f5, rib: 0x24232c, pants: 0x262a34, boot: 0xf7f5f0, wheelRim: '#ffb83a', hat: 'locs', shades: true, chain: true, goldChain: true, cargo: true, heightScale: 1.04, styleVar: 0.22, seed: 3.7 },
    // Deep left wing (female #1: cream cropped fleece zip hoodie, olive cargos, afro puff + hoops)
    { laneR: 8.05, dsOffset: -3.25, style: 'hoodie', skin: 0xb07c56, top: 0xe6dfd3, sleeve: 0xe6dfd3, accent: 0xff5fa2, rib: 0x383238, pants: 0x454f3b, boot: 0xf5f5f5, wheelRim: '#26e6ff', hat: 'afro', hoops: true, cargo: true, heightScale: 0.95, styleVar: -0.22, seed: 4.5 },
    // Deep right wing (female #2: forest-green cropped varsity jacket, cream sleeves, washed indigo jeans, half-up box braids + hoops)
    { laneR: 10.55, dsOffset: -2.75, style: 'varsity', skin: 0xb9825c, top: 0x244f42, sleeve: 0xece8df, accent: 0xffb83a, rib: 0x182b25, pants: 0x3b4d6b, boot: 0xf5f5f5, wheelRim: '#ff2e93', hat: 'afro', hoops: true, heightScale: 0.97, styleVar: 0.28, seed: 5.9 },
  ];

  const crewSkaters = CREW_SPECS.map((cfg) => {
    const npc = buildNpcSkater({ ...cfg, isCrew: true }, shadowTex);
    scene.add(npc.root);
    return {
      isUser: false,
      isCrew: true,
      npc,
      laneR: cfg.laneR,
      dsOffset: cfg.dsOffset,
      s: userSkater.s + cfg.dsOffset,
      targetSpeed: state.baseCruiseSpeed,
      speed: 0,
      motionState: 'idle',
      stateTimer: 0,
      pushoffTimer: 0,
      pushoffBlend: 0,
      brakeBlend: 0,
      skateBlend: 0,
      spinYaw: 0,
      styleVar: cfg.styleVar,
      seed: cfg.seed,
      personalPhase: 0,
      reactionDelay: 0.04,
      decelRate: 1.95,
      curvature: 0,
      pose: {},
      sample: {},
    };
  });

  // Upgrade ALL 5 crew skaters seamlessly to their Meshy-generated rigged GLB models!
  const CREW_GLB_CONFIGS = [
    { url: './models/skater_varsity.glb', boot: 0x6f1d2b, accent: 0xf0e9dc, wheelRim: '#ff2e93' },
    { url: './models/skater_hoodie.glb',  boot: 0x2c486b, accent: 0x26e6ff, wheelRim: '#26e6ff' },
    { url: './models/skater_puffer.glb',  boot: 0xa6743d, accent: 0x1e2028, wheelRim: '#ffb83a' },
    { url: './models/skater_cream.glb?v=3',  boot: 0xe8e0d2, accent: 0x4b563f, wheelRim: '#26e6ff' },
    { url: './models/skater_forest.glb?v=2', boot: 0x214a3e, accent: 0xede8dd, wheelRim: '#ff2e93' },
  ];

  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(getSharedDracoLoader('./draco/'));

  function buildNpcShoeFreeIndex(mesh, cutHeight = 0.132) {
    const geo = mesh?.geometry;
    const pos = geo?.attributes?.position;
    if (!geo || !pos) return null;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (maxY - minY < 1.2) return null;
    const cutoff = minY + cutHeight;
    const idxAttr = geo.index;
    const count = idxAttr ? idxAttr.count : pos.count;
    const kept = [];
    for (let i = 0; i < count; i += 3) {
      const a = idxAttr ? idxAttr.getX(i) : i;
      const b = idxAttr ? idxAttr.getX(i + 1) : i + 1;
      const c = idxAttr ? idxAttr.getX(i + 2) : i + 2;
      if (pos.getY(a) < cutoff && pos.getY(b) < cutoff && pos.getY(c) < cutoff) {
        continue;
      }
      kept.push(a, b, c);
    }
    if (kept.length === 0 || kept.length === count) return null;
    const arr = pos.count > 65535 ? new Uint32Array(kept) : new Uint16Array(kept);
    return new THREE.BufferAttribute(arr, 1);
  }

  // Remove the baked-in white sneaker triangles (sampled from the base-colour texture) so only the
  // pants hem remains and the quad skate boot sits cleanly inside it.
  function stripBakedSneakers(obj, maxY) {
    const geo = obj.geometry, pos = geo?.attributes?.position, uv = geo?.attributes?.uv;
    const img = obj.material?.map?.image;
    if (!geo || !pos || !uv || !img || !geo.index) return null;
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const data = cx.getImageData(0, 0, cv.width, cv.height).data;
    let minY = Infinity;
    for (let i = 0; i < pos.count; i++) minY = Math.min(minY, pos.getY(i));
    const lim = minY + maxY;
    const idx = geo.index, kept = [];
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
      const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c);
      if (Math.max(ya, yb, yc) < lim) {
        const u = (uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3;
        const v = (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3;
        const px = Math.min(cv.width - 1, Math.max(0, Math.floor(u * cv.width)));
        const py = Math.min(cv.height - 1, Math.max(0, Math.floor(v * cv.height)));
        const o = (py * cv.width + px) * 4;
        const r = data[o], g = data[o + 1], bl = data[o + 2];
        const luma = (r + g + bl) / 3;
        if (luma > 150 && Math.max(r, g, bl) - Math.min(r, g, bl) < 40) continue; // white shoe
        if (Math.max(ya, yb, yc) < minY + 0.045) continue; // sole
      }
      kept.push(a, b, c);
    }
    if (kept.length === idx.count) return null;
    return new THREE.BufferAttribute(pos.count > 65535 ? new Uint32Array(kept) : new Uint16Array(kept), 1);
  }
  // Clean projected face for GLB skaters whose baked face texture is shredded by mesh decimation.
  // Duplicates the front-face triangles into a skinned overlay (same skeleton => rigid with the head),
  // planar-maps a clean portrait onto them, and feathers the edges with an alpha mask.
  function addFaceOverlay(model, cfg) {
    let src = null;
    model.traverse((o) => { if (o.isSkinnedMesh && !src && (o.geometry?.attributes?.position?.count || 0) > 5000) src = o; });
    if (!src) return;
    const g = src.geometry;
    const pos = g.attributes.position, nor = g.attributes.normal;
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const idx = g.index;
    if (!pos || !nor || !si || !sw || !idx) return;
    const { cx, eyeY, nx, ny, yMin, yMax, halfW } = cfg;
    const inFace = (i) => {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      return y > yMin && y < yMax && Math.abs(x - cx) < halfW && z > 0.0 && nor.getZ(i) > 0.15;
    };
    // Wrap the portrait around the head (cylindrical) instead of flat-projecting it, so it doesn't smear at oblique angles
    let zMax = -Infinity;
    for (let i = 0; i < pos.count; i++) if (inFace(i) && pos.getZ(i) > zMax) zMax = pos.getZ(i);
    const headR = Math.max(0.08, halfW * 1.05);
    const zc = zMax - headR;
    const remap = new Map();
    const P = [], N = [], UV = [], SI = [], SW = [], I = [];
    const take = (i) => {
      let k = remap.get(i);
      if (k !== undefined) return k;
      k = P.length / 3;
      remap.set(i, k);
      const off = 0.0014;
      P.push(pos.getX(i) + nor.getX(i) * off, pos.getY(i) + nor.getY(i) * off, pos.getZ(i) + nor.getZ(i) * off);
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      const x = pos.getX(i), y = pos.getY(i);
      const arc = Math.atan2(x - cx, Math.max(0.02, pos.getZ(i) - zc));
      UV.push(0.5 + (arc * headR) / nx, cfg.vEye + (y - eyeY) / ny);
      SI.push(si.getX(i), si.getY(i), si.getZ(i), si.getW(i));
      SW.push(sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i));
      return k;
    };
    for (let t = 0; t < idx.count; t += 3) {
      const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
      if (inFace(a) && inFace(b) && inFace(c)) I.push(take(a), take(b), take(c));
    }
    if (I.length < 30) return;
    const og = new THREE.BufferGeometry();
    og.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    og.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    og.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    og.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
    og.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    og.setIndex(I);

    const mc = document.createElement('canvas');
    mc.width = mc.height = 256;
    const mx = mc.getContext('2d');
    mx.fillStyle = '#000';
    mx.fillRect(0, 0, 256, 256);
    const grd = mx.createRadialGradient(128, 110, 10, 128, 110, 128);
    grd.addColorStop(0.0, '#fff');
    grd.addColorStop(cfg.maskSolid, '#fff');
    grd.addColorStop(1.0, '#000');
    mx.save();
    mx.translate(128, 110);
    mx.scale(cfg.maskRx, cfg.maskRy);
    mx.translate(-128, -110);
    mx.fillStyle = grd;
    mx.fillRect(0, 0, 256, 256);
    mx.restore();
    const maskTex = new THREE.CanvasTexture(mc);
    const faceTex = new THREE.TextureLoader().load(cfg.url, undefined, undefined, () => {});
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({
      map: faceTex, alphaMap: maskTex, transparent: true, depthWrite: false,
      roughness: 0.62, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const ov = new THREE.SkinnedMesh(og, mat);
    ov.name = 'FaceOverlay';
    ov.frustumCulled = false;
    ov.renderOrder = 2;
    src.parent.add(ov);
    ov.bind(src.skeleton, src.bindMatrix);
  }
  const glbLoadPromises = [];
  const glbTemplateCache = new Map();
  let glbAllReady = false;

  function loadGlbTemplate(url, stripSneakers) {
    const cacheKey = `${url}|${stripSneakers ? 1 : 0}`;
    if (glbTemplateCache.has(cacheKey)) return glbTemplateCache.get(cacheKey);
    const promise = new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (!gltf?.scene) {
            reject(new Error(`Empty GLTF scene for ${url}`));
            return;
          }
          gltf.scene.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              obj.frustumCulled = false;
              // Trim original GLB sneakers once on the cached template so they NEVER poke out of the quad skates!
              const trimmedIdx = stripSneakers
                ? (stripBakedSneakers(obj, 0.2) || buildNpcShoeFreeIndex(obj, 0.05))
                : buildNpcShoeFreeIndex(obj, 0.132);
              if (trimmedIdx) obj.geometry.setIndex(trimmedIdx);
            }
          });
          resolve(gltf.scene);
        },
        undefined,
        reject
      );
    });
    glbTemplateCache.set(cacheKey, promise);
    return promise;
  }

  function upgradeNpcSkaterToGlb(targetSk, glbCfg) {
    // Hide procedural placeholder so old skaters never flash before the final GLB loads
    if (targetSk?.npc?.root) targetSk.npc.root.visible = false;
    let resolveOne;
    const p = new Promise((resolve) => {
      resolveOne = resolve;
    });
    glbLoadPromises.push(p);

    loadGlbTemplate(glbCfg.url, Boolean(glbCfg.stripSneakers)).then(
      (templateScene) => {
        if (!targetSk) {
          resolveOne(false);
          return;
        }
        const model = cloneSkinned(templateScene);
        if (targetSk.modelScale && targetSk.modelScale !== 1) {
          model.scale.setScalar(targetSk.modelScale);
        }

        if (glbCfg.face) addFaceOverlay(model, glbCfg.face);

        const bones = {};
        model.traverse((obj) => {
          if (obj.isBone || obj.type === 'Bone') bones[obj.name] = obj;
        });
        const findB = (...names) => names.map((n) => bones[n]).find(Boolean) || null;
        const pelvis = findB('Hips');
        const spine = findB('Spine');
        const head = findB('Head');
        const leftArm = { shoulder: findB('LeftArm'), elbow: findB('LeftForeArm'), hand: findB('LeftHand') };
        const rightArm = { shoulder: findB('RightArm'), elbow: findB('RightForeArm'), hand: findB('RightHand') };
        const leftLeg = { hip: findB('LeftUpLeg'), knee: findB('LeftLeg'), foot: findB('LeftFoot') };
        const rightLeg = { hip: findB('RightUpLeg'), knee: findB('RightLeg'), foot: findB('RightFoot') };
        if (!pelvis || !spine || !head || !leftArm.shoulder || !rightArm.shoulder || !leftLeg.hip || !rightLeg.hip) {
          resolveOne(false);
          return;
        }

        const root = new THREE.Group();
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(1.06, 1.06),
          new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.56 })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.009;
        root.add(shadow);

        const rig = new THREE.Group();
        rig.position.y = SKATE_HEIGHT;
        rig.add(model);
        root.add(rig);

        root.updateMatrixWorld(true);
        const allJoints = [
          pelvis, spine, head,
          leftArm.shoulder, leftArm.elbow, leftArm.hand,
          rightArm.shoulder, rightArm.elbow, rightArm.hand,
          leftLeg.hip, leftLeg.knee, leftLeg.foot,
          rightLeg.hip, rightLeg.knee, rightLeg.foot,
        ];
        for (const b of allJoints) {
          if (!b) continue;
          const wq = new THREE.Quaternion();
          b.getWorldQuaternion(wq);
          b.userData.restPos = b.position.clone();
          b.userData.restQuat = b.quaternion.clone();
          b.userData.restWorldQuat = wq;
          b.userData.invRestWorldQuat = wq.clone().invert();
        }

        // Attach outfit-matched high-top quad skates tucked cleanly over both GLB feet
        const bootMat = new THREE.MeshStandardMaterial({ color: glbCfg.boot, roughness: 0.44, metalness: 0.12 });
        const accentMat = new THREE.MeshStandardMaterial({ color: glbCfg.accent, roughness: 0.55, metalness: 0.08 });
        const soleMat = new THREE.MeshStandardMaterial({ color: 0xeaecef, roughness: 0.78 });
        const rimMat = new THREE.MeshStandardMaterial({
          color: glbCfg.wheelRim,
          emissive: glbCfg.wheelRim,
          emissiveIntensity: 0.95,
          roughness: 0.25,
        });
        const wheels = [];
        for (const fb of [leftLeg.foot, rightLeg.foot]) {
          if (!fb) continue;
          const skObj = buildQuadSkateMesh(bootMat, accentMat, rimMat, soleMat);
          const wp = new THREE.Vector3();
          fb.getWorldPosition(wp);
          const holder = new THREE.Group();
          holder.quaternion.copy(fb.userData.invRestWorldQuat);
          const footY = Math.max(0.06, Math.min(0.16, wp.y - SKATE_HEIGHT));
          skObj.group.position.set(0, -footY + 0.105, -0.004);
          skObj.group.scale.set(1.18, 1.08, 1.16);
          holder.add(skObj.group);
          fb.add(holder);
          wheels.push(...skObj.wheels);
        }

        const oldNpc = targetSk.npc;
        root.position.copy(oldNpc.root.position);
        root.rotation.copy(oldNpc.root.rotation);
        rig.rotation.copy(oldNpc.rig.rotation);
        scene.remove(oldNpc.root);
        scene.add(root);

        const footAnchors = captureSkaterFootAnchors(rig, leftLeg.foot, rightLeg.foot, 0);

        targetSk.npc = {
          isGlb: true,
          root,
          rig,
          footAnchors,
          pelvis,
          spine,
          head,
          leftArm,
          rightArm,
          leftLeg,
          rightLeg,
          wheels,
          rimMat,
          shadow,
        };
        resolveOne(true);
      },
      (err) => {
        console.warn(`[skateScene] Optional ${glbCfg.url} skipped:`, err);
        if (targetSk?.npc?.root) targetSk.npc.root.visible = true;
        resolveOne(false);
      }
    );
  }

  CREW_GLB_CONFIGS.forEach((glbCfg, idx) => {
    upgradeNpcSkaterToGlb(crewSkaters[idx], glbCfg);
  });

  // 28 inner-rink casual skaters (4x original cast) with varied urban outfits, speeds & independent phases
  const INNER_BASE_SPECS = [
    { laneR: 6.7,  sStart: 4.0,  speed: 2.85, style: 'hoodie',  skin: 0xc99672, top: 0x385a82, sleeve: 0x385a82, accent: 0x7dd3fc, rib: 0x1f344d, pants: 0x2c3446, boot: 0xf4f4f6, wheelRim: '#60a5fa', hat: 'none', heightScale: 0.94, seed: 7.2 },
    { laneR: 6.1,  sStart: 22.0, speed: 2.55, style: 'varsity', skin: 0x6f452c, top: 0x8a3048, sleeve: 0xebe6dc, accent: 0xfbbf24, rib: 0x291a20, pants: 0x232530, boot: 0xf5f5f5, wheelRim: '#fbbf24', hat: 'afro', hoops: true, heightScale: 0.96, seed: 8.4 },
    { laneR: 5.5,  sStart: 41.0, speed: 2.35, style: 'puffer',  skin: 0xe0b596, top: 0x2d6654, sleeve: 0x242830, accent: 0x34d399, rib: 0x1f242c, pants: 0x323846, boot: 0xfafafa, wheelRim: '#34d399', hat: 'beanie', cargo: true, heightScale: 1.01, seed: 9.8 },
    { laneR: 4.85, sStart: 60.0, speed: 2.15, style: 'hoodie',  skin: 0x8b5a3c, top: 0x6b3e78, sleeve: 0x6b3e78, accent: 0xf0abfc, rib: 0x2b1a30, pants: 0x222430, boot: 0xf0f4f8, wheelRim: '#e879f9', hat: 'cap', capBack: true, heightScale: 0.92, seed: 11.1 },
    { laneR: 4.2,  sStart: 78.0, speed: 1.98, style: 'puffer',  skin: 0xd6a580, top: 0xb06e35, sleeve: 0xded9cf, accent: 0xffd26b, rib: 0x2d2620, pants: 0x2e3545, boot: 0xf5f2eb, wheelRim: '#ffd26b', hat: 'locs', heightScale: 0.96, seed: 12.6 },
    { laneR: 5.85, sStart: 94.0, speed: 2.65, style: 'varsity', skin: 0x593622, top: 0x2a455e, sleeve: 0xeae6de, accent: 0x38d9f5, rib: 0x1b2430, pants: 0x232632, boot: 0xf3f4f6, wheelRim: '#38d9f5', hat: 'cap', chain: true, heightScale: 1.02, seed: 14.2 },
    { laneR: 3.7,  sStart: 15.0, speed: 1.85, style: 'hoodie',  skin: 0xb9825c, top: 0x7d323e, sleeve: 0x7d323e, accent: 0xfda4af, rib: 0x2b171b, pants: 0x292d38, boot: 0xebeef2, wheelRim: '#fb7185', hat: 'beanie', trackStripe: true, heightScale: 0.90, seed: 15.7 },
  ];

  // Expand to 28 skaters (4 waves x 7 models) spread smoothly across the inner lane band (3.52 - 7.05)
  // with distinct individual cruising speeds from relaxed (1.48 m/s) to brisk (3.42 m/s).
  // Exactly 5 innermost skaters are allowed to cross just inside the 3.25 inner line (down to 2.92).
  const INNER_LANE_MIN = 3.52;
  const INNER_CROSS_MIN = 2.92;
  const INNER_CROSS_COUNT = 5;
  const INNER_LANE_MAX = 7.05;
  const INNER_COPY_COUNT = 4;
  const INNER_SPEED_OFFSETS = [0.0, -0.34, 0.38, -0.16];
  const INNER_SCALE_VARIATIONS = [1.0, 0.96, 1.03, 0.98];
  const INNER_SPECS = [];
  const totalInnerCount = INNER_BASE_SPECS.length * INNER_COPY_COUNT;
  for (let copy = 0; copy < INNER_COPY_COUNT; copy++) {
    for (let i = 0; i < INNER_BASE_SPECS.length; i++) {
      const base = INNER_BASE_SPECS[i];
      const globalIdx = copy * INNER_BASE_SPECS.length + i;
      // Spread lanes evenly across [3.62, 6.90] so faster and slower skaters share space comfortably
      const laneBandT = ((globalIdx * 11) % totalInnerCount) / (totalInnerCount - 1);
      const laneR = copy === 0 ? base.laneR : Number((3.62 + laneBandT * 3.28).toFixed(2));
      const perim = ovalPerimeter(laneR);
      // Evenly stagger starting positions around the full oval perimeter with slight wave shift
      const sStart = (globalIdx * (perim / totalInnerCount) + copy * 11.5) % perim;
      // Combine lane-position pace bias (slightly quicker further out) + individual speed variance
      const laneBias = (laneR - 5.2) * 0.14;
      const individualJitter = (((globalIdx * 17) % 11) - 5) * 0.085;
      const rawSpeed = base.speed + INNER_SPEED_OFFSETS[copy] + laneBias + individualJitter;
      const speed = Number(THREE.MathUtils.clamp(rawSpeed, 1.48, 3.42).toFixed(2));
      INNER_SPECS.push({
        ...base,
        laneR,
        sStart,
        speed,
        glbIndex: i,
        heightScale: Number((base.heightScale * INNER_SCALE_VARIATIONS[copy]).toFixed(3)),
        modelScale: INNER_SCALE_VARIATIONS[copy],
        seed: Number((base.seed + copy * 13.3 + i * 0.9).toFixed(2)),
      });
    }
  }

  // Mark the 5 innermost skaters so they can drift just inside the 3.25 inner line to even out space
  INNER_SPECS
    .map((spec, idx) => ({ idx, laneR: spec.laneR }))
    .sort((a, b) => a.laneR - b.laneR)
    .slice(0, INNER_CROSS_COUNT)
    .forEach(({ idx }, rank) => {
      INNER_SPECS[idx].canCrossInnerLine = true;
      INNER_SPECS[idx].laneR = Number((3.04 + rank * 0.085).toFixed(2));
    });

  const innerSkaters = INNER_SPECS.map((cfg) => {
    const npc = buildNpcSkater({ ...cfg, isCrew: false }, shadowTex);
    scene.add(npc.root);
    return {
      isUser: false,
      isCrew: false,
      npc,
      laneR: cfg.laneR,
      laneOffset: 0,
      canCrossInnerLine: Boolean(cfg.canCrossInnerLine),
      modelScale: cfg.modelScale,
      dsOffset: 0,
      s: cfg.sStart,
      targetSpeed: cfg.speed,
      speed: 0,
      motionState: 'idle',
      stateTimer: 0,
      pushoffTimer: 0,
      pushoffBlend: 0,
      brakeBlend: 0,
      skateBlend: 0,
      spinYaw: 0,
      styleVar: 0,
      seed: cfg.seed,
      personalPhase: cfg.seed * 1.4,
      reactionDelay: 0.14 + (cfg.seed % 0.52),
      decelRate: 1.35 + (cfg.seed % 0.65),
      curvature: 0,
      pose: {},
      sample: {},
    };
  });

  // Upgrade ALL 28 inner-rink casual skaters seamlessly to the 7 cached Meshy-generated rigged GLB models!
  const INNER_GLB_CONFIGS = [
    { url: './models/skater_inner_slate.glb',    boot: 0x385a82, accent: 0x7dd3fc, wheelRim: '#60a5fa' },
    { url: './models/skater_inner_burgundy.glb', boot: 0x8a3048, accent: 0xfbbf24, wheelRim: '#fbbf24' },
    { url: './models/skater_inner_emerald.glb',  boot: 0x2d6654, accent: 0x34d399, wheelRim: '#34d399' },
    { url: './models/skater_inner_plum.glb',     boot: 0x6b3e78, accent: 0xf0abfc, wheelRim: '#e879f9' },
    { url: './models/skater_inner_amber.glb',    boot: 0xb06e35, accent: 0xffd26b, wheelRim: '#ffd26b' },
    { url: './models/skater_inner_navy.glb',     boot: 0x2a455e, accent: 0x38d9f5, wheelRim: '#38d9f5' },
    { url: './models/skater_inner_crimson.glb',  boot: 0x7d323e, accent: 0xfda4af, wheelRim: '#fb7185' },
  ];
  innerSkaters.forEach((sk, idx) => {
    upgradeNpcSkaterToGlb(sk, INNER_GLB_CONFIGS[INNER_SPECS[idx].glbIndex]);
  });
  const glbReadyPromise = Promise.all(glbLoadPromises).then(() => {
    glbAllReady = true;
    return true;
  });

  // =============================================================================
  // LIGHTING THEME APPLICATION (WITH SMOOTH AUTO-CYCLE CROSS-FADE & COSMIC MODE)
  // =============================================================================
  const cTmp = new THREE.Color();
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const lerpCol = (target, hexA, hexB, f) => {
    cA.set(hexA);
    cB.set(hexB);
    target.copy(cA).lerp(cB, f);
  };
  const lerpColIntoArr = (arr, offset, hexA, hexB, f) => {
    cA.set(hexA);
    cB.set(hexB);
    cA.lerp(cB, f);
    arr[offset] = cA.r;
    arr[offset + 1] = cA.g;
    arr[offset + 2] = cA.b;
  };
  const cosmicAmount = () => {
    const a = RINK_LIGHT_THEMES[state.blendFromIdx]?.cosmic ? 1 : 0;
    const b = RINK_LIGHT_THEMES[state.blendToIdx]?.cosmic ? 1 : 0;
    return THREE.MathUtils.lerp(a, b, state.blendProgress);
  };
  const ledFloorAmount = () => {
    const a = RINK_LIGHT_THEMES[state.blendFromIdx]?.ledFloor ? 1 : 0;
    const b = RINK_LIGHT_THEMES[state.blendToIdx]?.ledFloor ? 1 : 0;
    return THREE.MathUtils.lerp(a, b, state.blendProgress);
  };

  function applyBlendedTheme(idxA, idxB, rawF) {
    const f = smoothstep(0, 1, rawF);
    const tA = RINK_LIGHT_THEMES[idxA];
    const tB = RINK_LIGHT_THEMES[idxB];

    lerpCol(scene.background, tA.bgColor, tB.bgColor, f);
    lerpCol(scene.fog.color, tA.fogColor, tB.fogColor, f);
    lerpCol(hemiLight.color, tA.hemiSky, tB.hemiSky, f);
    lerpCol(hemiLight.groundColor, tA.hemiGround, tB.hemiGround, f);
    hemiLight.intensity = THREE.MathUtils.lerp(tA.hemiInt, tB.hemiInt, f);
    lerpCol(keyLight.color, tA.keyColor, tB.keyColor, f);
    keyLight.intensity = THREE.MathUtils.lerp(tA.keyInt, tB.keyInt, f);
    lerpCol(fillLight.color, tA.fillColor, tB.fillColor, f);
    fillLight.intensity = THREE.MathUtils.lerp(tA.fillInt, tB.fillInt, f);
    apronFillS.intensity = THREE.MathUtils.lerp(tA.apronS, tB.apronS, f);
    apronFillN.intensity = THREE.MathUtils.lerp(tA.apronN, tB.apronN, f);

    lerpCol(rimLightA.color, tA.spotA, tB.spotA, f);
    lerpCol(rimLightB.color, tA.spotB, tB.spotB, f);
    lerpCol(centerPoolLight.color, tA.spotC, tB.spotC, f);
    lerpCol(mapleMat.color, tA.woodTint, tB.woodTint, f);

    lerpCol(outerLaneLine.material.color, tA.secondary, tB.secondary, f);
    lerpCol(innerLaneLine.material.color, tA.primary, tB.primary, f);
    lerpCol(railEdgeLine.material.color, tA.accent, tB.accent, f);
    lerpCol(centerMedallionGlowMat.color, tA.accent, tB.accent, f);
    lerpCol(centerMedallionGlowMat.emissive, tA.accent, tB.accent, f);

    lerpCol(ledStripMat.color, tA.ledColor, tB.ledColor, f);
    lerpCol(ledStripMat.emissive, tA.ledColor, tB.ledColor, f);
    lerpCol(railGlowMat.color, tA.railGlow, tB.railGlow, f);
    lerpCol(railGlowMat.emissive, tA.railGlow, tB.railGlow, f);

    const beamColsA = [tA.spotA, tA.spotB, tA.spotC, tA.spotD];
    const beamColsB = [tB.spotA, tB.spotB, tB.spotC, tB.spotD];
    spotBeams.forEach((b, i) => {
      lerpCol(b.mesh.material.uniforms.uColor.value, beamColsA[i % 4], beamColsB[i % 4], f);
    });
    sweepLights.forEach((sl, i) => {
      lerpCol(sl.light.color, beamColsA[i % 4], beamColsB[i % 4], f);
    });

    const dColsA = [tA.discoDotA, tA.discoDotB, tA.discoDotC];
    const dColsB = [tB.discoDotA, tB.discoDotB, tB.discoDotC];
    const colArr = fleckGeo.attributes.color.array;
    for (let i = 0; i < fleckCount; i++) {
      lerpColIntoArr(colArr, i * 3, dColsA[i % 3], dColsB[i % 3], f);
    }
    fleckGeo.attributes.color.needsUpdate = true;
    renderer.toneMappingExposure = THREE.MathUtils.lerp(tA.exposure, tB.exposure, f);
  }

  function applyLightingTheme(idxOrKey) {
    if (idxOrKey === 'auto' || idxOrKey === RINK_LIGHT_THEMES.length) {
      state.autoMode = true;
      state.autoTimer = 0;
      state.blendFromIdx = state.themeIndex;
      state.blendToIdx = state.themeIndex;
      state.blendProgress = 1;
      applyBlendedTheme(state.themeIndex, state.themeIndex, 1);
      return getLightingTheme();
    }
    state.autoMode = false;
    state.autoTimer = 0;
    let idx = state.themeIndex;
    if (typeof idxOrKey === 'number') {
      idx = ((idxOrKey % RINK_LIGHT_THEMES.length) + RINK_LIGHT_THEMES.length) % RINK_LIGHT_THEMES.length;
    } else if (typeof idxOrKey === 'string') {
      const found = RINK_LIGHT_THEMES.findIndex((t) => t.key === idxOrKey);
      if (found >= 0) idx = found;
    }
    state.themeIndex = idx;
    state.blendFromIdx = idx;
    state.blendToIdx = idx;
    state.blendProgress = 1;
    applyBlendedTheme(idx, idx, 1);
    return getLightingTheme();
  }

  function getLightingTheme() {
    const t = RINK_LIGHT_THEMES[state.themeIndex];
    if (state.autoMode) {
      return {
        ...t,
        key: `auto:${t.key}`,
        activeKey: t.key,
        isAuto: true,
        label: `${AUTO_MODE_LABEL} · ${t.label}`,
      };
    }
    return t;
  }

  function cycleLightingTheme() {
    if (state.autoMode) {
      return applyLightingTheme(0);
    }
    if (state.themeIndex === RINK_LIGHT_THEMES.length - 1) {
      return applyLightingTheme('auto');
    }
    return applyLightingTheme(state.themeIndex + 1);
  }

  // =============================================================================
  // MOTION STATE MACHINE UPDATE (Natural Stop & Resume)
  // =============================================================================
  function stepSkaterKinematics(sk, dt, playing, bpm, targetSpinYaw) {
    if (playing) {
      if (sk.motionState === 'idle' || sk.motionState === 'coasting' || sk.motionState === 'braking') {
        sk.stateTimer += dt;
        if (sk.stateTimer >= sk.reactionDelay) {
          sk.motionState = 'pushoff';
          sk.stateTimer = 0;
          sk.pushoffTimer = 0;
        }
      } else if (sk.motionState === 'pushoff') {
        sk.pushoffTimer += dt;
        sk.speed = THREE.MathUtils.lerp(sk.speed, sk.targetSpeed, Math.min(1, dt * 1.95));
        if (sk.pushoffTimer >= 1.35 && sk.speed > sk.targetSpeed * 0.85) {
          sk.motionState = 'skating';
        }
      } else {
        const bpmFactor = THREE.MathUtils.clamp((bpm || 120) / 120, 0.78, 1.24);
        const goal = sk.targetSpeed * bpmFactor;
        sk.speed += (goal - sk.speed) * Math.min(1, dt * 2.2);
      }
    } else {
      if (sk.motionState === 'skating' || sk.motionState === 'pushoff') {
        sk.stateTimer += dt;
        if (sk.stateTimer >= sk.reactionDelay) {
          sk.motionState = 'coasting';
          sk.stateTimer = 0;
        }
      } else if (sk.motionState === 'coasting') {
        sk.stateTimer += dt;
        sk.speed = Math.max(0, sk.speed - sk.decelRate * 0.55 * dt);
        if (sk.stateTimer > 0.55 || sk.speed < sk.targetSpeed * 0.62) {
          sk.motionState = 'braking';
          sk.stateTimer = 0;
        }
      } else if (sk.motionState === 'braking') {
        sk.speed = Math.max(0, sk.speed - sk.decelRate * dt);
        if (sk.speed < 0.08) {
          sk.speed = 0;
          sk.motionState = 'idle';
          sk.stateTimer = 0;
        }
      } else {
        sk.speed = Math.max(0, sk.speed - dt * 2);
      }
    }

    const pushTarget = sk.motionState === 'pushoff' ? 1 : 0;
    const brakeTarget = sk.motionState === 'braking' && sk.speed > 0.16 ? 1 : 0;
    const skateTarget = sk.speed > 0.10 ? Math.min(1, sk.speed / Math.max(0.5, sk.targetSpeed * 0.45)) : 0;
    sk.pushoffBlend += (pushTarget - sk.pushoffBlend) * Math.min(1, dt * 4.5);
    sk.brakeBlend += (brakeTarget - sk.brakeBlend) * Math.min(1, dt * 5.2);
    sk.skateBlend += (skateTarget - sk.skateBlend) * Math.min(1, dt * 4.2);

    const spinGoal = playing && sk.motionState === 'skating' ? targetSpinYaw : 0;
    sk.spinYaw += (spinGoal - sk.spinYaw) * Math.min(1, dt * 2.4);

    if (!sk.isCrew && sk.speed > 0.05) {
      sk.personalPhase += dt * (sk.speed * 1.45) * Math.PI * 0.65;
    }

    sk.s = (sk.s + sk.speed * dt) % ovalPerimeter(sk.laneR);
  }

  // =============================================================================
  // SHOT SELECTION
  // =============================================================================
  const camPosScratch = new THREE.Vector3();
  const camTargetScratch = new THREE.Vector3();
  const frameScratch = { x: 0, z: 0, tangentX: 1, tangentZ: 0, inwardX: 0, inwardZ: -1, curvature: 0, pelvisYOffset: 0 };

  function selectShot(index, camera) {
    state.shotIndex = index;
    state.shotElapsed = 0;
    state.currentShot = SKATE_SHOTS[index];
    const pose = state.currentShot.compute(0, frameScratch, performance.now() * 0.001);
    camera.position.copy(pose.pos);
    camera.fov = state.currentShot.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(pose.target);
    return state.currentShot;
  }

  function pickNextShot(camera) {
    const next = (state.shotIndex + 1) % SKATE_SHOTS.length;
    return selectShot(next, camera);
  }

  // =============================================================================
  // LIFECYCLE: onEnter / onExit / update
  // =============================================================================
  function onEnter(character, camera) {
    userMount.add(character.group);
    character.group.position.set(0, SKATE_HEIGHT, 0);
    character.group.rotation.set(0, 0, 0);
    character.setSkateMode(true);

    userSkater.s = 5.5;
    userSkater.speed = 0;
    userSkater.motionState = 'idle';
    userSkater.spinYaw = 0;
    userSkater.pivotDir = 1;
    userSkater.freePivotFrom = 0;
    userSkater.freePivotTo = 0;
    userSkater.freePivotT = 1;
    userSkater.freePivotDur = 1.08;
    userSkater.stateTimer = 10;
    crewLeadSkater.s = 5.5;
    crewLeadSkater.speed = 0;
    crewLeadSkater.motionState = 'idle';
    crewLeadSkater.spinYaw = 0;
    crewLeadSkater.stateTimer = 10;
    state.freeSkate = false;
    state.freeFpv = false;
    state.backwardMode = false;
    state.crewLeaderS = 5.5;
    state.crewLeaderSpeed = 0;
    state.mimicActive = false;
    state.mimicBlend = 0;
    state.rejoinBlend = 1;
    state.freeCamInitialized = false;
    freeInput.throttle = 0;
    freeInput.steer = 0;
    freeInput.braking = false;

    crewSkaters.forEach((sk) => {
      sk.s = userSkater.s + sk.dsOffset;
      sk.speed = 0;
      sk.motionState = 'idle';
      sk.spinYaw = 0;
      sk.stateTimer = 10;
    });

    innerSkaters.forEach((sk) => {
      sk.speed = 0;
      sk.motionState = 'idle';
      sk.stateTimer = 10;
    });

    state.beatPhase = 0;
    state.totalBeats = 0;
    state.routineIdx = 0;
    applyLightingTheme(state.autoMode ? 'auto' : state.themeIndex);

    sampleOval(userSkater.s, userSkater.laneR, userSkater.sample);
    userMount.position.set(userSkater.sample.x, 0, userSkater.sample.z);
    userMount.rotation.set(0, userSkater.sample.headingY, 0);
    frameScratch.x = userSkater.sample.x;
    frameScratch.z = userSkater.sample.z;
    frameScratch.tangentX = userSkater.sample.tangentX;
    frameScratch.tangentZ = userSkater.sample.tangentZ;
    frameScratch.inwardX = userSkater.sample.inwardX;
    frameScratch.inwardZ = userSkater.sample.inwardZ;
    frameScratch.curvature = userSkater.sample.curvature;
    frameScratch.pelvisYOffset = 0;

    const shot = selectShot(0, camera);
    userMount.visible = !shot.hideSelf;
    character.setHeadVisible(!shot.hideHead);
    return shot;
  }

  function onExit(character, mainScene) {
    // Clear any curve lean roll & restore visibility before handing avatar back to studio scene!
    userMount.visible = true;
    character.group.rotation.set(0, character.group.rotation.y, 0);
    mainScene.add(character.group);
    character.setSkateMode(false);
    character.setHeadVisible(true);
  }

  function update(dt, now, camera, character, telemetry, musicState) {
    const theme = RINK_LIGHT_THEMES[state.themeIndex];
    const playing = Boolean(telemetry?.activated && telemetry?.playing);
    const beatPulse = playing ? telemetry.beatPulse || 0 : 0;
    const sub = playing ? telemetry.sub || 0 : 0;
    const rms = playing ? telemetry.rms || 0 : 0;
    const bpm =
      (musicState?.source === 'catalog'
        ? musicState.catalogTrack?.bpm
        : musicState?.currentBeat?.bpm) ||
      telemetry?.bpm ||
      120;

    // Reset skate step speed back to 1x default whenever a new song starts
    const songKey = `${musicState?.source || ''}|${musicState?.catalogTrack?.id || musicState?.catalogTrack?.title || ''}|${musicState?.currentBeat?.id || musicState?.currentBeat?.videoId || musicState?.currentBeat?.title || ''}`;
    if (songKey && songKey !== '||') {
      if (state.lastSongKey && songKey !== state.lastSongKey) {
        resetStepSpeed();
      }
      state.lastSongKey = songKey;
    }

    if (playing !== state.wasPlaying) {
      if (playing) {
        resetStepSpeed();
      }
      state.wasPlaying = playing;
      userSkater.stateTimer = 0;
      crewSkaters.forEach((s) => (s.stateTimer = 0));
      innerSkaters.forEach((s) => (s.stateTimer = 0));
    }

    if (playing) {
      const stepSpeed = getStepSpeed().value;
      const beatsDelta = dt * (bpm / 60) * stepSpeed;
      state.totalBeats += beatsDelta;
      state.beatPhase += beatsDelta * Math.PI * 2;
    }

    const routineIdx = Math.floor(state.totalBeats / 16) % 8;
    const routineBeat = state.totalBeats % 16;
    state.routineIdx = routineIdx;

    // Determine crew forward <-> backward phase with slower, stylish 3.2-3.4 beat turns
    // and randomized left/right turn direction on every transition
    let crewTurnPhase = 'fwd';
    if (routineIdx === 2 || routineIdx === 6) {
      if (routineBeat < 3.4) crewTurnPhase = 'enterBack';
      else if (routineBeat < 12.8) crewTurnPhase = 'holdBack';
      else crewTurnPhase = 'exitBack';
    }
    if (crewTurnPhase !== state.lastCrewTurnPhase) {
      if (crewTurnPhase === 'enterBack') {
        const dir = Math.random() < 0.5 ? -1 : 1;
        state.crewTurnDir = dir;
        userSkater.pivotDir = dir;
        crewLeadSkater.pivotDir = dir;
        crewSkaters.forEach((sk) => {
          sk.pivotDir = Math.random() < 0.5 ? -1 : 1;
        });
      } else if (crewTurnPhase === 'exitBack') {
        const dir = Math.random() < 0.5 ? -1 : 1;
        state.crewTurnDir = dir;
        userSkater.pivotDir = dir;
        userSkater.exitFromYaw = userSkater.spinYaw;
        crewLeadSkater.pivotDir = dir;
        crewLeadSkater.exitFromYaw = crewLeadSkater.spinYaw;
        crewSkaters.forEach((sk) => {
          sk.pivotDir = Math.random() < 0.5 ? -1 : 1;
          sk.exitFromYaw = sk.spinYaw;
        });
      } else if (crewTurnPhase === 'fwd') {
        // Normalize completed 2*PI turns cleanly back to 0 when forward
        userSkater.spinYaw = Math.atan2(Math.sin(userSkater.spinYaw), Math.cos(userSkater.spinYaw));
        crewLeadSkater.spinYaw = Math.atan2(Math.sin(crewLeadSkater.spinYaw), Math.cos(crewLeadSkater.spinYaw));
        crewSkaters.forEach((sk) => {
          sk.spinYaw = Math.atan2(Math.sin(sk.spinYaw), Math.cos(sk.spinYaw));
        });
      }
      state.lastCrewTurnPhase = crewTurnPhase;
    }

    const enterProg = crewTurnPhase === 'enterBack' ? smoothstep(0, 3.4, routineBeat) : 0;
    const exitProg = crewTurnPhase === 'exitBack' ? smoothstep(12.8, 16, routineBeat) : 0;
    const computeCrewTargetSpin = (sk) => {
      if (crewTurnPhase === 'enterBack') return enterProg * Math.PI * (sk.pivotDir || 1);
      if (crewTurnPhase === 'holdBack') return Math.PI * (sk.pivotDir || 1);
      if (crewTurnPhase === 'exitBack') return (sk.exitFromYaw ?? (Math.PI * (sk.pivotDir || 1))) + (sk.pivotDir || 1) * Math.PI * exitProg;
      return 0;
    };
    // In free skate, the crew keeps skating smoothly around the oval independently!
    const crewAnchor = state.freeSkate ? crewLeadSkater : userSkater;
    const crewSpinYaw = computeCrewTargetSpin(crewAnchor);
    if (state.freeSkate) {
      stepSkaterKinematics(crewLeadSkater, dt, playing, bpm, crewSpinYaw);
      state.crewLeaderS = crewLeadSkater.s;
      state.crewLeaderSpeed = crewLeadSkater.speed;
      sampleOval(crewLeadSkater.s, USER_LANE_R, crewLeadSkater.sample);
    } else {
      stepSkaterKinematics(userSkater, dt, playing, bpm, crewSpinYaw);
      state.crewLeaderS = userSkater.s;
      state.crewLeaderSpeed = userSkater.speed;
      sampleOval(userSkater.s, userSkater.laneR, userSkater.sample);
      userSkater.curvature = userSkater.sample.curvature;
      crewLeadSkater.s = userSkater.s;
      crewLeadSkater.speed = userSkater.speed;
      crewLeadSkater.sample.x = userSkater.sample.x;
      crewLeadSkater.sample.z = userSkater.sample.z;
    }

    let userPose;
    if (state.freeSkate) {
      // -----------------------------------------------------------------------
      // FREE SKATE PHYSICS: inertia, carving lean, edge grip, forward/backward pivot
      // -----------------------------------------------------------------------
      const stepMul = getStepSpeed().value;
      const bpmMul = playing ? THREE.MathUtils.clamp((bpm || 120) / 120, 0.82, 1.24) * THREE.MathUtils.clamp(stepMul, 0.8, 1.35) : 1.0;
      const maxFreeSpeed = 5.8 * bpmMul;
      userSkater.maxSpeed = maxFreeSpeed;

      // Slow, stylish 180° forward <-> backward pivot (randomized left/right, quintic ease)
      if (userSkater.freePivotT !== undefined && userSkater.freePivotT < 1) {
        const dur = Math.max(0.4, userSkater.freePivotDur || 1.08);
        userSkater.freePivotT = Math.min(1, userSkater.freePivotT + dt / dur);
        const t = userSkater.freePivotT;
        const ease = t * t * t * (t * (t * 6 - 15) + 10); // silky quintic smootherstep
        userSkater.spinYaw = THREE.MathUtils.lerp(userSkater.freePivotFrom, userSkater.freePivotTo, ease);
        if (t >= 1) {
          userSkater.spinYaw = state.backwardMode ? Math.PI : 0;
        }
      } else {
        userSkater.spinYaw = state.backwardMode ? Math.PI : 0;
      }

      // Desired heading turn rate from lean angle (smooth, arcade-balanced carving!)
      const steer = freeInput.steer; // +1 = left (CCW), -1 = right (CW)
      const fwdX = Math.sin(userSkater.freeHeading);
      const fwdZ = Math.cos(userSkater.freeHeading);
      const rightX = Math.cos(userSkater.freeHeading);
      const rightZ = -Math.sin(userSkater.freeHeading);

      let vFwd = userSkater.freeVx * fwdX + userSkater.freeVz * fwdZ;
      let vLat = userSkater.freeVx * rightX + userSkater.freeVz * rightZ;

      // Acceleration / rolling drag / T-stop brake
      if (freeInput.braking) {
        const decel = 5.2 * dt;
        if (Math.abs(vFwd) <= decel) vFwd = 0;
        else vFwd -= Math.sign(vFwd) * decel;
      } else if (freeInput.throttle > 0.02) {
        // Slightly stronger stride push from standstill, smooth plateau near max cruise speed
        const accel = (playing ? 6.4 : 5.4) * freeInput.throttle * (1 - Math.min(0.65, (vFwd / maxFreeSpeed) * 0.65));
        vFwd += accel * dt;
        if (vFwd > maxFreeSpeed) vFwd = THREE.MathUtils.lerp(vFwd, maxFreeSpeed, Math.min(1, dt * 4));
      } else {
        // Authentic urethane-on-maple low rolling friction (long buttery glides!)
        const rollingDrag = vFwd > 0.1 ? Math.exp(-0.48 * dt) : 0;
        vFwd *= rollingDrag;
        if (vFwd < 0.05) vFwd = 0;
      }

      // Lean angle lags steering input slightly for weighty edge-carving feel
      const speedNorm = THREE.MathUtils.clamp(vFwd / 3.8, 0.25, 1.18);
      const targetLean = -steer * 0.34 * speedNorm;
      userSkater.leanAngle += (targetLean - userSkater.leanAngle) * Math.min(1, dt * 7.8);

      // Centripetal turn rate driven by lean + responsive low-speed pivot torque
      const baseTurnRate = 2.05 * THREE.MathUtils.lerp(0.75, 1.12, Math.min(1, vFwd / 3.6));
      const targetTurnRate = steer * baseTurnRate;
      userSkater.turnRate += (targetTurnRate - userSkater.turnRate) * Math.min(1, dt * 8.2);
      userSkater.freeHeading += userSkater.turnRate * dt;

      // High lateral grip on polyurethane wheels, with subtle high-speed carve drift
      const gripRate = vFwd > 4.2 && Math.abs(steer) > 0.7 ? 5.2 : 9.8;
      vLat *= Math.exp(-gripRate * dt);

      const nFwdX = Math.sin(userSkater.freeHeading);
      const nFwdZ = Math.cos(userSkater.freeHeading);
      const nRightX = Math.cos(userSkater.freeHeading);
      const nRightZ = -Math.sin(userSkater.freeHeading);

      userSkater.freeVx = nFwdX * vFwd + nRightX * vLat;
      userSkater.freeVz = nFwdZ * vFwd + nRightZ * vLat;
      userSkater.freeX += userSkater.freeVx * dt;
      userSkater.freeZ += userSkater.freeVz * dt;
      userSkater.speed = Math.hypot(userSkater.freeVx, userSkater.freeVz);
      userSkater.curvature = userSkater.speed > 0.2 ? Math.abs(userSkater.turnRate) / userSkater.speed : 0;

      // Soft anti-clip separation against inner skaters & crew skaters
      const minSep = 0.88;
      for (const sk of innerSkaters) {
        const dx = userSkater.freeX - sk.sample.x;
        const dz = userSkater.freeZ - sk.sample.z;
        const d = Math.hypot(dx, dz);
        if (d > 1e-4 && d < minSep) {
          const push = (minSep - d) * 0.45;
          userSkater.freeX += (dx / d) * push;
          userSkater.freeZ += (dz / d) * push;
        }
      }
      for (const sk of crewSkaters) {
        const dx = userSkater.freeX - sk.sample.x;
        const dz = userSkater.freeZ - sk.sample.z;
        const d = Math.hypot(dx, dz);
        if (d > 1e-4 && d < minSep) {
          const push = (minSep - d) * 0.45;
          userSkater.freeX += (dx / d) * push;
          userSkater.freeZ += (dz / d) * push;
        }
      }

      // Exact oval dasher wall containment with smooth tangent slide (zero snagging!)
      sampleOvalSdf(userSkater.freeX, userSkater.freeZ, freeSdfScratch);
      if (freeSdfScratch.r > FREE_SKATE_MAX_R) {
        userSkater.freeX = freeSdfScratch.cx + freeSdfScratch.nx * FREE_SKATE_MAX_R;
        userSkater.freeZ = freeSdfScratch.nz * FREE_SKATE_MAX_R;
        const vn = userSkater.freeVx * freeSdfScratch.nx + userSkater.freeVz * freeSdfScratch.nz;
        if (vn > 0) {
          userSkater.freeVx -= freeSdfScratch.nx * vn * 1.08;
          userSkater.freeVz -= freeSdfScratch.nz * vn * 1.08;
          userSkater.freeVx *= 0.96;
          userSkater.freeVz *= 0.96;
          userSkater.speed = Math.hypot(userSkater.freeVx, userSkater.freeVz);
          if (userSkater.speed > 0.4) {
            userSkater.freeHeading = Math.atan2(userSkater.freeVx, userSkater.freeVz);
          }
        }
      }

      // Advance natural distance-coupled stride phase when no music is playing (50% slower glide cadence)
      if (!playing && userSkater.speed > 0.08) {
        userSkater.freeStridePhase += dt * (userSkater.speed * 0.64);
      }

      // Proximity mimic check: near the main group AND above the outer lane line (r >= 7.55)
      const aboveOuterLane = freeSdfScratch.r >= OUTER_LANE_LINE_R;
      const distToGroup = Math.hypot(
        userSkater.freeX - crewLeadSkater.sample.x,
        userSkater.freeZ - crewLeadSkater.sample.z
      );
      let nearGroup = false;
      const enterThresh = state.mimicActive ? 7.2 : 6.0;
      if (distToGroup <= enterThresh) {
        nearGroup = true;
      } else {
        for (const sk of crewSkaters) {
          if (Math.hypot(userSkater.freeX - sk.sample.x, userSkater.freeZ - sk.sample.z) <= enterThresh * 0.85) {
            nearGroup = true;
            break;
          }
        }
      }
      state.mimicActive = Boolean(aboveOuterLane && nearGroup);
      const mimicTarget = state.mimicActive ? 1 : 0;
      state.mimicBlend += (mimicTarget - state.mimicBlend) * Math.min(1, dt * 3.4);

      const freePose = computeFreeSkatePose(
        userSkater,
        state.beatPhase,
        beatPulse,
        sub,
        rms,
        playing,
        now,
        dt,
        theme,
        freeInput
      );

      if (state.mimicBlend > 0.01) {
        // Mimic the crew's exact routine while keeping full free-skate steering!
        userSkater.skateBlend = Math.max(0.2, Math.min(1, userSkater.speed / 1.5));
        userSkater.pushoffBlend = 0;
        userSkater.brakeBlend = 0;
        const routinePose = computeSkatePose(
          userSkater,
          state.beatPhase,
          routineIdx,
          routineBeat,
          beatPulse,
          now,
          dt,
          theme
        );
        userPose = blendSkatePoses(freePose, routinePose, state.mimicBlend, blendPoseScratch);
      } else {
        userPose = freePose;
      }

      userSkater.sample.x = userSkater.freeX;
      userSkater.sample.z = userSkater.freeZ;
      userSkater.sample.headingY = userSkater.freeHeading;
      userSkater.sample.tangentX = nFwdX;
      userSkater.sample.tangentZ = nFwdZ;
      userSkater.sample.inwardX = -freeSdfScratch.nx;
      userSkater.sample.inwardZ = -freeSdfScratch.nz;
      userSkater.sample.curvature = userSkater.curvature;

      userMount.position.set(userSkater.freeX, 0, userSkater.freeZ);
      userMount.rotation.set(0, userSkater.freeHeading + userSkater.spinYaw, 0);
      character.group.position.set(0, SKATE_HEIGHT, 0);
      character.group.rotation.set(0, 0, userPose.leanRoll || 0);
      character.setSkatePose(userPose);
      userMount.visible = !state.freeFpv;
      character.setHeadVisible(true);
      userShadow.position.set(userSkater.freeX, 0.009, userSkater.freeZ);
    } else {
      // Formation mode (with smooth glide rejoin right after disabling Free Skate)
      userPose = computeSkatePose(
        userSkater,
        state.beatPhase,
        routineIdx,
        routineBeat,
        beatPulse,
        now,
        dt,
        theme
      );

      let renderX = userSkater.sample.x;
      let renderZ = userSkater.sample.z;
      let renderYaw = userSkater.sample.headingY;
      let renderSpin = userSkater.spinYaw;

      if (state.rejoinBlend < 1) {
        state.rejoinBlend = Math.min(1, state.rejoinBlend + dt * 1.15);
        const e = smoothstep(0, 1, state.rejoinBlend);
        renderX = THREE.MathUtils.lerp(state.rejoinStartX, userSkater.sample.x, e);
        renderZ = THREE.MathUtils.lerp(state.rejoinStartZ, userSkater.sample.z, e);
        const yawDelta = Math.atan2(Math.sin(userSkater.sample.headingY - state.rejoinStartYaw), Math.cos(userSkater.sample.headingY - state.rejoinStartYaw));
        renderYaw = state.rejoinStartYaw + yawDelta * e;
        renderSpin = THREE.MathUtils.lerp(state.rejoinStartSpinYaw, userSkater.spinYaw, e);
      }

      userMount.position.set(renderX, 0, renderZ);
      userMount.rotation.set(0, renderYaw + renderSpin, 0);
      character.group.position.set(0, SKATE_HEIGHT, 0);
      character.group.rotation.set(0, 0, userPose.leanRoll || 0);
      character.setSkatePose(userPose);
      userMount.visible = !state.currentShot.hideSelf;
      character.setHeadVisible(!state.currentShot.hideHead);

      userShadow.position.set(renderX, 0.009, renderZ);
    }

    // Choreographed formation: lane/along-track targets for each crew member (planned collision-free)
    sampleFormation(routineIdx, routineBeat, formationScratch);
    crewSkaters.forEach((sk, ci) => {
      const skSpinYaw = computeCrewTargetSpin(sk);
      stepSkaterKinematics(sk, dt, playing, bpm, skSpinYaw);
      const [lane, ds] = formationScratch[ci];
      const prevLane = sk._prevLane === undefined ? lane : sk._prevLane;
      sk._prevLane = lane;
      const rawLat = dt > 1e-4 ? (lane - prevLane) / dt : 0;
      sk._vLat = THREE.MathUtils.lerp(sk._vLat || 0, THREE.MathUtils.clamp(rawLat, -3, 3), Math.min(1, dt * 8));
      sk.laneR = lane;
      sk.dsOffset = ds;
      sk.s = alignedLaneS(crewAnchor.s + ds, lane, STRAIGHT_LEN, USER_LANE_R);

      sampleOval(sk.s, sk.laneR, sk.sample);
      sk.curvature = sk.sample.curvature;
      const pose = computeSkatePose(sk, state.beatPhase, routineIdx, routineBeat, beatPulse, now, dt, theme);
      // Aim along the actual path: blend track tangent with sideways drift (outward = -inward)
      const fwdV = Math.max(2.0, crewAnchor.speed);
      const dirX = sk.sample.tangentX * fwdV - sk.sample.inwardX * sk._vLat;
      const dirZ = sk.sample.tangentZ * fwdV - sk.sample.inwardZ * sk._vLat;
      sk.npc.root.position.set(sk.sample.x, 0, sk.sample.z);
      sk.npc.root.rotation.set(0, Math.atan2(dirX, dirZ) + sk.spinYaw, 0);
      sk.npc.rig.rotation.set(0, 0, pose.leanRoll || 0);
      applyPoseToNpc(sk.npc, pose);
    });

    // Soft lane-passing separation so faster inner skaters smoothly glide around slower ones
    const innerSepDist = 0.96;
    const innerSepSq = innerSepDist * innerSepDist;
    const laneOffsetTargets = innerSkaters.map(() => 0);
    for (let i = 0; i < innerSkaters.length; i++) {
      const a = innerSkaters[i];
      if (a.sample.x === undefined) continue;
      for (let j = i + 1; j < innerSkaters.length; j++) {
        const b = innerSkaters[j];
        if (b.sample.x === undefined) continue;
        const dx = a.sample.x - b.sample.x;
        const dz = a.sample.z - b.sample.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1e-4 && d2 < innerSepSq) {
          const d = Math.sqrt(d2);
          const push = (innerSepDist - d) * 0.65;
          const aOut = a.laneR >= b.laneR ? 1 : -1;
          laneOffsetTargets[i] += aOut * push;
          laneOffsetTargets[j] -= aOut * push;
        }
      }
    }

    for (let i = 0; i < innerSkaters.length; i++) {
      const sk = innerSkaters[i];
      // Inner skaters always keep cruising calmly around the rink even when no music plays
      stepSkaterKinematics(sk, dt, true, playing ? bpm : 102, 0);
      const weave = sk.canCrossInnerLine ? Math.sin(now * 0.24 + sk.seed) * 0.20 : 0;
      const targetOff = THREE.MathUtils.clamp(laneOffsetTargets[i] + weave, -0.85, 0.85);
      sk.laneOffset += (targetOff - sk.laneOffset) * Math.min(1, dt * 3.2);
      const minLane = sk.canCrossInnerLine ? INNER_CROSS_MIN : INNER_LANE_MIN;
      const effLaneR = THREE.MathUtils.clamp(sk.laneR + sk.laneOffset, minLane, INNER_LANE_MAX);
      sampleOval(sk.s, effLaneR, sk.sample);
      sk.curvature = sk.sample.curvature;
      const pose = computeSkatePose(sk, state.beatPhase, 0, 0, beatPulse * 0.4, now, dt, theme);
      sk.npc.root.position.set(sk.sample.x, 0, sk.sample.z);
      sk.npc.root.rotation.set(0, sk.sample.headingY, 0);
      sk.npc.rig.rotation.set(0, 0, pose.leanRoll || 0);
      applyPoseToNpc(sk.npc, pose);
    }

    // Auto mode: cycle cleanly through all other modes (including Cosmic) with smooth DMX cross-fade
    if (state.autoMode) {
      state.autoTimer += dt;
      if (state.autoTimer >= AUTO_CYCLE_SECONDS) {
        state.autoTimer = 0;
        state.blendFromIdx = state.themeIndex;
        state.themeIndex = (state.themeIndex + 1) % RINK_LIGHT_THEMES.length;
        state.blendToIdx = state.themeIndex;
        state.blendProgress = 0;
      }
      if (state.blendProgress < 1) {
        state.blendProgress = Math.min(1, state.blendProgress + dt / AUTO_BLEND_SECONDS);
        applyBlendedTheme(state.blendFromIdx, state.blendToIdx, state.blendProgress);
      }
    }

    const cosmicW = cosmicAmount();
    const ledW = ledFloorAmount();

    // Dark LED floor overlay animation (cycled cleanly in Auto mode & manual [L] cycle!)
    ledFloorMesh.visible = ledW > 0.01;
    if (ledFloorMesh.visible) {
      ledFloorMat.uniforms.uTime.value = now;
      ledFloorMat.uniforms.uBeatPhase.value = state.beatPhase;
      ledFloorMat.uniforms.uPulse.value = playing ? beatPulse : 0.18 + 0.12 * Math.sin(now * 2.0);
      ledFloorMat.uniforms.uIntensity.value = ledW;
    }

    // Disco ball & soft glowing floor flecks (extra vivid in Cosmic dark mode!)
    const discoSpeed = playing ? (0.58 + cosmicW * 0.45) + beatPulse * 0.35 : 0.14 + cosmicW * 0.18;
    discoBall.rotation.y += dt * discoSpeed;
    const fArr = fleckGeo.attributes.position.array;
    for (let i = 0; i < fleckCount; i++) {
      const fb = fleckBase[i];
      fb.ang += dt * fb.speed * (playing ? 1.35 + cosmicW * 0.8 : 0.25 + cosmicW * 0.35);
      fArr[i * 3] = Math.cos(fb.ang) * fb.rad * 2.55;
      fArr[i * 3 + 2] = Math.sin(fb.ang) * fb.rad * 0.62;
    }
    fleckGeo.attributes.position.needsUpdate = true;
    const baseFleck = playing ? 0.52 + beatPulse * 0.32 : 0.28;
    fleckMat.opacity = Math.min(1.0, baseFleck + cosmicW * (playing ? 0.38 : 0.46));
    fleckMat.size = 0.56 + cosmicW * 0.18;
    moteMat.opacity = (playing ? 0.36 + beatPulse * 0.18 : 0.24) + cosmicW * 0.26;

    // Beat-triggered strobe flashes (most dramatic in Cosmic mode!)
    const curBeatIdx = Math.floor(state.totalBeats);
    if (playing && curBeatIdx !== state.lastBeatIdx) {
      state.lastBeatIdx = curBeatIdx;
      if (cosmicW > 0.2 && (curBeatIdx % 2 === 0 || beatPulse > 0.62)) {
        state.strobeFlash = curBeatIdx % 4 === 0 ? 1.0 : 0.65;
      }
    }
    state.strobeFlash = Math.max(0, state.strobeFlash - dt * 5.8);

    // Sweeping volumetric beams (plus 2 extra low-cross laser beams visible in Cosmic mode!)
    const normalBeamOp = playing ? 0.075 + beatPulse * 0.085 + sub * 0.04 : 0.032;
    const cosmicBeamOp = playing ? 0.17 + beatPulse * 0.16 + sub * 0.09 + state.strobeFlash * 0.14 : 0.11 + Math.sin(now * 0.9) * 0.03;
    const beamOpacity = THREE.MathUtils.lerp(normalBeamOp, cosmicBeamOp, cosmicW);
    spotBeams.forEach((b, i) => {
      if (b.cosmicOnly) {
        b.pivot.visible = cosmicW > 0.04;
      }
      const spd = playing ? (0.65 + cosmicW * 0.55) + (i % 2) * 0.22 : 0.18 + cosmicW * 0.22;
      const ampX = b.cosmicOnly ? 0.72 : 0.42 + cosmicW * 0.20;
      const ampZ = b.cosmicOnly ? 0.56 : 0.36 + cosmicW * 0.18;
      b.pivot.rotation.x = Math.sin(now * spd + b.phase) * ampX;
      b.pivot.rotation.z = Math.cos(now * spd * 0.8 + b.phase) * ampZ;
      const pulseMul = cosmicW > 0.1
        ? 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(now * (playing ? 3.8 : 1.1) + i * 1.4)), 2)
        : 1.0;
      b.mesh.material.uniforms.uOpacity.value = beamOpacity * (b.cosmicOnly ? cosmicW : 1.0) * pulseMul;
    });

    // Dynamic sweeping & flashing neon PointLights — illuminate skaters dramatically in dark Cosmic mode!
    sweepLights.forEach((sl, i) => {
      const a = now * (playing ? 0.92 + (i % 2) * 0.28 : 0.34) + sl.phase;
      const rX = 32.0 + Math.sin(now * 0.7 + i) * 7.5;
      const rZ = 6.2 + Math.cos(now * 0.6 + i) * 3.2;
      sl.light.position.set(Math.cos(a) * rX, 3.6 + Math.sin(a * 1.7) * 1.4, Math.sin(a) * rZ);
      const flashWave = Math.pow(Math.max(0, Math.sin(now * (playing ? 5.2 : 1.4) + i * 1.9)), 3.0);
      sl.light.intensity = cosmicW * (playing ? 46 + beatPulse * 48 + flashWave * 75 : 32 + flashWave * 36);
    });
    strobeLight.intensity = cosmicW * state.strobeFlash * 115;

    // Static rim & pool lights react vividly in Cosmic mode without blowing out floor highlights
    const rimBase = THREE.MathUtils.lerp(18, 28 + beatPulse * 30 + state.strobeFlash * 20, cosmicW);
    const rimPulse = cosmicW > 0.1 ? 0.65 + 0.35 * Math.sin(now * (playing ? 6.4 : 1.2)) : 1.0;
    rimLightA.intensity = rimBase * rimPulse;
    rimLightB.intensity = rimBase * (1.5 - rimPulse * 0.5);

    ledStripMat.emissiveIntensity = (playing ? 1.35 + beatPulse * 1.9 + sub * 0.8 : 0.75) + cosmicW * (playing ? 1.6 + state.strobeFlash * 1.8 : 1.1);
    railGlowMat.emissiveIntensity = (playing ? 1.15 + beatPulse * 1.5 + rms * 0.7 : 0.62) + cosmicW * (playing ? 1.4 + beatPulse * 1.2 : 0.95);
    centerPoolLight.intensity = (playing ? 15 + beatPulse * 8 : 11) * (1 - cosmicW * 0.55) + cosmicW * (playing ? 14 + beatPulse * 18 : 8);

    // Also boost wheel rim emissives smoothly in Cosmic mode
    for (const sk of crewSkaters) {
      if (sk.npc?.rimMat) {
        sk.npc.rimMat.emissiveIntensity = THREE.MathUtils.lerp(0.95, 2.2 + beatPulse * 1.6, cosmicW);
      }
    }
    for (const sk of innerSkaters) {
      if (sk.npc?.rimMat) {
        sk.npc.rimMat.emissiveIntensity = THREE.MathUtils.lerp(0.48, 1.55 + beatPulse * 1.1, cosmicW);
      }
    }

    // Center HV Music logo subtly glows under blacklight/Cosmic beams so it stays crisp & iconic
    centerMedallionMat.emissiveIntensity = THREE.MathUtils.lerp(0.22, 0.58 + beatPulse * 0.24, cosmicW) + (playing ? beatPulse * 0.10 : 0);
    centerMedallionGlowMat.emissiveIntensity = (playing ? 0.95 + beatPulse * 0.95 : 0.58) + cosmicW * 0.85;

    if (now - state.lastDjUpdate > 0.042) {
      state.lastDjUpdate = now;
      const title =
        musicState?.source === 'catalog'
          ? musicState.catalogTrack?.title || 'HV Catalog'
          : musicState?.currentBeat?.title || '∞ Beats';
      djEq.update(now, title, bpm, telemetry, theme);
    }

    frameScratch.x = userSkater.sample.x;
    frameScratch.z = userSkater.sample.z;
    frameScratch.tangentX = userSkater.sample.tangentX;
    frameScratch.tangentZ = userSkater.sample.tangentZ;
    frameScratch.inwardX = userSkater.sample.inwardX;
    frameScratch.inwardZ = userSkater.sample.inwardZ;
    frameScratch.curvature = userSkater.sample.curvature;
    frameScratch.pelvisYOffset = userPose.pelvisYOffset || 0;

    const pulse = telemetry?.playing ? (telemetry.beatPulse || 0) : (0.12 * (0.5 + 0.5 * Math.sin(now * 2.2)));

    if (state.freeSkate) {
      const spdFrac = THREE.MathUtils.clamp(userSkater.speed / 5.8, 0, 1);

      if (state.freeFpv) {
        // First-Person Free Skate POV: follows skater eyes and smoothly turns through
        // forward <-> backward pivots using userSkater.spinYaw (no head clipping!)
        const eyeYaw = userSkater.freeHeading + userSkater.spinYaw;
        const efX = Math.sin(eyeYaw);
        const efZ = Math.cos(eyeYaw);
        const erX = Math.cos(eyeYaw);
        const erZ = -Math.sin(eyeYaw);
        const bob = userPose.pelvisYOffset || 0;
        const sway = Math.sin(now * 2.2) * 0.025 * spdFrac;

        const eyeY = 1.62 + bob + SKATE_HEIGHT;
        camPosScratch.set(
          userSkater.freeX + efX * 0.22 + erX * sway,
          eyeY,
          userSkater.freeZ + efZ * 0.22 + erZ * sway
        );
        camPosScratch.x = THREE.MathUtils.clamp(camPosScratch.x, -59.5, 59.5);
        camPosScratch.z = THREE.MathUtils.clamp(camPosScratch.z, -17.6, 17.6);

        const lookFwd = 8.5;
        camTargetScratch.set(
          userSkater.freeX + efX * lookFwd,
          eyeY - 0.26 + bob * 0.35,
          userSkater.freeZ + efZ * lookFwd
        );

        camera.position.copy(camPosScratch);
        camera.lookAt(camTargetScratch);

        const targetFov = THREE.MathUtils.lerp(68, 76, spdFrac) - pulse * 1.6;
        if (Math.abs(camera.fov - targetFov) > 0.04) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 9.5);
          camera.updateProjectionMatrix();
        }
        // Visceral carving bank into turns when viewed from the skater's eyes
        camera.rotation.z += -userSkater.leanAngle * 0.22;
        return;
      }

      // Silky third-person Free Skate follow camera that tracks travel direction
      // and leans dynamically on turns & beat pulses (zero snap on forward <-> backward flip!)
      const yawDiff = Math.atan2(
        Math.sin(userSkater.freeHeading - state.freeCamYaw),
        Math.cos(userSkater.freeHeading - state.freeCamYaw)
      );
      state.freeCamYaw += yawDiff * Math.min(1, dt * 4.4);
      const cfX = Math.sin(state.freeCamYaw);
      const cfZ = Math.cos(state.freeCamYaw);
      const crX = Math.cos(state.freeCamYaw);
      const crZ = -Math.sin(state.freeCamYaw);

      const dist = THREE.MathUtils.lerp(4.2, 4.95, spdFrac) - pulse * 0.14;
      const fwdSwayW = Math.max(0, Math.cos(userSkater.spinYaw)) * (0.35 + 0.65 * spdFrac);
      const slowSwaySide = Math.sin(now * 0.42) * 0.62 * fwdSwayW;
      const slowSwayY = Math.cos(now * 0.31) * 0.08 * fwdSwayW;
      const height = THREE.MathUtils.lerp(1.92, 2.25, spdFrac) + slowSwayY;
      const driftSide = THREE.MathUtils.clamp(userSkater.leanAngle * 1.4, -0.55, 0.55) + slowSwaySide;

      camPosScratch.set(
        userSkater.freeX - cfX * dist + crX * driftSide,
        height,
        userSkater.freeZ - cfZ * dist + crZ * driftSide
      );
      // Keep camera comfortably inside doubled arena shell
      camPosScratch.x = THREE.MathUtils.clamp(camPosScratch.x, -59.5, 59.5);
      camPosScratch.z = THREE.MathUtils.clamp(camPosScratch.z, -17.6, 17.6);

      const lookAhead = THREE.MathUtils.lerp(1.6, 2.8, spdFrac);
      camTargetScratch.set(
        userSkater.freeX + cfX * lookAhead,
        1.08 + (userPose.pelvisYOffset || 0) * 0.35,
        userSkater.freeZ + cfZ * lookAhead
      );

      if (!state.freeCamInitialized) {
        state.freeCamPos.copy(camera.position);
        state.freeCamTarget.copy(camTargetScratch);
        state.freeCamInitialized = true;
      }
      state.freeCamPos.lerp(camPosScratch, Math.min(1, dt * 6.8));
      state.freeCamTarget.lerp(camTargetScratch, Math.min(1, dt * 9.5));
      camera.position.copy(state.freeCamPos);
      camera.lookAt(state.freeCamTarget);

      const targetFov = THREE.MathUtils.lerp(50, 58, spdFrac) - pulse * 1.4;
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8.5);
        camera.updateProjectionMatrix();
      }
      // Subtle horizon bank into turns for visceral skating feel
      camera.rotation.z += -userSkater.leanAngle * 0.14;
      return;
    }

    state.shotElapsed += dt;
    if (state.shotElapsed >= state.currentShot.duration) {
      pickNextShot(camera);
      character.setHeadVisible(!state.currentShot.hideHead);
    }
    const shot = state.currentShot;
    const tNorm = Math.min(1, state.shotElapsed / Math.max(0.1, shot.duration));
    const targetPose = shot.compute(tNorm, frameScratch, now);

    // Beat-reactive producer camera juice: kick-drum zoom punch, micro Steadicam bounce, & Dutch tilt
    const shakeAmp = (shot.shake ?? 0.02) * pulse;
    const shakeX = Math.sin(now * 19.3) * shakeAmp * 0.65;
    const shakeY = Math.cos(now * 13.7) * shakeAmp;
    camPosScratch.copy(targetPose.pos);
    camPosScratch.x += shakeX;
    camPosScratch.y += shakeY;
    camTargetScratch.copy(targetPose.target);

    const camSmooth = shot.id === 'skaterFpv' ? 14.0 : 6.4;
    camera.position.lerp(camPosScratch, Math.min(1, dt * camSmooth));
    camera.lookAt(camTargetScratch);

    // Dynamic FOV punch on the beat
    const targetFov = shot.fov - pulse * (shot.beatZoom ?? 2.0);
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10.5);
      camera.updateProjectionMatrix();
    }

    // Subtle Dutch-angle attitude + turn banking for action/music-video feel
    const baseRoll = shot.roll || 0;
    const bankRoll = shot.id === 'skaterFpv' ? frameScratch.curvature * 0.85 : frameScratch.curvature * 0.25;
    const beatSway = Math.sin(now * 2.6) * 0.012 * (0.5 + pulse);
    camera.rotation.z += baseRoll + bankRoll + beatSway;
  }

  return {
    scene,
    onEnter,
    onExit,
    update,
    getShotId: () => state.currentShot.id,
    getLightingTheme,
    cycleLightingTheme,
    setLightingTheme: applyLightingTheme,
    getStepSpeed,
    cycleStepSpeed,
    resetStepSpeed,
    setFreeSkate,
    toggleFreeSkate,
    isFreeSkate,
    setBackwardMode,
    toggleBackwardMode,
    isBackwardMode,
    setFreeFpv,
    toggleFreeFpv,
    isFreeFpv,
    isMimicking,
    setFreeInput,
    isReady: () => glbAllReady,
    whenReady: () => glbReadyPromise,
  };
}
