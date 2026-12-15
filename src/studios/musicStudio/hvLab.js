import * as THREE from 'three';
import { HV_LAB } from './studioNav.js';

// =============================================================================
// HV LAB — dedicated listening & mastering room south of the main studio,
// entered through an open architectural portal in the back wall.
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

function hvSignTexture() {
  return makeTex(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 185px "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = '#38d9f5';
    ctx.shadowBlur = 36;
    ctx.fillStyle = '#bff4ff';
    ctx.fillText('HV LAB', w / 2, h / 2 + 6);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 6;
    roundRect(ctx, 14, 14, w - 28, h - 28, 36);
    ctx.stroke();
  });
}

function monitorTexture(title, sub, accent) {
  return makeTex(640, 360, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#09121a');
    g.addColorStop(1, '#04070b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 6);
    ctx.textAlign = 'left';
    ctx.font = '700 42px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#eaf6fa';
    ctx.fillText(title, 36, 94);
    ctx.font = '400 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#8aa0b0';
    ctx.fillText(sub, 36, 138);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 36; x < w - 36; x += 4) {
      const y = 248 + Math.sin(x * 0.05) * 34 * Math.cos(x * 0.013) + Math.sin(x * 0.17) * 9;
      if (x === 36) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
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
    color: 0x5c636e,
    roughness: 0.88,
    metalness: 0.05,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.54,
    metalness: 0.04,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.oakFloor.map,
    roughnessMap: textures.oakFloor.roughnessMap,
    bumpMap: textures.oakFloor.bumpMap,
    bumpScale: 0.005,
    color: 0x7e766d,
    roughness: 0.48,
    metalness: 0.05,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.36, metalness: 0.88 });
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
    color: 0x1b2430,
    roughness: 0.94,
  });
  const blackLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.blackLeather.map,
    roughnessMap: textures.blackLeather.roughnessMap,
    bumpMap: textures.blackLeather.bumpMap,
    bumpScale: 0.005,
    roughness: 0.48,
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

  // Ceiling LED strips
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xc2f5ff,
    emissive: new THREE.Color('#38d9f5'),
    emissiveIntensity: 1.8,
    roughness: 0.3,
  });
  add(new THREE.BoxGeometry(0.10, 0.04, id - 0.7), ledMat, minX + 0.45, H - 0.03, cz);
  add(new THREE.BoxGeometry(0.10, 0.04, id - 0.7), ledMat, maxX - 0.45, H - 0.03, cz);

  // ---- Portal frame & HV LAB plaque (main-room side) -----------------------
  const doorCx = (doorX0 + doorX1) / 2;
  const doorW = doorX1 - doorX0;
  const wallMidZ = wallZ + wallT / 2;
  add(new THREE.BoxGeometry(0.05, doorH, wallT + 0.04), steelMat, doorX0 + 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(0.05, doorH, wallT + 0.04), steelMat, doorX1 - 0.025, doorH / 2, wallMidZ);
  add(new THREE.BoxGeometry(doorW, 0.05, wallT + 0.04), steelMat, doorCx, doorH - 0.025, wallMidZ);
  // Subtle cyan portal strip
  add(new THREE.BoxGeometry(doorW - 0.1, 0.02, 0.02), cyanTrimMat, doorCx, doorH - 0.05, wallZ - 0.01);

  const signTex = hvSignTexture();
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 1.5,
  });
  // Plaque above portal facing main studio (-Z)
  const portalPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.30), signMat);
  portalPlaque.rotation.y = Math.PI;
  portalPlaque.position.set(doorCx, doorH + 0.30, wallZ - 0.015);
  group.add(portalPlaque);

  // ---- South wall: walnut slats + HV LAB neon sign -------------------------
  for (let x = minX + 0.2; x < maxX - 0.15; x += 0.14) {
    add(new THREE.BoxGeometry(0.07, 3.1, 0.05), walnutMat, x, 1.7, maxZ - 0.03);
  }
  const backSign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.66), signMat);
  backSign.rotation.y = Math.PI;
  backSign.position.set(cx, 2.72, maxZ - 0.07);
  group.add(backSign);

  // ---- Acoustic panels on side walls ---------------------------------------
  for (let i = 0; i < 3; i++) {
    add(new THREE.BoxGeometry(0.07, 1.5, 0.9), fabricMat, minX + 0.04, 2.05, minZ + 0.8 + i * 1.15);
    add(new THREE.BoxGeometry(0.07, 1.5, 0.9), fabricMat, maxX - 0.04, 2.05, minZ + 0.8 + i * 1.15);
  }

  // ---- HV Listening Desk, Monitors, Speakers (at south end, facing +Z) -----
  const deskX = cx;
  const deskZ = 7.35;
  add(new THREE.BoxGeometry(2.2, 0.06, 0.9), walnutMat, deskX, 0.76, deskZ);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.8), steelMat, deskX - 1.0, 0.37, deskZ);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.8), steelMat, deskX + 1.0, 0.37, deskZ);
  add(new THREE.BoxGeometry(2.05, 0.46, 0.03), steelMat, deskX, 0.48, deskZ + 0.38);

  const monitors = [];
  const monFrame = add(new THREE.BoxGeometry(1.05, 0.56, 0.04), steelMat, deskX, 1.24, deskZ + 0.16);
  const monMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: monitorTexture('HV CATALOG · LAB', '45 Original Troy Hill Tracks', '#38d9f5'),
    emissiveIntensity: 1.25,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.5), monMat);
  scr.rotation.y = Math.PI;
  scr.position.set(0, 0, -0.022);
  monFrame.add(scr);
  add(new THREE.BoxGeometry(0.06, 0.42, 0.06), steelMat, deskX, 0.98, deskZ + 0.18);
  monitors.push(monMat);

  // Desk controller & pad
  add(new THREE.BoxGeometry(0.7, 0.03, 0.32), steelMat, deskX, 0.805, deskZ - 0.16);
  add(new THREE.BoxGeometry(0.55, 0.01, 0.24), feltMat, deskX, 0.822, deskZ - 0.16);

  // Studio Reference Monitors (L & R)
  const speaker = (x) => {
    add(new THREE.BoxGeometry(0.46, 1.08, 0.42), steelMat, x, 0.54, deskZ + 0.12);
    const woofer = add(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 28), feltMat, x, 0.42, deskZ - 0.1);
    woofer.rotation.x = Math.PI / 2;
    const tweeter = add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), cyanTrimMat, x, 0.80, deskZ - 0.1);
    tweeter.rotation.x = Math.PI / 2;
  };
  speaker(deskX - 1.48);
  speaker(deskX + 1.48);

  // Rug under listening zone
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.2), fabricMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(cx, 0.006, 6.05);
  group.add(rug);

  // Producer chair facing +Z toward the desk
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
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.38, 14), steelMat);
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

  // ---- Lighting -----------------------------------------------------------------
  const mainLight = new THREE.PointLight(0x9be8ff, 52, 11, 1.6);
  mainLight.position.set(cx, 3.2, cz);
  group.add(mainLight);
  const warmFill = new THREE.PointLight(0xffd2a6, 36, 9, 1.7);
  warmFill.position.set(cx, 2.4, 5.4);
  group.add(warmFill);

  function update(time, { dt = 0.016, telemetry = null, characterInHvLab = false } = {}) {
    const beat = telemetry && telemetry.activated && telemetry.playing ? telemetry.beatPulse || 0 : 0;
    signMat.emissiveIntensity = 1.45 + beat * 0.85;
    monitors.forEach((m) => {
      m.emissiveIntensity = 1.2 + beat * 0.35;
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
