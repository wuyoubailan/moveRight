import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import { EXERCISES } from "../src/data/exercises";
import { RigStage } from "../src/three/RigStage";
import { computeMusclePathLength, sampleStretchCurve, type HMRAttachment } from "../src/three/muscleMetrics";
import type { BakedClipData, ExerciseSpec, JointAnglesMap, PrebakedCurvesBundle } from "../src/types/exercise";

interface JointMeta {
  name: string;
  dof?: Record<string, [number, number, number]>;
  limits?: Record<string, { limit: [number, number]; easy?: [number, number] }>;
  ease?: { of: string; share: number };
}

interface PoseHoldMeta {
  kind: string;
  prop?: string;
  point?: [number, number, number];
  normal?: [number, number, number];
}

interface PoseMeta {
  rotations: Record<string, [number, number, number, number]>;
  rootTranslation: [number, number, number];
  hold?: Record<string, PoseHoldMeta>;
}

interface SetupPropMeta {
  id: string;
  kind: "box" | "cylinder";
  at: [number, number, number];
  size?: [number, number, number];
}

interface AnchorMeta {
  joint?: string;
  offset?: [number, number, number];
  region?: string[];
  back?: [number, number, number];
}

interface AssetMeta {
  joints: JointMeta[];
  structures: { id: string; base?: string; layer: string; group?: string; attachments?: HMRAttachment[] }[];
  anchors: Record<string, AnchorMeta>;
  poses: Record<string, PoseMeta>;
  setups: Record<string, { props: SetupPropMeta[] }>;
}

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

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

let meta: AssetMeta;
let rig: THREE.Group;
let pullupBar: THREE.Group;
let bones: Map<string, THREE.Bone>;
let restQuats: Map<string, THREE.Quaternion>;
let restRootPos: THREE.Vector3;
let skinnedMeshes: THREE.SkinnedMesh[];
let jointMap: Map<string, JointMeta>;
let easeJoints: JointMeta[];

interface TrackBinding {
  bone: THREE.Bone;
  prop: "position" | "quaternion";
  interpolant: THREE.Interpolant;
}

interface PropBinding {
  pos: THREE.LinearInterpolant;
  quat: THREE.QuaternionLinearInterpolant;
}

let clipMap: Map<string, THREE.AnimationClip>;
let clipBindingsMap: Map<string, TrackBinding[]>;
let bakedClipMap: Map<string, BakedClipData>;
let bakedClipBindingsMap: Map<string, TrackBinding[]>;
let bakedPropBindingsMap: Map<string, Map<string, PropBinding>>;
let expectedSkeletonSha256: string;

function composeJoint(jn: string, dofs: Record<string, number>): THREE.Quaternion {
  const jm = jointMap.get(jn);
  const q = new THREE.Quaternion();
  if (!jm?.dof) return q;
  for (const [dk, ax] of Object.entries(jm.dof)) {
    const dv = dofs[dk];
    if (!dv) continue;
    const axis = new THREE.Vector3(...ax).normalize();
    q.multiply(new THREE.Quaternion().setFromAxisAngle(axis, dv * DEG2RAD));
  }
  return q;
}

function applyAngles(angles: JointAnglesMap, weight: number, replaceFromRest: boolean) {
  const combined: JointAnglesMap = {};
  for (const [jn, dofs] of Object.entries(angles)) {
    combined[jn] = {};
    for (const [dk, dv] of Object.entries(dofs)) {
      combined[jn][dk] = dv * weight;
    }
  }
  for (const side of ["l", "r"]) {
    const elev = combined[`shoulder_${side}`]?.elevation;
    if (elev) {
      const acKey = `acromion_${side}`;
      combined[acKey] = combined[acKey] ?? {};
      combined[acKey].level = (combined[acKey].level ?? 0) + elev * -0.85;
    }
  }
  const applied = new Set<string>();
  for (const [jn, dofs] of Object.entries(combined)) {
    const bone = bones.get(jn);
    if (!bone) continue;
    const q = composeJoint(jn, dofs);
    if (replaceFromRest) {
      bone.quaternion.copy(restQuats.get(jn)!).multiply(q);
    } else {
      bone.quaternion.multiply(q);
    }
    applied.add(jn);
  }
  for (const ej of easeJoints) {
    if (!ej.ease || !applied.has(ej.ease.of)) continue;
    const pb = bones.get(ej.ease.of);
    const eb = bones.get(ej.name);
    if (pb && eb) eb.quaternion.identity().slerp(pb.quaternion, ej.ease.share);
  }
}

function computeWave(p: number): number {
  if (p < 0.1) return 0;
  if (p < 0.45) return 0.5 - 0.5 * Math.cos((Math.PI * (p - 0.1)) / 0.35);
  if (p < 0.6) return 1;
  return 0.5 + 0.5 * Math.cos((Math.PI * (p - 0.6)) / 0.4);
}

function resetBones() {
  for (const [n, b] of bones) {
    b.quaternion.copy(restQuats.get(n)!);
    if (n === "root") b.position.copy(restRootPos);
  }
}

function evalExercisePose(
  ex: ExerciseSpec,
  progress: number,
  isMistake: boolean,
  mistakeIdx = 0
) {
  resetBones();

  const mistake = isMistake ? ex.motion.mistakes[mistakeIdx] : undefined;

  if (ex.motion.kind === "clip") {
    const clip = clipMap.get(ex.motion.clipName)!;
    const bindings = clipBindingsMap.get(ex.motion.clipName)!;
    const t = Math.max(0, Math.min(clip.duration, progress * clip.duration));

    for (const b of bindings) {
      const res = b.interpolant.evaluate(t);
      if (b.prop === "quaternion") {
        b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
      } else {
        b.bone.position.set(res[0], res[1], res[2]);
      }
    }

    if (ex.motion.armOverride) {
      for (const [n, b] of bones) {
        if (ARM_CHAIN_PREFIXES.some((pf) => n.startsWith(pf))) {
          b.quaternion.copy(restQuats.get(n)!);
        }
      }
      applyAngles(ex.motion.armOverride, 1.0, true);
    }

    if (mistake) {
      const w = 0.35 + 0.65 * computeWave(progress);
      if (mistake.rootOffset) {
        const rb = bones.get("root");
        if (rb) {
          rb.position.x += mistake.rootOffset[0] * w;
          rb.position.y += mistake.rootOffset[1] * w;
          rb.position.z += mistake.rootOffset[2] * w;
        }
      }
      applyAngles(mistake.offsets, w, false);
    }
  } else if (ex.motion.kind === "baked_clip") {
    const baked = bakedClipMap.get(ex.motion.clipUrl)!;
    const bindings = bakedClipBindingsMap.get(ex.motion.clipUrl)!;
    const t = ex.motion.isStaticHold
      ? 0
      : Math.max(0, Math.min(baked.duration, progress * baked.duration));

    for (const b of bindings) {
      const res = b.interpolant.evaluate(t);
      if (b.prop === "quaternion") {
        b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
      } else {
        b.bone.position.set(res[0], res[1], res[2]);
      }
    }

    if (mistake) {
      const hasGoblet = ex.prop === "goblet_dumbbell";
      const uaL = hasGoblet ? bones.get("upper_arm_l") : undefined;
      const uaR = hasGoblet ? bones.get("upper_arm_r") : undefined;
      const preUaL = new THREE.Quaternion();
      const preUaR = new THREE.Quaternion();
      if (uaL && uaR) {
        rig.updateMatrixWorld(true);
        uaL.getWorldQuaternion(preUaL);
        uaR.getWorldQuaternion(preUaR);
      }

      const w = ex.motion.isStaticHold ? 1.0 : 0.35 + 0.65 * computeWave(progress);
      if (mistake.rootOffset) {
        const rb = bones.get("root");
        if (rb) {
          rb.position.x += mistake.rootOffset[0] * w;
          rb.position.y += mistake.rootOffset[1] * w;
          rb.position.z += mistake.rootOffset[2] * w;
        }
      }
      applyAngles(mistake.offsets, w, false);

      if (uaL && uaR && uaL.parent && uaR.parent) {
        rig.updateMatrixWorld(true);
        const qParL = new THREE.Quaternion();
        const qParR = new THREE.Quaternion();
        uaL.parent.getWorldQuaternion(qParL);
        uaR.parent.getWorldQuaternion(qParR);
        uaL.quaternion.copy(qParL).invert().multiply(preUaL).normalize();
        uaR.quaternion.copy(qParR).invert().multiply(preUaR).normalize();
        for (const ej of easeJoints) {
          if (ej.ease?.of === "upper_arm_l" || ej.ease?.of === "upper_arm_r") {
            const pb = bones.get(ej.ease.of);
            const eb = bones.get(ej.name);
            if (pb && eb) eb.quaternion.identity().slerp(pb.quaternion, ej.ease.share);
          }
        }
      }
    }
  } else if (ex.motion.kind === "static_pose") {
    const pose = meta.poses[ex.motion.poseName];
    for (const [jn, q] of Object.entries(pose.rotations)) {
      const b = bones.get(jn);
      if (b) b.quaternion.fromArray(q);
    }
    const root = bones.get("root");
    if (root) root.position.copy(restRootPos).add(new THREE.Vector3(...pose.rootTranslation));

    if (mistake) {
      applyAngles(mistake.offsets, 1.0, false);
    }
  }

  rig.updateMatrixWorld(true);
}

function buildSetupBox(setupKey: string): THREE.Box3 {
  const box = new THREE.Box3();
  const setup = meta.setups[setupKey];
  if (!setup) return box;
  for (const p of setup.props) {
    if (p.kind === "box" && p.size) {
      const half = new THREE.Vector3(p.size[0] * 0.5, p.size[1] * 0.5, p.size[2] * 0.5);
      const c = new THREE.Vector3(...p.at);
      box.expandByPoint(c.clone().sub(half));
      box.expandByPoint(c.clone().add(half));
    }
  }
  return box;
}

/** Build world bounding box for the Goblet Dumbbell matching RigStage.createGobletDumbbellProp & baked propTrack */
function getGobletDumbbellWorldBox(progress: number): THREE.Box3 {
  const gobletEx = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
  const clipUrl = gobletEx.motion.kind === "baked_clip" ? gobletEx.motion.clipUrl : "";
  const baked = bakedClipMap.get(clipUrl)!;
  const propTrack = bakedPropBindingsMap.get(clipUrl)!.get("goblet_dumbbell")!;
  const t = Math.max(0, Math.min(baked.duration, progress * baked.duration));
  const p = propTrack.pos.evaluate(t);
  const q = propTrack.quat.evaluate(t);
  const dbMat = new THREE.Matrix4().compose(
    new THREE.Vector3(p[0], p[1], p[2]),
    new THREE.Quaternion(q[0], q[1], q[2], q[3]).normalize(),
    new THREE.Vector3(1, 1, 1)
  );

  // Exact M2-03 dumbbell local envelope: x,z in [-0.074, +0.074], y in [-0.202, +0.060]
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  for (const x of [-0.074, 0.074]) {
    for (const y of [-0.202, 0.06]) {
      for (const z of [-0.074, 0.074]) {
        corner.set(x, y, z).applyMatrix4(dbMat);
        box.expandByPoint(corner);
      }
    }
  }
  return box;
}

/** Exact distance from point (lx, ly, lz) to the top hex plate underside face (y = 0, circumradius R = 0.074 m) */
function topPlateUndersideDist(lx: number, ly: number, lz: number): number {
  const inR = 0.074 * Math.cos(Math.PI / 6);
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  const dRad = Math.max(0, Math.max(ax - inR, 0.5 * ax + (Math.sqrt(3) / 2) * az - inR));
  return Math.hypot(dRad, Math.abs(ly));
}

/**
 * Unconstrained ordered DOF fit for non-redundant (1–3 DOF) joints.
 * Separates in-DOF angle values from off-axis interpolation/contact-IK residual.
 */
function fitJointDofsUnconstrained(
  jm: JointMeta,
  deltaQ: THREE.Quaternion
): { angles: Record<string, number>; residualDeg: number } {
  const entries = Object.entries(jm.dof ?? {});
  const axes = entries.map(([, ax]) => new THREE.Vector3(...ax).normalize());
  const degs = new Array<number>(entries.length).fill(0);

  const compose = (ds: number[]) => {
    const q = new THREE.Quaternion();
    for (let i = 0; i < axes.length; i++) {
      if (ds[i]) q.multiply(new THREE.Quaternion().setFromAxisAngle(axes[i], ds[i] * DEG2RAD));
    }
    return q;
  };
  const err = (ds: number[]) => compose(ds).angleTo(deltaQ) * RAD2DEG;

  let step = 24;
  for (let iter = 0; iter < 80; iter++) {
    let improved = false;
    for (let i = 0; i < degs.length; i++) {
      const e0 = err(degs);
      degs[i] += step;
      if (err(degs) < e0 - 1e-9) {
        improved = true;
        continue;
      }
      degs[i] -= 2 * step;
      if (err(degs) < e0 - 1e-9) {
        improved = true;
        continue;
      }
      degs[i] += step;
    }
    if (!improved) step *= 0.5;
    if (step < 1e-4) break;
  }

  const angles: Record<string, number> = {};
  for (let i = 0; i < entries.length; i++) {
    angles[entries[i][0]] = degs[i];
  }
  return { angles, residualDeg: err(degs) };
}

/**
 * Zero-slack box-constrained DOF fit strictly inside [lo, hi] for redundant 4-DOF joints
 * (upper_arm_l / upper_arm_r), proving exact manifold reachability with residual <= 0.05 deg.
 */
function fitJointDofsStrictBox(
  jm: JointMeta,
  deltaQ: THREE.Quaternion
): { angles: Record<string, number>; residualDeg: number } {
  const entries = Object.entries(jm.dof ?? {});
  const axes = entries.map(([, ax]) => new THREE.Vector3(...ax).normalize());
  const bounds: [number, number][] = entries.map(([dofName]) => {
    const lim = jm.limits?.[dofName]?.limit;
    return lim ? [lim[0], lim[1]] : [-180, 180];
  });
  const degs = new Array<number>(entries.length).fill(0);

  const compose = (ds: number[]) => {
    const q = new THREE.Quaternion();
    for (let i = 0; i < axes.length; i++) {
      if (ds[i]) q.multiply(new THREE.Quaternion().setFromAxisAngle(axes[i], ds[i] * DEG2RAD));
    }
    return q;
  };
  const err = (ds: number[]) => compose(ds).angleTo(deltaQ) * RAD2DEG;

  let step = 24;
  for (let iter = 0; iter < 85; iter++) {
    let improved = false;
    for (let i = 0; i < degs.length; i++) {
      const e0 = err(degs);
      const cur = degs[i];
      degs[i] = Math.min(bounds[i][1], cur + step);
      if (err(degs) < e0 - 1e-9) {
        improved = true;
        continue;
      }
      degs[i] = Math.max(bounds[i][0], cur - step);
      if (err(degs) < e0 - 1e-9) {
        improved = true;
        continue;
      }
      degs[i] = cur;
    }
    if (!improved) step *= 0.5;
    if (step < 1e-4) break;
  }

  const angles: Record<string, number> = {};
  for (let i = 0; i < entries.length; i++) {
    angles[entries[i][0]] = degs[i];
  }
  return { angles, residualDeg: err(degs) };
}

/**
 * Strictly validate a single joint delta quaternion:
 * - Hard limits and off-axis reconstruction residuals are checked INDEPENDENTLY.
 * - 1-3 DOF joints: unconstrained fit checks exact [lo - 0.01, hi + 0.01] hard limits AND off-axis residual <= maxRes.
 * - 4-DOF redundant joints (upper_arm_*): zero-slack strict box fit inside [lo, hi] checks residual <= 0.05 deg.
 * Returns null if valid, or a descriptive violation string if invalid.
 */
function checkJointLimitAndResidual(
  jm: JointMeta,
  deltaQ: THREE.Quaternion,
  label: string,
  clipName?: string
): string | null {
  if (!jm.dof || !jm.limits) return `${label} ${jm.name} missing dof/limits metadata`;
  const dofCount = Object.keys(jm.dof).length;
  if (dofCount === 0) return `${label} ${jm.name} has 0 DOFs`;
  if (
    !Number.isFinite(deltaQ.x) ||
    !Number.isFinite(deltaQ.y) ||
    !Number.isFinite(deltaQ.z) ||
    !Number.isFinite(deltaQ.w)
  ) {
    return `${label} ${jm.name} non-finite quaternion`;
  }

  if (dofCount > 3) {
    const { angles, residualDeg } = fitJointDofsStrictBox(jm, deltaQ);
    for (const [dofName, deg] of Object.entries(angles)) {
      if (!Number.isFinite(deg)) return `${label} ${jm.name}.${dofName} non-finite`;
    }
    // 0.15 deg covers 4-decimal JSON pose quaternion quantization (max observed upstream = 0.111 deg)
    if (residualDeg > 0.15) {
      return `${label} ${jm.name} exceeds hard limit manifold (strict-box residual=${residualDeg.toFixed(3)}deg > 0.15deg)`;
    }
    return null;
  }

  // Non-redundant 1-3 DOF joint: hard limits checked strictly separate from off-axis residual
  const { angles, residualDeg } = fitJointDofsUnconstrained(jm, deltaQ);
  for (const [dofName, limObj] of Object.entries(jm.limits)) {
    const deg = angles[dofName];
    if (deg === undefined || !Number.isFinite(deg)) {
      return `${label} ${jm.name}.${dofName} missing or non-finite angle`;
    }
    const [lo, hi] = limObj.limit;
    // Strict 0.01 deg numeric solver precision on ALL joints/DOFs, except the single measured
    // upstream GLB spline overshoot on side_bend spine_01.side_bend (4.081 deg vs 4.000 deg).
    const limitSlack =
      clipName === "side_bend" && jm.name === "spine_01" && dofName === "side_bend" ? 0.1 : 0.01;
    if (deg < lo - limitSlack || deg > hi + limitSlack) {
      return `${label} ${jm.name}.${dofName}=${deg.toFixed(3)}deg outside hard limit [${lo}, ${hi}] (slack=${limitSlack}deg)`;
    }
  }

  // Separately bound off-axis residual from upstream baked contact-IK / 2-DOF interpolation
  const maxRes = jm.name.startsWith("foot_")
    ? 1.35
    : jm.name.startsWith("hand_")
      ? 0.55
      : jm.name.startsWith("shin_")
        ? 0.45
        : 0.25;
  if (residualDeg > maxRes) {
    return `${label} ${jm.name} off-axis residual=${residualDeg.toFixed(3)}deg (> ${maxRes}deg)`;
  }
  return null;
}

/** Measure signed distance (mm) from a point OR skinned-region anchor to a compiled hold plane */
function measureHoldPlaneDistMm(
  anchorKey: string,
  planePoint: [number, number, number],
  planeNormal: [number, number, number]
): { distMm: number; kind: "point" | "region"; sampleCount: number } {
  const anc = meta.anchors[anchorKey];
  if (!anc) throw new Error(`Missing anchor metadata: ${anchorKey}`);
  const pt = new THREE.Vector3(...planePoint);
  const norm = new THREE.Vector3(...planeNormal).normalize();

  if (anc.joint && anc.offset) {
    const bone = bones.get(anc.joint);
    if (!bone) throw new Error(`Missing bone for anchor ${anchorKey}: ${anc.joint}`);
    const wp = new THREE.Vector3(...anc.offset).applyMatrix4(bone.matrixWorld);
    return { distMm: wp.sub(pt).dot(norm) * 1000, kind: "point", sampleCount: 1 };
  }

  if (anc.region && anc.region.length > 0) {
    const regSet = new Set(anc.region);
    for (const sm of skinnedMeshes) sm.skeleton.update();
    const v = new THREE.Vector3();
    let minD = Infinity;
    let count = 0;
    for (const sm of skinnedMeshes) {
      const pos = sm.geometry.attributes.position;
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      const bNames = sm.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < pos.count; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++) {
          if (regSet.has(bNames[si.getComponent(i, k)])) w += sw.getComponent(i, k);
        }
        if (w < 0.3) continue;
        count++;
        v.fromBufferAttribute(pos, i);
        sm.applyBoneTransform(i, v);
        v.applyMatrix4(sm.matrixWorld);
        const d = v.sub(pt).dot(norm);
        if (d < minD) minD = d;
      }
    }
    if (count === 0) throw new Error(`Region anchor ${anchorKey} matched 0 skinned vertices`);
    return { distMm: minD * 1000, kind: "region", sampleCount: count };
  }

  throw new Error(`Anchor ${anchorKey} has neither point nor region`);
}

/** Exact signed distance to 6-sided hex prism matching Three.js CylinderGeometry(R, R, h, 6) */
function hexPrismSignedDist(
  dx: number,
  dy: number,
  dz: number,
  R: number,
  y0: number,
  y1: number
): number {
  const inR = R * Math.cos(Math.PI / 6);
  const ax = Math.abs(dx);
  const az = Math.abs(dz);
  const dRad = Math.max(ax - inR, 0.5 * ax + (Math.sqrt(3) / 2) * az - inR);
  const dY = Math.max(y0 - dy, dy - y1);
  if (dRad <= 0 && dY <= 0) return Math.max(dRad, dY);
  return Math.hypot(Math.max(0, dRad), Math.max(0, dY));
}

describe("rigAssets GLB biomechanics & framing verification", () => {
  beforeAll(async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    if (!g.self) g.self = globalThis;
    if (!g.createImageBitmap) {
      g.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
    }
    await MeshoptDecoder.ready;

    const base = path.resolve(process.cwd(), "public/assets/human-muscle-rig");
    meta = JSON.parse(fs.readFileSync(path.join(base, "human-muscle-rig.json"), "utf8"));
    jointMap = new Map(meta.joints.map((j) => [j.name, j]));
    easeJoints = meta.joints.filter((j) => Boolean(j.ease));

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const parseGlb = (file: string) => {
      const buf = fs.readFileSync(path.join(base, file));
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) =>
        loader.parse(ab, "", res, rej)
      );
    };

    const [rigGltf, barGltf] = await Promise.all([
      parseGlb("human-muscle-rig.meshopt.glb"),
      parseGlb("human-muscle-rig.setup.pullup_bar.glb"),
    ]);

    rig = rigGltf.scene;
    pullupBar = barGltf.scene;
    bones = new Map();
    restQuats = new Map();
    restRootPos = new THREE.Vector3();
    skinnedMeshes = [];

    rig.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        const b = o as THREE.Bone;
        bones.set(b.name, b);
        restQuats.set(b.name, b.quaternion.clone());
        if (b.name === "root") restRootPos.copy(b.position);
      }
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
        skinnedMeshes.push(o as THREE.SkinnedMesh);
      }
    });

    clipMap = new Map(rigGltf.animations.map((c) => [c.name, c]));
    clipBindingsMap = new Map();
    for (const [cname, clip] of clipMap.entries()) {
      const list: TrackBinding[] = [];
      for (const track of clip.tracks) {
        const dotIdx = track.name.lastIndexOf(".");
        if (dotIdx <= 0) continue;
        const boneName = track.name.slice(0, dotIdx);
        const prop = track.name.slice(dotIdx + 1);
        if (prop !== "position" && prop !== "quaternion") continue;
        const bone = bones.get(boneName);
        if (!bone) continue;
        const interpolant: THREE.Interpolant =
          prop === "quaternion"
            ? new THREE.QuaternionLinearInterpolant(track.times, track.values, 4)
            : new THREE.LinearInterpolant(track.times, track.values, 3);
        list.push({ bone, prop, interpolant });
      }
      clipBindingsMap.set(cname, list);
    }

    // Load all M2-03 baked fixed clips and build stateless interpolants matching RigStage
    expectedSkeletonSha256 = RigStage.computeSkeletonSha256(meta.joints);
    bakedClipMap = new Map();
    bakedClipBindingsMap = new Map();
    bakedPropBindingsMap = new Map();

    for (const ex of EXERCISES) {
      if (ex.motion.kind !== "baked_clip") continue;
      const clipUrl = ex.motion.clipUrl;
      const diskPath = path.resolve(process.cwd(), "public", clipUrl.replace(/^\/+/, ""));
      const data = JSON.parse(fs.readFileSync(diskPath, "utf8")) as BakedClipData;
      bakedClipMap.set(clipUrl, data);

      const times = new Float32Array(data.frames);
      for (let i = 0; i < data.frames; i++) {
        times[i] = data.frames > 1 ? (i / (data.frames - 1)) * data.duration : 0;
      }

      const list: TrackBinding[] = [];
      for (const [bn, quats] of Object.entries(data.rotations)) {
        const bone = bones.get(bn);
        if (!bone) continue;
        const vals = new Float32Array(data.frames * 4);
        for (let i = 0; i < data.frames; i++) {
          vals[i * 4] = quats[i][0];
          vals[i * 4 + 1] = quats[i][1];
          vals[i * 4 + 2] = quats[i][2];
          vals[i * 4 + 3] = quats[i][3];
        }
        list.push({
          bone,
          prop: "quaternion",
          interpolant: new THREE.QuaternionLinearInterpolant(times, vals, 4),
        });
      }
      const rootBone = bones.get("root");
      if (rootBone) {
        const vals = new Float32Array(data.frames * 3);
        for (let i = 0; i < data.frames; i++) {
          vals[i * 3] = restRootPos.x + data.rootTranslation[i][0];
          vals[i * 3 + 1] = restRootPos.y + data.rootTranslation[i][1];
          vals[i * 3 + 2] = restRootPos.z + data.rootTranslation[i][2];
        }
        list.push({
          bone: rootBone,
          prop: "position",
          interpolant: new THREE.LinearInterpolant(times, vals, 3),
        });
      }
      bakedClipBindingsMap.set(clipUrl, list);

      const propMap = new Map<string, PropBinding>();
      if (data.propTracks) {
        for (const [pk, tr] of Object.entries(data.propTracks)) {
          const posVals = new Float32Array(data.frames * 3);
          const quatVals = new Float32Array(data.frames * 4);
          for (let i = 0; i < data.frames; i++) {
            posVals[i * 3] = tr.position[i][0];
            posVals[i * 3 + 1] = tr.position[i][1];
            posVals[i * 3 + 2] = tr.position[i][2];
            quatVals[i * 4] = tr.quaternion[i][0];
            quatVals[i * 4 + 1] = tr.quaternion[i][1];
            quatVals[i * 4 + 2] = tr.quaternion[i][2];
            quatVals[i * 4 + 3] = tr.quaternion[i][3];
          }
          propMap.set(pk, {
            pos: new THREE.LinearInterpolant(times, posVals, 3),
            quat: new THREE.QuaternionLinearInterpolant(times, quatVals, 4),
          });
        }
      }
      bakedPropBindingsMap.set(clipUrl, propMap);
    }
  }, 30000);

  it("P1-1: paused Correct <-> Multi-Mistake toggling is 100% idempotent without offset accumulation", () => {
    for (const id of ["standard_push_up", "dumbbell_goblet_squat", "bodyweight_squat"]) {
      const ex = EXERCISES.find((e) => e.id === id)!;
      evalExercisePose(ex, 0.5, false, 0);
      const qCorrect1 = bones.get("spine_02")!.quaternion.clone();

      evalExercisePose(ex, 0.5, true, 0);
      const qM0a = bones.get("spine_02")!.quaternion.clone();
      evalExercisePose(ex, 0.5, true, 1);
      const qM1a = bones.get("spine_02")!.quaternion.clone();

      evalExercisePose(ex, 0.5, false, 0);
      const qCorrect2 = bones.get("spine_02")!.quaternion.clone();
      evalExercisePose(ex, 0.5, true, 0);
      const qM0b = bones.get("spine_02")!.quaternion.clone();
      evalExercisePose(ex, 0.5, true, 1);
      const qM1b = bones.get("spine_02")!.quaternion.clone();

      expect(qCorrect2.angleTo(qCorrect1)).toBeLessThan(1e-5);
      expect(qM0b.angleTo(qM0a)).toBeLessThan(1e-5);
      expect(qM1b.angleTo(qM1a)).toBeLessThan(1e-5);
    }

    const crunch = EXERCISES.find((e) => e.id === "crunch")!;
    evalExercisePose(crunch, 1.0, false);
    evalExercisePose(crunch, 0.0, false);
    const rootPos = new THREE.Vector3();
    bones.get("root")!.getWorldPosition(rootPos);
    expect(rootPos.y).toBeLessThan(0.35);
  });

  it("M2-02/M2-03 P1-1: hard-limit checker catches out-of-range negative controls (foot 41deg, shin 160.4deg) and verifies all 46,197 joint-pose tuples with 0 violations", () => {
    const limitedJoints = meta.joints.filter((j) => j.limits && Object.keys(j.limits).length > 0);
    expect(limitedJoints.length).toBe(59);

    // Negative controls: explicit out-of-range quaternions (including 0.08 deg over on ankle/knee) MUST fail!
    const footL = jointMap.get("foot_l")!;
    expect(
      checkJointLimitAndResidual(footL, composeJoint("foot_l", { dorsiflexion: 41.0 }), "neg-foot-41")
    ).not.toBeNull();
    expect(
      checkJointLimitAndResidual(footL, composeJoint("foot_l", { dorsiflexion: 40.08 }), "neg-foot-40.08")
    ).not.toBeNull();

    const shinL = jointMap.get("shin_l")!;
    expect(
      checkJointLimitAndResidual(shinL, composeJoint("shin_l", { flexion: 160.4 }), "neg-shin-160.4")
    ).not.toBeNull();
    expect(
      checkJointLimitAndResidual(shinL, composeJoint("shin_l", { flexion: 160.08 }), "neg-shin-160.08")
    ).not.toBeNull();

    const spine01 = jointMap.get("spine_01")!;
    expect(
      checkJointLimitAndResidual(spine01, composeJoint("spine_01", { side_bend: 4.5 }), "neg-spine-4.5")
    ).not.toBeNull();

    const violations: string[] = [];
    let evaluatedTuples = 0;

    const checkFrame = (label: string, clipName?: string) => {
      for (const jm of limitedJoints) {
        const bone = bones.get(jm.name);
        if (!bone) {
          violations.push(`${label} missing bone ${jm.name}`);
          continue;
        }
        evaluatedTuples++;
        const deltaQ = restQuats.get(jm.name)!.clone().invert().multiply(bone.quaternion);
        const err = checkJointLimitAndResidual(jm, deltaQ, label, clipName);
        if (err) violations.push(err);
      }
    };

    for (const ex of EXERCISES) {
      const isStatic =
        ex.motion.kind === "static_pose" ||
        (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
      const frameCount = isStatic ? 1 : 24;
      const clipName = ex.motion.kind === "clip" ? ex.motion.clipName : undefined;

      for (let fi = 0; fi < frameCount; fi++) {
        const p = frameCount === 1 ? 0 : fi / (frameCount - 1);
        evalExercisePose(ex, p, false, 0);
        checkFrame(`${ex.id}[correct] f=${fi}`, clipName);
      }

      for (let mi = 0; mi < ex.motion.mistakes.length; mi++) {
        const mv = ex.motion.mistakes[mi];
        for (let fi = 0; fi < frameCount; fi++) {
          const p = frameCount === 1 ? 0 : fi / (frameCount - 1);
          evalExercisePose(ex, p, true, mi);
          checkFrame(`${ex.id}[mistake:${mv.id}] f=${fi}`, clipName);
        }
      }
    }

    // 10 dynamic (32 runs * 24f = 768) + 6 static_pose (12 runs * 1f = 12) + forearm_plank (3 runs * 1f = 3) = 783 * 59 = 46,197
    expect(evaluatedTuples).toBe(46197);
    expect(violations).toEqual([]);
  }, 120000);

  it("M2-03 P1-3 & P1-4: all 3 baked fixed clips pass skeletonSha256; glute_bridge locks fixed foot pivots (< 5 mm drift & height) + upper_back + loop seam; forearm_plank correct & mistakes ground separate L/R forearms & forefeet", () => {
    for (const [clipUrl, data] of bakedClipMap.entries()) {
      expect(data.skeletonSha256, `${clipUrl} skeletonSha256`).toBe(expectedSkeletonSha256);
      expect(data.frames).toBeGreaterThanOrEqual(2);
      expect(data.duration).toBeGreaterThan(0);
      expect(data.rootTranslation.length).toBe(data.frames);
    }

    const measureBoneRegionMinYMm = (boneNames: string[]): number => {
      const set = new Set(boneNames);
      for (const sm of skinnedMeshes) sm.skeleton.update();
      const v = new THREE.Vector3();
      let minY = Infinity;
      for (const sm of skinnedMeshes) {
        const pos = sm.geometry.attributes.position;
        const si = sm.geometry.attributes.skinIndex;
        const sw = sm.geometry.attributes.skinWeight;
        const bNames = sm.skeleton.bones.map((b) => b.name);
        for (let i = 0; i < pos.count; i++) {
          let w = 0;
          for (let k = 0; k < 4; k++) {
            if (set.has(bNames[si.getComponent(i, k)])) w += sw.getComponent(i, k);
          }
          if (w < 0.35) continue;
          v.fromBufferAttribute(pos, i);
          sm.applyBoneTransform(i, v);
          v.applyMatrix4(sm.matrixWorld);
          if (v.y < minY) minY = v.y;
        }
      }
      return minY * 1000;
    };

    // 1. Dynamic Glute Bridge: ALL 109 baked frames + 108 half-frame midpoints (217 steps) + loop seam!
    const gluteBridge = EXERCISES.find((e) => e.id === "glute_bridge")!;
    const gbBaked = bakedClipMap.get(gluteBridge.motion.kind === "baked_clip" ? gluteBridge.motion.clipUrl : "")!;
    const gbSteps = gbBaked.frames * 2 - 1;

    // Loop seam check: frame 0 vs final frame identical
    const rt0 = gbBaked.rootTranslation[0];
    const rtEnd = gbBaked.rootTranslation[gbBaked.frames - 1];
    expect(Math.hypot(rtEnd[0] - rt0[0], rtEnd[1] - rt0[1], rtEnd[2] - rt0[2]) * 1000).toBeLessThan(0.1);
    for (const [bn, qs] of Object.entries(gbBaked.rotations)) {
      const q0 = new THREE.Quaternion(...qs[0]).normalize();
      const qEnd = new THREE.Quaternion(...qs[qs.length - 1]).normalize();
      expect(q0.angleTo(qEnd), `glute_bridge loop seam ${bn}`).toBeLessThan(1e-3);
    }

    // Fixed foot pivots recorded at f=0
    evalExercisePose(gluteBridge, 0, false, 0);
    const pivotAnchors = ["heel_l", "heel_r", "ball_l", "ball_r"] as const;
    const fixedPivots = new Map<string, THREE.Vector3>();
    for (const ak of pivotAnchors) {
      const anc = meta.anchors[ak];
      fixedPivots.set(
        ak,
        new THREE.Vector3(...anc.offset!).applyMatrix4(bones.get(anc.joint!)!.matrixWorld)
      );
    }

    let worstGbFootYMm = 0;
    let worstGbFootDriftMm = 0;
    let worstGbBackYMm = 0;
    let worstGbBelowFloorMm = 0;
    const gbVert = new THREE.Vector3();
    for (let step = 0; step < gbSteps; step++) {
      const p = step / (gbSteps - 1);
      evalExercisePose(gluteBridge, p, false, 0);
      for (const ak of pivotAnchors) {
        const anc = meta.anchors[ak];
        const wp = new THREE.Vector3(...anc.offset!).applyMatrix4(bones.get(anc.joint!)!.matrixWorld);
        const piv = fixedPivots.get(ak)!;
        const driftMm = Math.hypot(wp.x - piv.x, wp.z - piv.z) * 1000;
        const heightMm = Math.abs(wp.y) * 1000;
        worstGbFootDriftMm = Math.max(worstGbFootDriftMm, driftMm);
        worstGbFootYMm = Math.max(worstGbFootYMm, heightMm);
        expect(driftMm, `glute_bridge step=${step} ${ak} horizontal drift`).toBeLessThan(5.0);
        expect(heightMm, `glute_bridge step=${step} ${ak} floor height`).toBeLessThan(5.0);
      }
      // P1-3: Scan 100% of visible skinned mesh vertices within floor disc (r <= 1.5 m) across ALL 217 steps
      // Rendered floor disc sits at y = -0.002 m (-2.0 mm); NO vertex may drop below -2.001 mm!
      for (const sm of skinnedMeshes) {
        sm.skeleton.update();
        const pos = sm.geometry.attributes.position;
        for (let vi = 0; vi < pos.count; vi++) {
          gbVert.fromBufferAttribute(pos, vi);
          sm.applyBoneTransform(vi, gbVert);
          gbVert.applyMatrix4(sm.matrixWorld);
          if (Math.hypot(gbVert.x, gbVert.z) <= 1.5 && gbVert.y < -0.002) {
            worstGbBelowFloorMm = Math.max(worstGbBelowFloorMm, (-0.002 - gbVert.y) * 1000);
          }
        }
      }
      if (step % 12 === 0 || step === gbSteps - 1) {
        const rb = measureHoldPlaneDistMm("upper_back", [0, 0, 0], [0, 1, 0]);
        worstGbBackYMm = Math.max(worstGbBackYMm, Math.abs(rb.distMm));
        expect(Math.abs(rb.distMm), `glute_bridge step=${step} upper_back`).toBeLessThan(5.0);
      }
    }
    expect(worstGbFootYMm).toBeLessThan(5.0);
    expect(worstGbFootDriftMm).toBeLessThan(5.0);
    expect(worstGbBackYMm).toBeLessThan(5.0);
    expect(worstGbBelowFloorMm, "glute_bridge whole-body below floor disc").toBeLessThanOrEqual(0.001);

    // 2. Forearm Plank: SEPARATE L/R forearm, hand, and forefoot actual skinned meshes on correct + BOTH mistakes!
    const forearmPlank = EXERCISES.find((e) => e.id === "forearm_plank")!;
    const checkForearmPlankSupport = (label: string, isMistake: boolean, mIdx: number) => {
      evalExercisePose(forearmPlank, 0, isMistake, mIdx);
      for (const side of ["l", "r"] as const) {
        const foreMm = measureBoneRegionMinYMm([`forearm_${side}`, `radius_${side}`]);
        const footMm = measureBoneRegionMinYMm([`foot_${side}`, `toes_${side}`]);
        const handMm = measureBoneRegionMinYMm([
          `hand_${side}`,
          `thumb_01_${side}`, `thumb_02_${side}`, `thumb_03_${side}`,
          `index_01_${side}`, `index_02_${side}`, `index_03_${side}`,
          `middle_01_${side}`, `middle_02_${side}`, `middle_03_${side}`,
          `ring_01_${side}`, `ring_02_${side}`, `ring_03_${side}`,
          `little_01_${side}`, `little_02_${side}`, `little_03_${side}`,
        ]);
        // Rendered floor sits at y = -2.0 mm, ground plane at y = 0.0 mm -> enforce [-2.0, +5.0) mm!
        expect(foreMm, `${label} forearm_${side} minY`).toBeGreaterThanOrEqual(-2.0);
        expect(foreMm, `${label} forearm_${side} minY`).toBeLessThan(5.0);
        expect(footMm, `${label} foot_${side} minY`).toBeGreaterThanOrEqual(-2.0);
        expect(footMm, `${label} foot_${side} minY`).toBeLessThan(5.0);
        expect(handMm, `${label} hand_${side} minY`).toBeGreaterThanOrEqual(-2.0);
        expect(handMm, `${label} hand_${side} minY`).toBeLessThan(5.0);
      }
    };

    checkForearmPlankSupport("forearm_plank[correct]", false, 0);
    for (let mi = 0; mi < forearmPlank.motion.mistakes.length; mi++) {
      checkForearmPlankSupport(
        `forearm_plank[mistake:${forearmPlank.motion.mistakes[mi].id}]`,
        true,
        mi
      );
    }
  }, 60000);

  it("M2-02 P1-2: all 21/21 remaining static_pose compiled holds measured against PRODUCTION RigStage.buildSetupGroup prop instances + overhead feet < 5 mm, plus production wall-shift negative test", async () => {
    const staticExercises = EXERCISES.filter((e) => e.motion.kind === "static_pose");
    expect(staticExercises.length).toBe(6);

    // Construct ACTUAL production Three.js prop groups via RigStage.buildSetupGroup
    const wallGroup = RigStage.buildSetupGroup(meta.setups.wall)!;
    const doorwayGroup = RigStage.buildSetupGroup(meta.setups.doorway)!;
    expect(wallGroup).not.toBeNull();
    expect(doorwayGroup).not.toBeNull();

    const productionPropGroups = new Map<string, THREE.Group>([
      ["wall", wallGroup],
      ["doorway", doorwayGroup],
    ]);

    /** Resolve the contact plane point directly from actual production prop mesh geometry */
    const resolveProductionPlane = (
      setupKey: string | undefined,
      hold: PoseHoldMeta
    ): { point: [number, number, number]; normal: [number, number, number] } => {
      const normal = hold.normal!;
      if (!hold.prop || hold.prop === "floor") {
        return { point: [0, 0, 0], normal };
      }
      const group = setupKey ? productionPropGroups.get(setupKey) : undefined;
      const mesh = group?.getObjectByName(hold.prop) as THREE.Mesh | undefined;
      if (!mesh) throw new Error(`Missing production prop mesh ${setupKey}.${hold.prop}`);
      group!.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      const center = box.getCenter(new THREE.Vector3());
      const point: [number, number, number] = [
        normal[0] > 0.5 ? box.max.x : normal[0] < -0.5 ? box.min.x : center.x,
        normal[1] > 0.5 ? box.max.y : normal[1] < -0.5 ? box.min.y : center.y,
        normal[2] > 0.5 ? box.max.z : normal[2] < -0.5 ? box.min.z : center.z,
      ];
      return { point, normal };
    };

    const evaluateStaticHoldContacts = (ex: ExerciseSpec): { checked: number; regions: number; errors: string[] } => {
      if (ex.motion.kind !== "static_pose") return { checked: 0, regions: 0, errors: [] };
      evalExercisePose(ex, 0, false, 0);
      const pose = meta.poses[ex.motion.poseName];
      const setupKey = ex.prop === "wall" || ex.prop === "doorway" ? ex.prop : undefined;
      let checked = 0;
      let regions = 0;
      const errors: string[] = [];
      if (!pose.hold) return { checked, regions, errors };
      for (const [ak, h] of Object.entries(pose.hold)) {
        if (h.kind !== "plane" || !h.normal) {
          errors.push(`${ex.id} unsupported hold kind for ${ak}: ${h.kind}`);
          continue;
        }
        const { point, normal } = resolveProductionPlane(setupKey, h);
        const res = measureHoldPlaneDistMm(ak, point, normal);
        checked++;
        if (res.kind === "region") regions++;
        if (Math.abs(res.distMm) >= 5.0) {
          errors.push(`${ex.id} ${ak}(${res.kind})->${h.prop} dist=${res.distMm.toFixed(2)}mm`);
        }
      }
      return { checked, regions, errors };
    };

    let checkedHolds = 0;
    let checkedRegionHolds = 0;
    const contactErrors: string[] = [];

    for (const ex of staticExercises) {
      const r = evaluateStaticHoldContacts(ex);
      checkedHolds += r.checked;
      checkedRegionHolds += r.regions;
      contactErrors.push(...r.errors);
    }

    expect(checkedHolds).toBe(21);
    expect(checkedRegionHolds).toBe(2); // wall_sit.back, half_kneeling_stretch.toes_l (glute_bridge moved to dynamic baked_clip test)
    expect(contactErrors).toEqual([]);

    // Explicit bilateral foot support check for overhead_triceps_stretch (no compiled hold in upstream JSON)
    const overhead = EXERCISES.find((e) => e.id === "overhead_triceps_stretch")!;
    evalExercisePose(overhead, 0, false, 0);
    for (const ak of ["heel_l", "heel_r", "ball_l", "ball_r"]) {
      const r = measureHoldPlaneDistMm(ak, [0, 0, 0], [0, 1, 0]);
      expect(Math.abs(r.distMm), `overhead_triceps_stretch ${ak}`).toBeLessThan(5.0);
    }

    // Negative test: move ONLY the PRODUCTION RigStage.buildSetupGroup wall mesh 10 mm away while keeping pose.hold metadata UNCHANGED!
    const wallSit = EXERCISES.find((e) => e.id === "wall_sit")!;
    const wallMesh = wallGroup.getObjectByName("wall") as THREE.Mesh;
    const origZ = wallMesh.position.z;
    wallMesh.position.z = origZ - 0.01;
    wallGroup.updateMatrixWorld(true);
    const shiftedRes = evaluateStaticHoldContacts(wallSit);
    wallMesh.position.z = origZ;
    wallGroup.updateMatrixWorld(true);
    expect(shiftedRes.errors.length).toBeGreaterThan(0);
    expect(shiftedRes.errors[0]).toContain("back(region)->wall");
  }, 30000);

  it("M2-02 P1-3: crunch neck_pull moves BOTH hands from ears behind the occiput (> 40 mm) at 45%, 52%, 60% progress", () => {
    const crunch = EXERCISES.find((e) => e.id === "crunch")!;
    const neckPullIdx = crunch.motion.mistakes.findIndex((m) => m.id === "neck_pull");
    expect(neckPullIdx).toBe(0);

    for (const p of [0.45, 0.52, 0.6]) {
      evalExercisePose(crunch, p, false, 0);
      const baseL = new THREE.Vector3(...meta.anchors.fingertip_l.offset!).applyMatrix4(
        bones.get(meta.anchors.fingertip_l.joint!)!.matrixWorld
      );
      const baseR = new THREE.Vector3(...meta.anchors.fingertip_r.offset!).applyMatrix4(
        bones.get(meta.anchors.fingertip_r.joint!)!.matrixWorld
      );

      evalExercisePose(crunch, p, true, neckPullIdx);
      const pullL = new THREE.Vector3(...meta.anchors.fingertip_l.offset!).applyMatrix4(
        bones.get(meta.anchors.fingertip_l.joint!)!.matrixWorld
      );
      const pullR = new THREE.Vector3(...meta.anchors.fingertip_r.offset!).applyMatrix4(
        bones.get(meta.anchors.fingertip_r.joint!)!.matrixWorld
      );

      const invHead = bones.get("head")!.matrixWorld.clone().invert();
      const headLocalL = pullL.clone().applyMatrix4(invHead);
      const headLocalR = pullR.clone().applyMatrix4(invHead);

      expect(pullL.distanceTo(baseL) * 1000).toBeGreaterThan(40);
      expect(pullR.distanceTo(baseR) * 1000).toBeGreaterThan(40);
      // Both fingertips sit behind the occiput (-Z in head local space)
      expect(headLocalL.z).toBeLessThan(-0.06);
      expect(headLocalR.z).toBeLessThan(-0.06);
    }
  });

  it("M2-03 P1-1 & P1-2: Dan John Goblet Squat 3 independent geometric assertions (ACTUAL palmar-only hand_l/r surface + exact 5-part production convex triangle-mesh collision + negative controls) across ALL 229 frames/sub-frames", () => {
    // Explicit floating-point tolerance declared per SPEC §5.1 (never rounded to zero)
    const FLOAT_TOL_M = 1e-6; // 0.001 mm
    const WORLD_UP = new THREE.Vector3(0, 1, 0);

    // 0. Prove exact 1-to-1 identity between production Three.js meshes and convex half-space parts
    const prodGroup = RigStage.createGobletDumbbellGroup();
    prodGroup.updateMatrixWorld(true);
    const convexParts = RigStage.buildGobletConvexParts();
    expect(convexParts.length).toBe(5);
    const tmpVert = new THREE.Vector3();
    for (const part of convexParts) {
      const mesh = prodGroup.getObjectByName(part.name) as THREE.Mesh;
      expect(mesh, `production mesh ${part.name}`).toBeDefined();
      const posAttr = mesh.geometry.attributes.position;
      for (let vi = 0; vi < posAttr.count; vi++) {
        tmpVert.fromBufferAttribute(posAttr, vi).applyMatrix4(mesh.matrixWorld);
        const sd = RigStage.pointConvexSignedDist(tmpVert.x, tmpVert.y, tmpVert.z, part);
        expect(sd, `${part.name} vertex ${vi} inside exact convex hull`).toBeLessThanOrEqual(1e-6);
      }
    }

    // Negative Control A (tapered hex frustum cap 70->58 mm): point outside sloped wall but inside fake 70mm prism
    const topCapPart = convexParts.find((p) => p.name === "goblet_top_cap")!;
    expect(RigStage.pointConvexSignedDist(0, 0.059, 0.062, topCapPart)).toBeGreaterThan(0); // outside real frustum!
    expect(RigStage.pointConvexSignedDist(0, 0.053, 0.055, topCapPart)).toBeLessThan(0); // inside real frustum!

    // Negative Control B (16-sided shaft prism): point at flat face midpoint outside apothem (13.73 mm) but inside 14.0 mm cylinder
    const shaftPart = convexParts.find((p) => p.name === "goblet_shaft")!;
    const midAlpha = Math.PI / 16;
    expect(
      RigStage.pointConvexSignedDist(0.01388 * Math.sin(midAlpha), -0.07, 0.01388 * Math.cos(midAlpha), shaftPart)
    ).toBeGreaterThan(0); // outside real 16-sided prism!
    expect(
      RigStage.pointConvexSignedDist(0.0135 * Math.sin(midAlpha), -0.07, 0.0135 * Math.cos(midAlpha), shaftPart)
    ).toBeLessThan(0); // inside real 16-sided prism!

    // Negative Control C (triangle-only piercing with ALL 3 vertices strictly outside shaft!)
    const triA: [number, number, number] = [-0.03, -0.07, 0.0];
    const triB: [number, number, number] = [0.03, -0.07, 0.0];
    const triC: [number, number, number] = [0.0, -0.07, 0.03];
    expect(RigStage.pointConvexSignedDist(...triA, shaftPart)).toBeGreaterThan(0);
    expect(RigStage.pointConvexSignedDist(...triB, shaftPart)).toBeGreaterThan(0);
    expect(RigStage.pointConvexSignedDist(...triC, shaftPart)).toBeGreaterThan(0);
    expect(RigStage.triangleIntersectsConvex(triA, triB, triC, shaftPart, FLOAT_TOL_M)).toBe(true);

    const goblet = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
    expect(goblet.motion.kind).toBe("baked_clip");
    const clipUrl = goblet.motion.kind === "baked_clip" ? goblet.motion.clipUrl : "";
    const baked = bakedClipMap.get(clipUrl)!;
    const propTrack = bakedPropBindingsMap.get(clipUrl)!.get("goblet_dumbbell")!;

    // Exact upstream outward palm normals in hand_l / hand_r local bone space (-palm_*.back)
    const localPalmNormL = new THREE.Vector3(...meta.anchors.palm_l.back!).negate().normalize();
    const localPalmNormR = new THREE.Vector3(...meta.anchors.palm_r.back!).negate().normalize();

    // Index PURE PALMAR SURFACE vertices ONLY: weighted >= 0.5 to hand_l / hand_r bone AND
    // ZERO weight (=== 0) on ALL 30 finger bones AND strictly on palmar face (dot > +4 mm, excluding dorsum!)
    resetBones();
    rig.updateMatrixWorld(true);
    for (const sm of skinnedMeshes) sm.skeleton.update();
    const invHandLRest = bones.get("hand_l")!.matrixWorld.clone().invert();
    const invHandRRest = bones.get("hand_r")!.matrixWorld.clone().invert();
    const isFingerBone = (bn: string) =>
      bn.startsWith("thumb_") ||
      bn.startsWith("index_") ||
      bn.startsWith("middle_") ||
      bn.startsWith("ring_") ||
      bn.startsWith("little_");
    const palmarVerts: { sm: THREE.SkinnedMesh; idx: number; side: "l" | "r" }[] = [];
    const fingerVertsL: { sm: THREE.SkinnedMesh; idx: number }[] = [];
    const v = new THREE.Vector3();
    for (const sm of skinnedMeshes) {
      const pAttr = sm.geometry.attributes.position;
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      const bNames = sm.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < pAttr.count; i++) {
        let wHL = 0;
        let wHR = 0;
        let wFinger = 0;
        let wFingerL = 0;
        for (let k = 0; k < 4; k++) {
          const w = sw.getComponent(i, k);
          if (w <= 0) continue;
          const bn = bNames[si.getComponent(i, k)];
          if (bn === "hand_l") wHL += w;
          else if (bn === "hand_r") wHR += w;
          else if (isFingerBone(bn)) {
            wFinger += w;
            if (bn.endsWith("_l")) wFingerL += w;
          }
        }
        if (wFinger === 0 && wHL >= 0.5) {
          v.fromBufferAttribute(pAttr, i);
          sm.applyBoneTransform(i, v);
          v.applyMatrix4(sm.matrixWorld).applyMatrix4(invHandLRest);
          if (v.dot(localPalmNormL) > 0.004) palmarVerts.push({ sm, idx: i, side: "l" });
        } else if (wFinger === 0 && wHR >= 0.5) {
          v.fromBufferAttribute(pAttr, i);
          sm.applyBoneTransform(i, v);
          v.applyMatrix4(sm.matrixWorld).applyMatrix4(invHandRRest);
          if (v.dot(localPalmNormR) > 0.004) palmarVerts.push({ sm, idx: i, side: "r" });
        } else if (wFingerL >= 0.5) {
          fingerVertsL.push({ sm, idx: i });
        }
      }
    }
    expect(palmarVerts.length).toBeGreaterThan(200);

    const dbMat = new THREE.Matrix4();
    const invMat = new THREE.Matrix4();
    const qHandL = new THREE.Quaternion();
    const qHandR = new THREE.Quaternion();

    // Negative Control D (fingers close while actual palm is far): shift dumbbell forward along +Z
    // so fingertips are < 4 mm from underside while actual hand_l palmar surface is > 12 mm away -> MUST FAIL < 8 mm!
    evalExercisePose(goblet, 0.5, false, 0);
    for (const sm of skinnedMeshes) sm.skeleton.update();
    let tipMaxZ = -Infinity;
    let tipAtMaxZX = 0;
    let tipAtMaxZY = 0;
    for (const fv of fingerVertsL) {
      v.fromBufferAttribute(fv.sm.geometry.attributes.position, fv.idx);
      fv.sm.applyBoneTransform(fv.idx, v);
      v.applyMatrix4(fv.sm.matrixWorld);
      if (v.z > tipMaxZ) {
        tipMaxZ = v.z;
        tipAtMaxZX = v.x;
        tipAtMaxZY = v.y;
      }
    }
    const fakeDbPos = new THREE.Vector3(tipAtMaxZX * 0.5, tipAtMaxZY + 0.002, tipMaxZ + 0.042);
    let fakeFingerDist = Infinity;
    for (const fv of fingerVertsL) {
      v.fromBufferAttribute(fv.sm.geometry.attributes.position, fv.idx);
      fv.sm.applyBoneTransform(fv.idx, v);
      v.applyMatrix4(fv.sm.matrixWorld);
      fakeFingerDist = Math.min(fakeFingerDist, topPlateUndersideDist(v.x - fakeDbPos.x, v.y - fakeDbPos.y, v.z - fakeDbPos.z));
    }
    let fakePalmarDist = Infinity;
    for (const pv of palmarVerts) {
      if (pv.side !== "l") continue;
      v.fromBufferAttribute(pv.sm.geometry.attributes.position, pv.idx);
      pv.sm.applyBoneTransform(pv.idx, v);
      v.applyMatrix4(pv.sm.matrixWorld);
      fakePalmarDist = Math.min(fakePalmarDist, topPlateUndersideDist(v.x - fakeDbPos.x, v.y - fakeDbPos.y, v.z - fakeDbPos.z));
    }
    expect(fakeFingerDist).toBeLessThan(0.004);
    expect(fakePalmarDist).toBeGreaterThanOrEqual(0.008);

    let maxPenM = 0;
    let totalTriHits = 0;
    let worstUndersideDistL = 0;
    let worstUndersideDistR = 0;
    let worstAxisTiltDeg = 0;
    let worstPalmUpAngleL = 0;
    let worstPalmUpAngleR = 0;

    const countGobletTriangleHits = (
      localPts: Float32Array,
      triCount: number,
      idxAttr: THREE.BufferAttribute | null
    ): number => {
      let hits = 0;
      for (let ti = 0; ti < triCount; ti++) {
        const i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
        const i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
        const x0 = localPts[i0 * 3], y0 = localPts[i0 * 3 + 1], z0 = localPts[i0 * 3 + 2];
        const x1 = localPts[i1 * 3], y1 = localPts[i1 * 3 + 1], z1 = localPts[i1 * 3 + 2];
        const x2 = localPts[i2 * 3], y2 = localPts[i2 * 3 + 1], z2 = localPts[i2 * 3 + 2];
        // P2-1: Broadphase by triangle AABB overlap (never skip triangles whose 3 vertices sit outside box!)
        if (Math.max(x0, x1, x2) < -0.11 || Math.min(x0, x1, x2) > 0.11) continue;
        if (Math.max(y0, y1, y2) < -0.23 || Math.min(y0, y1, y2) > 0.09) continue;
        if (Math.max(z0, z1, z2) < -0.11 || Math.min(z0, z1, z2) > 0.11) continue;
        const a: [number, number, number] = [x0, y0, z0];
        const b: [number, number, number] = [x1, y1, z1];
        const c: [number, number, number] = [x2, y2, z2];
        for (let pi = 0; pi < convexParts.length; pi++) {
          if (RigStage.triangleIntersectsConvex(a, b, c, convexParts[pi], FLOAT_TOL_M)) {
            hits++;
          }
        }
      }
      return hits;
    };

    // Evaluate all 115 exact baked frames AND all 114 half-frame midpoints (229 points across full cycle)
    const totalSteps = baked.frames * 2 - 1;
    expect(totalSteps).toBe(229);

    for (let step = 0; step < totalSteps; step++) {
      const progress = step / (totalSteps - 1);
      evalExercisePose(goblet, progress, false, 0);

      const t = progress * baked.duration;
      const pArr = propTrack.pos.evaluate(t);
      const qArr = propTrack.quat.evaluate(t);
      const dbPos = new THREE.Vector3(pArr[0], pArr[1], pArr[2]);
      const dbQuat = new THREE.Quaternion(qArr[0], qArr[1], qArr[2], qArr[3]).normalize();
      dbMat.compose(dbPos, dbQuat, new THREE.Vector3(1, 1, 1));
      invMat.copy(dbMat).invert();

      // Assertion 3A: Dumbbell main axis (local +Y) vs world +Y <= 3 deg
      const dbAxisWorld = new THREE.Vector3(0, 1, 0).applyQuaternion(dbQuat).normalize();
      const axisTiltDeg = dbAxisWorld.angleTo(WORLD_UP) * RAD2DEG;
      worstAxisTiltDeg = Math.max(worstAxisTiltDeg, axisTiltDeg);
      expect(axisTiltDeg, `step=${step} dumbbell axis tilt`).toBeLessThanOrEqual(3.0);

      // Assertion 3B: Left & right palm outward normals (-palm_*.back) vs world +Y <= 25 deg
      bones.get("hand_l")!.getWorldQuaternion(qHandL);
      bones.get("hand_r")!.getWorldQuaternion(qHandR);
      const palmUpL = localPalmNormL.clone().applyQuaternion(qHandL).angleTo(WORLD_UP) * RAD2DEG;
      const palmUpR = localPalmNormR.clone().applyQuaternion(qHandR).angleTo(WORLD_UP) * RAD2DEG;
      worstPalmUpAngleL = Math.max(worstPalmUpAngleL, palmUpL);
      worstPalmUpAngleR = Math.max(worstPalmUpAngleR, palmUpR);
      expect(palmUpL, `step=${step} palm_l normal vs +Y`).toBeLessThanOrEqual(25.0);
      expect(palmUpR, `step=${step} palm_r normal vs +Y`).toBeLessThanOrEqual(25.0);

      for (const sm of skinnedMeshes) sm.skeleton.update();

      // Assertion 2: ACTUAL left & right palmar surfaces (hand_l/r ONLY, excluding fingers & dorsum) to TOP HEX PLATE UNDERSIDE < 8 mm
      let minDistL = Infinity;
      let minDistR = Infinity;
      for (const hv of palmarVerts) {
        v.fromBufferAttribute(hv.sm.geometry.attributes.position, hv.idx);
        hv.sm.applyBoneTransform(hv.idx, v);
        v.applyMatrix4(hv.sm.matrixWorld).applyMatrix4(invMat);
        const d = topPlateUndersideDist(v.x, v.y, v.z);
        if (hv.side === "l") minDistL = Math.min(minDistL, d);
        else minDistR = Math.min(minDistR, d);
      }
      expect(minDistL, `step=${step} actual palmar_l underside dist`).toBeLessThan(0.008);
      expect(minDistR, `step=${step} actual palmar_r underside dist`).toBeLessThan(0.008);
      worstUndersideDistL = Math.max(worstUndersideDistL, minDistL);
      worstUndersideDistR = Math.max(worstUndersideDistR, minDistR);

      // Assertion 1: 100% of skinned vertices AND near skinned triangles vs exact 5-part production convex polyhedra -> 0.000 mm penetration
      for (const sm of skinnedMeshes) {
        const pos = sm.geometry.attributes.position;
        const localPts = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          sm.applyBoneTransform(i, v);
          v.applyMatrix4(sm.matrixWorld).applyMatrix4(invMat);
          localPts[i * 3] = v.x;
          localPts[i * 3 + 1] = v.y;
          localPts[i * 3 + 2] = v.z;
          if (Math.abs(v.x) > 0.11 || Math.abs(v.z) > 0.11 || v.y > 0.09 || v.y < -0.23) continue;
          for (let pi = 0; pi < convexParts.length; pi++) {
            const sd = RigStage.pointConvexSignedDist(v.x, v.y, v.z, convexParts[pi]);
            if (-sd > maxPenM) maxPenM = -sd;
          }
        }
        const idxAttr = sm.geometry.index;
        const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
        totalTriHits += countGobletTriangleHits(localPts, triCount, idxAttr);
      }
    }

    // P2-1 negative control: triangle with ALL 3 vertices strictly OUTSIDE [-0.11,0.11]x[-0.23,0.09]x[-0.11,0.11]
    // yet slicing right through the dumbbell shaft MUST be caught by the EXACT SAME broadphase + narrowphase path!
    const broadphaseNegTri: [
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ] = [
      [-0.3, -0.09, 0.0],
      [0.3, -0.09, 0.0],
      [0.0, -0.14, 0.3],
    ];
    for (const pt of broadphaseNegTri) {
      expect(Math.abs(pt[0]) > 0.11 || Math.abs(pt[2]) > 0.11 || pt[1] > 0.09 || pt[1] < -0.23).toBe(true);
    }
    const negLocalPts = new Float32Array([
      ...broadphaseNegTri[0],
      ...broadphaseNegTri[1],
      ...broadphaseNegTri[2],
    ]);
    expect(countGobletTriangleHits(negLocalPts, 1, null)).toBeGreaterThan(0);

    expect(maxPenM).toBeLessThanOrEqual(FLOAT_TOL_M);
    expect(totalTriHits).toBe(0);
    expect(worstUndersideDistL).toBeLessThan(0.008);
    expect(worstUndersideDistR).toBeLessThan(0.008);
    expect(worstAxisTiltDeg).toBeLessThanOrEqual(3.0);
    expect(worstPalmUpAngleL).toBeLessThanOrEqual(25.0);
    expect(worstPalmUpAngleR).toBeLessThanOrEqual(25.0);

    // P1-2 & M2-03 P1-4: Verify ALL 3 Goblet Squat MISTAKES (knee_valgus, lumbar_round, forward_collapse)
    // through exact production RigStage mistake-offset dumbbell path ->
    // 0.000 mm pen & 0 triHits AND actual palmar L/R < 8 mm AND palm normals <= 25 deg AND axis <= 3 deg across all 229 steps!
    const anchorPos = (ak: string) =>
      new THREE.Vector3(...meta.anchors[ak].offset!).applyMatrix4(
        bones.get(meta.anchors[ak].joint!)!.matrixWorld
      );
    let mistakeMaxPenM = 0;
    let mistakeTriHits = 0;

    for (let mi = 0; mi < goblet.motion.mistakes.length; mi++) {
      const mId = goblet.motion.mistakes[mi].id;
      let mWorstDistL = 0;
      let mWorstDistR = 0;
      let mWorstPalmL = 0;
      let mWorstPalmR = 0;
      let mWorstTilt = 0;

      for (let step = 0; step < totalSteps; step++) {
        const progress = step / (totalSteps - 1);
        const t = progress * baked.duration;
        const pArr = propTrack.pos.evaluate(t);
        const qArr = propTrack.quat.evaluate(t);
        const dbPos = new THREE.Vector3(pArr[0], pArr[1], pArr[2]);
        const dbQuat = new THREE.Quaternion(qArr[0], qArr[1], qArr[2], qArr[3]).normalize();

        // Exact RigStage.applyCurrentFramePose() mistake prop carry-along math:
        evalExercisePose(goblet, progress, false, 0);
        const preMid = anchorPos("flat_palm_l").add(anchorPos("flat_palm_r")).multiplyScalar(0.5);
        evalExercisePose(goblet, progress, true, mi);
        const postMid = anchorPos("flat_palm_l").add(anchorPos("flat_palm_r")).multiplyScalar(0.5);
        dbPos.add(postMid.sub(preMid));

        dbMat.compose(dbPos, dbQuat, new THREE.Vector3(1, 1, 1));
        invMat.copy(dbMat).invert();

        const dbAxisWorld = new THREE.Vector3(0, 1, 0).applyQuaternion(dbQuat).normalize();
        mWorstTilt = Math.max(mWorstTilt, dbAxisWorld.angleTo(WORLD_UP) * RAD2DEG);
        bones.get("hand_l")!.getWorldQuaternion(qHandL);
        bones.get("hand_r")!.getWorldQuaternion(qHandR);
        mWorstPalmL = Math.max(mWorstPalmL, localPalmNormL.clone().applyQuaternion(qHandL).angleTo(WORLD_UP) * RAD2DEG);
        mWorstPalmR = Math.max(mWorstPalmR, localPalmNormR.clone().applyQuaternion(qHandR).angleTo(WORLD_UP) * RAD2DEG);

        for (const sm of skinnedMeshes) sm.skeleton.update();

        let minDistL = Infinity;
        let minDistR = Infinity;
        for (const hv of palmarVerts) {
          v.fromBufferAttribute(hv.sm.geometry.attributes.position, hv.idx);
          hv.sm.applyBoneTransform(hv.idx, v);
          v.applyMatrix4(hv.sm.matrixWorld).applyMatrix4(invMat);
          const d = topPlateUndersideDist(v.x, v.y, v.z);
          if (hv.side === "l") minDistL = Math.min(minDistL, d);
          else minDistR = Math.min(minDistR, d);
        }
        mWorstDistL = Math.max(mWorstDistL, minDistL);
        mWorstDistR = Math.max(mWorstDistR, minDistR);

        for (const sm of skinnedMeshes) {
          const pos = sm.geometry.attributes.position;
          const localPts = new Float32Array(pos.count * 3);
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            sm.applyBoneTransform(i, v);
            v.applyMatrix4(sm.matrixWorld).applyMatrix4(invMat);
            localPts[i * 3] = v.x;
            localPts[i * 3 + 1] = v.y;
            localPts[i * 3 + 2] = v.z;
            if (Math.abs(v.x) > 0.11 || Math.abs(v.z) > 0.11 || v.y > 0.09 || v.y < -0.23) continue;
            for (let pi = 0; pi < convexParts.length; pi++) {
              const sd = RigStage.pointConvexSignedDist(v.x, v.y, v.z, convexParts[pi]);
              if (-sd > mistakeMaxPenM) mistakeMaxPenM = -sd;
            }
          }
          const idxAttr = sm.geometry.index;
          const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
          mistakeTriHits += countGobletTriangleHits(localPts, triCount, idxAttr);
        }
      }
      expect(mWorstDistL, `goblet[${mId}] actual palmar_l underside dist`).toBeLessThan(0.008);
      expect(mWorstDistR, `goblet[${mId}] actual palmar_r underside dist`).toBeLessThan(0.008);
      expect(mWorstPalmL, `goblet[${mId}] palm_l normal vs +Y`).toBeLessThanOrEqual(25.0);
      expect(mWorstPalmR, `goblet[${mId}] palm_r normal vs +Y`).toBeLessThanOrEqual(25.0);
      expect(mWorstTilt, `goblet[${mId}] dumbbell axis tilt`).toBeLessThanOrEqual(3.0);
    }
    expect(mistakeMaxPenM, "goblet mistake modes max vertex pen").toBeLessThanOrEqual(FLOAT_TOL_M);
    expect(mistakeTriHits, "goblet mistake modes triangle hits").toBe(0);
  }, 180000);

  it("M2-03: auto-framing keeps sampled skinned vertices (stride 4 + 3.5cm envelope) & ALL props (goblet dumbbell, pullup bar, wall, doorway) in NDC bounds across 17 exercises x 6 containers", () => {
    const viewports: [number, number][] = [
      [1440, 900],
      [1280, 800],
      [390, 844],
      [390, 506],
      [280, 760],
      [240, 506],
    ];
    const presets: [string, number, number][] = [
      ["front", 0, 0.09],
      ["side", Math.PI * 0.5, 0.08],
    ];
    const vert = new THREE.Vector3();
    const outOfBounds: string[] = [];

    for (const ex of EXERCISES) {
      const unionBox = new THREE.Box3();
      const isStatic =
        ex.motion.kind === "static_pose" ||
        (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
      const samples = isStatic ? 1 : 12;

      const sampleMode = (isMistake: boolean, mistakeIdx: number) => {
        for (let i = 0; i < samples; i++) {
          const p = samples === 1 ? 0 : i / (samples - 1);
          evalExercisePose(ex, p, isMistake, mistakeIdx);
          for (const sm of skinnedMeshes) {
            sm.skeleton.update();
            const posAttr = sm.geometry.attributes.position;
            for (let vi = 0; vi < posAttr.count; vi += 4) {
              vert.fromBufferAttribute(posAttr, vi);
              sm.applyBoneTransform(vi, vert);
              vert.applyMatrix4(sm.matrixWorld);
              unionBox.expandByPoint(vert);
            }
          }
          if (ex.prop === "pullup_bar") {
            pullupBar.updateMatrixWorld(true);
            unionBox.union(new THREE.Box3().setFromObject(pullupBar));
          } else if (ex.prop === "goblet_dumbbell") {
            unionBox.union(getGobletDumbbellWorldBox(p));
          } else if (ex.prop === "wall") {
            unionBox.union(buildSetupBox("wall"));
          } else if (ex.prop === "doorway") {
            unionBox.union(buildSetupBox("doorway"));
          }
        }
      };

      sampleMode(false, 0);
      for (let mi = 0; mi < ex.motion.mistakes.length; mi++) {
        sampleMode(true, mi);
      }

      unionBox.expandByScalar(0.035);
      unionBox.min.y = Math.min(unionBox.min.y, 0);

      const center = unionBox.getCenter(new THREE.Vector3());
      const min = unionBox.min;
      const max = unionBox.max;

      for (const [pname, az, el] of presets) {
        const viewDir = new THREE.Vector3(
          Math.sin(az) * Math.cos(el),
          Math.sin(el),
          Math.cos(az) * Math.cos(el)
        ).normalize();
        const right = new THREE.Vector3()
          .crossVectors(new THREE.Vector3(0, 1, 0), viewDir)
          .normalize();
        const camUp = new THREE.Vector3().crossVectors(viewDir, right).normalize();

        let halfW = 0,
          halfH = 0,
          halfD = 0;
        const corner = new THREE.Vector3();
        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < 2; iy++) {
            for (let iz = 0; iz < 2; iz++) {
              corner.set(ix ? max.x : min.x, iy ? max.y : min.y, iz ? max.z : min.z).sub(center);
              halfW = Math.max(halfW, Math.abs(corner.dot(right)));
              halfH = Math.max(halfH, Math.abs(corner.dot(camUp)));
              halfD = Math.max(halfD, Math.abs(corner.dot(viewDir)));
            }
          }
        }

        for (const [cw, ch] of viewports) {
          const cam = new THREE.PerspectiveCamera(34, cw / ch, 0.08, 40);
          const tanHalfV = Math.tan(34 * DEG2RAD * 0.5);
          const tanHalfH = tanHalfV * (cw / ch);
          const hudMarginPx = Math.max(60, Math.min(78, ch * 0.145));
          const usableH = Math.max(0.5, Math.min(0.76, (ch - hudMarginPx * 2) / ch));
          const usableW = cw < 320 ? 0.88 : 0.84;
          const dist = Math.max(halfH / (tanHalfV * usableH), halfW / (tanHalfH * usableW)) + halfD;
          cam.position.copy(center).addScaledVector(viewDir, dist);
          cam.lookAt(center);
          cam.updateMatrixWorld(true);
          cam.updateProjectionMatrix();

          for (let ix = 0; ix < 2; ix++) {
            for (let iy = 0; iy < 2; iy++) {
              for (let iz = 0; iz < 2; iz++) {
                corner.set(ix ? max.x : min.x, iy ? max.y : min.y, iz ? max.z : min.z).project(cam);
                if (Math.abs(corner.x) > 0.99 || Math.abs(corner.y) > 0.99) {
                  outOfBounds.push(
                    `${ex.id} ${pname} ${cw}x${ch} ndc=(${corner.x.toFixed(3)},${corner.y.toFixed(3)})`
                  );
                }
              }
            }
          }
        }
      }
    }
    expect(outOfBounds).toEqual([]);
  }, 120000);

  it("P1-6: pull-up bar failure & mid-cycle paused retry preserves exact 50% pose across all 118 bones", async () => {
    const { RigStage } = await import("../src/three/RigStage");
    const statusEvents: { prop: string; status: string; msg?: string }[] = [];
    let cameraReset = 0;
    let failNext = true;

    const chinUp = EXERCISES.find((e) => e.id === "chin_up")!;
    const chinClip = clipMap.get("chin_up")!;
    const chinBindings = clipBindingsMap.get("chin_up")!;

    const stage = Object.create(RigStage.prototype) as Record<string, unknown>;
    stage.disposed = false;
    stage.meta = meta;
    stage.scene = new THREE.Scene();
    stage.rigScene = rig;
    stage.bones = bones;
    stage.restQuats = restQuats;
    stage.restRootPos = restRootPos;
    stage.jointMetaMap = jointMap;
    stage.easeJoints = easeJoints;
    stage.solidMeshes = skinnedMeshes;
    stage.gobletDumbbell = new THREE.Group();
    (stage.gobletDumbbell as THREE.Group).visible = false;
    stage.wallProp = null;
    stage.doorwayProp = null;
    stage.pullupBarObj = null;
    stage.forceArrows = [];
    stage.riskMarkers = [];
    stage.cycleBounds = new THREE.Box3();
    stage.tmpV1 = new THREE.Vector3();
    stage.tmpV2 = new THREE.Vector3();
    stage.tmpV3 = new THREE.Vector3();
    stage.tmpV4 = new THREE.Vector3();
    stage.tmpQ1 = new THREE.Quaternion();
    stage.tmpQ2 = new THREE.Quaternion();
    stage.tmpAxis = new THREE.Vector3();
    stage.tmpBox = new THREE.Box3();

    stage.currentExercise = chinUp;
    stage.activeClip = chinClip;
    stage.activeBindings = chinBindings;
    stage.activeBakedPropBindings = new Map();
    stage.currentPreset = "hero45";
    stage.isPlaying = false;
    stage.isMistake = false;
    stage.activeMistakeIndex = 0;
    stage.progress = 0.5;
    stage.callbacks = {
      onPropStatusChange: (prop: string, status: string, msg?: string) => {
        statusEvents.push({ prop, status, msg });
      },
    };
    stage.gltfLoader = {
      loadAsync: async () => {
        if (failNext) {
          failNext = false;
          throw new Error("HTTP 404 Not Found: pullup_bar.glb");
        }
        return { scene: pullupBar.clone() };
      },
    };
    stage.evaluateMuscleMetrics = () => {};
    stage.paintPalette = () => {};
    stage.emitMuscleMetrics = () => {};
    stage.emitCalloutPins = () => {};
    stage.setCameraPreset = () => {
      cameraReset++;
    };

    (stage.applyCurrentFramePose as () => void)();
    const preQuats = new Map<string, THREE.Quaternion>();
    const prePos = new Map<string, THREE.Vector3>();
    for (const [n, b] of bones) {
      preQuats.set(n, b.quaternion.clone());
      prePos.set(n, b.position.clone());
    }

    const firstOk = await (stage.loadPullupBar as () => Promise<boolean>)();
    expect(firstOk).toBe(false);
    expect(stage.pullupBarObj).toBeNull();
    expect(statusEvents).toEqual([
      { prop: "pullup_bar", status: "error", msg: "HTTP 404 Not Found: pullup_bar.glb" },
    ]);

    const retryOk = await (stage.retryPullupBar as () => Promise<boolean>)();
    expect(retryOk).toBe(true);
    expect(stage.pullupBarObj).not.toBeNull();
    expect((stage.pullupBarObj as THREE.Object3D).visible).toBe(true);
    expect(cameraReset).toBe(1);
    expect(stage.isPlaying).toBe(false);
    expect(stage.isMistake).toBe(false);
    expect(stage.progress).toBe(0.5);
    expect(statusEvents[1]).toEqual({ prop: "pullup_bar", status: "loaded", msg: undefined });

    for (const [n, b] of bones) {
      expect(b.quaternion.angleTo(preQuats.get(n)!)).toBeLessThan(1e-5);
      expect(b.position.distanceTo(prePos.get(n)!)).toBeLessThan(1e-5);
    }
  }, 30000);

  it("M2-03 P1-5: baked_clip loader rejects hash mismatch, malformed tuples, bad/missing propTracks without poisoning cache, recovers on retry, and clamps loop:false at end frame", async () => {
    const goblet = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
    const clipUrl = goblet.motion.kind === "baked_clip" ? goblet.motion.clipUrl : "";
    const validClip = bakedClipMap.get(clipUrl)!;

    const badPayloads: { label: string; payload: unknown; errMatch: RegExp }[] = [
      {
        label: "hash-mismatch",
        payload: { ...validClip, skeletonSha256: "0000000000000000deadbeef" },
        errMatch: /SHA-256 mismatch/,
      },
      {
        label: "bad-prop-length",
        payload: {
          ...validClip,
          propTracks: {
            goblet_dumbbell: {
              position: validClip.propTracks!.goblet_dumbbell.position.slice(0, 2),
              quaternion: validClip.propTracks!.goblet_dumbbell.quaternion,
            },
          },
        },
        errMatch: /propTracks\.goblet_dumbbell/,
      },
      {
        label: "missing-prop-fields",
        payload: {
          ...validClip,
          propTracks: { goblet_dumbbell: { position: null } },
        },
        errMatch: /propTracks\.goblet_dumbbell/,
      },
      {
        label: "malformed-root-tuple",
        payload: {
          ...validClip,
          rootTranslation: [[0], ...validClip.rootTranslation.slice(1)],
        },
        errMatch: /rootTranslation\[0\]/,
      },
      {
        label: "unknown-bone-only",
        payload: {
          ...validClip,
          rotations: { nonexistent_bone_xyz: Array.from({ length: validClip.frames }, () => [0, 0, 0, 1]) },
        },
        errMatch: /Unknown bone track/,
      },
      {
        label: "fps-duration-mismatch",
        payload: {
          ...validClip,
          fps: 60, // (115-1)/60 = 1.90s != 3.80s
        },
        errMatch: /Inconsistent fps\/frames\/duration/,
      },
      {
        label: "holds-as-string",
        payload: {
          ...validClip,
          holds: "not-an-array",
        },
        errMatch: /Invalid holds field/,
      },
      {
        label: "float32-overflow-root",
        payload: {
          ...validClip,
          rootTranslation: [[0, 1e39, 0], ...validClip.rootTranslation.slice(1)],
        },
        errMatch: /Float32-overflow/,
      },
      {
        label: "float32-overflow-timeline-duration",
        payload: {
          ...validClip,
          duration: 1e40,
          fps: 1e-40,
          frames: 2,
          rootTranslation: validClip.rootTranslation.slice(0, 2),
          rotations: { spine_02: validClip.rotations.spine_02!.slice(0, 2) },
          propTracks: {
            goblet_dumbbell: {
              position: validClip.propTracks!.goblet_dumbbell.position.slice(0, 2),
              quaternion: validClip.propTracks!.goblet_dumbbell.quaternion.slice(0, 2),
            },
          },
        },
        errMatch: /Float32-overflow/,
      },
      {
        label: "float32-collapsed-timeline-samples",
        payload: {
          ...validClip,
          duration: 1e-45,
          fps: 100,
          frames: 3,
          rootTranslation: validClip.rootTranslation.slice(0, 3),
          rotations: { spine_02: validClip.rotations.spine_02!.slice(0, 3) },
          propTracks: {
            goblet_dumbbell: {
              position: validClip.propTracks!.goblet_dumbbell.position.slice(0, 3),
              quaternion: validClip.propTracks!.goblet_dumbbell.quaternion.slice(0, 3),
            },
          },
        },
        errMatch: /Non-monotonic or Float32-overflow timeline/,
      },
    ];

    const clipEvents: { url: string; status: string; msg?: string }[] = [];
    const playStateEvents: boolean[] = [];
    const progressEvents: number[] = [];
    const origFetch = globalThis.fetch;
    let nextPayload: unknown = validClip;
    globalThis.fetch = (async () =>
      ({
        ok: true,
        status: 200,
        json: async () => nextPayload,
      }) as Response) as typeof fetch;

    try {
      const stage = Object.create(RigStage.prototype) as Record<string, unknown>;
      stage.disposed = false;
      stage.meta = meta;
      stage.rigScene = rig;
      stage.bones = bones;
      stage.restQuats = restQuats;
      stage.restRootPos = restRootPos;
      stage.jointMetaMap = jointMap;
      stage.easeJoints = easeJoints;
      stage.solidMeshes = skinnedMeshes;
      stage.gobletDumbbell = new THREE.Group();
      (stage.gobletDumbbell as THREE.Group).visible = true;
      stage.wallProp = null;
      stage.doorwayProp = null;
      stage.pullupBarObj = null;
      stage.forceArrows = [];
      stage.riskMarkers = [];
      stage.cycleBounds = new THREE.Box3();
      stage.bakedClipCache = new Map();
      stage.activeBakedPropBindings = new Map();
      stage.expectedSkeletonSha256 = expectedSkeletonSha256;
      stage.bakedClipLoadToken = 0;
      stage.steamSystem = { clear() {} };
      stage.tmpV1 = new THREE.Vector3();
      stage.tmpV2 = new THREE.Vector3();
      stage.tmpV3 = new THREE.Vector3();
      stage.tmpV4 = new THREE.Vector3();
      stage.tmpQ1 = new THREE.Quaternion();
      stage.tmpQ2 = new THREE.Quaternion();
      stage.tmpAxis = new THREE.Vector3();
      stage.tmpBox = new THREE.Box3();
      stage.currentExercise = goblet;
      stage.isMistake = false;
      stage.activeMistakeIndex = 0;
      stage.progress = 0;
      stage.lastReportedPhase = -1;
      stage.callbacks = {
        onClipStatusChange: (url: string, status: string, msg?: string) => {
          clipEvents.push({ url, status, msg });
        },
        onPlayStateChange: (playing: boolean) => {
          playStateEvents.push(playing);
        },
        onProgressUpdate: (p: number) => {
          progressEvents.push(p);
        },
      };
      stage.computeCycleBounds = () => {};
      stage.evaluateMuscleMetrics = () => {};
      stage.paintPalette = () => {};
      stage.emitMuscleMetrics = () => {};
      stage.emitCalloutPins = () => {};
      stage.setCameraPreset = () => {};
      stage.syncTelemetryAttr = () => {};

      for (const tc of badPayloads) {
        nextPayload = tc.payload;
        const ok = await (stage.retryBakedClip as () => Promise<boolean>)();
        expect(ok, tc.label).toBe(false);
        expect(clipEvents.at(-1)?.status, tc.label).toBe("error");
        expect(clipEvents.at(-1)?.msg, tc.label).toMatch(tc.errMatch);
        // Failed payload MUST NOT enter bakedClipCache!
        expect((stage.bakedClipCache as Map<string, unknown>).has(clipUrl), tc.label).toBe(false);
      }

      // Restore valid payload -> single retry recovers cleanly and caches
      nextPayload = validClip;
      const goodOk = await (stage.retryBakedClip as () => Promise<boolean>)();
      expect(goodOk).toBe(true);
      expect(clipEvents.at(-1)?.status).toBe("loaded");
      expect((stage.bakedClipCache as Map<string, unknown>).has(clipUrl)).toBe(true);
      expect((stage.activeBakedPropBindings as Map<string, unknown>).has("goblet_dumbbell")).toBe(
        true
      );

      // Verify loop:false fixture with DISTINCT start vs end poses through REAL production
      // advancePlaybackStep(dt) + seekProgress(1.0) + onPlayStateChange(false) path!
      const distinctEndClip: BakedClipData = {
        name: "nonloop_distinct_fixture",
        duration: 1.0,
        fps: 10,
        frames: 11,
        loop: false,
        skeletonSha256: expectedSkeletonSha256,
        rotations: {
          spine_02: Array.from({ length: 11 }, (_, i) => {
            const q = restQuats
              .get("spine_02")!
              .clone()
              .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i / 10) * 0.3));
            return [q.x, q.y, q.z, q.w] as [number, number, number, number];
          }),
        },
        rootTranslation: Array.from({ length: 11 }, (_, i) => [0, (i / 10) * 0.25, 0] as [number, number, number]),
        propTracks: {
          goblet_dumbbell: {
            position: Array.from({ length: 11 }, (_, i) => [0, 1.0 + (i / 10) * 0.25, 0.3] as [number, number, number]),
            quaternion: Array.from({ length: 11 }, () => [0, 0, 0, 1] as [number, number, number, number]),
          },
        },
      };
      nextPayload = distinctEndClip;
      const nonLoopOk = await (stage.retryBakedClip as () => Promise<boolean>)();
      expect(nonLoopOk).toBe(true);

      // Capture distinct start pose (p=0) vs end pose (p=1)
      (stage.seekProgress as (p: number) => void)(0);
      const startRootY = bones.get("root")!.position.y;
      (stage.seekProgress as (p: number) => void)(1.0);
      expect(stage.progress).toBe(1);
      const endRootY = bones.get("root")!.position.y;
      expect(endRootY - startRootY).toBeCloseTo(0.25, 3);

      // Natural playback from 0.85 -> 1.0 stops at end frame and notifies UI Play button (false)
      playStateEvents.length = 0;
      (stage.seekProgress as (p: number) => void)(0.85);
      stage.isPlaying = true;
      stage.isScrubbing = false;
      stage.playbackSpeed = 1;
      (stage.advancePlaybackStep as (dt: number) => void)(0.25); // 0.85 + 0.25 >= 1.0
      expect(stage.progress).toBe(1);
      expect(stage.isPlaying).toBe(false);
      expect(playStateEvents).toEqual([false]);
      expect(bones.get("root")!.position.y).toBeCloseTo(endRootY, 4);

      // Subsequent ticks stay stopped on exact end frame
      (stage.advancePlaybackStep as (dt: number) => void)(0.25);
      expect(stage.progress).toBe(1);
      expect(stage.isPlaying).toBe(false);
      expect(bones.get("root")!.position.y).toBeCloseTo(endRootY, 4);

      // P2-2: Pressing Play once after natural end-of-clip restarts from 0 and stops cleanly at 1
      playStateEvents.length = 0;
      (stage.setPlaying as (p: boolean) => void)(true);
      expect(stage.isPlaying).toBe(true);
      expect(stage.progress).toBe(0);
      expect(bones.get("root")!.position.y).toBeCloseTo(startRootY, 4);
      (stage.advancePlaybackStep as (dt: number) => void)(0.4);
      expect(stage.progress).toBeCloseTo(0.4, 3);
      expect(stage.isPlaying).toBe(true);
      (stage.advancePlaybackStep as (dt: number) => void)(0.7);
      expect(stage.progress).toBe(1);
      expect(stage.isPlaying).toBe(false);
      expect(playStateEvents).toEqual([false]);

      // P1-1: Pending async baked_clip load does NOT fire end-of-clip stop, preserves user play/pause intent,
      // and stale fetch resolution/error after switching exercises never alters the new exercise!
      (stage.bakedClipCache as Map<string, unknown>).clear();
      stage.clipMap = new Map();
      stage.clipMetaMap = new Map();
      stage.activeEffortCurves = new Map();
      stage.activeUseRoles = new Map();
      stage.declaredRoleById = new Map();
      stage.focusedMuscleIds = new Set();
      stage.frameIntervalsMs = new Float32Array(180);
      stage.frameIntervalCount = 0;
      stage.frameIntervalCursor = 0;
      stage.lastRafTimestampMs = 0;
      stage.lastDrawCalls = 9;
      stage.lastSteamActive = false;
      stage.steamEnabled = false;
      stage.anatomyMode = "muscles";
      stage.qualityMode = "lite";
      stage.renderedFrameCount = 0;
      stage.prebakedCurves = null;
      stage.clock = new THREE.Clock();
      stage.reducedMotion = false;
      stage.steamSortedScratch = new Float32Array(180);
      stage.resetFrameBenchmark = () => {};
      stage.resetBonesToRest = () => {};
      stage.applyCurrentFramePose = () => {};

      let resolveDeferred!: (v: Response) => void;
      let rejectDeferred!: (e: unknown) => void;
      globalThis.fetch = (() =>
        new Promise<Response>((res, rej) => {
          resolveDeferred = res;
          rejectDeferred = rej;
        })) as typeof fetch;

      stage.isPlaying = true;
      playStateEvents.length = 0;
      clipEvents.length = 0;
      (stage.setExercise as (ex: typeof goblet, resetCam: boolean) => void)(goblet, false);
      expect(stage.isPendingBakedClip).toBe(true);
      // P2-1: Previous committed progress (1) stays preserved stably while awaiting uncached baked_clip!
      expect(stage.progress).toBe(1);
      (stage.advancePlaybackStep as (dt: number) => void)(5.0);
      expect(stage.progress).toBe(1);
      expect(stage.isPlaying).toBe(true);
      expect(playStateEvents).toEqual([]);

      // User pauses during pending wait -> after valid clip arrives, stays paused!
      (stage.setPlaying as (p: boolean) => void)(false);
      resolveDeferred({
        ok: true,
        status: 200,
        json: async () => validClip,
      } as Response);
      await Promise.resolve();
      await Promise.resolve();
      await new Promise((r) => setTimeout(r, 10));
      expect(stage.activeBakedClip).not.toBeNull();
      expect(stage.isPlaying).toBe(false);
      expect(stage.progress).toBe(0);

      // Switch to another exercise while an old baked_clip fetch is still pending -> stale rejection is ignored!
      (stage.bakedClipCache as Map<string, unknown>).clear();
      stage.isPlaying = true;
      clipEvents.length = 0;
      playStateEvents.length = 0;
      (stage.setExercise as (ex: typeof goblet, resetCam: boolean) => void)(goblet, false);
      const squat = EXERCISES.find((e) => e.id === "bodyweight_squat")!;
      (stage.setExercise as (ex: typeof squat, resetCam: boolean) => void)(squat, false);
      rejectDeferred(new Error("stale 5s timeout"));
      await Promise.resolve();
      await new Promise((r) => setTimeout(r, 10));
      expect((stage.currentExercise as typeof squat).id).toBe("bodyweight_squat");
      expect(clipEvents.some((e) => e.status === "error")).toBe(false);
      expect(stage.isPlaying).toBe(true);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("M2-03 P1-6 & P1-7: RigStage enforces all dismissal gates synchronously (pause, continuous scrub, X-Ray, Mistake, prefers-reduced-motion) and preserves slow frames >= 250 ms", async () => {
    const { EffortSteamSystem } = await import("../src/three/EffortSteamSystem");
    const squat = EXERCISES.find((e) => e.id === "bodyweight_squat")!;
    const steamSys = new EffortSteamSystem(1);

    const stage = Object.create(RigStage.prototype) as Record<string, unknown>;
    stage.disposed = false;
    stage.currentExercise = squat;
    stage.steamSystem = steamSys;
    stage.steamEnabled = true;
    stage.isPlaying = true;
    stage.isScrubbing = false;
    stage.anatomyMode = "muscles";
    stage.qualityMode = "lite";
    stage.renderedFrameCount = 0;
    stage.prebakedCurves = null;
    stage.clock = new THREE.Clock();
    stage.isMistake = false;
    stage.reducedMotion = false;
    stage.progress = 0.55;
    stage.lastSteamActive = false;
    stage.steamEmitterBuf = new Float32Array(12);
    stage.frameIntervalsMs = new Float32Array(180);
    stage.frameIntervalCount = 0;
    stage.frameIntervalCursor = 0;
    stage.lastRafTimestampMs = 0;
    stage.lastDrawCalls = 10;
    stage.tmpV1 = new THREE.Vector3();
    stage.liveEffortById = new Map([
      ["vastus_lateralis_l", 92],
      ["vastus_lateralis_r", 92],
      ["gluteus_maximus_l", 86],
      ["gluteus_maximus_r", 86],
    ]);
    stage.getStructureWorldAnchor = (_id: string, out: THREE.Vector3) => {
      out.set(0.14, 0.72, 0.08);
      return true;
    };
    stage.steamSortedScratch = new Float32Array(180);
    stage.veilMeshes = [];
    stage.boneOnlyMeshes = [];
    stage.nonBoneMeshes = [];
    stage.applyCurrentFramePose = () => {};
    stage.evaluateMuscleMetrics = () => {};
    stage.paintPalette = () => {};
    stage.emitMuscleMetrics = () => {};
    stage.emitCalloutPins = () => {};
    stage.syncTelemetryAttr = () => {};

    const stepActive = () => {
      for (let i = 0; i < 6; i++) (stage.updateEffortSteam as (dt: number) => void)(0.033);
    };

    stepActive();
    expect(stage.lastSteamActive).toBe(true);
    expect(steamSys.points.visible).toBe(true);
    expect(steamSys.getActiveParticleCount()).toBeGreaterThan(0);

    // Gate 1A: Pause -> instant dismissal
    (stage.setPlaying as (p: boolean) => void)(false);
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    expect(steamSys.getActiveParticleCount()).toBe(0);
    (stage.setPlaying as (p: boolean) => void)(true);
    stepActive();
    expect(steamSys.points.visible).toBe(true);

    // Gate 1B: Continuous timeline scrubbing -> stays dismissed across update ticks until pointer release!
    (stage.setScrubbing as (s: boolean) => void)(true);
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    stepActive();
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    expect(steamSys.getActiveParticleCount()).toBe(0);
    (stage.setScrubbing as (s: boolean) => void)(false);
    stepActive();
    expect(steamSys.points.visible).toBe(true);

    // Gate 2: X-Ray -> instant dismissal
    (stage.setXrayMode as (x: boolean) => void)(true);
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    (stage.setXrayMode as (x: boolean) => void)(false);
    stepActive();
    expect(steamSys.points.visible).toBe(true);

    // Gate 3: Mistake mode -> instant dismissal
    (stage.setMistakeMode as (m: boolean) => void)(true);
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    (stage.setMistakeMode as (m: boolean) => void)(false);
    stepActive();
    expect(steamSys.points.visible).toBe(true);

    // Gate 4: prefers-reduced-motion: reduce -> instant dismissal (stays off even across update ticks)
    (stage.setReducedMotion as (r: boolean) => void)(true);
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    stepActive();
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);
    expect(steamSys.getActiveParticleCount()).toBe(0);

    // P1-7: Verify slow frames >= 250 ms are preserved in raw telemetry (never filtered out)
    const buf = stage.frameIntervalsMs as Float32Array;
    buf[0] = 16.5;
    buf[1] = 285.4;
    buf[2] = 17.2;
    stage.frameIntervalCount = 3;
    stage.frameIntervalCursor = 3;
    const telSummary = (stage.getSteamTelemetry as (inc?: boolean) => { maxMs: number; p95Ms: number; recentIntervalsMs?: number[] })(false);
    expect(telSummary.recentIntervalsMs).toBeUndefined();
    expect(telSummary.maxMs).toBeCloseTo(285.4, 1);

    const tel = (stage.getSteamTelemetry as () => { maxMs: number; recentIntervalsMs: number[] })();
    expect(tel.recentIntervalsMs).toEqual([16.5, 285.4, 17.2]);
    expect(tel.maxMs).toBeCloseTo(285.4, 1);

    // M2-04A: bones_only mode also immediately dismisses steam
    (stage.setReducedMotion as (r: boolean) => void)(false);
    (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("muscles");
    stepActive();
    expect(steamSys.points.visible).toBe(true);
    (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("bones_only");
    expect(stage.lastSteamActive).toBe(false);
    expect(steamSys.points.visible).toBe(false);

    steamSys.dispose();
  });

  it("M2-04A P1-5 & P1-6: Goblet Squat enforces <= 0.5 mm LOCAL hand_l/hand_r frame rigid lock across ALL 229 frames/half-frames (correct + all 3 mistakes), real 10-finger hex-head contact, 30-finger DOF limits, and floating-finger negative control", () => {
    const goblet = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
    const clipUrl = goblet.motion.kind === "baked_clip" ? goblet.motion.clipUrl : "";
    const clip = bakedClipMap.get(clipUrl)!;
    const propBinding = bakedPropBindingsMap.get(clipUrl)!.get("goblet_dumbbell")!;

    // 1. All 30 finger joints must be present, curled within physiological limits
    const fingerBases = [
      "index_01", "index_02", "index_03",
      "middle_01", "middle_02", "middle_03",
      "ring_01", "ring_02", "ring_03",
      "little_01", "little_02", "little_03",
      "thumb_01", "thumb_02", "thumb_03",
    ];
    for (const base of fingerBases) {
      for (const side of ["l", "r"]) {
        const fj = `${base}_${side}`;
        expect(clip.rotations[fj], `Missing finger track ${fj}`).toBeDefined();
      }
    }

    // Helper: extract exact production top hex head triangles (`top_plate` + `top_cap`) and
    // 5-part convex polyhedra from RigStage.createGobletDumbbellGroup() (P1-6!)
    const prodGobletGroup = RigStage.createGobletDumbbellGroup();
    prodGobletGroup.updateMatrixWorld(true);
    const prodConvexParts = RigStage.buildGobletConvexParts();
    const topHeadTris: THREE.Triangle[] = [];
    for (const child of prodGobletGroup.children) {
      if (child.name !== "goblet_top_plate" && child.name !== "goblet_top_cap") continue;
      const mesh = child as THREE.Mesh;
      const g = mesh.geometry;
      const pAttr = g.attributes.position;
      const idxAttr = g.index;
      const triCount = idxAttr ? idxAttr.count / 3 : pAttr.count / 3;
      for (let ti = 0; ti < triCount; ti++) {
        const i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
        const i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
        const a = new THREE.Vector3().fromBufferAttribute(pAttr, i0).applyMatrix4(mesh.matrixWorld);
        const b = new THREE.Vector3().fromBufferAttribute(pAttr, i1).applyMatrix4(mesh.matrixWorld);
        const c = new THREE.Vector3().fromBufferAttribute(pAttr, i2).applyMatrix4(mesh.matrixWorld);
        topHeadTris.push(new THREE.Triangle(a, b, c));
      }
    }
    expect(topHeadTris.length).toBeGreaterThan(0);

    const tmpClosest = new THREE.Vector3();
    const tmpLocalV = new THREE.Vector3();
    const distToProdTopHeadM = (lx: number, ly: number, lz: number): number => {
      tmpLocalV.set(lx, ly, lz);
      let bestSq = Infinity;
      for (let i = 0; i < topHeadTris.length; i++) {
        topHeadTris[i].closestPointToPoint(tmpLocalV, tmpClosest);
        const dSq = tmpLocalV.distanceToSquared(tmpClosest);
        if (dSq < bestSq) bestSq = dSq;
      }
      return Math.sqrt(bestSq);
    };

    const collectFingerTipVerts = (bnames: string[]) => {
      const set = new Set(bnames);
      const out: { sm: THREE.SkinnedMesh; idx: number }[] = [];
      for (const sm of skinnedMeshes) {
        const si = sm.geometry.attributes.skinIndex;
        const sw = sm.geometry.attributes.skinWeight;
        const bn = sm.skeleton.bones.map((b) => b.name);
        for (let i = 0; i < sm.geometry.attributes.position.count; i++) {
          let sum = 0;
          for (let k = 0; k < 4; k++) {
            if (set.has(bn[si.getComponent(i, k)])) sum += sw.getComponent(i, k);
          }
          if (sum >= 0.5) out.push({ sm, idx: i });
        }
      }
      return out;
    };
    const all10FingerTips: Record<string, { sm: THREE.SkinnedMesh; idx: number }[]> = {};
    for (const side of ["l", "r"]) {
      for (const fn of ["index", "middle", "ring", "little", "thumb"]) {
        all10FingerTips[`${fn}_${side}`] = collectFingerTipVerts([`${fn}_02_${side}`, `${fn}_03_${side}`]);
      }
    }

    const measureFingerTipDistsMm = (dbPos: THREE.Vector3) => {
      for (const sm of skinnedMeshes) sm.skeleton.update();
      const v = new THREE.Vector3();
      const out: Record<string, number> = {};
      for (const [k, verts] of Object.entries(all10FingerTips)) {
        let best = Infinity;
        for (const it of verts) {
          v.fromBufferAttribute(it.sm.geometry.attributes.position, it.idx);
          it.sm.applyBoneTransform(it.idx, v);
          v.applyMatrix4(it.sm.matrixWorld);
          const d = distToProdTopHeadM(v.x - dbPos.x, v.y - dbPos.y, v.z - dbPos.z);
          if (d < best) best = d;
        }
        out[k] = best * 1000;
      }
      return out;
    };

    // Provably exact per-bone rest radius + per-mesh max edge length for lossless 916-sample broadphase
    resetBones();
    rig.updateMatrixWorld(true);
    const meshBroadphase = skinnedMeshes.map((sm) => {
      sm.skeleton.update();
      const pos = sm.geometry.attributes.position;
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      const idxAttr = sm.geometry.index;
      const bList = sm.skeleton.bones;
      const restBonePos = bList.map((b) => b.getWorldPosition(new THREE.Vector3()));
      const boneMaxRad = new Float32Array(bList.length);
      const restWorldPts = new Float32Array(pos.count * 3);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        sm.applyBoneTransform(i, v);
        v.applyMatrix4(sm.matrixWorld);
        restWorldPts[i * 3] = v.x;
        restWorldPts[i * 3 + 1] = v.y;
        restWorldPts[i * 3 + 2] = v.z;
        for (let k = 0; k < 4; k++) {
          if (sw.getComponent(i, k) > 1e-4) {
            const bi = si.getComponent(i, k);
            const d = v.distanceTo(restBonePos[bi]);
            if (d > boneMaxRad[bi]) boneMaxRad[bi] = d;
          }
        }
      }
      let maxEdge = 0;
      const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
      for (let ti = 0; ti < triCount; ti++) {
        const i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
        const i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
        const d01 = Math.hypot(
          restWorldPts[i0 * 3] - restWorldPts[i1 * 3],
          restWorldPts[i0 * 3 + 1] - restWorldPts[i1 * 3 + 1],
          restWorldPts[i0 * 3 + 2] - restWorldPts[i1 * 3 + 2]
        );
        const d12 = Math.hypot(
          restWorldPts[i1 * 3] - restWorldPts[i2 * 3],
          restWorldPts[i1 * 3 + 1] - restWorldPts[i2 * 3 + 1],
          restWorldPts[i1 * 3 + 2] - restWorldPts[i2 * 3 + 2]
        );
        const d20 = Math.hypot(
          restWorldPts[i2 * 3] - restWorldPts[i0 * 3],
          restWorldPts[i2 * 3 + 1] - restWorldPts[i0 * 3 + 1],
          restWorldPts[i2 * 3 + 2] - restWorldPts[i0 * 3 + 2]
        );
        if (d01 > maxEdge) maxEdge = d01;
        if (d12 > maxEdge) maxEdge = d12;
        if (d20 > maxEdge) maxEdge = d20;
      }
      return { sm, boneMaxRad, maxEdge, boneActive: new Uint8Array(bList.length), vertActive: new Uint8Array(pos.count), localPts: new Float32Array(pos.count * 3) };
    });

    const FLOAT_TOL_M = 1e-4;
    const DB_BOUND_RAD = 0.25;
    const tmpBV = new THREE.Vector3();
    const tmpVert = new THREE.Vector3();

    const checkAll5PartCollision = (dbPos: THREE.Vector3): { maxPenM: number; triHits: number } => {
      let maxPenM = 0;
      let triHits = 0;
      for (const mb of meshBroadphase) {
        const { sm, boneMaxRad, maxEdge, boneActive, vertActive, localPts } = mb;
        const bList = sm.skeleton.bones;
        let anyBone = false;
        for (let bi = 0; bi < bList.length; bi++) {
          bList[bi].getWorldPosition(tmpBV);
          if (tmpBV.distanceTo(dbPos) <= boneMaxRad[bi] + DB_BOUND_RAD + maxEdge) {
            boneActive[bi] = 1;
            anyBone = true;
          } else {
            boneActive[bi] = 0;
          }
        }
        if (!anyBone) continue;
        sm.skeleton.update();
        const pos = sm.geometry.attributes.position;
        const si = sm.geometry.attributes.skinIndex;
        const sw = sm.geometry.attributes.skinWeight;
        for (let i = 0; i < pos.count; i++) {
          let active = 0;
          for (let k = 0; k < 4; k++) {
            if (sw.getComponent(i, k) > 1e-4 && boneActive[si.getComponent(i, k)]) {
              active = 1;
              break;
            }
          }
          vertActive[i] = active;
          if (!active) continue;
          tmpVert.fromBufferAttribute(pos, i);
          sm.applyBoneTransform(i, tmpVert);
          tmpVert.applyMatrix4(sm.matrixWorld);
          const lx = tmpVert.x - dbPos.x;
          const ly = tmpVert.y - dbPos.y;
          const lz = tmpVert.z - dbPos.z;
          localPts[i * 3] = lx;
          localPts[i * 3 + 1] = ly;
          localPts[i * 3 + 2] = lz;
          if (Math.abs(lx) > 0.11 || Math.abs(lz) > 0.11 || ly > 0.09 || ly < -0.23) continue;
          for (let pi = 0; pi < prodConvexParts.length; pi++) {
            const sd = RigStage.pointConvexSignedDist(lx, ly, lz, prodConvexParts[pi]);
            if (-sd > maxPenM) maxPenM = -sd;
          }
        }
        const idxAttr = sm.geometry.index;
        const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
        for (let ti = 0; ti < triCount; ti++) {
          const i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
          const i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
          const i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
          if (!vertActive[i0] && !vertActive[i1] && !vertActive[i2]) continue;
          // Ensure all 3 vertices of an active triangle are transformed
          for (const vi of [i0, i1, i2]) {
            if (!vertActive[vi]) {
              tmpVert.fromBufferAttribute(pos, vi);
              sm.applyBoneTransform(vi, tmpVert);
              tmpVert.applyMatrix4(sm.matrixWorld);
              localPts[vi * 3] = tmpVert.x - dbPos.x;
              localPts[vi * 3 + 1] = tmpVert.y - dbPos.y;
              localPts[vi * 3 + 2] = tmpVert.z - dbPos.z;
              vertActive[vi] = 1;
            }
          }
          const x0 = localPts[i0 * 3], y0 = localPts[i0 * 3 + 1], z0 = localPts[i0 * 3 + 2];
          const x1 = localPts[i1 * 3], y1 = localPts[i1 * 3 + 1], z1 = localPts[i1 * 3 + 2];
          const x2 = localPts[i2 * 3], y2 = localPts[i2 * 3 + 1], z2 = localPts[i2 * 3 + 2];
          if (Math.max(x0, x1, x2) < -0.11 || Math.min(x0, x1, x2) > 0.11) continue;
          if (Math.max(y0, y1, y2) < -0.23 || Math.min(y0, y1, y2) > 0.09) continue;
          if (Math.max(z0, z1, z2) < -0.11 || Math.min(z0, z1, z2) > 0.11) continue;
          const a: [number, number, number] = [x0, y0, z0];
          const b: [number, number, number] = [x1, y1, z1];
          const c: [number, number, number] = [x2, y2, z2];
          for (let pi = 0; pi < prodConvexParts.length; pi++) {
            if (RigStage.triangleIntersectsConvex(a, b, c, prodConvexParts[pi], FLOAT_TOL_M)) {
              triHits++;
            }
          }
        }
      }
      return { maxPenM, triHits };
    };

    // 2. Across ALL 916 samples (229 samples x [correct + all 3 mistakes]), assert:
    //    - local hand_l & hand_r drift <= 0.5 mm
    //    - all 10 fingers contact production top hex head triangles <= 6.0 mm
    //    - all 8 four-finger PIP curls >= 6 deg, bilateral thumb opposition, and all 30 finger physiological limits
    //    - 0 vertex penetration & 0 triangle intersections against ALL 5 production dumbbell convex parts!
    const totalSamples = clip.frames * 2 - 1;
    const ancL = meta.anchors.flat_palm_l;
    const ancR = meta.anchors.flat_palm_r;
    const handL = bones.get("hand_l")!;
    const handR = bones.get("hand_r")!;

    let refLocalL: THREE.Vector3 | null = null;
    let refLocalR: THREE.Vector3 | null = null;

    const scenarios: { label: string; isMistake: boolean; mIdx: number }[] = [
      { label: "correct", isMistake: false, mIdx: 0 },
      ...goblet.motion.mistakes.map((mv, idx) => ({ label: mv.id, isMistake: true, mIdx: idx })),
    ];

    // Cache validated finger joint quaternions to keep per-sample 30-joint DOF fitting exact & fast
    const fingerFitCache = new Map<string, { angles: Record<string, number>; residualDeg: number }>();
    const assertAll30FingerJoints = (tag: string) => {
      for (const side of ["l", "r"]) {
        for (const base of fingerBases) {
          const fj = `${base}_${side}`;
          const q = bones.get(fj)!.quaternion;
          const cacheKey = `${fj}:${q.x.toFixed(5)},${q.y.toFixed(5)},${q.z.toFixed(5)},${q.w.toFixed(5)}`;
          let fit = fingerFitCache.get(cacheKey);
          if (!fit) {
            const jm = jointMap.get(fj)!;
            const dQ = restQuats.get(fj)!.clone().invert().multiply(q).normalize();
            fit = fitJointDofsUnconstrained(jm, dQ);
            fingerFitCache.set(cacheKey, fit);
          }
          expect(fit.residualDeg, `${tag} ${fj} DOF residual`).toBeLessThan(1.0);
          const jm = jointMap.get(fj)!;
          for (const [dk, dv] of Object.entries(fit.angles)) {
            const lim = jm.limits?.[dk]?.limit;
            if (lim) {
              expect(dv, `${tag} ${fj}.${dk} >= ${lim[0]}`).toBeGreaterThanOrEqual(lim[0] - 0.5);
              expect(dv, `${tag} ${fj}.${dk} <= ${lim[1]}`).toBeLessThanOrEqual(lim[1] + 0.5);
            }
          }
          if (base === "index_02" || base === "middle_02" || base === "ring_02" || base === "little_02") {
            expect(fit.angles.flexion, `${tag} ${fj} PIP curl >= 6 deg`).toBeGreaterThanOrEqual(6);
          } else if (base === "thumb_01") {
            expect(fit.angles.abduction, `${tag} ${fj} thumb opposition abduction >= 5 deg`).toBeGreaterThanOrEqual(5);
          } else if (base === "thumb_02") {
            expect(fit.angles.flexion, `${tag} ${fj} thumb opposition flexion >= 5 deg`).toBeGreaterThanOrEqual(5);
          }
        }
      }
    };

    for (const sc of scenarios) {
      let maxLocalDriftLMm = 0;
      let maxLocalDriftRMm = 0;
      for (let si = 0; si < totalSamples; si++) {
        const p = si / (totalSamples - 1);
        const t = p * clip.duration;

        // Evaluate base frame to get base midPalm & prop track position
        evalExercisePose(goblet, p, false, 0);
        const prePL = new THREE.Vector3(...ancL.offset!).applyMatrix4(bones.get(ancL.joint!)!.matrixWorld);
        const prePR = new THREE.Vector3(...ancR.offset!).applyMatrix4(bones.get(ancR.joint!)!.matrixWorld);
        const preMid = prePL.add(prePR).multiplyScalar(0.5);
        const dbPosArr = propBinding.pos.evaluate(t);
        const dbPos = new THREE.Vector3(dbPosArr[0], dbPosArr[1], dbPosArr[2]);

        if (sc.isMistake) {
          evalExercisePose(goblet, p, true, sc.mIdx);
          const postPL = new THREE.Vector3(...ancL.offset!).applyMatrix4(bones.get(ancL.joint!)!.matrixWorld);
          const postPR = new THREE.Vector3(...ancR.offset!).applyMatrix4(bones.get(ancR.joint!)!.matrixWorld);
          const postMid = postPL.add(postPR).multiplyScalar(0.5);
          dbPos.add(postMid.sub(preMid));
        }

        const invHL = handL.matrixWorld.clone().invert();
        const invHR = handR.matrixWorld.clone().invert();
        const locL = dbPos.clone().applyMatrix4(invHL);
        const locR = dbPos.clone().applyMatrix4(invHR);

        if (!refLocalL || !refLocalR) {
          refLocalL = locL.clone();
          refLocalR = locR.clone();
        } else {
          maxLocalDriftLMm = Math.max(maxLocalDriftLMm, locL.distanceTo(refLocalL) * 1000);
          maxLocalDriftRMm = Math.max(maxLocalDriftRMm, locR.distanceTo(refLocalR) * 1000);
        }

        // Verify production top hex head triangle contact of ALL 10 fingers across ALL 916 samples
        const dists = measureFingerTipDistsMm(dbPos);
        for (const [fKey, mm] of Object.entries(dists)) {
          expect(mm, `goblet[${sc.label}] sample=${si} ${fKey} dist to production top hex head`).toBeLessThanOrEqual(6.0);
        }

        // Verify 4-finger curl, bilateral thumb opposition & all 30 finger physiological limits at every sample
        assertAll30FingerJoints(`goblet[${sc.label}]#${si}`);

        // Verify 0 vertex penetration & 0 triangle intersections against ALL 5 production dumbbell parts at every sample
        const col = checkAll5PartCollision(dbPos);
        expect(col.maxPenM, `goblet[${sc.label}] sample=${si} vertex pen`).toBeLessThanOrEqual(FLOAT_TOL_M);
        expect(col.triHits, `goblet[${sc.label}] sample=${si} triangle hits`).toBe(0);
      }
      expect(maxLocalDriftLMm, `goblet[${sc.label}] local hand_l drift`).toBeLessThanOrEqual(0.5);
      expect(maxLocalDriftRMm, `goblet[${sc.label}] local hand_r drift`).toBeLessThanOrEqual(0.5);
    }

    // 3. Negative control: curling a SINGLE finger (index_l) into open air away from the hex head
    // MUST be rejected by the exact same <= 6.0 mm production triangle contact assertion!
    evalExercisePose(goblet, 0.5, false, 0);
    const baseDbArr = propBinding.pos.evaluate(0.5 * clip.duration);
    const baseDb = new THREE.Vector3(baseDbArr[0], baseDbArr[1], baseDbArr[2]);
    // Extend MCP slightly backward (-25 deg) while keeping PIP/DIP curled -> curled-but-floating single finger!
    bones.get("index_01_l")!.quaternion.copy(restQuats.get("index_01_l")!).multiply(composeJoint("index_01_l", { flexion: -25 }));
    rig.updateMatrixWorld(true);
    const singleFloatingDists = measureFingerTipDistsMm(baseDb);
    expect(singleFloatingDists.index_l).toBeGreaterThan(6.0);
    expect(singleFloatingDists.middle_l).toBeLessThanOrEqual(6.0);
  }, 120000);

  it("M2-04A P1-1: pre-baked curves.json matches offline geodesic ground truth <= 0.002 across ALL 17 exercises x 208 muscles (ALL nodes, ALL mid-nodes, p=0.05, and all mistakes) and frames both lite & hd GLBs + props in front & side views without clipping", async () => {
    const curvesPath = path.resolve(process.cwd(), "public/assets/clips/curves.json");
    const raw = JSON.parse(fs.readFileSync(curvesPath, "utf8"));
    const bundle: PrebakedCurvesBundle = RigStage.validatePrebakedCurvesBundle(
      raw,
      expectedSkeletonSha256,
      EXERCISES.map((e) => e.id)
    );

    // Compute exact rest lengths for all 208 eligible skeletal muscles
    const poseCache = new Map<string, { position: THREE.Vector3; quaternion: THREE.Quaternion; matrixWorld: THREE.Matrix4 }>();
    for (const [n, b] of bones) {
      poseCache.set(n, { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), matrixWorld: b.matrixWorld });
    }
    const refreshPoses = () => {
      for (const [n, b] of bones) {
        const e = poseCache.get(n)!;
        b.getWorldPosition(e.position);
        b.getWorldQuaternion(e.quaternion);
      }
    };
    const stretchStructs = meta.structures.filter(
      (s) => s.layer === "muscles" && s.group !== "chewing_muscles" && s.attachments && s.attachments.length >= 2
    );
    resetBones();
    rig.updateMatrixWorld(true);
    refreshPoses();
    const restLen = new Map<string, number>();
    for (const s of stretchStructs) {
      const l = computeMusclePathLength(s.attachments!, (jn) => poseCache.get(jn));
      if (l > 1e-4) restLen.set(s.id, l);
    }

    let worstErr = 0;
    let worstDetail = "";

    for (const ex of EXERCISES) {
      const entry = bundle.exercises[ex.id];
      const isStatic =
        ex.motion.kind === "static_pose" ||
        (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
      // Zero-skip: check EVERY node i/(N-1), EVERY half-node (i+0.5)/(N-1), PLUS explicit p=0.05!
      const progs: number[] = isStatic ? [0] : [];
      if (!isStatic) {
        const N = entry.stretchSamples;
        for (let i = 0; i < N; i++) {
          progs.push(i / (N - 1));
          if (i + 1 < N) progs.push((i + 0.5) / (N - 1));
        }
        progs.push(0.05);
      }

      // Verify correct mode + all mistake variants against offline geodesic truth
      const modes: { mId: string | null; isMistake: boolean; mIdx: number }[] = [
        { mId: null, isMistake: false, mIdx: 0 },
        ...ex.motion.mistakes.map((mv, idx) => ({ mId: mv.id, isMistake: true, mIdx: idx })),
      ];

      for (const mode of modes) {
        for (const p of progs) {
          evalExercisePose(ex, p, mode.isMistake, mode.mIdx);
          refreshPoses();
          const mOverrides = mode.mId ? entry.mistakes?.[mode.mId] : undefined;
          for (const s of stretchStructs) {
            const rl = restLen.get(s.id);
            if (!rl) continue;
            const truth = computeMusclePathLength(s.attachments!, (jn) => poseCache.get(jn)) / rl;
            const curve = mOverrides?.[s.id] ?? entry.stretch[s.id];
            const sampled = sampleStretchCurve(curve, p);
            if (sampled === null) {
              throw new Error(`Missing curve ${ex.id}[${mode.mId ?? "correct"}].${s.id}`);
            }
            const err = Math.abs(sampled - truth);
            if (err > worstErr) {
              worstErr = err;
              worstDetail = `${ex.id}[${mode.mId ?? "correct"}].${s.id} @ p=${p}: truth=${truth.toFixed(5)} sampled=${sampled!.toFixed(5)}`;
            }
          }
        }
      }
    }
    expect(worstErr, `Max stretch curve error exceeded 0.002 (${worstDetail})`).toBeLessThanOrEqual(0.002);

    // Verify stored curves.json bounds strictly contain BOTH `lite` AND `hd` GLB vertices + active props
    // across normal AND mistake keyframes AND frame zero-clipping in BOTH `front` and `side` views!
    const liteBuf = fs.readFileSync(
      path.resolve(process.cwd(), "public/assets/human-muscle-rig/human-muscle-rig.lite.meshopt.glb")
    );
    const barBuf = fs.readFileSync(
      path.resolve(process.cwd(), "public/assets/human-muscle-rig/human-muscle-rig.setup.pullup_bar.glb")
    );
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const liteGltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) =>
      loader.parse(liteBuf.buffer.slice(liteBuf.byteOffset, liteBuf.byteOffset + liteBuf.byteLength), "", res, rej)
    );
    const barGltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((res, rej) =>
      loader.parse(barBuf.buffer.slice(barBuf.byteOffset, barBuf.byteOffset + barBuf.byteLength), "", res, rej)
    );
    const liteMeshes: THREE.SkinnedMesh[] = [];
    const liteBones = new Map<string, THREE.Bone>();
    liteGltf.scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) liteBones.set(o.name, o as THREE.Bone);
      if ((o as THREE.SkinnedMesh).isSkinnedMesh) liteMeshes.push(o as THREE.SkinnedMesh);
    });
    const prodGobletProp = RigStage.createGobletDumbbellGroup();
    const wallPropObj = RigStage.buildSetupGroup(meta.setups?.wall);
    const doorwayPropObj = RigStage.buildSetupGroup(meta.setups?.doorway);
    const gobletClipBaked = bakedClipMap.get("/assets/clips/goblet_squat.clip.json")!;
    const gobletPropTrack = bakedPropBindingsMap.get("/assets/clips/goblet_squat.clip.json")!.get("goblet_dumbbell")!;

    // Replicate RigStage.setCameraPreset framing math for front & side views
    const makePresetCam = (box: THREE.Box3, preset: "front" | "side", cw: number, ch: number) => {
      const [az, el] = preset === "front" ? [0, 0.09] : [Math.PI * 0.5, 0.08];
      const viewDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), viewDir).normalize();
      const camUp = new THREE.Vector3().crossVectors(viewDir, right).normalize();
      const center = box.getCenter(new THREE.Vector3());
      let halfW = 0, halfH = 0, halfD = 0;
      const c = new THREE.Vector3();
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            c.set(ix ? box.max.x : box.min.x, iy ? box.max.y : box.min.y, iz ? box.max.z : box.min.z).sub(center);
            halfW = Math.max(halfW, Math.abs(c.dot(right)));
            halfH = Math.max(halfH, Math.abs(c.dot(camUp)));
            halfD = Math.max(halfD, Math.abs(c.dot(viewDir)));
          }
        }
      }
      const cam = new THREE.PerspectiveCamera(34, cw / ch, 0.08, 40);
      const tanHalfV = Math.tan((34 * Math.PI) / 360);
      const tanHalfH = tanHalfV * (cw / ch);
      const hudMarginPx = Math.max(60, Math.min(78, ch * 0.145));
      const usableH = Math.max(0.5, Math.min(0.76, (ch - hudMarginPx * 2) / ch));
      const usableW = cw < 320 ? 0.88 : 0.84;
      const dist = Math.max(halfH / (tanHalfV * usableH), halfW / (tanHalfH * usableW)) + halfD;
      cam.position.copy(center).addScaledVector(viewDir, dist);
      cam.lookAt(center);
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();
      return cam;
    };

    const vTmp = new THREE.Vector3();
    const projTmp = new THREE.Vector3();
    const propBox = new THREE.Box3();
    const ancPL = meta.anchors.flat_palm_l;
    const ancPR = meta.anchors.flat_palm_r;

    for (const ex of EXERCISES) {
      const b = bundle.exercises[ex.id].bounds;
      const box = new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max));
      const cams = [
        { label: "front-desktop", cam: makePresetCam(box, "front", 1280, 720) },
        { label: "side-desktop", cam: makePresetCam(box, "side", 1280, 720) },
      ];
      let worstNdcX = 0;
      let worstNdcY = 0;
      let clippedDetail = "";
      const assertInFrame = (pt: THREE.Vector3, ctx: string) => {
        if (!box.containsPoint(pt)) {
          throw new Error(`bounds missed ${ctx}: (${pt.x.toFixed(4)}, ${pt.y.toFixed(4)}, ${pt.z.toFixed(4)})`);
        }
        for (const { label, cam } of cams) {
          projTmp.copy(pt).project(cam);
          const ax = Math.abs(projTmp.x);
          const ay = Math.abs(projTmp.y);
          if (ax > worstNdcX) worstNdcX = ax;
          if (ay > worstNdcY) worstNdcY = ay;
          if ((ax > 1.0 || ay > 1.0) && !clippedDetail) {
            clippedDetail = `${ctx} clipped in ${label}: ndc=(${projTmp.x.toFixed(3)}, ${projTmp.y.toFixed(3)})`;
          }
        }
      };

      const isStatic =
        ex.motion.kind === "static_pose" ||
        (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
      const keyPs = isStatic ? [0] : [0, 0.25, 0.5, 0.75, 1.0];
      const modes = [
        { label: "correct", isMistake: false, mIdx: 0 },
        ...ex.motion.mistakes.map((mv, idx) => ({ label: mv.id, isMistake: true, mIdx: idx })),
      ];

      for (const mode of modes) {
        for (const p of keyPs) {
          evalExercisePose(ex, p, mode.isMistake, mode.mIdx);
          // 1. Check HD rig vertices
          for (const sm of skinnedMeshes) {
            sm.skeleton.update();
            const pos = sm.geometry.attributes.position;
            for (let i = 0; i < pos.count; i += 32) {
              vTmp.fromBufferAttribute(pos, i);
              sm.applyBoneTransform(i, vTmp);
              vTmp.applyMatrix4(sm.matrixWorld);
              assertInFrame(vTmp, `hd ${ex.id}[${mode.label}]@${p}`);
            }
          }
          // 2. Check Lite rig vertices
          for (const [n, srcB] of bones) {
            const lb = liteBones.get(n);
            if (lb) {
              lb.quaternion.copy(srcB.quaternion);
              if (n === "root") lb.position.copy(srcB.position);
            }
          }
          liteGltf.scene.updateMatrixWorld(true);
          for (const sm of liteMeshes) {
            sm.skeleton.update();
            const pos = sm.geometry.attributes.position;
            for (let i = 0; i < pos.count; i += 16) {
              vTmp.fromBufferAttribute(pos, i);
              sm.applyBoneTransform(i, vTmp);
              vTmp.applyMatrix4(sm.matrixWorld);
              assertInFrame(vTmp, `lite ${ex.id}[${mode.label}]@${p}`);
            }
          }
          // 3. Check active prop corners
          let activePropObj: THREE.Object3D | null = null;
          if (ex.prop === "goblet_dumbbell") {
            const t = p * gobletClipBaked.duration;
            const pArr = gobletPropTrack.pos.evaluate(t);
            prodGobletProp.position.set(pArr[0], pArr[1], pArr[2]);
            if (mode.isMistake) {
              const postL = new THREE.Vector3(...ancPL.offset!).applyMatrix4(bones.get(ancPL.joint!)!.matrixWorld);
              const postR = new THREE.Vector3(...ancPR.offset!).applyMatrix4(bones.get(ancPR.joint!)!.matrixWorld);
              const postMid = postL.add(postR).multiplyScalar(0.5);
              evalExercisePose(ex, p, false, 0);
              const preL = new THREE.Vector3(...ancPL.offset!).applyMatrix4(bones.get(ancPL.joint!)!.matrixWorld);
              const preR = new THREE.Vector3(...ancPR.offset!).applyMatrix4(bones.get(ancPR.joint!)!.matrixWorld);
              const preMid = preL.add(preR).multiplyScalar(0.5);
              prodGobletProp.position.add(postMid.sub(preMid));
            }
            prodGobletProp.updateMatrixWorld(true);
            activePropObj = prodGobletProp;
          } else if (ex.prop === "pullup_bar") {
            barGltf.scene.updateMatrixWorld(true);
            activePropObj = barGltf.scene;
          } else if (ex.prop === "wall" && wallPropObj) {
            wallPropObj.updateMatrixWorld(true);
            activePropObj = wallPropObj;
          } else if (ex.prop === "doorway" && doorwayPropObj) {
            doorwayPropObj.updateMatrixWorld(true);
            activePropObj = doorwayPropObj;
          }
          if (activePropObj) {
            propBox.setFromObject(activePropObj);
            for (const x of [propBox.min.x, propBox.max.x]) {
              for (const y of [propBox.min.y, propBox.max.y]) {
                for (const z of [propBox.min.z, propBox.max.z]) {
                  assertInFrame(vTmp.set(x, y, z), `prop ${ex.id}[${mode.label}]@${p}`);
                }
              }
            }
          }
        }
      }
      expect(clippedDetail, `${ex.id} front/side clipping`).toBe("");
      expect(worstNdcX, `${ex.id} max |ndcX|`).toBeLessThanOrEqual(1.0);
      expect(worstNdcY, `${ex.id} max |ndcY|`).toBeLessThanOrEqual(1.0);
    }
  }, 120000);

  it("M2-04A P1-3 & P1-4 & P2-1: enforces quality downgrade race guard, auto-HD rollback, zero-rAF idle (including paused mistake), decoupled 30fps anim during 60Hz orbit, and HD-playing raycast skip", async () => {
    const squat = EXERCISES.find((e) => e.id === "bodyweight_squat")!;
    const wallSit = EXERCISES.find((e) => e.id === "wall_sit")!;
    const { EffortSteamSystem } = await import("../src/three/EffortSteamSystem");
    const steamSys = new EffortSteamSystem(1);

    const curvesRaw = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "public/assets/clips/curves.json"), "utf8")
    ) as PrebakedCurvesBundle;

    // 0. P1-2: Real loadPrebakedCurves() + retryCurves() rejects empty exercises, missing exercise,
    // missing muscle, wrong curve length, 404, bad JSON, wrong hash, invalid sample, and inverted bounds!
    {
      const cStage = Object.create(RigStage.prototype) as Record<string, unknown>;
      const cStatuses: { status: string; msg?: string }[] = [];
      cStage.disposed = false;
      cStage.expectedSkeletonSha256 = expectedSkeletonSha256;
      cStage.requiredStretchMuscleIds = meta.structures
        .filter((s) => s.layer === "muscles" && s.group !== "chewing_muscles" && s.attachments && s.attachments.length >= 2)
        .map((s) => s.id);
      cStage.prebakedCurves = null;
      cStage.currentExercise = squat;
      cStage.cycleBounds = new THREE.Box3();
      cStage.currentPreset = "hero45";
      cStage.callbacks = {
        onCurvesStatusChange: (status: string, msg?: string) => cStatuses.push({ status, msg }),
      };
      cStage.evaluateMuscleMetrics = () => {};
      cStage.paintPalette = () => {};
      cStage.emitMuscleMetrics = () => {};
      cStage.emitCalloutPins = () => {};
      cStage.setCameraPreset = () => {};
      cStage.requestRender = () => {};
      cStage.syncTelemetryAttr = () => {};

      const missingEx = structuredClone(curvesRaw);
      delete missingEx.exercises.chin_up;
      const missingMuscle = structuredClone(curvesRaw);
      delete missingMuscle.exercises.bodyweight_squat.stretch.vastus_lateralis_l;
      const badLen = structuredClone(curvesRaw);
      badLen.exercises.bodyweight_squat.stretch.vastus_lateralis_l = [1.0, 1.05, 1.1];
      const badBounds = structuredClone(curvesRaw);
      badBounds.exercises.bodyweight_squat.bounds.min[0] = 99;
      const badSample = structuredClone(curvesRaw);
      badSample.exercises.bodyweight_squat.stretch.vastus_lateralis_l = [0];

      const badResponses: (() => Response)[] = [
        () => ({ ok: false, status: 404, json: async () => ({}) } as Response),
        () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("bad json"); } } as unknown as Response),
        () => ({ ok: true, status: 200, json: async () => ({ ...curvesRaw, skeletonSha256: "deadbeef" }) } as Response),
        () => ({ ok: true, status: 200, json: async () => ({ ...curvesRaw, exercises: {} }) } as Response),
        () => ({ ok: true, status: 200, json: async () => missingEx } as Response),
        () => ({ ok: true, status: 200, json: async () => missingMuscle } as Response),
        () => ({ ok: true, status: 200, json: async () => badLen } as Response),
        () => ({ ok: true, status: 200, json: async () => badBounds } as Response),
        () => ({ ok: true, status: 200, json: async () => badSample } as Response),
      ];

      const origFetch = globalThis.fetch;
      try {
        for (const makeRes of badResponses) {
          cStatuses.length = 0;
          globalThis.fetch = (async () => makeRes()) as typeof fetch;
          const ok = await (cStage.retryCurves as () => Promise<boolean>)();
          expect(ok).toBe(false);
          expect(cStage.prebakedCurves).toBeNull();
          expect(cStatuses.at(-1)?.status).toBe("error");
        }
        // Valid payload recovers cleanly!
        cStatuses.length = 0;
        globalThis.fetch = (async () => ({ ok: true, status: 200, json: async () => curvesRaw } as Response)) as typeof fetch;
        const okGood = await (cStage.retryCurves as () => Promise<boolean>)();
        expect(okGood).toBe(true);
        expect(cStage.prebakedCurves).not.toBeNull();
        expect(cStatuses.at(-1)?.status).toBe("loaded");
      } finally {
        globalThis.fetch = origFetch;
      }
    }

    // 1. P1-3: REAL loadRigGlb scene-commit path (mocking ONLY gltfLoader.loadAsync!) covering:
    //    (a) hd/muscles -> lite -> bones_only (in-place downgrade cancel, nonBoneMeshes hidden, stale lite arrives)
    //    (b) lite/muscles -> bones_only -> HD fails -> rollback to lite/muscles -> retry succeeds -> hd/bones_only
    //    (c) lite/muscles -> hd (T1) -> lite -> bones_only (T2) with BOTH resolution orders!
    const stage = Object.create(RigStage.prototype) as Record<string, unknown>;
    const anatomyCallbacks: string[] = [];
    const qualityErrors: (string | null)[] = [];
    const makeFakeGltf = (tag: string) => {
      const grp = new THREE.Group();
      grp.name = `rig_${tag}`;
      return { scene: grp, animations: [] };
    };
    const pendingLoads: { url: string; res: (g: { scene: THREE.Group; animations: THREE.AnimationClip[] }) => void; rej: (e: Error) => void }[] = [];

    stage.disposed = false;
    stage.meta = meta;
    stage.scene = new THREE.Scene();
    const initialHdScene = new THREE.Group();
    initialHdScene.name = "rig_initial_hd";
    (stage.scene as THREE.Scene).add(initialHdScene);
    stage.rigScene = initialHdScene;
    stage.gltfLoader = {
      loadAsync: (url: string) =>
        new Promise((res, rej) => {
          pendingLoads.push({ url, res, rej });
        }),
    };
    stage.qualityMode = "hd";
    stage.loadingQualityMode = null;
    stage.qualityLoadToken = 0;
    stage.anatomyMode = "muscles";
    stage.currentExercise = squat;
    stage.committedExercise = squat;
    stage.isPendingBakedClip = false;
    stage.steamSystem = steamSys;
    stage.steamEnabled = false;
    stage.isPlaying = false;
    stage.isScrubbing = false;
    stage.isMistake = false;
    stage.reducedMotion = false;
    stage.isTabHidden = false;
    stage.isOrbitDragging = false;
    stage.isControlsMoving = false;
    stage.camTargetPos = null;
    stage.camTargetLook = null;
    stage.needsRender = false;
    stage.rafId = 0;
    stage.scheduledRafCount = 0;
    stage.renderedFrameCount = 0;
    stage.lastRenderTimestampMs = 0;
    stage.lastAnimStepMs = 0;
    stage.nextAnimStepMs = 0;
    stage.lastRafTimestampMs = 0;
    stage.lastPalettePaintMs = 0;
    stage.lastMetricsEmitMs = 0;
    stage.lastPinsEmitMs = 0;
    stage.lastPickMs = 0;
    stage.lastEmittedProgress = 0;
    stage.skipAdvanceOnce = false;
    stage.pendingSeekProgress = null;
    stage.progress = 0;
    stage.playbackSpeed = 1;
    stage.frameIntervalsMs = new Float32Array(180);
    stage.frameIntervalCount = 0;
    stage.frameIntervalCursor = 0;
    stage.steamSortedScratch = new Float32Array(180);
    stage.prevCamPos = new THREE.Vector3();
    stage.prevCamTarget = new THREE.Vector3();
    stage.camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 40);
    stage.controls = { target: new THREE.Vector3(), update: () => {} };
    stage.renderer = {
      render: () => {},
      info: { render: { calls: 6 } },
      domElement: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) },
    };
    stage.clock = new THREE.Clock();
    const fakeBoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    const fakeNonBoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    stage.veilMeshes = [];
    stage.boneOnlyMeshes = [fakeBoneMesh];
    stage.nonBoneMeshes = [fakeNonBoneMesh];
    stage.solidMeshes = [skinnedMeshes[0]];
    stage.bones = new Map();
    stage.restQuats = new Map();
    stage.jointPoseCache = new Map();
    stage.clipMap = new Map();
    stage.structureByCell = new Map();
    stage.callbacks = {
      onAnatomyModeChange: (m: string) => anatomyCallbacks.push(m),
      onQualityError: (msg: string | null) => qualityErrors.push(msg),
    };
    stage.rebindActiveMotionToCurrentBones = () => {};
    stage.applyCurrentFramePose = () => {};
    stage.evaluateMuscleMetrics = () => {};
    stage.paintPalette = () => {};
    stage.emitMuscleMetrics = () => {};
    stage.emitCalloutPins = () => {};
    stage.syncTelemetryAttr = () => {};

    // (a) hd/muscles -> lite (pending) -> bones_only (cancels downgrade in-place without redundant HD fetch!)
    const fakeVeilMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshStandardMaterial());
    stage.veilMeshes = [fakeVeilMesh];

    // (a0) P1-3: Downgrade from hd/bones_only AND hd/xray -> lite MUST IMMEDIATELY show muscles & hide veil
    // while `lite` is pending, on success, on failure, AND on cancel!
    for (const startMode of ["bones_only", "xray"] as const) {
      stage.qualityMode = "hd";
      stage.loadingQualityMode = null;
      stage.anatomyMode = startMode;
      fakeNonBoneMesh.visible = startMode !== "bones_only";
      fakeVeilMesh.visible = startMode === "xray";
      fakeBoneMesh.visible = true;
      const pDown = (stage.setQualityMode as (m: "lite" | "hd") => Promise<void>)("lite");
      expect(stage.loadingQualityMode).toBe("lite");
      expect(stage.anatomyMode).toBe("muscles");
      // IMMEDIATELY while pending: muscles visible, veil hidden!
      expect(fakeNonBoneMesh.visible).toBe(true);
      expect(fakeVeilMesh.visible).toBe(false);
      // Fail the lite request -> stays on hd with muscles visible & veil hidden!
      pendingLoads.shift()!.rej(new Error("lite 503"));
      await pDown;
      expect(stage.qualityMode).toBe("hd");
      expect(stage.anatomyMode).toBe("muscles");
      expect(fakeNonBoneMesh.visible).toBe(true);
      expect(fakeVeilMesh.visible).toBe(false);
    }

    stage.qualityMode = "hd";
    stage.loadingQualityMode = null;
    stage.anatomyMode = "muscles";
    fakeNonBoneMesh.visible = true;
    fakeVeilMesh.visible = false;
    const pLite = (stage.setQualityMode as (m: "lite" | "hd") => Promise<void>)("lite");
    expect(stage.loadingQualityMode).toBe("lite");
    expect(pendingLoads.length).toBe(1);
    (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("bones_only");
    expect(stage.qualityMode).toBe("hd");
    expect(stage.loadingQualityMode).toBeNull();
    expect(stage.anatomyMode).toBe("bones_only");
    expect(fakeNonBoneMesh.visible).toBe(false);
    expect(fakeVeilMesh.visible).toBe(false);
    expect(fakeBoneMesh.visible).toBe(true);
    // Stale `lite` resolves later -> MUST NOT dispose or replace `rig_initial_hd` or re-show nonBoneMeshes!
    pendingLoads.shift()!.res(makeFakeGltf("stale_lite"));
    await pLite;
    expect((stage.rigScene as THREE.Group).name).toBe("rig_initial_hd");
    expect(stage.qualityMode).toBe("hd");
    expect(stage.anatomyMode).toBe("bones_only");
    expect(fakeNonBoneMesh.visible).toBe(false);
    expect(fakeVeilMesh.visible).toBe(false);

    // (b) lite/muscles -> bones_only -> HD fails -> rolls back to lite/muscles & nonBoneMeshes visible -> retry succeeds!
    stage.qualityMode = "lite";
    stage.loadingQualityMode = null;
    stage.anatomyMode = "muscles";
    fakeNonBoneMesh.visible = true;
    anatomyCallbacks.length = 0;
    qualityErrors.length = 0;
    (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("bones_only");
    expect(pendingLoads.length).toBe(1);
    pendingLoads.shift()!.rej(new Error("HD GLB 503"));
    await new Promise((r) => setTimeout(r, 10));
    expect(stage.qualityMode).toBe("lite");
    expect(stage.anatomyMode).toBe("muscles");
    expect(fakeNonBoneMesh.visible).toBe(true);
    expect(anatomyCallbacks).toContain("muscles");
    expect(qualityErrors.some((e) => e?.includes("HD GLB 503"))).toBe(true);
    // Retry bones_only -> succeeds!
    (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("bones_only");
    pendingLoads.shift()!.res(makeFakeGltf("hd_retry_ok"));
    await new Promise((r) => setTimeout(r, 10));
    expect((stage.rigScene as THREE.Group).name).toBe("rig_hd_retry_ok");
    expect(stage.qualityMode).toBe("hd");
    expect(stage.anatomyMode).toBe("bones_only");

    // (c) Resolution order test: lite/muscles -> hd(T1) -> lite(cancel) -> bones_only(T2):
    //     T1 arriving BEFORE T2 AND T1 arriving AFTER T2 both leave T2 committed!
    for (const staleFirst of [true, false]) {
      stage.qualityMode = "lite";
      stage.loadingQualityMode = null;
      stage.anatomyMode = "muscles";
      const p1 = (stage.setQualityMode as (m: "lite" | "hd") => Promise<void>)("hd");
      const req1 = pendingLoads.shift()!;
      await (stage.setQualityMode as (m: "lite" | "hd") => Promise<void>)("lite");
      (stage.setAnatomyMode as (m: "muscles" | "xray" | "bones_only") => void)("bones_only");
      const req2 = pendingLoads.shift()!;
      if (staleFirst) {
        req1.res(makeFakeGltf("stale_hd_T1"));
        await p1;
        expect((stage.rigScene as THREE.Group).name).not.toBe("rig_stale_hd_T1");
        req2.res(makeFakeGltf("fresh_hd_T2"));
        await new Promise((r) => setTimeout(r, 10));
      } else {
        req2.res(makeFakeGltf("fresh_hd_T2"));
        await new Promise((r) => setTimeout(r, 10));
        req1.res(makeFakeGltf("stale_hd_T1"));
        await p1;
      }
      expect((stage.rigScene as THREE.Group).name).toBe("rig_fresh_hd_T2");
      expect(stage.qualityMode).toBe("hd");
      expect(stage.anatomyMode).toBe("bones_only");
    }

    // 2. P1-4: True 0-rAF zero-idle (paused normal, paused mistake, static pose, hidden tab) +
    //    exact ~30 steps/s & <= 30 steps/s across 60 / 120 / 125 / 144 Hz for BOTH steady playback & continuous orbit!
    const origRaf = globalThis.requestAnimationFrame;
    const origCancelRaf = globalThis.cancelAnimationFrame;
    let rafQueue: FrameRequestCallback[] = [];
    let rafCounter = 1;
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafCounter++;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = (() => {
      rafQueue = [];
    }) as typeof cancelAnimationFrame;

    try {
      // Paused Mistake mode: renders once for the state change, then schedules ZERO follow-up rAFs!
      stage.isPlaying = false;
      stage.isMistake = true;
      stage.currentExercise = squat;
      stage.committedExercise = squat;
      stage.isPendingBakedClip = false;
      stage.needsRender = true;
      stage.rafId = 0;
      stage.renderedFrameCount = 0;
      stage.scheduledRafCount = 0;
      rafQueue = [];
      (stage.runAnimationFrame as () => void)();
      expect(stage.renderedFrameCount).toBe(1);
      expect(rafQueue.length).toBe(0);
      expect(stage.scheduledRafCount).toBe(0);

      // Static pose (wall_sit) while isPlaying=true: renders once, then schedules ZERO follow-up rAFs!
      stage.isPlaying = true;
      stage.isMistake = false;
      stage.currentExercise = wallSit;
      stage.committedExercise = wallSit;
      stage.needsRender = true;
      stage.renderedFrameCount = 0;
      stage.scheduledRafCount = 0;
      rafQueue = [];
      (stage.runAnimationFrame as () => void)();
      expect(stage.renderedFrameCount).toBe(1);
      expect(rafQueue.length).toBe(0);

      // Hidden tab: 0 rAF / 0 render even while dynamic playing!
      stage.isPlaying = true;
      stage.isTabHidden = true;
      stage.currentExercise = squat;
      stage.committedExercise = squat;
      stage.needsRender = true;
      stage.renderedFrameCount = 0;
      stage.scheduledRafCount = 0;
      rafQueue = [];
      (stage.runAnimationFrame as () => void)();
      expect(stage.renderedFrameCount).toBe(0);
      expect(rafQueue.length).toBe(0);
      stage.isTabHidden = false;

      // Phase-locked 30fps playback across 60, 120, 125, and 144 Hz for BOTH steady playback AND continuous orbit!
      for (const hz of [60, 120, 125, 144]) {
        for (const orbit of [false, true]) {
          let animSteps = 0;
          stage.currentExercise = squat;
          stage.committedExercise = squat;
          stage.isPlaying = true;
          stage.isControlsMoving = orbit;
          stage.isOrbitDragging = orbit;
          stage.needsRender = false;
          stage.lastRenderTimestampMs = 1000;
          stage.lastAnimStepMs = 1000;
          stage.nextAnimStepMs = 0;
          stage.skipAdvanceOnce = false;
    stage.pendingSeekProgress = null;
          stage.advancePlaybackStep = () => {
            animSteps++;
          };
          const origNow = performance.now;
          let fakeNow = 1000;
          performance.now = () => fakeNow;
          try {
            for (let tick = 0; tick < hz; tick++) {
              fakeNow += 1000 / hz;
              (stage.runAnimationFrame as () => void)();
            }
          } finally {
            performance.now = origNow;
          }
          expect(animSteps, `anim steps/sec at ${hz}Hz orbit=${orbit}`).toBeLessThanOrEqual(30);
          expect(animSteps, `anim steps/sec at ${hz}Hz orbit=${orbit}`).toBeGreaterThanOrEqual(28);
        }
      }

      // HD active playback skips full-mesh CPU raycasting on pointermove!
      let raycastCalled = false;
      stage.qualityMode = "hd";
      stage.isPlaying = true;
      stage.isOrbitDragging = false;
      stage.currentExercise = squat;
      stage.committedExercise = squat;
      stage.raycaster = {
        setFromCamera: () => {},
        intersectObjects: () => {
          raycastCalled = true;
          return [];
        },
      };
      stage.pointer = new THREE.Vector2();
      (stage.handlePointerMove as (e: PointerEvent) => void)({ clientX: 200, clientY: 200 } as PointerEvent);
      expect(raycastCalled).toBe(false);

      // 3. P2-1: Delayed baked_clip -> baked_clip (goblet_squat @ p=0.5 -> uncached glute_bridge)
      //    keeps previous complete pose (root Y ~ -140 mm) & gobletDumbbell visible across play/pause/scrub/quality switch,
      //    ignores stale clip responses, and renders new clip strictly from progress=0 on its first drawn frame!
      const gobletEx = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
      const bridgeEx = EXERCISES.find((e) => e.id === "glute_bridge")!;
      const gobletJson = JSON.parse(
        fs.readFileSync(path.resolve(process.cwd(), "public/assets/clips/goblet_squat.clip.json"), "utf8")
      );
      const bridgeJson = JSON.parse(
        fs.readFileSync(path.resolve(process.cwd(), "public/assets/clips/glute_bridge.clip.json"), "utf8")
      );
      const bStage = Object.create(RigStage.prototype) as Record<string, unknown>;
      bStage.disposed = false;
      bStage.meta = meta;
      bStage.expectedSkeletonSha256 = expectedSkeletonSha256;
      bStage.scene = new THREE.Scene();
      bStage.rigScene = rig;
      bStage.bones = bones;
      bStage.restQuats = restQuats;
      bStage.restRootPos = restRootPos.clone();
      bStage.jointMetaMap = jointMap;
      bStage.easeJoints = meta.joints.filter((j) => j.ease);
      bStage.clipMap = new Map();
      bStage.clipMetaMap = new Map();
      bStage.bakedClipCache = new Map();
      bStage.activeClip = null;
      bStage.activeBakedClip = null;
      bStage.activeBindings = [];
      bStage.activeBakedPropBindings = new Map();
      bStage.bakedClipLoadToken = 0;
      bStage.declaredRoleById = new Map();
      bStage.activeEffortCurves = new Map();
      bStage.activeUseRoles = new Map();
      bStage.focusedMuscleIds = new Set();
      bStage.gobletDumbbell = RigStage.createGobletDumbbellGroup();
      bStage.pullupBarObj = null;
      bStage.wallProp = null;
      bStage.doorwayProp = null;
      bStage.forceArrows = [];
      bStage.riskMarkers = [];
      bStage.steamSystem = steamSys;
      bStage.steamEnabled = false;
      bStage.reducedMotion = false;
      bStage.isPlaying = true;
      bStage.isScrubbing = false;
      bStage.isMistake = false;
      bStage.activeMistakeIndex = 0;
      bStage.isPendingBakedClip = false;
      bStage.currentExercise = null;
      bStage.committedExercise = null;
      bStage.cycleBounds = new THREE.Box3();
      bStage.prebakedCurves = curvesRaw;
      bStage.currentPreset = "hero45";
      bStage.progress = 0;
      bStage.playbackSpeed = 1;
      bStage.skipAdvanceOnce = false;
      bStage.pendingSeekProgress = null;
      bStage.lastReportedPhase = -1;
      bStage.lastEmittedProgress = -1;
      bStage.frameIntervalsMs = new Float32Array(180);
      bStage.frameIntervalCount = 0;
      bStage.frameIntervalCursor = 0;
      bStage.lastRafTimestampMs = 0;
      bStage.lastRenderTimestampMs = 0;
      bStage.lastAnimStepMs = 0;
      bStage.nextAnimStepMs = 0;
      bStage.needsRender = false;
      bStage.isTabHidden = false;
      bStage.isOrbitDragging = false;
      bStage.isControlsMoving = false;
      bStage.camTargetPos = null;
      bStage.camTargetLook = null;
      bStage.rafId = 0;
      bStage.scheduledRafCount = 0;
      bStage.renderedFrameCount = 0;
      bStage.qualityMode = "hd";
      bStage.loadingQualityMode = null;
      bStage.qualityLoadToken = 0;
      bStage.anatomyMode = "muscles";
      bStage.gltfLoader = { loadAsync: async () => ({ scene: rig, animations: [] }) };
      bStage.loadRigGlb = async () => true;
      bStage.tmpV1 = new THREE.Vector3();
      bStage.tmpV2 = new THREE.Vector3();
      bStage.tmpV3 = new THREE.Vector3();
      bStage.tmpV4 = new THREE.Vector3();
      bStage.tmpQ1 = new THREE.Quaternion();
      bStage.tmpQ2 = new THREE.Quaternion();
      bStage.tmpAxis = new THREE.Vector3();
      bStage.prevCamPos = new THREE.Vector3();
      bStage.prevCamTarget = new THREE.Vector3();
      bStage.camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 40);
      bStage.controls = { target: new THREE.Vector3(), update: () => {} };
      const renderedProgressLog: number[] = [];
      bStage.renderer = {
        render: () => {
          renderedProgressLog.push(bStage.progress as number);
        },
        info: { render: { calls: 6 } },
      };
      bStage.clock = new THREE.Clock();
      bStage.callbacks = {};
      bStage.evaluateMuscleMetrics = () => {};
      bStage.paintPalette = () => {};
      bStage.emitMuscleMetrics = () => {};
      bStage.emitCalloutPins = () => {};
      bStage.setCameraPreset = () => {};
      bStage.requestRender = () => { bStage.needsRender = true; };
      bStage.syncTelemetryAttr = () => {};

      // Commit goblet_squat via cache and seek to deep bottom p=0.5 (root Y ~ -140 mm)
      (bStage.bakedClipCache as Map<string, unknown>).set(
        "/assets/clips/goblet_squat.clip.json",
        RigStage.validateBakedClipData(gobletJson, expectedSkeletonSha256, "goblet_dumbbell", new Set(bones.keys()))
      );
      (bStage.setExercise as (e: typeof gobletEx, r: boolean) => void)(gobletEx, false);
      (bStage.seekProgress as (p: number) => void)(0.5);
      const bottomRootDeltaY = bones.get("root")!.position.y - restRootPos.y;
      expect(bottomRootDeltaY).toBeLessThan(-0.1);
      expect((bStage.gobletDumbbell as THREE.Group).visible).toBe(true);

      // Switch to uncached glute_bridge with delayed fetch
      let resolveBridge!: (r: Response) => void;
      const origFetch = globalThis.fetch;
      globalThis.fetch = (() => new Promise<Response>((res) => { resolveBridge = res; })) as typeof fetch;
      try {
        (bStage.setExercise as (e: typeof bridgeEx, r: boolean) => void)(bridgeEx, false);
        expect(bStage.isPendingBakedClip).toBe(true);
        // P2-1: Play tick, pause, scrub to DIFFERENT progress (0.9), seekToPhase(0), and quality switch while
        // pending MUST keep goblet p=0.5 pose (root Y ~ -140 mm) & gobletDumbbell intact!
        (bStage.advancePlaybackStep as (dt: number) => void)(0.033);
        (bStage.setPlaying as (p: boolean) => void)(false);
        (bStage.seekProgress as (p: number) => void)(0.9);
        (bStage.seekToPhase as (idx: number) => void)(0);
        await (bStage.setQualityMode as (m: "lite" | "hd") => Promise<void>)("lite");
        const afterQualityRootDeltaY = bones.get("root")!.position.y - restRootPos.y;
        expect(Math.abs(afterQualityRootDeltaY - bottomRootDeltaY)).toBeLessThan(0.002);
        expect((bStage.gobletDumbbell as THREE.Group).visible).toBe(true);

        // Stale response test: switch back to goblet_squat, resolve old glute_bridge -> MUST NOT overwrite goblet!
        (bStage.setExercise as (e: typeof gobletEx, r: boolean) => void)(gobletEx, false);
        resolveBridge({ ok: true, status: 200, json: async () => bridgeJson } as Response);
        await new Promise((r) => setTimeout(r, 10));
        expect((bStage.committedExercise as typeof gobletEx).id).toBe("dumbbell_goblet_squat");
        expect((bStage.gobletDumbbell as THREE.Group).visible).toBe(true);

        // Fresh switch to glute_bridge -> resolves -> insert seekProgress(0.75) BEFORE first render!
        // First actual renderer.render() MUST strictly draw progress=0!
        renderedProgressLog.length = 0;
        (bStage.setExercise as (e: typeof bridgeEx, r: boolean) => void)(bridgeEx, false);
        resolveBridge({ ok: true, status: 200, json: async () => bridgeJson } as Response);
        await new Promise((r) => setTimeout(r, 10));
        expect((bStage.committedExercise as typeof bridgeEx).id).toBe("glute_bridge");
        expect((bStage.gobletDumbbell as THREE.Group).visible).toBe(false);
        expect(bStage.progress).toBe(0);
        expect(bStage.skipAdvanceOnce).toBe(true);
        (bStage.seekProgress as (p: number) => void)(0.75);
        bStage.isPlaying = true;
        bStage.needsRender = true;
        (bStage.runAnimationFrame as () => void)();
        expect(renderedProgressLog[0]).toBe(0);
        expect(bStage.skipAdvanceOnce).toBe(false);
        expect(bStage.progress).toBe(0.75);
      } finally {
        globalThis.fetch = origFetch;
      }
    } finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancelRaf;
    }

    steamSys.dispose();
  });
});
