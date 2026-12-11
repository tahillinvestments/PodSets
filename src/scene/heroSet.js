import * as THREE from 'three';

function createBoxWithChamfer(w, h, d, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createArchitecturalChair(materials, isHost = true) {
  const chair = new THREE.Group();

  // 4-star architectural blackened-steel swivel base (resting on rug top y = 0.012)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.08, 16), materials.blackSteel);
  hub.position.y = 0.065;
  hub.castShadow = true;
  chair.add(hub);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.34), materials.blackSteel);
    arm.position.set(Math.sin(angle) * 0.16, 0.035, Math.cos(angle) * 0.16);
    arm.rotation.y = angle;
    arm.rotation.x = 0.11;
    arm.castShadow = true;
    chair.add(arm);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.016, 12), materials.blackSteel);
    foot.position.set(Math.sin(angle) * 0.31, 0.008, Math.cos(angle) * 0.31);
    chair.add(foot);
  }

  // Pneumatic cylinder stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.33, 16), materials.blackSteel);
  stem.position.y = 0.23;
  stem.castShadow = true;
  chair.add(stem);

  // Curved smoked-walnut under-seat & backrest shell
  const seatShell = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.026, 0.49), materials.walnut);
  seatShell.position.set(0, 0.405, 0.01);
  seatShell.castShadow = true;
  seatShell.receiveShadow = true;
  chair.add(seatShell);

  // Seat cushion (cognac full-grain leather, horizontal stitched channels)
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.068, 0.46), materials.cognacLeather);
  seatBase.position.set(0, 0.448, 0.018);
  seatBase.castShadow = true;
  seatBase.receiveShadow = true;
  chair.add(seatBase);

  for (let c = 0; c < 3; c++) {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.018, 0.135), materials.cognacLeather);
    channel.position.set(0, 0.482, -0.12 + c * 0.14);
    channel.castShadow = true;
    chair.add(channel);
  }

  // Sculpted reclined backrest assembly (at -Z side, leaning slightly back)
  const backAssembly = new THREE.Group();
  backAssembly.position.set(0, 0.43, -0.22);
  backAssembly.rotation.x = -0.16;

  // Walnut curved spine shell
  const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.028), materials.walnut);
  backShell.position.set(0, 0.25, -0.024);
  backShell.castShadow = true;
  backShell.receiveShadow = true;
  backAssembly.add(backShell);

  // Side walnut bolsters
  [-0.255, 0.255].forEach((bx) => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.46, 0.075), materials.walnut);
    bolster.position.set(bx, 0.25, 0.005);
    bolster.rotation.y = bx > 0 ? -0.18 : 0.18;
    backAssembly.add(bolster);
  });

  // Backrest horizontal tufted leather channels
  for (let r = 0; r < 4; r++) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.105, 0.056), materials.cognacLeather);
    pad.position.set(0, 0.075 + r * 0.112, 0.018);
    pad.castShadow = true;
    pad.receiveShadow = true;
    backAssembly.add(pad);
  }

  // Headrest cushion
  const headShell = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.024), materials.walnut);
  headShell.position.set(0, 0.56, -0.01);
  headShell.rotation.x = 0.08;
  backAssembly.add(headShell);

  const headPad = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.048), materials.cognacLeather);
  headPad.position.set(0, 0.56, 0.022);
  headPad.rotation.x = 0.08;
  headPad.castShadow = true;
  backAssembly.add(headPad);

  chair.add(backAssembly);

  // Sleek matte-black steel armrests with cognac leather pads
  [-0.275, 0.275].forEach((ax) => {
    const support = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.19, 0.026), materials.blackSteel);
    support.position.set(ax, 0.51, -0.04);
    chair.add(support);

    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.024, 0.30), materials.cognacLeather);
    armRest.position.set(ax, 0.61, 0.01);
    armRest.castShadow = true;
    chair.add(armRest);
  });

  chair.name = isHost ? 'HostChair' : 'GuestChair';
  return chair;
}

function createBroadcastMicAndBoom(materials, side = -1) {
  // side: -1 = Host (left), +1 = Guest (right)
  const rig = new THREE.Group();

  // Desk C-Clamp on outer table edge (x = side * 1.09, z = +0.12)
  const clampX = side * 1.11;
  const clampZ = 0.12;
  const clampTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.075), materials.blackSteel);
  clampTop.position.set(clampX, 0.747, clampZ);
  clampTop.castShadow = true;
  rig.add(clampTop);

  const clampSide = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.088, 0.075), materials.blackSteel);
  clampSide.position.set(clampX + side * 0.036, 0.71, clampZ);
  rig.add(clampSide);

  const clampBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.075), materials.blackSteel);
  clampBot.position.set(clampX, 0.674, clampZ);
  rig.add(clampBot);

  // Articulated low-profile boom arm segments
  const p0 = new THREE.Vector3(clampX, 0.754, clampZ);
  const p1 = new THREE.Vector3(clampX, 0.87, clampZ);
  const p2 = new THREE.Vector3(side * 0.72, 0.89, -0.04);
  const p3 = new THREE.Vector3(side * 0.54, 1.02, -0.32);

  const addBoomSegment = (a, b, thickness = 0.026) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(thickness, thickness * 0.8, len), materials.anodizedBlack);
    bar.position.copy(mid);
    bar.lookAt(b);
    bar.castShadow = true;
    rig.add(bar);
  };

  addBoomSegment(p0, p1, 0.028);
  addBoomSegment(p1, p2, 0.025);
  addBoomSegment(p2, p3, 0.022);

  // Brass / gunmetal tension pivot knobs
  [p1, p2, p3].forEach((pt) => {
    const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.038, 16), materials.gunmetal);
    joint.rotation.z = Math.PI / 2;
    joint.position.copy(pt);
    rig.add(joint);
  });

  // Shure SM7B-Inspired Dynamic Broadcast Microphone hovering at p3
  const mic = new THREE.Group();
  mic.position.copy(p3);
  // Aim windscreen toward speaker seated at (side * 0.62, 1.15, -0.86)
  mic.lookAt(new THREE.Vector3(side * 0.60, 1.10, -0.84));

  // Dual-sided U-yoke bracket
  const yokeBack = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.014, 0.018), materials.anodizedBlack);
  yokeBack.position.set(0, -0.056, -0.02);
  mic.add(yokeBack);
  [-0.052, 0.052].forEach((yx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.068, 0.02), materials.anodizedBlack);
    arm.position.set(yx, -0.026, -0.02);
    mic.add(arm);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 12), materials.gunmetal);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(yx + Math.sign(yx) * 0.01, 0, -0.02);
    mic.add(screw);
  });

  // Main cylindrical anodized body (oriented along +Z in local space toward speaker)
  const chassis = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.11, 24), materials.anodizedBlack);
  chassis.rotation.x = Math.PI / 2;
  chassis.position.z = -0.02;
  chassis.castShadow = true;
  mic.add(chassis);

  // Brushed gunmetal collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.0355, 0.012, 24), materials.gunmetal);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.032;
  mic.add(collar);

  // Micro-porous acoustic foam windscreen + rounded cap
  const foamCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.037, 0.075, 24), materials.foam);
  foamCyl.rotation.x = Math.PI / 2;
  foamCyl.position.z = 0.072;
  foamCyl.castShadow = true;
  mic.add(foamCyl);

  const foamDome = new THREE.Mesh(new THREE.SphereGeometry(0.038, 24, 16), materials.foam);
  foamDome.position.z = 0.11;
  foamDome.scale.set(1, 1, 0.72);
  foamDome.castShadow = true;
  mic.add(foamDome);

  // Rear XLR connector + routed curved XLR cable back to table grommet
  const xlrPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.035, 12), materials.gunmetal);
  xlrPlug.rotation.x = Math.PI / 2;
  xlrPlug.position.z = -0.092;
  mic.add(xlrPlug);
  rig.add(mic);

  // Smooth braided XLR cable into tabletop grommet at (side * 0.94, 0.74, -0.22)
  const xlrWorld = new THREE.Vector3(0, 0, -0.105).applyMatrix4(mic.matrix);
  mic.updateMatrix();
  xlrWorld.set(0, 0, -0.105).applyEuler(mic.rotation).add(mic.position);

  const cableCurve = new THREE.CatmullRomCurve3([
    xlrWorld,
    new THREE.Vector3(p3.x + side * 0.05, p3.y - 0.08, p3.z + 0.06),
    new THREE.Vector3(p2.x, p2.y - 0.02, p2.z),
    new THREE.Vector3(side * 0.94, 0.80, -0.16),
    new THREE.Vector3(side * 0.94, 0.741, -0.22),
  ]);
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 24, 0.0045, 8, false),
    new THREE.MeshStandardMaterial({ color: 0x0f1013, roughness: 0.7 })
  );
  cableMesh.castShadow = true;
  rig.add(cableMesh);

  return rig;
}

function createAudioConsole(materials, consoleTex) {
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(-0.02, 0.740, -0.18);
  consoleGroup.rotation.y = Math.PI * 0.92;

  // Solid CNC-milled angled wedge chassis (no air gap)
  // After rotateY(PI/2), x -> -z, so x = -0.112 maps to front (+Z, height 0.020) and x = +0.112 maps to rear (-Z, height 0.058)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(-0.112, 0);
  wedgeShape.lineTo(0.112, 0);
  wedgeShape.lineTo(0.112, 0.058);
  wedgeShape.lineTo(-0.112, 0.020);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 0.312,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  wedgeGeo.rotateY(Math.PI / 2);
  wedgeGeo.translate(-0.156, 0, 0);
  const wedgeMesh = new THREE.Mesh(wedgeGeo, materials.anodizedBlack);
  wedgeMesh.castShadow = true;
  wedgeMesh.receiveShadow = true;
  consoleGroup.add(wedgeMesh);

  // Controls deck aligned flush on the angled top slope (rise 0.038 over 0.224 => atan(0.038/0.224) = 0.16805 rad)
  const deck = new THREE.Group();
  deck.position.set(0, 0.041, 0);
  deck.rotation.x = Math.atan2(0.038, 0.224);

  // Live animated OLED Screen
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.145, 0.092),
    new THREE.MeshStandardMaterial({
      map: consoleTex,
      emissiveMap: consoleTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(-0.068, 0.001, -0.048);
  deck.add(screen);

  // 4 Physical Channel Faders in recessed channels
  const faderHeights = [-0.015, 0.012, -0.028, 0.005];
  faderHeights.forEach((fz, idx) => {
    const fx = -0.12 + idx * 0.036;
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.002, 0.075),
      new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.9 })
    );
    slot.position.set(fx, 0.001, 0.048);
    deck.add(slot);

    const faderCap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.011, 0.022), materials.gunmetal);
    faderCap.position.set(fx, 0.0055, 0.048 + fz);
    faderCap.castShadow = true;
    deck.add(faderCap);
  });

  // 4 Machined Rotary Gain Knobs + Master Brass Dial
  for (let k = 0; k < 4; k++) {
    const kx = 0.038 + (k % 2) * 0.048;
    const kz = -0.068 + Math.floor(k / 2) * 0.045;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.014, 16), materials.gunmetal);
    knob.position.set(kx, 0.007, kz);
    deck.add(knob);
  }

  const masterDial = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.016, 20), materials.brass);
  masterDial.position.set(0.118, 0.008, -0.052);
  deck.add(masterDial);

  // 6 Subtle Muted Backlit Sound Pads (smoked amber & slate)
  const padColors = [0xc98744, 0xa84737, 0x505866, 0xb87b3e, 0x454c57, 0x4f685a];
  for (let p = 0; p < 6; p++) {
    const px = 0.036 + (p % 3) * 0.042;
    const pz = 0.028 + Math.floor(p / 3) * 0.042;
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.006, 0.032),
      new THREE.MeshStandardMaterial({
        color: padColors[p],
        emissive: new THREE.Color(padColors[p]),
        emissiveIntensity: p === 0 || p === 1 ? 0.36 : 0.16,
        roughness: 0.42,
      })
    );
    pad.position.set(px, 0.003, pz);
    deck.add(pad);
  }

  consoleGroup.add(deck);
  return consoleGroup;
}

function createCinemaCameraRig(materials, monitorTex, isLeft = true) {
  const camRig = new THREE.Group();
  const pos = isLeft ? new THREE.Vector3(-2.18, 0, 1.56) : new THREE.Vector3(2.22, 0, 1.48);
  const lookAtTarget = isLeft ? new THREE.Vector3(0.58, 1.12, -0.78) : new THREE.Vector3(-0.58, 1.12, -0.78);
  camRig.position.copy(pos);

  // Heavy Tripod Base (3 legs grounded cleanly at y = 0.0)
  const apexY = 1.24;
  const spreadR = 0.44;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.35;
    const footPt = new THREE.Vector3(Math.cos(a) * spreadR, 0.01, Math.sin(a) * spreadR);
    const apexPt = new THREE.Vector3(Math.cos(a) * 0.045, apexY, Math.sin(a) * 0.045);

    const dir = new THREE.Vector3().subVectors(apexPt, footPt);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, dir.length(), 10), materials.anodizedBlack);
    leg.position.copy(footPt).addScaledVector(dir, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    leg.castShadow = true;
    camRig.add(leg);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.02, 12), materials.blackSteel);
    foot.position.set(footPt.x, 0.01, footPt.z);
    camRig.add(foot);
  }

  // Center Spider & Fluid Head
  const spider = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.08, 16), materials.blackSteel);
  spider.position.y = apexY + 0.02;
  camRig.add(spider);

  const head = new THREE.Group();
  head.position.set(0, apexY + 0.11, 0);
  head.lookAt(lookAtTarget.clone().sub(pos).add(new THREE.Vector3(0, apexY + 0.11, 0)));

  // Cinema Box Camera Body
  const body = createBoxWithChamfer(0.145, 0.14, 0.21, materials.anodizedBlack);
  head.add(body);

  // Top Handle
  const topHandle = createBoxWithChamfer(0.036, 0.035, 0.16, materials.blackSteel);
  topHandle.position.set(0, 0.095, 0);
  head.add(topHandle);

  // Prime Cine Lens & Carbon Matte Box
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.048, 0.11, 24), materials.gunmetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.14;
  barrel.castShadow = true;
  head.add(barrel);

  const matteBox = createBoxWithChamfer(0.17, 0.125, 0.075, materials.anodizedBlack);
  matteBox.position.z = 0.205;
  head.add(matteBox);

  const glassElement = new THREE.Mesh(
    new THREE.CircleGeometry(0.042, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x16222c,
      roughness: 0.05,
      metalness: 0.2,
      reflectivity: 0.95,
      clearcoat: 1.0,
    })
  );
  glassElement.position.z = 0.20;
  head.add(glassElement);

  // Articulated 5" Field Monitor
  const monitorBack = createBoxWithChamfer(0.15, 0.095, 0.018, materials.anodizedBlack);
  monitorBack.position.set(isLeft ? 0.12 : -0.12, 0.095, -0.02);
  monitorBack.rotation.y = isLeft ? -0.35 : 0.35;
  head.add(monitorBack);

  const monitorFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.136, 0.08),
    new THREE.MeshStandardMaterial({
      map: monitorTex,
      emissiveMap: monitorTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  monitorFace.position.set(isLeft ? 0.12 : -0.12, 0.095, -0.02);
  monitorFace.rotation.y = isLeft ? -0.35 : 0.35;
  monitorFace.translateZ(-0.01);
  monitorFace.rotateY(Math.PI);
  head.add(monitorFace);

  // Glowing REC Tally LED
  const tallyMat = new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color('#ff3528'),
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 10), tallyMat);
  tally.position.set(0, 0.078, 0.105);
  head.add(tally);

  camRig.add(head);
  return { camRig, tallyMat };
}

export function createHeroSet(textures, screens) {
  const group = new THREE.Group();
  group.name = 'HeroPodcastSet';

  const materials = {
    walnut: new THREE.MeshStandardMaterial({
      map: textures.walnut.map,
      roughnessMap: textures.walnut.roughnessMap,
      bumpMap: textures.walnut.bumpMap,
      bumpScale: 0.004,
      roughness: 0.50,
      metalness: 0.05,
    }),
    blackSteel: new THREE.MeshStandardMaterial({
      color: 0x15171b,
      roughnessMap: textures.brushedMetal.roughnessMap,
      bumpMap: textures.brushedMetal.bumpMap,
      bumpScale: 0.002,
      roughness: 0.42,
      metalness: 0.86,
    }),
    anodizedBlack: new THREE.MeshStandardMaterial({
      color: 0x1b1d22,
      roughnessMap: textures.brushedMetal.roughnessMap,
      roughness: 0.36,
      metalness: 0.82,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x454a52,
      roughnessMap: textures.brushedMetal.roughnessMap,
      roughness: 0.32,
      metalness: 0.88,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc89a60,
      roughness: 0.32,
      metalness: 0.90,
    }),
    cognacLeather: new THREE.MeshStandardMaterial({
      map: textures.cognacLeather.map,
      roughnessMap: textures.cognacLeather.roughnessMap,
      bumpMap: textures.cognacLeather.bumpMap,
      bumpScale: 0.004,
      roughness: 0.58,
      metalness: 0.04,
    }),
    blackLeather: new THREE.MeshStandardMaterial({
      map: textures.blackLeather.map,
      roughnessMap: textures.blackLeather.roughnessMap,
      bumpMap: textures.blackLeather.bumpMap,
      bumpScale: 0.003,
      roughness: 0.65,
      metalness: 0.04,
    }),
    foam: new THREE.MeshStandardMaterial({
      color: 0x181a1e,
      bumpMap: textures.foam.bumpMap,
      bumpScale: 0.008,
      roughness: 0.94,
      metalness: 0.02,
    }),
  };

  // ------------------------------------------------------------------
  // 1. SMOKED WALNUT & FLUTED BLACKENED-STEEL PODCAST TABLE
  // ------------------------------------------------------------------
  const tableZ = -0.04;
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.054, 0.96), materials.walnut);
  tabletop.position.set(0, 0.713, tableZ); // Top surface exactly y = 0.740
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Beveled under-apron frame for crisp knife-edge silhouette
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.026, 0.84), materials.blackSteel);
  apron.position.set(0, 0.674, tableZ);
  apron.castShadow = true;
  group.add(apron);

  // Two sculptural fluted blackened-steel plinth legs (grounded on rug top y = 0.012)
  [-0.74, 0.74].forEach((lx) => {
    const legPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.662, 0.56), materials.blackSteel);
    legPlinth.position.set(lx, 0.012 + 0.331, tableZ);
    legPlinth.castShadow = true;
    legPlinth.receiveShadow = true;
    group.add(legPlinth);

    // Fluted vertical architectural ribs along outer faces of plinth
    for (let f = -3; f <= 3; f++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.194, 0.65, 0.026), materials.anodizedBlack);
      rib.position.set(lx, 0.012 + 0.331, tableZ + f * 0.072);
      rib.castShadow = true;
      group.add(rib);
    }
  });

  // Recessed steel modesty cable trough between legs
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.04), materials.blackSteel);
  trough.position.set(0, 0.56, tableZ - 0.12);
  group.add(trough);

  // Flush anodized-black tabletop cable grommets
  [-0.94, 0.94].forEach((gx) => {
    const grommet = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 24), materials.anodizedBlack);
    grommet.position.set(gx, 0.741, -0.22);
    group.add(grommet);
  });

  // Two stitched matte-black leather desk pads (y = 0.740 to 0.744)
  [-0.58, 0.58].forEach((px) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.004, 0.36), materials.blackLeather);
    pad.position.set(px, 0.742, -0.24);
    pad.receiveShadow = true;
    group.add(pad);
  });

  // ------------------------------------------------------------------
  // 2. HOST & GUEST ARCHITECTURAL STUDIO CHAIRS
  // ------------------------------------------------------------------
  const hostChair = createArchitecturalChair(materials, true);
  hostChair.position.set(-0.62, 0.012, -0.86);
  hostChair.rotation.y = 0.28;
  group.add(hostChair);

  const guestChair = createArchitecturalChair(materials, false);
  guestChair.position.set(0.62, 0.012, -0.86);
  guestChair.rotation.y = -0.28;
  group.add(guestChair);

  // ------------------------------------------------------------------
  // 3. SHURE SM7B BROADCAST MICROPHONES & BOOM ARMS
  // ------------------------------------------------------------------
  group.add(createBroadcastMicAndBoom(materials, -1));
  group.add(createBroadcastMicAndBoom(materials, 1));

  // ------------------------------------------------------------------
  // 4. RØDECASTER PODCAST AUDIO CONSOLE
  // ------------------------------------------------------------------
  group.add(createAudioConsole(materials, screens.consoleTex));

  // ------------------------------------------------------------------
  // 5. CURATED TABLETOP PROPS (LAPTOP, TUMBLERS, MUG, NOTEBOOK, HEADPHONES)
  // ------------------------------------------------------------------
  // Ultra-thin space-black laptop on Host's desk pad (open toward Host at -Z)
  const laptop = new THREE.Group();
  laptop.position.set(-0.64, 0.744, -0.22);
  laptop.rotation.y = Math.PI + 0.16;

  const lapBase = createBoxWithChamfer(0.31, 0.008, 0.215, materials.anodizedBlack);
  lapBase.position.y = 0.004;
  laptop.add(lapBase);

  const trackpad = new THREE.Mesh(
    new THREE.PlaneGeometry(0.11, 0.072),
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35, metalness: 0.5 })
  );
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, 0.0085, 0.06);
  laptop.add(trackpad);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.008, -0.105);
  lidPivot.rotation.x = -0.34;
  const lidBack = createBoxWithChamfer(0.31, 0.205, 0.005, materials.anodizedBlack);
  lidBack.position.y = 0.1025;
  lidPivot.add(lidBack);

  const lapScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.292, 0.184),
    new THREE.MeshStandardMaterial({
      map: screens.laptopTex,
      emissiveMap: screens.laptopTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.75,
      roughness: 0.16,
    })
  );
  lapScreen.position.set(0, 0.103, 0.003);
  lidPivot.add(lapScreen);
  laptop.add(lidPivot);
  group.add(laptop);

  // Guest Matte-Black Hardcover Notebook & Brass Pen on Guest's desk pad
  const notebook = createBoxWithChamfer(0.19, 0.016, 0.25, materials.blackLeather);
  notebook.position.set(0.56, 0.744 + 0.008, -0.23);
  notebook.rotation.y = -0.14;
  group.add(notebook);

  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 12), materials.brass);
  pen.rotation.x = Math.PI / 2;
  pen.rotation.z = 0.22;
  pen.position.set(0.71, 0.744 + 0.0045, -0.22);
  pen.castShadow = true;
  group.add(pen);

  // Smoked Crystal Water Tumblers on Basalt Coasters (hollow LatheGeometry)
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: 0.88, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4856,
    transparent: true,
    opacity: 0.32,
    roughness: 0.05,
    metalness: 0.16,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a3948,
    transparent: true,
    opacity: 0.44,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const glassProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.033, 0.0),
    new THREE.Vector2(0.038, 0.092),
    new THREE.Vector2(0.0355, 0.092),
    new THREE.Vector2(0.031, 0.011),
    new THREE.Vector2(0.0, 0.011),
  ];
  const glassGeo = new THREE.LatheGeometry(glassProfile, 28);

  [
    [-0.36, 0.06],
    [0.36, 0.08],
  ].forEach(([tx, tz]) => {
    const coaster = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 0.006, 24), basaltMat);
    coaster.position.set(tx, 0.743, tz);
    coaster.castShadow = true;
    group.add(coaster);

    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(tx, 0.746, tz);
    glass.castShadow = true;
    group.add(glass);

    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.032, 24), waterMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.set(tx, 0.746 + 0.058, tz);
    group.add(waterDisc);
  });

  // Hollow Matte-Black Ceramic Pour-Over Mug with Espresso inside near Guest
  const mugCoaster = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 0.006, 24), basaltMat);
  mugCoaster.position.set(0.24, 0.743, 0.16);
  group.add(mugCoaster);

  const mugProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.034, 0.0),
    new THREE.Vector2(0.038, 0.088),
    new THREE.Vector2(0.033, 0.088),
    new THREE.Vector2(0.030, 0.009),
    new THREE.Vector2(0.0, 0.009),
  ];
  const mug = new THREE.Mesh(
    new THREE.LatheGeometry(mugProfile, 28),
    new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.65, metalness: 0.08 })
  );
  mug.position.set(0.24, 0.746, 0.16);
  mug.castShadow = true;
  group.add(mug);

  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.031, 20),
    new THREE.MeshStandardMaterial({ color: 0x1a100a, roughness: 0.14, metalness: 0.15 })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.set(0.24, 0.746 + 0.068, 0.16);
  group.add(coffee);

  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.022, 0.005, 10, 20, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.65 })
  );
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.276, 0.746 + 0.046, 0.16);
  group.add(mugHandle);

  // Reference Studio Headphones resting flat on right front table corner (x = +0.84, z = +0.18)
  const hp = new THREE.Group();
  hp.position.set(0.84, 0.740, 0.18);
  hp.rotation.y = -0.45;

  [-0.065, 0.065].forEach((ex) => {
    const earcup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.034, 24), materials.anodizedBlack);
    earcup.position.set(ex, 0.024, 0.055);
    earcup.castShadow = true;
    hp.add(earcup);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 12, 24), materials.blackLeather);
    cushion.rotation.x = Math.PI / 2;
    cushion.position.set(ex, 0.011, 0.055);
    hp.add(cushion);
  });

  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.009, 10, 28, Math.PI * 1.06),
    materials.blackLeather
  );
  headband.rotation.x = Math.PI / 2;
  headband.rotation.z = -0.09;
  headband.position.set(0, 0.018, 0.045);
  headband.castShadow = true;
  hp.add(headband);
  group.add(hp);

  // ------------------------------------------------------------------
  // 6. TWO CINEMA B/C CAMERAS ON HEAVY TRIPODS
  // ------------------------------------------------------------------
  const leftCam = createCinemaCameraRig(materials, screens.monitorTex, true);
  const rightCam = createCinemaCameraRig(materials, screens.monitorTex, false);
  group.add(leftCam.camRig);
  group.add(rightCam.camRig);

  return {
    group,
    setOnAir(isOnAir) {
      const intensity = isOnAir ? 2.2 : 0.08;
      leftCam.tallyMat.emissiveIntensity = intensity;
      rightCam.tallyMat.emissiveIntensity = intensity;
    },
  };
}
