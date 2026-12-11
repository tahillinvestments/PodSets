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
  createFoamTextures,
  createBrushedMetalTextures,
  createBuildingWindowTexture,
  createDynamicScreens,
} from './scene/textures.js';
import { createStudioEnvironment, createSkyline } from './scene/environment.js';
import { createRoom } from './scene/room.js';
import { createHeroSet } from './scene/heroSet.js';
import { createLighting } from './scene/lighting.js';

const CAMERA_PRESETS = {
  wide: {
    label: 'Wide',
    pos: [1.56, 1.54, 3.05],
    target: [-0.28, 1.08, -0.55],
    fov: 45,
  },
  host: {
    label: 'Host POV',
    pos: [0.85, 1.24, 0.72],
    target: [-0.62, 1.02, -0.45],
    fov: 38,
  },
  guest: {
    label: 'Guest POV',
    pos: [-0.88, 1.24, 0.74],
    target: [0.65, 1.02, -0.52],
    fov: 38,
  },
  console: {
    label: 'Console',
    pos: [-0.40, 1.34, -0.64],
    target: [0.06, 0.71, 0.04],
    fov: 36,
  },
  overhead: {
    label: 'Rig',
    pos: [-2.65, 2.75, 2.75],
    target: [0.15, 0.92, -0.42],
    fov: 45,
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
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06080c);

  const camera = new THREE.PerspectiveCamera(
    CAMERA_PRESETS.wide.fov,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(...CAMERA_PRESETS.wide.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...CAMERA_PRESETS.wide.target);
  controls.enableDamping = !slowMode;
  controls.dampingFactor = 0.055;
  controls.minDistance = 0.65;
  controls.maxDistance = 5.4;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.update();

  // Studio PMREM reflection environment
  scene.environment = createStudioEnvironment(renderer);
  scene.environmentIntensity = 0.72;

  // Procedural PBR textures & dynamic live screens
  const textures = {
    concrete: createConcreteTextures(2, 2),
    microcement: createMicrocementTextures(3, 3),
    walnut: createWalnutTextures(1, 1),
    cognacLeather: createLeatherTextures('cognac', 2, 2),
    blackLeather: createLeatherTextures('black', 2, 2),
    rug: createRugTextures(7, 5),
    foam: createFoamTextures(),
    brushedMetal: createBrushedMetalTextures(),
    buildings: [
      createBuildingWindowTexture(101),
      createBuildingWindowTexture(202),
      createBuildingWindowTexture(303),
    ],
  };
  const screens = createDynamicScreens();

  // Assemble scene layers
  const skyline = createSkyline(textures.buildings);
  scene.add(skyline.group);

  const room = createRoom(textures);
  scene.add(room.group);

  const heroSet = createHeroSet(textures, screens);
  scene.add(heroSet.group);

  const lighting = createLighting(scene, room.materials, skyline);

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
      0.22,
      0.48,
      0.88
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  // App state
  const state = {
    cameraKey: 'wide',
    moodKey: 'lateNight',
    isOnAir: true,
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
    duration: 0.9,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    fromFov: 42,
    toFov: 42,
  };

  let pendingRaf = 0;
  let pendingInstantLight = false;
  let pendingShadowRefresh = false;
  let lastSlowOrbitRender = 0;

  function renderFrame({ instantLight = false, refreshShadows = false } = {}) {
    const now = performance.now() * 0.001;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.78, 3.78);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.35, 3.42);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -2.42, 3.78);

    screens.update(now, state.isOnAir);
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

  function setOnAir(val) {
    state.isOnAir = Boolean(val);
    room.setOnAir(state.isOnAir);
    heroSet.setOnAir(state.isOnAir);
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
  const btnOnAir = document.getElementById('btn-onair');
  const btnHaze = document.getElementById('btn-haze');
  const btnDrift = document.getElementById('btn-drift');
  const btnHide = document.getElementById('btn-hide');
  const btnShow = document.getElementById('btn-show');
  const btnMobileDrawer = document.getElementById('btn-drawer');
  const dockEl = document.getElementById('dock');

  function syncHUD() {
    camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === state.cameraKey));
    moodButtons.forEach((b) => b.classList.toggle('active', b.dataset.mood === state.moodKey));
    btnOnAir.classList.toggle('live', state.isOnAir);
    btnOnAir.querySelector('.onair-text').textContent = state.isOnAir ? 'ON AIR' : 'STANDBY';
    btnHaze.classList.toggle('active', state.haze);
    btnDrift.classList.toggle('active', state.drift);
  }

  camButtons.forEach((b) => b.addEventListener('click', () => setCamera(b.dataset.cam)));
  moodButtons.forEach((b) => b.addEventListener('click', () => setMood(b.dataset.mood)));
  btnOnAir.addEventListener('click', () => setOnAir(!state.isOnAir));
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
    if (e.key >= '1' && e.key <= '5') setCamera(keys[Number(e.key) - 1]);
    else if (e.key.toLowerCase() === 'h') toggleUI();
    else if (e.code === 'Space') {
      e.preventDefault();
      setOnAir(!state.isOnAir);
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
    setOnAir,
    setHaze,
    setDrift,
    toggleUI,
    getState: () => ({ ...state, slowMode }),
  };

  syncHUD();

  // Render initial frame cleanly; only continue continuous rAF on hardware GPUs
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
      camera.position.x += Math.cos(now * 0.36) * 0.00042;
      camera.position.y += Math.sin(now * 0.28) * 0.00018;
    }

    controls.update();

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.78, 3.78);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.35, 3.42);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -2.42, 3.78);

    screens.update(now, state.isOnAir);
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
