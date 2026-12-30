import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  computeMusclePathLength,
  computeStretchNorm,
  mixSrgbInLinearSpace,
  NEUTRAL_MUSCLE_RGB,
  resolveClipEffortMap,
  resolveClipUseRoles,
  ROLE_PALETTE_RGB,
  sampleEffortCurve,
  sampleStretchCurve,
  type JointWorldPose,
} from "../src/three/muscleMetrics";
import { EXERCISES, filterExercises } from "../src/data/exercises";
import { EffortSteamSystem } from "../src/three/EffortSteamSystem";
import { RigStage } from "../src/three/RigStage";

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

  it("resolves clip use roles with drive > assist > hold precedence and < 0.30 minor tier", () => {
    const roles = resolveClipUseRoles({
      drives: { gluteus_maximus_l: 0.85 },
      assists: { gluteus_maximus_l: 0.3, soleus_l: 0.4, pectoralis_minor_l: 0.25 },
      holds: { erector_spinae_l: 0.5, transversus_abdominis_l: 0.24 },
    });
    expect(roles.get("gluteus_maximus_l")).toEqual({
      role: "drive",
      upstreamRole: "drive",
      weight: 0.85,
    });
    expect(roles.get("soleus_l")).toEqual({
      role: "assist",
      upstreamRole: "assist",
      weight: 0.4,
    });
    expect(roles.get("pectoralis_minor_l")).toEqual({
      role: "minor",
      upstreamRole: "assist",
      weight: 0.25,
    });
    expect(roles.get("erector_spinae_l")).toEqual({
      role: "hold",
      upstreamRole: "hold",
      weight: 0.5,
    });
    expect(roles.get("transversus_abdominis_l")).toEqual({
      role: "minor",
      upstreamRole: "hold",
      weight: 0.24,
    });
  });

  it("mixes sRGB colors in linear RGB space and matches SPEC role palette hex values", () => {
    expect(NEUTRAL_MUSCLE_RGB).toEqual([166, 171, 179]);
    expect(ROLE_PALETTE_RGB.drive).toEqual([165, 28, 60]);
    expect(ROLE_PALETTE_RGB.assist).toEqual([52, 127, 190]);
    expect(ROLE_PALETTE_RGB.hold).toEqual([52, 127, 190]);
    expect(ROLE_PALETTE_RGB.minor).toEqual([217, 171, 61]);
    expect(ROLE_PALETTE_RGB.stretch).toEqual([128, 82, 183]);

    expect(mixSrgbInLinearSpace(NEUTRAL_MUSCLE_RGB, ROLE_PALETTE_RGB.drive, 0)).toEqual(
      NEUTRAL_MUSCLE_RGB
    );
    expect(mixSrgbInLinearSpace(NEUTRAL_MUSCLE_RGB, ROLE_PALETTE_RGB.drive, 1)).toEqual(
      ROLE_PALETTE_RGB.drive
    );
    // Linear midpoint between bright neutral and dark crimson is brighter than naive sRGB lerp
    const mid = mixSrgbInLinearSpace(NEUTRAL_MUSCLE_RGB, ROLE_PALETTE_RGB.drive, 0.5);
    const naiveG = Math.round((171 + 28) / 2);
    expect(mid[1]).toBeGreaterThan(naiveG);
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

describe("M2-03 catalog integrity, baked clips & EffortSteamSystem", () => {
  it("ships all 8/8 upstream clips + 3 M2-03 baked clips (goblet_squat, glute_bridge, forearm_plank) + 6 static poses with valid muscle IDs", () => {
    const metaPath = path.resolve(
      process.cwd(),
      "public/assets/human-muscle-rig/human-muscle-rig.json"
    );
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
      structures: { id: string }[];
      clips: { name: string }[];
      poses: Record<string, unknown>;
    };
    const validIds = new Set(meta.structures.map((s) => s.id));

    expect(EXERCISES.length).toBe(17);

    const shippedClips = new Set(
      EXERCISES.filter((e) => e.motion.kind === "clip").map((e) =>
        e.motion.kind === "clip" ? e.motion.clipName : ""
      )
    );
    for (const c of meta.clips) {
      expect(shippedClips.has(c.name)).toBe(true);
    }

    const bakedClips = EXERCISES.filter((e) => e.motion.kind === "baked_clip");
    expect(bakedClips.map((e) => e.id).sort()).toEqual([
      "dumbbell_goblet_squat",
      "forearm_plank",
      "glute_bridge",
    ]);

    const shippedPoses = new Set(
      EXERCISES.filter((e) => e.motion.kind === "static_pose").map((e) =>
        e.motion.kind === "static_pose" ? e.motion.poseName : ""
      )
    );
    for (const pk of [
      "wall_sit",
      "plank",
      "deep_lunge",
      "doorway_stretch",
      "overhead_triceps_stretch",
      "half_kneeling_stretch",
    ]) {
      expect(shippedPoses.has(pk)).toBe(true);
      expect(meta.poses[pk]).toBeDefined();
    }

    // M2-03 Engine-Roar Motion Steam pilot is scoped exclusively to bodyweight_squat
    const steamPilots = EXERCISES.filter((e) => e.steamPilot).map((e) => e.id);
    expect(steamPilots).toEqual(["bodyweight_squat"]);

    for (const ex of EXERCISES) {
      expect(ex.muscles.length).toBeGreaterThanOrEqual(5);
      expect(ex.muscles.length).toBeLessThanOrEqual(6);
      expect(ex.motion.mistakes.length).toBeGreaterThanOrEqual(1);
      for (const m of ex.muscles) {
        for (const id of m.ids) {
          expect(validIds.has(id), `${ex.id} invalid structure id: ${id}`).toBe(true);
        }
      }
    }

    // Dynamic exercises multi-mistake coverage per M2-02 exit criteria
    const countMistakes = (id: string) =>
      EXERCISES.find((e) => e.id === id)!.motion.mistakes.length;
    expect(countMistakes("bodyweight_squat")).toBeGreaterThanOrEqual(3);
    expect(countMistakes("dumbbell_goblet_squat")).toBeGreaterThanOrEqual(3);
    expect(countMistakes("standard_push_up")).toBeGreaterThanOrEqual(3);
    expect(countMistakes("chin_up")).toBeGreaterThanOrEqual(2);
    expect(countMistakes("crunch")).toBeGreaterThanOrEqual(2);
    expect(countMistakes("jumping_jack")).toBeGreaterThanOrEqual(2);
    expect(countMistakes("side_bend")).toBeGreaterThanOrEqual(2);
    expect(countMistakes("pike_push_up")).toBeGreaterThanOrEqual(2);
    expect(countMistakes("handstand_push_up")).toBeGreaterThanOrEqual(2);

    // Crunch safe hand-position copy in all 3 languages
    const crunch = EXERCISES.find((e) => e.id === "crunch")!;
    expect(crunch.safetyTip["zh-CN"]).toContain("轻触耳侧");
    expect(crunch.safetyTip["zh-CN"]).toContain("抱胸");
    expect(crunch.safetyTip["zh-CN"]).toContain("后脑勺");
    expect(crunch.safetyTip["zh-TW"]).toContain("輕觸耳側");
    expect(crunch.safetyTip.en.toLowerCase()).toContain("ear");
    expect(crunch.safetyTip.en.toLowerCase()).toContain("chest");
  });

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

  it("EffortSteamSystem uses a single GPU Points batch with depthTest=true, depthWrite=false and clears immediately on dismissal", () => {
    const sys = new EffortSteamSystem(1);
    const mat = sys.points.material as THREE.ShaderMaterial;
    expect(sys.points.isPoints).toBe(true);
    expect(mat.depthTest).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(sys.points.visible).toBe(false);

    const emitters = new Float32Array([
      -0.15, 0.72, 0.08,
       0.15, 0.72, 0.08,
      -0.12, 0.88, -0.1,
       0.12, 0.88, -0.1,
    ]);
    for (let i = 0; i < 12; i++) {
      sys.update(0.033, true, 0.88, emitters, 4);
    }
    expect(sys.points.visible).toBe(true);
    expect(sys.getActiveParticleCount()).toBeGreaterThan(0);

    // Trigger any dismissal gate (paused / X-Ray / Mistake / prefers-reduced-motion) -> shouldRender=false
    sys.update(0.016, false, 0.88, emitters, 4);
    expect(sys.points.visible).toBe(false);
    expect(sys.getActiveParticleCount()).toBe(0);
    sys.dispose();
  });

  it("M2-04A: sampleStretchCurve linearly interpolates dynamic & constant-compressed stretch curves and returns null on empty/invalid", () => {
    expect(sampleStretchCurve([], 0.5)).toBeNull();
    expect(sampleStretchCurve([Number.NaN], 0.5)).toBeNull();
    expect(sampleStretchCurve([0], 0.5)).toBeNull();
    expect(sampleStretchCurve([1.084], 0.5)).toBeCloseTo(1.084, 5);
    expect(sampleStretchCurve([1.0, 1.2, 1.0], 0)).toBeCloseTo(1.0, 5);
    expect(sampleStretchCurve([1.0, 1.2, 1.0], 0.25)).toBeCloseTo(1.1, 5);
    expect(sampleStretchCurve([1.0, 1.2, 1.0], 0.5)).toBeCloseTo(1.2, 5);
    expect(sampleStretchCurve([1.0, 1.2, 1.0], 1.0)).toBeCloseTo(1.0, 5);
  });

  it("M2-04A P1-2: RigStage.validatePrebakedCurvesBundle rejects bad version, hash mismatch, missing exercise, empty curve, non-finite sample, and inverted bounds", () => {
    const valid = {
      version: 1,
      skeletonSha256: "abc123",
      exercises: {
        bodyweight_squat: {
          stretchSamples: 2,
          stretch: { vastus_lateralis_l: [1.0, 1.12] },
          bounds: { min: [-0.5, 0, -0.5], max: [0.5, 1.8, 0.5] },
        },
      },
    };
    expect(() =>
      RigStage.validatePrebakedCurvesBundle(valid, "abc123", ["bodyweight_squat"])
    ).not.toThrow();

    // Bad payload / bad version / hash mismatch
    expect(() => RigStage.validatePrebakedCurvesBundle(null, "abc123")).toThrow();
    expect(() =>
      RigStage.validatePrebakedCurvesBundle({ ...valid, version: 2 }, "abc123")
    ).toThrow();
    expect(() => RigStage.validatePrebakedCurvesBundle(valid, "wrong_sha")).toThrow();

    // Missing required exercise
    expect(() =>
      RigStage.validatePrebakedCurvesBundle(valid, "abc123", ["bodyweight_squat", "chin_up"])
    ).toThrow();

    // Empty stretch curve
    expect(() =>
      RigStage.validatePrebakedCurvesBundle(
        {
          ...valid,
          exercises: {
            bodyweight_squat: {
              ...valid.exercises.bodyweight_squat,
              stretch: { vastus_lateralis_l: [] },
            },
          },
        },
        "abc123"
      )
    ).toThrow();

    // Non-finite or non-positive curve value
    expect(() =>
      RigStage.validatePrebakedCurvesBundle(
        {
          ...valid,
          exercises: {
            bodyweight_squat: {
              ...valid.exercises.bodyweight_squat,
              stretch: { vastus_lateralis_l: [1.0, -0.2] },
            },
          },
        },
        "abc123"
      )
    ).toThrow();

    // Inverted / invalid bounds
    expect(() =>
      RigStage.validatePrebakedCurvesBundle(
        {
          ...valid,
          exercises: {
            bodyweight_squat: {
              ...valid.exercises.bodyweight_squat,
              bounds: { min: [0.5, 0, -0.5], max: [-0.5, 1.8, 0.5] },
            },
          },
        },
        "abc123"
      )
    ).toThrow();
  });

  it("M2-04A: RigStage.computeCellVisibility enforces zero fleshy residue in bones_only & zero bone duplication in xray", () => {
    // bones_only: ONLY bones have solidAlpha=255; muscles/connective/shell are strictly 0 and veil is 0
    expect(RigStage.computeCellVisibility("bones_only", "bones", null, false, false, false)).toEqual({
      solidAlpha: 255,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("bones_only", "muscles", "drive", true, false, false)).toEqual({
      solidAlpha: 0,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("bones_only", "muscles", "minor", true, true, true)).toEqual({
      solidAlpha: 0,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("bones_only", "connective", "assist", true, false, false)).toEqual({
      solidAlpha: 0,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("bones_only", "shell", null, false, false, false)).toEqual({
      solidAlpha: 0,
      veilAlpha: 0,
    });

    // xray: bones are solid & NEVER in veil; drive/assist/hold muscles are solid & NOT in veil;
    // low-weight `minor` muscles (like abdominal holds in squat) go to cool-grey veil instead of opaque fleshy brown!
    expect(RigStage.computeCellVisibility("xray", "bones", null, false, false, false)).toEqual({
      solidAlpha: 255,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("xray", "muscles", "drive", true, false, false)).toEqual({
      solidAlpha: 255,
      veilAlpha: 0,
    });
    expect(RigStage.computeCellVisibility("xray", "muscles", "minor", true, false, false)).toEqual({
      solidAlpha: 0,
      veilAlpha: 255,
    });
    expect(RigStage.computeCellVisibility("xray", "muscles", null, false, false, false)).toEqual({
      solidAlpha: 0,
      veilAlpha: 255,
    });
    // Explicitly focused minor muscle still highlights solid
    expect(RigStage.computeCellVisibility("xray", "muscles", "minor", true, false, true)).toEqual({
      solidAlpha: 255,
      veilAlpha: 0,
    });

    // muscles (default): all layers solid, veil alpha 0
    expect(RigStage.computeCellVisibility("muscles", "muscles", null, false, false, false)).toEqual({
      solidAlpha: 255,
      veilAlpha: 0,
    });
  });
});
