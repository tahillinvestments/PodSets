import * as THREE from 'three';

function createPlaqueTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181512';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(196, 152, 98, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#c89b66';
  ctx.font = '600 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S T U D I O   0 4', 256, 54);

  ctx.fillStyle = '#8b7a68';
  ctx.font = '500 14px monospace';
  ctx.fillText('ANALOG · ACOUSTIC ARCHITECTURE', 256, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createOnAirTexture(active = true) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = active ? 'rgba(218, 72, 54, 0.65)' : 'rgba(70, 74, 82, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = active ? '#ef5944' : '#31343b';
  ctx.font = '700 66px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ON  AIR', 256, 82);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createRoom(textures) {
  const group = new THREE.Group();
  group.name = 'LoftRoom';

  // Shared Architectural Materials
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.012,
    roughness: 0.92,
    metalness: 0.04,
  });

  const darkConcreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.01,
    color: 0x72767d,
    roughness: 0.88,
    metalness: 0.05,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.microcement.map,
    roughnessMap: textures.microcement.roughnessMap,
    bumpMap: textures.microcement.bumpMap,
    bumpScale: 0.004,
    roughness: 0.72,
    metalness: 0.08,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.56,
    metalness: 0.04,
  });

  const blackenedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughnessMap: textures.brushedMetal.roughnessMap,
    bumpMap: textures.brushedMetal.bumpMap,
    bumpScale: 0.002,
    roughness: 0.42,
    metalness: 0.86,
  });

  const brushedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc2955d,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.34,
    metalness: 0.88,
  });

  const darkFeltMat = new THREE.MeshStandardMaterial({
    color: 0x111216,
    roughness: 0.96,
    metalness: 0.02,
  });

  const woolPanelMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.006,
    color: 0x262930,
    roughness: 0.94,
    metalness: 0.02,
  });

  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xffd199,
    emissive: new THREE.Color('#ffaa58'),
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });

  const softboxSilkMat = new THREE.MeshStandardMaterial({
    color: 0xfff3e2,
    emissive: new THREE.Color('#ffdfb8'),
    emissiveIntensity: 2.8,
    roughness: 0.5,
  });

  // ------------------------------------------------------------------
  // 1. HONED MICROCEMENT FLOOR & WOOL AREA RUG
  // ------------------------------------------------------------------
  const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.16, 7.2), floorMat);
  floorSlab.position.set(0, -0.08, 0.6);
  floorSlab.receiveShadow = true;
  group.add(floorSlab);

  const rugMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.01,
    color: 0x828791,
    roughness: 0.96,
    metalness: 0.02,
  });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.012, 3.1), rugMat);
  rug.position.set(0, 0.006, -0.15);
  rug.receiveShadow = true;
  group.add(rug);

  const rugTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.34, 0.009, 3.14),
    new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.95 })
  );
  rugTrim.position.set(0, 0.0045, -0.15);
  rugTrim.receiveShadow = true;
  group.add(rugTrim);

  // ------------------------------------------------------------------
  // 2. BACK ARCHITECTURAL FEATURE WALL (z = -3.0)
  // ------------------------------------------------------------------
  const backBackdrop = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.8, 0.14), darkFeltMat);
  backBackdrop.position.set(0, 1.9, -3.07);
  backBackdrop.receiveShadow = true;
  group.add(backBackdrop);

  // Center Board-Formed Concrete Monolith
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(3.84, 3.8, 0.14), concreteMat);
  monolith.position.set(0, 1.9, -2.95);
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  group.add(monolith);

  // Recessed concrete architectural reveal seams & Tadao Ando tie-rod dimples
  const seamMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.85 });
  [-0.96, 0, 0.96].forEach((sx) => {
    const vSeam = new THREE.Mesh(new THREE.BoxGeometry(0.01, 3.8, 0.006), seamMat);
    vSeam.position.set(sx, 1.9, -2.878);
    group.add(vSeam);
  });
  [0.95, 1.9, 2.85].forEach((sy) => {
    const hSeam = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.01, 0.006), seamMat);
    hSeam.position.set(0, sy, -2.878);
    group.add(hSeam);
  });

  const tieGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.008, 12);
  tieGeo.rotateX(Math.PI / 2);
  const tieX = [-1.44, -0.48, 0.48, 1.44];
  const tieY = [0.48, 1.42, 2.38, 3.32];
  const tieMesh = new THREE.InstancedMesh(tieGeo, blackenedSteelMat, tieX.length * tieY.length);
  const dummy = new THREE.Object3D();
  let tIdx = 0;
  for (const x of tieX) {
    for (const y of tieY) {
      dummy.position.set(x, y, -2.878);
      dummy.updateMatrix();
      tieMesh.setMatrixAt(tIdx++, dummy.matrix);
    }
  }
  group.add(tieMesh);

  // Vertical Shadow-Gap Warm LED Channels flanking Concrete Monolith
  [-1.97, 1.97].forEach((gx) => {
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 3.56, 0.02), warmLedMat);
    ledStrip.position.set(gx, 1.88, -2.99);
    group.add(ledStrip);
  });

  // Cantilevered Blackened-Steel Upper Light Cove
  const coveCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.06, 0.28), blackenedSteelMat);
  coveCanopy.position.set(0, 2.88, -2.76);
  coveCanopy.castShadow = true;
  group.add(coveCanopy);

  const coveLed = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.014, 0.03), warmLedMat);
  coveLed.position.set(0, 2.845, -2.74);
  group.add(coveLed);

  // Staggered Blackened-Oak 3D Acoustic Diffusion Relief centered on monolith
  const reliefGroup = new THREE.Group();
  reliefGroup.position.set(0, 2.02, -2.875);
  const reliefFrame = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.68, 0.03), blackenedSteelMat);
  reliefFrame.castShadow = true;
  reliefGroup.add(reliefFrame);

  const bronzeTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.034), brushedBrassMat);
  reliefGroup.add(bronzeTrim);

  const reliefBacking = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.59, 0.038), darkFeltMat);
  reliefGroup.add(reliefBacking);

  const cols = 20;
  const rows = 8;
  const blockW = 1.40 / cols;
  const blockH = 0.54 / rows;
  const blockGeo = new THREE.BoxGeometry(blockW * 0.9, blockH * 0.9, 1);
  const blockMat = new THREE.MeshStandardMaterial({
    color: 0x191716,
    roughness: 0.72,
    metalness: 0.08,
  });
  const blockInstances = new THREE.InstancedMesh(blockGeo, blockMat, cols * rows);
  blockInstances.castShadow = true;
  blockInstances.receiveShadow = true;
  let bIdx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Prime-number-inspired quadratic residue acoustic diffuser profile
      const depth = 0.018 + (((c * c + r * 3) % 7) / 6) * 0.044;
      dummy.position.set(
        -0.70 + (c + 0.5) * blockW,
        -0.27 + (r + 0.5) * blockH,
        0.02 + depth / 2
      );
      dummy.scale.set(1, 1, depth);
      dummy.updateMatrix();
      blockInstances.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  reliefGroup.add(blockInstances);
  group.add(reliefGroup);

  // Subtle Embossed Studio Plaque below relief
  const plaqueTex = createPlaqueTexture();
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.14, 0.012),
    new THREE.MeshStandardMaterial({
      map: plaqueTex,
      roughness: 0.38,
      metalness: 0.65,
    })
  );
  plaque.position.set(0, 1.50, -2.874);
  group.add(plaque);

  // Flanking Smoked-Walnut Vertical Acoustic Slat Wings
  const slatGeo = new THREE.BoxGeometry(0.028, 3.8, 0.04);
  const slatPositionsX = [];
  for (let x = -4.12; x <= -2.06; x += 0.052) slatPositionsX.push(x);
  for (let x = 2.06; x <= 4.12; x += 0.052) slatPositionsX.push(x);

  const slatMesh = new THREE.InstancedMesh(slatGeo, walnutMat, slatPositionsX.length);
  slatMesh.castShadow = true;
  slatMesh.receiveShadow = true;
  slatPositionsX.forEach((sx, idx) => {
    // Trim slats cleanly behind the right-side built-in shelving niche
    const inNiche = sx > 2.28 && sx < 3.68;
    dummy.position.set(sx, inNiche ? 0.38 : 1.9, -2.98);
    dummy.scale.set(1, inNiche ? 0.2 : 1, 1);
    dummy.updateMatrix();
    slatMesh.setMatrixAt(idx, dummy.matrix);
  });
  group.add(slatMesh);

  // ------------------------------------------------------------------
  // 3. RIGHT-SIDE BUILT-IN BLACKENED-STEEL SHELVING NICHE
  // ------------------------------------------------------------------
  const nicheGroup = new THREE.Group();
  nicheGroup.position.set(2.98, 0, -2.86);

  // Niche dark steel surround box
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.96, 0.04), darkConcreteMat);
  nicheBack.position.set(0, 1.74, -0.10);
  nicheBack.receiveShadow = true;
  nicheGroup.add(nicheBack);

  const nicheSideL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.96, 0.28), blackenedSteelMat);
  nicheSideL.position.set(-0.68, 1.74, 0.02);
  nicheGroup.add(nicheSideL);

  const nicheSideR = nicheSideL.clone();
  nicheSideR.position.x = 0.68;
  nicheGroup.add(nicheSideR);

  const nicheTop = new THREE.Mesh(new THREE.BoxGeometry(1.39, 0.03, 0.28), blackenedSteelMat);
  nicheTop.position.set(0, 2.71, 0.02);
  nicheGroup.add(nicheTop);

  const shelfHeights = [0.78, 1.38, 1.98];
  shelfHeights.forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.028, 0.26), blackenedSteelMat);
    shelf.position.set(0, sy, 0.02);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    nicheGroup.add(shelf);

    const shelfLed = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.008, 0.014), warmLedMat);
    shelfLed.position.set(0, sy - 0.016, -0.05);
    nicheGroup.add(shelfLed);
  });

  // Curated shelf props (sitting flush on shelf tops: sy + 0.014)
  // Shelf 1 (top = 0.794): Frosted alabaster orb lamp + stacked books
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffe4be,
      emissive: new THREE.Color('#ffaa58'),
      emissiveIntensity: 1.45,
      roughness: 0.45,
    })
  );
  orb.position.set(-0.34, 0.794 + 0.092, 0.03);
  nicheGroup.add(orb);

  const bookColors = [0x1b1c20, 0x2a2521, 0x16181c];
  bookColors.forEach((col, bi) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.28 - bi * 0.02, 0.034, 0.20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
    );
    b.position.set(0.26, 0.794 + 0.017 + bi * 0.034, 0.03);
    b.rotation.y = (bi - 1) * 0.06;
    nicheGroup.add(b);
  });

  // Shelf 2 (top = 1.394): Matte black stoneware vase + vintage rangefinder camera
  const vaseProfile = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.065, 0),
    new THREE.Vector2(0.088, 0.12),
    new THREE.Vector2(0.068, 0.24),
    new THREE.Vector2(0.035, 0.30),
    new THREE.Vector2(0.042, 0.33),
  ];
  const vase = new THREE.Mesh(
    new THREE.LatheGeometry(vaseProfile, 24),
    new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.85, metalness: 0.08 })
  );
  vase.position.set(-0.30, 1.394, 0.03);
  vase.castShadow = true;
  nicheGroup.add(vase);

  // Vintage camera on shelf 2
  const camGroup = new THREE.Group();
  camGroup.position.set(0.25, 1.394, 0.04);
  camGroup.rotation.y = -0.35;
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.085, 0.042),
    new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.55 })
  );
  camBody.position.y = 0.0425;
  camGroup.add(camBody);
  const camTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.152, 0.022, 0.044),
    new THREE.MeshStandardMaterial({ color: 0x8b9098, roughness: 0.3, metalness: 0.88 })
  );
  camTop.position.y = 0.095;
  camGroup.add(camTop);
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, 0.045, 20),
    blackenedSteelMat
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0.01, 0.045, 0.04);
  camGroup.add(camLens);
  nicheGroup.add(camGroup);

  // Shelf 3 (top = 1.994): Brushed-brass geometric sculpture + upright books
  const sculpture = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), brushedBrassMat);
  sculpture.position.set(-0.22, 1.994 + 0.088, 0.03);
  sculpture.rotation.set(0.3, 0.6, 0.2);
  nicheGroup.add(sculpture);

  for (let i = 0; i < 4; i++) {
    const ub = new THREE.Mesh(
      new THREE.BoxGeometry(0.034, 0.24 - (i % 2) * 0.03, 0.18),
      new THREE.MeshStandardMaterial({ color: i === 2 ? 0x3b2a1e : 0x1c1e23, roughness: 0.72 })
    );
    ub.position.set(0.18 + i * 0.04, 1.994 + (0.24 - (i % 2) * 0.03) / 2, 0.03);
    nicheGroup.add(ub);
  }

  group.add(nicheGroup);

  // ------------------------------------------------------------------
  // 4. LOW ARCHITECTURAL CREDENZA & VINYL TURNTABLE (z = -2.62)
  // ------------------------------------------------------------------
  const credenza = new THREE.Group();
  credenza.position.set(0, 0, -2.60);

  // Sled legs (y = 0 to 0.12)
  [-1.56, -0.52, 0.52, 1.56].forEach((lx) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.44), blackenedSteelMat);
    foot.position.set(lx, 0.06, 0);
    foot.castShadow = true;
    credenza.add(foot);
  });

  // Walnut carcass (y = 0.12 to 0.525)
  const credBody = new THREE.Mesh(new THREE.BoxGeometry(3.44, 0.405, 0.48), walnutMat);
  credBody.position.set(0, 0.3225, 0);
  credBody.castShadow = true;
  credBody.receiveShadow = true;
  credenza.add(credBody);

  // 4 handleless matte door fronts with crisp shadow seams
  for (let d = 0; d < 4; d++) {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.375, 0.018),
      new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.52, metalness: 0.08 })
    );
    door.position.set(-1.275 + d * 0.85, 0.3225, 0.248);
    credenza.add(door);
  }

  // Honed dark concrete top slab (y = 0.525 to 0.560)
  const credTop = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.035, 0.50), darkConcreteMat);
  credTop.position.set(0, 0.5425, 0);
  credTop.castShadow = true;
  credTop.receiveShadow = true;
  credenza.add(credTop);

  // Vinyl Turntable at x = -0.96, resting on y = 0.560
  const tt = new THREE.Group();
  tt.position.set(-0.96, 0.560, 0.02);
  const ttPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.048, 0.36), blackenedSteelMat);
  ttPlinth.position.y = 0.024;
  ttPlinth.castShadow = true;
  tt.add(ttPlinth);

  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.016, 36),
    new THREE.MeshStandardMaterial({ color: 0x626770, roughness: 0.28, metalness: 0.88 })
  );
  platter.position.set(-0.04, 0.056, 0);
  tt.add(platter);

  const vinyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.148, 0.148, 0.004, 36),
    new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.26, metalness: 0.2 })
  );
  vinyl.position.set(-0.04, 0.066, 0);
  tt.add(vinyl);

  const vinylLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.005, 24),
    new THREE.MeshStandardMaterial({ color: 0xb98249, roughness: 0.65 })
  );
  vinylLabel.position.set(-0.04, 0.0665, 0);
  tt.add(vinylLabel);

  const tonearmBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.022, 16),
    blackenedSteelMat
  );
  tonearmBase.position.set(0.16, 0.058, -0.09);
  tt.add(tonearmBase);

  const tonearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.22, 10),
    brushedBrassMat
  );
  tonearm.rotation.x = Math.PI / 2;
  tonearm.rotation.z = 0.28;
  tonearm.position.set(0.13, 0.072, 0.01);
  tt.add(tonearm);
  credenza.add(tt);

  // Architectural Dome Table Lamp at x = -1.48, y = 0.560
  const lamp = new THREE.Group();
  lamp.position.set(-1.48, 0.560, 0.02);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.025, 24), blackenedSteelMat);
  lampBase.position.y = 0.0125;
  lamp.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 16), brushedBrassMat);
  lampStem.position.y = 0.18;
  lamp.add(lampStem);
  const lampShade = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.38, metalness: 0.78, side: THREE.DoubleSide })
  );
  lampShade.position.y = 0.32;
  lampShade.castShadow = true;
  lamp.add(lampShade);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), warmLedMat);
  lampBulb.position.y = 0.33;
  lamp.add(lampBulb);
  credenza.add(lamp);

  // Analog Rack Studio Preamp centered on credenza (x = 0, y = 0.560)
  const preamp = new THREE.Group();
  preamp.position.set(0, 0.560, 0.02);
  const preampBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.30), blackenedSteelMat);
  preampBox.position.y = 0.055;
  preampBox.castShadow = true;
  preamp.add(preampBox);
  [-0.14, -0.02].forEach((vx) => {
    const vu = new THREE.Mesh(
      new THREE.PlaneGeometry(0.085, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0xffd39c,
        emissive: new THREE.Color('#ff9d42'),
        emissiveIntensity: 1.35,
        roughness: 0.3,
      })
    );
    vu.position.set(vx, 0.06, 0.151);
    preamp.add(vu);
  });
  [0.09, 0.16, 0.22].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.022, 16), brushedBrassMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.055, 0.156);
    preamp.add(knob);
  });
  credenza.add(preamp);

  // Stacked monographs & basalt bowl at x = +1.12
  [0, 1].forEach((bi) => {
    const bk = new THREE.Mesh(
      new THREE.BoxGeometry(0.34 - bi * 0.03, 0.038, 0.25 - bi * 0.02),
      new THREE.MeshStandardMaterial({ color: bi === 0 ? 0x1a1c20 : 0x2c241e, roughness: 0.8 })
    );
    bk.position.set(1.06, 0.560 + 0.019 + bi * 0.038, 0.02);
    bk.rotation.y = bi * 0.08;
    bk.castShadow = true;
    credenza.add(bk);
  });

  const vessel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.075, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.88 })
  );
  vessel.position.set(1.42, 0.560 + 0.06, 0.02);
  vessel.castShadow = true;
  credenza.add(vessel);

  group.add(credenza);

  // ------------------------------------------------------------------
  // 5. LEFT WALL: INDUSTRIAL CRITTALL STEEL WINDOW (x = -4.2)
  // ------------------------------------------------------------------
  // Piers & Sill
  const pierBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.72), darkConcreteMat);
  pierBack.position.set(-4.2, 1.9, -2.64);
  pierBack.receiveShadow = true;
  group.add(pierBack);

  const pierFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 1.84), darkConcreteMat);
  pierFront.position.set(-4.2, 1.9, 3.28);
  pierFront.receiveShadow = true;
  group.add(pierFront);

  const winBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 4.64), darkConcreteMat);
  winBase.position.set(-4.2, 0.19, 0.04);
  winBase.receiveShadow = true;
  group.add(winBase);

  const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 4.68), blackenedSteelMat);
  winSill.position.set(-4.17, 0.39, 0.04);
  winSill.receiveShadow = true;
  group.add(winSill);

  const winHeader = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 4.64), darkConcreteMat);
  winHeader.position.set(-4.2, 3.63, 0.04);
  group.add(winHeader);

  // Crittall Steel Mullion Grid (z: -2.28 to +2.36, y: 0.41 to 3.46)
  const crittall = new THREE.Group();
  const zMin = -2.28;
  const zMax = 2.36;
  const yMin = 0.41;
  const yMax = 3.46;
  const wSpan = zMax - zMin;
  const hSpan = yMax - yMin;

  // Outer perimeter steel frame
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, wSpan), blackenedSteelMat);
  fTop.position.set(-4.18, yMax - 0.03, (zMin + zMax) / 2);
  crittall.add(fTop);

  const fBot = fTop.clone();
  fBot.position.y = yMin + 0.03;
  crittall.add(fBot);

  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.08, hSpan, 0.06), blackenedSteelMat);
  fL.position.set(-4.18, (yMin + yMax) / 2, zMin + 0.03);
  crittall.add(fL);

  const fR = fL.clone();
  fR.position.z = zMax - 0.03;
  crittall.add(fR);

  // Vertical mullions (5 bays)
  for (let i = 1; i < 5; i++) {
    const mz = zMin + (wSpan * i) / 5;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, hSpan, 0.028), blackenedSteelMat);
    mullion.position.set(-4.18, (yMin + yMax) / 2, mz);
    mullion.castShadow = true;
    crittall.add(mullion);
  }
  // Horizontal transoms (4 bays)
  for (let j = 1; j < 4; j++) {
    const my = yMin + (hSpan * j) / 4;
    const transom = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.028, wSpan), blackenedSteelMat);
    transom.position.set(-4.18, my, (zMin + zMax) / 2);
    transom.castShadow = true;
    crittall.add(transom);
  }

  // Subtle architectural glass sheet catching interior specular highlights without blocking skyline
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(wSpan - 0.04, hSpan - 0.04),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fb3c9,
      transparent: true,
      opacity: 0.11,
      roughness: 0.06,
      metalness: 0.14,
      reflectivity: 0.9,
      depthWrite: false,
    })
  );
  glassPane.rotation.y = Math.PI / 2;
  glassPane.position.set(-4.18, (yMin + yMax) / 2, (zMin + zMax) / 2);
  crittall.add(glassPane);

  group.add(crittall);

  // ------------------------------------------------------------------
  // 6. RIGHT WALL (x = +4.2) & FRONT WALL (z = +4.2)
  // ------------------------------------------------------------------
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 7.2), darkConcreteMat);
  rightWall.position.set(4.2, 1.9, 0.6);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Two large framed charcoal acoustic absorption panels on right wall
  [-1.25, 0.72].forEach((pz) => {
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.55, 1.18), blackenedSteelMat);
    pFrame.position.set(4.11, 1.75, pz);
    pFrame.castShadow = true;
    group.add(pFrame);

    const pCore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.47, 1.10), woolPanelMat);
    pCore.position.set(4.105, 1.75, pz);
    pCore.receiveShadow = true;
    group.add(pCore);
  });

  // Minimalist Recessed ON AIR Architectural Light Box on right wall
  const onAirActiveTex = createOnAirTexture(true);
  const onAirOffTex = createOnAirTexture(false);

  const onAirBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.68), blackenedSteelMat);
  onAirBox.position.set(4.10, 2.48, -0.26);
  group.add(onAirBox);

  const onAirMat = new THREE.MeshStandardMaterial({
    map: onAirActiveTex,
    emissiveMap: onAirActiveTex,
    emissive: new THREE.Color('#ff4936'),
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });
  const onAirFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.20), onAirMat);
  onAirFace.rotation.y = -Math.PI / 2;
  onAirFace.position.set(4.068, 2.48, -0.26);
  group.add(onAirFace);

  // Front/Behind-camera matte charcoal wall (closes the 360 room cleanly)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.8, 0.14), darkConcreteMat);
  frontWall.position.set(0, 1.9, 4.2);
  frontWall.receiveShadow = true;
  group.add(frontWall);

  // Corner acoustic bass traps
  [
    [4.0, -2.8],
    [4.0, 4.0],
  ].forEach(([bx, bz]) => {
    const trap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), woolPanelMat);
    trap.position.set(bx, 1.9, bz);
    trap.rotation.y = Math.PI / 4;
    group.add(trap);
  });

  // ------------------------------------------------------------------
  // 7. CEILING, EXPOSED I-BEAMS, RIGGING TRUSS, SOFTBOXES & PENDANT
  // ------------------------------------------------------------------
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 7.4), darkConcreteMat);
  ceiling.position.set(0, 3.88, 0.6);
  group.add(ceiling);

  // Three transverse blackened-steel structural I-beams
  [-1.65, 0.28, 2.25].forEach((bz) => {
    const web = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.18, 0.03), blackenedSteelMat);
    web.position.set(0, 3.71, bz);
    group.add(web);
    const flange = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.025, 0.14), blackenedSteelMat);
    flange.position.set(0, 3.62, bz);
    group.add(flange);
  });

  // Spiral black HVAC duct near upper right rear corner
  const hvac = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 7.0, 20),
    new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.45, metalness: 0.72 })
  );
  hvac.rotation.x = Math.PI / 2;
  hvac.position.set(3.45, 3.44, 0.6);
  group.add(hvac);

  // Suspended Overhead Lighting Speed-Rail Truss (y = 3.08)
  const trussY = 3.08;
  const railZ = [-0.85, 0.92];
  railZ.forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 3.4, 12), blackenedSteelMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, trussY, rz);
    group.add(rail);
  });
  [-1.55, 1.55].forEach((rx) => {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.82, 12), blackenedSteelMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(rx, trussY, 0.035);
    group.add(cross);

    railZ.forEach((rz) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), blackenedSteelMat);
      rod.position.set(rx, 3.44, rz);
      group.add(rod);
    });
  });

  // Two Studio Softboxes mounted to front rail (y = 2.90, aimed toward Host/Guest)
  [-0.92, 0.92].forEach((sx) => {
    const sb = new THREE.Group();
    sb.position.set(sx, 2.94, 0.90);
    sb.rotation.x = 0.56;
    sb.rotation.y = sx > 0 ? -0.18 : 0.18;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.56), blackenedSteelMat);
    hood.position.y = 0.17;
    sb.add(hood);

    const silk = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.52), softboxSilkMat);
    silk.rotation.x = Math.PI / 2;
    silk.position.y = -0.002;
    sb.add(silk);

    // Egg-crate grid louver slats
    for (let g = -3; g <= 3; g++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.52), darkFeltMat);
      louver.position.set(g * 0.12, -0.02, 0);
      sb.add(louver);
    }
    group.add(sb);
  });

  // Two COB Rim Spotlights on rear truss rail aimed toward Host & Guest
  [-0.95, 0.95].forEach((rx) => {
    const spot = new THREE.Group();
    spot.position.set(rx, 3.00, -1.65);
    spot.rotation.x = -0.58;
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 16), blackenedSteelMat);
    can.rotation.x = Math.PI / 2;
    spot.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), warmLedMat);
    lens.position.z = 0.112;
    spot.add(lens);
    group.add(spot);
  });

  // Minimalist Linear Architectural Pendant Bar centered over table (y = 2.46, z = -0.04)
  const pendantBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.048, 0.046), blackenedSteelMat);
  pendantBar.position.set(0, 2.46, -0.04);
  pendantBar.castShadow = true;
  group.add(pendantBar);

  const pendantStrip = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.01, 0.028), warmLedMat);
  pendantStrip.position.set(0, 2.433, -0.04);
  group.add(pendantStrip);

  [-0.72, 0.72].forEach((cx) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.34, 6), blackenedSteelMat);
    cable.position.set(cx, 3.13, -0.04);
    group.add(cable);
  });

  // ------------------------------------------------------------------
  // 8. SCULPTURAL INDOOR BLACK-OLIVE TREE IN BASALT PLANTER (-3.38, 0, -2.26)
  // ------------------------------------------------------------------
  const treeGroup = new THREE.Group();
  treeGroup.position.set(-3.38, 0, -2.26);

  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.24, 0.44, 28),
    darkConcreteMat
  );
  planter.position.y = 0.22;
  planter.castShadow = true;
  planter.receiveShadow = true;
  treeGroup.add(planter);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.255, 0.255, 0.02, 24),
    new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.98 })
  );
  soil.position.y = 0.42;
  treeGroup.add(soil);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x2b221c, roughness: 0.9 });
  const branchPaths = [
    [new THREE.Vector3(0, 0.41, 0), new THREE.Vector3(0.06, 0.95, 0.04), new THREE.Vector3(0.18, 1.55, 0.12), new THREE.Vector3(0.28, 2.02, 0.16)],
    [new THREE.Vector3(0.05, 0.85, 0.02), new THREE.Vector3(-0.14, 1.32, -0.10), new THREE.Vector3(-0.26, 1.82, -0.18)],
    [new THREE.Vector3(0.11, 1.25, 0.06), new THREE.Vector3(0.30, 1.62, -0.08), new THREE.Vector3(0.42, 1.92, -0.14)],
    [new THREE.Vector3(-0.08, 1.15, -0.05), new THREE.Vector3(-0.22, 1.52, 0.18), new THREE.Vector3(-0.28, 1.86, 0.28)],
  ];
  branchPaths.forEach((pts, i) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const radius = i === 0 ? 0.032 : 0.018;
    const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 8, false), barkMat);
    branch.castShadow = true;
    treeGroup.add(branch);
  });

  // Instanced elliptical dark-olive leaves
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.026, 0.038, 0, 0.085);
  leafShape.quadraticCurveTo(-0.026, 0.038, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x243326,
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const canopyCenters = [
    new THREE.Vector3(0.26, 1.96, 0.15),
    new THREE.Vector3(-0.24, 1.78, -0.16),
    new THREE.Vector3(0.38, 1.86, -0.12),
    new THREE.Vector3(-0.25, 1.82, 0.24),
    new THREE.Vector3(0.08, 1.65, 0.06),
  ];
  const leavesPerCluster = 36;
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, canopyCenters.length * leavesPerCluster);
  leafMesh.castShadow = true;
  let lIdx = 0;
  let seed = 901;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  canopyCenters.forEach((center) => {
    for (let k = 0; k < leavesPerCluster; k++) {
      const a = rand() * Math.PI * 2;
      const r = 0.04 + rand() * 0.24;
      dummy.position.set(
        center.x + Math.cos(a) * r,
        center.y + (rand() - 0.45) * 0.24,
        center.z + Math.sin(a) * r
      );
      dummy.rotation.set(
        (rand() - 0.5) * 1.4,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 1.2
      );
      const sc = 0.75 + rand() * 0.6;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(lIdx++, dummy.matrix);
    }
  });
  treeGroup.add(leafMesh);
  group.add(treeGroup);

  return {
    group,
    materials: {
      warmLedMat,
      softboxSilkMat,
      onAirMat,
      onAirActiveTex,
      onAirOffTex,
    },
    setOnAir(isOnAir) {
      onAirMat.map = isOnAir ? onAirActiveTex : onAirOffTex;
      onAirMat.emissiveMap = isOnAir ? onAirActiveTex : onAirOffTex;
      onAirMat.emissiveIntensity = isOnAir ? 1.6 : 0.08;
      onAirMat.needsUpdate = true;
    },
  };
}
