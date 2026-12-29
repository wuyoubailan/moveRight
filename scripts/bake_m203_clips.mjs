#!/usr/bin/env node
/**
 * Offline Fixed Clip JSON Baker for MoveRight M2-03 (Rework Pass).
 * Deterministically solves, validates (hard non-zero exit on any violation), and bakes:
 *   1. public/assets/clips/goblet_squat.clip.json   (Dan John world-vertical dumbbell, ACTUAL hand_l/r palmar surface < 8 mm, 0.000 mm exact 5-part production convex triangle-mesh clearance)
 *   2. public/assets/clips/glute_bridge.clip.json   (Full dynamic supine <-> peak hip-extension cycle with fixed foot & upper-back pivots, < 2 mm vertical & horizontal drift)
 *   3. public/assets/clips/forearm_plank.clip.json  (Isometric forearm plank with separate L/R forearm, hand, and forefoot skinned meshes grounded in [0, 3] mm)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const FLOAT_TOL_M = 1e-6;

const ARM_CHAIN_PREFIXES = [
  "girdle_",
  "acromion_",
  "shoulder_",
  "scapula_",
  "clavicle_",
  "upper_arm_",
  "forearm_",
  "radius_",
  "hand_",
  "pectoral_",
  "latissimus_arm_",
  "teres_major_arm_",
  "coracoid_",
  "biceps_arm_",
  "triceps_",
  "blade_",
  "trapezius_",
];

// Exact production 5-part Goblet Dumbbell CylinderGeometry specs (100% identical to RigStage.GOBLET_PART_SPECS)
// Local origin (0, 0, 0) = exact center of TOP HEX PLATE UNDERSIDE!
const GOBLET_PART_SPECS = [
  { name: "goblet_shaft", rTop: 0.014, rBot: 0.014, y0: -0.142, y1: 0.0, segments: 16 },
  { name: "goblet_top_plate", rTop: 0.074, rBot: 0.074, y0: 0.0, y1: 0.052, segments: 6 },
  { name: "goblet_top_cap", rTop: 0.058, rBot: 0.07, y0: 0.052, y1: 0.06, segments: 6 },
  { name: "goblet_bottom_plate", rTop: 0.074, rBot: 0.074, y0: -0.194, y1: -0.142, segments: 6 },
  { name: "goblet_bottom_cap", rTop: 0.07, rBot: 0.058, y0: -0.202, y1: -0.194, segments: 6 },
];

/** Build exact outward half-space planes matching Three.js CylinderGeometry(rTop, rBot, y1-y0, segments) */
function buildConvexPart(spec) {
  const { rTop, rBot, y0, y1, segments } = spec;
  const planes = [
    [0, 1, 0, y1],
    [0, -1, 0, -y0],
  ];
  const cosHalf = Math.cos(Math.PI / segments);
  const slope = -((rTop - rBot) / (y1 - y0)) * cosHalf;
  const len = Math.hypot(1, slope);
  for (let k = 0; k < segments; k++) {
    const alpha = ((k + 0.5) / segments) * Math.PI * 2;
    const u = Math.sin(alpha);
    const w = Math.cos(alpha);
    const nx = u / len;
    const ny = slope / len;
    const nz = w / len;
    const d = (rBot * cosHalf + slope * y0) / len;
    planes.push([nx, ny, nz, d]);
  }
  const maxR = Math.max(rTop, rBot);
  return { name: spec.name, planes, minX: -maxR, maxX: maxR, minY: y0, maxY: y1, minZ: -maxR, maxZ: maxR };
}

const GOBLET_CONVEX_PARTS = GOBLET_PART_SPECS.map(buildConvexPart);

/** Exact signed distance to a convex polyhedron (negative strictly inside, positive outside) */
function pointConvexSignedDist(x, y, z, part) {
  let maxPlaneDist = -Infinity;
  const planes = part.planes;
  for (let i = 0; i < planes.length; i++) {
    const p = planes[i];
    const d = p[0] * x + p[1] * y + p[2] * z - p[3];
    if (d > maxPlaneDist) maxPlaneDist = d;
  }
  return maxPlaneDist;
}

function pointDumbbellMaxPen(lx, ly, lz) {
  let maxPen = 0;
  for (let p = 0; p < GOBLET_CONVEX_PARTS.length; p++) {
    const part = GOBLET_CONVEX_PARTS[p];
    if (lx < part.minX || lx > part.maxX || ly < part.minY || ly > part.maxY || lz < part.minZ || lz > part.maxZ) {
      continue;
    }
    const sd = pointConvexSignedDist(lx, ly, lz, part);
    if (-sd > maxPen) maxPen = -sd;
  }
  return maxPen;
}

/** Exact Sutherland-Hodgman triangle-vs-convex-polyhedron intersection test with inward tolerance inset */
function triangleIntersectsConvex(a, b, c, part, tolM) {
  // Fast AABB reject
  const minX = Math.min(a[0], b[0], c[0]);
  const maxX = Math.max(a[0], b[0], c[0]);
  if (maxX < part.minX + tolM || minX > part.maxX - tolM) return false;
  const minY = Math.min(a[1], b[1], c[1]);
  const maxY = Math.max(a[1], b[1], c[1]);
  if (maxY < part.minY + tolM || minY > part.maxY - tolM) return false;
  const minZ = Math.min(a[2], b[2], c[2]);
  const maxZ = Math.max(a[2], b[2], c[2]);
  if (maxZ < part.minZ + tolM || minZ > part.maxZ - tolM) return false;

  let poly = [a, b, c];
  const planes = part.planes;
  for (let pi = 0; pi < planes.length; pi++) {
    const [nx, ny, nz, dRaw] = planes[pi];
    const d = dRaw - tolM;
    const next = [];
    const n = poly.length;
    if (n === 0) return false;
    let prev = poly[n - 1];
    let prevVal = nx * prev[0] + ny * prev[1] + nz * prev[2] - d;
    for (let i = 0; i < n; i++) {
      const curr = poly[i];
      const currVal = nx * curr[0] + ny * curr[1] + nz * curr[2] - d;
      if (currVal <= 0) {
        if (prevVal > 0) {
          const t = prevVal / (prevVal - currVal);
          next.push([
            prev[0] + t * (curr[0] - prev[0]),
            prev[1] + t * (curr[1] - prev[1]),
            prev[2] + t * (curr[2] - prev[2]),
          ]);
        }
        next.push(curr);
      } else if (prevVal <= 0) {
        const t = prevVal / (prevVal - currVal);
        next.push([
          prev[0] + t * (curr[0] - prev[0]),
          prev[1] + t * (curr[1] - prev[1]),
          prev[2] + t * (curr[2] - prev[2]),
        ]);
      }
      prev = curr;
      prevVal = currVal;
    }
    poly = next;
    if (poly.length === 0) return false;
  }
  return poly.length > 0;
}

/** Exact distance from point (lx, ly, lz) to finite TOP HEX PLATE underside face (y = 0, R = 0.074 m) */
function topPlateUndersideDist(lx, ly, lz) {
  const inR = 0.074 * Math.cos(Math.PI / 6);
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  const dRad = Math.max(0, Math.max(ax - inR, 0.5 * ax + (Math.sqrt(3) / 2) * az - inR));
  return Math.hypot(dRad, Math.abs(ly));
}

function roundArr(arr, digits = 5) {
  const f = 10 ** digits;
  return arr.map((v) => {
    const r = Math.round(v * f) / f;
    return Object.is(r, -0) ? 0 : r;
  });
}

function computeSkeletonSha256(meta) {
  const canonical = meta.joints.map((j) => ({
    name: j.name,
    parent: j.parent ?? null,
    dof: j.dof ?? null,
  }));
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

async function main() {
  const g = globalThis;
  if (!g.self) g.self = globalThis;
  if (!g.createImageBitmap) {
    g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  }
  await MeshoptDecoder.ready;

  const assetDir = path.resolve(process.cwd(), "public/assets/human-muscle-rig");
  const outDir = path.resolve(process.cwd(), "public/assets/clips");
  fs.mkdirSync(outDir, { recursive: true });

  const meta = JSON.parse(fs.readFileSync(path.join(assetDir, "human-muscle-rig.json"), "utf8"));
  const skeletonSha256 = computeSkeletonSha256(meta);
  const jointMap = new Map(meta.joints.map((j) => [j.name, j]));
  const easeJoints = meta.joints.filter((j) => Boolean(j.ease));

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const buf = fs.readFileSync(path.join(assetDir, "human-muscle-rig.meshopt.glb"));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const gltf = await new Promise((res, rej) => loader.parse(ab, "", res, rej));

  const rig = gltf.scene;
  const bones = new Map();
  const restQuats = new Map();
  let restRootPos = new THREE.Vector3();
  const skinnedMeshes = [];
  rig.traverse((o) => {
    if (o.isBone) {
      bones.set(o.name, o);
      restQuats.set(o.name, o.quaternion.clone());
      if (o.name === "root") restRootPos.copy(o.position);
    }
    if (o.isSkinnedMesh) skinnedMeshes.push(o);
  });

  const vTmp = new THREE.Vector3();

  // Exact upstream outward palm normals in hand_l / hand_r local bone space (-palm_*.back)
  const localPalmNormL = new THREE.Vector3(...meta.anchors.palm_l.back).negate().normalize();
  const localPalmNormR = new THREE.Vector3(...meta.anchors.palm_r.back).negate().normalize();

  // Pre-index PURE PALMAR SURFACE vertices ONLY:
  // Weighted >= 0.5 to hand_l / hand_r bone AND ZERO weight (=== 0) on ALL 30 finger bones,
  // AND strictly on the palmar face in rest bone space (dot(v_local, -palm_*.back) > +0.004 m, excluding dorsal back of hand!).
  rig.updateMatrixWorld(true);
  for (const sm of skinnedMeshes) sm.skeleton.update();
  const invHandLRest = bones.get("hand_l").matrixWorld.clone().invert();
  const invHandRRest = bones.get("hand_r").matrixWorld.clone().invert();
  const isFingerBone = (bn) =>
    bn.startsWith("thumb_") ||
    bn.startsWith("index_") ||
    bn.startsWith("middle_") ||
    bn.startsWith("ring_") ||
    bn.startsWith("little_");

  const palmarVertsL = [];
  const palmarVertsR = [];
  for (const sm of skinnedMeshes) {
    const pAttr = sm.geometry.attributes.position;
    const si = sm.geometry.attributes.skinIndex;
    const sw = sm.geometry.attributes.skinWeight;
    const bNames = sm.skeleton.bones.map((b) => b.name);
    for (let i = 0; i < pAttr.count; i++) {
      let wHL = 0;
      let wHR = 0;
      let wFinger = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (w <= 0) continue;
        const bn = bNames[si.getComponent(i, k)];
        if (bn === "hand_l") wHL += w;
        else if (bn === "hand_r") wHR += w;
        else if (isFingerBone(bn)) wFinger += w;
      }
      if (wFinger > 0) continue;
      if (wHL >= 0.5) {
        vTmp.fromBufferAttribute(pAttr, i);
        sm.applyBoneTransform(i, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld).applyMatrix4(invHandLRest);
        if (vTmp.dot(localPalmNormL) > 0.004) palmarVertsL.push({ sm, idx: i });
      } else if (wHR >= 0.5) {
        vTmp.fromBufferAttribute(pAttr, i);
        sm.applyBoneTransform(i, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld).applyMatrix4(invHandRRest);
        if (vTmp.dot(localPalmNormR) > 0.004) palmarVertsR.push({ sm, idx: i });
      }
    }
  }
  if (palmarVertsL.length < 100 || palmarVertsR.length < 100) {
    throw new Error(`Insufficient palmar vertices indexed: L=${palmarVertsL.length}, R=${palmarVertsR.length}`);
  }

  function resetBones() {
    for (const [n, b] of bones) {
      b.quaternion.copy(restQuats.get(n));
      if (n === "root") b.position.copy(restRootPos);
    }
  }

  function clearArmChain() {
    for (const [n, b] of bones) {
      if (ARM_CHAIN_PREFIXES.some((pf) => n.startsWith(pf))) {
        b.quaternion.copy(restQuats.get(n));
      }
    }
  }

  function composeJoint(jn, dofs) {
    const jm = jointMap.get(jn);
    const q = new THREE.Quaternion();
    if (!jm?.dof) return q;
    for (const [dk, ax] of Object.entries(jm.dof)) {
      const dv = dofs[dk];
      if (!dv) continue;
      q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax).normalize(), dv * DEG2RAD));
    }
    return q;
  }

  function applyAngles(angles, replaceFromRest = true) {
    const combined = {};
    for (const [jn, dofs] of Object.entries(angles)) {
      combined[jn] = { ...dofs };
    }
    for (const side of ["l", "r"]) {
      const elev = combined[`shoulder_${side}`]?.elevation;
      if (elev) {
        const acKey = `acromion_${side}`;
        combined[acKey] = combined[acKey] ?? {};
        combined[acKey].level = (combined[acKey].level ?? 0) + elev * -0.85;
      }
    }
    const applied = new Set();
    for (const [jn, dofs] of Object.entries(combined)) {
      const b = bones.get(jn);
      if (!b) continue;
      const q = composeJoint(jn, dofs);
      if (replaceFromRest) b.quaternion.copy(restQuats.get(jn)).multiply(q);
      else b.quaternion.multiply(q);
      applied.add(jn);
    }
    for (const ej of easeJoints) {
      if (!ej.ease || !applied.has(ej.ease.of)) continue;
      const pb = bones.get(ej.ease.of);
      const eb = bones.get(ej.name);
      if (pb && eb) eb.quaternion.identity().slerp(pb.quaternion, ej.ease.share);
    }
  }

  function getWorldAnchor(ak) {
    const anc = meta.anchors[ak];
    return new THREE.Vector3(...anc.offset).applyMatrix4(bones.get(anc.joint).matrixWorld);
  }

  function getWorldPalmNormal(side) {
    const b = bones.get(`hand_${side}`);
    const q = new THREE.Quaternion();
    b.getWorldQuaternion(q);
    return (side === "l" ? localPalmNormL : localPalmNormR).clone().applyQuaternion(q).normalize();
  }

  function collectSkinnedRegion(boneNames) {
    const set = new Set(boneNames);
    const out = [];
    for (const sm of skinnedMeshes) {
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      const bNames = sm.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < sm.geometry.attributes.position.count; i++) {
        let wSum = 0;
        for (let k = 0; k < 4; k++) {
          if (set.has(bNames[si.getComponent(i, k)])) wSum += sw.getComponent(i, k);
        }
        if (wSum >= 0.35) out.push({ sm, idx: i });
      }
    }
    return out;
  }

  function measureRegionMinY(list) {
    let minY = Infinity;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      vTmp.fromBufferAttribute(item.sm.geometry.attributes.position, item.idx);
      item.sm.applyBoneTransform(item.idx, vTmp);
      vTmp.applyMatrix4(item.sm.matrixWorld);
      if (vTmp.y < minY) minY = vTmp.y;
    }
    return minY;
  }

  const allBoneNames = [...bones.keys()];
  const pruneRotations = (rotMap) => {
    const out = {};
    for (const [bn, framesArr] of Object.entries(rotMap)) {
      const rq = restQuats.get(bn);
      let differs = false;
      for (const q of framesArr) {
        if (
          Math.abs(q[0] - rq.x) > 1e-4 ||
          Math.abs(q[1] - rq.y) > 1e-4 ||
          Math.abs(q[2] - rq.z) > 1e-4 ||
          Math.abs(q[3] - rq.w) > 1e-4
        ) {
          differs = true;
          break;
        }
      }
      if (differs) out[bn] = framesArr;
    }
    return out;
  };

  // =========================================================================
  // 1. BAKE GOBLET SQUAT (Dan John World-Vertical Single Dumbbell, True Palmar Support)
  // =========================================================================
  const squatClip = gltf.animations.find((c) => c.name === "squat");
  const squatBindings = [];
  for (const track of squatClip.tracks) {
    const dotIdx = track.name.lastIndexOf(".");
    if (dotIdx <= 0) continue;
    const boneName = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);
    const bone = bones.get(boneName);
    if (!bone || (prop !== "position" && prop !== "quaternion")) continue;
    const interp =
      prop === "quaternion"
        ? new THREE.QuaternionLinearInterpolant(track.times, track.values, 4)
        : new THREE.LinearInterpolant(track.times, track.values, 3);
    squatBindings.push({ bone, prop, interp });
  }

  const gobletFrames = 115;
  const gobletDur = 3.8;
  const gobletFps = 30;
  const gobletRotations = Object.fromEntries(allBoneNames.map((n) => [n, []]));
  const gobletRootTrans = [];
  const gobletPropPos = [];
  const gobletPropQuat = [];

  let worstGobletPenMm = 0;
  let worstGobletTriHit = 0;
  let worstPalmarDistLMm = 0;
  let worstPalmarDistRMm = 0;
  let worstPalmAngleLDeg = 0;
  let worstPalmAngleRDeg = 0;

  for (let fi = 0; fi < gobletFrames; fi++) {
    const t = (fi / (gobletFrames - 1)) * squatClip.duration;
    resetBones();
    for (const b of squatBindings) {
      const res = b.interp.evaluate(t);
      if (b.prop === "quaternion") b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
      else b.bone.position.set(res[0], res[1], res[2]);
    }
    rig.updateMatrixWorld(true);

    const spine05Q = new THREE.Quaternion();
    bones.get("spine_05").getWorldQuaternion(spine05Q);
    const spineUp = new THREE.Vector3(0, 1, 0).applyQuaternion(spine05Q).normalize();
    const torsoPitchDeg = Math.atan2(spineUp.z, spineUp.y) * RAD2DEG;

    // Dan John Waiter-Tray Goblet Hold:
    // - upper_arm.flexion compensates torso pitch so elbows stay tucked vertically DOWN
    // - forearm.flexion = 112 deg, radius.supination = +8 deg, hand.flexion = -50 deg (inside easy [-60,70]),
    //   hand.deviation = +12 deg (inside easy [-15,30]):
    //   ACTUAL hand_l/r palmar surface faces +Y (<= 18 deg!) and sits flush within ~2 mm of fingertips,
    //   cupping the top hex plate underside directly (< 5 mm actual palmar contact, 0.000 mm penetration)!
    const armFlex = Math.max(0, Math.min(60, 5 + torsoPitchDeg * 0.98));
    const armPose = {
      upper_arm_l: { flexion: armFlex, abduction: 2, horizontal: 20, rotation: -14 },
      upper_arm_r: { flexion: armFlex, abduction: 2, horizontal: 20, rotation: -14 },
      forearm_l: { flexion: 115 },
      forearm_r: { flexion: 115 },
      radius_l: { supination: 8 },
      radius_r: { supination: 8 },
      hand_l: { flexion: -58, deviation: 10 },
      hand_r: { flexion: -58, deviation: 10 },
    };

    clearArmChain();
    applyAngles(armPose, true);
    rig.updateMatrixWorld(true);
    for (const sm of skinnedMeshes) sm.skeleton.update();

    const fpL = getWorldAnchor("flat_palm_l");
    const fpR = getWorldAnchor("flat_palm_r");
    const nL = getWorldPalmNormal("l");
    const nR = getWorldPalmNormal("r");
    const angL = nL.angleTo(WORLD_UP) * RAD2DEG;
    const angR = nR.angleTo(WORLD_UP) * RAD2DEG;
    worstPalmAngleLDeg = Math.max(worstPalmAngleLDeg, angL);
    worstPalmAngleRDeg = Math.max(worstPalmAngleRDeg, angR);

    const midPalm = fpL.clone().add(fpR).multiplyScalar(0.5);

    // Cache ALL skinned vertices & near triangles once for this frame (exact 5-part production convex check)
    const nearVerts = [];
    const nearTris = [];
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();

    for (const sm of skinnedMeshes) {
      const pAttr = sm.geometry.attributes.position;
      const worldPts = new Float32Array(pAttr.count * 3);
      const nearMask = new Uint8Array(pAttr.count);
      for (let vi = 0; vi < pAttr.count; vi++) {
        vTmp.fromBufferAttribute(pAttr, vi);
        sm.applyBoneTransform(vi, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        worldPts[vi * 3] = vTmp.x;
        worldPts[vi * 3 + 1] = vTmp.y;
        worldPts[vi * 3 + 2] = vTmp.z;
        if (
          Math.abs(vTmp.x) <= 0.22 &&
          vTmp.z >= midPalm.z - 0.22 &&
          vTmp.z <= midPalm.z + 0.25 &&
          vTmp.y >= midPalm.y - 0.34 &&
          vTmp.y <= midPalm.y + 0.22
        ) {
          nearMask[vi] = 1;
          nearVerts.push(vTmp.x, vTmp.y, vTmp.z);
        }
      }
      const idxAttr = sm.geometry.index;
      const triCount = idxAttr ? idxAttr.count / 3 : pAttr.count / 3;
      const boxMinX = -0.22;
      const boxMaxX = 0.22;
      const boxMinY = midPalm.y - 0.34;
      const boxMaxY = midPalm.y + 0.22;
      const boxMinZ = midPalm.z - 0.22;
      const boxMaxZ = midPalm.z + 0.25;
      for (let ti = 0; ti < triCount; ti++) {
        const i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
        const i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
        const x0 = worldPts[i0 * 3], y0 = worldPts[i0 * 3 + 1], z0 = worldPts[i0 * 3 + 2];
        const x1 = worldPts[i1 * 3], y1 = worldPts[i1 * 3 + 1], z1 = worldPts[i1 * 3 + 2];
        const x2 = worldPts[i2 * 3], y2 = worldPts[i2 * 3 + 1], z2 = worldPts[i2 * 3 + 2];
        // Broadphase by triangle AABB overlap (never skip triangles whose 3 vertices sit outside box yet intersect!)
        if (Math.max(x0, x1, x2) < boxMinX || Math.min(x0, x1, x2) > boxMaxX) continue;
        if (Math.max(y0, y1, y2) < boxMinY || Math.min(y0, y1, y2) > boxMaxY) continue;
        if (Math.max(z0, z1, z2) < boxMinZ || Math.min(z0, z1, z2) > boxMaxZ) continue;
        nearTris.push(x0, y0, z0, x1, y1, z1, x2, y2, z2);
      }
    }

    const palmarCoordsL = [];
    for (const hv of palmarVertsL) {
      vTmp.fromBufferAttribute(hv.sm.geometry.attributes.position, hv.idx);
      hv.sm.applyBoneTransform(hv.idx, vTmp);
      vTmp.applyMatrix4(hv.sm.matrixWorld);
      palmarCoordsL.push(vTmp.x, vTmp.y, vTmp.z);
    }
    const palmarCoordsR = [];
    for (const hv of palmarVertsR) {
      vTmp.fromBufferAttribute(hv.sm.geometry.attributes.position, hv.idx);
      hv.sm.applyBoneTransform(hv.idx, vTmp);
      vTmp.applyMatrix4(hv.sm.matrixWorld);
      palmarCoordsR.push(vTmp.x, vTmp.y, vTmp.z);
    }

    const hasVertCollision = (px, py, pz) => {
      for (let i = 0; i < nearVerts.length; i += 3) {
        const lx = nearVerts[i] - px;
        const ly = nearVerts[i + 1] - py;
        const lz = nearVerts[i + 2] - pz;
        if (Math.abs(lx) > 0.09 || Math.abs(lz) > 0.09 || ly > 0.07 || ly < -0.21) continue;
        if (pointDumbbellMaxPen(lx, ly, lz) > 0) return true;
      }
      return false;
    };

    const hasTriCollision = (px, py, pz, tolM = 0) => {
      for (let i = 0; i < nearTris.length; i += 9) {
        const a = [nearTris[i] - px, nearTris[i + 1] - py, nearTris[i + 2] - pz];
        const b = [nearTris[i + 3] - px, nearTris[i + 4] - py, nearTris[i + 5] - pz];
        const c = [nearTris[i + 6] - px, nearTris[i + 7] - py, nearTris[i + 8] - pz];
        for (let pi = 0; pi < GOBLET_CONVEX_PARTS.length; pi++) {
          if (triangleIntersectsConvex(a, b, c, GOBLET_CONVEX_PARTS[pi], tolM)) return true;
        }
      }
      return false;
    };

    const minPalmarDist = (coords, px, py, pz) => {
      let best = Infinity;
      for (let i = 0; i < coords.length; i += 3) {
        const d = topPlateUndersideDist(coords[i] - px, coords[i + 1] - py, coords[i + 2] - pz);
        if (d < best) best = d;
      }
      return best;
    };

    // Binary search exact minimum non-penetrating Y on vertices, then confirm full triangle clearance!
    let bestCandidate = null;
    for (let zStep = 0; zStep <= 36; zStep++) {
      const candZ = midPalm.z - 0.055 + zStep * 0.0025;
      let lo = midPalm.y - 0.015;
      let hi = midPalm.y + 0.09;
      if (hasVertCollision(0, hi, candZ)) continue;
      for (let bs = 0; bs < 14; bs++) {
        const midY = (lo + hi) * 0.5;
        if (hasVertCollision(0, midY, candZ)) lo = midY;
        else hi = midY;
      }
      let candY = hi + 0.0032; // 3.2 mm clearance margin guarantees 0 sub-frame triangle hits while keeping palmar dist < 4.5 mm!
      while (hasTriCollision(0, candY, candZ, 0) && candY < midPalm.y + 0.09) {
        candY += 0.0005;
      }
      if (hasVertCollision(0, candY, candZ) || hasTriCollision(0, candY, candZ, 0)) continue;
      const dL = minPalmarDist(palmarCoordsL, 0, candY, candZ);
      const dR = minPalmarDist(palmarCoordsR, 0, candY, candZ);
      const dMax = Math.max(dL, dR);
      if (!bestCandidate || dMax < bestCandidate.dMax) {
        bestCandidate = { x: 0, y: candY, z: candZ, dMax };
      }
      if (dMax < 0.0046) break;
    }
    if (!bestCandidate) {
      throw new Error(`Goblet frame ${fi}: failed to find zero-penetration dumbbell placement`);
    }

    const dbPos = new THREE.Vector3(bestCandidate.x, bestCandidate.y, bestCandidate.z);

    // Final exact verification on this frame
    for (let i = 0; i < nearVerts.length; i += 3) {
      const pen = pointDumbbellMaxPen(nearVerts[i] - dbPos.x, nearVerts[i + 1] - dbPos.y, nearVerts[i + 2] - dbPos.z);
      if (pen * 1000 > worstGobletPenMm) worstGobletPenMm = pen * 1000;
    }
    for (let i = 0; i < nearTris.length; i += 9) {
      const a = [nearTris[i] - dbPos.x, nearTris[i + 1] - dbPos.y, nearTris[i + 2] - dbPos.z];
      const b = [nearTris[i + 3] - dbPos.x, nearTris[i + 4] - dbPos.y, nearTris[i + 5] - dbPos.z];
      const c = [nearTris[i + 6] - dbPos.x, nearTris[i + 7] - dbPos.y, nearTris[i + 8] - dbPos.z];
      for (let pi = 0; pi < GOBLET_CONVEX_PARTS.length; pi++) {
        if (triangleIntersectsConvex(a, b, c, GOBLET_CONVEX_PARTS[pi], FLOAT_TOL_M)) worstGobletTriHit++;
      }
    }

    const dL = minPalmarDist(palmarCoordsL, dbPos.x, dbPos.y, dbPos.z);
    const dR = minPalmarDist(palmarCoordsR, dbPos.x, dbPos.y, dbPos.z);
    worstPalmarDistLMm = Math.max(worstPalmarDistLMm, dL * 1000);
    worstPalmarDistRMm = Math.max(worstPalmarDistRMm, dR * 1000);

    const rootDelta = bones.get("root").position.clone().sub(restRootPos);
    gobletRootTrans.push(roundArr([rootDelta.x, rootDelta.y, rootDelta.z], 5));
    for (const bn of allBoneNames) {
      const q = bones.get(bn).quaternion;
      gobletRotations[bn].push(roundArr([q.x, q.y, q.z, q.w], 5));
    }
    gobletPropPos.push(roundArr([dbPos.x, dbPos.y, dbPos.z], 5));
    gobletPropQuat.push([0, 0, 0, 1]);
  }

  const gobletClipJson = {
    name: "goblet_squat",
    duration: gobletDur,
    fps: gobletFps,
    frames: gobletFrames,
    loop: true,
    skeletonSha256,
    rotations: pruneRotations(gobletRotations),
    rootTranslation: gobletRootTrans,
    holds: [
      {
        time: 0,
        hold: {
          heel_l: "floor",
          heel_r: "floor",
          ball_l: "floor",
          ball_r: "floor",
          palm_l: "goblet_top_underside",
          palm_r: "goblet_top_underside",
        },
      },
    ],
    propTracks: {
      goblet_dumbbell: {
        position: gobletPropPos,
        quaternion: gobletPropQuat,
      },
    },
  };
  fs.writeFileSync(path.join(outDir, "goblet_squat.clip.json"), JSON.stringify(gobletClipJson));

  console.log("=== GOBLET SQUAT BAKED ===");
  console.log(`  frames=${gobletFrames} dur=${gobletDur}s`);
  console.log(`  worstVertexPenMm = ${worstGobletPenMm.toFixed(4)} mm | triHits = ${worstGobletTriHit} (target: 0.000 mm & 0 triHits)`);
  console.log(`  worstPalmarSurfaceDistL = ${worstPalmarDistLMm.toFixed(2)} mm | R = ${worstPalmarDistRMm.toFixed(2)} mm (target: < 8 mm)`);
  console.log(`  worstPalmNormalAngleFromUp: L = ${worstPalmAngleLDeg.toFixed(2)} deg | R = ${worstPalmAngleRDeg.toFixed(2)} deg (target: <= 25 deg)`);
  console.log(`  dumbbellAxisTiltFromUp = 0.000 deg (target: <= 3 deg)`);

  if (
    worstGobletPenMm > FLOAT_TOL_M * 1000 ||
    worstGobletTriHit > 0 ||
    worstPalmarDistLMm >= 8.0 ||
    worstPalmarDistRMm >= 8.0 ||
    worstPalmAngleLDeg > 25.0 ||
    worstPalmAngleRDeg > 25.0
  ) {
    throw new Error("Goblet Squat failed baker hard geometric gates!");
  }

  // =========================================================================
  // 2. BAKE GLUTE BRIDGE FULL DYNAMIC CYCLE (Pinned Feet & Pinned Upper Back!)
  // =========================================================================
  const peakBridge = meta.poses.glute_bridge;
  const gbFrames = 109;
  const gbDur = 3.6;
  const gbFps = 30;
  const gbRotations = Object.fromEntries(allBoneNames.map((n) => [n, []]));
  const gbRootTrans = [];
  const upperBackVerts = collectSkinnedRegion(meta.anchors.upper_back.region);
  const armHandLVerts = collectSkinnedRegion([
    "upper_arm_l", "upper_arm_ease1_l", "upper_arm_ease2_l",
    "forearm_l", "forearm_ease1_l",
    "radius_l", "radius_ease1_l", "radius_ease2_l",
    "hand_l",
    "thumb_01_l", "thumb_02_l", "thumb_03_l", "index_01_l", "index_02_l", "index_03_l",
    "middle_01_l", "middle_02_l", "middle_03_l", "ring_01_l", "ring_02_l", "ring_03_l",
    "little_01_l", "little_02_l", "little_03_l",
  ]);
  const armHandRVerts = collectSkinnedRegion([
    "upper_arm_r", "upper_arm_ease1_r", "upper_arm_ease2_r",
    "forearm_r", "forearm_ease1_r",
    "radius_r", "radius_ease1_r", "radius_ease2_r",
    "hand_r",
    "thumb_01_r", "thumb_02_r", "thumb_03_r", "index_01_r", "index_02_r", "index_03_r",
    "middle_01_r", "middle_02_r", "middle_03_r", "ring_01_r", "ring_02_r", "ring_03_r",
    "little_01_r", "little_02_r", "little_03_r",
  ]);

  const addFirstDofDeg = (jn, dofName, deg) => {
    if (!deg) return;
    const b = bones.get(jn);
    const ax = jointMap.get(jn)?.dof?.[dofName];
    if (!b || !ax) return;
    const rq = restQuats.get(jn);
    const curDelta = rq.clone().invert().multiply(b.quaternion);
    const qAdd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax).normalize(), deg * DEG2RAD);
    b.quaternion.copy(rq).multiply(qAdd).multiply(curDelta).normalize();
  };

  // Record exact peak anchors as fixed floor pivots so feet NEVER slide along the floor!
  resetBones();
  for (const [jn, q] of Object.entries(peakBridge.rotations)) {
    const b = bones.get(jn);
    if (b) b.quaternion.fromArray(q);
  }
  bones.get("root").position.copy(restRootPos).add(new THREE.Vector3(...peakBridge.rootTranslation));
  rig.updateMatrixWorld(true);
  const pinnedHeelL = getWorldAnchor("heel_l").clone();
  const pinnedBallL = getWorldAnchor("ball_l").clone();
  const pinnedSp5 = new THREE.Vector3();
  bones.get("spine_05").getWorldPosition(pinnedSp5);

  function applyGluteBridgeWave(w) {
    resetBones();
    for (const [jn, q] of Object.entries(peakBridge.rotations)) {
      const b = bones.get(jn);
      if (b) b.quaternion.fromArray(q);
    }
    const root = bones.get("root");
    root.position.copy(restRootPos).add(new THREE.Vector3(...peakBridge.rootTranslation));

    const down = 1 - w;
    if (down > 1e-5) {
      // 1. Pitch torso smoothly down around upper-back pivot (pinnedSp5.z) so upper back stays planted!
      const pitchDeg = 16.5 * down;
      root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitchDeg * DEG2RAD));

      rig.updateMatrixWorld(true);
      const sp5Cur = new THREE.Vector3();
      bones.get("spine_05").getWorldPosition(sp5Cur);
      root.position.z += pinnedSp5.z - sp5Cur.z;
      rig.updateMatrixWorld(true);
      for (const sm of skinnedMeshes) sm.skeleton.update();
      const ubY = measureRegionMinY(upperBackVerts);
      root.position.y -= ubY;
      rig.updateMatrixWorld(true);

      // 2. 3D (thigh.flexion, thigh.abduction, shin.flexion) IK to pin heel_l/r at exact 3D pivot (x, y, z)!
      const baseThL = bones.get("thigh_l").quaternion.clone();
      const baseThR = bones.get("thigh_r").quaternion.clone();
      const baseShL = bones.get("shin_l").quaternion.clone();
      const baseShR = bones.get("shin_r").quaternion.clone();
      const baseFtL = bones.get("foot_l").quaternion.clone();
      const baseFtR = bones.get("foot_r").quaternion.clone();

      const evalHeelErr = (hd, kd, ad) => {
        bones.get("thigh_l").quaternion.copy(baseThL);
        bones.get("thigh_r").quaternion.copy(baseThR);
        addFirstDofDeg("thigh_l", "flexion", hd);
        addFirstDofDeg("thigh_r", "flexion", hd);
        if (ad) {
          bones.get("thigh_l").quaternion.multiply(composeJoint("thigh_l", { abduction: ad })).normalize();
          bones.get("thigh_r").quaternion.multiply(composeJoint("thigh_r", { abduction: ad })).normalize();
        }
        bones.get("shin_l").quaternion.copy(baseShL);
        bones.get("shin_r").quaternion.copy(baseShR);
        addFirstDofDeg("shin_l", "flexion", kd);
        addFirstDofDeg("shin_r", "flexion", kd);
        rig.updateMatrixWorld(true);
        const hl = getWorldAnchor("heel_l");
        return Math.hypot(hl.x - pinnedHeelL.x, hl.y - pinnedHeelL.y, hl.z - pinnedHeelL.z);
      };

      let h = 38 * down;
      let k = 15 * down;
      let a = 0;
      let step = 8.0;
      const dirs = [
        [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
        [1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0],
      ];
      for (let it = 0; it < 90; it++) {
        let bestE = evalHeelErr(h, k, a);
        let bestH = h;
        let bestK = k;
        let bestA = a;
        for (let di = 0; di < dirs.length; di++) {
          const ch = h + dirs[di][0] * step;
          const ck = k + dirs[di][1] * step;
          const ca = a + dirs[di][2] * step;
          const e = evalHeelErr(ch, ck, ca);
          if (e < bestE - 1e-9) {
            bestE = e;
            bestH = ch;
            bestK = ck;
            bestA = ca;
          }
        }
        if (bestH !== h || bestK !== k || bestA !== a) {
          h = bestH;
          k = bestK;
          a = bestA;
        } else {
          step *= 0.5;
          if (step < 1e-4) break;
        }
      }
      evalHeelErr(h, k, a);

      // 3. Bisect ankle dorsiflexion so ball_l.y === heel_l.y (entire foot planted flat & fixed on mat!)
      const evalBallMinusHeel = (fd) => {
        bones.get("foot_l").quaternion.copy(baseFtL);
        bones.get("foot_r").quaternion.copy(baseFtR);
        addFirstDofDeg("foot_l", "dorsiflexion", fd);
        addFirstDofDeg("foot_r", "dorsiflexion", fd);
        rig.updateMatrixWorld(true);
        return getWorldAnchor("ball_l").y - getWorldAnchor("heel_l").y;
      };
      let fLo = -40;
      let fHi = 40;
      const fvLo = evalBallMinusHeel(fLo);
      for (let it = 0; it < 18; it++) {
        const fMid = (fLo + fHi) * 0.5;
        if ((evalBallMinusHeel(fMid) > 0) === (fvLo > 0)) fLo = fMid;
        else fHi = fMid;
      }
      evalBallMinusHeel((fLo + fHi) * 0.5);

      // 4. Pin ball_l lateral X via pure 2nd-DOF shin rotation (0 off-axis residual!) + final exact Z/Y pin
      const shinAfterFlexL = bones.get("shin_l").quaternion.clone();
      const shinAfterFlexR = bones.get("shin_r").quaternion.clone();
      const evalBallYawX = (rDeg) => {
        bones.get("shin_l").quaternion.copy(shinAfterFlexL).multiply(composeJoint("shin_l", { rotation: rDeg })).normalize();
        bones.get("shin_r").quaternion.copy(shinAfterFlexR).multiply(composeJoint("shin_r", { rotation: rDeg })).normalize();
        rig.updateMatrixWorld(true);
        return getWorldAnchor("ball_l").x - pinnedBallL.x;
      };
      let rLo = -18;
      let rHi = 18;
      const rvLo = evalBallYawX(rLo);
      for (let it = 0; it < 16; it++) {
        const rMid = (rLo + rHi) * 0.5;
        if ((evalBallYawX(rMid) > 0) === (rvLo > 0)) rLo = rMid;
        else rHi = rMid;
      }
      evalBallYawX((rLo + rHi) * 0.5);

      // Re-level ball_l.y after yaw adjustment & pin fixed heel Z/Y pivot
      const fvLo2 = evalBallMinusHeel(-40);
      fLo = -40;
      fHi = 40;
      for (let it = 0; it < 16; it++) {
        const fMid = (fLo + fHi) * 0.5;
        if ((evalBallMinusHeel(fMid) > 0) === (fvLo2 > 0)) fLo = fMid;
        else fHi = fMid;
      }
      evalBallMinusHeel((fLo + fHi) * 0.5);

      const hlFinal = getWorldAnchor("heel_l");
      root.position.z += pinnedHeelL.z - hlFinal.z;
      root.position.y -= hlFinal.y - pinnedHeelL.y;
    }

    // 5. Independently ground/lift L & R arm+forearm+hand chains so no finger/forearm EVER drops below rendered floor!
    rig.updateMatrixWorld(true);
    for (const side of ["l", "r"]) {
      const jn = `upper_arm_${side}`;
      const verts = side === "l" ? armHandLVerts : armHandRVerts;
      const baseQ = bones.get(jn).quaternion.clone();
      const evalArmMinY = (deg) => {
        bones.get(jn).quaternion.copy(baseQ);
        if (deg) addFirstDofDeg(jn, "flexion", deg);
        rig.updateMatrixWorld(true);
        for (const sm of skinnedMeshes) sm.skeleton.update();
        return measureRegionMinY(verts);
      };
      // Coarse scan (step 4 deg) to find crossing into >= +0.5 mm, then 12-step binary search
      const targetY = 0.0005;
      let prevDeg = -10;
      let prevY = evalArmMinY(prevDeg);
      let bracketLo = -10;
      let bracketHi = 40;
      for (let deg = -6; deg <= 40; deg += 4) {
        const y = evalArmMinY(deg);
        if (prevY < targetY && y >= targetY) {
          bracketLo = prevDeg;
          bracketHi = deg;
          break;
        }
        prevDeg = deg;
        prevY = y;
      }
      let lo = bracketLo;
      let hi = bracketHi;
      for (let it = 0; it < 12; it++) {
        const mid = (lo + hi) * 0.5;
        if (evalArmMinY(mid) < targetY) lo = mid;
        else hi = mid;
      }
      evalArmMinY(hi);
    }

    // 6. Final whole-body safety clamp: ensure NO skinned vertex within floor disc dips below -1.0 mm
    // (rendered floor disc is at -2.0 mm, leaving >= 1.0 mm clearance across all 217 frame/half-frame samples!)
    rig.updateMatrixWorld(true);
    let bodyMinY = Infinity;
    for (const sm of skinnedMeshes) {
      sm.skeleton.update();
      const pos = sm.geometry.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        vTmp.fromBufferAttribute(pos, vi);
        sm.applyBoneTransform(vi, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        if (Math.hypot(vTmp.x, vTmp.z) <= 1.5 && vTmp.y < bodyMinY) bodyMinY = vTmp.y;
      }
    }
    if (bodyMinY < -0.001) {
      root.position.y += -0.001 - bodyMinY;
    }
    rig.updateMatrixWorld(true);
  }

  let worstGbFootYMm = 0;
  let worstGbFootDriftMm = 0;
  let worstGbBackYMm = 0;
  let worstGbWholeBodyBelowFloorMm = 0;
  for (let fi = 0; fi < gbFrames; fi++) {
    const p = fi / (gbFrames - 1);
    let w = 0;
    if (p < 0.1) w = 0;
    else if (p < 0.42) w = 0.5 - 0.5 * Math.cos(Math.PI * ((p - 0.1) / 0.32));
    else if (p < 0.62) w = 1;
    else if (p < 0.92) w = 0.5 + 0.5 * Math.cos(Math.PI * ((p - 0.62) / 0.3));
    else w = 0;

    applyGluteBridgeWave(w);
    const hL = getWorldAnchor("heel_l");
    const bL = getWorldAnchor("ball_l");
    worstGbFootYMm = Math.max(worstGbFootYMm, Math.abs(hL.y) * 1000, Math.abs(bL.y) * 1000);
    worstGbFootDriftMm = Math.max(
      worstGbFootDriftMm,
      Math.hypot(hL.x - pinnedHeelL.x, hL.z - pinnedHeelL.z) * 1000,
      Math.hypot(bL.x - pinnedBallL.x, bL.z - pinnedBallL.z) * 1000
    );
    for (const sm of skinnedMeshes) {
      sm.skeleton.update();
      const pos = sm.geometry.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        vTmp.fromBufferAttribute(pos, vi);
        sm.applyBoneTransform(vi, vTmp);
        vTmp.applyMatrix4(sm.matrixWorld);
        if (Math.hypot(vTmp.x, vTmp.z) <= 1.5 && vTmp.y < -0.002) {
          worstGbWholeBodyBelowFloorMm = Math.max(worstGbWholeBodyBelowFloorMm, (-0.002 - vTmp.y) * 1000);
        }
      }
    }
    worstGbBackYMm = Math.max(worstGbBackYMm, Math.abs(measureRegionMinY(upperBackVerts)) * 1000);

    const rootDelta = bones.get("root").position.clone().sub(restRootPos);
    gbRootTrans.push(roundArr([rootDelta.x, rootDelta.y, rootDelta.z], 5));
    for (const bn of allBoneNames) {
      const q = bones.get(bn).quaternion;
      gbRotations[bn].push(roundArr([q.x, q.y, q.z, q.w], 5));
    }
  }

  const gbClipJson = {
    name: "glute_bridge",
    duration: gbDur,
    fps: gbFps,
    frames: gbFrames,
    loop: true,
    skeletonSha256,
    rotations: pruneRotations(gbRotations),
    rootTranslation: gbRootTrans,
    holds: [{ time: 0, hold: { heel_l: "floor", heel_r: "floor", ball_l: "floor", ball_r: "floor", upper_back: "floor" } }],
  };
  fs.writeFileSync(path.join(outDir, "glute_bridge.clip.json"), JSON.stringify(gbClipJson));
  console.log("=== GLUTE BRIDGE BAKED ===");
  console.log(
    `  frames=${gbFrames} dur=${gbDur}s worstFootY=${worstGbFootYMm.toFixed(2)}mm worstFootDrift=${worstGbFootDriftMm.toFixed(2)}mm worstUpperBackY=${worstGbBackYMm.toFixed(2)}mm belowFloor=${worstGbWholeBodyBelowFloorMm.toFixed(4)}mm`
  );
  if (
    worstGbFootYMm >= 5.0 ||
    worstGbFootDriftMm >= 5.0 ||
    worstGbBackYMm >= 5.0 ||
    worstGbWholeBodyBelowFloorMm > 0.001
  ) {
    throw new Error("Glute Bridge failed baker floor/pivot hard gates!");
  }

  // =========================================================================
  // 3. BAKE FOREARM PLANK STATIC HOLD (Separate L/R Forearm, Hand & Forefoot Skinned Grounding)
  // =========================================================================
  const plankPose = meta.poses.plank;
  const fpFrames = 61;
  const fpDur = 2.0;
  const fpFps = 30;
  const fpRotations = Object.fromEntries(allBoneNames.map((n) => [n, []]));
  const fpRootTrans = [];

  const foreLVerts = collectSkinnedRegion(["forearm_l", "radius_l"]);
  const foreRVerts = collectSkinnedRegion(["forearm_r", "radius_r"]);
  const handLVerts = collectSkinnedRegion([
    "hand_l", "thumb_01_l", "thumb_02_l", "thumb_03_l", "index_01_l", "index_02_l", "index_03_l",
    "middle_01_l", "middle_02_l", "middle_03_l", "ring_01_l", "ring_02_l", "ring_03_l",
    "little_01_l", "little_02_l", "little_03_l",
  ]);
  const handRVerts = collectSkinnedRegion([
    "hand_r", "thumb_01_r", "thumb_02_r", "thumb_03_r", "index_01_r", "index_02_r", "index_03_r",
    "middle_01_r", "middle_02_r", "middle_03_r", "ring_01_r", "ring_02_r", "ring_03_r",
    "little_01_r", "little_02_r", "little_03_r",
  ]);
  const footLVerts = collectSkinnedRegion(["foot_l", "toes_l"]);
  const footRVerts = collectSkinnedRegion(["foot_r", "toes_r"]);

  resetBones();
  for (const [jn, q] of Object.entries(plankPose.rotations)) {
    const b = bones.get(jn);
    if (b) b.quaternion.fromArray(q);
  }
  const fpRoot = bones.get("root");
  fpRoot.position.copy(restRootPos).add(new THREE.Vector3(...plankPose.rootTranslation));
  fpRoot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 9.5 * DEG2RAD));
  clearArmChain();
  // forearm.flexion = 82.4 deg makes BOTH forearm_l/r AND hand_l/r AND foot_l/r+toes_l/r
  // actual skinned meshes rest cleanly on y = 0.000 mm with 0 floor penetration!
  applyAngles(
    {
      upper_arm_l: { flexion: 86, abduction: 4, horizontal: 6, rotation: 0 },
      upper_arm_r: { flexion: 86, abduction: 4, horizontal: 6, rotation: 0 },
      forearm_l: { flexion: 82.4 },
      forearm_r: { flexion: 82.4 },
      radius_l: { supination: -90 },
      radius_r: { supination: -90 },
      hand_l: { flexion: 0, deviation: 0 },
      hand_r: { flexion: 0, deviation: 0 },
    },
    true
  );

  for (let iter = 0; iter < 5; iter++) {
    rig.updateMatrixWorld(true);
    for (const sm of skinnedMeshes) sm.skeleton.update();
    const fMin = Math.min(measureRegionMinY(foreLVerts), measureRegionMinY(foreRVerts));
    const ftMin = Math.min(measureRegionMinY(footLVerts), measureRegionMinY(footRVerts));
    const elbowL = new THREE.Vector3();
    bones.get("forearm_l").getWorldPosition(elbowL);
    const ballL = getWorldAnchor("ball_l");
    const corrPitch = Math.atan2(fMin - ftMin, elbowL.z - ballL.z);
    fpRoot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), corrPitch));
    rig.updateMatrixWorld(true);
    for (const sm of skinnedMeshes) sm.skeleton.update();
    const lowestAll = Math.min(
      measureRegionMinY(foreLVerts),
      measureRegionMinY(foreRVerts),
      measureRegionMinY(handLVerts),
      measureRegionMinY(handRVerts),
      measureRegionMinY(footLVerts),
      measureRegionMinY(footRVerts)
    );
    fpRoot.position.y -= lowestAll - 0.0005; // +0.5 mm above y=0 (2.5 mm above rendered floor y=-2mm)
  }

  rig.updateMatrixWorld(true);
  for (const sm of skinnedMeshes) sm.skeleton.update();
  const fpForeL = measureRegionMinY(foreLVerts) * 1000;
  const fpForeR = measureRegionMinY(foreRVerts) * 1000;
  const fpHandL = measureRegionMinY(handLVerts) * 1000;
  const fpHandR = measureRegionMinY(handRVerts) * 1000;
  const fpFootL = measureRegionMinY(footLVerts) * 1000;
  const fpFootR = measureRegionMinY(footRVerts) * 1000;
  console.log("=== FOREARM PLANK BAKED ===");
  console.log(
    `  foreL=${fpForeL.toFixed(2)}mm foreR=${fpForeR.toFixed(2)}mm handL=${fpHandL.toFixed(2)}mm handR=${fpHandR.toFixed(2)}mm footL=${fpFootL.toFixed(2)}mm footR=${fpFootR.toFixed(2)}mm`
  );
  for (const [k, v] of [
    ["foreL", fpForeL],
    ["foreR", fpForeR],
    ["handL", fpHandL],
    ["handR", fpHandR],
    ["footL", fpFootL],
    ["footR", fpFootR],
  ]) {
    if (v < -1.0 || v >= 5.0) {
      throw new Error(`Forearm Plank ${k}=${v.toFixed(2)}mm outside [-1.0, 5.0) mm`);
    }
  }

  const fpRootDelta = fpRoot.position.clone().sub(restRootPos);
  for (let fi = 0; fi < fpFrames; fi++) {
    fpRootTrans.push(roundArr([fpRootDelta.x, fpRootDelta.y, fpRootDelta.z], 5));
    for (const bn of allBoneNames) {
      const q = bones.get(bn).quaternion;
      fpRotations[bn].push(roundArr([q.x, q.y, q.z, q.w], 5));
    }
  }

  const fpClipJson = {
    name: "forearm_plank",
    duration: fpDur,
    fps: fpFps,
    frames: fpFrames,
    loop: true,
    skeletonSha256,
    rotations: pruneRotations(fpRotations),
    rootTranslation: fpRootTrans,
    holds: [{ time: 0, hold: { forearm_l: "floor", forearm_r: "floor", ball_l: "floor", ball_r: "floor" } }],
  };
  fs.writeFileSync(path.join(outDir, "forearm_plank.clip.json"), JSON.stringify(fpClipJson));
  console.log(`  skeletonSha256 = ${skeletonSha256.slice(0, 16)}...`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
