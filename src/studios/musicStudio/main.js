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
import { createConsoleAndGear } from './consoleAndGear.js';
import { createLoungeSpace } from './lounge.js';
import { createMusicLighting } from './lighting.js';

const CAMERA_PRESETS = {
  wide: {
    label: 'Wide',
    pos: [-4.65, 1.92, 3.35],
    target: [0.25, 1.12, -1.55],
    fov: 48,
  },
  console: {
    label: 'Console',
    pos: [-1.55, 1.52, 0.35],
    target: [-1.65, 1.12, -2.15],
    fov: 46,
  },
  lounge: {
    label: 'Lounge',
    pos: [1.35, 1.56, 2.95],
    target: [-2.65, 0.85, 1.55],
    fov: 46,
  },
  booth: {
    label: 'Booth',
    pos: [5.15, 1.62, 0.58],
    target: [2.75, 1.18, -1.85],
    fov: 52,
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
};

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
  if (slowMode) {
    document.body.classList.add('perf-lite');
  }

  renderer.setPixelRatio(slowMode ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
  controls.minDistance = 0.7;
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
  skyline.group.position.x = -1.8; // Offset to sit cleanly outside left wall at x = -5.8
  scene.add(skyline.group);

  const room = createMusicRoom(textures);
  scene.add(room.group);

  const consoleAndGear = createConsoleAndGear(textures, screens, room.materials);
  scene.add(consoleAndGear.group);

  const lounge = createLoungeSpace(textures, room.materials);
  scene.add(lounge.group);

  const lighting = createMusicLighting(scene, room.materials, skyline);

  // Post-processing Composer on hardware GPU; direct ACES render on software WebGL
  let composer = null;
  let bloomPass = null;
  if (!slowMode) {
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType,
      samples: isWebGL2 ? 4 : 0,
    });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.28,
      0.46,
      0.82
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  // App state
  const state = {
    cameraKey: 'wide',
    moodKey: 'midnight',
    isRecording: true,
    haze: true,
    drift: !isSoftwareGL,
    uiHidden: false,
    userInteracting: false,
    lastUserAction: -10,
    shadowRefreshUntil: 0,
  };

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

  function clampCamera() {
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5.45, 5.45);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.38, 3.55);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -3.75, 3.82);
  }

  function renderFrame({ instantLight = false, refreshShadows = false } = {}) {
    const now = performance.now() * 0.001;
    clampCamera();

    screens.update(now, state.isRecording, lighting.getAccentHex());
    room.update(now);
    lighting.update(0.016, now, renderer, instantLight);
    if (refreshShadows || now < state.shadowRefreshUntil) {
      renderer.shadowMap.needsUpdate = true;
    }

    if (composer && !slowMode) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function requestRender({ instantLight = false, refreshShadows = false } = {}) {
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
      renderFrame({ instantLight: inst, refreshShadows: shd });
    });
  }

  function setCamera(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    state.cameraKey = key;
    if (slowMode) {
      transition.active = false;
      camera.position.set(...preset.pos);
      controls.target.set(...preset.target);
      camera.fov = preset.fov;
      camera.updateProjectionMatrix();
      controls.update();
      requestRender();
    } else {
      transition.active = true;
      transition.progress = 0;
      transition.fromPos.copy(camera.position);
      transition.toPos.set(...preset.pos);
      transition.fromTarget.copy(controls.target);
      transition.toTarget.set(...preset.target);
      transition.fromFov = camera.fov;
      transition.toFov = preset.fov;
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
    requestRender();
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
    requestRender();
    syncHUD();
  }

  controls.addEventListener('start', () => {
    transition.active = false;
    state.userInteracting = true;
    state.lastUserAction = performance.now() * 0.001;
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

  // Wire HUD controls
  const camButtons = document.querySelectorAll('[data-cam]');
  const moodButtons = document.querySelectorAll('[data-mood]');
  const btnRec = document.getElementById('btn-rec');
  const btnHaze = document.getElementById('btn-haze');
  const btnDrift = document.getElementById('btn-drift');
  const btnHide = document.getElementById('btn-hide');
  const btnShow = document.getElementById('btn-show');
  const btnMobileDrawer = document.getElementById('btn-drawer');
  const dockEl = document.getElementById('dock');

  function syncHUD() {
    camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === state.cameraKey));
    moodButtons.forEach((b) => b.classList.toggle('active', b.dataset.mood === state.moodKey));
    btnRec.classList.toggle('live', state.isRecording);
    btnRec.querySelector('.onair-text').textContent = state.isRecording ? 'RECORDING' : 'STANDBY';
    btnHaze.classList.toggle('active', state.haze);
    btnDrift.classList.toggle('active', state.drift);
  }

  camButtons.forEach((b) => b.addEventListener('click', () => setCamera(b.dataset.cam)));
  moodButtons.forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  btnRec.addEventListener('click', () => setRecording(!state.isRecording));
  btnHaze.addEventListener('click', () => setHaze(!state.haze));
  btnDrift.addEventListener('click', () => setDrift(!state.drift));
  btnHide.addEventListener('click', () => toggleUI(true));
  btnShow.addEventListener('click', () => toggleUI(false));
  btnMobileDrawer.addEventListener('click', () => {
    dockEl.classList.toggle('open');
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const keys = Object.keys(CAMERA_PRESETS);
    if (e.key >= '1' && e.key <= '6') setCamera(keys[Number(e.key) - 1]);
    else if (e.key.toLowerCase() === 'h') toggleUI();
    else if (e.code === 'Space') {
      e.preventDefault();
      setRecording(!state.isRecording);
    }
  });

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer && !slowMode) {
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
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
    toggleUI,
    getState: () => ({ ...state, slowMode }),
  };

  syncHUD();

  if (slowMode) {
    renderFrame({ instantLight: true, refreshShadows: true });
    return;
  }

  let lastTime = performance.now() * 0.001;
  let prevRafStart = 0;
  let slowFrames = 0;

  function animate() {
    if (slowMode) return;
    const t0 = performance.now();
    if (prevRafStart > 0 && t0 - prevRafStart > 120) {
      slowFrames++;
      if (slowFrames >= 2) {
        slowMode = true;
        document.body.classList.add('perf-lite');
        renderer.setPixelRatio(1);
        renderer.setSize(window.innerWidth, window.innerHeight);
        controls.enableDamping = false;
        state.drift = false;
        syncHUD();
        renderFrame({ instantLight: true, refreshShadows: true });
        return;
      }
    }
    prevRafStart = t0;

    const now = t0 * 0.001;
    const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
    lastTime = now;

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
    } else if (state.drift && !state.userInteracting && now - state.lastUserAction > 4.0) {
      camera.position.x += Math.cos(now * 0.34) * 0.00045;
      camera.position.y += Math.sin(now * 0.26) * 0.00018;
    }

    controls.update();
    clampCamera();

    screens.update(now, state.isRecording, lighting.getAccentHex());
    room.update(now);
    lighting.update(dt, now, renderer, false);
    if (now < state.shadowRefreshUntil) {
      renderer.shadowMap.needsUpdate = true;
    }

    composer.render();
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}

if (document.readyState === 'complete') {
  setTimeout(init, 30);
} else {
  window.addEventListener('load', () => setTimeout(init, 30));
}
