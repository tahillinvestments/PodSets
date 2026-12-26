import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getSharedDracoLoader } from '../../scene/draco.js';
import {
  ROOM_BOUNDS,
  CHAR_RADIUS,
  BOOTH_DOOR,
  ANCHORS,
  APPROACH,
  isInsideBooth,
  isInsideHvLab,
  isPointBlocked,
  clampAndSlidePosition,
  moveWithCollision,
  computeNavPath,
} from './studioNav.js';
import { getOutfitColorPreset, loadCustomAvatars } from './avatarCreator.js';
import { buildQuadSkateMesh } from './skateModel.js';
import {
  settleWeight,
  applyWorldPelvisIsolation,
  computeFlatFootCompensation,
} from './skaterMechanics.js';

export const CHARACTER_SPECS = {
  style: 'stylized-semi-real-lowpoly',
  maxRecommendedTris: 15000,
  maxTextureSize: 1024,
  requiredRigKeys: [
    'id',
    'group',
    'pelvis',
    'spine',
    'chest',
    'neck',
    'head',
    'jawGroup',
    'eyelids',
    'leftArm',
    'rightArm',
    'leftLeg',
    'rightLeg',
    'neckHeadphones',
    'headHeadphones',
  ],
};

export const CHARACTER_PROFILES = [];
const characterRegistry = new Map();

export function resolveCharacterId(idOrAlias) {
  if (!idOrAlias || typeof idOrAlias !== 'string') return 'troy';
  const key = idOrAlias.trim().toLowerCase();
  if (characterRegistry.has(key)) return key;
  for (const profile of CHARACTER_PROFILES) {
    if (profile.aliases?.includes(key)) return profile.id;
  }
  return key;
}

export function getCharacterProfiles() {
  return CHARACTER_PROFILES.map(({ id, label, shortLabel, style, aliases }) => ({
    id,
    label,
    shortLabel,
    style,
    aliases: [...(aliases || [])],
  }));
}

export function validateRigContract(rig, id = 'unknown') {
  if (!rig || typeof rig !== 'object') {
    throw new Error(`[character.js] Rig for "${id}" must be an object.`);
  }
  for (const key of CHARACTER_SPECS.requiredRigKeys) {
    if (rig[key] === undefined || rig[key] === null) {
      throw new Error(`[character.js] Rig "${id}" is missing required contract key "${key}".`);
    }
  }
  return rig;
}

export function getRigStats(rig) {
  if (!rig?.group) return { triangles: 0, meshes: 0 };
  let triangles = 0;
  let meshes = 0;
  rig.group.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      meshes += 1;
      const geo = obj.geometry;
      const count = geo.index ? geo.index.count : geo.attributes.position?.count || 0;
      const mult = obj.isInstancedMesh ? obj.count : 1;
      triangles += Math.round((count / 3) * mult);
    }
  });
  return { triangles, meshes };
}

export function disposeRig(rig) {
  if (!rig?.group) return;
  rig.group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (m.userData?.shared) continue;
      for (const prop of ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'aoMap']) {
        if (m[prop] && !m[prop].userData?.shared) m[prop].dispose();
      }
      m.dispose();
    }
  });
}

/**
 * Registers (or updates) a character descriptor for lazy studio instantiation.
 * Supports procedural `build(sharedMats)` rigs or external `glbUrl` assets
 * that map to the standard RigContract.
 */
export function registerCharacter(descriptor) {
  if (!descriptor || typeof descriptor.id !== 'string' || !descriptor.id.trim()) {
    throw new Error('[character.js] registerCharacter requires a non-empty string `id`.');
  }
  const id = descriptor.id.trim().toLowerCase();
  if (typeof descriptor.build !== 'function' && typeof descriptor.glbUrl !== 'string') {
    throw new Error(`[character.js] Character "${id}" must provide either a \`build(sharedMats)\` function or a \`glbUrl\`.`);
  }
  const entry = {
    id,
    label: descriptor.label || id.toUpperCase(),
    shortLabel: descriptor.shortLabel || descriptor.label || id.toUpperCase(),
    aliases: Array.isArray(descriptor.aliases)
      ? descriptor.aliases.map((a) => String(a).trim().toLowerCase())
      : [],
    style: descriptor.style || CHARACTER_SPECS.style,
    build: descriptor.build || null,
    glbUrl: descriptor.glbUrl || null,
    rigMap: descriptor.rigMap || null,
  };
  characterRegistry.set(id, entry);
  const existingIdx = CHARACTER_PROFILES.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    CHARACTER_PROFILES[existingIdx] = entry;
  } else {
    CHARACTER_PROFILES.push(entry);
  }
  return entry;
}

export const addCharacter = registerCharacter;

const CHAR_STORAGE_KEY = 'studio05_character_v1';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function createCottonTexture(baseR = 18, baseG = 19, baseB = 21) {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const n = ((x * 73 + y * 137) % 19) - 9;
      const d = Math.round(n * 0.45);
      ctx.fillStyle = `rgb(${Math.max(0, baseR + d)},${Math.max(0, baseG + d + 1)},${Math.max(0, baseB + d + 2)})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDenimTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#181e2b';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = Math.sin((y / 256) * Math.PI) * 7;
    for (let x = 0; x < 256; x += 2) {
      const diag = ((x + y) % 6 === 0) ? 5 : -3;
      const noise = ((x * 31 + y * 97) % 7) - 3;
      const r = Math.max(12, Math.min(48, Math.round(23 + shade + diag + noise)));
      const g = Math.max(16, Math.min(54, Math.round(29 + shade + diag + noise)));
      const b = Math.max(24, Math.min(72, Math.round(42 + shade + diag * 1.2 + noise)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCapTwillTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#15171d';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const rib = ((x - y + 512) % 6 === 0) ? 5 : -2;
      const n = ((x * 41 + y * 83) % 7) - 3;
      const v = Math.max(10, Math.min(36, 21 + rib + n));
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCapEmblemTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Slanted white-outline Indiana Pacers-inspired 'P' emblem
  ctx.save();
  ctx.translate(128, 130);
  ctx.transform(1, 0, -0.20, 1, 0, 0);
  ctx.fillStyle = '#f5f7fb';
  ctx.strokeStyle = '#f5f7fb';
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.font = '900 185px Arial Black, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('P', 0, 4);
  ctx.fillStyle = '#14161c';
  ctx.fillText('P', 0, 4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createUrbanJacketTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#171a23';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const weave = (x % 4 === 0 || y % 4 === 0) ? 3 : -2;
      const n = ((x * 59 + y * 101) % 9) - 4;
      const r = Math.max(14, Math.min(40, 23 + weave + n));
      const g = Math.max(16, Math.min(44, 26 + weave + n));
      const b = Math.max(22, Math.min(54, 34 + weave + n));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDarkCargoTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const fold = Math.sin((y / 256) * Math.PI * 2) * 3;
    for (let x = 0; x < 256; x += 2) {
      const twill = ((x + y) % 6 === 0) ? 4 : -2;
      const noise = ((x * 37 + y * 113) % 7) - 3;
      const r = Math.max(12, Math.min(36, Math.round(20 + fold + twill + noise)));
      const g = Math.max(14, Math.min(40, Math.round(23 + fold + twill + noise)));
      const b = Math.max(18, Math.min(48, Math.round(30 + fold + twill + noise)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIcedPendantTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#eef4fb');
  grad.addColorStop(0.5, '#b9c6d6');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark inner bezel framing iced diamond cluster
  ctx.fillStyle = '#1b2029';
  ctx.fillRect(24, 24, 208, 208);

  // Pave diamond grid facets
  const cols = 5;
  const step = 180 / cols;
  for (let r = 0; r < cols; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = 38 + col * step + step * 0.5;
      const cy = 38 + r * step + step * 0.5;
      const rad = step * 0.38;
      const g = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, rad);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#dff2ff');
      g.addColorStop(1, '#94a5b8');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 216, 216);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createDreadBumpTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 5;
  for (let i = -128; i < 256; i += 14) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i + 72);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c8c8c8';
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 14) {
    ctx.beginPath();
    ctx.moveTo(0, i + 4);
    ctx.lineTo(128, i + 76);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createACCharmTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#eef3f9');
  grad.addColorStop(0.5, '#b8c3d0');
  grad.addColorStop(1, '#f4f8fc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#1b2029';
  ctx.fillRect(22, 22, 212, 212);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, 212, 212);

  ctx.fillStyle = '#ffffff';
  for (let p = 32; p <= 224; p += 24) {
    ctx.beginPath();
    ctx.arc(p, 22, 4, 0, Math.PI * 2);
    ctx.arc(p, 234, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f5f8fc';
  ctx.font = '900 112px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AC', 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createAviatorLensTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(9, 10, 14, 0.96)');
  grad.addColorStop(0.45, 'rgba(18, 17, 20, 0.88)');
  grad.addColorStop(1.0, 'rgba(48, 36, 28, 0.72)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Designer diagonal specular reflection glint across upper lens
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.55);
  const sheen = ctx.createLinearGradient(-140, 0, 140, 0);
  sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.50, 'rgba(232, 240, 255, 0.20)');
  sheen.addColorStop(0.58, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-180, -180, 360, 360);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createWatchDialTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, '#2a3342');
  grad.addColorStop(0.7, '#12161f');
  grad.addColorStop(1, '#0b0d12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(a);
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#c8d2de';
    ctx.fillRect(-3, -112, 6, i % 3 === 0 ? 22 : 14);
    ctx.restore();
  }

  ctx.strokeStyle = '#f4f8fc';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(86, 86);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(182, 76);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 128, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getFloorY(x, z) {
  if (isInsideBooth(x, z) || (x > 1.75 && x < 5.65 && z <= 0.92 && z >= -4.0)) {
    if (x > 2.32 && x < 4.98 && z > -3.12 && z < -0.17) return 0.06;
    return 0.045;
  }
  if (x > -4.90 && x < 0.25 && z > 0.55 && z < 3.60) return 0.018;
  return 0.0;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function buildHeadphones({ onHead = false, openFront = false, bandRadius, earX = 0.152, hpMat, hpPadMat, silverMat } = {}) {
  const hp = new THREE.Group();
  const bRadius = bandRadius ?? (onHead ? 0.152 : 0.095);
  const bandArc = onHead ? Math.PI * 1.08 : openFront ? Math.PI * 1.06 : Math.PI * 1.18;
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(bRadius, onHead ? 0.017 : 0.013, 12, 32, bandArc),
    hpMat
  );
  if (onHead) {
    band.position.y = 0.012;
    band.rotation.z = -(bandArc - Math.PI) * 0.5;
    const bandTrim = new THREE.Mesh(
      new THREE.TorusGeometry(bRadius + 0.012, 0.0038, 8, 28, bandArc * 0.72),
      silverMat
    );
    bandTrim.position.y = 0.012;
    bandTrim.rotation.z = Math.PI * 0.14;
    hp.add(bandTrim);
  } else if (openFront) {
    // Band wraps cleanly behind the neck (-Z), leaving the front completely open!
    band.rotation.x = -Math.PI * 0.52;
    band.rotation.z = -(bandArc - Math.PI) * 0.5;
    band.position.set(0, 0.022, -0.010);
  } else {
    band.rotation.x = Math.PI * 0.62;
    band.rotation.z = -(bandArc - Math.PI) * 0.5;
  }
  hp.add(band);

  for (const side of [-1, 1]) {
    const cupGroup = new THREE.Group();
    if (onHead) {
      cupGroup.position.set(side * earX, -0.012, 0.0);
      cupGroup.rotation.y = side * 0.05;
    } else if (openFront) {
      // Earcups rest cleanly on the front collarbone/chest with open space between them
      cupGroup.position.set(side * (bRadius * 0.94), 0.004, 0.055);
      cupGroup.rotation.y = side * 0.35;
      cupGroup.rotation.x = -0.18;
    } else {
      cupGroup.position.set(side * 0.088, -0.036, 0.082);
      cupGroup.rotation.y = side * 0.52;
      cupGroup.rotation.x = 0.28;
    }
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(onHead ? 0.050 : 0.042, onHead ? 0.048 : 0.040, onHead ? 0.036 : 0.028, 20),
      hpMat
    );
    shell.rotation.z = Math.PI / 2;
    cupGroup.add(shell);

    if (onHead) {
      const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0035, 8, 22), silverMat);
      gimbalRing.rotation.y = Math.PI / 2;
      gimbalRing.position.x = side * 0.019;
      cupGroup.add(gimbalRing);
    }

    const pad = new THREE.Mesh(
      new THREE.TorusGeometry(onHead ? 0.040 : 0.034, onHead ? 0.016 : 0.013, 10, 20),
      hpPadMat
    );
    pad.rotation.y = Math.PI / 2;
    pad.position.x = -side * (onHead ? 0.018 : 0.014);
    cupGroup.add(pad);

    hp.add(cupGroup);
  }
  return hp;
}

// =========================================================================
// STYLIZED SEMI-REAL LOW-POLY PBR & FACIAL HELPERS (Shared by HV & AC)
// =========================================================================
let _skinMicroBumpTex = null;
let _fabricWeaveBumpTex = null;

function getSkinMicroBumpTexture() {
  if (_skinMicroBumpTex) return _skinMicroBumpTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const n = ((x * 53 + y * 97) % 15) - 7;
      const v = Math.max(108, Math.min(148, 128 + n));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.shared = true;
  _skinMicroBumpTex = tex;
  return tex;
}

function getFabricWeaveBumpTexture() {
  if (_fabricWeaveBumpTex) return _fabricWeaveBumpTex;
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const twill = ((x + y) % 6 === 0) ? 14 : -8;
      const n = ((x * 37 + y * 89) % 9) - 4;
      const v = Math.max(96, Math.min(162, 128 + twill + n));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.shared = true;
  _fabricWeaveBumpTex = tex;
  return tex;
}

function createStylizedSkinMaterial({ color, sheenColor, roughness = 0.48, sheen = 0.25, sheenRoughness = 0.60 }) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.02,
    sheen,
    sheenRoughness,
    sheenColor: new THREE.Color(sheenColor),
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
    bumpMap: getSkinMicroBumpTexture(),
    bumpScale: 0.0014,
  });
}

function createStylizedEye({ side, irisColor, skinMat }) {
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f4ef,
    roughness: 0.18,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
  });
  const limbalMat = new THREE.MeshStandardMaterial({ color: 0x1a0e08, roughness: 0.15 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.14 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090808, roughness: 0.08 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(side * 0.0355, 0.022, 0.088);

  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0168, 16, 12), scleraMat);
  sclera.scale.set(1.06, 0.90, 0.72);
  eyeGroup.add(sclera);

  const limbal = new THREE.Mesh(new THREE.SphereGeometry(0.0114, 14, 10), limbalMat);
  limbal.scale.set(1, 1, 0.52);
  limbal.position.set(0, 0, 0.0082);
  eyeGroup.add(limbal);

  const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0102, 14, 10), irisMat);
  iris.scale.set(1, 1, 0.55);
  iris.position.set(0, 0, 0.0090);
  eyeGroup.add(iris);

  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0054, 10, 8), pupilMat);
  pupil.scale.set(1, 1, 0.5);
  pupil.position.set(0, 0, 0.0119);
  eyeGroup.add(pupil);

  const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0120, 12, 10), corneaMat);
  cornea.scale.set(1, 1, 0.6);
  cornea.position.set(0, 0, 0.0096);
  eyeGroup.add(cornea);

  const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0023, 8, 6), eyeHighlightMat);
  catchlight.position.set(0.0035, 0.0035, 0.0138);
  eyeGroup.add(catchlight);

  const catchlight2 = new THREE.Mesh(new THREE.SphereGeometry(0.0012, 6, 6), eyeHighlightMat);
  catchlight2.position.set(-0.0028, -0.0024, 0.0135);
  eyeGroup.add(catchlight2);

  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.0176, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    skinMat
  );
  lid.scale.set(1.08, 0.94, 0.78);
  lid.rotation.x = -0.75;
  eyeGroup.add(lid);

  return { eyeGroup, lid };
}

function addStylizedFacialPlanes({ head, skinMat, noseWidth = 0.020, noseTipRadius = 0.0185 }) {
  // Subtle sculpted cheekbone & brow-ridge planes for natural light wrap
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
    cheek.scale.set(1.05, 0.72, 0.62);
    cheek.position.set(side * 0.044, -0.006, 0.078);
    head.add(cheek);
  }

  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(noseWidth * 0.42, noseWidth * 0.55, 0.044, 8), skinMat);
  noseBridge.scale.set(0.95, 1, 1.15);
  noseBridge.position.set(0, -0.003, 0.100);
  noseBridge.rotation.x = -0.16;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(noseTipRadius, 14, 12), skinMat);
  noseTip.scale.set(1.18, 0.86, 1.0);
  noseTip.position.set(0, -0.021, 0.111);
  head.add(noseTip);

  for (const side of [-1, 1]) {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(noseTipRadius * 0.56, 10, 8), skinMat);
    ala.scale.set(0.95, 0.82, 0.9);
    ala.position.set(side * (noseTipRadius * 0.74), -0.024, 0.104);
    head.add(ala);
  }
}

function facetizeClothGeometry(geo, jitter = 0.0045) {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  const pos = nonIndexed.attributes.position;
  const vMap = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let offset = vMap.get(key);
    if (!offset) {
      const h1 = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
      const h2 = Math.sin(x * 269.5 + y * 183.3 + z * 246.1) * 43758.5453;
      const h3 = Math.sin(x * 113.5 + y * 271.9 + z * 124.6) * 43758.5453;
      offset = [
        ((h1 - Math.floor(h1)) - 0.5) * 2 * jitter,
        ((h2 - Math.floor(h2)) - 0.5) * 2 * jitter * 0.35,
        ((h3 - Math.floor(h3)) - 0.5) * 2 * jitter,
      ];
      vMap.set(key, offset);
    }
    pos.setXYZ(i, x + offset[0], y + offset[1], z + offset[2]);
  }
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

// =========================================================================
// RIG 1: AC (Dreadlocks, Glasses, Silver 'AC' Chain, Denim, Jordan 1 Highs)
// =========================================================================
function buildACRig(sharedMats) {
  const { silverMat, hpMat, hpPadMat, watchDialTex } = sharedMats;
  const group = new THREE.Group();
  group.name = 'Rig_AC';

  const skinMat = createStylizedSkinMaterial({
    color: 0x7a462b,
    sheenColor: 0xb6724c,
    roughness: 0.52,
    sheen: 0.24,
    sheenRoughness: 0.62,
  });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x623222, roughness: 0.45, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x241a14,
    bumpMap: createDreadBumpTexture(),
    bumpScale: 0.008,
    roughness: 0.86,
    metalness: 0.04,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x2f221a,
    bumpMap: hairMat.bumpMap,
    bumpScale: 0.008,
    roughness: 0.84,
    metalness: 0.04,
  });
  const weaveBump = getFabricWeaveBumpTexture();
  const blackTeeMat = new THREE.MeshStandardMaterial({
    map: createCottonTexture(18, 19, 21),
    bumpMap: weaveBump,
    bumpScale: 0.0022,
    color: 0xffffff,
    roughness: 0.91,
    metalness: 0.02,
    flatShading: true,
  });
  const denimMat = new THREE.MeshStandardMaterial({
    map: createDenimTexture(),
    bumpMap: weaveBump,
    bumpScale: 0.0036,
    color: 0xffffff,
    roughness: 0.70,
    metalness: 0.06,
    flatShading: true,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.5, metalness: 0.12 });
  const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.36, metalness: 0.18 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
  });

  const jBlackMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.48, metalness: 0.06 });
  const jRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c22, roughness: 0.42, metalness: 0.08 });
  const jWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.55, metalness: 0.04 });

  // Pelvis
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  group.add(pelvis);

  const hipBlock = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.155, 0.162, 0.16, 10, 2), 0.004), denimMat);
  hipBlock.scale.set(1.06, 1, 0.78);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.042, 18), beltMat);
  waistband.scale.set(1.05, 1, 0.79);
  waistband.position.y = 0.078;
  pelvis.add(waistband);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.036, 0.016), silverMat);
  beltBuckle.position.set(0, 0.078, 0.128);
  pelvis.add(beltBuckle);

  // Spine & Chest
  const spine = new THREE.Group();
  spine.position.set(0, 0.09, 0);
  pelvis.add(spine);

  const lowerTorso = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.162, 0.152, 0.22, 10, 3), 0.0045), blackTeeMat);
  lowerTorso.scale.set(1.06, 1, 0.76);
  lowerTorso.position.y = 0.11;
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  const upperTorso = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.188, 0.162, 0.25, 10, 3), 0.005), blackTeeMat);
  upperTorso.scale.set(1.12, 1, 0.74);
  upperTorso.position.y = 0.125;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.186, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), blackTeeMat);
  shoulderCap.scale.set(1.13, 0.58, 0.74);
  shoulderCap.position.y = 0.23;
  chest.add(shoulderCap);

  const collarRib = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 24), blackTeeMat);
  collarRib.rotation.x = Math.PI / 2 + 0.12;
  collarRib.position.set(0, 0.278, 0.014);
  chest.add(collarRib);

  // Silver AC Chain
  const chainGroup = new THREE.Group();
  chainGroup.name = 'SilverACChain';
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.285, 0.025),
    new THREE.Vector3(-0.068, 0.255, 0.095),
    new THREE.Vector3(-0.044, 0.195, 0.132),
    new THREE.Vector3(0.0, 0.155, 0.144),
    new THREE.Vector3(0.044, 0.195, 0.132),
    new THREE.Vector3(0.068, 0.255, 0.095),
    new THREE.Vector3(0.072, 0.285, 0.025),
    new THREE.Vector3(0.045, 0.298, -0.055),
    new THREE.Vector3(0.0, 0.302, -0.072),
    new THREE.Vector3(-0.045, 0.298, -0.055),
  ], true);

  chainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 64, 0.0052, 8, true), silverMat));

  const linkGeo = new THREE.TorusGeometry(0.0068, 0.0024, 6, 10);
  const linkCount = 28;
  const linkInst = new THREE.InstancedMesh(linkGeo, silverMat, linkCount);
  const lDummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    const t = i / linkCount;
    const pt = chainCurve.getPointAt(t);
    const tan = chainCurve.getTangentAt(t);
    lDummy.position.copy(pt);
    lDummy.lookAt(pt.clone().add(tan));
    if (i % 2 === 1) lDummy.rotateZ(Math.PI * 0.48);
    lDummy.updateMatrix();
    linkInst.setMatrixAt(i, lDummy.matrix);
  }
  chainGroup.add(linkInst);

  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(0, 0.118, 0.150);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0028, 8, 14), silverMat);
  bail.rotation.y = Math.PI / 2;
  bail.position.y = 0.028;
  pendantGroup.add(bail);

  pendantGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.008), silverMat));

  const charmFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.060, 0.042),
    new THREE.MeshStandardMaterial({ map: createACCharmTexture(), roughness: 0.16, metalness: 0.85 })
  );
  charmFace.position.z = 0.0046;
  pendantGroup.add(charmFace);

  const makeStroke = (w, h, x, y, rotZ = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.004), silverMat);
    m.position.set(x, y, 0.006);
    m.rotation.z = rotZ;
    pendantGroup.add(m);
  };
  makeStroke(0.005, 0.026, -0.020, 0.0, -0.24);
  makeStroke(0.005, 0.026, -0.008, 0.0, 0.24);
  makeStroke(0.013, 0.0042, -0.014, -0.002, 0);
  makeStroke(0.005, 0.023, 0.007, 0.0, 0);
  makeStroke(0.015, 0.0044, 0.014, 0.010, 0);
  makeStroke(0.015, 0.0044, 0.014, -0.010, 0);

  chainGroup.add(pendantGroup);
  chest.add(chainGroup);

  const neckHeadphones = buildHeadphones({ onHead: false, hpMat, hpPadMat, silverMat });
  neckHeadphones.position.set(0, 0.285, 0.015);
  chest.add(neckHeadphones);

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.275, 0.008);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.085, 16), skinMat);
  neckCyl.position.y = 0.038;
  neckCyl.castShadow = true;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.set(0, 0.155, 0.006);
  neck.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.106, 26, 22), skinMat);
  cranium.scale.set(0.95, 1.18, 0.99);
  cranium.castShadow = true;
  head.add(cranium);

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.035, 0.015);
  head.add(jawGroup);

  const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), skinMat);
  chinMesh.scale.set(0.95, 0.85, 0.88);
  chinMesh.position.set(0, -0.025, 0.024);
  jawGroup.add(chinMesh);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
    ear.scale.set(0.48, 1.15, 0.72);
    ear.position.set(side * 0.098, -0.006, -0.005);
    head.add(ear);
  }

  addStylizedFacialPlanes({ head, skinMat, noseWidth: 0.021, noseTipRadius: 0.019 });

  const eyelids = [];
  for (const side of [-1, 1]) {
    const { eyeGroup, lid } = createStylizedEye({ side, irisColor: 0x4b2410, skinMat });
    eyelids.push(lid);
    head.add(eyeGroup);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0085, 0.012), hairMat);
    brow.position.set(side * 0.037, 0.048, 0.095);
    brow.rotation.z = -side * 0.08;
    head.add(brow);
  }

  // Matte-Black Rectangular Wayfarer Glasses
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.024, 0.107);
  for (const side of [-1, 1]) {
    const cx = side * 0.038;
    const topRim = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.0052, 0.007), glassesFrameMat);
    topRim.position.set(cx, 0.017, 0);
    glassesGroup.add(topRim);

    const botRim = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.0050, 0.007), glassesFrameMat);
    botRim.position.set(cx, -0.016, 0);
    glassesGroup.add(botRim);

    const outerRim = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.036, 0.007), glassesFrameMat);
    outerRim.position.set(cx + side * 0.022, 0, 0);
    glassesGroup.add(outerRim);

    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(0.0052, 0.034, 0.007), glassesFrameMat);
    innerRim.position.set(cx - side * 0.021, 0, 0);
    glassesGroup.add(innerRim);

    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.040, 0.028), lensMat);
    lens.position.set(cx, 0, 0.001);
    glassesGroup.add(lens);

    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.0052, 0.118), glassesFrameMat);
    temple.position.set(side * 0.062, 0.011, -0.056);
    temple.rotation.y = side * 0.22;
    glassesGroup.add(temple);
  }
  const glassesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0052, 0.007), glassesFrameMat);
  glassesBridge.position.set(0, 0.014, 0);
  glassesGroup.add(glassesBridge);
  head.add(glassesGroup);

  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.25 });
  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.0095, 0.012), teethMat);
  upperTeeth.position.set(0, -0.046, 0.091);
  head.add(upperTeeth);

  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0055, 8, 16, Math.PI), lipMat);
  lowerLip.rotation.z = Math.PI;
  lowerLip.rotation.x = 0.25;
  lowerLip.position.set(0, -0.021, 0.076);
  jawGroup.add(lowerLip);

  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, -0.054, 0.080),
    new THREE.Vector3(-0.022, -0.036, 0.099),
    new THREE.Vector3(0.0, -0.034, 0.104),
    new THREE.Vector3(0.022, -0.036, 0.099),
    new THREE.Vector3(0.042, -0.054, 0.080),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 20, 0.0068, 8, false), hairMat));

  const goateeCup = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 18, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
    hairMat
  );
  goateeCup.scale.set(0.98, 0.96, 0.94);
  goateeCup.position.set(0, -0.036, 0.024);
  jawGroup.add(goateeCup);

  const soulPatch = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), hairMat);
  soulPatch.scale.set(1.2, 0.9, 0.6);
  soulPatch.position.set(0, -0.034, 0.088);
  jawGroup.add(soulPatch);

  for (const side of [-1, 1]) {
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.088, -0.002, 0.025),
      new THREE.Vector3(side * 0.082, -0.046, 0.048),
      new THREE.Vector3(side * 0.056, -0.084, 0.068),
      new THREE.Vector3(side * 0.024, -0.102, 0.078),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 14, 0.011, 8, false), hairMat));
  }

  // Dreadlocks
  const dreadRoot = new THREE.Group();
  head.add(dreadRoot);
  const dreadFrontL = new THREE.Group();
  const dreadFrontR = new THREE.Group();
  const dreadBack = new THREE.Group();
  dreadRoot.add(dreadFrontL, dreadFrontR, dreadBack);

  const crownCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.111, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat
  );
  crownCap.scale.set(0.97, 1.08, 1.02);
  crownCap.position.set(0, 0.022, -0.014);
  crownCap.rotation.x = -0.32;
  dreadRoot.add(crownCap);

  const addDread = (parent, points, radius = 0.0135, mat = hairMat) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, radius, 8, false), mat);
    mesh.castShadow = true;
    parent.add(mesh);
  };

  for (const side of [-1, 1]) {
    const grp = side < 0 ? dreadFrontL : dreadFrontR;
    const configs = [
      [
        [side * 0.042, 0.116, 0.042],
        [side * 0.088, 0.085, 0.058],
        [side * 0.106, -0.020, 0.068],
        [side * 0.108, -0.155, 0.095],
        [side * 0.102, -0.310, 0.115],
        [side * 0.092, -0.435, 0.112],
      ],
      [
        [side * 0.065, 0.104, 0.022],
        [side * 0.114, 0.052, 0.036],
        [side * 0.128, -0.070, 0.056],
        [side * 0.132, -0.215, 0.082],
        [side * 0.124, -0.365, 0.095],
      ],
      [
        [side * 0.072, 0.098, -0.015],
        [side * 0.122, 0.035, 0.002],
        [side * 0.145, -0.095, 0.028],
        [side * 0.155, -0.235, 0.045],
        [side * 0.148, -0.390, 0.052],
      ],
      [
        [side * 0.058, 0.110, -0.038],
        [side * 0.115, 0.045, -0.042],
        [side * 0.142, -0.105, -0.028],
        [side * 0.152, -0.260, -0.015],
        [side * 0.142, -0.410, -0.008],
      ],
      [
        [side * 0.044, 0.118, -0.058],
        [side * 0.104, 0.052, -0.072],
        [side * 0.128, -0.095, -0.075],
        [side * 0.136, -0.255, -0.068],
        [side * 0.125, -0.395, -0.062],
      ],
    ];
    configs.forEach((pts, idx) => {
      addDread(grp, pts, 0.0135 + (idx % 2) * 0.0018, idx % 2 === 0 ? hairMat : hairHighlightMat);
    });
  }

  for (let i = 0; i < 11; i++) {
    const frac = (i / 10) * 2 - 1;
    const sx = frac * 0.088;
    const len = 0.41 + ((i * 7) % 5) * 0.022;
    const pts = [
      [sx * 0.55, 0.118 - Math.abs(frac) * 0.022, -0.045],
      [sx * 1.05, 0.042, -0.114],
      [sx * 1.24, -0.115, -0.126],
      [sx * 1.28, -0.275, -0.122],
      [sx * 1.22, -len, -0.116],
    ];
    addDread(dreadBack, pts, 0.014, i % 2 === 0 ? hairMat : hairHighlightMat);
  }

  const headHeadphones = buildHeadphones({ onHead: true, hpMat, hpPadMat, silverMat });
  headHeadphones.position.set(0, 0.022, -0.004);
  headHeadphones.visible = false;
  head.add(headHeadphones);

  // Arms
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.206, 0.215, 0);
    chest.add(shoulder);

    const sleeve = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.060, 0.055, 0.18, 9, 2), 0.0035), blackTeeMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const sleeveRim = new THREE.Mesh(new THREE.SphereGeometry(0.059, 14, 12), blackTeeMat);
    sleeveRim.position.y = 0.01;
    shoulder.add(sleeveRim);

    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.041, 0.12, 14), skinMat);
    bicep.position.y = -0.20;
    bicep.castShadow = true;
    shoulder.add(bicep);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), skinMat));

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.032, 0.24, 14), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.064, 0.054), skinMat);
    palm.position.y = -0.03;
    hand.add(palm);

    // Articulated C-wrap fingers pivot (curls toward palm / -side*X around steering wheel rim!)
    const fingers = new THREE.Group();
    fingers.position.set(0, -0.058, 0);
    hand.add(fingers);
    for (let f = 0; f < 4; f++) {
      const fz = -0.019 + f * 0.0126;
      const fLen = f === 1 ? 0.046 : f === 3 ? 0.036 : 0.042;
      const fSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.013, fLen * 0.56, 0.0105), skinMat);
      fSeg1.position.set(0, -fLen * 0.28, fz);
      fingers.add(fSeg1);
      const fTip = new THREE.Mesh(new THREE.BoxGeometry(0.0115, fLen * 0.52, 0.0095), skinMat);
      fTip.position.set(-side * 0.008, -fLen * 0.68, fz);
      fTip.rotation.z = -side * 0.72;
      fingers.add(fTip);
    }

    const thumb = new THREE.Group();
    thumb.position.set(-side * 0.016, -0.016, 0.022);
    hand.add(thumb);
    const thumbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.038, 0.016), skinMat);
    thumbMesh.position.set(-side * 0.005, -0.016, 0.003);
    thumbMesh.rotation.z = side * 0.28;
    thumb.add(thumbMesh);

    if (side === 1) {
      const watch = new THREE.Group();
      watch.position.set(0, -0.215, 0);

      watch.add(new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.024, 18), silverMat));

      const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.011, 20), silverMat);
      watchCase.rotation.z = Math.PI / 2;
      watchCase.position.set(0.036, 0, 0.005);
      watch.add(watchCase);

      const dial = new THREE.Mesh(
        new THREE.CircleGeometry(0.018, 20),
        new THREE.MeshStandardMaterial({ map: watchDialTex, roughness: 0.14, metalness: 0.45 })
      );
      dial.rotation.y = Math.PI / 2;
      dial.position.set(0.042, 0, 0.005);
      watch.add(dial);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.006, 10), silverMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0.036, 0, 0.029);
      watch.add(crown);

      elbow.add(watch);
    }

    return { shoulder, elbow, hand, fingers, thumb };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Jordan 1 High Shoes
  function buildJordanShoe() {
    const shoe = new THREE.Group();
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.012, 0.275), jRedMat);
    outsole.position.set(0, -0.099, 0.048);
    shoe.add(outsole);

    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.024, 0.270), jWhiteMat);
    midsole.position.set(0, -0.081, 0.048);
    midsole.castShadow = true;
    shoe.add(midsole);

    const toeMud = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.038, 0.092), jRedMat);
    toeMud.position.set(0, -0.050, 0.135);
    shoe.add(toeMud);

    const toeVamp = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.028, 0.068), jBlackMat);
    toeVamp.position.set(0, -0.036, 0.118);
    toeVamp.rotation.x = 0.18;
    shoe.add(toeVamp);

    const midPanel = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.062, 0.115), jWhiteMat);
    midPanel.position.set(0, -0.038, 0.034);
    shoe.add(midPanel);

    const heelCounter = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.072, 0.074), jRedMat);
    heelCounter.position.set(0, -0.033, -0.048);
    shoe.add(heelCounter);

    const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.078, 16), jBlackMat);
    ankleCollar.position.set(0, 0.022, -0.022);
    shoe.add(ankleCollar);

    const wingFlap = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.042, 0.074), jRedMat);
    wingFlap.position.set(0, 0.025, -0.032);
    shoe.add(wingFlap);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.076, 0.024), jBlackMat);
    tongue.position.set(0, 0.015, 0.028);
    tongue.rotation.x = -0.26;
    shoe.add(tongue);

    for (let i = 0; i < 4; i++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.006, 0.010), jWhiteMat);
      lace.position.set(0, -0.024 + i * 0.016, 0.078 - i * 0.013);
      shoe.add(lace);
    }

    for (const s of [-1, 1]) {
      const swoosh = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.088), jBlackMat);
      swoosh.position.set(s * 0.052, -0.038, 0.022);
      swoosh.rotation.x = -0.18;
      shoe.add(swoosh);
    }
    return shoe;
  }

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.05, 0);
    pelvis.add(hip);

    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), denimMat));

    const thigh = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.080, 0.068, 0.40, 9, 4), 0.005), denimMat);
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), denimMat));

    const shin = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.066, 0.056, 0.37, 9, 4), 0.0045), denimMat);
    shin.position.y = -0.185;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.062, 0.036, 16), denimMat);
    cuff.position.y = -0.355;
    knee.add(cuff);

    const foot = new THREE.Group();
    foot.position.set(0, -0.365, 0);
    knee.add(foot);
    foot.add(buildJordanShoe());

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    id: 'ac',
    group,
    pelvis,
    spine,
    chest,
    neck,
    head,
    jawGroup,
    eyelids,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    neckHeadphones,
    headHeadphones,
    pendantGroup,
    dreadFrontL,
    dreadFrontR,
    dreadBack,
  };
}

// =========================================================================
// RIG 2: TROY HILL (tah_profile likeness, backwards cap, dark urban outfit,
//        layered jewelry + tennis bracelet + watch, Nike Air Max sneakers)
// =========================================================================
function buildTroyRig(sharedMats) {
  const { silverMat, hpMat, hpPadMat, watchDialTex } = sharedMats;
  const group = new THREE.Group();
  group.name = 'Rig_Troy';

  // Warm golden caramel-tan skin matching tah_profile/public/troy-hill.png
  const skinMat = createStylizedSkinMaterial({
    color: 0xb67b50,
    sheenColor: 0xe0a87b,
    roughness: 0.46,
    sheen: 0.26,
    sheenRoughness: 0.58,
  });

  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x9c5e52,
    roughness: 0.44,
    metalness: 0.02,
  });

  const facialHairMat = new THREE.MeshStandardMaterial({
    color: 0x241b15,
    roughness: 0.88,
    metalness: 0.02,
  });

  const buzzShadowMat = new THREE.MeshStandardMaterial({
    color: 0x5c402c,
    roughness: 0.82,
    metalness: 0.01,
  });

  const weaveBump = getFabricWeaveBumpTexture();

  const blackTeeMat = new THREE.MeshStandardMaterial({
    map: createCottonTexture(16, 17, 20),
    bumpMap: weaveBump,
    bumpScale: 0.0022,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.02,
    flatShading: true,
  });

  const urbanJacketMat = new THREE.MeshStandardMaterial({
    map: createUrbanJacketTexture(),
    bumpMap: weaveBump,
    bumpScale: 0.0038,
    color: 0xd4dbe6,
    roughness: 0.54,
    metalness: 0.14,
    flatShading: true,
  });

  const ribTrimMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    bumpMap: weaveBump,
    bumpScale: 0.0028,
    roughness: 0.78,
    metalness: 0.05,
    flatShading: true,
  });

  const darkCargoMat = new THREE.MeshStandardMaterial({
    map: createDarkCargoTexture(),
    bumpMap: weaveBump,
    bumpScale: 0.0036,
    color: 0xcfd6e2,
    roughness: 0.66,
    metalness: 0.08,
    flatShading: true,
  });

  const capTwillMat = new THREE.MeshStandardMaterial({
    map: createCapTwillTexture(),
    bumpMap: weaveBump,
    bumpScale: 0.0026,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.03,
    side: THREE.DoubleSide,
    flatShading: true,
  });

  const capUnderbillMat = new THREE.MeshStandardMaterial({
    color: 0x242832,
    roughness: 0.82,
    metalness: 0.04,
  });

  const snapStrapMat = new THREE.MeshStandardMaterial({
    color: 0x0f1116,
    roughness: 0.42,
    metalness: 0.14,
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c15c,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.8,
  });

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2b303a,
    metalness: 0.86,
    roughness: 0.28,
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x101217,
    roughness: 0.48,
    metalness: 0.14,
  });

  const diamondMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6fbff,
    metalness: 0.18,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: new THREE.Color(0x9ec8e8),
    emissiveIntensity: 0.18,
  });

  // Nike Air Max Materials
  const amBlackMeshMat = new THREE.MeshStandardMaterial({
    map: createCottonTexture(18, 20, 25),
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.04,
  });
  const amCharcoalMudMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    roughness: 0.56,
    metalness: 0.08,
  });
  const amWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.46,
    metalness: 0.04,
  });
  const amSoleMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.68,
    metalness: 0.05,
  });
  const amAirGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0.46,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const amAirChamberMat = new THREE.MeshStandardMaterial({
    color: 0x10141c,
    roughness: 0.35,
    metalness: 0.3,
  });
  const amAirPillarMat = new THREE.MeshStandardMaterial({
    color: 0xbde6fa,
    roughness: 0.2,
    metalness: 0.85,
  });

  // =========================================================================
  // 1. PELVIS & SPINE (Dark Urban Cargo Pants + Layered Tee & Open Bomber)
  // =========================================================================
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  group.add(pelvis);

  const hipBlock = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.155, 0.162, 0.16, 10, 2), 0.0045), darkCargoMat);
  hipBlock.scale.set(1.06, 1, 0.78);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  const waistband = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.042, 18), beltMat);
  waistband.scale.set(1.05, 1, 0.79);
  waistband.position.y = 0.078;
  pelvis.add(waistband);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.016), silverMat);
  beltBuckle.position.set(0, 0.078, 0.128);
  pelvis.add(beltBuckle);

  const spine = new THREE.Group();
  spine.position.set(0, 0.09, 0);
  pelvis.add(spine);

  // Inner black tee lower torso
  const lowerTorso = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.162, 0.152, 0.22, 10, 3), 0.0045), blackTeeMat);
  lowerTorso.scale.set(1.06, 1, 0.76);
  lowerTorso.position.y = 0.11;
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  // Open urban overshirt/bomber lower side panels & waist rib hem
  const jacketWaistHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.166, 0.046, 20, 1, true, Math.PI * 0.18, Math.PI * 1.64),
    ribTrimMat
  );
  jacketWaistHem.scale.set(1.08, 1, 0.79);
  jacketWaistHem.position.y = 0.025;
  spine.add(jacketWaistHem);

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  // Inner black cotton tee chest (visible in front center channel)
  const upperTorso = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.186, 0.160, 0.25, 10, 3), 0.0045), blackTeeMat);
  upperTorso.scale.set(1.11, 1, 0.73);
  upperTorso.position.y = 0.125;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.186, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    urbanJacketMat
  );
  shoulderCap.scale.set(1.14, 0.58, 0.76);
  shoulderCap.position.y = 0.232;
  chest.add(shoulderCap);

  // Open urban jacket shell wrapping back & flanks (theta/phi arc leaves center chest open!)
  const jacketWrap = new THREE.Mesh(
    facetizeClothGeometry(new THREE.CylinderGeometry(0.194, 0.172, 0.41, 12, 4, true, Math.PI * 0.20, Math.PI * 1.60), 0.0055),
    urbanJacketMat
  );
  jacketWrap.scale.set(1.13, 1, 0.77);
  jacketWrap.position.y = 0.045;
  jacketWrap.castShadow = true;
  chest.add(jacketWrap);

  // Sculpted open left & right front jacket lapels + gunmetal zipper rails
  for (const side of [-1, 1]) {
    const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.395, 0.036), urbanJacketMat);
    frontPanel.position.set(side * 0.116, 0.046, 0.096);
    frontPanel.rotation.y = -side * 0.34;
    frontPanel.rotation.x = -0.05;
    frontPanel.castShadow = true;
    chest.add(frontPanel);

    const zipRail = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.39, 0.012), gunmetalMat);
    zipRail.position.set(side * 0.072, 0.046, 0.116);
    zipRail.rotation.y = -side * 0.16;
    zipRail.rotation.x = -0.05;
    chest.add(zipRail);

    // Subtle matte chest pocket flap
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.052, 0.012), ribTrimMat);
    pocket.position.set(side * 0.122, 0.145, 0.112);
    pocket.rotation.y = -side * 0.32;
    pocket.rotation.x = -0.05;
    chest.add(pocket);
  }

  // Stand-up ribbed jacket collar around sides & back of neck
  const jacketCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.102, 0.052, 20, 1, true, Math.PI * 0.28, Math.PI * 1.44),
    ribTrimMat
  );
  jacketCollar.position.set(0, 0.282, 0.004);
  chest.add(jacketCollar);

  // Inner black tee crewneck rib
  const collarRib = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.013, 10, 24), blackTeeMat);
  collarRib.rotation.x = Math.PI / 2 + 0.14;
  collarRib.position.set(0, 0.276, 0.016);
  chest.add(collarRib);

  // =========================================================================
  // 2. LAYERED SILVER/WHITE-GOLD CHAINS + ICED SQUARE PENDANT
  // =========================================================================
  const chainGroup = new THREE.Group();
  chainGroup.name = 'TroyLayeredChains';

  // Upper collar Cuban-link chain
  const upperChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.284, 0.025),
    new THREE.Vector3(-0.058, 0.252, 0.092),
    new THREE.Vector3(0.0, 0.228, 0.122),
    new THREE.Vector3(0.058, 0.252, 0.092),
    new THREE.Vector3(0.068, 0.284, 0.025),
    new THREE.Vector3(0.044, 0.296, -0.052),
    new THREE.Vector3(0.0, 0.300, -0.068),
    new THREE.Vector3(-0.044, 0.296, -0.052),
  ], true);
  chainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperChainCurve, 48, 0.0046, 8, true), silverMat));

  // Lower sleek box/rope chain draping to iced diamond pendant
  const lowerChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.064, 0.282, 0.022),
    new THREE.Vector3(-0.054, 0.240, 0.098),
    new THREE.Vector3(-0.032, 0.180, 0.132),
    new THREE.Vector3(0.0, 0.146, 0.141),
    new THREE.Vector3(0.032, 0.180, 0.132),
    new THREE.Vector3(0.054, 0.240, 0.098),
    new THREE.Vector3(0.064, 0.282, 0.022),
    new THREE.Vector3(0.042, 0.294, -0.050),
    new THREE.Vector3(0.0, 0.298, -0.066),
    new THREE.Vector3(-0.042, 0.294, -0.050),
  ], true);
  chainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerChainCurve, 56, 0.0036, 8, true), silverMat));

  const linkGeo = new THREE.TorusGeometry(0.0058, 0.0020, 6, 10);
  const linkCount = 24;
  const linkInst = new THREE.InstancedMesh(linkGeo, silverMat, linkCount);
  const lDummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    const t = i / linkCount;
    const pt = upperChainCurve.getPointAt(t);
    const tan = upperChainCurve.getTangentAt(t);
    lDummy.position.copy(pt);
    lDummy.lookAt(pt.clone().add(tan));
    if (i % 2 === 1) lDummy.rotateZ(Math.PI * 0.48);
    lDummy.updateMatrix();
    linkInst.setMatrixAt(i, lDummy.matrix);
  }
  chainGroup.add(linkInst);

  // Gleaming Square Iced Diamond Pendant (matching troy_artist_bg.jpg)
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(0, 0.122, 0.145);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0024, 8, 12), silverMat);
  bail.rotation.y = Math.PI / 2;
  bail.position.y = 0.022;
  pendantGroup.add(bail);

  const pendantBase = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.009), silverMat);
  pendantGroup.add(pendantBase);

  const icedFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.030, 0.030),
    new THREE.MeshStandardMaterial({
      map: createIcedPendantTexture(),
      roughness: 0.12,
      metalness: 0.65,
      emissive: new THREE.Color(0xcce6ff),
      emissiveIntensity: 0.16,
    })
  );
  icedFace.position.z = 0.005;
  pendantGroup.add(icedFace);

  const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0085, 0), diamondMat);
  centerGem.scale.set(1, 1, 0.55);
  centerGem.position.z = 0.0065;
  pendantGroup.add(centerGem);

  chainGroup.add(pendantGroup);
  chest.add(chainGroup);

  const neckHeadphones = buildHeadphones({ onHead: false, hpMat, hpPadMat, silverMat });
  neckHeadphones.position.set(0, 0.285, 0.018);
  chest.add(neckHeadphones);

  // =========================================================================
  // 3. HEAD (tah_profile likeness) + BACKWARDS BASEBALL CAP + EAR STUDS
  // =========================================================================
  const neck = new THREE.Group();
  neck.position.set(0, 0.275, 0.008);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.085, 16), skinMat);
  neckCyl.position.y = 0.038;
  neckCyl.castShadow = true;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.set(0, 0.155, 0.006);
  neck.add(head);

  // Clean-shaved smooth oval head (shaved scalp shows cleanly through cap keyhole!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.106, 28, 24), skinMat);
  cranium.scale.set(0.95, 1.16, 0.99);
  cranium.castShadow = true;
  head.add(cranium);

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.035, 0.015);
  head.add(jawGroup);

  const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), skinMat);
  chinMesh.scale.set(0.94, 0.86, 0.88);
  chinMesh.position.set(0, -0.025, 0.024);
  jawGroup.add(chinMesh);

  // Ears + Diamond Stud Earrings
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
    ear.scale.set(0.46, 1.15, 0.72);
    ear.position.set(side * 0.098, -0.006, -0.005);
    head.add(ear);

    const studBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.004, 10), silverMat);
    studBezel.rotation.z = Math.PI / 2;
    studBezel.position.set(side * 0.105, -0.022, 0.002);
    head.add(studBezel);

    const studGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0048, 0), diamondMat);
    studGem.position.set(side * 0.108, -0.022, 0.002);
    head.add(studGem);
  }

  addStylizedFacialPlanes({ head, skinMat, noseWidth: 0.020, noseTipRadius: 0.0185 });

  // Warm Dark Espresso Eyes, Corneal Clearcoat, Dual Catchlights, Blinking Lids & Neat Eyebrows
  const eyelids = [];
  for (const side of [-1, 1]) {
    const { eyeGroup, lid } = createStylizedEye({ side, irisColor: 0x351d10, skinMat });
    eyelids.push(lid);
    head.add(eyeGroup);

    // Medium-arched neat eyebrows
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.0075, 0.011), facialHairMat);
    brow.position.set(side * 0.036, 0.046, 0.095);
    brow.rotation.z = -side * 0.06;
    head.add(brow);
  }

  // Champagne-Gold & Smoked Teardrop Aviator Fashion Sunglasses
  const aviatorGroup = new THREE.Group();
  aviatorGroup.name = 'HVAviatorSunglasses';

  const goldFrameMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3bf70,
    metalness: 0.96,
    roughness: 0.11,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
  });
  const aviatorLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x050507,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
    roughness: 0.10,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
  });
  const nosePadMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0e9dc,
    transparent: true,
    opacity: 0.65,
    roughness: 0.15,
  });
  const acetateTipMat = new THREE.MeshStandardMaterial({
    color: 0x161412,
    roughness: 0.25,
    metalness: 0.15,
  });

  for (const side of [-1, 1]) {
    const lensHolder = new THREE.Group();
    lensHolder.position.set(side * 0.036, 0.018, 0.114);
    lensHolder.rotation.y = side * 0.13;
    lensHolder.rotation.x = 0.05;

    // Canonical teardrop aviator silhouette mirrored cleanly per eye
    const contourPts = [
      new THREE.Vector3(side * -0.019, 0.012, 0),
      new THREE.Vector3(side * -0.002, 0.017, 0),
      new THREE.Vector3(side * 0.021, 0.014, 0),
      new THREE.Vector3(side * 0.024, -0.002, 0),
      new THREE.Vector3(side * 0.014, -0.021, 0),
      new THREE.Vector3(side * -0.004, -0.023, 0),
      new THREE.Vector3(side * -0.017, -0.010, 0),
    ];
    const rimCurve = new THREE.CatmullRomCurve3(contourPts, true, 'catmullrom', 0.45);
    const rimMesh = new THREE.Mesh(new THREE.TubeGeometry(rimCurve, 36, 0.0020, 8, true), goldFrameMat);
    lensHolder.add(rimMesh);

    const sampled2D = rimCurve.getPoints(36);
    const lensShape = new THREE.Shape(sampled2D.map((p) => new THREE.Vector2(p.x, p.y)));
    const lensGeo = new THREE.ShapeGeometry(lensShape);
    lensGeo.computeBoundingBox();
    const bb = lensGeo.boundingBox;
    const uvAttr = lensGeo.attributes.uv;
    const lPosAttr = lensGeo.attributes.position;
    const spanX = Math.max(1e-5, bb.max.x - bb.min.x);
    const spanY = Math.max(1e-5, bb.max.y - bb.min.y);
    for (let vi = 0; vi < lPosAttr.count; vi++) {
      uvAttr.setXY(
        vi,
        (lPosAttr.getX(vi) - bb.min.x) / spanX,
        (lPosAttr.getY(vi) - bb.min.y) / spanY
      );
    }
    uvAttr.needsUpdate = true;

    const lensMesh = new THREE.Mesh(lensGeo, aviatorLensMat);
    lensHolder.add(lensMesh);
    aviatorGroup.add(lensHolder);

    // Translucent silicone nose pad & gold pad stem
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 10, 8), nosePadMat);
    pad.scale.set(0.55, 1.35, 0.85);
    pad.position.set(side * 0.012, 0.016, 0.108);
    pad.rotation.y = side * 0.45;
    pad.rotation.z = side * 0.18;
    aviatorGroup.add(pad);

    const padArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.018, 0.020, 0.115),
      new THREE.Vector3(side * 0.014, 0.018, 0.110),
      new THREE.Vector3(side * 0.012, 0.016, 0.108),
    ]);
    aviatorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(padArmCurve, 8, 0.0010, 6, false), goldFrameMat));

    // Gold temple hinge + slim temple arm + dark acetate ear tip hooking gently behind ear
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0038, 0.005), goldFrameMat);
    hinge.position.set(side * 0.059, 0.029, 0.111);
    aviatorGroup.add(hinge);

    const templeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.059, 0.029, 0.111),
      new THREE.Vector3(side * 0.097, 0.027, 0.062),
      new THREE.Vector3(side * 0.104, 0.024, 0.002),
      new THREE.Vector3(side * 0.101, 0.016, -0.018),
    ]);
    aviatorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 18, 0.0016, 8, false), goldFrameMat));

    const earTipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.104, 0.024, 0.014),
      new THREE.Vector3(side * 0.104, 0.024, 0.002),
      new THREE.Vector3(side * 0.101, 0.016, -0.018),
      new THREE.Vector3(side * 0.099, 0.006, -0.025),
    ]);
    aviatorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(earTipCurve, 12, 0.0025, 8, false), acetateTipMat));
  }

  // Iconic Aviator Double Bridge: Top Brow Bar + Lower Nose Bridge
  const browBarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.022, 0.032, 0.117),
    new THREE.Vector3(0.0, 0.035, 0.120),
    new THREE.Vector3(0.022, 0.032, 0.117),
  ]);
  aviatorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browBarCurve, 14, 0.0018, 8, false), goldFrameMat));

  const noseBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.019, 0.022, 0.116),
    new THREE.Vector3(0.0, 0.025, 0.119),
    new THREE.Vector3(0.019, 0.022, 0.116),
  ]);
  aviatorGroup.add(new THREE.Mesh(new THREE.TubeGeometry(noseBridgeCurve, 14, 0.0018, 8, false), goldFrameMat));

  head.add(aviatorGroup);

  // Warm Open Smile (troy-hill.png signature expression) + Trimmed Mustache & Chin Beard
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.22 });
  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.010, 0.012), teethMat);
  upperTeeth.position.set(0, -0.046, 0.092);
  head.add(upperTeeth);

  const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0048, 8, 16, Math.PI), lipMat);
  upperLip.rotation.x = -0.25;
  upperLip.position.set(0, -0.044, 0.091);
  head.add(upperLip);

  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0056, 8, 16, Math.PI), lipMat);
  lowerLip.rotation.z = Math.PI;
  lowerLip.rotation.x = 0.24;
  lowerLip.position.set(0, -0.021, 0.077);
  jawGroup.add(lowerLip);

  // Clean crisp trimmed mustache (no full beard — clean-shaven cheeks matching troy-hill.png)
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.033, -0.043, 0.090),
    new THREE.Vector3(-0.018, -0.035, 0.100),
    new THREE.Vector3(0.0, -0.034, 0.103),
    new THREE.Vector3(0.018, -0.035, 0.100),
    new THREE.Vector3(0.033, -0.043, 0.090),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 18, 0.0044, 8, false), facialHairMat));

  // Tiny soul patch + neat short chin-tip beard localized to chin
  const soulPatch = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 8), facialHairMat);
  soulPatch.scale.set(1.15, 0.85, 0.55);
  soulPatch.position.set(0, -0.031, 0.088);
  jawGroup.add(soulPatch);

  const chinBeard = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.52),
    facialHairMat
  );
  chinBeard.scale.set(1.05, 0.65, 0.82);
  chinBeard.position.set(0, -0.046, 0.068);
  jawGroup.add(chinBeard);

  // =========================================================================
  // 4. BASEBALL CAP WORN BACKWARDS (Front keyhole + strap, rear brim & HV logo)
  // =========================================================================
  const capGroup = new THREE.Group();
  capGroup.name = 'BackwardsBaseballCap';
  capGroup.position.set(0, 0.048, -0.008);
  capGroup.rotation.x = -0.12; // Tilted slightly back: exposes brow & drops brim cleanly toward rear

  // Structured 6-panel crown with carved front snapback keyhole cutout (+Z)
  const crownGeo = new THREE.SphereGeometry(0.112, 48, 22, 0, Math.PI * 2, 0, Math.PI * 0.53);
  crownGeo.scale(1.01, 0.90, 1.07);

  const posAttr = crownGeo.attributes.position;
  const idxAttr = crownGeo.index;
  if (idxAttr) {
    const kept = [];
    for (let i = 0; i < idxAttr.count; i += 3) {
      const a = idxAttr.getX(i);
      const b = idxAttr.getX(i + 1);
      const c = idxAttr.getX(i + 2);
      const cx = (posAttr.getX(a) + posAttr.getX(b) + posAttr.getX(c)) / 3;
      const cy = (posAttr.getY(a) + posAttr.getY(b) + posAttr.getY(c)) / 3;
      const cz = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;

      const inKeyholeArch =
        cz > 0.062 &&
        Math.abs(cx) < 0.044 &&
        cy >= -0.018 &&
        cy < 0.038 * Math.sqrt(Math.max(0, 1 - Math.pow(cx / 0.044, 2)));

      if (!inKeyholeArch) {
        kept.push(a, b, c);
      }
    }
    crownGeo.setIndex(kept);
    crownGeo.computeVertexNormals();
  }

  const capCrown = new THREE.Mesh(crownGeo, capTwillMat);
  capCrown.castShadow = true;
  capGroup.add(capCrown);

  // Cap perimeter sweatband rim (hugging sides & back, opening around front keyhole)
  const rimArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.110, 0.0085, 8, 36, Math.PI * 1.72),
    capTwillMat
  );
  rimArc.rotation.x = Math.PI / 2;
  rimArc.rotation.z = Math.PI * 0.64;
  rimArc.scale.set(1.01, 1.07, 1);
  rimArc.position.y = -0.004;
  capGroup.add(rimArc);

  // Stitched keyhole arch trim + horizontal snapback plastic strap across forehead cutout (+Z)
  const keyholeTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.041, 0.0052, 8, 20, Math.PI),
    capTwillMat
  );
  keyholeTrim.position.set(0, 0.001, 0.111);
  keyholeTrim.rotation.x = -0.25;
  capGroup.add(keyholeTrim);

  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.046, 0.011, 0.106),
    new THREE.Vector3(-0.022, 0.011, 0.118),
    new THREE.Vector3(0.0, 0.011, 0.121),
    new THREE.Vector3(0.022, 0.011, 0.118),
    new THREE.Vector3(0.046, 0.011, 0.106),
  ]);
  const snapStrap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.0055, 6, false), snapStrapMat);
  snapStrap.scale.set(1, 1.35, 0.7);
  capGroup.add(snapStrap);

  // Tiny snapback studs along plastic closure strap
  for (let s = -2; s <= 2; s++) {
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 8), gunmetalMat);
    stud.rotation.x = Math.PI / 2;
    stud.position.set(s * 0.011, 0.011, 0.123 - Math.abs(s) * 0.0015);
    capGroup.add(stud);
  }

  // 6-panel stitched seam ribs converging on top squatchee button
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2 + 0.3;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.113, 0.0022, 6, 16, Math.PI * 0.44),
      ribTrimMat
    );
    rib.rotation.y = a;
    rib.scale.set(1.03, 0.90, 1.03);
    capGroup.add(rib);
  }
  const topButton = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), capTwillMat);
  topButton.scale.set(1.1, 0.55, 1.1);
  topButton.position.set(0, 0.101, 0);
  capGroup.add(topButton);

  // Front-facing embroidered white-outline Pacers 'P' emblem on crown above brim (+Z)
  const emblemPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.068),
    new THREE.MeshStandardMaterial({
      map: createCapEmblemTexture(),
      transparent: true,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  emblemPatch.position.set(0, 0.044, 0.114);
  emblemPatch.rotation.x = -0.32;
  capGroup.add(emblemPatch);

  // Sculpted Front Brim extending straight toward +Z (front of head)
  const billShape = new THREE.Shape();
  billShape.moveTo(-0.088, 0.0);
  billShape.quadraticCurveTo(-0.092, 0.092, -0.052, 0.128);
  billShape.quadraticCurveTo(0.0, 0.142, 0.052, 0.128);
  billShape.quadraticCurveTo(0.092, 0.092, 0.088, 0.0);
  billShape.quadraticCurveTo(0.0, 0.028, -0.088, 0.0);

  const billGeoFront = new THREE.ExtrudeGeometry(billShape, {
    depth: 0.0055,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0018,
    bevelSegments: 2,
    curveSegments: 16,
  });
  billGeoFront.rotateX(Math.PI / 2); // maps (x, y, z) -> (x, -z, +y): +Y shape points toward +Z!
  const bPos = billGeoFront.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const bz = bPos.getZ(i);
    const edgeDrop = -(bx * bx) * 1.45;
    const tipDrop = -bz * 0.08;
    bPos.setY(i, by + edgeDrop + tipDrop);
  }
  billGeoFront.computeVertexNormals();

  const capBill = new THREE.Mesh(billGeoFront, capTwillMat);
  capBill.position.set(0, -0.006, 0.082);
  capBill.castShadow = true;
  capGroup.add(capBill);

  const underBill = new THREE.Mesh(new THREE.CircleGeometry(0.072, 18), capUnderbillMat);
  underBill.rotation.x = Math.PI / 2;
  underBill.scale.set(1.05, 0.92, 1);
  underBill.position.set(0, -0.015, 0.154);
  capGroup.add(underBill);

  const capSticker = new THREE.Mesh(new THREE.CircleGeometry(0.015, 16), goldMat);
  capSticker.rotation.x = -Math.PI / 2;
  capSticker.position.set(0.036, -0.004, 0.168);
  capGroup.add(capSticker);

  head.add(capGroup);

  // On-Ear Headphones fitted cleanly over Troy's backwards cap in Perform mode
  const headHeadphones = buildHeadphones({ onHead: true, bandRadius: 0.146, earX: 0.126, hpMat, hpPadMat, silverMat });
  headHeadphones.position.set(0, 0.030, -0.002);
  headHeadphones.visible = false;
  head.add(headHeadphones);

  // =========================================================================
  // 5. ARMS (Pushed-Up 3/4 Urban Bomber Sleeves + Left Watch + Right Iced Bracelet + Ring)
  // =========================================================================
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.206, 0.215, 0);
    chest.add(shoulder);

    // Pushed-up jacket sleeve covering bicep & top of elbow
    const sleeve = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.064, 0.056, 0.23, 9, 3), 0.005), urbanJacketMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const sleeveRim = new THREE.Mesh(new THREE.SphereGeometry(0.063, 14, 12), urbanJacketMat);
    sleeveRim.position.y = 0.01;
    shoulder.add(sleeveRim);

    if (side === 1) {
      // Bomber left-sleeve utility pocket + gunmetal zipper pull
      const sleevePocket = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.056, 0.040), ribTrimMat);
      sleevePocket.position.set(0.058, -0.092, -0.004);
      shoulder.add(sleevePocket);

      const sleeveZip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.046, 0.006), gunmetalMat);
      sleeveZip.position.set(0.064, -0.090, 0.008);
      shoulder.add(sleeveZip);
    }

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    // Ribbed pushed-up cuff right at elbow exposing forearm + jewelry
    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.042, 14), ribTrimMat);
    sleeveCuff.position.y = 0.02;
    elbow.add(sleeveCuff);

    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), skinMat));

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.032, 0.24, 14), skinMat);
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.064, 0.054), skinMat);
    palm.position.y = -0.03;
    hand.add(palm);

    const fingers = new THREE.Group();
    fingers.position.set(0, -0.058, 0);
    hand.add(fingers);
    for (let f = 0; f < 4; f++) {
      const fz = -0.019 + f * 0.0126;
      const fLen = f === 1 ? 0.046 : f === 3 ? 0.036 : 0.042;
      const fSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.013, fLen * 0.56, 0.0105), skinMat);
      fSeg1.position.set(0, -fLen * 0.28, fz);
      fingers.add(fSeg1);
      const fTip = new THREE.Mesh(new THREE.BoxGeometry(0.0115, fLen * 0.52, 0.0095), skinMat);
      fTip.position.set(-side * 0.008, -fLen * 0.68, fz);
      fTip.rotation.z = -side * 0.72;
      fingers.add(fTip);
    }

    const thumb = new THREE.Group();
    thumb.position.set(-side * 0.016, -0.016, 0.022);
    hand.add(thumb);
    const thumbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.038, 0.016), skinMat);
    thumbMesh.position.set(-side * 0.005, -0.016, 0.003);
    thumbMesh.rotation.z = side * 0.28;
    thumb.add(thumbMesh);

    if (side === 1) {
      // Luxury Stainless Watch on LEFT wrist
      const watch = new THREE.Group();
      watch.position.set(0, -0.215, 0);
      watch.add(new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.024, 18), silverMat));

      const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.011, 20), silverMat);
      watchCase.rotation.z = Math.PI / 2;
      watchCase.position.set(0.036, 0, 0.005);
      watch.add(watchCase);

      const dial = new THREE.Mesh(
        new THREE.CircleGeometry(0.018, 20),
        new THREE.MeshStandardMaterial({ map: watchDialTex, roughness: 0.14, metalness: 0.45 })
      );
      dial.rotation.y = Math.PI / 2;
      dial.position.set(0.042, 0, 0.005);
      watch.add(dial);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.006, 10), silverMat);
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0.036, 0, 0.029);
      watch.add(crown);

      elbow.add(watch);
    } else {
      // Iced Diamond Tennis Bracelet on RIGHT wrist (matching troy_artist_bg.jpg)
      const bracelet = new THREE.Group();
      bracelet.position.set(0, -0.218, 0);
      bracelet.add(new THREE.Mesh(new THREE.TorusGeometry(0.0355, 0.0045, 8, 20), silverMat));
      bracelet.children[0].rotation.x = Math.PI / 2;

      const stoneGeo = new THREE.OctahedronGeometry(0.0042, 0);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const stone = new THREE.Mesh(stoneGeo, diamondMat);
        stone.position.set(Math.cos(a) * 0.0365, 0, Math.sin(a) * 0.0365);
        bracelet.add(stone);
      }
      elbow.add(bracelet);

      // Silver Signet Ring on right hand
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0026, 6, 12), silverMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.012, -0.052, 0.012);
      hand.add(ring);
    }

    return { shoulder, elbow, hand, fingers, thumb };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // =========================================================================
  // 6. LEGS (Dark Urban Cargo Pants) + NIKE AIR MAX SNEAKERS (Soles at y = 0)
  // =========================================================================
  function buildAirMaxShoe() {
    const shoe = new THREE.Group();

    // 1. Black Waffle Rubber Outsole (bottom flush at local y = -0.105)
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.012, 0.276), amSoleMat);
    outsole.position.set(0, -0.099, 0.048);
    shoe.add(outsole);

    // Upturned runner toe bumper tread
    const toeBumper = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.018, 0.026), amSoleMat);
    toeBumper.position.set(0, -0.088, 0.178);
    toeBumper.rotation.x = -0.35;
    shoe.add(toeBumper);

    // 2. Sculpted White Air Max Wedge Midsole (carved heel window around z = -0.038)
    const frontMidsole = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.022, 0.172), amWhiteMat);
    frontMidsole.position.set(0, -0.082, 0.096);
    frontMidsole.castShadow = true;
    shoe.add(frontMidsole);

    const upperHeelMid = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.010, 0.096), amWhiteMat);
    upperHeelMid.position.set(0, -0.068, -0.038);
    shoe.add(upperHeelMid);

    const backHeelMid = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.032, 0.024), amWhiteMat);
    backHeelMid.position.set(0, -0.078, -0.074);
    shoe.add(backHeelMid);

    // 3. Dark Anthracite Cassette Housing + Translucent Visible Heel Air Max Bubble Window
    const airChamber = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.021, 0.056), amAirChamberMat);
    airChamber.position.set(0, -0.082, -0.036);
    shoe.add(airChamber);

    for (const pz of [-0.048, -0.024]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.019, 10), amAirPillarMat);
      pillar.position.set(0, -0.082, pz);
      shoe.add(pillar);
    }

    for (const s of [-1, 1]) {
      const cassette = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.028, 0.064), amCharcoalMudMat);
      cassette.position.set(s * 0.051, -0.081, -0.036);
      shoe.add(cassette);

      const glassWindow = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.018, 0.052), amAirGlassMat);
      glassWindow.position.set(s * 0.054, -0.082, -0.036);
      shoe.add(glassWindow);
    }

    // 4. Low-Top Dark Urban Mesh Upper, Charcoal Mudguard & Runner Collar
    const mudguard = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.024, 0.258), amCharcoalMudMat);
    mudguard.position.set(0, -0.054, 0.048);
    shoe.add(mudguard);

    const toeVamp = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.026, 0.115), amBlackMeshMat);
    toeVamp.position.set(0, -0.039, 0.115);
    toeVamp.rotation.x = 0.22;
    shoe.add(toeVamp);

    const midUpper = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.048, 0.125), amBlackMeshMat);
    midUpper.position.set(0, -0.030, 0.015);
    shoe.add(midUpper);

    const heelCup = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.056, 0.070), amCharcoalMudMat);
    heelCup.position.set(0, -0.028, -0.052);
    shoe.add(heelCup);

    // Low-top sculpted runner ankle collar (distinct from Jordan high-top!)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.054, 0.034, 16), amBlackMeshMat);
    collar.position.set(0, -0.002, -0.025);
    shoe.add(collar);

    const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.012), amCharcoalMudMat);
    heelTab.position.set(0, 0.002, -0.086);
    shoe.add(heelTab);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.052, 0.022), amBlackMeshMat);
    tongue.position.set(0, -0.004, 0.032);
    tongue.rotation.x = -0.34;
    shoe.add(tongue);

    for (let i = 0; i < 4; i++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.006, 0.009), amWhiteMat);
      lace.position.set(0, -0.028 + i * 0.012, 0.088 - i * 0.015);
      shoe.add(lace);
    }

    // 5. Crisp White/Silver Nike Swoosh on Lateral & Medial Sides
    const swooshShape = new THREE.Shape();
    swooshShape.moveTo(-0.042, 0.004);
    swooshShape.quadraticCurveTo(-0.018, -0.014, 0.044, 0.012);
    swooshShape.quadraticCurveTo(-0.008, -0.004, -0.032, 0.012);
    swooshShape.quadraticCurveTo(-0.044, 0.014, -0.042, 0.004);

    const swooshGeo = new THREE.ExtrudeGeometry(swooshShape, {
      depth: 0.006,
      bevelEnabled: false,
      curveSegments: 12,
    });
    swooshGeo.rotateY(Math.PI / 2);
    swooshGeo.translate(-0.003, 0, 0);

    for (const s of [-1, 1]) {
      const swoosh = new THREE.Mesh(swooshGeo, amWhiteMat);
      swoosh.position.set(s * 0.050, -0.034, 0.018);
      shoe.add(swoosh);
    }

    return shoe;
  }

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.05, 0);
    pelvis.add(hip);

    hip.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), darkCargoMat));

    const thigh = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.080, 0.068, 0.40, 9, 4), 0.0055), darkCargoMat);
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    hip.add(thigh);

    // Urban cargo side pocket on outer thigh
    const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.105), darkCargoMat);
    cargoPocket.position.set(side * 0.072, -0.22, 0.0);
    hip.add(cargoPocket);
    const cargoFlap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.034, 0.108), ribTrimMat);
    cargoFlap.position.set(side * 0.074, -0.158, 0.0);
    hip.add(cargoFlap);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), darkCargoMat));

    const shin = new THREE.Mesh(facetizeClothGeometry(new THREE.CylinderGeometry(0.065, 0.054, 0.37, 9, 4), 0.005), darkCargoMat);
    shin.position.y = -0.185;
    shin.castShadow = true;
    knee.add(shin);

    // Stacked tapered urban cuff cleanly meeting low-top Air Max collar
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.058, 0.032, 16), darkCargoMat);
    cuff.position.y = -0.348;
    knee.add(cuff);

    const foot = new THREE.Group();
    foot.position.set(0, -0.365, 0);
    knee.add(foot);
    foot.add(buildAirMaxShoe());

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    id: 'troy',
    group,
    pelvis,
    spine,
    chest,
    neck,
    head,
    jawGroup,
    eyelids,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    neckHeadphones,
    headHeadphones,
    pendantGroup,
    dreadFrontL: null,
    dreadFrontR: null,
    dreadBack: null,
  };
}

// =========================================================================
// RIG 3: CUSTOM CAMERA-CAPTURED STUDIO AVATAR (Male & Female Fashion Gear)
// =========================================================================
function buildCustomRig(config, sharedMats) {
  const { silverMat, hpMat, hpPadMat, watchDialTex } = sharedMats;
  const isFemale = config.gender === 'female';
  const preset = getOutfitColorPreset(config.colorPreset);

  const group = new THREE.Group();
  group.name = `Rig_Custom_${config.id}`;

  const skinColor = new THREE.Color(config.skinHex || '#b67b50');
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinColor,
    roughness: 0.50,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.62,
    sheenColor: skinColor.clone().lerp(new THREE.Color(0xffffff), 0.25),
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.hairHex || '#221a15'),
    roughness: 0.84,
    metalness: 0.04,
  });

  const primaryMat = new THREE.MeshStandardMaterial({
    map: createUrbanJacketTexture(),
    color: new THREE.Color(preset.primary),
    roughness: 0.74,
    metalness: 0.08,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    map: createDarkCargoTexture(),
    color: new THREE.Color(preset.secondary),
    roughness: 0.84,
    metalness: 0.04,
  });

  const teeMat = new THREE.MeshStandardMaterial({
    map: createCottonTexture(230, 230, 232),
    color: new THREE.Color(preset.tee),
    roughness: 0.88,
    metalness: 0.02,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(preset.accent),
    roughness: 0.42,
    metalness: 0.18,
  });

  const metalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(preset.metal === 'gold' ? 0xe6c15c : 0xf4f7fb),
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 0.85,
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x101217,
    roughness: 0.48,
    metalness: 0.14,
  });

  const soleWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ed,
    roughness: 0.46,
    metalness: 0.04,
  });

  const soleDarkMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.68,
    metalness: 0.05,
  });

  function applyColorPreset(presetId) {
    const p = getOutfitColorPreset(presetId);
    primaryMat.color.set(p.primary);
    secondaryMat.color.set(p.secondary);
    teeMat.color.set(p.tee);
    accentMat.color.set(p.accent);
    metalMat.color.set(p.metal === 'gold' ? 0xe6c15c : 0xf4f7fb);
    config.colorPreset = p.id;
  }

  // 1. PELVIS & WAIST
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  group.add(pelvis);

  const hipTopR = isFemale ? 0.140 : 0.154;
  const hipBotR = isFemale ? 0.166 : 0.160;
  const hipBlock = new THREE.Mesh(
    new THREE.CylinderGeometry(hipTopR, hipBotR, 0.16, 18),
    secondaryMat
  );
  hipBlock.scale.set(isFemale ? 1.08 : 1.06, 1, isFemale ? 0.82 : 0.78);
  hipBlock.castShadow = true;
  pelvis.add(hipBlock);

  const waistband = new THREE.Mesh(
    new THREE.CylinderGeometry(hipTopR + 0.004, hipTopR + 0.004, 0.040, 18),
    beltMat
  );
  waistband.scale.set(isFemale ? 1.07 : 1.05, 1, isFemale ? 0.83 : 0.79);
  waistband.position.y = 0.078;
  pelvis.add(waistband);

  const beltBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.040 : 0.048, 0.034, 0.016),
    metalMat
  );
  beltBuckle.position.set(0, 0.078, isFemale ? 0.122 : 0.128);
  pelvis.add(beltBuckle);

  // 2. SPINE & CHEST (Male Bomber / Female Cropped Structured Blazer)
  const spine = new THREE.Group();
  spine.position.set(0, 0.09, 0);
  pelvis.add(spine);

  const waistR = isFemale ? 0.128 : 0.152;
  const midTorsoR = isFemale ? 0.144 : 0.162;
  const lowerTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(midTorsoR, waistR, 0.22, 18),
    teeMat
  );
  lowerTorso.scale.set(isFemale ? 1.00 : 1.06, 1, isFemale ? 0.72 : 0.76);
  lowerTorso.position.y = 0.11;
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  if (!isFemale) {
    const jacketWaistHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.168, 0.166, 0.044, 20, 1, true, Math.PI * 0.18, Math.PI * 1.64),
      secondaryMat
    );
    jacketWaistHem.scale.set(1.08, 1, 0.79);
    jacketWaistHem.position.y = 0.025;
    spine.add(jacketWaistHem);
  }

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  const chestTopR = isFemale ? 0.158 : 0.186;
  const upperTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(chestTopR, midTorsoR, 0.25, 20),
    teeMat
  );
  upperTorso.scale.set(isFemale ? 1.02 : 1.11, 1, isFemale ? 0.71 : 0.73);
  upperTorso.position.y = 0.125;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  // Outer fashion jacket shell (open front channel showing tee)
  const jacketShell = new THREE.Mesh(
    new THREE.CylinderGeometry(chestTopR + 0.008, midTorsoR + 0.008, isFemale ? 0.23 : 0.26, 22, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    primaryMat
  );
  jacketShell.scale.set(isFemale ? 1.04 : 1.13, 1, isFemale ? 0.74 : 0.76);
  jacketShell.position.y = isFemale ? 0.135 : 0.120;
  jacketShell.castShadow = true;
  chest.add(jacketShell);

  // Jacket front lapels / zip trim
  for (const side of [-1, 1]) {
    const lapel = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.036 : 0.024, isFemale ? 0.22 : 0.25, 0.016),
      isFemale ? accentMat : primaryMat
    );
    lapel.position.set(side * (isFemale ? 0.052 : 0.056), 0.13, isFemale ? 0.106 : 0.124);
    lapel.rotation.z = side * (isFemale ? -0.14 : -0.06);
    lapel.rotation.y = side * 0.26;
    chest.add(lapel);
  }

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(chestTopR + 0.004, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    primaryMat
  );
  shoulderCap.scale.set(isFemale ? 1.04 : 1.13, 0.56, isFemale ? 0.72 : 0.74);
  shoulderCap.position.y = 0.232;
  chest.add(shoulderCap);

  const collarRib = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.013, 10, 24), teeMat);
  collarRib.rotation.x = Math.PI / 2 + 0.12;
  collarRib.position.set(0, 0.278, 0.014);
  chest.add(collarRib);

  // Fashion Jewelry: Layered Chain & Studio Pendant
  const chainGroup = new THREE.Group();
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.066, 0.282, 0.022),
    new THREE.Vector3(-0.060, 0.250, 0.088),
    new THREE.Vector3(-0.038, 0.195, 0.118),
    new THREE.Vector3(0.0, 0.165, 0.128),
    new THREE.Vector3(0.038, 0.195, 0.118),
    new THREE.Vector3(0.060, 0.250, 0.088),
    new THREE.Vector3(0.066, 0.282, 0.022),
    new THREE.Vector3(0.042, 0.295, -0.050),
    new THREE.Vector3(0.0, 0.300, -0.066),
    new THREE.Vector3(-0.042, 0.295, -0.050),
  ], true);
  chainGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 48, isFemale ? 0.0034 : 0.0052, 8, true), metalMat)
  );
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(0, 0.145, 0.132);
  const pendantMesh = new THREE.Mesh(
    isFemale ? new THREE.OctahedronGeometry(0.016, 0) : new THREE.BoxGeometry(0.036, 0.040, 0.008),
    metalMat
  );
  pendantGroup.add(pendantMesh);
  chainGroup.add(pendantGroup);
  chest.add(chainGroup);

  const neckHeadphones = buildHeadphones({ onHead: false, hpMat, hpPadMat, silverMat });
  neckHeadphones.position.set(0, 0.285, 0.015);
  chest.add(neckHeadphones);

  // 3. NECK & CAMERA-CAPTURED FACE-MIMIC HEAD
  const neck = new THREE.Group();
  neck.position.set(0, 0.275, 0.008);
  chest.add(neck);

  const neckCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.046 : 0.055, isFemale ? 0.052 : 0.061, 0.085, 16),
    skinMat
  );
  neckCyl.position.y = 0.038;
  neckCyl.castShadow = true;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.set(0, 0.155, 0.006);
  neck.add(head);

  const headScaleX = isFemale ? 0.90 : 0.95;
  const headScaleY = isFemale ? 1.13 : 1.16;
  const headScaleZ = isFemale ? 0.95 : 0.98;

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.106, 28, 22), skinMat);
  cranium.scale.set(headScaleX, headScaleY, headScaleZ);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted Jaw Group (animated during booth singing)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.028, 0.012);
  const jawMesh = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.072 : 0.078, 18, 14),
    skinMat
  );
  jawMesh.scale.set(isFemale ? 0.88 : 0.96, 0.88, 0.94);
  jawMesh.position.set(0, -0.034, 0.008);
  jawGroup.add(jawMesh);
  head.add(jawGroup);

  // 3D Sculpted Facial Features (matching sampled skin, eye, lip, brow, and facial hair traits)
  const zOff = isFemale ? -0.004 : 0.0;
  const lipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.lipHex || (isFemale ? '#9e474b' : '#854c40')),
    roughness: 0.44,
    metalness: 0.02,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.browHex || config.hairHex || '#221a15'),
    roughness: 0.84,
    metalness: 0.04,
  });

  // Sculpted Nose
  const noseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.017 : 0.021, 0.042, 0.024),
    skinMat
  );
  noseBridge.position.set(0, -0.004, 0.100 + zOff);
  noseBridge.rotation.x = -0.14;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.0155 : 0.0185, 14, 12),
    skinMat
  );
  noseTip.scale.set(isFemale ? 1.10 : 1.20, 0.86, 1.0);
  noseTip.position.set(0, -0.022, 0.110 + zOff);
  head.add(noseTip);

  // Eyes (sclera, sampled iris, pupil, catchlight, blinking upper eyelids) & Brows
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.eyeHex || '#3b2214'),
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0a0a, roughness: 0.1 });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelids = [];
  const browH =
    config.browThickness === 'thick'
      ? 0.0092
      : config.browThickness === 'thin'
        ? 0.0056
        : isFemale
          ? 0.0064
          : 0.0078;

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * (isFemale ? 0.033 : 0.035), 0.022, 0.087 + zOff);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 14, 12), scleraMat);
    sclera.scale.set(1.06, 0.90, 0.72);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0104, 12, 10), irisMat);
    iris.scale.set(1, 1, 0.55);
    iris.position.set(0, 0, 0.0086);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0054, 10, 8), pupilMat);
    pupil.scale.set(1, 1, 0.5);
    pupil.position.set(0, 0, 0.0115);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0023, 8, 6), eyeHighlightMat);
    catchlight.position.set(0.0034, 0.0034, 0.0132);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0173, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    lid.scale.set(1.08, 0.94, 0.78);
    lid.rotation.x = -0.75;
    eyeGroup.add(lid);
    eyelids.push(lid);

    head.add(eyeGroup);

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.030 : 0.032, browH, 0.011),
      browMat
    );
    brow.position.set(side * (isFemale ? 0.034 : 0.036), isFemale ? 0.046 : 0.047, 0.094 + zOff);
    brow.rotation.z = -side * (isFemale ? 0.11 : 0.07);
    head.add(brow);
  }

  // Mouth, Teeth & Lips
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.24 });
  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.011), teethMat);
  upperTeeth.position.set(0, -0.046, 0.090 + zOff);
  head.add(upperTeeth);

  const upperLip = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.019 : 0.020, isFemale ? 0.0052 : 0.0046, 8, 16, Math.PI),
    lipMat
  );
  upperLip.rotation.x = -0.25;
  upperLip.position.set(0, -0.044, 0.090 + zOff);
  head.add(upperLip);

  const lowerLip = new THREE.Mesh(
    new THREE.TorusGeometry(isFemale ? 0.019 : 0.020, isFemale ? 0.0058 : 0.0054, 8, 16, Math.PI),
    lipMat
  );
  lowerLip.rotation.z = Math.PI;
  lowerLip.rotation.x = 0.24;
  lowerLip.position.set(0, -0.026, 0.078 + zOff);
  jawGroup.add(lowerLip);

  // Optional Facial Hair (driven by sampled or selected facialHair)
  const fhType = config.facialHair || 'none';
  if (fhType === 'stubble') {
    const stubbleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.browHex || config.hairHex || '#221a15'),
      transparent: true,
      opacity: 0.28,
      roughness: 0.92,
    });
    const stubbleCap = new THREE.Mesh(
      new THREE.SphereGeometry(isFemale ? 0.0735 : 0.0795, 18, 14, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.60),
      stubbleMat
    );
    stubbleCap.scale.set(isFemale ? 0.89 : 0.97, 0.89, 0.95);
    stubbleCap.position.set(0, -0.034, 0.010);
    jawGroup.add(stubbleCap);
  }
  if (fhType === 'mustache' || fhType === 'goatee' || fhType === 'beard') {
    const stacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.034, -0.044, 0.088 + zOff),
      new THREE.Vector3(-0.018, -0.035, 0.099 + zOff),
      new THREE.Vector3(0.0, -0.034, 0.102 + zOff),
      new THREE.Vector3(0.018, -0.035, 0.099 + zOff),
      new THREE.Vector3(0.034, -0.044, 0.088 + zOff),
    ]);
    head.add(new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 18, 0.0048, 8, false), browMat));
  }
  if (fhType === 'goatee' || fhType === 'beard') {
    const soulPatch = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), browMat);
    soulPatch.scale.set(1.15, 0.85, 0.55);
    soulPatch.position.set(0, -0.036, 0.086 + zOff);
    jawGroup.add(soulPatch);

    const chinBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.55),
      browMat
    );
    chinBeard.scale.set(1.05, 0.72, 0.86);
    chinBeard.position.set(0, -0.048, 0.062 + zOff);
    jawGroup.add(chinBeard);
  }
  if (fhType === 'beard') {
    for (const side of [-1, 1]) {
      const jawCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.084, -0.006, 0.024 + zOff),
        new THREE.Vector3(side * 0.078, -0.048, 0.046 + zOff),
        new THREE.Vector3(side * 0.052, -0.084, 0.066 + zOff),
        new THREE.Vector3(side * 0.022, -0.100, 0.076 + zOff),
      ]);
      head.add(new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 14, 0.010, 8, false), browMat));
    }
  }

  // Ears (+ optional hoop earrings for female gear)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), skinMat);
    ear.scale.set(0.45, 1.1, 0.72);
    ear.position.set(side * (isFemale ? 0.094 : 0.100), 0.002, -0.004);
    head.add(ear);

    if (isFemale) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0024, 8, 18), metalMat);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(side * 0.098, -0.022, -0.002);
      head.add(hoop);
    }
  }

  // Hair (bald, buzz, fade, curly, long)
  const hairStyle = config.hairStyle || (isFemale ? 'long' : 'fade');
  const hairGroup = new THREE.Group();
  if (hairStyle === 'buzz') {
    const buzzMat = hairMat.clone();
    buzzMat.transparent = true;
    buzzMat.opacity = 0.82;
    const buzzCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.1085, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.50),
      buzzMat
    );
    buzzCap.scale.set(headScaleX + 0.008, headScaleY + 0.006, headScaleZ + 0.008);
    buzzCap.position.set(0, 0.004, -0.003);
    buzzCap.rotation.x = -0.20;
    hairGroup.add(buzzCap);
  } else if (hairStyle === 'long') {
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCrown.scale.set(headScaleX + 0.04, 1.15, 1.02);
    hairCrown.position.set(0, 0.014, -0.012);
    hairCrown.rotation.x = -0.22;
    hairGroup.add(hairCrown);

    const hairBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.122, 0.24, 18, 1, false, Math.PI * 0.58, Math.PI * 0.84),
      hairMat
    );
    hairBack.position.set(0, -0.065, -0.022);
    hairGroup.add(hairBack);

    for (const side of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.17, 6, 10), hairMat);
      sideLock.position.set(side * 0.088, -0.032, 0.016);
      sideLock.rotation.z = side * 0.10;
      sideLock.rotation.x = 0.08;
      hairGroup.add(sideLock);
    }
  } else if (hairStyle === 'curly') {
    const curlyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.hairHex || '#221a15'),
      bumpMap: createDreadBumpTexture(),
      bumpScale: 0.012,
      roughness: 0.90,
      metalness: 0.03,
    });
    const curlyCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      curlyMat
    );
    curlyCrown.scale.set(headScaleX + 0.08, 1.18, 1.05);
    curlyCrown.position.set(0, 0.020, -0.010);
    curlyCrown.rotation.x = -0.22;
    hairGroup.add(curlyCrown);

    const curlOffsets = [
      [0, 0.126, 0.01], [-0.048, 0.116, 0.02], [0.048, 0.116, 0.02],
      [-0.082, 0.086, -0.01], [0.082, 0.086, -0.01],
      [-0.066, 0.095, -0.06], [0.066, 0.095, -0.06], [0, 0.110, -0.07],
    ];
    for (const [cx, cy, cz] of curlOffsets) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), curlyMat);
      puff.position.set(cx, cy, cz);
      puff.castShadow = true;
      hairGroup.add(puff);
    }
  } else if (hairStyle !== 'bald') {
    // 'fade' (proper barbershop shape-up hairline + smooth side/back skin fade)
    const [fc, fctx] = makeCanvas(512, 256);
    const baseCol = new THREE.Color(config.hairHex || '#221a15');
    const br = Math.round(baseCol.r * 255);
    const bg = Math.round(baseCol.g * 255);
    const bb = Math.round(baseCol.b * 255);

    const img = fctx.createImageData(512, 256);
    const data = img.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        // Front face is centered at u=0.25 (x=128); temple corners at x=78..178
        const dxFront = Math.abs(x - 128);
        let alpha = 1.0;

        if (dxFront < 50) {
          // Crisp horizontal forehead shape-up hairline
          if (y > 108) alpha = 0;
          else if (y > 104) alpha = (108 - y) / 4;
        } else {
          // Sides & back: smooth vertical fade from solid crown into skin
          const backBoost = Math.max(0, Math.cos(((x - 384) / 128) * Math.PI * 0.5)) * 18;
          const fadeStart = 128 + backBoost * 0.4;
          const fadeEnd = 208 + backBoost;
          if (y >= fadeEnd) {
            alpha = 0;
          } else if (y > fadeStart) {
            const t = (y - fadeStart) / (fadeEnd - fadeStart);
            alpha = Math.pow(1 - t, 1.35);
          }
          // Crisp 90-degree temple corner transition
          if (dxFront < 54 && y > 108) {
            alpha *= (dxFront - 50) / 4;
          }
        }

        // Subtle fine hair texture grain
        const grain = (((x * 73 + y * 139) % 17) - 8) * 1.6;
        const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));
        data[idx] = clamp255(br + grain);
        data[idx + 1] = clamp255(bg + grain);
        data[idx + 2] = clamp255(bb + grain);
        data[idx + 3] = clamp255(alpha * 255);
      }
    }
    fctx.putImageData(img, 0, 0);

    const fadeTex = new THREE.CanvasTexture(fc);
    fadeTex.colorSpace = THREE.SRGBColorSpace;
    fadeTex.wrapS = THREE.RepeatWrapping;
    fadeTex.anisotropy = 8;

    const fadeMat = new THREE.MeshStandardMaterial({
      map: fadeTex,
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.86,
      metalness: 0.04,
      depthWrite: false,
    });
    const fadeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.1095, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.72),
      fadeMat
    );
    fadeMesh.scale.set(headScaleX + 0.014, headScaleY + 0.008, headScaleZ + 0.014);
    fadeMesh.position.set(0, 0.002, -0.002);
    hairGroup.add(fadeMesh);
  }
  head.add(hairGroup);

  // Optional Headwear (cap, backwards, beanie, bucket, fedora, bandana)
  const hatType = config.hat || 'none';
  if (hatType !== 'none') {
    const hatGroup = new THREE.Group();
    hatGroup.name = `CustomHeadwear_${hatType}`;

    if (hatType === 'cap' || hatType === 'backwards') {
      const isBack = hatType === 'backwards';
      hatGroup.position.set(0, 0.048, isBack ? -0.008 : 0.004);
      hatGroup.rotation.x = isBack ? -0.10 : 0.08;

      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.112, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        primaryMat
      );
      crown.scale.set(headScaleX + 0.06, 0.90, 1.07);
      crown.castShadow = true;
      hatGroup.add(crown);

      const squatchee = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), accentMat);
      squatchee.scale.set(1, 0.55, 1);
      squatchee.position.set(0, 0.102, 0);
      hatGroup.add(squatchee);

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.110, 0.0075, 8, 28),
        secondaryMat
      );
      band.rotation.x = Math.PI / 2;
      band.scale.set(headScaleX + 0.05, 1.07, 1);
      band.position.y = -0.002;
      hatGroup.add(band);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.116, 0.124, 0.008, 24, 1, false, isBack ? Math.PI * 0.68 : -Math.PI * 0.32, Math.PI * 0.64),
        primaryMat
      );
      brim.position.set(0, 0.004, isBack ? -0.042 : 0.042);
      brim.rotation.x = isBack ? 0.10 : -0.08;
      brim.castShadow = true;
      hatGroup.add(brim);

      const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.020, 0.006), accentMat);
      emblem.position.set(0, 0.046, isBack ? -0.116 : 0.116);
      hatGroup.add(emblem);
    } else if (hatType === 'beanie') {
      hatGroup.position.set(0, 0.044, -0.004);
      hatGroup.rotation.x = -0.12;

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.114, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
        primaryMat
      );
      dome.scale.set(headScaleX + 0.07, 1.12, 1.04);
      dome.castShadow = true;
      hatGroup.add(dome);

      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.112, 0.018, 10, 28),
        secondaryMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.scale.set(headScaleX + 0.07, 1.04, 1.15);
      cuff.position.y = 0.002;
      hatGroup.add(cuff);

      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 0.006), accentMat);
      tag.position.set(0.042, 0.002, 0.118);
      tag.rotation.y = 0.32;
      hatGroup.add(tag);
    } else if (hatType === 'bucket') {
      hatGroup.position.set(0, 0.064, -0.002);
      hatGroup.rotation.x = -0.06;

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.096, 0.114, 0.082, 24),
        primaryMat
      );
      crown.scale.set(headScaleX + 0.05, 1, 1.04);
      crown.position.y = 0.034;
      crown.castShadow = true;
      hatGroup.add(crown);

      const ribbon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.114, 0.115, 0.014, 24),
        accentMat
      );
      ribbon.scale.set(headScaleX + 0.05, 1, 1.04);
      ribbon.position.y = 0.002;
      hatGroup.add(ribbon);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.114, 0.168, 0.028, 28, 1, true),
        primaryMat
      );
      brim.scale.set(headScaleX + 0.05, 1, 1.06);
      brim.position.y = -0.018;
      brim.castShadow = true;
      hatGroup.add(brim);
    } else if (hatType === 'fedora') {
      hatGroup.position.set(0, 0.068, -0.002);
      hatGroup.rotation.x = -0.05;

      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.108, 0.092, 24),
        primaryMat
      );
      crown.scale.set(headScaleX + 0.04, 1, 1.08);
      crown.position.y = 0.040;
      crown.castShadow = true;
      hatGroup.add(crown);

      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.108, 0.109, 0.018, 24),
        accentMat
      );
      band.scale.set(headScaleX + 0.04, 1, 1.08);
      band.position.y = 0.004;
      hatGroup.add(band);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.172, 0.174, 0.008, 30),
        primaryMat
      );
      brim.scale.set(headScaleX + 0.06, 1, 1.12);
      brim.position.y = -0.006;
      brim.castShadow = true;
      hatGroup.add(brim);
    } else if (hatType === 'bandana') {
      hatGroup.position.set(0, 0.036, 0.002);
      hatGroup.rotation.x = -0.14;

      const wrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.109, 0.015, 10, 28),
        primaryMat
      );
      wrap.rotation.x = Math.PI / 2;
      wrap.scale.set(headScaleX + 0.04, 1.04, 1.15);
      hatGroup.add(wrap);

      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.112, 0.004, 8, 28),
        accentMat
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.scale.set(headScaleX + 0.04, 1.04, 1);
      hatGroup.add(stripe);

      // Rear knot tails
      for (const side of [-1, 1]) {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.056, 0.006), primaryMat);
        tail.position.set(side * 0.016, -0.024, -0.112);
        tail.rotation.z = side * 0.24;
        tail.rotation.x = 0.22;
        hatGroup.add(tail);
      }
    }

    head.add(hatGroup);
  }

  // Optional Eyewear (Aviators or Wayfarers)
  if (config.eyewear === 'aviator' || config.eyewear === 'wayfarer') {
    const glassesGroup = new THREE.Group();
    const frameMat = config.eyewear === 'aviator' ? metalMat : beltMat;
    const lensColor = config.eyewear === 'aviator' ? 0x1a1e26 : 0x14161a;
    const gLensMat = new THREE.MeshPhysicalMaterial({
      color: lensColor,
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(
        config.eyewear === 'aviator'
          ? new THREE.CircleGeometry(0.020, 18)
          : new THREE.PlaneGeometry(0.038, 0.026),
        gLensMat
      );
      lens.position.set(side * 0.034, 0.016, 0.111);
      lens.rotation.y = side * 0.12;
      glassesGroup.add(lens);

      const rim = new THREE.Mesh(
        config.eyewear === 'aviator'
          ? new THREE.TorusGeometry(0.0205, 0.0018, 8, 20)
          : new THREE.BoxGeometry(0.041, 0.029, 0.003),
        frameMat
      );
      rim.position.copy(lens.position);
      rim.rotation.copy(lens.rotation);
      if (config.eyewear === 'wayfarer') rim.position.z -= 0.0015;
      glassesGroup.add(rim);

      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0028, 0.003, 0.105), frameMat);
      temple.position.set(side * 0.056, 0.020, 0.058);
      temple.rotation.y = side * 0.22;
      glassesGroup.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.003, 0.003), frameMat);
    bridge.position.set(0, 0.022, 0.112);
    glassesGroup.add(bridge);
    head.add(glassesGroup);
  }

  const headHeadphones = buildHeadphones({
    onHead: true,
    bandRadius: 0.126,
    earX: isFemale ? 0.120 : 0.128,
    hpMat,
    hpPadMat,
    silverMat,
  });
  headHeadphones.position.set(0, 0.006, 0);
  headHeadphones.visible = false;
  head.add(headHeadphones);

  // 4. ARMS (Sleeve + Wristwatch + Sculpted Hands)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isFemale ? 0.175 : 0.205), 0.22, 0);
    chest.add(shoulder);

    const upperR = isFemale ? 0.044 : 0.054;
    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(upperR, upperR * 0.86, 0.26, 14),
      primaryMat
    );
    upperArm.position.y = -0.13;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const foreR = isFemale ? 0.036 : 0.045;
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(foreR, foreR * 0.78, 0.21, 14),
      primaryMat
    );
    forearm.position.y = -0.105;
    forearm.castShadow = true;
    elbow.add(forearm);

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(foreR * 0.80, foreR * 0.76, 0.026, 14),
      secondaryMat
    );
    cuff.position.y = -0.205;
    elbow.add(cuff);

    // Left-wrist luxury studio watch
    if (side === 1) {
      const watchStrap = new THREE.Mesh(
        new THREE.CylinderGeometry(foreR * 0.83, foreR * 0.83, 0.018, 14),
        metalMat
      );
      watchStrap.position.y = -0.228;
      elbow.add(watchStrap);

      const watchCase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.007, 14),
        metalMat
      );
      watchCase.rotation.z = Math.PI / 2;
      watchCase.position.set(0.031, -0.228, 0.004);
      elbow.add(watchCase);

      const watchFace = new THREE.Mesh(
        new THREE.CircleGeometry(0.012, 14),
        new THREE.MeshStandardMaterial({ map: watchDialTex, roughness: 0.2, metalness: 0.1 })
      );
      watchFace.rotation.y = Math.PI / 2;
      watchFace.position.set(0.035, -0.228, 0.004);
      elbow.add(watchFace);
    }

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(foreR * 0.68, foreR * 0.64, 0.032, 12),
      skinMat
    );
    wrist.position.y = -0.232;
    elbow.add(wrist);

    const hand = new THREE.Group();
    hand.position.set(0, -0.25, 0);
    elbow.add(hand);

    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.026 : 0.032, 0.072, isFemale ? 0.056 : 0.064),
      skinMat
    );
    palm.position.y = -0.036;
    palm.castShadow = true;
    hand.add(palm);

    const fingers = new THREE.Group();
    fingers.position.set(0, -0.066, 0);
    hand.add(fingers);
    const fW = isFemale ? 0.010 : 0.012;
    const fThick = isFemale ? 0.010 : 0.012;
    const fBaseLen = isFemale ? 0.042 : 0.046;
    for (let f = 0; f < 4; f++) {
      const fz = (isFemale ? -0.019 : -0.022) + f * (isFemale ? 0.0126 : 0.0146);
      const fLen = f === 1 ? fBaseLen : f === 3 ? fBaseLen * 0.78 : fBaseLen * 0.92;
      const fSeg1 = new THREE.Mesh(new THREE.BoxGeometry(fThick, fLen * 0.56, fW), skinMat);
      fSeg1.position.set(0, -fLen * 0.28, fz);
      fingers.add(fSeg1);
      const fTip = new THREE.Mesh(new THREE.BoxGeometry(fThick * 0.88, fLen * 0.52, fW * 0.88), skinMat);
      fTip.position.set(-side * 0.008, -fLen * 0.68, fz);
      fTip.rotation.z = -side * 0.72;
      fingers.add(fTip);
    }

    const thumb = new THREE.Group();
    thumb.position.set(-side * (isFemale ? 0.011 : 0.014), -0.018, isFemale ? 0.024 : 0.028);
    hand.add(thumb);
    const thumbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.036, 0.013), skinMat);
    thumbMesh.position.set(-side * 0.004, -0.015, 0.002);
    thumbMesh.rotation.z = side * 0.28;
    thumb.add(thumbMesh);

    return { shoulder, elbow, hand, fingers, thumb };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // 5. LEGS & DESIGNER STUDIO SNEAKERS
  function buildStudioSneaker() {
    const shoe = new THREE.Group();
    const soleH = isFemale ? 0.036 : 0.026;
    const midsole = new THREE.Mesh(
      new THREE.BoxGeometry(0.094, soleH, 0.242),
      soleWhiteMat
    );
    midsole.position.set(0, -0.060, 0.044);
    midsole.castShadow = true;
    shoe.add(midsole);

    const outsole = new THREE.Mesh(
      new THREE.BoxGeometry(0.096, 0.010, 0.246),
      soleDarkMat
    );
    outsole.position.set(0, -0.060 - soleH * 0.5, 0.044);
    shoe.add(outsole);

    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.072, 0.214),
      primaryMat
    );
    upper.position.set(0, -0.018, 0.034);
    upper.castShadow = true;
    shoe.add(upper);

    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      accentMat
    );
    toeCap.scale.set(0.98, 0.65, 1.38);
    toeCap.position.set(0, -0.036, 0.118);
    shoe.add(toeCap);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.050, 0.044, 14),
      accentMat
    );
    collar.position.set(0, 0.020, -0.008);
    shoe.add(collar);

    return shoe;
  }

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (isFemale ? 0.088 : 0.096), -0.04, 0);
    pelvis.add(hip);

    const thighR = isFemale ? 0.076 : 0.084;
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(thighR, thighR * 0.78, 0.42, 16),
      secondaryMat
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const calfTopR = isFemale ? 0.058 : 0.068;
    const calfBotR = isFemale ? 0.048 : 0.054;
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(calfTopR, calfBotR, 0.36, 16),
      secondaryMat
    );
    calf.position.y = -0.18;
    calf.castShadow = true;
    knee.add(calf);

    const foot = new THREE.Group();
    foot.position.set(0, -0.365, 0);
    knee.add(foot);
    foot.add(buildStudioSneaker());

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  return {
    id: config.id,
    group,
    pelvis,
    spine,
    chest,
    neck,
    head,
    jawGroup,
    eyelids,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    neckHeadphones,
    headHeadphones,
    pendantGroup,
    dreadFrontL: null,
    dreadFrontR: null,
    dreadBack: null,
    applyColorPreset,
    config,
  };
}

// Register default studio characters (auto-upgrades to /models/<id>.glb when present)
registerCharacter({
  id: 'troy',
  label: 'HV',
  shortLabel: 'HV',
  aliases: ['hv'],
  style: CHARACTER_SPECS.style,
  glbUrl: '/models/hv.glb?v=3',
  build: buildTroyRig,
});

registerCharacter({
  id: 'ac',
  label: 'AC',
  shortLabel: 'AC',
  aliases: [],
  style: CHARACTER_SPECS.style,
  glbUrl: '/models/ac.glb',
  build: buildACRig,
});

async function loadGlbCharacterRig(descriptor, sharedMats) {
  const loader = new GLTFLoader();
  loader.setDRACOLoader(getSharedDracoLoader(descriptor.dracoDecoderPath || '/draco/'));

  const gltf = await loader.loadAsync(descriptor.glbUrl);
  const group = gltf.scene;
  group.name = `Rig_${descriptor.id}`;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      // Prevent SkinnedMesh rest-pose bounding spheres from frustum-culling seated accessories (e.g. HV_DarkLenses!)
      obj.frustumCulled = false;
      if (obj.name && obj.name.includes('DarkLenses') && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m.transparent = false;
          m.opacity = 1.0;
          m.depthWrite = true;
          m.side = THREE.DoubleSide;
          if (m.color) m.color.setHex(0x040406);
          if ('metalness' in m) m.metalness = 0.28;
          if ('roughness' in m) m.roughness = 0.12;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.80;
          m.needsUpdate = true;
        }
      }
    }
  });

  // Normalize scale to ~1.74m studio standing height & ground feet at y = 0
  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  if (size.y > 0.01) {
    const scale = 1.74 / size.y;
    group.scale.multiplyScalar(scale);
    box.setFromObject(group);
    group.position.y -= box.min.y;
  }

  const findJointAny = (...candidates) => {
    for (const name of candidates) {
      if (!name) continue;
      const hit = group.getObjectByName(name);
      if (hit) return hit;
    }
    return null;
  };
  const map = descriptor.rigMap || {};
  const pelvis = findJointAny(map.pelvis, 'Pelvis', 'Hips', 'mixamorigHips', 'hips') || group;
  const spine = findJointAny(map.spine, 'Spine', 'mixamorigSpine', 'spine') || pelvis;
  const chest = findJointAny(map.chest, 'Chest', 'Spine2', 'UpperChest', 'mixamorigSpine2', 'chest') || spine;
  const neck = findJointAny(map.neck, 'Neck', 'mixamorigNeck', 'neck') || chest;
  const head = findJointAny(map.head, 'Head', 'mixamorigHead', 'head') || neck;

  const isAC = descriptor.id === 'ac';
  const neckHeadphones =
    findJointAny(map.neckHeadphones) ||
    buildHeadphones({
      onHead: false,
      openFront: true,
      bandRadius: 0.104,
      hpMat: sharedMats.hpMat,
      hpPadMat: sharedMats.hpPadMat,
      silverMat: sharedMats.silverMat,
    });
  const headHeadphones =
    findJointAny(map.headHeadphones) ||
    buildHeadphones({
      onHead: true,
      bandRadius: isAC ? 0.130 : 0.122,
      earX: isAC ? 0.114 : 0.106,
      hpMat: sharedMats.hpMat,
      hpPadMat: sharedMats.hpPadMat,
      silverMat: sharedMats.silverMat,
    });

  if (!neckHeadphones.parent) {
    // Rest cleanly on top of collar/shoulders: band behind neck (-Z), earcups in front (+Z) with open gap!
    neckHeadphones.position.set(0, 0.038, 0.012);
    neck.add(neckHeadphones);
  }
  if (!headHeadphones.parent) {
    // Sit cups squarely over ears with band hugging top of hair/cap (no floating gap)
    headHeadphones.position.set(0, isAC ? 0.086 : 0.076, 0.004);
    head.add(headHeadphones);
  }

  // Collect glTF morph targets: MouthOpen (perform) and GripLeftHand (DRIVE steering wheel fist grip)
  const mouthMorphMeshes = [];
  const gripMorphMeshes = [];
  group.traverse((obj) => {
    if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
      const idx = obj.morphTargetDictionary.MouthOpen;
      if (idx !== undefined) {
        mouthMorphMeshes.push({ mesh: obj, idx });
      }
      const gripIdx = obj.morphTargetDictionary.GripLeftHand;
      if (gripIdx !== undefined) {
        gripMorphMeshes.push({ mesh: obj, idx: gripIdx });
      }
    }
  });

  group.updateMatrixWorld(true);
  const rigBones = [
    pelvis, spine, chest, neck, head,
    findJointAny(map.jawGroup, 'Jaw', 'jaw') || head,
    findJointAny(map.leftShoulder, 'LeftShoulder', 'LeftArm', 'mixamorigLeftArm', 'upper_arm.L') || chest,
    findJointAny(map.leftElbow, 'LeftElbow', 'LeftForeArm', 'mixamorigLeftForeArm', 'forearm.L') || chest,
    findJointAny(map.leftHand, 'LeftHand', 'mixamorigLeftHand', 'hand.L') || chest,
    findJointAny(map.rightShoulder, 'RightShoulder', 'RightArm', 'mixamorigRightArm', 'upper_arm.R') || chest,
    findJointAny(map.rightElbow, 'RightElbow', 'RightForeArm', 'mixamorigRightForeArm', 'forearm.R') || chest,
    findJointAny(map.rightHand, 'RightHand', 'mixamorigRightHand', 'hand.R') || chest,
    findJointAny(map.leftHip, 'LeftHip', 'LeftUpLeg', 'mixamorigLeftUpLeg', 'thigh.L') || pelvis,
    findJointAny(map.leftKnee, 'LeftKnee', 'LeftLeg', 'mixamorigLeftLeg', 'shin.L') || pelvis,
    findJointAny(map.leftFoot, 'LeftFoot', 'mixamorigLeftFoot', 'foot.L') || pelvis,
    findJointAny(map.rightHip, 'RightHip', 'RightUpLeg', 'mixamorigRightUpLeg', 'thigh.R') || pelvis,
    findJointAny(map.rightKnee, 'RightKnee', 'RightLeg', 'mixamorigRightLeg', 'shin.R') || pelvis,
    findJointAny(map.rightFoot, 'RightFoot', 'mixamorigRightFoot', 'foot.R') || pelvis,
  ];
  for (const bone of rigBones) {
    if (!bone || bone.userData.restQuat) continue;
    const wq = new THREE.Quaternion();
    bone.getWorldQuaternion(wq);
    bone.userData.restPos = bone.position.clone();
    bone.userData.restQuat = bone.quaternion.clone();
    bone.userData.restWorldQuat = wq;
    bone.userData.invRestWorldQuat = wq.clone().invert();
  }

  // Slightly slim forearms and scale down hands for more natural anatomical proportions
  const lElbow = findJointAny(map.leftElbow, 'LeftElbow', 'LeftForeArm', 'mixamorigLeftForeArm', 'forearm.L');
  const rElbow = findJointAny(map.rightElbow, 'RightElbow', 'RightForeArm', 'mixamorigRightForeArm', 'forearm.R');
  const lHand = findJointAny(map.leftHand, 'LeftHand', 'mixamorigLeftHand', 'hand.L');
  const rHand = findJointAny(map.rightHand, 'RightHand', 'mixamorigRightHand', 'hand.R');
  for (const eb of [lElbow, rElbow]) {
    if (eb) eb.scale.multiply(new THREE.Vector3(0.90, 0.96, 0.90));
  }
  for (const hb of [lHand, rHand]) {
    if (hb) hb.scale.multiply(new THREE.Vector3(0.84, 0.86, 0.84));
  }

  // Store exact PCA-measured rest hand axes (character space in Three.js Y-up: +X left, +Y up, +Z front)
  // so 2-bone steering-wheel IK aligns hv.glb, ac.glb, and procedural rigs identically onto the 12-o'clock rim!
  if (lHand) {
    const restLongChar = isAC
      ? new THREE.Vector3(0.124, -0.992, 0.029).normalize()
      : new THREE.Vector3(0.184, -0.920, 0.345).normalize();
    const restPalmChar = isAC
      ? new THREE.Vector3(-0.844, -0.121, -0.523).normalize()
      : new THREE.Vector3(-0.913, -0.290, -0.287).normalize();
    lHand.userData.restLongChar = restLongChar;
    lHand.userData.restPalmChar = restPalmChar;
  }

  return validateRigContract(
    {
      id: descriptor.id,
      group,
      isGlb: true,
      pelvis,
      spine,
      chest,
      neck,
      head,
      jawGroup: findJointAny(map.jawGroup, 'Jaw', 'jaw') || head,
      eyelids: map.eyelids ? map.eyelids.map((n) => findJointAny(n)).filter(Boolean) : [],
      leftArm: {
        shoulder: findJointAny(map.leftShoulder, 'LeftShoulder', 'LeftArm', 'mixamorigLeftArm', 'upper_arm.L') || chest,
        elbow: findJointAny(map.leftElbow, 'LeftElbow', 'LeftForeArm', 'mixamorigLeftForeArm', 'forearm.L') || chest,
        hand: findJointAny(map.leftHand, 'LeftHand', 'mixamorigLeftHand', 'hand.L') || chest,
      },
      rightArm: {
        shoulder: findJointAny(map.rightShoulder, 'RightShoulder', 'RightArm', 'mixamorigRightArm', 'upper_arm.R') || chest,
        elbow: findJointAny(map.rightElbow, 'RightElbow', 'RightForeArm', 'mixamorigRightForeArm', 'forearm.R') || chest,
        hand: findJointAny(map.rightHand, 'RightHand', 'mixamorigRightHand', 'hand.R') || chest,
      },
      leftLeg: {
        hip: findJointAny(map.leftHip, 'LeftHip', 'LeftUpLeg', 'mixamorigLeftUpLeg', 'thigh.L') || pelvis,
        knee: findJointAny(map.leftKnee, 'LeftKnee', 'LeftLeg', 'mixamorigLeftLeg', 'shin.L') || pelvis,
        foot: findJointAny(map.leftFoot, 'LeftFoot', 'mixamorigLeftFoot', 'foot.L') || pelvis,
      },
      rightLeg: {
        hip: findJointAny(map.rightHip, 'RightHip', 'RightUpLeg', 'mixamorigRightUpLeg', 'thigh.R') || pelvis,
        knee: findJointAny(map.rightKnee, 'RightKnee', 'RightLeg', 'mixamorigRightLeg', 'shin.R') || pelvis,
        foot: findJointAny(map.rightFoot, 'RightFoot', 'mixamorigRightFoot', 'foot.R') || pelvis,
      },
      neckHeadphones,
      headHeadphones,
      mouthMorphMeshes,
      gripMorphMeshes,
      pendantGroup: findJointAny(map.pendantGroup) || null,
      dreadFrontL: null,
      dreadFrontR: null,
      dreadBack: null,
    },
    descriptor.id
  );
}

export function createStudioCharacter({ initialCharacter, lazy = true, disposeOnSwitch = false } = {}) {
  const root = new THREE.Group();
  root.name = 'StudioAvatarCharacter';

  const sharedMats = {
    silverMat: new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fb,
      metalness: 0.98,
      roughness: 0.07,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
    }),
    hpMat: new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.42, metalness: 0.35 }),
    hpPadMat: new THREE.MeshStandardMaterial({ color: 0x1c1f26, roughness: 0.72, metalness: 0.06 }),
    watchDialTex: createWatchDialTexture(),
  };
  sharedMats.silverMat.userData.shared = true;
  sharedMats.hpMat.userData.shared = true;
  sharedMats.hpPadMat.userData.shared = true;
  sharedMats.watchDialTex.userData.shared = true;

  const rigs = new Map();
  const customProfiles = [];

  for (const cfg of loadCustomAvatars()) {
    registerCharacter({
      id: cfg.id,
      label: cfg.shortLabel || cfg.label || 'ME',
      shortLabel: cfg.shortLabel || cfg.label || 'ME',
      style: CHARACTER_SPECS.style,
      build: (mats) => buildCustomRig(cfg, mats),
    });
    customProfiles.push({
      id: cfg.id,
      label: cfg.shortLabel || cfg.label || 'ME',
      shortLabel: cfg.shortLabel || cfg.label || 'ME',
      isCustom: true,
      gender: cfg.gender,
      colorPreset: cfg.colorPreset,
    });
  }

  let savedChar = '';
  try {
    savedChar = localStorage.getItem(CHAR_STORAGE_KEY) || '';
  } catch (_) {}

  const requestedId = resolveCharacterId(initialCharacter || savedChar || 'troy');
  let activeCharId = characterRegistry.has(requestedId) ? requestedId : 'troy';

  function getOrBuildSyncRig(id) {
    if (rigs.has(id)) return rigs.get(id);
    const descriptor = characterRegistry.get(id);
    if (!descriptor || typeof descriptor.build !== 'function') return null;
    const rig = validateRigContract(descriptor.build(sharedMats), id);
    rig.group.visible = false;
    rigs.set(id, rig);
    return rig;
  }

  if (!lazy) {
    for (const profile of CHARACTER_PROFILES) {
      if (typeof profile.build === 'function') getOrBuildSyncRig(profile.id);
    }
  }

  let activeRig = getOrBuildSyncRig(activeCharId);
  activeRig.group.visible = true;
  root.add(activeRig.group);

  // =========================================================================
  // STATE MACHINE, POSE BLENDING, WAYPOINTS & WALKING CONTROLLER
  // =========================================================================
  root.position.set(ANCHORS.spawn.x, getFloorY(ANCHORS.spawn.x, ANCHORS.spawn.z), ANCHORS.spawn.z);
  root.rotation.y = ANCHORS.spawn.rotY;

  const charState = {
    mode: 'walk', // 'walk' | 'lounge' | 'perform' | 'console'
    targetMode: 'walk',
    waypoints: [],
    finalRotY: ANCHORS.spawn.rotY,
    isMoving: false,
    walkCycle: 0,
    walkSpeed: 1.65,
    blinkTimer: 2.8,
    blinkProgress: 0,
    musicBlend: 0,
    musicPhase: 0,
    grooveBeats: 0,
    poseBlend: {
      lounge: 0,
      perform: 0,
      console: 0,
      ar: 0,
      hvDesk: 0,
      hvCouch: 0,
    },
    rideActive: false,
    rideSteer: 0,
    rideGripInfo: null,
    rideHeadVisible: true,
    rideSaved: null,
    skateActive: false,
    skatePose: null,
    skateSaved: null,
  };

  function getCharacterSkatePalette(rig) {
    // Derive roller skate color base from the active avatar's outfit/preset so
    // every user wears dedicated high-top quad skates matched to their fit!
    if (rig?.config?.colorPreset) {
      const preset = getOutfitColorPreset(rig.config.colorPreset);
      if (preset) {
        return {
          boot: preset.primary || '#1c1f28',
          collar: preset.accent || '#e2e8f0',
          sole: '#e6e8ec',
          laces: preset.accent || '#f4f6f9',
          stripe: preset.accent || '#cbd5e1',
          heel: '#181a22',
        };
      }
    }
    const id = String(rig?.id || activeCharId || 'troy').toLowerCase();
    if (id === 'ac') {
      // AC's urban navy/charcoal jacket fit -> slate-navy suede skate + iced silver trim
      return {
        boot: '#1d2432',
        collar: '#d8e0eb',
        sole: '#e8ecf2',
        laces: '#f1f5f9',
        stripe: '#b8c6d8',
        heel: '#141924',
      };
    }
    // HV (Troy) black leather jacket & cargo fit -> rich matte obsidian leather boot + crisp off-white sole, laces & silver trim
    return {
      boot: '#181920',
      collar: '#e8eaee',
      sole: '#eaecef',
      laces: '#f4f6f8',
      stripe: '#c8cdd6',
      heel: '#121318',
    };
  }

  function createAttachableQuadSkate(accentHex = '#26e6ff', palette = null) {
    const pal = palette || {
      boot: '#181920',
      collar: '#e8eaee',
      sole: '#eaecef',
      laces: '#f4f6f8',
      stripe: '#c8cdd6',
      heel: '#121318',
    };
    const bootMat = new THREE.MeshStandardMaterial({ color: pal.boot, roughness: 0.42, metalness: 0.14 });
    const collarMat = new THREE.MeshStandardMaterial({ color: pal.collar, roughness: 0.56, metalness: 0.08 });
    const soleMat = new THREE.MeshStandardMaterial({ color: pal.sole, roughness: 0.78, metalness: 0.04 });
    const rimMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.95,
      metalness: 0.25,
      roughness: 0.22,
    });
    // Same sculpted quad skate the crew wear (skateModel.js). Its origin is the ankle;
    // this attachable is anchored at the chassis-plate top, so shift it up to match.
    const built = buildQuadSkateMesh(bootMat, collarMat, rimMat, soleMat);
    const skate = new THREE.Group();
    skate.name = 'attachable_quad_skate';
    built.group.position.y = 0.1105;
    skate.add(built.group);
    return { group: skate, wheels: built.wheels, rimMat };
  }


  function buildGlbShoeFreeIndex(mesh, cutHeight = 0.132) {
    const geo = mesh?.geometry;
    const pos = geo?.attributes?.position;
    if (!geo || !pos) return null;

    // Only filter full-body character meshes (height > 1.2m); skip cap brim, lenses, watch, etc.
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
      // Drop any triangle belonging to the sneakers (all 3 vertices below ankle cuff cutoff)
      if (pos.getY(a) < cutoff && pos.getY(b) < cutoff && pos.getY(c) < cutoff) {
        continue;
      }
      kept.push(a, b, c);
    }
    if (kept.length === 0 || kept.length === count) return null;
    const arr = pos.count > 65535 ? new Uint32Array(kept) : new Uint16Array(kept);
    return new THREE.BufferAttribute(arr, 1);
  }

  function ensureSkatesAttached(rig) {
    if (!rig || rig._skatesAttached) return rig?._skateData || null;
    const palette = getCharacterSkatePalette(rig);
    const leftData = createAttachableQuadSkate('#26e6ff', palette);
    const rightData = createAttachableQuadSkate('#26e6ff', palette);

    // Track procedural shoe children AND GLB sneaker-trimmed index buffers so ALL users
    // cleanly swap shoes -> sleek roller skates with zero sneaker protrusion!
    const hiddenShoeGroups = [];
    const glbIndexSwaps = [];

    if (rig.isGlb) {
      rig.group.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        const skateIndex = buildGlbShoeFreeIndex(obj, 0.132);
        if (skateIndex) {
          glbIndexSwaps.push({
            mesh: obj,
            origIndex: obj.geometry.index,
            skateIndex,
          });
        }
      });

      // Mount each sleek crew-matched skate dead-center under the GLB trouser ankle cuff!
      const mountGlbFoot = (footBone, skateGroup, sideX = 0) => {
        if (!footBone) return;
        const wq = footBone.userData.restWorldQuat
          ? footBone.userData.restWorldQuat.clone()
          : new THREE.Quaternion();
        const invWq = footBone.userData.invRestWorldQuat
          ? footBone.userData.invRestWorldQuat.clone()
          : wq.clone().invert();
        const worldPos = new THREE.Vector3();
        const worldScale = new THREE.Vector3(1, 1, 1);
        rig.group.updateMatrixWorld(true);
        footBone.getWorldPosition(worldPos);
        footBone.getWorldScale(worldScale);
        const rigOrigin = new THREE.Vector3();
        rig.group.getWorldPosition(rigOrigin);
        const footHeightAboveFloor = Math.max(0.04, Math.min(0.16, worldPos.y - rigOrigin.y));

        const holder = new THREE.Group();
        holder.name = 'glb_skate_holder';
        holder.quaternion.copy(invWq);
        holder.scale.set(
          1 / Math.max(0.001, worldScale.x),
          1 / Math.max(0.001, worldScale.y),
          1 / Math.max(0.001, worldScale.z)
        );
        // Exact Blender-measured ankle cuff offset (hv.glb dx=0.043 dz=-0.035, ac.glb dx=0.050 dz=-0.027)
        const dx = rig.id === 'ac' ? 0.050 : 0.044;
        const dz = rig.id === 'ac' ? -0.012 : -0.016;
        skateGroup.position.set(sideX * dx, -footHeightAboveFloor + 0.002, dz);
        skateGroup.scale.set(1.06, 1.04, 1.04);
        holder.add(skateGroup);
        footBone.add(holder);
        skateGroup.userData._holder = holder;
      };
      mountGlbFoot(rig.leftLeg?.foot, leftData.group, 1);
      mountGlbFoot(rig.rightLeg?.foot, rightData.group, -1);
    } else {
      // Procedural rigs: hide original Jordan/AirMax sneaker mesh so ONLY the sleek roller skate renders!
      for (const foot of [rig.leftLeg?.foot, rig.rightLeg?.foot]) {
        if (!foot) continue;
        for (const child of foot.children) {
          hiddenShoeGroups.push(child);
        }
      }
      leftData.group.position.set(0, -0.103, 0);
      rightData.group.position.set(0, -0.103, 0);
      rig.leftLeg?.foot?.add(leftData.group);
      rig.rightLeg?.foot?.add(rightData.group);
    }

    rig._skatesAttached = true;
    rig._skateData = {
      left: leftData,
      right: rightData,
      wheels: [...leftData.wheels, ...rightData.wheels],
      rimMats: [leftData.rimMat, rightData.rimMat],
      hiddenShoeGroups,
      glbIndexSwaps,
    };
    return rig._skateData;
  }

  function syncSkatesVisibility() {
    const data = charState.skateActive ? ensureSkatesAttached(activeRig) : activeRig?._skateData;
    if (!data) return;
    const vis = Boolean(charState.skateActive);
    data.left.group.visible = vis;
    data.right.group.visible = vis;
    if (data.left.group.userData._holder) data.left.group.userData._holder.visible = vis;
    if (data.right.group.userData._holder) data.right.group.userData._holder.visible = vis;
    if (data.hiddenShoeGroups?.length) {
      for (const sg of data.hiddenShoeGroups) sg.visible = !vis;
    }
    if (data.glbIndexSwaps?.length) {
      for (const sw of data.glbIndexSwaps) {
        sw.mesh.geometry.setIndex(vis ? sw.skateIndex : sw.origIndex);
      }
    }
  }

  function applyHeadVisibility() {
    const h = activeRig?.head;
    if (h) {
      if (!h.userData._rideOrigScale) {
        h.userData._rideOrigScale = h.scale.clone();
      }
      if ((charState.rideActive || charState.skateActive) && !charState.rideHeadVisible) {
        h.scale.setScalar(0.0001);
      } else {
        h.scale.copy(h.userData._rideOrigScale);
      }
    }
  }

  let lastAnimTime = 0;
  let lastTelemetry = null;

  function updateHeadphonesVisibility() {
    if (charState.rideActive) {
      activeRig.headHeadphones.visible = false;
      activeRig.neckHeadphones.visible = false;
      return;
    }
    if (charState.skateActive) {
      activeRig.headHeadphones.visible = false;
      activeRig.neckHeadphones.visible = false;
      return;
    }
    const wearing = charState.mode === 'perform' || charState.poseBlend.perform > 0.55;
    activeRig.headHeadphones.visible = wearing;
    activeRig.neckHeadphones.visible = !wearing;
  }

  function activateBuiltRig(nextId, nextRig) {
    const prevId = activeCharId;
    const prevRig = activeRig;
    root.remove(prevRig.group);
    prevRig.group.visible = false;
    if (disposeOnSwitch && prevId !== nextId) {
      disposeRig(prevRig);
      rigs.delete(prevId);
    }

    activeCharId = nextId;
    activeRig = nextRig;
    activeRig.group.visible = true;
    root.add(activeRig.group);

    try {
      localStorage.setItem(CHAR_STORAGE_KEY, activeCharId);
    } catch (_) {}

    updateHeadphonesVisibility();
    syncSkatesVisibility();
    applyHeadVisibility();
    applyPoses(lastAnimTime, lastTelemetry);
    return activeCharId;
  }

  function registerCustomAvatar(config) {
    if (!config || !config.id) return null;
    const id = config.id.trim().toLowerCase();
    registerCharacter({
      id,
      label: config.shortLabel || config.label || 'ME',
      shortLabel: config.shortLabel || config.label || 'ME',
      style: CHARACTER_SPECS.style,
      build: (mats) => buildCustomRig(config, mats),
    });
    const rig = validateRigContract(buildCustomRig(config, sharedMats), id);
    rig.group.visible = false;
    rigs.set(id, rig);
    const idx = customProfiles.findIndex((p) => p.id === id);
    const prof = {
      id,
      label: config.shortLabel || config.label || 'ME',
      shortLabel: config.shortLabel || config.label || 'ME',
      isCustom: true,
      gender: config.gender,
      colorPreset: config.colorPreset,
    };
    if (idx >= 0) customProfiles[idx] = prof;
    else customProfiles.push(prof);
    return prof;
  }

  function removeCustomAvatar(id) {
    const resolvedId = resolveCharacterId(id);
    if (resolvedId === 'troy' || resolvedId === 'ac' || !characterRegistry.has(resolvedId)) return false;
    if (activeCharId === resolvedId) {
      setCharacter('troy');
    }
    const existing = rigs.get(resolvedId);
    if (existing) {
      disposeRig(existing);
      rigs.delete(resolvedId);
    }
    characterRegistry.delete(resolvedId);
    const regIdx = CHARACTER_PROFILES.findIndex((p) => p.id === resolvedId);
    if (regIdx >= 0) CHARACTER_PROFILES.splice(regIdx, 1);
    const idx = customProfiles.findIndex((p) => p.id === resolvedId);
    if (idx >= 0) customProfiles.splice(idx, 1);
    return true;
  }

  function updateAvatarColor(id, presetId) {
    const rig = rigs.get(resolveCharacterId(id));
    if (!rig || !rig.applyColorPreset) return false;
    rig.applyColorPreset(presetId);
    const prof = customProfiles.find((p) => p.id === resolveCharacterId(id));
    if (prof) prof.colorPreset = presetId;
    return true;
  }

  function getAvatarProfiles() {
    return [...CHARACTER_PROFILES];
  }

  function getCustomAvatarConfig(id) {
    return rigs.get(resolveCharacterId(id))?.config || null;
  }

  const missingGlbIds = new Set();
  const pendingGlbLoads = new Map();

  async function probeAndUpgradeGlb(id) {
    const descriptor = characterRegistry.get(id);
    if (!descriptor?.glbUrl || missingGlbIds.has(id) || rigs.get(id)?.isGlb) return;
    if (pendingGlbLoads.has(id)) return pendingGlbLoads.get(id);

    const task = (async () => {
      try {
        const res = await fetch(descriptor.glbUrl, { method: 'HEAD' });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || ct.includes('text/html')) {
          missingGlbIds.add(id);
          return;
        }
        const glbRig = await loadGlbCharacterRig(descriptor, sharedMats);
        const prevRig = rigs.get(id);
        rigs.set(id, glbRig);
        if (activeCharId === id) {
          activateBuiltRig(id, glbRig);
        }
        if (prevRig && prevRig !== glbRig) {
          disposeRig(prevRig);
        }
      } catch (err) {
        console.warn(`[character.js] GLB load skipped for "${id}", using procedural fallback:`, err);
        missingGlbIds.add(id);
      } finally {
        pendingGlbLoads.delete(id);
      }
    })();

    pendingGlbLoads.set(id, task);
    return task;
  }

  function setCharacter(nextId) {
    const resolvedId = resolveCharacterId(nextId);
    const descriptor = characterRegistry.get(resolvedId);
    if (!descriptor) return activeCharId;
    if (resolvedId === activeCharId) return activeCharId;

    const syncRig = getOrBuildSyncRig(resolvedId);
    if (syncRig) {
      const out = activateBuiltRig(resolvedId, syncRig);
      if (descriptor.glbUrl && !syncRig.isGlb) {
        probeAndUpgradeGlb(resolvedId);
      }
      return out;
    }

    if (descriptor.glbUrl) {
      probeAndUpgradeGlb(resolvedId);
    }
    return activeCharId;
  }

  // Opportunistically upgrade initial character if /models/<id>.glb exists
  const initialGlbReady = Promise.resolve(probeAndUpgradeGlb(activeCharId));

  function setMode(nextMode, { instant = false } = {}) {
    if (!['walk', 'lounge', 'perform', 'console', 'ar', 'hvLab', 'hvDesk', 'hvCouch'].includes(nextMode)) return;
    const prevMode = charState.mode;
    charState.targetMode = nextMode;

    if (nextMode === 'walk') {
      charState.mode = 'walk';
      const inLoungeNow = prevMode === 'lounge' || charState.poseBlend.lounge > 0.35;
      const inConsoleNow = prevMode === 'console' || charState.poseBlend.console > 0.35;
      const inArNow = prevMode === 'ar' || charState.poseBlend.ar > 0.35;
      const inHvDeskNow = prevMode === 'hvDesk' || charState.poseBlend.hvDesk > 0.35;
      const inHvCouchNow = prevMode === 'hvCouch' || charState.poseBlend.hvCouch > 0.35;
      const inBoothNow =
        prevMode === 'perform' ||
        charState.poseBlend.perform > 0.35 ||
        isInsideBooth(root.position.x, root.position.z);

      if (inLoungeNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          APPROACH.lounge.x,
          APPROACH.lounge.z,
          { targetMode: 'walk', currentMode: 'lounge' }
        );
        charState.finalRotY = -Math.PI * 0.75;
        charState.isMoving = charState.waypoints.length > 0;
      } else if (inConsoleNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          APPROACH.console.x,
          APPROACH.console.z,
          { targetMode: 'walk', currentMode: 'console' }
        );
        charState.finalRotY = 0;
        charState.isMoving = charState.waypoints.length > 0;
      } else if (inArNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          APPROACH.ar.x,
          APPROACH.ar.z,
          { targetMode: 'walk', currentMode: 'ar' }
        );
        charState.finalRotY = 0;
        charState.isMoving = charState.waypoints.length > 0;
      } else if (inHvDeskNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          APPROACH.hvDesk.x,
          APPROACH.hvDesk.z,
          { targetMode: 'walk', currentMode: 'hvDesk' }
        );
        charState.finalRotY = Math.PI;
        charState.isMoving = charState.waypoints.length > 0;
      } else if (inHvCouchNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          APPROACH.hvCouch.x,
          APPROACH.hvCouch.z,
          { targetMode: 'walk', currentMode: 'hvCouch' }
        );
        charState.finalRotY = Math.PI / 2;
        charState.isMoving = charState.waypoints.length > 0;
      } else if (inBoothNow) {
        charState.waypoints = computeNavPath(
          root.position.x,
          root.position.z,
          2.40,
          1.48,
          { targetMode: 'walk', currentMode: 'perform' }
        );
        charState.finalRotY = 0;
        charState.isMoving = charState.waypoints.length > 0;
      } else {
        charState.waypoints = [];
        charState.isMoving = false;
      }

      if (instant) {
        if (inLoungeNow) {
          root.position.set(APPROACH.lounge.x, getFloorY(APPROACH.lounge.x, APPROACH.lounge.z), APPROACH.lounge.z);
          root.rotation.y = -Math.PI * 0.75;
          charState.finalRotY = -Math.PI * 0.75;
        } else if (inConsoleNow) {
          root.position.set(APPROACH.console.x, getFloorY(APPROACH.console.x, APPROACH.console.z), APPROACH.console.z);
          root.rotation.y = 0;
          charState.finalRotY = 0;
        } else if (inArNow) {
          root.position.set(APPROACH.ar.x, getFloorY(APPROACH.ar.x, APPROACH.ar.z), APPROACH.ar.z);
          root.rotation.y = 0;
          charState.finalRotY = 0;
        } else if (inHvDeskNow) {
          root.position.set(APPROACH.hvDesk.x, getFloorY(APPROACH.hvDesk.x, APPROACH.hvDesk.z), APPROACH.hvDesk.z);
          root.rotation.y = Math.PI;
          charState.finalRotY = Math.PI;
        } else if (inHvCouchNow) {
          root.position.set(APPROACH.hvCouch.x, getFloorY(APPROACH.hvCouch.x, APPROACH.hvCouch.z), APPROACH.hvCouch.z);
          root.rotation.y = Math.PI / 2;
          charState.finalRotY = Math.PI / 2;
        } else if (inBoothNow) {
          root.position.set(2.40, getFloorY(2.40, 1.48), 1.48);
          root.rotation.y = 0;
          charState.finalRotY = 0;
        }
        charState.poseBlend.lounge = 0;
        charState.poseBlend.perform = 0;
        charState.poseBlend.console = 0;
        charState.poseBlend.ar = 0;
        charState.poseBlend.hvDesk = 0;
        charState.poseBlend.hvCouch = 0;
        charState.waypoints = [];
        charState.isMoving = false;
        updateHeadphonesVisibility();
        applyPoses(lastAnimTime, lastTelemetry);
      }
      return;
    }

    const anchor = ANCHORS[nextMode];
    if (
      (nextMode === 'console' || nextMode === 'ar' || nextMode === 'hvDesk' || nextMode === 'hvCouch') &&
      !instant &&
      (prevMode === nextMode || charState.poseBlend[nextMode] > 0.65)
    ) {
      charState.mode = nextMode;
      charState.targetMode = nextMode;
      charState.waypoints = [];
      charState.isMoving = false;
      charState.finalRotY = anchor.rotY;
      updateHeadphonesVisibility();
      return;
    }
    if (
      (nextMode === 'console' || nextMode === 'ar' || nextMode === 'hvDesk' || nextMode === 'hvCouch') &&
      !instant &&
      charState.isMoving &&
      charState.waypoints.length > 0 &&
      prevMode === 'walk' &&
      Math.hypot(
        charState.waypoints[charState.waypoints.length - 1].x - anchor.x,
        charState.waypoints[charState.waypoints.length - 1].z - anchor.z
      ) < 0.05
    ) {
      charState.targetMode = nextMode;
      charState.finalRotY = anchor.rotY;
      return;
    }
    if (instant) {
      root.position.set(anchor.x, getFloorY(anchor.x, anchor.z), anchor.z);
      root.rotation.y = anchor.rotY;
      charState.finalRotY = anchor.rotY;
      charState.mode = nextMode;
      charState.targetMode = nextMode;
      charState.waypoints = [];
      charState.isMoving = false;
      charState.poseBlend.lounge = nextMode === 'lounge' ? 1 : 0;
      charState.poseBlend.perform = nextMode === 'perform' ? 1 : 0;
      charState.poseBlend.console = nextMode === 'console' ? 1 : 0;
      charState.poseBlend.ar = nextMode === 'ar' ? 1 : 0;
      charState.poseBlend.hvDesk = nextMode === 'hvDesk' ? 1 : 0;
      charState.poseBlend.hvCouch = nextMode === 'hvCouch' ? 1 : 0;
      updateHeadphonesVisibility();
      applyPoses(0, null);
      return;
    }

    charState.mode = 'walk';
    charState.waypoints = computeNavPath(
      root.position.x,
      root.position.z,
      anchor.x,
      anchor.z,
      { targetMode: nextMode, currentMode: prevMode }
    );
    charState.finalRotY = anchor.rotY;
    charState.isMoving = charState.waypoints.length > 0;
    updateHeadphonesVisibility();
  }

  function walkTo(targetX, targetZ) {
    const prevMode = charState.mode;
    charState.targetMode = 'walk';
    charState.mode = 'walk';
    charState.waypoints = computeNavPath(
      root.position.x,
      root.position.z,
      targetX,
      targetZ,
      { targetMode: 'walk', currentMode: prevMode }
    );
    if (charState.rideActive || charState.skateActive) {
      charState.blinkTimer -= dt;
      if (charState.blinkTimer <= 0) {
        charState.blinkProgress += dt * 7.5;
        if (charState.blinkProgress >= Math.PI) {
          charState.blinkProgress = 0;
          charState.blinkTimer = 2.4 + (time % 2.5);
        }
        const blinkAmt = Math.sin(charState.blinkProgress);
        activeRig.eyelids.forEach((lid) => {
          lid.rotation.x = THREE.MathUtils.lerp(-0.75, 0.08, blinkAmt);
        });
      }
      applyPoses(time, telemetry);
      return;
    }

    if (charState.waypoints.length > 0) {
      const last = charState.waypoints[charState.waypoints.length - 1];
      charState.finalRotY = Math.atan2(last.x - root.position.x, last.z - root.position.z);
    }
    charState.isMoving = charState.waypoints.length > 0;
    updateHeadphonesVisibility();
  }

  function moveByDirection(dx, dz, dt) {
    if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) {
      if (charState.targetMode === 'walk' && charState.waypoints.length === 0) {
        charState.isMoving = false;
      }
      return;
    }
    const prevMode = charState.mode;
    if (charState.mode !== 'walk' || charState.targetMode !== 'walk') {
      charState.mode = 'walk';
      charState.targetMode = 'walk';
      charState.waypoints = [];
      updateHeadphonesVisibility();
    }

    const startX = root.position.x;
    const startZ = root.position.z;
    const startedInBooth = isInsideBooth(startX, startZ);

    // If starting manual walk while seated inside sofa/console/HV Lab, step smoothly out along undock corridor first
    if (isPointBlocked(startX, startZ, CHAR_RADIUS)) {
      const nearLoungeSeat =
        prevMode === 'lounge' ||
        charState.poseBlend.lounge > 0.35 ||
        (startX < -1.15 && startZ > 2.20 && startZ < 3.60);
      const nearConsoleSeat =
        prevMode === 'console' ||
        charState.poseBlend.console > 0.35 ||
        Math.hypot(startX - ANCHORS.console.x, startZ - ANCHORS.console.z) < 0.55;
      const nearArSeat =
        prevMode === 'ar' ||
        charState.poseBlend.ar > 0.35 ||
        Math.hypot(startX - ANCHORS.ar.x, startZ - ANCHORS.ar.z) < 0.55;
      const nearHvDeskSeat =
        prevMode === 'hvDesk' ||
        charState.poseBlend.hvDesk > 0.35 ||
        Math.hypot(startX - ANCHORS.hvDesk.x, startZ - ANCHORS.hvDesk.z) < 0.55;
      const nearHvCouchSeat =
        prevMode === 'hvCouch' ||
        charState.poseBlend.hvCouch > 0.35 ||
        Math.hypot(startX - ANCHORS.hvCouch.x, startZ - ANCHORS.hvCouch.z) < 0.65;

      if (nearLoungeSeat || nearConsoleSeat || nearArSeat || nearHvDeskSeat || nearHvCouchSeat) {
        const exitTarget = nearLoungeSeat
          ? startZ > 2.28 && startX < -1.25
            ? APPROACH.loungeLegroom
            : APPROACH.lounge
          : nearArSeat
          ? APPROACH.ar
          : nearHvDeskSeat
          ? APPROACH.hvDesk
          : nearHvCouchSeat
          ? APPROACH.hvCouch
          : APPROACH.console;
        const ex = exitTarget.x - startX;
        const ez = exitTarget.z - startZ;
        const eDist = Math.hypot(ex, ez);
        if (eDist > 1e-4) {
          const eStep = Math.min(eDist, charState.walkSpeed * dt * 1.35);
          root.position.x = startX + (ex / eDist) * eStep;
          root.position.z = startZ + (ez / eDist) * eStep;
          root.position.y = getFloorY(root.position.x, root.position.z);
          const desiredRot = Math.atan2(ex, ez);
          const diff = normalizeAngle(desiredRot - root.rotation.y);
          root.rotation.y = normalizeAngle(root.rotation.y + diff * Math.min(1, dt * 12));
          charState.isMoving = true;
        } else {
          const [safeX, safeZ] = clampAndSlidePosition(startX, startZ, CHAR_RADIUS);
          root.position.x = safeX;
          root.position.z = safeZ;
          root.position.y = getFloorY(safeX, safeZ);
        }
        return;
      }

      // Not seated at lounge/console (e.g. grazing a booth wall or stand): resolve cleanly on the same side of the wall
      let [safeX, safeZ] = clampAndSlidePosition(startX, startZ, CHAR_RADIUS);
      if (startedInBooth && !isInsideBooth(safeX, safeZ)) {
        safeX = Math.max(safeX, 1.86 + CHAR_RADIUS + 0.01);
        safeZ = Math.min(safeZ, 0.78 - CHAR_RADIUS - 0.01);
        [safeX, safeZ] = clampAndSlidePosition(safeX, safeZ, CHAR_RADIUS);
      } else if (!startedInBooth && isInsideBooth(safeX, safeZ)) {
        safeX = Math.min(safeX, 1.48 - CHAR_RADIUS - 0.01);
        [safeX, safeZ] = clampAndSlidePosition(safeX, safeZ, CHAR_RADIUS);
      }
      root.position.x = safeX;
      root.position.z = safeZ;
      root.position.y = getFloorY(safeX, safeZ);
    }

    const len = Math.hypot(dx, dz);
    const step = (charState.walkSpeed * dt) / len;
    const targetX = root.position.x + dx * step;
    const targetZ = root.position.z + dz * step;
    let [nx, nz] = moveWithCollision(root.position.x, root.position.z, targetX, targetZ, CHAR_RADIUS);

    // Extra barrier: never allow a single directional step to jump across booth glass walls
    const inDoorway =
      nx >= 1.86 + CHAR_RADIUS * 0.5 &&
      nx <= 2.94 - CHAR_RADIUS * 0.5 &&
      nz >= 0.78;
    if (startedInBooth !== isInsideBooth(nx, nz) && !inDoorway) {
      nx = root.position.x;
      nz = root.position.z;
    }

    const moved = Math.hypot(nx - root.position.x, nz - root.position.z);
    root.position.x = nx;
    root.position.z = nz;
    root.position.y = getFloorY(nx, nz);

    const desiredRot = Math.atan2(dx, dz);
    const diff = normalizeAngle(desiredRot - root.rotation.y);
    root.rotation.y = normalizeAngle(root.rotation.y + diff * Math.min(1, dt * 12));
    charState.isMoving = moved > 0.0005;
  }

  function isNearBoothDoor() {
    const d = Math.hypot(root.position.x - BOOTH_DOOR.x, root.position.z - BOOTH_DOOR.z);
    return d < 1.35;
  }

  function isInBooth() {
    return (
      isInsideBooth(root.position.x, root.position.z) ||
      charState.mode === 'perform' ||
      charState.poseBlend.perform > 0.55
    );
  }

  function applyPoses(time, telemetry) {
    const {
      pelvis,
      spine,
      head,
      jawGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      pendantGroup,
      dreadFrontL,
      dreadFrontR,
      dreadBack,
    } = activeRig;

    // Reset GLB joint Eulers each frame so restQuat never compounds and shakes limbs
    if (activeRig.isGlb) {
      for (const j of [
        pelvis, spine, head, jawGroup,
        leftArm.shoulder, leftArm.elbow, leftArm.hand,
        rightArm.shoulder, rightArm.elbow, rightArm.hand,
        leftLeg.hip, leftLeg.knee, leftLeg.foot,
        rightLeg.hip, rightLeg.knee, rightLeg.foot,
      ]) {
        if (j) j.rotation.set(0, 0, 0);
      }
    }

    if (charState.rideActive) {
      const m = charState.musicBlend;
      const phase = charState.musicPhase;
      const beat = Math.sin(phase);
      const beatBounce = Math.abs(Math.sin(phase * 0.5));
      const barSway = Math.sin(phase * 0.25);
      const pulse = (telemetry?.beatPulse || 0) * m;
      const steer = charState.rideSteer || 0;

      // Low bucket-seat driving posture (character faces local +Z; rotated Math.PI in car facing -Z)
      // Seated deep in the bucket cushion with subtle live bass bounce & groove (damped for smooth ride!)
      pelvis.position.y = 0.36 - beatBounce * 0.011 * m - pulse * 0.005 * m;
      pelvis.position.z = -0.02 + beat * 0.004 * m;

      // Expressive head & upper-body music rocking (arm/hand stay stabilized on wheel via 2-bone IK below!)
      spine.rotation.x = -0.22 + (beat * 0.062 + pulse * 0.028) * m;
      spine.rotation.y = (barSway * 0.088 * m) + steer * 0.05;
      spine.rotation.z = (barSway * 0.046 * m) - steer * 0.04;

      head.rotation.x = 0.07 + (1 - m) * Math.sin(time * 1.4) * 0.014 + (beat * 0.15 + pulse * 0.065) * m;
      head.rotation.y = -steer * 0.20 + (1 - m) * Math.sin(time * 0.55) * 0.04 + barSway * 0.11 * m;
      head.rotation.z = -barSway * 0.055 * m;

      jawGroup.rotation.x = 0;
      if (dreadFrontL && dreadFrontR && dreadBack) {
        const dreadSway = Math.sin(time * 2.0) * 0.015 + barSway * 0.05 * m - steer * 0.08;
        dreadFrontL.rotation.z = dreadSway;
        dreadFrontR.rotation.z = -dreadSway;
        dreadFrontL.rotation.x = 0.10;
        dreadFrontR.rotation.x = 0.10;
        dreadBack.rotation.x = 0.14;
      }
      if (pendantGroup) {
        pendantGroup.rotation.z = -barSway * 0.085 * m - steer * 0.08;
        pendantGroup.rotation.x = (0.04 + pulse * 0.085) * m;
      }

      // Legs angled naturally toward pedals, raised cleanly above Cabin_Floor (y>=0.225) so heels never bleed under the rocker panel!
      leftLeg.hip.rotation.x = -1.72;
      leftLeg.hip.rotation.z = 0.08;
      leftLeg.knee.rotation.x = 0.18;
      leftLeg.foot.rotation.x = 0.0;

      rightLeg.hip.rotation.x = -1.68;
      rightLeg.hip.rotation.z = -0.07;
      rightLeg.knee.rotation.x = 0.16;
      rightLeg.foot.rotation.x = 0.02 - Math.max(0, beat) * 0.04 * m;

      // Curl fingers cleanly into a natural C-wrap steering wheel grip (GLB morph + procedural fingers!)
      if (activeRig.gripMorphMeshes?.length) {
        for (const { mesh, idx } of activeRig.gripMorphMeshes) {
          mesh.morphTargetInfluences[idx] = 1.0;
        }
      }
      if (leftArm.fingers) {
        leftArm.fingers.rotation.z = -1.18;
      }
      if (leftArm.thumb) {
        leftArm.thumb.rotation.z = -0.58;
        leftArm.thumb.rotation.x = 0.28;
      }
      if (rightArm.fingers) {
        rightArm.fingers.rotation.z = 0.28;
      }
      if (rightArm.thumb) {
        rightArm.thumb.rotation.z = 0.16;
        rightArm.thumb.rotation.x = 0;
      }

      // LOWERED, relaxed right cruising arm (unified posture across every user, with light beat bounce!)
      const rightSpineComp = -spine.rotation.x * 0.35;
      if (activeRig.isGlb) {
        rightArm.shoulder.rotation.x = -0.14 - beatBounce * 0.032 * m + rightSpineComp;
        rightArm.shoulder.rotation.z = 0.36 + barSway * 0.025 * m;
        rightArm.shoulder.rotation.y = -0.08;
        rightArm.elbow.rotation.x = -0.28 - beatBounce * 0.028 * m - pulse * 0.02 * m;
        rightArm.elbow.rotation.y = 0.16;
        rightArm.hand.rotation.x = 0.06 - beat * 0.055 * m;
      } else {
        rightArm.shoulder.rotation.x = -0.16 - beatBounce * 0.032 * m + rightSpineComp;
        rightArm.shoulder.rotation.z = -0.12 + barSway * 0.025 * m;
        rightArm.shoulder.rotation.y = 0;
        rightArm.elbow.rotation.x = -0.30 - beatBounce * 0.028 * m - pulse * 0.02 * m;
        rightArm.elbow.rotation.y = 0.16;
        rightArm.hand.rotation.x = 0.06 - beat * 0.055 * m;
      }

      // First apply torso, head, legs, and right arm (including GLB restQuat frame conversion!)
      if (activeRig.isGlb) {
        const sy = activeRig.group.scale.y || 1;
        const sz = activeRig.group.scale.z || 1;
        if (pelvis.userData.restPos) {
          const dy = (pelvis.position.y - 0.92) / sy;
          const dz = pelvis.position.z / sz;
          pelvis.position.set(
            pelvis.userData.restPos.x,
            pelvis.userData.restPos.y + dy,
            pelvis.userData.restPos.z + dz
          );
        }
        const preJoints = [
          pelvis, spine, head,
          rightArm.shoulder, rightArm.elbow, rightArm.hand,
          leftLeg.hip, leftLeg.knee, leftLeg.foot,
          rightLeg.hip, rightLeg.knee, rightLeg.foot,
        ];
        const qChar = new THREE.Quaternion();
        const qLocal = new THREE.Quaternion();
        for (const j of preJoints) {
          if (!j?.userData?.restQuat) continue;
          qChar.setFromEuler(j.rotation);
          qLocal.copy(j.userData.invRestWorldQuat).multiply(qChar).multiply(j.userData.restWorldQuat);
          j.quaternion.copy(j.userData.restQuat).multiply(qLocal);
        }
        // Reset left arm joints cleanly to rest pose before 2-bone IK so stale studio Euler rotations
        // never twist the shirt sleeve or pinch the elbow!
        for (const j of [leftArm.shoulder, leftArm.elbow, leftArm.hand]) {
          if (j?.userData?.restQuat) {
            j.quaternion.copy(j.userData.restQuat);
          } else if (j) {
            j.rotation.set(0, 0, 0);
          }
        }
      } else {
        // Keep procedural left arm clean before IK as well
        for (const j of [leftArm.shoulder, leftArm.elbow, leftArm.hand]) {
          if (j?.userData?.restQuat) j.quaternion.copy(j.userData.restQuat);
          else if (j) j.rotation.set(0, 0, 0);
        }
      }

      // ── UNIFIED 2-BONE ANALYTICAL LEFT-ARM IK LOCKED TO 12-O'CLOCK STEERING WHEEL RIM ──
      // Works identically for HV GLB, AC GLB, custom avatars, and procedural fallbacks!
      // Keeps left hand anchored smoothly on the wheel with tiny 5mm organic music give while body rocks.
      root.updateMatrixWorld(true);
      const qRootW = new THREE.Quaternion();
      root.getWorldQuaternion(qRootW);

      const gInfo = charState.rideGripInfo;
      const rimPosW = new THREE.Vector3();
      const rimRightW = new THREE.Vector3(); // passenger side (+X car = -X char)
      const rimUpW = new THREE.Vector3();    // radial outward (12-o'clock UP)
      const rimFwdW = new THREE.Vector3();   // car forward (+Z char)

      if (gInfo && gInfo.pos) {
        rimPosW.copy(gInfo.pos);
        rimRightW.copy(gInfo.right).normalize();
        rimUpW.copy(gInfo.up).normalize();
        rimFwdW.copy(gInfo.forward).normalize();
      } else {
        // Exact Camaro fallback relative to character root (driverSeatMount at -0.37, 0, 0.245, rotY = PI)
        const wheelRoll = -steer * 0.55;
        const localHub = new THREE.Vector3(0, 0.725, 0.375);
        const tilt = 0.22; // top rim tilts slightly toward windshield (+Z char)
        const rimR = 0.162;
        const rx = -Math.sin(wheelRoll) * rimR;
        const ry = Math.cos(wheelRoll) * rimR;
        rimPosW.set(localHub.x + rx, localHub.y + ry * Math.cos(tilt), localHub.z + ry * Math.sin(tilt));
        rimPosW.applyMatrix4(root.matrixWorld);

        rimRightW.set(-Math.cos(wheelRoll), -Math.sin(wheelRoll) * Math.cos(tilt), -Math.sin(wheelRoll) * Math.sin(tilt)).applyQuaternion(qRootW).normalize();
        rimUpW.set(-Math.sin(wheelRoll), Math.cos(wheelRoll) * Math.cos(tilt), Math.cos(wheelRoll) * Math.sin(tilt)).applyQuaternion(qRootW).normalize();
        rimFwdW.set(0, -Math.sin(tilt), Math.cos(tilt)).applyQuaternion(qRootW).normalize();
      }

      // Subtle damped micro-compliance so the wheel arm feels alive & connected (NOT frozen, NOT floating!)
      const giveSide = barSway * 0.006 * m;
      const giveUp = beatBounce * 0.005 * m;
      rimPosW.addScaledVector(rimRightW, giveSide).addScaledVector(rimUpW, giveUp);

      // Desired left-hand orientation draped OVER the top of the 12-o'clock rim:
      // - Fingers point forward & slightly down around the front edge of the rim
      // - Palm faces down onto the rim (back of hand faces UP & slightly back toward driver)
      const targetLongW = new THREE.Vector3()
        .addScaledVector(rimFwdW, 0.86)
        .addScaledVector(rimUpW, -0.50)
        .normalize();
      const targetPalmW = new THREE.Vector3()
        .addScaledVector(rimUpW, -0.86)
        .addScaledVector(rimFwdW, -0.50)
        .normalize();

      // Measure actual shoulder -> elbow -> hand world lengths from active rig!
      const pS = new THREE.Vector3();
      const pE0 = new THREE.Vector3();
      const pH0 = new THREE.Vector3();
      leftArm.shoulder.getWorldPosition(pS);
      leftArm.elbow.getWorldPosition(pE0);
      leftArm.hand.getWorldPosition(pH0);
      const L1 = Math.max(0.14, pS.distanceTo(pE0));
      const L2 = Math.max(0.14, pE0.distanceTo(pH0));

      // Position WRIST ~7.2 cm back along targetLongW so the distal palm/knuckles rest right on the 12-o'clock stripe!
      const palmReach = activeRig.isGlb ? 0.072 : 0.058;
      const pTargetWrist = rimPosW
        .clone()
        .addScaledVector(targetLongW, -palmReach)
        .addScaledVector(rimUpW, 0.016);

      const toT = pTargetWrist.clone().sub(pS);
      const rawDist = toT.length();
      const d = THREE.MathUtils.clamp(rawDist, Math.abs(L1 - L2) + 0.008, L1 + L2 - 0.006);
      const dirST = toT.normalize();

      // Natural driver elbow pole vector: gently down & slightly outward/back so sleeve stays smooth (zero candy-wrapper pinch!)
      const poleW = new THREE.Vector3(0.44, -0.78, -0.20).applyQuaternion(qRootW).normalize();
      const polePerp = poleW.clone().addScaledVector(dirST, -poleW.dot(dirST));
      if (polePerp.lengthSq() < 1e-6) polePerp.set(1, -1, 0).applyQuaternion(qRootW);
      polePerp.normalize();

      // Law of cosines for exact elbow bend angle
      const cosAlpha = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
      const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));
      const upperDir = dirST.clone().multiplyScalar(cosAlpha).addScaledVector(polePerp, sinAlpha).normalize();
      const pE_target = pS.clone().addScaledVector(upperDir, L1);
      const foreDir = pTargetWrist.clone().sub(pE_target).normalize();

      // World-space shortest-arc alignment helper (immune to bone roll differences across rigs!)
      const alignBoneWorld = (bone, child, desiredDirW) => {
        const bPos = new THREE.Vector3();
        const cPos = new THREE.Vector3();
        bone.getWorldPosition(bPos);
        child.getWorldPosition(cPos);
        const curDir = cPos.sub(bPos);
        if (curDir.lengthSq() < 1e-8) return;
        curDir.normalize();
        const curQ = new THREE.Quaternion();
        bone.getWorldQuaternion(curQ);
        const qDelta = new THREE.Quaternion().setFromUnitVectors(curDir, desiredDirW);
        const nextQ = qDelta.multiply(curQ);
        if (bone.parent) {
          const pQ = new THREE.Quaternion();
          bone.parent.getWorldQuaternion(pQ);
          bone.quaternion.copy(pQ.invert().multiply(nextQ));
        } else {
          bone.quaternion.copy(nextQ);
        }
        bone.updateMatrixWorld(true);
      };

      alignBoneWorld(leftArm.shoulder, leftArm.elbow, upperDir);
      alignBoneWorld(leftArm.elbow, leftArm.hand, foreDir);

      // Align left hand basis cleanly onto the steering wheel rim (identical across GLB & procedural rigs!)
      const buildBasisMat = (vLong, vPalm) => {
        const l = vLong.clone().normalize();
        const p = vPalm.clone().addScaledVector(l, -vPalm.dot(l)).normalize();
        const w = new THREE.Vector3().crossVectors(l, p).normalize();
        return new THREE.Matrix4().makeBasis(w, l, p);
      };
      const restLongChar = leftArm.hand.userData.restLongChar || new THREE.Vector3(0, -1, 0);
      const restPalmChar = leftArm.hand.userData.restPalmChar || new THREE.Vector3(-1, 0, 0);
      const qRestLocalHand = leftArm.hand.userData.restQuat
        ? leftArm.hand.userData.restQuat.clone()
        : new THREE.Quaternion();
      const qHandRestW = leftArm.hand.userData.restWorldQuat
        ? leftArm.hand.userData.restWorldQuat.clone()
        : new THREE.Quaternion();

      // Convert character-space rest hand basis to world quaternion via rest matrices
      const mTargetW = buildBasisMat(targetLongW, targetPalmW);
      const qTargetW = new THREE.Quaternion().setFromRotationMatrix(mTargetW);
      const mRestChar = buildBasisMat(restLongChar, restPalmChar);
      const qRestChar = new THREE.Quaternion().setFromRotationMatrix(mRestChar);
      // Desired character-space delta quaternion applied on top of rest hand quaternion
      const qCharW = qTargetW.clone().multiply(qRestChar.clone().invert());
      const nextHandW = qCharW.multiply(qRootW).multiply(qHandRestW);
      // Wait: simplify accurately — transform target basis into bone's rest-relative local frame:
      // qRootInv * qTargetW * qRestCharInv * qHandRestW -> char-space delta -> parent-relative quat
      const qCharDelta = qRootW.clone().invert().multiply(qTargetW).multiply(qRestChar.clone().invert());
      const nextHandWExact = qRootW.clone().multiply(qCharDelta).multiply(qHandRestW);
      if (leftArm.hand.parent) {
        const pQW = new THREE.Quaternion();
        leftArm.hand.parent.getWorldQuaternion(pQW);
        if (activeRig.isGlb && leftArm.hand.userData.restWorldQuat) {
          const qHandTargetW = qRootW.clone().multiply(qCharDelta).multiply(leftArm.hand.userData.restWorldQuat);
          leftArm.hand.quaternion.copy(pQW.invert().multiply(qHandTargetW));
        } else {
          leftArm.hand.quaternion.copy(pQW.invert().multiply(nextHandWExact));
        }
      }
      leftArm.hand.updateMatrixWorld(true);

      applyHeadVisibility();
      return;
    }

    if (charState.skateActive && charState.skatePose) {
      const p = charState.skatePose;

      // Reset finger grip morphs & curl so hands look relaxed and expressive while skating
      if (activeRig.gripMorphMeshes?.length) {
        for (const { mesh, idx } of activeRig.gripMorphMeshes) {
          mesh.morphTargetInfluences[idx] = 0.0;
        }
      }
      if (leftArm.fingers) leftArm.fingers.rotation.z = 0;
      if (leftArm.thumb) {
        leftArm.thumb.rotation.z = 0;
        leftArm.thumb.rotation.x = 0;
      }
      if (rightArm.fingers) rightArm.fingers.rotation.z = 0;
      if (rightArm.thumb) {
        rightArm.thumb.rotation.z = 0;
        rightArm.thumb.rotation.x = 0;
      }

      const pelvisRotX = p.pelvisRotX || 0;
      const pelvisRotY = p.pelvisRotY || 0;
      const pelvisRotZ = settleWeight(p.pelvisRotZ || 0, 0.18, 1.85);
      pelvis.position.y = 0.92 + (p.pelvisYOffset || 0);
      pelvis.position.z = p.pelvisZ || 0;
      pelvis.rotation.set(pelvisRotX, pelvisRotY, pelvisRotZ);

      spine.rotation.set(p.spineRotX || 0, p.spineRotY || 0, (p.spineRotZ || 0) * 0.85);
      head.rotation.set(p.headRotX || 0, p.headRotY || 0, (p.headRotZ || 0) * 0.45);
      jawGroup.rotation.x = 0;

      // Safe character-space pelvis isolation before restQuat conversion
      const hipIsoX = -pelvisRotX * 0.42;
      const hipIsoZ = -pelvisRotZ * 0.55;
      leftLeg.hip.rotation.set((p.lHipX || 0) + hipIsoX, p.lHipY || 0, (p.lHipZ || 0) + hipIsoZ);
      leftLeg.knee.rotation.set(p.lKneeX || 0, 0, 0);
      leftLeg.foot.rotation.set(
        computeFlatFootCompensation(pelvisRotX, (p.lHipX || 0) + hipIsoX, p.lKneeX || 0, p.lFootX || 0, 0.42),
        p.lFootY || 0,
        p.lFootZ || 0
      );

      rightLeg.hip.rotation.set((p.rHipX || 0) + hipIsoX, p.rHipY || 0, (p.rHipZ || 0) + hipIsoZ);
      rightLeg.knee.rotation.set(p.rKneeX || 0, 0, 0);
      rightLeg.foot.rotation.set(
        computeFlatFootCompensation(pelvisRotX, (p.rHipX || 0) + hipIsoX, p.rKneeX || 0, p.rFootX || 0, 0.42),
        p.rFootY || 0,
        p.rFootZ || 0
      );

      // Relaxed, lower skating arm carriage (hands hang naturally near hip/waist level)
      leftArm.shoulder.rotation.set((p.lShX || 0) * 0.55 + 0.06, p.lShY || 0, (p.lShZ || 0) * 0.65);
      leftArm.elbow.rotation.set((p.lElX || 0) * 0.44, (p.lElY || 0) * 0.65, 0);
      leftArm.hand.rotation.set((p.lHaX || 0) * 0.75, 0, p.lHaZ || 0);

      rightArm.shoulder.rotation.set((p.rShX || 0) * 0.55 + 0.06, p.rShY || 0, (p.rShZ || 0) * 0.65);
      rightArm.elbow.rotation.set((p.rElX || 0) * 0.44, (p.rElY || 0) * 0.65, 0);
      rightArm.hand.rotation.set((p.rHaX || 0) * 0.75, 0, p.rHaZ || 0);

      if (dreadFrontL && dreadFrontR && dreadBack) {
        const sway = (p.spineRotZ || 0) * 1.4 + Math.sin(time * 2.2) * 0.015;
        const bounce = Math.abs(p.pelvisYOffset || 0) * 0.8;
        dreadFrontL.rotation.z = sway;
        dreadFrontR.rotation.z = -sway;
        dreadFrontL.rotation.x = 0.05 + bounce;
        dreadFrontR.rotation.x = 0.05 + bounce;
        dreadBack.rotation.x = 0.12 + bounce * 1.3;
        dreadBack.rotation.z = sway * 0.7;
      }
      if (pendantGroup) {
        pendantGroup.rotation.z = -(p.spineRotZ || 0) * 1.6;
        pendantGroup.rotation.x = 0.06 + Math.abs(p.pelvisYOffset || 0) * 1.2;
      }

      if (activeRig.isGlb) {
        // Relax A-pose arms comfortably down toward sides for natural low-slung skating silhouette
        const armTuck = 0.42;
        leftArm.shoulder.rotation.z -= armTuck;
        rightArm.shoulder.rotation.z += armTuck;

        const sy = activeRig.group.scale.y || 1;
        const sz = activeRig.group.scale.z || 1;
        if (pelvis.userData.restPos) {
          const dy = (pelvis.position.y - 0.92) / sy;
          const dz = pelvis.position.z / sz;
          pelvis.position.set(
            pelvis.userData.restPos.x,
            pelvis.userData.restPos.y + dy,
            pelvis.userData.restPos.z + dz
          );
        }
        const joints = [
          pelvis,
          spine,
          head,
          leftArm.shoulder,
          leftArm.elbow,
          leftArm.hand,
          rightArm.shoulder,
          rightArm.elbow,
          rightArm.hand,
          leftLeg.hip,
          leftLeg.knee,
          leftLeg.foot,
          rightLeg.hip,
          rightLeg.knee,
          rightLeg.foot,
        ];
        const qChar = new THREE.Quaternion();
        const qLocal = new THREE.Quaternion();
        for (const j of joints) {
          if (!j?.userData?.restQuat) continue;
          qChar.setFromEuler(j.rotation);
          qLocal.copy(j.userData.invRestWorldQuat).multiply(qChar).multiply(j.userData.restWorldQuat);
          j.quaternion.copy(j.userData.restQuat).multiply(qLocal);
        }
      }

      // Spin attached quad skate wheels & sync accent rim color
      const skateData = ensureSkatesAttached(activeRig);
      if (skateData) {
        const spin = p.wheelSpinDelta || 0;
        if (spin !== 0) {
          for (const w of skateData.wheels) {
            w.rotation.x += spin;
          }
        }
        if (p.wheelRimHex && skateData._lastRimHex !== p.wheelRimHex) {
          skateData._lastRimHex = p.wheelRimHex;
          for (const rm of skateData.rimMats) {
            rm.color.set(p.wheelRimHex);
            rm.emissive.set(p.wheelRimHex);
          }
        }
      }

      applyHeadVisibility();
      return;
    }

    // Reset GripLeftHand morph & procedural finger curl whenever outside DRIVE mode so studio standing pose stays relaxed
    if (activeRig.gripMorphMeshes?.length) {
      for (const { mesh, idx } of activeRig.gripMorphMeshes) {
        mesh.morphTargetInfluences[idx] = 0.0;
      }
    }
    if (leftArm.fingers) leftArm.fingers.rotation.z = 0;
    if (leftArm.thumb) {
      leftArm.thumb.rotation.z = 0;
      leftArm.thumb.rotation.x = 0;
    }
    if (rightArm.fingers) rightArm.fingers.rotation.z = 0;
    if (rightArm.thumb) {
      rightArm.thumb.rotation.z = 0;
      rightArm.thumb.rotation.x = 0;
    }

    const wLounge = charState.poseBlend.lounge + charState.poseBlend.hvCouch;
    const wPerform = charState.poseBlend.perform;
    const wConsole = charState.poseBlend.console + charState.poseBlend.ar + charState.poseBlend.hvDesk;
    const wWalk = Math.max(0, 1 - (wLounge + wPerform + wConsole));

    const m = charState.musicBlend;
    const phase = charState.musicPhase;
    // Smooth 1/2-time pocket variation: shifts between full-time and relaxed half-time across 16-beat blocks
    const htCycle = ((charState.grooveBeats % 32) + 32) % 32;
    let htRaw = 0;
    if (htCycle >= 16 && htCycle < 30) {
      htRaw = htCycle < 18 ? (htCycle - 16) / 2 : 1;
    } else if (htCycle >= 30) {
      htRaw = 1 - (htCycle - 30) / 2;
    }
    const ht = htRaw * htRaw * (3 - 2 * htRaw);
    const fullBeat = Math.sin(phase);
    const halfTimeBeat = Math.sin(phase * 0.5);
    const beat = fullBeat * (1 - ht) + halfTimeBeat * ht;
    const beatBounce = Math.abs(Math.sin(phase * 0.5)) * (1 - ht) + Math.abs(Math.sin(phase * 0.25)) * ht;
    const barSway = Math.sin(phase * 0.25);
    const halfBar = Math.cos(phase * 0.5);
    const pulse = (telemetry?.beatPulse || 0) * m * (1 - ht * 0.45);
    const midEnergy = (telemetry?.mid || 0) * m;
    const rmsEnergy = (telemetry?.rms || 0) * m;
    const vocalEnergy = telemetry?.vocalLevel || 0;
    const standingIdle = charState.isMoving ? 0 : 1;

    // ── 4 MILD CYCLING DANCE GROOVES (standing & sitting, 16 beats each, 2-beat smooth crossfade) ──
    // Groove 0: Classic Bounce (steady nod + knee dip)
    // Groove 1: Shoulder Rock (alternating shoulder lift, side tilt & pocket roll)
    // Groove 2: Pocket Sway & Tap (half-time torso twist, wider sway & alternating heel/toe tap)
    // Groove 3: Chest Pop & Dip (crisp up-beat chest lean, lagged head bob & light forearm pump)
    const GROOVE_LEN = 16;
    const GROOVE_FADE = 2;
    const gCycle = ((charState.grooveBeats % (GROOVE_LEN * 4)) + GROOVE_LEN * 4) % (GROOVE_LEN * 4);
    const gIdx = Math.floor(gCycle / GROOVE_LEN);
    const gLocal = gCycle - gIdx * GROOVE_LEN;
    const gFadeT = gLocal > GROOVE_LEN - GROOVE_FADE
      ? (gLocal - (GROOVE_LEN - GROOVE_FADE)) / GROOVE_FADE
      : 0;
    const gSmooth = gFadeT * gFadeT * (3 - 2 * gFadeT);
    const gW = [0, 0, 0, 0];
    gW[gIdx] += 1 - gSmooth;
    gW[(gIdx + 1) % 4] += gSmooth;
    const gShoulder = gW[1];
    const gPocket = gW[2];
    const gChestPop = gW[3];

    const alt = Math.sin(phase * (0.5 - 0.125 * ht));       // slows smoothly in 1/2-time pocket
    const altCos = Math.cos(phase * (0.5 - 0.125 * ht));
    const twoStep = Math.sin(phase * 0.25);  // slower 4-beat pocket sway
    const popBeat = Math.pow(Math.max(0, Math.sin(phase * (1 - 0.5 * ht))), 1.8);
    const popLag = Math.sin(phase * (1 - 0.5 * ht) - 0.55);
    const sitG = wLounge + wConsole;
    const standG = wWalk * standingIdle + wPerform;

    const strideScale = activeRig.isGlb ? 0.28 : 0.52;
    const kneeFlexScale = activeRig.isGlb ? 0.36 : 0.65;
    const stride = charState.isMoving ? Math.sin(charState.walkCycle) * strideScale : 0;
    const kneeFlexL = charState.isMoving ? Math.max(0, -Math.sin(charState.walkCycle)) * kneeFlexScale : 0.03;
    const kneeFlexR = charState.isMoving ? Math.max(0, Math.sin(charState.walkCycle)) * kneeFlexScale : 0.03;
    const bobWalk = charState.isMoving
      ? Math.abs(Math.cos(charState.walkCycle)) * 0.032
      : Math.sin(time * 1.9) * 0.005 * (1 - m);

    const walkBounce = beatBounce * (0.036 + pulse * 0.022) * standingIdle * m;
    const perfBounce = beatBounce * (0.038 + pulse * 0.024) * m;
    const walkKneeHip = walkBounce > 0.0005 ? Math.sqrt((2 * walkBounce) / 0.765) : 0;
    const perfKneeHip = perfBounce > 0.0005 ? Math.sqrt((2 * perfBounce) / 0.765) : 0;
    // Keep subtle head/shoulder rhythm even while walking across the studio
    const grooveW = charState.isMoving ? 0.38 : 1.0;

    const walkPelvisY = 0.92 + bobWalk - walkBounce - (gShoulder * Math.abs(alt) * 0.010 + gChestPop * popBeat * 0.012) * standingIdle * m;
    const loungePelvisY = 0.485 - beatBounce * 0.015 * m - pulse * 0.006 * m - gChestPop * popBeat * 0.008 * m;
    const consolePelvisY = 0.55 - beatBounce * 0.018 * m - pulse * 0.007 * m - gChestPop * popBeat * 0.009 * m;
    const performPelvisY = 0.92 - perfBounce + (1 - m) * Math.sin(time * 2.1) * 0.006 - (gShoulder * Math.abs(alt) * 0.012 + gChestPop * popBeat * 0.014) * m;

    pelvis.position.y =
      walkPelvisY * wWalk +
      loungePelvisY * wLounge +
      consolePelvisY * wConsole +
      performPelvisY * wPerform;

    pelvis.position.z = 0 * wWalk + (-0.02) * wLounge + (-0.02) * wConsole + 0 * wPerform;

    // Subtle lateral weight shift on hips/pelvis for Shoulder Rock & Pocket Sway (standing only)
    const hipRollGroove = (gShoulder * alt * 0.055 + gPocket * twoStep * 0.045) * standG * m;
    pelvis.rotation.z = hipRollGroove;

    const spineWalkX =
      (charState.isMoving ? 0.05 : 0.01) +
      (0.04 + beatBounce * 0.055 + pulse * 0.038 + gChestPop * popBeat * 0.075 - gPocket * Math.abs(alt) * 0.02) * grooveW * m;
    const spineLoungeX = -0.22 + (beat * 0.068 + pulse * 0.035 + gChestPop * popBeat * 0.065) * m;
    const spineConsoleX = 0.14 + (beat * 0.088 + pulse * 0.042 + gChestPop * popBeat * 0.08) * m;
    const spinePerformX = 0.04 + (beatBounce * 0.082 + pulse * 0.052 + gChestPop * popBeat * 0.085) * m;

    spine.rotation.x =
      spineWalkX * wWalk +
      spineLoungeX * wLounge +
      spineConsoleX * wConsole +
      spinePerformX * wPerform;

    spine.rotation.y =
      ((charState.isMoving ? Math.sin(charState.walkCycle) * 0.05 : 0) + (barSway * 0.095 + gPocket * alt * 0.11 - gShoulder * altCos * 0.06) * grooveW * m) * wWalk +
      (-0.10 + (barSway * 0.095 + gPocket * alt * 0.10) * m) * wLounge +
      ((barSway * 0.14 + gPocket * alt * 0.12) * m) * wConsole +
      ((barSway * 0.13 + gPocket * alt * 0.13 - gShoulder * altCos * 0.07) * m) * wPerform;

    spine.rotation.z =
      ((barSway * 0.055 + gShoulder * alt * 0.085 + gPocket * twoStep * 0.055) * grooveW * m) * wWalk +
      ((barSway * 0.048 + gShoulder * alt * 0.075 + gPocket * twoStep * 0.045) * m) * wLounge +
      ((barSway * 0.068 + gShoulder * alt * 0.085 + gPocket * twoStep * 0.05) * m) * wConsole +
      ((barSway * 0.058 + gShoulder * alt * 0.09 + gPocket * twoStep * 0.055) * m) * wPerform;

    const chestHeadLag = gChestPop * popLag * 0.065 * m;
    const headNod =
      wPerform * (0.04 + (1 - m) * Math.sin(time * 2.6) * 0.03 + (beat * 0.15 + pulse * 0.075) * m + chestHeadLag) +
      wConsole * (0.12 + (beat * 0.18 + pulse * 0.085) * m + chestHeadLag) +
      wLounge * (0.08 + (1 - m) * Math.sin(time * 1.2) * 0.02 + (beat * 0.16 + pulse * 0.075) * m + chestHeadLag) +
      wWalk * (
        (1 - m) * Math.sin(time * 1.6) * 0.012 +
        Math.sin(phase) * 0.065 * (1 - standingIdle) * m +
        (0.03 + beat * 0.15 + pulse * 0.07) * standingIdle * m +
        chestHeadLag * grooveW
      );
    head.rotation.x = headNod;
    head.rotation.y =
      wLounge * (0.14 + (barSway * 0.13 - gPocket * alt * 0.08) * m) +
      wPerform * ((1 - m) * Math.sin(time * 1.5) * 0.08 + (barSway * 0.14 - gPocket * alt * 0.09) * m) +
      wConsole * ((1 - m) * Math.sin(time * 0.85) * 0.04 + (barSway * 0.18 - gPocket * alt * 0.10) * m) +
      wWalk * ((barSway * 0.12 - gPocket * alt * 0.08) * grooveW * m);
    head.rotation.z =
      wWalk * (-(barSway * 0.045 + gShoulder * alt * 0.055) * grooveW * m) +
      wLounge * (-(barSway * 0.048 + gShoulder * alt * 0.048) * m) +
      wConsole * (-(barSway * 0.058 + gShoulder * alt * 0.055) * m) +
      wPerform * (-(barSway * 0.048 + gShoulder * alt * 0.058) * m);

    const soundGate = Math.max(m, vocalEnergy > 0.02 ? 1 : 0);
    const liveSing = vocalEnergy > 0.02 ? vocalEnergy * 0.28 : 0;
    jawGroup.rotation.x =
      wPerform *
      soundGate *
      (0.03 + liveSing + Math.abs(Math.sin(time * 6.5)) * (0.06 + (rmsEnergy + midEnergy) * 0.10) + pulse * 0.04);

    if (activeRig.mouthMorphMeshes?.length) {
      const rapSyllable =
        Math.abs(Math.sin(time * 7.2)) * 0.42 +
        Math.abs(Math.sin(time * 12.6 + 0.8)) * 0.28 +
        (vocalEnergy > 0.02 ? Math.min(0.65, vocalEnergy * 1.4) : 0) +
        (rmsEnergy + midEnergy) * 0.25 +
        pulse * 0.22;
      const mouthAmt = THREE.MathUtils.clamp(wPerform * soundGate * rapSyllable, 0, 1);
      for (const { mesh, idx } of activeRig.mouthMorphMeshes) {
        mesh.morphTargetInfluences[idx] = mouthAmt;
      }
    }

    if (dreadFrontL && dreadFrontR && dreadBack) {
      const dreadSway =
        Math.sin(time * 2.2) * 0.02 +
        barSway * (0.065 + pulse * 0.04) * m +
        (charState.isMoving ? Math.sin(charState.walkCycle) * 0.045 : 0);
      const dreadBounce = (beat * 0.05 + pulse * 0.05) * m;
      dreadFrontL.rotation.z = dreadSway;
      dreadFrontR.rotation.z = -dreadSway;
      dreadFrontL.rotation.x = wLounge * 0.12 + wConsole * -0.08 + dreadBounce;
      dreadFrontR.rotation.x = wLounge * 0.12 + wConsole * -0.08 + dreadBounce;
      dreadBack.rotation.x = wLounge * 0.16 + (charState.isMoving ? 0.09 : 0.02) + dreadBounce * 1.15;
      dreadBack.rotation.z = barSway * (0.045 + pulse * 0.03) * m;
    }

    if (pendantGroup) {
      pendantGroup.rotation.z = -barSway * 0.10 * m;
      pendantGroup.rotation.x = (0.04 + pulse * 0.10) * m;
    }

    leftLeg.hip.rotation.x =
      (stride - walkKneeHip * standingIdle) * wWalk +
      (-1.58) * wLounge +
      (-1.42) * wConsole +
      (-0.06 - perfKneeHip * 0.95) * wPerform;
    leftLeg.hip.rotation.z = 0.08 * wLounge + 0.04 * wConsole + 0.04 * wPerform;

    rightLeg.hip.rotation.x =
      ((-stride) - walkKneeHip * standingIdle) * wWalk +
      (-1.58) * wLounge +
      (-1.42) * wConsole +
      (0.06 - perfKneeHip * 0.95) * wPerform;
    rightLeg.hip.rotation.z = -0.08 * wLounge - 0.04 * wConsole - 0.04 * wPerform;

    leftLeg.knee.rotation.x =
      (kneeFlexL + walkKneeHip * 2.0 * standingIdle) * wWalk +
      1.58 * wLounge +
      1.40 * wConsole +
      (0.10 + perfKneeHip * 1.90) * wPerform;

    rightLeg.knee.rotation.x =
      (kneeFlexR + walkKneeHip * 2.0 * standingIdle) * wWalk +
      1.58 * wLounge +
      1.40 * wConsole +
      (0.04 + perfKneeHip * 1.90) * wPerform;

    // Alternating heel/toe tap for Pocket Sway & subtle extra bounce on Chest Pop
    const tapL = (gPocket * Math.max(0, alt) * 0.16 + gShoulder * Math.max(0, -alt) * 0.07) * m;
    const tapR = (gPocket * Math.max(0, -alt) * 0.16 + gShoulder * Math.max(0, alt) * 0.07) * m;

    leftLeg.foot.rotation.x =
      (-walkKneeHip * standingIdle - tapL * standingIdle) * wWalk +
      (-Math.max(0, -beat) * 0.07 * m - tapL) * wLounge +
      (-tapL * 0.85) * wConsole +
      (-perfKneeHip - tapL * 0.75) * wPerform;
    rightLeg.foot.rotation.x =
      ((-walkKneeHip - Math.max(0, beat) * 0.14 * m - tapR) * standingIdle) * wWalk +
      (-Math.max(0, beat) * 0.16 * m - tapR) * wLounge +
      (-Math.max(0, beat) * 0.14 * m - tapR * 0.85) * wConsole +
      (-perfKneeHip - Math.max(0, beat) * 0.10 * m - tapR * 0.75) * wPerform;

    const armSwing = charState.isMoving ? Math.sin(charState.walkCycle) * 0.42 : 0;
    const vocalLift = vocalEnergy * 0.18;
    // Extra mild arm & forearm flavor for the 3 additional grooves
    const shLiftL = (gShoulder * Math.max(0, alt) * 0.08 + gChestPop * popBeat * 0.07) * m;
    const shLiftR = (gShoulder * Math.max(0, -alt) * 0.08 + gChestPop * popBeat * 0.07) * m;
    const pocketArm = gPocket * alt * 0.11 * m;
    const chestElbow = gChestPop * popBeat * 0.14 * m;

    leftArm.shoulder.rotation.x =
      ((-armSwing) + (-0.24 - beatBounce * 0.12 - shLiftL + pocketArm) * standingIdle * m) * wWalk +
      (-0.18 - beatBounce * 0.05 * m - shLiftL * 0.6) * wLounge +
      (-0.78 + (beat * 0.12) * m - shLiftL * 0.5 + pocketArm * 0.45) * wConsole +
      (-0.56 - vocalLift + (-beat * 0.14 - pulse * 0.08) * m - shLiftL * 0.8 + pocketArm * 0.6) * wPerform;
    leftArm.shoulder.rotation.z =
      (0.09 + (0.02 + barSway * 0.03 + gShoulder * alt * 0.045) * standingIdle * m) * wWalk +
      (0.24 + gShoulder * alt * 0.03 * m) * wLounge +
      (0.14 + (halfBar * 0.06) * m) * wConsole +
      (0.22 + (barSway * 0.05 + gShoulder * alt * 0.04) * m) * wPerform;
    leftArm.elbow.rotation.x =
      ((-0.14 - Math.max(0, armSwing) * 0.25) + (-0.38 - Math.max(0, beat) * 0.24 - pulse * 0.12) * standingIdle * m - chestElbow * standingIdle) * wWalk +
      (-0.78 - beat * 0.09 * m - chestElbow * 0.55) * wLounge +
      (-0.68 + (-beat * 0.15 - pulse * 0.08) * m - chestElbow * 0.6) * wConsole +
      (-1.05 - vocalLift * 0.6 + (halfBar * 0.18 - pulse * 0.10) * m - chestElbow * 0.7) * wPerform;
    leftArm.elbow.rotation.y =
      (-0.14 * standingIdle * m) * wWalk +
      (-0.22) * wPerform +
      (-0.16) * wConsole;
    leftArm.hand.rotation.x =
      ((-beat * 0.18 - pocketArm * 0.5) * standingIdle * m) * wWalk +
      (-beat * 0.16 * m - pocketArm * 0.35) * wLounge +
      (halfBar * 0.16 * m) * wConsole +
      (beat * 0.20 * m) * wPerform;

    rightArm.shoulder.rotation.x =
      (armSwing + (-0.20 - Math.abs(halfBar) * 0.10 - shLiftR - pocketArm) * standingIdle * m) * wWalk +
      (-0.14 - beatBounce * 0.04 * m - shLiftR * 0.6) * wLounge +
      (-0.82 + (-beat * 0.12) * m - shLiftR * 0.5 - pocketArm * 0.45) * wConsole +
      (-0.36 - vocalLift * 0.8 + (beat * 0.12 - midEnergy * 0.14) * m - shLiftR * 0.8 - pocketArm * 0.6) * wPerform;
    rightArm.shoulder.rotation.z =
      (-0.09 + (-0.02 + barSway * 0.03 + gShoulder * alt * 0.045) * standingIdle * m) * wWalk +
      (-0.22 + gShoulder * alt * 0.03 * m) * wLounge +
      (-0.14 + (halfBar * 0.06) * m) * wConsole +
      (-0.16 - (barSway * 0.04 - gShoulder * alt * 0.04) * m) * wPerform;
    rightArm.elbow.rotation.x =
      ((-0.14 - Math.max(0, -armSwing) * 0.25) + (-0.32 - Math.max(0, -beat) * 0.22 - pulse * 0.10) * standingIdle * m - chestElbow * standingIdle) * wWalk +
      (-0.82 + beat * 0.07 * m - chestElbow * 0.55) * wLounge +
      (-0.65 + (beat * 0.15 - pulse * 0.08) * m - chestElbow * 0.6) * wConsole +
      (-0.78 - vocalLift * 0.5 + (-halfBar * 0.20 - pulse * 0.12) * m - chestElbow * 0.7) * wPerform;
    rightArm.hand.rotation.x =
      ((beat * 0.15 + pocketArm * 0.5) * standingIdle * m) * wWalk +
      (beat * 0.14 * m + pocketArm * 0.35) * wLounge +
      (-halfBar * 0.16 * m) * wConsole +
      (-beat * 0.18 * m) * wPerform;

    if (activeRig.isGlb) {
      // Relax A-pose arms naturally down toward sides & narrow walking stance (esp. AC)
      const armTuck = 0.34 * (wWalk + wPerform * 0.75 + wLounge * 0.5 + wConsole * 0.4);
      leftArm.shoulder.rotation.z -= armTuck;
      rightArm.shoulder.rotation.z += armTuck;
      const legInward = (activeCharId === 'ac' ? 0.085 : 0.065) * wWalk;
      leftLeg.hip.rotation.z -= legInward;
      rightLeg.hip.rotation.z += legInward;
      if (charState.isMoving) {
        // Subtle natural foot toe-off & hip sway during walk
        leftLeg.foot.rotation.x += Math.max(0, Math.sin(charState.walkCycle)) * 0.16 * wWalk;
        rightLeg.foot.rotation.x += Math.max(0, -Math.sin(charState.walkCycle)) * 0.16 * wWalk;
        pelvis.rotation.y += Math.sin(charState.walkCycle) * 0.045 * wWalk;
      }

      const sy = activeRig.group.scale.y || 1;
      const sz = activeRig.group.scale.z || 1;
      if (pelvis.userData.restPos) {
        const dy = (pelvis.position.y - 0.92) / sy;
        const dz = pelvis.position.z / sz;
        pelvis.position.set(
          pelvis.userData.restPos.x,
          pelvis.userData.restPos.y + dy,
          pelvis.userData.restPos.z + dz
        );
      }
      const joints = [
        pelvis,
        spine,
        head,
        leftArm.shoulder,
        leftArm.elbow,
        leftArm.hand,
        rightArm.shoulder,
        rightArm.elbow,
        rightArm.hand,
        leftLeg.hip,
        leftLeg.knee,
        leftLeg.foot,
        rightLeg.hip,
        rightLeg.knee,
        rightLeg.foot,
      ];
      const qChar = new THREE.Quaternion();
      const qLocal = new THREE.Quaternion();
      for (const j of joints) {
        if (!j?.userData?.restQuat) continue;
        qChar.setFromEuler(j.rotation);
        qLocal.copy(j.userData.invRestWorldQuat).multiply(qChar).multiply(j.userData.restWorldQuat);
        j.quaternion.copy(j.userData.restQuat).multiply(qLocal);
      }
    }
  }

  function update(dt, time, telemetry = null) {
    lastAnimTime = time;
    lastTelemetry = telemetry;

    const activePlay = Boolean(
      (telemetry && telemetry.playing) ||
        (telemetry && (telemetry.vocalLevel > 0.02 || telemetry.isPlayingVocal))
    );
    const rawBpm = Number(telemetry?.bpm);
    const bpm = activePlay && Number.isFinite(rawBpm) && rawBpm > 20 ? rawBpm : 96;
    charState.musicBlend += ((activePlay ? 1 : 0) - charState.musicBlend) * Math.min(1, dt * 5.2);
    if (activePlay || charState.musicBlend > 0.01) {
      const beatDelta = dt * (bpm / 60);
      charState.grooveBeats = (charState.grooveBeats + beatDelta) % 64;
      charState.musicPhase = (charState.musicPhase + beatDelta * Math.PI * 2) % (Math.PI * 16);
      // Softly phase-lock to actual audio beatPhase so main studio & car scene never drift off-beat
      if (activePlay && telemetry && Number.isFinite(telemetry.beatPhase)) {
        const targetMod = telemetry.beatPhase * Math.PI * 2;
        const curMod = charState.musicPhase % (Math.PI * 2);
        let diff = targetMod - curMod;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        charState.musicPhase = (charState.musicPhase + diff * Math.min(1, dt * 6.0) + Math.PI * 16) % (Math.PI * 16);
      }
    }

    if (charState.rideActive || charState.skateActive) {
      charState.blinkTimer -= dt;
      if (charState.blinkTimer <= 0) {
        charState.blinkProgress += dt * 7.5;
        if (charState.blinkProgress >= Math.PI) {
          charState.blinkProgress = 0;
          charState.blinkTimer = 2.4 + (time % 2.5);
        }
        const blinkAmt = Math.sin(charState.blinkProgress);
        activeRig.eyelids.forEach((lid) => {
          lid.rotation.x = THREE.MathUtils.lerp(-0.75, 0.08, blinkAmt);
        });
      }
      applyPoses(time, telemetry);
      return;
    }

    if (charState.waypoints.length > 0) {
      const wp = charState.waypoints[0];
      const dx = wp.x - root.position.x;
      const dz = wp.z - root.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.08) {
        root.position.x = wp.x;
        root.position.z = wp.z;
        root.position.y = getFloorY(wp.x, wp.z);
        charState.waypoints.shift();
        if (charState.waypoints.length === 0) {
          charState.isMoving = false;
          charState.mode = charState.targetMode;
          updateHeadphonesVisibility();
        }
      } else {
        const moveStep = Math.min(dist, charState.walkSpeed * dt);
        const stepTargetX = root.position.x + (dx / dist) * moveStep;
        const stepTargetZ = root.position.z + (dz / dist) * moveStep;

        if (wp.dock) {
          root.position.x = stepTargetX;
          root.position.z = stepTargetZ;
          root.position.y = getFloorY(stepTargetX, stepTargetZ);
        } else {
          const [nx, nz] = moveWithCollision(
            root.position.x,
            root.position.z,
            stepTargetX,
            stepTargetZ,
            CHAR_RADIUS
          );
          const moved = Math.hypot(nx - root.position.x, nz - root.position.z);
          root.position.x = nx;
          root.position.z = nz;
          root.position.y = getFloorY(nx, nz);
          if (moved < 1e-4 && moveStep > 0.004) {
            charState.waypoints.shift();
            if (charState.waypoints.length === 0) {
              charState.isMoving = false;
              charState.mode = charState.targetMode;
              updateHeadphonesVisibility();
            }
          }
        }

        const targetYaw = Math.atan2(dx, dz);
        const yawDiff = normalizeAngle(targetYaw - root.rotation.y);
        root.rotation.y = normalizeAngle(root.rotation.y + yawDiff * Math.min(1, dt * 10));
        charState.isMoving = charState.waypoints.length > 0 || dist >= 0.08;
      }
    } else if (charState.mode !== 'walk') {
      const yawDiff = normalizeAngle(charState.finalRotY - root.rotation.y);
      root.rotation.y = normalizeAngle(root.rotation.y + yawDiff * Math.min(1, dt * 9));
    }

    const blendRate = Math.min(1, dt * 6.5);
    for (const m of ['lounge', 'perform', 'console', 'ar', 'hvDesk', 'hvCouch']) {
      const target = charState.mode === m ? 1 : 0;
      charState.poseBlend[m] += (target - charState.poseBlend[m]) * blendRate;
    }
    updateHeadphonesVisibility();

    if (charState.isMoving) {
      charState.walkCycle += dt * 7.8;
    }

    charState.blinkTimer -= dt;
    if (charState.blinkTimer <= 0) {
      charState.blinkProgress += dt * 7.5;
      if (charState.blinkProgress >= Math.PI) {
        charState.blinkProgress = 0;
        charState.blinkTimer = 2.4 + (time % 2.5);
      }
      const blinkAmt = Math.sin(charState.blinkProgress);
      activeRig.eyelids.forEach((lid) => {
        lid.rotation.x = THREE.MathUtils.lerp(-0.75, 0.08, blinkAmt);
      });
    }

    applyPoses(time, telemetry);
  }

  return {
    group: root,
    setCharacter,
    getCharacterId: () => activeCharId,
    registerCustomAvatar,
    removeCustomAvatar,
    updateAvatarColor,
    getAvatarProfiles,
    getCustomAvatarConfig,
    addCharacter: (descriptor, { activate = false } = {}) => {
      const entry = registerCharacter(descriptor);
      if (activate) setCharacter(entry.id);
      return entry;
    },
    getProfiles: getCharacterProfiles,
    getRigStats: () => getRigStats(activeRig),
    setMode,
    setRideMode: (active, { steer = 0 } = {}) => {
      const next = Boolean(active);
      if (next && !charState.rideActive) {
        charState.rideSaved = {
          pos: root.position.clone(),
          rot: root.rotation.clone(),
          rotY: root.rotation.y,
          scale: root.scale.clone(),
          mode: charState.mode,
          targetMode: charState.targetMode,
          finalRotY: charState.finalRotY,
          waypoints: charState.waypoints.slice(),
          isMoving: charState.isMoving,
          poseBlend: { ...charState.poseBlend },
        };
        charState.rideActive = true;
        charState.rideSteer = steer;
        charState.waypoints = [];
        charState.isMoving = false;
        activeRig.headHeadphones.visible = false;
        activeRig.neckHeadphones.visible = false;
        applyHeadVisibility();
        applyPoses(lastAnimTime, lastTelemetry);
      } else if (!next && charState.rideActive) {
        charState.rideActive = false;
        charState.rideHeadVisible = true;
        charState.rideSteer = 0;
        applyHeadVisibility();
        if (charState.rideSaved) {
          root.position.copy(charState.rideSaved.pos);
          root.rotation.set(
            charState.rideSaved.rot ? charState.rideSaved.rot.x : 0,
            charState.rideSaved.rotY,
            charState.rideSaved.rot ? charState.rideSaved.rot.z : 0
          );
          if (charState.rideSaved.scale) root.scale.copy(charState.rideSaved.scale);
          charState.mode = charState.rideSaved.mode;
          charState.targetMode = charState.rideSaved.targetMode;
          charState.finalRotY = charState.rideSaved.finalRotY;
          charState.waypoints = charState.rideSaved.waypoints;
          charState.isMoving = charState.rideSaved.isMoving;
          Object.assign(charState.poseBlend, charState.rideSaved.poseBlend);
          charState.rideSaved = null;
        } else {
          root.rotation.x = 0;
          root.rotation.z = 0;
        }
        updateHeadphonesVisibility();
        applyPoses(lastAnimTime, lastTelemetry);
      } else if (next) {
        charState.rideSteer = steer;
      }
    },
    setRideSteer: (steer, gripInfo = null) => {
      charState.rideSteer = steer || 0;
      if (gripInfo) {
        if (!charState.rideGripInfo) {
          charState.rideGripInfo = {
            pos: new THREE.Vector3(),
            right: new THREE.Vector3(),
            up: new THREE.Vector3(),
            forward: new THREE.Vector3(),
          };
        }
        charState.rideGripInfo.pos.copy(gripInfo.pos);
        charState.rideGripInfo.right.copy(gripInfo.right);
        charState.rideGripInfo.up.copy(gripInfo.up);
        charState.rideGripInfo.forward.copy(gripInfo.forward);
      } else {
        charState.rideGripInfo = null;
      }
    },
    setHeadVisible: (visible) => {
      charState.rideHeadVisible = Boolean(visible);
      applyHeadVisibility();
    },
    isRideActive: () => charState.rideActive,
    setSkateMode: (active) => {
      const next = Boolean(active);
      if (next && !charState.skateActive) {
        charState.skateSaved = {
          pos: root.position.clone(),
          rot: root.rotation.clone(),
          rotY: root.rotation.y,
          scale: root.scale.clone(),
          mode: charState.mode,
          targetMode: charState.targetMode,
          finalRotY: charState.finalRotY,
          waypoints: charState.waypoints.slice(),
          isMoving: charState.isMoving,
          poseBlend: { ...charState.poseBlend },
        };
        charState.skateActive = true;
        charState.waypoints = [];
        charState.isMoving = false;
        syncSkatesVisibility();
        updateHeadphonesVisibility();
        applyHeadVisibility();
        applyPoses(lastAnimTime, lastTelemetry);
      } else if (!next && charState.skateActive) {
        charState.skateActive = false;
        charState.skatePose = null;
        charState.rideHeadVisible = true;
        syncSkatesVisibility();
        applyHeadVisibility();
        if (charState.skateSaved) {
          root.position.copy(charState.skateSaved.pos);
          root.rotation.set(
            charState.skateSaved.rot ? charState.skateSaved.rot.x : 0,
            charState.skateSaved.rotY,
            charState.skateSaved.rot ? charState.skateSaved.rot.z : 0
          );
          if (charState.skateSaved.scale) root.scale.copy(charState.skateSaved.scale);
          charState.mode = charState.skateSaved.mode;
          charState.targetMode = charState.skateSaved.targetMode;
          charState.finalRotY = charState.skateSaved.finalRotY;
          charState.waypoints = charState.skateSaved.waypoints;
          charState.isMoving = charState.skateSaved.isMoving;
          Object.assign(charState.poseBlend, charState.skateSaved.poseBlend);
          charState.skateSaved = null;
        } else {
          root.rotation.x = 0;
          root.rotation.z = 0;
        }
        updateHeadphonesVisibility();
        applyPoses(lastAnimTime, lastTelemetry);
      }
    },
    setSkatePose: (pose) => {
      charState.skatePose = pose || null;
    },
    isSkateActive: () => charState.skateActive,
    walkTo,
    moveByDirection,
    update,
    isNearBoothDoor,
    isInBooth,
    isInHvLab: () => isInsideHvLab(root.position.x, root.position.z),
    getMode: () => charState.targetMode,
    getActivePose: () => charState.mode,
    isMoving: () => charState.isMoving,
    isSeatedAtConsole: () => charState.mode === 'console' || charState.poseBlend.console > 0.65,
    isSeatedAtAr: () => charState.mode === 'ar' || charState.poseBlend.ar > 0.65,
    isSeatedAtHvDesk: () => charState.mode === 'hvDesk' || charState.poseBlend.hvDesk > 0.65,
    isSeatedAtHvCouch: () => charState.mode === 'hvCouch' || charState.poseBlend.hvCouch > 0.65,
    getPosition: () => root.position,
    getRotationY: () => root.rotation.y,
    getHeadWorldPosition: (out = new THREE.Vector3()) => activeRig.head.getWorldPosition(out),
    isReady: () => Boolean(rigs.get(activeCharId)?.isGlb || missingGlbIds.has(activeCharId)),
    whenReady: () => (pendingGlbLoads.has(activeCharId) ? pendingGlbLoads.get(activeCharId) : initialGlbReady),
  };
}
