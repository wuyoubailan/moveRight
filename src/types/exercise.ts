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

/** Map of jointName -> { dofName -> degrees } matching human-muscle-rig.json */
export type JointAnglesMap = Record<string, Record<string, number>>;

export interface MuscleItem {
  /** Base or exact structure IDs in human-muscle-rig.json (e.g. "latissimus_dorsi_l") */
  ids: string[];
  role: MuscleRole;
  plain: LocalizedText;
  anatomy: string;
}

export type ExerciseMotionSpec =
  | {
      kind: "clip";
      clipName: string;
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
      /** Optional extra DOF overrides applied on top of peakPose */
      peakAngles?: JointAnglesMap;
      mistakeOffsets: JointAnglesMap;
      mistakeRiskJoints: string[];
    }
  | {
      kind: "procedural";
      basePose: string;
      durationSec: number;
      startAngles: JointAnglesMap;
      peakAngles: JointAnglesMap;
      /** Optional root pitch/translation adjustments in meters/degrees */
      rootEulerDeg?: [number, number, number];
      rootOffset?: [number, number, number];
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
  /** Prop type rendered in 3D scene */
  prop: "none" | "dumbbell" | "power_twister" | "pullup_bar";
  /** For power twister: +1 arch up, -1 arch down, +2 overhead */
  twisterBendDir?: "up" | "down" | "overhead";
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
}
