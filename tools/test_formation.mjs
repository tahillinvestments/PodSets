// Verifies crew formations never overlap, using true oval geometry.
import { sampleFormation, getPlans, alignedLaneS, USER_LANE, ROUTINE_KEYS } from '../src/studios/musicStudio/skateFormation.js';
const S = 18, H = S / 2;
function xz(sRaw, R) {
  const arc = Math.PI * R, tot = 2 * S + 2 * arc;
  const s = ((sRaw % tot) + tot) % tot;
  if (s < S) return [-H + s, R];
  if (s < S + arc) { const th = Math.PI / 2 - (s - S) / R; return [H + Math.cos(th) * R, Math.sin(th) * R]; }
  if (s < 2 * S + arc) return [H - (s - S - arc), -R];
  const th = -Math.PI / 2 - (s - 2 * S - arc) / R; return [-H + Math.cos(th) * R, Math.sin(th) * R];
}
const t0 = performance.now();
const plans = getPlans();
console.log('plan time ms', Math.round(performance.now() - t0));
plans.forEach((r, ri) => r.forEach((p, k) => p && console.log(`R${ri} k${k} clearance ${p.clearance.toFixed(2)} delay ${p.delay} step ${JSON.stringify(p.step)}`)));
const L0 = 2 * S + 2 * Math.PI * USER_LANE;
const f = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
let global = Infinity;
for (let ri = 0; ri < 8; ri++) {
  let min = Infinity, at = '';
  for (let b = 0; b <= 16; b += 0.05) {
    sampleFormation(ri, b, f);
    for (let sig = 0; sig < L0; sig += 0.5) {
      const pts = [xz(sig, USER_LANE)];
      for (let i = 0; i < 5; i++) pts.push(xz(alignedLaneS(sig + f[i][1], f[i][0], S), f[i][0]));
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < min) { min = d; at = `beat ${b.toFixed(2)} pair ${i}-${j} sigma ${sig}`; }
      }
    }
  }
  global = Math.min(global, min);
  console.log(`routine ${ri} min separation ${min.toFixed(2)} m (${at})`);
}
console.log('GLOBAL MIN', global.toFixed(2));
