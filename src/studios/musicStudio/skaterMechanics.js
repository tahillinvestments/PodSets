// =============================================================================
// Shared Skater Grounding & Pelvis-Isolation Mechanics
// Ported from OurWorld/src/legMechanics.js (11/13-bone humanoid mobility gains)
// and adapted for PodSets' quad-skate GLB rigs (user + crew + inner ring).
//
// Core capabilities:
//   1. Roll-agnostic bottom-of-skate anchor capture in foot/leg local space.
//   2. Dynamic lowest-skate grounding so bent knees & deep dips keep wheels
//      flush on the maple floor instead of floating or clipping through.
//   3. World-space pelvis tilt isolation on hip bones so hip rolls/yaws never
//      double-tilt legs sideways into a pendulum.
//   4. Flat-contact ankle counter-rotation + hold-and-shift settle() curve for
//      natural human weight transfer.
// =============================================================================

import * as THREE from 'three';

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();
const _qC = new THREE.Quaternion();
const _qD = new THREE.Quaternion();
const _qI = new THREE.Quaternion();

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Smooth hold-and-shift settle curve so lateral weight lands cleanly on a
 * stance skate instead of continuously swinging like a sine-wave pendulum.
 */
export function settleWeight(v, maxAbs = 1, k = 1.85) {
  if (!v) return 0;
  const n = clamp(v / maxAbs, -1.5, 1.5);
  return (Math.tanh(n * k) / Math.tanh(k)) * maxAbs;
}

/**
 * Capture the bottom-of-skate/shoe anchor points in each foot bone's local
 * space while the character/skater stands in rest pose at `floorLocalY`.
 */
export function captureSkaterFootAnchors(rigRoot, leftFootBone, rightFootBone, floorLocalY = 0) {
  if (!rigRoot || !leftFootBone || !rightFootBone) return null;

  rigRoot.updateWorldMatrix(true, true);

  const captureSide = (bone) => {
    bone.getWorldPosition(_vA);
    rigRoot.getWorldPosition(_vB);
    // Anchor sits directly beneath the foot bone on the floor plane
    _vC.set(_vA.x, _vB.y + floorLocalY, _vA.z);
    return bone.worldToLocal(_vC.clone());
  };

  return {
    leftBone: leftFootBone,
    rightBone: rightFootBone,
    left: captureSide(leftFootBone),
    right: captureSide(rightFootBone),
  };
}

/**
 * Shift `rigRoot.position.y` so the lowest skate wheel sits flush at
 * `baseY + extraLift`, preserving intentional hops while eliminating floating
 * during deep knee bends, dips, and crossovers.
 * Zero heap allocations per call.
 */
export function groundSkaterToLowestFoot(rigRoot, anchors, baseY = 0, extraLift = 0, blend = 0.85) {
  if (!rigRoot || !anchors?.leftBone || !anchors?.rightBone) {
    if (rigRoot) rigRoot.position.y = baseY + extraLift;
    return baseY + extraLift;
  }

  rigRoot.updateWorldMatrix(true, true);

  _vA.copy(anchors.left).applyMatrix4(anchors.leftBone.matrixWorld);
  rigRoot.worldToLocal(_vA);
  const lY = _vA.y;

  _vB.copy(anchors.right).applyMatrix4(anchors.rightBone.matrixWorld);
  rigRoot.worldToLocal(_vB);
  const rY = _vB.y;

  const minFootY = Math.min(lY, rY);
  const clampedDrop = clamp(-minFootY, -0.10, 0.22);
  const targetY = baseY + clampedDrop + extraLift;

  if (blend >= 0.999) {
    rigRoot.position.y = targetY;
  } else {
    rigRoot.position.y += (targetY - rigRoot.position.y) * clamp(blend, 0, 1);
  }
  return targetY;
}

/**
 * Cancel `iso` fraction of the pelvis bone's current world-space rotation delta
 * on `leftHipBone` and `rightHipBone` so hip rolls/yaws isolate the pelvis over
 * planted stance skates in ANY glTF bone roll orientation.
 */
export function applyWorldPelvisIsolation(pelvisBone, leftHipBone, rightHipBone, iso = 0.72) {
  if (!pelvisBone?.userData?.restQuat || !pelvisBone.parent || iso <= 0.001) return;

  pelvisBone.parent.updateWorldMatrix(true, false);
  pelvisBone.parent.getWorldQuaternion(_qB);
  _qC.copy(_qB).multiply(pelvisBone.userData.restQuat); // qPelvisRestWorld

  pelvisBone.updateWorldMatrix(true, false);
  pelvisBone.getWorldQuaternion(_qD); // qPelvisWorld

  // qDeltaWorld = qPelvisWorld * inv(qPelvisRestWorld)
  _qC.invert();
  _qB.copy(_qD).multiply(_qC);

  // qCancelWorld = inv(slerp(identity, qDeltaWorld, iso))
  _qC.copy(_qI).slerp(_qB, clamp(iso, 0, 1)).invert();

  // Convert into pelvis's current local frame
  _qB.copy(_qD).invert().multiply(_qC).multiply(_qD);

  if (leftHipBone?.userData?.restQuat) {
    leftHipBone.quaternion.copy(_qB).multiply(leftHipBone.quaternion);
  }
  if (rightHipBone?.userData?.restQuat) {
    rightHipBone.quaternion.copy(_qB).multiply(rightHipBone.quaternion);
  }
}

/**
 * Compute gentle ankle pitch compensation so a planted skate stays flat on the
 * maple floor during knee bends and deep grooves, while preserving push-off.
 */
export function computeFlatFootCompensation(pelvisRotX, hipRotX, kneeRotX, desiredFootX = 0, iso = 0.72) {
  const netPitch = pelvisRotX * (1 - iso) + hipRotX + kneeRotX;
  return clamp(desiredFootX - netPitch * 0.65, -0.58, 0.58);
}
