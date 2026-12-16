import * as THREE from 'three';
import { HV_LAB } from './studioNav.js';

// =============================================================================
// HV LAB — dedicated luxury listening & mastering suite south of the main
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
    ctx.fillStyle = '#06080c';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = sub
      ? '800 132px "Helvetica Neue", Arial, sans-serif'
      : '800 180px "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = '#38d9f5';
    ctx.shadowBlur = 32;
    ctx.fillStyle = '#d4f7ff';
    ctx.fillText(label, w / 2, sub ? h * 0.42 : h / 2 + 6);
    if (sub) {
      ctx.shadowColor = '#e6b85c';
      ctx.shadowBlur = 16;
      ctx.font = '700 44px "Helvetica Neue", Arial, sans-serif';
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
    bg.addColorStop(0, '#1e2026');
    bg.addColorStop(1, '#0c0d10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const gold = ctx.createLinearGradient(160, 140, 860, 880);
    gold.addColorStop(0, '#fff2b2');
    gold.addColorStop(0.28, '#e8bf60');
    gold.addColorStop(0.55, '#b8872b');
    gold.addColorStop(0.78, '#f5d47a');
    gold.addColorStop(1, '#9c6e1e');

    ctx.strokeStyle = gold;
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.arc(cx, cy, 370, 0, Math.PI * 2);
    ctx.stroke();

    // Stylized double-bar H
    ctx.fillStyle = gold;
    ctx.fillRect(cx - 210, cy - 230, 68, 460);
    ctx.fillRect(cx + 100, cy - 260, 68, 520);
    ctx.fillRect(cx - 150, cy - 88, 260, 56);
    ctx.fillRect(cx - 150, cy + 28, 260, 56);

    // Eighth note on right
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

function monitorTexture(title, sub, accent) {
  return makeTex(768, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a131c');
    g.addColorStop(1, '#04070b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Top accent bar
    const barGrad = ctx.createLinearGradient(0, 0, w, 0);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(0.55, '#f0ca72');
    barGrad.addColorStop(1, accent);
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 0, w, 7);

    // Subtle grid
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

    ctx.textAlign = 'left';
    ctx.font = '800 44px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#eef8fc';
    ctx.fillText(title, 36, 86);
    ctx.font = '500 23px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#d4b26a';
    ctx.fillText(sub, 36, 126);

    // Dual-layer mastering waveform + spectrum bars
    for (let i = 0; i < 36; i++) {
      const bx = 42 + i * 19;
      const bh = 24 + Math.abs(Math.sin(i * 0.42) * Math.cos(i * 0.17)) * 120;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(240, 202, 114, 0.35)' : 'rgba(56, 217, 245, 0.28)';
      ctx.fillRect(bx, h - 34 - bh, 11, bh);
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = 36; x < w - 36; x += 4) {
      const y = 258 + Math.sin(x * 0.045) * 38 * Math.cos(x * 0.012) + Math.sin(x * 0.16) * 10;
      if (x === 36) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
}

function analyzerTexture() {
  return makeTex(384, 512, (ctx, w, h) => {
    ctx.fillStyle = '#070c12';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f0ca72';
    ctx.fillRect(0, 0, w, 6);
    ctx.font = '700 26px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#d7f4ff';
    ctx.fillText('MASTERING METERS', 24, 50);
    ctx.font = '600 18px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#e5be69';
    ctx.fillText('LUFS  -8.4   TP  -0.3 dB', 24, 84);

    // Stereo LED meter columns
    const cols = [44, 108, 198, 262];
    const heights = [18, 17, 15, 16];
    for (let c = 0; c < cols.length; c++) {
      for (let seg = 0; seg < 22; seg++) {
        const y = h - 42 - seg * 16;
        const lit = seg < heights[c];
        let col = '#2ee6a6';
        if (seg >= 17) col = '#ef5944';
        else if (seg >= 13) col = '#f0ca72';
        ctx.fillStyle = lit ? col : 'rgba(255,255,255,0.08)';
        ctx.fillRect(cols[c], y, 44, 11);
      }
    }
  });
}

function rackFaceplateTexture(label, accent = '#f0ca72') {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#12151b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    // Dual amber analog VU meters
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
      // Needle
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx + 59, 98);
      ctx.lineTo(mx + 59 + (i === 0 ? 22 : 14), 46);
      ctx.stroke();
    }

    // Label & status LEDs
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
    ctx.fillStyle = '#0d0f13';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = isGold ? '#d4a64a' : '#cfd8e3';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Metallic vinyl disc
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

    // Subtle vinyl grooves
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5;
    for (let r = 68; r < 168; r += 8) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center label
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

    // Engraved nameplate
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
    ctx.fillStyle = '#151c26';
    ctx.fillRect(0, 0, w, h);
    // Subtle weave noise
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }
    // Gold inlaid double border
    ctx.strokeStyle = 'rgba(226, 184, 87, 0.55)';
    ctx.lineWidth = 8;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.strokeStyle = 'rgba(56, 217, 245, 0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(38, 38, w - 76, h - 76);

    // Subtle geometric center ring
    ctx.strokeStyle = 'rgba(226, 184, 87, 0.22)';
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
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const iw = maxX - minX;
  const id = maxZ - minZ;

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.01,
    color: 0x525964,
    roughness: 0.88,
    metalness: 0.06,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.50,
    metalness: 0.05,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.oakFloor.map,
    roughnessMap: textures.oakFloor.roughnessMap,
    bumpMap: textures.oakFloor.bumpMap,
    bumpScale: 0.005,
    color: 0x766e65,
    roughness: 0.44,
    metalness: 0.06,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.34, metalness: 0.88 });
  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe2b857,
    roughness: 0.22,
    metalness: 0.94,
    emissive: new THREE.Color('#4a3208'),
    emissiveIntensity: 0.25,
  });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: new THREE.Color('#f0be52'),
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });
  const cyanTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38d9f5,
    emissive: new THREE.Color('#38d9f5'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.95, metalness: 0.02 });
  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    color: 0x19222e,
    roughness: 0.94,
  });
  const blackLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.blackLeather.map,
    roughnessMap: textures.blackLeather.roughnessMap,
    bumpMap: textures.blackLeather.bumpMap,
    bumpScale: 0.005,
    roughness: 0.46,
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

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), concreteMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, H, cz);
  group.add(ceiling);

  // West, East, South walls
  add(new THREE.BoxGeometry(0.22, H, id + 0.44), concreteMat, minX - 0.11, H / 2, cz);
  add(new THREE.BoxGeometry(0.22, H, id + 0.44), concreteMat, maxX + 0.11, H / 2, cz);
  add(new THREE.BoxGeometry(iw + 0.44, H, 0.22), concreteMat, cx, H / 2, maxZ + 0.11);

  // Ceiling architectural LED strips (cyan outer + warm gold inner accent)
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xc2f5ff,
    emissive: new THREE.Color('#38d9f5'),
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  add(new THREE.BoxGeometry(0.09, 0.04, id - 0.65), ledMat, minX + 0.42, H - 0.03, cz);
  add(new THREE.BoxGeometry(0.09, 0.04, id - 0.65), ledMat, maxX - 0.42, H - 0.03, cz);
  add(new THREE.BoxGeometry(iw - 1.2, 0.03, 0.06), goldGlowMat, cx, H - 0.03, maxZ - 0.45);

  // Recessed floor/baseboard warm-gold cove LED strips along south wall & under desk
  add(new THREE.BoxGeometry(iw - 0.36, 0.025, 0.025), goldGlowMat, cx, 0.04, maxZ - 0.04);
  add(new THREE.BoxGeometry(0.025, 0.025, id - 0.4), cyanTrimMat, minX + 0.03, 0.04, cz);
  add(new THREE.BoxGeometry(0.025, 0.025, id - 0.4), cyanTrimMat, maxX - 0.03, 0.04, cz);

  // ---- Portal frame & HV LAB plaque (main-room side) -----------------------
  const doorCx = (doorX0 + doorX1) / 2;
  const doorW = doorX1 - doorX0;
  const wallMidZ = wallZ + wallT / 2;
  add(new THREE.BoxGeometry(0.055, doorH, wallT + 0.05), steelMat, doorX0 + 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(0.055, doorH, wallT + 0.05), steelMat, doorX1 - 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(doorW, 0.055, wallT + 0.05), steelMat, doorCx, doorH - 0.025, wallMidZ);
  // Gold & cyan portal trim
  add(new THREE.BoxGeometry(doorW - 0.08, 0.022, 0.022), goldGlowMat, doorCx, doorH - 0.05, wallZ - 0.012);
  add(new THREE.BoxGeometry(0.018, doorH - 0.12, 0.018), cyanTrimMat, doorX0 + 0.055, doorH / 2 - 0.03, wallZ - 0.01);
  add(new THREE.BoxGeometry(0.018, doorH - 0.12, 0.018), cyanTrimMat, doorX1 - 0.055, doorH / 2 - 0.03, wallZ - 0.01);

  const signTex = hvSignTexture('HV LAB');
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 1.5,
  });
  // Plaque above portal facing main studio (-Z)
  const portalPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.31), signMat);
  portalPlaque.rotation.y = Math.PI;
  portalPlaque.position.set(doorCx, doorH + 0.30, wallZ - 0.015);
  group.add(portalPlaque);

  // ---- South wall: walnut slats + BIG GOLDEN HV LOGO EMBLEM ----------------
  for (let x = minX + 0.2; x < maxX - 0.15; x += 0.14) {
    add(new THREE.BoxGeometry(0.07, 3.35, 0.05), walnutMat, x, 1.78, maxZ - 0.03);
  }

  // Hero Big Golden Logo Emblem (uses ./icon-512.png app logo with crisp fallback)
  const emblemGroup = new THREE.Group();
  emblemGroup.name = 'HvLabHeroEmblem';
  emblemGroup.position.set(cx, 2.58, maxZ - 0.10);
  group.add(emblemGroup);

  const emblemFallbackTex = createFallbackEmblemTexture();
  const emblemFaceMat = new THREE.MeshStandardMaterial({
    map: emblemFallbackTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: emblemFallbackTex,
    emissiveIntensity: 0.42,
    roughness: 0.26,
    metalness: 0.55,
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

  // Heavy dark anodized medallion drum
  const emblemDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.71, 0.07, 64), steelMat);
  emblemDrum.rotation.x = Math.PI / 2;
  emblemDrum.position.z = 0.01;
  emblemGroup.add(emblemDrum);

  // Circular front face showing the big golden HV emblem facing -Z
  const emblemFace = new THREE.Mesh(new THREE.CircleGeometry(0.65, 64), emblemFaceMat);
  emblemFace.rotation.y = Math.PI;
  emblemFace.position.z = -0.027;
  emblemGroup.add(emblemFace);

  // Thick machined brushed-gold outer bezel ring
  const emblemBezel = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.034, 20, 72), brushedGoldMat);
  emblemBezel.position.z = -0.024;
  emblemGroup.add(emblemBezel);

  // Backlit golden halo ring behind the medallion
  const emblemHaloMat = new THREE.MeshStandardMaterial({
    color: 0xffdf8c,
    emissive: new THREE.Color('#f4c458'),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const emblemHalo = new THREE.Mesh(new THREE.TorusGeometry(0.725, 0.018, 16, 72), emblemHaloMat);
  emblemHalo.position.z = 0.035;
  emblemGroup.add(emblemHalo);

  // Sleek HV LAB nameplate below the hero emblem
  const subSignTex = hvSignTexture('HV LAB', 'MASTERING & ARCHIVE');
  const subSignMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: subSignTex,
    emissiveIntensity: 1.35,
  });
  const subSign = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.36), subSignMat);
  subSign.rotation.y = Math.PI;
  subSign.position.set(cx, 1.68, maxZ - 0.07);
  group.add(subSign);

  // Brass track spotlights aimed at the hero emblem
  for (const sx of [-0.65, 0.65]) {
    add(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 16), brushedGoldMat, cx + sx, H - 0.14, maxZ - 0.65);
  }

  // ---- Corner Acoustic Bass Traps with Gold LED Accent Strips --------------
  for (const side of [-1, 1]) {
    const bx = side < 0 ? minX + 0.16 : maxX - 0.16;
    const trap = add(new THREE.BoxGeometry(0.32, 3.2, 0.32), fabricMat, bx, 1.65, maxZ - 0.16);
    trap.rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(0.022, 3.1, 0.022), goldGlowMat, bx - side * 0.11, 1.65, maxZ - 0.28);
  }

  // ---- Acoustic panels + Gold & Platinum Record Plaques on Side Walls ------
  for (let i = 0; i < 3; i++) {
    const pz = minZ + 0.78 + i * 1.18;
    add(new THREE.BoxGeometry(0.07, 1.48, 0.86), fabricMat, minX + 0.04, 2.02, pz);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, minX + 0.075, 2.02, pz - 0.43);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, minX + 0.075, 2.02, pz + 0.43);

    add(new THREE.BoxGeometry(0.07, 1.48, 0.86), fabricMat, maxX - 0.04, 2.02, pz);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, maxX - 0.075, 2.02, pz - 0.43);
    add(new THREE.BoxGeometry(0.015, 1.50, 0.02), brushedGoldMat, maxX - 0.075, 2.02, pz + 0.43);
  }

  // Framed RIAA-style Gold & Platinum Record Awards mounted cleanly on side walls
  const plaques = [
    { x: minX + 0.085, z: minZ + 1.37, rotY: Math.PI / 2, title: 'HV MUSIC', sub: 'PLATINUM EDITION', gold: false },
    { x: minX + 0.085, z: minZ + 2.55, rotY: Math.PI / 2, title: 'HV LAB VOL. 1', sub: 'GOLD CERTIFIED', gold: true },
    { x: maxX - 0.085, z: minZ + 1.37, rotY: -Math.PI / 2, title: 'STUDIO 05', sub: 'GOLD CERTIFIED', gold: true },
    { x: maxX - 0.085, z: minZ + 2.55, rotY: -Math.PI / 2, title: 'NIGHT SESSIONS', sub: 'PLATINUM AWARD', gold: false },
  ];
  plaques.forEach((p) => {
    const pMat = new THREE.MeshStandardMaterial({
      map: recordPlaqueTexture(p.title, p.sub, p.gold),
      roughness: 0.25,
      metalness: 0.4,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.60, 0.03), steelMat);
    frame.position.set(p.x, 2.15, p.z);
    frame.rotation.y = p.rotY;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56), pMat);
    face.position.z = 0.017;
    frame.add(face);
    group.add(frame);
  });

  // ---- HV Listening & Mastering Desk (south end, facing +Z) ----------------
  const deskX = cx;
  const deskZ = 7.35;
  add(new THREE.BoxGeometry(2.24, 0.06, 0.92), walnutMat, deskX, 0.76, deskZ);
  // Subtle gold inlay trim along desk front edge
  add(new THREE.BoxGeometry(2.24, 0.014, 0.014), brushedGoldMat, deskX, 0.785, deskZ - 0.46);
  // Under-desk cyan ambient LED bar
  add(new THREE.BoxGeometry(1.96, 0.016, 0.016), cyanTrimMat, deskX, 0.72, deskZ - 0.42);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.8), steelMat, deskX - 1.02, 0.37, deskZ);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.8), steelMat, deskX + 1.02, 0.37, deskZ);
  add(new THREE.BoxGeometry(2.05, 0.46, 0.03), steelMat, deskX, 0.48, deskZ + 0.38);

  const monitors = [];
  // Main ultrawide mastering monitor
  const monFrame = add(new THREE.BoxGeometry(1.12, 0.56, 0.04), steelMat, deskX - 0.14, 1.24, deskZ + 0.18);
  const monMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: monitorTexture('HV CATALOG · LAB', '45 Original HV Music Tracks · Mastering Suite', '#38d9f5'),
    emissiveIntensity: 1.25,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.50), monMat);
  scr.rotation.y = Math.PI;
  scr.position.set(0, 0, -0.022);
  monFrame.add(scr);
  add(new THREE.BoxGeometry(0.06, 0.42, 0.06), steelMat, deskX - 0.14, 0.98, deskZ + 0.20);
  monitors.push(monMat);

  // Side vertical mastering meter monitor (angled toward producer)
  const sideMonFrame = add(new THREE.BoxGeometry(0.38, 0.50, 0.035), steelMat, deskX + 0.68, 1.22, deskZ + 0.10);
  sideMonFrame.rotation.y = -0.34;
  const sideMonMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: analyzerTexture(),
    emissiveIntensity: 1.2,
  });
  const sideScr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), sideMonMat);
  sideScr.rotation.y = Math.PI;
  sideScr.position.set(0, 0, -0.02);
  sideMonFrame.add(sideScr);
  add(new THREE.BoxGeometry(0.045, 0.38, 0.045), steelMat, deskX + 0.68, 0.96, deskZ + 0.12);
  monitors.push(sideMonMat);

  // Dual Angled Desktop 19" Outboard Mastering Racks (left & right corners of desk)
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
  makeOutboardRack(deskX - 0.84, 'TUBE COMP', 0.28);
  makeOutboardRack(deskX + 0.84, 'MASTER EQ', -0.28);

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

  // Machined Gold & Matte-Black Studio Headphone Stand + Headphones (right desk)
  const hpX = deskX + 0.56;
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

  // Matte-black HV Studio Tumbler (left desk)
  add(new THREE.CylinderGeometry(0.036, 0.03, 0.14, 20), steelMat, deskX - 0.62, 0.86, deskZ - 0.24);
  add(new THREE.TorusGeometry(0.036, 0.004, 10, 20), brushedGoldMat, deskX - 0.62, 0.925, deskZ - 0.24).rotation.x = Math.PI / 2;

  // ---- Studio Reference Monitors (L & R) with Gold Trim & Woofer Rings -----
  const wooferMeshes = [];
  const speaker = (x) => {
    add(new THREE.BoxGeometry(0.48, 1.12, 0.44), steelMat, x, 0.56, deskZ + 0.12);
    // Gold top & bottom accent bands
    add(new THREE.BoxGeometry(0.49, 0.014, 0.45), brushedGoldMat, x, 1.115, deskZ + 0.12);
    add(new THREE.BoxGeometry(0.49, 0.018, 0.45), brushedGoldMat, x, 0.02, deskZ + 0.12);
    const woofer = add(new THREE.CylinderGeometry(0.145, 0.145, 0.03, 28), feltMat, x, 0.42, deskZ - 0.105);
    woofer.rotation.x = Math.PI / 2;
    wooferMeshes.push(woofer);
    const wooferRing = add(new THREE.TorusGeometry(0.152, 0.011, 12, 32), brushedGoldMat, x, 0.42, deskZ - 0.112);
    wooferRing.rotation.y = Math.PI;
    const tweeter = add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), cyanTrimMat, x, 0.82, deskZ - 0.105);
    tweeter.rotation.x = Math.PI / 2;
  };
  speaker(deskX - 1.48);
  speaker(deskX + 1.48);

  // ---- Custom Woven HV Lab Rug with Gold Inlay Border ----------------------
  const rugMat = new THREE.MeshStandardMaterial({
    map: hvRugTexture(),
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    roughness: 0.92,
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.3), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(cx, 0.006, 6.05);
  group.add(rug);

  // ---- Producer Chair facing +Z toward the desk ----------------------------
  const hvChair = new THREE.Group();
  hvChair.name = 'HvLabChair';
  hvChair.position.set(deskX, 0, 6.42);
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

  // ---- Lighting ------------------------------------------------------------
  const mainLight = new THREE.PointLight(0x9be8ff, 46, 11, 1.6);
  mainLight.position.set(cx, 3.25, cz);
  group.add(mainLight);

  const emblemSpotLight = new THREE.PointLight(0xffe0a0, 44, 7.5, 1.5);
  emblemSpotLight.position.set(cx, 3.15, maxZ - 0.95);
  group.add(emblemSpotLight);

  const warmFill = new THREE.PointLight(0xffd2a6, 30, 9, 1.7);
  warmFill.position.set(cx, 2.35, 5.25);
  group.add(warmFill);

  function update(time, { dt = 0.016, telemetry = null, characterInHvLab = false } = {}) {
    const playing = Boolean(telemetry && telemetry.activated && telemetry.playing);
    const beat = playing ? telemetry.beatPulse || 0 : 0;
    const step = playing ? telemetry.stepIndex || 0 : 0;

    signMat.emissiveIntensity = 1.45 + beat * 0.75;
    subSignMat.emissiveIntensity = 1.25 + beat * 0.65;
    emblemHaloMat.emissiveIntensity = 1.75 + beat * 1.15 + Math.sin(time * 1.6) * 0.15;
    emblemFaceMat.emissiveIntensity = 0.40 + beat * 0.22;

    monitors.forEach((m) => {
      m.emissiveIntensity = 1.2 + beat * 0.35;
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

    const targetChairZ = characterInHvLab ? 6.50 : 6.42;
    const targetChairRot = characterInHvLab ? 0 : 0.12;
    hvChair.position.z = THREE.MathUtils.lerp(hvChair.position.z, targetChairZ, Math.min(1, dt * 7));
    hvChair.rotation.y = THREE.MathUtils.lerp(hvChair.rotation.y, targetChairRot, Math.min(1, dt * 7));
  }

  return {
    group,
    floor,
    update,
  };
}
