import * as THREE from "three";
import type { MuscleRole } from "../types/exercise";

export interface HMRAttachmentWrap {
  joint: string;
  radius: number;
  side: [number, number, number];
}

export interface HMRAttachment {
  joint: string;
  offset: [number, number, number];
  wraps?: HMRAttachmentWrap[];
}

export interface HMRStructureLite {
  id: string;
  base?: string;
  layer: string;
  group?: string;
  attachments?: HMRAttachment[];
}

export interface HMRClipUse {
  drives?: Record<string, number>;
  assists?: Record<string, number>;
  holds?: Record<string, number>;
}

export interface ResolvedUseRole {
  role: MuscleRole;
  upstreamRole: "drive" | "assist" | "hold";
  weight: number;
}

export interface JointWorldPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  matrixWorld: THREE.Matrix4;
}

/**
 * SPEC §5.2 Anatomical role color grading (neutral base + role hues):
 * - Neutral muscle base: #A6ABB3
 * - Primary drive:       #A51C3C (deep crimson)
 * - Assist / Stabilize:  #347FBE (clinical blue)
 * - Minor participation: #D9AB3D (warm amber)
 * - Anatomical stretch:  #8052B7 (violet, dedicated stretch view mode)
 */
export const NEUTRAL_MUSCLE_RGB: [number, number, number] = [166, 171, 179];

export const ROLE_PALETTE_RGB: Record<MuscleRole, [number, number, number]> = {
  drive: [165, 28, 60],
  assist: [52, 127, 190],
  hold: [52, 127, 190],
  minor: [217, 171, 61],
  stretch: [128, 82, 183],
};

/** Upstream non-drive weight threshold below which a muscle is classified as minor participation */
export const MINOR_WEIGHT_THRESHOLD = 0.3;

export function srgbChannelToLinear(c255: number): number {
  const s = Math.max(0, Math.min(1, c255 / 255));
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function linearChannelToSrgb(lin: number): number {
  const c = Math.max(0, Math.min(1, lin));
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

/**
 * Mix two sRGB [0..255] colors in physically linear RGB space and encode back to sRGB,
 * preserving anatomical shading fidelity across effort/stretch gradients.
 */
export function mixSrgbInLinearSpace(
  base: readonly [number, number, number],
  target: readonly [number, number, number],
  t: number
): [number, number, number] {
  const alpha = Math.max(0, Math.min(1, t));
  const lr = srgbChannelToLinear(base[0]) * (1 - alpha) + srgbChannelToLinear(target[0]) * alpha;
  const lg = srgbChannelToLinear(base[1]) * (1 - alpha) + srgbChannelToLinear(target[1]) * alpha;
  const lb = srgbChannelToLinear(base[2]) * (1 - alpha) + srgbChannelToLinear(target[2]) * alpha;
  return [linearChannelToSrgb(lr), linearChannelToSrgb(lg), linearChannelToSrgb(lb)];
}

/**
 * Linearly sample an upstream effort curve (values 0..100) at normalized cycle progress [0, 1].
 */
export function sampleEffortCurve(curve: readonly number[], progress: number): number {
  const n = curve.length;
  if (n === 0) return 0;
  if (n === 1) return Math.max(0, Math.min(100, curve[0]));
  const clamped = ((progress % 1) + 1) % 1;
  const scaled = clamped * (n - 1);
  const idx0 = Math.floor(scaled);
  const idx1 = Math.min(n - 1, idx0 + 1);
  const frac = scaled - idx0;
  const val = curve[idx0] + (curve[idx1] - curve[idx0]) * frac;
  return Math.max(0, Math.min(100, val));
}

/**
 * Expand upstream motion.json clip.effort keys (which may be base names or side-specific IDs)
 * to concrete structure IDs present in human-muscle-rig.json.
 */
export function resolveClipEffortMap(
  clipEffort: Record<string, number[]> | undefined,
  structures: readonly HMRStructureLite[]
): Map<string, number[]> {
  const out = new Map<string, number[]>();
  if (!clipEffort) return out;

  const byBase = new Map<string, string[]>();
  const idSet = new Set<string>();
  for (const s of structures) {
    idSet.add(s.id);
    if (s.base) {
      let arr = byBase.get(s.base);
      if (!arr) {
        arr = [];
        byBase.set(s.base, arr);
      }
      arr.push(s.id);
    }
  }

  for (const [key, curve] of Object.entries(clipEffort)) {
    if (!Array.isArray(curve) || curve.length === 0) continue;
    if (idSet.has(key)) {
      out.set(key, curve);
    } else {
      const ids = byBase.get(key);
      if (ids) {
        for (const id of ids) {
          out.set(id, curve);
        }
      }
    }
  }
  return out;
}

/**
 * Extract per-structure role and base weight from upstream compiled clip/pose use block.
 * Non-drive structures with upstream weight < MINOR_WEIGHT_THRESHOLD map to "minor" (warm amber)
 * while retaining their semantic upstreamRole ("assist" | "hold") for expanded inspection.
 */
export function resolveClipUseRoles(
  use: HMRClipUse | undefined
): Map<string, ResolvedUseRole> {
  const out = new Map<string, ResolvedUseRole>();
  if (!use) return out;
  const assign = (
    entries: Record<string, number> | undefined,
    upstreamRole: "drive" | "assist" | "hold"
  ) => {
    if (!entries) return;
    for (const [id, weight] of Object.entries(entries)) {
      if (!out.has(id)) {
        const role: MuscleRole =
          upstreamRole === "drive"
            ? "drive"
            : weight < MINOR_WEIGHT_THRESHOLD
              ? "minor"
              : upstreamRole;
        out.set(id, { role, upstreamRole, weight });
      }
    }
  };
  assign(use.drives, "drive");
  assign(use.assists, "assist");
  assign(use.holds, "hold");
  return out;
}

// Reusable scratch vectors to keep per-frame stretch evaluation zero-allocation
const _pPrev = new THREE.Vector3();
const _pCurr = new THREE.Vector3();
const _wp = new THREE.Vector3();
const _ab = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _diff = new THREE.Vector3();
const _sideW = new THREE.Vector3();
const _da = new THREE.Vector3();
const _db = new THREE.Vector3();

/**
 * Exact continuous exterior tangent-arc geodesic length around a sphere (center c, radius r)
 * from point a to point b.
 *
 * Continuity guarantee:
 * - When the straight chord ab clears the sphere (dist >= r), returns exact |b - a|.
 * - As dist -> r-, theta -> alpha + beta so arcAngle -> 0 and tanA + tanB -> |b - a| (C1 continuous,
 *   zero branch-flip jump discontinuities!).
 * - When dist = 0 (chord passes through center c), theta = PI and arcAngle = PI - alpha - beta.
 */
function sphereGeodesicLength(
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  r: number,
  _sideW: THREE.Vector3
): number {
  _ab.subVectors(b, a);
  const ab2 = _ab.lengthSq();
  const t = ab2 > 1e-12 ? Math.max(0, Math.min(1, _wp.subVectors(c, a).dot(_ab) / ab2)) : 0.5;
  _closest.copy(a).addScaledVector(_ab, t);
  _diff.subVectors(_closest, c);
  const dist = _diff.length();

  // Straight segment clears the sphere (or sphere center lies strictly behind an endpoint: t <= 0 or t >= 1)
  if (dist >= r || t <= 0 || t >= 1) {
    return Math.sqrt(ab2);
  }

  _da.subVectors(a, c);
  _db.subVectors(b, c);
  const la = Math.max(_da.length(), r + 1e-6);
  const lb = Math.max(_db.length(), r + 1e-6);
  const cosTheta = Math.max(-1, Math.min(1, _da.dot(_db) / (la * lb)));
  const theta = Math.acos(cosTheta);

  const alpha = Math.acos(Math.min(1, r / la));
  const beta = Math.acos(Math.min(1, r / lb));
  const arcAngle = Math.max(0, theta - alpha - beta);
  const tanA = Math.sqrt(Math.max(0, la * la - r * r));
  const tanB = Math.sqrt(Math.max(0, lb * lb - r * r));
  return tanA + tanB + r * arcAngle;
}

/**
 * Compute polyline + exterior sphere-wrap geodesic length of a muscle from its attachment list.
 */
export function computeMusclePathLength(
  attachments: readonly HMRAttachment[],
  getJointPose: (jointName: string) => JointWorldPose | undefined
): number {
  if (attachments.length < 2) return 0;

  const first = attachments[0];
  const firstPose = getJointPose(first.joint);
  if (!firstPose) return 0;
  _pPrev.set(first.offset[0], first.offset[1], first.offset[2]).applyMatrix4(firstPose.matrixWorld);

  let total = 0;

  for (let i = 1; i < attachments.length; i++) {
    const att = attachments[i];
    const pose = getJointPose(att.joint);
    if (!pose) return 0;
    _pCurr.set(att.offset[0], att.offset[1], att.offset[2]).applyMatrix4(pose.matrixWorld);

    const wraps = att.wraps;
    if (!wraps || wraps.length === 0) {
      total += _pPrev.distanceTo(_pCurr);
    } else if (wraps.length === 1) {
      const w = wraps[0];
      const wPose = getJointPose(w.joint);
      if (wPose) {
        _sideW
          .set(w.side[0], w.side[1], w.side[2])
          .applyQuaternion(wPose.quaternion)
          .normalize();
        total += sphereGeodesicLength(_pPrev, _pCurr, wPose.position, w.radius, _sideW);
      } else {
        total += _pPrev.distanceTo(_pCurr);
      }
    } else {
      // Multi-sphere wrap chain: take the continuous maximum exterior geodesic across all wrap spheres
      // (100% C0 continuous everywhere; eliminates discrete waypoint insertion jumps when endpoints enter a sphere).
      let bestLen = _pPrev.distanceTo(_pCurr);
      for (let wIdx = 0; wIdx < wraps.length; wIdx++) {
        const w = wraps[wIdx];
        const wPose = getJointPose(w.joint);
        if (!wPose) continue;
        _sideW
          .set(w.side[0], w.side[1], w.side[2])
          .applyQuaternion(wPose.quaternion)
          .normalize();
        const cand = sphereGeodesicLength(_pPrev, _pCurr, wPose.position, w.radius, _sideW);
        if (cand > bestLen) bestLen = cand;
      }
      total += bestLen;
    }

    _pPrev.copy(_pCurr);
  }

  return total;
}

/**
 * Linearly sample a pre-baked muscle stretch ratio curve (values e.g. 0.85..1.45)
 * at normalized cycle progress [0, 1]. Returns null for empty or invalid curves (never fakes 1.0).
 */
export function sampleStretchCurve(curve: readonly number[], progress: number): number | null {
  const n = curve.length;
  if (n === 0) return null;
  if (n === 1) return Number.isFinite(curve[0]) && curve[0] > 0 ? curve[0] : null;
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (n - 1);
  const idx0 = Math.floor(scaled);
  const idx1 = Math.min(n - 1, idx0 + 1);
  const v0 = curve[idx0];
  const v1 = curve[idx1];
  if (!Number.isFinite(v0) || !Number.isFinite(v1) || v0 <= 0 || v1 <= 0) return null;
  const frac = scaled - idx0;
  return v0 + (v1 - v0) * frac;
}

/**
 * Normalize raw stretch ratio (currentLength / restLength) into [0, 1] using upstream stretch thresholds.
 */
export function computeStretchNorm(ratio: number, threshold: number, full: number): number {
  if (!Number.isFinite(ratio) || full <= threshold || ratio <= threshold) return 0;
  return Math.max(0, Math.min(1, (ratio - threshold) / (full - threshold)));
}
