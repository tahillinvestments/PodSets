// =============================================================================
// CREW FORMATION CHOREOGRAPHY (pure math — no three.js, unit-testable in node)
//
// Coordinates per crew skater: [lane, ds]
//   lane = oval radius (lateral position; user skates at USER_LANE)
//   ds   = along-track offset behind(-) / ahead(+) of the user, in user-lane metres
// The routine (16 beats) is a list of keyframes. Between keyframes each skater
// glides on a smooth path. A planner picks per-skater side-steps ("bulges") and
// stagger so skaters cross/switch while keeping a clear gap — near misses only,
// never passing through each other.
// =============================================================================

export const USER_LANE = 9.15;
export const LANE_MIN = 7.7;
export const LANE_MAX = 10.8;
export const DS_MIN = -6.0; // keep the group close-knit behind the user
export const DS_MAX = 0.5;
export const ALONG_SCALE = 0.87; // conservative arc scale (inner lane / user lane)
export const MIN_CLEARANCE = 1.0; // metres between body centres (hard floor)
const TARGET_CLEARANCE = 1.3;

// Crew order: A (right wing), B (left wing), C (back center), D (rear left), E (rear right)
export const HOME = [
  [10.15, -1.15],
  [8.15, -1.25],
  [9.15, -2.85],
  [8.05, -3.25],
  [10.55, -2.75],
];

const permute = (perm) => perm.map((slot) => HOME[slot]);
const mirror = (form) => form.map(([l, d]) => [2 * USER_LANE - l, d]);

// Compact arrow: wings up front, pair in the middle, tail at the back
const ARROW = [
  [10.1, -1.8], // A
  [8.2, -1.8], // B
  [9.15, -4.7], // C (tail)
  [8.65, -3.3], // D
  [9.65, -3.3], // E
];
// Tight diagonal line (left-front to right-back), ~1 m apart
const ECH_L = [
  [9.95, -4.5], // A
  [8.3, -1.5], // B
  [9.4, -3.5], // C
  [8.85, -2.5], // D
  [10.5, -5.5], // E
];

// C drops back to open the centre lane so the rear pair can cross in front of C
const withC = (form, ds) => form.map((p, i) => (i === 2 ? [p[0], ds] : p));
const SWAP_FRONT_REAR = withC(permute([1, 0, 2, 4, 3]), -4.6); // A<->B, D<->E cross
const MIRROR_HOME = withC(mirror(HOME), -4.6);

// Keyframes: { b: beat (0..16), f: formation }. Moves are long (5-8 beats) so
// changes read as slow, flowing glides. Start and end are HOME so routines chain.
const STAY = [{ b: 0, f: HOME }, { b: 16, f: HOME }];
export const ROUTINE_KEYS = [
  STAY,
  // 1: front & rear pairs scissor-cross, hold, flow back
  [{ b: 0, f: HOME }, { b: 7, f: SWAP_FRONT_REAR }, { b: 9, f: SWAP_FRONT_REAR }, { b: 16, f: HOME }],
  STAY,
  // 3: open into a compact arrow, hold, close
  [{ b: 0, f: HOME }, { b: 7, f: ARROW }, { b: 9, f: ARROW }, { b: 16, f: HOME }],
  STAY,
  // 5: tight diagonal line
  [{ b: 0, f: HOME }, { b: 7, f: ECH_L }, { b: 9, f: ECH_L }, { b: 16, f: HOME }],
  STAY,
  // 7 (finale): everyone mirrors across the lane and back
  [{ b: 0, f: HOME }, { b: 7, f: MIRROR_HOME }, { b: 9, f: MIRROR_HOME }, { b: 16, f: HOME }],
];

const smoother = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const DELAY_OPTS = [0, 0.1, 0.2, 0.3];
// Per-skater side-step options: [along-track metres, lateral metres]
const STEP_OPTS = [
  [0, 0], [0.8, 0], [-0.8, 0], [1.4, 0], [-1.4, 0], [2.0, 0], [-2.0, 0], [0, 0.6], [0, -0.6], [0, 1.0], [0, -1.0],
];

function posAt(plan, i, s) {
  const maxD = Math.max(...plan.delay);
  const e = smoother((s - plan.delay[i]) / (1 - maxD));
  const [l0, d0] = plan.from[i];
  const [l1, d1] = plan.to[i];
  const bump = Math.sin(Math.PI * e);
  const step = plan.step[i];
  return [l0 + (l1 - l0) * e + step[1] * bump, d0 + (d1 - d0) * e + step[0] * bump];
}

const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * ALONG_SCALE);
const USER_POS = [USER_LANE, 0];
const SAMPLES = 60;

/** Minimum body-centre separation over a transition (user included); -1 if out of lane bounds. */
export function planClearance(plan, bailBelow = -Infinity) {
  let min = Infinity;
  for (let k = 0; k <= SAMPLES; k++) {
    const s = k / SAMPLES;
    const p = [0, 1, 2, 3, 4].map((i) => posAt(plan, i, s));
    for (let i = 0; i < 5; i++) {
      if (p[i][0] < LANE_MIN || p[i][0] > LANE_MAX || p[i][1] < DS_MIN || p[i][1] > DS_MAX) return -1;
      min = Math.min(min, dist(p[i], USER_POS));
      for (let j = i + 1; j < 5; j++) min = Math.min(min, dist(p[i], p[j]));
      if (min < bailBelow) return min;
    }
  }
  return min;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scorePlan(plan) {
  const cl = planClearance(plan);
  if (cl < 0) return { cl, score: -1 };
  const moved = plan.step.filter((st) => st[0] || st[1]).length;
  const late = plan.delay.filter((d) => d > 0).length;
  return { cl, score: Math.min(cl, TARGET_CLEARANCE) - 0.03 * moved - 0.01 * late + 0.001 * cl };
}

function planTransition(from, to) {
  const rand = rng(1234);
  let best = null;
  for (let restart = 0; restart < 80; restart++) {
    const plan = {
      from,
      to,
      delay: [0, 0, 0, 0, 0].map(() => (restart === 0 ? 0 : DELAY_OPTS[Math.floor(rand() * DELAY_OPTS.length)])),
      step: [0, 0, 0, 0, 0].map(() => (restart === 0 ? STEP_OPTS[0] : STEP_OPTS[Math.floor(rand() * STEP_OPTS.length)])),
    };
    let cur = scorePlan(plan);
    for (let sweep = 0; sweep < 6; sweep++) {
      let improved = false;
      for (let i = 0; i < 5; i++) {
        for (const d of DELAY_OPTS) {
          const old = plan.delay[i];
          if (d === old) continue;
          plan.delay[i] = d;
          const sc = scorePlan(plan);
          if (sc.score > cur.score + 1e-9) {
            cur = sc;
            improved = true;
          } else plan.delay[i] = old;
        }
        for (const st of STEP_OPTS) {
          const old = plan.step[i];
          if (st === old) continue;
          plan.step[i] = st;
          const sc = scorePlan(plan);
          if (sc.score > cur.score + 1e-9) {
            cur = sc;
            improved = true;
          } else plan.step[i] = old;
        }
      }
      if (!improved) break;
    }
    if (!best || cur.score > best.score) {
      best = { score: cur.score, plan: { from, to, delay: [...plan.delay], step: plan.step.map((x) => [...x]), clearance: cur.cl } };
    }
  }
  return best.plan;
}

import PLAN_CACHE from './skateFormationPlans.js';

const PLAN_KEY = JSON.stringify([ROUTINE_KEYS, ALONG_SCALE, LANE_MIN, LANE_MAX]);

/** Plan every transition from scratch (slow — run offline via tools/plan_formation.mjs). */
export function planAll() {
  return ROUTINE_KEYS.map((keys) =>
    keys.map((k, idx) => {
      if (idx === 0) return null;
      const prev = keys[idx - 1];
      const same = prev.f.every((p, i) => p[0] === k.f[i][0] && p[1] === k.f[i][1]);
      return same ? null : planTransition(prev.f, k.f);
    })
  );
}

export function planCacheKey() {
  return PLAN_KEY;
}

let PLANS = null;
export function getPlans() {
  if (!PLANS) PLANS = PLAN_CACHE && PLAN_CACHE.key === PLAN_KEY ? PLAN_CACHE.plans : planAll();
  return PLANS;
}

/** Crew [lane, ds] targets for a given routine index & beat within it (0..16). */
export function sampleFormation(routineIdx, routineBeat, out) {
  const plans = getPlans()[routineIdx];
  const keys = ROUTINE_KEYS[routineIdx];
  const res = out || [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
  const t = Math.max(0, Math.min(16, routineBeat));
  let k = 1;
  while (k < keys.length - 1 && t > keys[k].b) k++;
  const k0 = keys[k - 1];
  const k1 = keys[k];
  const plan = plans[k];
  if (!plan) {
    const f = t >= k1.b ? k1.f : k0.f;
    for (let i = 0; i < 5; i++) {
      res[i][0] = f[i][0];
      res[i][1] = f[i][1];
    }
    return res;
  }
  const s = Math.max(0, Math.min(1, (t - k0.b) / Math.max(1e-4, k1.b - k0.b)));
  for (let i = 0; i < 5; i++) {
    const p = posAt(plan, i, s);
    res[i][0] = p[0];
    res[i][1] = p[1];
  }
  return res;
}

/**
 * Radially-aligned arc length: the skater on lane R that sits radially beside
 * user-lane arc length sigma (straights match 1:1, arcs scale by R / R0).
 */
export function alignedLaneS(sigma, R, straightLen, userLane = USER_LANE) {
  const arc0 = Math.PI * userLane;
  const L0 = 2 * straightLen + 2 * arc0;
  const sg = ((sigma % L0) + L0) % L0;
  const k = R / userLane;
  if (sg < straightLen) return sg;
  if (sg < straightLen + arc0) return straightLen + (sg - straightLen) * k;
  if (sg < 2 * straightLen + arc0) return straightLen + Math.PI * R + (sg - straightLen - arc0);
  return 2 * straightLen + Math.PI * R + (sg - 2 * straightLen - arc0) * k;
}
