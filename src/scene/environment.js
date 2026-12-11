import * as THREE from 'three';

export function createStudioEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0e12);

  // Matte dark room envelope inside PMREM so reflections are rich & moody, not white
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(16, 10, 16),
    new THREE.MeshBasicMaterial({ color: 0x101216, side: THREE.BackSide })
  );
  envScene.add(shell);

  // Warm overhead softbox reflection cards
  const softboxMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.55) });
  const sb1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), softboxMat);
  sb1.position.set(-1.3, 4.4, -0.3);
  sb1.rotation.x = Math.PI / 2;
  envScene.add(sb1);

  const sb2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), softboxMat);
  sb2.position.set(1.3, 4.4, -0.3);
  sb2.rotation.x = Math.PI / 2;
  envScene.add(sb2);

  // Cool architectural Crittall window card on -X
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.72, 1.05) });
  const winCard = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), winMat);
  winCard.position.set(-7.6, 1.8, 0);
  winCard.rotation.y = Math.PI / 2;
  envScene.add(winCard);

  // Warm amber architectural back cove wash on -Z
  const coveMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.92, 0.45) });
  const coveStrip = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 0.45), coveMat);
  coveStrip.position.set(0, 3.2, -7.6);
  envScene.add(coveStrip);

  // Soft floor bounce card
  const floorCard = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0x1a1c20 })
  );
  floorCard.position.set(0, -4.8, 0);
  floorCard.rotation.x = -Math.PI / 2;
  envScene.add(floorCard);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createSkyline(buildingTextures) {
  const group = new THREE.Group();
  group.name = 'UrbanSkyline';

  // Curved exterior sky dome backdrop visible outside the left (-X) Crittall window
  const skyGeo = new THREE.CylinderGeometry(48, 48, 42, 48, 1, true, Math.PI * 0.42, Math.PI * 1.16);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#070b14') },
    uMidColor: { value: new THREE.Color('#131d2e') },
    uHorizonColor: { value: new THREE.Color('#3b2c25') },
    uSunDir: { value: new THREE.Vector3(-0.92, 0.14, -0.35).normalize() },
    uSunColor: { value: new THREE.Color('#e28642') },
    uSunPower: { value: 0.22 },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunPower;
      varying vec3 vWorldPos;

      void main() {
        vec3 dir = normalize(vWorldPos - vec3(0.0, 1.5, 0.0));
        float h = clamp((dir.y + 0.14) * 1.25, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
        col = mix(col, uTopColor, smoothstep(0.32, 0.92, h));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 10.0) * uSunPower * 0.55;
        col += uSunColor * pow(sunAmt, 64.0) * uSunPower * 1.35;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyBackdrop = new THREE.Mesh(skyGeo, skyMat);
  skyBackdrop.position.set(-4.0, 4.0, 0.0);
  group.add(skyBackdrop);

  // Layered 3D urban high-rise towers outside the window (x < -12.5)
  const towers = [
    { x: -13.5, z: -8.2, w: 3.8, d: 3.8, h: 18.5, yOff: -7.0, tex: 0, spire: false },
    { x: -15.2, z: -2.2, w: 4.2, d: 3.6, h: 22.5, yOff: -7.0, tex: 1, spire: true },
    { x: -14.0, z: 3.6, w: 3.6, d: 3.8, h: 16.5, yOff: -7.0, tex: 2, spire: false },
    { x: -19.5, z: -12.5, w: 4.8, d: 4.5, h: 25.0, yOff: -7.5, tex: 1, spire: false },
    { x: -20.8, z: -5.6, w: 4.6, d: 4.4, h: 28.5, yOff: -7.5, tex: 0, spire: true },
    { x: -19.8, z: 1.0, w: 4.8, d: 4.5, h: 23.0, yOff: -7.5, tex: 2, spire: false },
    { x: -18.8, z: 7.8, w: 4.5, d: 4.4, h: 20.0, yOff: -7.5, tex: 0, spire: false },
    { x: -26.5, z: -16.5, w: 5.8, d: 5.4, h: 31.0, yOff: -8.0, tex: 2, spire: false },
    { x: -27.2, z: -8.8, w: 5.4, d: 5.2, h: 35.0, yOff: -8.0, tex: 0, spire: true },
    { x: -25.8, z: -1.6, w: 5.6, d: 5.2, h: 29.5, yOff: -8.0, tex: 1, spire: false },
    { x: -26.5, z: 5.6, w: 5.4, d: 5.0, h: 32.5, yOff: -8.0, tex: 2, spire: true },
    { x: -25.0, z: 12.6, w: 5.6, d: 5.2, h: 25.0, yOff: -8.0, tex: 1, spire: false },
    { x: -34.5, z: -12.5, w: 6.8, d: 6.4, h: 38.0, yOff: -8.5, tex: 1, spire: false },
    { x: -35.0, z: -3.2, w: 6.4, d: 6.2, h: 42.0, yOff: -8.5, tex: 2, spire: true },
    { x: -34.0, z: 6.0, w: 6.8, d: 6.4, h: 36.0, yOff: -8.5, tex: 0, spire: false },
  ];

  const towerMaterials = buildingTextures.map(
    (bt) =>
      new THREE.MeshStandardMaterial({
        map: bt.map,
        emissiveMap: bt.emissiveMap,
        emissive: new THREE.Color('#ffdfb8'),
        emissiveIntensity: 1.15,
        roughness: 0.45,
        metalness: 0.55,
      })
  );

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.75,
    metalness: 0.45,
  });

  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
  const beacons = [];

  towers.forEach((t, idx) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(t.x, t.yOff + t.h / 2, t.z);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(t.w, t.h, t.d),
      towerMaterials[t.tex % towerMaterials.length]
    );
    bGroup.add(body);

    // Architectural rooftop parapet / mechanical penthouse setback
    const crownH = 1.1 + (idx % 3) * 0.45;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(t.w * 0.68, crownH, t.d * 0.68),
      roofMat
    );
    crown.position.y = t.h / 2 + crownH / 2;
    bGroup.add(crown);

    if (t.spire) {
      const spireH = 2.6;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.08, spireH, 8),
        roofMat
      );
      spire.position.y = t.h / 2 + crownH + spireH / 2;
      bGroup.add(spire);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), beaconMat.clone());
      beacon.position.y = t.h / 2 + crownH + spireH;
      bGroup.add(beacon);
      beacons.push({ mesh: beacon, phase: idx * 1.17 });
    }

    group.add(bGroup);
  });

  // Ground dark architectural street plane far below window sill so no empty bottom abyss
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 52),
    new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.9 })
  );
  street.rotation.x = -Math.PI / 2;
  street.position.set(-24, -6.5, 0);
  group.add(street);

  return {
    group,
    skyUniforms,
    towerMaterials,
    update(time, windowEmissiveScale = 1.15) {
      towerMaterials.forEach((m) => {
        m.emissiveIntensity = windowEmissiveScale;
      });
      beacons.forEach((b) => {
        const pulse = Math.pow(Math.max(0, Math.sin(time * 2.1 + b.phase)), 8);
        b.mesh.material.color.setRGB(0.25 + pulse * 2.2, 0.04 + pulse * 0.12, 0.04 + pulse * 0.08);
      });
    },
  };
}
