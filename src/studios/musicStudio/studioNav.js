// Pure 2D Studio 05 Obstacle Colliders, Continuous Sliding & Grid A* Navigation
// Zero Three.js or DOM dependencies so Node tests can verify every route directly.

// maxX extends east of the main room (wall at x = 5.8) to cover the A&R room (interior x 6.02..10.52).
// maxZ extends south of the main room (wall at z = 4.1) to cover HV Lab (interior z 4.32..10.62).
export const ROOM_BOUNDS = { minX: -5.32, maxX: 10.82, minZ: -3.65, maxZ: 10.62 };
export const CHAR_RADIUS = 0.27;
export const BOOTH_DOOR = { x: 2.40, z: 0.92 };

// A&R room geometry shared by nav + 3D scene (world coordinates, metres)
export const AR_ROOM = {
  wallX: 5.8, // main-room right wall inner face
  wallT: 0.22,
  minX: 6.02,
  maxX: 10.52,
  minZ: -0.4,
  maxZ: 4.1,
  doorZ0: 1.75,
  doorZ1: 2.95,
  doorH: 2.35,
};

// HV Lab geometry shared by nav + 3D scene (south of main room's back wall)
export const HV_LAB = {
  wallZ: 4.1,
  wallT: 0.22,
  minX: -3.5,
  maxX: 3.5,
  minZ: 4.32,
  maxZ: 10.62,
  doorX0: -0.85,
  doorX1: 0.55,
  doorH: 2.35,
};

export const ANCHORS = {
  spawn: { x: 0.15, z: -0.15, rotY: -0.35 },
  lounge: { x: -2.38, z: 2.66, rotY: Math.PI - 0.15 },
  perform: { x: 2.22, z: -1.75, rotY: Math.PI / 2 },
  console: { x: -1.63, z: -0.98, rotY: Math.PI },
  ar: { x: 8.30, z: 0.96, rotY: Math.PI },
  arDoorOutside: { x: 4.85, z: 2.35, rotY: Math.PI / 2 },
  hvLab: { x: -0.15, z: 6.10, rotY: 0 },
  hvDesk: { x: 0.0, z: 8.48, rotY: 0 },
  hvCouch: { x: -2.58, z: 6.90, rotY: Math.PI / 2 },
};

export const APPROACH = {
  console: { x: -0.92, z: -0.52 },
  ar: { x: 8.30, z: 1.78 },
  lounge: { x: -0.84, z: 2.22 },
  loungeLegroom: { x: -2.38, z: 2.18 },
  hvLab: { x: -0.15, z: 5.40 },
  hvDesk: { x: 0.0, z: 7.72 },
  hvCouch: { x: -1.90, z: 6.90 },
};

export const AABB_COLLIDERS = [
  { id: 'consoleDesk', minX: -3.92, maxX: 0.62, minZ: -3.05, maxZ: -1.32 },
  { id: 'sofaRear', minX: -4.54, maxX: -1.16, minZ: 2.30, maxZ: 3.38 },
  { id: 'sofaChaise', minX: -4.54, maxX: -3.40, minZ: 0.50, maxZ: 2.38 },
  { id: 'coffeeTable', minX: -2.84, maxX: -1.26, minZ: 1.04, maxZ: 2.08 },
  { id: 'credenza', minX: 0.95, maxX: 3.75, minZ: 3.32, maxZ: 4.05 },
  { id: 'boothGlassLeft', minX: 1.48, maxX: 1.86, minZ: -4.05, maxZ: 1.02 },
  { id: 'boothGlassFrontR', minX: 2.94, maxX: 5.75, minZ: 0.78, maxZ: 1.08 },
  { id: 'boothPiano', minX: 4.19, maxX: 5.18, minZ: -2.60, maxZ: -1.10 },
  { id: 'boothAmp', minX: 4.20, maxX: 5.12, minZ: -3.72, maxZ: -3.04 },
  // Main-room right wall (door gap z 1.75..2.95 is closed by the arDoor collider while locked)
  { id: 'rightWallN', minX: 5.60, maxX: 6.05, minZ: -5, maxZ: AR_ROOM.doorZ0 },
  { id: 'rightWallS', minX: 5.60, maxX: 6.05, minZ: AR_ROOM.doorZ1, maxZ: 5 },
  // A&R room shell: north wall, east wall, and the void north of it
  { id: 'arNorthWall', minX: 5.60, maxX: 12, minZ: -5, maxZ: AR_ROOM.minZ + 0.02 },
  { id: 'arEastWall', minX: AR_ROOM.maxX - 0.08, maxX: 12, minZ: -5, maxZ: 5 },
  // Back wall (z = 4.1) segmented around HV Lab portal + exterior void bounds
  { id: 'backWallW', minX: -6.0, maxX: HV_LAB.doorX0, minZ: 3.92, maxZ: 4.34 },
  { id: 'backWallE', minX: HV_LAB.doorX1, maxX: 12.0, minZ: 3.92, maxZ: 4.34 },
  { id: 'hvVoidW', minX: -6.0, maxX: HV_LAB.minX + 0.08, minZ: 3.92, maxZ: 11.4 },
  { id: 'hvVoidE', minX: HV_LAB.maxX - 0.08, maxX: 12.0, minZ: 3.92, maxZ: 11.4 },
  { id: 'hvSouthWall', minX: HV_LAB.minX - 0.2, maxX: HV_LAB.maxX + 0.2, minZ: HV_LAB.maxZ - 0.08, maxZ: 11.4 },
  // HV Lab furniture (desk at south end, couch + coffee table along west side)
  { id: 'hvDesk', minX: -1.30, maxX: 1.30, minZ: 8.90, maxZ: 9.90 },
  { id: 'hvSpeakerL', minX: -2.02, maxX: -1.42, minZ: 9.24, maxZ: 9.84 },
  { id: 'hvSpeakerR', minX: 1.42, maxX: 2.02, minZ: 9.24, maxZ: 9.84 },
  { id: 'hvCouch', minX: -3.25, maxX: -2.25, minZ: 5.70, maxZ: 8.10 },
  { id: 'hvCoffeeTable', minX: -1.55, maxX: -0.95, minZ: 6.15, maxZ: 7.65 },
];

// Locked A&R door collider (removed while the door is open)
const AR_DOOR_COLLIDER = { id: 'arDoor', minX: 5.60, maxX: 6.05, minZ: AR_ROOM.doorZ0, maxZ: AR_ROOM.doorZ1 };
AABB_COLLIDERS.push(AR_DOOR_COLLIDER);
// A&R furniture (arSofa kept south of doorZ1 = 2.95 for smooth doorway exit)
AABB_COLLIDERS.push(
  { id: 'arDesk', minX: 7.05, maxX: 9.55, minZ: -0.40, maxZ: 0.62 },
  { id: 'arSofa', minX: 6.05, maxX: 6.95, minZ: 3.02, maxZ: 4.20 },
  { id: 'arTable', minX: 7.65, maxX: 8.75, minZ: 2.85, maxZ: 3.55 },
  { id: 'arSpeakerL', minX: 6.55, maxX: 7.05, minZ: -0.40, maxZ: 0.05 },
  { id: 'arSpeakerR', minX: 9.55, maxX: 10.05, minZ: -0.40, maxZ: 0.05 }
);

export const CIRCLE_COLLIDERS = [
  { id: 'producerChair', x: -1.63, z: -0.87, r: 0.36 },
  { id: 'arChair', x: 8.30, z: 1.06, r: 0.36 },
  { id: 'hvChair', x: 0.0, z: 8.40, r: 0.36 },
  { id: 'accentChair', x: -0.22, z: 1.38, r: 0.50 },
  { id: 'arcLamp', x: -4.95, z: 3.42, r: 0.28 },
  { id: 'planter', x: 4.85, z: 3.35, r: 0.44 },
  { id: 'boothMicStand', x: 3.15, z: -1.75, r: 0.32 },
  { id: 'boothMicBoom', x: 2.80, z: -1.75, r: 0.22 },
  { id: 'boothMusicStand', x: 2.58, z: -1.25, r: 0.26 },
  { id: 'boothStool', x: 3.95, z: -0.45, r: 0.28 },
  { id: 'boothTrapBack', x: 5.55, z: -3.82, r: 0.30 },
  { id: 'boothTrapFront', x: 5.55, z: 0.72, r: 0.30 },
];

export function isInsideBooth(x, z) {
  return x > 1.70 && x < 5.68 && z < 0.88 && z > -3.95;
}

export function isInsideHvLab(x, z) {
  return x > HV_LAB.minX && x < HV_LAB.maxX && z > HV_LAB.wallZ + 0.05 && z < HV_LAB.maxZ;
}

function clampVal(v, minV, maxV) {
  return v < minV ? minV : v > maxV ? maxV : v;
}

export function isPointBlocked(x, z, r = CHAR_RADIUS) {
  if (
    x < ROOM_BOUNDS.minX + r ||
    x > ROOM_BOUNDS.maxX - r ||
    z < ROOM_BOUNDS.minZ + r ||
    z > ROOM_BOUNDS.maxZ - r
  ) {
    return true;
  }

  const rSq = r * r;
  for (let i = 0; i < AABB_COLLIDERS.length; i++) {
    const box = AABB_COLLIDERS[i];
    const cx = clampVal(x, box.minX, box.maxX);
    const cz = clampVal(z, box.minZ, box.maxZ);
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < rSq) {
      return true;
    }
  }

  for (let i = 0; i < CIRCLE_COLLIDERS.length; i++) {
    const c = CIRCLE_COLLIDERS[i];
    const minD = c.r + r;
    const dx = x - c.x;
    const dz = z - c.z;
    if (dx * dx + dz * dz < minD * minD) {
      return true;
    }
  }

  return false;
}

export function clampAndSlidePosition(x, z, r = CHAR_RADIUS) {
  let nx = clampVal(x, ROOM_BOUNDS.minX + r, ROOM_BOUNDS.maxX - r);
  let nz = clampVal(z, ROOM_BOUNDS.minZ + r, ROOM_BOUNDS.maxZ - r);

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < AABB_COLLIDERS.length; i++) {
      const box = AABB_COLLIDERS[i];
      const cx = clampVal(nx, box.minX, box.maxX);
      const cz = clampVal(nz, box.minZ, box.maxZ);
      const dx = nx - cx;
      const dz = nz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        if (distSq > 1e-8) {
          const d = Math.sqrt(distSq);
          const push = r - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          const penL = Math.abs(nx - box.minX);
          const penR = Math.abs(box.maxX - nx);
          const penT = Math.abs(nz - box.minZ);
          const penB = Math.abs(box.maxZ - nz);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) nx = box.minX - r;
          else if (m === penR) nx = box.maxX + r;
          else if (m === penT) nz = box.minZ - r;
          else nz = box.maxZ + r;
        }
      }
    }

    for (let i = 0; i < CIRCLE_COLLIDERS.length; i++) {
      const c = CIRCLE_COLLIDERS[i];
      const dx = nx - c.x;
      const dz = nz - c.z;
      const minD = c.r + r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const push = minD - d;
          nx += (dx / d) * push;
          nz += (dz / d) * push;
        } else {
          nz = c.z + minD;
        }
      }
    }

    nx = clampVal(nx, ROOM_BOUNDS.minX + r, ROOM_BOUNDS.maxX - r);
    nz = clampVal(nz, ROOM_BOUNDS.minZ + r, ROOM_BOUNDS.maxZ - r);
  }

  return [nx, nz];
}

export function moveWithCollision(fromX, fromZ, toX, toZ, r = CHAR_RADIUS) {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-6) {
    return clampAndSlidePosition(fromX, fromZ, r);
  }

  const steps = Math.max(1, Math.ceil(dist / 0.055));
  let curX = fromX;
  let curZ = fromZ;

  for (let s = 1; s <= steps; s++) {
    const frac = 1 / (steps - s + 1);
    const nextTargetX = curX + (toX - curX) * frac;
    const nextTargetZ = curZ + (toZ - curZ) * frac;
    const [slidX, slidZ] = clampAndSlidePosition(nextTargetX, nextTargetZ, r);
    // Stop cleanly if pushed backwards or blocked across thin glass walls
    if (Math.hypot(slidX - curX, slidZ - curZ) < 1e-5) {
      break;
    }
    curX = slidX;
    curZ = slidZ;
  }

  return clampAndSlidePosition(curX, curZ, r);
}

export function isSegmentClear(x0, z0, x1, z1, r = CHAR_RADIUS) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  if (dist < 1e-4) return !isPointBlocked(x0, z0, r);
  const steps = Math.max(2, Math.ceil(dist / 0.055));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const z = z0 + (z1 - z0) * t;
    if (isPointBlocked(x, z, r)) {
      return false;
    }
  }
  return true;
}

export function findNearestWalkable(targetX, targetZ, r = CHAR_RADIUS) {
  const cx = clampVal(targetX, ROOM_BOUNDS.minX + r, ROOM_BOUNDS.maxX - r);
  const cz = clampVal(targetZ, ROOM_BOUNDS.minZ + r, ROOM_BOUNDS.maxZ - r);
  if (!isPointBlocked(cx, cz, r)) return { x: cx, z: cz };

  const [slidX, slidZ] = clampAndSlidePosition(cx, cz, r);
  if (!isPointBlocked(slidX, slidZ, r)) return { x: slidX, z: slidZ };

  let best = null;
  let bestDistSq = Infinity;
  for (let rad = 0.14; rad <= 2.6; rad += 0.14) {
    const samples = Math.max(12, Math.ceil((Math.PI * 2 * rad) / 0.16));
    for (let k = 0; k < samples; k++) {
      const a = (k / samples) * Math.PI * 2;
      const sx = cx + Math.cos(a) * rad;
      const sz = cz + Math.sin(a) * rad;
      if (!isPointBlocked(sx, sz, r)) {
        const dSq = (sx - cx) * (sx - cx) + (sz - cz) * (sz - cz);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { x: sx, z: sz };
        }
      }
    }
    if (best) return best;
  }

  return { x: ANCHORS.spawn.x, z: ANCHORS.spawn.z };
}

// =============================================================================
// 2D WALKABILITY GRID & A* PATHFINDING
// =============================================================================
const GRID_CELL = 0.16;
const GRID_ORIGIN_X = ROOM_BOUNDS.minX + CHAR_RADIUS;
const GRID_ORIGIN_Z = ROOM_BOUNDS.minZ + CHAR_RADIUS;
const GRID_COLS = Math.floor((ROOM_BOUNDS.maxX - CHAR_RADIUS - GRID_ORIGIN_X) / GRID_CELL) + 1;
const GRID_ROWS = Math.floor((ROOM_BOUNDS.maxZ - CHAR_RADIUS - GRID_ORIGIN_Z) / GRID_CELL) + 1;
const GRID_TOTAL = GRID_COLS * GRID_ROWS;
const WALK_GRID = new Uint8Array(GRID_TOTAL);

function cellCenterX(col) {
  return GRID_ORIGIN_X + col * GRID_CELL;
}
function cellCenterZ(row) {
  return GRID_ORIGIN_Z + row * GRID_CELL;
}

function rebuildWalkGrid() {
  for (let row = 0; row < GRID_ROWS; row++) {
    const z = cellCenterZ(row);
    for (let col = 0; col < GRID_COLS; col++) {
      const x = cellCenterX(col);
      WALK_GRID[row * GRID_COLS + col] = isPointBlocked(x, z, CHAR_RADIUS) ? 0 : 1;
    }
  }
}
rebuildWalkGrid();

/** Open/close the A&R door for navigation (collision + A* grid). */
export function setArDoorOpen(open) {
  const idx = AABB_COLLIDERS.indexOf(AR_DOOR_COLLIDER);
  if (open && idx >= 0) AABB_COLLIDERS.splice(idx, 1);
  else if (!open && idx < 0) AABB_COLLIDERS.push(AR_DOOR_COLLIDER);
  else return;
  rebuildWalkGrid();
}

export function isInsideArRoom(x, z) {
  return x > AR_ROOM.minX && x < AR_ROOM.maxX && z > AR_ROOM.minZ && z < AR_ROOM.maxZ;
}

function worldToGrid(x, z) {
  const col = clampVal(Math.round((x - GRID_ORIGIN_X) / GRID_CELL), 0, GRID_COLS - 1);
  const row = clampVal(Math.round((z - GRID_ORIGIN_Z) / GRID_CELL), 0, GRID_ROWS - 1);
  return [col, row];
}

function findNearestWalkableCell(x, z) {
  const [c0, r0] = worldToGrid(x, z);
  const idx0 = r0 * GRID_COLS + c0;
  if (WALK_GRID[idx0] === 1) return [c0, r0];

  let bestC = -1;
  let bestR = -1;
  let bestDist = Infinity;
  for (let rad = 1; rad <= 16; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) continue;
        if (WALK_GRID[r * GRID_COLS + c] === 1) {
          const dx = cellCenterX(c) - x;
          const dz = cellCenterZ(r) - z;
          const d = dx * dx + dz * dz;
          if (d < bestDist) {
            bestDist = d;
            bestC = c;
            bestR = r;
          }
        }
      }
    }
    if (bestC >= 0) return [bestC, bestR];
  }
  return [c0, r0];
}

const NEIGHBORS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

const astarG = new Float32Array(GRID_TOTAL);
const astarF = new Float32Array(GRID_TOTAL);
const astarParent = new Int32Array(GRID_TOTAL);
const astarClosed = new Uint8Array(GRID_TOTAL);
const astarInOpen = new Uint8Array(GRID_TOTAL);

function runGridAStar(startX, startZ, goalX, goalZ) {
  if (isSegmentClear(startX, startZ, goalX, goalZ, CHAR_RADIUS)) {
    return [{ x: goalX, z: goalZ }];
  }

  const [sc, sr] = findNearestWalkableCell(startX, startZ);
  const [gc, gr] = findNearestWalkableCell(goalX, goalZ);
  const startIdx = sr * GRID_COLS + sc;
  const goalIdx = gr * GRID_COLS + gc;

  if (WALK_GRID[startIdx] === 0 || WALK_GRID[goalIdx] === 0) {
    return [{ x: goalX, z: goalZ }];
  }
  if (startIdx === goalIdx) {
    return [{ x: goalX, z: goalZ }];
  }

  astarG.fill(Infinity);
  astarF.fill(Infinity);
  astarParent.fill(-1);
  astarClosed.fill(0);
  astarInOpen.fill(0);

  // Simple sorted binary min-heap on cell indices
  const heap = [startIdx];
  astarG[startIdx] = 0;
  astarF[startIdx] = Math.hypot(gc - sc, gr - sr);
  astarInOpen[startIdx] = 1;

  const pushHeap = (idx) => {
    heap.push(idx);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (astarF[heap[p]] <= astarF[heap[i]]) break;
      const tmp = heap[p];
      heap[p] = heap[i];
      heap[i] = tmp;
      i = p;
    }
  };

  const popHeap = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      const n = heap.length;
      while (true) {
        let best = i;
        const l = i * 2 + 1;
        const r = i * 2 + 2;
        if (l < n && astarF[heap[l]] < astarF[heap[best]]) best = l;
        if (r < n && astarF[heap[r]] < astarF[heap[best]]) best = r;
        if (best === i) break;
        const tmp = heap[i];
        heap[i] = heap[best];
        heap[best] = tmp;
        i = best;
      }
    }
    return top;
  };

  let found = false;
  while (heap.length > 0) {
    const cur = popHeap();
    astarInOpen[cur] = 0;
    if (cur === goalIdx) {
      found = true;
      break;
    }
    if (astarClosed[cur]) continue;
    astarClosed[cur] = 1;

    const cc = cur % GRID_COLS;
    const cr = (cur / GRID_COLS) | 0;

    for (let k = 0; k < NEIGHBORS.length; k++) {
      const [dc, dr, stepCost] = NEIGHBORS[k];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) continue;
      const nIdx = nr * GRID_COLS + nc;
      if (astarClosed[nIdx] || WALK_GRID[nIdx] === 0) continue;

      // Prevent diagonal corner cutting next to obstacles or thin glass walls
      if (dc !== 0 && dr !== 0) {
        if (WALK_GRID[cr * GRID_COLS + nc] === 0 || WALK_GRID[nr * GRID_COLS + cc] === 0) {
          continue;
        }
      }

      const candG = astarG[cur] + stepCost;
      if (candG < astarG[nIdx]) {
        astarParent[nIdx] = cur;
        astarG[nIdx] = candG;
        astarF[nIdx] = candG + Math.hypot(gc - nc, gr - nr);
        if (!astarInOpen[nIdx]) {
          astarInOpen[nIdx] = 1;
          pushHeap(nIdx);
        }
      }
    }
  }

  if (!found) {
    const fallback = findNearestWalkable(goalX, goalZ, CHAR_RADIUS);
    return [fallback];
  }

  // Reconstruct raw path from start to goal
  const raw = [];
  let trace = goalIdx;
  while (trace >= 0 && trace !== startIdx) {
    raw.push({ x: cellCenterX(trace % GRID_COLS), z: cellCenterZ((trace / GRID_COLS) | 0) });
    trace = astarParent[trace];
  }
  raw.reverse();

  // Replace end cell with exact continuous goal if walkable
  if (raw.length > 0 && !isPointBlocked(goalX, goalZ, CHAR_RADIUS)) {
    raw[raw.length - 1] = { x: goalX, z: goalZ };
  } else if (raw.length === 0) {
    raw.push({ x: goalX, z: goalZ });
  }

  // Greedy line-of-sight string pulling
  const full = [{ x: startX, z: startZ }, ...raw];
  const smoothed = [];
  let anchorIdx = 0;
  while (anchorIdx < full.length - 1) {
    let furthest = anchorIdx + 1;
    for (let test = full.length - 1; test > anchorIdx + 1; test--) {
      if (
        isSegmentClear(
          full[anchorIdx].x,
          full[anchorIdx].z,
          full[test].x,
          full[test].z,
          CHAR_RADIUS
        )
      ) {
        furthest = test;
        break;
      }
    }
    smoothed.push(full[furthest]);
    anchorIdx = furthest;
  }

  return smoothed.length > 0 ? smoothed : [{ x: goalX, z: goalZ }];
}

export function computeNavPath(
  startX,
  startZ,
  endX,
  endZ,
  { targetMode = 'walk', currentMode = 'walk' } = {}
) {
  const waypoints = [];
  let navStartX = startX;
  let navStartZ = startZ;

  // Undock smoothly from seated lounge sofa, producer chair, HV desk, or HV couch before running A*
  const nearLoungeSeat =
    currentMode === 'lounge' ||
    (startX < -1.15 && startZ > 2.20 && startZ < 3.60 && isPointBlocked(startX, startZ, CHAR_RADIUS));
  const nearConsoleSeat =
    currentMode === 'console' ||
    (Math.hypot(startX - ANCHORS.console.x, startZ - ANCHORS.console.z) < 0.48 &&
      isPointBlocked(startX, startZ, CHAR_RADIUS));
  const nearArSeat =
    currentMode === 'ar' ||
    (Math.hypot(startX - ANCHORS.ar.x, startZ - ANCHORS.ar.z) < 0.48 &&
      isPointBlocked(startX, startZ, CHAR_RADIUS));
  const nearHvDeskSeat =
    currentMode === 'hvDesk' ||
    (Math.hypot(startX - ANCHORS.hvDesk.x, startZ - ANCHORS.hvDesk.z) < 0.52 &&
      isPointBlocked(startX, startZ, CHAR_RADIUS));
  const nearHvCouchSeat =
    currentMode === 'hvCouch' ||
    (Math.hypot(startX - ANCHORS.hvCouch.x, startZ - ANCHORS.hvCouch.z) < 0.65 &&
      isPointBlocked(startX, startZ, CHAR_RADIUS));

  if (nearLoungeSeat) {
    waypoints.push({ x: APPROACH.loungeLegroom.x, z: APPROACH.loungeLegroom.z, dock: true });
    waypoints.push({ x: APPROACH.lounge.x, z: APPROACH.lounge.z, dock: true });
    navStartX = APPROACH.lounge.x;
    navStartZ = APPROACH.lounge.z;
  } else if (nearConsoleSeat) {
    waypoints.push({ x: APPROACH.console.x, z: APPROACH.console.z, dock: true });
    navStartX = APPROACH.console.x;
    navStartZ = APPROACH.console.z;
  } else if (nearArSeat) {
    waypoints.push({ x: APPROACH.ar.x, z: APPROACH.ar.z, dock: true });
    navStartX = APPROACH.ar.x;
    navStartZ = APPROACH.ar.z;
  } else if (nearHvDeskSeat) {
    waypoints.push({ x: APPROACH.hvDesk.x, z: APPROACH.hvDesk.z, dock: true });
    navStartX = APPROACH.hvDesk.x;
    navStartZ = APPROACH.hvDesk.z;
  } else if (nearHvCouchSeat) {
    waypoints.push({ x: APPROACH.hvCouch.x, z: APPROACH.hvCouch.z, dock: true });
    navStartX = APPROACH.hvCouch.x;
    navStartZ = APPROACH.hvCouch.z;
  } else if (isPointBlocked(navStartX, navStartZ, CHAR_RADIUS)) {
    const safeStart = findNearestWalkable(navStartX, navStartZ, CHAR_RADIUS);
    navStartX = safeStart.x;
    navStartZ = safeStart.z;
  }

  if (targetMode === 'lounge') {
    if (Math.hypot(navStartX - APPROACH.lounge.x, navStartZ - APPROACH.lounge.z) > 0.08) {
      const pts = runGridAStar(navStartX, navStartZ, APPROACH.lounge.x, APPROACH.lounge.z);
      waypoints.push(...pts);
    }
    waypoints.push({ x: APPROACH.loungeLegroom.x, z: APPROACH.loungeLegroom.z, dock: true });
    waypoints.push({ x: ANCHORS.lounge.x, z: ANCHORS.lounge.z, dock: true });
    return waypoints;
  }

  if (targetMode === 'console') {
    if (Math.hypot(navStartX - APPROACH.console.x, navStartZ - APPROACH.console.z) > 0.08) {
      const pts = runGridAStar(navStartX, navStartZ, APPROACH.console.x, APPROACH.console.z);
      waypoints.push(...pts);
    }
    waypoints.push({ x: ANCHORS.console.x, z: ANCHORS.console.z, dock: true });
    return waypoints;
  }

  if (targetMode === 'ar') {
    if (Math.hypot(navStartX - APPROACH.ar.x, navStartZ - APPROACH.ar.z) > 0.08) {
      const pts = runGridAStar(navStartX, navStartZ, APPROACH.ar.x, APPROACH.ar.z);
      waypoints.push(...pts);
    }
    waypoints.push({ x: ANCHORS.ar.x, z: ANCHORS.ar.z, dock: true });
    return waypoints;
  }

  if (targetMode === 'hvDesk') {
    if (Math.hypot(navStartX - APPROACH.hvDesk.x, navStartZ - APPROACH.hvDesk.z) > 0.08) {
      const pts = runGridAStar(navStartX, navStartZ, APPROACH.hvDesk.x, APPROACH.hvDesk.z);
      waypoints.push(...pts);
    }
    waypoints.push({ x: ANCHORS.hvDesk.x, z: ANCHORS.hvDesk.z, dock: true });
    return waypoints;
  }

  if (targetMode === 'hvCouch') {
    if (Math.hypot(navStartX - APPROACH.hvCouch.x, navStartZ - APPROACH.hvCouch.z) > 0.08) {
      const pts = runGridAStar(navStartX, navStartZ, APPROACH.hvCouch.x, APPROACH.hvCouch.z);
      waypoints.push(...pts);
    }
    waypoints.push({ x: ANCHORS.hvCouch.x, z: ANCHORS.hvCouch.z, dock: true });
    return waypoints;
  }

  if (targetMode === 'perform') {
    const goal = findNearestWalkable(ANCHORS.perform.x, ANCHORS.perform.z, CHAR_RADIUS);
    if (Math.hypot(navStartX - goal.x, navStartZ - goal.z) > 0.05) {
      const pts = runGridAStar(navStartX, navStartZ, goal.x, goal.z);
      waypoints.push(...pts);
    }
    return waypoints;
  }

  const safeGoal = findNearestWalkable(endX, endZ, CHAR_RADIUS);
  if (Math.hypot(navStartX - safeGoal.x, navStartZ - safeGoal.z) > 0.05) {
    const pts = runGridAStar(navStartX, navStartZ, safeGoal.x, safeGoal.z);
    waypoints.push(...pts);
  }
  return waypoints;
}
