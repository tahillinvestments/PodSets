import * as THREE from 'three';
import { AR_ROOM, HV_LAB } from './studioNav.js';
import { createMusicPlaqueTexture, createRecordingSignTexture } from './textures.js';

/**
 * Animated digital LED line shader: clean architectural light bar with
 * a subtle traveling luminous pulse along UV.x.
 */
export function createDigitalLineMaterial(baseHex = '#38d9f5', pulseHex = '#a8f2ff', speed = 0.55) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uPulseColor: { value: new THREE.Color(pulseHex) },
      uIntensity: { value: 1.85 },
      uSpeed: { value: speed },
      uActive: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uPulseColor;
      uniform float uIntensity;
      uniform float uSpeed;
      uniform float uActive;
      varying vec2 vUv;

      void main() {
        float phase = fract(vUv.x * 1.4 - uTime * uSpeed);
        float pulse = smoothstep(0.0, 0.08, phase) * smoothstep(0.24, 0.08, phase);
        float phase2 = fract(vUv.x * 1.4 + 0.5 - uTime * uSpeed * 0.72);
        float pulse2 = smoothstep(0.0, 0.06, phase2) * smoothstep(0.18, 0.06, phase2);
        float energy = (0.72 + (pulse * 0.95 + pulse2 * 0.45) * uActive) * uIntensity;
        vec3 col = mix(uBaseColor, uPulseColor, clamp((pulse + pulse2 * 0.5) * uActive, 0.0, 1.0)) * energy;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createElectricGuitar(bodyColor, woodMat, metalMat, darkMat) {
  const g = new THREE.Group();

  // Contoured solid body (stacked rounded blocks for clean silhouette)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.24,
    metalness: 0.22,
  });
  const lowerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.042, 20), bodyMat);
  lowerBody.rotation.x = Math.PI / 2;
  lowerBody.scale.set(1.0, 1.0, 0.88);
  lowerBody.position.y = -0.18;
  g.add(lowerBody);

  const upperBody = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.042, 20), bodyMat);
  upperBody.rotation.x = Math.PI / 2;
  upperBody.position.y = -0.02;
  g.add(upperBody);

  // Pickguard & bridge + pickups
  const pickguard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.046), darkMat);
  pickguard.position.set(0.03, -0.1, 0.002);
  g.add(pickguard);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, 0.052), metalMat);
  bridge.position.set(0, -0.22, 0.004);
  g.add(bridge);

  for (const py of [-0.14, -0.06]) {
    const pickup = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.052), metalMat);
    pickup.position.set(0, py, 0.005);
    g.add(pickup);
  }

  // Neck & fretboard
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.56, 0.024), woodMat);
  neck.position.set(0, 0.34, 0.004);
  g.add(neck);

  const fretboard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.54, 0.008), darkMat);
  fretboard.position.set(0, 0.34, 0.018);
  g.add(fretboard);

  // Headstock + tuners
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.15, 0.02), bodyMat);
  head.position.set(0.008, 0.68, 0.002);
  head.rotation.z = -0.08;
  g.add(head);

  for (let i = 0; i < 6; i++) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.024, 8), metalMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(-0.032, 0.625 + i * 0.02, 0.005);
    g.add(peg);
  }

  return g;
}

export function createMusicRoom(textures) {
  const group = new THREE.Group();
  group.name = 'MusicStudioRoom';

  // Core Architectural Materials
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.012,
    roughness: 0.9,
    metalness: 0.04,
  });

  const darkConcreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete.map,
    roughnessMap: textures.concrete.roughnessMap,
    bumpMap: textures.concrete.bumpMap,
    bumpScale: 0.01,
    color: 0x626770,
    roughness: 0.86,
    metalness: 0.05,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.microcement.map,
    roughnessMap: textures.microcement.roughnessMap,
    bumpMap: textures.microcement.bumpMap,
    bumpScale: 0.004,
    roughness: 0.68,
    metalness: 0.09,
  });

  const boothFloorMat = new THREE.MeshStandardMaterial({
    map: textures.oakFloor.map,
    roughnessMap: textures.oakFloor.roughnessMap,
    bumpMap: textures.oakFloor.bumpMap,
    bumpScale: 0.005,
    roughness: 0.52,
    metalness: 0.04,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.54,
    metalness: 0.04,
  });

  const blackenedSteelMat = new THREE.MeshStandardMaterial({
    color: 0x15181d,
    roughnessMap: textures.brushedMetal.roughnessMap,
    bumpMap: textures.brushedMetal.bumpMap,
    bumpScale: 0.002,
    roughness: 0.38,
    metalness: 0.88,
  });

  const brushedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xc89a60,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.32,
    metalness: 0.88,
  });

  const brushedNickelMat = new THREE.MeshStandardMaterial({
    color: 0xbec5cf,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.28,
    metalness: 0.9,
  });

  const darkFeltMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: 0.95,
    metalness: 0.02,
  });

  const acousticFabricMat = new THREE.MeshStandardMaterial({
    map: textures.rug.map,
    bumpMap: textures.rug.bumpMap,
    bumpScale: 0.004,
    color: 0x1b1f27,
    roughness: 0.94,
    metalness: 0.02,
  });

  const studioGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcce2f2,
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0.05,
    reflectivity: 0.9,
    depthWrite: false,
  });

  // Emissive LED Materials (controlled dynamically by lighting moods)
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xffd29e,
    emissive: new THREE.Color('#ffaa55'),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const boothLedMat = new THREE.MeshStandardMaterial({
    color: 0xffd6a6,
    emissive: new THREE.Color('#ff9d47'),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Captivating Digital Light Lines (ShaderMaterial with traveling pulse)
  const digitalLineCyan = createDigitalLineMaterial('#38d9f5', '#c8f8ff', 0.42);
  const digitalLineAmber = createDigitalLineMaterial('#f5a642', '#ffe5b8', 0.32);

  // =========================================================================
  // 1. ARCHITECTURAL SHELL (11.6m x 3.85m x 8.2m)
  // =========================================================================
  const W = 11.6;
  const H = 3.85;
  const D = 8.2;

  // Main Microcement Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Architectural Ceiling Slab
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), darkConcreteMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  group.add(ceiling);

  // Front Wall (-Z = -4.1)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.22), concreteMat);
  frontWall.position.set(0, H / 2, -D / 2 - 0.11);
  frontWall.receiveShadow = true;
  group.add(frontWall);

  // Right Wall (+X = +5.8, behind recording booth)
  // Segmented around the A&R door opening (z = AR_ROOM.doorZ0..doorZ1, height AR_ROOM.doorH)
  {
    const addRightWallPiece = (z0, z1, y0, y1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, y1 - y0, z1 - z0), concreteMat);
      m.position.set(W / 2 + 0.11, (y0 + y1) / 2, (z0 + z1) / 2);
      m.receiveShadow = true;
      group.add(m);
    };
    addRightWallPiece(-D / 2 - 0.22, AR_ROOM.doorZ0, 0, H);
    addRightWallPiece(AR_ROOM.doorZ1, D / 2 + 0.22, 0, H);
    addRightWallPiece(AR_ROOM.doorZ0, AR_ROOM.doorZ1, AR_ROOM.doorH, H);
  }

  // Back Lounge Wall (+Z = +4.1), segmented around the HV Lab doorway
  {
    const addBackWallPiece = (x0, x1, y0, y1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.22), concreteMat);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, D / 2 + 0.11);
      m.receiveShadow = true;
      group.add(m);
    };
    addBackWallPiece(-W / 2 - 0.22, HV_LAB.doorX0, 0, H);
    addBackWallPiece(HV_LAB.doorX1, W / 2 + 0.22, 0, H);
    addBackWallPiece(HV_LAB.doorX0, HV_LAB.doorX1, HV_LAB.doorH, H);
  }

  // Left Wall (-X = -5.8) with Large Crittall Industrial Window Opening (z = -2.2 to +3.1)
  const leftPillarFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, H, 1.9), concreteMat);
  leftPillarFront.position.set(-W / 2 - 0.06, H / 2, -3.15);
  leftPillarFront.receiveShadow = true;
  group.add(leftPillarFront);

  const leftPillarBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, H, 1.0), concreteMat);
  leftPillarBack.position.set(-W / 2 - 0.06, H / 2, 3.6);
  leftPillarBack.receiveShadow = true;
  group.add(leftPillarBack);

  const leftHeader = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, 5.3), darkConcreteMat);
  leftHeader.position.set(-W / 2 - 0.06, H - 0.275, 0.45);
  group.add(leftHeader);

  const leftSill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 5.3), darkConcreteMat);
  leftSill.position.set(-W / 2 - 0.04, 0.18, 0.45);
  leftSill.receiveShadow = true;
  group.add(leftSill);

  // Crittall Steel Window Mullions & Glass
  const winZ0 = -2.2;
  const winZ1 = 3.1;
  const winSpan = winZ1 - winZ0;
  const winCenterZ = (winZ0 + winZ1) / 2;
  const winBottom = 0.36;
  const winTop = H - 0.55;
  const winH = winTop - winBottom;
  const winCenterY = (winBottom + winTop) / 2;

  const winFrameGeoV = new THREE.BoxGeometry(0.06, winH, 0.045);
  for (let i = 0; i <= 6; i++) {
    const z = winZ0 + (i / 6) * winSpan;
    const mullion = new THREE.Mesh(winFrameGeoV, blackenedSteelMat);
    mullion.position.set(-W / 2 + 0.03, winCenterY, z);
    mullion.castShadow = true;
    group.add(mullion);
  }
  const winFrameGeoH = new THREE.BoxGeometry(0.06, 0.042, winSpan);
  for (let j = 0; j <= 4; j++) {
    const y = winBottom + (j / 4) * winH;
    const transom = new THREE.Mesh(winFrameGeoH, blackenedSteelMat);
    transom.position.set(-W / 2 + 0.03, y, winCenterZ);
    transom.castShadow = true;
    group.add(transom);
  }

  // Subtle tinted exterior window pane
  const extGlass = new THREE.Mesh(new THREE.PlaneGeometry(winSpan, winH), studioGlassMat);
  extGlass.rotation.y = Math.PI / 2;
  extGlass.position.set(-W / 2 + 0.02, winCenterY, winCenterZ);
  group.add(extGlass);

  // Recessed warm LED strip under window sill
  const sillLed = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, winSpan - 0.1), warmLedMat);
  sillLed.position.set(-W / 2 + 0.13, 0.34, winCenterZ);
  group.add(sillLed);

  // =========================================================================
  // 2. FRONT CONTROL WALL ACOUSTICS, SLATS & DIGITAL ARCHITECTURAL LED LINES
  // =========================================================================
  // Dark acoustic felt backing behind slats (Control Room half: x = -5.7 to +1.55)
  const frontFelt = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.35, 0.04), darkFeltMat);
  frontFelt.position.set(-2.05, 1.85, -4.04);
  group.add(frontFelt);

  // Vertical Smoked-Walnut Acoustic Slats flanking the center monolith
  const slatGeo = new THREE.BoxGeometry(0.042, 3.28, 0.048);
  const addSlatWall = (xStart, xEnd, zPos, yCenter = 1.84, rotY = 0) => {
    const count = Math.floor(Math.abs(xEnd - xStart) / 0.088);
    const inst = new THREE.InstancedMesh(slatGeo, walnutMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const x = xStart + i * 0.088;
      dummy.position.set(x, yCenter, zPos);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.receiveShadow = true;
    group.add(inst);
  };
  addSlatWall(-5.55, -3.55, -3.99);
  addSlatWall(0.25, 1.48, -3.99);

  // Center Architectural Concrete Monolith & Quadratic Diffuser Relief (x = -3.45 to +0.15)
  const frontMonolith = new THREE.Mesh(new THREE.BoxGeometry(3.55, 3.25, 0.12), darkConcreteMat);
  frontMonolith.position.set(-1.65, 1.82, -3.98);
  frontMonolith.receiveShadow = true;
  group.add(frontMonolith);

  // Quadratic Wooden Acoustic Diffuser Grid above console
  const diffCols = 18;
  const diffRows = 5;
  const diffCellW = 0.11;
  const diffCellH = 0.12;
  const diffGeo = new THREE.BoxGeometry(diffCellW - 0.012, diffCellH - 0.012, 1);
  const diffInst = new THREE.InstancedMesh(diffGeo, walnutMat, diffCols * diffRows);
  const dDummy = new THREE.Object3D();
  let dIdx = 0;
  for (let r = 0; r < diffRows; r++) {
    for (let c = 0; c < diffCols; c++) {
      const depth = 0.035 + (((c * c + r * 3) % 7) / 7) * 0.075;
      dDummy.position.set(
        -1.65 - ((diffCols - 1) * diffCellW) / 2 + c * diffCellW,
        2.15 + r * diffCellH,
        -3.92 + depth / 2
      );
      dDummy.scale.set(1, 1, depth);
      dDummy.updateMatrix();
      diffInst.setMatrixAt(dIdx++, dDummy.matrix);
    }
  }
  diffInst.castShadow = true;
  diffInst.receiveShadow = true;
  group.add(diffInst);

  // STUDIO 05 Machined Brass Architectural Plaque on front monolith
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.025), brushedBrassMat);
  plaqueFrame.position.set(-1.65, 2.98, -3.91);
  group.add(plaqueFrame);
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.21),
    new THREE.MeshStandardMaterial({
      map: createMusicPlaqueTexture(),
      roughness: 0.4,
      metalness: 0.35,
    })
  );
  plaqueFace.position.set(-1.65, 2.98, -3.895);
  group.add(plaqueFace);

  // Recessed Warm Shadow-Gap Cove along top & bottom of front wall
  const frontTopCove = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.025, 0.03), warmLedMat);
  frontTopCove.position.set(-2.05, 3.52, -4.02);
  group.add(frontTopCove);

  // Captivating Geometric Digital LED Lines across the Front Wall & Acoustic Slats
  const digitalLines = [
    // Horizontal crisp cyan digital trace across monolith
    { pos: [-1.65, 1.92, -3.91], size: [3.48, 0.016, 0.018], mat: digitalLineCyan },
    { pos: [-1.65, 1.38, -3.91], size: [2.85, 0.012, 0.016], mat: digitalLineAmber },
    // Vertical architectural LED lines framing the monolith
    { pos: [-3.42, 1.82, -3.91], size: [0.018, 3.18, 0.018], mat: digitalLineCyan },
    { pos: [0.12, 1.82, -3.91], size: [0.018, 3.18, 0.018], mat: digitalLineCyan },
    // Secondary crisp slat accent lines
    { pos: [-4.55, 1.84, -3.96], size: [0.014, 3.22, 0.016], mat: digitalLineAmber },
    { pos: [0.85, 1.84, -3.96], size: [0.014, 3.22, 0.016], mat: digitalLineAmber },
    // Floor-edge recessed perimeter digital light rail (front + left)
    { pos: [-2.05, 0.012, -3.98], size: [7.2, 0.014, 0.025], mat: digitalLineCyan },
  ];
  digitalLines.forEach((l) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...l.size), l.mat);
    mesh.position.set(...l.pos);
    group.add(mesh);
  });

  // =========================================================================
  // 3. FLOATING ACOUSTIC CEILING CLOUD & LINEAR ARCHITECTURAL LED CHANNELS
  // =========================================================================
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(-1.65, 3.42, -1.55);

  const cloudFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 3.0), blackenedSteelMat);
  cloudFrame.castShadow = true;
  cloudGroup.add(cloudFrame);

  const cloudAcoustic = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.09, 2.84), acousticFabricMat);
  cloudAcoustic.position.y = -0.025;
  cloudGroup.add(cloudAcoustic);

  // Diagonal & longitudinal glowing digital LED channels recessed into the cloud
  const cloudLineL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 2.72), digitalLineCyan);
  cloudLineL.position.set(-1.65, -0.072, 0);
  cloudGroup.add(cloudLineL);

  const cloudLineR = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 2.72), digitalLineCyan);
  cloudLineR.position.set(1.65, -0.072, 0);
  cloudGroup.add(cloudLineR);

  const cloudLineFront = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.018, 0.024), warmLedMat);
  cloudLineFront.position.set(0, -0.072, -1.35);
  cloudGroup.add(cloudLineFront);

  const cloudLineBack = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.018, 0.024), warmLedMat);
  cloudLineBack.position.set(0, -0.072, 1.35);
  cloudGroup.add(cloudLineBack);

  // Suspension steel rods
  for (const sx of [-1.95, 1.95]) {
    for (const sz of [-1.25, 1.25]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.44, 8), blackenedSteelMat);
      rod.position.set(sx, 0.24, sz);
      cloudGroup.add(rod);
    }
  }
  group.add(cloudGroup);

  // Secondary Floating Lounge Acoustic Baffles on Ceiling (z = +2.1)
  for (let i = 0; i < 4; i++) {
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.14), walnutMat);
    baffle.position.set(-2.3, 3.62, 1.05 + i * 0.72);
    group.add(baffle);
  }
  // Long architectural LED light line running from control room ceiling into lounge
  const spineLed = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 7.2), digitalLineAmber);
  spineLed.position.set(0.75, 3.74, -0.2);
  group.add(spineLed);

  // =========================================================================
  // 4. LARGE GLASS-WALLED RECORDING BOOTH (x = +1.65..+5.72, z = -4.02..+0.92)
  // =========================================================================
  const boothGroup = new THREE.Group();
  boothGroup.name = 'RecordingBooth';

  const bX0 = 1.65;
  const bX1 = 5.72;
  const bZ0 = -4.02;
  const bZ1 = 0.92;
  const bW = bX1 - bX0;
  const bD = bZ1 - bZ0;
  const bCX = (bX0 + bX1) / 2;
  const bCZ = (bZ0 + bZ1) / 2;

  // Floating Smoked-Oak Isolation Platform (raised 0.04m with blackened-steel trim)
  const boothPlatform = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.045, bD), boothFloorMat);
  boothPlatform.position.set(bCX, 0.0225, bCZ);
  boothPlatform.receiveShadow = true;
  boothGroup.add(boothPlatform);

  // Recessed LED floor border around booth perimeter
  const boothFloorLedX = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, bD), digitalLineAmber);
  boothFloorLedX.position.set(bX0 - 0.02, 0.015, bCZ);
  boothGroup.add(boothFloorLedX);

  const boothFloorLedZ = new THREE.Mesh(new THREE.BoxGeometry(bW, 0.014, 0.022), digitalLineAmber);
  boothFloorLedZ.position.set(bCX, 0.015, bZ1 + 0.02);
  boothGroup.add(boothFloorLedZ);

  // Booth Partition Wall facing Control Room (along x = bX0)
  // Low concrete knee wall (y = 0..0.58)
  const boothKneeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.58, bD), darkConcreteMat);
  boothKneeLeft.position.set(bX0, 0.29, bCZ);
  boothKneeLeft.castShadow = true;
  boothKneeLeft.receiveShadow = true;
  boothGroup.add(boothKneeLeft);

  // Upper lintel header (y = 3.22..3.85)
  const boothHeaderLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.63, bD), darkConcreteMat);
  boothHeaderLeft.position.set(bX0, 3.535, bCZ);
  boothGroup.add(boothHeaderLeft);

  // Corner & mid blackened-steel acoustic mullions on control-room glass wall
  const glassH = 3.22 - 0.58;
  const glassY = (3.22 + 0.58) / 2;
  for (const mz of [bZ0 + 0.08, -2.35, -0.72, bZ1 - 0.06]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, glassH + 0.04, 0.10), blackenedSteelMat);
    post.position.set(bX0, glassY, mz);
    post.castShadow = true;
    boothGroup.add(post);
  }
  // Horizontal top & bottom glass channel rails
  for (const my of [0.59, 3.21]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, bD), blackenedSteelMat);
    rail.position.set(bX0, my, bCZ);
    boothGroup.add(rail);
  }
  // Crisp cyan digital LED line recessed along the upper booth glass frame
  const boothFrameLedL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, bD - 0.16), digitalLineCyan);
  boothFrameLedL.position.set(bX0 - 0.075, 3.19, bCZ);
  boothGroup.add(boothFrameLedL);

  // Double-pane angled studio observation glass (slight 3-degree tilt for realism)
  const obsGlass = new THREE.Mesh(new THREE.PlaneGeometry(bD - 0.2, glassH - 0.06), studioGlassMat);
  obsGlass.rotation.y = -Math.PI / 2;
  obsGlass.rotation.z = 0.0;
  obsGlass.position.set(bX0, glassY, bCZ);
  boothGroup.add(obsGlass);

  // Booth Front-Facing Partition Wall (along z = bZ1 = +0.92, facing the lounge/rear)
  // Left doorway (x = 1.85..2.98, full height 2.38m) + Right panoramic glass (x = 3.12..5.65)
  const boothHeaderFront = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.1, 0.63, 0.18), darkConcreteMat);
  boothHeaderFront.position.set(bCX, 3.535, bZ1);
  boothGroup.add(boothHeaderFront);

  // Transom above door (x = 1.72..3.08, y = 2.42..3.22)
  const doorTransom = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.80, 0.14), darkConcreteMat);
  doorTransom.position.set(2.40, 2.82, bZ1);
  boothGroup.add(doorTransom);

  // Acoustic Glass Door mounted on hinged pivot at x = 1.86 so it swings open cleanly
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.10), blackenedSteelMat);
  doorFrameTop.position.set(2.40, 2.40, bZ1);
  boothGroup.add(doorFrameTop);

  for (const dx of [1.82, 2.98]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.42, 0.11), blackenedSteelMat);
    jamb.position.set(dx, 1.21, bZ1);
    boothGroup.add(jamb);
  }

  const boothDoorPivot = new THREE.Group();
  boothDoorPivot.position.set(1.86, 0, bZ1);

  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.28), studioGlassMat);
  doorGlass.position.set(0.54, 1.22, 0);
  boothDoorPivot.add(doorGlass);

  // Slim blackened-steel perimeter rails on swinging glass door leaf
  const leafTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.045, 0.04), blackenedSteelMat);
  leafTop.position.set(0.54, 2.34, 0);
  boothDoorPivot.add(leafTop);

  const leafBot = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.045, 0.04), blackenedSteelMat);
  leafBot.position.set(0.54, 0.08, 0);
  boothDoorPivot.add(leafBot);

  const leafStile = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.30, 0.04), blackenedSteelMat);
  leafStile.position.set(1.06, 1.21, 0);
  boothDoorPivot.add(leafStile);

  // Vertical brushed-brass studio door pull handle
  const pullBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 12), brushedBrassMat);
  pullBar.position.set(0.98, 1.12, 0.075);
  boothDoorPivot.add(pullBar);

  boothGroup.add(boothDoorPivot);

  // Glowing RECORDING status sign above booth door
  const recSignBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.07), blackenedSteelMat);
  recSignBox.position.set(2.40, 2.74, bZ1 + 0.09);
  boothGroup.add(recSignBox);

  const recTexOn = createRecordingSignTexture(true);
  const recTexOff = createRecordingSignTexture(false);
  const recSignFaceMat = new THREE.MeshStandardMaterial({
    map: recTexOn,
    emissiveMap: recTexOn,
    emissive: new THREE.Color('#ff5540'),
    emissiveIntensity: 2.1,
    roughness: 0.25,
  });
  const recSignFace = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.19), recSignFaceMat);
  recSignFace.position.set(2.40, 2.74, bZ1 + 0.128);
  boothGroup.add(recSignFace);

  // Right-side front glass window on booth (+Z wall, x = 3.04..5.72)
  const boothKneeFrontR = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.58, 0.16), darkConcreteMat);
  boothKneeFrontR.position.set(4.38, 0.29, bZ1);
  boothGroup.add(boothKneeFrontR);

  for (const mx of [3.08, 4.38, 5.66]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, glassH + 0.04, 0.12), blackenedSteelMat);
    post.position.set(mx, glassY, bZ1);
    boothGroup.add(post);
  }
  const frontBoothGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.56, glassH - 0.06), studioGlassMat);
  frontBoothGlass.position.set(4.38, glassY, bZ1);
  boothGroup.add(frontBoothGlass);

  // =========================================================================
  // 5. RECORDING BOOTH INTERIOR ACOUSTICS & INSTRUMENTS
  // =========================================================================
  // Back wall (-Z inside booth) vertical walnut slats + warm LED accent ribs
  const boothBackFelt = new THREE.Mesh(new THREE.BoxGeometry(bW - 0.16, 3.25, 0.04), darkFeltMat);
  boothBackFelt.position.set(bCX, 1.75, -4.04);
  boothGroup.add(boothBackFelt);

  const bSlatCount = 42;
  const bSlatInst = new THREE.InstancedMesh(slatGeo, walnutMat, bSlatCount);
  const bDummy = new THREE.Object3D();
  for (let i = 0; i < bSlatCount; i++) {
    bDummy.position.set(bX0 + 0.18 + i * 0.09, 1.78, -3.98);
    bDummy.rotation.set(0, 0, 0);
    bDummy.updateMatrix();
    bSlatInst.setMatrixAt(i, bDummy.matrix);
  }
  boothGroup.add(bSlatInst);

  // Warm vertical LED strips recessed inside the booth walnut wall
  for (const lx of [2.55, 3.72, 4.88]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 3.15, 0.02), boothLedMat);
    strip.position.set(lx, 1.78, -3.96);
    boothGroup.add(strip);
  }

  // Right wall (+X = 5.72) upholstered acoustic absorption panels
  for (let i = 0; i < 3; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.25, 1.12), acousticFabricMat);
    panel.position.set(5.74, 1.72, -3.05 + i * 1.38);
    boothGroup.add(panel);
  }

  // Corner Charcoal Triangular Bass Traps inside booth
  const trapGeo = new THREE.CylinderGeometry(0.28, 0.28, 3.4, 3);
  const trap1 = new THREE.Mesh(trapGeo, acousticFabricMat);
  trap1.position.set(5.55, 1.74, -3.82);
  trap1.rotation.y = Math.PI * 0.25;
  boothGroup.add(trap1);

  const trap2 = new THREE.Mesh(trapGeo, acousticFabricMat);
  trap2.position.set(5.55, 1.74, 0.72);
  trap2.rotation.y = -Math.PI * 0.25;
  boothGroup.add(trap2);

  // Woven Dark Charcoal Acoustic Rug in center of booth
  const boothRug = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.016, 2.95),
    new THREE.MeshStandardMaterial({
      map: textures.rug.map,
      bumpMap: textures.rug.bumpMap,
      bumpScale: 0.006,
      color: 0x262930,
      roughness: 0.96,
    })
  );
  boothRug.position.set(3.65, 0.052, -1.65);
  boothRug.receiveShadow = true;
  boothGroup.add(boothRug);

  // Booth Overhead Acoustic Cloud + Warm Recessed Ring Pendant
  const boothCloud = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 3.1), acousticFabricMat);
  boothCloud.position.set(3.68, 3.48, -1.6);
  boothGroup.add(boothCloud);

  const boothPendantRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 12, 40), blackenedSteelMat);
  boothPendantRing.rotation.x = Math.PI / 2;
  boothPendantRing.position.set(3.45, 2.92, -1.75);
  boothGroup.add(boothPendantRing);

  const boothPendantGlow = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.014, 10, 40), boothLedMat);
  boothPendantGlow.rotation.x = Math.PI / 2;
  boothPendantGlow.position.set(3.45, 2.90, -1.75);
  boothGroup.add(boothPendantGlow);

  // --- HERO VOCAL RECORDING RIG (Center-Left of Booth, facing Control Room glass) ---
  const micRig = new THREE.Group();
  micRig.position.set(3.15, 0.06, -1.75);

  // Heavy studio tripod base + vertical column
  const baseHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.07, 16), blackenedSteelMat);
  baseHub.position.y = 0.04;
  micRig.add(baseHub);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8), blackenedSteelMat);
    leg.rotation.z = Math.PI / 2 - 0.15;
    leg.rotation.y = a;
    leg.position.set(Math.cos(a) * 0.16, 0.04, -Math.sin(a) * 0.16);
    micRig.add(leg);
  }
  const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 1.68, 12), blackenedSteelMat);
  standPole.position.y = 0.88;
  standPole.castShadow = true;
  micRig.add(standPole);

  // Angled boom arm
  const boomArm = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.72, 10), blackenedSteelMat);
  boomArm.position.set(-0.18, 1.74, 0);
  boomArm.rotation.z = Math.PI / 2 - 0.18;
  micRig.add(boomArm);

  // Suspended Large-Diaphragm Tube Condenser Mic (U47/U87-inspired)
  const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.17, 18), brushedNickelMat);
  micBody.position.set(-0.46, 1.66, 0);
  micRig.add(micBody);

  const micCapsule = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.075, 18), brushedBrassMat);
  micCapsule.position.set(-0.46, 1.55, 0);
  micRig.add(micCapsule);

  // Shockmount spider ring
  const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 10, 24), blackenedSteelMat);
  shockRing.rotation.x = Math.PI / 2;
  shockRing.position.set(-0.46, 1.68, 0);
  micRig.add(shockRing);

  // Circular Mesh Pop Filter in front of mic
  const popRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.005, 10, 24), blackenedSteelMat);
  popRing.rotation.y = Math.PI / 2;
  popRing.position.set(-0.56, 1.57, 0);
  micRig.add(popRing);

  const popMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.075, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0b0c0e,
      transparent: true,
      opacity: 0.62,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  popMesh.rotation.y = Math.PI / 2;
  popMesh.position.set(-0.56, 1.57, 0);
  micRig.add(popMesh);

  boothGroup.add(micRig);

  // Minimalist Music Stand next to vocal mic
  const mStand = new THREE.Group();
  mStand.position.set(2.58, 0.06, -1.25);
  mStand.rotation.y = 0.55;
  const msPole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 1.15, 10), blackenedSteelMat);
  msPole.position.y = 0.58;
  mStand.add(msPole);
  const msBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 16), blackenedSteelMat);
  msBase.position.y = 0.015;
  mStand.add(msBase);
  const msDesk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.014), blackenedSteelMat);
  msDesk.position.set(0, 1.18, 0);
  msDesk.rotation.x = -0.58;
  mStand.add(msDesk);
  // Lyric sheet
  const lyricSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.9 })
  );
  lyricSheet.position.set(0, 1.188, 0.012);
  lyricSheet.rotation.x = -0.58;
  mStand.add(lyricSheet);
  boothGroup.add(mStand);

  // --- 88-KEY MINIMALIST STUDIO STAGE PIANO (Against right booth wall) ---
  const pianoGroup = new THREE.Group();
  pianoGroup.position.set(4.92, 0.05, -1.85);
  pianoGroup.rotation.y = -Math.PI / 2;

  const pianoBody = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.13, 0.42), blackenedSteelMat);
  pianoBody.position.y = 0.78;
  pianoBody.castShadow = true;
  pianoGroup.add(pianoBody);

  // Walnut side cheeks
  for (const px of [-0.71, 0.71]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.44), walnutMat);
    cheek.position.set(px, 0.785, 0);
    pianoGroup.add(cheek);
  }
  // White & Black Keybed
  const whiteKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.028, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.25 })
  );
  whiteKeys.position.set(0, 0.845, 0.11);
  pianoGroup.add(whiteKeys);

  const blackKeyGeo = new THREE.BoxGeometry(0.014, 0.022, 0.092);
  const blackKeyMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.3 });
  for (let k = 0; k < 36; k++) {
    if (k % 7 === 2 || k % 7 === 6) continue;
    const bk = new THREE.Mesh(blackKeyGeo, blackKeyMat);
    bk.position.set(-0.6 + k * 0.034, 0.862, 0.08);
    pianoGroup.add(bk);
  }
  // Piano sleek steel legs + bench
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.15, 0.15]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.76, 10), blackenedSteelMat);
      leg.position.set(lx, 0.38, lz);
      pianoGroup.add(leg);
    }
  }
  // Piano bench
  const benchSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.08, 0.34),
    new THREE.MeshStandardMaterial({
      map: textures.cognacLeather.map,
      roughness: 0.52,
    })
  );
  benchSeat.position.set(0, 0.49, 0.56);
  pianoGroup.add(benchSeat);
  for (const bx of [-0.32, 0.32]) {
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.47, 0.30), blackenedSteelMat);
    bLeg.position.set(bx, 0.235, 0.56);
    pianoGroup.add(bLeg);
  }
  boothGroup.add(pianoGroup);

  // --- WALL-MOUNTED ELECTRIC GUITARS (Booth Back Wall -Z) ---
  const guitar1 = createElectricGuitar(0x1c2129, walnutMat, brushedNickelMat, darkFeltMat);
  guitar1.position.set(2.85, 1.72, -3.86);
  boothGroup.add(guitar1);

  const guitar2 = createElectricGuitar(0x6b281c, walnutMat, brushedBrassMat, darkFeltMat);
  guitar2.position.set(3.55, 1.72, -3.86);
  boothGroup.add(guitar2);

  // --- WARM TUBE GUITAR AMP CABINET (Booth Back-Right Corner) ---
  const ampGroup = new THREE.Group();
  ampGroup.position.set(4.65, 0.05, -3.38);
  ampGroup.rotation.y = -0.35;

  const ampCab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.64, 0.34), blackenedSteelMat);
  ampCab.position.y = 0.32;
  ampCab.castShadow = true;
  ampGroup.add(ampCab);

  const ampGrill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.44, 0.02), acousticFabricMat);
  ampGrill.position.set(0, 0.27, 0.168);
  ampGroup.add(ampGrill);

  const ampBrassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.022), brushedBrassMat);
  ampBrassStrip.position.set(0, 0.55, 0.166);
  ampGroup.add(ampBrassStrip);

  // Glowing ruby/amber power jewel on amp
  const ampJewel = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff6b38 })
  );
  ampJewel.position.set(0.24, 0.55, 0.182);
  ampGroup.add(ampJewel);

  boothGroup.add(ampGroup);

  // --- HIGH-STOOL / PERCUSSION SEAT in booth ---
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(3.95, 0.05, -0.45);
  const stoolSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20),
    new THREE.MeshStandardMaterial({ map: textures.cognacLeather.map, roughness: 0.5 })
  );
  stoolSeat.position.y = 0.68;
  stoolGroup.add(stoolSeat);
  const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.65, 12), blackenedSteelMat);
  stoolStem.position.y = 0.33;
  stoolGroup.add(stoolStem);
  const stoolFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.022, 20), blackenedSteelMat);
  stoolFoot.position.y = 0.012;
  stoolGroup.add(stoolFoot);
  boothGroup.add(stoolGroup);

  group.add(boothGroup);

  let currentDoorAngle = 0;

  return {
    group,
    walkableMeshes: [floor, boothPlatform, boothRug],
    materials: {
      warmLedMat,
      boothLedMat,
      digitalLineCyan,
      digitalLineAmber,
      recSignFaceMat,
    },
    setRecording(active) {
      recSignFaceMat.map = active ? recTexOn : recTexOff;
      recSignFaceMat.emissiveMap = active ? recTexOn : recTexOff;
      recSignFaceMat.emissiveIntensity = active ? 2.1 : 0.05;
      recSignFaceMat.needsUpdate = true;
      digitalLineCyan.uniforms.uActive.value = active ? 1.0 : 0.15;
      digitalLineAmber.uniforms.uActive.value = active ? 1.0 : 0.15;
    },
    update(time, opts = {}) {
      const dt = typeof opts.dt === 'number' ? opts.dt : 0.016;
      const doorOpen = Boolean(opts.doorOpen);
      const telemetry = opts.telemetry || null;

      const targetAngle = doorOpen ? -Math.PI * 0.48 : 0;
      currentDoorAngle = THREE.MathUtils.lerp(currentDoorAngle, targetAngle, Math.min(1, dt * 7.5));
      boothDoorPivot.rotation.y = currentDoorAngle;

      digitalLineCyan.uniforms.uTime.value = time;
      digitalLineAmber.uniforms.uTime.value = time;

      if (telemetry && telemetry.activated && telemetry.playing) {
        digitalLineCyan.uniforms.uSpeed.value = 0.42 + (telemetry.rms || 0) * 0.72;
        digitalLineAmber.uniforms.uSpeed.value = 0.32 + (telemetry.beatPulse || 0) * 0.65;
        digitalLineCyan.uniforms.uActive.value = 1.0 + (telemetry.beatPulse || 0) * 0.55;
        digitalLineAmber.uniforms.uActive.value = 1.0 + (telemetry.rms || 0) * 0.48;
      } else {
        digitalLineCyan.uniforms.uSpeed.value = 0.42;
        digitalLineAmber.uniforms.uSpeed.value = 0.32;
      }
    },
  };
}
