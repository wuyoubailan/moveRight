import type {
  EffortSource,
  EquipmentGuide,
  EquipmentId,
  ExerciseCategory,
  ExerciseSpec,
  GoalId,
  LangCode,
  LocalizedText,
} from "../types/exercise";

const t = (zhCN: string, zhTW: string, en: string): LocalizedText => ({
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  en,
});

const lr = (base: string) => [`${base}_l`, `${base}_r`];

export const UI_DICT: Record<LangCode, Record<string, string>> = {
  "zh-CN": {
    subtitle: "3D 发力拆解",
    modeAnalyze: "分析模式",
    modeWorkout: "跟练模式",
    soon: "二期",
    searchPlaceholder: "搜目标、肌肉、器械或运动，空格分隔多词，如：握力 单杠",
    hotTitle: "快捷检索",
    resetAll: "清空筛选",
    goalTitle: "训练目标",
    equipTitle: "可用器械",
    verifiedCount: "已校验动作",
    correctBtn: "正确示范",
    mistakeBtn: "常见错误",
    viewEffortBtn: "看发力",
    viewStretchBtn: "看拉伸",
    arrowsBtn: "发力方向",
    steamBtn: "运动热气",
    xrayBtn: "X 光透视",
    layerMuscles: "肌肉",
    layerXray: "透视",
    layerBones: "纯骨骼",
    qualityLite: "流畅",
    qualityHd: "高清",
    qualityLoading: "切换中...",
    latinBtn: "解剖术语",
    resetViewBtn: "重置视角",
    gestureHint: "左键拖动旋转 · 滚轮缩放 · 悬停模型查看肌群估算",
    legDrive: "主力发力",
    legAssistHold: "协同与稳定",
    legMinor: "少量参与",
    legStretch: "明显拉伸",
    camFront: "正面",
    camHero45: "45°",
    camSide: "侧面",
    camBack: "背面",
    soreTitle: "发力自查",
    soreGoodLabel: "应有发力感",
    soreBadLabel: "异常警示（点击看错姿）",
    muscleTitle: "参与肌群与实时估算",
    expandAllBtn: "展开全部",
    collapseAllBtn: "收起明细",
    muscleUnit: "块追踪肌肉",
    locateHint: "点击任意肌群行或 3D 标签可在模型上高亮定位（再点取消）",
    clearFocusBtn: "取消定位",
    sideL: "左",
    sideR: "右",
    mistakeCuePrefix: "纠错要点：",
    modelEstimateNote: "数值为模型估算（非实测肌电 EMG）；拉伸比基于骨骼附着点实时长度计算。",
    hoverEstimateNote: "模型估算（非实测 EMG）",
    effortLabel: "发力",
    stretchLabel: "拉伸",
    noData: "无曲线",
    noStretchData: "无附着点",
    propErrorTitle: "单杠 3D 资产加载失败",
    propErrorBody: "未能加载单杠模型，反握引体向上已暂降级暂停，其余动作不受影响。",
    propRetryBtn: "重试加载单杠",
    propRetrying: "正在重试...",
    clipErrorTitle: "动作轨迹资产加载失败",
    clipErrorBody: "未能加载或校验该动作的固定 3D 轨迹文件，请重试；其余动作不受影响。",
    clipRetryBtn: "重试加载动作",
    curvesErrorTitle: "预烘焙肌群曲线不可用",
    curvesErrorBody: "未能加载或校验预烘焙拉伸曲线与包围盒资产，已停用实时测地线重算，请点击重试恢复。",
    curvesRetryBtn: "重试加载曲线",
    qualityErrorTitle: "高清内骨骼模型加载失败",
    qualityRetryBtn: "重试高清模型",
    sourceUpstream: "上游逐帧曲线 + 解剖拉伸",
    sourcePoseUse: "上游静力权重 + 解剖拉伸",
    sourceHybrid: "复用上游下肢曲线 + 托铃估算",
    sourceUnavailable: "仅解剖拉伸（纯拉伸姿态）",
    sportTitle: "降阶建议与安全要点",
    regressionLabel: "新手降阶",
    safetyLabel: "动作要点",
    sportsLabel: "适用场景",
    refPrefix: "参考标准：",
    modelPrefix: "3D 解剖模型：",
    colon: "：",
    roleDrive: "主力",
    roleAssist: "协同",
    roleHold: "稳定",
    roleMinor: "少量",
    roleStretch: "拉伸",
    categoryDynamic: "动态",
    categoryStatic: "静力",
    categoryStretch: "拉伸",
    staticHoldNote: "静态保持示范 · 可拖动旋转并切换正误对比",
    stretchPoseNote: "静态拉伸示范 · 已切换至「看拉伸」紫色视图",
    emptyTitle: "没有匹配的已校验动作",
    emptySub: "请放宽筛选条件，或点击下方按钮重置。",
    emptyReset: "清空全部筛选",
    loadingModel: "正在加载 3D 解剖模型（human-muscle-rig）...",
    workoutModalTitle: "跟练模式（二期规划）",
    workoutModalBody:
      "二期将支持按目标组合课表进入全屏计时跟练、组间休息与可选节拍音频。当前版本专注于分析模式，先把每个动作的发力与避坑看清楚。",
    workoutModalBtn: "返回分析模式",
    comingSoonTag: "待精修",
  },
  "zh-TW": {
    subtitle: "3D 發力拆解",
    modeAnalyze: "分析模式",
    modeWorkout: "跟練模式",
    soon: "二期",
    searchPlaceholder: "搜目標、肌肉、器械或運動，空格分隔多詞，如：握力 單槓",
    hotTitle: "快捷檢索",
    resetAll: "清空篩選",
    goalTitle: "訓練目標",
    equipTitle: "可用器械",
    verifiedCount: "已校驗動作",
    correctBtn: "正確示範",
    mistakeBtn: "常見錯誤",
    viewEffortBtn: "看發力",
    viewStretchBtn: "看拉伸",
    arrowsBtn: "發力方向",
    steamBtn: "運動熱氣",
    xrayBtn: "X 光透視",
    layerMuscles: "肌肉",
    layerXray: "透視",
    layerBones: "純骨骼",
    qualityLite: "流暢",
    qualityHd: "高清",
    qualityLoading: "切換中...",
    latinBtn: "解剖術語",
    resetViewBtn: "重置視角",
    gestureHint: "左鍵拖動旋轉 · 滾輪縮放 · 懸停模型查看肌群估算",
    legDrive: "主力發力",
    legAssistHold: "協同與穩定",
    legMinor: "少量參與",
    legStretch: "明顯拉伸",
    camFront: "正面",
    camHero45: "45°",
    camSide: "側面",
    camBack: "背面",
    soreTitle: "發力自查",
    soreGoodLabel: "應有發力感",
    soreBadLabel: "異常警示（點擊看錯姿）",
    muscleTitle: "參與肌群與即時估算",
    expandAllBtn: "展開全部",
    collapseAllBtn: "收起明細",
    muscleUnit: "塊追蹤肌肉",
    locateHint: "點擊任意肌群列或 3D 標籤可在模型上高亮定位（再點取消）",
    clearFocusBtn: "取消定位",
    sideL: "左",
    sideR: "右",
    mistakeCuePrefix: "糾錯要點：",
    modelEstimateNote: "數值為模型估算（非實測肌電 EMG）；拉伸比依骨骼附著點即時長度計算。",
    hoverEstimateNote: "模型估算（非實測 EMG）",
    effortLabel: "發力",
    stretchLabel: "拉伸",
    noData: "無曲線",
    noStretchData: "無附著點",
    propErrorTitle: "單槓 3D 資產載入失敗",
    propErrorBody: "未能載入單槓模型，反握引體向上已暫時降級暫停，其餘動作不受影響。",
    propRetryBtn: "重試載入單槓",
    propRetrying: "正在重試...",
    clipErrorTitle: "動作軌跡資產載入失敗",
    clipErrorBody: "未能載入或校驗該動作的固定 3D 軌跡檔，請重試；其餘動作不受影響。",
    clipRetryBtn: "重試載入動作",
    curvesErrorTitle: "預烘焙肌群曲線不可用",
    curvesErrorBody: "未能載入或校驗預烘焙拉伸曲線與包圍盒資產，已停用即時測地線重算，請點擊重試恢復。",
    curvesRetryBtn: "重試載入曲線",
    qualityErrorTitle: "高清內骨骼模型載入失敗",
    qualityRetryBtn: "重試高清模型",
    sourceUpstream: "上游逐幀曲線 + 解剖拉伸",
    sourcePoseUse: "上游靜力權重 + 解剖拉伸",
    sourceHybrid: "複用上游下肢曲線 + 托鈴估算",
    sourceUnavailable: "僅解剖拉伸（純拉伸姿態）",
    sportTitle: "降階建議與安全要點",
    regressionLabel: "新手降階",
    safetyLabel: "動作要點",
    sportsLabel: "適用場景",
    refPrefix: "參考標準：",
    modelPrefix: "3D 解剖模型：",
    colon: "：",
    roleDrive: "主力",
    roleAssist: "協同",
    roleHold: "穩定",
    roleMinor: "少量",
    roleStretch: "拉伸",
    categoryDynamic: "動態",
    categoryStatic: "靜力",
    categoryStretch: "拉伸",
    staticHoldNote: "靜態保持示範 · 可拖動旋轉並切換正誤對比",
    stretchPoseNote: "靜態拉伸示範 · 已切換至「看拉伸」紫色視圖",
    emptyTitle: "沒有符合條件的已校驗動作",
    emptySub: "請放寬篩選條件，或點擊下方按鈕重置。",
    emptyReset: "清空全部篩選",
    loadingModel: "正在載入 3D 解剖模型（human-muscle-rig）...",
    workoutModalTitle: "跟練模式（二期規劃）",
    workoutModalBody:
      "二期將支援按目標組合課表進入全螢幕計時跟練與組間休息提示。目前版本專注於分析模式，先把每個動作的正確發力看清楚。",
    workoutModalBtn: "返回分析模式",
    comingSoonTag: "待精修",
  },
  en: {
    subtitle: "3D Biomechanics",
    modeAnalyze: "Analyze",
    modeWorkout: "Guided",
    soon: "Phase 2",
    searchPlaceholder: "Search goals, muscles, gear or sports (e.g. grip pull)",
    hotTitle: "Quick Filters",
    resetAll: "Reset",
    goalTitle: "Training Goals",
    equipTitle: "Equipment",
    verifiedCount: "Verified Exercises",
    correctBtn: "Proper Form",
    mistakeBtn: "Mistakes",
    viewEffortBtn: "Effort",
    viewStretchBtn: "Stretch",
    arrowsBtn: "Force Vector",
    steamBtn: "Motion Steam",
    xrayBtn: "X-Ray",
    layerMuscles: "Muscles",
    layerXray: "X-Ray",
    layerBones: "Skeleton",
    qualityLite: "Smooth",
    qualityHd: "HD",
    qualityLoading: "Loading...",
    latinBtn: "Anatomy Terms",
    resetViewBtn: "Reset View",
    gestureHint: "Drag to orbit · Scroll to zoom · Hover any muscle for live estimate",
    legDrive: "Primary",
    legAssistHold: "Assist / Core",
    legMinor: "Minor",
    legStretch: "Stretched",
    camFront: "Front",
    camHero45: "45°",
    camSide: "Side",
    camBack: "Back",
    soreTitle: "Beginner Self-Check",
    soreGoodLabel: "Expected Feel",
    soreBadLabel: "Warning Sign (Click for Mistake)",
    muscleTitle: "Active Muscles (Model Estimate)",
    expandAllBtn: "Show All",
    collapseAllBtn: "Collapse",
    muscleUnit: "tracked muscles",
    locateHint: "Click any muscle row or 3D pin to highlight it on the rig (click again to clear)",
    clearFocusBtn: "Clear focus",
    sideL: "L",
    sideR: "R",
    mistakeCuePrefix: "Fix: ",
    modelEstimateNote:
      "Values are model estimates, not measured EMG. Stretch ratio is computed live from bone attachments.",
    hoverEstimateNote: "Model estimate (non-EMG)",
    effortLabel: "Effort",
    stretchLabel: "Stretch",
    noData: "No curve",
    noStretchData: "No attachments",
    propErrorTitle: "Pull-Up Bar Asset Unavailable",
    propErrorBody:
      "Failed to load the pull-up bar 3D prop. Chin-Up playback is paused in degraded state; other exercises remain usable.",
    propRetryBtn: "Retry Pull-Up Bar",
    propRetrying: "Retrying...",
    clipErrorTitle: "Baked Motion Clip Unavailable",
    clipErrorBody:
      "Failed to load or verify this exercise's baked 3D clip. Please retry; other exercises remain usable.",
    clipRetryBtn: "Retry Motion Clip",
    curvesErrorTitle: "Pre-Baked Stretch Curves Unavailable",
    curvesErrorBody:
      "Failed to load or verify pre-baked stretch curves and bounds. Runtime geodesic recalculation stays disabled; click retry to recover.",
    curvesRetryBtn: "Retry Curves",
    qualityErrorTitle: "HD Skeleton Model Load Failed",
    qualityRetryBtn: "Retry HD Model",
    sourceUpstream: "Upstream effort curves + attachment stretch",
    sourcePoseUse: "Upstream static weights + attachment stretch",
    sourceHybrid: "Upstream squat lower-body curves + goblet hold est.",
    sourceUnavailable: "Attachment stretch only (pure stretch pose)",
    sportTitle: "Regressions & Safety",
    regressionLabel: "Beginner Option",
    safetyLabel: "Key Cue",
    sportsLabel: "Sports Fit",
    refPrefix: "Reference: ",
    modelPrefix: "3D Anatomy Rig: ",
    colon: ": ",
    roleDrive: "Primary",
    roleAssist: "Assist",
    roleHold: "Core",
    roleMinor: "Minor",
    roleStretch: "Stretch",
    categoryDynamic: "Dynamic",
    categoryStatic: "Static",
    categoryStretch: "Stretch",
    staticHoldNote: "Static isometric hold · Drag to inspect or toggle mistake comparison",
    stretchPoseNote: "Static stretch pose · Switched to violet Stretch view",
    emptyTitle: "No verified exercises match",
    emptySub: "Relax one filter or reset all filters below.",
    emptyReset: "Clear All Filters",
    loadingModel: "Loading 3D anatomical rig (human-muscle-rig)...",
    workoutModalTitle: "Guided Workout Mode (Phase 2)",
    workoutModalBody:
      "Phase 2 will add full-screen timed routines with rest cues and optional royalty-free pacing audio. Focus on mastering clean mechanics in Analyze Mode first.",
    workoutModalBtn: "Back to Analyze",
    comingSoonTag: "In Calibration",
  },
};

export const EFFORT_SOURCE_KEY: Record<EffortSource, string> = {
  upstream_clip: "sourceUpstream",
  upstream_pose_use: "sourcePoseUse",
  hybrid_estimate: "sourceHybrid",
  unavailable: "sourceUnavailable",
};

export const CATEGORY_LABEL_KEY: Record<ExerciseCategory, string> = {
  dynamic: "categoryDynamic",
  static_hold: "categoryStatic",
  stretch: "categoryStretch",
};

export const GOALS: { id: GoalId; label: LocalizedText }[] = [
  { id: "fat_loss", label: t("减脂燃脂", "減脂燃脂", "Fat Loss") },
  { id: "grip", label: t("手臂与握力", "手臂與握力", "Arms & Grip") },
  { id: "pull", label: t("提拉与背力", "提拉與背力", "Pull & Back") },
  { id: "posture", label: t("护腰与体态", "護腰與體態", "Posture & Core") },
  { id: "beginner", label: t("零基础入门", "零基礎入門", "Beginner") },
];

export const HOT_QUERIES: { query: string; label: LocalizedText }[] = [
  { query: "握力 单杠", label: t("握力提拉", "握力提拉", "Grip & Pull") },
  { query: "减脂 徒手", label: t("徒手燃脂", "徒手燃脂", "Bodyweight Burn") },
  { query: "哑铃 深蹲", label: t("高脚杯深蹲", "高腳杯深蹲", "Goblet Squat") },
  { query: "核心 腹肌", label: t("护颈练腹", "護頸練腹", "Neck-Safe Core") },
  { query: "拉伸", label: t("拉伸放松", "拉伸放鬆", "Stretch") },
];

export const EQUIPMENT_GUIDES: Record<EquipmentId, EquipmentGuide> = {
  bodyweight: {
    id: "bodyweight",
    name: t("纯徒手", "純徒手", "Bodyweight"),
    summary: t(
      "零器械上手，已完整上架上游 8 项动态动作中的 7 项徒手动作、动态臀桥、前臂平板支撑与 6 项静力/拉伸姿态，全部配真实逐肌肉估算与解剖拉伸。",
      "零器械上手，已完整上架上游 8 項動態動作中的 7 項徒手動作、動態臀橋、前臂平板支撐與 6 項靜力/拉伸姿態，全部配真實逐肌肉估算與解剖拉伸。",
      "Zero gear required. Includes all 7 bodyweight upstream dynamic clips, dynamic Glute Bridge, Forearm Plank, and 6 verified static holds and stretches."
    ),
  },
  dumbbell: {
    id: "dumbbell",
    name: t("哑铃", "啞鈴", "Dumbbell"),
    summary: t(
      "按单手哑铃 / 双手各持 / 双手共持单哑铃细分。已按 Dan John 竖直仰掌托底标准重做高脚杯深蹲，其余单臂划船/弯举/侧平举将于 M2-04 逐项精修上架。",
      "按單手啞鈴 / 雙手各持 / 雙手共持單啞鈴細分。已按 Dan John 豎直仰掌托底標準重做高腳杯深蹲，其餘單臂划船/彎舉/側平舉將於 M2-04 逐項精修上架。",
      "Subdivided into single-hand, dual-hand, and two-hand single holds. Goblet Squat uses the verified Dan John vertical palm-cupped clip; rows, curls, and raises arrive in M2-04."
    ),
  },
  barbell: {
    id: "barbell",
    name: t("家庭杠铃", "家庭槓鈴", "Home Barbell"),
    comingSoon: true,
    summary: t(
      "面向居家直杆/短杆地面可起动作（罗马尼亚硬拉、杠铃划船、站姿推举、杠铃弯举），将于 M2-04 经离线固定 Clip 校验后逐项上架。",
      "面向居家直桿/短桿地面可起動作（羅馬尼亞硬舉、槓鈴划船、站姿推舉、槓鈴彎舉），將於 M2-04 經離線固定 Clip 校驗後逐項上架。",
      "Floor-started home barbell lifts (RDL, Bent-Over Row, Overhead Press, Barbell Curl) arrive in M2-04 after per-lift geometry audits."
    ),
  },
  pullup_bar: {
    id: "pullup_bar",
    name: t("单杠", "單槓", "Pull-Up Bar"),
    summary: t(
      "上肢垂直提拉与抓握核心器械。已上架反握引体向上；标准正握引体与悬垂屈膝举腿将于 M2-04 补齐。",
      "上肢垂直提拉與抓握核心器械。已上架反握引體向上；標準正握引體與懸垂屈膝舉腿將於 M2-04 補齊。",
      "Primary vertical pulling & grip tool. Chin-Up is verified; Pull-Up and Hanging Knee Raise arrive in M2-04."
    ),
  },
  power_twister: {
    id: "power_twister",
    name: t("臂力棒", "臂力棒", "Power Twister"),
    comingSoon: true,
    summary: t(
      "正在 M2-04 逐项精修弹簧弯折路径与手掌刚体贴合，日常练习必套防脱绳并 4 秒慢放防回弹。",
      "正在 M2-04 逐項精修彈簧彎折路徑與手掌剛體貼合，日常練習必套防脫繩並 4 秒慢放防回彈。",
      "Three power-twister lifts undergo spring-bend and palm-grip calibration in M2-04. Always use wrist straps and slow 4s eccentrics."
    ),
  },
  gym: {
    id: "gym",
    name: t("健身房器械", "健身房器械", "Gym Machines"),
    comingSoon: true,
    summary: t(
      "数据架构已预留高位下拉、坐姿划船、龙门架与腿举等健身房固定器械扩展位，二期按统一校验标准追加。",
      "資料架構已預留高位下拉、坐姿划船、龍門架與腿舉等健身房固定器械擴充位，二期依統一校驗標準追加。",
      "Schema reserves gym cable and plate-loaded machines for Phase 2 expansion."
    ),
  },
};

/**
 * M2-03 Verified Catalog (17 entries):
 * - 8/8 Upstream Baked Dynamic Clips + Dan John Goblet Squat Baked Clip + Dynamic Glute Bridge Baked Clip = 10 dynamic exercises
 * - 7 Static Holds & Stretches (including Forearm Plank Baked Clip + 6 Independent Upstream Compiled Poses)
 */
export const EXERCISES: ExerciseSpec[] = [
  // ── 1. Bodyweight Squat (Upstream Clip 1/8 · Engine-Roar Motion Steam Pilot) ─
  {
    id: "bodyweight_squat",
    name: t("徒手深蹲", "徒手深蹲", "Bodyweight Squat"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["fat_loss", "beginner", "posture"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "squat",
    steamPilot: true,
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("下肢基础力量", "下肢基礎力量", "Lower-Body Strength"),
      t("高效燃脂", "高效燃脂", "Fat Burn"),
      t("护膝基础", "護膝基礎", "Knee-Safe Base"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("爬山", "爬山", "Hiking"), t("篮球", "籃球", "Basketball")],
    rx: t("12–15次 × 3组 · 组休 45–60s", "12–15次 × 3組 · 組休 45–60s", "12–15 reps × 3 sets · 45–60s rest"),
    regressionTip: t(
      "身后放一把椅子，臀部向后轻触椅面即站起，快速建立正确屈髋重心。",
      "身後放一把椅子，臀部向後輕觸椅面即站起，快速建立正確屈髖重心。",
      "Squat back to gently tap a chair behind you to learn balanced hip-hinge depth."
    ),
    soreGood: t(
      "大腿前侧（股四头肌）与臀大肌均匀发酸发胀。",
      "大腿前側（股四頭肌）與臀大肌均勻發痠發脹。",
      "Front thighs (quads) and glutes working evenly."
    ),
    soreBad: t(
      "膝盖内侧扭痛（膝内扣）、蹲底腰酸或脚跟翘起前扑。",
      "膝蓋內側扭痛（膝內扣）、蹲底腰痠或腳跟翹起前撲。",
      "Inner knee twist (valgus), lumbar rounding, or heels lifting."
    ),
    safetyTip: t(
      "双脚略宽于肩、脚尖微外展约 15°，下蹲全程让膝盖对准脚尖方向，重心稳在全脚掌。",
      "雙腳略寬於肩、腳尖微外展約 15°，下蹲全程讓膝蓋對準腳尖方向，重心穩在全腳掌。",
      "Feet slightly wider than shoulders, toes out ~15°, track knees over toes over mid-foot."
    ),
    authorityRef: "NSCA Essentials / ExRx.net / Squat University",
    breathPhases: [
      t("1. 吸气收腹", "1. 吸氣收腹", "1. Inhale & Brace"),
      t("2. 屈髋下蹲", "2. 屈髖下蹲", "2. Descent"),
      t("3. 底部稳住", "3. 底部穩住", "3. Bottom Hold"),
      t("4. 呼气蹬起", "4. 呼氣蹬起", "4. Exhale & Drive"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius")], role: "drive", plain: t("大腿前侧（股四头肌）", "大腿前側（股四頭肌）", "Quads (Vastus Group)"), anatomy: "Quadriceps femoris (vastus)" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（伸髋站起）", "臀大肌（伸髖站起）", "Glutes (Hip Drive)"), anatomy: "Gluteus maximus" },
      { ids: [...lr("adductor_magnus"), ...lr("rectus_femoris")], role: "drive", plain: t("大腿内侧大收肌与股直肌", "大腿內側大收肌與股直肌", "Adductor Magnus & Rectus Femoris"), anatomy: "Adductor magnus / Rectus femoris" },
      { ids: [...lr("gluteus_medius"), ...lr("gastrocnemius_medial"), ...lr("gastrocnemius_lateral"), ...lr("soleus")], role: "assist", plain: t("臀中肌与小腿稳踝肌群", "臀中肌與小腿穩踝肌群", "Glute Medius & Calves"), anatomy: "Gluteus medius / Triceps surae" },
      { ids: [...lr("erector_spinae"), ...lr("deep_spinal_muscles"), ...lr("rectus_abdominis"), ...lr("transversus_abdominis")], role: "hold", plain: t("竖脊肌与腹部核心", "豎脊肌與腹部核心", "Spinal Erectors & Core"), anatomy: "Erector spinae / Abdominals" },
      { ids: [...lr("biceps_femoris_long"), ...lr("semitendinosus"), ...lr("semimembranosus"), ...lr("tibialis_anterior")], role: "minor", plain: t("大腿后侧腘绳肌与胫骨前肌", "大腿後側膕繩肌與脛骨前肌", "Hamstrings & Tibialis Anterior"), anatomy: "Hamstrings / Tibialis anterior" },
    ],
    keywords: "深蹲 徒手 减脂 减肥 大腿 臀部 跑步 爬山 护膝 篮球 零基础 squat shendun shen dun",
    motion: {
      kind: "clip",
      clipName: "squat",
      mistakes: [
        {
          id: "knee_valgus",
          label: t("膝盖内扣", "膝蓋內扣", "Knee Valgus"),
          summary: t("下蹲或站起时双膝向内夹紧，膝关节偏离脚尖方向并承受扭转剪切力。", "下蹲或站起時雙膝向內夾緊，膝關節偏離腳尖方向並承受扭轉剪切力。", "Knees collapsing inward away from toe alignment during descent or drive."),
          cue: t("发力时主动想象双脚向外“拧开地板”，保持膝盖始终朝向第二、三脚趾方向。", "發力時主動想像雙腳向外「擰開地板」，保持膝蓋始終朝向第二、三腳趾方向。", "Actively push knees outward to track over your 2nd–3rd toes."),
          offsets: {
            thigh_l: { abduction: -14, rotation: -18 },
            thigh_r: { abduction: -14, rotation: -18 },
          },
          riskJoints: ["shin_l", "shin_r"],
        },
        {
          id: "lumbar_round",
          label: t("蹲底弓腰", "蹲底弓腰", "Lumbar Rounding"),
          summary: t("蹲底超出髋踝活动度导致骨盆后卷（眨眼），下腰椎被迫弯折承压。", "蹲底超出髖踝活動度導致骨盆後捲（眨眼），下腰椎被迫彎折承壓。", "Posterior pelvic tilt (butt-wink) at bottom forcing lumbar flexion under load."),
          cue: t("下蹲停在腰背刚要变圆之前，收紧腹部保持肋骨与骨盆相对中立。", "下蹲停在腰背剛要變圓之前，收緊腹部保持肋骨與骨盆相對中立。", "Stop right before your lower back rounds and keep ribs stacked over pelvis."),
          offsets: {
            spine_01: { flexion: 10 },
            spine_02: { flexion: 12 },
            spine_03: { flexion: 8 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
        {
          id: "heel_lift",
          label: t("脚跟离地", "腳跟離地", "Heel Lift"),
          summary: t("踝背屈不足或重心过度前移，脚跟翘起由前脚掌与膝盖前侧硬顶。", "踝背屈不足或重心過度前移，腳跟翹起由前腳掌與膝蓋前側硬頂。", "Weight shifts onto toes with heels lifting off the floor, overloading front knees."),
          cue: t("下蹲前先向后微坐髋部，把脚跟、大脚球与小脚球三点稳踩地面，必要时垫薄垫。", "下蹲前先向後微坐髖部，把腳跟、大腳球與小腳球三點穩踩地面，必要時墊薄墊。", "Sit hips back over mid-foot with tripod foot contact; use slight heel elevation if needed."),
          offsets: {
            foot_l: { dorsiflexion: -10 },
            foot_r: { dorsiflexion: -10 },
            toes_l: { extension: 14 },
            toes_r: { extension: 14 },
            spine_02: { flexion: 9 },
          },
          riskJoints: ["foot_l", "foot_r"],
        },
      ],
    },
  },

  // ── 2. Dumbbell Goblet Squat (Two-hand single dumbbell, recalibrated in M2-03)
  {
    id: "dumbbell_goblet_squat",
    name: t("哑铃高脚杯深蹲", "啞鈴高腳杯深蹲", "Dumbbell Goblet Squat"),
    category: "dynamic",
    venue: "both",
    equipment: "dumbbell",
    dumbbellGrip: "two_hand_single",
    level: t("负重深蹲入门", "負重深蹲入門", "Loaded Squat Entry"),
    goals: ["fat_loss", "posture", "beginner", "grip"],
    defaultCamera: "hero45",
    prop: "goblet_dumbbell",
    effortSource: "hybrid_estimate",
    effortClipName: "squat",
    isometricEffortById: {
      biceps_brachii_long_l: 42,
      biceps_brachii_long_r: 42,
      biceps_brachii_short_l: 42,
      biceps_brachii_short_r: 42,
      brachialis_l: 46,
      brachialis_r: 46,
      deltoid_anterior_l: 34,
      deltoid_anterior_r: 34,
      flexor_digitorum_profundus_l: 38,
      flexor_digitorum_profundus_r: 38,
    },
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("负重臀腿增力", "負重臀腿增力", "Loaded Leg Strength"),
      t("核心抗前倾", "核心抗前傾", "Upright Core Brace"),
      t("胸前托铃稳态", "胸前托鈴穩態", "Upper-Back & Hold"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("爬山", "爬山", "Hiking"), t("篮球", "籃球", "Basketball")],
    rx: t("10–12次 × 3组 · 双手共持单哑铃竖直捧于胸前", "10–12次 × 3組 · 雙手共持單啞鈴豎直捧於胸前", "10–12 reps × 3 sets · Two hands cupping one vertical dumbbell"),
    regressionTip: t(
      "若蹲底脚跟易翘起，可在脚后跟下垫薄书或折叠瑜伽垫，同时先用 4–8 kg 轻哑铃建立直背深蹲感。",
      "若蹲底腳跟易翹起，可在腳後跟下墊薄書或折疊瑜珈墊，同時先用 4–8 kg 輕啞鈴建立直背深蹲感。",
      "Elevate heels slightly on a folded mat if tight ankles lift your heels; start with 4–8 kg."
    ),
    soreGood: t(
      "大腿前侧、臀大肌发力，配合上背与双臂托铃的稳定发紧感。",
      "大腿前側、臀大肌發力，配合上背與雙臂托鈴的穩定發緊感。",
      "Quads and glutes driving upward with braced core and steady chest-front hold."
    ),
    soreBad: t(
      "膝盖内扣、蹲底弓腰（骨盆眨眼）或胸口前塌耸肩。",
      "膝蓋內扣、蹲底弓腰（骨盆眨眼）或胸口前塌聳肩。",
      "Knee valgus, lumbar butt-wink at the bottom, or forward torso collapse."
    ),
    safetyTip: t(
      "单只哑铃竖直紧贴胸前，双掌掌心向上托住上铃片底面，双肘朝下收紧，下蹲停在腰背刚要变圆之前。",
      "單隻啞鈴豎直緊貼胸前，雙掌掌心向上托住上鈴片底面，雙肘朝下收緊，下蹲停在腰背剛要變圓之前。",
      "Hold one vertical dumbbell tight to chest with palms cupping the top plate underside and elbows tucked down."
    ),
    authorityRef: "Dan John Goblet Squat / Squat University / NSCA",
    breathPhases: [
      t("1. 胸前捧铃吸气", "1. 胸前捧鈴吸氣", "1. Goblet Hold & Inhale"),
      t("2. 控速屈髋下蹲", "2. 控速屈髖下蹲", "2. Controlled Squat"),
      t("3. 蹲底挺胸稳住", "3. 蹲底挺胸穩住", "3. Tall Bottom"),
      t("4. 呼气蹬地站起", "4. 呼氣蹬地站起", "4. Exhale & Drive"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius")], role: "drive", plain: t("大腿前侧（股四头肌）", "大腿前側（股四頭肌）", "Quads (Vastus Group)"), anatomy: "Quadriceps femoris (vastus)" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（伸髋发力）", "臀大肌（伸髖發力）", "Glutes (Hip Drive)"), anatomy: "Gluteus maximus" },
      { ids: [...lr("adductor_magnus"), ...lr("rectus_femoris")], role: "drive", plain: t("大腿内侧大收肌与股直肌", "大腿內側大收肌與股直肌", "Adductor Magnus & Rectus Femoris"), anatomy: "Adductor magnus / Rectus femoris" },
      { ids: [...lr("erector_spinae"), ...lr("transversus_abdominis"), ...lr("rectus_abdominis")], role: "hold", plain: t("竖脊肌与核心抗前倾", "豎脊肌與核心抗前傾", "Upright Core & Spine"), anatomy: "Erector spinae / Abdominals" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short"), ...lr("brachialis"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("双臂与前臂托铃稳定", "雙臂與前臂托鈴穩定", "Goblet Arms & Grip"), anatomy: "Biceps / Brachialis / Grip" },
      { ids: [...lr("gastrocnemius_medial"), ...lr("gastrocnemius_lateral"), ...lr("soleus"), ...lr("biceps_femoris_long")], role: "minor", plain: t("小腿与腘绳肌辅助稳态", "小腿與膕繩肌輔助穩態", "Calves & Hamstrings"), anatomy: "Calves / Hamstrings" },
    ],
    keywords: "哑铃 高脚杯 深蹲 单哑铃 双手共持 减脂 臀腿 护腰 跑步 爬山 篮球 握力 goblet squat yaling gaojiaobei gao jiao bei shendun shen dun",
    motion: {
      kind: "baked_clip",
      clipUrl: "/assets/clips/goblet_squat.clip.json",
      mistakes: [
        {
          id: "knee_valgus",
          label: t("膝盖内扣", "膝蓋內扣", "Knee Valgus"),
          summary: t("负重下蹲或蹬起时双膝向内夹紧，膝与脚尖投影分离。", "負重下蹲或蹬起時雙膝向內夾緊，膝與腳尖投影分離。", "Knees collapsing inward under load during descent or ascent."),
          cue: t("双膝主动朝脚尖方向打开，蹲底时双肘轻抵大腿内侧作宽度提醒。", "雙膝主動朝腳尖方向打開，蹲底時雙肘輕抵大腿內側作寬度提醒。", "Drive knees out over toes; let elbows lightly cue inner thighs at the bottom."),
          offsets: {
            thigh_l: { abduction: -14, rotation: -18 },
            thigh_r: { abduction: -14, rotation: -18 },
          },
          riskJoints: ["shin_l", "shin_r"],
        },
        {
          id: "lumbar_round",
          label: t("蹲底弓腰", "蹲底弓腰", "Lumbar Butt-Wink"),
          summary: t("蹲底骨盆后卷伴随下腰段明显弯曲，胸前负重把剪切力放大到腰椎。", "蹲底骨盆後捲伴隨下腰段明顯彎曲，胸前負重把剪切力放大到腰椎。", "Lumbar rounding at the bottom amplifies shear load on the lower spine."),
          cue: t("收紧腹壁、微微挺胸，控制在骨盆中立范围内下蹲即可，不必强求过低。", "收緊腹壁、微微挺胸，控制在骨盆中立範圍內下蹲即可，不必強求過低。", "Keep chest proud and stop just above the depth where your pelvis tucks."),
          offsets: {
            spine_01: { flexion: 11 },
            spine_02: { flexion: 12 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
        {
          id: "forward_collapse",
          label: t("含胸前塌", "含胸前塌", "Forward Collapse"),
          summary: t("下蹲时胸口塌陷、上背圆拱且双肩耸起，哑铃前坠把重心拉离全脚掌。", "下蹲時胸口塌陷、上背圓拱且雙肩聳起，啞鈴前墜把重心拉離全腳掌。", "Chest drops and upper back rounds forward, pulling the dumbbell away from center of mass."),
          cue: t("把哑铃贴近胸骨、双肩下沉夹紧腋下，下蹲全程胸口朝前不弯驼。", "把啞鈴貼近胸骨、雙肩下沉夾緊腋下，下蹲全程胸口朝前不彎駝。", "Pin the dumbbell close to your sternum, depress shoulders, and keep your chest upright."),
          offsets: {
            spine_03: { flexion: 12 },
            spine_04: { flexion: 11 },
            spine_05: { flexion: 7 },
          },
          riskJoints: ["spine_03", "spine_04"],
        },
      ],
    },
  },

  // ── 3. Standard Push-Up (Upstream Clip 2/8) ─────────────────────────────────
  {
    id: "standard_push_up",
    name: t("标准俯卧撑", "標準伏地挺身", "Standard Push-Up"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("新手入门（可降阶）", "新手入門（可降階）", "Beginner+"),
    goals: ["beginner", "fat_loss"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "push_up",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("胸肌与推力基础", "胸肌與推力基礎", "Chest & Push Power"),
      t("全身核心稳定", "全身核心穩定", "Full-Body Core"),
    ],
    sports: [t("体测", "體測", "Fitness Test"), t("篮球", "籃球", "Basketball"), t("游泳", "游泳", "Swimming")],
    rx: t("8–12次 × 3组 · 做不标准先用上斜扶桌", "8–12次 × 3組 · 做不標準先用上斜扶桌", "8–12 reps × 3 sets · Incline regression"),
    regressionTip: t(
      "双手撑在稳固餐桌沿做上斜俯卧撑，先保证从头到脚成直线、不塌腰。",
      "雙手撐在穩固餐桌沿做上斜伏地挺身，先保證從頭到腳成直線、不塌腰。",
      "Elevate hands on a sturdy table (incline push-up) to maintain a straight rigid torso."
    ),
    soreGood: t(
      "胸部（胸大肌）、大臂后侧（肱三头肌）与腹部收紧感。",
      "胸部（胸大肌）、大臂後側（肱三頭肌）與腹部收緊感。",
      "Chest, triceps, and braced core."
    ),
    soreBad: t(
      "肩膀前侧夹痛（手肘 90° 外张）、下腰酸痛（塌腰）或颈前酸僵。",
      "肩膀前側夾痛（手肘 90° 外張）、下腰痠痛（塌腰）或頸前痠僵。",
      "Front shoulder pinch (flared elbows), sagging lower back, or dropped head."
    ),
    safetyTip: t(
      "大臂与躯干保持约 45° 箭矢形，全程轻夹臀、收紧腹部，头颈随躯干保持一条直线。",
      "大臂與軀幹保持約 45° 箭矢形，全程輕夾臀、收緊腹部，頭頸隨軀幹保持一條直線。",
      "Keep elbows ~45° from your torso, brace glutes and abs, and keep neck neutral."
    ),
    authorityRef: "NSCA Essentials / ExRx.net",
    breathPhases: [
      t("1. 撑直收腹", "1. 撐直收腹", "1. Brace & Inhale"),
      t("2. 控速下放", "2. 控速下放", "2. Lower ~45°"),
      t("3. 底部稳住", "3. 底部穩住", "3. Solid Bottom"),
      t("4. 呼气推起", "4. 呼氣推起", "4. Exhale & Press"),
    ],
    muscles: [
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_clavicular"), ...lr("pectoralis_major_abdominal")], role: "drive", plain: t("胸大肌（推起主力）", "胸大肌（推起主力）", "Chest (Pectoralis Major)"), anatomy: "Pectoralis major" },
      { ids: lr("deltoid_anterior"), role: "drive", plain: t("三角肌前束（肩前推力）", "三角肌前束（肩前推力）", "Anterior Deltoid"), anatomy: "Deltoid, front part" },
      { ids: [...lr("triceps_lateral"), ...lr("triceps_long"), ...lr("triceps_medial")], role: "drive", plain: t("大臂后侧（肱三头肌）", "大臂後側（肱三頭肌）", "Triceps Brachii"), anatomy: "Triceps brachii" },
      { ids: lr("serratus_anterior"), role: "assist", plain: t("前锯肌（稳固肩胛）", "前鋸肌（穩固肩胛）", "Serratus Anterior"), anatomy: "Serratus anterior" },
      { ids: [...lr("rectus_abdominis"), ...lr("external_oblique"), ...lr("internal_oblique"), ...lr("transversus_abdominis")], role: "hold", plain: t("腹部核心（抗塌腰）", "腹部核心（抗塌腰）", "Abdominal Core"), anatomy: "Abdominal wall" },
      { ids: [...lr("erector_spinae"), ...lr("gluteus_maximus"), ...lr("pectoralis_minor")], role: "minor", plain: t("臀大肌、竖脊肌与胸小肌", "臀大肌、豎脊肌與胸小肌", "Glutes, Erectors & Pec Minor"), anatomy: "Gluteus maximus / Erector spinae" },
    ],
    keywords: "俯卧撑 徒手 胸肌 三头 推力 体测 零基础 居家 篮球 pushup fuwocheng fu wo cheng",
    motion: {
      kind: "clip",
      clipName: "push_up",
      mistakes: [
        {
          id: "elbow_flare",
          label: t("手肘 90° 外张", "手肘 90° 外張", "90° Elbow Flare"),
          summary: t("下放时双大臂横向张开呈 T 字形，肩峰下空间受挤压易引发肩前夹痛。", "下放時雙大臂橫向張開呈 T 字形，肩峰下空間受擠壓易引發肩前夾痛。", "Upper arms flare out to a 90° T-shape, increasing front-shoulder impingement stress."),
          cue: t("双掌略向地面外旋发力，将大臂与躯干夹角收至约 45° 箭矢形。", "雙掌略向地面外旋發力，將大臂與軀幹夾角收至約 45° 箭矢形。", "Screw palms lightly into the floor and tuck elbows to ~45° from your ribs."),
          offsets: {
            upper_arm_l: { abduction: 26 },
            upper_arm_r: { abduction: 26 },
          },
          riskJoints: ["upper_arm_l", "upper_arm_r"],
        },
        {
          id: "hip_sag",
          label: t("塌腰掉髋", "塌腰掉髖", "Lower-Back Sag"),
          summary: t("核心松懈导致骨盆下沉、腰椎过度反弓，下背代替胸腹承受剪切压力。", "核心鬆懈導致骨盆下沉、腰椎過度反弓，下背代替胸腹承受剪切壓力。", "Core relaxes so hips sag below the shoulder-ankle line, compressing the lumbar spine."),
          cue: t("全程轻夹臀部、肚脐向脊柱方向收紧，让胸口与髋部同起同落。", "全程輕夾臀部、肚臍向脊柱方向收緊，讓胸口與髖部同起同落。", "Squeeze glutes and brace abs so hips and chest rise together as one rigid plank."),
          offsets: {
            spine_01: { flexion: -7 },
            spine_02: { flexion: -7 },
            pelvis: { flexion: 12 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
        {
          id: "head_drop",
          label: t("低头探颈", "低頭探頸", "Head Drop"),
          summary: t("下降时头先向地面探落、下巴前伸，借低头假装触地并压迫颈椎。", "下降時頭先向地面探落、下巴前伸，借低頭假裝觸地並壓迫頸椎。", "Head drops toward the floor ahead of the chest, straining the cervical spine."),
          cue: t("轻收下巴让后脑勺与上背成直线，视线看双掌斜前方地面。", "輕收下巴讓後腦勺與上背成直線，視線看雙掌斜前方地面。", "Tuck your chin lightly so the back of your head stays inline with your upper back."),
          offsets: {
            neck_01: { flexion: 12 },
            neck_02: { flexion: 10 },
            head: { flexion: 10 },
          },
          riskJoints: ["neck_01", "head"],
        },
      ],
    },
  },

  // ── 4. Chin-Up (Upstream Clip 3/8) ──────────────────────────────────────────
  {
    id: "chin_up",
    name: t("反握引体向上", "反握引體向上", "Chin-Up"),
    category: "dynamic",
    venue: "both",
    equipment: "pullup_bar",
    level: t("单杠入门首选", "單槓入門首選", "Pull-Up Entry"),
    goals: ["pull", "grip"],
    defaultCamera: "hero45",
    prop: "pullup_bar",
    effortSource: "upstream_clip",
    effortClipName: "chin_up",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("上肢提拉力量", "上肢提拉力量", "Pulling Strength"),
      t("抓握耐力", "抓握耐力", "Grip Strength"),
      t("背阔与二头", "背闊與二頭", "Lats & Biceps"),
    ],
    sports: [t("攀岩", "攀岩", "Climbing"), t("体测", "體測", "Fitness Test"), t("羽毛球", "羽毛球", "Badminton")],
    rx: t("4–10次 × 3组 · 掌心朝向自己、与肩同宽", "4–10次 × 3組 · 掌心朝向自己、與肩同寬", "4–10 reps × 3 sets · Palms facing you"),
    regressionTip: t(
      "拉不上去时先练直臂悬垂 20 秒与踩凳跳至顶点后 4 秒离心慢放。",
      "拉不上去時先練直臂懸垂 20 秒與踩凳跳至頂點後 4 秒離心慢放。",
      "Practice 20s dead hangs and 4-second slow eccentric lowers from a step."
    ),
    soreGood: t(
      "大臂前侧（肱二头肌）、腋后上背（背阔肌）与前臂抓握肌。",
      "大臂前側（肱二頭肌）、腋後上背（背闊肌）與前臂抓握肌。",
      "Biceps, lats under the armpits, and forearm grip."
    ),
    soreBad: t(
      "耸肩脖子僵硬、伸下巴够杠或腰椎过度反弓晃动。",
      "聳肩脖子僵硬、伸下巴夠槓或腰椎過度反弓晃動。",
      "Neck crunching, craning chin over bar, or excessive lower-back arching."
    ),
    safetyTip: t(
      "启动前先沉肩远离耳朵，发力时想象双肘向躯干两侧与裤兜方向下拉，胸口找杠。",
      "啟動前先沉肩遠離耳朵，發力時想像雙肘向軀幹兩側與褲兜方向下拉，胸口找槓。",
      "Depress shoulders away from ears first, then drive elbows down toward your ribs."
    ),
    authorityRef: "NSCA Essentials / ExRx.net / Jeff Nippard",
    breathPhases: [
      t("1. 悬垂沉肩", "1. 懸垂沉肩", "1. Hang & Depress"),
      t("2. 呼气拉起", "2. 呼氣拉起", "2. Exhale & Pull"),
      t("3. 顶峰停顿", "3. 頂峰停頓", "3. Top Pause"),
      t("4. 吸气慢放", "4. 吸氣慢放", "4. Slow Lower"),
    ],
    muscles: [
      { ids: lr("latissimus_dorsi"), role: "drive", plain: t("背阔肌（上背提拉主力）", "背闊肌（上背提拉主力）", "Lats (Upper Back)"), anatomy: "Latissimus dorsi" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short"), ...lr("brachialis")], role: "drive", plain: t("肱二头肌与肱肌（屈肘主力）", "肱二頭肌與肱肌（屈肘主力）", "Biceps & Brachialis"), anatomy: "Biceps brachii / Brachialis" },
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_abdominal"), ...lr("teres_major")], role: "drive", plain: t("胸大肌下缘与大圆肌", "胸大肌下緣與大圓肌", "Lower Pecs & Teres Major"), anatomy: "Pectoralis major / Teres major" },
      { ids: [...lr("trapezius_lower"), ...lr("rhomboids")], role: "assist", plain: t("下斜方肌与菱形肌（沉肩稳胛）", "下斜方肌與菱形肌（沉肩穩胛）", "Lower Traps & Rhomboids"), anatomy: "Trapezius lower / Rhomboids" },
      { ids: [...lr("flexor_digitorum_superficialis"), ...lr("flexor_digitorum_profundus"), ...lr("flexor_pollicis_longus")], role: "assist", plain: t("前臂指屈肌（抓握核心）", "前臂指屈肌（抓握核心）", "Forearm Grip Flexors"), anatomy: "Flexor digitorum / Pollicis longus" },
      { ids: [...lr("rectus_abdominis"), ...lr("gluteus_maximus")], role: "minor", plain: t("腹直肌与臀大肌（防晃腰）", "腹直肌與臀大肌（防晃腰）", "Abs & Glutes (Anti-Swing)"), anatomy: "Rectus abdominis / Gluteus maximus" },
    ],
    keywords: "单杠 反握 引体向上 提拉 握力 二头 手臂 背部 攀岩 体测 chinup dangang dan gang yintixiangshang yin ti xiang shang",
    motion: {
      kind: "clip",
      clipName: "chin_up",
      mistakes: [
        {
          id: "shrug_chin",
          label: t("耸肩伸下巴", "聳肩伸下巴", "Shrug & Neck Crane"),
          summary: t("启动未沉肩，上拉末段耸肩缩颈并仰头伸下巴勉强凑过横杠。", "啟動未沉肩，上拉末段聳肩縮頸並仰頭伸下巴勉強湊過橫槓。", "Shoulders shrug up toward ears while craning the chin over the bar."),
          cue: t("先将肩胛骨向下方压实再屈肘，目视正前方，用上胸找杠而非伸下巴。", "先將肩胛骨向下方壓實再屈肘，目視正前方，用上胸找槓而非伸下巴。", "Depress shoulder blades first, gaze forward, and bring your upper chest toward the bar."),
          offsets: {
            shoulder_l: { elevation: 12 },
            shoulder_r: { elevation: 12 },
            neck_01: { flexion: -12 },
          },
          riskJoints: ["shoulder_l", "neck_01"],
        },
        {
          id: "lumbar_arch",
          label: t("过度反弓晃腰", "過度反弓晃腰", "Lumbar Arch"),
          summary: t("拉升时肋骨外翻、骨盆前倾并向后甩腿借力，腰椎后侧受挤压。", "拉升時肋骨外翻、骨盆前傾並向後甩腿借力，腰椎後側受擠壓。", "Ribs flare and lumbar spine hyperextends while swinging legs for momentum."),
          cue: t("双腿微向前收呈空心体姿，轻夹臀收腹，避免腰部反弓借力。", "雙腿微向前收呈空心體姿，輕夾臀收腹，避免腰部反弓借力。", "Hold a slight hollow-body brace with ribs down and glutes lightly engaged."),
          offsets: {
            spine_01: { flexion: -8 },
            spine_02: { flexion: -8 },
            pelvis: { flexion: 10 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
      ],
    },
  },

  // ── 5. Crunch (Upstream Clip 4/8 · Explicit safe hand-position copy) ────────
  {
    id: "crunch",
    name: t("卷腹", "捲腹", "Crunch"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["beginner", "fat_loss", "posture"],
    defaultCamera: "side",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "crunch",
    forceDir: [0, 0.7, 0.7],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("腹直肌发力感知", "腹直肌發力感知", "Ab Activation"),
      t("护颈核心训练", "護頸核心訓練", "Neck-Safe Core"),
    ],
    sports: [t("体测核心", "體測核心", "Core Test"), t("居家核心", "居家核心", "Home Core")],
    rx: t("12–15次 × 3组 · 下背贴地，仅卷起肩胛骨", "12–15次 × 3組 · 下背貼地，僅捲起肩胛骨", "12–15 reps × 3 sets · Lower back planted"),
    regressionTip: t(
      "除模型示范的「指尖轻触耳侧」外，新手也可改为「双手交叉抱胸」或「双掌轻放大腿前侧顺腿滑向膝盖」，彻底避免拉拽颈部。",
      "除模型示範的「指尖輕觸耳側」外，新手也可改為「雙手交叉抱胸」或「雙掌輕放大腿前側順腿滑向膝蓋」，徹底避免拉拽頸部。",
      "Besides the rig's fingertip-at-ears position, beginners can cross arms over the chest or slide hands along thighs toward knees."
    ),
    soreGood: t(
      "上腹部折叠收紧发酸（肋骨向骨盆方向靠近）。",
      "上腹部折疊收緊發痠（肋骨向骨盆方向靠近）。",
      "Upper abs folding and contracting cleanly."
    ),
    soreBad: t(
      "脖子后侧酸痛（双手抱头硬拽后脑勺）或耸肩缩胸。",
      "脖子後側痠痛（雙手抱頭硬拽後腦勺）或聳肩縮胸。",
      "Neck strain from pulling behind the head or hunching shoulders."
    ),
    safetyTip: t(
      "手位说明：3D 示范采用安全手位——指尖轻触耳侧仅作定位提示（亦可交叉抱胸），严禁双手交叉抱头硬拽后脑勺；下巴与胸口始终留一拳间距，视线看斜上方，呼气卷起上胸椎。",
      "手位說明：3D 示範採用安全手位——指尖輕觸耳側僅作定位提示（亦可交叉抱胸），嚴禁雙手交叉抱頭硬拽後腦勺；下巴與胸口始終留一拳間距，視線看斜上方，呼氣捲起上胸椎。",
      "Hand cue: The 3D rig uses the neck-safe fingertips-beside-ears touch (or cross arms over chest). Never interlace hands behind the head to yank your neck; keep a fist's gap under the chin."
    ),
    authorityRef: "ExRx.net / Dr. Stuart McGill Core Safety",
    breathPhases: [
      t("1. 贴腰吸气", "1. 貼腰吸氣", "1. Flat Back Inhale"),
      t("2. 呼气卷起", "2. 呼氣捲起", "2. Exhale & Curl"),
      t("3. 顶峰停顿", "3. 頂峰停頓", "3. Squeeze 1s"),
      t("4. 吸气缓落", "4. 吸氣緩落", "4. Slow Lower"),
    ],
    muscles: [
      { ids: lr("rectus_abdominis"), role: "drive", plain: t("腹直肌（上腹卷曲主力）", "腹直肌（上腹捲曲主力）", "Rectus Abdominis"), anatomy: "Rectus abdominis" },
      { ids: lr("internal_oblique"), role: "assist", plain: t("腹内斜肌（深层侧腹协同）", "腹內斜肌（深層側腹協同）", "Internal Obliques"), anatomy: "Internal oblique" },
      { ids: lr("external_oblique"), role: "assist", plain: t("腹外斜肌（外侧腹协同）", "腹外斜肌（外側腹協同）", "External Obliques"), anatomy: "External oblique" },
      { ids: lr("transversus_abdominis"), role: "minor", plain: t("腹横肌（深层稳腰）", "腹橫肌（深層穩腰）", "Transversus Abdominis"), anatomy: "Transversus abdominis" },
      { ids: lr("sternocleidomastoid"), role: "hold", plain: t("胸锁乳突肌（头颈随行稳定）", "胸鎖乳突肌（頭頸隨行穩定）", "Sternocleidomastoid (Neck Hold)"), anatomy: "Sternocleidomastoid" },
    ],
    keywords: "卷腹 徒手 腹肌 减脂 核心 零基础 护颈 手位 仰卧起坐 crunch juanfu juan fu",
    motion: {
      kind: "clip",
      clipName: "crunch",
      mistakes: [
        {
          id: "neck_pull",
          label: t("硬拽后脑勺", "硬拽後腦勺", "Neck Pull"),
          summary: t("下巴压死胸口、双手向前硬拽头颈代偿，颈椎过度前屈而腹部发力不足。", "下巴壓死胸口、雙手向前硬拽頭頸代償，頸椎過度前屈而腹部發力不足。", "Jamming chin into chest and pulling on the neck instead of flexing the thoracic spine."),
          cue: t("改为指尖轻触耳侧或双手抱胸，下巴留一拳空隙、眼睛盯住天花板斜上方。", "改為指尖輕觸耳側或雙手抱胸，下巴留一拳空隙、眼睛盯住天花板斜上方。", "Keep fingertips lightly at ears or cross arms on chest; look diagonally up with a fist under your chin."),
          offsets: {
            neck_01: { flexion: 10 },
            neck_02: { flexion: 10 },
            head: { flexion: 10 },
            upper_arm_l: { horizontal: -28, flexion: 14, rotation: -20 },
            upper_arm_r: { horizontal: -28, flexion: 14, rotation: -20 },
          },
          riskJoints: ["neck_01", "neck_02"],
        },
        {
          id: "shoulder_hunch",
          label: t("耸肩缩胸代偿", "聳肩縮胸代償", "Shoulder Hunch"),
          summary: t("双肩向耳侧耸起、双肘内扣缩胸，靠上肩帯拢起造成卷腹错觉。", "雙肩向耳側聳起、雙肘內扣縮胸，靠上肩帶攏起造成捲腹錯覺。", "Shrugging shoulders toward ears and pulling elbows inward instead of curling the ribcage."),
          cue: t("沉肩远离耳朵，双肘自然朝两侧打开，感受肋骨主动向骨盆折叠。", "沉肩遠離耳朵，雙肘自然朝兩側打開，感受肋骨主動向骨盆折疊。", "Relax shoulders down away from ears and curl ribs toward pelvis."),
          offsets: {
            shoulder_l: { elevation: 14 },
            shoulder_r: { elevation: 14 },
            upper_arm_l: { horizontal: 20 },
            upper_arm_r: { horizontal: 20 },
          },
          riskJoints: ["shoulder_l", "shoulder_r"],
        },
      ],
    },
  },

  // ── 6. Jumping Jack (Upstream Clip 5/8) ─────────────────────────────────────
  {
    id: "jumping_jack",
    name: t("开合跳", "開合跳", "Jumping Jack"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["fat_loss", "beginner"],
    defaultCamera: "front",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "jumping_jack",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("全身热身燃脂", "全身熱身燃脂", "Full-Body Warm-Up"),
      t("心肺协调", "心肺協調", "Cardio Coordination"),
    ],
    sports: [t("跑步热身", "跑步熱身", "Run Warm-Up"), t("居家有氧", "居家有氧", "Home Cardio")],
    rx: t("30–45秒 × 3组 · 前脚掌轻落地缓冲", "30–45秒 × 3組 · 前腳掌輕落地緩衝", "30–45s × 3 sets · Soft forefoot landing"),
    regressionTip: t(
      "需要静音或低冲击时，改为左右交替侧迈步同时举臂（无跳跃步进开合跳）。",
      "需要靜音或低衝擊時，改為左右交替側邁步同時舉臂（無跳躍步進開合跳）。",
      "Step side-to-side without jumping while raising arms for a quiet low-impact option."
    ),
    soreGood: t(
      "小腿弹性发力、肩部活动开并伴随心率平稳抬升。",
      "小腿彈性發力、肩部活動開並伴隨心率平穩抬升。",
      "Springy calves, active shoulders, and elevated heart rate."
    ),
    soreBad: t(
      "落地膝盖内扣震痛、脚跟重砸地面或举臂耸肩僵颈。",
      "落地膝蓋內扣震痛、腳跟重砸地面或舉臂聳肩僵頸。",
      "Inward knee collapse on landing, heavy heel pounding, or shrugged shoulders."
    ),
    safetyTip: t(
      "前脚掌轻快着地、落地瞬间膝盖微屈缓冲且对准脚尖，切忌直腿硬砸地板。",
      "前腳掌輕快著地、落地瞬間膝蓋微屈緩衝且對準腳尖，切忌直腿硬砸地板。",
      "Land softly on the balls of your feet with knees slightly bent and aligned with toes."
    ),
    authorityRef: "ACSM Warm-Up & Cardio / NSCA Landing Mechanics",
    breathPhases: [
      t("1. 站直准备", "1. 站直準備", "1. Tall Start"),
      t("2. 轻跳分腿", "2. 輕跳分腿", "2. Jump & Reach"),
      t("3. 微屈缓冲", "3. 微屈緩衝", "3. Soft Absorb"),
      t("4. 轻快还原", "4. 輕快還原", "4. Crisp Return"),
    ],
    muscles: [
      { ids: [...lr("deltoid_lateral"), ...lr("deltoid_anterior")], role: "drive", plain: t("三角肌中前束（侧举双臂）", "三角肌中前束（側舉雙臂）", "Deltoids (Arm Raise)"), anatomy: "Deltoid lateral / anterior" },
      { ids: lr("gluteus_medius"), role: "drive", plain: t("臀中肌（分腿稳膝）", "臀中肌（分腿穩膝）", "Gluteus Medius"), anatomy: "Gluteus medius" },
      { ids: [...lr("rectus_femoris"), ...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius")], role: "drive", plain: t("股四头肌（落地缓冲）", "股四頭肌（落地緩衝）", "Quadriceps (Landing)"), anatomy: "Quadriceps femoris" },
      { ids: [...lr("gastrocnemius_medial"), ...lr("gastrocnemius_lateral"), ...lr("soleus")], role: "drive", plain: t("小腿肌群（弹跳弹簧）", "小腿肌群（彈跳彈簧）", "Calves (Spring)"), anatomy: "Gastrocnemius / Soleus" },
      { ids: [...lr("latissimus_dorsi"), ...lr("pectoralis_major_sternocostal"), ...lr("trapezius_upper")], role: "assist", plain: t("背阔、胸大肌与上斜方（回落协同）", "背闊、胸大肌與上斜方（回落協同）", "Lats, Pecs & Upper Traps"), anatomy: "Latissimus / Pectoralis / Trapezius" },
      { ids: [...lr("adductor_magnus"), ...lr("adductor_longus"), ...lr("rectus_abdominis"), ...lr("erector_spinae")], role: "minor", plain: t("大腿内侧内收肌与核心稳态", "大腿內側內收肌與核心穩態", "Adductors & Core"), anatomy: "Adductors / Core" },
    ],
    keywords: "开合跳 徒手 减脂 燃脂 减肥 热身 有氧 心肺 零基础 居家 jumping jack kaihetiao kai he tiao",
    motion: {
      kind: "clip",
      clipName: "jumping_jack",
      mistakes: [
        {
          id: "landing_valgus",
          label: t("落地膝内扣", "落地膝內扣", "Landing Valgus"),
          summary: t("分腿落地瞬间膝盖突然向内塌陷并内旋，反复冲击增加膝内侧压力。", "分腿落地瞬間膝蓋突然向內塌陷並內旋，反覆衝擊增加膝內側壓力。", "Knees cave inward upon landing, stressing medial knee structures."),
          cue: t("落地时膝盖微屈并主动对准脚尖外侧，用前脚掌轻柔吸收冲击。", "落地時膝蓋微屈並主動對準腳尖外側，用前腳掌輕柔吸收衝擊。", "Land softly on forefeet with knees bent slightly and aligned over toes."),
          offsets: {
            thigh_l: { rotation: -18, abduction: -8 },
            thigh_r: { rotation: -18, abduction: -8 },
          },
          riskJoints: ["shin_l", "shin_r"],
        },
        {
          id: "shoulder_shrug",
          label: t("举臂耸肩僵颈", "舉臂聳肩僵頸", "Shoulder Shrug"),
          summary: t("双臂高举时斜方肌过度紧张把双肩耸向耳朵，肩颈僵硬酸胀。", "雙臂高舉時斜方肌過度緊張把雙肩聳向耳朵，肩頸僵硬痠脹。", "Shrugging shoulders up toward ears when arms swing overhead."),
          cue: t("保持双肩放松下沉，手臂流畅画弧过顶，不必用力顶耸肩峰。", "保持雙肩放鬆下沉，手臂流暢畫弧過頂，不必用力頂聳肩峰。", "Keep shoulders relaxed away from ears as arms arc smoothly overhead."),
          offsets: {
            shoulder_l: { elevation: 15 },
            shoulder_r: { elevation: 15 },
          },
          riskJoints: ["shoulder_l", "shoulder_r"],
        },
      ],
    },
  },

  // ── 7. Standing Side Bend (Upstream Clip 6/8 · 14 asymmetric L/R curves!) ───
  {
    id: "side_bend",
    name: t("站姿侧屈", "站姿側屈", "Standing Side Bend"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["posture", "beginner"],
    defaultCamera: "front",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "side_bend",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_03"],
    effects: [
      t("侧腹与腰方肌控制", "側腹與腰方肌控制", "Oblique & QL Control"),
      t("脊柱额状面活动度", "脊柱額狀面活動度", "Lateral Spine Mobility"),
    ],
    sports: [t("羽毛球", "羽毛球", "Badminton"), t("高尔夫/网球", "高爾夫/網球", "Racquet Sports"), t("体态放松", "體態放鬆", "Posture")],
    rx: t("左右交替 8–10次 × 3组 · 慢速控稳不扭腰", "左右交替 8–10次 × 3組 · 慢速控穩不扭腰", "8–10 reps/side × 3 sets · Slow pure lateral bend"),
    regressionTip: t(
      "初期只做小幅度侧倾（约 15°），双脚与肩同宽稳踩地面，感受对侧腰腹柔和拉长即可。",
      "初期只做小幅度側傾（約 15°），雙腳與肩同寬穩踩地面，感受對側腰腹柔和拉長即可。",
      "Start with a modest ~15° bend with feet shoulder-width apart, focusing on smooth control."
    ),
    soreGood: t(
      "侧腰与侧腹交替发力拉起，对侧腰部有温和舒适的伸展感。",
      "側腰與側腹交替發力拉起，對側腰部有溫和舒適的伸展感。",
      "Alternating side-core engagement with a gentle lateral stretch on the opposite flank."
    ),
    soreBad: t(
      "下腰单点刺痛（侧屈同时前倾扭腰）或骨盆大幅顶歪。",
      "下腰單點刺痛（側屈同時前傾扭腰）或骨盆大幅頂歪。",
      "Pinching low-back pain from twisting forward or hiking one hip."
    ),
    safetyTip: t(
      "想象身体夹在两面玻璃之间，只在正侧面平面左右弯曲，绝不顺势前倾或旋转躯干；展开右侧肌群列表可观察左右两侧交替变化的 14 条独立发力曲线。",
      "想像身體夾在兩面玻璃之間，只在正側面平面左右彎曲，絕不順勢前傾或旋轉軀幹；展開右側肌群列表可觀察左右兩側交替變化的 14 條獨立發力曲線。",
      "Move strictly in the frontal plane as if between two panes of glass—no forward lean or twist. Expand the muscle list to watch all 14 independent left/right curves."
    ),
    authorityRef: "ExRx.net / Dr. Stuart McGill Lateral Core Mechanics",
    breathPhases: [
      t("1. 站直吸气", "1. 站直吸氣", "1. Tall Inhale"),
      t("2. 左侧屈控速", "2. 左側屈控速", "2. Left Side Bend"),
      t("3. 回中过渡", "3. 回中過渡", "3. Center Pass"),
      t("4. 右侧屈拉起", "4. 右側屈拉起", "4. Right Side Bend"),
    ],
    muscles: [
      { ids: lr("external_oblique"), role: "drive", plain: t("腹外斜肌（左右交替主力）", "腹外斜肌（左右交替主力）", "External Obliques (L/R)"), anatomy: "External oblique" },
      { ids: lr("internal_oblique"), role: "drive", plain: t("腹内斜肌（深层侧屈主力）", "腹內斜肌（深層側屈主力）", "Internal Obliques (L/R)"), anatomy: "Internal oblique" },
      { ids: lr("quadratus_lumborum"), role: "drive", plain: t("腰方肌（深层侧腰稳定）", "腰方肌（深層側腰穩定）", "Quadratus Lumborum (L/R)"), anatomy: "Quadratus lumborum" },
      { ids: lr("erector_spinae"), role: "assist", plain: t("竖脊肌（脊柱侧向协同）", "豎脊肌（脊柱側向協同）", "Erector Spinae (L/R)"), anatomy: "Erector spinae" },
      { ids: [...lr("rectus_abdominis"), ...lr("gluteus_medius")], role: "hold", plain: t("腹直肌与臀中肌（骨盆稳态）", "腹直肌與臀中肌（骨盆穩態）", "Rectus Abdominis & Glute Medius"), anatomy: "Rectus abdominis / Gluteus medius" },
      { ids: lr("transversus_abdominis"), role: "minor", plain: t("腹横肌（深层腹压稳定）", "腹橫肌（深層腹壓穩定）", "Transversus Abdominis"), anatomy: "Transversus abdominis" },
    ],
    keywords: "侧屈 站姿侧屈 侧腹 腹斜肌 腰方肌 护腰 徒手 零基础 side bend cequ ce qu",
    motion: {
      kind: "clip",
      clipName: "side_bend",
      mistakes: [
        {
          id: "trunk_twist",
          label: t("前倾扭腰代偿", "前傾扭腰代償", "Forward Twist"),
          summary: t("侧屈时顺势向前弯腰并转动胸廓，使侧屈演变为腰椎复合扭转负荷。", "側屈時順勢向前彎腰並轉動胸廓，使側屈演變為腰椎複合扭轉負荷。", "Leaning forward and twisting the ribcage turns a pure lateral bend into spinal torsion."),
          cue: t("胸口与肚脐始终朝向正前方，手沿大腿正外侧垂直滑动，宁浅勿歪。", "胸口與肚臍始終朝向正前方，手沿大腿正外側垂直滑動，寧淺勿歪。", "Keep sternum and navel facing straight ahead and slide your hand down the outer thigh."),
          offsets: {
            spine_04: { rotation: 14, flexion: 7 },
            spine_05: { rotation: 10 },
          },
          riskJoints: ["spine_03", "spine_04"],
        },
        {
          id: "hip_hike",
          label: t("顶髋歪骨盆", "頂髖歪骨盆", "Hip Hike"),
          summary: t("靠一侧骨盆大幅顶高倾斜来凑幅度，脊柱侧屈控制不足。", "靠一側骨盆大幅頂高傾斜來湊幅度，脊柱側屈控制不足。", "Hiking and shifting one hip out to fake range instead of controlled torso bending."),
          cue: t("双脚等重稳踩地板、轻夹臀固定骨盆，只让肋骨向侧面平缓移动。", "雙腳等重穩踩地板、輕夾臀固定骨盆，只讓肋骨向側面平緩移動。", "Keep even weight on both feet and lock your pelvis level while moving only the ribcage."),
          offsets: {
            pelvis: { side_bend: 16 },
          },
          riskJoints: ["pelvis", "spine_01"],
        },
      ],
    },
  },

  // ── 8. Pike Push-Up (Upstream Clip 7/8) ─────────────────────────────────────
  {
    id: "pike_push_up",
    name: t("折刀俯卧撑", "折刀伏地挺身", "Pike Push-Up"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("进阶徒手练肩", "進階徒手練肩", "Intermediate Shoulder"),
    goals: ["fat_loss", "posture"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "pike_push_up",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_05"],
    effects: [
      t("徒手垂直推举肩力", "徒手垂直推舉肩力", "Overhead Push Strength"),
      t("三头与肩胛上旋", "三頭與肩胛上旋", "Triceps & Scapular Control"),
    ],
    sports: [t("徒手街头健身", "徒手街頭健身", "Calisthenics"), t("篮球/排球", "籃球/排球", "Overhead Sports")],
    rx: t("6–10次 × 3组 · 头顶向双掌前方三角形下探", "6–10次 × 3組 · 頭頂向雙掌前方三角形下探", "6–10 reps × 3 sets · Lower head ahead of hands"),
    regressionTip: t(
      "腘绳肌较紧或肩力不足时，可微屈双膝或将双掌垫高（扶稳固矮凳），先练顺畅的三点三角下放路径。",
      "膕繩肌較緊或肩力不足時，可微屈雙膝或將雙掌墊高（扶穩固矮凳），先練順暢的三點三角下放路徑。",
      "Bend knees slightly or elevate hands on a sturdy low box until vertical shoulder strength develops."
    ),
    soreGood: t(
      "肩膀前中束（三角肌）、大臂后侧（肱三头肌）与上背肩胛协同发紧。",
      "肩膀前中束（三角肌）、大臂後側（肱三頭肌）與上背肩胛協同發緊。",
      "Front and side deltoids, triceps, and scapular stabilizers."
    ),
    soreBad: t(
      "手肘外撇卡肩或抬头折颈压迫颈椎。",
      "手肘外撇卡肩或抬頭折頸壓迫頸椎。",
      "Flared elbows pinching the shoulder or craning the neck upward."
    ),
    safetyTip: t(
      "屈髋抬高臀部呈倒 V，下放时头顶斜向前探在双掌前方构成等边三角形（非垂直落在两掌连线上），双肘收向斜后方。",
      "屈髖抬高臀部呈倒 V，下放時頭頂斜向前探在雙掌前方構成等邊三角形（非垂直落在兩掌連線上），雙肘收向斜後方。",
      "Hinge hips high into an inverted V and lower your crown forward of your hands (tripod) with elbows tracking back."
    ),
    authorityRef: "USA Gymnastics Prep / NSCA Overhead Press",
    breathPhases: [
      t("1. 倒 V 撑稳", "1. 倒 V 撐穩", "1. Pike Setup"),
      t("2. 前探屈肘下放", "2. 前探屈肘下放", "2. Tripod Descent"),
      t("3. 底部控稳", "3. 底部控穩", "3. Controlled Bottom"),
      t("4. 呼气顶肩推起", "4. 呼氣頂肩推起", "4. Exhale & Press"),
    ],
    muscles: [
      { ids: [...lr("deltoid_anterior"), ...lr("deltoid_lateral")], role: "drive", plain: t("三角肌前束与中束（推举主力）", "三角肌前束與中束（推舉主力）", "Anterior & Lateral Deltoids"), anatomy: "Deltoid anterior / lateral" },
      { ids: [...lr("triceps_long"), ...lr("triceps_lateral"), ...lr("triceps_medial")], role: "drive", plain: t("肱三头肌（伸肘主力）", "肱三頭肌（伸肘主力）", "Triceps Brachii"), anatomy: "Triceps brachii" },
      { ids: [...lr("serratus_anterior"), ...lr("trapezius_upper"), ...lr("trapezius_lower")], role: "assist", plain: t("前锯肌与上下斜方肌（肩胛上旋）", "前鋸肌與上下斜方肌（肩胛上旋）", "Serratus & Traps (Upward Rotation)"), anatomy: "Serratus anterior / Trapezius" },
      { ids: lr("pectoralis_major_clavicular"), role: "assist", plain: t("胸大肌锁骨部（上胸协同）", "胸大肌鎖骨部（上胸協同）", "Upper Chest (Clavicular Pec)"), anatomy: "Pectoralis major, clavicular" },
      { ids: [...lr("supraspinatus"), ...lr("infraspinatus"), ...lr("teres_minor"), ...lr("subscapularis")], role: "hold", plain: t("肩袖四肌（肩关节深层稳定）", "肩袖四肌（肩關節深層穩定）", "Rotator Cuff Stabilizers"), anatomy: "Rotator cuff group" },
      { ids: [...lr("rectus_abdominis"), ...lr("flexor_carpi_radialis"), ...lr("flexor_carpi_ulnaris")], role: "minor", plain: t("腹直肌与腕屈肌支撑稳定", "腹直肌與腕屈肌支撐穩定", "Abs & Wrist Flexors"), anatomy: "Rectus abdominis / Wrist flexors" },
    ],
    keywords: "折刀俯卧撑 徒手 练肩 三角肌 推举 倒立准备 pike pushup zhedao zhe dao fuwocheng",
    motion: {
      kind: "clip",
      clipName: "pike_push_up",
      mistakes: [
        {
          id: "elbow_flare",
          label: t("手肘过度外张", "手肘過度外張", "Elbow Flare"),
          summary: t("下放时双肘向正外侧张开、前臂偏离掌根上方，肩关节负荷失衡。", "下放時雙肘向正外側張開、前臂偏離掌根上方，肩關節負荷失衡。", "Elbows flare wide laterally so forearms tilt off the wrist support stack."),
          cue: t("双肘主动向斜后方（约 30–45°）折叠，让前臂在底部尽量垂直地面。", "雙肘主動向斜後方（約 30–45°）折疊，讓前臂在底部盡量垂直地面。", "Tuck elbows slightly backward so forearms stay stacked near vertical over wrists."),
          offsets: {
            upper_arm_l: { abduction: 24 },
            upper_arm_r: { abduction: 24 },
          },
          riskJoints: ["upper_arm_l", "upper_arm_r"],
        },
        {
          id: "neck_crane",
          label: t("抬头折颈压迫", "抬頭折頸壓迫", "Neck Crane"),
          summary: t("为了看前方地板而过度抬头后仰，颈椎处于高压折弯位。", "為了看前方地板而過度抬頭後仰，頸椎處於高壓折彎位。", "Hyperextending the neck to look forward compresses cervical joints."),
          cue: t("放松颈部、视线自然看向双脚或双掌之间的后方地面，保持耳肩中立。", "放鬆頸部、視線自然看向雙腳或雙掌之間的後方地面，保持耳肩中立。", "Look back toward your feet so your head stays neutral between your arms."),
          offsets: {
            neck_01: { flexion: -16 },
            neck_02: { flexion: -14 },
          },
          riskJoints: ["neck_01", "neck_02"],
        },
      ],
    },
  },

  // ── 9. Handstand Push-Up (Upstream Clip 8/8 · Advanced Showcase) ────────────
  {
    id: "handstand_push_up",
    name: t("倒立撑（进阶）", "倒立撐（進階）", "Handstand Push-Up (Adv)"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("高阶展示", "高階展示", "Advanced"),
    goals: ["posture", "grip"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "handstand_push_up",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_05"],
    effects: [
      t("极限过顶推力", "極限過頂推力", "Max Overhead Press"),
      t("全身倒立平衡", "全身倒立平衡", "Full-Body Inverted Control"),
    ],
    sports: [t("体操/街头健身", "體操/街頭健身", "Gymnastics / Calisthenics")],
    rx: t("进阶动作展示 · 新手先以折刀俯卧撑与靠墙倒立建立基础", "進階動作展示 · 新手先以折刀伏地挺身與靠牆倒立建立基礎", "Advanced showcase · Master Pike Push-Ups & wall holds first"),
    regressionTip: t(
      "零基础切勿直接尝试徒手自由倒立撑；先练熟标准俯卧撑 → 折刀俯卧撑 → 垫高双脚折刀俯卧撑 → 靠墙静态倒立。",
      "零基礎切勿直接嘗試徒手自由倒立撐；先練熟標準伏地挺身 → 折刀伏地挺身 → 墊高雙腳折刀伏地挺身 → 靠牆靜態倒立。",
      "Do not jump straight into freestanding HSPUs—progress via Push-Up → Pike Push-Up → Elevated Pike → Wall Handstand."
    ),
    soreGood: t(
      "三角肌前中束、肱三头肌、上背斜方肌与前臂控平衡肌群高度募集。",
      "三角肌前中束、肱三頭肌、上背斜方肌與前臂控平衡肌群高度募集。",
      "Intense engagement across deltoids, triceps, traps, and forearm balancing muscles."
    ),
    soreBad: t(
      "塌腰成香蕉背（腰椎反弓）或手肘外张导致肩腕失稳。",
      "塌腰成香蕉背（腰椎反弓）或手肘外張導致肩腕失穩。",
      "Banana-back lumbar arch or flared elbows destabilizing shoulders and wrists."
    ),
    safetyTip: t(
      "全程收紧核心与臀部让腕、肩、髋、踝叠成一条纵线，手指像抓地一样主动微调前后平衡，切忌塌腰反弓。",
      "全程收緊核心與臀部讓腕、肩、髖、踝疊成一條縱線，手指像抓地一樣主動微調前後平衡，切忌塌腰反弓。",
      "Stack wrists, shoulders, hips, and ankles in one tight line with braced abs and active finger grip."
    ),
    authorityRef: "USA Gymnastics Handstand / NSCA Overhead Mechanics",
    breathPhases: [
      t("1. 倒立叠线稳住", "1. 倒立疊線穩住", "1. Stacked Handstand"),
      t("2. 控速屈肘下放", "2. 控速屈肘下放", "2. Controlled Lower"),
      t("3. 底部三点稳住", "3. 底部三點穩住", "3. Bottom Tripod"),
      t("4. 呼气顶肩推起", "4. 呼氣頂肩推起", "4. Drive to Lockout"),
    ],
    muscles: [
      { ids: [...lr("deltoid_lateral"), ...lr("deltoid_anterior")], role: "drive", plain: t("三角肌中束与前束（主力）", "三角肌中束與前束（主力）", "Lateral & Front Deltoids"), anatomy: "Deltoid lateral / anterior" },
      { ids: [...lr("triceps_long"), ...lr("triceps_lateral"), ...lr("triceps_medial")], role: "drive", plain: t("肱三头肌（伸肘主力）", "肱三頭肌（伸肘主力）", "Triceps Brachii"), anatomy: "Triceps brachii" },
      { ids: [...lr("trapezius_upper"), ...lr("trapezius_middle"), ...lr("trapezius_lower"), ...lr("serratus_anterior")], role: "assist", plain: t("斜方肌与前锯肌（顶肩支撑）", "斜方肌與前鋸肌（頂肩支撐）", "Trapezius & Serratus"), anatomy: "Trapezius / Serratus anterior" },
      { ids: [...lr("flexor_carpi_radialis"), ...lr("flexor_carpi_ulnaris"), ...lr("flexor_digitorum_superficialis"), ...lr("extensor_digitorum")], role: "assist", plain: t("前臂屈伸腕肌（掌指调平衡）", "前臂屈伸腕肌（掌指調平衡）", "Forearm Balance Flexors/Extensors"), anatomy: "Forearm wrist/finger group" },
      { ids: [...lr("supraspinatus"), ...lr("infraspinatus"), ...lr("teres_minor"), ...lr("subscapularis")], role: "minor", plain: t("肩袖四肌（倒立稳肩）", "肩袖四肌（倒立穩肩）", "Rotator Cuff Stabilizers"), anatomy: "Rotator cuff group" },
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis"), ...lr("gluteus_maximus"), ...lr("pectoralis_major_clavicular")], role: "minor", plain: t("核心、臀大肌与上胸协同", "核心、臀大肌與上胸協同", "Core, Glutes & Upper Chest"), anatomy: "Abdominals / Gluteus / Clavicular pec" },
    ],
    keywords: "倒立撑 倒立 进阶 徒手 练肩 三角肌 体操 handstand pushup daolicheng dao li cheng",
    motion: {
      kind: "clip",
      clipName: "handstand_push_up",
      mistakes: [
        {
          id: "banana_back",
          label: t("塌腰香蕉背", "塌腰香蕉背", "Banana Back"),
          summary: t("肋骨外翻、骨盆前倾使脊柱大幅反弓，髋踝偏离肩腕支撑纵线。", "肋骨外翻、骨盆前傾使脊柱大幅反弓，髖踝偏離肩腕支撐縱線。", "Ribs flare and lower back arches into a banana shape off the vertical support stack."),
          cue: t("肋骨下沉收腹、夹紧臀部并拢双腿，把重心稳稳叠在双肩正上方。", "肋骨下沉收腹、夾緊臀部併攏雙腿，把重心穩穩疊在雙肩正上方。", "Tuck ribs down, squeeze glutes, and keep legs together directly over your shoulders."),
          offsets: {
            spine_01: { flexion: -8 },
            spine_02: { flexion: -9 },
            pelvis: { flexion: 12 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
        {
          id: "elbow_flare",
          label: t("手肘外展失稳", "手肘外展失穩", "Elbow Flare"),
          summary: t("下降时双肘向两侧外散，前臂偏离掌根上方，肩肘剪切力陡增。", "下降時雙肘向兩側外散，前臂偏離掌根上方，肩肘剪切力陡增。", "Elbows splay wide laterally, knocking forearms off the wrist stack."),
          cue: t("双肘适度向身体前侧收拢，头部向前轻探形成稳固三点三角。", "雙肘適度向身體前側收攏，頭部向前輕探形成穩固三點三角。", "Angle elbows slightly forward rather than straight out to keep wrists stacked."),
          offsets: {
            upper_arm_l: { abduction: 18 },
            upper_arm_r: { abduction: 18 },
          },
          riskJoints: ["upper_arm_l", "upper_arm_r"],
        },
      ],
    },
  },

  // ── 10. Wall Sit (Independent Pose 1/7 · Static Hold with Wall Prop) ────────
  {
    id: "wall_sit",
    name: t("靠墙静蹲", "靠牆靜蹲", "Wall Sit"),
    category: "static_hold",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础护膝入门", "零基礎護膝入門", "Beginner Knee-Safe"),
    goals: ["beginner", "posture", "fat_loss"],
    defaultCamera: "hero45",
    prop: "wall",
    effortSource: "upstream_pose_use",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("股四头肌耐力", "股四頭肌耐力", "Quad Isometric Endurance"),
      t("零冲击护膝强化", "零衝擊護膝強化", "Low-Impact Knee Base"),
    ],
    sports: [t("跑步护膝", "跑步護膝", "Runner Knee Care"), t("滑雪/爬山", "滑雪/爬山", "Skiing / Hiking")],
    rx: t("保持 30–45秒 × 3组 · 膝盖不超过脚尖，腰背贴墙", "保持 30–45秒 × 3組 · 膝蓋不超過腳尖，腰背貼牆", "Hold 30–45s × 3 sets · Back flat to wall"),
    regressionTip: t(
      "初期可将臀部抬高至膝屈约 120° 的浅静蹲，随大腿耐力提升再逐步降到大小腿呈 90°。",
      "初期可將臀部抬高至膝屈約 120° 的淺靜蹲，隨大腿耐力提升再逐步降到大小腿呈 90°。",
      "Start higher (shallower knee angle) and progress toward 90° thighs-parallel as endurance improves."
    ),
    soreGood: t(
      "大腿前侧（股四头肌）持续温热发酸，臀部有稳定支撑感。",
      "大腿前側（股四頭肌）持續溫熱發痠，臀部有穩定支撐感。",
      "Steady quad burn with stable glute support."
    ),
    soreBad: t(
      "膝盖内扣扭痛或双脚离墙太近导致髌骨前侧刺痛。",
      "膝蓋內扣扭痛或雙腳離牆太近導致髕骨前側刺痛。",
      "Inner knee collapse or front-of-knee pain from feet placed too close to the wall."
    ),
    safetyTip: t(
      "后脑勺、上背与下背自然贴实墙面，双脚向前迈出使小腿接近垂直地面，膝盖全程对准脚尖，切忌双手撑大腿借力。",
      "後腦勺、上背與下背自然貼實牆面，雙腳向前邁出使小腿接近垂直地面，膝蓋全程對準腳尖，切忌雙手撐大腿借力。",
      "Keep back flat against the wall, shins vertical over heels, knees over toes, and hands off thighs."
    ),
    authorityRef: "NSCA Isometric Training / Squat University",
    breathPhases: [
      t("1. 背贴墙面", "1. 背貼牆面", "1. Back Flat"),
      t("2. 屈膝 90° 稳住", "2. 屈膝 90° 穩住", "2. 90° Hold"),
      t("3. 均匀呼吸", "3. 均勻呼吸", "3. Steady Breath"),
      t("4. 蹬墙缓慢站起", "4. 蹬牆緩慢站起", "4. Controlled Rise"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius"), ...lr("rectus_femoris")], role: "drive", plain: t("股四头肌（静力承重主力）", "股四頭肌（靜力承重主力）", "Quadriceps (Primary Hold)"), anatomy: "Quadriceps femoris" },
      { ids: lr("gluteus_maximus"), role: "assist", plain: t("臀大肌（后链协同支撑）", "臀大肌（後鏈協同支撐）", "Gluteus Maximus"), anatomy: "Gluteus maximus" },
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis"), ...lr("erector_spinae")], role: "minor", plain: t("核心与竖脊肌（贴墙稳躯干）", "核心與豎脊肌（貼牆穩軀幹）", "Core & Spinal Stabilizers"), anatomy: "Abdominals / Erector spinae" },
      { ids: [...lr("adductor_magnus"), ...lr("adductor_longus"), ...lr("adductor_brevis")], role: "minor", plain: t("大腿内收肌（防膝外撇）", "大腿內收肌（防膝外撇）", "Hip Adductors"), anatomy: "Adductor group" },
      { ids: [...lr("biceps_femoris_long"), ...lr("semitendinosus"), ...lr("gastrocnemius_medial"), ...lr("soleus")], role: "minor", plain: t("腘绳肌与小腿静力辅助", "膕繩肌與小腿靜力輔助", "Hamstrings & Calves"), anatomy: "Hamstrings / Calves" },
    ],
    keywords: "靠墙静蹲 静蹲 护膝 股四头肌 徒手 静力 零基础 wall sit kaoqiangjingdun kao qiang jing dun",
    motion: {
      kind: "static_pose",
      poseName: "wall_sit",
      mistakes: [
        {
          id: "knee_valgus",
          label: t("膝盖内扣", "膝蓋內扣", "Knee Valgus"),
          summary: t("疲劳时双膝向中间靠拢内扣，膝关节内侧韧带与髌股关节压力上升。", "疲勞時雙膝向中間靠攏內扣，膝關節內側韌帶與髕股關節壓力上升。", "Knees drift inward as quads fatigue, stressing knee alignment."),
          cue: t("保持双膝与双脚同宽，膝盖正对脚尖，疲劳到变形前即结束本组。", "保持雙膝與雙腳同寬，膝蓋正對腳尖，疲勞到變形前即結束本組。", "Keep knees stacked straight over your feet and end the set before form breaks."),
          offsets: {
            thigh_l: { abduction: -12, rotation: -14 },
            thigh_r: { abduction: -12, rotation: -14 },
          },
          riskJoints: ["shin_l", "shin_r"],
        },
      ],
    },
  },

  // ── 11. High Plank (Independent Pose 2/7 · Static Hold) ─────────────────────
  {
    id: "plank",
    name: t("直臂平板支撑", "直臂平板支撐", "High Plank"),
    category: "static_hold",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["posture", "beginner", "fat_loss"],
    defaultCamera: "side",
    prop: "none",
    effortSource: "upstream_pose_use",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("全身抗伸展核心", "全身抗伸展核心", "Anti-Extension Core"),
      t("肩胛前锯肌稳定", "肩胛前鋸肌穩定", "Serratus & Shoulder Stability"),
    ],
    sports: [t("居家核心", "居家核心", "Home Core"), t("俯卧撑基础", "伏地挺身基礎", "Push-Up Base")],
    rx: t("保持 30–60秒 × 3组 · 头肩髋踝成直线，主动推离地面", "保持 30–60秒 × 3組 · 頭肩髖踝成直線，主動推離地面", "Hold 30–60s × 3 sets · Straight body line, push floor away"),
    regressionTip: t(
      "若撑不住或感觉腰部发紧，可将双手撑在稳固桌沿或床沿做上斜直臂支撑。",
      "若撐不住或感覺腰部發緊，可將雙手撐在穩固桌沿或床沿做上斜直臂支撐。",
      "Elevate hands on a sturdy table or bench if your lower back starts to sag."
    ),
    soreGood: t(
      "整片腹部紧绷发酸，肩周前锯肌与大腿前侧协同发紧。",
      "整片腹部緊繃發痠，肩周前鋸肌與大腿前側協同發緊。",
      "Even abdominal bracing with steady shoulder and quad engagement."
    ),
    soreBad: t(
      "下腰发酸刺痛（塌腰掉髋）或肩胛塌陷耸肩。",
      "下腰發痠刺痛（塌腰掉髖）或肩胛塌陷聳肩。",
      "Lower-back ache from hip sagging or collapsed shoulder blades."
    ),
    safetyTip: t(
      "双掌位于双肩正下方，主动推离地面让上背饱满，轻夹臀、收紧腹壁并保持均匀呼吸不憋气。",
      "雙掌位於雙肩正下方，主動推離地面讓上背飽滿，輕夾臀、收緊腹壁並保持均勻呼吸不憋氣。",
      "Stack palms under shoulders, press gently away from the floor, brace glutes and abs, and breathe steadily."
    ),
    authorityRef: "ACSM Core Endurance / ExRx.net",
    breathPhases: [
      t("1. 掌落肩下", "1. 掌落肩下", "1. Stack Palms"),
      t("2. 夹臀收腹", "2. 夾臀收腹", "2. Brace Core"),
      t("3. 均匀呼吸保持", "3. 均勻呼吸保持", "3. Steady Hold"),
      t("4. 落膝放松", "4. 落膝放鬆", "4. Soft Exit"),
    ],
    muscles: [
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis")], role: "drive", plain: t("腹直肌与腹横肌（核心主力）", "腹直肌與腹橫肌（核心主力）", "Rectus & Transversus Abdominis"), anatomy: "Rectus / Transversus abdominis" },
      { ids: [...lr("external_oblique"), ...lr("internal_oblique")], role: "drive", plain: t("腹内外斜肌（侧腹抗扭）", "腹內外斜肌（側腹抗扭）", "External & Internal Obliques"), anatomy: "Obliques" },
      { ids: lr("serratus_anterior"), role: "assist", plain: t("前锯肌（推地稳肩胛）", "前鋸肌（推地穩肩胛）", "Serratus Anterior"), anatomy: "Serratus anterior" },
      { ids: [...lr("rectus_femoris"), ...lr("deltoid_anterior")], role: "assist", plain: t("股直肌与三角肌前束", "股直肌與三角肌前束", "Rectus Femoris & Front Delts"), anatomy: "Rectus femoris / Deltoid anterior" },
      { ids: [...lr("erector_spinae"), ...lr("gluteus_maximus"), ...lr("vastus_lateralis")], role: "minor", plain: t("臀大肌、竖脊肌与股肌辅助", "臀大肌、豎脊肌與股肌輔助", "Glutes, Erectors & Quads"), anatomy: "Gluteus maximus / Erector spinae" },
    ],
    keywords: "平板支撑 直臂平板 核心 腹肌 护腰 徒手 静力 零基础 plank pingbanzhicheng ping ban zhi cheng",
    motion: {
      kind: "static_pose",
      poseName: "plank",
      mistakes: [
        {
          id: "hip_sag",
          label: t("塌腰掉髋", "塌腰掉髖", "Hip Sag"),
          summary: t("腹部松懈导致髋部下坠、腰椎过度反弓，下背关节承压发酸。", "腹部鬆懈導致髖部下墜、腰椎過度反弓，下背關節承壓發痠。", "Hips drop toward the floor and the lower back over-arches."),
          cue: t("立刻收紧腹部把骨盆微微后倾回中立位，夹紧臀部并推稳地面。", "立刻收緊腹部把骨盆微微後傾回中立位，夾緊臀部並推穩地面。", "Tuck your tailbone slightly, squeeze glutes, and lift hips back into a straight line."),
          offsets: {
            spine_01: { flexion: -8 },
            spine_02: { flexion: -8 },
            pelvis: { flexion: 12 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
      ],
    },
  },

  // ── 12. Forearm Plank (M2-03 Fixed Baked Clip · Static Hold) ────────────────
  {
    id: "forearm_plank",
    name: t("前臂平板支撑", "前臂平板支撐", "Forearm Plank"),
    category: "static_hold",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础核心入门", "零基礎核心入門", "Beginner Core"),
    goals: ["posture", "beginner", "fat_loss"],
    defaultCamera: "side",
    prop: "none",
    effortSource: "upstream_pose_use",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("零腕压核心抗伸展", "零腕壓核心抗伸展", "Wrist-Friendly Core Brace"),
      t("肩肘垂直稳定", "肩肘垂直穩定", "Stacked Shoulder Stability"),
    ],
    sports: [t("居家核心", "居家核心", "Home Core"), t("护腰基础", "護腰基礎", "Spine Stability")],
    rx: t("保持 30–60秒 × 3组 · 双肘落于肩正下方，前臂与前脚掌稳贴垫面", "保持 30–60秒 × 3組 · 雙肘落於肩正下方，前臂與前腳掌穩貼墊面", "Hold 30–60s × 3 sets · Elbows under shoulders, forearms flat"),
    regressionTip: t(
      "若撑满 20 秒即腰部发酸，可改为跪姿前臂平板（双膝轻触垫面），先建立骨盆中立收腹感。",
      "若撐滿 20 秒即腰部發痠，可改為跪姿前臂平板（雙膝輕觸墊面），先建立骨盆中立收腹感。",
      "Drop knees softly to the mat (kneeling forearm plank) while keeping ribs tucked and abs braced."
    ),
    soreGood: t(
      "腹部前侧与侧腹均匀发紧发酸，肩胛外侧前锯肌稳定承重，手腕零压力。",
      "腹部前側與側腹均勻發緊發痠，肩胛外側前鋸肌穩定承重，手腕零壓力。",
      "Even abdominal and oblique bracing with stacked shoulders and zero wrist pressure."
    ),
    soreBad: t(
      "下腰发酸挤压（塌腰掉髋）或肩颈发僵发酸（耸肩塌肩、低头垂颈）。",
      "下腰發痠擠壓（塌腰掉髖）或肩頸發僵發痠（聳肩塌肩、低頭垂頸）。",
      "Lower-back pinch from sagging hips or neck/shoulder strain from shrugging and dropping the head."
    ),
    safetyTip: t(
      "双肘垂直位于双肩正下方，小臂平行贴实垫面，轻微夹臀收腹使耳、肩、髋、踝呈一条直线并保持均匀呼吸。",
      "雙肘垂直位於雙肩正下方，小臂平行貼實墊面，輕微夾臀收腹使耳、肩、髖、踝呈一條直線並保持均勻呼吸。",
      "Stack elbows directly beneath shoulders, keep forearms parallel on the mat, brace glutes and abs, and breathe evenly."
    ),
    authorityRef: "ACSM Core Endurance / NSCA Isometric Bracing",
    breathPhases: [
      t("1. 肘落肩下", "1. 肘落肩下", "1. Stack Elbows"),
      t("2. 夹臀收腹", "2. 夾臀收腹", "2. Brace Core"),
      t("3. 均匀呼吸保持", "3. 均勻呼吸保持", "3. Steady Hold"),
      t("4. 落膝放松", "4. 落膝放鬆", "4. Soft Exit"),
    ],
    muscles: [
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis")], role: "drive", plain: t("腹直肌与腹横肌（核心主力）", "腹直肌與腹橫肌（核心主力）", "Rectus & Transversus Abdominis"), anatomy: "Rectus / Transversus abdominis" },
      { ids: [...lr("external_oblique"), ...lr("internal_oblique")], role: "drive", plain: t("腹内外斜肌（侧腹稳躯干）", "腹內外斜肌（側腹穩軀幹）", "External & Internal Obliques"), anatomy: "Obliques" },
      { ids: lr("serratus_anterior"), role: "assist", plain: t("前锯肌（肘推垫稳肩胛）", "前鋸肌（肘推墊穩肩胛）", "Serratus Anterior"), anatomy: "Serratus anterior" },
      { ids: [...lr("rectus_femoris"), ...lr("deltoid_anterior")], role: "assist", plain: t("股直肌与三角肌前束", "股直肌與三角肌前束", "Rectus Femoris & Front Delts"), anatomy: "Rectus femoris / Deltoid anterior" },
      { ids: [...lr("erector_spinae"), ...lr("gluteus_maximus"), ...lr("vastus_lateralis")], role: "minor", plain: t("臀大肌、竖脊肌与股肌辅助", "臀大肌、豎脊肌與股肌輔助", "Glutes, Erectors & Quads"), anatomy: "Gluteus maximus / Erector spinae" },
    ],
    keywords: "前臂平板支撑 平板支撑 肘撑 核心 腹肌 护腰 护腕 徒手 静力 零基础 forearm plank qianbipingban qian bi ping ban",
    motion: {
      kind: "baked_clip",
      clipUrl: "/assets/clips/forearm_plank.clip.json",
      usePoseName: "plank",
      isStaticHold: true,
      mistakes: [
        {
          id: "hip_sag",
          label: t("塌腰掉髋", "塌腰掉髖", "Hip Sag"),
          summary: t("腹部松懈导致髋部下坠、腰椎过度反弓，下背关节承压发酸。", "腹部鬆懈導致髖部下墜、腰椎過度反弓，下背關節承壓發痠。", "Hips sag toward the mat and the lumbar spine over-arches."),
          cue: t("收紧腹壁并微微夹臀，将骨盆拉回肩踝连线上，疲劳变形前即结束本组。", "收緊腹壁並微微夾臀，將骨盆拉回肩踝連線上，疲勞變形前即結束本組。", "Brace abs, squeeze glutes, and lift hips back into a straight line."),
          offsets: {
            spine_01: { flexion: -6 },
            spine_02: { flexion: -6 },
            spine_03: { flexion: -5 },
            thigh_l: { flexion: -7.9 },
            thigh_r: { flexion: -7.9 },
            upper_arm_l: { flexion: -18 },
            upper_arm_r: { flexion: -18 },
            forearm_l: { flexion: 0.5 },
            forearm_r: { flexion: 0.5 },
          },
          rootOffset: [0, -0.095, 0],
          riskJoints: ["spine_01", "spine_02"],
        },
        {
          id: "head_drop",
          label: t("低头垂颈", "低頭垂頸", "Head Drop"),
          summary: t("头部失去中立位向下垂落，颈椎前屈受压并牵扯上斜方肌紧张。", "頭部失去中立位向下垂落，頸椎前屈受壓並牽扯上斜方肌緊張。", "Head drops toward the mat instead of staying aligned with the spine, straining the neck."),
          cue: t("目光自然看向双掌之间，收住下巴让后脑勺、胸背与骨盆保持同一水平线。", "目光自然看向雙掌之間，收住下巴讓後腦勺、胸背與骨盆保持同一水平線。", "Gaze softly between your hands and keep the back of your head aligned with your upper back."),
          offsets: {
            neck_01: { flexion: 18 },
            neck_02: { flexion: 16 },
            head: { flexion: 12 },
          },
          riskJoints: ["neck_01", "head"],
        },
      ],
    },
  },

  // ── 13. Glute Bridge (M2-03 Fixed Baked Dynamic Cycle) ──────────────────────
  {
    id: "glute_bridge",
    name: t("臀桥", "臀橋", "Glute Bridge"),
    category: "dynamic",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础护腰入门", "零基礎護腰入門", "Beginner Glute Base"),
    goals: ["posture", "beginner"],
    defaultCamera: "side",
    prop: "none",
    effortSource: "upstream_pose_use",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("唤醒臀大肌", "喚醒臀大肌", "Glute Activation"),
      t("久坐护腰缓解", "久坐護腰緩解", "Desk-Posture Relief"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("久坐体态改善", "久坐體態改善", "Posture Recovery")],
    rx: t("12–15次 × 3组 · 脚跟蹬地顶至肩髋膝一线，顶峰停顿 1–2 秒", "12–15次 × 3組 · 腳跟蹬地頂至肩髖膝一線，頂峰停頓 1–2 秒", "12–15 reps × 3 sets · Drive through heels, pause 1–2s at top"),
    regressionTip: t(
      "若大腿后侧易抽筋，把双脚向臀部方向挪近半脚掌，并专注用脚跟蹬地夹紧臀部。",
      "若大腿後側易抽筋，把雙腳向臀部方向挪近半腳掌，並專注用腳跟蹬地夾緊臀部。",
      "Bring feet slightly closer to your hips and drive through your heels if hamstrings cramp."
    ),
    soreGood: t(
      "臀部中央（臀大肌）饱满夹紧发酸，大腿后侧轻度协助。",
      "臀部中央（臀大肌）飽滿夾緊發痠，大腿後側輕度協助。",
      "Strong squeeze in the glutes with mild hamstring assistance."
    ),
    soreBad: t(
      "下腰发酸挤压（顶髋过高导致肋骨外翻、腰椎反弓）。",
      "下腰發痠擠壓（頂髖過高導致肋骨外翻、腰椎反弓）。",
      "Lower-back pinch from flaring ribs and hyperextending the lumbar spine."
    ),
    safetyTip: t(
      "上背与双脚稳踩垫面，顶髋至肩、髋、膝连成直线即可，肋骨保持下沉收腹，绝不靠挺腰冲高。",
      "上背與雙腳穩踩墊面，頂髖至肩、髖、膝連成直線即可，肋骨保持下沉收腹，絕不靠挺腰衝高。",
      "Press through heels until shoulders, hips, and knees align—keep ribs down so glutes do the work, not your lower back."
    ),
    authorityRef: "ExRx.net / NSCA Hip Extension Mechanics",
    breathPhases: [
      t("1. 屈膝踩实", "1. 屈膝踩實", "1. Plant Heels"),
      t("2. 夹臀顶至直线", "2. 夾臀頂至直線", "2. Squeeze to Line"),
      t("3. 沉肋稳住呼吸", "3. 沉肋穩住呼吸", "3. Ribs Down Hold"),
      t("4. 逐节缓落", "4. 逐節緩落", "4. Controlled Lower"),
    ],
    muscles: [
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（伸髋顶峰主力）", "臀大肌（伸髖頂峰主力）", "Gluteus Maximus"), anatomy: "Gluteus maximus" },
      { ids: [...lr("erector_spinae"), ...lr("deep_spinal_muscles")], role: "hold", plain: t("竖脊肌与深层脊柱稳定", "豎脊肌與深層脊柱穩定", "Spinal Erectors & Multifidus"), anatomy: "Erector spinae / Deep spinal" },
      { ids: [...lr("biceps_femoris_long"), ...lr("biceps_femoris_short"), ...lr("semitendinosus"), ...lr("semimembranosus")], role: "assist", plain: t("腘绳肌群（伸髋协同）", "膕繩肌群（伸髖協同）", "Hamstrings"), anatomy: "Hamstrings" },
      { ids: lr("adductor_magnus"), role: "assist", plain: t("大收肌（协助伸髋稳膝）", "大收肌（協助伸髖穩膝）", "Adductor Magnus"), anatomy: "Adductor magnus" },
      { ids: [...lr("rectus_abdominis"), ...lr("gluteus_medius")], role: "minor", plain: t("腹直肌与臀中肌（稳骨盆）", "腹直肌與臀中肌（穩骨盆）", "Rectus Abdominis & Glute Medius"), anatomy: "Rectus abdominis / Gluteus medius" },
    ],
    keywords: "臀桥 臀部 护腰 久坐 徒手 静力 零基础 glute bridge tunqiao tun qiao",
    motion: {
      kind: "baked_clip",
      clipUrl: "/assets/clips/glute_bridge.clip.json",
      usePoseName: "glute_bridge",
      mistakes: [
        {
          id: "lumbar_arch",
          label: t("顶腰过度反弓", "頂腰過度反弓", "Lumbar Hyperextension"),
          summary: t("刻意把髋部顶过肩膝连线导致肋骨外翻、腰椎过度后伸受压。", "刻意把髖部頂過肩膝連線導致肋骨外翻、腰椎過度後伸受壓。", "Pushing hips too high flares the ribs and hyperextends the lower back."),
          cue: t("收紧上腹把肋骨压平，抬到肩髋膝一条直线并专注夹紧臀肌即可。", "收緊上腹把肋骨壓平，抬到肩髖膝一條直線並專注夾緊臀肌即可。", "Keep ribs down and stop once shoulders, hips, and knees form a straight line."),
          offsets: {
            spine_01: { flexion: -8 },
            spine_02: { flexion: -8 },
            spine_03: { flexion: -6 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
      ],
    },
  },

  // ── 13. Deep Lunge Hold (Independent Pose 4/7 · Static Hold + Hip Stretch) ──
  {
    id: "deep_lunge",
    name: t("深弓步静力", "深弓步靜力", "Deep Lunge Hold"),
    category: "static_hold",
    venue: "both",
    equipment: "bodyweight",
    level: t("单腿稳定入门", "單腿穩定入門", "Unilateral Entry"),
    goals: ["posture", "beginner", "fat_loss"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_pose_use",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("单腿臀腿力量", "單腿臀腿力量", "Unilateral Leg Strength"),
      t("后腿髋屈打开", "後腿髖屈打開", "Rear Hip-Flexor Mobility"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("羽毛球/网球", "羽毛球/網球", "Court Sports")],
    rx: t("每侧保持 20–30秒 × 3组 · 演示右腿在前，训练请左右交替", "每側保持 20–30秒 × 3組 · 演示右腿在前，訓練請左右交替", "Hold 20–30s/side × 3 sets · Right leg forward shown, alternate sides"),
    regressionTip: t(
      "平衡不稳时单手扶墙或椅背，并稍微缩短前后步距以减轻前膝负荷。",
      "平衡不穩時單手扶牆或椅背，並稍微縮短前後步距以減輕前膝負荷。",
      "Lightly hold a chair or wall for balance and shorten stance depth as needed."
    ),
    soreGood: t(
      "前侧臀部与大腿前侧发力稳住，后侧髋前部有舒适牵拉感。",
      "前側臀部與大腿前側發力穩住，後側髖前部有舒適牽拉感。",
      "Front glute and quad working steadily while the rear hip opens."
    ),
    soreBad: t(
      "前膝向内扣歪或骨盆歪斜塌腰。",
      "前膝向內扣歪或骨盆歪斜塌腰。",
      "Front knee caving inward or lower back arching."
    ),
    safetyTip: t(
      "双脚分立在两条“铁轨”宽而非走钢丝，前脚全脚掌踩稳、前膝正对脚尖，躯干保持直立。",
      "雙腳分立在兩條「鐵軌」寬而非走鋼絲，前腳全腳掌踩穩、前膝正對腳尖，軀幹保持直立。",
      "Keep feet hip-width apart (train tracks, not tightrope), front heel planted, and front knee tracking over toes."
    ),
    authorityRef: "NSCA Split-Stance Mechanics / ExRx.net",
    breathPhases: [
      t("1. 分腿踩稳", "1. 分腿踩穩", "1. Split Stance"),
      t("2. 垂直下沉", "2. 垂直下沉", "2. Vertical Drop"),
      t("3. 稳膝挺胸保持", "3. 穩膝挺胸保持", "3. Tall Hold"),
      t("4. 换侧交替", "4. 換側交替", "4. Switch Sides"),
    ],
    muscles: [
      { ids: ["gluteus_maximus_r"], role: "drive", plain: t("前腿臀大肌（承重主力）", "前腿臀大肌（承重主力）", "Front Gluteus Maximus (R)"), anatomy: "Gluteus maximus (right)" },
      { ids: ["vastus_lateralis_r", "vastus_medialis_r", "vastus_intermedius_r", "rectus_femoris_r"], role: "drive", plain: t("前腿股四头肌（稳膝主力）", "前腿股四頭肌（穩膝主力）", "Front Quadriceps (R)"), anatomy: "Quadriceps femoris (right)" },
      { ids: ["gluteus_medius_r"], role: "assist", plain: t("前腿臀中肌（防膝内扣）", "前腿臀中肌（防膝內扣）", "Front Gluteus Medius (R)"), anatomy: "Gluteus medius (right)" },
      { ids: ["adductor_magnus_r", "biceps_femoris_long_r", "gastrocnemius_medial_r", "gastrocnemius_lateral_r"], role: "minor", plain: t("前腿内收、腘绳与小腿协同", "前腿內收、膕繩與小腿協同", "Front Adductor, Hamstring & Calf"), anatomy: "Adductor / Hamstring / Calf (right)" },
      { ids: [...lr("rectus_abdominis"), ...lr("external_oblique"), ...lr("transversus_abdominis"), ...lr("erector_spinae")], role: "minor", plain: t("核心与竖脊肌（直背稳姿）", "核心與豎脊肌（直背穩姿）", "Core & Spinal Stabilizers"), anatomy: "Abdominals / Erector spinae" },
    ],
    keywords: "弓步 深弓步 静力 单腿 臀腿 拉伸 徒手 lunge gongbu gong bu",
    motion: {
      kind: "static_pose",
      poseName: "deep_lunge",
      mistakes: [
        {
          id: "front_knee_valgus",
          label: t("前膝内扣", "前膝內扣", "Front Knee Valgus"),
          summary: t("前腿股骨内旋导致前膝明显向内偏离脚尖方向，膝内侧承压。", "前腿股骨內旋導致前膝明顯向內偏離腳尖方向，膝內側承壓。", "Front knee collapses inward away from toe alignment."),
          cue: t("启动前侧臀中肌，把前膝稳稳推向第二、三脚趾正上方。", "啟動前側臀中肌，把前膝穩穩推向第二、三腳趾正上方。", "Engage your front glute medius to keep the front knee aligned over your toes."),
          offsets: {
            thigh_r: { abduction: -12, rotation: -16 },
          },
          riskJoints: ["shin_r"],
        },
      ],
    },
  },

  // ── 14. Doorway Chest Stretch (Independent Pose 5/7 · Pure Stretch + Doorway Prop)
  {
    id: "doorway_stretch",
    name: t("门框扩胸拉伸", "門框擴胸拉伸", "Doorway Chest Stretch"),
    category: "stretch",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础拉伸放松", "零基礎拉伸放鬆", "Beginner Mobility"),
    goals: ["posture", "beginner"],
    defaultCamera: "front",
    prop: "doorway",
    effortSource: "unavailable",
    forceDir: [0, 0, 1],
    forceAnchorJoints: ["spine_05"],
    effects: [
      t("改善圆肩含胸", "改善圓肩含胸", "Rounded-Shoulder Relief"),
      t("胸大肌深度拉伸", "胸大肌深度拉伸", "Pectoral Stretch"),
    ],
    sports: [t("久坐办公放松", "久坐辦公放鬆", "Desk Mobility"), t("俯卧撑后拉伸", "伏地挺身後拉伸", "Post-Push Stretch")],
    rx: t("每侧静态拉伸 20–30秒 × 2组 · 演示右侧，训练请左右交替", "每側靜態拉伸 20–30秒 × 2組 · 演示右側，訓練請左右交替", "Hold 20–30s/side × 2 sets · Right side shown, alternate both sides"),
    regressionTip: t(
      "若肩前有拉扯刺痛，可降低手臂贴框高度并减小身体前倾幅度，仅保持温和紧绷感即可。",
      "若肩前有拉扯刺痛，可降低手臂貼框高度並減小身體前傾幅度，僅保持溫和緊繃感即可。",
      "Lower arm height on the frame and lean less forward if you feel any front-shoulder pinch."
    ),
    soreGood: t(
      "胸口前侧与锁骨下方温和拉长舒展（在紫色「看拉伸」视图下尤为清晰）。",
      "胸口前側與鎖骨下方溫和拉長舒展（在紫色「看拉伸」視圖下尤為清晰）。",
      "Gentle lengthening across the front chest (highlighted clearly in violet Stretch view)."
    ),
    soreBad: t(
      "肩关节前囊刺痛或手麻（过度耸肩且猛顶胸口）。",
      "肩關節前囊刺痛或手麻（過度聳肩且猛頂胸口）。",
      "Front-shoulder pinch or tingling from shrugging or forcing the torso too far forward."
    ),
    safetyTip: t(
      "掌心与前臂轻贴门框，主动沉肩远离耳朵，缓慢向前微移重心直到胸肌感到舒适拉伸，切忌猛推或塌腰。",
      "掌心與前臂輕貼門框，主動沉肩遠離耳朵，緩慢向前微移重心直到胸肌感到舒適拉伸，切忌猛推或塌腰。",
      "Keep palm/forearm gently on the frame, depress the shoulder away from your ear, and shift forward smoothly."
    ),
    authorityRef: "ACSM Flexibility Guidelines / ExRx.net",
    breathPhases: [
      t("1. 掌贴门框", "1. 掌貼門框", "1. Place Hand"),
      t("2. 沉肩微前倾", "2. 沉肩微前傾", "2. Gentle Lean"),
      t("3. 深呼吸 25 秒", "3. 深呼吸 25 秒", "3. Breathe 25s"),
      t("4. 换侧放松", "4. 換側放鬆", "4. Switch Side"),
    ],
    muscles: [
      { ids: ["pectoralis_major_sternocostal_r", "pectoralis_major_abdominal_r"], role: "stretch", plain: t("胸大肌主体与下胸（右侧主力拉伸）", "胸大肌主體與下胸（右側主力拉伸）", "Pectoralis Major Mid/Lower (R)"), anatomy: "Pectoralis major sternocostal / abdominal" },
      { ids: ["pectoralis_major_clavicular_r", "pectoralis_minor_r"], role: "stretch", plain: t("上胸与胸小肌（右侧拉伸）", "上胸與胸小肌（右側拉伸）", "Upper Pec & Pec Minor (R)"), anatomy: "Pectoralis clavicular / minor" },
      { ids: ["teres_major_r", "latissimus_dorsi_r"], role: "stretch", plain: t("大圆肌与背阔肌（腋后拉长）", "大圓肌與背闊肌（腋後拉長）", "Teres Major & Lats (R)"), anatomy: "Teres major / Latissimus dorsi" },
      { ids: ["subscapularis_r", "coracobrachialis_r"], role: "stretch", plain: t("肩胛下肌与喙肱肌（肩前深层）", "肩胛下肌與喙肱肌（肩前深層）", "Subscapularis & Coracobrachialis (R)"), anatomy: "Subscapularis / Coracobrachialis" },
      { ids: ["triceps_long_r"], role: "stretch", plain: t("肱三头肌长头（上臂后侧延展）", "肱三頭肌長頭（上臂後側延展）", "Triceps Long Head (R)"), anatomy: "Triceps brachii, long head" },
    ],
    keywords: "门框 扩胸 拉伸 胸肌 圆肩 含胸 久坐 放松 徒手 doorway stretch menkuang kuoxiong lashen la shen",
    motion: {
      kind: "static_pose",
      poseName: "doorway_stretch",
      mistakes: [
        {
          id: "shoulder_shrug",
          label: t("耸肩顶肩前囊", "聳肩頂肩前囊", "Shrugged Shoulder"),
          summary: t("拉胸时同侧肩峰向上耸起缩向耳朵，把张力转移到肩关节前囊与颈侧。", "拉胸時同側肩峰向上聳起縮向耳朵，把張力轉移到肩關節前囊與頸側。", "Shrugging the stretching shoulder shifts tension into the neck and anterior shoulder capsule."),
          cue: t("先放松沉肩、肩胛骨微向后下方收拢，再温和前移感受胸口打开。", "先放鬆沉肩、肩胛骨微向後下方收攏，再溫和前移感受胸口打開。", "Drop your shoulder away from your ear and retract the blade gently before leaning."),
          offsets: {
            shoulder_r: { elevation: 14 },
            neck_01: { side_bend: -8 },
          },
          riskJoints: ["shoulder_r", "neck_01"],
        },
      ],
    },
  },

  // ── 15. Overhead Triceps Stretch (Independent Pose 6/7 · Pure Stretch) ──────
  {
    id: "overhead_triceps_stretch",
    name: t("过顶肱三头肌拉伸", "過頂肱三頭肌拉伸", "Overhead Triceps Stretch"),
    category: "stretch",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础拉伸放松", "零基礎拉伸放鬆", "Beginner Mobility"),
    goals: ["posture", "beginner", "grip"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "unavailable",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_05"],
    effects: [
      t("大臂后侧放松", "大臂後側放鬆", "Triceps Long-Head Relief"),
      t("过顶肩屈活动度", "過頂肩屈活動度", "Overhead Mobility"),
    ],
    sports: [t("推举/俯卧撑后放松", "推舉/伏地挺身後放鬆", "Post-Push Recovery"), t("羽毛球/网球", "羽毛球/網球", "Racquet Recovery")],
    rx: t("每侧保持 20–30秒 × 2组 · 演示右侧，训练请左右交替", "每側保持 20–30秒 × 2組 · 演示右側，訓練請左右交替", "Hold 20–30s/side × 2 sets · Right arm shown, alternate both sides"),
    regressionTip: t(
      "若对侧手够不到肘尖，可手握毛巾两端在背后轻拉，或仅将手轻放同侧肩后自主抬肘。",
      "若對側手夠不到肘尖，可手握毛巾兩端在背後輕拉，或僅將手輕放同側肩後自主抬肘。",
      "Hold a towel behind your back if overhead shoulder tightness limits reaching the elbow."
    ),
    soreGood: t(
      "大臂后侧（肱三头肌长头）与腋下背阔肌区域有柔和持续的拉伸感。",
      "大臂後側（肱三頭肌長頭）與腋下背闊肌區域有柔和持續的拉伸感。",
      "Smooth lengthening along the back of the upper arm and outer armpit."
    ),
    soreBad: t(
      "为了把肘拉高而大幅挺胸塌腰，或用力顶头导致颈椎前弯。",
      "為了把肘拉高而大幅挺胸塌腰，或用力頂頭導致頸椎前彎。",
      "Over-arching the lower back or pushing the head forward with the forearm."
    ),
    safetyTip: t(
      "保持肋骨下沉、下巴微收，后脑勺不要被手臂向前顶弯，用对侧手轻扶肘尖温和加压即可。",
      "保持肋骨下沉、下巴微收，後腦勺不要被手臂向前頂彎，用對側手輕扶肘尖溫和加壓即可。",
      "Keep ribs tucked down and head tall—guide the elbow gently without forcing your neck forward."
    ),
    authorityRef: "ACSM Flexibility Guidelines / ExRx.net",
    breathPhases: [
      t("1. 屈肘手触上背", "1. 屈肘手觸上背", "1. Hand to Upper Back"),
      t("2. 轻扶肘尖微拉", "2. 輕扶肘尖微拉", "2. Gentle Elbow Guide"),
      t("3. 沉肋深呼吸", "3. 沉肋深呼吸", "3. Ribs Down Breathe"),
      t("4. 换侧放松", "4. 換側放鬆", "4. Switch Side"),
    ],
    muscles: [
      { ids: ["triceps_long_r"], role: "stretch", plain: t("肱三头肌长头（大臂后侧目标）", "肱三頭肌長頭（大臂後側目標）", "Triceps Long Head (R)"), anatomy: "Triceps brachii, long head" },
      { ids: ["latissimus_dorsi_r", "teres_major_r"], role: "stretch", plain: t("背阔肌与大圆肌（腋下延展）", "背闊肌與大圓肌（腋下延展）", "Lats & Teres Major (R)"), anatomy: "Latissimus dorsi / Teres major" },
      { ids: ["pectoralis_major_abdominal_r", "pectoralis_major_sternocostal_r", "pectoralis_minor_r"], role: "stretch", plain: t("胸大肌下束与胸小肌", "胸大肌下束與胸小肌", "Lower Pecs & Pec Minor (R)"), anatomy: "Pectoralis major / minor" },
      { ids: ["rhomboids_r", "trapezius_lower_r"], role: "stretch", plain: t("菱形肌与下斜方肌（肩胛上旋牵拉）", "菱形肌與下斜方肌（肩胛上旋牽拉）", "Rhomboids & Lower Traps (R)"), anatomy: "Rhomboids / Trapezius lower" },
      { ids: ["levator_scapulae_r", "teres_minor_r"], role: "stretch", plain: t("肩胛提肌与小圆肌", "肩胛提肌與小圓肌", "Levator Scapulae & Teres Minor (R)"), anatomy: "Levator scapulae / Teres minor" },
    ],
    keywords: "过顶三头拉伸 三头肌 拉伸 放松 手臂 肩膀 徒手 overhead triceps stretch santou lashen la shen",
    motion: {
      kind: "static_pose",
      poseName: "overhead_triceps_stretch",
      mistakes: [
        {
          id: "lumbar_arch",
          label: t("挺腰顶头代偿", "挺腰頂頭代償", "Rib Flare & Forward Head"),
          summary: t("肩活动度受限时靠腰椎反弓与低头顶臂来凑过顶幅度，拉伸效果散失且压迫腰颈。", "肩活動度受限時靠腰椎反弓與低頭頂臂來湊過頂幅度，拉伸效果散失且壓迫腰頸。", "Arching the lower back and pushing the head forward to compensate for tight shoulders."),
          cue: t("先收紧腹部把肋骨拉回中立、头颈立直，哪怕幅度略小也能精准拉到大臂后侧。", "先收緊腹部把肋骨拉回中立、頭頸立直，哪怕幅度略小也能精準拉到大臂後側。", "Brace your abs to pull ribs down and keep your head tall even if the elbow moves slightly less."),
          offsets: {
            spine_02: { flexion: -8 },
            spine_03: { flexion: -8 },
            neck_01: { flexion: 12 },
          },
          riskJoints: ["spine_02", "neck_01"],
        },
      ],
    },
  },

  // ── 16. Half-Kneeling Hip Flexor Stretch (Independent Pose 7/7 · Pure Stretch)
  {
    id: "half_kneeling_stretch",
    name: t("半跪屈髋拉伸", "半跪屈髖拉伸", "Half-Kneeling Hip Stretch"),
    category: "stretch",
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础拉伸放松", "零基礎拉伸放鬆", "Beginner Mobility"),
    goals: ["posture", "beginner"],
    defaultCamera: "side",
    prop: "none",
    effortSource: "unavailable",
    forceDir: [0, 0, 1],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("缓解久坐髋前紧绷", "緩解久坐髖前緊繃", "Desk Hip-Flexor Relief"),
      t("改善骨盆前倾", "改善骨盆前傾", "Pelvic Alignment"),
    ],
    sports: [t("久坐体态恢复", "久坐體態恢復", "Desk Recovery"), t("跑步/深蹲前热身", "跑步/深蹲前熱身", "Run / Squat Prep")],
    rx: t("每侧保持 25–30秒 × 2组 · 演示左膝跪地，训练请左右交替", "每側保持 25–30秒 × 2組 · 演示左膝跪地，訓練請左右交替", "Hold 25–30s/side × 2 sets · Left knee down shown, alternate both sides"),
    regressionTip: t(
      "跪地膝盖下方垫折叠瑜伽垫或软毛巾，一手扶椅背稳定身体，切勿硬跪硬地板。",
      "跪地膝蓋下方墊折疊瑜珈墊或軟毛巾，一手扶椅背穩定身體，切勿硬跪硬地板。",
      "Pad the kneeling knee on a folded mat or towel and lightly hold a chair for balance."
    ),
    soreGood: t(
      "后侧大腿根部与腹股沟前侧有清晰柔和的伸展感，前侧臀部轻微舒展。",
      "後側大腿根部與腹股溝前側有清晰柔和的伸展感，前側臀部輕微舒展。",
      "Clear, gentle lengthening along the front of the kneeling hip."
    ),
    soreBad: t(
      "下腰挤压酸痛（未收骨盆就猛往前顶髋，把压力全折进腰椎）。",
      "下腰擠壓痠痛（未收骨盆就猛往前頂髖，把壓力全折進腰椎）。",
      "Lower-back pinching from dumping into lumbar arch instead of tucking the pelvis."
    ),
    safetyTip: t(
      "核心秘诀：先夹紧跪地侧的臀肌、微微后倾卷起骨盆（像把皮带扣往上提），再小幅整体前移几厘米，拉伸感会瞬间倍增且完全不伤腰。",
      "核心秘訣：先夾緊跪地側的臀肌、微微後傾捲起骨盆（像把皮帶扣往上提），再小幅整體前移幾公分，拉伸感會瞬間倍增且完全不傷腰。",
      "Key cue: Squeeze the kneeling-side glute and gently tuck your pelvis first, then shift forward just a few centimeters."
    ),
    authorityRef: "Squat University / ACSM Hip Mobility",
    breathPhases: [
      t("1. 垫膝半跪", "1. 墊膝半跪", "1. Pad Knee"),
      t("2. 夹臀卷骨盆", "2. 夾臀捲骨盆", "2. Tuck Pelvis"),
      t("3. 微前移呼吸", "3. 微前移呼吸", "3. Gentle Shift"),
      t("4. 换侧交替", "4. 換側交替", "4. Switch Side"),
    ],
    muscles: [
      { ids: ["psoas_major_l", "iliacus_l", "pectineus_l"], role: "stretch", plain: t("髂腰肌与耻骨肌（跪侧屈髋目标）", "髂腰肌與恥骨肌（跪側屈髖目標）", "Iliopsoas & Pectineus (L)"), anatomy: "Iliopsoas / Pectineus (left)" },
      { ids: ["rectus_femoris_l", "adductor_brevis_l"], role: "stretch", plain: t("跪侧股直肌与短收肌", "跪側股直肌與短收肌", "Rectus Femoris & Adductor Brevis (L)"), anatomy: "Rectus femoris / Adductor brevis (left)" },
      { ids: ["gluteus_maximus_r", "piriformis_r"], role: "stretch", plain: t("前侧臀大肌与梨状肌", "前側臀大肌與梨狀肌", "Front Gluteus Maximus & Piriformis (R)"), anatomy: "Gluteus maximus / Piriformis (right)" },
      { ids: ["deep_hip_rotators_r", "adductor_magnus_r"], role: "stretch", plain: t("前侧深层旋髋肌与大收肌", "前側深層旋髖肌與大收肌", "Deep Hip Rotators & Adductor Magnus (R)"), anatomy: "Deep hip rotators / Adductor magnus" },
      { ids: ["vastus_lateralis_r", "vastus_medialis_r", "gluteus_medius_r"], role: "stretch", plain: t("前腿股肌与臀中肌延展", "前腿股肌與臀中肌延展", "Front Quads & Glute Medius (R)"), anatomy: "Vastus group / Gluteus medius" },
    ],
    keywords: "半跪 屈髋 拉伸 髂腰肌 久坐 骨盆前倾 护腰 放松 徒手 half kneeling hip flexor stretch bangui qukuan lashen la shen",
    motion: {
      kind: "static_pose",
      poseName: "half_kneeling_stretch",
      mistakes: [
        {
          id: "lumbar_arch",
          label: t("塌腰猛顶髋", "塌腰猛頂髖", "Lumbar Arch"),
          summary: t("未先卷收骨盆就大幅前冲，使腰椎过度反弓受压而屈髋肌并未有效拉长。", "未先捲收骨盆就大幅前衝，使腰椎過度反弓受壓而屈髖肌並未有效拉長。", "Lunging too far forward with an arched lower back compresses lumbar joints and misses the hip flexor."),
          cue: t("先收紧腹部并夹紧左臀把骨盆摆正，仅向前微移数厘米即可感受到深层拉伸。", "先收緊腹部並夾緊左臀把骨盆擺正，僅向前微移數公分即可感受到深層拉伸。", "Tuck your tailbone under with a glute squeeze before shifting forward only slightly."),
          offsets: {
            spine_01: { flexion: -8 },
            spine_02: { flexion: -9 },
            pelvis: { flexion: 12 },
          },
          riskJoints: ["spine_01", "spine_02"],
        },
      ],
    },
  },
];

/**
 * Multi-word fuzzy search + multi-select filters:
 * - Space-separated tokens rank full-intersection matches first, then partial matches.
 * - Returns empty array when filters or query match nothing.
 */
export function filterExercises(
  list: ExerciseSpec[],
  query: string,
  selectedGoals: Set<GoalId>,
  selectedEquips: Set<EquipmentId>
): ExerciseSpec[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const prefiltered = list.filter((ex) => {
    if (selectedGoals.size > 0 && ![...selectedGoals].some((g) => ex.goals.includes(g))) {
      return false;
    }
    if (selectedEquips.size > 0 && !selectedEquips.has(ex.equipment)) {
      return false;
    }
    return true;
  });

  if (tokens.length === 0) return prefiltered;

  const scored: { ex: ExerciseSpec; hits: number }[] = [];
  for (const ex of prefiltered) {
    const haystack = [
      ex.id,
      ex.name["zh-CN"],
      ex.name["zh-TW"],
      ex.name.en,
      ex.category,
      EQUIPMENT_GUIDES[ex.equipment].name["zh-CN"],
      EQUIPMENT_GUIDES[ex.equipment].name["zh-TW"],
      EQUIPMENT_GUIDES[ex.equipment].name.en,
      ex.effects.map((e) => `${e["zh-CN"]} ${e["zh-TW"]} ${e.en}`).join(" "),
      ex.sports.map((s) => `${s["zh-CN"]} ${s["zh-TW"]} ${s.en}`).join(" "),
      ex.muscles
        .map((m) => `${m.plain["zh-CN"]} ${m.plain["zh-TW"]} ${m.plain.en} ${m.anatomy}`)
        .join(" "),
      ex.keywords,
    ]
      .join(" ")
      .toLowerCase();

    let hits = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) hits++;
    }
    if (hits > 0) {
      scored.push({ ex, hits });
    }
  }

  scored.sort((a, b) => b.hits - a.hits);
  return scored.map((s) => s.ex);
}
