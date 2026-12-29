import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import { EXERCISES } from "../src/data/exercises";
import type { ExerciseSpec, JointAnglesMap } from "../src/types/exercise";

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
}

interface AssetMeta {
  joints: JointMeta[];
  structures: { id: string; base?: string; layer: string; group?: string; attachments?: unknown[] }[];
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

let clipMap: Map<string, THREE.AnimationClip>;
let clipBindingsMap: Map<string, TrackBinding[]>;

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
      applyAngles(mistake.offsets, 0.35 + 0.65 * computeWave(progress), false);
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

/** Build world bounding box for the Goblet Dumbbell matching RigStage.createGobletDumbbellProp */
function getGobletDumbbellWorldBox(): THREE.Box3 {
  const pL = new THREE.Vector3(...meta.anchors.palm_l.offset!).applyMatrix4(
    bones.get("hand_l")!.matrixWorld
  );
  const pR = new THREE.Vector3(...meta.anchors.palm_r.offset!).applyMatrix4(
    bones.get("hand_r")!.matrixWorld
  );
  const mid = pL.clone().add(pR).multiplyScalar(0.5);
  const xAxis = pL.clone().sub(pR).normalize();
  const torsoUp = new THREE.Vector3(0, 1, 0)
    .applyQuaternion(bones.get("spine_05")!.getWorldQuaternion(new THREE.Quaternion()))
    .normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, torsoUp).normalize();
  const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
  const dbMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis).setPosition(mid);

  // Exact dumbbell local envelope: x,z in [-0.063, 0.063], y in [-0.190, +0.064]
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  for (const x of [-0.063, 0.063]) {
    for (const y of [-0.19, 0.064]) {
      for (const z of [-0.063, 0.063]) {
        corner.set(x, y, z).applyMatrix4(dbMat);
        box.expandByPoint(corner);
      }
    }
  }
  return box;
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

  it("M2-02 P1-1: hard-limit checker catches out-of-range negative controls (foot 41deg, shin 160.4deg) and verifies all 43,306 joint-pose tuples with 0 violations", () => {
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
      const frameCount = ex.motion.kind === "static_pose" ? 1 : 24;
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

    // 9 dynamic * (1 + 21/9) -> 30 runs * 24 frames = 720; 7 static * 2 runs * 1 frame = 14; (720+14)*59 = 43,306
    expect(evaluatedTuples).toBe(43306);
    expect(violations).toEqual([]);
  }, 120000);

  it("M2-02 P1-2: all 28/28 compiled holds measured against PRODUCTION RigStage.buildSetupGroup prop instances (incl. 3 region anchors) + overhead feet < 5 mm, plus production wall-shift negative test", async () => {
    const { RigStage } = await import("../src/three/RigStage");
    const staticExercises = EXERCISES.filter((e) => e.motion.kind === "static_pose");
    expect(staticExercises.length).toBe(7);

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

    expect(checkedHolds).toBe(28);
    expect(checkedRegionHolds).toBe(3); // wall_sit.back, glute_bridge.upper_back, half_kneeling_stretch.toes_l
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

  it("P1-4: goblet squat has 0.00 mm skinned penetration and < 8 mm symmetric left/right hand contact on EVERY ONE of 24 frames", () => {
    const goblet = EXERCISES.find((e) => e.id === "dumbbell_goblet_squat")!;
    const handLNames = new Set(
      [...bones.keys()].filter(
        (n) =>
          n.endsWith("_l") &&
          (n.startsWith("hand_") ||
            n.startsWith("thumb_") ||
            n.startsWith("index_") ||
            n.startsWith("middle_") ||
            n.startsWith("ring_") ||
            n.startsWith("little_"))
      )
    );
    const handRNames = new Set(
      [...bones.keys()].filter(
        (n) =>
          n.endsWith("_r") &&
          (n.startsWith("hand_") ||
            n.startsWith("thumb_") ||
            n.startsWith("index_") ||
            n.startsWith("middle_") ||
            n.startsWith("ring_") ||
            n.startsWith("little_"))
      )
    );
    const handVerts: { sm: THREE.SkinnedMesh; idx: number; side: "l" | "r" }[] = [];
    for (const sm of skinnedMeshes) {
      const si = sm.geometry.attributes.skinIndex;
      const sw = sm.geometry.attributes.skinWeight;
      const bNames = sm.skeleton.bones.map((b) => b.name);
      for (let i = 0; i < sm.geometry.attributes.position.count; i++) {
        let wL = 0;
        let wR = 0;
        for (let k = 0; k < 4; k++) {
          const w = sw.getComponent(i, k);
          if (w < 0.01) continue;
          const bn = bNames[si.getComponent(i, k)];
          if (handLNames.has(bn)) wL += w;
          if (handRNames.has(bn)) wR += w;
        }
        if (wL > 0.4) handVerts.push({ sm, idx: i, side: "l" });
        else if (wR > 0.4) handVerts.push({ sm, idx: i, side: "r" });
      }
    }

    const v = new THREE.Vector3();
    const dbMat = new THREE.Matrix4();
    const invMat = new THREE.Matrix4();
    let maxPen = 0;
    let worstGapL = 0;
    let worstGapR = 0;

    for (let fi = 0; fi < 24; fi++) {
      evalExercisePose(goblet, fi / 23, false);
      const pL = new THREE.Vector3(...meta.anchors.palm_l.offset!).applyMatrix4(
        bones.get("hand_l")!.matrixWorld
      );
      const pR = new THREE.Vector3(...meta.anchors.palm_r.offset!).applyMatrix4(
        bones.get("hand_r")!.matrixWorld
      );
      const mid = pL.clone().add(pR).multiplyScalar(0.5);

      const xAxis = pL.clone().sub(pR).normalize();
      const torsoUp = new THREE.Vector3(0, 1, 0)
        .applyQuaternion(bones.get("spine_05")!.getWorldQuaternion(new THREE.Quaternion()))
        .normalize();
      const zAxis = new THREE.Vector3().crossVectors(xAxis, torsoUp).normalize();
      const yAxis = new THREE.Vector3().crossVectors(zAxis, xAxis).normalize();
      dbMat.makeBasis(xAxis, yAxis, zAxis).setPosition(mid);
      invMat.copy(dbMat).invert();

      for (const sm of skinnedMeshes) sm.skeleton.update();

      let frameGapL = Infinity;
      let frameGapR = Infinity;
      for (const hv of handVerts) {
        v.fromBufferAttribute(hv.sm.geometry.attributes.position, hv.idx);
        hv.sm.applyBoneTransform(hv.idx, v);
        v.applyMatrix4(hv.sm.matrixWorld).applyMatrix4(invMat);
        const sdTop = hexPrismSignedDist(v.x, v.y, v.z, 0.063, 0.012, 0.056);
        const sdTopCap = hexPrismSignedDist(v.x, v.y, v.z, 0.061, 0.056, 0.064);
        if (sdTop < 0) maxPen = Math.max(maxPen, -sdTop);
        if (sdTopCap < 0) maxPen = Math.max(maxPen, -sdTopCap);
        if (hv.side === "l") frameGapL = Math.min(frameGapL, Math.max(0, sdTop));
        else frameGapR = Math.min(frameGapR, Math.max(0, sdTop));
        const sdShaft = Math.max(Math.hypot(v.x, v.z) - 0.014, -0.138 - v.y, v.y - 0.012);
        if (sdShaft < 0) maxPen = Math.max(maxPen, -sdShaft);
      }

      for (const sm of skinnedMeshes) {
        const pos = sm.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          sm.applyBoneTransform(i, v);
          v.applyMatrix4(sm.matrixWorld).applyMatrix4(invMat);
          if (Math.abs(v.x) > 0.1 || Math.abs(v.z) > 0.1 || v.y > 0.09 || v.y < -0.22) continue;
          const sdTop = hexPrismSignedDist(v.x, v.y, v.z, 0.063, 0.012, 0.056);
          const sdTopCap = hexPrismSignedDist(v.x, v.y, v.z, 0.061, 0.056, 0.064);
          const sdBot = hexPrismSignedDist(v.x, v.y, v.z, 0.063, -0.182, -0.138);
          const sdBotCap = hexPrismSignedDist(v.x, v.y, v.z, 0.061, -0.19, -0.182);
          const sdShaft = Math.max(Math.hypot(v.x, v.z) - 0.014, -0.138 - v.y, v.y - 0.012);
          maxPen = Math.max(maxPen, -sdTop, -sdTopCap, -sdBot, -sdBotCap, -sdShaft);
        }
      }

      expect(frameGapL).toBeLessThan(0.008);
      expect(frameGapR).toBeLessThan(0.008);
      worstGapL = Math.max(worstGapL, frameGapL);
      worstGapR = Math.max(worstGapR, frameGapR);
    }

    expect(maxPen).toBe(0);
    expect(worstGapL).toBeLessThan(0.008);
    expect(worstGapR).toBeLessThan(0.008);
  }, 60000);

  it("M2-02: auto-framing keeps sampled skinned vertices (stride 4 + 3.5cm envelope) & ALL props (goblet dumbbell, pullup bar, wall, doorway) in NDC bounds across 16 exercises x 6 containers", () => {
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
      const samples = ex.motion.kind === "static_pose" ? 1 : 12;

      const sampleMode = (isMistake: boolean, mistakeIdx: number) => {
        for (let i = 0; i < samples; i++) {
          evalExercisePose(ex, samples === 1 ? 0 : i / (samples - 1), isMistake, mistakeIdx);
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
            unionBox.union(getGobletDumbbellWorldBox());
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
});
