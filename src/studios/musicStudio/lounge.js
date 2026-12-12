import * as THREE from 'three';

export function createLoungeSpace(textures, roomMaterials) {
  const group = new THREE.Group();
  group.name = 'StudioLounge';

  // Materials
  const cognacLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.cognacLeather.map,
    roughnessMap: textures.cognacLeather.roughnessMap,
    bumpMap: textures.cognacLeather.bumpMap,
    bumpScale: 0.005,
    roughness: 0.46,
    metalness: 0.04,
  });

  const charcoalWoolMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.005,
    color: 0x262a31,
    roughness: 0.95,
    metalness: 0.02,
  });

  const warmThrowMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    color: 0x5c4a3c,
    roughness: 0.96,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.52,
    metalness: 0.04,
  });

  const travertineMat = new THREE.MeshStandardMaterial({
    map: textures.travertine.map,
    roughnessMap: textures.travertine.roughnessMap,
    bumpMap: textures.travertine.bumpMap,
    bumpScale: 0.006,
    roughness: 0.62,
    metalness: 0.06,
  });

  const blackenedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x15181d,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.38,
    metalness: 0.86,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99b62,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.3,
    metalness: 0.9,
  });

  const smokedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x262930,
    transparent: true,
    opacity: 0.52,
    roughness: 0.08,
    metalness: 0.1,
  });

  const warmGlowMat = roomMaterials.warmLedMat;

  // =========================================================================
  // 1. OVERSIZED TEXTURED WOOL LOUNGE AREA RUG (x = -4.9..+0.4, z = +0.55..+3.55)
  // =========================================================================
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.018, 3.05),
    new THREE.MeshStandardMaterial({
      map: textures.rug.map,
      bumpMap: textures.rug.bumpMap,
      bumpScale: 0.007,
      color: 0x353331,
      roughness: 0.97,
    })
  );
  rug.position.set(-2.35, 0.009, 2.08);
  rug.receiveShadow = true;
  group.add(rug);

  // =========================================================================
  // 2. DEEP LOW-SLUNG L-SHAPED COGNAC LEATHER MODULAR SECTIONAL SOFA
  // =========================================================================
  const sofa = new THREE.Group();
  sofa.position.set(-2.85, 0, 2.22);

  // Main rear section running along X (facing -Z toward console & booth)
  const plinthMain = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 1.02), blackenedSteelMat);
  plinthMain.position.set(0, 0.08, 0.62);
  plinthMain.castShadow = true;
  plinthMain.receiveShadow = true;
  sofa.add(plinthMain);

  // Subtle warm under-sofa architectural LED glow strip
  const sofaUnderLed = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.014, 0.018), warmGlowMat);
  sofaUnderLed.position.set(0, 0.03, 0.12);
  sofa.add(sofaUnderLed);

  // 3 deep plush cognac-leather seat cushions (rear run)
  for (let i = 0; i < 3; i++) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 0.94), cognacLeatherMat);
    seat.position.set(-1.06 + i * 1.06, 0.28, 0.58);
    seat.castShadow = true;
    seat.receiveShadow = true;
    sofa.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.42, 0.22), cognacLeatherMat);
    back.position.set(-1.06 + i * 1.06, 0.58, 1.01);
    back.castShadow = true;
    sofa.add(back);
  }

  // Chaise / L-Return Wing along the left (-X near Crittall window, facing +X into lounge)
  const plinthChaise = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 1.82), blackenedSteelMat);
  plinthChaise.position.set(-1.10, 0.08, -0.78);
  plinthChaise.castShadow = true;
  sofa.add(plinthChaise);

  const chaiseSeat1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.92), cognacLeatherMat);
  chaiseSeat1.position.set(-1.10, 0.28, -0.35);
  chaiseSeat1.castShadow = true;
  sofa.add(chaiseSeat1);

  const chaiseSeat2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.88), cognacLeatherMat);
  chaiseSeat2.position.set(-1.10, 0.28, -1.26);
  chaiseSeat2.castShadow = true;
  sofa.add(chaiseSeat2);

  // Low sculptural backrest & wide armrest on chaise outer (-X) edge
  const chaiseArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 1.88), cognacLeatherMat);
  chaiseArm.position.set(-1.54, 0.48, -0.68);
  chaiseArm.castShadow = true;
  sofa.add(chaiseArm);

  // Right-end wide leather armrest
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 1.02), cognacLeatherMat);
  rightArm.position.set(1.56, 0.44, 0.60);
  rightArm.castShadow = true;
  sofa.add(rightArm);

  // Cozy Charcoal Wool Throw Pillows + Draped Knit Throw Blanket
  const pillowConfigs = [
    { pos: [-1.18, 0.55, 0.78], rot: [0.22, 0.38, 0.06], mat: charcoalWoolMat },
    { pos: [-0.15, 0.54, 0.82], rot: [0.24, -0.12, -0.05], mat: warmThrowMat },
    { pos: [1.08, 0.55, 0.78], rot: [0.22, -0.36, 0.04], mat: charcoalWoolMat },
    { pos: [-1.32, 0.54, -0.42], rot: [0.05, 1.48, 0.22], mat: warmThrowMat },
  ];
  pillowConfigs.forEach((p) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.13), p.mat);
    pil.position.set(...p.pos);
    pil.rotation.set(...p.rot);
    pil.castShadow = true;
    sofa.add(pil);
  });

  // Draped knit throw over chaise edge
  const throwTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.52), warmThrowMat);
  throwTop.position.set(-1.08, 0.415, -1.35);
  sofa.add(throwTop);
  const throwDrop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.30, 0.032), warmThrowMat);
  throwDrop.position.set(-1.08, 0.26, -1.61);
  sofa.add(throwDrop);

  group.add(sofa);

  // =========================================================================
  // 3. MONOLITHIC HONED TRAVERTINE & BLACKENED-STEEL COFFEE TABLE
  // =========================================================================
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-2.05, 0, 1.56);

  const tablePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.72), blackenedSteelMat);
  tablePlinth.position.y = 0.11;
  tablePlinth.castShadow = true;
  tablePlinth.receiveShadow = true;
  tableGroup.add(tablePlinth);

  // Recessed warm LED glow beneath travertine slab
  const tableLed = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.015, 0.76), warmGlowMat);
  tableLed.position.y = 0.225;
  tableGroup.add(tableLed);

  const tableSlab = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 0.96), travertineMat);
  tableSlab.position.y = 0.28;
  tableSlab.castShadow = true;
  tableSlab.receiveShadow = true;
  tableGroup.add(tableSlab);

  // Coffee Table Props: Art Books, Vinyl Sleeve, Smoked Whiskey Tumblers, Warm Votive Lantern
  const book1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.032, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.65 })
  );
  book1.position.set(-0.36, 0.34, 0.12);
  book1.rotation.y = 0.12;
  tableGroup.add(book1);

  const book2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.026, 0.21),
    new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.6 })
  );
  book2.position.set(-0.35, 0.37, 0.11);
  book2.rotation.y = -0.06;
  tableGroup.add(book2);

  // Two Smoked Crystal Tumblers on Walnut Coasters
  for (const [gx, gz] of [[0.28, -0.14], [0.44, 0.04]]) {
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 16), walnutMat);
    coaster.position.set(gx, 0.329, gz);
    tableGroup.add(coaster);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.088, 18), smokedGlassMat);
    glass.position.set(gx, 0.376, gz);
    tableGroup.add(glass);
  }

  // Warm Ambient Glass Votive Candle / Studio Lantern
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.024, 18), brassMat);
  lanternBase.position.set(0.02, 0.336, -0.16);
  tableGroup.add(lanternBase);
  const lanternGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 16), warmGlowMat);
  lanternGlow.position.set(0.02, 0.382, -0.16);
  tableGroup.add(lanternGlow);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.11, 18), smokedGlassMat);
  lanternGlass.position.set(0.02, 0.398, -0.16);
  tableGroup.add(lanternGlass);

  group.add(tableGroup);

  // =========================================================================
  // 4. ACCENT LOUNGE ARMCHAIR (Walnut & Dark Leather, angled on right of rug)
  // =========================================================================
  const accentChair = new THREE.Group();
  accentChair.position.set(-0.22, 0, 1.38);
  accentChair.rotation.y = -2.25;

  for (const sx of [-0.34, 0.34]) {
    const sideLegF = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.055), walnutMat);
    sideLegF.position.set(sx, 0.28, 0.28);
    accentChair.add(sideLegF);
    const sideLegB = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.055), walnutMat);
    sideLegB.position.set(sx, 0.24, -0.28);
    accentChair.add(sideLegB);
    const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, 0.64), walnutMat);
    armRail.position.set(sx, 0.56, 0.0);
    accentChair.add(armRail);
  }
  const acSeat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.60), charcoalWoolMat);
  acSeat.position.set(0, 0.36, 0.02);
  acSeat.rotation.x = -0.1;
  acSeat.castShadow = true;
  accentChair.add(acSeat);

  const acBack = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.11), charcoalWoolMat);
  acBack.position.set(0, 0.62, -0.24);
  acBack.rotation.x = -0.24;
  acBack.castShadow = true;
  accentChair.add(acBack);
  group.add(accentChair);

  // =========================================================================
  // 5. SCULPTURAL BRUSHED-BRASS ARC FLOOR LAMP (Behind sofa corner)
  // =========================================================================
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-4.95, 0, 3.42);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 24), travertineMat);
  lampBase.position.y = 0.04;
  lampBase.castShadow = true;
  lampGroup.add(lampBase);

  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 2.15, 12), brassMat);
  lampStem.position.y = 1.12;
  lampGroup.add(lampStem);

  // Clean angled cantilever arm terminating at the top of the dome shade
  const armStart = new THREE.Vector3(0, 2.16, 0);
  const armEnd = new THREE.Vector3(0.92, 2.34, -0.72);
  const armVec = new THREE.Vector3().subVectors(armEnd, armStart);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, armVec.length(), 12), brassMat);
  lampArm.position.copy(armStart).addScaledVector(armVec, 0.5);
  lampArm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), armVec.clone().normalize());
  lampGroup.add(lampArm);

  const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), blackenedSteelMat);
  lampShade.position.set(0.92, 2.22, -0.72);
  lampGroup.add(lampShade);

  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), warmGlowMat);
  lampBulb.position.set(0.92, 2.14, -0.72);
  lampGroup.add(lampBulb);
  group.add(lampGroup);

  // =========================================================================
  // 6. BACK-WALL LISTENING CREDENZA, HI-FI TURNTABLE & VINYL LIBRARY (z = +3.72)
  // =========================================================================
  const credenza = new THREE.Group();
  credenza.position.set(2.35, 0, 3.68);

  const credBody = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.56, 0.52), walnutMat);
  credBody.position.y = 0.44;
  credBody.castShadow = true;
  credBody.receiveShadow = true;
  credenza.add(credBody);

  // Fluted blackened-steel credenza legs
  for (const lx of [-1.18, 0, 1.18]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.42), blackenedSteelMat);
    leg.position.set(lx, 0.08, 0);
    credenza.add(leg);
  }

  // Warm LED shadow wash behind credenza
  const credLed = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.016, 0.02), warmGlowMat);
  credLed.position.set(0, 0.72, 0.25);
  credenza.add(credLed);

  // Matte-Black & Brass Hi-Fi Turntable on Credenza
  const ttPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.36), blackenedSteelMat);
  ttPlinth.position.set(-0.62, 0.75, 0);
  credenza.add(ttPlinth);

  const ttPlatter = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.018, 28), brassMat);
  ttPlatter.position.set(-0.66, 0.785, 0);
  credenza.add(ttPlatter);

  const vinylDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.005, 28),
    new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.22, metalness: 0.35 })
  );
  vinylDisc.position.set(-0.66, 0.796, 0);
  credenza.add(vinylDisc);

  const vinylLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.046, 0.007, 20),
    new THREE.MeshStandardMaterial({ color: 0xc86432, roughness: 0.6 })
  );
  vinylLabel.position.set(-0.66, 0.797, 0);
  credenza.add(vinylLabel);

  const tonearm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.20, 8), brassMat);
  tonearm.rotation.x = Math.PI / 2;
  tonearm.rotation.z = 0.25;
  tonearm.position.set(-0.46, 0.806, -0.02);
  credenza.add(tonearm);

  // Stacked Vinyl Records in Brass Rack (Right side of credenza)
  const recordColors = [0x1c2026, 0x6b3a28, 0x243442, 0x8b6b46, 0x2e2926, 0x16191f, 0x4d3c34, 0x2a3b38];
  for (let i = 0; i < 14; i++) {
    const rec = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.31, 0.31),
      new THREE.MeshStandardMaterial({
        color: recordColors[i % recordColors.length],
        roughness: 0.72,
      })
    );
    rec.position.set(0.32 + i * 0.024, 0.875, 0);
    rec.rotation.z = i === 13 ? -0.14 : 0;
    credenza.add(rec);
  }

  // Warm Architectural Table Lamp on Credenza
  const tLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.14, 18), blackenedSteelMat);
  tLampBase.position.set(1.02, 0.79, 0);
  credenza.add(tLampBase);
  const tLampDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), brassMat);
  tLampDome.position.set(1.02, 0.96, 0);
  credenza.add(tLampDome);
  const tLampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), warmGlowMat);
  tLampBulb.position.set(1.02, 0.90, 0);
  credenza.add(tLampBulb);

  // Framed Minimalist Architectural Acoustic Artwork above Credenza with LED Halo
  const artHalo = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.06, 0.02), warmGlowMat);
  artHalo.position.set(0, 1.88, 0.37);
  credenza.add(artHalo);

  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.12, 0.05), blackenedSteelMat);
  artFrame.position.set(0, 1.88, 0.33);
  credenza.add(artFrame);

  const artCanvas = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 1.02, 0.055),
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.88 })
  );
  artCanvas.position.set(0, 1.88, 0.325);
  credenza.add(artCanvas);

  // Minimalist geometric relief lines on artwork
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.66 - i * 0.06, 0.03), brassMat);
    bar.position.set(-0.42 + i * 0.21, 1.88, 0.29);
    credenza.add(bar);
  }

  group.add(credenza);

  // =========================================================================
  // 7. ARCHITECTURAL INDOOR OLIVE / FICUS TREE IN CONCRETE PLANTER (Corner)
  // =========================================================================
  const planter = new THREE.Group();
  planter.position.set(4.85, 0, 3.35);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.23, 0.48, 20),
    new THREE.MeshStandardMaterial({ color: 0x2b2e34, roughness: 0.88 })
  );
  pot.position.y = 0.24;
  pot.castShadow = true;
  planter.add(pot);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2d22, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d402c, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 1.05, 10), trunkMat);
  trunk.position.y = 0.92;
  trunk.rotation.z = 0.06;
  planter.add(trunk);

  const foliageClusters = [
    [0.0, 1.56, 0.0, 0.34],
    [-0.22, 1.42, 0.14, 0.26],
    [0.24, 1.38, -0.12, 0.25],
    [0.08, 1.72, 0.16, 0.22],
    [-0.14, 1.68, -0.18, 0.24],
    [0.18, 1.24, 0.18, 0.21],
  ];
  foliageClusters.forEach(([fx, fy, fz, fr]) => {
    const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(fr, 1), leafMat);
    cluster.position.set(fx, fy, fz);
    cluster.castShadow = true;
    planter.add(cluster);
  });

  group.add(planter);

  return {
    group,
    walkableMeshes: [rug],
    update(dt = 0.016, isPlaying = false) {
      if (isPlaying) {
        const spin = dt * 1.85;
        vinylDisc.rotation.y -= spin;
        vinylLabel.rotation.y -= spin;
      }
    },
  };
}
