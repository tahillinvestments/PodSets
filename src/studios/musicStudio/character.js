import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function createCottonTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#121418';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const n = ((x * 73 + y * 137) % 19) - 9;
      const v = 18 + Math.round(n * 0.45);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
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
  // Diagonal dark urban denim twill weave + subtle fade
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

  // Dark recessed inner medallion plate so silver AC monogram pops crisply
  ctx.fillStyle = '#1b2029';
  ctx.fillRect(22, 22, 212, 212);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, 212, 212);

  // Micro diamond border dots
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

  // Metallic hour markers
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(a);
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#c8d2de';
    ctx.fillRect(-3, -112, 6, i % 3 === 0 ? 22 : 14);
    ctx.restore();
  }

  // Watch hands (10:10 aesthetic)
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

// Studio obstacle geometry for clean collision & pathfinding
const ROOM_BOUNDS = { minX: -5.32, maxX: 5.32, minZ: -3.65, maxZ: 3.65 };

const AABB_COLLIDERS = [
  // Console desk + outboard racks
  { minX: -3.95, maxX: 0.65, minZ: -3.10, maxZ: -1.25 },
  // Sofa rear & chaise
  { minX: -4.55, maxX: -1.15, minZ: 2.25, maxZ: 3.45 },
  { minX: -4.55, maxX: -3.38, minZ: 0.45, maxZ: 2.35 },
  // Coffee table
  { minX: -2.88, maxX: -1.22, minZ: 1.00, maxZ: 2.12 },
  // Credenza
  { minX: 0.95, maxX: 3.75, minZ: 3.32, maxZ: 4.05 },
  // Booth left observation glass wall
  { minX: 1.42, maxX: 1.88, minZ: -4.05, maxZ: 1.02 },
  // Booth front right glass wall (leaves doorway open at x = 1.90..2.94)
  { minX: 2.94, maxX: 5.75, minZ: 0.70, maxZ: 1.14 },
  // Booth interior piano + bench
  { minX: 4.15, maxX: 5.65, minZ: -2.65, maxZ: -1.05 },
  // Booth interior guitar amp
  { minX: 4.20, maxX: 5.15, minZ: -3.75, maxZ: -3.05 },
];

const CIRCLE_COLLIDERS = [
  { x: -0.22, z: 1.38, r: 0.46 }, // Lounge accent chair
  { x: 4.85, z: 3.35, r: 0.42 },  // Planter
  { x: 3.15, z: -1.75, r: 0.30 }, // Booth mic stand base
  { x: 2.58, z: -1.25, r: 0.24 }, // Booth music stand
  { x: 3.95, z: -0.45, r: 0.28 }, // Booth stool
];

const BOOTH_DOOR = { x: 2.40, z: 0.92 };

function isInsideBooth(x, z) {
  return x > 1.70 && x < 5.68 && z < 0.88 && z > -3.95;
}

function clampAndSlidePosition(x, z, r = 0.26) {
  let nx = THREE.MathUtils.clamp(x, ROOM_BOUNDS.minX + r, ROOM_BOUNDS.maxX - r);
  let nz = THREE.MathUtils.clamp(z, ROOM_BOUNDS.minZ + r, ROOM_BOUNDS.maxZ - r);

  for (let pass = 0; pass < 2; pass++) {
    for (const box of AABB_COLLIDERS) {
      const cx = THREE.MathUtils.clamp(nx, box.minX, box.maxX);
      const cz = THREE.MathUtils.clamp(nz, box.minZ, box.maxZ);
      const dx = nx - cx;
      const dz = nz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        if (distSq > 1e-6) {
          const d = Math.sqrt(distSq);
          const push = r - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          // Inside AABB: push out toward nearest edge
          const penL = Math.abs(nx - box.minX);
          const penR = Math.abs(box.maxX - nx);
          const penT = Math.abs(nz - box.minZ);
          const penB = Math.abs(box.maxZ - nz);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) nx = box.minX - r;
          else if (m === penR) nx = box.maxX + r;
          else if (m === penT) nz = box.minZ - r;
          else nz = box.maxZ + r;
        }
      }
    }
    for (const c of CIRCLE_COLLIDERS) {
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minD = c.r + r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 1e-6) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        nx += (dx / d) * push;
        nz += (dz / d) * push;
      }
    }
  }
  return [nx, nz];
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

export function createStudioCharacter() {
  const root = new THREE.Group();
  root.name = 'StudioAvatarCharacter';

  // Shared Materials tailored from Avatar + Requested Attire
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x7a462b,
    roughness: 0.54,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xb6724c),
  });

  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x623222,
    roughness: 0.45,
    metalness: 0.02,
  });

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

  const blackTeeMat = new THREE.MeshStandardMaterial({
    map: createCottonTexture(),
    color: 0xffffff,
    roughness: 0.91,
    metalness: 0.02,
  });

  const denimMat = new THREE.MeshStandardMaterial({
    map: createDenimTexture(),
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.04,
  });

  const silverMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f7fb,
    metalness: 0.98,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x111216,
    roughness: 0.5,
    metalness: 0.12,
  });

  const glassesFrameMat = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 0.36,
    metalness: 0.18,
  });

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
  });

  const hpMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.42,
    metalness: 0.35,
  });
  const hpPadMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    roughness: 0.72,
    metalness: 0.06,
  });

  // Jordan 1 High Materials (Black / Varsity Red / Crisp White)
  const jBlackMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.48, metalness: 0.06 });
  const jRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c22, roughness: 0.42, metalness: 0.08 });
  const jWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.55, metalness: 0.04 });

  // =========================================================================
  // 1. SKELETAL HIERARCHY (Total standing height ~ 1.75m, feet soles at y = 0)
  // =========================================================================
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  root.add(pelvis);

  // Pelvis / Denim Hips & Waistband
  const hipBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.162, 0.16, 18), denimMat);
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

  // Spine & Chest (Black T-Shirt)
  const spine = new THREE.Group();
  spine.position.set(0, 0.09, 0);
  pelvis.add(spine);

  const lowerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.152, 0.22, 18), blackTeeMat);
  lowerTorso.scale.set(1.06, 1, 0.76);
  lowerTorso.position.y = 0.11;
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  const chest = new THREE.Group();
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  const upperTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.162, 0.25, 20), blackTeeMat);
  upperTorso.scale.set(1.12, 1, 0.74);
  upperTorso.position.y = 0.125;
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  // Sculpted shoulder yoke + crewneck rib collar
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.186, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), blackTeeMat);
  shoulderCap.scale.set(1.13, 0.58, 0.74);
  shoulderCap.position.y = 0.23;
  chest.add(shoulderCap);

  const collarRib = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 24), blackTeeMat);
  collarRib.rotation.x = Math.PI / 2 + 0.12;
  collarRib.position.set(0, 0.278, 0.014);
  chest.add(collarRib);

  // =========================================================================
  // 2. SHINY SILVER CHAIN NECKLACE WITH 'AC' CHARM (Standing proud of chest)
  // =========================================================================
  const chainGroup = new THREE.Group();
  chainGroup.name = 'SilverACChain';

  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.285, 0.025),
    new THREE.Vector3(-0.068, 0.255, 0.095),
    new THREE.Vector3(-0.044, 0.195, 0.132),
    new THREE.Vector3(0.0, 0.155, 0.144), // Bottom apex
    new THREE.Vector3(0.044, 0.195, 0.132),
    new THREE.Vector3(0.068, 0.255, 0.095),
    new THREE.Vector3(0.072, 0.285, 0.025),
    new THREE.Vector3(0.045, 0.298, -0.055),
    new THREE.Vector3(0.0, 0.302, -0.072),
    new THREE.Vector3(-0.045, 0.298, -0.055),
  ], true);

  const chainTube = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 64, 0.0052, 8, true), silverMat);
  chainGroup.add(chainTube);

  // Individual Cuban-link rings along front drape for unmistakable shiny silver glint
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

  // Hanging 'AC' Pendant Charm at bottom center of chain
  const pendantGroup = new THREE.Group();
  pendantGroup.position.set(0, 0.118, 0.150);

  // Bail ring
  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0028, 8, 14), silverMat);
  bail.rotation.y = Math.PI / 2;
  bail.position.y = 0.028;
  pendantGroup.add(bail);

  // Beveled silver medallion frame + embossed 'AC' plate + 3D extruded silver letters 'A' & 'C'
  const charmFrame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.008), silverMat);
  pendantGroup.add(charmFrame);

  const charmFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.060, 0.042),
    new THREE.MeshStandardMaterial({
      map: createACCharmTexture(),
      roughness: 0.16,
      metalness: 0.85,
    })
  );
  charmFace.position.z = 0.0046;
  pendantGroup.add(charmFace);

  // 3D Sculpted Silver 'A' and 'C' strokes standing proud on charm front
  const makeStroke = (w, h, x, y, rotZ = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.004), silverMat);
    m.position.set(x, y, 0.006);
    m.rotation.z = rotZ;
    pendantGroup.add(m);
  };
  // Letter 'A' (left half)
  makeStroke(0.005, 0.026, -0.020, 0.0, -0.24);
  makeStroke(0.005, 0.026, -0.008, 0.0, 0.24);
  makeStroke(0.013, 0.0042, -0.014, -0.002, 0);
  // Letter 'C' (right half)
  makeStroke(0.005, 0.023, 0.007, 0.0, 0);
  makeStroke(0.015, 0.0044, 0.014, 0.010, 0);
  makeStroke(0.015, 0.0044, 0.014, -0.010, 0);

  chainGroup.add(pendantGroup);
  chest.add(chainGroup);

  // =========================================================================
  // 3. STUDIO HEADPHONES (Around Neck normally, ON Ears outside dreads in Perform)
  // =========================================================================
  function buildHeadphones({ onHead = false } = {}) {
    const hp = new THREE.Group();
    const bandRadius = onHead ? 0.152 : 0.095;
    const bandArc = onHead ? Math.PI * 1.08 : Math.PI * 1.18;
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(bandRadius, onHead ? 0.017 : 0.013, 12, 32, bandArc),
      hpMat
    );
    if (onHead) {
      band.position.y = 0.012;
      band.rotation.z = -(bandArc - Math.PI) * 0.5;
      // Silver studio headband accent rim
      const bandTrim = new THREE.Mesh(
        new THREE.TorusGeometry(bandRadius + 0.012, 0.0038, 8, 28, bandArc * 0.72),
        silverMat
      );
      bandTrim.position.y = 0.012;
      bandTrim.rotation.z = Math.PI * 0.14;
      hp.add(bandTrim);
    } else {
      // Drape backward around neck
      band.rotation.x = Math.PI * 0.62;
      band.rotation.z = -(bandArc - Math.PI) * 0.5;
    }
    hp.add(band);

    for (const side of [-1, 1]) {
      const cupGroup = new THREE.Group();
      if (onHead) {
        // Seated cleanly OUTSIDE the dreadlocks over both ears
        cupGroup.position.set(side * 0.152, -0.012, 0.0);
        cupGroup.rotation.y = side * 0.05;
      } else {
        // Cushions resting around collarbones, clear of center 'AC' charm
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

  const neckHeadphones = buildHeadphones({ onHead: false });
  neckHeadphones.position.set(0, 0.285, 0.015);
  chest.add(neckHeadphones);

  // =========================================================================
  // 4. HEAD, AVATAR FACE LIKENESS, GLASSES, DREADLOCKS & ON-EAR HEADPHONES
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

  // Cranium + Stylized Warm Oval Face
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.106, 26, 22), skinMat);
  cranium.scale.set(0.95, 1.18, 0.99);
  cranium.castShadow = true;
  head.add(cranium);

  // Lower jaw group (subtle singing animation in perform mode)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.035, 0.015);
  head.add(jawGroup);

  const chinMesh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), skinMat);
  chinMesh.scale.set(0.95, 0.85, 0.88);
  chinMesh.position.set(0, -0.025, 0.024);
  jawGroup.add(chinMesh);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
    ear.scale.set(0.48, 1.15, 0.72);
    ear.position.set(side * 0.098, -0.006, -0.005);
    head.add(ear);
  }

  // Sculpted Nose (bridge + warm rounded tip matching avatar)
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.044, 0.026), skinMat);
  noseBridge.position.set(0, -0.004, 0.101);
  noseBridge.rotation.x = -0.14;
  head.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 12), skinMat);
  noseTip.scale.set(1.22, 0.88, 1.0);
  noseTip.position.set(0, -0.022, 0.112);
  head.add(noseTip);

  // Expressive Eyes + Brows + Blinking Eyelids
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x4b2410, roughness: 0.15 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0a0a, roughness: 0.1 });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyelids = [];

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.036, 0.022, 0.088);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), scleraMat);
    sclera.scale.set(1.06, 0.92, 0.72);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0108, 12, 10), irisMat);
    iris.scale.set(1, 1, 0.55);
    iris.position.set(0, 0, 0.0088);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0056, 10, 8), pupilMat);
    pupil.scale.set(1, 1, 0.5);
    pupil.position.set(0, 0, 0.0118);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 6), eyeHighlightMat);
    catchlight.position.set(0.0036, 0.0036, 0.0135);
    eyeGroup.add(catchlight);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0178, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      skinMat
    );
    lid.scale.set(1.08, 0.95, 0.78);
    lid.rotation.x = -0.75; // Open state; animates toward +0.05 on blink
    eyeGroup.add(lid);
    eyelids.push(lid);

    head.add(eyeGroup);

    // Expressive dark eyebrows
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

    // Temple arm reaching back to ear
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.0052, 0.118), glassesFrameMat);
    temple.position.set(side * 0.062, 0.011, -0.056);
    temple.rotation.y = side * 0.22;
    glassesGroup.add(temple);
  }
  const glassesBridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0052, 0.007), glassesFrameMat);
  glassesBridge.position.set(0, 0.014, 0);
  glassesGroup.add(glassesBridge);
  head.add(glassesGroup);

  // Warm Friendly Smile (white upper teeth + lower lip) & Sculpted Beard/Mustache
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.25 });
  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.0095, 0.012), teethMat);
  upperTeeth.position.set(0, -0.046, 0.091);
  head.add(upperTeeth);

  const lowerLip = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0055, 8, 16, Math.PI), lipMat);
  lowerLip.rotation.z = Math.PI;
  lowerLip.rotation.x = 0.25;
  lowerLip.position.set(0, -0.021, 0.076);
  jawGroup.add(lowerLip);

  // Mustache + Connecting Goatee Sides + Groomed Chin Beard + Jawline Sideburns
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.042, -0.054, 0.080),
    new THREE.Vector3(-0.022, -0.036, 0.099),
    new THREE.Vector3(0.0, -0.034, 0.104),
    new THREE.Vector3(0.022, -0.036, 0.099),
    new THREE.Vector3(0.042, -0.054, 0.080),
  ]);
  const mustache = new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 20, 0.0068, 8, false), hairMat);
  head.add(mustache);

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
    const jawBeard = new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 14, 0.011, 8, false), hairMat);
    head.add(jawBeard);
  }

  // Sculpted Crown & Long Flowing Dreadlocks (draping past shoulders onto chest & back)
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

  // Left & Right front/side cascading dreadlocks (staying clear outside 'AC' charm)
  for (const side of [-1, 1]) {
    const grp = side < 0 ? dreadFrontL : dreadFrontR;
    const configs = [
      // Inner front-chest loc draping past collarbone
      [
        [side * 0.042, 0.116, 0.042],
        [side * 0.088, 0.085, 0.058],
        [side * 0.106, -0.020, 0.068],
        [side * 0.108, -0.155, 0.095],
        [side * 0.102, -0.310, 0.115],
        [side * 0.092, -0.435, 0.112],
      ],
      // Temple framing loc
      [
        [side * 0.065, 0.104, 0.022],
        [side * 0.114, 0.052, 0.036],
        [side * 0.128, -0.070, 0.056],
        [side * 0.132, -0.215, 0.082],
        [side * 0.124, -0.365, 0.095],
      ],
      // Outer shoulder drape loc
      [
        [side * 0.072, 0.098, -0.015],
        [side * 0.122, 0.035, 0.002],
        [side * 0.145, -0.095, 0.028],
        [side * 0.155, -0.235, 0.045],
        [side * 0.148, -0.390, 0.052],
      ],
      // Mid-side loc
      [
        [side * 0.058, 0.110, -0.038],
        [side * 0.115, 0.045, -0.042],
        [side * 0.142, -0.105, -0.028],
        [side * 0.152, -0.260, -0.015],
        [side * 0.142, -0.410, -0.008],
      ],
      // Behind-ear shoulder loc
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

  // Back cascading dreadlocks (11 locs across back of crown down to upper/mid back)
  for (let i = 0; i < 11; i++) {
    const frac = (i / 10) * 2 - 1; // -1 .. +1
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

  // On-Ear Headphones (visible ONLY in Perform mode!)
  const headHeadphones = buildHeadphones({ onHead: true });
  headHeadphones.position.set(0, 0.022, -0.004);
  headHeadphones.visible = false;
  head.add(headHeadphones);

  // =========================================================================
  // 5. ARMS (Black T-Shirt Short Sleeves + Forearms + Shiny Silver Watch on Left Wrist)
  // =========================================================================
  function buildArm(side) {
    // side = +1 is character's LEFT (+X when facing +Z); side = -1 is character's RIGHT (-X)
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.206, 0.215, 0);
    chest.add(shoulder);

    // T-shirt short sleeve
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.055, 0.18, 16), blackTeeMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const sleeveRim = new THREE.Mesh(new THREE.SphereGeometry(0.059, 14, 12), blackTeeMat);
    sleeveRim.position.y = 0.01;
    shoulder.add(sleeveRim);

    // Bare upper arm peaking out under sleeve
    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.041, 0.12, 14), skinMat);
    bicep.position.y = -0.20;
    bicep.castShadow = true;
    shoulder.add(bicep);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.26, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 10), skinMat);
    elbow.add(elbowJoint);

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

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.038, 0.017), skinMat);
    thumb.position.set(-side * 0.020, -0.018, 0.022);
    thumb.rotation.z = side * 0.35;
    hand.add(thumb);

    // Shiny Silver Watch on character's LEFT wrist (side === 1 => +X)
    if (side === 1) {
      const watch = new THREE.Group();
      watch.position.set(0, -0.215, 0);

      // Polished silver segmented band wrapping wrist
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.024, 18), silverMat);
      watch.add(band);

      // Watch case & bezel facing outward (+X / slightly forward)
      const watchCase = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.011, 20), silverMat);
      watchCase.rotation.z = Math.PI / 2;
      watchCase.position.set(0.036, 0, 0.005);
      watch.add(watchCase);

      const dial = new THREE.Mesh(
        new THREE.CircleGeometry(0.018, 20),
        new THREE.MeshStandardMaterial({
          map: createWatchDialTexture(),
          roughness: 0.14,
          metalness: 0.45,
        })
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

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // =========================================================================
  // 6. LEGS (Dark Urban Jeans) + JORDAN HIGH-TOP SHOES (Soles at y = 0)
  // =========================================================================
  function buildJordanShoe() {
    const shoe = new THREE.Group();

    // Varsity Red Outsole (bottom exactly at local y = -0.105 when ankle pivot is at y = 0.105)
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.012, 0.275), jRedMat);
    outsole.position.set(0, -0.099, 0.048);
    shoe.add(outsole);

    // Crisp White Midsole
    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.024, 0.270), jWhiteMat);
    midsole.position.set(0, -0.081, 0.048);
    midsole.castShadow = true;
    shoe.add(midsole);

    // Varsity Red Toe Mudguard
    const toeMud = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.038, 0.092), jRedMat);
    toeMud.position.set(0, -0.050, 0.135);
    shoe.add(toeMud);

    // Black Toe Box Vamp
    const toeVamp = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.028, 0.068), jBlackMat);
    toeVamp.position.set(0, -0.036, 0.118);
    toeVamp.rotation.x = 0.18;
    shoe.add(toeVamp);

    // White Mid-Quarter Panels
    const midPanel = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.062, 0.115), jWhiteMat);
    midPanel.position.set(0, -0.038, 0.034);
    shoe.add(midPanel);

    // Varsity Red Heel Counter
    const heelCounter = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.072, 0.074), jRedMat);
    heelCounter.position.set(0, -0.033, -0.048);
    shoe.add(heelCounter);

    // High-Top Black Ankle Collar + Varsity Red Wing Flap
    const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.078, 16), jBlackMat);
    ankleCollar.position.set(0, 0.022, -0.022);
    shoe.add(ankleCollar);

    const wingFlap = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.042, 0.074), jRedMat);
    wingFlap.position.set(0, 0.025, -0.032);
    shoe.add(wingFlap);

    // Black Padded Tongue + White Laces
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.076, 0.024), jBlackMat);
    tongue.position.set(0, 0.015, 0.028);
    tongue.rotation.x = -0.26;
    shoe.add(tongue);

    for (let i = 0; i < 4; i++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.006, 0.010), jWhiteMat);
      lace.position.set(0, -0.024 + i * 0.016, 0.078 - i * 0.013);
      shoe.add(lace);
    }

    // Sleek Side Swoosh Accent on both sides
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

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), denimMat);
    hip.add(hipJoint);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.068, 0.40, 16), denimMat);
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), denimMat);
    knee.add(kneeJoint);

    // Tapered urban denim shin stacked neatly over Jordan collar
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.37, 16), denimMat);
    shin.position.y = -0.185;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.062, 0.036, 16), denimMat);
    cuff.position.y = -0.355;
    knee.add(cuff);

    // Ankle pivot at y = -0.365 below knee => total 0.92 - 0.05 - 0.40 - 0.365 = 0.105 above ground
    // Shoe outsole bottom is at -0.105 relative to ankle => rests flush on floor y = 0!
    const foot = new THREE.Group();
    foot.position.set(0, -0.365, 0);
    knee.add(foot);

    const jordan = buildJordanShoe();
    foot.add(jordan);

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  // =========================================================================
  // 7. STATE MACHINE, POSE BLENDING, WAYPOINTS & WALKING CONTROLLER
  // =========================================================================
  const ANCHORS = {
    spawn: { x: 0.15, z: -0.15, rotY: -0.35 },
    lounge: { x: -2.38, z: 2.66, rotY: Math.PI - 0.15 },
    perform: { x: 2.22, z: -1.75, rotY: Math.PI / 2 },
    console: { x: -1.63, z: -0.98, rotY: Math.PI },
  };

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
    poseBlend: {
      lounge: 0,
      perform: 0,
      console: 0,
    },
  };

  function routeBetween(startX, startZ, endX, endZ, targetMode) {
    const pts = [];
    const fromBooth = isInsideBooth(startX, startZ);
    const toBooth = isInsideBooth(endX, endZ) || targetMode === 'perform';

    // Always route cleanly through booth doorway if crossing booth boundary
    if (fromBooth && !toBooth) {
      pts.push({ x: 2.34, z: 0.25 });
      pts.push({ x: 2.40, z: 1.48 });
    } else if (!fromBooth && toBooth) {
      pts.push({ x: 2.40, z: 1.48 });
      pts.push({ x: 2.36, z: 0.28 });
    }

    if (targetMode === 'lounge') {
      if (startX < -1.1 && startZ < 1.8) {
        pts.push({ x: -1.02, z: 1.15 });
      }
      pts.push({ x: -1.04, z: 2.48 });
      pts.push({ x: ANCHORS.lounge.x, z: ANCHORS.lounge.z });
    } else if (targetMode === 'perform') {
      pts.push({ x: 2.24, z: -1.05 });
      pts.push({ x: ANCHORS.perform.x, z: ANCHORS.perform.z });
    } else if (targetMode === 'console') {
      pts.push({ x: -1.02, z: -0.25 });
      pts.push({ x: ANCHORS.console.x, z: ANCHORS.console.z });
    } else {
      pts.push({ x: endX, z: endZ });
    }

    return pts;
  }

  function setMode(nextMode, { instant = false } = {}) {
    if (!['walk', 'lounge', 'perform', 'console'].includes(nextMode)) return;
    charState.targetMode = nextMode;

    if (nextMode === 'walk') {
      charState.mode = 'walk';
      // If standing up from sofa or console chair, step slightly forward into open aisle
      if (charState.poseBlend.lounge > 0.35) {
        charState.waypoints = [{ x: -1.02, z: 2.25 }];
        charState.finalRotY = -Math.PI * 0.75;
        charState.isMoving = true;
      } else if (charState.poseBlend.console > 0.35) {
        charState.waypoints = [{ x: -1.05, z: -0.42 }];
        charState.finalRotY = 0;
        charState.isMoving = true;
      } else {
        charState.waypoints = [];
        charState.isMoving = false;
      }
      if (instant) {
        charState.poseBlend.lounge = 0;
        charState.poseBlend.perform = 0;
        charState.poseBlend.console = 0;
        charState.waypoints = [];
        charState.isMoving = false;
        updateHeadphonesVisibility();
      }
      return;
    }

    const anchor = ANCHORS[nextMode];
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
      updateHeadphonesVisibility();
      applyPoses(0, null);
      return;
    }

    charState.mode = 'walk';
    charState.waypoints = routeBetween(root.position.x, root.position.z, anchor.x, anchor.z, nextMode);
    charState.finalRotY = anchor.rotY;
    charState.isMoving = charState.waypoints.length > 0;
    updateHeadphonesVisibility();
  }

  function walkTo(targetX, targetZ) {
    charState.targetMode = 'walk';
    charState.mode = 'walk';
    const [cx, cz] = clampAndSlidePosition(targetX, targetZ);
    charState.waypoints = routeBetween(root.position.x, root.position.z, cx, cz, 'walk');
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
    // Interrupt seated/booth modes smoothly on manual WASD
    if (charState.mode !== 'walk' || charState.targetMode !== 'walk') {
      charState.mode = 'walk';
      charState.targetMode = 'walk';
      charState.waypoints = [];
      updateHeadphonesVisibility();
    }

    const len = Math.hypot(dx, dz);
    const step = (charState.walkSpeed * dt) / len;
    const targetX = root.position.x + dx * step;
    const targetZ = root.position.z + dz * step;
    const [nx, nz] = clampAndSlidePosition(targetX, targetZ);

    const moved = Math.hypot(nx - root.position.x, nz - root.position.z);
    root.position.x = nx;
    root.position.z = nz;
    root.position.y = getFloorY(nx, nz);

    const desiredRot = Math.atan2(dx, dz);
    const diff = normalizeAngle(desiredRot - root.rotation.y);
    root.rotation.y = normalizeAngle(root.rotation.y + diff * Math.min(1, dt * 12));
    charState.isMoving = moved > 0.0005;
  }

  function updateHeadphonesVisibility() {
    const wearing = charState.mode === 'perform' || charState.poseBlend.perform > 0.55;
    headHeadphones.visible = wearing;
    neckHeadphones.visible = !wearing;
  }

  function isNearBoothDoor() {
    const d = Math.hypot(root.position.x - BOOTH_DOOR.x, root.position.z - BOOTH_DOOR.z);
    return d < 1.35;
  }

  function applyPoses(time, telemetry) {
    const wLounge = charState.poseBlend.lounge;
    const wPerform = charState.poseBlend.perform;
    const wConsole = charState.poseBlend.console;
    const wWalk = Math.max(0, 1 - (wLounge + wPerform + wConsole));

    const m = charState.musicBlend;
    const phase = charState.musicPhase;
    const beat = Math.sin(phase);
    const beatBounce = Math.abs(Math.sin(phase * 0.5));
    const barSway = Math.sin(phase * 0.25);
    const halfBar = Math.cos(phase * 0.5);
    const pulse = (telemetry?.beatPulse || 0) * m;
    const midEnergy = (telemetry?.mid || 0) * m;
    const rmsEnergy = (telemetry?.rms || 0) * m;
    const standingIdle = charState.isMoving ? 0 : 1;

    // 1. Walk/Idle base pose + grounded beat bounce when standing idle
    const stride = charState.isMoving ? Math.sin(charState.walkCycle) * 0.52 : 0;
    const kneeFlexL = charState.isMoving ? Math.max(0, -Math.sin(charState.walkCycle)) * 0.65 : 0.03;
    const kneeFlexR = charState.isMoving ? Math.max(0, Math.sin(charState.walkCycle)) * 0.65 : 0.03;
    const bobWalk = charState.isMoving ? Math.abs(Math.cos(charState.walkCycle)) * 0.032 : Math.sin(time * 1.9) * 0.005 * (1 - m);

    const walkBounce = beatBounce * (0.028 + pulse * 0.018) * standingIdle * m;
    const perfBounce = beatBounce * (0.032 + pulse * 0.020) * m;
    const walkKneeHip = walkBounce > 0.0005 ? Math.sqrt((2 * walkBounce) / 0.765) : 0;
    const perfKneeHip = perfBounce > 0.0005 ? Math.sqrt((2 * perfBounce) / 0.765) : 0;

    // Blend root/pelvis height (lounge at 0.485 rests cleanly on 0.40m cognac cushion!)
    const walkPelvisY = 0.92 + bobWalk - walkBounce;
    const loungePelvisY = 0.485;
    const consolePelvisY = 0.55 - beatBounce * 0.010 * m;
    const performPelvisY = 0.92 - perfBounce + (1 - m) * Math.sin(time * 2.1) * 0.006;

    pelvis.position.y =
      walkPelvisY * wWalk +
      loungePelvisY * wLounge +
      consolePelvisY * wConsole +
      performPelvisY * wPerform;

    pelvis.position.z = 0 * wWalk + (-0.02) * wLounge + (-0.02) * wConsole + 0 * wPerform;

    // Spine & Chest tilts + continuous groove
    const spineWalkX =
      (charState.isMoving ? 0.05 : 0.01) +
      (0.04 + beatBounce * 0.04 + pulse * 0.03) * standingIdle * m;
    const spineLoungeX = -0.22 + (beat * 0.045 + pulse * 0.025) * m;
    const spineConsoleX = 0.14 + (beat * 0.065 + pulse * 0.03) * m;
    const spinePerformX = 0.04 + (beatBounce * 0.06 + pulse * 0.04) * m;

    spine.rotation.x =
      spineWalkX * wWalk +
      spineLoungeX * wLounge +
      spineConsoleX * wConsole +
      spinePerformX * wPerform;

    spine.rotation.y =
      ((charState.isMoving ? Math.sin(charState.walkCycle) * 0.05 : 0) + barSway * 0.08 * standingIdle * m) * wWalk +
      (-0.10 + barSway * 0.07 * m) * wLounge +
      (barSway * 0.13 * m) * wConsole +
      (barSway * 0.11 * m) * wPerform;

    spine.rotation.z =
      (barSway * 0.045 * standingIdle * m) * wWalk +
      (barSway * 0.035 * m) * wLounge +
      (barSway * 0.055 * m) * wConsole +
      (barSway * 0.045 * m) * wPerform;

    // Head nod, turn & tilt locked to active BPM groove
    const headNod =
      wPerform * (0.04 + (1 - m) * Math.sin(time * 2.6) * 0.03 + (beat * 0.11 + pulse * 0.06) * m) +
      wConsole * (0.12 + (beat * 0.15 + pulse * 0.07) * m) +
      wLounge * (0.08 + (1 - m) * Math.sin(time * 1.2) * 0.02 + (beat * 0.13 + pulse * 0.06) * m) +
      wWalk * (
        (1 - m) * Math.sin(time * 1.6) * 0.012 +
        Math.sin(phase) * 0.045 * (1 - standingIdle) * m +
        (0.03 + beat * 0.11 + pulse * 0.05) * standingIdle * m
      );
    head.rotation.x = headNod;
    head.rotation.y =
      wLounge * (0.14 + barSway * 0.11 * m) +
      wPerform * ((1 - m) * Math.sin(time * 1.5) * 0.08 + barSway * 0.12 * m) +
      wConsole * ((1 - m) * Math.sin(time * 0.85) * 0.04 + barSway * 0.16 * m) +
      wWalk * (barSway * 0.10 * standingIdle * m);
    head.rotation.z =
      wWalk * (-barSway * 0.04 * standingIdle * m) +
      wLounge * (-barSway * 0.04 * m) +
      wConsole * (-barSway * 0.05 * m) +
      wPerform * (-barSway * 0.04 * m);

    // Singing jaw animation in Perform mode synced to music vocal energy
    jawGroup.rotation.x = wPerform * (0.04 + Math.abs(Math.sin(time * 6.5)) * (0.08 + (rmsEnergy + midEnergy) * 0.11) + pulse * 0.05);

    // Beat-reactive dreadlock & 'AC' silver pendant bounce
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

    pendantGroup.rotation.z = -barSway * 0.10 * m;
    pendantGroup.rotation.x = (0.04 + pulse * 0.10) * m;

    // Legs (leftLeg = +X, rightLeg = -X; in lounge knees clear sofa edge & Jordans rest on rug)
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

    leftLeg.foot.rotation.x =
      (-walkKneeHip * standingIdle) * wWalk +
      (-Math.max(0, -beat) * 0.07 * m) * wLounge +
      (-perfKneeHip) * wPerform;
    rightLeg.foot.rotation.x =
      ((-walkKneeHip - Math.max(0, beat) * 0.14 * m) * standingIdle) * wWalk +
      (-Math.max(0, beat) * 0.16 * m) * wLounge +
      (-Math.max(0, beat) * 0.14 * m) * wConsole +
      (-perfKneeHip - Math.max(0, beat) * 0.10 * m) * wPerform;

    // Arms (leftArm = +X with Silver Watch; rightArm = -X)
    const armSwing = charState.isMoving ? Math.sin(charState.walkCycle) * 0.42 : 0;

    // Left Arm (with Silver Watch)
    leftArm.shoulder.rotation.x =
      ((-armSwing) + (-0.24 - beatBounce * 0.12) * standingIdle * m) * wWalk +
      (-0.18 - beatBounce * 0.05 * m) * wLounge +
      (-0.78 + (beat * 0.12) * m) * wConsole +
      (-0.56 + (-beat * 0.14 - pulse * 0.08) * m) * wPerform;
    leftArm.shoulder.rotation.z =
      (0.09 + (0.02 + barSway * 0.03) * standingIdle * m) * wWalk +
      0.24 * wLounge +
      (0.14 + (halfBar * 0.06) * m) * wConsole +
      (0.22 + (barSway * 0.05) * m) * wPerform;
    leftArm.elbow.rotation.x =
      ((-0.14 - Math.max(0, armSwing) * 0.25) + (-0.38 - Math.max(0, beat) * 0.24 - pulse * 0.12) * standingIdle * m) * wWalk +
      (-0.78 - beat * 0.09 * m) * wLounge +
      (-0.68 + (-beat * 0.15 - pulse * 0.08) * m) * wConsole +
      (-1.05 + (halfBar * 0.18 - pulse * 0.10) * m) * wPerform;
    leftArm.elbow.rotation.y =
      (-0.14 * standingIdle * m) * wWalk +
      (-0.22) * wPerform +
      (-0.16) * wConsole;
    leftArm.hand.rotation.x =
      ((-beat * 0.18) * standingIdle * m) * wWalk +
      (-beat * 0.16 * m) * wLounge +
      (halfBar * 0.16 * m) * wConsole +
      (beat * 0.20 * m) * wPerform;

    // Right Arm
    rightArm.shoulder.rotation.x =
      (armSwing + (-0.20 - Math.abs(halfBar) * 0.10) * standingIdle * m) * wWalk +
      (-0.14 - beatBounce * 0.04 * m) * wLounge +
      (-0.82 + (-beat * 0.12) * m) * wConsole +
      (-0.36 + (beat * 0.12 - midEnergy * 0.14) * m) * wPerform;
    rightArm.shoulder.rotation.z =
      (-0.09 + (-0.02 + barSway * 0.03) * standingIdle * m) * wWalk +
      (-0.22) * wLounge +
      (-0.14 + (halfBar * 0.06) * m) * wConsole +
      (-0.16 - (barSway * 0.04) * m) * wPerform;
    rightArm.elbow.rotation.x =
      ((-0.14 - Math.max(0, -armSwing) * 0.25) + (-0.32 - Math.max(0, -beat) * 0.22 - pulse * 0.10) * standingIdle * m) * wWalk +
      (-0.82 + beat * 0.07 * m) * wLounge +
      (-0.65 + (beat * 0.15 - pulse * 0.08) * m) * wConsole +
      (-0.78 + (-halfBar * 0.20 - pulse * 0.12) * m) * wPerform;
    rightArm.hand.rotation.x =
      ((beat * 0.15) * standingIdle * m) * wWalk +
      (beat * 0.14 * m) * wLounge +
      (-halfBar * 0.16 * m) * wConsole +
      (-beat * 0.18 * m) * wPerform;
  }

  function update(dt, time, telemetry = null) {
    const activePlay = Boolean(telemetry && telemetry.activated && telemetry.playing);
    const bpm = activePlay && telemetry.bpm ? telemetry.bpm : 96;
    charState.musicBlend += ((activePlay ? 1 : 0) - charState.musicBlend) * Math.min(1, dt * 4.5);
    if (activePlay || charState.musicBlend > 0.01) {
      charState.musicPhase = (charState.musicPhase + dt * (bpm / 60) * Math.PI * 2) % (Math.PI * 16);
    }

    // 1. Follow queued waypoints cleanly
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
        root.position.x += (dx / dist) * moveStep;
        root.position.z += (dz / dist) * moveStep;
        root.position.y = getFloorY(root.position.x, root.position.z);

        const targetYaw = Math.atan2(dx, dz);
        const yawDiff = normalizeAngle(targetYaw - root.rotation.y);
        root.rotation.y = normalizeAngle(root.rotation.y + yawDiff * Math.min(1, dt * 10));
        charState.isMoving = true;
      }
    } else if (charState.mode !== 'walk') {
      // Smoothly turn to target anchor facing
      const yawDiff = normalizeAngle(charState.finalRotY - root.rotation.y);
      root.rotation.y = normalizeAngle(root.rotation.y + yawDiff * Math.min(1, dt * 9));
    }

    // 2. Smooth pose blend weights
    const blendRate = Math.min(1, dt * 6.5);
    for (const m of ['lounge', 'perform', 'console']) {
      const target = charState.mode === m ? 1 : 0;
      charState.poseBlend[m] += (target - charState.poseBlend[m]) * blendRate;
    }
    updateHeadphonesVisibility();

    // 3. Advance walk gait
    if (charState.isMoving) {
      charState.walkCycle += dt * 7.8;
    }

    // 4. Natural eye blink
    charState.blinkTimer -= dt;
    if (charState.blinkTimer <= 0) {
      charState.blinkProgress += dt * 7.5;
      if (charState.blinkProgress >= Math.PI) {
        charState.blinkProgress = 0;
        charState.blinkTimer = 2.4 + (time % 2.5);
      }
      const blinkAmt = Math.sin(charState.blinkProgress);
      eyelids.forEach((lid) => {
        lid.rotation.x = THREE.MathUtils.lerp(-0.75, 0.08, blinkAmt);
      });
    }

    applyPoses(time, telemetry);
  }

  return {
    group: root,
    setMode,
    walkTo,
    moveByDirection,
    update,
    isNearBoothDoor,
    getMode: () => charState.targetMode,
    getActivePose: () => charState.mode,
    isMoving: () => charState.isMoving,
    isSeatedAtConsole: () => charState.mode === 'console' || charState.poseBlend.console > 0.65,
    getPosition: () => root.position,
    getRotationY: () => root.rotation.y,
    getHeadWorldPosition: (out = new THREE.Vector3()) => head.getWorldPosition(out),
  };
}
