export type LangCode = "zh-CN" | "zh-TW" | "en";

export type LocalizedText = Record<LangCode, string>;

export type EquipmentId =
  | "bodyweight"
  | "dumbbell"
  | "power_twister"
  | "pullup_bar"
  | "gym";

export type GoalId = "fat_loss" | "grip" | "pull" | "posture" | "beginner";

export type MuscleRole = "drive" | "assist" | "hold" | "stretch";

export type CameraPresetId = "front" | "hero45" | "side" | "back";

export type EffortSource = "upstream_clip" | "hybrid_estimate" | "unavailable";

export type PropType =
  | "none"
  | "goblet_dumbbell"
  | "dumbbell"
  | "power_twister"
  | "pullup_bar";

/** Map of jointName -> { dofName -> degrees } matching human-muscle-rig.json */
export type JointAnglesMap = Record<string, Record<string, number>>;

export interface MuscleItem {
  /** Exact structure IDs in human-muscle-rig.json (e.g. "latissimus_dorsi_l") */
  ids: string[];
  role: MuscleRole;
  plain: LocalizedText;
  anatomy: string;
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
      /** Optional additive joint offsets when showing common mistake mode */
      mistakeOffsets: JointAnglesMap;
      mistakeRiskJoints: string[];
      durationSec?: number;
    }
  | {
      kind: "pose_lerp";
      startPose: string;
      peakPose: string;
      durationSec: number;
      /** Optional explicit target angles replacing arm/specified joints */
      armOverride?: JointAnglesMap;
      mistakeOffsets: JointAnglesMap;
      mistakeRiskJoints: string[];
    };

export interface ExerciseSpec {
  id: string;
  name: LocalizedText;
  venue: "home" | "gym" | "both";
  equipment: EquipmentId;
  level: LocalizedText;
  goals: GoalId[];
  defaultCamera: CameraPresetId;
  prop: PropType;
  /** Source of per-muscle effort values for honest UI labeling */
  effortSource: EffortSource;
  /** Upstream clip name in human-muscle-rig.motion.json whose effort curves apply */
  effortClipName?: string;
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
  mistakeSummary: LocalizedText;
  safetyTip: LocalizedText;
  authorityRef: string;
  breathPhases: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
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
