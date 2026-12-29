import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  computeMusclePathLength,
  computeStretchNorm,
  resolveClipEffortMap,
  resolveClipUseRoles,
  sampleEffortCurve,
  type JointWorldPose,
} from "../src/three/muscleMetrics";
import { EXERCISES, filterExercises } from "../src/data/exercises";

describe("muscleMetrics", () => {
  it("linearly interpolates upstream effort curves across [0, 1]", () => {
    const curve = [10, 50, 100, 50, 10];
    expect(sampleEffortCurve(curve, 0)).toBeCloseTo(10);
    expect(sampleEffortCurve(curve, 0.25)).toBeCloseTo(50);
    expect(sampleEffortCurve(curve, 0.5)).toBeCloseTo(100);
    expect(sampleEffortCurve(curve, 0.625)).toBeCloseTo(75);
    expect(sampleEffortCurve(curve, 1)).toBeCloseTo(10);
  });

  it("expands base muscle names to bilateral structure IDs while preserving side-specific keys", () => {
    const structures = [
      { id: "vastus_lateralis_l", base: "vastus_lateralis", layer: "muscles" },
      { id: "vastus_lateralis_r", base: "vastus_lateralis", layer: "muscles" },
      { id: "external_oblique_l", base: "external_oblique", layer: "muscles" },
      { id: "external_oblique_r", base: "external_oblique", layer: "muscles" },
    ];
    const map = resolveClipEffortMap(
      {
        vastus_lateralis: [20, 80],
        external_oblique_l: [10, 90],
      },
      structures
    );
    expect(map.get("vastus_lateralis_l")).toEqual([20, 80]);
    expect(map.get("vastus_lateralis_r")).toEqual([20, 80]);
    expect(map.get("external_oblique_l")).toEqual([10, 90]);
    expect(map.has("external_oblique_r")).toBe(false);
  });

  it("resolves clip use roles with drive > assist > hold precedence", () => {
    const roles = resolveClipUseRoles({
      drives: { gluteus_maximus_l: 0.85 },
      assists: { gluteus_maximus_l: 0.3, soleus_l: 0.4 },
      holds: { erector_spinae_l: 0.5 },
    });
    expect(roles.get("gluteus_maximus_l")).toEqual({ role: "drive", weight: 0.85 });
    expect(roles.get("soleus_l")).toEqual({ role: "assist", weight: 0.4 });
    expect(roles.get("erector_spinae_l")).toEqual({ role: "hold", weight: 0.5 });
  });

  it("computes exact exterior tangent-arc geodesic length even when chord passes through sphere center", () => {
    const makePose = (pos: THREE.Vector3): JointWorldPose => ({
      position: pos,
      quaternion: new THREE.Quaternion(),
      matrixWorld: new THREE.Matrix4().makeTranslation(pos.x, pos.y, pos.z),
    });

    const d = 0.2;
    const r = 0.1;
    const poses: Record<string, JointWorldPose> = {
      a: makePose(new THREE.Vector3(0, d, 0)),
      c: makePose(new THREE.Vector3(0, 0, 0)),
      b: makePose(new THREE.Vector3(0, -d, 0)),
    };

    const attachments = [
      { joint: "a", offset: [0, 0, 0] as [number, number, number] },
      {
        joint: "b",
        offset: [0, 0, 0] as [number, number, number],
        wraps: [{ joint: "c", radius: r, side: [0, 0, 1] as [number, number, number] }],
      },
    ];

    const len = computeMusclePathLength(attachments, (j) => poses[j]);
    // Exact exterior tangent-arc length around sphere of radius r from (0,+d,0) to (0,-d,0)
    const expected = 2 * Math.sqrt(d * d - r * r) + r * (Math.PI - 2 * Math.acos(r / d));
    expect(len).toBeCloseTo(expected, 5);
    expect(len).toBeGreaterThan(2 * d);
  });

  it("normalizes stretch ratios using upstream threshold/full constants", () => {
    expect(computeStretchNorm(1.0, 1.045, 1.2)).toBe(0);
    expect(computeStretchNorm(1.045, 1.045, 1.2)).toBe(0);
    expect(computeStretchNorm(1.1225, 1.045, 1.2)).toBeCloseTo(0.5);
    expect(computeStretchNorm(1.3, 1.045, 1.2)).toBe(1);
  });
});

describe("filterExercises", () => {
  it("ranks multi-word full intersection matches above partial matches", () => {
    const results = filterExercises(EXERCISES, "哑铃 深蹲", new Set(), new Set());
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].id).toBe("dumbbell_goblet_squat");
  });

  it("matches pinyin queries both spaced and unspaced", () => {
    const r1 = filterExercises(EXERCISES, "shendun", new Set(), new Set());
    const r2 = filterExercises(EXERCISES, "shen dun", new Set(), new Set());
    expect(r1.some((e) => e.id === "bodyweight_squat")).toBe(true);
    expect(r2.some((e) => e.id === "bodyweight_squat")).toBe(true);
    expect(r1.some((e) => e.id === "dumbbell_goblet_squat")).toBe(true);
  });

  it("returns empty array when no exercise matches query", () => {
    const results = filterExercises(EXERCISES, "不存在的器械xyz", new Set(), new Set());
    expect(results).toEqual([]);
  });
});
