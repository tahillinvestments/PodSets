import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export const LIGHTING_MOODS = {
  lateNight: {
    label: 'Late Night',
    exposure: 1.08,
    hemiSky: '#6980a1',
    hemiGround: '#1b1510',
    hemiInt: 0.42,
    softboxColor: '#ffe0bd',
    softboxInt: 7.5,
    pendantColor: '#ffd4a3',
    pendantInt: 6.0,
    coveColor: '#ffaa55',
    coveInt: 7.5,
    windowAreaColor: '#5c7ea8',
    windowAreaInt: 3.4,
    keySpotColor: '#ffe8ce',
    keySpotInt: 28,
    winSpotColor: '#5a7ea8',
    winSpotInt: 26,
    winSpotPos: [-6.8, 3.1, 0.3],
    lampInt: 2.8,
    shelfInt: 1.8,
    ledEmissive: 2.1,
    softboxEmissive: 2.6,
    hazeOpacity: 0.055,
    hazeColor: '#d9b48a',
    winHazeColor: '#6688b3',
    skyTop: '#060a12',
    skyMid: '#121d2e',
    skyHorizon: '#382921',
    sunColor: '#d98143',
    sunPower: 0.16,
    windowEmissive: 1.35,
  },
  goldenHour: {
    label: 'Golden Hour',
    exposure: 1.12,
    hemiSky: '#c78c5d',
    hemiGround: '#24170f',
    hemiInt: 0.52,
    softboxColor: '#ffdcb8',
    softboxInt: 4.5,
    pendantColor: '#ffcf99',
    pendantInt: 3.8,
    coveColor: '#ff9d45',
    coveInt: 4.8,
    windowAreaColor: '#ff9848',
    windowAreaInt: 6.2,
    keySpotColor: '#ffe2c2',
    keySpotInt: 18,
    winSpotColor: '#ff923b',
    winSpotInt: 120,
    winSpotPos: [-8.5, 2.35, -0.5],
    lampInt: 1.8,
    shelfInt: 1.2,
    ledEmissive: 1.4,
    softboxEmissive: 1.8,
    hazeOpacity: 0.085,
    hazeColor: '#e8a86b',
    winHazeColor: '#ff9f50',
    skyTop: '#1c243b',
    skyMid: '#5c3c3a',
    skyHorizon: '#dc7a3c',
    sunColor: '#ffb15e',
    sunPower: 1.25,
    windowEmissive: 0.45,
  },
  noir: {
    label: 'Noir',
    exposure: 1.0,
    hemiSky: '#3b4454',
    hemiGround: '#100e0d',
    hemiInt: 0.2,
    softboxColor: '#ffe8cf',
    softboxInt: 6.8,
    pendantColor: '#ffd5a8',
    pendantInt: 7.2,
    coveColor: '#ff9b42',
    coveInt: 5.5,
    windowAreaColor: '#2a374a',
    windowAreaInt: 1.1,
    keySpotColor: '#fff0dc',
    keySpotInt: 34,
    winSpotColor: '#3a4a63',
    winSpotInt: 10,
    winSpotPos: [-6.8, 3.2, 0.2],
    lampInt: 2.2,
    shelfInt: 1.0,
    ledEmissive: 1.7,
    softboxEmissive: 2.2,
    hazeOpacity: 0.068,
    hazeColor: '#e0c6a4',
    winHazeColor: '#415269',
    skyTop: '#030407',
    skyMid: '#090c12',
    skyHorizon: '#161920',
    sunColor: '#55667a',
    sunPower: 0.04,
    windowEmissive: 0.85,
  },
  daylight: {
    label: 'Daylight',
    exposure: 1.12,
    hemiSky: '#b7c7d9',
    hemiGround: '#2e2924',
    hemiInt: 0.72,
    softboxColor: '#fff1e0',
    softboxInt: 5.2,
    pendantColor: '#ffebd4',
    pendantInt: 4.0,
    coveColor: '#ffb870',
    coveInt: 3.4,
    windowAreaColor: '#c2d4e8',
    windowAreaInt: 8.8,
    keySpotColor: '#fff5ea',
    keySpotInt: 20,
    winSpotColor: '#d9e6f5',
    winSpotInt: 75,
    winSpotPos: [-8.0, 3.4, 0.2],
    lampInt: 1.2,
    shelfInt: 1.0,
    ledEmissive: 1.1,
    softboxEmissive: 1.6,
    hazeOpacity: 0.032,
    hazeColor: '#e5e9ee',
    winHazeColor: '#cad8e8',
    skyTop: '#5b728c',
    skyMid: '#8ea3b8',
    skyHorizon: '#c9d2db',
    sunColor: '#fff2e0',
    sunPower: 0.35,
    windowEmissive: 0.08,
  },
};

function createVolumetricBeamMaterial(colorHex, initialOpacity) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: initialOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(vNormalView, vViewDir)), 1.65);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float alpha = edge * vertical * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export function createLighting(scene, roomMaterials, skyline) {
  RectAreaLightUniformsLib.init();

  const group = new THREE.Group();
  group.name = 'StudioLighting';

  const hemiLight = new THREE.HemisphereLight(0x6980a1, 0x1b1510, 0.42);
  group.add(hemiLight);

  // Single Overhead Key Softbox RectAreaLight spanning both Host & Guest
  const softboxL = new THREE.RectAreaLight(0xffe0bd, 7.2, 2.45, 0.72);
  softboxL.position.set(0.0, 2.88, 0.86);
  softboxL.lookAt(0.0, 0.88, -0.45);
  group.add(softboxL);

  // Crittall Window Atmospheric Sidelight
  const windowArea = new THREE.RectAreaLight(0x5c7ea8, 3.6, 4.4, 2.9);
  windowArea.position.set(-4.05, 1.92, 0.04);
  windowArea.lookAt(0.5, 1.3, 0.04);
  group.add(windowArea);

  // Linear Pendant Downlight (fast SpotLight)
  const pendantSpot = new THREE.SpotLight(0xffd4a3, 12.0, 4.5, Math.PI * 0.42, 0.85, 1.4);
  pendantSpot.position.set(0, 2.28, -0.04);
  pendantSpot.target.position.set(0, 0.74, -0.04);
  group.add(pendantSpot);
  group.add(pendantSpot.target);

  // Back Concrete Wall Warm Grazing Cove Wash (fast SpotLights)
  const coveSpot = new THREE.SpotLight(0xffaa55, 18.0, 5.5, Math.PI * 0.46, 0.9, 1.3);
  coveSpot.position.set(0, 2.81, -2.56);
  coveSpot.target.position.set(0, 1.25, -2.92);
  group.add(coveSpot);
  group.add(coveSpot.target);

  // Primary Overhead Shadow-Casting Key SpotLight
  const keySpot = new THREE.SpotLight(0xffe8ce, 28, 9.5, Math.PI * 0.34, 0.82, 1.35);
  keySpot.position.set(0.18, 3.12, 1.38);
  keySpot.target.position.set(0, 0.72, -0.36);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  keySpot.shadow.camera.near = 0.8;
  keySpot.shadow.camera.far = 8.5;
  keySpot.shadow.bias = -0.00045;
  keySpot.shadow.normalBias = 0.025;
  group.add(keySpot);
  group.add(keySpot.target);

  // Exterior Crittall Mullion Shadow SpotLight
  const winSpot = new THREE.SpotLight(0x5a7ea8, 26, 17, Math.PI * 0.28, 0.7, 1.1);
  winSpot.position.set(-6.8, 3.1, 0.3);
  winSpot.target.position.set(0.6, 0.4, -0.2);
  winSpot.castShadow = true;
  winSpot.shadow.mapSize.set(1024, 1024);
  winSpot.shadow.camera.near = 2.0;
  winSpot.shadow.camera.far = 15.0;
  winSpot.shadow.bias = -0.0005;
  winSpot.shadow.normalBias = 0.028;
  group.add(winSpot);
  group.add(winSpot.target);

  // Practical Credenza Lamp & Shelving Accent Lights
  const lampPoint = new THREE.PointLight(0xffa454, 2.8, 3.6, 1.6);
  lampPoint.position.set(-1.48, 0.88, -2.56);
  group.add(lampPoint);

  const shelfPoint = new THREE.PointLight(0xffae5c, 1.8, 3.2, 1.6);
  shelfPoint.position.set(2.98, 1.48, -2.42);
  group.add(shelfPoint);

  // Volumetric Haze Cones (Softboxes + Window Shaft)
  const hazeGroup = new THREE.Group();
  const coneGeo = new THREE.CylinderGeometry(0.42, 1.38, 2.55, 24, 1, true);
  const beamMatL = createVolumetricBeamMaterial('#d9b48a', 0.055);
  const beamL = new THREE.Mesh(coneGeo, beamMatL);
  beamL.position.set(-0.74, 1.82, 0.28);
  beamL.rotation.set(-0.46, 0, -0.14);
  hazeGroup.add(beamL);

  const beamMatR = createVolumetricBeamMaterial('#d9b48a', 0.055);
  const beamR = new THREE.Mesh(coneGeo, beamMatR);
  beamR.position.set(0.74, 1.82, 0.28);
  beamR.rotation.set(-0.46, 0, 0.14);
  hazeGroup.add(beamR);

  const winBeamGeo = new THREE.CylinderGeometry(1.15, 2.15, 5.2, 24, 1, true);
  const winBeamMat = createVolumetricBeamMaterial('#6688b3', 0.042);
  const winBeam = new THREE.Mesh(winBeamGeo, winBeamMat);
  winBeam.position.set(-1.85, 1.68, -0.05);
  winBeam.rotation.z = -1.16;
  winBeam.rotation.y = 0.14;
  hazeGroup.add(winBeam);
  group.add(hazeGroup);

  // Floating Ambient Dust Motes inside light shafts
  const dustCount = 120;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 4.8 - 0.3;
    dustPos[i * 3 + 1] = 0.65 + Math.random() * 2.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.4 - 0.3;

    dustSeeds[i * 3] = Math.random() * Math.PI * 2;
    dustSeeds[i * 3 + 1] = 0.2 + Math.random() * 0.4;
    dustSeeds[i * 3 + 2] = 0.015 + Math.random() * 0.035;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#efd3b0') },
      uOpacity: { value: 0.36 },
    },
    vertexShader: `
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(16.0 / -mv.z, 1.5, 4.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float a = smoothstep(0.5, 0.08, d) * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  scene.add(group);

  let currentMood = { ...LIGHTING_MOODS.lateNight };
  let targetMoodKey = 'lateNight';
  let hazeEnabled = true;

  const tmpColor = new THREE.Color();
  const lerpColor = (target, hex, k) => {
    tmpColor.set(hex);
    target.lerp(tmpColor, k);
  };

  let curExposure = currentMood.exposure;
  let curWinEmissive = currentMood.windowEmissive;

  return {
    setMood(key) {
      if (LIGHTING_MOODS[key]) {
        targetMoodKey = key;
      }
    },
    setHaze(enabled) {
      hazeEnabled = enabled;
      hazeGroup.visible = enabled;
      dustPoints.visible = enabled;
    },
    update(dt, time, renderer, instant = false) {
      const m = LIGHTING_MOODS[targetMoodKey];
      const k = instant ? 1 : Math.min(1, dt * 3.8);

      curExposure = THREE.MathUtils.lerp(curExposure, m.exposure, k);
      renderer.toneMappingExposure = curExposure;

      lerpColor(hemiLight.color, m.hemiSky, k);
      lerpColor(hemiLight.groundColor, m.hemiGround, k);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, m.hemiInt, k);

      lerpColor(softboxL.color, m.softboxColor, k);
      softboxL.intensity = THREE.MathUtils.lerp(softboxL.intensity, m.softboxInt, k);

      lerpColor(pendantSpot.color, m.pendantColor, k);
      pendantSpot.intensity = THREE.MathUtils.lerp(pendantSpot.intensity, m.pendantInt * 2.1, k);

      lerpColor(coveSpot.color, m.coveColor, k);
      coveSpot.intensity = THREE.MathUtils.lerp(coveSpot.intensity, m.coveInt * 2.4, k);

      lerpColor(windowArea.color, m.windowAreaColor, k);
      windowArea.intensity = THREE.MathUtils.lerp(windowArea.intensity, m.windowAreaInt, k);

      lerpColor(keySpot.color, m.keySpotColor, k);
      keySpot.intensity = THREE.MathUtils.lerp(keySpot.intensity, m.keySpotInt, k);

      lerpColor(winSpot.color, m.winSpotColor, k);
      winSpot.intensity = THREE.MathUtils.lerp(winSpot.intensity, m.winSpotInt, k);
      winSpot.position.lerp(new THREE.Vector3(...m.winSpotPos), k);

      lampPoint.intensity = THREE.MathUtils.lerp(lampPoint.intensity, m.lampInt, k);
      shelfPoint.intensity = THREE.MathUtils.lerp(shelfPoint.intensity, m.shelfInt, k);

      roomMaterials.warmLedMat.emissiveIntensity = THREE.MathUtils.lerp(
        roomMaterials.warmLedMat.emissiveIntensity,
        m.ledEmissive,
        k
      );
      roomMaterials.softboxSilkMat.emissiveIntensity = THREE.MathUtils.lerp(
        roomMaterials.softboxSilkMat.emissiveIntensity,
        m.softboxEmissive,
        k
      );

      // Volumetric haze + dust
      lerpColor(beamMatL.uniforms.uColor.value, m.hazeColor, k);
      lerpColor(beamMatR.uniforms.uColor.value, m.hazeColor, k);
      lerpColor(winBeamMat.uniforms.uColor.value, m.winHazeColor, k);
      beamMatL.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        beamMatL.uniforms.uOpacity.value,
        hazeEnabled ? m.hazeOpacity : 0,
        k
      );
      beamMatR.uniforms.uOpacity.value = beamMatL.uniforms.uOpacity.value;
      winBeamMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        winBeamMat.uniforms.uOpacity.value,
        hazeEnabled ? m.hazeOpacity * 0.85 : 0,
        k
      );
      lerpColor(dustMat.uniforms.uColor.value, m.hazeColor, k);

      // Skyline sky dome uniforms
      lerpColor(skyline.skyUniforms.uTopColor.value, m.skyTop, k);
      lerpColor(skyline.skyUniforms.uMidColor.value, m.skyMid, k);
      lerpColor(skyline.skyUniforms.uHorizonColor.value, m.skyHorizon, k);
      lerpColor(skyline.skyUniforms.uSunColor.value, m.sunColor, k);
      skyline.skyUniforms.uSunPower.value = THREE.MathUtils.lerp(
        skyline.skyUniforms.uSunPower.value,
        m.sunPower,
        k
      );
      curWinEmissive = THREE.MathUtils.lerp(curWinEmissive, m.windowEmissive, k);
      skyline.update(time, curWinEmissive);

      // Subtle floating dust mote drift
      if (hazeEnabled) {
        const attr = dustGeo.attributes.position;
        for (let i = 0; i < dustCount; i++) {
          const ph = dustSeeds[i * 3];
          const spd = dustSeeds[i * 3 + 1];
          const amp = dustSeeds[i * 3 + 2];
          attr.array[i * 3] += Math.sin(time * spd + ph) * amp * dt * 2.5;
          attr.array[i * 3 + 1] += Math.cos(time * spd * 0.7 + ph) * amp * dt * 1.8;
        }
        attr.needsUpdate = true;
      }
    },
  };
}
