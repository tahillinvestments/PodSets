import * as THREE from 'three';

const WHEEL_RADIUS = 0.031;

// Shared roller-skate model (crew NPCs + user avatars). Origin = ankle joint, +Z forward, sole bottom ~ y=-0.105.
export function buildQuadSkateMesh(bootMat, accentMat, wheelRimMat, soleMat) {
  const skate = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.78, roughness: 0.30 });
  const truckMat = new THREE.MeshStandardMaterial({ color: 0xc9d0da, metalness: 0.92, roughness: 0.22 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.38, metalness: 0.04 });
  const laceMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.80 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.70 });
  const linerMat = new THREE.MeshStandardMaterial({ color: 0x20222a, roughness: 0.9 });
  const boot = new THREE.Group();
  let cur = boot;
  const mk = (geo, mat, x, y, z, shadow) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (shadow) m.castShadow = true;
    cur.add(m);
    return m;
  };

  // --- Boot upper: one sculpted side-profile (z forward, y up) extruded across the foot width ---
  const P = new THREE.Shape();
  P.moveTo(-0.082, -0.098);          // heel bottom
  P.lineTo(0.158, -0.098);           // toe bottom
  P.quadraticCurveTo(0.184, -0.096, 0.182, -0.070); // toe round
  P.quadraticCurveTo(0.178, -0.046, 0.140, -0.040); // toe box top
  P.lineTo(0.082, -0.024);           // vamp rising to instep
  P.quadraticCurveTo(0.052, -0.012, 0.040, 0.020);  // instep to tongue
  P.lineTo(0.046, 0.088);            // front of shaft (high-top)
  P.lineTo(-0.058, 0.094);           // back top of collar
  P.lineTo(-0.074, 0.020);           // achilles curve
  P.quadraticCurveTo(-0.090, -0.020, -0.086, -0.062); // heel counter
  P.lineTo(-0.082, -0.098);
  const upperGeo = new THREE.ExtrudeGeometry(P, {
    depth: 0.030, bevelEnabled: true, bevelThickness: 0.030, bevelSize: 0.026, bevelSegments: 8, curveSegments: 16,
  });
  upperGeo.rotateY(-Math.PI / 2);     // extrude axis -> x, profile z stays forward
  upperGeo.translate(0, 0, 0);
  upperGeo.computeBoundingBox();
  const cx = (upperGeo.boundingBox.max.x + upperGeo.boundingBox.min.x) / 2;
  upperGeo.translate(-cx, 0, 0);
  mk(upperGeo, bootMat, 0, 0, 0, true);

  // Padded collar + dark liner showing at the cuff
  const collar = mk(new THREE.TorusGeometry(0.050, 0.012, 8, 18), accentMat, 0, 0.090, 0.000, false);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.0, 1.12, 1.0);
  const liner = mk(new THREE.CylinderGeometry(0.044, 0.044, 0.010, 14), linerMat, 0, 0.094, 0.000, false);
  liner.scale.set(1.0, 1.0, 1.10);

  // Toe cap + heel cup + side stripe in accent colour
  const toe = mk(new THREE.SphereGeometry(0.056, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), accentMat, 0, -0.072, 0.128, false);
  toe.scale.set(0.98, 0.78, 1.28);
  const heelCup = mk(new THREE.BoxGeometry(0.100, 0.052, 0.020), accentMat, 0, -0.068, -0.094, false);
  heelCup.rotation.x = -0.12;
  for (const sx of [-1, 1]) {
    const stripe = mk(new THREE.BoxGeometry(0.004, 0.012, 0.140), accentMat, sx * 0.0545, -0.052, 0.010, false);
    stripe.rotation.x = -0.05;
  }

  // Tongue + crossing laces down the slanted instep, with a front eyelet row
  const tongue = mk(new THREE.BoxGeometry(0.050, 0.008, 0.100), bootMat, 0, 0.016, 0.060, false);
  tongue.rotation.x = -1.15;
  tongue.position.set(0, 0.026, 0.056);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const ly = -0.020 + t * 0.098;
    const lz = 0.092 - t * 0.050;
    const lace = mk(new THREE.CylinderGeometry(0.0046, 0.0046, 0.070, 6), laceMat, 0, ly, lz, false);
    lace.rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
      mk(new THREE.SphereGeometry(0.0062, 6, 5), plateMat, sx * 0.036, ly, lz - 0.002, false);
    }
  }
  // Bow
  for (const sx of [-1, 1]) {
    const loop = mk(new THREE.TorusGeometry(0.014, 0.0035, 5, 10), laceMat, sx * 0.016, 0.082, 0.046, false);
    loop.rotation.y = Math.PI / 2 - sx * 0.5;
  }

  // Sole slab + raised heel block
  const soleG = new THREE.CapsuleGeometry(0.052, 0.17, 6, 16); soleG.rotateX(Math.PI / 2); const sl = mk(soleG, soleMat, 0, -0.1045, 0.044, false); sl.scale.set(1.0, 0.16, 1.0);

  cur = skate;
  boot.scale.setScalar(0.9);
  boot.position.set(0, -0.01, 0.003);
  skate.add(boot);

  // Aluminium chassis plate, riser pads, trucks, kingpins and cushions
  const plG = new THREE.CapsuleGeometry(0.038, 0.17, 4, 12); plG.rotateX(Math.PI / 2); const pl = mk(plG, plateMat, 0, -0.1155, 0.046, false); pl.scale.set(1.0, 0.14, 1.0);
  const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.032, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.58, WHEEL_RADIUS * 0.58, 0.034, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.30, WHEEL_RADIUS * 0.30, 0.036, 10);
  rimGeo.rotateZ(Math.PI / 2);

  const wheels = [];
  for (const tz of [-0.040, 0.118]) {
    mk(new THREE.BoxGeometry(0.070, 0.016, 0.060), plateMat, 0, -0.1255, tz, false);
    const cush = mk(new THREE.CylinderGeometry(0.014, 0.017, 0.018, 10), cushionMat, 0, -0.1385, tz, false);
    cush.scale.set(1, 1, 1);
    const hanger = mk(new THREE.BoxGeometry(0.100, 0.014, 0.030), truckMat, 0, -0.1445, tz, false);
    hanger.rotation.x = tz > 0 ? 0.08 : -0.08;
    mk(new THREE.CylinderGeometry(0.0045, 0.0045, 0.120, 8), truckMat, 0, -0.1450, tz, false).rotation.z = Math.PI / 2;
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * 0.063, -0.1450, tz);
      const tire = new THREE.Mesh(wheelGeo, wheelMat);
      tire.castShadow = true;
      wg.add(tire);
      wg.add(new THREE.Mesh(hubGeo, wheelRimMat));
      wg.add(new THREE.Mesh(rimGeo, truckMat));
      skate.add(wg);
      wheels.push(wg);
    }
  }

  // Single centred toe stop (threaded stem + rubber stopper)
  const stem = mk(new THREE.CylinderGeometry(0.0055, 0.0055, 0.046, 8), truckMat, 0, -0.1255, 0.178, false);
  stem.rotation.x = 0.55;
  const stop = mk(new THREE.CylinderGeometry(0.019, 0.016, 0.030, 14), soleMat, 0, -0.1450, 0.202, false);
  stop.rotation.x = 0.20;
  return { group: skate, wheels };
}


