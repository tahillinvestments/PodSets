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

const ARROW = [
  [10.35, -1.8], // A
  [7.95, -1.8], // B
  [9.15, -5.5], // C (tail)
  [8.55, -3.7], // D
  [9.75, -3.7], // E
];
// Diagonal line, left-front to right-back (lanes ascend as ds falls)
const ECH_L = [
  [9.4, -4.0], // A
  [8.0, -1.4], // B
  [10.1, -5.3], // C
  [8.7, -2.7], // D
  [10.8, -6.6], // E
];
const ECH_R = [
  [10.7, -1.4],
  [9.3, -5.3],
  [8.6, -6.6], // C
  [10.0, -2.7],
  [7.9, -4.0],
];

// C drops back to open the centre lane so the rear pair can cross in front of C
const withC = (form, ds) => form.map((p, i) => (i === 2 ? [p[0], ds] : p));
const SWAP_FRONT_REAR = withC(permute([1, 0, 2, 4, 3]), -5.0); // A<->B, D<->E cross
const SWAP_CD = permute([0, 1, 3, 2, 4]);
const BRAID_2 = permute([1, 0, 3, 2, 4]);
const ROT_REAR = permute([0, 1, 3, 4, 2]); // C->D, D->E, E->C slot rotation
const MIRROR_HOME = withC(mirror(HOME), -5.0);

// Keyframes: { b: beat (0..16), f: formation }. Start and end are HOME so
// routines chain seamlessly.
export const ROUTINE_KEYS = [
  // 0: front & rear pairs cross (scissor) and cross back
  [{ b: 0, f: HOME }, { b: 2, f: HOME }, { b: 6, f: SWAP_FRONT_REAR }, { b: 9, f: SWAP_FRONT_REAR }, { b: 13, f: HOME }, { b: 16, f: HOME }],
  // 1: open into an arrow, hold, close
  [{ b: 0, f: HOME }, { b: 4, f: ARROW }, { b: 11, f: ARROW }, { b: 15, f: HOME }, { b: 16, f: HOME }],
  // 2 (backward pivot): calm rear rotation
  [{ b: 0, f: HOME }, { b: 3, f: HOME }, { b: 7, f: ROT_REAR }, { b: 10, f: ROT_REAR }, { b: 14, f: HOME }, { b: 16, f: HOME }],
  // 3: diagonal echelon sweeping across
  [{ b: 0, f: HOME }, { b: 4, f: ECH_L }, { b: 9, f: ECH_L }, { b: 13, f: HOME }, { b: 16, f: HOME }],
  // 4: braid — pairs swap in sequence
  [{ b: 0, f: HOME }, { b: 3, f: SWAP_FRONT_REAR }, { b: 6, f: BRAID_2 }, { b: 9, f: BRAID_2 }, { b: 12, f: SWAP_CD }, { b: 14.5, f: HOME }, { b: 16, f: HOME }],
  // 5: full mirror flip (everyone crosses the lane) and back
  [{ b: 0, f: HOME }, { b: 4, f: MIRROR_HOME }, { b: 9, f: MIRROR_HOME }, { b: 13, f: HOME }, { b: 16, f: HOME }],
  // 6 (backward pivot): wide arrow
  [{ b: 0, f: HOME }, { b: 4, f: ARROW }, { b: 12, f: ARROW }, { b: 16, f: HOME }],
  // 7 finale: echelon left -> echelon right (crossing) -> arrow -> home
  [{ b: 0, f: HOME }, { b: 3, f: ECH_L }, { b: 6, f: ECH_L }, { b: 9.5, f: ECH_R }, { b: 11, f: ECH_R }, { b: 14, f: ARROW }, { b: 16, f: HOME }],
];

const smoother = (t) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const DELAY_OPTS = [0, 0.15, 0.3, 0.45];
// Per-skater side-step options: [along-track metres, lateral metres]
const STEP_OPTS = [
  [0, 0], [1.2, 0], [-1.2, 0], [2.0, 0], [-2.0, 0], [2.8, 0], [-2.8, 0],
  [0, 0.9], [0, -0.9], [0, 1.6], [0, -1.6],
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
      if (p[i][0] < LANE_MIN || p[i][0] > LANE_MAX) return -1;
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
