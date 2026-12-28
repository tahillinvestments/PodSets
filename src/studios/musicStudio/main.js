import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  createConcreteTextures,
  createMicrocementTextures,
  createWalnutTextures,
  createLeatherTextures,
  createRugTextures,
  createBrushedMetalTextures,
  createBuildingWindowTexture,
  createTravertineTextures,
  createOakFloorTextures,
  createMusicStudioScreens,
} from './textures.js';
import { createStudioEnvironment, createSkyline } from '../../scene/environment.js';
import { createMusicRoom } from './room.js';
import { createArRoom } from './arRoom.js';
import { createHvLab } from './hvLab.js';
import { createRideScene } from './rideScene.js';
import { createSkateScene } from './skateScene.js';
import { setArDoorOpen, ANCHORS, AR_ROOM, HV_LAB } from './studioNav.js';
import { createConsoleAndGear } from './consoleAndGear.js';
import { createLoungeSpace } from './lounge.js';
import { createMusicLighting } from './lighting.js';
import { createStudioCharacter } from './character.js';
import { detectDevicePerformance, QUALITY_LABEL, QUALITY_SHORT } from './devicePerf.js';
import { HV_CATALOG } from './hvCatalog.js';
import {
  createStudioMusicEngine,
  YOUMIX_GENRES,
  YOUMIX_BPM_STEPS,
} from './musicEngine.js';
import { createVocalBooth } from './vocalBooth.js';
import {
  OUTFIT_COLOR_PRESETS,
  deleteCustomAvatar,
  updateCustomAvatar,
  initAvatarCreatorModal,
} from './avatarCreator.js';

const CAMERA_PRESETS = {
  wide: {
    label: 'Wide',
    pos: [-4.65, 1.92, 3.35],
    target: [0.25, 1.12, -1.55],
    fov: 48,
  },
  console: {
    label: 'Console',
    pos: [-0.82, 1.58, 0.48],
    target: [-1.65, 1.12, -2.05],
    fov: 50,
  },
  lounge: {
    label: 'Lounge',
    pos: [0.35, 1.46, 1.15],
    target: [-2.05, 0.82, 2.55],
    fov: 48,
  },
  booth: {
    label: 'Booth',
    pos: [3.85, 1.72, -0.35],
    target: [2.40, 1.44, -1.75],
    fov: 48,
  },
  gear: {
    label: 'Rack & Gear',
    pos: [-3.45, 1.38, -0.55],
    target: [-1.35, 0.96, -2.05],
    fov: 40,
  },
  overview: {
    label: 'Overview',
    pos: [0.35, 3.25, 3.65],
    target: [-0.25, 0.85, -1.25],
    fov: 54,
  },
  follow: {
    label: 'Follow',
    pos: [1.35, 1.56, 3.15],
    target: [0.15, 0.95, -0.15],
    fov: 54,
  },
  cinematic: {
    label: 'Cinematic',
    pos: [1.85, 1.48, 2.35],
    target: [0.0, 1.15, -0.25],
    fov: 42,
  },
  ar: {
    label: 'A&R Room',
    pos: [6.3, 1.85, 3.9],
    target: [8.6, 1.0, 1.4],
    fov: 66,
  },
  hvlab: {
    label: 'HV Lab',
    pos: [-0.15, 2.02, 4.95],
    target: [0.0, 1.72, 9.80],
    fov: 60,
  },
  ride: {
    label: 'Drive',
    pos: [1.51, 1.06, 0.24],
    target: [1.57, 0.78, -6.2],
    fov: 62,
  },
  skate: {
    label: 'Skate',
    pos: [0.0, 2.2, 13.5],
    target: [0.0, 1.0, 8.0],
    fov: 48,
  },
  door: {
    label: 'A&R Door',
    pos: [3.0, 1.55, 3.1],
    target: [5.8, 1.3, 1.9],
    fov: 46,
  },
};

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function init() {
  const container = document.getElementById('canvas-wrap');

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });

  // Detect software WebGL renderers or headless automation to keep compositor responsive
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const glRenderer = dbg
    ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
    : String(gl.getParameter(gl.RENDERER) || '');
  const glVendor = dbg
    ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '')
    : String(gl.getParameter(gl.VENDOR) || '');
  const isSoftwareGL =
    /swiftshader|llvmpipe|softpipe|software|subzero|mesa offscreen|basic render driver/i.test(
      glRenderer + ' ' + glVendor
    ) || navigator.webdriver === true;

  let slowMode = isSoftwareGL;
  let lowPowerRender = false;
  const initStartMs = performance.now();
  if (slowMode) {
    document.body.classList.add('perf-lite');
  }

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;
  const perfProbe = detectDevicePerformance({ gl, coarse: isCoarsePointer });
  const QUALITY_KEY = 'studio05_quality';
  const QUALITY_MANUAL_KEY = 'studio05_quality_manual';
  function getInitialQualityState() {
    try {
      const manualFlag = localStorage.getItem(QUALITY_MANUAL_KEY);
      const saved = localStorage.getItem(QUALITY_KEY);
      const validSaved = saved === 'performance' || saved === 'balanced' || saved === 'high';
      if (manualFlag !== '0' && validSaved) {
        return { quality: saved, manual: true };
      }
    } catch (_) {}
    return { quality: perfProbe.tier, manual: false };
  }
  function qualityDprBounds(q) {
    if (slowMode) return { min: 0.75, max: 0.75 };
    if (q === 'performance') return { min: 0.85, max: 1.0 };
    if (q === 'balanced') return { min: isCoarsePointer ? 0.85 : 1.0, max: isCoarsePointer ? 1.5 : 1.75 };
    return { min: isCoarsePointer ? 0.9 : 1.0, max: isCoarsePointer ? 1.75 : 2.0 };
  }
  const initialQ = getInitialQualityState();
  let currentQuality = initialQ.quality;
  let qualityManual = initialQ.manual;
  let { min: minDpr, max: maxDpr } = qualityDprBounds(currentQuality);
  let currentDpr = slowMode ? 0.75 : Math.min(window.devicePixelRatio || 1, maxDpr);
  if (currentQuality === 'performance') {
    lowPowerRender = true;
    document.body.classList.add('perf-lite');
  }

  renderer.setPixelRatio(currentDpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = currentQuality !== 'performance';
  renderer.shadowMap.type = slowMode ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070b);

  const camera = new THREE.PerspectiveCamera(
    CAMERA_PRESETS.wide.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    140
  );
  camera.position.set(...CAMERA_PRESETS.wide.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...CAMERA_PRESETS.wide.target);
  controls.enableDamping = !slowMode;
  controls.dampingFactor = 0.055;
  controls.minDistance = 0.65;
  controls.maxDistance = 8.4;
  controls.minPolarAngle = 0.16;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.update();

  // Studio PMREM reflection environment
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 0.76;

  // Procedural PBR textures & live animated studio displays
  const textures = {
    concrete: createConcreteTextures(3, 2),
    microcement: createMicrocementTextures(4, 3),
    walnut: createWalnutTextures(1, 1),
    cognacLeather: createLeatherTextures('cognac', 2, 2),
    blackLeather: createLeatherTextures('black', 2, 2),
    rug: createRugTextures(8, 6),
    brushedMetal: createBrushedMetalTextures(),
    travertine: createTravertineTextures(2, 2),
    oakFloor: createOakFloorTextures(3, 3),
    buildings: [
      createBuildingWindowTexture(107),
      createBuildingWindowTexture(214),
      createBuildingWindowTexture(319),
    ],
  };
  const screens = createMusicStudioScreens();

  // Assemble scene layers
  const skyline = createSkyline(textures.buildings);
  skyline.group.position.x = -1.8;
  scene.add(skyline.group);

  const room = createMusicRoom(textures);
  scene.add(room.group);

  // A&R suite behind the keypad-locked door (restored open if already unlocked this session)
  const arRoom = createArRoom(textures);
  scene.add(arRoom.group);
  {
    let unlocked = false;
    try { unlocked = sessionStorage.getItem('studio05_ar_unlocked') === '1'; } catch (_) {}
    arRoom.setOpen(unlocked, true);
    setArDoorOpen(unlocked);
  }

  const hvLab = createHvLab(textures);
  scene.add(hvLab.group);

  const consoleAndGear = createConsoleAndGear(textures, screens, room.materials);
  scene.add(consoleAndGear.group);

  const lounge = createLoungeSpace(textures, room.materials);
  scene.add(lounge.group);

  const character = createStudioCharacter();
  scene.add(character.group);

  const lighting = createMusicLighting(scene, room.materials, skyline);

  // Post-processing Composer on hardware GPU; direct ACES render on software WebGL
  let composer = null;
  let renderPass = null;
  let bloomPass = null;
  if (!slowMode) {
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples: isWebGL2 && !isCoarsePointer ? 4 : 0,
    });
    composer = new EffectComposer(renderer, rt);
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    const bloomScale = isCoarsePointer ? 0.5 : 1.0;
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(window.innerWidth * bloomScale)),
        Math.max(1, Math.floor(window.innerHeight * bloomScale))
      ),
      0.28,
      0.46,
      0.82
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  // Dedicated lazy-built HV-69 Ride Scene (1969 Pro-Touring Muscle Coupe)
  let rideScene = null;
  const rideState = {
    active: false,
    returnSnap: null,
  };

  // Dedicated lazy-built Roller Skating Rink Scene
  let skateScene = null;
  const skateState = {
    active: false,
    returnSnap: null,
  };

  // Minimal full-screen veil so previous frames / procedural fallbacks never flash while final GLBs load
  let loadVeilEl = document.getElementById('sceneLoadVeil');
  let loadVeilLabel = null;
  let loadToken = 0;
  if (!loadVeilEl) {
    loadVeilEl = document.createElement('div');
    loadVeilEl.id = 'sceneLoadVeil';
    loadVeilEl.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'gap:14px',
      'background:#08090e',
      'color:#f4f1ea',
      'font-family:ui-sans-serif,system-ui,-apple-system,sans-serif',
      'font-size:12px',
      'letter-spacing:0.18em',
      'text-transform:uppercase',
      'opacity:1',
      'transition:opacity 280ms ease',
      'pointer-events:auto',
    ].join(';');
    const spinner = document.createElement('div');
    spinner.style.cssText =
      'width:28px;height:28px;border-radius:50%;border:2px solid rgba(200,169,81,0.22);border-top-color:#c8a951;animation:hvLoadSpin 0.8s linear infinite';
    loadVeilLabel = document.createElement('span');
    loadVeilLabel.textContent = 'Loading Studio';
    loadVeilLabel.style.cssText = 'opacity:0.82;font-weight:600';
    loadVeilEl.appendChild(spinner);
    loadVeilEl.appendChild(loadVeilLabel);
    if (!document.getElementById('hvLoadSpinStyle')) {
      const st = document.createElement('style');
      st.id = 'hvLoadSpinStyle';
      st.textContent = '@keyframes hvLoadSpin{to{transform:rotate(360deg)}}';
      document.head.appendChild(st);
    }
    document.body.appendChild(loadVeilEl);
  } else {
    loadVeilLabel = loadVeilEl.querySelector('span');
  }

  function showLoadVeil(label) {
    loadToken++;
    const token = loadToken;
    if (loadVeilLabel && label) loadVeilLabel.textContent = label;
    loadVeilEl.style.transition = 'none';
    loadVeilEl.style.opacity = '1';
    loadVeilEl.style.pointerEvents = 'auto';
    loadVeilEl.style.display = 'flex';
    return token;
  }

  function hideLoadVeil(token) {
    if (token !== loadToken) return;
    requestAnimationFrame(() => {
      if (token !== loadToken) return;
      loadVeilEl.style.transition = 'opacity 260ms ease';
      loadVeilEl.style.opacity = '0';
      loadVeilEl.style.pointerEvents = 'none';
      setTimeout(() => {
        if (token === loadToken) loadVeilEl.style.display = 'none';
      }, 280);
    });
  }

  function waitForSceneReady(label, readyFn, isReadyFn, afterReady) {
    if (isReadyFn && isReadyFn()) {
      if (afterReady) afterReady();
      return;
    }
    const token = showLoadVeil(label);
    const timeout = new Promise((resolve) => setTimeout(resolve, 12000));
    Promise.race([Promise.resolve(readyFn ? readyFn() : null), timeout])
      .catch(() => {})
      .finally(() => {
        if (token !== loadToken) return;
        if (afterReady) afterReady();
        hideLoadVeil(token);
      });
  }

  // Wait for initial character GLB before lifting the opening veil
  waitForSceneReady(
    'Loading Studio',
    () => (character.whenReady ? character.whenReady() : null),
    () => (character.isReady ? character.isReady() : true),
    () => {
      if (slowMode) renderFrame({ instantLight: true, refreshShadows: true, forceScreens: true });
    }
  );

  // App state
  const state = {
    cameraKey: 'wide',
    moodKey: 'midnight',
    isRecording: true,
    haze: true,
    drift: !isSoftwareGL,
    uiHidden: true,
    userInteracting: false,
    lastUserAction: -10,
    shadowRefreshUntil: 0,
    panelMinimized: false,
    hvLabMinimized: false,
    arConsoleOpen: false,
    arMinimized: false,
    boothMinimized: false,
    boothSettingsOpen: false,
    boothMixOpen: false,
    consoleTab: 'picks',
    catalogFilter: '',
  };

  // Music Engine
  let slowMusicTimer = 0;
  let slowMusicRaf = 0;
  let lastSlowTickTime = 0;
  const musicEngine = createStudioMusicEngine({
    onStateChange: () => {
      syncConsolePanel();
      syncCharHUD();
      syncBoothPanel();
      if (slowMode) {
        requestRender({ instantLight: true, forceScreens: true });
        syncSlowMusicTicker();
      }
    },
  });

  const vocalBooth = createVocalBooth({
    musicEngine,
    onStateChange: () => {
      syncBoothPanel();
      syncConsolePanel();
      if (slowMode) {
        requestRender({ forceScreens: true });
        syncSlowMusicTicker();
      }
    },
  });

  // Smooth Camera Transition State
  const transition = {
    active: false,
    progress: 0,
    duration: 0.95,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    fromFov: 48,
    toFov: 48,
  };

  let pendingRaf = 0;
  let pendingInstantLight = false;
  let pendingShadowRefresh = false;
  let lastSlowOrbitRender = 0;
  let wasInBooth = character.isInBooth();
  let wasInHvLab = character.isInHvLab();
  let lastMicRecSignState = false;
  let followOrbitFree = false;
  let followYaw = character.getRotationY();
  let walkingBackward = false;
  const prevFollowCharPos = character.getPosition().clone();

  function clampCamera() {
    // Camera may enter the A&R suite only while its door is open, and HV Lab south of z = 4.1
    const camMaxX = arRoom.isOpen() ? AR_ROOM.maxX - 0.25 : 5.45;
    if (camera.position.z > 4.05) {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, HV_LAB.minX + 0.25, HV_LAB.maxX - 0.25);
    } else {
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5.45, camMaxX);
    }
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.38, 3.55);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -3.75, HV_LAB.maxZ - 0.25);
  }

  function getMergedTelemetry(now) {
    const telemetry = musicEngine.getTelemetry(now);
    const vocalTel = vocalBooth.getVocalTelemetry();
    telemetry.vocalLevel = vocalTel.vocalLevel;
    telemetry.isMicRecording = vocalTel.isRecording;
    telemetry.isPlayingVocal = vocalTel.isPlayingVocal;

    if (vocalTel.isPlayingVocal && !telemetry.playing) {
      telemetry.activated = true;
      telemetry.playing = true;
      telemetry.currentTime = vocalTel.playbackCurrentSec || 0;
      telemetry.duration = vocalTel.playbackDurationSec || 1;
      const v = Math.min(1, vocalTel.vocalLevel || 0);
      telemetry.rms = Math.max(telemetry.rms, v * 0.72);
      telemetry.mid = Math.max(telemetry.mid, v * 0.85);
      telemetry.high = Math.max(telemetry.high, v * 0.55);
      telemetry.vuLeft = Math.max(telemetry.vuLeft, v * 0.92);
      telemetry.vuRight = Math.max(telemetry.vuRight, v * 0.88);
      for (let ch = 0; ch < 24; ch++) {
        const shape = Math.sin((ch / 23) * Math.PI);
        telemetry.bands24[ch] = Math.max(telemetry.bands24[ch], Math.min(1, v * (0.35 + 0.65 * shape)));
      }
      for (let s = 0; s < 32; s++) {
        const shape = Math.sin((s / 31) * Math.PI);
        telemetry.spectrum32[s] = Math.max(telemetry.spectrum32[s], Math.min(1, v * (0.30 + 0.70 * shape)));
      }
      if (vocalTel.waveform64) {
        telemetry.waveform64.set(vocalTel.waveform64);
      }
    } else if (vocalTel.isPlayingVocal && telemetry.playing) {
      const v = Math.min(1, vocalTel.vocalLevel || 0);
      telemetry.mid = Math.min(1, telemetry.mid + v * 0.25);
      telemetry.vuLeft = Math.min(1, Math.max(telemetry.vuLeft, v * 0.82));
      telemetry.vuRight = Math.min(1, Math.max(telemetry.vuRight, v * 0.80));
    }
    return { telemetry, vocalTel };
  }

  function stepWorld(dt, now, { instantLight = false, refreshShadows = false, forceScreens = false } = {}) {
    const { telemetry, vocalTel } = getMergedTelemetry(now);

    character.update(dt, now, telemetry);
    const doorOpen = character.isNearBoothDoor();
    const inBoothNow = character.isInBooth();
    if (inBoothNow !== wasInBooth) {
      wasInBooth = inBoothNow;
      if (!inBoothNow) {
        vocalBooth.onExitBooth();
      }
      syncBoothPanel();
    }

    const inHvLabNow = character.isInHvLab();
    if (inHvLabNow !== wasInHvLab) {
      wasInHvLab = inHvLabNow;
      syncHvLabPanel();
      syncConsolePanel();
    }

    if (vocalTel.isRecording !== lastMicRecSignState) {
      lastMicRecSignState = vocalTel.isRecording;
      if (vocalTel.isRecording) {
        room.setRecording(true);
      } else {
        room.setRecording(state.isRecording);
      }
    }

    const effectiveRec = state.isRecording || vocalTel.isRecording;
    screens.update(now, effectiveRec, lighting.getAccentHex(), telemetry, forceScreens);
    room.update(now, { dt, doorOpen, telemetry });
    arRoom.update(now, {
      dt,
      telemetry,
      characterSeatedAtAr: character.isSeatedAtAr(),
    });
    const hvLightsActive =
      inHvLabNow || state.cameraKey === 'hvlab' || camera.position.z > 3.2;
    hvLab.update(now, {
      dt,
      telemetry,
      characterInHvLab: inHvLabNow,
      characterSeatedAtHvDesk: character.isSeatedAtHvDesk(),
      lightsActive: hvLightsActive,
    });
    consoleAndGear.update(dt, now, telemetry, {
      characterSeatedAtConsole: character.isSeatedAtConsole(),
    });
    lounge.update(dt, telemetry.activated && telemetry.playing);
    lighting.update(dt, now, renderer, instantLight);

    updateBoothLiveMeter(vocalTel);

    if (refreshShadows || now < state.shadowRefreshUntil || character.isMoving()) {
      renderer.shadowMap.needsUpdate = true;
    }
    return telemetry;
  }

  function renderFrame({ instantLight = false, refreshShadows = false, forceScreens = false } = {}) {
    const now = performance.now() * 0.001;
    clampCamera();
    stepWorld(0.016, now, { instantLight, refreshShadows, forceScreens });

    if (composer && !slowMode && !lowPowerRender) {
      composer.render();
    } else {
      const activeScene =
        rideState.active && rideScene
          ? rideScene.scene
          : skateState.active && skateScene
          ? skateScene.scene
          : scene;
      renderer.render(activeScene, camera);
    }
    updateWorldTags();
  }

  function requestRender({ instantLight = false, refreshShadows = false, forceScreens = false } = {}) {
    if (instantLight) pendingInstantLight = true;
    if (refreshShadows) pendingShadowRefresh = true;
    if (!slowMode) return;
    if (pendingRaf) return;
    pendingRaf = requestAnimationFrame(() => {
      pendingRaf = 0;
      const inst = pendingInstantLight;
      const shd = pendingShadowRefresh;
      pendingInstantLight = false;
      pendingShadowRefresh = false;
      renderFrame({ instantLight: inst, refreshShadows: shd, forceScreens: true });
    });
  }

  function stopSlowMusicTicker() {
    if (slowMusicTimer) {
      clearTimeout(slowMusicTimer);
      slowMusicTimer = 0;
    }
    if (slowMusicRaf) {
      cancelAnimationFrame(slowMusicRaf);
      slowMusicRaf = 0;
    }
    lastSlowTickTime = 0;
  }

  function isAnyPlaybackActive(ms) {
    return Boolean((ms.activated && ms.isPlaying) || vocalBooth.getState().isPlayingVocal);
  }

  function scheduleNextSlowMusicTick() {
    if (slowMusicTimer || slowMusicRaf) return;
    slowMusicRaf = requestAnimationFrame(() => {
      slowMusicRaf = 0;
      const ms = musicEngine.getState();
      if (!slowMode || document.hidden || !isAnyPlaybackActive(ms)) {
        lastSlowTickTime = 0;
        return;
      }
      slowMusicTimer = setTimeout(() => {
        slowMusicTimer = 0;
        if (!slowMode || document.hidden) return;
        const latest = musicEngine.getState();
        if (!isAnyPlaybackActive(latest)) return;
        slowMusicRaf = requestAnimationFrame(runSlowMusicTick);
      }, 750);
    });
  }

  function runSlowMusicTick() {
    slowMusicRaf = 0;
    const ms = musicEngine.getState();
    if (!slowMode || document.hidden || !isAnyPlaybackActive(ms)) {
      lastSlowTickTime = 0;
      return;
    }
    const now = performance.now() * 0.001;
    const dt = lastSlowTickTime > 0 ? Math.min(1.5, Math.max(0.03, now - lastSlowTickTime)) : 0.35;
    lastSlowTickTime = now;

    clampCamera();
    const telemetry = stepWorld(dt, now, { forceScreens: true });
    renderer.render(scene, camera);
    updateNowPlayingProgress(ms, telemetry);

    const latest = musicEngine.getState();
    if (slowMode && !document.hidden && isAnyPlaybackActive(latest)) {
      scheduleNextSlowMusicTick();
    }
  }

  function syncSlowMusicTicker() {
    const ms = musicEngine.getState();
    if (!slowMode || document.hidden || !isAnyPlaybackActive(ms)) {
      stopSlowMusicTicker();
      return;
    }
    if (!slowMusicTimer && !slowMusicRaf) {
      lastSlowTickTime = performance.now() * 0.001;
      scheduleNextSlowMusicTick();
    }
  }

  document.addEventListener('visibilitychange', () => {
    syncSlowMusicTicker();
  });

  function getFollowMetrics() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 0.85) {
      return { dist: 4.45, height: 1.78, fov: 64 };
    }
    if (aspect < 1.15 || window.innerWidth <= 900) {
      return { dist: 3.95, height: 1.66, fov: 58 };
    }
    return { dist: 3.55, height: 1.56, fov: 54 };
  }

  function lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * t;
  }

  function getFollowTargetAndPos() {
    const p = character.getPosition();
    const fm = getFollowMetrics();
    if (character.isSeatedAtConsole() && character.getMode() === 'console') {
      return {
        pos: new THREE.Vector3(
          THREE.MathUtils.clamp(p.x + 1.38, -5.2, 5.2),
          p.y + fm.height,
          THREE.MathUtils.clamp(p.z + 1.68, -3.5, 3.6)
        ),
        target: new THREE.Vector3(p.x, p.y + 1.05, p.z - 0.35),
      };
    }
    if (character.isSeatedAtAr() && character.getMode() === 'ar') {
      return {
        pos: new THREE.Vector3(
          THREE.MathUtils.clamp(p.x - 1.45, AR_ROOM.minX + 0.3, AR_ROOM.maxX - 0.5),
          p.y + fm.height,
          THREE.MathUtils.clamp(p.z + 1.85, AR_ROOM.minZ + 0.5, 3.8)
        ),
        target: new THREE.Vector3(p.x, p.y + 1.05, p.z - 0.35),
      };
    }

    const fx = Math.sin(followYaw);
    const fz = Math.cos(followYaw);
    const target = new THREE.Vector3(p.x, p.y + 0.95, p.z);

    if (p.x > AR_ROOM.wallX) {
      const arDist = Math.min(fm.dist, 2.75);
      return {
        pos: new THREE.Vector3(
          THREE.MathUtils.clamp(p.x - fx * arDist, AR_ROOM.minX + 0.25, AR_ROOM.maxX - 0.35),
          p.y + Math.min(fm.height, 1.62),
          THREE.MathUtils.clamp(p.z - fz * arDist, AR_ROOM.minZ + 0.35, AR_ROOM.maxZ - 0.35)
        ),
        target,
      };
    }

    if (p.z > HV_LAB.wallZ) {
      const hvDist = Math.min(fm.dist, 2.75);
      return {
        pos: new THREE.Vector3(
          THREE.MathUtils.clamp(p.x - fx * hvDist, HV_LAB.minX + 0.28, HV_LAB.maxX - 0.28),
          p.y + Math.min(fm.height, 1.62),
          THREE.MathUtils.clamp(p.z - fz * hvDist, HV_LAB.minZ + 0.25, HV_LAB.maxZ - 0.35)
        ),
        target,
      };
    }

    const pos = new THREE.Vector3(
      THREE.MathUtils.clamp(p.x - fx * fm.dist, -5.25, arRoom.isOpen() ? AR_ROOM.maxX - 0.35 : 5.25),
      p.y + fm.height,
      THREE.MathUtils.clamp(p.z - fz * fm.dist, -3.55, 3.68)
    );
    return { pos, target };
  }

  // ── Cinematic Director (Effortless movie-like camera + mood shifts) ───────
  const CINEMATIC_MOODS = ['midnight', 'amberAnalog', 'cyberNoir', 'goldenDusk'];
  const cinematic = {
    shotIndex: 0,
    shotElapsed: 0,
    shotDuration: 7.5,
    moodElapsed: 0,
    moodInterval: 15.0,
    sign: 1,
  };

  function clampCinematicPos(pos, charPos) {
    if (charPos.x > 5.65) {
      return new THREE.Vector3(
        THREE.MathUtils.clamp(pos.x, AR_ROOM.minX + 0.35, AR_ROOM.maxX - 0.35),
        THREE.MathUtils.clamp(pos.y, 0.55, 2.85),
        THREE.MathUtils.clamp(pos.z, AR_ROOM.minZ + 0.35, AR_ROOM.maxZ - 0.35)
      );
    }
    if (charPos.z > HV_LAB.wallZ) {
      return new THREE.Vector3(
        THREE.MathUtils.clamp(pos.x, HV_LAB.minX + 0.35, HV_LAB.maxX - 0.35),
        THREE.MathUtils.clamp(pos.y, 0.55, 2.85),
        THREE.MathUtils.clamp(pos.z, HV_LAB.minZ + 0.35, HV_LAB.maxZ - 0.35)
      );
    }
    if (charPos.x > 2.05 && charPos.z < -0.15) {
      return new THREE.Vector3(
        THREE.MathUtils.clamp(pos.x, 2.45, 4.92),
        THREE.MathUtils.clamp(pos.y, 0.72, 2.42),
        THREE.MathUtils.clamp(pos.z, -2.98, -0.25)
      );
    }
    return new THREE.Vector3(
      THREE.MathUtils.clamp(pos.x, -5.12, 5.12),
      THREE.MathUtils.clamp(pos.y, 0.52, 3.12),
      THREE.MathUtils.clamp(pos.z, -3.45, 3.55)
    );
  }

  const CINEMATIC_SHOTS = [
    // 0: Hero Low-Angle Dolly Push-In
    {
      duration: 7.0,
      fov: 40,
      cut: false,
      compute: (t, p, rot, sign) => {
        const yaw = rot + sign * THREE.MathUtils.lerp(0.62, 0.28, t);
        const dist = THREE.MathUtils.lerp(2.45, 1.68, t);
        const h = THREE.MathUtils.lerp(0.68, 1.02, t);
        const pos = clampCinematicPos(
          new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + h, p.z + Math.cos(yaw) * dist),
          p
        );
        const target = new THREE.Vector3(p.x, p.y + 1.18, p.z);
        return { pos, target };
      },
    },
    // 1: Intimate Close-Up Portrait Arc
    {
      duration: 6.0,
      fov: 35,
      cut: true,
      compute: (t, p, rot, sign) => {
        const yaw = rot + sign * THREE.MathUtils.lerp(-0.48, 0.42, t);
        const dist = THREE.MathUtils.lerp(1.42, 1.22, t);
        const pos = clampCinematicPos(
          new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + 1.38, p.z + Math.cos(yaw) * dist),
          p
        );
        const target = new THREE.Vector3(p.x, p.y + 1.36, p.z);
        return { pos, target };
      },
    },
    // 2: Over-the-Shoulder Studio Pan
    {
      duration: 7.0,
      fov: 45,
      cut: false,
      compute: (t, p, rot, sign) => {
        const yaw = rot + Math.PI + sign * THREE.MathUtils.lerp(0.42, 0.88, t);
        const dist = THREE.MathUtils.lerp(1.85, 1.62, t);
        const pos = clampCinematicPos(
          new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + 1.48, p.z + Math.cos(yaw) * dist),
          p
        );
        const lookAhead = 1.25;
        const target = new THREE.Vector3(
          p.x + Math.sin(rot) * lookAhead,
          p.y + 1.12,
          p.z + Math.cos(rot) * lookAhead
        );
        return { pos, target };
      },
    },
    // 3: Dramatic Side-Profile Tracking Glide
    {
      duration: 6.5,
      fov: 38,
      cut: true,
      compute: (t, p, rot, sign) => {
        const yaw = rot + sign * THREE.MathUtils.lerp(1.38, 1.72, t);
        const dist = THREE.MathUtils.lerp(1.78, 1.50, t);
        const pos = clampCinematicPos(
          new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + 1.26, p.z + Math.cos(yaw) * dist),
          p
        );
        const target = new THREE.Vector3(p.x, p.y + 1.22, p.z);
        return { pos, target };
      },
    },
    // 4: Ultra-Low Floor Hero Shot
    {
      duration: 6.5,
      fov: 38,
      cut: true,
      compute: (t, p, rot, sign) => {
        const yaw = rot + sign * THREE.MathUtils.lerp(-0.55, 0.25, t);
        const dist = THREE.MathUtils.lerp(2.55, 1.95, t);
        const h = THREE.MathUtils.lerp(0.44, 0.62, t);
        const pos = clampCinematicPos(
          new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + h, p.z + Math.cos(yaw) * dist),
          p
        );
        const target = new THREE.Vector3(p.x, p.y + 1.26, p.z);
        return { pos, target };
      },
    },
    // 5: Far-Out Lounge Corner Establishing Wide
    {
      duration: 8.0,
      fov: 52,
      cut: true,
      eligible: (ctx) => ctx.inMainRoom,
      compute: (t, p, _rot, _sign) => {
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(-4.75, -4.05, t),
          THREE.MathUtils.lerp(1.66, 1.46, t),
          THREE.MathUtils.lerp(3.25, 2.75, t)
        );
        const target = new THREE.Vector3(
          THREE.MathUtils.lerp(p.x, 0.1, 0.22),
          THREE.MathUtils.lerp(p.y + 1.12, 1.05, 0.22),
          THREE.MathUtils.lerp(p.z, -0.6, 0.22)
        );
        return { pos, target };
      },
    },
    // 6: High Corner Music-Video Wide Sweep
    {
      duration: 7.5,
      fov: 54,
      cut: true,
      eligible: (ctx) => ctx.inMainRoom,
      compute: (t, p, _rot, _sign) => {
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(4.70, 4.05, t),
          THREE.MathUtils.lerp(2.78, 2.42, t),
          THREE.MathUtils.lerp(3.25, 2.70, t)
        );
        const target = new THREE.Vector3(
          THREE.MathUtils.lerp(p.x, -0.25, 0.25),
          THREE.MathUtils.lerp(p.y + 1.08, 1.0, 0.25),
          THREE.MathUtils.lerp(p.z, -0.5, 0.25)
        );
        return { pos, target };
      },
    },
    // 7: Console & Reactive Meters Glide
    {
      duration: 7.0,
      fov: 44,
      cut: false,
      eligible: (ctx) => ctx.inMainRoom,
      compute: (t, p, _rot, sign) => {
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(sign * -2.15, sign * 0.45, t),
          THREE.MathUtils.lerp(1.26, 1.46, t),
          THREE.MathUtils.lerp(-0.15, 0.55, t)
        );
        const target = new THREE.Vector3(
          THREE.MathUtils.lerp(p.x, -1.25, 0.35),
          THREE.MathUtils.lerp(p.y + 1.15, 1.02, 0.35),
          THREE.MathUtils.lerp(p.z, -1.65, 0.35)
        );
        return { pos, target };
      },
    },
    // 8: Through-the-Booth-Glass Wide (Main Room -> Booth)
    {
      duration: 8.0,
      fov: 44,
      cut: true,
      eligible: (ctx) => ctx.inBooth,
      compute: (t, p, _rot, _sign) => {
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(0.25, -0.65, t),
          THREE.MathUtils.lerp(1.52, 1.38, t),
          THREE.MathUtils.lerp(0.75, 1.35, t)
        );
        const target = new THREE.Vector3(p.x, p.y + 1.24, p.z);
        return { pos, target };
      },
    },
    // 9: Booth-to-Main-Room Glass Voyeur (Booth -> Main Room)
    {
      duration: 7.5,
      fov: 42,
      cut: true,
      eligible: (ctx) => ctx.inMainRoom && ctx.p.x < 1.6 && ctx.p.z > -2.5,
      compute: (t, p, _rot, _sign) => {
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(3.15, 3.65, t),
          THREE.MathUtils.lerp(1.48, 1.42, t),
          THREE.MathUtils.lerp(-1.45, -0.85, t)
        );
        const target = new THREE.Vector3(p.x, p.y + 1.18, p.z);
        return { pos, target };
      },
    },
    // 10: Through-the-HV-Lab-Glass Framing (Cross-Room)
    {
      duration: 7.5,
      fov: 44,
      cut: true,
      eligible: (ctx) => (ctx.inHvLab || (ctx.inMainRoom && Math.abs(ctx.p.x) < 2.2)),
      compute: (t, p, _rot, _sign) => {
        const inLab = p.z > HV_LAB.wallZ;
        const pos = inLab
          ? new THREE.Vector3(THREE.MathUtils.lerp(0.25, -0.35, t), 1.58, THREE.MathUtils.lerp(2.75, 3.30, t))
          : new THREE.Vector3(THREE.MathUtils.lerp(-0.25, 0.35, t), 1.62, THREE.MathUtils.lerp(4.75, 4.30, t));
        const target = new THREE.Vector3(p.x, p.y + 1.20, p.z);
        return { pos, target };
      },
    },
    // 11: Through-the-A&R-Doorway Framing (Cross-Room)
    {
      duration: 7.5,
      fov: 44,
      cut: true,
      eligible: (ctx) => arRoom.isOpen() && (ctx.inArRoom || (ctx.inMainRoom && ctx.p.x > 1.2)),
      compute: (t, p, _rot, _sign) => {
        const inAr = p.x > 5.65;
        const pos = inAr
          ? new THREE.Vector3(THREE.MathUtils.lerp(3.85, 4.55, t), 1.56, THREE.MathUtils.lerp(2.25, 1.85, t))
          : new THREE.Vector3(THREE.MathUtils.lerp(6.45, 5.95, t), 1.60, THREE.MathUtils.lerp(2.15, 1.65, t));
        const target = new THREE.Vector3(p.x, p.y + 1.20, p.z);
        return { pos, target };
      },
    },
    // 12: Super Wide Main Studio Establishing Sweep (Always eligible regardless of subject room)
    {
      duration: 8.5,
      fov: 64,
      cut: true,
      compute: (t, _p, _rot, sign) => {
        const startX = sign > 0 ? -5.05 : 5.05;
        const endX = sign > 0 ? -4.15 : 4.15;
        const pos = new THREE.Vector3(
          THREE.MathUtils.lerp(startX, endX, t),
          THREE.MathUtils.lerp(2.92, 2.58, t),
          THREE.MathUtils.lerp(3.48, 3.05, t)
        );
        const target = new THREE.Vector3(
          THREE.MathUtils.lerp(sign > 0 ? 0.35 : -0.35, 0.0, t),
          1.08,
          THREE.MathUtils.lerp(-0.95, -0.55, t)
        );
        return { pos, target };
      },
    },
  ];

  function getCinematicPose(tNorm) {
    const shot = CINEMATIC_SHOTS[cinematic.shotIndex % CINEMATIC_SHOTS.length];
    const p = character.getPosition();
    const rot = character.getRotationY();
    const res = shot.compute(tNorm, p, rot, cinematic.sign);
    return { pos: res.pos, target: res.target, fov: shot.fov };
  }

  function advanceCinematicShot({ immediate = false } = {}) {
    const p = character.getPosition();
    const inArRoom = p.x > 5.65;
    const inHvLab = p.z > HV_LAB.wallZ;
    const inBooth = p.x > 2.05 && p.z < -0.15;
    const inMainRoom = !inArRoom && !inHvLab && !inBooth;
    const ctx = { p, inMainRoom, inBooth, inHvLab, inArRoom };

    const candidates = [];
    for (let i = 0; i < CINEMATIC_SHOTS.length; i++) {
      if (i === cinematic.shotIndex && CINEMATIC_SHOTS.length > 1) continue;
      const sh = CINEMATIC_SHOTS[i];
      if (sh.eligible && !sh.eligible(ctx)) continue;
      candidates.push(i);
    }
    const nextIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    const nextShot = CINEMATIC_SHOTS[nextIdx];
    cinematic.shotIndex = nextIdx;
    cinematic.shotElapsed = 0;
    cinematic.shotDuration = nextShot.duration;
    cinematic.sign = Math.random() < 0.5 ? 1 : -1;

    const pose = getCinematicPose(0);
    if (immediate || slowMode || nextShot.cut) {
      transition.active = false;
      camera.position.copy(pose.pos);
      controls.target.copy(pose.target);
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
      controls.update();
    } else {
      transition.active = true;
      transition.progress = 0;
      transition.fromPos.copy(camera.position);
      transition.toPos.copy(pose.pos);
      transition.fromTarget.copy(controls.target);
      transition.toTarget.copy(pose.target);
      transition.fromFov = camera.fov;
      transition.toFov = pose.fov;
    }
  }

  let rideIdleTimer = null;
  function clearRideIdleTimer() {
    if (rideIdleTimer !== null) {
      clearTimeout(rideIdleTimer);
      rideIdleTimer = null;
    }
  }
  function wakeRideQuickMenu() {
    if (!rideState.active) return;
    document.body.classList.remove('ride-ui-idle');
    clearRideIdleTimer();
    rideIdleTimer = setTimeout(() => {
      if (rideState.active) {
        document.body.classList.add('ride-ui-idle');
      }
    }, 8000);
  }
  function onRideUserActivity() {
    if (!rideState.active) return;
    wakeRideQuickMenu();
  }
  const RIDE_WAKE_EVENTS = ['pointerdown', 'touchstart', 'pointermove', 'keydown'];

  let skateIdleTimer = null;
  let lastSkateThemeSig = '';
  let lastSkateStepSig = '';
  function clearSkateIdleTimer() {
    if (skateIdleTimer !== null) {
      clearTimeout(skateIdleTimer);
      skateIdleTimer = null;
    }
  }
  function wakeSkateQuickMenu() {
    if (!skateState.active) return;
    document.body.classList.remove('skate-ui-idle');
    clearSkateIdleTimer();
    const isFree = Boolean(skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate());
    const timeoutMs = isFree ? 4500 : 8000;
    skateIdleTimer = setTimeout(() => {
      if (skateState.active) {
        document.body.classList.add('skate-ui-idle');
      }
    }, timeoutMs);
  }
  function onSkateUserActivity(e) {
    if (!skateState.active) return;
    const isFree = Boolean(skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate());
    if (isFree) {
      // During Free Skate, only pressing the screen outside buttons wakes faded menus!
      if (e && e.type === 'pointermove') return;
      if (e && e.target && typeof e.target.closest === 'function') {
        if (e.target.closest('button, .alt-ctrl-btn, #free-skate-alt-controls, .ar-quick-vote, .mini-transport, .ride-exit-btn')) {
          return;
        }
      }
    }
    wakeSkateQuickMenu();
  }

  function captureStudioReturnSnapshot() {
    return {
      prevCamKey: state.cameraKey === 'ride' || state.cameraKey === 'skate' ? 'wide' : state.cameraKey,
      prevExposure: renderer.toneMappingExposure,
      camPos: camera.position.clone(),
      camQuat: camera.quaternion.clone(),
      camFov: camera.fov,
      controlsTarget: controls.target.clone(),
      prevFollowYaw: followYaw,
      prevFollowOrbitFree: followOrbitFree,
      explicitOverrideKey: null,
    };
  }

  function restoreStudioReturnSnapshot(snap) {
    if (!snap) {
      setCamera('wide');
      return;
    }
    transition.active = false;
    state.userInteracting = false;
    camera.up.set(0, 1, 0);
    camera.far = 140;
    renderer.toneMappingExposure = snap.prevExposure;
    controls.enabled = true;
    state.shadowRefreshUntil = performance.now() * 0.001 + 1.5;

    if (snap.explicitOverrideKey) {
      setCamera(snap.explicitOverrideKey);
      return;
    }

    state.cameraKey = snap.prevCamKey || 'wide';
    followYaw = snap.prevFollowYaw;
    followOrbitFree = snap.prevFollowOrbitFree;
    camera.position.copy(snap.camPos);
    controls.target.copy(snap.controlsTarget);
    camera.fov = snap.camFov;
    camera.quaternion.copy(snap.camQuat);
    camera.updateProjectionMatrix();
    prevFollowCharPos.copy(character.getPosition());
    controls.update();
    // Re-apply exact orientation in case OrbitControls damping nudged anything
    camera.position.copy(snap.camPos);
    controls.target.copy(snap.controlsTarget);
    camera.quaternion.copy(snap.camQuat);
    syncHUD();
  }

  function enterRideMode() {
    if (rideState.active) return;
    if (skateState.active) {
      const savedSnap = skateState.returnSnap;
      exitSkateMode({ restoreStudioCam: false });
      rideState.returnSnap = savedSnap;
    } else {
      rideState.returnSnap = captureStudioReturnSnapshot();
    }
    if (!rideScene) {
      rideScene = createRideScene(renderer);
    }
    rideState.active = true;
    state.cameraKey = 'ride';
    transition.active = false;
    controls.enabled = false;
    keysDown.clear();
    resetJoystick();
    if (renderPass) renderPass.scene = rideScene.scene;
    if (bloomPass) {
      bloomPass.strength = 0.16;
      bloomPass.threshold = 1.65;
    }
    camera.far = 520;
    camera.updateProjectionMatrix();
    document.body.classList.add('ride-mode');
    for (const ev of RIDE_WAKE_EVENTS) {
      window.addEventListener(ev, onRideUserActivity, { passive: true });
    }
    wakeRideQuickMenu();
    rideScene.onEnter(character, camera);
    syncHUD();
    syncArQuickVote();
    syncRideLightButtons();
    syncSkateStepButtons();
    syncFreeSkateButtons();
    waitForSceneReady(
      'Loading HV-69',
      () => (rideScene.whenReady ? rideScene.whenReady() : null),
      () => (rideScene.isReady ? rideScene.isReady() : true),
      () => {
        if (rideState.active && rideScene) {
          renderer.render(rideScene.scene, camera);
        }
      }
    );
  }

  function exitRideMode({ restoreStudioCam = true } = {}) {
    if (!rideState.active) return;
    rideState.active = false;
    clearRideIdleTimer();
    document.body.classList.remove('ride-ui-idle');
    for (const ev of RIDE_WAKE_EVENTS) {
      window.removeEventListener(ev, onRideUserActivity);
    }
    document.body.classList.remove('ride-mode');
    if (rideScene) rideScene.onExit(character, scene);
    if (restoreStudioCam) {
      if (renderPass) renderPass.scene = scene;
      if (bloomPass) {
        bloomPass.strength = 0.28;
        bloomPass.threshold = 0.82;
      }
      restoreStudioReturnSnapshot(rideState.returnSnap);
      rideState.returnSnap = null;
      syncArQuickVote();
      if (slowMode) requestRender({ instantLight: true, refreshShadows: true, forceScreens: true });
    }
  }

  function enterSkateMode() {
    if (skateState.active) return;
    if (rideState.active) {
      const savedSnap = rideState.returnSnap;
      exitRideMode({ restoreStudioCam: false });
      skateState.returnSnap = savedSnap;
    } else {
      skateState.returnSnap = captureStudioReturnSnapshot();
    }
    if (!skateScene) {
      skateScene = createSkateScene(renderer);
    }
    skateState.active = true;
    state.cameraKey = 'skate';
    transition.active = false;
    controls.enabled = false;
    keysDown.clear();
    resetJoystick();
    if (renderPass) renderPass.scene = skateScene.scene;
    if (bloomPass) {
      bloomPass.strength = 0.26;
      bloomPass.threshold = 1.05;
    }
    camera.far = 220;
    camera.updateProjectionMatrix();
    document.body.classList.add('skate-mode');
    for (const ev of RIDE_WAKE_EVENTS) {
      window.addEventListener(ev, onSkateUserActivity, { passive: true });
    }
    wakeSkateQuickMenu();
    skateScene.onEnter(character, camera);
    syncHUD();
    syncArQuickVote();
    syncRideLightButtons();
    syncSkateStepButtons();
    syncFreeSkateButtons();
    waitForSceneReady(
      'Loading Rink',
      () => (skateScene.whenReady ? skateScene.whenReady() : null),
      () => (skateScene.isReady ? skateScene.isReady() : true),
      () => {
        if (skateState.active && skateScene) {
          renderer.render(skateScene.scene, camera);
        }
      }
    );
  }

  function exitSkateMode({ restoreStudioCam = true } = {}) {
    if (!skateState.active) return;
    skateState.active = false;
    clearSkateIdleTimer();
    document.body.classList.remove('skate-ui-idle', 'free-skate-mode', 'free-skate-alt-ctrl', 'skate-mimicking');
    for (const ev of RIDE_WAKE_EVENTS) {
      window.removeEventListener(ev, onSkateUserActivity);
    }
    document.body.classList.remove('skate-mode');
    if (skateScene) skateScene.onExit(character, scene);
    if (restoreStudioCam) {
      if (renderPass) renderPass.scene = scene;
      if (bloomPass) {
        bloomPass.strength = 0.28;
        bloomPass.threshold = 0.82;
      }
      restoreStudioReturnSnapshot(skateState.returnSnap);
      skateState.returnSnap = null;
      syncArQuickVote();
      if (slowMode) requestRender({ instantLight: true, refreshShadows: true, forceScreens: true });
    }
  }

  function setCamera(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    if (key === 'ride') {
      enterRideMode();
      return;
    }
    if (key === 'skate') {
      enterSkateMode();
      return;
    }
    if (rideState.active) {
      if (rideState.returnSnap) rideState.returnSnap.explicitOverrideKey = key;
      exitRideMode();
      return;
    }
    if (skateState.active) {
      if (skateState.returnSnap) skateState.returnSnap.explicitOverrideKey = key;
      exitSkateMode();
      return;
    }
    state.cameraKey = key;

    let destPos = new THREE.Vector3(...preset.pos);
    let destTarget = new THREE.Vector3(...preset.target);
    let destFov = preset.fov;
    if (key === 'cinematic') {
      cinematic.moodElapsed = 0;
      advanceCinematicShot({ immediate: false });
      syncHUD();
      return;
    }
    if (key === 'follow') {
      followOrbitFree = false;
      const cp = character.getPosition();
      if (walkingBackward) {
        followYaw = Math.atan2(cp.x - camera.position.x, cp.z - camera.position.z);
      } else {
        followYaw = character.getRotationY();
      }
      prevFollowCharPos.copy(cp);
      const f = getFollowTargetAndPos();
      destPos = f.pos;
      destTarget = f.target;
      destFov = getFollowMetrics().fov;
    }

    if (slowMode) {
      transition.active = false;
      camera.position.copy(destPos);
      controls.target.copy(destTarget);
      camera.fov = destFov;
      camera.updateProjectionMatrix();
      controls.update();
      requestRender({ forceScreens: true });
    } else {
      transition.active = true;
      transition.progress = 0;
      transition.fromPos.copy(camera.position);
      transition.toPos.copy(destPos);
      transition.fromTarget.copy(controls.target);
      transition.toTarget.copy(destTarget);
      transition.fromFov = camera.fov;
      transition.toFov = destFov;
    }
    syncHUD();
  }

  function focusCharacter({ yawOffset = 0.25, distance = 1.65, height = 1.15, targetHeight = 1.05, fov = 44 } = {}) {
    const p = character.getPosition();
    const rot = character.getRotationY() + yawOffset;
    const fx = Math.sin(rot);
    const fz = Math.cos(rot);
    const destPos = new THREE.Vector3(
      THREE.MathUtils.clamp(p.x + fx * distance, -5.25, 5.25),
      p.y + height,
      THREE.MathUtils.clamp(p.z + fz * distance, -3.6, 3.65)
    );
    const destTarget = new THREE.Vector3(p.x, p.y + targetHeight, p.z);
    state.cameraKey = 'follow';
    followOrbitFree = false;
    prevFollowCharPos.copy(character.getPosition());

    if (slowMode) {
      transition.active = false;
      camera.position.copy(destPos);
      controls.target.copy(destTarget);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      controls.update();
      requestRender({ forceScreens: true });
    } else {
      transition.active = true;
      transition.progress = 0;
      transition.fromPos.copy(camera.position);
      transition.toPos.copy(destPos);
      transition.fromTarget.copy(controls.target);
      transition.toTarget.copy(destTarget);
      transition.fromFov = camera.fov;
      transition.toFov = fov;
    }
    syncHUD();
  }

  function setMood(key) {
    state.moodKey = key;
    lighting.setMood(key);
    if (slowMode) {
      requestRender({ instantLight: true, refreshShadows: true });
    } else {
      state.shadowRefreshUntil = performance.now() * 0.001 + 1.4;
    }
    syncHUD();
  }

  function setRecording(val) {
    state.isRecording = Boolean(val);
    room.setRecording(state.isRecording);
    requestRender({ forceScreens: true });
    syncHUD();
  }

  function setHaze(val) {
    state.haze = Boolean(val);
    lighting.setHaze(state.haze);
    requestRender();
    syncHUD();
  }

  function setDrift(val) {
    state.drift = Boolean(val);
    requestRender();
    syncHUD();
  }

  function toggleUI(force) {
    state.uiHidden = typeof force === 'boolean' ? force : !state.uiHidden;
    document.body.classList.toggle('ui-hidden', state.uiHidden);
    updateWorldTags();
    requestRender();
    syncHUD();
  }

  function syncBoothPresence() {
    const inBoothNow = character.isInBooth();
    if (inBoothNow !== wasInBooth) {
      wasInBooth = inBoothNow;
      if (!inBoothNow) {
        vocalBooth.onExitBooth();
      }
    } else if (slowMode && !inBoothNow) {
      vocalBooth.onExitBooth();
    }
    syncBoothPanel();
  }

  function setCharacterMode(mode, { instant = false, moveCamera = true } = {}) {
    if (mode === 'ar' && !isArUnlocked()) return;
    if (mode === 'ar') {
      arRoom.setOpen(true);
      setArDoorOpen(true);
      musicEngine.setArMode(true);
      state.arConsoleOpen = true;
      state.arMinimized = false;
      syncConsolePanel();
    }
    character.setMode(mode, { instant: instant || slowMode });
    if (mode === 'perform') {
      setRecording(true);
      if (window.innerWidth <= 680 && musicEngine.getState().activated && !state.panelMinimized) {
        state.panelMinimized = true;
        syncConsolePanel();
      }
    }
    if (moveCamera) {
      if (mode === 'lounge') setCamera('lounge');
      else if (mode === 'perform') setCamera('booth');
      else if (mode === 'console') setCamera('console');
      else if (mode === 'hvLab' || mode === 'hvDesk' || mode === 'hvCouch') setCamera('hvlab');
      else if (mode === 'ar') setCamera('ar');
    }
    if (!slowMode) {
      state.shadowRefreshUntil = performance.now() * 0.001 + 2.5;
    } else {
      requestRender({ instantLight: true, refreshShadows: true, forceScreens: true });
    }
    syncCharHUD();
    syncBoothPresence();
    syncHvLabPanel();
  }

  function activateConsole({ instant = false, source } = {}) {
    if (!character.isSeatedAtConsole()) {
      character.setMode('console', { instant: instant || slowMode });
    }
    state.panelMinimized = false;
    musicEngine.activate({ source });
    setCamera('console');
    syncCharHUD();
    syncConsolePanel();
    syncBoothPresence();
    if (!slowMode) {
      state.shadowRefreshUntil = performance.now() * 0.001 + 2.0;
    } else {
      requestRender({ instantLight: true, refreshShadows: true, forceScreens: true });
      syncSlowMusicTicker();
    }
  }

  function deactivateConsole() {
    if (vocalBooth.getState().isPlayingVocal) {
      vocalBooth.stopPlayback({ restoreBeatScale: true, pauseBeat: true });
    }
    musicEngine.deactivate();
    syncSlowMusicTicker();
    syncCharHUD();
    syncConsolePanel();
    requestRender({ forceScreens: true });
  }

  // OrbitControls events
  controls.addEventListener('start', () => {
    transition.active = false;
    state.userInteracting = true;
    state.lastUserAction = performance.now() * 0.001;
    if (state.cameraKey === 'follow') {
      followOrbitFree = true;
      prevFollowCharPos.copy(character.getPosition());
    }
  });
  controls.addEventListener('change', () => {
    if (slowMode) {
      const t = performance.now();
      if (t - lastSlowOrbitRender > 90) {
        lastSlowOrbitRender = t;
        requestRender();
      }
    }
  });
  controls.addEventListener('end', () => {
    state.userInteracting = false;
    state.lastUserAction = performance.now() * 0.001;
    if (slowMode) requestRender();
  });

  // Floor Click-to-Walk Raycasting (only when not dragging OrbitControls)
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let pointerDownPos = null;

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (dist >= 6) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);

    // A&R door keypad / locked door -> open keypad modal (or AR console if already unlocked)
    {
      const clickTargets = arRoom.isOpen()
        ? [...arRoom.clickables]
        : [...arRoom.clickables, ...arRoom.doorMeshes];
      const keyHits = raycaster.intersectObjects(clickTargets, false);
      if (keyHits.length > 0) {
        const solid = raycaster.intersectObjects([...room.walkableMeshes], false)[0];
        if (!solid || solid.distance > keyHits[0].distance - 0.05) {
          openArDoorModal();
          return;
        }
      }
    }

    const targets = [
      ...room.walkableMeshes,
      ...lounge.walkableMeshes,
      hvLab.floor,
      ...(arRoom.isOpen() ? [arRoom.floor] : []),
    ];
    const hits = raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      if (pt.x > AR_ROOM.wallX - 0.2 && !arRoom.isOpen()) return; // AR is locked
      character.walkTo(pt.x, pt.z);
      if (slowMode) {
        // Snap walk step cleanly in slowMode so click-to-walk works immediately
        for (let i = 0; i < 60 && character.isMoving(); i++) {
          character.update(0.1, performance.now() * 0.001);
        }
        requestRender({ refreshShadows: true });
      } else {
        state.shadowRefreshUntil = performance.now() * 0.001 + 3.0;
      }
      syncCharHUD();
      syncBoothPresence();
    }
  });

  // Wire Standard HUD Controls
  const camButtons = document.querySelectorAll('[data-cam]');
  const moodButtons = document.querySelectorAll('[data-mood]');
  const qualityButtons = document.querySelectorAll('[data-quality]');
  const btnGfxQuick = document.getElementById('btn-gfx-quick');
  const btnRec = document.getElementById('btn-rec');
  const btnHaze = document.getElementById('btn-haze');
  const btnDrift = document.getElementById('btn-drift');
  const btnHide = document.getElementById('btn-hide');
  const btnShow = document.getElementById('btn-show');
  const btnMobileDrawer = document.getElementById('btn-drawer');
  const dockEl = document.getElementById('dock');

  // Wire Character Action Bar & Console Panel
  const avatarButtons = document.querySelectorAll('[data-avatar]');
  const charButtons = document.querySelectorAll('[data-char]');
  const btnCharAr = document.getElementById('btn-char-ar');
  const arQuickVoteEl = document.getElementById('ar-quick-vote');
  const btnArQuickUp = document.getElementById('btn-ar-quick-up');
  const btnArQuickDown = document.getElementById('btn-ar-quick-down');
  const btnArQuickPrev = document.getElementById('btn-ar-quick-prev');
  const btnArQuickPlay = document.getElementById('btn-ar-quick-play');
  const btnArQuickNext = document.getElementById('btn-ar-quick-next');
  const btnArQuickCinema = document.getElementById('btn-ar-quick-cinema');
  const btnArQuickDrive = document.getElementById('btn-ar-quick-drive');
  const btnArQuickSkate = document.getElementById('btn-ar-quick-skate');
  const btnArQuickLights = document.getElementById('btn-ar-quick-lights');
  const btnArQuickStepSpeed = document.getElementById('btn-ar-quick-step-speed');
  const btnArQuickFreeSkate = document.getElementById('btn-ar-quick-free-skate');
  const btnArQuickSkateDir = document.getElementById('btn-ar-quick-skate-dir');
  const btnArQuickSkateCtrl = document.getElementById('btn-ar-quick-skate-ctrl');
  const btnArQuickSkateFpv = document.getElementById('btn-ar-quick-skate-fpv');
  const btnActivateConsole = document.getElementById('btn-activate-console');
  const consolePanel = document.getElementById('console-panel');
  const btnPanelMin = document.getElementById('btn-panel-min');
  const btnPanelOff = document.getElementById('btn-panel-off');
  const tabYoumix = document.getElementById('tab-youmix');
  const tabTakes = document.getElementById('tab-takes');
  const panelYoumix = document.getElementById('panel-youmix');
  const panelTakes = document.getElementById('panel-takes');
  const tabPicks = document.getElementById('tab-picks');
  const panelPicks = document.getElementById('panel-picks');
  const picksListEl = document.getElementById('picks-list');
  const hvLabPanel = document.getElementById('hvlab-panel');
  const btnHvLabMin = document.getElementById('btn-hvlab-min');
  const hvBpmEl = document.getElementById('hv-bpm');
  const hvTitleEl = document.getElementById('hv-title');
  const hvArtistEl = document.getElementById('hv-artist');
  const hvProgressWrap = document.getElementById('hv-progress-wrap');
  const hvProgressFill = document.getElementById('hv-progress-fill');
  const hvTimeEl = document.getElementById('hv-time');
  const btnHvPrev = document.getElementById('btn-hv-prev');
  const btnHvPlay = document.getElementById('btn-hv-play');
  const btnHvNext = document.getElementById('btn-hv-next');
  const hvVolSlider = document.getElementById('hv-vol-slider');
  const arConsolePanel = document.getElementById('ar-console-panel');
  const btnArMin = document.getElementById('btn-ar-min');
  const arNowTitleEl = document.getElementById('ar-now-title');
  const miniTransportEl = document.getElementById('mini-transport');
  const btnMiniPrev = document.getElementById('btn-mini-prev');
  const btnMiniPlay = document.getElementById('btn-mini-play');
  const btnMiniNext = document.getElementById('btn-mini-next');
  const btnMiniCinema = document.getElementById('btn-mini-cinema');
  const btnMiniDrive = document.getElementById('btn-mini-drive');
  const btnMiniSkate = document.getElementById('btn-mini-skate');
  const btnMiniLights = document.getElementById('btn-mini-lights');
  const btnMiniStepSpeed = document.getElementById('btn-mini-step-speed');
  const btnMiniFreeSkate = document.getElementById('btn-mini-free-skate');
  const btnMiniSkateDir = document.getElementById('btn-mini-skate-dir');
  const btnMiniSkateCtrl = document.getElementById('btn-mini-skate-ctrl');
  const btnMiniSkateFpv = document.getElementById('btn-mini-skate-fpv');
  const btnAltLeft = document.getElementById('btn-alt-left');
  const btnAltRight = document.getElementById('btn-alt-right');
  const btnAltRev = document.getElementById('btn-alt-rev');

  const freeSkateCtrlState = {
    altAuto: false,
    leftHeld: false,
    rightHeld: false,
    gpPrevRev: false,
    gpPrevFree: false,
    gpPrevFpv: false,
    gpPrevNext: false,
    gpPrevPlay: false,
  };
  const miniTransportTitle = document.getElementById('mini-transport-title');
  const miniScrubEl = document.getElementById('mini-scrub');
  const miniScrubFill = document.getElementById('mini-scrub-fill');
  const btnRideExit = document.getElementById('btn-ride-exit');
  const compactCam = document.getElementById('compact-cam');
  const compactMood = document.getElementById('compact-mood');
  const compactPose = document.getElementById('compact-pose');
  const compactPoseAr = document.getElementById('compact-pose-ar');
  const compactAvatar = document.getElementById('compact-avatar');
  const compactDelAvatar = document.getElementById('compact-del-avatar');
  const compactConsole = document.getElementById('compact-console');
  const compactFx = document.getElementById('compact-fx');
  const compactFxDelAvatar = document.getElementById('compact-fx-del-avatar');
  let renderedPicksSig = '';
  function renderEditorPicks(ms) {
    const list = ms.editorPicks || [];
    const curId = ms.source === 'youmix' ? ms.currentBeat?.id : null;
    tabPicks.textContent = `🔥 Editor's Picks (${list.length})`;
    tabPicks.classList.toggle('active', state.consoleTab === 'picks');
    panelPicks.style.display = state.consoleTab === 'picks' ? 'flex' : 'none';
    const sig = list.map((p) => p.id).join(',') + '|' + curId;
    if (sig === renderedPicksSig) return;
    renderedPicksSig = sig;
    picksListEl.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'cp-row-meta';
      empty.style.padding = '8px 4px';
      empty.textContent = 'No Editor\'s Picks yet.';
      picksListEl.appendChild(empty);
      return;
    }
    list.forEach((p) => {
      const row = document.createElement('div');
      row.className = `cp-row${p.id === curId ? ' active' : ''}`;
      row.style.cursor = 'pointer';
      row.title = 'Play Editor\'s Pick';
      const t = document.createElement('span');
      t.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      t.textContent = p.title;
      const m = document.createElement('span');
      m.className = 'cp-row-meta';
      m.textContent = `${p.bpm || ''} BPM`;
      row.append(t, m);
      row.addEventListener('click', () => {
        stopVocalForMusicChange();
        musicEngine.playFavorite(p.id, 'picks');
      });
      picksListEl.appendChild(row);
    });
  }
  tabPicks.addEventListener('click', () => {
    state.consoleTab = 'picks';
    stopVocalForMusicChange();
    musicEngine.setSource('youmix');
    musicEngine.setQueueContext('picks');
    syncConsolePanel();
  });
  const tabFavorites = document.getElementById('tab-favorites');
  const panelFavorites = document.getElementById('panel-favorites');
  const favoritesListEl = document.getElementById('favorites-list');
  const btnFav = document.getElementById('btn-fav');
  const consoleTakesSettings = document.getElementById('console-takes-settings');
  const btnConsoleGoBooth = document.getElementById('btn-console-go-booth');
  const consoleTakesList = document.getElementById('console-takes-list');
  const catalogFilterEl = document.getElementById('catalog-filter');
  const catalogListEl = document.getElementById('catalog-list');
  const youmixBpmValEl = document.getElementById('youmix-bpm-val');
  const youmixBpmRangeEl = document.getElementById('youmix-bpm-range');
  const btnBpmDec = document.getElementById('btn-bpm-dec');
  const btnBpmInc = document.getElementById('btn-bpm-inc');
  const btnYoumixRandom = document.getElementById('btn-youmix-random');
  const youmixSessionCountEl = document.getElementById('youmix-session-count');
  const btnYoumixClear = document.getElementById('btn-youmix-clear');
  const youmixHistoryEl = document.getElementById('youmix-history');

  const npSourceEl = document.getElementById('np-source');
  const npBpmEl = document.getElementById('np-bpm');
  const npTitleEl = document.getElementById('np-title');
  const npArtistEl = document.getElementById('np-artist');
  const trackMarqueeInner = document.getElementById('track-marquee-inner');
  if (trackMarqueeInner) {
    trackMarqueeInner.addEventListener('animationend', () => {
      trackMarqueeInner.classList.remove('active');
    });
  }
  let lastMarqueeTrackKey = '';
  let wasMarqueePlaying = false;

  function triggerTrackMarquee({ title, artist, bpm }) {
    if (!trackMarqueeInner || !title) return;
    trackMarqueeInner.classList.remove('active');
    trackMarqueeInner.textContent = '';

    const titleEl = document.createElement('span');
    titleEl.className = 'tm-title';
    titleEl.textContent = title;
    trackMarqueeInner.appendChild(titleEl);

    if (artist) {
      const sep1 = document.createElement('span');
      sep1.className = 'tm-sep';
      sep1.textContent = '•';
      const artistEl = document.createElement('span');
      artistEl.className = 'tm-artist';
      artistEl.textContent = artist;
      trackMarqueeInner.append(sep1, artistEl);
    }

    if (bpm) {
      const sep2 = document.createElement('span');
      sep2.className = 'tm-sep';
      sep2.textContent = '•';
      const bpmEl = document.createElement('span');
      bpmEl.className = 'tm-bpm';
      bpmEl.textContent = typeof bpm === 'number' ? `${Math.round(bpm)} BPM` : String(bpm);
      trackMarqueeInner.append(sep2, bpmEl);
    }

    // Force reflow so switching tracks mid-pass cleanly restarts the single pass.
    void trackMarqueeInner.offsetWidth;
    trackMarqueeInner.classList.add('active');
  }

  function syncTrackMarquee(ms, bs) {
    if (!trackMarqueeInner) return;
    let playing = false;
    let trackKey = '';
    let payload = null;

    if (bs && bs.isPlayingVocal) {
      const targetTake = bs.takes.find((t) => t.id === bs.playingTakeId) || bs.activeTake || bs.takes[0] || null;
      if (targetTake) {
        const hasBeat = targetTake.trackMeta && targetTake.trackMeta.source !== 'none';
        playing = true;
        trackKey = `booth:${targetTake.id}`;
        payload = {
          title: targetTake.name,
          artist: hasBeat ? targetTake.trackMeta.title : 'Studio Vocal',
          bpm: hasBeat ? Math.round(targetTake.trackMeta.bpm || 120) : 'ACAPELLA',
        };
      }
    } else if (ms && ms.isPlaying) {
      if (ms.source === 'catalog' && ms.catalogTrack) {
        const tr = ms.catalogTrack;
        playing = true;
        trackKey = `catalog:${tr.id || tr.title}`;
        payload = {
          title: tr.title,
          artist: tr.artist || 'HV Music',
          bpm: tr.bpm || 100,
        };
      } else if (ms.currentBeat) {
        const b = ms.currentBeat;
        playing = true;
        trackKey = `beat:${b.id || b.title}`;
        payload = {
          title: b.title,
          artist: b.author || 'You-Mix Beats',
          bpm: b.bpm || ms.targetBpm,
        };
      }
    }

    if (playing && payload && (!wasMarqueePlaying || trackKey !== lastMarqueeTrackKey)) {
      triggerTrackMarquee(payload);
      lastMarqueeTrackKey = trackKey;
    } else if (!playing) {
      lastMarqueeTrackKey = '';
    }
    wasMarqueePlaying = playing;
  }
  const npStatusEl = document.getElementById('np-status');
  const npProgressWrap = document.getElementById('np-progress-wrap');
  const npProgressFill = document.getElementById('np-progress-fill');
  const npTimeEl = document.getElementById('np-time');
  const npBarEls = document.querySelectorAll('#np-bars span');
  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const volSlider = document.getElementById('vol-slider');

  // Booth Panel DOM References
  const boothPanel = document.getElementById('booth-panel');
  const boothLed = document.getElementById('booth-led');
  const boothStatusPill = document.getElementById('booth-status-pill');
  const btnBoothSettings = document.getElementById('btn-booth-settings');
  const btnBoothMin = document.getElementById('btn-booth-min');
  const boothTrackTitle = document.getElementById('booth-track-title');
  const boothTrackSub = document.getElementById('booth-track-sub');
  const btnBoothStartBeat = document.getElementById('btn-booth-start-beat');
  const boothMobileTip = document.getElementById('booth-mobile-tip');
  const boothSettingsDrawer = document.getElementById('booth-settings-drawer');
  const btnBoothSummary = document.getElementById('btn-booth-summary');
  const btnMicHeadphones = document.getElementById('btn-mic-headphones');
  const btnMicSpeaker = document.getElementById('btn-mic-speaker');
  const btnMicMonitor = document.getElementById('btn-mic-monitor');
  const boothMeterFill = document.getElementById('booth-meter-fill');
  const boothClipLed = document.getElementById('booth-clip-led');
  const boothWaveCanvas = document.getElementById('booth-wave-canvas');
  const boothWaveCtx = boothWaveCanvas ? boothWaveCanvas.getContext('2d') : null;
  const btnCountIn1 = document.getElementById('btn-countin-1');
  const btnCountIn0 = document.getElementById('btn-countin-0');
  const btnStartBegin = document.getElementById('btn-start-begin');
  const btnStartPunch = document.getElementById('btn-start-punch');
  const btnBoothArm = document.getElementById('btn-booth-arm');
  const btnBoothRec = document.getElementById('btn-booth-rec');
  const boothRecTime = document.getElementById('booth-rec-time');
  const boothStatusNote = document.getElementById('booth-status-note');
  const boothError = document.getElementById('booth-error');
  const boothQuickMix = document.getElementById('booth-quick-mix');
  const btnBoothMixToggle = document.getElementById('btn-booth-mix-toggle');
  const boothSyncBox = document.getElementById('booth-sync-box');
  const btnBoothFx = document.getElementById('btn-booth-fx');
  const boothSyncInfo = document.getElementById('booth-sync-info');
  const btnBoothSnap = document.getElementById('btn-booth-snap');
  const boothNudgeButtons = document.querySelectorAll('[data-nudge]');
  const btnNudgeReset = document.getElementById('btn-nudge-reset');
  const boothNudgeSlider = document.getElementById('booth-nudge-slider');
  const boothNudgeVal = document.getElementById('booth-nudge-val');
  const boothVocalVol = document.getElementById('booth-vocal-vol');
  const boothBeatVol = document.getElementById('booth-beat-vol');
  const boothTakesCount = document.getElementById('booth-takes-count');
  const boothTakesEl = document.getElementById('booth-takes');

  const marqueeTargets = [miniTransportTitle, npTitleEl, hvTitleEl, arNowTitleEl].filter(Boolean);
  function applyMarqueeState(el) {
    if (!el) return;
    const text = el.dataset.marqueeText ?? el.textContent ?? '';
    const clientW = el.clientWidth;
    if (clientW <= 0) return;
    el.dataset.marqueeWidth = String(clientW);
    el.classList.remove('is-marquee');
    el.textContent = text;
    if (el.scrollWidth <= clientW + 2) return;

    const track = document.createElement('span');
    track.className = 'ui-marquee-track';
    const copy1 = document.createElement('span');
    copy1.className = 'ui-marquee-copy';
    copy1.textContent = text;
    const copy2 = document.createElement('span');
    copy2.className = 'ui-marquee-copy';
    copy2.setAttribute('aria-hidden', 'true');
    copy2.textContent = text;
    track.append(copy1, copy2);
    el.textContent = '';
    el.appendChild(track);
    const copyW = copy1.getBoundingClientRect().width || el.scrollWidth;
    const dur = Math.max(7, Math.min(26, copyW / 32));
    track.style.setProperty('--marquee-dur', `${dur.toFixed(1)}s`);
    el.classList.add('is-marquee');
  }

  function setMarqueeText(el, text) {
    if (!el) return;
    const next = String(text ?? '');
    if (el.dataset.marqueeText === next && el.dataset.marqueeWidth === String(el.clientWidth)) {
      return;
    }
    el.dataset.marqueeText = next;
    el.title = next;
    applyMarqueeState(el);
  }

  if (typeof ResizeObserver !== 'undefined' && marqueeTargets.length) {
    const marqueeRO = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.target.dataset.marqueeWidth !== String(entry.target.clientWidth)) {
          applyMarqueeState(entry.target);
        }
      }
    });
    marqueeTargets.forEach((el) => marqueeRO.observe(el));
  }

  function syncHUD() {
    document.body.classList.toggle('ui-hidden', state.uiHidden);
    camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === state.cameraKey));
    moodButtons.forEach((b) => b.classList.toggle('active', b.dataset.mood === state.moodKey));
    btnRec.classList.toggle('live', state.isRecording);
    btnRec.querySelector('.onair-text').textContent = state.isRecording ? 'RECORDING' : 'STANDBY';
    btnHaze.classList.toggle('active', state.haze);
    btnDrift.classList.toggle('active', state.drift);
    qualityButtons.forEach((b) => {
      const active = qualityManual
        ? b.dataset.quality === currentQuality
        : b.dataset.quality === 'auto';
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (btnGfxQuick) {
      const qShort = QUALITY_SHORT[currentQuality] || 'Bal';
      btnGfxQuick.textContent = qualityManual ? `GFX: ${qShort}` : `GFX: Auto · ${qShort}`;
      btnGfxQuick.title = qualityManual
        ? `Manual ${QUALITY_LABEL[currentQuality] || qShort} — click to cycle (Auto / Perf / Bal / High)`
        : `Auto · ${QUALITY_LABEL[currentQuality] || qShort} (${perfProbe.reason}) — click to cycle`;
      btnGfxQuick.classList.toggle('is-perf', currentQuality === 'performance');
    }
    if (compactCam && compactCam.value !== state.cameraKey) compactCam.value = state.cameraKey;
    if (compactMood && compactMood.value !== state.moodKey) compactMood.value = state.moodKey;
    const isCinema = state.cameraKey === 'cinematic';
    for (const btn of [btnArQuickCinema, btnMiniCinema]) {
      if (!btn) continue;
      btn.classList.toggle('on', isCinema);
      btn.setAttribute('aria-pressed', isCinema ? 'true' : 'false');
      btn.title = isCinema ? 'Exit Cinematic View' : 'Cinematic View';
    }
  }

  function syncMiniTransport(ms = musicEngine.getState()) {
    if (!miniTransportEl) return;
    const unlocked = isArUnlocked();
    miniTransportEl.classList.toggle('open', !unlocked);
    if (btnMiniPrev) btnMiniPrev.disabled = !ms.canGoPrev;
    if (btnMiniPlay) {
      btnMiniPlay.innerHTML = ms.isPlaying ? '&#9208;' : '&#9654;';
      btnMiniPlay.classList.toggle('on', Boolean(ms.isPlaying));
      btnMiniPlay.setAttribute('aria-label', ms.isPlaying ? 'Pause' : 'Play');
      btnMiniPlay.title = ms.isPlaying ? 'Pause' : 'Play';
    }
    if (miniTransportTitle) {
      const title =
        ms.source === 'catalog'
          ? ms.catalogTrack?.title || 'HV Lab'
          : ms.currentBeat?.title || '∞ Beats';
      setMarqueeText(miniTransportTitle, title);
    }
  }

  function syncHvLabPanel(ms = musicEngine.getState()) {
    if (!hvLabPanel) return;
    const inLab = character.isInHvLab();
    hvLabPanel.classList.toggle('open', inLab);
    hvLabPanel.classList.toggle('minimized', state.hvLabMinimized);
    if (btnHvLabMin) btnHvLabMin.textContent = state.hvLabMinimized ? 'Expand' : 'Minimize';
    if (!inLab) {
      syncMinimizedConsoles();
      return;
    }

    const isCat = ms.source === 'catalog';
    const tr = ms.catalogTrack || HV_CATALOG[0];
    if (hvBpmEl) hvBpmEl.textContent = `${tr?.bpm || 100} BPM`;
    if (hvTitleEl) setMarqueeText(hvTitleEl, tr?.title || 'Select an HV Track');
    if (hvArtistEl) hvArtistEl.textContent = tr ? `${tr.artist || 'HV Music'} · HV Lab` : 'HV Music · HV Lab';
    if (btnHvPlay) btnHvPlay.textContent = isCat && ms.isPlaying ? 'Pause' : 'Play';
    if (btnHvPrev) btnHvPrev.disabled = isCat ? !ms.canGoPrev : false;
    if (hvVolSlider) hvVolSlider.value = String(Math.round(ms.volume * 100));
    renderCatalogList(ms);
    syncMinimizedConsoles();
  }

  const minimizedConsolesBar = document.getElementById('minimized-consoles-bar');
  let lastMinTraySig = '';
  function syncMinimizedConsoles() {
    if (!minimizedConsolesBar) return;
    const defs = [
      {
        key: 'console',
        label: 'Console',
        el: consolePanel,
        open: consolePanel?.classList.contains('open'),
        minimized: Boolean(state.panelMinimized),
        restore: () => {
          state.panelMinimized = false;
          syncConsolePanel();
        },
      },
      {
        key: 'booth',
        label: 'Booth',
        el: boothPanel,
        open: boothPanel?.classList.contains('open'),
        minimized: Boolean(state.boothMinimized),
        restore: () => {
          state.boothMinimized = false;
          syncBoothPanel();
        },
      },
      {
        key: 'ar',
        label: 'A&R',
        el: arConsolePanel,
        open: arConsolePanel?.classList.contains('open'),
        minimized: Boolean(state.arMinimized),
        restore: () => {
          state.arMinimized = false;
          syncConsolePanel();
        },
      },
      {
        key: 'hvlab',
        label: 'HV Lab',
        el: hvLabPanel,
        open: hvLabPanel?.classList.contains('open'),
        minimized: Boolean(state.hvLabMinimized),
        restore: () => {
          state.hvLabMinimized = false;
          syncHvLabPanel();
        },
      },
    ];

    const minItems = defs.filter((d) => d.open && d.minimized);
    const sig = minItems.map((d) => d.key).join(',');
    if (sig !== lastMinTraySig) {
      lastMinTraySig = sig;
      minimizedConsolesBar.innerHTML = '';
      for (const item of minItems) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'min-console-pill';
        pill.dataset.panel = item.key;
        pill.title = `Restore ${item.label}`;
        pill.setAttribute('aria-label', `Restore ${item.label}`);

        const dot = document.createElement('span');
        dot.className = 'mcp-dot';
        const txt = document.createElement('span');
        txt.textContent = item.label;
        const caret = document.createElement('span');
        caret.className = 'mcp-caret';
        caret.textContent = '▾';

        pill.append(dot, txt, caret);
        pill.addEventListener('click', item.restore);
        minimizedConsolesBar.appendChild(pill);
      }
      minimizedConsolesBar.classList.toggle('has-items', minItems.length > 0);
    }

    const trayH = minItems.length > 0 ? minimizedConsolesBar.offsetHeight || 36 : 0;
    const isMobile = window.innerWidth <= 680;
    const expanded = defs.filter((d) => d.el && d.open && !d.minimized);

    // Clear inline layout overrides on closed/minimized panels
    for (const d of defs) {
      if (d.el && (!d.open || d.minimized)) {
        d.el.style.top = '';
        d.el.style.maxHeight = '';
      }
    }

    if (isMobile) {
      const startTop = 60 + (trayH > 0 ? trayH + 6 : 0);
      const availH = Math.max(160, window.innerHeight - startTop - 72);
      const n = expanded.length;
      if (n === 1) {
        expanded[0].el.style.top = `${startTop}px`;
        expanded[0].el.style.maxHeight = `${availH}px`;
      } else if (n > 1) {
        const gap = 8;
        const eachH = Math.max(120, Math.floor((availH - gap * (n - 1)) / n));
        expanded.forEach((d, idx) => {
          d.el.style.top = `${startTop + idx * (eachH + gap)}px`;
          d.el.style.maxHeight = `${eachH}px`;
        });
      }
    } else {
      // Desktop: consolePanel is on the right; left-side panels shift cleanly below pill tray if needed
      if (consolePanel) {
        consolePanel.style.top = '';
        consolePanel.style.maxHeight = '';
      }
      const leftExpanded = expanded.filter((d) => d.key !== 'console');
      const leftTop = trayH > 0 ? 74 + trayH + 8 : 74;
      const leftAvail = Math.max(200, window.innerHeight - leftTop - 134);
      leftExpanded.forEach((d, idx) => {
        if (leftExpanded.length === 1) {
          d.el.style.top = trayH > 0 ? `${leftTop}px` : '';
          d.el.style.maxHeight = trayH > 0 ? `${leftAvail}px` : '';
        } else {
          const gap = 8;
          const eachH = Math.max(160, Math.floor((leftAvail - gap * (leftExpanded.length - 1)) / leftExpanded.length));
          d.el.style.top = `${leftTop + idx * (eachH + gap)}px`;
          d.el.style.maxHeight = `${eachH}px`;
        }
      });
    }
  }
  window.addEventListener('resize', syncMinimizedConsoles);

  function syncArQuickVote(ms = musicEngine.getState()) {
    const unlocked = isArUnlocked();
    if (arQuickVoteEl) arQuickVoteEl.classList.toggle('open', unlocked);
    const canRate = unlocked && ms.source === 'youmix' && Boolean(ms.currentBeat);
    if (btnArQuickUp) {
      btnArQuickUp.disabled = !canRate;
      btnArQuickUp.classList.toggle('on', Boolean(ms.currentIsPick));
    }
    if (btnArQuickDown) {
      btnArQuickDown.disabled = !canRate;
      btnArQuickDown.classList.toggle('on', Boolean(ms.currentIsBlocked));
    }
    if (btnArQuickPrev) {
      btnArQuickPrev.disabled = !unlocked || !ms.canGoPrev;
    }
    if (btnArQuickPlay) {
      btnArQuickPlay.disabled = !unlocked;
      btnArQuickPlay.innerHTML = ms.isPlaying ? '&#9208;' : '&#9654;';
      btnArQuickPlay.classList.toggle('on', Boolean(ms.isPlaying));
      btnArQuickPlay.setAttribute('aria-label', ms.isPlaying ? 'Pause' : 'Play');
      btnArQuickPlay.title = ms.isPlaying ? 'Pause' : 'Play';
    }
    if (btnArQuickNext) {
      btnArQuickNext.disabled = !unlocked;
    }
    syncMiniTransport(ms);
  }

  const customAvatarButtonsEl = document.getElementById('custom-avatar-buttons');
  const customColorBarEl = document.getElementById('custom-color-bar');
  const btnAddAvatar = document.getElementById('btn-add-avatar');

  function renderCustomAvatarUI() {
    const activeChar = character.getCharacterId();
    const profiles = character.getAvatarProfiles();
    if (customAvatarButtonsEl) {
      customAvatarButtonsEl.innerHTML = '';
      for (const prof of profiles) {
        if (!prof.isCustom) continue;
        const wrap = document.createElement('span');
        wrap.className = 'custom-avatar-wrap';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn' + (prof.id === activeChar ? ' active' : '');
        btn.dataset.avatar = prof.id;
        btn.setAttribute('aria-pressed', prof.id === activeChar ? 'true' : 'false');
        btn.textContent = prof.shortLabel || prof.label;
        btn.title = `${prof.label} (${prof.gender})`;
        btn.addEventListener('click', () => setActiveCharacter(prof.id));

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'custom-avatar-del';
        del.title = `Remove ${prof.label}`;
        del.setAttribute('aria-label', `Remove ${prof.label}`);
        del.textContent = '×';
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteCustomAvatar(prof.id);
          character.removeCustomAvatar(prof.id);
          setActiveCharacter(character.getCharacterId());
        });

        wrap.append(btn, del);
        customAvatarButtonsEl.appendChild(wrap);
      }
    }

    if (customColorBarEl) {
      const cfg = character.getCustomAvatarConfig(activeChar);
      customColorBarEl.classList.toggle('visible', Boolean(cfg));
      customColorBarEl.innerHTML = '';
      if (cfg) {
        for (const preset of OUTFIT_COLOR_PRESETS) {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'av-swatch' + (cfg.colorPreset === preset.id ? ' active' : '');
          sw.title = `Outfit: ${preset.name}`;
          sw.setAttribute('aria-label', `Outfit: ${preset.name}`);
          sw.style.setProperty('--sw-primary', preset.primary);
          sw.style.setProperty('--sw-accent', preset.accent);
          sw.addEventListener('click', () => {
            character.updateAvatarColor(activeChar, preset.id);
            updateCustomAvatar(activeChar, { colorPreset: preset.id });
            renderCustomAvatarUI();
            if (slowMode) requestRender({ forceScreens: true });
          });
          customColorBarEl.appendChild(sw);
        }
        const delActive = document.createElement('button');
        delActive.type = 'button';
        delActive.className = 'custom-avatar-remove-btn';
        delActive.textContent = 'Delete';
        delActive.title = `Delete ${cfg.label}`;
        delActive.setAttribute('aria-label', `Delete ${cfg.label}`);
        delActive.addEventListener('click', () => {
          deleteCustomAvatar(activeChar);
          character.removeCustomAvatar(activeChar);
          setActiveCharacter(character.getCharacterId());
        });
        customColorBarEl.appendChild(delActive);
      }
    }
  }

  function syncCharHUD() {
    const activeChar = character.getCharacterId();
    avatarButtons.forEach((b) => {
      const active = b.dataset.avatar === activeChar;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderCustomAvatarUI();
    const unlocked = isArUnlocked();
    if (btnCharAr) btnCharAr.style.display = unlocked ? '' : 'none';
    if (compactPoseAr) compactPoseAr.style.display = unlocked ? '' : 'none';
    const mode = character.getMode();
    charButtons.forEach((b) => b.classList.toggle('active', b.dataset.char === mode));
    if (compactPose && compactPose.value !== mode) compactPose.value = mode;
    if (compactAvatar) {
      const profiles = character.getAvatarProfiles();
      const curProf = profiles.find((p) => p.id === activeChar);
      compactAvatar.textContent = curProf ? curProf.shortLabel : (activeChar === 'ac' ? 'AC' : 'HV');
      compactAvatar.classList.toggle('active', activeChar !== 'troy');
      const isCustomActive = Boolean(curProf?.isCustom);
      if (compactDelAvatar) compactDelAvatar.style.display = isCustomActive ? '' : 'none';
      if (compactFxDelAvatar) compactFxDelAvatar.style.display = isCustomActive ? '' : 'none';
    }
    const ms = musicEngine.getState();
    btnActivateConsole.classList.toggle('active', ms.activated);
    btnActivateConsole.textContent = ms.activated ? 'Console Active' : 'Activate Console';
    if (compactConsole) {
      compactConsole.classList.toggle('active', ms.activated);
      compactConsole.textContent = ms.activated ? 'Mix On' : 'Mix';
    }
    syncArQuickVote(ms);
  }

  function setActiveCharacter(id) {
    character.setCharacter(id);
    renderer.shadowMap.needsUpdate = true;
    if (!slowMode) {
      state.shadowRefreshUntil = performance.now() * 0.001 + 1.0;
    } else {
      requestRender({ instantLight: true, refreshShadows: true, forceScreens: true });
    }
    syncCharHUD();
  }

  function stopVocalForMusicChange() {
    if (vocalBooth.getState().isPlayingVocal) {
      vocalBooth.stopPlayback({ restoreBeatScale: true, pauseBeat: false });
    }
  }

  let renderedFilter = null;

  function renderCatalogList(ms) {
    const q = state.catalogFilter.trim().toLowerCase();
    if (renderedFilter !== q || catalogListEl.childElementCount === 0) {
      renderedFilter = q;
      const filtered = HV_CATALOG.filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          String(t.bpm).includes(q)
      );
      catalogListEl.innerHTML = '';
      if (filtered.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cp-row-meta';
        empty.style.padding = '12px';
        empty.textContent = 'No matching tracks in HV Catalog.';
        catalogListEl.appendChild(empty);
      } else {
        filtered.forEach((tr) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.dataset.trackId = tr.id;
          btn.className = 'cp-row';
          const nameSpan = document.createElement('span');
          nameSpan.style.overflow = 'hidden';
          nameSpan.style.textOverflow = 'ellipsis';
          nameSpan.style.whiteSpace = 'nowrap';
          nameSpan.textContent = tr.title;

          const metaSpan = document.createElement('span');
          metaSpan.className = 'cp-row-meta';
          metaSpan.textContent = `${tr.bpm} BPM · ${formatClock(tr.duration)}`;

          btn.append(nameSpan, metaSpan);
          btn.addEventListener('click', () => {
            stopVocalForMusicChange();
            musicEngine.selectCatalogTrack(tr.id, true);
          });
          catalogListEl.appendChild(btn);
        });
      }
    }
    const activeId = ms.source === 'catalog' ? ms.catalogTrack?.id : '';
    catalogListEl.querySelectorAll('button.cp-row').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.trackId === activeId);
    });
  }

  let renderedHistorySig = '';

  function renderYouMixControls(ms) {
    youmixBpmValEl.textContent = `${ms.targetBpm} BPM`;
    youmixBpmRangeEl.textContent = `${ms.targetBpm - 5}–${ms.targetBpm + 5} BPM`;
    btnBpmDec.disabled = ms.targetBpm <= 70;
    btnBpmInc.disabled = ms.targetBpm >= 160;

    // You-Mix Queue History
    const total = ms.sessionHistory.length;
    const curNum = total > 0 && ms.historyIndex >= 0 ? ms.historyIndex + 1 : 0;
    youmixSessionCountEl.textContent = `${curNum} / ${total}`;
    if (btnYoumixClear) {
      btnYoumixClear.disabled = total === 0 && !ms.currentBeat;
    }

    const sig = ms.sessionHistory.map((e) => e.id).join(',') + '|' + ms.historyIndex;
    if (sig !== renderedHistorySig) {
      renderedHistorySig = sig;
      youmixHistoryEl.innerHTML = '';
      if (total === 0) {
        const empty = document.createElement('div');
        empty.className = 'cp-row-meta';
        empty.style.padding = '8px 4px';
        empty.textContent = 'Queue is empty. Load a beat to start.';
        youmixHistoryEl.appendChild(empty);
      } else {
        ms.sessionHistory.forEach((entry, idx) => {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = `cp-row${idx === ms.historyIndex ? ' active' : ''}`;

          const titleSpan = document.createElement('span');
          titleSpan.style.overflow = 'hidden';
          titleSpan.style.textOverflow = 'ellipsis';
          titleSpan.style.whiteSpace = 'nowrap';
          titleSpan.textContent = `${idx + 1}. ${entry.title}`;

          const metaSpan = document.createElement('span');
          metaSpan.className = 'cp-row-meta';
          metaSpan.textContent = `${entry.bpm} BPM`;

          row.append(titleSpan, metaSpan);
          row.addEventListener('click', () => {
            stopVocalForMusicChange();
            musicEngine.jumpToSessionIndex(idx);
          });
          youmixHistoryEl.appendChild(row);
        });
      }
    }
  }

  let renderedConsoleTakesSig = '';

  function renderConsoleTakesList(bs) {
    if (!consoleTakesList) return;
    const sig =
      bs.takes
        .map((t) => `${t.id}:${Math.round((t.userNudgeSec || 0) * 1000)}:${t.snappedToBeat ? 1 : 0}`)
        .join(',') +
      `|${bs.activeTakeId}|${bs.playingTakeId}|${bs.isPlayingVocal ? 1 : 0}|${bs.isPlayingSolo ? 1 : 0}`;
    if (sig === renderedConsoleTakesSig) return;
    renderedConsoleTakesSig = sig;

    consoleTakesList.innerHTML = '';
    if (bs.takes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cp-row-meta';
      empty.style.padding = '12px 6px';
      empty.style.whiteSpace = 'normal';
      empty.style.lineHeight = '1.45';
      empty.textContent = 'No booth recordings yet. Step into Perform mode to record a vocal take.';
      consoleTakesList.appendChild(empty);
      return;
    }

    bs.takes.forEach((t) => {
      const isActive = t.id === bs.activeTakeId;
      const isThisPlaying = bs.isPlayingVocal && bs.playingTakeId === t.id;
      const playingBeat = isThisPlaying && !bs.isPlayingSolo;
      const playingSolo = isThisPlaying && bs.isPlayingSolo;
      const hasBeat = t.trackMeta && t.trackMeta.source !== 'none';

      const row = document.createElement('div');
      row.className = `bp-take-row${isActive ? ' active' : ''}`;

      const top = document.createElement('div');
      top.className = 'bp-take-top';
      top.title = 'Select recording';
      top.addEventListener('click', () => vocalBooth.setActiveTake(t.id));

      const nameSpan = document.createElement('span');
      nameSpan.style.overflow = 'hidden';
      nameSpan.style.textOverflow = 'ellipsis';
      nameSpan.style.whiteSpace = 'nowrap';
      nameSpan.textContent = t.name;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'cp-row-meta';
      const nMs = Math.round((t.userNudgeSec || 0) * 1000);
      const syncTag = t.snappedToBeat ? ' · Snap' : '';
      const nudgeTag = nMs ? ` · ${nMs > 0 ? '+' : ''}${nMs}ms` : '';
      metaSpan.textContent = `${t.duration.toFixed(1)}s${syncTag}${nudgeTag}`;

      top.append(nameSpan, metaSpan);

      const sub = document.createElement('div');
      sub.className = 'bp-track-sub';
      sub.style.marginTop = '0';
      sub.textContent = hasBeat
        ? `Beat: ${t.trackMeta.title} (${Math.round(t.trackMeta.bpm || 120)} BPM)`
        : 'Acapella Vocal Recording';

      const actions = document.createElement('div');
      actions.className = 'bp-take-actions';

      const btnPlayTake = document.createElement('button');
      btnPlayTake.type = 'button';
      btnPlayTake.className = `cp-tbtn${playingBeat || (!hasBeat && playingSolo) ? ' play' : ''}`;
      btnPlayTake.textContent = hasBeat ? (playingBeat ? 'Stop' : '▶ Play w/ Beat') : playingSolo ? 'Stop' : '▶ Play';
      btnPlayTake.addEventListener('click', () => {
        if (playingBeat || (!hasBeat && playingSolo)) {
          vocalBooth.stopPlayback({ restoreBeatScale: true });
        } else {
          vocalBooth.playTake(t.id, { solo: !hasBeat });
        }
      });
      actions.appendChild(btnPlayTake);

      if (hasBeat) {
        const btnSolo = document.createElement('button');
        btnSolo.type = 'button';
        btnSolo.className = `cp-mini-btn${playingSolo ? ' active' : ''}`;
        btnSolo.textContent = playingSolo ? 'Stop Solo' : 'Solo';
        btnSolo.addEventListener('click', () => {
          if (playingSolo) vocalBooth.stopPlayback({ restoreBeatScale: true });
          else vocalBooth.playTake(t.id, { solo: true });
        });
        actions.appendChild(btnSolo);
      }

      const btnWav = document.createElement('button');
      btnWav.type = 'button';
      btnWav.className = 'cp-mini-btn';
      btnWav.textContent = 'WAV';
      btnWav.addEventListener('click', () => vocalBooth.downloadTakeWav(t.id));

      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'cp-mini-btn';
      btnDel.textContent = '×';
      btnDel.title = 'Delete take';
      btnDel.addEventListener('click', () => vocalBooth.deleteTake(t.id));

      actions.append(btnWav, btnDel);
      row.append(top, sub, actions);
      consoleTakesList.appendChild(row);
    });
  }

  let renderedFavoritesSig = '';

  function renderFavorites(ms) {
    const favs = ms.favorites || [];
    const favIds = new Set(favs.map((f) => f.id));
    const curId = ms.source === 'youmix' ? ms.currentBeat?.id : null;

    if (tabFavorites) {
      tabFavorites.textContent = `\u2605 Favorites (${favs.length})`;
      tabFavorites.classList.toggle('active', state.consoleTab === 'favorites');
    }
    if (panelFavorites) {
      panelFavorites.style.display = state.consoleTab === 'favorites' ? 'flex' : 'none';
    }
    if (btnFav) {
      const canFav = ms.source === 'youmix' && Boolean(ms.currentBeat);
      const isFav = canFav && favIds.has(ms.currentBeat.id);
      btnFav.style.display = ms.source === 'youmix' ? '' : 'none';
      btnFav.disabled = !canFav;
      btnFav.textContent = isFav ? '\u2605' : '\u2606';
      btnFav.classList.toggle('play', isFav);
      btnFav.setAttribute('aria-pressed', isFav ? 'true' : 'false');
      btnFav.title = isFav ? 'Remove from favorites' : 'Favorite this instrumental';
    }

    const sig = favs.map((f) => f.id).join(',') + '|' + curId;
    if (!favoritesListEl || sig === renderedFavoritesSig) return;
    renderedFavoritesSig = sig;
    favoritesListEl.innerHTML = '';
    if (favs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cp-row-meta';
      empty.style.padding = '8px 4px';
      empty.textContent = 'No favorites yet. Tap the star on a You-Mix beat to save it.';
      favoritesListEl.appendChild(empty);
      return;
    }
    favs.forEach((fav) => {
      const row = document.createElement('div');
      row.className = `cp-row${fav.id === curId ? ' active' : ''}`;
      row.style.cursor = 'pointer';
      row.title = 'Play favorite';

      const titleSpan = document.createElement('span');
      titleSpan.style.overflow = 'hidden';
      titleSpan.style.textOverflow = 'ellipsis';
      titleSpan.style.whiteSpace = 'nowrap';
      titleSpan.textContent = fav.title;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'cp-row-meta';
      metaSpan.textContent = `${fav.bpm || fav.targetBpm || ''} BPM`;

      const btnRemove = document.createElement('button');
      btnRemove.type = 'button';
      btnRemove.className = 'cp-mini-btn off';
      btnRemove.textContent = '\u2605';
      btnRemove.title = 'Remove from favorites';
      btnRemove.addEventListener('click', (e) => {
        e.stopPropagation();
        musicEngine.toggleFavorite(fav);
      });

      row.append(titleSpan, metaSpan, btnRemove);
      row.addEventListener('click', () => {
        stopVocalForMusicChange();
        musicEngine.playFavorite(fav.id, 'favorites');
      });
      favoritesListEl.appendChild(row);
    });
  }

  function syncConsolePanel() {
    const ms = musicEngine.getState();
    const bs = vocalBooth.getState();
    renderFavorites(ms);
    renderEditorPicks(ms);
    syncArQuickVote(ms);
    syncHvLabPanel(ms);
    consolePanel.classList.toggle('open', ms.activated);
    consolePanel.classList.toggle('minimized', state.panelMinimized);
    btnPanelMin.textContent = state.panelMinimized ? 'Expand' : 'Minimize';

    const arUnlocked = isArUnlocked();
    if (arUnlocked && (character.isSeatedAtAr() || state.cameraKey === 'ar' || ms.arMode)) {
      state.arConsoleOpen = true;
    }
    if (arConsolePanel) {
      arConsolePanel.classList.toggle('open', arUnlocked && Boolean(state.arConsoleOpen));
      arConsolePanel.classList.toggle('minimized', Boolean(state.arMinimized));
      if (btnArMin) btnArMin.textContent = state.arMinimized ? 'Expand' : 'Minimize';
      if (arUnlocked && state.arConsoleOpen) renderAr(ms);
    }
    syncMinimizedConsoles();

    if (tabTakes) {
      tabTakes.textContent = `My Takes (${bs.takes.length})`;
      tabTakes.classList.toggle('active', state.consoleTab === 'takes');
    }
    tabYoumix.classList.toggle('active', state.consoleTab === 'youmix');
    panelYoumix.style.display = state.consoleTab === 'youmix' ? 'flex' : 'none';
    if (panelTakes) {
      panelTakes.style.display = state.consoleTab === 'takes' ? 'flex' : 'none';
    }
    if (consoleTakesSettings) {
      consoleTakesSettings.textContent = `Studio Polish ${bs.polishEnabled ? 'ON' : 'OFF'} · Vocal ${Math.round((bs.vocalLevel ?? 0.92) * 100)}% · Beat ${Math.round((bs.beatLevel ?? 0.78) * 100)}%`;
    }

    if (bs.isPlayingVocal || state.consoleTab === 'takes') {
      const targetTake = bs.takes.find((t) => t.id === bs.playingTakeId) || bs.activeTake || bs.takes[0] || null;
      npSourceEl.textContent = bs.isPlayingVocal && bs.isPlayingSolo ? 'BOOTH SOLO' : 'BOOTH TAKE';
      if (targetTake) {
        const hasBeat = targetTake.trackMeta && targetTake.trackMeta.source !== 'none';
        npBpmEl.textContent = hasBeat ? `${Math.round(targetTake.trackMeta.bpm || 120)} BPM` : 'ACAPELLA';
        setMarqueeText(npTitleEl, targetTake.name);
        npArtistEl.textContent = hasBeat
          ? `Synced w/ ${targetTake.trackMeta.title} · Polish ${bs.polishEnabled ? 'ON' : 'OFF'}`
          : `${targetTake.duration.toFixed(1)}s · Studio Vocal`;
        btnPlay.textContent = bs.isPlayingVocal ? 'Stop' : 'Play';
        btnPlay.disabled = false;
      } else {
        npBpmEl.textContent = 'BOOTH';
        setMarqueeText(npTitleEl, 'No Booth Takes Yet');
        npArtistEl.textContent = 'Record in Perform mode to listen here';
        btnPlay.textContent = 'Play';
        btnPlay.disabled = true;
      }
      const activeIdx = targetTake ? bs.takes.findIndex((t) => t.id === targetTake.id) : -1;
      btnPrev.disabled = bs.takes.length <= 1 || activeIdx <= 0;
      btnNext.disabled = bs.takes.length <= 1 || activeIdx >= bs.takes.length - 1;
    } else if (ms.source === 'catalog') {
      const tr = ms.catalogTrack;
      npSourceEl.textContent = 'HV CATALOG';
      npBpmEl.textContent = `${tr?.bpm || 100} BPM`;
      setMarqueeText(npTitleEl, tr?.title || 'Select Track');
      npArtistEl.textContent = tr?.artist || 'HV Music';
      btnPlay.textContent = ms.isPlaying ? 'Pause' : 'Play';
      btnPlay.disabled = false;
      btnPrev.disabled = !ms.canGoPrev;
      btnNext.disabled = false;
    } else {
      const b = ms.currentBeat;
      npSourceEl.textContent =
        ms.queueContext === 'picks'
          ? "🔥 EDITOR'S PICKS"
          : ms.queueContext === 'favorites'
          ? 'FAVORITES'
          : '∞ BEATS';
      npBpmEl.textContent = b ? `${b.bpm} BPM` : `${ms.targetBpm} BPM`;
      setMarqueeText(npTitleEl, b ? b.title : `Ready (${ms.genre.toUpperCase()} · ${ms.targetBpm} BPM)`);
      npArtistEl.textContent = b ? b.author : 'Instrumental Beats Engine';
      btnPlay.textContent = ms.isPlaying ? 'Pause' : 'Play';
      btnPlay.disabled = false;
      btnPrev.disabled = !ms.canGoPrev;
      btnNext.disabled = false;
    }

    const statusMsg = bs.isPlayingVocal
      ? bs.statusNote || ''
      : ms.error || (ms.isLoading ? 'Loading audio stream...' : '');
    npStatusEl.textContent = statusMsg;
    npStatusEl.classList.toggle('visible', Boolean(statusMsg));
    volSlider.value = String(Math.round(ms.volume * 100));

    updateNowPlayingProgress(ms, null);
    syncTrackMarquee(ms, bs);
    renderCatalogList(ms);
    renderYouMixControls(ms);
    renderConsoleTakesList(bs);
  }

  function updateNowPlayingProgress(ms, telemetry) {
    const vocalTel = vocalBooth.getVocalTelemetry();
    const useVocalClock = vocalTel.isPlayingVocal && !ms.isPlaying;
    const cur = useVocalClock
      ? vocalTel.playbackCurrentSec || 0
      : telemetry
      ? telemetry.currentTime
      : ms.currentTime;
    const dur = useVocalClock
      ? vocalTel.playbackDurationSec || 1
      : telemetry
      ? telemetry.duration
      : ms.duration;
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    npProgressFill.style.width = `${pct.toFixed(1)}%`;
    npTimeEl.textContent = `${formatClock(cur)} / ${formatClock(dur)}`;
    if (miniScrubFill) {
      miniScrubFill.style.width = `${pct.toFixed(1)}%`;
      if (miniScrubEl) miniScrubEl.setAttribute('aria-valuenow', String(Math.round(pct)));
    }
    if (hvProgressFill && hvTimeEl) {
      if (ms.source === 'catalog') {
        hvProgressFill.style.width = `${pct.toFixed(1)}%`;
        hvTimeEl.textContent = `${formatClock(cur)} / ${formatClock(dur)}`;
      } else {
        hvProgressFill.style.width = '0%';
        hvTimeEl.textContent = '0:00 / 0:00';
      }
    }

    if (telemetry && (telemetry.playing || vocalTel.isPlayingVocal)) {
      npBarEls.forEach((bar, i) => {
        const val = telemetry.bands24[(i * 3) % 24] || vocalTel.vocalLevel || 0.1;
        bar.style.height = `${Math.round(3 + val * 11)}px`;
      });
    } else {
      npBarEls.forEach((bar) => {
        bar.style.height = '3px';
      });
    }
  }

  function formatTenthsClock(sec) {
    const safe = Math.max(0, Number(sec) || 0);
    const m = Math.floor(safe / 60);
    const rem = safe % 60;
    const s = Math.floor(rem);
    const tenth = Math.floor((rem - s) * 10);
    return `${m}:${String(s).padStart(2, '0')}.${tenth}`;
  }

  function updateBoothLiveMeter(vocalTel) {
    if (!boothPanel || !vocalTel) return;
    const lvl = Math.min(1, Math.max(0, vocalTel.vocalLevel || 0));
    boothMeterFill.style.width = `${Math.round(lvl * 100)}%`;
    boothClipLed.classList.toggle('hot', Boolean(vocalTel.peakClip));

    if (boothWaveCtx && boothWaveCanvas) {
      const w = boothWaveCanvas.width;
      const h = boothWaveCanvas.height;
      const cy = h * 0.5;
      boothWaveCtx.clearRect(0, 0, w, h);

      boothWaveCtx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      boothWaveCtx.lineWidth = 1;
      boothWaveCtx.beginPath();
      boothWaveCtx.moveTo(0, cy);
      boothWaveCtx.lineTo(w, cy);
      boothWaveCtx.stroke();

      const wave = vocalTel.waveform64;
      const activeSignal = vocalTel.isRecording || vocalTel.isArmed || vocalTel.isPlayingVocal;
      if (wave && activeSignal) {
        const barW = w / wave.length;
        boothWaveCtx.fillStyle = vocalTel.isRecording
          ? '#ef5944'
          : vocalTel.isPlayingVocal
          ? '#38d9f5'
          : '#27d980';
        for (let i = 0; i < wave.length; i++) {
          const amp = Math.min(1, Math.abs(wave[i]) * 2.2);
          const barH = Math.max(2, amp * (h - 6));
          const x = i * barW + 0.5;
          boothWaveCtx.fillRect(x, cy - barH * 0.5, Math.max(1.5, barW - 1.2), barH);
        }
      }
    }
  }

  let renderedTakesSig = '';

  function syncBoothPanel() {
    if (!boothPanel) return;
    const bs = vocalBooth.getState();
    const activeRec = bs.isRecording || bs.isCountingIn;
    const inOtherRoom = character.isSeatedAtAr() || character.isInHvLab();
    const inBooth = (character.isInBooth() && !inOtherRoom) || activeRec;

    boothPanel.classList.toggle('open', inBooth);
    boothPanel.classList.toggle('minimized', state.boothMinimized);
    btnBoothMin.textContent = state.boothMinimized ? 'Expand' : 'Minimize';
    syncMinimizedConsoles();
    if (btnBoothSettings) {
      btnBoothSettings.classList.toggle('active', state.boothSettingsOpen);
    }
    if (boothSettingsDrawer) {
      boothSettingsDrawer.classList.toggle('open', state.boothSettingsOpen);
    }

    if (bs.isRecording) {
      boothStatusPill.textContent = 'REC';
      boothLed.style.background = '#ef5944';
      boothLed.style.boxShadow = '0 0 10px rgba(239, 89, 68, 0.90)';
    } else if (bs.isCountingIn) {
      boothStatusPill.textContent = `COUNT ${bs.countInBeat}/4`;
      boothLed.style.background = '#f5a642';
      boothLed.style.boxShadow = '0 0 10px rgba(245, 166, 66, 0.85)';
    } else if (bs.isPlayingVocal) {
      boothStatusPill.textContent = bs.isPlayingSolo ? 'SOLO' : 'PLAYING';
      boothLed.style.background = '#38d9f5';
      boothLed.style.boxShadow = '0 0 10px rgba(56, 217, 245, 0.85)';
    } else if (bs.isArmed) {
      boothStatusPill.textContent = 'ARMED';
      boothLed.style.background = '#27d980';
      boothLed.style.boxShadow = '0 0 10px rgba(39, 217, 128, 0.85)';
    } else {
      boothStatusPill.textContent = 'READY';
      boothLed.style.background = '#5e6673';
      boothLed.style.boxShadow = 'none';
    }

    const snap = musicEngine.getPlaybackSnapshot ? musicEngine.getPlaybackSnapshot() : null;
    if (snap && snap.trackId) {
      boothTrackTitle.textContent = snap.title;
      boothTrackSub.textContent = `${snap.source === 'catalog' ? 'HV Catalog' : 'You-Mix'} · ${Math.round(snap.bpm || 100)} BPM · ${snap.isPlaying ? 'Playing' : 'Cued'}`;
      btnBoothStartBeat.textContent = snap.isPlaying ? 'Beat Live' : 'Play Beat';
    } else {
      boothTrackTitle.textContent = 'Acapella Mode';
      boothTrackSub.textContent = 'Tap Start Beat or record voice only';
      btnBoothStartBeat.textContent = 'Start Beat';
    }

    if (btnBoothSummary) {
      const micLabel = bs.micMode === 'headphones' ? 'Headphones' : 'Phone Speakers';
      const countLabel = bs.countInBars ? '1-Bar Count-In' : 'Instant';
      const startLabel = bs.startMode === 'beginning' ? 'From Start' : 'Punch-In';
      btnBoothSummary.textContent = `${micLabel} · ${countLabel} · ${startLabel} ${state.boothSettingsOpen ? '▴' : '▾'}`;
    }

    boothMobileTip.textContent = bs.isMobile
      ? 'Mobile Booth: Headphones disable AEC + Bluetooth delay. Stopping one-tap Record restores Bluetooth stereo automatically.'
      : 'Tip: Wired headphones prevent bleed and Bluetooth delay. Stopping one-tap Record restores audio output routing automatically.';

    btnMicHeadphones.classList.toggle('active', bs.micMode === 'headphones');
    btnMicSpeaker.classList.toggle('active', bs.micMode === 'speaker');
    btnMicMonitor.classList.toggle('active', bs.monitorEnabled);
    btnMicMonitor.textContent = bs.monitorEnabled ? 'Monitor: On' : 'Monitor: Off';

    btnCountIn1.classList.toggle('active', bs.countInBars === 1);
    btnCountIn0.classList.toggle('active', bs.countInBars === 0);
    btnStartBegin.classList.toggle('active', bs.startMode === 'beginning');
    btnStartPunch.classList.toggle('active', bs.startMode === 'punch');

    btnBoothArm.textContent = bs.isArmed ? 'Disarm' : 'Mic';
    btnBoothArm.classList.toggle('active', bs.isArmed);
    btnBoothArm.disabled = bs.isRecording || bs.isCountingIn;

    btnBoothRec.classList.toggle('live', bs.isRecording || bs.isCountingIn);
    if (bs.isRecording) {
      btnBoothRec.textContent = '■ Stop Rec';
    } else if (bs.isCountingIn) {
      btnBoothRec.textContent = `■ Cancel (${bs.countInBeat}/4)`;
    } else {
      btnBoothRec.textContent = '● Record';
    }
    boothRecTime.textContent = formatTenthsClock(bs.recordingTimeSec || 0);

    boothStatusNote.textContent = bs.statusNote || '';
    boothStatusNote.classList.toggle('visible', Boolean(bs.statusNote));
    boothError.textContent = bs.error || '';
    boothError.classList.toggle('visible', Boolean(bs.error));

    const hasTakes = bs.takes.length > 0;
    if (boothQuickMix) {
      boothQuickMix.style.display = hasTakes ? 'flex' : 'none';
    }
    if (btnBoothMixToggle) {
      btnBoothMixToggle.classList.toggle('active', state.boothMixOpen);
      btnBoothMixToggle.textContent = state.boothMixOpen ? 'Mix & Sync ▴' : 'Mix & Sync ▾';
    }
    boothSyncBox.classList.toggle('open', hasTakes && state.boothMixOpen);
    btnBoothFx.classList.toggle('active', bs.polishEnabled);

    const activeTake = bs.activeTake;
    if (activeTake) {
      const hasBeat = activeTake.trackMeta && activeTake.trackMeta.source !== 'none';
      boothSyncInfo.textContent = hasBeat
        ? `Anchor @ ${formatClock(activeTake.beatAnchorSec)} · Comp -${Math.round(activeTake.latencyCompSec * 1000)}ms · Trim ${Math.round(activeTake.trimStartSec * 1000)}ms`
        : `Acapella · Trim ${Math.round(activeTake.trimStartSec * 1000)}ms`;
      btnBoothSnap.disabled = !hasBeat;
      btnBoothSnap.classList.toggle('active', Boolean(activeTake.snappedToBeat));
      btnBoothSnap.textContent = activeTake.snappedToBeat ? 'Snapped ✓' : 'Snap to Beat';

      const nudgeMs = Math.round((activeTake.userNudgeSec || 0) * 1000);
      boothNudgeSlider.value = String(Math.max(-300, Math.min(300, nudgeMs)));
      boothNudgeVal.textContent = `${nudgeMs >= 0 ? '+' : ''}${nudgeMs} ms`;
    }
    boothVocalVol.value = String(Math.round((bs.vocalLevel ?? 0.92) * 100));
    boothBeatVol.value = String(Math.round((bs.beatLevel ?? 0.78) * 100));

    boothTakesCount.textContent = `${bs.takes.length} ${bs.takes.length === 1 ? 'take' : 'takes'}`;
    const sig =
      bs.takes
        .map((t) => `${t.id}:${Math.round((t.userNudgeSec || 0) * 1000)}:${t.snappedToBeat ? 1 : 0}`)
        .join(',') +
      `|${bs.activeTakeId}|${bs.playingTakeId}|${bs.isPlayingVocal ? 1 : 0}|${bs.isPlayingSolo ? 1 : 0}`;
    if (sig !== renderedTakesSig) {
      renderedTakesSig = sig;
      boothTakesEl.innerHTML = '';
      if (bs.takes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'cp-row-meta';
        empty.style.padding = '8px 4px';
        empty.textContent = 'No takes yet — hit Record when ready.';
        boothTakesEl.appendChild(empty);
      } else {
        bs.takes.forEach((t) => {
          const isActive = t.id === bs.activeTakeId;
          const isThisPlaying = bs.isPlayingVocal && bs.playingTakeId === t.id;
          const playingBeat = isThisPlaying && !bs.isPlayingSolo;
          const playingSolo = isThisPlaying && bs.isPlayingSolo;
          const hasBeat = t.trackMeta && t.trackMeta.source !== 'none';

          const row = document.createElement('div');
          row.className = `bp-take-row${isActive ? ' active' : ''}`;

          const top = document.createElement('div');
          top.className = 'bp-take-top';
          top.title = 'Select take for Mix & Sync controls';
          top.addEventListener('click', () => vocalBooth.setActiveTake(t.id));

          const nameSpan = document.createElement('span');
          nameSpan.style.overflow = 'hidden';
          nameSpan.style.textOverflow = 'ellipsis';
          nameSpan.style.whiteSpace = 'nowrap';
          nameSpan.textContent = t.name;

          const metaSpan = document.createElement('span');
          metaSpan.className = 'cp-row-meta';
          const nMs = Math.round((t.userNudgeSec || 0) * 1000);
          metaSpan.textContent = `${t.duration.toFixed(1)}s${nMs ? ` · ${nMs > 0 ? '+' : ''}${nMs}ms` : ''}`;

          top.append(nameSpan, metaSpan);

          const actions = document.createElement('div');
          actions.className = 'bp-take-actions';

          const btnPlayTake = document.createElement('button');
          btnPlayTake.type = 'button';
          btnPlayTake.className = `cp-tbtn${playingBeat || (!hasBeat && playingSolo) ? ' play' : ''}`;
          btnPlayTake.textContent = hasBeat ? (playingBeat ? 'Stop' : '▶ Play') : playingSolo ? 'Stop' : '▶ Play';
          btnPlayTake.addEventListener('click', () => {
            if (playingBeat || (!hasBeat && playingSolo)) {
              vocalBooth.stopPlayback({ restoreBeatScale: true });
            } else {
              vocalBooth.playTake(t.id, { solo: !hasBeat });
            }
          });
          actions.appendChild(btnPlayTake);

          if (hasBeat) {
            const btnSolo = document.createElement('button');
            btnSolo.type = 'button';
            btnSolo.className = `cp-mini-btn${playingSolo ? ' active' : ''}`;
            btnSolo.textContent = playingSolo ? 'Stop Solo' : 'Solo';
            btnSolo.addEventListener('click', () => {
              if (playingSolo) vocalBooth.stopPlayback({ restoreBeatScale: true });
              else vocalBooth.playTake(t.id, { solo: true });
            });
            actions.appendChild(btnSolo);
          }

          const btnWav = document.createElement('button');
          btnWav.type = 'button';
          btnWav.className = 'cp-mini-btn';
          btnWav.textContent = 'WAV';
          btnWav.addEventListener('click', () => vocalBooth.downloadTakeWav(t.id));

          const btnDel = document.createElement('button');
          btnDel.type = 'button';
          btnDel.className = 'cp-mini-btn';
          btnDel.textContent = '×';
          btnDel.title = 'Delete take';
          btnDel.addEventListener('click', () => vocalBooth.deleteTake(t.id));

          actions.append(btnWav, btnDel);
          row.append(top, actions);
          boothTakesEl.appendChild(row);
        });
      }
    }

    updateBoothLiveMeter(vocalBooth.getVocalTelemetry());
  }

  function setQuality(q, { manual = true } = {}) {
    if (q === 'auto') {
      qualityManual = false;
      try {
        localStorage.removeItem(QUALITY_KEY);
        localStorage.setItem(QUALITY_MANUAL_KEY, '0');
      } catch (_) {}
      q = perfProbe.tier;
    } else if (q === 'performance' || q === 'balanced' || q === 'high') {
      if (manual) {
        qualityManual = true;
        try {
          localStorage.setItem(QUALITY_KEY, q);
          localStorage.setItem(QUALITY_MANUAL_KEY, '1');
        } catch (_) {}
      }
    } else {
      return;
    }
    currentQuality = q;
    const bounds = qualityDprBounds(q);
    minDpr = bounds.min;
    maxDpr = bounds.max;
    const isPerf = q === 'performance';
    lowPowerRender = isPerf;
    document.body.classList.toggle('perf-lite', isPerf || slowMode);
    renderer.shadowMap.enabled = !isPerf;
    if (!isPerf) {
      renderer.shadowMap.needsUpdate = true;
    }
    controls.enableDamping = !slowMode && !isPerf;
    currentDpr = slowMode ? 0.75 : Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer && !slowMode && !lowPowerRender) {
      const bloomScale = isCoarsePointer ? 0.5 : 1.0;
      composer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(window.innerWidth * bloomScale)),
        Math.max(1, Math.floor(window.innerHeight * bloomScale))
      );
    }
    syncHUD();
    requestRender();
  }

  // Event bindings
  camButtons.forEach((b) => b.addEventListener('click', () => setCamera(b.dataset.cam)));
  moodButtons.forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  qualityButtons.forEach((b) => b.addEventListener('click', () => setQuality(b.dataset.quality)));
  if (btnGfxQuick) {
    btnGfxQuick.addEventListener('click', () => {
      const next = !qualityManual
        ? 'performance'
        : currentQuality === 'performance'
          ? 'balanced'
          : currentQuality === 'balanced'
            ? 'high'
            : 'auto';
      setQuality(next);
    });
  }
  btnRec.addEventListener('click', () => setRecording(!state.isRecording));
  btnHaze.addEventListener('click', () => setHaze(!state.haze));
  btnDrift.addEventListener('click', () => setDrift(!state.drift));
  btnHide.addEventListener('click', () => toggleUI(true));
  btnShow.addEventListener('click', () => toggleUI(false));
  btnMobileDrawer.addEventListener('click', () => dockEl.classList.toggle('open'));

  avatarButtons.forEach((b) => {
    b.addEventListener('click', () => {
      setActiveCharacter(b.dataset.avatar);
    });
  });

  charButtons.forEach((b) => {
    b.addEventListener('click', () => {
      const m = b.dataset.char;
      setCharacterMode(m, { moveCamera: state.cameraKey === 'console' });
    });
  });

  btnActivateConsole.addEventListener('click', () => {
    const ms = musicEngine.getState();
    if (!ms.activated) {
      activateConsole();
    } else if (state.panelMinimized) {
      state.panelMinimized = false;
      if (!character.isSeatedAtConsole()) {
        character.setMode('console', { instant: slowMode });
      }
      setCamera('console');
      syncConsolePanel();
      syncBoothPresence();
    } else {
      deactivateConsole();
    }
  });

  btnPanelMin.addEventListener('click', () => {
    state.panelMinimized = !state.panelMinimized;
    syncConsolePanel();
  });
  btnPanelOff.addEventListener('click', () => deactivateConsole());
  // ---- AR room: passcode keypad + curation ---------------------------------
  const AR_HASH = '903a50a1352a9cb9f79cffd3303187e41a3d80675642add2ca607cd8d1b9a51b'; // SHA-256 of passcode
  const AR_SESSION_KEY = 'studio05_ar_unlocked';
  const AR_CODE_LEN = 6;
  let arEntry = '';
  function isArUnlocked() {
    try { return sessionStorage.getItem(AR_SESSION_KEY) === '1'; } catch (_) { return false; }
  }
  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const arDotsEls = [...document.querySelectorAll('.ar-dots')];
  const arMsgEls = [...document.querySelectorAll('.ar-msg')];
  const arModal = document.getElementById('ar-door-modal');
  arDotsEls.forEach((el) => { el.innerHTML = '<i></i>'.repeat(AR_CODE_LEN); });
  const setArMsg = (t) => arMsgEls.forEach((el) => { el.textContent = t; });
  function renderArDots(err = false) {
    arDotsEls.forEach((el) => {
      el.classList.toggle('err', err);
      [...el.children].forEach((d, i) => d.classList.toggle('on', i < arEntry.length));
    });
  }
  function isArModalOpen() { return arModal.style.display !== 'none'; }
  function openArDoorModal() {
    if (isArUnlocked()) { enterArRoom(); return; }
    arEntry = '';
    renderArDots();
    setArMsg('Enter passcode');
    arModal.style.display = 'flex';
    setCamera('door');
  }
  function closeArDoorModal() { arModal.style.display = 'none'; }
  document.getElementById('ar-modal-close').addEventListener('click', closeArDoorModal);

  // Door opens, camera glides to the suite, avatar sits at AR desk, and dedicated AR console opens
  function enterArRoom() {
    arRoom.setOpen(true);
    setArDoorOpen(true);
    closeArDoorModal();
    state.arConsoleOpen = true;
    state.arMinimized = false;
    musicEngine.activate({ source: 'youmix' });
    setCamera('ar');
    character.setMode('ar', { instant: slowMode });
    syncCharHUD();
    syncBoothPanel();
    syncConsolePanel();
    requestRender({ refreshShadows: true });
  }
  let arCloseTimer = 0;
  function lockArRoom() {
    try { sessionStorage.removeItem(AR_SESSION_KEY); } catch (_) {}
    musicEngine.setArMode(false);
    state.arConsoleOpen = false;
    state.consoleTab = 'youmix';
    // Walk out first so the avatar is never sealed inside
    const pos = character.getPosition();
    if (pos.x > AR_ROOM.wallX - 0.1 || character.isSeatedAtAr()) {
      character.walkTo(ANCHORS.arDoorOutside.x, ANCHORS.arDoorOutside.z);
    }
    clearInterval(arCloseTimer);
    let tries = 0;
    arCloseTimer = setInterval(() => {
      tries++;
      if (character.getPosition().x < AR_ROOM.wallX - 0.45 || tries > 60) {
        clearInterval(arCloseTimer);
        if (!isArUnlocked()) { arRoom.setOpen(false); setArDoorOpen(false); }
      }
    }, 250);
    syncCharHUD();
    syncConsolePanel();
  }
  async function arSubmit() {
    let ok = false;
    try { ok = (await sha256Hex(arEntry)) === AR_HASH; } catch (_) {}
    if (ok) {
      try { sessionStorage.setItem(AR_SESSION_KEY, '1'); } catch (_) {}
      arEntry = '';
      renderArDots();
      setArMsg('Enter passcode');
      musicEngine.setArMode(true);
      stopVocalForMusicChange();
      musicEngine.setSource('youmix');
      musicEngine.setQueueContext('youmix');
      enterArRoom();
    } else {
      renderArDots(true);
      setArMsg('Access denied');
      setTimeout(() => { arEntry = ''; setArMsg('Enter passcode'); renderArDots(); }, 700);
    }
    syncConsolePanel();
  }
  function arPress(k) {
    if (arEntry.length >= AR_CODE_LEN && k !== 'del' && k !== 'clr') return;
    if (k === 'clr') arEntry = '';
    else if (k === 'del') arEntry = arEntry.slice(0, -1);
    else arEntry += k;
    renderArDots();
    if (arEntry.length === AR_CODE_LEN) arSubmit();
  }
  document.querySelectorAll('.ar-keypad').forEach((pad) => {
    pad.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.k;
      if (k !== undefined) arPress(k);
    });
  });
  // Physical keyboard works on the keypad (captured so digits don't switch cameras)
  window.addEventListener('keydown', (e) => {
    if (!isArModalOpen()) return;
    if (/^[0-9]$/.test(e.key)) arPress(e.key);
    else if (e.key === 'Backspace') arPress('del');
    else if (e.key === 'Escape') { if (!arEntry) closeArDoorModal(); else arPress('clr'); }
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  const btnArUp = document.getElementById('btn-ar-up');
  const btnArDown = document.getElementById('btn-ar-down');
  const arPicksEl = document.getElementById('ar-picks');
  const arStatsEl = document.getElementById('ar-stats');
  const arSyncTokenEl = document.getElementById('ar-sync-token');
  const btnArSync = document.getElementById('btn-ar-sync');
  const arSyncStatusEl = document.getElementById('ar-sync-status');
  if (arSyncTokenEl) arSyncTokenEl.value = musicEngine.getArSyncToken();
  let renderedArSig = '';
  function renderAr(ms) {
    const canRate = ms.source === 'youmix' && Boolean(ms.currentBeat);
    if (arNowTitleEl) {
      setMarqueeText(
        arNowTitleEl,
        ms.currentBeat
          ? `${ms.currentBeat.title} · ${ms.currentBeat.bpm || ''} BPM`
          : `Ready (${ms.genre.toUpperCase()} · ${ms.targetBpm} BPM)`
      );
    }
    btnArUp.disabled = !canRate;
    btnArDown.disabled = !canRate;
    btnArUp.classList.toggle('on', Boolean(ms.currentIsPick));
    btnArDown.classList.toggle('on', Boolean(ms.currentIsBlocked));
    arStatsEl.textContent = `${ms.picks.length} picks · ${ms.blockedCount} filtered out · ${ms.heardCount} heard`;
    if (btnArSync) {
      btnArSync.disabled = ms.syncStatus === 'syncing';
      btnArSync.textContent = ms.syncStatus === 'syncing' ? 'Syncing...' : 'Sync now';
    }
    if (arSyncStatusEl) {
      if (ms.syncMessage) {
        arSyncStatusEl.textContent = ms.syncMessage;
      } else if (ms.hasSyncToken) {
        arSyncStatusEl.textContent = 'Auto-sync armed · commits on vote';
      } else {
        arSyncStatusEl.textContent = 'Enter AR_SYNC_TOKEN to auto-commit to GitHub';
      }
      arSyncStatusEl.style.color =
        ms.syncStatus === 'error' ? '#ef5944' : ms.syncStatus === 'synced' ? '#4cd58a' : '';
    }
    const sig = ms.picks.map((p) => p.id).join(',');
    if (sig === renderedArSig) return;
    renderedArSig = sig;
    arPicksEl.innerHTML = '';
    if (!ms.picks.length) {
      const empty = document.createElement('div');
      empty.className = 'cp-row-meta';
      empty.textContent = 'No picks yet. Thumbs up a beat to add it.';
      arPicksEl.appendChild(empty);
      return;
    }
    ms.picks.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'cp-row';
      row.style.cursor = 'pointer';
      row.title = 'Click to remove from Editor\'s Picks';
      row.textContent = `${p.title} · ${p.bpm || ''} BPM`;
      row.addEventListener('click', () => musicEngine.removePick(p.id));
      arPicksEl.appendChild(row);
    });
  }
  btnArUp.addEventListener('click', (e) => { e.currentTarget.blur(); musicEngine.arThumbsUp(); });
  btnArDown.addEventListener('click', (e) => { e.currentTarget.blur(); musicEngine.arThumbsDown(); });
  if (btnArQuickUp) btnArQuickUp.addEventListener('click', (e) => { e.currentTarget.blur(); musicEngine.arThumbsUp(); });
  if (btnArQuickDown) btnArQuickDown.addEventListener('click', (e) => { e.currentTarget.blur(); musicEngine.arThumbsDown(); });
  if (btnArQuickPrev) btnArQuickPrev.addEventListener('click', () => musicEngine.prevTrack());
  if (btnArQuickPlay) btnArQuickPlay.addEventListener('click', () => musicEngine.togglePlay());
  if (btnArQuickNext) btnArQuickNext.addEventListener('click', () => musicEngine.nextTrack());
  if (btnArQuickCinema) {
    btnArQuickCinema.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera(state.cameraKey === 'cinematic' ? 'wide' : 'cinematic');
    });
  }
  if (btnArQuickDrive) {
    btnArQuickDrive.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera('ride');
    });
  }
  if (btnArQuickSkate) {
    btnArQuickSkate.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera('skate');
    });
  }
  if (btnMiniPrev) btnMiniPrev.addEventListener('click', () => musicEngine.prevTrack());
  if (btnMiniPlay) btnMiniPlay.addEventListener('click', () => musicEngine.togglePlay());
  if (btnMiniNext) btnMiniNext.addEventListener('click', () => musicEngine.nextTrack());
  if (btnMiniCinema) {
    btnMiniCinema.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera(state.cameraKey === 'cinematic' ? 'wide' : 'cinematic');
    });
  }
  if (btnMiniDrive) {
    btnMiniDrive.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera('ride');
    });
  }
  if (btnMiniSkate) {
    btnMiniSkate.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setCamera('skate');
    });
  }
  function syncSkateStepButtons(step) {
    const s =
      step ||
      (skateScene && skateScene.getStepSpeed
        ? skateScene.getStepSpeed()
        : { value: 1, label: '1x' });
    lastSkateStepSig = s.label;
    for (const btn of [btnArQuickStepSpeed, btnMiniStepSpeed]) {
      if (!btn) continue;
      btn.textContent = s.label;
      btn.title = `Skate Step Speed: ${s.label} (click to cycle 1/2, 1x, 2x)`;
      btn.setAttribute('aria-label', `Skate step speed: ${s.label}. Click to cycle.`);
    }
  }
  function cycleSkateStepSpeed() {
    if (!skateState.active || !skateScene || !skateScene.cycleStepSpeed) return;
    const next = skateScene.cycleStepSpeed();
    syncSkateStepButtons(next);
    wakeSkateQuickMenu();
  }
  if (btnArQuickStepSpeed) {
    btnArQuickStepSpeed.addEventListener('click', (e) => {
      e.currentTarget.blur();
      cycleSkateStepSpeed();
    });
  }
  function syncFreeSkateButtons() {
    const isFree = Boolean(skateState.active && skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate());
    const isBack = Boolean(isFree && skateScene && skateScene.isBackwardMode && skateScene.isBackwardMode());
    const isFpv = Boolean(isFree && skateScene && skateScene.isFreeFpv && skateScene.isFreeFpv());
    const isMimic = Boolean(isFree && skateScene && skateScene.isMimicking && skateScene.isMimicking());
    const isAlt = Boolean(isFree && freeSkateCtrlState.altAuto);
    document.body.classList.toggle('free-skate-mode', isFree);
    document.body.classList.toggle('free-skate-alt-ctrl', isAlt);
    document.body.classList.toggle('free-skate-fpv', isFpv);
    document.body.classList.toggle('skate-mimicking', isMimic);
    for (const btn of [btnArQuickFreeSkate, btnMiniFreeSkate]) {
      if (!btn) continue;
      btn.classList.toggle('active', isFree);
      btn.textContent = isFree ? 'Group' : 'Free Skate';
      btn.setAttribute('aria-pressed', isFree ? 'true' : 'false');
      btn.title = isFree ? 'Rejoin main skate group [F]' : 'Break away into Free Skate [F]';
    }
    for (const btn of [btnArQuickSkateDir, btnMiniSkateDir]) {
      if (!btn) continue;
      btn.classList.toggle('backward', isBack);
      btn.textContent = isBack ? 'Back' : 'Fwd';
      btn.setAttribute('aria-pressed', isBack ? 'true' : 'false');
      btn.title = isBack ? 'Switch to Forward skating [B]' : 'Switch to Backward skating [B]';
    }
    for (const btn of [btnArQuickSkateCtrl, btnMiniSkateCtrl]) {
      if (!btn) continue;
      btn.classList.toggle('active', isAlt);
      btn.textContent = isAlt ? 'Auto' : 'Pad';
      btn.setAttribute('aria-pressed', isAlt ? 'true' : 'false');
      btn.title = isAlt ? 'Switch to D-pad controls [M]' : 'Switch to Auto-speed Left/Right/Reverse controls [M]';
    }
    for (const btn of [btnArQuickSkateFpv, btnMiniSkateFpv]) {
      if (!btn) continue;
      btn.classList.toggle('active', isFpv);
      btn.textContent = isFpv ? '1P' : '3P';
      btn.setAttribute('aria-pressed', isFpv ? 'true' : 'false');
      btn.title = isFpv ? 'Switch to Third-Person View [V]' : 'Switch to First-Person View [V]';
    }
    if (btnAltRev) {
      btnAltRev.classList.toggle('backward', isBack);
      btnAltRev.textContent = isBack ? 'Fwd' : 'Rev';
      btnAltRev.setAttribute('aria-pressed', isBack ? 'true' : 'false');
    }
  }
  function toggleFreeSkateCtrlMode() {
    if (!skateState.active || !skateScene || !skateScene.isFreeSkate || !skateScene.isFreeSkate()) return;
    freeSkateCtrlState.altAuto = !freeSkateCtrlState.altAuto;
    freeSkateCtrlState.leftHeld = false;
    freeSkateCtrlState.rightHeld = false;
    resetJoystick();
    syncFreeSkateButtons();
    if (btnAltLeft) btnAltLeft.classList.remove('active');
    if (btnAltRight) btnAltRight.classList.remove('active');
  }
  function toggleFreeSkateFpv() {
    if (!skateState.active || !skateScene || !skateScene.toggleFreeFpv) return;
    if (!skateScene.isFreeSkate || !skateScene.isFreeSkate()) return;
    skateScene.toggleFreeFpv();
    syncFreeSkateButtons();
    wakeSkateQuickMenu();
  }
  for (const btn of [btnArQuickSkateCtrl, btnMiniSkateCtrl]) {
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        toggleFreeSkateCtrlMode();
      });
    }
  }
  for (const btn of [btnArQuickSkateFpv, btnMiniSkateFpv]) {
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        toggleFreeSkateFpv();
      });
    }
  }
  const bindAltHold = (btn, key) => {
    if (!btn) return;
    const setHeld = (val) => {
      freeSkateCtrlState[key] = val;
      btn.classList.toggle('active', val);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      setHeld(true);
    });
    const release = (e) => {
      e.stopPropagation();
      setHeld(false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', () => setHeld(false));
  };
  bindAltHold(btnAltLeft, 'leftHeld');
  bindAltHold(btnAltRight, 'rightHeld');
  if (btnAltRev) {
    btnAltRev.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    btnAltRev.addEventListener('click', (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (!skateState.active || !skateScene || !skateScene.toggleBackwardMode) return;
      if (!skateScene.isFreeSkate || !skateScene.isFreeSkate()) return;
      skateScene.toggleBackwardMode();
      syncFreeSkateButtons();
    });
  }

  function applyGamepadSensitivity(raw, deadzone = 0.16, curve = 1.35) {
    const a = Math.abs(raw);
    if (a <= deadzone) return 0;
    const n = (a - deadzone) / (1 - deadzone);
    return Math.sign(raw) * Math.pow(Math.min(1, n), curve);
  }
  function pollSkateGamepad() {
    if (!navigator.getGamepads) return { fwd: 0, back: 0, steer: 0, active: false };
    const pads = navigator.getGamepads();
    let pad = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        pad = pads[i];
        break;
      }
    }
    if (!pad) return { fwd: 0, back: 0, steer: 0, active: false };

    const btnPressed = (idx) => Boolean(pad.buttons && pad.buttons[idx] && (pad.buttons[idx].pressed || pad.buttons[idx].value > 0.5));
    const dUp = btnPressed(12);
    const dDown = btnPressed(13);
    const dLeft = btnPressed(14);
    const dRight = btnPressed(15);

    const axX = pad.axes && pad.axes.length > 0 ? applyGamepadSensitivity(pad.axes[0], 0.16, 1.35) : 0;
    const axY = pad.axes && pad.axes.length > 1 ? applyGamepadSensitivity(pad.axes[1], 0.16, 1.25) : 0;

    // Edge-triggered controller actions
    const revNow = btnPressed(0) || btnPressed(3) || btnPressed(5); // A / Y / RB
    if (revNow && !freeSkateCtrlState.gpPrevRev && skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate()) {
      skateScene.toggleBackwardMode();
      syncFreeSkateButtons();
    }
    freeSkateCtrlState.gpPrevRev = revNow;

    const freeNow = btnPressed(2); // X = Toggle Free Skate
    if (freeNow && !freeSkateCtrlState.gpPrevFree) {
      toggleFreeSkateMode();
    }
    freeSkateCtrlState.gpPrevFree = freeNow;

    const fpvNow = btnPressed(4) || btnPressed(8) || btnPressed(11); // LB / View-Select / R3 = Toggle 1P/3P
    if (fpvNow && !freeSkateCtrlState.gpPrevFpv && skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate()) {
      toggleFreeSkateFpv();
    }
    freeSkateCtrlState.gpPrevFpv = fpvNow;

    const nextNow = btnPressed(1); // B = Skip to next track
    if (nextNow && !freeSkateCtrlState.gpPrevNext && btnNext) {
      btnNext.click();
    }
    freeSkateCtrlState.gpPrevNext = nextNow;

    const playNow = btnPressed(9); // Start
    if (playNow && !freeSkateCtrlState.gpPrevPlay && btnPlay) {
      btnPlay.click();
    }
    freeSkateCtrlState.gpPrevPlay = playNow;

    const steer = THREE.MathUtils.clamp((dLeft ? 1 : 0) - (dRight ? 1 : 0) - axX, -1, 1);
    const fwd = Math.max(dUp ? 1 : 0, Math.max(0, -axY));
    const back = Math.max(dDown ? 1 : 0, Math.max(0, axY));
    return { fwd, back, steer, active: Boolean(Math.abs(steer) > 0.01 || fwd > 0.01 || back > 0.01) };
  }
  function toggleFreeSkateMode() {
    if (!skateState.active || !skateScene || !skateScene.toggleFreeSkate) return;
    skateScene.toggleFreeSkate();
    keysDown.clear();
    resetJoystick();
    syncFreeSkateButtons();
    wakeSkateQuickMenu();
  }
  function toggleFreeSkateDirection() {
    if (!skateState.active || !skateScene || !skateScene.toggleBackwardMode) return;
    if (!skateScene.isFreeSkate || !skateScene.isFreeSkate()) return;
    skateScene.toggleBackwardMode();
    syncFreeSkateButtons();
    wakeSkateQuickMenu();
  }
  for (const btn of [btnArQuickFreeSkate, btnMiniFreeSkate]) {
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        toggleFreeSkateMode();
      });
    }
  }
  for (const btn of [btnArQuickSkateDir, btnMiniSkateDir]) {
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        toggleFreeSkateDirection();
      });
    }
  }
  if (btnMiniStepSpeed) {
    btnMiniStepSpeed.addEventListener('click', (e) => {
      e.currentTarget.blur();
      cycleSkateStepSpeed();
    });
  }
  function syncRideLightButtons(theme) {
    const isSkate = skateState.active;
    const t =
      theme ||
      (isSkate
        ? skateScene && skateScene.getLightingTheme
          ? skateScene.getLightingTheme()
          : { label: 'Neon Jam', swatch: '#ff2e93' }
        : rideScene && rideScene.getInteriorTheme
        ? rideScene.getInteriorTheme()
        : { label: 'Platinum', swatch: '#e2e8f0' });
    const kindLabel = isSkate ? 'Rink Lighting' : 'Interior Lighting';
    document.documentElement.style.setProperty('--ride-light-swatch', t.swatch);
    for (const btn of [btnArQuickLights, btnMiniLights]) {
      if (!btn) continue;
      btn.title = `${kindLabel}: ${t.label} [L]`;
      btn.setAttribute('aria-label', `${kindLabel} scheme: ${t.label}. Click to cycle.`);
      const lbl = btn.querySelector('.ride-light-label');
      if (lbl) lbl.textContent = t.label;
    }
  }
  function cycleRideInteriorLights() {
    if (skateState.active) {
      if (!skateScene || !skateScene.cycleLightingTheme) return;
      const next = skateScene.cycleLightingTheme();
      syncRideLightButtons(next);
      wakeSkateQuickMenu();
      return;
    }
    if (!rideScene || !rideScene.cycleInteriorTheme) return;
    const next = rideScene.cycleInteriorTheme();
    syncRideLightButtons(next);
    wakeRideQuickMenu();
  }
  if (btnArQuickLights) {
    btnArQuickLights.addEventListener('click', (e) => {
      e.currentTarget.blur();
      cycleRideInteriorLights();
    });
  }
  if (btnMiniLights) {
    btnMiniLights.addEventListener('click', (e) => {
      e.currentTarget.blur();
      cycleRideInteriorLights();
    });
  }
  if (btnRideExit) {
    btnRideExit.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (skateState.active) exitSkateMode();
      else exitRideMode();
    });
  }
  if (miniScrubEl) {
    let scrubbing = false;
    const seekFromEvent = (ev) => {
      const rect = miniScrubEl.getBoundingClientRect();
      if (!rect.width) return;
      const frac = Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width));
      const ms = musicEngine.getState();
      const dur = ms.duration || 0;
      if (dur > 0) {
        musicEngine.seekTo(frac * dur);
        if (miniScrubFill) miniScrubFill.style.width = `${(frac * 100).toFixed(1)}%`;
      }
    };
    miniScrubEl.addEventListener('pointerdown', (ev) => {
      scrubbing = true;
      miniScrubEl.setPointerCapture?.(ev.pointerId);
      seekFromEvent(ev);
    });
    miniScrubEl.addEventListener('pointermove', (ev) => {
      if (scrubbing) seekFromEvent(ev);
    });
    const endScrub = () => { scrubbing = false; };
    miniScrubEl.addEventListener('pointerup', endScrub);
    miniScrubEl.addEventListener('pointercancel', endScrub);
  }

  // Dedicated HV Lab Controls (accessible only inside HV Lab)
  if (btnHvLabMin) {
    btnHvLabMin.addEventListener('click', () => {
      state.hvLabMinimized = !state.hvLabMinimized;
      syncHvLabPanel();
    });
  }
  if (btnHvPlay) {
    btnHvPlay.addEventListener('click', () => {
      stopVocalForMusicChange();
      const ms = musicEngine.getState();
      if (ms.source !== 'catalog') {
        const firstId = ms.catalogTrack?.id || HV_CATALOG[0]?.id;
        if (firstId) musicEngine.selectCatalogTrack(firstId, true);
      } else {
        musicEngine.togglePlay();
      }
    });
  }
  if (btnHvPrev) {
    btnHvPrev.addEventListener('click', () => {
      stopVocalForMusicChange();
      if (musicEngine.getState().source !== 'catalog') {
        musicEngine.setSource('catalog');
      }
      musicEngine.prevTrack();
    });
  }
  if (btnHvNext) {
    btnHvNext.addEventListener('click', () => {
      stopVocalForMusicChange();
      if (musicEngine.getState().source !== 'catalog') {
        musicEngine.setSource('catalog');
      }
      musicEngine.nextTrack();
    });
  }
  if (hvVolSlider) {
    hvVolSlider.addEventListener('input', () => {
      musicEngine.setVolume(Number(hvVolSlider.value) / 100);
    });
  }
  if (hvProgressWrap) {
    hvProgressWrap.addEventListener('click', (e) => {
      if (musicEngine.getState().source !== 'catalog') return;
      const rect = hvProgressWrap.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const dur = musicEngine.getState().duration || 0;
      if (dur > 0) musicEngine.seekTo(frac * dur);
    });
  }

  // Dedicated AR Console minimize / maximize
  if (btnArMin) {
    btnArMin.addEventListener('click', (e) => {
      e.stopPropagation();
      state.arMinimized = !state.arMinimized;
      syncConsolePanel();
    });
  }

  // Local Camera-Capture Avatar Creator Modal
  const avatarModal = initAvatarCreatorModal({
    onAvatarCreated: (config) => {
      character.registerCustomAvatar(config);
      setActiveCharacter(config.id);
    },
  });
  if (btnAddAvatar && avatarModal) {
    btnAddAvatar.addEventListener('click', () => avatarModal.open());
  }

  // Compact Phone/Tablet Dropdown Bar
  if (compactCam) {
    compactCam.addEventListener('change', () => setCamera(compactCam.value));
  }
  if (compactMood) {
    compactMood.addEventListener('change', () => setMood(compactMood.value));
  }
  if (compactPose) {
    compactPose.addEventListener('change', () => {
      setCharacterMode(compactPose.value, { moveCamera: true });
    });
  }
  if (compactAvatar) {
    compactAvatar.addEventListener('click', () => {
      const profiles = character.getAvatarProfiles();
      const idx = profiles.findIndex((p) => p.id === character.getCharacterId());
      const next = profiles[(idx + 1) % profiles.length]?.id || 'troy';
      setActiveCharacter(next);
    });
  }
  function deleteActiveCustomAvatar() {
    const activeId = character.getCharacterId();
    const curProf = character.getAvatarProfiles().find((p) => p.id === activeId);
    if (!curProf?.isCustom) return;
    deleteCustomAvatar(activeId);
    character.removeCustomAvatar(activeId);
    setActiveCharacter(character.getCharacterId());
  }
  if (compactDelAvatar) {
    compactDelAvatar.addEventListener('click', deleteActiveCustomAvatar);
  }
  if (compactConsole) {
    compactConsole.addEventListener('click', () => btnActivateConsole.click());
  }
  if (compactFx) {
    compactFx.addEventListener('change', () => {
      const v = compactFx.value;
      compactFx.value = '';
      if (v === 'new-avatar' && avatarModal) avatarModal.open();
      else if (v === 'delete-avatar') deleteActiveCustomAvatar();
      else if (v === 'haze') setHaze(!state.haze);
      else if (v === 'drift') setDrift(!state.drift);
    });
  }

  if (arSyncTokenEl) {
    arSyncTokenEl.addEventListener('change', () => musicEngine.setArSyncToken(arSyncTokenEl.value));
    arSyncTokenEl.addEventListener('blur', () => musicEngine.setArSyncToken(arSyncTokenEl.value));
  }
  if (btnArSync) {
    btnArSync.addEventListener('click', () => {
      if (arSyncTokenEl) musicEngine.setArSyncToken(arSyncTokenEl.value);
      musicEngine.syncCurationToGitHub();
    });
  }
  document.getElementById('btn-ar-export').addEventListener('click', async (e) => {
    const json = musicEngine.exportCuration();
    try { await navigator.clipboard.writeText(json); e.target.textContent = 'Copied!'; }
    catch (_) { window.prompt('Copy curation JSON:', json); }
    setTimeout(() => { e.target.textContent = 'Copy curation JSON'; }, 1500);
  });
  document.getElementById('btn-ar-lock').addEventListener('click', lockArRoom);
  tabYoumix.addEventListener('click', () => {
    state.consoleTab = 'youmix';
    stopVocalForMusicChange();
    musicEngine.setSource('youmix');
    musicEngine.setQueueContext('youmix');
    syncConsolePanel();
  });
  if (tabFavorites) {
    tabFavorites.addEventListener('click', () => {
      state.consoleTab = 'favorites';
      stopVocalForMusicChange();
      musicEngine.setSource('youmix');
      musicEngine.setQueueContext('favorites');
      syncConsolePanel();
    });
  }
  if (btnFav) {
    btnFav.addEventListener('click', () => {
      musicEngine.toggleFavorite();
    });
  }
  if (tabTakes) {
    tabTakes.addEventListener('click', () => {
      state.consoleTab = 'takes';
      syncConsolePanel();
    });
  }
  if (btnConsoleGoBooth) {
    btnConsoleGoBooth.addEventListener('click', () => {
      setCharacterMode('perform', { moveCamera: state.cameraKey === 'console' });
    });
  }
  btnPrev.addEventListener('click', () => {
    const bs = vocalBooth.getState();
    if (bs.isPlayingVocal || state.consoleTab === 'takes') {
      if (bs.takes.length === 0) return;
      const curId = bs.playingTakeId || bs.activeTakeId;
      const idx = bs.takes.findIndex((t) => t.id === curId);
      const prev = bs.takes[Math.max(0, (idx < 0 ? 0 : idx) - 1)];
      if (!prev) return;
      const hasBeat = prev.trackMeta && prev.trackMeta.source !== 'none';
      if (bs.isPlayingVocal) {
        vocalBooth.playTake(prev.id, { solo: !hasBeat || bs.isPlayingSolo });
      } else {
        vocalBooth.setActiveTake(prev.id);
      }
      return;
    }
    musicEngine.prevTrack();
  });
  btnPlay.addEventListener('click', () => {
    const bs = vocalBooth.getState();
    if (bs.isPlayingVocal) {
      vocalBooth.stopPlayback({ restoreBeatScale: true });
      return;
    }
    if (state.consoleTab === 'takes') {
      const target = bs.activeTake || bs.takes[0];
      if (!target) return;
      const hasBeat = target.trackMeta && target.trackMeta.source !== 'none';
      vocalBooth.playTake(target.id, { solo: !hasBeat });
      return;
    }
    musicEngine.togglePlay();
  });
  btnNext.addEventListener('click', () => {
    const bs = vocalBooth.getState();
    if (bs.isPlayingVocal || state.consoleTab === 'takes') {
      if (bs.takes.length === 0) return;
      const curId = bs.playingTakeId || bs.activeTakeId;
      const idx = bs.takes.findIndex((t) => t.id === curId);
      const next = bs.takes[Math.min(bs.takes.length - 1, (idx < 0 ? 0 : idx) + 1)];
      if (!next) return;
      const hasBeat = next.trackMeta && next.trackMeta.source !== 'none';
      if (bs.isPlayingVocal) {
        vocalBooth.playTake(next.id, { solo: !hasBeat || bs.isPlayingSolo });
      } else {
        vocalBooth.setActiveTake(next.id);
      }
      return;
    }
    musicEngine.nextTrack();
  });
  volSlider.addEventListener('input', (e) => {
    const v = Number(e.target.value) / 100;
    musicEngine.setVolume(v);
    vocalBooth.setConsoleVolumeScale(v / 0.78);
  });

  npProgressWrap.addEventListener('click', (e) => {
    const rect = npProgressWrap.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ms = musicEngine.getState();
    musicEngine.seekTo(frac * (ms.duration || 1));
  });

  catalogFilterEl.addEventListener('input', (e) => {
    state.catalogFilter = e.target.value;
    renderCatalogList(musicEngine.getState());
  });

  btnBpmDec.addEventListener('click', () => {
    stopVocalForMusicChange();
    musicEngine.stepYouMixBpm(-10);
  });
  btnBpmInc.addEventListener('click', () => {
    stopVocalForMusicChange();
    musicEngine.stepYouMixBpm(10);
  });
  btnYoumixRandom.addEventListener('click', () => {
    stopVocalForMusicChange();
    musicEngine.loadRandomYouMixBeat(true);
  });
  if (btnYoumixClear) {
    btnYoumixClear.addEventListener('click', () => musicEngine.clearYouMixQueue());
  }

  // Booth Panel Event Bindings
  if (boothPanel) {
    btnBoothMin.addEventListener('click', () => {
      state.boothMinimized = !state.boothMinimized;
      syncBoothPanel();
    });
    if (btnBoothSettings) {
      btnBoothSettings.addEventListener('click', () => {
        state.boothSettingsOpen = !state.boothSettingsOpen;
        syncBoothPanel();
      });
    }
    if (btnBoothSummary) {
      btnBoothSummary.addEventListener('click', () => {
        state.boothSettingsOpen = !state.boothSettingsOpen;
        syncBoothPanel();
      });
    }
    if (btnBoothMixToggle) {
      btnBoothMixToggle.addEventListener('click', () => {
        state.boothMixOpen = !state.boothMixOpen;
        syncBoothPanel();
      });
    }
    btnBoothStartBeat.addEventListener('click', () => {
      const ms = musicEngine.getState();
      if (!ms.activated) {
        musicEngine.activate({ source: 'youmix' });
      } else if (!ms.isPlaying) {
        musicEngine.togglePlay();
      }
      syncConsolePanel();
      syncCharHUD();
      syncBoothPanel();
      if (slowMode) {
        requestRender({ instantLight: true, forceScreens: true });
        syncSlowMusicTicker();
      }
    });
    btnMicHeadphones.addEventListener('click', () => vocalBooth.setMicMode('headphones'));
    btnMicSpeaker.addEventListener('click', () => vocalBooth.setMicMode('speaker'));
    btnMicMonitor.addEventListener('click', () => {
      vocalBooth.setMonitorEnabled(!vocalBooth.getState().monitorEnabled);
    });
    btnCountIn1.addEventListener('click', () => vocalBooth.setCountInBars(1));
    btnCountIn0.addEventListener('click', () => vocalBooth.setCountInBars(0));
    btnStartBegin.addEventListener('click', () => vocalBooth.setStartMode('beginning'));
    btnStartPunch.addEventListener('click', () => vocalBooth.setStartMode('punch'));
    btnBoothArm.addEventListener('click', () => {
      const bs = vocalBooth.getState();
      if (bs.isArmed) vocalBooth.disarmMic();
      else vocalBooth.armMic();
    });
    btnBoothRec.addEventListener('click', () => {
      const bs = vocalBooth.getState();
      if (bs.isRecording || bs.isCountingIn) vocalBooth.stopRecording();
      else vocalBooth.startRecording();
    });
    btnBoothFx.addEventListener('click', () => {
      vocalBooth.setPolishEnabled(!vocalBooth.getState().polishEnabled);
    });
    btnBoothSnap.addEventListener('click', () => vocalBooth.toggleSnapToBeat());
    boothNudgeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        vocalBooth.nudgeTakeMs(null, Number(btn.dataset.nudge || 0));
      });
    });
    btnNudgeReset.addEventListener('click', () => vocalBooth.setTakeNudge(null, 0));
    boothNudgeSlider.addEventListener('input', (e) => {
      vocalBooth.setTakeNudge(null, Number(e.target.value) / 1000);
    });
    boothVocalVol.addEventListener('input', (e) => {
      vocalBooth.setVocalLevel(Number(e.target.value) / 100);
    });
    boothBeatVol.addEventListener('input', (e) => {
      vocalBooth.setBeatLevel(Number(e.target.value) / 100);
    });
  }

  // Keyboard Controls (WASD/Arrows walk, E activate console, 1-7 cams, H HUD, Space REC)
  const keysDown = new Set();
  const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  let wasKeyWalking = false;

  function stopKeyboardWalk() {
    if (!wasKeyWalking) return;
    wasKeyWalking = false;
    character.moveByDirection(0, 0, 0);
    if (slowMode) requestRender({ refreshShadows: true });
  }

  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const lower = e.key.toLowerCase();
    if (MOVE_KEYS.has(lower)) {
      keysDown.add(lower);
      if (slowMode) {
        handleKeyboardWalk(0.08);
        requestRender({ refreshShadows: true });
      }
      return;
    }

    const keys = Object.keys(CAMERA_PRESETS);
    if (e.key === 'MediaPlayPause') {
      e.preventDefault();
      btnPlay.click();
      return;
    }
    if (e.key === 'MediaTrackPrevious') {
      e.preventDefault();
      btnPrev.click();
      return;
    }
    if (e.key === 'MediaTrackNext') {
      e.preventDefault();
      btnNext.click();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'Escape' && (rideState.active || skateState.active)) {
      e.preventDefault();
      if (skateState.active) exitSkateMode();
      else exitRideMode();
      return;
    }
    if (rideState.active || skateState.active) {
      if (lower === 'p') {
        e.preventDefault();
        btnPlay.click();
      } else if (e.key === '[') {
        e.preventDefault();
        btnPrev.click();
      } else if (e.key === ']') {
        e.preventDefault();
        btnNext.click();
      } else if (lower === 'l') {
        e.preventDefault();
        cycleRideInteriorLights();
      } else if (skateState.active && lower === 'f') {
        e.preventDefault();
        toggleFreeSkateMode();
      } else if (skateState.active && lower === 'b') {
        e.preventDefault();
        toggleFreeSkateDirection();
      } else if (skateState.active && lower === 'm') {
        e.preventDefault();
        toggleFreeSkateCtrlMode();
      } else if (skateState.active && lower === 'v') {
        e.preventDefault();
        toggleFreeSkateFpv();
      } else if (
        skateState.active &&
        (lower === 'w' || lower === 'a' || lower === 's' || lower === 'd' ||
          lower === 'arrowup' || lower === 'arrowdown' || lower === 'arrowleft' || lower === 'arrowright')
      ) {
        if (skateScene && skateScene.isFreeSkate && skateScene.isFreeSkate()) {
          e.preventDefault();
          keysDown.add(lower);
        }
      }
      return;
    }
    if (e.key >= '1' && e.key <= String(keys.length)) {
      setCamera(keys[Number(e.key) - 1]);
    } else if (lower === 'c') {
      setCamera('cinematic');
    } else if (lower === 'h') {
      toggleUI();
    } else if (lower === 'e') {
      const ms = musicEngine.getState();
      if (ms.activated && character.isSeatedAtConsole()) {
        deactivateConsole();
      } else {
        activateConsole();
      }
    } else if (lower === 'p') {
      e.preventDefault();
      btnPlay.click();
    } else if (e.key === '[') {
      e.preventDefault();
      btnPrev.click();
    } else if (e.key === ']') {
      e.preventDefault();
      btnNext.click();
    } else if (e.code === 'Space') {
      e.preventDefault();
      setRecording(!state.isRecording);
    }
  });

  window.addEventListener('keyup', (e) => {
    const lower = e.key.toLowerCase();
    keysDown.delete(lower);
    if (MOVE_KEYS.has(lower) && keysDown.size === 0) {
      stopKeyboardWalk();
    }
  });
  window.addEventListener('blur', () => {
    keysDown.clear();
    resetJoystick();
    stopKeyboardWalk();
  });

  const camForward = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  // Hidden-HUD Virtual Joystick (pointer/touch steering circle)
  const vjoyEl = document.getElementById('vjoy');
  const vjoyKnobEl = document.getElementById('vjoy-knob');
  const freeTouchZone = document.getElementById('free-skate-touch-zone');
  const vjoyState = { active: false, pointerId: null, x: 0, y: 0, maxR: 34, floating: false, ox: 0, oy: 0 };

  function applyJoystickVisual() {
    if (!vjoyEl || !vjoyKnobEl) return;
    const px = vjoyState.x * vjoyState.maxR;
    const py = vjoyState.y * vjoyState.maxR;
    vjoyKnobEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    vjoyEl.classList.toggle('active', vjoyState.active);
    const gx = 50 + vjoyState.x * 46;
    const gy = 50 + vjoyState.y * 46;
    vjoyEl.style.setProperty('--gx', `${gx.toFixed(1)}%`);
    vjoyEl.style.setProperty('--gy', `${gy.toFixed(1)}%`);
  }

  function resetJoystick() {
    vjoyState.active = false;
    vjoyState.pointerId = null;
    vjoyState.x = 0;
    vjoyState.y = 0;
    if (vjoyState.floating && vjoyEl) {
      vjoyState.floating = false;
      vjoyEl.style.left = '';
      vjoyEl.style.top = '';
      vjoyEl.style.bottom = '';
      vjoyEl.style.transform = '';
    }
    applyJoystickVisual();
    if (keysDown.size === 0) {
      stopKeyboardWalk();
    }
  }

  function updateJoystickFromPointer(e) {
    if (!vjoyEl) return;
    let cx, cy;
    if (vjoyState.floating) {
      cx = vjoyState.ox;
      cy = vjoyState.oy;
      vjoyState.maxR = 46;
    } else {
      const rect = vjoyEl.getBoundingClientRect();
      cx = rect.left + rect.width * 0.5;
      cy = rect.top + rect.height * 0.5;
      vjoyState.maxR = Math.max(24, rect.width * 0.30);
    }
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, vjoyState.maxR);
    if (dist > 1e-4) {
      vjoyState.x = (dx / dist) * (clamped / vjoyState.maxR);
      vjoyState.y = (dy / dist) * (clamped / vjoyState.maxR);
    } else {
      vjoyState.x = 0;
      vjoyState.y = 0;
    }
    applyJoystickVisual();
  }

  if (vjoyEl) {
    vjoyEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      vjoyState.active = true;
      vjoyState.pointerId = e.pointerId;
      try { vjoyEl.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoystickFromPointer(e);
      if (slowMode) {
        handleKeyboardWalk(0.08);
        requestRender({ refreshShadows: true });
      }
    });
    vjoyEl.addEventListener('pointermove', (e) => {
      if (!vjoyState.active || e.pointerId !== vjoyState.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoystickFromPointer(e);
      if (slowMode) {
        handleKeyboardWalk(0.08);
        requestRender({ refreshShadows: true });
      }
    });
    const endJoy = (e) => {
      if (e.pointerId !== vjoyState.pointerId) return;
      e.stopPropagation();
      resetJoystick();
    };
    vjoyEl.addEventListener('pointerup', endJoy);
    vjoyEl.addEventListener('pointercancel', endJoy);
    vjoyEl.addEventListener('lostpointercapture', () => {
      if (vjoyState.active) resetJoystick();
    });
  }

  // Lower-half floating D-pad activation during Free Skate
  if (freeTouchZone) {
    freeTouchZone.addEventListener('pointerdown', (e) => {
      if (!skateState.active || !skateScene || !skateScene.isFreeSkate || !skateScene.isFreeSkate()) return;
      e.preventDefault();
      e.stopPropagation();
      vjoyState.active = true;
      vjoyState.floating = true;
      vjoyState.pointerId = e.pointerId;
      vjoyState.ox = e.clientX;
      vjoyState.oy = e.clientY;
      if (vjoyEl) {
        vjoyEl.style.left = `${(e.clientX - 68).toFixed(1)}px`;
        vjoyEl.style.top = `${(e.clientY - 68).toFixed(1)}px`;
        vjoyEl.style.bottom = 'auto';
      }
      try { freeTouchZone.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoystickFromPointer(e);
    });
    freeTouchZone.addEventListener('pointermove', (e) => {
      if (!vjoyState.active || !vjoyState.floating || e.pointerId !== vjoyState.pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateJoystickFromPointer(e);
    });
    const endFreeJoy = (e) => {
      if (e.pointerId !== vjoyState.pointerId) return;
      e.stopPropagation();
      resetJoystick();
    };
    freeTouchZone.addEventListener('pointerup', endFreeJoy);
    freeTouchZone.addEventListener('pointercancel', endFreeJoy);
    freeTouchZone.addEventListener('lostpointercapture', () => {
      if (vjoyState.active && vjoyState.floating) resetJoystick();
    });
  }

  // Hidden-HUD Smart World-Space Action Tags
  const worldTagsLayer = document.getElementById('world-tags');
  const tagProjVec = new THREE.Vector3();
  const WORLD_TAG_DEFS = [
    {
      id: 'lounge',
      pos: new THREE.Vector3(ANCHORS.lounge.x, 1.18, ANCHORS.lounge.z),
      charPos: new THREE.Vector2(ANCHORS.lounge.x, ANCHORS.lounge.z),
      maxDist: 10.5,
      isVisible: () => !(character.getMode() === 'lounge' || character.getActivePose() === 'lounge'),
      getLabel: () => 'Sit',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('lounge', { moveCamera: true }),
    },
    {
      id: 'console',
      pos: new THREE.Vector3(ANCHORS.console.x, 1.46, -1.62),
      charPos: new THREE.Vector2(ANCHORS.console.x, ANCHORS.console.z),
      maxDist: 10.5,
      isVisible: () => !(character.isSeatedAtConsole() || character.getMode() === 'console'),
      getLabel: () => 'Mix',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('console', { moveCamera: true }),
    },
    {
      id: 'perform',
      pos: new THREE.Vector3(ANCHORS.perform.x + 0.35, 1.56, ANCHORS.perform.z),
      charPos: new THREE.Vector2(ANCHORS.perform.x, ANCHORS.perform.z),
      maxDist: 10.5,
      isVisible: () => !(character.getMode() === 'perform' || character.getActivePose() === 'perform'),
      getLabel: () => 'Perform',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('perform', { moveCamera: true }),
    },
    {
      id: 'ar-door',
      pos: new THREE.Vector3(AR_ROOM.wallX - 0.12, 1.46, (AR_ROOM.doorZ0 + AR_ROOM.doorZ1) * 0.5),
      charPos: new THREE.Vector2(ANCHORS.arDoorOutside.x, ANCHORS.arDoorOutside.z),
      maxDist: 10.5,
      isVisible: () => !arRoom.isOpen(),
      getLabel: () => 'A&R Door',
      isActive: () => false,
      isLocked: () => true,
      onClick: () => openArDoorModal(),
    },
    {
      id: 'ar-desk',
      pos: new THREE.Vector3(ANCHORS.ar.x, 1.38, ANCHORS.ar.z - 0.36),
      charPos: new THREE.Vector2(ANCHORS.ar.x, ANCHORS.ar.z),
      maxDist: 10.5,
      isVisible: () => arRoom.isOpen() && !(character.isSeatedAtAr() || character.getMode() === 'ar'),
      getLabel: () => 'A&R Seat',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('ar', { moveCamera: true }),
    },
    {
      id: 'hv-lab',
      pos: new THREE.Vector3((HV_LAB.doorX0 + HV_LAB.doorX1) * 0.5, 1.46, HV_LAB.wallZ - 0.12),
      charPos: new THREE.Vector2(ANCHORS.hvLab.x, ANCHORS.hvLab.z),
      maxDist: 10.5,
      isVisible: () => !character.isInHvLab(),
      getLabel: () => 'HV Lab',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('hvLab', { moveCamera: true }),
    },
    {
      id: 'hv-desk',
      pos: new THREE.Vector3(ANCHORS.hvDesk.x, 1.46, 9.20),
      charPos: new THREE.Vector2(ANCHORS.hvDesk.x, ANCHORS.hvDesk.z),
      maxDist: 12.0,
      isVisible: () => character.isInHvLab() && !(character.isSeatedAtHvDesk() || character.getMode() === 'hvDesk'),
      getLabel: () => 'Sit at Desk',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('hvDesk', { moveCamera: true }),
    },
    {
      id: 'hv-couch',
      pos: new THREE.Vector3(-2.65, 1.25, 6.90),
      charPos: new THREE.Vector2(ANCHORS.hvCouch.x, ANCHORS.hvCouch.z),
      maxDist: 12.0,
      isVisible: () => character.isInHvLab() && !(character.isSeatedAtHvCouch() || character.getMode() === 'hvCouch'),
      getLabel: () => 'Sit on Couch',
      isActive: () => false,
      isLocked: () => false,
      onClick: () => setCharacterMode('hvCouch', { moveCamera: true }),
    },
  ];

  const worldTagNodes = new Map();
  if (worldTagsLayer) {
    WORLD_TAG_DEFS.forEach((def) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-tag';
      btn.dataset.tagId = def.id;
      const pill = document.createElement('span');
      pill.className = 'wt-pill';
      const dot = document.createElement('span');
      dot.className = 'wt-dot';
      const text = document.createElement('span');
      text.className = 'wt-text';
      text.textContent = def.getLabel();
      pill.append(dot, text);
      const stem = document.createElement('span');
      stem.className = 'wt-stem';
      const anchor = document.createElement('span');
      anchor.className = 'wt-anchor';
      btn.append(pill, stem, anchor);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        def.onClick();
        updateWorldTags();
      });
      worldTagsLayer.appendChild(btn);
      worldTagNodes.set(def.id, { btn, text });
    });
  }

  function updateWorldTags() {
    if (!worldTagsLayer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cp = character.getPosition();

    // Find closest visible tag to the character so we can highlight it cleanly
    let nearestId = null;
    let nearestDist = Infinity;
    const tagData = [];

    for (let i = 0; i < WORLD_TAG_DEFS.length; i++) {
      const def = WORLD_TAG_DEFS[i];
      const node = worldTagNodes.get(def.id);
      if (!node) continue;
      if (!def.isVisible()) {
        node.btn.classList.remove('visible', 'near', 'active', 'locked');
        node.btn.style.opacity = '0';
        continue;
      }

      const dChar = Math.hypot(cp.x - def.charPos.x, cp.z - def.charPos.y);
      const dCam = camera.position.distanceTo(def.pos);
      if (dCam > def.maxDist) {
        node.btn.classList.remove('visible', 'near', 'active', 'locked');
        node.btn.style.opacity = '0';
        continue;
      }

      tagProjVec.copy(def.pos).project(camera);
      if (tagProjVec.z < -1 || tagProjVec.z > 1) {
        node.btn.classList.remove('visible', 'near', 'active', 'locked');
        node.btn.style.opacity = '0';
        continue;
      }

      const sx = (tagProjVec.x * 0.5 + 0.5) * w;
      const sy = (-tagProjVec.y * 0.5 + 0.5) * h;
      if (sx < 44 || sx > w - 44 || sy < 44 || sy > h - 36) {
        node.btn.classList.remove('visible', 'near', 'active', 'locked');
        node.btn.style.opacity = '0';
        continue;
      }

      const isActive = def.isActive();
      const isLocked = def.isLocked();
      if (dChar < nearestDist && dChar < 3.6) {
        nearestDist = dChar;
        nearestId = def.id;
      }
      tagData.push({ def, node, sx, sy, dChar, dCam, isActive, isLocked });
    }

    // Apply transforms, labels, and distance-aware opacity
    for (let i = 0; i < tagData.length; i++) {
      const { def, node, sx, sy, dCam, isActive, isLocked } = tagData[i];
      const nextLabel = def.getLabel();
      if (node.text.textContent !== nextLabel) node.text.textContent = nextLabel;

      const isNear = isActive || def.id === nearestId;
      node.btn.classList.add('visible');
      node.btn.classList.toggle('near', isNear);
      node.btn.classList.toggle('active', isActive);
      node.btn.classList.toggle('locked', isLocked);

      const distFade = THREE.MathUtils.clamp(1.15 - dCam / def.maxDist, 0.35, 1);
      const opacity = isActive ? 0.96 : isNear ? Math.max(0.84, distFade) : Math.min(0.68, distFade * 0.8);
      node.btn.style.opacity = opacity.toFixed(2);
      // Anchor bottom center dot right at (sx, sy)
      node.btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  function handleKeyboardWalk(dt) {
    const joyMag = vjoyState.active ? Math.hypot(vjoyState.x, vjoyState.y) : 0;
    const joyActive = joyMag > 0.12;
    if (keysDown.size === 0 && !joyActive) {
      stopKeyboardWalk();
      return false;
    }
    camera.getWorldDirection(camForward);
    camForward.y = 0;
    if (camForward.lengthSq() < 1e-5) camForward.set(0, 0, -1);
    camForward.normalize();
    camRight.crossVectors(camForward, upVec).normalize();

    let mx = 0;
    let mz = 0;
    let forwardIntent = 0;
    if (keysDown.has('w') || keysDown.has('arrowup')) {
      mx += camForward.x;
      mz += camForward.z;
      forwardIntent += 1;
    }
    if (keysDown.has('s') || keysDown.has('arrowdown')) {
      mx -= camForward.x;
      mz -= camForward.z;
      forwardIntent -= 1;
    }
    if (keysDown.has('d') || keysDown.has('arrowright')) {
      mx += camRight.x;
      mz += camRight.z;
    }
    if (keysDown.has('a') || keysDown.has('arrowleft')) {
      mx -= camRight.x;
      mz -= camRight.z;
    }
    if (joyActive) {
      // Push up (negative screen y) moves forward along camera direction
      mx += camRight.x * vjoyState.x - camForward.x * vjoyState.y;
      mz += camRight.z * vjoyState.x - camForward.z * vjoyState.y;
      forwardIntent -= vjoyState.y;
    }
    walkingBackward = forwardIntent < -0.22;

    if (mx !== 0 || mz !== 0) {
      const startingKeyWalk = !wasKeyWalking;
      const curMode = character.getMode();
      const curPose = character.getActivePose();
      const wasSeatedOrPerforming =
        curMode === 'lounge' ||
        curMode === 'console' ||
        curMode === 'ar' ||
        curMode === 'perform' ||
        curMode === 'hvDesk' ||
        curMode === 'hvCouch' ||
        curPose === 'lounge' ||
        curPose === 'console' ||
        curPose === 'ar' ||
        curPose === 'perform' ||
        curPose === 'hvDesk' ||
        curPose === 'hvCouch' ||
        character.isSeatedAtConsole() ||
        character.isSeatedAtAr() ||
        character.isSeatedAtHvDesk() ||
        character.isSeatedAtHvCouch();

      wasKeyWalking = true;
      character.moveByDirection(mx, mz, dt);
      if (
        (wasSeatedOrPerforming && state.cameraKey !== 'follow') ||
        (startingKeyWalk && (state.cameraKey !== 'follow' || followOrbitFree))
      ) {
        setCamera('follow');
      }
      syncCharHUD();
      if (character.isInBooth() !== wasInBooth) {
        syncBoothPresence();
      }
      return true;
    }
    stopKeyboardWalk();
    return false;
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    if (state.cameraKey === 'follow' && !transition.active) {
      camera.fov = getFollowMetrics().fov;
    }
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(w, h);
    if (composer && !slowMode && !lowPowerRender) {
      const bloomScale = isCoarsePointer ? 0.5 : 1.0;
      composer.setSize(w, h);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(w * bloomScale)),
        Math.max(1, Math.floor(h * bloomScale))
      );
    }
    requestRender();
  }
  window.addEventListener('resize', handleResize);

  window.__STUDIO__ = {
    setCamera,
    setMood,
    setRecording,
    setHaze,
    setDrift,
    setQuality,
    toggleUI,
    setCharacter: setActiveCharacter,
    getCharacterId: () => character.getCharacterId(),
    setCharacterMode,
    walkTo: (x, z) => {
      character.walkTo(x, z);
      syncCharHUD();
      syncBoothPresence();
      requestRender({ refreshShadows: true });
    },
    focusCharacter,
    activateConsole,
    deactivateConsole,
    setMusicSource: (src) => {
      if (src === 'youmix' || src === 'catalog') {
        state.consoleTab = src;
        stopVocalForMusicChange();
        musicEngine.setSource(src);
        syncConsolePanel();
      }
    },
    setConsoleTab: (tab) => {
      if (tab === 'youmix' || tab === 'catalog' || tab === 'takes' || tab === 'favorites' || tab === 'picks') {
        state.consoleTab = tab;
        if (tab === 'catalog') {
          stopVocalForMusicChange();
          musicEngine.setSource('catalog');
        } else if (tab === 'youmix' || tab === 'favorites' || tab === 'picks') {
          stopVocalForMusicChange();
          musicEngine.setSource('youmix');
          musicEngine.setQueueContext(tab);
        }
        syncConsolePanel();
      }
    },
    selectCatalogTrack: (idOrIdx, autoplay = true) => musicEngine.selectCatalogTrack(idOrIdx, autoplay),
    setYouMixGenre: (g) => musicEngine.setYouMixGenre(g),
    setYouMixBpm: (b) => musicEngine.setYouMixBpm(b),
    loadRandomYouMixBeat: (autoplay = true) => musicEngine.loadRandomYouMixBeat(autoplay),
    clearYouMixQueue: () => musicEngine.clearYouMixQueue(),
    nextTrack: () => musicEngine.nextTrack(),
    prevTrack: () => musicEngine.prevTrack(),
    togglePlay: () => musicEngine.togglePlay(),
    getCharacterState: () => ({
      characterId: character.getCharacterId(),
      mode: character.getMode(),
      activePose: character.getActivePose(),
      isMoving: character.isMoving(),
      isSeatedAtConsole: character.isSeatedAtConsole(),
      isSeatedAtAr: character.isSeatedAtAr(),
      isInBooth: character.isInBooth(),
      position: character.getPosition().toArray(),
      rotationY: character.getRotationY(),
    }),
    getMusicState: () => musicEngine.getState(),
    getBoothState: () => vocalBooth.getState(),
    armMic: () => vocalBooth.armMic(),
    disarmMic: () => vocalBooth.disarmMic(),
    startVocalRecord: () => vocalBooth.startRecording(),
    stopVocalRecord: () => vocalBooth.stopRecording(),
    playVocalTake: (takeId, opts) => vocalBooth.playTake(takeId, opts),
    stopVocalPlayback: () => vocalBooth.stopPlayback({ restoreBeatScale: true }),
    nudgeVocalSync: (ms, takeId) => vocalBooth.nudgeTakeMs(takeId, ms),
    snapVocalToBeat: (takeId) => vocalBooth.toggleSnapToBeat(takeId),
    deleteVocalTake: (takeId) => vocalBooth.deleteTake(takeId),
    getState: () => ({ ...state, slowMode, lowPowerRender, quality: currentQuality, qualityManual, perfProbe }),
  };

  syncHUD();
  syncCharHUD();
  syncConsolePanel();
  syncBoothPanel();

  if (slowMode) {
    renderFrame({ instantLight: true, refreshShadows: true, forceScreens: true });
    syncSlowMusicTicker();
    return;
  }

  let lastTime = performance.now() * 0.001;
  let prevRafStart = 0;
  let slowFrames = 0;
  let lastUiProgressSync = 0;
  let rafId = 0;
  let avgFrameMs = 16.6;
  let lastDprAdjust = 0;
  let slowWindows = 0;

  function applyDynamicDpr(nextDpr) {
    const clamped = Math.max(minDpr, Math.min(maxDpr, Math.round(nextDpr * 20) / 20));
    if (Math.abs(clamped - currentDpr) < 0.04) return;
    currentDpr = clamped;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer && !lowPowerRender) {
      const bloomScale = isCoarsePointer ? 0.5 : 1.0;
      composer.setSize(window.innerWidth, window.innerHeight);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(window.innerWidth * bloomScale)),
        Math.max(1, Math.floor(window.innerHeight * bloomScale))
      );
    }
  }

  function scheduleNextFrame() {
    if (slowMode || document.hidden || rafId) return;
    rafId = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      prevRafStart = 0;
      slowFrames = 0;
    } else if (!slowMode) {
      lastTime = performance.now() * 0.001;
      scheduleNextFrame();
    }
  });

  function animate() {
    rafId = 0;
    if (slowMode || document.hidden) {
      prevRafStart = 0;
      slowFrames = 0;
      return;
    }

    const t0 = performance.now();
    if (prevRafStart > 0 && t0 - initStartMs > 2500) {
      const gap = t0 - prevRafStart;
      if (gap > 4 && gap < 500) {
        avgFrameMs = avgFrameMs * 0.92 + gap * 0.08;
        if (t0 - lastDprAdjust > 1500) {
          if (avgFrameMs > 24 && currentDpr > minDpr + 0.04) {
            applyDynamicDpr(currentDpr - 0.15);
            lastDprAdjust = t0;
            slowWindows = 0;
          } else if (avgFrameMs < 14.5 && currentDpr < maxDpr - 0.04) {
            applyDynamicDpr(currentDpr + 0.1);
            lastDprAdjust = t0;
            slowWindows = 0;
          } else if (!qualityManual && currentDpr <= minDpr + 0.04 && avgFrameMs > 36 && currentQuality !== 'performance') {
            slowWindows++;
            lastDprAdjust = t0;
            if (slowWindows >= 3) {
              slowWindows = 0;
              const nextTier = currentQuality === 'high' ? 'balanced' : 'performance';
              setQuality(nextTier, { manual: false });
            }
          } else if (avgFrameMs < 30) {
            slowWindows = 0;
          }
        }
      }
      if (gap > 140 && gap < 1000) {
        slowFrames++;
        if (slowFrames >= 10 && !lowPowerRender) {
          lowPowerRender = true;
          document.body.classList.add('perf-lite');
          currentDpr = Math.min(currentDpr, 1);
          renderer.setPixelRatio(currentDpr);
          renderer.setSize(window.innerWidth, window.innerHeight);
          controls.enableDamping = false;
          state.drift = false;
          syncHUD();
        }
      } else {
        slowFrames = 0;
      }
    }
    prevRafStart = t0;

    const now = t0 * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
    lastTime = now;

    if (rideState.active && rideScene) {
      const { telemetry } = getMergedTelemetry(now);
      character.update(dt, now, telemetry);
      rideScene.update(dt, now, camera, character, telemetry, musicEngine.getState());
      if (telemetry.activated && now - lastUiProgressSync > 0.16) {
        lastUiProgressSync = now;
        updateNowPlayingProgress(musicEngine.getState(), telemetry);
      }
      if (composer && !lowPowerRender) {
        composer.render();
      } else {
        renderer.render(rideScene.scene, camera);
      }
      scheduleNextFrame();
      return;
    }

    if (skateState.active && skateScene) {
      const gp = pollSkateGamepad();
      if (skateScene.isFreeSkate && skateScene.isFreeSkate() && skateScene.setFreeInput) {
        let kbFwd = 0;
        let kbBack = 0;
        let kbSteer = 0;
        if (keysDown.has('w') || keysDown.has('arrowup')) kbFwd = 1;
        if (keysDown.has('s') || keysDown.has('arrowdown')) kbBack = 1;
        if (keysDown.has('a') || keysDown.has('arrowleft')) kbSteer += 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) kbSteer -= 1;

        const altSteer = (freeSkateCtrlState.leftHeld ? 1 : 0) - (freeSkateCtrlState.rightHeld ? 1 : 0);
        const joyActive = vjoyState.active && !freeSkateCtrlState.altAuto;
        const joyFwd = joyActive ? Math.max(0, -vjoyState.y) : 0;
        const joyBack = joyActive ? Math.max(0, vjoyState.y) : 0;
        const joySteer = joyActive ? -vjoyState.x : 0;

        const isFpvBack = Boolean(
          skateScene.isFreeFpv && skateScene.isFreeFpv() &&
          skateScene.isBackwardMode && skateScene.isBackwardMode()
        );
        const fwdInput = Math.min(1, Math.max(kbFwd, joyFwd, gp.fwd));
        const backInput = Math.min(1, Math.max(kbBack, joyBack, gp.back));
        const throttle = freeSkateCtrlState.altAuto
          ? 1
          : isFpvBack
            ? backInput
            : fwdInput;
        const braking = freeSkateCtrlState.altAuto
          ? false
          : isFpvBack
            ? Boolean(kbFwd > 0.5 || joyFwd > 0.45 || gp.fwd > 0.45)
            : Boolean(kbBack > 0.5 || joyBack > 0.45 || gp.back > 0.45);
        const rawSteer = THREE.MathUtils.clamp(kbSteer + altSteer + joySteer + gp.steer, -1, 1);
        const steer = isFpvBack ? -rawSteer : rawSteer;

        skateScene.setFreeInput({ throttle, steer, braking });
      }
      const { telemetry } = getMergedTelemetry(now);
      character.update(dt, now, telemetry);
      skateScene.update(dt, now, camera, character, telemetry, musicEngine.getState());
      if (skateScene.isMimicking) {
        document.body.classList.toggle('skate-mimicking', Boolean(skateScene.isFreeSkate() && skateScene.isMimicking()));
      }
      const curSkateTheme = skateScene.getLightingTheme ? skateScene.getLightingTheme() : null;
      if (curSkateTheme) {
        const sig = `${curSkateTheme.key}|${curSkateTheme.label}`;
        if (sig !== lastSkateThemeSig) {
          lastSkateThemeSig = sig;
          syncRideLightButtons(curSkateTheme);
        }
      }
      const curStepSpeed = skateScene.getStepSpeed ? skateScene.getStepSpeed() : null;
      if (curStepSpeed && curStepSpeed.label !== lastSkateStepSig) {
        syncSkateStepButtons(curStepSpeed);
      }
      if (telemetry.activated && now - lastUiProgressSync > 0.16) {
        lastUiProgressSync = now;
        updateNowPlayingProgress(musicEngine.getState(), telemetry);
      }
      if (composer && !lowPowerRender) {
        composer.render();
      } else {
        renderer.render(skateScene.scene, camera);
      }
      scheduleNextFrame();
      return;
    }

    handleKeyboardWalk(dt);

    if (transition.active) {
      transition.progress = Math.min(1, transition.progress + dt / transition.duration);
      const t = transition.progress;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(transition.fromPos, transition.toPos, ease);
      controls.target.lerpVectors(transition.fromTarget, transition.toTarget, ease);
      const nextFov = THREE.MathUtils.lerp(transition.fromFov, transition.toFov, ease);
      if (Math.abs(camera.fov - nextFov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
      if (t >= 1) transition.active = false;
    } else if (state.cameraKey === 'follow' && !state.userInteracting) {
      if (followOrbitFree) {
        const curPos = character.getPosition();
        const dx = curPos.x - prevFollowCharPos.x;
        const dy = curPos.y - prevFollowCharPos.y;
        const dz = curPos.z - prevFollowCharPos.z;
        if (dx !== 0 || dy !== 0 || dz !== 0) {
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
          controls.target.x += dx;
          controls.target.y += dy;
          controls.target.z += dz;
        }
      } else {
        if (wasKeyWalking && !walkingBackward) {
          followYaw = lerpAngle(followYaw, character.getRotationY(), Math.min(1, dt * 2.4));
        }
        const f = getFollowTargetAndPos();
        camera.position.lerp(f.pos, Math.min(1, dt * 3.8));
        controls.target.lerp(f.target, Math.min(1, dt * 5.2));
      }
    } else if (state.cameraKey === 'cinematic' && !state.userInteracting) {
      cinematic.shotElapsed += dt;
      cinematic.moodElapsed += dt;

      if (cinematic.moodElapsed >= cinematic.moodInterval) {
        cinematic.moodElapsed = 0;
        const curIdx = CINEMATIC_MOODS.indexOf(state.moodKey);
        const nextMood = CINEMATIC_MOODS[(curIdx + 1) % CINEMATIC_MOODS.length];
        setMood(nextMood);
      }

      if (cinematic.shotElapsed >= cinematic.shotDuration) {
        advanceCinematicShot({ immediate: false });
      } else {
        const tNorm = Math.min(1, cinematic.shotElapsed / Math.max(0.1, cinematic.shotDuration));
        const pose = getCinematicPose(tNorm);
        const breathX = Math.cos(now * 0.65) * 0.015;
        const breathY = Math.sin(now * 0.85) * 0.010;
        pose.pos.x += breathX;
        pose.pos.y += breathY;
        camera.position.lerp(pose.pos, Math.min(1, dt * 2.8));
        controls.target.lerp(pose.target, Math.min(1, dt * 3.4));
        if (Math.abs(camera.fov - pose.fov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, pose.fov, Math.min(1, dt * 2.2));
          camera.updateProjectionMatrix();
        }
      }
    } else if (state.drift && !state.userInteracting && now - state.lastUserAction > 4.0) {
      camera.position.x += Math.cos(now * 0.34) * 0.00045;
      camera.position.y += Math.sin(now * 0.26) * 0.00018;
    }
    prevFollowCharPos.copy(character.getPosition());

    controls.update();
    clampCamera();

    const telemetry = stepWorld(dt, now);
    if (telemetry.activated && now - lastUiProgressSync > 0.2) {
      lastUiProgressSync = now;
      updateNowPlayingProgress(musicEngine.getState(), telemetry);
    }

    if (composer && !lowPowerRender) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    updateWorldTags();
    scheduleNextFrame();
  }
  scheduleNextFrame();
}

if (document.readyState === 'complete') {
  setTimeout(init, 30);
} else {
  window.addEventListener('load', () => setTimeout(init, 30));
}
