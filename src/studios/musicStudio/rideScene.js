import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getSharedDracoLoader } from '../../scene/draco.js';

// =============================================================================
// HV-69 RIDE — 1969 Pro-Touring Muscle Coupe (Camaro-inspired restomod)
// Standalone driving scene with endless highway, live dashboard displays,
// smooth cycling time-of-day sky & reflections, and cinematic cut director.
// =============================================================================

const TIME_OF_DAY_CYCLE = [
  {
    key: 'morning',
    label: 'MORNING',
    clock: '07:42 AM',
    exposure: 1.06,
    skyTop: '#2f65a8',
    skyMid: '#8fb5dc',
    skyHorizon: '#f4c79d',
    cloudTint: '#fff0dd',
    sunColor: '#ffd9ad',
    sunDir: [-0.42, 0.24, -0.87],
    sunSize: 0.042,
    starOpacity: 0.0,
    fogColor: '#c9b4a4',
    fogDensity: 0.0046,
    hemiSky: '#a8c8ea',
    hemiGround: '#4a3d31',
    hemiInt: 1.05,
    sunInt: 2.35,
    headlightPow: 0.16,
    lampGlow: 0.12,
    cityGlow: 0.08,
    cabinGlow: 0.45,
    exposureEnv: 1.05,
  },
  {
    key: 'noon',
    label: 'NOON',
    clock: '12:18 PM',
    exposure: 1.02,
    skyTop: '#1c5399',
    skyMid: '#5897d4',
    skyHorizon: '#c5dcf0',
    cloudTint: '#f7fbff',
    sunColor: '#fff6e8',
    sunDir: [0.22, 0.78, -0.58],
    sunSize: 0.036,
    starOpacity: 0.0,
    fogColor: '#9fb9d1',
    fogDensity: 0.0032,
    hemiSky: '#cce3fa',
    hemiGround: '#4a4742',
    hemiInt: 1.25,
    sunInt: 2.95,
    headlightPow: 0.08,
    lampGlow: 0.0,
    cityGlow: 0.02,
    cabinGlow: 0.30,
    exposureEnv: 1.15,
  },
  {
    key: 'dusk',
    label: 'DUSK',
    clock: '06:54 PM',
    exposure: 1.14,
    skyTop: '#23284f',
    skyMid: '#9a4a55',
    skyHorizon: '#f5883e',
    cloudTint: '#ffc288',
    sunColor: '#ffa04d',
    sunDir: [-0.34, 0.13, -0.93],
    sunSize: 0.055,
    starOpacity: 0.12,
    fogColor: '#8c5347',
    fogDensity: 0.0038,
    hemiSky: '#b8766a',
    hemiGround: '#2f2119',
    hemiInt: 0.88,
    sunInt: 2.65,
    headlightPow: 0.62,
    lampGlow: 0.72,
    cityGlow: 0.65,
    cabinGlow: 0.95,
    exposureEnv: 1.05,
  },
  {
    key: 'twilight',
    label: 'TWILIGHT',
    clock: '08:11 PM',
    exposure: 1.10,
    skyTop: '#080c1f',
    skyMid: '#1f234b',
    skyHorizon: '#8a4369',
    cloudTint: '#a66582',
    sunColor: '#d96f90',
    sunDir: [-0.20, 0.03, -0.98],
    sunSize: 0.026,
    starOpacity: 0.62,
    fogColor: '#251e38',
    fogDensity: 0.0058,
    hemiSky: '#3b4378',
    hemiGround: '#130e17',
    hemiInt: 0.42,
    sunInt: 0.78,
    headlightPow: 0.96,
    lampGlow: 0.95,
    cityGlow: 0.92,
    cabinGlow: 1.15,
    exposureEnv: 0.62,
  },
  {
    key: 'midnight',
    label: 'MIDNIGHT',
    clock: '12:47 AM',
    exposure: 1.12,
    skyTop: '#03050c',
    skyMid: '#0a1224',
    skyHorizon: '#1d2740',
    cloudTint: '#2b3957',
    sunColor: '#c8daf5',
    sunDir: [0.34, 0.36, -0.87],
    sunSize: 0.024,
    starOpacity: 1.0,
    fogColor: '#0c1220',
    fogDensity: 0.0052,
    hemiSky: '#283858',
    hemiGround: '#0a0a0e',
    hemiInt: 0.36,
    sunInt: 0.56,
    headlightPow: 1.15,
    lampGlow: 1.0,
    cityGlow: 1.0,
    cabinGlow: 1.32,
    exposureEnv: 0.46,
  },
  {
    key: 'dawn',
    label: 'DAWN',
    clock: '05:56 AM',
    exposure: 1.08,
    skyTop: '#162742',
    skyMid: '#4f5d7e',
    skyHorizon: '#e49d88',
    cloudTint: '#ffd3c4',
    sunColor: '#ffb894',
    sunDir: [-0.28, 0.11, -0.95],
    sunSize: 0.044,
    starOpacity: 0.28,
    fogColor: '#5c5261',
    fogDensity: 0.0055,
    hemiSky: '#6e7b9e',
    hemiGround: '#241e1c',
    hemiInt: 0.68,
    sunInt: 1.45,
    headlightPow: 0.48,
    lampGlow: 0.42,
    cityGlow: 0.36,
    cabinGlow: 0.72,
    exposureEnv: 0.76,
  },
];

// Five dash & interior ambient lighting color schemes (defaults to index 4: Platinum)
const INTERIOR_LIGHT_THEMES = [
  {
    key: 'crimson',
    label: 'Red / Dark',
    swatch: '#e63946',
    dashLed: '#ff2b38',
    dashLedEmissive: '#d91424',
    cabinLight: '#a81924',
    dashGlowLight: '#ff2432',
    primary: '#ff3b3f',
    secondary: '#c81e2b',
    accent: '#ff9a8b',
    gold: '#ff5b57',
    telltale: '#ff6b6b',
    bgTint: 'rgba(28, 6, 10, 0.90)',
    border: 'rgba(255, 59, 63, 0.30)',
    dialBgTop: 'rgba(34, 10, 14, 0.78)',
    dialBgBottom: 'rgba(10, 3, 6, 0.92)',
    eqLow: '#ff1f38',
    eqMid: '#ff5a36',
    eqHigh: '#ffb4a2',
    peak: '#fff0ee',
    bassGlow: 'rgba(255, 32, 52, ',
    ribbonA: ['rgba(220, 28, 46, 0.34)', '#ff4252'],
    ribbonB: ['rgba(255, 92, 64, 0.24)', '#ff7854'],
    ribbonC: ['rgba(255, 196, 180, 0.14)', '#ffc4b8'],
    stitchColor: '#d4262e',
    stitchEmissive: '#5c060a',
  },
  {
    key: 'amber',
    label: 'Amber',
    swatch: '#ffb83a',
    dashLed: '#ffb83a',
    dashLedEmissive: '#ff941a',
    cabinLight: '#ffaa48',
    dashGlowLight: '#ffb84d',
    primary: '#ffb83a',
    secondary: '#f59e0b',
    accent: '#ffe09e',
    gold: '#c8a951',
    telltale: '#ffd26b',
    bgTint: 'rgba(22, 16, 10, 0.90)',
    border: 'rgba(255, 184, 58, 0.30)',
    dialBgTop: 'rgba(32, 22, 10, 0.76)',
    dialBgBottom: 'rgba(10, 7, 4, 0.92)',
    eqLow: '#ff6b1a',
    eqMid: '#ffb83a',
    eqHigh: '#ffe599',
    peak: '#fff9e6',
    bassGlow: 'rgba(255, 174, 42, ',
    ribbonA: ['rgba(255, 140, 26, 0.32)', '#ffa83a'],
    ribbonB: ['rgba(255, 196, 72, 0.24)', '#ffd26b'],
    ribbonC: ['rgba(200, 169, 81, 0.16)', '#f5df9c'],
    stitchColor: '#c88424',
    stitchEmissive: '#4a2804',
  },
  {
    key: 'ice',
    label: 'Ice Cyan',
    swatch: '#38d9f5',
    dashLed: '#38d9f5',
    dashLedEmissive: '#14b8e6',
    cabinLight: '#2896c8',
    dashGlowLight: '#38d9f5',
    primary: '#38d9f5',
    secondary: '#3b82f6',
    accent: '#a5f3fc',
    gold: '#60a5fa',
    telltale: '#38d9f5',
    bgTint: 'rgba(8, 18, 28, 0.90)',
    border: 'rgba(56, 217, 245, 0.30)',
    dialBgTop: 'rgba(12, 28, 46, 0.76)',
    dialBgBottom: 'rgba(4, 9, 16, 0.92)',
    eqLow: '#2563eb',
    eqMid: '#38d9f5',
    eqHigh: '#a5f3fc',
    peak: '#ffffff',
    bassGlow: 'rgba(56, 217, 245, ',
    ribbonA: ['rgba(37, 99, 235, 0.32)', '#60a5fa'],
    ribbonB: ['rgba(56, 217, 245, 0.26)', '#5ce6ff'],
    ribbonC: ['rgba(165, 243, 252, 0.14)', '#b8f7ff'],
    stitchColor: '#1e8eb0',
    stitchEmissive: '#063448',
  },
  {
    key: 'emerald',
    label: 'Emerald',
    swatch: '#10b981',
    dashLed: '#10b981',
    dashLedEmissive: '#059669',
    cabinLight: '#0f7657',
    dashGlowLight: '#10b981',
    primary: '#10b981',
    secondary: '#34d399',
    accent: '#a7f3d0',
    gold: '#fbbf24',
    telltale: '#34d399',
    bgTint: 'rgba(6, 20, 16, 0.90)',
    border: 'rgba(16, 185, 129, 0.30)',
    dialBgTop: 'rgba(8, 30, 22, 0.76)',
    dialBgBottom: 'rgba(3, 10, 8, 0.92)',
    eqLow: '#059669',
    eqMid: '#10b981',
    eqHigh: '#6ee7b7',
    peak: '#ecfdf5',
    bassGlow: 'rgba(16, 185, 129, ',
    ribbonA: ['rgba(5, 150, 105, 0.32)', '#34d399'],
    ribbonB: ['rgba(16, 185, 129, 0.24)', '#6ee7b7'],
    ribbonC: ['rgba(251, 191, 36, 0.14)', '#fde68a'],
    stitchColor: '#0e9166',
    stitchEmissive: '#033826',
  },
  {
    key: 'platinum',
    label: 'Platinum',
    swatch: '#e2e8f0',
    dashLed: '#e2e8f0',
    dashLedEmissive: '#94a3b8',
    cabinLight: '#94a3b8',
    dashGlowLight: '#cbd5e1',
    primary: '#e2e8f0',
    secondary: '#94a3b8',
    accent: '#ffffff',
    gold: '#cbd5e1',
    telltale: '#f1f5f9',
    bgTint: 'rgba(14, 16, 22, 0.92)',
    border: 'rgba(226, 232, 240, 0.28)',
    dialBgTop: 'rgba(24, 28, 36, 0.78)',
    dialBgBottom: 'rgba(8, 10, 14, 0.94)',
    eqLow: '#64748b',
    eqMid: '#cbd5e1',
    eqHigh: '#f8fafc',
    peak: '#ffffff',
    bassGlow: 'rgba(226, 232, 240, ',
    ribbonA: ['rgba(148, 163, 184, 0.28)', '#cbd5e1'],
    ribbonB: ['rgba(226, 232, 240, 0.20)', '#f1f5f9'],
    ribbonC: ['rgba(255, 255, 255, 0.12)', '#ffffff'],
    stitchColor: '#9aa4b2',
    stitchEmissive: '#242933',
  },
];

// Curated music-video cinematic shot list.
// Shot 0 is ALWAYS first-person driver's seat POV and RIDE always opens on it.
const RIDE_SHOTS = [
  // 0: First-Person Driver's Seat POV (anchor shot — frames full panoramic walnut dash + left-hand 12-o'clock grip!)
  {
    id: 'fpv',
    duration: 9.0,
    fov: 66,
    inside: true,
    hideHead: true,
    compute: (t, steer, sway, now) => {
      const microX = Math.sin(now * 0.9) * 0.006;
      const microY = Math.sin(now * 1.4) * 0.004;
      const driftX = THREE.MathUtils.lerp(-0.010, 0.014, t) + microX + steer * 0.035;
      const pos = new THREE.Vector3(-0.33 + driftX, 1.045 + microY, 0.365);
      const target = new THREE.Vector3(
        -0.16 + steer * 1.35 + Math.sin(t * Math.PI) * 0.04 + sway * 0.20,
        0.79 + Math.sin(now * 0.65) * 0.009,
        -5.4
      );
      return { pos, target };
    },
  },
  // 1: Low Front 3/4 Hero Rolling Shot (amber LED halos, cowl hood, red-lip wheels)
  {
    id: 'front34',
    duration: 7.0,
    fov: 40,
    inside: false,
    hideHead: false,
    compute: (t, _steer, _sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(-3.25, -2.55, t),
        THREE.MathUtils.lerp(0.84, 1.04, t),
        THREE.MathUtils.lerp(-5.15, -4.35, t)
      );
      const target = new THREE.Vector3(0.05, 0.56, -0.35);
      return { pos, target };
    },
  },
  // 2: Passenger-Seat Cabin Profile (looking across console & live screen at driver)
  {
    id: 'cabinSide',
    duration: 6.5,
    fov: 48,
    inside: true,
    hideHead: false,
    compute: (t, _steer, _sway, now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(0.56, 0.44, t),
        THREE.MathUtils.lerp(1.00, 1.04, t) + Math.sin(now * 1.1) * 0.005,
        THREE.MathUtils.lerp(0.365, -0.095, t)
      );
      const target = new THREE.Vector3(
        -0.42,
        THREE.MathUtils.lerp(0.96, 0.92, t),
        THREE.MathUtils.lerp(0.125, -0.265, t)
      );
      return { pos, target };
    },
  },
  // 3: Dead-On Side Profile Roller (iconic '69 muscle coupe silhouette)
  {
    id: 'sideProfile',
    duration: 6.8,
    fov: 34,
    inside: false,
    hideHead: false,
    compute: (t, _steer, _sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(5.6, 5.1, t),
        THREE.MathUtils.lerp(0.84, 0.96, t),
        THREE.MathUtils.lerp(-0.55, 0.65, t)
      );
      const target = new THREE.Vector3(0, 0.62, 0.05);
      return { pos, target };
    },
  },
  // 4: Low Rear 3/4 Haunches, Smoked Taillights & Quad Exhaust
  {
    id: 'rear34',
    duration: 7.2,
    fov: 40,
    inside: false,
    hideHead: false,
    compute: (t, _steer, _sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(2.15, 1.45, t),
        THREE.MathUtils.lerp(0.62, 0.88, t),
        THREE.MathUtils.lerp(4.45, 3.85, t)
      );
      const target = new THREE.Vector3(-0.08, 0.62, 0.35);
      return { pos, target };
    },
  },
  // 5: Over-the-Hood Windshield Lookback (gloss cowl reflection + driver silhouette)
  {
    id: 'hoodLookback',
    duration: 6.0,
    fov: 42,
    inside: false,
    hideHead: false,
    compute: (t, _steer, _sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(-0.85, 0.55, t),
        THREE.MathUtils.lerp(1.06, 1.14, t),
        THREE.MathUtils.lerp(-2.55, -2.25, t)
      );
      const target = new THREE.Vector3(-0.22, 0.92, 0.25);
      return { pos, target };
    },
  },
  // 6: Low Asphalt Front-Wheel & Red-Lip Pinstripe Roller
  {
    id: 'wheelLow',
    duration: 5.5,
    fov: 44,
    inside: false,
    hideHead: false,
    compute: (t, _steer, _sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(-1.95, -1.78, t),
        THREE.MathUtils.lerp(0.32, 0.38, t),
        THREE.MathUtils.lerp(-2.45, -1.95, t)
      );
      const target = new THREE.Vector3(-0.82, 0.38, -0.78);
      return { pos, target };
    },
  },
  // 7: High Highway Chase Sweep (open road + sunset/skyline ahead)
  {
    id: 'chaseHigh',
    duration: 7.5,
    fov: 50,
    inside: false,
    hideHead: false,
    compute: (t, _steer, sway, _now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(-1.4, 1.15, t),
        THREE.MathUtils.lerp(2.25, 1.75, t),
        THREE.MathUtils.lerp(6.8, 5.7, t)
      );
      const target = new THREE.Vector3(sway * 0.3, 0.42, -5.0);
      return { pos, target };
    },
  },
  // 8: Intimate Gauge & Steering Wheel Over-Shoulder Glide
  {
    id: 'dashGlide',
    duration: 6.5,
    fov: 52,
    inside: true,
    hideHead: true,
    compute: (t, steer, _sway, now) => {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(-0.18, -0.34, t),
        THREE.MathUtils.lerp(0.96, 1.00, t) + Math.sin(now * 1.2) * 0.004,
        THREE.MathUtils.lerp(0.24, 0.12, t)
      );
      const target = new THREE.Vector3(
        -0.36 + steer * 0.35,
        THREE.MathUtils.lerp(0.76, 0.80, t),
        -1.35
      );
      return { pos, target };
    },
  },
];

function makeCanvasTex(w, h, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 8;
  return t;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#2f65a8') },
      uMidColor: { value: new THREE.Color('#8fb5dc') },
      uHorizonColor: { value: new THREE.Color('#f4c79d') },
      uCloudTint: { value: new THREE.Color('#fff0dd') },
      uSunColor: { value: new THREE.Color('#ffd9ad') },
      uSunDir: { value: new THREE.Vector3(-0.42, 0.24, -0.87).normalize() },
      uSunSize: { value: 0.042 },
      uStarOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uCloudTint;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunSize;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
        col = mix(col, uTopColor, smoothstep(0.18, 0.78, h));

        // Subtle atmospheric haze below horizon
        if (d.y < 0.0) {
          col = mix(uHorizonColor, uTopColor * 0.22, clamp(-d.y * 4.5, 0.0, 1.0));
        }

        // Sun / Moon disc + atmospheric halo (kept below harsh bloom blowout)
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        float halo = pow(sunDot, 12.0) * 0.28 + pow(sunDot, 64.0) * 0.34;
        float disc = smoothstep(1.0 - uSunSize * 0.035, 1.0 - uSunSize * 0.012, sunDot);
        col += uSunColor * (halo + disc * 0.92) * smoothstep(-0.04, 0.06, d.y);

        // Soft drifting layered clouds
        if (d.y > 0.03) {
          vec2 uv = d.xz / (d.y + 0.16) * 0.9 + vec2(uTime * 0.008, uTime * 0.022);
          float cl = fbm(uv);
          float cloudMask = smoothstep(0.48, 0.78, cl) * smoothstep(0.03, 0.20, d.y) * smoothstep(0.95, 0.38, d.y);
          float sunLit = 0.55 + 0.45 * pow(sunDot, 3.0);
          col = mix(col, uCloudTint * sunLit, cloudMask * 0.42);
        }

        // Crisp pinpoint twinkling stars (smooth radial falloff — zero chunky square pixels!)
        if (uStarOpacity > 0.01 && d.y > 0.04) {
          vec2 sg = d.xz / (d.y + 0.35) * 185.0;
          vec2 cell = floor(sg);
          vec2 f = fract(sg) - 0.5;
          float rnd = hash(cell);
          if (rnd > 0.988) {
            float dist = length(f);
            float core = smoothstep(0.24, 0.03, dist);
            float tw = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 120.0);
            col += vec3(0.95, 0.97, 1.0) * core * tw * uStarOpacity * smoothstep(0.04, 0.24, d.y) * 1.35;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createRoadTextures() {
  const albedo = makeCanvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      // Base charcoal asphalt
      ctx.fillStyle = '#1b1d22';
      ctx.fillRect(0, 0, w, h);

      // Fine asphalt aggregate grain
      for (let i = 0; i < 42000; i++) {
        const x = (i * 73) % w;
        const y = (i * 197 + Math.floor(i / 14) * 31) % h;
        const v = 20 + ((i * 29) % 24);
        ctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.42)`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Darker smooth tire wear tracks per lane
      const lanes = [0.22, 0.40, 0.60, 0.78];
      for (const lx of lanes) {
        const g1 = ctx.createLinearGradient(w * (lx - 0.06), 0, w * (lx + 0.06), 0);
        g1.addColorStop(0, 'rgba(0,0,0,0)');
        g1.addColorStop(0.5, 'rgba(5,6,8,0.38)');
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(w * (lx - 0.06), 0, w * 0.12, h);
      }

      // Paved shoulder aprons
      ctx.fillStyle = 'rgba(38, 36, 33, 0.65)';
      ctx.fillRect(0, 0, w * 0.08, h);
      ctx.fillRect(w * 0.92, 0, w * 0.08, h);

      // Crisp white outer shoulder lines
      ctx.fillStyle = 'rgba(225, 224, 218, 0.85)';
      ctx.fillRect(w * 0.085, 0, w * 0.011, h);
      ctx.fillRect(w * 0.904, 0, w * 0.011, h);

      // Subtle double amber-yellow center highway line
      ctx.fillStyle = 'rgba(228, 174, 62, 0.88)';
      ctx.fillRect(w * 0.487, 0, w * 0.008, h);
      ctx.fillRect(w * 0.505, 0, w * 0.008, h);

      // Dashed white lane dividers (left & right carriageways)
      ctx.fillStyle = 'rgba(222, 224, 228, 0.82)';
      const dashCount = 4;
      const step = h / dashCount;
      for (let i = 0; i < dashCount; i++) {
        const y0 = i * step + step * 0.18;
        ctx.fillRect(w * 0.292, y0, w * 0.009, step * 0.42);
        ctx.fillRect(w * 0.699, y0, w * 0.009, step * 0.42);
      }
    },
    { repeatX: 1, repeatY: 18, srgb: true }
  );

  const rough = makeCanvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#9e9e9e';
      ctx.fillRect(0, 0, w, h);
      // Tire tracks slightly glossier for sexy sunset/streetlamp road reflections
      const lanes = [0.22, 0.40, 0.60, 0.78];
      for (const lx of lanes) {
        const g = ctx.createLinearGradient(w * (lx - 0.06), 0, w * (lx + 0.06), 0);
        g.addColorStop(0, 'rgba(90,90,90,0)');
        g.addColorStop(0.5, 'rgba(55,55,55,0.68)');
        g.addColorStop(1, 'rgba(90,90,90,0)');
        ctx.fillStyle = g;
        ctx.fillRect(w * (lx - 0.06), 0, w * 0.12, h);
      }
      for (let i = 0; i < 8000; i++) {
        const x = (i * 53) % w;
        const y = (i * 131) % h;
        const v = 115 + ((i * 19) % 80);
        ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    { repeatX: 1, repeatY: 18, srgb: false }
  );

  return { albedo, rough };
}

function createTireTreadTexture() {
  return makeCanvasTex(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#141518';
      ctx.fillRect(0, 0, w, h);
      // Aggressive V-shaped directional performance tread grooves
      ctx.strokeStyle = '#07080a';
      ctx.lineWidth = 10;
      for (let y = -32; y < h + 64; y += 32) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5, y);
        ctx.lineTo(w * 0.04, y + 36);
        ctx.moveTo(w * 0.5, y);
        ctx.lineTo(w * 0.96, y + 36);
        ctx.stroke();
      }
      // Circumferential rain channels
      ctx.fillStyle = '#060708';
      ctx.fillRect(w * 0.28, 0, 10, h);
      ctx.fillRect(w * 0.48, 0, 8, h);
      ctx.fillRect(w * 0.68, 0, 10, h);
    },
    { repeatX: 1, repeatY: 3, srgb: true }
  );
}

function createPlateTexture(text = 'HV-69') {
  return makeCanvasTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#0b0c10';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c89a60';
      ctx.lineWidth = 10;
      roundRect(ctx, 14, 14, w - 28, h - 28, 22);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 128px "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = '#e8eaee';
      ctx.fillText(text, w / 2, h / 2 + 6);
    },
    { srgb: true }
  );
}

function createEmblemTexture(text = 'HV') {
  return makeCanvasTex(
    256,
    96,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 74px "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = '#e4e8ef';
      ctx.strokeStyle = '#c9a355';
      ctx.lineWidth = 4;
      ctx.strokeText(text, w / 2, h / 2 + 2);
      ctx.fillText(text, w / 2, h / 2 + 2);
    },
    { srgb: true }
  );
}

function createGrilleTexture() {
  return makeCanvasTex(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#040507';
      ctx.fillRect(0, 0, w, h);
      // Classic 1969 Camaro horizontal slat grille
      for (let y = 10; y < h; y += 16) {
        ctx.fillStyle = '#181a20';
        ctx.fillRect(0, y, w, 5);
        ctx.fillStyle = '#2d313a';
        ctx.fillRect(0, y, w, 1.5);
      }
      // Subtle vertical backing ribs
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      for (let x = 24; x < w; x += 64) {
        ctx.fillRect(x, 0, 6, h);
      }
    },
    { srgb: true }
  );
}

function createLightPoolTexture() {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255, 200, 118, 0.92)');
      g.addColorStop(0.35, 'rgba(255, 162, 74, 0.36)');
      g.addColorStop(1, 'rgba(255, 130, 48, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { srgb: true }
  );
}

// Live dual-pod instrument cluster canvas
function createGaugeCluster() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function drawGauge(cx, cy, r, frac, valueStr, unitStr, accent) {
    // Bezel
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    // Active arc
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * THREE.MathUtils.clamp(frac, 0, 1)));
    ctx.stroke();

    // Tick marks
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (0.78 + (1.44 * i) / 8);
      const r0 = r - 12;
      const r1 = r - 4;
      ctx.strokeStyle = i >= 7 ? '#ef4444' : 'rgba(240,242,248,0.55)';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Needle
    const na = Math.PI * (0.78 + 1.44 * THREE.MathUtils.clamp(frac, 0, 1));
    ctx.strokeStyle = '#ff4b3e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * (r - 14), cy + Math.sin(na) * (r - 14));
    ctx.stroke();

    ctx.fillStyle = '#0f1218';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3efe8';
    ctx.font = '800 28px ui-monospace, Menlo, monospace';
    ctx.fillText(valueStr, cx, cy + 36);
    ctx.fillStyle = 'rgba(200,206,218,0.68)';
    ctx.font = '700 11px ui-monospace, Menlo, monospace';
    ctx.fillText(unitStr, cx, cy + 52);
  }

  function update(mph, rpmK, clockText, todLabel, beatLevel, theme = INTERIOR_LIGHT_THEMES[0]) {
    ctx.fillStyle = '#06080c';
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle brushed top hairline
    ctx.fillStyle = theme.border;
    ctx.fillRect(28, 6, c.width - 56, 2);

    drawGauge(136, 92, 66, mph / 140, String(Math.round(mph)), 'MPH', theme.primary);
    drawGauge(376, 92, 66, rpmK / 8.0, rpmK.toFixed(1), 'RPM ×1K', theme.secondary);

    // Center readout
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.primary;
    ctx.font = '700 14px ui-monospace, Menlo, monospace';
    ctx.fillText(todLabel, c.width / 2, 58);
    ctx.fillStyle = '#eef2f6';
    ctx.font = '800 20px ui-monospace, Menlo, monospace';
    ctx.fillText(clockText, c.width / 2, 86);
    ctx.fillStyle = 'rgba(180,192,208,0.65)';
    ctx.font = '700 12px ui-monospace, Menlo, monospace';
    ctx.fillText('HV-69 · 4TH', c.width / 2, 108);

    // Audio boost bar
    const bw = 66;
    const bh = 6;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, c.width / 2 - bw / 2, 126, bw, bh, 3);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    roundRect(ctx, c.width / 2 - bw / 2, 126, bw * THREE.MathUtils.clamp(beatLevel, 0.08, 1), bh, 3);
    ctx.fill();

    tex.needsUpdate = true;
  }

  return { tex, update };
}

// Live center infotainment screen showing track + reactive segmented EQ
function createHeadUnitScreen() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const bars = 24;
  const barLevels = new Float32Array(bars);
  const barPeaks = new Float32Array(bars);

  function update(time, title, bpm, todLabel, telemetry, theme = INTERIOR_LIGHT_THEMES[0]) {
    const playing = Boolean(telemetry?.playing);
    const beat = playing ? telemetry?.beatPulse || 0 : 0;
    const sub = playing ? telemetry?.sub || 0 : 0;

    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#0c0e14');
    g.addColorStop(1, '#050609');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    // Beat-reactive ambient bass bloom behind EQ
    if (beat > 0.02 || sub > 0.05) {
      const bloom = ctx.createRadialGradient(c.width * 0.5, 224, 16, c.width * 0.5, 200, 260);
      const alpha = Math.min(0.42, 0.08 + beat * 0.24 + sub * 0.14);
      bloom.addColorStop(0, `${theme.bassGlow}${alpha.toFixed(3)})`);
      bloom.addColorStop(1, `${theme.bassGlow}0)`);
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 90, c.width, c.height - 90);
    }

    // Hairline header
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(20, 48);
    ctx.lineTo(c.width - 20, 48);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = theme.primary;
    ctx.font = '800 18px ui-monospace, Menlo, monospace';
    ctx.fillText('HV-69  DRIVE', 24, 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9aa8ba';
    ctx.font = '700 16px ui-monospace, Menlo, monospace';
    ctx.fillText(`${todLabel}${bpm ? ` · ${bpm} BPM` : ''}`, c.width - 24, 34);

    // Track title (clean fit)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4f0e8';
    ctx.font = '700 28px "Helvetica Neue", Arial, sans-serif';
    const clean = (title || '∞ Beats — Night Highway').slice(0, 30);
    ctx.fillText(clean, 24, 94);

    ctx.fillStyle = playing ? theme.accent : '#8590a2';
    ctx.font = '700 14px ui-monospace, Menlo, monospace';
    ctx.fillText(playing ? 'PLAYING · LIVE EQ' : 'CRUISING · STANDBY', 24, 120);

    // Live 24-bar segmented LED EQ spectrum with peak-hold caps
    const x0 = 24;
    const areaW = c.width - 48;
    const gap = 4;
    const bw = (areaW - gap * (bars - 1)) / bars;
    const baseY = 230;
    const maxH = 92;
    const segCount = 12;
    const segGap = 2;
    const segH = (maxH - segGap * (segCount - 1)) / segCount;

    const barGrad = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
    barGrad.addColorStop(0, theme.eqHigh);
    barGrad.addColorStop(0.45, theme.eqMid);
    barGrad.addColorStop(1, theme.eqLow);

    for (let i = 0; i < bars; i++) {
      let target = 0.08 + 0.11 * Math.abs(Math.sin(time * 2.4 + i * 0.45));
      if (playing && telemetry?.bands24) {
        const raw = telemetry.bands24[i] || 0;
        const punch = Math.pow(Math.max(0, raw), 0.76) * (1.0 + beat * 0.48);
        const bassWeight = i < 6 ? 1.15 : i > 17 ? 1.12 : 1.0;
        target = Math.max(0.06, Math.min(1.0, punch * bassWeight));
      }
      // Snappy attack, smooth release
      const prev = barLevels[i];
      const lvl = target > prev ? prev * 0.22 + target * 0.78 : prev * 0.68 + target * 0.32;
      barLevels[i] = lvl;
      if (lvl >= barPeaks[i]) {
        barPeaks[i] = lvl;
      } else {
        barPeaks[i] = Math.max(lvl, barPeaks[i] - 0.028);
      }

      const activeSegs = Math.max(1, Math.round(lvl * segCount));
      const bx = x0 + i * (bw + gap);
      for (let s = 0; s < segCount; s++) {
        const sy = baseY - (s + 1) * segH - s * segGap;
        ctx.fillStyle = s < activeSegs ? barGrad : 'rgba(255, 255, 255, 0.045)';
        ctx.fillRect(bx, sy, bw, segH);
      }
      // Glowing peak-hold cap
      const peakSeg = Math.min(segCount - 1, Math.max(0, Math.round(barPeaks[i] * segCount) - 1));
      const py = baseY - (peakSeg + 1) * segH - peakSeg * segGap;
      ctx.fillStyle = theme.peak;
      ctx.fillRect(bx, py, bw, Math.max(2, segH * 0.55));
    }

    tex.needsUpdate = true;
  }

  return { tex, update };
}

// Edge-to-Edge Pill-Shaped Panoramic OLED Dashboard Display (1536x256, luxury restomod cluster)
function createPanoramicDashDisplay() {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 256;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.flipY = false;

  const panoBars = 48;
  const panoLevels = new Float32Array(panoBars);
  const panoPeaks = new Float32Array(panoBars);

  function drawSegmentedRing(cx, cy, r, frac, valueStr, unitStr, subStr, colorA, colorB, isTach = false, theme = INTERIOR_LIGHT_THEMES[0]) {
    // Deep recessed dial face gradient
    const dialBg = ctx.createRadialGradient(cx, cy - 8, 8, cx, cy, r + 14);
    dialBg.addColorStop(0, theme.dialBgTop);
    dialBg.addColorStop(0.75, theme.dialBgBottom);
    dialBg.addColorStop(1, 'rgba(2, 4, 8, 0.98)');
    ctx.fillStyle = dialBg;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
    ctx.fill();

    // Brushed outer metallic hairline bezel
    ctx.strokeStyle = 'rgba(195, 212, 232, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 11, 0, Math.PI * 2);
    ctx.stroke();

    // Fine precision radial ticks (40 ticks, redline zone on tach 6.5k-8k RPM)
    const startA = Math.PI * 0.74;
    const sweepA = Math.PI * 1.52;
    const ticks = 40;
    const clampedFrac = THREE.MathUtils.clamp(frac, 0, 1);
    for (let i = 0; i <= ticks; i++) {
      const f = i / ticks;
      const a = startA + f * sweepA;
      const major = i % 5 === 0;
      const inRed = isTach && f >= 0.80;
      const active = f <= clampedFrac;
      const r0 = major ? r - 14 : r - 8;
      const r1 = r + 1;
      ctx.strokeStyle = inRed
        ? active ? '#ff3b30' : 'rgba(255, 68, 56, 0.45)'
        : active
        ? f > 0.65 ? colorB : colorA
        : 'rgba(140, 165, 195, 0.22)';
      ctx.lineWidth = major ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();

      // Major dial numbers (clean motorsport typography)
      if (major && i < ticks + 1) {
        const rn = r - 26;
        const label = isTach ? String(i / 5) : String(Math.round((f * 140) / 10) * 10);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = inRed ? '#ff6a5e' : 'rgba(210, 224, 240, 0.62)';
        ctx.font = '700 10px ui-monospace, Menlo, monospace';
        ctx.fillText(label, cx + Math.cos(a) * rn, cy + Math.sin(a) * rn);
      }
    }

    // Smooth luminous active sweep arc
    ctx.strokeStyle = isTach && clampedFrac > 0.80 ? '#ff3b30' : colorA;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, startA, startA + sweepA * Math.max(0.02, clampedFrac));
    ctx.stroke();

    // Precision needle sweeping cleanly around rim
    const na = startA + sweepA * clampedFrac;
    ctx.strokeStyle = '#ff4b3e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(na) * (r - 20), cy + Math.sin(na) * (r - 20));
    ctx.lineTo(cx + Math.cos(na) * (r + 2), cy + Math.sin(na) * (r + 2));
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Crisp digital readout
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5f8fc';
    ctx.font = '800 44px ui-monospace, Menlo, monospace';
    ctx.fillText(valueStr, cx, cy + 12);
    ctx.fillStyle = isTach ? theme.gold : colorA;
    ctx.font = '700 13px ui-monospace, Menlo, monospace';
    ctx.fillText(unitStr, cx, cy + 32);
    if (subStr) {
      ctx.fillStyle = 'rgba(195, 206, 222, 0.68)';
      ctx.font = '700 11px ui-monospace, Menlo, monospace';
      ctx.fillText(subStr, cx, cy - 26);
    }
  }

  function drawMicroGauge(x, y, w, label, frac, color) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(180, 194, 212, 0.72)';
    ctx.font = '700 10px ui-monospace, Menlo, monospace';
    ctx.fillText(label, x, y - 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, x, y, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w * THREE.MathUtils.clamp(frac, 0.08, 1), 5, 2.5);
    ctx.fill();
  }

  function drawCenterTelemetry(cx, cy, todLabel, clockText, steer, theme = INTERIOR_LIGHT_THEMES[0]) {
    // Subtle perspective highway lane guide lines
    const laneG = ctx.createLinearGradient(cx, cy - 60, cx, cy + 70);
    laneG.addColorStop(0, `${theme.bassGlow}0.02)`);
    laneG.addColorStop(0.6, `${theme.bassGlow}0.38)`);
    laneG.addColorStop(1, `${theme.bassGlow}0.78)`);
    ctx.strokeStyle = laneG;
    ctx.lineWidth = 2;
    const shift = (steer || 0) * 16;
    ctx.beginPath();
    ctx.moveTo(cx - 22 + shift, cy - 42);
    ctx.lineTo(cx - 70, cy + 56);
    ctx.moveTo(cx + 22 + shift, cy - 42);
    ctx.lineTo(cx + 70, cy + 56);
    ctx.stroke();

    // Top clock & time-of-day badge + subtle automotive telltales
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.primary;
    ctx.font = '700 12px ui-monospace, Menlo, monospace';
    ctx.fillText(`${todLabel} · ${clockText}`, cx, 34);

    // Subtle status telltales row (low-beam headlights, cruise set, traction)
    ctx.fillStyle = theme.telltale;
    ctx.font = '700 11px ui-monospace, Menlo, monospace';
    ctx.fillText('LIGHTS ON   ·   CRUISE   ·   SPORT', cx, 56);

    // Refined minimalist HV-69 top-down / rear silhouette wireframe
    const carY = cy + 8;
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 38, carY + 18);
    ctx.lineTo(cx - 36, carY - 8);
    ctx.lineTo(cx - 24, carY - 24);
    ctx.lineTo(cx + 24, carY - 24);
    ctx.lineTo(cx + 36, carY - 8);
    ctx.lineTo(cx + 38, carY + 18);
    ctx.closePath();
    ctx.fillStyle = 'rgba(18, 20, 26, 0.90)';
    ctx.fill();
    ctx.stroke();

    // Twin headlight halos on icon
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx - 24, carY + 4, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 24, carY + 4, 5, 0, Math.PI * 2);
    ctx.stroke();

    // Realistic micro vehicle vitals (TEMP / OIL / FUEL)
    drawMicroGauge(cx - 82, 186, 48, 'TEMP', 0.52, theme.accent);
    drawMicroGauge(cx - 24, 186, 48, 'OIL', 0.72, theme.secondary);
    drawMicroGauge(cx + 34, 186, 48, 'FUEL', 0.68, theme.primary);

    // Crisp digital odometer & drive mode
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(210, 224, 240, 0.76)';
    ctx.font = '700 12px ui-monospace, Menlo, monospace';
    ctx.fillText('ODO 004,269 MI  ·  4TH', cx, 222);
  }

  function drawAudioWavePanel(time, telemetry, title, bpm, theme = INTERIOR_LIGHT_THEMES[0]) {
    // Combined panoramic media module: track info on top, high-energy reactive EQ below
    const x0 = 738;
    const y0 = 24;
    const w = 758;
    const h = 208;
    const padX = 22;

    const playing = Boolean(telemetry?.playing);
    const rms = playing ? telemetry.rms || 0.28 : 0.16;
    const beat = playing ? telemetry.beatPulse || 0 : 0;
    const sub = playing ? telemetry.sub || 0 : 0;
    const energy = Math.min(1, rms * 0.6 + beat * 0.75 + sub * 0.45);

    ctx.fillStyle = theme.bgTint;
    ctx.strokeStyle = playing && beat > 0.35 ? theme.primary : theme.border;
    ctx.lineWidth = playing ? 1.5 + beat * 1.4 : 1.5;
    roundRect(ctx, x0, y0, w, h, 14);
    ctx.fill();
    ctx.stroke();

    // Bass-reactive radial bloom pulsing behind the EQ spectrum
    const glowCx = x0 + w * 0.5;
    const glowCy = y0 + h - 42;
    const glowR = 240 + energy * 180;
    const bassGlow = ctx.createRadialGradient(glowCx, glowCy, 12, glowCx, glowCy, glowR);
    const glowAlpha = playing ? Math.min(0.46, 0.08 + beat * 0.24 + sub * 0.18) : 0.06;
    bassGlow.addColorStop(0, `${theme.bassGlow}${glowAlpha.toFixed(3)})`);
    bassGlow.addColorStop(0.55, `${theme.bassGlow}${(glowAlpha * 0.32).toFixed(3)})`);
    bassGlow.addColorStop(1, `${theme.bassGlow}0)`);
    ctx.save();
    roundRect(ctx, x0, y0, w, h, 14);
    ctx.clip();
    ctx.fillStyle = bassGlow;
    ctx.fillRect(x0, y0, w, h);

    // ── Top half: pulsing HV emblem + status/BPM + full-width track title ──
    const badgeX = x0 + padX;
    const badgeY = y0 + 16;
    const badgeSize = 56;
    const artGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeSize, badgeY + badgeSize);
    artGrad.addColorStop(0, 'rgba(34, 38, 46, 0.96)');
    artGrad.addColorStop(1, 'rgba(10, 12, 16, 0.98)');
    ctx.fillStyle = artGrad;
    ctx.strokeStyle = playing && beat > 0.28 ? theme.peak : theme.primary;
    ctx.lineWidth = playing ? 1.5 + beat * 1.8 : 1.5;
    roundRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.primary;
    ctx.font = '800 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('HV', badgeX + badgeSize / 2, badgeY + 36);

    const textX = badgeX + badgeSize + 18;
    const metaRight = x0 + w - padX;
    ctx.textAlign = 'left';
    ctx.fillStyle = playing ? theme.accent : '#8ea2bc';
    ctx.font = '700 12px ui-monospace, Menlo, monospace';
    ctx.fillText(playing ? 'LIVE AUDIO · REACTIVE EQ' : 'STUDIO AUDIO · STANDBY', textX, badgeY + 19);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.primary;
    ctx.font = '700 12px ui-monospace, Menlo, monospace';
    ctx.fillText(bpm ? `${bpm} BPM  ·  ${theme.label.toUpperCase()}` : `HV-69  ·  ${theme.label.toUpperCase()}`, metaRight, badgeY + 19);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f5f7fa';
    ctx.font = '700 24px "Helvetica Neue", Arial, sans-serif';
    const rawTitle = String(title || '∞ Beats — Night Highway').trim();
    const maxTitleW = w - padX * 2 - badgeSize - 18;
    let displayTitle = rawTitle;
    if (ctx.measureText(displayTitle).width > maxTitleW) {
      while (displayTitle.length > 4 && ctx.measureText(displayTitle + '…').width > maxTitleW) {
        displayTitle = displayTitle.slice(0, -1);
      }
      displayTitle = displayTitle.trimEnd() + '…';
    }
    ctx.fillText(displayTitle, textX, badgeY + 48);

    // Beat-reactive hairline divider separating track info from EQ visualizer
    const eqTop = y0 + 82;
    ctx.strokeStyle = playing ? theme.border : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = playing ? 1 + beat * 1.2 : 1;
    ctx.beginPath();
    ctx.moveTo(x0 + padX, eqTop);
    ctx.lineTo(x0 + w - padX, eqTop);
    ctx.stroke();

    // ── Bottom half: mirrored floor reflection + sweeping wave ribbons + 48-bar LED matrix EQ ──
    const eqX = x0 + padX;
    const eqW = w - padX * 2;
    const eqBaseY = y0 + h - 22;
    const eqMaxH = eqBaseY - (eqTop + 8);
    const reflMaxH = 16;

    // Subtle horizontal reference lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 1.0]) {
      const gy = eqBaseY - eqMaxH * frac;
      ctx.beginPath();
      ctx.moveTo(eqX, gy);
      ctx.lineTo(eqX + eqW, gy);
      ctx.stroke();
    }

    // Layered audio-reactive wave ribbons behind bars
    const layers = [
      { col: theme.ribbonA[0], stroke: theme.ribbonA[1], phase: 0.0, amp: 0.72 },
      { col: theme.ribbonB[0], stroke: theme.ribbonB[1], phase: 1.5, amp: 0.90 },
      { col: theme.ribbonC[0], stroke: theme.ribbonC[1], phase: 2.9, amp: 0.56 },
    ];
    for (const lay of layers) {
      ctx.beginPath();
      ctx.moveTo(eqX, eqBaseY);
      const pts = 48;
      for (let i = 0; i <= pts; i++) {
        const frac = i / pts;
        const px = eqX + frac * eqW;
        const env = 0.25 + 0.75 * Math.sin(frac * Math.PI);
        const bandIdx = Math.min(23, Math.floor(frac * 24));
        const band = playing && telemetry?.bands24
          ? Math.pow(Math.max(0, telemetry.bands24[bandIdx] || 0), 0.78) * (1 + beat * 0.35)
          : 0.14 * Math.sin(frac * 9.0 + time * 1.6) + 0.15;
        const wave =
          Math.sin(frac * 10.0 + time * 3.0 + lay.phase) * 0.32 +
          Math.cos(frac * 16.0 - time * 2.1 + lay.phase) * 0.18;
        const rh = env * (8 + (rms * 0.42 + band * 0.92) * eqMaxH * lay.amp) * (0.78 + 0.22 * wave);
        ctx.lineTo(px, eqBaseY - Math.max(3, Math.min(eqMaxH, rh)));
      }
      ctx.lineTo(eqX + eqW, eqBaseY);
      ctx.closePath();
      ctx.fillStyle = lay.col;
      ctx.fill();
      ctx.strokeStyle = lay.stroke;
      ctx.lineWidth = 1.6 + beat * 0.8;
      ctx.stroke();
    }

    // 48-bar high-density segmented LED matrix EQ with peak-hold caps & bass-boosted dynamic curve
    const step = eqW / panoBars;
    const barW = Math.max(6, step - 4.5);
    const segCount = 14;
    const segGap = 2;
    const segH = (eqMaxH - segGap * (segCount - 1)) / segCount;

    const ledGrad = ctx.createLinearGradient(0, eqBaseY - eqMaxH, 0, eqBaseY);
    ledGrad.addColorStop(0, theme.eqHigh);
    ledGrad.addColorStop(0.45, theme.eqMid);
    ledGrad.addColorStop(1, theme.eqLow);

    for (let i = 0; i < panoBars; i++) {
      // Symmetrical bass-forward curve or full left-to-right spectrum blend
      const frac = i / (panoBars - 1);
      const bandIdx = Math.min(23, Math.floor(frac * 24));
      const mirrorIdx = Math.min(23, Math.floor(Math.abs(frac - 0.5) * 2 * 23));
      let target = 0.08 + 0.10 * Math.abs(Math.sin(time * 2.3 + i * 0.34));
      if (playing && telemetry?.bands24) {
        const direct = telemetry.bands24[bandIdx] || 0;
        const mirror = telemetry.bands24[mirrorIdx] || 0;
        const raw = direct * 0.65 + mirror * 0.35;
        const bassBoost = Math.abs(frac - 0.5) < 0.22 ? 1.18 + sub * 0.35 : 1.05;
        const punch = Math.pow(Math.max(0, raw), 0.72) * (1.0 + beat * 0.52) * bassBoost;
        target = Math.max(0.06, Math.min(1.0, punch));
      }

      const prev = panoLevels[i];
      const lvl = target > prev ? prev * 0.18 + target * 0.82 : prev * 0.64 + target * 0.36;
      panoLevels[i] = lvl;

      if (lvl >= panoPeaks[i]) {
        panoPeaks[i] = lvl;
      } else {
        panoPeaks[i] = Math.max(lvl, panoPeaks[i] - 0.032);
      }

      const bx = eqX + i * step + 1.5;
      const activeSegs = Math.max(1, Math.round(lvl * segCount));
      for (let s = 0; s < segCount; s++) {
        const sy = eqBaseY - (s + 1) * segH - s * segGap;
        if (s < activeSegs) {
          ctx.fillStyle = ledGrad;
          ctx.fillRect(bx, sy, barW, segH);
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
          ctx.fillRect(bx, sy, barW, segH);
        }
      }

      // Bright peak-hold cap
      const peakIdx = Math.min(segCount - 1, Math.max(0, Math.round(panoPeaks[i] * segCount) - 1));
      const peakY = eqBaseY - (peakIdx + 1) * segH - peakIdx * segGap;
      ctx.fillStyle = theme.peak;
      ctx.fillRect(bx, peakY, barW, Math.max(2.5, segH * 0.55));

      // Subtle mirrored OLED reflection below baseline
      const reflH = Math.max(2, lvl * reflMaxH);
      ctx.fillStyle = `${theme.bassGlow}${(0.16 + lvl * 0.24).toFixed(3)})`;
      ctx.fillRect(bx, eqBaseY + 3, barW, reflH);
    }

    // Crisp glowing baseline
    ctx.fillStyle = theme.primary;
    ctx.fillRect(eqX, eqBaseY + 1, eqW, playing ? 1.5 + beat * 1.2 : 1);
    ctx.restore();
  }

  function update(time, mph, rpmK, clockText, todLabel, title, bpm, steer, telemetry, theme = INTERIOR_LIGHT_THEMES[0]) {
    // Deep anti-reflective obsidian OLED background
    const bg = ctx.createLinearGradient(0, 0, c.width, 0);
    bg.addColorStop(0, '#040305');
    bg.addColorStop(0.45, '#09070c');
    bg.addColorStop(1, '#040305');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle glass top/bottom metallic hairline edge tinted to active lighting scheme
    ctx.fillStyle = theme.border;
    ctx.fillRect(28, 4, c.width - 56, 2);
    ctx.fillRect(28, c.height - 6, c.width - 56, 2);

    // Left Driver Cluster: Speedo Dial + Center Telemetry + Tachometer Dial (with redline!)
    drawSegmentedRing(156, 130, 82, mph / 140, String(Math.round(mph)), 'MPH', 'DRIVE', theme.primary, theme.secondary, false, theme);
    drawCenterTelemetry(362, 122, todLabel, clockText, steer, theme);
    drawSegmentedRing(564, 130, 82, rpmK / 8.0, rpmK.toFixed(1), 'RPM ×1K', 'V8 · SPORT', theme.accent, theme.primary, true, theme);

    // Hairline divider separating driver binnacle from panoramic media zone
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(690, 28);
    ctx.lineTo(690, c.height - 28);
    ctx.stroke();

    drawAudioWavePanel(time, telemetry, title, bpm, theme);

    // Subtle OLED glass anti-glare vignette
    const vig = ctx.createLinearGradient(0, 0, 0, c.height);
    vig.addColorStop(0, 'rgba(255,255,255,0.035)');
    vig.addColorStop(0.25, 'rgba(255,255,255,0.0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, c.width, c.height);

    tex.needsUpdate = true;
  }

  return { tex, update };
}

function buildDeepDishWheel({ radius, width, tireTex, isRear = false }) {
  const wheelGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  wheelGroup.add(spinGroup);

  // Tire tread band
  const tireMat = new THREE.MeshStandardMaterial({
    map: tireTex,
    color: '#1b1d22',
    roughness: 0.84,
    metalness: 0.05,
  });
  const sidewallMat = new THREE.MeshStandardMaterial({
    color: '#121317',
    roughness: 0.72,
    metalness: 0.08,
  });
  const tireCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 32, 1, true),
    tireMat
  );
  tireCyl.rotation.z = Math.PI / 2;
  tireCyl.castShadow = true;
  spinGroup.add(tireCyl);

  const innerR = radius * 0.72;
  const sideGeo = new THREE.RingGeometry(innerR, radius, 32);
  const outerSide = new THREE.Mesh(sideGeo, sidewallMat);
  outerSide.rotation.y = Math.PI / 2;
  outerSide.position.x = width * 0.5;
  spinGroup.add(outerSide);

  const innerSide = new THREE.Mesh(sideGeo, sidewallMat);
  innerSide.rotation.y = -Math.PI / 2;
  innerSide.position.x = -width * 0.5;
  spinGroup.add(innerSide);

  // Deep-dish gloss-black barrel
  const barrelMat = new THREE.MeshStandardMaterial({
    color: '#0d0e12',
    roughness: 0.16,
    metalness: 0.88,
  });
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR, innerR, width * 0.92, 32, 1, true),
    barrelMat
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.material.side = THREE.DoubleSide;
  spinGroup.add(barrel);

  // Signature crimson-red circular outer rim pinstripe!
  const redLipMat = new THREE.MeshStandardMaterial({
    color: '#e62222',
    emissive: '#5e0808',
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.45,
  });
  const redRing = new THREE.Mesh(
    new THREE.TorusGeometry(innerR + 0.004, 0.009, 10, 40),
    redLipMat
  );
  redRing.rotation.y = Math.PI / 2;
  redRing.position.x = width * 0.485;
  spinGroup.add(redRing);

  // Concave satin-black multi-spoke center (5 twin-spoke pairs = 10 spokes)
  const spokeMat = new THREE.MeshStandardMaterial({
    color: '#17191f',
    roughness: 0.30,
    metalness: 0.84,
  });
  const dishInset = isRear ? 0.068 : 0.044;
  const spokeX = width * 0.5 - dishInset - 0.02;
  for (let i = 0; i < 5; i++) {
    const baseAngle = (i / 5) * Math.PI * 2;
    for (const off of [-0.14, 0.14]) {
      const a = baseAngle + off;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, innerR * 0.84, 0.018),
        spokeMat
      );
      const midR = innerR * 0.48;
      spoke.position.set(spokeX, Math.cos(a) * midR, Math.sin(a) * midR);
      spoke.rotation.x = -a;
      spoke.rotation.z = isRear ? -0.18 : -0.12;
      spinGroup.add(spoke);
    }
  }

  // Center hub cap + chrome lugs
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.064, 0.04, 18),
    barrelMat
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = spokeX - 0.01;
  spinGroup.add(hub);

  const capLogo = new THREE.Mesh(
    new THREE.CircleGeometry(0.024, 16),
    redLipMat
  );
  capLogo.rotation.y = Math.PI / 2;
  capLogo.position.x = spokeX + 0.012;
  spinGroup.add(capLogo);

  // Non-spinning brake rotor + red caliper tucked behind spokes
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 0.68, innerR * 0.68, 0.024, 24),
    new THREE.MeshStandardMaterial({ color: '#454952', roughness: 0.42, metalness: 0.88 })
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = spokeX - 0.068;
  wheelGroup.add(rotor);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.115, 0.068),
    redLipMat
  );
  caliper.position.set(spokeX - 0.062, 0.045, isRear ? 0.12 : -0.12);
  wheelGroup.add(caliper);

  return { group: wheelGroup, spinGroup };
}

function buildCamaroHV69() {
  const car = new THREE.Group();
  car.name = 'HV69_CamaroRestomod';

  // Signature materials — mirror-gloss jet-black clearcoat + matte aero accents
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: '#101218',
    metalness: 0.78,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 1.85,
  });

  const satinAero = new THREE.MeshStandardMaterial({
    color: '#111216',
    metalness: 0.35,
    roughness: 0.46,
    envMapIntensity: 0.75,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#d8dde6',
    metalness: 0.96,
    roughness: 0.12,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#06080d',
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.35,
  });

  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: '#090c12',
    metalness: 0.12,
    roughness: 0.05,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 1.15,
  });

  const haloMat = new THREE.MeshStandardMaterial({
    color: '#ffd26b',
    emissive: '#ffaa1d',
    emissiveIntensity: 3.2,
    roughness: 0.18,
  });

  const fogHaloMat = new THREE.MeshStandardMaterial({
    color: '#ffd26b',
    emissive: '#ff9d16',
    emissiveIntensity: 2.6,
    roughness: 0.18,
  });

  const tailRedMat = new THREE.MeshStandardMaterial({
    color: '#ff2b2b',
    emissive: '#d81616',
    emissiveIntensity: 2.6,
    roughness: 0.18,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: '#131418',
    roughness: 0.62,
    metalness: 0.08,
  });

  const alcantaraMat = new THREE.MeshStandardMaterial({
    color: '#0e0f13',
    roughness: 0.92,
    metalness: 0.02,
  });

  const stitchRedMat = new THREE.MeshStandardMaterial({
    color: '#cc2424',
    emissive: '#3a0606',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#2b1b12',
    roughness: 0.36,
    metalness: 0.08,
  });

  const dashLedMat = new THREE.MeshStandardMaterial({
    color: INTERIOR_LIGHT_THEMES[0].dashLed,
    emissive: INTERIOR_LIGHT_THEMES[0].dashLedEmissive,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  // ── 1. Lower Chassis / Floorpan / Rocker Skirts ───────────────────────────
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 4.18), satinAero);
  floor.position.set(0, 0.175, 0.02);
  floor.castShadow = true;
  floor.receiveShadow = true;
  car.add(floor);

  for (const s of [-1, 1]) {
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 2.38), satinAero);
    rocker.position.set(s * 0.895, 0.19, -0.02);
    car.add(rocker);
  }

  // ── 2. Front Clip (Long '69 Hood + Sculpted Fenders + Cowl Induction) ──────
  // Main nose-to-cowl core (stops before cabin so interior is open!)
  const engineCore = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 1.78), bodyPaint);
  engineCore.position.set(0, 0.49, -1.46);
  engineCore.castShadow = true;
  car.add(engineCore);

  // Subtle sculpted hood sheet sloping gently toward front nose
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.78), bodyPaint);
  hoodBase.position.set(0, 0.785, -1.44);
  hoodBase.rotation.x = 0.032;
  hoodBase.castShadow = true;
  car.add(hoodBase);

  // Iconic 1969 Cowl-Induction Raised Center Power Dome (visible from driver POV!)
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.39, 0);
  cowlShape.lineTo(0.39, 0);
  cowlShape.lineTo(0.30, 0.062);
  cowlShape.lineTo(-0.30, 0.062);
  cowlShape.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelSize: 0.014,
    bevelThickness: 0.018,
    bevelSegments: 2,
  });
  const cowlMesh = new THREE.Mesh(cowlGeo, satinAero);
  cowlMesh.position.set(0, 0.79, -2.14);
  cowlMesh.rotation.x = 0.018;
  cowlMesh.castShadow = true;
  car.add(cowlMesh);

  // Subtle red pin accent along cowl rear lip & twin hood pins near nose
  for (const s of [-1, 1]) {
    const pinPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.008, 14),
      chromeMat
    );
    pinPlate.position.set(s * 0.48, 0.79, -2.16);
    car.add(pinPlate);
    const pinPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.024, 8),
      stitchRedMat
    );
    pinPost.position.set(s * 0.48, 0.802, -2.16);
    car.add(pinPost);
  }

  // Sculpted front fenders (crisp horizontal 1969 Camaro crease)
  for (const s of [-1, 1]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.50, 1.80), bodyPaint);
    fender.position.set(s * 0.855, 0.54, -1.44);
    fender.rotation.z = -s * 0.06;
    fender.castShadow = true;
    car.add(fender);

    // Subtle lip crease flare above front wheel arch
    const frontFlare = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.90), bodyPaint);
    frontFlare.position.set(s * 0.938, 0.71, -1.38);
    car.add(frontFlare);

    // Wheel arch dark cutout shadow drum
    const archDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 0.28, 22),
      new THREE.MeshBasicMaterial({ color: '#030406' })
    );
    archDrum.rotation.z = Math.PI / 2;
    archDrum.position.set(s * 0.76, 0.345, -1.38);
    car.add(archDrum);
  }

  // ── 3. Front Fascia: Recessed Grille, Amber Halo Headlights, Splitter ─────
  const grilleRecess = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.25),
    new THREE.MeshStandardMaterial({ map: createGrilleTexture(), roughness: 0.45, metalness: 0.55 })
  );
  grilleRecess.position.set(0, 0.545, -2.356);
  grilleRecess.rotation.y = Math.PI;
  car.add(grilleRecess);

  // Subtle recessed chrome grille frame
  const grilleFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.025, 0.06), bodyPaint);
  grilleFrameTop.position.set(0, 0.68, -2.345);
  car.add(grilleFrameTop);

  // Slim tucked body-color front bumper
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.095, 0.14), bodyPaint);
  frontBumper.position.set(0, 0.39, -2.37);
  frontBumper.castShadow = true;
  car.add(frontBumper);

  // Lower valance + front chin splitter with side winglets
  const frontValance = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 0.16), satinAero);
  frontValance.position.set(0, 0.27, -2.32);
  car.add(frontValance);

  const chinSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.028, 0.28), satinAero);
  chinSplitter.position.set(0, 0.155, -2.41);
  chinSplitter.castShadow = true;
  car.add(chinSplitter);
  for (const s of [-1, 1]) {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.095, 0.26), satinAero);
    winglet.position.set(s * 0.96, 0.195, -2.40);
    car.add(winglet);
  }

  // Front HV badge on passenger side of grille
  const badgeTex = createEmblemTexture('HV');
  const frontBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.07),
    new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
  );
  frontBadge.position.set(0.46, 0.54, -2.362);
  frontBadge.rotation.y = Math.PI;
  car.add(frontBadge);

  // Front plate HV-69
  const plateTex = createPlateTexture('HV-69');
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.32, metalness: 0.3 });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.015), plateMat);
  frontPlate.position.set(0, 0.255, -2.412);
  car.add(frontPlate);

  // Iconic round amber LED halo headlights & lower fog halos
  for (const s of [-1, 1]) {
    // Dark projector bucket
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.06, 24),
      new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.2, metalness: 0.8 })
    );
    bucket.rotation.x = Math.PI / 2;
    bucket.position.set(s * 0.64, 0.545, -2.34);
    car.add(bucket);

    // Bright amber halo ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.011, 12, 32), haloMat);
    ring.position.set(s * 0.64, 0.545, -2.372);
    car.add(ring);

    // Inner projector lens
    const lens = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 1.5 })
    );
    lens.scale.z = 0.35;
    lens.position.set(s * 0.64, 0.545, -2.362);
    car.add(lens);

    // Lower amber LED fog halo ring flanking front plate
    const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 10, 24), fogHaloMat);
    fogRing.position.set(s * 0.29, 0.265, -2.405);
    car.add(fogRing);
  }

  // Soft forward-only Fresnel headlight beam shader (zero hard cone edges or backward glare)
  const makeHeadlightBeamMat = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color('#ffcb7a') },
        uOpacity: { value: 0.08 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          // vUv.y = 0 at narrow tip (headlight), 1 at wide far end
          float edge = pow(abs(dot(vNormalView, vViewDir)), 2.4);
          float axial = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
          float a = edge * axial * uOpacity;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    });
  const headlightBeams = [];
  for (const s of [-1, 1]) {
    // Open-ended cone with apex (+Y) pointing toward headlight (+Z), wide base (-Y) pointing down road (-Z)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 1.35, 11.5, 24, 1, true),
      makeHeadlightBeamMat()
    );
    beam.rotation.x = Math.PI / 2 - 0.05; // local +Y (narrow tip) -> +Z (headlight), local -Y (wide end) -> -Z (road ahead)
    beam.position.set(s * 0.64, 0.38, -8.15);
    car.add(beam);
    headlightBeams.push(beam);
  }

  // Ground headlight wash pool projected directly on asphalt ahead
  const poolTex = createLightPoolTexture();
  const roadHeadlightPool = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 16.0),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      color: '#ffcb7c',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  roadHeadlightPool.rotation.x = -Math.PI / 2;
  roadHeadlightPool.position.set(0, 0.015, -9.2);
  car.add(roadHeadlightPool);

  // ── 4. Rear Clip, Wide Coke-Bottle Haunches, Ducktail & Quad Exhaust ──────
  const rearCore = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.60, 1.56), bodyPaint);
  rearCore.position.set(0, 0.51, 1.54);
  rearCore.castShadow = true;
  car.add(rearCore);

  // Rear decklid tapering down subtly
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 1.24), bodyPaint);
  deck.position.set(0, 0.815, 1.66);
  deck.rotation.x = -0.04;
  car.add(deck);

  // Widebody muscular 1969 Camaro rear haunches
  for (const s of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 1.58), bodyPaint);
    haunch.position.set(s * 0.90, 0.56, 1.52);
    haunch.rotation.z = s * 0.05;
    haunch.castShadow = true;
    car.add(haunch);

    const rearArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.34, 22),
      new THREE.MeshBasicMaterial({ color: '#030406' })
    );
    rearArch.rotation.z = Math.PI / 2;
    rearArch.position.set(s * 0.78, 0.365, 1.36);
    car.add(rearArch);

    // Side door outer skins (hollow cabin inside!)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.54, 1.36), bodyPaint);
    door.position.set(s * 0.89, 0.515, 0.10);
    door.castShadow = true;
    car.add(door);

    // Crisp beltline crease molding along door & quarter
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 4.35), bodyPaint);
    crease.position.set(s * 0.935, 0.76, 0.02);
    car.add(crease);
  }

  // Tall angular matte-black Ducktail Spoiler across rear decklid
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.19, 0.065), satinAero);
  spoiler.position.set(0, 0.89, 2.26);
  spoiler.rotation.x = 0.52;
  spoiler.castShadow = true;
  car.add(spoiler);

  // Rear tail panel + classic 3-segment smoked red LED taillights!
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.095, 0.14), bodyPaint);
  rearBumper.position.set(0, 0.41, 2.34);
  car.add(rearBumper);

  for (const s of [-1, 1]) {
    // Smoked bezel backing
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.115, 0.03), satinAero);
    bezel.position.set(s * 0.54, 0.65, 2.322);
    car.add(bezel);
    // 3 glowing horizontal red LED bars per side
    for (let k = -1; k <= 1; k++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.064, 0.022), tailRedMat);
      seg.position.set(s * 0.54 + k * 0.165, 0.65, 2.338);
      car.add(seg);
    }
  }

  // Rear HV-69 emblem + license plate
  const rearBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.20, 0.075),
    new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
  );
  rearBadge.position.set(0, 0.655, 2.338);
  car.add(rearBadge);

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.015), plateMat);
  rearPlate.position.set(0, 0.31, 2.345);
  car.add(rearPlate);

  // Quad polished chrome rounded-rectangular exhaust tips
  for (const s of [-1, 1]) {
    for (const off of [-0.072, 0.072]) {
      const tipOuter = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.066, 0.18), chromeMat);
      tipOuter.position.set(s * 0.52 + off, 0.215, 2.32);
      car.add(tipOuter);
      const tipHole = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 0.044, 0.03),
        new THREE.MeshBasicMaterial({ color: '#050507' })
      );
      tipHole.position.set(s * 0.52 + off, 0.215, 2.405);
      car.add(tipHole);
    }
  }

  // ── 5. Pillarless Fastback Greenhouse (Roof, Thin A/C Pillars, Glass) ─────
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.048, 1.18), bodyPaint);
  roof.position.set(0, 1.258, 0.38);
  roof.castShadow = true;
  car.add(roof);

  // Subtle headliner inside roof (dark Alcantara)
  const headliner = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.12), alcantaraMat);
  headliner.rotation.x = Math.PI / 2;
  headliner.position.set(0, 1.232, 0.38);
  car.add(headliner);

  // Thin sleek A-pillars & sculpted 1969 fastback C-pillar sail panels (zero floating gaps!)
  const sailShape = new THREE.Shape();
  // Local XY mapped onto world (Z, Y) after rotating Y = +PI/2 (or -PI/2)
  // Remember rotation.y = -PI/2 maps local +X -> world +Z, local +Y -> world +Y
  sailShape.moveTo(0.56, 0.0);    // front bottom corner at beltline (z = 0.56, y = 0.80)
  sailShape.lineTo(1.52, 0.0);    // rear tail edge at decklid (z = 1.52, y = 0.80)
  sailShape.lineTo(0.96, 0.458);  // rear top edge meeting roof (z = 0.96, y = 1.258)
  sailShape.lineTo(0.68, 0.458);  // front edge of C-pillar at roof (z = 0.68, y = 1.258)
  sailShape.closePath();
  const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });

  // Side window glass cleanly fitted between A-pillar and C-pillar!
  // With rotation.y = -PI/2, local +X -> world +Z
  const sideGlassShape = new THREE.Shape();
  sideGlassShape.moveTo(-0.56, 0.0);  // base of A-pillar
  sideGlassShape.lineTo(0.58, 0.0);   // base of C-pillar
  sideGlassShape.lineTo(0.69, 0.445); // top of C-pillar meeting roof
  sideGlassShape.lineTo(-0.20, 0.445);// top of A-pillar meeting roof
  sideGlassShape.closePath();
  const sideGlassGeo = new THREE.ShapeGeometry(sideGlassShape);

  for (const s of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.62, 0.062), bodyPaint);
    aPillar.position.set(s * 0.725, 1.03, -0.39);
    aPillar.rotation.x = 0.66;
    aPillar.rotation.z = s * 0.16;
    car.add(aPillar);

    // Solid sculpted fastback C-pillar sail panel
    const sail = new THREE.Mesh(sailGeo, bodyPaint);
    sail.rotation.y = -Math.PI / 2; // local +X -> world +Z, local +Z (extrude depth) -> world -X
    sail.position.set(s * 0.745 + (s < 0 ? 0.042 : 0.042), 0.795, 0);
    sail.castShadow = true;
    car.add(sail);

    // Roof drip rail molding connecting A-pillar to C-pillar cleanly
    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.042, 1.24), satinAero);
    roofRail.position.set(s * 0.725, 1.252, 0.39);
    car.add(roofRail);

    // Compact black aerodynamic side mirrors
    const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.045), satinAero);
    mirrorStem.position.set(s * 0.94, 0.825, -0.34);
    car.add(mirrorStem);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.078, 0.065), bodyPaint);
    mirrorHead.position.set(s * 1.005, 0.84, -0.34);
    mirrorHead.rotation.y = s * 0.18;
    car.add(mirrorHead);
    const mirrorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.118, 0.058),
      new THREE.MeshStandardMaterial({ color: '#9eb6d4', metalness: 0.96, roughness: 0.08 })
    );
    mirrorGlass.position.set(s * 1.005, 0.84, -0.305);
    car.add(mirrorGlass);

    // Side window smoked glass fitted flush between A- and C-pillars
    const sideGlass = new THREE.Mesh(sideGlassGeo, glassMat);
    sideGlass.rotation.y = -Math.PI / 2;
    sideGlass.position.set(s * 0.765, 0.795, 0);
    car.add(sideGlass);
  }

  // Windshield (raked smoothly; opacity dynamically lowered in interior cuts!)
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.68), windshieldMat);
  windshield.position.set(0, 1.028, -0.415);
  windshield.rotation.x = -0.92;
  car.add(windshield);

  // Rear fastback window (flush between roof rear edge z=0.96,y=1.258 and decklid z=1.52,y=0.80)
  const rearWindow = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.72), glassMat);
  rearWindow.position.set(0, 1.028, 1.24);
  rearWindow.rotation.x = -0.88;
  car.add(rearWindow);

  // Interior rear-view mirror hanging at top-center windshield
  const rvmStem = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.045, 0.014), satinAero);
  rvmStem.position.set(0, 1.22, -0.22);
  car.add(rvmStem);
  const rvmBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.042, 0.022), satinAero);
  rvmBody.position.set(0, 1.19, -0.21);
  car.add(rvmBody);

  // ── 6. Detailed Pro-Touring Interior (Crafted for Driver's Seat POV!) ─────
  // Center transmission tunnel & leather armrest console
  const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 1.48), leatherMat);
  tunnel.position.set(0, 0.34, 0.04);
  car.add(tunnel);

  const consoleLid = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.52), alcantaraMat);
  consoleLid.position.set(0, 0.50, 0.38);
  car.add(consoleLid);

  // Red contrast stitch along console edges
  for (const s of [-1, 1]) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.50), stitchRedMat);
    seam.position.set(s * 0.095, 0.526, 0.38);
    car.add(seam);
  }

  // Billet & black leather pistol-grip shifter
  const shifterBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 0.065, 12), alcantaraMat);
  shifterBoot.position.set(0, 0.505, -0.14);
  car.add(shifterBoot);
  const shifterShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 10), chromeMat);
  shifterShaft.position.set(0, 0.57, -0.14);
  shifterShaft.rotation.x = 0.14;
  car.add(shifterShaft);
  const shifterKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), leatherMat);
  shifterKnob.position.set(0, 0.64, -0.13);
  car.add(shifterKnob);

  // Dual bolstered black leather bucket seats
  for (const sx of [-0.39, 0.39]) {
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.50), leatherMat);
    seatCushion.position.set(sx, 0.30, 0.16);
    car.add(seatCushion);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.64, 0.10), leatherMat);
    seatBack.position.set(sx, 0.62, 0.42);
    seatBack.rotation.x = -0.22;
    car.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.085), alcantaraMat);
    headrest.position.set(sx, 0.99, 0.495);
    headrest.rotation.x = -0.18;
    car.add(headrest);
    // Subtle crimson bolster accent
    for (const bs of [-1, 1]) {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.54, 0.14), leatherMat);
      bolster.position.set(sx + bs * 0.21, 0.58, 0.38);
      bolster.rotation.x = -0.22;
      car.add(bolster);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.44, 0.012), stitchRedMat);
      stripe.position.set(sx + bs * 0.18, 0.60, 0.31);
      stripe.rotation.x = -0.22;
      car.add(stripe);
    }
  }

  // Sweeping Dual-Cowl Dashboard
  const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.44), leatherMat);
  dashBase.position.set(0, 0.72, -0.58);
  car.add(dashBase);

  const dashWalnut = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.025), walnutMat);
  dashWalnut.position.set(0, 0.71, -0.352);
  car.add(dashWalnut);

  // Beat-reactive ambient LED dash strip
  const dashLed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.01, 0.014), dashLedMat);
  dashLed.position.set(0, 0.684, -0.348);
  car.add(dashLed);

  // Instrument cluster hood over driver gauges
  const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.20), alcantaraMat);
  clusterHood.position.set(-0.39, 0.875, -0.49);
  car.add(clusterHood);

  // Live Gauge Cluster Canvas Screen
  const gaugeCluster = createGaugeCluster();
  const gaugePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.40, 0.135),
    new THREE.MeshBasicMaterial({ map: gaugeCluster.tex })
  );
  gaugePlane.position.set(-0.39, 0.785, -0.356);
  gaugePlane.rotation.x = -0.10;
  car.add(gaugePlane);

  // Live Center Console Infotainment Display (song title + live EQ!)
  const headUnit = createHeadUnitScreen();
  const headUnitBezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.175, 0.024), satinAero);
  headUnitBezel.position.set(0, 0.655, -0.352);
  headUnitBezel.rotation.x = -0.14;
  car.add(headUnitBezel);
  const headUnitPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.285, 0.142),
    new THREE.MeshBasicMaterial({ map: headUnit.tex })
  );
  headUnitPlane.position.set(0, 0.655, -0.338);
  headUnitPlane.rotation.x = -0.14;
  car.add(headUnitPlane);

  // Steering Column + Deep-Dish 3-Spoke Sport Steering Wheel (with red 12 o'clock!)
  const steerCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, 0.28, 12),
    satinAero
  );
  steerCol.rotation.x = Math.PI / 2 - 0.26;
  steerCol.position.set(-0.39, 0.71, -0.32);
  car.add(steerCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.39, 0.745, -0.205);
  steeringWheel.rotation.x = -0.26;
  car.add(steeringWheel);

  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 12, 32), alcantaraMat);
  steeringWheel.add(wheelRim);

  // Signature red 12-o'clock motorsport stripe on wheel rim
  const topStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.0205, 10, 8, 0.22),
    stitchRedMat
  );
  topStripe.rotation.z = Math.PI / 2 - 0.11;
  steeringWheel.add(topStripe);

  // 3 brushed-dark spokes + horn center cap
  const spokeMat = new THREE.MeshStandardMaterial({ color: '#383d46', metalness: 0.85, roughness: 0.30 });
  const swSpokeL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.032, 0.012), spokeMat);
  swSpokeL.position.set(-0.08, -0.015, -0.01);
  swSpokeL.rotation.z = 0.12;
  steeringWheel.add(swSpokeL);
  const swSpokeR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.032, 0.012), spokeMat);
  swSpokeR.position.set(0.08, -0.015, -0.01);
  swSpokeR.rotation.z = -0.12;
  steeringWheel.add(swSpokeR);
  const swSpokeB = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.145, 0.012), spokeMat);
  swSpokeB.position.set(0, -0.082, -0.01);
  steeringWheel.add(swSpokeB);

  const hornCap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.028, 18), leatherMat);
  hornCap.rotation.x = Math.PI / 2;
  hornCap.position.z = 0.008;
  steeringWheel.add(hornCap);
  const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.003, 8, 24), haloMat);
  hornRing.position.z = 0.023;
  steeringWheel.add(hornRing);

  // Subtle cabin ambient glow lights (default to Red / Dark to match the car; tight radius so nothing bleeds under the floorpan!)
  const cabinLight = new THREE.PointLight(INTERIOR_LIGHT_THEMES[0].cabinLight, 0.72, 1.85, 1.9);
  cabinLight.position.set(-0.22, 1.04, -0.14);
  car.add(cabinLight);

  const dashGlowLight = new THREE.PointLight(INTERIOR_LIGHT_THEMES[0].dashGlowLight, 0.34, 1.15, 2.0);
  dashGlowLight.position.set(-0.08, 0.82, -0.24);
  car.add(dashGlowLight);

  // ── 7. Staggered Deep-Dish Black Wheels with Red Outer Lip Pinstripe ──────
  const tireTex = createTireTreadTexture();
  const frontWheelR = 0.345;
  const rearWheelR = 0.365;

  const wFL = buildDeepDishWheel({ radius: frontWheelR, width: 0.245, tireTex, isRear: false });
  wFL.group.position.set(-0.865, frontWheelR, -1.38);
  wFL.group.rotation.y = Math.PI; // flip outer lip outward to -X
  car.add(wFL.group);

  const wFR = buildDeepDishWheel({ radius: frontWheelR, width: 0.245, tireTex, isRear: false });
  wFR.group.position.set(0.865, frontWheelR, -1.38);
  car.add(wFR.group);

  const wRL = buildDeepDishWheel({ radius: rearWheelR, width: 0.315, tireTex, isRear: true });
  wRL.group.position.set(-0.875, rearWheelR, 1.36);
  wRL.group.rotation.y = Math.PI;
  wRL.group.rotation.z = 0.032; // subtle aggressive negative camber
  car.add(wRL.group);

  const wRR = buildDeepDishWheel({ radius: rearWheelR, width: 0.315, tireTex, isRear: true });
  wRR.group.position.set(0.875, rearWheelR, 1.36);
  wRR.group.rotation.z = -0.032;
  car.add(wRR.group);

  // Driver mount point — seats the character cleanly inside the left bucket seat facing -Z
  const driverSeatMount = new THREE.Group();
  driverSeatMount.position.set(-0.39, 0.0, 0.16);
  driverSeatMount.rotation.y = Math.PI;
  car.add(driverSeatMount);

  return {
    group: car,
    driverSeatMount,
    steeringWheel,
    wheels: { fl: wFL, fr: wFR, rl: wRL, rr: wRR, frontR: frontWheelR, rearR: rearWheelR },
    mats: {
      glassMat,
      windshieldMat,
      haloMat,
      fogHaloMat,
      tailRedMat,
      dashLedMat,
      stitchRedMat,
      roadHeadlightPoolMat: roadHeadlightPool.material,
    },
    headlightBeams,
    cabinLight,
    dashGlowLight,
    gaugeCluster,
    headUnit,
  };
}

export function createRideScene(renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#c9b4a4', 0.0046);

  // Sky dome (also mirrored into a tiny sky-only scene for crisp dynamic PMREM reflections!)
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = createSkyMaterial();
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const envScene = new THREE.Scene();
  const envSkyMat = skyMat.clone();
  const envSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(40, 20, 12), envSkyMat);
  envScene.add(envSkyMesh);
  const envGround = new THREE.Mesh(
    new THREE.CircleGeometry(40, 20),
    new THREE.MeshBasicMaterial({ color: '#1b1d22' })
  );
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -2;
  envScene.add(envGround);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let currentEnvRT = null;
  let lastEnvUpdate = -999;

  function refreshEnvReflections(force = false, now = 0) {
    if (!force && now - lastEnvUpdate < 0.45) return;
    lastEnvUpdate = now;
    envSkyMat.uniforms.uTopColor.value.copy(skyMat.uniforms.uTopColor.value);
    envSkyMat.uniforms.uMidColor.value.copy(skyMat.uniforms.uMidColor.value);
    envSkyMat.uniforms.uHorizonColor.value.copy(skyMat.uniforms.uHorizonColor.value);
    envSkyMat.uniforms.uCloudTint.value.copy(skyMat.uniforms.uCloudTint.value);
    envSkyMat.uniforms.uSunColor.value.copy(skyMat.uniforms.uSunColor.value);
    envSkyMat.uniforms.uSunDir.value.copy(skyMat.uniforms.uSunDir.value);
    envSkyMat.uniforms.uSunSize.value = skyMat.uniforms.uSunSize.value;
    envSkyMat.uniforms.uStarOpacity.value = skyMat.uniforms.uStarOpacity.value;
    const nextRT = pmrem.fromScene(envScene, 0.04);
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = nextRT;
    scene.environment = nextRT.texture;
  }

  // Lighting
  const hemiLight = new THREE.HemisphereLight('#a8c8ea', '#4a3d31', 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffd9ad', 2.35);
  sunLight.position.set(-28, 18, -56);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 120;
  sunLight.shadow.camera.left = -10;
  sunLight.shadow.camera.right = 10;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -10;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Subtle warm rim lights to sculpt the black body cleanly without blue underglow
  const rearRim = new THREE.DirectionalLight('#9ab0d4', 0.42);
  rearRim.position.set(12, 8, 18);
  scene.add(rearRim);
  const sideFill = new THREE.DirectionalLight('#ffbe88', 0.42);
  sideFill.position.set(22, 6, -4);
  scene.add(sideFill);
  const sideFillL = new THREE.DirectionalLight('#d4b496', 0.34);
  sideFillL.position.set(-22, 6, 4);
  scene.add(sideFillL);

  // ── Highway Asphalt + Ground Verges ───────────────────────────────────────
  const { albedo: roadAlbedo, rough: roadRough } = createRoadTextures();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadAlbedo,
    roughnessMap: roadRough,
    roughness: 0.96,
    metalness: 0.03,
    envMapIntensity: 0.35,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 360), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -90;
  road.receiveShadow = true;
  scene.add(road);

  // Endless desert/coastal terrain verges flanking highway
  const groundMat = new THREE.MeshStandardMaterial({
    color: '#1b1d1c',
    roughness: 0.96,
    metalness: 0.02,
  });
  for (const s of [-1, 1]) {
    const verge = new THREE.Mesh(new THREE.PlaneGeometry(190, 380), groundMat);
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(s * 104, -0.02, -90);
    verge.receiveShadow = true;
    scene.add(verge);
  }

  // Scrolling Guardrails & Repeating Streetlamps + Road Pools + Roadside Trees
  const LOOP_LEN = 260;
  const LAMP_SPACING = 26;
  const lampCount = Math.floor(LOOP_LEN / LAMP_SPACING);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#3b4048', metalness: 0.85, roughness: 0.35 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#ffe0a8',
    emissive: '#ffaa44',
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  const lampPoolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture(),
    color: '#ffaa52',
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const guardRailMat = new THREE.MeshStandardMaterial({ color: '#555c66', metalness: 0.78, roughness: 0.4 });
  const scrollingLamps = [];
  for (let i = 0; i < lampCount; i++) {
    const zBase = -210 + i * LAMP_SPACING;
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 8), poleMat);
      pole.position.y = 3.4;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.11), poleMat);
      arm.position.set(-s * 1.15, 6.65, 0);
      g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.24), lampBulbMat);
      head.position.set(-s * 2.15, 6.56, 0);
      g.add(head);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 14.0), lampPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(-s * 3.4, 0.012, 0);
      g.add(pool);
      g.position.set(s * 10.2, 0, zBase);
      scene.add(g);
      scrollingLamps.push(g);
    }
  }

  // Upgraded Concrete Jersey Barriers + Glowing Cat's-Eye Lane Reflectors + Overhead Highway Gantries!
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#383c44', roughness: 0.88, metalness: 0.05 });
  const railSpan = 360;
  for (const s of [-1, 1]) {
    // Low sloped concrete Jersey barrier wall
    const jersey = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, railSpan), concreteMat);
    jersey.position.set(s * 9.55, 0.39, -90);
    scene.add(jersey);
    // Brushed steel upper top rail
    const railBeam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, railSpan), guardRailMat);
    railBeam.position.set(s * 9.30, 0.86, -90);
    scene.add(railBeam);
  }
  const railPosts = [];
  const catEyeMat = new THREE.MeshBasicMaterial({ color: '#ffbe44' });
  const whiteEyeMat = new THREE.MeshBasicMaterial({ color: '#d8eeff' });
  for (let i = 0; i < 36; i++) {
    const zBase = -220 + i * 7.2;
    // Glowing cat's-eye road studs down the center double-yellow & outer lane dividers!
    const studC = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.18), catEyeMat);
    studC.position.set(0, 0.012, zBase);
    scene.add(studC);
    railPosts.push(studC);
    for (const lx of [-3.75, 3.75]) {
      const studL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.14), whiteEyeMat);
      studL.position.set(lx, 0.010, zBase);
      scene.add(studL);
      railPosts.push(studL);
    }
  }

  // Overhead Steel Freeway Truss Gantries with Illuminated Highway Signs!
  const makeHighwaySignTex = (line1, line2, accent = '#34d399') =>
    makeCanvasTex(512, 160, (ctx, w, h) => {
      ctx.fillStyle = '#093828';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e8f4ee';
      ctx.lineWidth = 8;
      roundRect(ctx, 10, 10, w - 20, h - 20, 14);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2faf6';
      ctx.font = '800 44px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(line1, w / 2, 68);
      ctx.fillStyle = accent;
      ctx.font = '700 28px ui-monospace, Menlo, monospace';
      ctx.fillText(line2, w / 2, 118);
    });

  const scrollingGantries = [];
  const gantrySpecs = [
    { z: -95,  l1: 'WESTBOUND 69', l2: 'STUDIO 05 · STRAIGHT', acc: '#ffb83a' },
    { z: -225, l1: 'HV LAB · VISTA', l2: 'EXIT 1 MILE  ▼', acc: '#38d9f5' },
  ];
  for (const gs of gantrySpecs) {
    const gg = new THREE.Group();
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.8, 10), poleMat);
      col.position.set(s * 10.6, 3.9, 0);
      gg.add(col);
    }
    const trussTop = new THREE.Mesh(new THREE.BoxGeometry(21.8, 0.36, 0.36), poleMat);
    trussTop.position.set(0, 7.65, 0);
    gg.add(trussTop);
    const trussBot = new THREE.Mesh(new THREE.BoxGeometry(21.8, 0.24, 0.28), poleMat);
    trussBot.position.set(0, 6.85, 0);
    gg.add(trussBot);
    // Illuminated freeway sign board facing oncoming driver (+Z)
    const signTex = makeHighwaySignTex(gs.l1, gs.l2, gs.acc);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.9, 0.16),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.75,
        roughness: 0.35,
      })
    );
    signBoard.position.set(2.4, 7.15, 0.22);
    gg.add(signBoard);
    gg.position.z = gs.z;
    scene.add(gg);
    scrollingGantries.push(gg);
  }

  // Upgraded Curved California Palms & Coastal Cypress Groves (natural organic silhouettes!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#221a15', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#14221a', roughness: 0.86 });
  const scrollingTrees = [];
  for (let i = 0; i < 28; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const g = new THREE.Group();
    const h = 7.2 + ((i * 37) % 52) / 10;
    const xOff = s * (13.8 + ((i * 19) % 22));
    if (i % 2 === 0) {
      // Sculpted curved 3-segment California palm trunk + layered drooping arched fronds
      const lean = -s * (0.08 + ((i * 11) % 6) * 0.018);
      let cy = 0, cx = 0;
      for (let seg = 0; seg < 3; seg++) {
        const sh = h / 3;
        const rBot = 0.22 - seg * 0.035;
        const rTop = 0.18 - seg * 0.035;
        const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, sh + 0.08, 8), trunkMat);
        const tilt = lean * (seg + 1) * 0.65;
        segMesh.position.set(cx + Math.sin(tilt) * sh * 0.5, cy + sh * 0.5, 0);
        segMesh.rotation.z = -tilt;
        g.add(segMesh);
        cx += Math.sin(tilt) * sh;
        cy += sh;
      }
      for (let f = 0; f < 9; f++) {
        const a = (f / 9) * Math.PI * 2 + (i * 0.4);
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.5, 5), leafMat);
        frond.scale.z = 0.22;
        frond.position.set(cx + Math.sin(a) * 1.05, cy - 0.30, Math.cos(a) * 1.05);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = a;
        frond.rotation.x = 2.02 + (f % 2) * 0.18;
        g.add(frond);
      }
    } else {
      // Layered organic coastal cypress cluster (3 staggered soft foliage tiers)
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, h * 0.45, 7), trunkMat);
      trunk.position.y = h * 0.22;
      g.add(trunk);
      for (let t = 0; t < 3; t++) {
        const tier = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 - t * 0.26, 1), leafMat);
        tier.scale.set(0.75, 1.55, 0.75);
        tier.position.set((t - 1) * 0.18, h * (0.42 + t * 0.20), (t % 2 - 0.5) * 0.15);
        g.add(tier);
      }
    }
    g.position.set(xOff, 0, -210 + (i / 28) * LOOP_LEN);
    scene.add(g);
    scrollingTrees.push(g);
  }

  // Sculpted Continuous Displaced Coastal Mountain Ranges (replaces pointy ConeGeometry pyramids!)
  function buildMountainRange(side, distX, lengthZ, maxH, colorHex, seed) {
    const segZ = 56;
    const segX = 10;
    const geo = new THREE.PlaneGeometry(76, lengthZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      // Taper cleanly to ground at inner edge (closest to highway) & outer edge
      const across = (lx + 38) / 76; // 0..1
      const profile = Math.sin(across * Math.PI);
      const ridge =
        Math.sin(lz * 0.022 + seed) * 0.45 +
        Math.sin(lz * 0.055 + seed * 2.1 + lx * 0.04) * 0.30 +
        Math.cos(lz * 0.11 - seed * 1.3 + lx * 0.08) * 0.16 +
        0.52;
      const h = Math.max(0, profile * Math.max(0.08, ridge) * maxH);
      pos.setY(i, h - 0.3);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.96, metalness: 0.02 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(side * distX, 0, -145);
    scene.add(mesh);
  }
  buildMountainRange(-1, 68, 340, 26, '#151822', 1.2);
  buildMountainRange( 1, 68, 340, 24, '#151822', 3.7);
  buildMountainRange(-1, 118, 380, 44, '#1c2030', 5.4);
  buildMountainRange( 1, 118, 380, 42, '#1c2030', 8.1);

  // Upgraded Architectural City Skyline (stepped penthouse setbacks, spires, blinking red aviation beacons!)
  const cityMat = new THREE.MeshStandardMaterial({ color: '#0c1018', roughness: 0.70, metalness: 0.28 });
  const cityWindowTex = makeCanvasTex(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#070910';
      ctx.fillRect(0, 0, w, h);
      for (let y = 10; y < h - 8; y += 12) {
        const isSkyLobby = y % 96 < 12;
        for (let x = 8; x < w - 8; x += 12) {
          const r = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const f = r - Math.floor(r);
          if (isSkyLobby || f > 0.56) {
            ctx.fillStyle = isSkyLobby ? '#ffe4b0' : f > 0.86 ? '#ffd89a' : '#7ad2ff';
            ctx.fillRect(x, y, 7, 5);
          }
        }
      }
    },
    { srgb: true }
  );
  const cityGlowMat = new THREE.MeshStandardMaterial({
    color: '#0e131e',
    emissive: '#ffbe78',
    emissiveMap: cityWindowTex,
    emissiveIntensity: 0.25,
    roughness: 0.60,
  });
  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: '#38d9f5',
    emissive: '#38d9f5',
    emissiveIntensity: 1.4,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff2b2b' });
  const aviationBeacons = [];

  for (let i = 0; i < 28; i++) {
    const bw = 4.6 + ((i * 11) % 6.5);
    const bh = 16 + ((i * 29) % 40);
    const x = -64 + i * 4.7 + Math.sin(i * 3.1) * 1.4;
    if (Math.abs(x) < 12) continue; // Keep highway horizon open!
    const zPos = -215 - ((i * 9) % 38);
    const tg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.82), i % 3 !== 0 ? cityGlowMat : cityMat);
    base.position.y = bh * 0.5 - 1;
    tg.add(base);
    // Stepped architectural crown + glowing sky-line rim + spire beacon on taller towers
    if (bh > 28) {
      const topH = 5.5 + (i % 4) * 1.8;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.68, topH, bw * 0.62), cityGlowMat);
      crown.position.y = bh + topH * 0.5 - 1.2;
      tg.add(crown);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.72, 0.35, bw * 0.66), crownGlowMat);
      rim.position.y = bh + topH - 1.1;
      tg.add(rim);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 7.5, 6), poleMat);
      spire.position.y = bh + topH + 2.6;
      tg.add(spire);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), beaconMat);
      beacon.position.y = bh + topH + 6.4;
      tg.add(beacon);
      aviationBeacons.push(beacon);
    }
    tg.position.set(x, 0, zPos);
    scene.add(tg);
  }

  // Distant Living Highway Traffic — sculpted sleek coupes/sedans with greenhouse, wheels, shadow & LED light bars!
  const trafficCars = [];
  const trafficHeadMat = new THREE.MeshBasicMaterial({ color: '#fff4d8' });
  const trafficTailMat = new THREE.MeshBasicMaterial({ color: '#ff2424' });
  const trafficGlassMat = new THREE.MeshStandardMaterial({ color: '#090c14', roughness: 0.12, metalness: 0.85 });
  const trafficWheelMat = new THREE.MeshStandardMaterial({ color: '#101216', roughness: 0.85 });
  const trafficPoolTex = createLightPoolTexture();
  const trafficShadowTex = makeCanvasTex(128, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.54);
    g.addColorStop(0, 'rgba(0,0,0,0.82)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const trafficPaints = ['#242934', '#4d5564', '#1b2436'];

  function buildTrafficCar(paintHex, isOncoming) {
    const cg = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    // Lower sculpted body & tapered hood/trunk
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.52, 4.45), paintMat);
    lower.position.set(0, 0.50, 0);
    cg.add(lower);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 1.45), paintMat);
    hood.position.set(0, 0.78, -1.32);
    hood.rotation.x = 0.06;
    cg.add(hood);
    // Raked aerodynamic greenhouse cabin
    const cabinMesh = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.44, 1.95), trafficGlassMat);
    cabinMesh.position.set(0, 0.98, 0.12);
    cg.add(cabinMesh);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.35), paintMat);
    roofCap.position.set(0, 1.21, 0.16);
    cg.add(roofCap);
    // 4 grounded dark wheels
    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16);
    wGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.84, 0.84]) {
      for (const wz of [-1.36, 1.32]) {
        const w = new THREE.Mesh(wGeo, trafficWheelMat);
        w.position.set(wx, 0.32, wz);
        cg.add(w);
      }
    }
    // Ground contact shadow
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 5.1),
      new THREE.MeshBasicMaterial({ map: trafficShadowTex, transparent: true, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.018;
    cg.add(sh);
    // Sleek LED headlights at -Z (front) & full-width crimson LED taillight bars at +Z (rear)
    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.04), trafficHeadMat);
      hl.position.set(lx, 0.58, -2.24);
      cg.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.04), trafficTailMat);
      tl.position.set(lx, 0.64, 2.24);
      cg.add(tl);
    }
    const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.035), trafficTailMat);
    tailCenter.position.set(0, 0.64, 2.24);
    cg.add(tailCenter);
    // Soft oncoming headlight pool on asphalt
    if (isOncoming) {
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 10.5),
        new THREE.MeshBasicMaterial({
          map: trafficPoolTex,
          color: '#ffe5b8',
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.02, -6.8);
      cg.add(pool);
      cg.rotation.y = Math.PI; // Oncoming car faces +Z toward our Camaro!
    }
    return cg;
  }

  for (let i = 0; i < 3; i++) {
    const isOncoming = i < 2;
    const cg = buildTrafficCar(trafficPaints[i % trafficPaints.length], isOncoming);
    cg.position.set(
      isOncoming ? (i === 0 ? -5.8 : -2.2) : 5.6,
      0,
      isOncoming ? -90 - i * 115 : -78
    );
    scene.add(cg);
    trafficCars.push({ group: cg, oncoming: isOncoming, speed: isOncoming ? 54 : 12 });
  }

  // Subtle passing atmospheric motes
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 32;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
    motePos[i * 3 + 2] = -Math.random() * 65 + 10;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#ffdfaa',
    map: createLightPoolTexture(),
    size: 0.16,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // Build procedural fallback hidden until error so the old Camaro never flashes before hv69_camaro.glb loads
  let carObj = buildCamaroHV69();
  const panoramicDash = createPanoramicDashDisplay();
  let activeCharacterRef = null;
  let rideActiveFlag = false;
  let glbReady = false;
  carObj.group.visible = false;
  scene.add(carObj.group);

  // Lazy Draco-compressed GLB upgrade (700 KB, ~54.7k tris, hollowed cabin, spinning Meshy wheels!)
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(getSharedDracoLoader('./draco/'));

  let resolveGlbReady;
  const glbReadyPromise = new Promise((resolve) => {
    resolveGlbReady = resolve;
  });

  function loadMeshyGlb() {
    gltfLoader.load(
      './models/hv69_camaro.glb',
      (gltf) => {
        const root = gltf.scene;
        root.name = 'HV69_MeshyBlender_Root';

        const haloMat = carObj.mats.haloMat;
        const tailRedMat = carObj.mats.tailRedMat;
        const dashLedMat = carObj.mats.dashLedMat;
        const wsGlassMat = carObj.mats.windshieldMat.clone();
        const sideGlassMat = carObj.mats.glassMat.clone();

        // Upright CanvasTexture UV orientation for glTF screens!
        carObj.gaugeCluster.tex.flipY = false;
        carObj.gaugeCluster.tex.needsUpdate = true;
        carObj.headUnit.tex.flipY = false;
        carObj.headUnit.tex.needsUpdate = true;

        const gaugeScreenMat = new THREE.MeshBasicMaterial({ map: carObj.gaugeCluster.tex });
        const headScreenMat = new THREE.MeshBasicMaterial({ map: carObj.headUnit.tex });
        const panoScreenMat = new THREE.MeshBasicMaterial({ map: panoramicDash.tex });

        const wheelRefs = {
          fl: null, fr: null, rl: null, rr: null,
          steerFL: null, steerFR: null,
          frontR: 0.345, rearR: 0.356, isGlb: true,
        };
        let steeringWheelNode = null;
        let topStripeNode = null;

        root.traverse((node) => {
          if (node.name === 'Wheel_FL') wheelRefs.fl = node;
          else if (node.name === 'Wheel_FR') wheelRefs.fr = node;
          else if (node.name === 'Wheel_RL') wheelRefs.rl = node;
          else if (node.name === 'Wheel_RR') wheelRefs.rr = node;
          else if (node.name === 'SteeringWheel') steeringWheelNode = node;
          else if (node.name === 'SW_TopStripe') topStripeNode = node;

          if (!node.isMesh) return;
          node.castShadow = !node.name.includes('Glass') && !node.name.includes('Halo') && !node.name.includes('Screen');
          node.receiveShadow = true;

          if (node.name === 'HV69_Body') {
            const mat = node.material;
            if (mat) {
              mat.envMapIntensity = 1.35;
              if ('clearcoat' in mat) {
                mat.clearcoat = 0.94;
                mat.clearcoatRoughness = 0.05;
              }
              mat.needsUpdate = true;
            }
          } else if (node.name === 'WindshieldGlass') {
            node.material = wsGlassMat;
          } else if (node.name === 'RearGlass' || node.name === 'SideGlass_L' || node.name === 'SideGlass_R') {
            node.material = sideGlassMat;
          } else if (node.name.startsWith('HaloRing_')) {
            node.material = haloMat;
          } else if (node.name.startsWith('TailLed_')) {
            node.material = tailRedMat;
          } else if (node.name === 'DashLedStrip') {
            node.material = dashLedMat;
          } else if (node.name === 'GaugeClusterScreen') {
            node.material = gaugeScreenMat;
          } else if (node.name === 'HeadUnitScreen') {
            node.material = headScreenMat;
          } else if (node.name === 'PanoramicDashScreen') {
            node.material = panoScreenMat;
          }
        });

        // Wrap front wheels inside dedicated steering yaw pivots so spin (X) never precesses/wobbles!
        for (const [wKey, sKey] of [['fl', 'steerFL'], ['fr', 'steerFR']]) {
          const wNode = wheelRefs[wKey];
          if (wNode && wNode.parent) {
            const pivot = new THREE.Group();
            pivot.name = `Pivot_${wKey}`;
            pivot.position.copy(wNode.position);
            wNode.parent.add(pivot);
            wNode.position.set(0, 0, 0);
            pivot.add(wNode);
            wheelRefs[sKey] = pivot;
          }
        }

        // Transfer headlight beams, road pool, cabin/dash glow lights & driver mount onto GLB car!
        const nextGroup = new THREE.Group();
        nextGroup.add(root);
        nextGroup.position.copy(carObj.group.position);
        nextGroup.rotation.copy(carObj.group.rotation);

        for (const beam of carObj.headlightBeams) {
          beam.position.z = -8.05;
          beam.position.y = 0.40;
          nextGroup.add(beam);
        }
        const poolMesh = carObj.group.children.find(
          (ch) => ch.isMesh && ch.material === carObj.mats.roadHeadlightPoolMat
        );
        if (poolMesh) nextGroup.add(poolMesh);

        // Soft grounded ambient occlusion shadow directly beneath the car footprint
        const aoTex = makeCanvasTex(
          256,
          512,
          (ctx, w, h) => {
            const g = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w * 0.56);
            g.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
            g.addColorStop(0.55, 'rgba(0, 0, 0, 0.55)');
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);
          },
          { srgb: true }
        );
        const contactShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(2.75, 5.45),
          new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
        );
        contactShadow.rotation.x = -Math.PI / 2;
        contactShadow.position.set(0, 0.022, 0);
        nextGroup.add(contactShadow);

        nextGroup.add(carObj.cabinLight);
        nextGroup.add(carObj.dashGlowLight);

        const nextMount = new THREE.Group();
        nextMount.position.set(-0.37, 0.0, 0.245);
        nextMount.rotation.y = Math.PI;
        nextGroup.add(nextMount);

        if (activeCharacterRef && rideActiveFlag) {
          nextMount.add(activeCharacterRef.group);
          activeCharacterRef.group.position.set(0, 0, 0);
          activeCharacterRef.group.rotation.set(0, 0, 0);
        }

        // Swap out procedural fallback cleanly
        scene.remove(carObj.group);
        scene.add(nextGroup);

        carObj = {
          group: nextGroup,
          driverSeatMount: nextMount,
          steeringWheel: steeringWheelNode || { rotation: new THREE.Euler() },
          swTopStripe: topStripeNode || null,
          wheels: wheelRefs,
          mats: {
            ...carObj.mats,
            glassMat: sideGlassMat,
            windshieldMat: wsGlassMat,
          },
          headlightBeams: carObj.headlightBeams,
          cabinLight: carObj.cabinLight,
          dashGlowLight: carObj.dashGlowLight,
          gaugeCluster: carObj.gaugeCluster,
          headUnit: carObj.headUnit,
        };

        // Re-apply current inside/outside glass opacity right away
        const isInside = Boolean(state.currentShot?.inside);
        carObj.mats.windshieldMat.opacity = isInside ? 0.08 : 0.46;
        carObj.mats.glassMat.opacity = isInside ? 0.16 : 0.62;
        carObj.group.visible = true;
        glbReady = true;
        if (resolveGlbReady) resolveGlbReady(true);
      },
      undefined,
      (err) => {
        console.warn('[rideScene] Could not load hv69_camaro.glb, keeping procedural fallback:', err);
        carObj.group.visible = true;
        glbReady = true;
        if (resolveGlbReady) resolveGlbReady(false);
      }
    );
  }
  loadMeshyGlb();

  // ── Time-of-Day Cycle & Cinematic State ───────────────────────────────────
  const state = {
    todIndex: 2, // Start on breathtaking Golden Dusk!
    todElapsed: 0,
    todHoldDuration: 18.0, // Hold each time of day ~18s
    todBlendDuration: 5.5, // Smooth 5.5s crossfade
    shotIndex: 0,
    shotElapsed: 0,
    cutsSinceFpv: 0,
    speed: 31.0, // m/s (~69 mph cruising vibe)
    lastDashUpdate: 0,
    currentShot: RIDE_SHOTS[0],
    lightThemeIndex: 4, // Default to Platinum
    todCabinGlow: 0.95,
  };

  function getInteriorTheme() {
    return INTERIOR_LIGHT_THEMES[state.lightThemeIndex];
  }

  function applyInteriorTheme(index) {
    state.lightThemeIndex = ((index % INTERIOR_LIGHT_THEMES.length) + INTERIOR_LIGHT_THEMES.length) % INTERIOR_LIGHT_THEMES.length;
    const theme = INTERIOR_LIGHT_THEMES[state.lightThemeIndex];
    carObj.mats.dashLedMat.color.set(theme.dashLed);
    carObj.mats.dashLedMat.emissive.set(theme.dashLedEmissive);
    if (carObj.mats.stitchRedMat) {
      carObj.mats.stitchRedMat.color.set(theme.stitchColor);
      carObj.mats.stitchRedMat.emissive.set(theme.stitchEmissive);
    }
    carObj.cabinLight.color.set(theme.cabinLight);
    carObj.dashGlowLight.color.set(theme.dashGlowLight);
    state.lastDashUpdate = 0; // force immediate canvas redraw
    return theme;
  }

  function cycleInteriorTheme() {
    return applyInteriorTheme(state.lightThemeIndex + 1);
  }

  // Apply default Platinum theme immediately
  applyInteriorTheme(4);

  // Color scratch helpers (zero GC per frame)
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const cOut = new THREE.Color();
  const vSunA = new THREE.Vector3();
  const vSunB = new THREE.Vector3();
  const camPosScratch = new THREE.Vector3();
  const camTargetScratch = new THREE.Vector3();
  const gripPosScratch = new THREE.Vector3();
  const gripRightScratch = new THREE.Vector3();
  const gripUpScratch = new THREE.Vector3();
  const gripFwdScratch = new THREE.Vector3();
  const swWorldQuatScratch = new THREE.Quaternion();
  const gripInfoScratch = {
    pos: gripPosScratch,
    right: gripRightScratch,
    up: gripUpScratch,
    forward: gripFwdScratch,
  };

  function computeLiveGripInfo() {
    const sw = carObj.steeringWheel;
    if (!sw || typeof sw.getWorldQuaternion !== 'function') return null;
    carObj.group.updateMatrixWorld(true);
    sw.getWorldQuaternion(swWorldQuatScratch);
    // In glTF Y-up space, SteeringWheel local axes: +X = right (passenger), +Y = 12-o'clock up, -Z = forward toward windshield
    gripRightScratch.set(1, 0, 0).applyQuaternion(swWorldQuatScratch).normalize();
    gripUpScratch.set(0, 1, 0).applyQuaternion(swWorldQuatScratch).normalize();
    gripFwdScratch.set(0, 0, -1).applyQuaternion(swWorldQuatScratch).normalize();
    if (carObj.swTopStripe && typeof carObj.swTopStripe.getWorldPosition === 'function') {
      carObj.swTopStripe.getWorldPosition(gripPosScratch);
    } else {
      sw.getWorldPosition(gripPosScratch);
      gripPosScratch.addScaledVector(gripUpScratch, 0.162);
    }
    return gripInfoScratch;
  }

  function applyTimeOfDay(idxA, idxB, blend, now) {
    const a = TIME_OF_DAY_CYCLE[idxA];
    const b = TIME_OF_DAY_CYCLE[idxB];
    const e = blend * blend * (3 - 2 * blend); // smoothstep

    const lerpColor = (key, target) => {
      cA.set(a[key]);
      cB.set(b[key]);
      target.copy(cA).lerp(cB, e);
    };
    const lerpNum = (key) => THREE.MathUtils.lerp(a[key], b[key], e);

    lerpColor('skyTop', skyMat.uniforms.uTopColor.value);
    lerpColor('skyMid', skyMat.uniforms.uMidColor.value);
    lerpColor('skyHorizon', skyMat.uniforms.uHorizonColor.value);
    lerpColor('cloudTint', skyMat.uniforms.uCloudTint.value);
    lerpColor('sunColor', skyMat.uniforms.uSunColor.value);
    vSunA.set(...a.sunDir).normalize();
    vSunB.set(...b.sunDir).normalize();
    skyMat.uniforms.uSunDir.value.copy(vSunA).lerp(vSunB, e).normalize();
    skyMat.uniforms.uSunSize.value = lerpNum('sunSize');
    skyMat.uniforms.uStarOpacity.value = lerpNum('starOpacity');
    skyMat.uniforms.uTime.value = now;

    lerpColor('fogColor', scene.fog.color);
    scene.fog.density = lerpNum('fogDensity');

    lerpColor('hemiSky', hemiLight.color);
    lerpColor('hemiGround', hemiLight.groundColor);
    hemiLight.intensity = lerpNum('hemiInt');

    lerpColor('sunColor', sunLight.color);
    sunLight.intensity = lerpNum('sunInt') * 0.55;
    sunLight.position.copy(skyMat.uniforms.uSunDir.value).multiplyScalar(65);

    const hlPow = lerpNum('headlightPow');
    carObj.mats.haloMat.emissiveIntensity = 1.6 + hlPow * 2.4;
    carObj.mats.fogHaloMat.emissiveIntensity = 1.2 + hlPow * 2.0;
    carObj.mats.tailRedMat.emissiveIntensity = 1.4 + hlPow * 1.9;
    carObj.mats.roadHeadlightPoolMat.opacity = hlPow * 0.20;
    for (const beam of carObj.headlightBeams) {
      beam.material.uniforms.uOpacity.value = hlPow * 0.095;
    }

    const lampG = lerpNum('lampGlow');
    lampBulbMat.emissiveIntensity = 0.25 + lampG * 3.0;
    lampPoolMat.opacity = lampG * 0.34;

    cityGlowMat.emissiveIntensity = lerpNum('cityGlow') * 1.85;
    state.todCabinGlow = lerpNum('cabinGlow');

    renderer.toneMappingExposure = lerpNum('exposure');
    refreshEnvReflections(false, now);

    return e > 0.5 ? b : a;
  }

  function selectShot(index, camera) {
    state.shotIndex = index;
    state.shotElapsed = 0;
    state.currentShot = RIDE_SHOTS[index];
    if (index === 0) state.cutsSinceFpv = 0;
    else state.cutsSinceFpv++;

    // Toggle smoked window opacity so inside POV is crystal clear & exterior looks murdered-out!
    const isInside = Boolean(state.currentShot.inside);
    carObj.mats.windshieldMat.opacity = isInside ? 0.10 : 0.48;
    carObj.mats.glassMat.opacity = isInside ? 0.20 : 0.78;

    const pose = state.currentShot.compute(0, 0, 0, performance.now() * 0.001);
    camera.position.copy(pose.pos);
    camera.fov = state.currentShot.fov;
    camera.updateProjectionMatrix();
    camera.lookAt(pose.target);
    return state.currentShot;
  }

  function pickNextShot(camera) {
    // Always follow initial First-Person cut with the hero Front 3/4 rolling shot!
    if (state.shotIndex === 0 && !state.hasShownFront34) {
      state.hasShownFront34 = true;
      return selectShot(1, camera);
    }
    // Keep the vibe anchored in driver's seat — return to FPV every ~3–4 cuts
    if (state.shotIndex !== 0 && state.cutsSinceFpv >= 3) {
      return selectShot(0, camera);
    }
    const pool = [];
    for (let i = 0; i < RIDE_SHOTS.length; i++) {
      if (i !== state.shotIndex) pool.push(i);
    }
    const next = pool[Math.floor(Math.random() * pool.length)];
    return selectShot(next, camera);
  }

  function onEnter(character, camera) {
    activeCharacterRef = character;
    rideActiveFlag = true;
    // Reparent active character into the HV-69 driver's seat!
    carObj.driverSeatMount.add(character.group);
    character.group.position.set(0, 0, 0);
    character.group.rotation.set(0, 0, 0);
    character.setRideMode(true, { steer: 0 });

    // Always start in Golden Dusk -> cycle smoothly, and ALWAYS cut in from First-Person POV!
    state.todElapsed = 0;
    state.todIndex = 2; // dusk
    state.cutsSinceFpv = 0;
    state.hasShownFront34 = false;
    applyTimeOfDay(state.todIndex, state.todIndex, 0, performance.now() * 0.001);
    refreshEnvReflections(true, performance.now() * 0.001);

    // Set initial highway lane position & snap camera immediately into driver's seat FPV
    carObj.group.position.set(1.85, 0, 0);
    carObj.group.rotation.set(0, 0, 0);
    const shot = selectShot(0, camera);
    const initPose = shot.compute(0, 0, 0, performance.now() * 0.001);
    camera.position.copy(initPose.pos).add(carObj.group.position);
    camera.lookAt(camTargetScratch.copy(initPose.target).add(carObj.group.position));
    character.setHeadVisible(!shot.hideHead);
    return shot;
  }

  function onExit(character, mainScene) {
    rideActiveFlag = false;
    activeCharacterRef = null;
    // Restore character back into main studio scene seamlessly
    mainScene.add(character.group);
    character.setRideMode(false);
    character.setHeadVisible(true);
  }

  function update(dt, now, camera, character, telemetry, musicState) {
    // Gentle curved highway sway + toned-down micro suspension bounce
    const steer = Math.sin(now * 0.24) * 0.14 + Math.sin(now * 0.09) * 0.06;
    const laneSway = Math.sin(now * 0.24) * 0.38;
    const roadBump =
      Math.sin(now * 11.4) * 0.0018 +
      Math.sin(now * 19.7) * 0.0009 +
      (telemetry?.beatPulse || 0) * (telemetry?.playing ? 0.0025 : 0);

    // Position car gently within its right-center highway lane (all 4 concentric tires sit flush on y=0!)
    carObj.group.position.set(1.85 + laneSway, roadBump, 0);
    carObj.group.rotation.z = -steer * 0.045;
    carObj.group.rotation.y = steer * 0.03;

    // Update character real detailed arm steering + subtle beat nod (locked to live 12-o'clock steering wheel rim!)
    carObj.steeringWheel.rotation.z = -steer * 0.55;
    character.setRideSteer(steer, computeLiveGripInfo());
    character.setHeadVisible(!state.currentShot.hideHead);

    // Scroll road textures, lamps, posts, trees & atmospheric motes smoothly toward +Z
    const speed = state.speed + Math.sin(now * 0.15) * 2.8;
    const dz = speed * dt;
    roadAlbedo.offset.y -= dz * 0.05;
    roadRough.offset.y -= dz * 0.05;

    const wrap = (obj, span, zMax) => {
      obj.position.z += dz;
      if (obj.position.z > zMax) obj.position.z -= span;
    };
    for (const l of scrollingLamps) wrap(l, LOOP_LEN, 48);
    for (const p of railPosts) wrap(p, 260, 40);
    for (const t of scrollingTrees) wrap(t, LOOP_LEN, 48);
    for (const gg of scrollingGantries) wrap(gg, 260, 38);

    // Animate distant living highway traffic & blinking skyscraper aviation beacons
    for (const tc of trafficCars) {
      if (tc.oncoming) {
        tc.group.position.z += (speed + tc.speed) * dt;
        if (tc.group.position.z > 42) tc.group.position.z -= 260;
      } else {
        tc.group.position.z += (speed - tc.speed) * 0.25 * dt;
        if (tc.group.position.z > -18) tc.group.position.z = -180;
      }
    }
    const beaconBlink = Math.sin(now * 3.2) > 0.25;
    for (const b of aviationBeacons) b.visible = beaconBlink;

    const mp = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      mp[i * 3 + 2] += dz * 1.08;
      if (mp[i * 3 + 2] > 18) mp[i * 3 + 2] -= 72;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Spin concentric wheels purely around local X; steer via dedicated parent Y pivots (ZERO wobble!)
    const ws = carObj.wheels;
    if (ws.isGlb) {
      if (ws.fl) ws.fl.rotation.x -= (speed * dt) / ws.frontR;
      if (ws.fr) ws.fr.rotation.x -= (speed * dt) / ws.frontR;
      if (ws.steerFL) ws.steerFL.rotation.y = steer * 0.16;
      if (ws.steerFR) ws.steerFR.rotation.y = steer * 0.16;
      if (ws.rl) ws.rl.rotation.x -= (speed * dt) / ws.rearR;
      if (ws.rr) ws.rr.rotation.x -= (speed * dt) / ws.rearR;
    } else {
      ws.fl.spinGroup.rotation.x += (speed * dt) / ws.frontR;
      ws.fr.spinGroup.rotation.x -= (speed * dt) / ws.frontR;
      ws.rl.spinGroup.rotation.x += (speed * dt) / ws.rearR;
      ws.rr.spinGroup.rotation.x -= (speed * dt) / ws.rearR;
      ws.fl.group.rotation.y = Math.PI + steer * 0.18;
      ws.fr.group.rotation.y = steer * 0.18;
    }

    // Dynamic beat-reactive cabin & dash LED lighting
    const beatPulse = telemetry?.playing ? telemetry.beatPulse || 0 : 0;
    const rms = telemetry?.playing ? telemetry.rms || 0 : 0;
    const sub = telemetry?.playing ? telemetry.sub || 0 : 0;
    const activeTheme = getInteriorTheme();
    carObj.mats.dashLedMat.emissiveIntensity = 0.85 + beatPulse * 2.1 + sub * 1.1 + rms * 0.75;
    carObj.dashGlowLight.intensity = 0.16 + beatPulse * 0.68 + sub * 0.28 + rms * 0.18;
    carObj.cabinLight.intensity = state.todCabinGlow * (0.92 + beatPulse * 0.42 + sub * 0.20);

    // Time-of-day cycle with smooth crossfade
    state.todElapsed += dt;
    const cycleTotal = state.todHoldDuration + state.todBlendDuration;
    if (state.todElapsed >= cycleTotal) {
      state.todElapsed -= cycleTotal;
      state.todIndex = (state.todIndex + 1) % TIME_OF_DAY_CYCLE.length;
    }
    const nextIdx = (state.todIndex + 1) % TIME_OF_DAY_CYCLE.length;
    const blend =
      state.todElapsed > state.todHoldDuration
        ? (state.todElapsed - state.todHoldDuration) / state.todBlendDuration
        : 0;
    const activeTod = applyTimeOfDay(state.todIndex, nextIdx, blend, now);

    // Update live dashboard canvases (~28 Hz for crisp, punchy, music-locked EQ)
    if (now - state.lastDashUpdate > 0.036) {
      state.lastDashUpdate = now;
      const mph = speed * 2.237;
      const rpmK = 3.1 + Math.sin(now * 0.15) * 0.42 + Math.sin(now * 0.37) * 0.14 + Math.sin(now * 0.83) * 0.05;
      const title =
        musicState?.source === 'catalog'
          ? musicState.catalogTrack?.title || 'HV Lab'
          : musicState?.currentBeat?.title || '∞ Beats';
      const bpm =
        musicState?.source === 'catalog'
          ? musicState.catalogTrack?.bpm || 0
          : musicState?.currentBeat?.bpm || 0;
      carObj.gaugeCluster.update(mph, rpmK, activeTod.clock, activeTod.label, rms + beatPulse * 0.65, activeTheme);
      carObj.headUnit.update(now, title, bpm, activeTod.label, telemetry, activeTheme);
      panoramicDash.update(now, mph, rpmK, activeTod.clock, activeTod.label, title, bpm, steer, telemetry, activeTheme);
    }

    // Advance Cinematic Cut Director (pure cut mode, anchored in car world space!)
    state.shotElapsed += dt;
    if (state.shotElapsed >= state.currentShot.duration) {
      pickNextShot(camera);
      character.setHeadVisible(!state.currentShot.hideHead);
    }
    const tNorm = Math.min(1, state.shotElapsed / Math.max(0.1, state.currentShot.duration));
    const localPose = state.currentShot.compute(tNorm, steer, laneSway, now);
    // Subtle beat-synced driver-seat micro-nod in FPV (toned down for smooth ride feel)
    if (state.currentShot.id === 'fpv' && telemetry?.playing) {
      const bpm = Number(telemetry?.bpm) > 20 ? Number(telemetry.bpm) : 96;
      const bp = (Number.isFinite(telemetry.beatPhase) ? telemetry.beatPhase : ((now * bpm / 60) % 1)) * Math.PI * 2;
      const fpvNod = Math.sin(bp) * 0.0045 + beatPulse * 0.0035;
      localPose.pos.y -= fpvNod;
      localPose.target.y -= fpvNod * 6.0;
    }
    camPosScratch.copy(localPose.pos).add(carObj.group.position);
    camTargetScratch.copy(localPose.target).add(carObj.group.position);
    camera.position.lerp(camPosScratch, Math.min(1, dt * 8.5));
    camera.lookAt(camTargetScratch);
    skyMesh.position.copy(camera.position);
  }

  return {
    scene,
    car: carObj.group,
    onEnter,
    onExit,
    update,
    getShotId: () => state.currentShot.id,
    getTimeOfDay: () => TIME_OF_DAY_CYCLE[state.todIndex].label,
    getInteriorTheme,
    cycleInteriorTheme,
    setInteriorTheme: applyInteriorTheme,
    isReady: () => glbReady,
    whenReady: () => glbReadyPromise,
  };
}
