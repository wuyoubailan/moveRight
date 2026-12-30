export type LangCode = "zh-CN" | "zh-TW" | "en";

export type LocalizedText = Record<LangCode, string>;

export type EquipmentId =
  | "bodyweight"
  | "dumbbell"
  | "barbell"
  | "power_twister"
  | "pullup_bar"
  | "gym";

export type DumbbellGripType = "single_hand" | "dual_hand" | "two_hand_single";

export type GoalId = "fat_loss" | "grip" | "pull" | "posture" | "beginner";

export type MuscleRole = "drive" | "assist" | "hold" | "minor" | "stretch";

export type HeatViewMode = "effort" | "stretch";

export type AnatomyDisplayMode = "muscles" | "xray" | "bones_only";

export type RigQualityMode = "lite" | "hd";

export interface PrebakedExerciseCurves {
  stretchSamples: number;
  stretch: Record<string, number[]>;
  /** Sparse per-mistake stretch curve overrides (only muscles differing from base by > 0.0018) */
  mistakes?: Record<string, Record<string, number[]>>;
  bounds: {
    min: [number, number, number];
    max: [number, number, number];
  };
}

export interface PrebakedCurvesBundle {
  version: number;
  skeletonSha256: string;
  exercises: Record<string, PrebakedExerciseCurves>;
}

export type ExerciseCategory = "dynamic" | "static_hold" | "stretch";

export type CameraPresetId = "front" | "hero45" | "side" | "back";

export type EffortSource =
  | "upstream_clip"
  | "upstream_pose_use"
  | "hybrid_estimate"
  | "unavailable";

export type PropType =
  | "none"
  | "goblet_dumbbell"
  | "dumbbell"
  | "power_twister"
  | "pullup_bar"
  | "wall"
  | "doorway";

/** Map of jointName -> { dofName -> degrees } matching human-muscle-rig.json */
export type JointAnglesMap = Record<string, Record<string, number>>;

export interface MuscleItem {
  /** Exact structure IDs in human-muscle-rig.json (e.g. "latissimus_dorsi_l") */
  ids: string[];
  role: MuscleRole;
  plain: LocalizedText;
  anatomy: string;
}

export interface MistakeVariant {
  id: string;
  label: LocalizedText;
  summary: LocalizedText;
  cue: LocalizedText;
  /** Additive joint offsets when demonstrating this common mistake */
  offsets: JointAnglesMap;
  /** Optional world root translation offset [x, y, z] in meters (e.g. grounded plank hip sag) */
  rootOffset?: [number, number, number];
  riskJoints: string[];
}

export interface BakedClipHold {
  time: number;
  hold: Record<string, string>;
}

export interface BakedClipPropTrack {
  position: [number, number, number][];
  quaternion: [number, number, number, number][];
}

export interface BakedClipData {
  name: string;
  duration: number;
  fps: number;
  frames: number;
  loop: boolean;
  skeletonSha256: string;
  rotations: Record<string, [number, number, number, number][]>;
  rootTranslation: [number, number, number][];
  holds?: BakedClipHold[];
  propTracks?: Record<string, BakedClipPropTrack>;
}

export type ExerciseMotionSpec =
  | {
      kind: "clip";
      clipName: string;
      /**
       * Optional explicit target arm-chain angles that REPLACE (never stack onto)
       * the baked clip's upper-limb rotations, e.g. for Goblet Squat two-hand hold.
       */
      armOverride?: JointAnglesMap;
      mistakes: MistakeVariant[];
      durationSec?: number;
    }
  | {
      kind: "baked_clip";
      clipUrl: string;
      /** Static pose name in human-muscle-rig.json whose compiled `use` roles apply when no effortClipName is given */
      usePoseName?: string;
      /** True when the baked clip represents an isometric static hold rather than a dynamic rep */
      isStaticHold?: boolean;
      mistakes: MistakeVariant[];
    }
  | {
      kind: "pose_lerp";
      startPose: string;
      peakPose: string;
      durationSec: number;
      armOverride?: JointAnglesMap;
      mistakes: MistakeVariant[];
    }
  | {
      kind: "static_pose";
      poseName: string;
      mistakes: MistakeVariant[];
    };

export interface ExerciseSpec {
  id: string;
  name: LocalizedText;
  category: ExerciseCategory;
  venue: "home" | "gym" | "both";
  equipment: EquipmentId;
  dumbbellGrip?: DumbbellGripType;
  level: LocalizedText;
  goals: GoalId[];
  defaultCamera: CameraPresetId;
  prop: PropType;
  /** Source of per-muscle effort values for honest UI labeling */
  effortSource: EffortSource;
  /** Upstream clip name in human-muscle-rig.motion.json whose effort curves apply */
  effortClipName?: string;
  /** Optional single-exercise pilot flag for the GPU "Engine-Roar" motion steam effect */
  steamPilot?: boolean;
  /** Optional steady isometric hold effort (0..100) for explicit extra stabilizer IDs (e.g. goblet arms) */
  isometricEffortById?: Record<string, number>;
  /** Force direction hint vector in world space for 3D Force Arrow */
  forceDir: [number, number, number];
  forceAnchorJoints: string[];
  effects: LocalizedText[];
  sports: LocalizedText[];
  rx: LocalizedText;
  regressionTip: LocalizedText;
  soreGood: LocalizedText;
  soreBad: LocalizedText;
  safetyTip: LocalizedText;
  authorityRef: string;
  breathPhases: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  /** Default 5-6 core plain-language muscle groups shown in the right panel */
  muscles: MuscleItem[];
  keywords: string;
  motion: ExerciseMotionSpec;
}

export interface EquipmentGuide {
  id: EquipmentId;
  name: LocalizedText;
  summary: LocalizedText;
  comingSoon?: boolean;
}

export interface PickedStructureInfo {
  id: string;
  enName: string;
  latinName: string;
  layer: string;
  role: MuscleRole | null;
  /** Per-muscle model-estimated effort (0..100), null when unavailable */
  effort: number | null;
  /** Live attachment length / rest length ratio (e.g. 1.12), null when no attachments */
  stretchRatio: number | null;
  /** Normalized 0..1 stretch intensity above threshold */
  stretchNorm: number;
}

export interface LiveMuscleMetric {
  /** 0..100 model-estimated effort, or null when no curve exists */
  effort: number | null;
  /** Max live stretch ratio across bilateral IDs, or null if no attachments */
  stretchRatio: number | null;
  isStretched: boolean;
}

export interface TrackedMuscleDetail {
  id: string;
  base: string;
  side: "l" | "r" | null;
  enName: string;
  latinName: string;
  role: MuscleRole;
  upstreamRole: "drive" | "assist" | "hold" | "stretch";
  effort: number | null;
  stretchRatio: number | null;
  isStretched: boolean;
}

export interface AnatomyCalloutPin {
  key: string;
  muscleIds: string[];
  plain: LocalizedText;
  anatomy: string;
  role: MuscleRole;
  effort: number | null;
  stretchRatio: number | null;
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
  side: "left" | "right";
}
