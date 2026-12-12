import * as THREE from 'three';

export function createConsoleAndGear(textures, screens, roomMaterials) {
  const group = new THREE.Group();
  group.name = 'MixingConsoleAndGear';

  // Shared PBR Materials
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x13161b,
    roughnessMap: textures.brushedMetal.roughnessMap,
    bumpMap: textures.brushedMetal.bumpMap,
    bumpScale: 0.002,
    roughness: 0.36,
    metalness: 0.84,
  });

  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1e222a,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.42,
    metalness: 0.78,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.walnut.map,
    roughnessMap: textures.walnut.roughnessMap,
    bumpMap: textures.walnut.bumpMap,
    bumpScale: 0.005,
    roughness: 0.48,
    metalness: 0.05,
  });

  const cognacLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.cognacLeather.map,
    roughnessMap: textures.cognacLeather.roughnessMap,
    bumpMap: textures.cognacLeather.bumpMap,
    bumpScale: 0.004,
    roughness: 0.48,
    metalness: 0.04,
  });

  const blackLeatherMat = new THREE.MeshStandardMaterial({
    map: textures.blackLeather.map,
    roughnessMap: textures.blackLeather.roughnessMap,
    bumpMap: textures.blackLeather.bumpMap,
    bumpScale: 0.004,
    roughness: 0.46,
    metalness: 0.06,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89a60,
    roughnessMap: textures.brushedMetal.roughnessMap,
    roughness: 0.3,
    metalness: 0.9,
  });

  const copperConeMat = new THREE.MeshStandardMaterial({
    color: 0xb86d3b,
    roughness: 0.34,
    metalness: 0.72,
  });

  const faderCapMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6df,
    roughness: 0.32,
    metalness: 0.65,
  });

  const cyanGlowMat = roomMaterials.digitalLineCyan;
  const amberGlowMat = roomMaterials.digitalLineAmber;
  const vuMeterMat = new THREE.MeshStandardMaterial({
    map: screens.vuTex,
    emissiveMap: screens.vuTex,
    emissive: new THREE.Color('#ffbe73'),
    emissiveIntensity: 1.45,
    roughness: 0.22,
  });
  const rackEqMat = new THREE.MeshStandardMaterial({
    color: 0x38d9f5,
    emissive: new THREE.Color('#38d9f5'),
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  // =========================================================================
  // 1. MONOLITHIC HYBRID MIXING CONSOLE DESK (Center at x = -1.65, z = -1.92)
  // =========================================================================
  const desk = new THREE.Group();
  desk.position.set(-1.65, 0, -1.92);

  // Sculpted cantilevered blackened-steel leg plinths
  for (const sx of [-1.22, 1.22]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.98), chassisMat);
    leg.position.set(sx, 0.37, -0.02);
    leg.castShadow = true;
    leg.receiveShadow = true;
    desk.add(leg);

    // Captivating vertical/angled cyan digital light line recessed into each leg
    const legLed = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.68, 0.016), cyanGlowMat);
    legLed.position.set(sx + (sx < 0 ? -0.058 : 0.058), 0.37, 0.44);
    desk.add(legLed);

    // Sculpted smoked-walnut outer side cheeks framing the console
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 1.12), walnutMat);
    cheek.position.set(sx + (sx < 0 ? -0.085 : 0.085), 0.86, 0.0);
    cheek.castShadow = true;
    desk.add(cheek);
  }

  // Under-desk structural modesty beam & warm footwell glow line
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.44, 0.06), darkAnodizedMat);
  modesty.position.set(0, 0.44, -0.44);
  desk.add(modesty);

  const underDeskLed = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.014, 0.018), cyanGlowMat);
  underDeskLed.position.set(0, 0.70, 0.48);
  desk.add(underDeskLed);

  // Main Console Chassis Deck (2.52m wide)
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.11, 1.08), chassisMat);
  consoleBase.position.set(0, 0.75, 0.0);
  consoleBase.castShadow = true;
  consoleBase.receiveShadow = true;
  desk.add(consoleBase);

  // Padded Cognac-Leather Ergonomic Wrist Rest across front edge
  const wristRest = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.048, 0.11), cognacLeatherMat);
  wristRest.position.set(0, 0.825, 0.49);
  wristRest.castShadow = true;
  desk.add(wristRest);

  // Sloped 32-Channel Motorized Fader Surface
  const faderDeck = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.04, 0.76), darkAnodizedMat);
  faderDeck.position.set(0, 0.855, 0.04);
  faderDeck.rotation.x = 0.14;
  desk.add(faderDeck);

  // Captivating Digital Contour Lines running across the console surface
  const consoleLineFront = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.008, 0.012), cyanGlowMat);
  consoleLineFront.position.set(0, 0.828, 0.42);
  desk.add(consoleLineFront);

  const consoleLineMid = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.008, 0.012), amberGlowMat);
  consoleLineMid.position.set(0, 0.885, 0.02);
  desk.add(consoleLineMid);

  const consoleLineBack = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.008, 0.012), cyanGlowMat);
  consoleLineBack.position.set(0, 0.935, -0.34);
  desk.add(consoleLineBack);

  // Instanced Motorized Faders (24 channels: left bank 12 + right bank 12, center master section)
  const faderTrackGeo = new THREE.BoxGeometry(0.008, 0.006, 0.19);
  const faderCapGeo = new THREE.BoxGeometry(0.024, 0.018, 0.036);
  const knobGeo = new THREE.CylinderGeometry(0.012, 0.014, 0.022, 12);
  const ledDotGeo = new THREE.BoxGeometry(0.018, 0.006, 0.008);

  const faderTracks = new THREE.InstancedMesh(faderTrackGeo, chassisMat, 24);
  const faderCaps = new THREE.InstancedMesh(faderCapGeo, faderCapMat, 24);
  const rotaryKnobs = new THREE.InstancedMesh(knobGeo, brassMat, 72);
  const chLeds = new THREE.InstancedMesh(ledDotGeo, cyanGlowMat, 24);

  const faderXs = [];
  const faderOffsets = new Float32Array(24);
  const dummy = new THREE.Object3D();
  let kIdx = 0;
  for (let i = 0; i < 24; i++) {
    const isRight = i >= 12;
    const localIdx = isRight ? i - 12 : i;
    const x = isRight ? 0.24 + localIdx * 0.078 : -1.10 + localIdx * 0.078;
    faderXs.push(x);

    // Fader slot
    dummy.position.set(x, 0.858, 0.23);
    dummy.rotation.set(0.14, 0, 0);
    dummy.updateMatrix();
    faderTracks.setMatrixAt(i, dummy.matrix);

    // Motorized fader cap positioned in a musical mixing curve
    const faderOffset = Math.sin(i * 0.55 + 0.8) * 0.062;
    faderOffsets[i] = faderOffset;
    dummy.position.set(x, 0.869 - faderOffset * 0.14, 0.23 + faderOffset);
    dummy.rotation.set(0.14, 0, 0);
    dummy.updateMatrix();
    faderCaps.setMatrixAt(i, dummy.matrix);

    // Illuminated channel strip select LED
    dummy.position.set(x, 0.882, 0.09);
    dummy.rotation.set(0.14, 0, 0);
    dummy.updateMatrix();
    chLeds.setMatrixAt(i, dummy.matrix);

    // 3 rows of EQ/Aux rotary encoders per channel
    for (let r = 0; r < 3; r++) {
      const kz = -0.04 - r * 0.092;
      const ky = 0.892 + r * 0.013;
      dummy.position.set(x, ky, kz);
      dummy.rotation.set(0.14, 0, 0);
      dummy.updateMatrix();
      rotaryKnobs.setMatrixAt(kIdx++, dummy.matrix);
    }
  }
  desk.add(faderTracks, faderCaps, rotaryKnobs, chLeds);

  // Center Master Transport & Jog Wheel Section
  const jogWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.024, 24), chassisMat);
  jogWheel.position.set(0, 0.866, 0.22);
  jogWheel.rotation.x = 0.14;
  desk.add(jogWheel);

  const jogRing = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.004, 10, 32), cyanGlowMat);
  jogRing.rotation.x = Math.PI / 2 + 0.14;
  jogRing.position.set(0, 0.873, 0.22);
  desk.add(jogRing);

  // Backlit Transport Buttons (Play, Rec, Loop, Stop)
  const transportColors = [0x38d9f5, 0xff4b3a, 0xf5a642, 0x7c8696];
  let playBtnMat = null;
  transportColors.forEach((hex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: idx === 1 ? 2.2 : 1.0,
      roughness: 0.3,
    });
    if (idx === 0) playBtnMat = mat;
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.024), mat);
    btn.position.set(-0.075 + idx * 0.05, 0.888, 0.06);
    btn.rotation.x = 0.14;
    desk.add(btn);
  });

  // Raised Digital Meter Bridge spanning entire console width
  const bridgeHousing = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.22, 0.22), chassisMat);
  bridgeHousing.position.set(0, 1.02, -0.45);
  bridgeHousing.castShadow = true;
  desk.add(bridgeHousing);

  const meterBridgeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.32, 0.175),
    new THREE.MeshBasicMaterial({ map: screens.mbTex })
  );
  meterBridgeScreen.position.set(0, 1.025, -0.336);
  meterBridgeScreen.rotation.x = -0.18;
  desk.add(meterBridgeScreen);

  // =========================================================================
  // 2. TRIPLE STUDIO DISPLAYS (Center Ultrawide DAW + Dual Angled Analyzers)
  // =========================================================================
  const monitorStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.08), chassisMat);
  monitorStand.position.set(0, 1.24, -0.62);
  desk.add(monitorStand);

  // Center 49" Ultrawide DAW Monitor
  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.49, 0.035), chassisMat);
  mainFrame.position.set(0, 1.44, -0.58);
  mainFrame.castShadow = true;
  desk.add(mainFrame);

  const mainScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.37, 0.44),
    new THREE.MeshBasicMaterial({ map: screens.dawTex })
  );
  mainScreen.position.set(0, 1.44, -0.56);
  desk.add(mainScreen);

  // Subtle cyan bias backlight strip behind ultrawide monitor
  const biasLed = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.016, 0.015), cyanGlowMat);
  biasLed.position.set(0, 1.44, -0.605);
  desk.add(biasLed);

  // Left & Right Angled Mastering Analyzer Screens
  for (const side of [-1, 1]) {
    const sGroup = new THREE.Group();
    sGroup.position.set(side * 1.05, 1.44, -0.42);
    sGroup.rotation.y = -side * 0.34;

    const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.032), chassisMat);
    sFrame.castShadow = true;
    sGroup.add(sFrame);

    const sDisp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.60, 0.38),
      new THREE.MeshBasicMaterial({ map: screens.sideTex })
    );
    sDisp.position.z = 0.018;
    sGroup.add(sDisp);
    desk.add(sGroup);
  }

  // =========================================================================
  // 3. DUAL ANGLED 19" 10U OUTBOARD MASTERING RACK WINGS (Flanking Desk)
  // =========================================================================
  const rackEqBars = [];

  function buildOutboardRack(side) {
    const rack = new THREE.Group();
    rack.position.set(side * 1.78, 0, -0.02);
    rack.rotation.y = -side * 0.44;

    // Smoked walnut outer enclosure + blackened-steel inner frame
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.96, 0.62), walnutMat);
    cab.position.y = 0.48;
    cab.castShadow = true;
    cab.receiveShadow = true;
    rack.add(cab);

    const faceBacking = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.86, 0.04), chassisMat);
    faceBacking.position.set(0, 0.49, 0.30);
    rack.add(faceBacking);

    // Captivating vertical digital LED rails framing the outboard gear
    for (const rx of [-0.285, 0.285]) {
      const railLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.86, 0.014), cyanGlowMat);
      railLed.position.set(rx, 0.49, 0.315);
      rack.add(railLed);
    }

    // 7 Rack Units (Tube Compressors with live Analog VU meters, Mastering EQ, Preamp, Patchbay)
    for (let u = 0; u < 7; u++) {
      const uy = 0.14 + u * 0.115;
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.51, 0.10, 0.024),
        u % 2 === 0 ? darkAnodizedMat : chassisMat
      );
      plate.position.set(0, uy, 0.322);
      rack.add(plate);

      // Glowing Live Analog VU Meters on top 3 units
      if (u >= 4) {
        for (const vx of [-0.15, 0.15]) {
          const vuHousing = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.056, 0.012), chassisMat);
          vuHousing.position.set(vx, uy, 0.333);
          rack.add(vuHousing);

          const vuWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.090, 0.048), vuMeterMat);
          vuWindow.position.set(vx, uy, 0.341);
          rack.add(vuWindow);
        }
        // Brass mastering detent knobs between VUs
        for (const kx of [-0.04, 0.04]) {
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.024, 12), brassMat);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(kx, uy, 0.342);
          rack.add(knob);
        }
      } else if (u === 2 || u === 3) {
        // Digital Mastering EQ / Limiter with audio-reactive cyan bar & encoders
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.012), rackEqMat);
        ledBar.position.set(-0.08, uy, 0.334);
        rack.add(ledBar);
        rackEqBars.push(ledBar);
        for (let k = 0; k < 4; k++) {
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.02, 10), faderCapMat);
          knob.rotation.x = Math.PI / 2;
          knob.position.set(0.09 + k * 0.042, uy, 0.34);
          rack.add(knob);
        }
      } else {
        // Patchbay / Power Conditioner with subtle amber LED line
        const pLine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.01), amberGlowMat);
        pLine.position.set(0, uy, 0.334);
        rack.add(pLine);
      }
    }

    return rack;
  }

  desk.add(buildOutboardRack(-1));
  desk.add(buildOutboardRack(1));

  // =========================================================================
  // 4. PRODUCTION SIDECAR: SYNTH WORKSTATION (Left Rack Top) + PAD CONTROLLER (Right Rack Top)
  // =========================================================================
  // 49-key Sleek Dark Synth perched atop Left Outboard Rack
  const synthGroup = new THREE.Group();
  synthGroup.position.set(-1.78, 0.99, -0.02);
  synthGroup.rotation.y = 0.44;
  const synthChassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.30), chassisMat);
  synthGroup.add(synthChassis);
  const synthKeys = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.02, 0.11),
    new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.28 })
  );
  synthKeys.position.set(0, 0.032, 0.075);
  synthGroup.add(synthKeys);
  const synthLine = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.008, 0.01), cyanGlowMat);
  synthLine.position.set(0, 0.034, -0.04);
  synthGroup.add(synthLine);
  desk.add(synthGroup);

  // Glowing 32-Pad Beat Controller perched atop Right Outboard Rack
  const padGroup = new THREE.Group();
  padGroup.position.set(1.78, 0.99, -0.02);
  padGroup.rotation.y = -0.44;
  const padBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.32), chassisMat);
  padGroup.add(padBody);
  const padSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(0.40, 0.22),
    new THREE.MeshBasicMaterial({ map: screens.padTex })
  );
  padSurface.rotation.x = -Math.PI / 2;
  padSurface.position.set(0, 0.025, 0.02);
  padGroup.add(padSurface);
  desk.add(padGroup);

  // =========================================================================
  // 5. NEARFIELD REFERENCE MONITORS ON ISOLATED STEEL STANDS + SOFFIT MAINS
  // =========================================================================
  const wooferParts = [];

  function createStudioMonitor(scale = 1.0) {
    const mon = new THREE.Group();
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.42 * scale, 0.32 * scale), chassisMat);
    cab.castShadow = true;
    mon.add(cab);

    // Copper/brass Kevlar woofer cone
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.088 * scale, 0.055 * scale, 0.025 * scale, 24), copperConeMat);
    woofer.rotation.x = Math.PI / 2;
    const baseWooferZ = 0.155 * scale;
    woofer.position.set(0, -0.07 * scale, baseWooferZ);
    mon.add(woofer);

    const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.03 * scale, 16, 12), chassisMat);
    const baseCapZ = 0.165 * scale;
    dustCap.position.set(0, -0.07 * scale, baseCapZ);
    mon.add(dustCap);

    wooferParts.push({ woofer, dustCap, baseWooferZ, baseCapZ, scale });

    // Ribbon / Waveguide Tweeter with subtle cyan status line
    const tweeter = new THREE.Mesh(new THREE.BoxGeometry(0.075 * scale, 0.068 * scale, 0.015 * scale), darkAnodizedMat);
    tweeter.position.set(0, 0.105 * scale, 0.158 * scale);
    mon.add(tweeter);

    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.042 * scale, 0.006 * scale, 0.008 * scale), cyanGlowMat);
    statusLed.position.set(0, -0.185 * scale, 0.162 * scale);
    mon.add(statusLed);

    return mon;
  }

  for (const side of [-1, 1]) {
    const standGroup = new THREE.Group();
    standGroup.position.set(side * 1.46, 0, -0.82);
    standGroup.rotation.y = -side * 0.38;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), chassisMat);
    base.position.y = 0.015;
    standGroup.add(base);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.18, 0.11), chassisMat);
    col.position.y = 0.61;
    col.castShadow = true;
    standGroup.add(col);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.02, 0.32), chassisMat);
    topPlate.position.y = 1.21;
    standGroup.add(topPlate);

    const nearfield = createStudioMonitor(1.0);
    nearfield.position.y = 1.43;
    standGroup.add(nearfield);

    desk.add(standGroup);

    // Flush-Mounted Main Soffit Studio Monitors high on the front wall
    const mainSoffit = createStudioMonitor(1.48);
    mainSoffit.position.set(-1.65 + side * 1.98, 2.38, -3.84);
    mainSoffit.rotation.y = -side * 0.24;
    mainSoffit.rotation.x = 0.14;
    group.add(mainSoffit);
  }

  // Reference Studio Headphones on Machined Brass Stand (right walnut cheek, clear of faders)
  const hpStand = new THREE.Group();
  hpStand.position.set(1.305, 1.035, 0.24);
  const hpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.014, 18), brassMat);
  hpStand.add(hpBase);
  const hpRod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 10), brassMat);
  hpRod.position.y = 0.12;
  hpStand.add(hpRod);
  const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 10, 24, Math.PI), blackLeatherMat);
  hpBand.position.y = 0.20;
  hpStand.add(hpBand);
  for (const hx of [-0.072, 0.072]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.032, 16), chassisMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(hx, 0.16, 0);
    hpStand.add(cup);
  }
  desk.add(hpStand);

  // =========================================================================
  // 6. ERGONOMIC MATTE-BLACK & COGNAC-LEATHER PRODUCER CHAIR
  // =========================================================================
  const chair = new THREE.Group();
  chair.position.set(0.02, 0, 1.05);
  chair.rotation.y = Math.PI + 0.16;

  // 5-star caster base
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.30), chassisMat);
    arm.position.set(Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    chair.add(arm);
  }
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.38, 14), chassisMat);
  piston.position.y = 0.26;
  chair.add(piston);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.085, 0.52), cognacLeatherMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  chair.add(seat);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.64, 0.08), cognacLeatherMat);
  backrest.position.set(0, 0.84, -0.24);
  backrest.rotation.x = -0.12;
  backrest.castShadow = true;
  chair.add(backrest);

  // Sculpted matte-black shell back & armrests
  const shellBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.03), chassisMat);
  shellBack.position.set(0, 0.84, -0.29);
  shellBack.rotation.x = -0.12;
  chair.add(shellBack);

  for (const ax of [-0.29, 0.29]) {
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.32), blackLeatherMat);
    armrest.position.set(ax, 0.67, -0.02);
    chair.add(armrest);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.20, 0.04), chassisMat);
    armPost.position.set(ax, 0.57, -0.08);
    chair.add(armPost);
  }
  desk.add(chair);

  group.add(desk);

  function update(dt, time, telemetry = null, { characterSeatedAtConsole = false } = {}) {
    const activated = Boolean(telemetry && telemetry.activated);
    const playing = Boolean(telemetry && telemetry.playing);
    const bands = telemetry?.bands24;

    // 1. Motorized faders respond dynamically to active track frequencies
    for (let i = 0; i < 24; i++) {
      const targetOff = activated
        ? (playing ? 0.055 - (bands ? bands[i] : 0.25) * 0.125 : Math.sin(i * 0.55 + 0.8) * 0.045)
        : 0.068;
      faderOffsets[i] += (targetOff - faderOffsets[i]) * Math.min(1, dt * 11);
      const off = faderOffsets[i];
      dummy.position.set(faderXs[i], 0.869 - off * 0.14, 0.23 + off);
      dummy.rotation.set(0.14, 0, 0);
      dummy.updateMatrix();
      faderCaps.setMatrixAt(i, dummy.matrix);
    }
    faderCaps.instanceMatrix.needsUpdate = true;

    // 2. Center jog wheel & Play button glow
    if (playing) {
      jogWheel.rotation.y -= dt * 1.6;
    }
    if (playBtnMat) {
      playBtnMat.emissiveIntensity = playing ? 2.8 : (activated ? 1.4 : 0.55);
    }

    // 3. Outboard analog VU backlighting & EQ bar meters
    vuMeterMat.emissiveIntensity = activated ? (playing ? 1.45 + (telemetry.rms || 0) * 0.85 : 1.15) : 0.28;
    const eqEnergy = activated && playing ? Math.max(0.18, telemetry.mid * 0.8 + telemetry.high * 0.5) : (activated ? 0.25 : 0.08);
    rackEqMat.emissiveIntensity = activated ? (0.9 + eqEnergy * 1.9) : 0.25;
    rackEqBars.forEach((bar, idx) => {
      const bVal = bands ? bands[(idx * 5 + 4) % 24] : 0;
      const sx = activated && playing ? Math.max(0.22, Math.min(1.15, 0.25 + bVal * 0.92)) : (activated ? 0.35 : 0.15);
      bar.scale.x = sx;
    });

    // 4. Studio monitor woofers pump on sub-bass
    const pump = activated && playing ? (telemetry.sub || 0) * 0.009 : 0;
    wooferParts.forEach((w) => {
      w.woofer.position.z = w.baseWooferZ + pump * w.scale;
      w.dustCap.position.z = w.baseCapZ + pump * w.scale;
    });

    // 5. Align producer chair cleanly when character sits at console
    const targetChairZ = characterSeatedAtConsole ? 0.94 : 1.05;
    const targetChairRot = characterSeatedAtConsole ? Math.PI : Math.PI + 0.16;
    chair.position.z = THREE.MathUtils.lerp(chair.position.z, targetChairZ, Math.min(1, dt * 7));
    chair.rotation.y = THREE.MathUtils.lerp(chair.rotation.y, targetChairRot, Math.min(1, dt * 7));
  }

  return {
    group,
    update,
  };
}
