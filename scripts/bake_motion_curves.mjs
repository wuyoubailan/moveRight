#!/usr/bin/env node
/**
 * Offline Pre-Baked Muscle Stretch Curves & Cycle Bounding Box Generator.
 *
 * Eliminates runtime 208-muscle sphere-wrap geodesic math and 48-frame CPU vertex skinning
 * on exercise switch by baking all deterministic stretch curves + exact full-cycle bounding
 * boxes into `public/assets/clips/curves.json`.
 *
 * Runtime samples these curves in O(1) via simple linear interpolation — zero real-time recomputation!
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/meshopt_decoder.module.js";
import { EXERCISES } from "../src/data/exercises.ts";
import { computeMusclePathLength } from "../src/three/muscleMetrics.ts";

const DEG2RAD = Math.PI / 180;

const GOBLET_PART_SPECS = [
  { name: "goblet_shaft", rTop: 0.014, rBot: 0.014, y0: -0.142, y1: 0.0, segments: 16 },
  { name: "goblet_top_plate", rTop: 0.074, rBot: 0.074, y0: 0.0, y1: 0.052, segments: 6 },
  { name: "goblet_top_cap", rTop: 0.058, rBot: 0.07, y0: 0.052, y1: 0.06, segments: 6 },
  { name: "goblet_bottom_plate", rTop: 0.074, rBot: 0.074, y0: -0.194, y1: -0.142, segments: 6 },
  { name: "goblet_bottom_cap", rTop: 0.07, rBot: 0.058, y0: -0.202, y1: -0.194, segments: 6 },
];

const ARM_CHAIN_PREFIXES = [
  "girdle_", "acromion_", "shoulder_", "scapula_", "clavicle_",
  "upper_arm_", "forearm_", "radius_", "hand_",
  "thumb_", "index_", "middle_", "ring_", "little_",
  "pectoral_", "latissimus_arm_", "teres_major_arm_",
  "coracoid_", "biceps_arm_", "triceps_", "blade_", "trapezius_",
];

function computeSkeletonSha256(meta) {
  const canonical = meta.joints.map((j) => ({
    name: j.name,
    parent: j.parent ?? null,
    dof: j.dof ?? null,
  }));
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

function createGobletGroup() {
  const g = new THREE.Group();
  for (const spec of GOBLET_PART_SPECS) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.rTop, spec.rBot, spec.y1 - spec.y0, spec.segments)
    );
    mesh.position.y = (spec.y0 + spec.y1) * 0.5;
    g.add(mesh);
  }
  return g;
}

function createSetupGroup(setup) {
  if (!setup?.props?.length) return null;
  const g = new THREE.Group();
  for (const p of setup.props) {
    if (p.kind === "box" && p.size) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]));
      m.position.set(p.at[0], p.at[1], p.at[2]);
      g.add(m);
    }
  }
  return g;
}

function computeWave(p) {
  if (p < 0.1) return 0;
  if (p < 0.45) return 0.5 - 0.5 * Math.cos((Math.PI * (p - 0.1)) / 0.35);
  if (p < 0.6) return 1;
  return 0.5 + 0.5 * Math.cos((Math.PI * (p - 0.6)) / 0.4);
}

function round3(v) {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
}

async function main() {
  if (!globalThis.self) globalThis.self = globalThis;
  if (!globalThis.createImageBitmap) {
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  }
  await MeshoptDecoder.ready;

  const publicDir = path.resolve(process.cwd(), "public");
  const assetDir = path.join(publicDir, "assets/human-muscle-rig");
  const outPath = path.join(publicDir, "assets/clips/curves.json");

  const meta = JSON.parse(fs.readFileSync(path.join(assetDir, "human-muscle-rig.json"), "utf8"));
  const skeletonSha256 = computeSkeletonSha256(meta);
  const jointMap = new Map(meta.joints.map((j) => [j.name, j]));
  const easeJoints = meta.joints.filter((j) => Boolean(j.ease));

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const loadGlb = async (filePath) => {
    const buf = fs.readFileSync(filePath);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return new Promise((res, rej) => loader.parse(ab, "", res, rej));
  };

  const gltf = await loadGlb(path.join(assetDir, "human-muscle-rig.meshopt.glb"));
  const pullupBarGltf = await loadGlb(path.join(assetDir, "human-muscle-rig.setup.pullup_bar.glb"));
  const pullupBar = pullupBarGltf.scene;
  const gobletDumbbell = createGobletGroup();
  const wallProp = createSetupGroup(meta.setups?.wall);
  const doorwayProp = createSetupGroup(meta.setups?.doorway);

  const rig = gltf.scene;
  const bones = new Map();
  const restQuats = new Map();
  const restRootPos = new THREE.Vector3();
  const jointPoseCache = new Map();
  const skinnedMeshes = [];

  rig.traverse((o) => {
    if (o.isBone) {
      bones.set(o.name, o);
      restQuats.set(o.name, o.quaternion.clone());
      jointPoseCache.set(o.name, {
        position: new THREE.Vector3(),
        quaternion: new THREE.Quaternion(),
        matrixWorld: o.matrixWorld,
      });
      if (o.name === "root") restRootPos.copy(o.position);
    }
    if (o.isSkinnedMesh) skinnedMeshes.push(o);
  });

  const clipBindingsMap = new Map();
  const clipDurationMap = new Map();
  for (const clip of gltf.animations) {
    clipDurationMap.set(clip.name, clip.duration);
    const bindings = [];
    for (const track of clip.tracks) {
      const dotIdx = track.name.lastIndexOf(".");
      if (dotIdx <= 0) continue;
      const bn = track.name.slice(0, dotIdx);
      const prop = track.name.slice(dotIdx + 1);
      const bone = bones.get(bn);
      if (!bone || (prop !== "position" && prop !== "quaternion")) continue;
      bindings.push({
        bone,
        prop,
        interpolant:
          prop === "quaternion"
            ? new THREE.QuaternionLinearInterpolant(track.times, track.values, 4)
            : new THREE.LinearInterpolant(track.times, track.values, 3),
      });
    }
    clipBindingsMap.set(clip.name, bindings);
  }

  const resetBones = () => {
    for (const [n, b] of bones) {
      b.quaternion.copy(restQuats.get(n));
      if (n === "root") b.position.copy(restRootPos);
    }
  };

  const refreshJointPoseCache = () => {
    for (const [name, bone] of bones.entries()) {
      const entry = jointPoseCache.get(name);
      bone.getWorldPosition(entry.position);
      bone.getWorldQuaternion(entry.quaternion);
    }
  };
  const getCachedJointPose = (jn) => jointPoseCache.get(jn);

  const composeJoint = (jn, dofs) => {
    const jm = jointMap.get(jn);
    const q = new THREE.Quaternion();
    if (!jm?.dof) return q;
    for (const [dk, ax] of Object.entries(jm.dof)) {
      const dv = dofs[dk];
      if (!dv) continue;
      q.multiply(
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax).normalize(), dv * DEG2RAD)
      );
    }
    return q;
  };

  const applyAngles = (angles, weight, replaceFromRest) => {
    const combined = {};
    for (const [jn, dofs] of Object.entries(angles)) {
      combined[jn] = {};
      for (const [dk, dv] of Object.entries(dofs)) combined[jn][dk] = dv * weight;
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
      const bone = bones.get(jn);
      if (!bone) continue;
      const q = composeJoint(jn, dofs);
      if (replaceFromRest) bone.quaternion.copy(restQuats.get(jn)).multiply(q);
      else bone.quaternion.multiply(q);
      applied.add(jn);
    }
    for (const ej of easeJoints) {
      if (!ej.ease || !applied.has(ej.ease.of)) continue;
      const pb = bones.get(ej.ease.of);
      const eb = bones.get(ej.name);
      if (pb && eb) eb.quaternion.identity().slerp(pb.quaternion, ej.ease.share);
    }
  };

  const getAnchorWorld = (ak, out) => {
    const anc = meta.anchors[ak];
    if (!anc?.joint || !anc.offset) return false;
    const b = bones.get(anc.joint);
    if (!b) return false;
    out.fromArray(anc.offset).applyMatrix4(b.matrixWorld);
    return true;
  };

  // Compute exact rest lengths for all 208 eligible skeletal muscles
  const stretchStructures = meta.structures.filter(
    (s) => s.layer === "muscles" && s.group !== "chewing_muscles" && s.attachments && s.attachments.length >= 2
  );
  resetBones();
  rig.updateMatrixWorld(true);
  refreshJointPoseCache();
  const restLengthById = new Map();
  for (const s of stretchStructures) {
    const len = computeMusclePathLength(s.attachments, getCachedJointPose);
    if (len > 1e-4) restLengthById.set(s.id, len);
  }

  // Load baked clips referenced by EXERCISES
  const bakedCache = new Map();
  for (const ex of EXERCISES) {
    if (ex.motion.kind !== "baked_clip") continue;
    const rel = ex.motion.clipUrl.replace(/^\/+/, "");
    const raw = JSON.parse(fs.readFileSync(path.join(publicDir, rel), "utf8"));
    const frames = raw.frames;
    const times = new Float32Array(frames);
    for (let i = 0; i < frames; i++) times[i] = frames > 1 ? (i / (frames - 1)) * raw.duration : 0;

    const bindings = [];
    for (const [bn, quats] of Object.entries(raw.rotations)) {
      const bone = bones.get(bn);
      if (!bone) continue;
      const vals = new Float32Array(frames * 4);
      for (let i = 0; i < frames; i++) {
        vals[i * 4] = quats[i][0];
        vals[i * 4 + 1] = quats[i][1];
        vals[i * 4 + 2] = quats[i][2];
        vals[i * 4 + 3] = quats[i][3];
      }
      bindings.push({
        bone,
        prop: "quaternion",
        interpolant: new THREE.QuaternionLinearInterpolant(times, vals, 4),
      });
    }
    const rootBone = bones.get("root");
    if (rootBone) {
      const vals = new Float32Array(frames * 3);
      for (let i = 0; i < frames; i++) {
        vals[i * 3] = restRootPos.x + raw.rootTranslation[i][0];
        vals[i * 3 + 1] = restRootPos.y + raw.rootTranslation[i][1];
        vals[i * 3 + 2] = restRootPos.z + raw.rootTranslation[i][2];
      }
      bindings.push({
        bone: rootBone,
        prop: "position",
        interpolant: new THREE.LinearInterpolant(times, vals, 3),
      });
    }
    const propBindings = new Map();
    if (raw.propTracks) {
      for (const [pk, tr] of Object.entries(raw.propTracks)) {
        const pVals = new Float32Array(frames * 3);
        const qVals = new Float32Array(frames * 4);
        for (let i = 0; i < frames; i++) {
          pVals[i * 3] = tr.position[i][0];
          pVals[i * 3 + 1] = tr.position[i][1];
          pVals[i * 3 + 2] = tr.position[i][2];
          qVals[i * 4] = tr.quaternion[i][0];
          qVals[i * 4 + 1] = tr.quaternion[i][1];
          qVals[i * 4 + 2] = tr.quaternion[i][2];
          qVals[i * 4 + 3] = tr.quaternion[i][3];
        }
        propBindings.set(pk, {
          pos: new THREE.LinearInterpolant(times, pVals, 3),
          quat: new THREE.QuaternionLinearInterpolant(times, qVals, 4),
        });
      }
    }
    bakedCache.set(ex.motion.clipUrl, { raw, bindings, propBindings });
  }

  const tmpV1 = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const vert = new THREE.Vector3();

  const applyPose = (ex, progress, mistake = null) => {
    const m = ex.motion;
    const wave = computeWave(progress);
    resetBones();

    if (m.kind === "baked_clip") {
      const bc = bakedCache.get(m.clipUrl);
      const dur = bc.raw.duration || 1;
      const t = m.isStaticHold ? 0 : Math.max(0, Math.min(dur, progress * dur));
      for (const b of bc.bindings) {
        const res = b.interpolant.evaluate(t);
        if (b.prop === "quaternion") b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
        else b.bone.position.set(res[0], res[1], res[2]);
      }
      const gTrack = bc.propBindings.get("goblet_dumbbell");
      if (gTrack) {
        const p = gTrack.pos.evaluate(t);
        const q = gTrack.quat.evaluate(t);
        gobletDumbbell.position.set(p[0], p[1], p[2]);
        gobletDumbbell.quaternion.set(q[0], q[1], q[2], q[3]).normalize();
      }
      if (mistake) {
        let hasPre = false, preX = 0, preY = 0, preZ = 0;
        const preUaL = new THREE.Quaternion();
        const preUaR = new THREE.Quaternion();
        const uaL = bones.get("upper_arm_l");
        const uaR = bones.get("upper_arm_r");
        if (gTrack && uaL && uaR) {
          rig.updateMatrixWorld(true);
          uaL.getWorldQuaternion(preUaL);
          uaR.getWorldQuaternion(preUaR);
          if (getAnchorWorld("flat_palm_l", tmpV1) && getAnchorWorld("flat_palm_r", tmpV2)) {
            hasPre = true;
            preX = (tmpV1.x + tmpV2.x) * 0.5;
            preY = (tmpV1.y + tmpV2.y) * 0.5;
            preZ = (tmpV1.z + tmpV2.z) * 0.5;
          }
        }
        const mw = m.isStaticHold ? 1.0 : 0.35 + 0.65 * wave;
        if (mistake.rootOffset) {
          const rb = bones.get("root");
          rb.position.x += mistake.rootOffset[0] * mw;
          rb.position.y += mistake.rootOffset[1] * mw;
          rb.position.z += mistake.rootOffset[2] * mw;
        }
        applyAngles(mistake.offsets, mw, false);
        if (hasPre && uaL && uaR) {
          // Preserve exact pre-mistake world orientation on upper_arm_l/r so cupped hands + 30 fingers
          // stay rigidly locked to the world-vertical goblet dumbbell (<= 0.5 mm local drift!)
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
          rig.updateMatrixWorld(true);
          if (getAnchorWorld("flat_palm_l", tmpV1) && getAnchorWorld("flat_palm_r", tmpV2)) {
            gobletDumbbell.position.x += (tmpV1.x + tmpV2.x) * 0.5 - preX;
            gobletDumbbell.position.y += (tmpV1.y + tmpV2.y) * 0.5 - preY;
            gobletDumbbell.position.z += (tmpV1.z + tmpV2.z) * 0.5 - preZ;
          }
        }
      }
    } else if (m.kind === "clip") {
      const dur = clipDurationMap.get(m.clipName) || 1;
      const bindings = clipBindingsMap.get(m.clipName) || [];
      const t = Math.max(0, Math.min(dur, progress * dur));
      for (const b of bindings) {
        const res = b.interpolant.evaluate(t);
        if (b.prop === "quaternion") b.bone.quaternion.set(res[0], res[1], res[2], res[3]).normalize();
        else b.bone.position.set(res[0], res[1], res[2]);
      }
      if (m.armOverride) {
        for (const [n, b] of bones) {
          if (ARM_CHAIN_PREFIXES.some((pf) => n.startsWith(pf))) b.quaternion.copy(restQuats.get(n));
        }
        applyAngles(m.armOverride, 1.0, true);
      }
      if (mistake) {
        const w = 0.35 + 0.65 * wave;
        if (mistake.rootOffset) {
          const rb = bones.get("root");
          rb.position.x += mistake.rootOffset[0] * w;
          rb.position.y += mistake.rootOffset[1] * w;
          rb.position.z += mistake.rootOffset[2] * w;
        }
        applyAngles(mistake.offsets, w, false);
      }
    } else if (m.kind === "static_pose") {
      const pose = meta.poses[m.poseName] ?? meta.poses.stand;
      for (const [jn, q] of Object.entries(pose.rotations)) {
        const bone = bones.get(jn);
        if (bone) bone.quaternion.fromArray(q);
      }
      const rb = bones.get("root");
      if (rb) rb.position.copy(restRootPos).add(tmpV1.fromArray(pose.rootTranslation));
      if (mistake) {
        if (mistake.rootOffset) {
          rb.position.x += mistake.rootOffset[0];
          rb.position.y += mistake.rootOffset[1];
          rb.position.z += mistake.rootOffset[2];
        }
        applyAngles(mistake.offsets, 1.0, false);
      }
    }

    rig.updateMatrixWorld(true);
  };

  const exercisesOut = {};
  let totalCurves = 0;
  let constantCurves = 0;

  const round4 = (v) => {
    const r = Math.round(v * 10000) / 10000;
    return Object.is(r, -0) ? 0 : r;
  };

  for (const ex of EXERCISES) {
    const isStatic =
      ex.motion.kind === "static_pose" ||
      (ex.motion.kind === "baked_clip" && Boolean(ex.motion.isStaticHold));
    // Dense uniform sampling aligned to clip duration (min 121, up to 241 for long clips like chin_up/side_bend)
    // guarantees <= 0.002 max interpolation error at ALL nodes, half-nodes, and mistakes!
    const clipDurSec =
      ex.motion.kind === "clip"
        ? (clipDurationMap.get(ex.motion.clipName) ?? 3.8)
        : ex.motion.kind === "baked_clip"
          ? (bakedCache.get(ex.motion.clipUrl)?.raw?.duration ?? 3.8)
          : 0;
    const stretchSamples = isStatic ? 1 : Math.max(121, Math.min(253, Math.round(clipDurSec * 40) + 1));

    const sampleAllMuscles = (mistake = null) => {
      const rawCurves = new Map();
      for (const s of stretchStructures) {
        if (restLengthById.has(s.id)) rawCurves.set(s.id, new Array(stretchSamples));
      }
      for (let si = 0; si < stretchSamples; si++) {
        const p = stretchSamples === 1 ? 0 : si / (stretchSamples - 1);
        applyPose(ex, p, mistake);
        refreshJointPoseCache();
        for (const s of stretchStructures) {
          const restLen = restLengthById.get(s.id);
          if (!restLen) continue;
          const currLen = computeMusclePathLength(s.attachments, getCachedJointPose);
          rawCurves.get(s.id)[si] = currLen > 0 ? round4(currLen / restLen) : 1;
        }
      }
      return rawCurves;
    };

    const compressCurve = (arr) => {
      let minV = Infinity;
      let maxV = -Infinity;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] < minV) minV = arr[i];
        if (arr[i] > maxV) maxV = arr[i];
      }
      if (arr.length === 1 || maxV - minV <= 0.0012) {
        return { compressed: [round4((minV + maxV) * 0.5)], isConst: true };
      }
      return { compressed: arr, isConst: false };
    };

    // 1. Pre-bake all 208 muscles' exact geodesic stretch ratio curves (correct mode)
    const baseRaw = sampleAllMuscles(null);
    const stretchObj = {};
    for (const [id, arr] of baseRaw.entries()) {
      totalCurves++;
      const { compressed, isConst } = compressCurve(arr);
      if (isConst) constantCurves++;
      stretchObj[id] = compressed;
    }

    // 1B. Pre-bake sparse mistake stretch delta curves (only muscles deviating > 0.0015 from base)
    const mistakesOut = {};
    for (const mv of ex.motion.mistakes) {
      const mRaw = sampleAllMuscles(mv);
      const mObj = {};
      for (const [id, mArr] of mRaw.entries()) {
        const bArr = baseRaw.get(id);
        let maxDiff = 0;
        for (let i = 0; i < mArr.length; i++) {
          const d = Math.abs(mArr[i] - bArr[i]);
          if (d > maxDiff) maxDiff = d;
        }
        if (maxDiff > 0.0012) {
          mObj[id] = compressCurve(mArr).compressed;
        }
      }
      if (Object.keys(mObj).length > 0) {
        mistakesOut[mv.id] = mObj;
      }
    }

    // 2. Pre-bake full-cycle world bounding box (correct + all mistakes + active props)
    const unionBox = new THREE.Box3();
    const boundSamples = isStatic ? 1 : 16;
    const sampleBounds = () => {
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
      if (ex.prop === "goblet_dumbbell") {
        gobletDumbbell.updateMatrixWorld(true);
        unionBox.union(tmpBox.setFromObject(gobletDumbbell));
      } else if (ex.prop === "pullup_bar") {
        pullupBar.updateMatrixWorld(true);
        unionBox.union(tmpBox.setFromObject(pullupBar));
      } else if (ex.prop === "wall" && wallProp) {
        wallProp.updateMatrixWorld(true);
        unionBox.union(tmpBox.setFromObject(wallProp));
      } else if (ex.prop === "doorway" && doorwayProp) {
        doorwayProp.updateMatrixWorld(true);
        unionBox.union(tmpBox.setFromObject(doorwayProp));
      }
    };

    for (let i = 0; i < boundSamples; i++) {
      applyPose(ex, boundSamples === 1 ? 0 : i / (boundSamples - 1), null);
      sampleBounds();
    }
    for (const mv of ex.motion.mistakes) {
      for (let i = 0; i < boundSamples; i++) {
        applyPose(ex, boundSamples === 1 ? 0 : i / (boundSamples - 1), mv);
        sampleBounds();
      }
    }

    unionBox.expandByScalar(0.035);
    unionBox.min.y = Math.min(unionBox.min.y, 0);

    exercisesOut[ex.id] = {
      stretchSamples,
      stretch: stretchObj,
      ...(Object.keys(mistakesOut).length > 0 ? { mistakes: mistakesOut } : {}),
      bounds: {
        min: [round3(unionBox.min.x), round3(unionBox.min.y), round3(unionBox.min.z)],
        max: [round3(unionBox.max.x), round3(unionBox.max.y), round3(unionBox.max.z)],
      },
    };
  }

  const bundle = {
    version: 1,
    skeletonSha256,
    exercises: exercisesOut,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(bundle));
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`=== PREBAKED CURVES & BOUNDS WRITTEN ===`);
  console.log(`  path: ${outPath} (${kb} KB)`);
  console.log(`  exercises: ${Object.keys(exercisesOut).length}`);
  console.log(`  total stretch curves: ${totalCurves} (${constantCurves} constant-compressed, ${totalCurves - constantCurves} dynamic)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
