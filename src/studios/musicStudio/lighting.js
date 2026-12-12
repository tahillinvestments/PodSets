import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export const MUSIC_MOODS = {
  midnight: {
    label: 'Midnight Session',
    exposure: 1.12,
    hemiSky: '#5c789c',
    hemiGround: '#1a140f',
    hemiInt: 0.44,
    consoleAreaColor: '#cfe8ff',
    consoleAreaInt: 5.8,
    windowAreaColor: '#4e73a6',
    windowAreaInt: 3.4,
    keySpotColor: '#ffe9d2',
    keySpotInt: 34,
    winSpotColor: '#567eb0',
    winSpotInt: 28,
    winSpotPos: [-9.2, 3.2, 0.5],
    boothSpotColor: '#ffcf94',
    boothSpotInt: 26,
    loungeLampColor: '#ffaa58',
    loungeLampInt: 7.5,
    credLampInt: 3.4,
    warmLedColor: '#ffaa52',
    warmLedInt: 2.1,
    boothLedInt: 1.9,
    digitalCyanBase: '#38d9f5',
    digitalCyanPulse: '#c8f8ff',
    digitalAmberBase: '#f5a642',
    digitalAmberPulse: '#ffe4b5',
    digitalInt: 1.85,
    screenAccent: '#38d9f5',
    hazeOpacity: 0.048,
    hazeColor: '#9ec8e6',
    winHazeColor: '#5a7ea8',
    skyTop: '#050912',
    skyMid: '#101b2e',
    skyHorizon: '#332721',
    sunColor: '#d98143',
    sunPower: 0.14,
    windowEmissive: 1.35,
  },
  amberAnalog: {
    label: 'Amber Analog',
    exposure: 1.15,
    hemiSky: '#997556',
    hemiGround: '#1f140d',
    hemiInt: 0.46,
    consoleAreaColor: '#ffddb8',
    consoleAreaInt: 6.4,
    windowAreaColor: '#7a685c',
    windowAreaInt: 2.4,
    keySpotColor: '#ffe0ba',
    keySpotInt: 32,
    winSpotColor: '#9c7858',
    winSpotInt: 20,
    winSpotPos: [-9.2, 3.0, 0.5],
    boothSpotColor: '#ffc880',
    boothSpotInt: 30,
    loungeLampColor: '#ff9c42',
    loungeLampInt: 9.2,
    credLampInt: 4.5,
    warmLedColor: '#ff9638',
    warmLedInt: 2.35,
    boothLedInt: 2.25,
    digitalCyanBase: '#f5a642',
    digitalCyanPulse: '#fff0cc',
    digitalAmberBase: '#ff7b3b',
    digitalAmberPulse: '#ffd2a8',
    digitalInt: 1.75,
    screenAccent: '#f5a642',
    hazeOpacity: 0.056,
    hazeColor: '#e6b17a',
    winHazeColor: '#a87d52',
    skyTop: '#0b0c12',
    skyMid: '#241c1a',
    skyHorizon: '#593725',
    sunColor: '#e68c45',
    sunPower: 0.25,
    windowEmissive: 1.15,
  },
  cyberNoir: {
    label: 'Cyber Noir',
    exposure: 1.06,
    hemiSky: '#3b4a70',
    hemiGround: '#0d0c14',
    hemiInt: 0.26,
    consoleAreaColor: '#78d4ff',
    consoleAreaInt: 6.8,
    windowAreaColor: '#354878',
    windowAreaInt: 2.2,
    keySpotColor: '#e8f4ff',
    keySpotInt: 36,
    winSpotColor: '#48609c',
    winSpotInt: 18,
    winSpotPos: [-9.2, 3.2, 0.5],
    boothSpotColor: '#ffbe82',
    boothSpotInt: 22,
    loungeLampColor: '#ff944d',
    loungeLampInt: 5.5,
    credLampInt: 2.6,
    warmLedColor: '#8f6cff',
    warmLedInt: 2.2,
    boothLedInt: 1.7,
    digitalCyanBase: '#24e5ff',
    digitalCyanPulse: '#d6fcff',
    digitalAmberBase: '#9b6bff',
    digitalAmberPulse: '#e2d4ff',
    digitalInt: 2.35,
    screenAccent: '#24e5ff',
    hazeOpacity: 0.062,
    hazeColor: '#66b8e8',
    winHazeColor: '#4a5c96',
    skyTop: '#03050a',
    skyMid: '#0b1021',
    skyHorizon: '#1d1a33',
    sunColor: '#6858a8',
    sunPower: 0.08,
    windowEmissive: 1.45,
  },
  goldenDusk: {
    label: 'Golden Dusk',
    exposure: 1.14,
    hemiSky: '#c78c5d',
    hemiGround: '#241810',
    hemiInt: 0.56,
    consoleAreaColor: '#ffe4c4',
    consoleAreaInt: 4.8,
    windowAreaColor: '#ff9848',
    windowAreaInt: 6.8,
    keySpotColor: '#ffe4c7',
    keySpotInt: 22,
    winSpotColor: '#ff923b',
    winSpotInt: 135,
    winSpotPos: [-10.5, 2.35, -0.3],
    boothSpotColor: '#ffd4a3',
    boothSpotInt: 20,
    loungeLampColor: '#ffa654',
    loungeLampInt: 5.2,
    credLampInt: 2.4,
    warmLedColor: '#ffaa55',
    warmLedInt: 1.5,
    boothLedInt: 1.4,
    digitalCyanBase: '#4cd8f0',
    digitalCyanPulse: '#d4f6ff',
    digitalAmberBase: '#ffaa4c',
    digitalAmberPulse: '#ffe8c2',
    digitalInt: 1.45,
    screenAccent: '#4cd8f0',
    hazeOpacity: 0.072,
    hazeColor: '#e8a86b',
    winHazeColor: '#ff9f50',
    skyTop: '#1b2238',
    skyMid: '#5c3b38',
    skyHorizon: '#dc7a3c',
    sunColor: '#ffb15e',
    sunPower: 1.25,
    windowEmissive: 0.42,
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

export function createMusicLighting(scene, roomMaterials, skyline) {
  RectAreaLightUniformsLib.init();

  const group = new THREE.Group();
  group.name = 'MusicStudioLighting';

  const hemiLight = new THREE.HemisphereLight(0x5c789c, 0x1a140f, 0.44);
  group.add(hemiLight);

  // Overhead Mixing Console Cloud Soft RectAreaLight
  const consoleArea = new THREE.RectAreaLight(0xcfe8ff, 5.8, 3.2, 1.4);
  consoleArea.position.set(-1.65, 3.30, -1.65);
  consoleArea.lookAt(-1.65, 0.85, -1.92);
  group.add(consoleArea);

  // Crittall Window Sidelight RectAreaLight
  const windowArea = new THREE.RectAreaLight(0x4e73a6, 3.4, 5.0, 2.8);
  windowArea.position.set(-5.65, 1.95, 0.45);
  windowArea.lookAt(0.2, 1.2, 0.45);
  group.add(windowArea);

  // Primary Overhead Shadow-Casting Key SpotLight on Mixing Console
  const keySpot = new THREE.SpotLight(0xffe9d2, 34, 11.5, Math.PI * 0.38, 0.84, 1.3);
  keySpot.position.set(-1.55, 3.55, -0.55);
  keySpot.target.position.set(-1.65, 0.78, -1.95);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024);
  keySpot.shadow.camera.near = 0.8;
  keySpot.shadow.camera.far = 9.5;
  keySpot.shadow.bias = -0.00045;
  keySpot.shadow.normalBias = 0.025;
  group.add(keySpot, keySpot.target);

  // Exterior Crittall Mullion Shadow SpotLight
  const winSpot = new THREE.SpotLight(0x567eb0, 28, 22, Math.PI * 0.30, 0.72, 1.05);
  winSpot.position.set(-9.2, 3.2, 0.5);
  winSpot.target.position.set(-0.5, 0.4, 1.2);
  winSpot.castShadow = true;
  winSpot.shadow.mapSize.set(1024, 1024);
  winSpot.shadow.camera.near = 2.0;
  winSpot.shadow.camera.far = 19.0;
  winSpot.shadow.bias = -0.0005;
  winSpot.shadow.normalBias = 0.028;
  group.add(winSpot, winSpot.target);

  // Dedicated Warm Recording Booth SpotLight (Illuminates vocal mic, piano & guitars through glass)
  const boothSpot = new THREE.SpotLight(0xffcf94, 26, 8.5, Math.PI * 0.46, 0.82, 1.25);
  boothSpot.position.set(3.55, 3.32, -1.55);
  boothSpot.target.position.set(3.45, 0.85, -1.85);
  group.add(boothSpot, boothSpot.target);

  const boothFill = new THREE.PointLight(0xffaa58, 4.2, 5.8, 1.5);
  boothFill.position.set(3.65, 2.55, -2.55);
  group.add(boothFill);

  // Cozy Lounge Arc Floor Lamp Practical PointLight
  const loungeLamp = new THREE.PointLight(0xffaa58, 7.5, 6.2, 1.45);
  loungeLamp.position.set(-3.55, 2.02, 2.28);
  group.add(loungeLamp);

  // Coffee Table Votive Subtle Warm Glow
  const tableGlow = new THREE.PointLight(0xff9c48, 1.6, 2.4, 1.8);
  tableGlow.position.set(-2.03, 0.55, 1.40);
  group.add(tableGlow);

  // Listening Credenza Practical Table Lamp PointLight
  const credLamp = new THREE.PointLight(0xffae5c, 3.4, 4.8, 1.55);
  credLamp.position.set(3.35, 1.18, 3.55);
  group.add(credLamp);

  // Volumetric Haze Cones (Console Overhead + Booth + Window)
  const hazeGroup = new THREE.Group();
  const coneGeo = new THREE.CylinderGeometry(0.48, 1.65, 2.8, 24, 1, true);
  const beamMatConsole = createVolumetricBeamMaterial('#9ec8e6', 0.048);
  const beamConsole = new THREE.Mesh(coneGeo, beamMatConsole);
  beamConsole.position.set(-1.65, 2.02, -1.65);
  hazeGroup.add(beamConsole);

  const beamMatWin = createVolumetricBeamMaterial('#5a7ea8', 0.036);
  const beamWin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 2.15, 5.2, 24, 1, true), beamMatWin);
  beamWin.position.set(-3.45, 1.75, 0.65);
  beamWin.rotation.z = Math.PI * 0.36;
  hazeGroup.add(beamWin);
  group.add(hazeGroup);

  // Subtle Drifting Dust Motes
  const moteCount = 110;
  const motePositions = new Float32Array(moteCount * 3);
  const motePhases = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 9.8;
    motePositions[i * 3 + 1] = 0.4 + Math.random() * 2.9;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 6.8;
    motePhases[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xe6d6c2,
    size: 0.022,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  hazeGroup.add(motes);

  scene.add(group);

  let targetMood = MUSIC_MOODS.midnight;
  let currentExposure = targetMood.exposure;
  let hazeEnabled = true;

  const tmpColor = new THREE.Color();

  function applyMood(dt, time, renderer, instant = false) {
    const k = instant ? 1 : Math.min(1, dt * 3.8);
    const m = targetMood;

    currentExposure = THREE.MathUtils.lerp(currentExposure, m.exposure, k);
    renderer.toneMappingExposure = currentExposure;

    hemiLight.color.lerp(tmpColor.set(m.hemiSky), k);
    hemiLight.groundColor.lerp(tmpColor.set(m.hemiGround), k);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, m.hemiInt, k);

    consoleArea.color.lerp(tmpColor.set(m.consoleAreaColor), k);
    consoleArea.intensity = THREE.MathUtils.lerp(consoleArea.intensity, m.consoleAreaInt, k);

    windowArea.color.lerp(tmpColor.set(m.windowAreaColor), k);
    windowArea.intensity = THREE.MathUtils.lerp(windowArea.intensity, m.windowAreaInt, k);

    keySpot.color.lerp(tmpColor.set(m.keySpotColor), k);
    keySpot.intensity = THREE.MathUtils.lerp(keySpot.intensity, m.keySpotInt, k);

    winSpot.color.lerp(tmpColor.set(m.winSpotColor), k);
    winSpot.intensity = THREE.MathUtils.lerp(winSpot.intensity, m.winSpotInt, k);
    winSpot.position.lerp(new THREE.Vector3(...m.winSpotPos), k);

    boothSpot.color.lerp(tmpColor.set(m.boothSpotColor), k);
    boothSpot.intensity = THREE.MathUtils.lerp(boothSpot.intensity, m.boothSpotInt, k);

    loungeLamp.color.lerp(tmpColor.set(m.loungeLampColor), k);
    loungeLamp.intensity = THREE.MathUtils.lerp(loungeLamp.intensity, m.loungeLampInt, k);

    credLamp.intensity = THREE.MathUtils.lerp(credLamp.intensity, m.credLampInt, k);

    // Architectural LEDs & Animated Digital Lines
    roomMaterials.warmLedMat.emissive.lerp(tmpColor.set(m.warmLedColor), k);
    roomMaterials.warmLedMat.emissiveIntensity = THREE.MathUtils.lerp(
      roomMaterials.warmLedMat.emissiveIntensity,
      m.warmLedInt,
      k
    );
    roomMaterials.boothLedMat.emissiveIntensity = THREE.MathUtils.lerp(
      roomMaterials.boothLedMat.emissiveIntensity,
      m.boothLedInt,
      k
    );

    roomMaterials.digitalLineCyan.uniforms.uBaseColor.value.lerp(tmpColor.set(m.digitalCyanBase), k);
    roomMaterials.digitalLineCyan.uniforms.uPulseColor.value.lerp(tmpColor.set(m.digitalCyanPulse), k);
    roomMaterials.digitalLineCyan.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      roomMaterials.digitalLineCyan.uniforms.uIntensity.value,
      m.digitalInt,
      k
    );

    roomMaterials.digitalLineAmber.uniforms.uBaseColor.value.lerp(tmpColor.set(m.digitalAmberBase), k);
    roomMaterials.digitalLineAmber.uniforms.uPulseColor.value.lerp(tmpColor.set(m.digitalAmberPulse), k);
    roomMaterials.digitalLineAmber.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      roomMaterials.digitalLineAmber.uniforms.uIntensity.value,
      m.digitalInt * 0.92,
      k
    );

    // Volumetric Haze & Dust Motes
    hazeGroup.visible = hazeEnabled;
    if (hazeEnabled) {
      beamMatConsole.uniforms.uColor.value.lerp(tmpColor.set(m.hazeColor), k);
      beamMatConsole.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        beamMatConsole.uniforms.uOpacity.value,
        m.hazeOpacity,
        k
      );
      beamMatWin.uniforms.uColor.value.lerp(tmpColor.set(m.winHazeColor), k);
      beamMatWin.uniforms.uOpacity.value = THREE.MathUtils.lerp(
        beamMatWin.uniforms.uOpacity.value,
        m.hazeOpacity * 0.85,
        k
      );

      const posAttr = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        const y = posAttr.getY(i) + Math.sin(time * 0.45 + motePhases[i]) * 0.00055;
        posAttr.setY(i, y > 3.4 ? 0.45 : y);
      }
      posAttr.needsUpdate = true;
    }

    // Exterior Skyline & Sky Dome
    skyline.skyUniforms.uTopColor.value.lerp(tmpColor.set(m.skyTop), k);
    skyline.skyUniforms.uMidColor.value.lerp(tmpColor.set(m.skyMid), k);
    skyline.skyUniforms.uHorizonColor.value.lerp(tmpColor.set(m.skyHorizon), k);
    skyline.skyUniforms.uSunColor.value.lerp(tmpColor.set(m.sunColor), k);
    skyline.skyUniforms.uSunPower.value = THREE.MathUtils.lerp(
      skyline.skyUniforms.uSunPower.value,
      m.sunPower,
      k
    );
    skyline.update(time, m.windowEmissive);
  }

  return {
    setMood(key) {
      if (MUSIC_MOODS[key]) targetMood = MUSIC_MOODS[key];
    },
    setHaze(val) {
      hazeEnabled = Boolean(val);
    },
    getAccentHex() {
      return targetMood.screenAccent;
    },
    update: applyMood,
  };
}
