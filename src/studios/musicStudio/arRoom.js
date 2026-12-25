import * as THREE from 'three';
import { AR_ROOM } from './studioNav.js';

// =============================================================================
// A&R ROOM — private curation suite east of the control room, entered through a
// keypad-locked door in the right wall. Pure scene construction (no DOM state).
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

function neonSignTexture() {
  return makeTex(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 230px "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = '#ff9d47';
    ctx.shadowBlur = 38;
    ctx.fillStyle = '#ffd7a3';
    ctx.fillText('A&R', w / 2, h / 2 + 8);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#f5a642';
    ctx.lineWidth = 6;
    roundRect(ctx, 14, 14, w - 28, h - 28, 36);
    ctx.stroke();
  });
}

function badgeTexture(icon, label, color) {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    roundRect(ctx, 20, 20, w - 40, h - 40, 40);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '230px sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(icon, w / 2, h / 2 - 30);
    ctx.font = '800 46px "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillText(label, w / 2, h - 90);
  });
}

function monitorTexture(title, sub, accent) {
  return makeTex(640, 360, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1118');
    g.addColorStop(1, '#05080c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 6);
    ctx.textAlign = 'left';
    ctx.font = '700 44px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#f3e4cf';
    ctx.fillText(title, 36, 96);
    ctx.font = '400 26px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle = '#8f97a4';
    ctx.fillText(sub, 36, 142);
    // waveform
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 36; x < w - 36; x += 4) {
      const y = 250 + Math.sin(x * 0.045) * 36 * Math.sin(x * 0.011 + 1.2) + Math.sin(x * 0.19) * 10;
      if (x === 36) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
}

function keypadTexture() {
  return makeTex(256, 400, (ctx, w, h) => {
    ctx.fillStyle = '#0d1014';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c89a60';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c89a60';
    ctx.font = '700 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('A&R ACCESS', w / 2, 30);
    // display
    ctx.fillStyle = '#02130d';
    roundRect(ctx, 28, 52, w - 56, 36, 6);
    ctx.fill();
    ctx.fillStyle = '#2ee6a6';
    ctx.font = '700 22px monospace';
    ctx.fillText('- - - - - -', w / 2, 71);
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    labels.forEach((l, i) => {
      const cx = 56 + (i % 3) * 72;
      const cy = 130 + Math.floor(i / 3) * 62;
      ctx.fillStyle = '#1b2028';
      roundRect(ctx, cx - 26, cy - 22, 52, 44, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f3e4cf';
      ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(l, cx, cy + 1);
    });
  });
}

export function createArRoom(textures) {
  const group = new THREE.Group();
  group.name = 'ArRoom';

  const { minX, maxX, minZ, maxZ, wallX, wallT, doorZ0, doorZ1, doorH } = AR_ROOM;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const iw = maxX - minX;
  const id = maxZ - minZ;

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.01,
    color: 0x6b707a,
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
    color: 0x9a8a78,
    roughness: 0.5,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89a60,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.32,
    metalness: 0.88,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.38, metalness: 0.88 });
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.95, metalness: 0.02 });
  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    color: 0x232a35,
    roughness: 0.94,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    map: textures.cognacLeather.map,
    roughnessMap: textures.cognacLeather.roughnessMap,
    bumpMap: textures.cognacLeather.bumpMap,
    bumpScale: 0.006,
    roughness: 0.55,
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
  ceiling.rotation.x = Math.PI / 2; // faces down; invisible from above like the main room
  ceiling.position.set(cx, H, cz);
  group.add(ceiling);

  add(new THREE.BoxGeometry(iw + 0.44, H, 0.22), concreteMat, cx, H / 2, minZ - 0.11); // north
  add(new THREE.BoxGeometry(iw + 0.44, H, 0.22), concreteMat, cx, H / 2, maxZ + 0.11); // south
  add(new THREE.BoxGeometry(0.22, H, id + 0.44), concreteMat, maxX + 0.11, H / 2, cz); // east

  // Warm ceiling light panels + floating acoustic cloud coffer & brass trim
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xffd6a6,
    emissive: new THREE.Color('#ff9d47'),
    emissiveIntensity: 2.0,
    roughness: 0.3,
  });
  const warmCoveMat = new THREE.MeshStandardMaterial({
    color: 0xffe4be,
    emissive: new THREE.Color('#ffaa55'),
    emissiveIntensity: 1.45,
    roughness: 0.35,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    roughness: 0.22,
    metalness: 0.94,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x161c24,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  add(new THREE.BoxGeometry(iw - 0.8, 0.04, 0.12), ledMat, cx, H - 0.03, minZ + 0.45);
  add(new THREE.BoxGeometry(iw - 0.8, 0.04, 0.12), ledMat, cx, H - 0.03, maxZ - 0.45);

  // Floating acoustic ceiling cloud over curation zone with brass edge frame
  const deskX = 8.3;
  add(new THREE.BoxGeometry(2.8, 0.08, 1.9), feltMat, deskX, H - 0.14, 0.35);
  add(new THREE.BoxGeometry(2.84, 0.02, 1.94), brassMat, deskX, H - 0.185, 0.35);
  add(new THREE.BoxGeometry(2.5, 0.025, 0.05), warmCoveMat, deskX, H - 0.09, -0.58);
  add(new THREE.BoxGeometry(2.5, 0.025, 0.05), warmCoveMat, deskX, H - 0.09, 1.28);

  // Architectural brushed-brass baseboards & crown rails
  add(new THREE.BoxGeometry(iw, 0.09, 0.025), brassMat, cx, 0.045, minZ + 0.015);
  add(new THREE.BoxGeometry(iw, 0.09, 0.025), brassMat, cx, 0.045, maxZ - 0.015);
  add(new THREE.BoxGeometry(0.025, 0.09, id), brassMat, maxX - 0.015, 0.045, cz);
  add(new THREE.BoxGeometry(iw, 0.035, 0.03), brassMat, cx, H - 0.22, minZ + 0.02);
  add(new THREE.BoxGeometry(iw, 0.035, 0.03), brassMat, cx, H - 0.22, maxZ - 0.02);

  // ---- East wall: walnut slats, neon A&R sign, curation badges --------------
  for (let z = minZ + 0.2; z < maxZ - 0.15; z += 0.14) {
    add(new THREE.BoxGeometry(0.05, 3.1, 0.07), walnutMat, maxX - 0.03, 1.7, z);
  }
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: neonSignTexture(),
    emissiveIntensity: 1.7,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.72), signMat);
  sign.rotation.y = -Math.PI / 2;
  sign.position.set(maxX - 0.07, 2.75, cz);
  group.add(sign);

  const badge = (icon, label, color, z) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: badgeTexture(icon, label, color),
      emissiveIntensity: 1.25,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), mat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(maxX - 0.07, 1.45, z);
    group.add(m);
  };
  badge('\u{1F44D}', "EDITOR'S PICKS", '#4cd58a', cz - 0.95);
  badge('\u{1F44E}', 'FILTERED OUT', '#ef5944', cz + 0.95);

  // ---- North wall: brass-framed acoustic panels + warm light reveals + vinyl credenza ----
  for (let i = 0; i < 4; i++) {
    const px = minX + 0.75 + i * 1.05;
    add(new THREE.BoxGeometry(0.94, 1.54, 0.06), brassMat, px, 2.3, minZ + 0.035);
    add(new THREE.BoxGeometry(0.88, 1.48, 0.08), fabricMat, px, 2.3, minZ + 0.055);
    if (i < 3) {
      add(new THREE.BoxGeometry(0.025, 1.38, 0.03), warmCoveMat, px + 0.525, 2.3, minZ + 0.03);
    }
  }
  // Low walnut vinyl & archival credenza along north wall
  const credZ = minZ + 0.28;
  add(new THREE.BoxGeometry(3.4, 0.46, 0.46), walnutMat, cx, 0.42, credZ);
  add(new THREE.BoxGeometry(3.44, 0.025, 0.48), brassMat, cx, 0.66, credZ);
  for (const lx of [cx - 1.55, cx - 0.52, cx + 0.52, cx + 1.55]) {
    add(new THREE.BoxGeometry(0.035, 0.19, 0.035), brassMat, lx, 0.095, credZ - 0.16);
    add(new THREE.BoxGeometry(0.035, 0.19, 0.035), brassMat, lx, 0.095, credZ + 0.16);
  }
  // Vinyl sleeves standing in credenza + reference turntable
  const sleeveColors = [0xc89a60, 0x2a4a6e, 0x7a3430, 0xd8d2c5, 0x3b5c49, 0x1d2028];
  for (let i = 0; i < 12; i++) {
    const sm = new THREE.MeshStandardMaterial({ color: sleeveColors[i % sleeveColors.length], roughness: 0.72 });
    add(new THREE.BoxGeometry(0.018, 0.31, 0.31), sm, cx - 1.28 + i * 0.055, 0.825, credZ + 0.02);
  }
  add(new THREE.BoxGeometry(0.46, 0.06, 0.36), steelMat, cx + 0.85, 0.70, credZ);
  add(new THREE.CylinderGeometry(0.145, 0.145, 0.018, 28), platinumMat, cx + 0.82, 0.74, credZ);
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 16), brassMat, cx + 0.82, 0.745, credZ);

  // ---- South wall: gallery-lit gold & platinum RIAA record plaques ----------
  for (let i = 0; i < 4; i++) {
    const px = minX + 1.1 + i * 1.0;
    const isPlat = i % 2 === 1;
    const discMat = isPlat ? platinumMat : brassMat;
    add(new THREE.BoxGeometry(0.68, 0.82, 0.045), brassMat, px, 2.08, maxZ - 0.028);
    add(new THREE.BoxGeometry(0.62, 0.76, 0.05), feltMat, px, 2.08, maxZ - 0.036);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.022, 32), discMat, px, 2.18, maxZ - 0.065).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.055, 0.055, 0.028, 20), steelMat, px, 2.18, maxZ - 0.072).rotation.x = Math.PI / 2;
    // Engraved brass certification plate below record
    add(new THREE.BoxGeometry(0.28, 0.11, 0.012), brassMat, px, 1.82, maxZ - 0.065);
    // Gallery picture light bar above each plaque
    add(new THREE.BoxGeometry(0.32, 0.022, 0.09), brassMat, px, 2.57, maxZ - 0.07);
    add(new THREE.BoxGeometry(0.26, 0.012, 0.02), warmCoveMat, px, 2.555, maxZ - 0.095);
  }

  // ---- Curation desk, monitors, speakers -------------------------------------
  add(new THREE.BoxGeometry(2.5, 0.06, 1.0), walnutMat, deskX, 0.76, 0.1);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.9), steelMat, deskX - 1.15, 0.37, 0.1);
  add(new THREE.BoxGeometry(0.06, 0.74, 0.9), steelMat, deskX + 1.15, 0.37, 0.1);
  add(new THREE.BoxGeometry(2.4, 0.5, 0.03), steelMat, deskX, 0.5, -0.32); // modesty panel

  const monitors = [];
  [
    { x: deskX - 0.5, ry: 0.16, title: 'NOW CURATING', sub: 'Thumbs up = Editor\u2019s Pick', accent: '#4cd58a' },
    { x: deskX + 0.5, ry: -0.16, title: 'CATALOG FILTER', sub: 'Thumbs down = removed for all', accent: '#ef5944' },
  ].forEach((cfg) => {
    const frame = add(new THREE.BoxGeometry(0.86, 0.5, 0.04), steelMat, cfg.x, 1.22, -0.1);
    frame.rotation.y = cfg.ry;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: monitorTexture(cfg.title, cfg.sub, cfg.accent),
      emissiveIntensity: 1.2,
    });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.45), mat);
    scr.position.set(0, 0, 0.022);
    frame.add(scr);
    add(new THREE.BoxGeometry(0.05, 0.4, 0.05), steelMat, cfg.x, 0.97, -0.12);
    monitors.push(mat);
  });
  add(new THREE.BoxGeometry(0.5, 0.015, 0.16), steelMat, deskX, 0.795, 0.3); // keyboard
  add(new THREE.BoxGeometry(1.1, 0.01, 0.4), feltMat, deskX + 0.05, 0.795, 0.28).renderOrder = -1; // desk mat
  // Desktop monitor controller / audio interface + brass headphone stand
  add(new THREE.BoxGeometry(0.24, 0.045, 0.16), steelMat, deskX - 0.85, 0.812, 0.24);
  add(new THREE.CylinderGeometry(0.032, 0.036, 0.025, 18), brassMat, deskX - 0.85, 0.845, 0.25);
  add(new THREE.BoxGeometry(0.14, 0.008, 0.018), warmCoveMat, deskX - 0.85, 0.838, 0.19);
  add(new THREE.CylinderGeometry(0.06, 0.065, 0.016, 18), brassMat, deskX + 0.92, 0.798, 0.22);
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 12), brassMat, deskX + 0.92, 0.93, 0.22);
  add(new THREE.BoxGeometry(0.09, 0.014, 0.035), brassMat, deskX + 0.92, 1.06, 0.22);

  // ---- Ergonomic producer chair at curation desk -----------------------------
  const blackLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.blackLeather.map,
    roughnessMap: textures.blackLeather.roughnessMap,
    bumpMap: textures.blackLeather.bumpMap,
    bumpScale: 0.005,
    roughness: 0.48,
  });
  const arChair = new THREE.Group();
  arChair.name = 'ArDeskChair';
  arChair.position.set(deskX, 0, 1.08);
  arChair.rotation.y = Math.PI + 0.18;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.32), steelMat);
    arm.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    arChair.add(arm);
  }
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.38, 14), steelMat);
  piston.position.y = 0.26;
  arChair.add(piston);
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.085, 0.52), leatherMat);
  chairSeat.position.y = 0.48;
  chairSeat.castShadow = true;
  arChair.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.64, 0.08), leatherMat);
  chairBack.position.set(0, 0.84, -0.24);
  chairBack.rotation.x = -0.12;
  chairBack.castShadow = true;
  arChair.add(chairBack);
  const shellBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.03), steelMat);
  shellBack.position.set(0, 0.84, -0.29);
  shellBack.rotation.x = -0.12;
  arChair.add(shellBack);
  for (const ax of [-0.29, 0.29]) {
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.32), blackLeatherMat);
    armrest.position.set(ax, 0.67, -0.02);
    arChair.add(armrest);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.20, 0.04), steelMat);
    armPost.position.set(ax, 0.57, -0.08);
    arChair.add(armPost);
  }
  group.add(arChair);

  const speaker = (x) => {
    add(new THREE.BoxGeometry(0.5, 1.1, 0.44), steelMat, x, 0.55, -0.17);
    const woofer = add(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 28), feltMat, x, 0.42, 0.06);
    woofer.rotation.x = Math.PI / 2;
    const tweeter = add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), brassMat, x, 0.82, 0.06);
    tweeter.rotation.x = Math.PI / 2;
  };
  speaker(6.8);
  speaker(9.8);

  // ---- Lounge corner: tufted sofa, inlaid coffee table, rug, brass arc lamp ----
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.85), fabricMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(7.9, 0.006, 3.22);
  group.add(rug);
  add(new THREE.BoxGeometry(3.06, 0.004, 1.91), brassMat, 7.9, 0.004, 3.22);
  add(new THREE.BoxGeometry(0.9, 0.42, 1.45), leatherMat, 6.5, 0.21, 3.60); // seat
  add(new THREE.BoxGeometry(0.22, 0.6, 1.45), leatherMat, 6.15, 0.6, 3.60); // back
  add(new THREE.BoxGeometry(0.9, 0.55, 0.2), leatherMat, 6.5, 0.4, 2.95); // arm
  add(new THREE.BoxGeometry(0.9, 0.55, 0.2), leatherMat, 6.5, 0.4, 4.25); // arm
  // Accent throw pillows on lounge sofa
  const pillow1 = add(new THREE.BoxGeometry(0.14, 0.32, 0.34), fabricMat, 6.32, 0.56, 3.22);
  pillow1.rotation.z = -0.18;
  const pillow2 = add(new THREE.BoxGeometry(0.14, 0.30, 0.32), blackLeatherMat, 6.32, 0.55, 3.94);
  pillow2.rotation.z = -0.15;
  // Smoked-glass & walnut coffee table with art book + amber tumbler
  add(new THREE.BoxGeometry(1.14, 0.055, 0.74), walnutMat, 8.2, 0.36, 3.2);
  add(new THREE.BoxGeometry(0.96, 0.012, 0.56), glassMat, 8.2, 0.392, 3.2);
  add(new THREE.BoxGeometry(0.05, 0.34, 0.6), steelMat, 7.7, 0.17, 3.2);
  add(new THREE.BoxGeometry(0.05, 0.34, 0.6), steelMat, 8.7, 0.17, 3.2);
  add(new THREE.BoxGeometry(0.32, 0.028, 0.24), feltMat, 8.05, 0.412, 3.16);
  add(new THREE.BoxGeometry(0.28, 0.008, 0.20), brassMat, 8.05, 0.428, 3.16);
  add(new THREE.CylinderGeometry(0.036, 0.032, 0.075, 16), warmCoveMat, 8.46, 0.435, 3.28);
  // Sculptural brass floor lamp in south-east lounge corner
  const lampX = maxX - 0.52;
  const lampZ = maxZ - 0.55;
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 24), steelMat, lampX, 0.015, lampZ);
  add(new THREE.CylinderGeometry(0.016, 0.018, 1.92, 12), brassMat, lampX, 0.98, lampZ);
  add(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 24), brassMat, lampX - 0.18, 1.92, lampZ - 0.12);
  add(new THREE.SphereGeometry(0.075, 16, 12), warmCoveMat, lampX - 0.18, 1.86, lampZ - 0.12);

  // ---- Lighting -----------------------------------------------------------------
  const warm = new THREE.PointLight(0xffb878, 70, 12, 1.6);
  warm.position.set(cx, 3.2, 1.0);
  group.add(warm);
  const cool = new THREE.PointLight(0x7fd8ff, 28, 9, 1.8);
  cool.position.set(7.0, 2.4, 3.3);
  group.add(cool);
  const fill = new THREE.PointLight(0xffe2c0, 40, 10, 1.6);
  fill.position.set(9.4, 2.6, 3.2);
  group.add(fill);
  const hemi = new THREE.HemisphereLight(0xffe9d2, 0x2a2018, 0.9);
  group.add(hemi);

  // ---- Door (west wall opening), A&R plaque and keypad (main-room side) ----------
  const doorCz = (doorZ0 + doorZ1) / 2;
  const doorW = doorZ1 - doorZ0;
  const wallMidX = wallX + wallT / 2;
  // brass frame
  add(new THREE.BoxGeometry(wallT + 0.04, doorH, 0.05), brassMat, wallMidX, doorH / 2, doorZ0 + 0.025);
  add(new THREE.BoxGeometry(wallT + 0.04, doorH, 0.05), brassMat, wallMidX, doorH / 2, doorZ1 - 0.025);
  add(new THREE.BoxGeometry(wallT + 0.04, 0.05, doorW), brassMat, wallMidX, doorH - 0.025, doorCz);
  // sliding leaf (slides toward -z into the wall body)
  const leaf = new THREE.Group();
  const leafMesh = add(new THREE.BoxGeometry(0.07, doorH - 0.05, doorW - 0.05), walnutMat, 0, (doorH - 0.05) / 2, 0, leaf);
  leafMesh.castShadow = true;
  add(new THREE.BoxGeometry(0.03, 0.04, 0.5), brassMat, -0.05, 1.05, 0.38, leaf); // pull bar (main-room side)
  leaf.position.set(wallMidX, 0, doorCz);
  group.add(leaf);

  // A&R plaque above the door (main-room side)
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: neonSignTexture(), emissiveIntensity: 1.3 })
  );
  plaque.rotation.y = -Math.PI / 2;
  plaque.position.set(wallX - 0.01, doorH + 0.28, doorCz);
  group.add(plaque);

  // Keypad panel
  const keypadGroup = new THREE.Group();
  keypadGroup.position.set(wallX - 0.03, 1.28, doorZ0 - 0.38);
  keypadGroup.rotation.y = -Math.PI / 2; // faces -x (into the control room)
  group.add(keypadGroup);
  add(new THREE.BoxGeometry(0.34, 0.52, 0.05), steelMat, 0, 0, 0, keypadGroup);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.468),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: keypadTexture(), emissiveIntensity: 0.95 })
  );
  face.position.z = 0.028;
  keypadGroup.add(face);
  const ledMatLocked = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: new THREE.Color('#ff3b30'),
    emissiveIntensity: 2.4,
  });
  const led = add(new THREE.SphereGeometry(0.014, 12, 12), ledMatLocked, 0.11, 0.225, 0.032, keypadGroup);
  // generous invisible hit area so the keypad is easy to click
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.75, 0.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.z = 0.1;
  keypadGroup.add(hit);
  const keypadLight = new THREE.PointLight(0xff3b30, 0.9, 1.6, 2);
  keypadLight.position.set(wallX - 0.25, 1.4, doorZ0 - 0.38);
  group.add(keypadLight);

  const clickables = [hit, face];
  const leafMeshesForClick = [leafMesh];

  // ---- Runtime ---------------------------------------------------------------------
  let open = false;
  let doorT = 0; // 0 closed .. 1 open
  const slide = doorW - 0.02;

  function setOpen(next, instant = false) {
    open = Boolean(next);
    if (instant) doorT = open ? 1 : 0;
    const col = open ? 0x2ee6a6 : 0xff3b30;
    ledMatLocked.color.setHex(col);
    ledMatLocked.emissive.setHex(col);
    keypadLight.color.setHex(col);
    leaf.position.z = doorCz - doorT * slide;
  }

  function update(time, { dt = 0.016, telemetry = null, characterSeatedAtAr = false } = {}) {
    doorT = THREE.MathUtils.lerp(doorT, open ? 1 : 0, Math.min(1, dt * 3.2));
    if (Math.abs(doorT - (open ? 1 : 0)) < 0.002) doorT = open ? 1 : 0;
    leaf.position.z = doorCz - doorT * slide;
    // Skip evaluating A&R interior lights when the sliding door is fully shut
    const lightsOn = open || doorT > 0.01;
    if (warm.visible !== lightsOn) {
      warm.visible = lightsOn;
      cool.visible = lightsOn;
      fill.visible = lightsOn;
      hemi.visible = lightsOn;
    }
    const blink = open ? 1 : 0.55 + 0.45 * Math.sin(time * 4.0);
    ledMatLocked.emissiveIntensity = 1.4 + blink * 1.4;
    const beat = telemetry && telemetry.activated && telemetry.playing ? telemetry.beatPulse || 0 : 0;
    signMat.emissiveIntensity = 1.7 + beat * 0.9;
    monitors.forEach((m) => { m.emissiveIntensity = 1.2 + beat * 0.35; });
    const targetChairZ = characterSeatedAtAr ? 0.96 : 1.08;
    const targetChairRot = characterSeatedAtAr ? Math.PI : Math.PI + 0.18;
    arChair.position.z = THREE.MathUtils.lerp(arChair.position.z, targetChairZ, Math.min(1, dt * 7));
    arChair.rotation.y = THREE.MathUtils.lerp(arChair.rotation.y, targetChairRot, Math.min(1, dt * 7));
  }

  return {
    group,
    floor,
    clickables,
    doorMeshes: leafMeshesForClick,
    setOpen,
    update,
    isOpen: () => open,
  };
}
