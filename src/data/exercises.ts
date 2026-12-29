import type {
  EffortSource,
  EquipmentGuide,
  EquipmentId,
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
    arrowsBtn: "发力方向",
    xrayBtn: "X 光透视",
    latinBtn: "解剖术语",
    resetViewBtn: "重置视角",
    gestureHint: "左键拖动旋转 · 滚轮缩放 · 悬停模型查看肌群估算",
    legDrive: "主导发力",
    legAssist: "协同辅助",
    legHold: "核心稳定",
    legStretch: "解剖拉伸",
    camFront: "正面",
    camHero45: "45°",
    camSide: "侧面",
    camBack: "背面",
    soreTitle: "发力自查",
    soreGoodLabel: "应有发力感",
    soreBadLabel: "异常警示（点击看错姿）",
    muscleTitle: "参与肌群与实时估算",
    modelEstimateNote: "数值为模型估算（非实测肌电 EMG）；拉伸比基于骨骼附着点实时长度计算。",
    hoverEstimateNote: "模型估算（非实测 EMG）",
    effortLabel: "发力",
    stretchLabel: "拉伸",
    noData: "无曲线数据",
    noStretchData: "无附着点",
    propErrorTitle: "单杠 3D 资产加载失败",
    propErrorBody: "未能加载单杠模型，反握引体向上已暂降级暂停，其余动作不受影响。",
    propRetryBtn: "重试加载单杠",
    propRetrying: "正在重试...",
    sourceUpstream: "上游逐帧曲线 + 解剖拉伸",
    sourceHybrid: "复用上游下肢曲线 + 托铃估算",
    sourceUnavailable: "仅解剖拉伸（缺逐帧发力数据）",
    sportTitle: "降阶建议与安全要点",
    regressionLabel: "新手降阶",
    safetyLabel: "动作要点",
    sportsLabel: "适用场景",
    refPrefix: "参考标准：",
    modelPrefix: "3D 解剖模型：",
    colon: "：",
    roleDrive: "主导",
    roleAssist: "协同",
    roleHold: "稳定",
    roleStretch: "拉伸",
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
    arrowsBtn: "發力方向",
    xrayBtn: "X 光透視",
    latinBtn: "解剖術語",
    resetViewBtn: "重置視角",
    gestureHint: "左鍵拖動旋轉 · 滾輪縮放 · 懸停模型查看肌群估算",
    legDrive: "主導發力",
    legAssist: "協同輔助",
    legHold: "核心穩定",
    legStretch: "解剖拉伸",
    camFront: "正面",
    camHero45: "45°",
    camSide: "側面",
    camBack: "背面",
    soreTitle: "發力自查",
    soreGoodLabel: "應有發力感",
    soreBadLabel: "異常警示（點擊看錯姿）",
    muscleTitle: "參與肌群與即時估算",
    modelEstimateNote: "數值為模型估算（非實測肌電 EMG）；拉伸比依骨骼附著點即時長度計算。",
    hoverEstimateNote: "模型估算（非實測 EMG）",
    effortLabel: "發力",
    stretchLabel: "拉伸",
    noData: "無曲線資料",
    noStretchData: "無附著點",
    propErrorTitle: "單槓 3D 資產載入失敗",
    propErrorBody: "未能載入單槓模型，反握引體向上已暫時降級暫停，其餘動作不受影響。",
    propRetryBtn: "重試載入單槓",
    propRetrying: "正在重試...",
    sourceUpstream: "上游逐幀曲線 + 解剖拉伸",
    sourceHybrid: "複用上游下肢曲線 + 托鈴估算",
    sourceUnavailable: "僅解剖拉伸（缺逐幀發力資料）",
    sportTitle: "降階建議與安全要點",
    regressionLabel: "新手降階",
    safetyLabel: "動作要點",
    sportsLabel: "適用場景",
    refPrefix: "參考標準：",
    modelPrefix: "3D 解剖模型：",
    colon: "：",
    roleDrive: "主導",
    roleAssist: "協同",
    roleHold: "穩定",
    roleStretch: "拉伸",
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
    mistakeBtn: "Common Mistake",
    arrowsBtn: "Force Vector",
    xrayBtn: "X-Ray",
    latinBtn: "Anatomy Terms",
    resetViewBtn: "Reset View",
    gestureHint: "Drag to orbit · Scroll to zoom · Hover any muscle for live estimate",
    legDrive: "Primary",
    legAssist: "Assist",
    legHold: "Stabilizer",
    legStretch: "Stretched",
    camFront: "Front",
    camHero45: "45°",
    camSide: "Side",
    camBack: "Back",
    soreTitle: "Beginner Self-Check",
    soreGoodLabel: "Expected Feel",
    soreBadLabel: "Warning Sign (Click for Mistake)",
    muscleTitle: "Active Muscles (Model Estimate)",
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
    sourceUpstream: "Upstream effort curves + attachment stretch",
    sourceHybrid: "Upstream squat lower-body curves + goblet hold est.",
    sourceUnavailable: "Attachment stretch only (no effort curve)",
    sportTitle: "Regressions & Safety",
    regressionLabel: "Beginner Option",
    safetyLabel: "Key Cue",
    sportsLabel: "Sports Fit",
    refPrefix: "Reference: ",
    modelPrefix: "3D Anatomy Rig: ",
    colon: ": ",
    roleDrive: "Primary",
    roleAssist: "Assist",
    roleHold: "Stabilize",
    roleStretch: "Stretch",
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
  hybrid_estimate: "sourceHybrid",
  unavailable: "sourceUnavailable",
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
];

export const EQUIPMENT_GUIDES: Record<EquipmentId, EquipmentGuide> = {
  bodyweight: {
    id: "bodyweight",
    name: t("纯徒手", "純徒手", "Bodyweight"),
    summary: t(
      "零器械上手，主打下肢基础、核心稳定与心肺燃脂；全部采用上游校验动画与真实逐肌肉曲线。",
      "零器械上手，主打下肢基礎、核心穩定與心肺燃脂；全部採用上游校驗動畫與真實逐肌肉曲線。",
      "Zero gear required. Uses upstream validated motion clips with per-muscle effort curves and live attachment stretch."
    ),
  },
  dumbbell: {
    id: "dumbbell",
    name: t("哑铃", "啞鈴", "Dumbbell"),
    summary: t(
      "已验透高脚杯深蹲（单哑铃双手胸前握持）；其余弯举/侧平举/划船将逐个做完双视角零穿模校验后陆续上架。",
      "已驗透高腳杯深蹲（單啞鈴雙手胸前握持）；其餘彎舉/側平舉/划船將逐個做完雙視角零穿模校驗後陸續上架。",
      "Goblet Squat (single-dumbbell two-hand hold) is verified. Additional dumbbell lifts are calibrated and audited individually before release."
    ),
  },
  pullup_bar: {
    id: "pullup_bar",
    name: t("单杠", "單槓", "Pull-Up Bar"),
    summary: t(
      "上肢垂直提拉与抓握核心器械。拉不上去可先练直臂悬垂沉肩与离心慢放。",
      "上肢垂直提拉與抓握核心器械。拉不上去可先練直臂懸垂沉肩與離心慢放。",
      "Primary vertical pulling & grip tool. Beginners start with dead hangs, scapular depressions, and slow negatives."
    ),
  },
  power_twister: {
    id: "power_twister",
    name: t("臂力棒", "臂力棒", "Power Twister"),
    comingSoon: true,
    summary: t(
      "正在逐动作精修弹簧弯折路径与手掌刚体贴合，完成正侧面零穿模实机自审后上架。日常练习必套防脱绳并 4 秒慢放。",
      "正在逐動作精修彈簧彎折路徑與手掌剛體貼合，完成正側面零穿模實機自審後上架。日常練習必套防脫繩並 4 秒慢放。",
      "Currently undergoing per-exercise spring-bend and palm-grip calibration; will publish only after dual-angle zero-clipping verification."
    ),
  },
  gym: {
    id: "gym",
    name: t("健身房器械", "健身房器械", "Gym Machines"),
    comingSoon: true,
    summary: t(
      "数据架构已预留杠铃、高位下拉、坐姿划船与卧推凳等健身房动作扩展位，二期按统一校验标准追加上线。",
      "資料架構已預留槓鈴、高位下拉、坐姿划船與臥推凳等健身房動作擴充位，二期依統一校驗標準追加上線。",
      "Schema reserves gym categories (barbell, lat pulldown, cable row, bench) for Phase 2 expansion."
    ),
  },
};

/**
 * M2-01 Verified Catalog:
 * Strictly ships ONLY exercises that pass full-cycle front + side real-browser verification
 * (5 upstream baked clips + 1 calibrated single-dumbbell two-hand Goblet Squat).
 */
export const EXERCISES: ExerciseSpec[] = [
  {
    id: "bodyweight_squat",
    name: t("徒手深蹲", "徒手深蹲", "Bodyweight Squat"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["fat_loss", "beginner", "posture"],
    defaultCamera: "hero45",
    prop: "none",
    effortSource: "upstream_clip",
    effortClipName: "squat",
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
      "膝盖内侧扭痛（膝内扣）或蹲底腰酸。",
      "膝蓋內側扭痛（膝內扣）或蹲底腰痠。",
      "Inner knee twist (valgus) or lumbar rounding at bottom."
    ),
    mistakeSummary: t(
      "常见错误：下蹲时双膝向内夹紧（膝内扣）并伴随下腰圆背。",
      "常見錯誤：下蹲時雙膝向內夾緊（膝內扣）並伴隨下腰圓背。",
      "Mistake: Knees collapsing inward (valgus) with lumbar rounding."
    ),
    safetyTip: t(
      "双脚略宽于肩、脚尖微外展约 15°，下蹲全程让膝盖对准脚尖方向，重心稳在全脚掌。",
      "雙腳略寬於肩、腳尖微外展約 15°，下蹲全程讓膝蓋對準腳尖方向，重心穩在全腳掌。",
      "Feet slightly wider than shoulders, toes out ~15°, track knees over toes over mid-foot."
    ),
    authorityRef: "NSCA Essentials / Squat University",
    breathPhases: [
      t("1. 吸气收腹", "1. 吸氣收腹", "1. Inhale & Brace"),
      t("2. 屈髋下蹲", "2. 屈髖下蹲", "2. Descent"),
      t("3. 底部稳住", "3. 底部穩住", "3. Bottom Hold"),
      t("4. 呼气蹬起", "4. 呼氣蹬起", "4. Exhale & Drive"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius")], role: "drive", plain: t("大腿前侧（股四头肌）", "大腿前側（股四頭肌）", "Quads (Vastus Group)"), anatomy: "Quadriceps (vastus)" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（伸髋站起）", "臀大肌（伸髖站起）", "Glutes (Hip Drive)"), anatomy: "Gluteus maximus" },
      { ids: [...lr("adductor_magnus"), ...lr("rectus_femoris")], role: "assist", plain: t("大腿内侧与股直肌", "大腿內側與股直肌", "Adductors & Rectus Femoris"), anatomy: "Adductor magnus / Rectus femoris" },
      { ids: [...lr("erector_spinae"), ...lr("transversus_abdominis")], role: "hold", plain: t("竖脊肌与深层核心", "豎脊肌與深層核心", "Spinal Erectors & Core"), anatomy: "Erector spinae / Transversus abdominis" },
    ],
    keywords: "深蹲 徒手 减脂 减肥 大腿 臀部 跑步 爬山 护膝 篮球 零基础 squat shendun shen dun",
    motion: {
      kind: "clip",
      clipName: "squat",
      mistakeOffsets: {
        thigh_l: { abduction: -14, rotation: -18 },
        thigh_r: { abduction: -14, rotation: -18 },
        spine_02: { flexion: 14 },
      },
      mistakeRiskJoints: ["shin_l", "shin_r"],
    },
  },
  {
    id: "dumbbell_goblet_squat",
    name: t("哑铃高脚杯深蹲", "啞鈴高腳杯深蹲", "Dumbbell Goblet Squat"),
    venue: "both",
    equipment: "dumbbell",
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
      t("握持稳态", "握持穩態", "Upper-Back & Hold"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("爬山", "爬山", "Hiking"), t("篮球", "籃球", "Basketball")],
    rx: t("10–12次 × 3组 · 单只哑铃竖直捧于胸前", "10–12次 × 3組 · 單隻啞鈴豎直捧於胸前", "10–12 reps × 3 sets · Single vertical dumbbell at chest"),
    regressionTip: t(
      "若蹲底脚跟易翘起，可在脚后跟下垫薄书或折叠瑜伽垫，同时先用 4–8 kg 轻哑铃建立直背深蹲感。",
      "若蹲底腳跟易翹起，可在腳後跟下墊薄書或折疊瑜珈墊，同時先用 4–8 kg 輕啞鈴建立直背深蹲感。",
      "Elevate heels slightly on a folded mat if tight ankles lift your heels; start with a light 4–8 kg dumbbell."
    ),
    soreGood: t(
      "大腿前侧、臀大肌发力，配合上背与双臂托铃的稳定发紧感。",
      "大腿前側、臀大肌發力，配合上背與雙臂托鈴的穩定發緊感。",
      "Quads and glutes driving upward with braced core and steady chest-front dumbbell hold."
    ),
    soreBad: t(
      "膝盖内扣、蹲底弓腰（骨盆眨眼）或耸肩颈僵。",
      "膝蓋內扣、蹲底弓腰（骨盆眨眼）或聳肩頸僵。",
      "Knee valgus, lumbar butt-wink at the bottom, or shrugged neck."
    ),
    mistakeSummary: t(
      "常见错误：下蹲时膝盖内扣、蹲底超出活动度导致骨盆后卷弓腰。",
      "常見錯誤：下蹲時膝蓋內扣、蹲底超出活動度導致骨盆後捲弓腰。",
      "Mistake: Knee valgus and lumbar butt-wink at the bottom."
    ),
    safetyTip: t(
      "双手掌心在胸前捧托单只竖直哑铃的上端铃片，双肘自然朝下收在躯干两侧，下蹲停在腰背刚要变圆之前。",
      "雙手掌心在胸前捧托單隻豎直啞鈴的上端鈴片，雙肘自然朝下收在軀幹兩側，下蹲停在腰背剛要變圓之前。",
      "Cup the top head of one vertical dumbbell at chest height with elbows tucked down; stop right before the lower back rounds."
    ),
    authorityRef: "Dan John Goblet Squat / Squat University / NSCA",
    breathPhases: [
      t("1. 胸前捧铃吸气", "1. 胸前捧鈴吸氣", "1. Goblet Hold & Inhale"),
      t("2. 控速屈髋下蹲", "2. 控速屈髖下蹲", "2. Controlled Squat"),
      t("3. 蹲底挺胸稳住", "3. 蹲底挺胸穩住", "3. Tall Bottom"),
      t("4. 呼气蹬地站起", "4. 呼氣蹬地站起", "4. Exhale & Drive"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("vastus_intermedius")], role: "drive", plain: t("大腿前侧（股四头肌）", "大腿前側（股四頭肌）", "Quads (Vastus Group)"), anatomy: "Quadriceps (vastus)" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（伸髋发力）", "臀大肌（伸髖發力）", "Glutes (Hip Drive)"), anatomy: "Gluteus maximus" },
      { ids: [...lr("erector_spinae"), ...lr("transversus_abdominis")], role: "hold", plain: t("竖脊肌与核心抗前倾", "豎脊肌與核心抗前傾", "Upright Core & Spine"), anatomy: "Erector spinae / Transversus abdominis" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short"), ...lr("brachialis"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("双臂与前臂托铃稳定", "雙臂與前臂托鈴穩定", "Goblet Hold Arms & Grip"), anatomy: "Biceps / Brachialis / Grip" },
    ],
    keywords: "哑铃 高脚杯 深蹲 单哑铃 减脂 臀腿 护腰 跑步 爬山 篮球 握力 goblet squat yaling gaojiaobei gao jiao bei shendun shen dun",
    motion: {
      kind: "clip",
      clipName: "squat",
      // Explicit absolute target pose replacing squat clip's raised arms (0.000 mm penetration, ~1.17 mm palm contact)
      armOverride: {
        upper_arm_l: { flexion: 16, abduction: 8, horizontal: 15, rotation: -13 },
        upper_arm_r: { flexion: 16, abduction: 8, horizontal: 15, rotation: -13 },
        forearm_l: { flexion: 106 },
        forearm_r: { flexion: 106 },
        radius_l: { supination: -35 },
        radius_r: { supination: -35 },
        hand_l: { flexion: -10 },
        hand_r: { flexion: -10 },
      },
      mistakeOffsets: {
        thigh_l: { abduction: -14, rotation: -18 },
        thigh_r: { abduction: -14, rotation: -18 },
        spine_01: { flexion: 14 },
      },
      mistakeRiskJoints: ["shin_l", "spine_01"],
    },
  },
  {
    id: "standard_push_up",
    name: t("标准俯卧撑", "標準伏地挺身", "Standard Push-Up"),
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
      "肩膀前侧夹痛（手肘外展成 90° T 字）或下腰酸痛（塌腰）。",
      "肩膀前側夾痛（手肘外展成 90° T 字）或下腰痠痛（塌腰）。",
      "Front shoulder pinch (90° flared elbows) or sagging lower back."
    ),
    mistakeSummary: t(
      "常见错误：大臂外张成 90° 十字（肩峰撞击风险）且腰部下塌。",
      "常見錯誤：大臂外張成 90° 十字（肩峰撞擊風險）且腰部下塌。",
      "Mistake: Elbows flared 90° with sagging lower back."
    ),
    safetyTip: t(
      "大臂与躯干保持约 45° 箭矢形，全程轻夹臀、收紧腹部，胸口与髋部同步升降。",
      "大臂與軀幹保持約 45° 箭矢形，全程輕夾臀、收緊腹部，胸口與髖部同步升降。",
      "Keep elbows ~45° from your torso and brace glutes and abs so chest and hips move together."
    ),
    authorityRef: "NSCA / ExRx.net",
    breathPhases: [
      t("1. 撑直收腹", "1. 撐直收腹", "1. Brace & Inhale"),
      t("2. 控速下放", "2. 控速下放", "2. Lower ~45°"),
      t("3. 底部稳住", "3. 底部穩住", "3. Solid Bottom"),
      t("4. 呼气推起", "4. 呼氣推起", "4. Exhale & Press"),
    ],
    muscles: [
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_clavicular")], role: "drive", plain: t("胸大肌（推起主力）", "胸大肌（推起主力）", "Chest (Pectoralis Major)"), anatomy: "Pectoralis major" },
      { ids: [...lr("triceps_lateral"), ...lr("triceps_long"), ...lr("triceps_medial")], role: "assist", plain: t("大臂后侧（肱三头肌）", "大臂後側（肱三頭肌）", "Triceps"), anatomy: "Triceps brachii" },
      { ids: [...lr("deltoid_anterior"), ...lr("serratus_anterior")], role: "assist", plain: t("肩前束与前锯肌", "肩前束與前鋸肌", "Front Delts & Serratus"), anatomy: "Deltoid anterior / Serratus" },
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis")], role: "hold", plain: t("腹部核心（防塌腰）", "腹部核心（防塌腰）", "Core Anti-Sag"), anatomy: "Rectus & Transversus abdominis" },
    ],
    keywords: "俯卧撑 徒手 胸肌 三头 推力 体测 零基础 居家 篮球 pushup fuwocheng fu wo cheng",
    motion: {
      kind: "clip",
      clipName: "push_up",
      mistakeOffsets: {
        upper_arm_l: { abduction: 28 },
        upper_arm_r: { abduction: 28 },
        spine_01: { flexion: -7 },
        spine_02: { flexion: -7 },
        pelvis: { flexion: 12 },
      },
      mistakeRiskJoints: ["upper_arm_l", "spine_02"],
    },
  },
  {
    id: "chin_up",
    name: t("反握引体向上", "反握引體向上", "Chin-Up"),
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
      "耸肩脖子僵硬或肩膀前侧卡痛。",
      "聳肩脖子僵硬或肩膀前側卡痛。",
      "Neck crunching or front-shoulder pinch."
    ),
    mistakeSummary: t(
      "常见错误：启动未先沉肩，全程耸肩缩颈并仰头伸下巴够杠。",
      "常見錯誤：啟動未先沉肩，全程聳肩縮頸並仰頭伸下巴夠槓。",
      "Mistake: Shrugged shoulders and craning chin over the bar."
    ),
    safetyTip: t(
      "启动前先沉肩远离耳朵，发力时想象双肘向躯干两侧与裤兜方向下拉，胸口找杠。",
      "啟動前先沉肩遠離耳朵，發力時想像雙肘向軀幹兩側與褲兜方向下拉，胸口找槓。",
      "Depress shoulders away from ears first, then drive elbows down toward your ribs."
    ),
    authorityRef: "NSCA / ExRx.net / Jeff Nippard",
    breathPhases: [
      t("1. 悬垂沉肩", "1. 懸垂沉肩", "1. Hang & Depress"),
      t("2. 呼气拉起", "2. 呼氣拉起", "2. Exhale & Pull"),
      t("3. 顶峰停顿", "3. 頂峰停頓", "3. Top Pause"),
      t("4. 吸气慢放", "4. 吸氣慢放", "4. Slow Lower"),
    ],
    muscles: [
      { ids: lr("latissimus_dorsi"), role: "drive", plain: t("背阔肌（上背提拉主力）", "背闊肌（上背提拉主力）", "Lats (Upper Back)"), anatomy: "Latissimus dorsi" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short"), ...lr("brachialis")], role: "drive", plain: t("肱二头肌与肱肌", "肱二頭肌與肱肌", "Biceps & Brachialis"), anatomy: "Biceps brachii / Brachialis" },
      { ids: [...lr("teres_major"), ...lr("trapezius_lower"), ...lr("rhomboids")], role: "assist", plain: t("大圆肌与下斜方/菱形肌", "大圓肌與下斜方/菱形肌", "Teres Major & Lower Traps"), anatomy: "Teres major / Lower traps" },
      { ids: [...lr("flexor_digitorum_profundus"), ...lr("brachioradialis")], role: "hold", plain: t("前臂抓握肌群", "前臂抓握肌群", "Forearm Grip"), anatomy: "Flexor digitorum / Brachioradialis" },
    ],
    keywords: "单杠 反握 引体向上 提拉 握力 二头 手臂 背部 攀岩 体测 chinup dangang dan gang yintixiangshang yin ti xiang shang",
    motion: {
      kind: "clip",
      clipName: "chin_up",
      mistakeOffsets: {
        shoulder_l: { elevation: 12 },
        shoulder_r: { elevation: 12 },
        neck_01: { flexion: -14 },
      },
      mistakeRiskJoints: ["shoulder_l", "shoulder_r"],
    },
  },
  {
    id: "crunch",
    name: t("卷腹", "捲腹", "Crunch"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["beginner", "fat_loss"],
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
      "双手轻放大腿前侧，呼气时顺大腿向上滑动触及膝盖边缘，彻底避免拉拽颈部。",
      "雙手輕放大腿前側，呼氣時順大腿向上滑動觸及膝蓋邊緣，徹底避免拉拽頸部。",
      "Slide hands gently up your thighs toward your knees so you never yank on your neck."
    ),
    soreGood: t(
      "上腹部折叠收紧发酸（肋骨向骨盆方向靠近）。",
      "上腹部折疊收緊發痠（肋骨向骨盆方向靠近）。",
      "Upper abs folding and contracting cleanly."
    ),
    soreBad: t(
      "脖子后侧酸痛（双手抱头硬拽脖子）。",
      "脖子後側痠痛（雙手抱頭硬拽脖子）。",
      "Neck strain from pulling your head forward."
    ),
    mistakeSummary: t(
      "常见错误：下巴压死胸口、双手向前硬拽颈椎代偿。",
      "常見錯誤：下巴壓死胸口、雙手向前硬拽頸椎代償。",
      "Mistake: Jamming chin into chest and pulling on the neck."
    ),
    safetyTip: t(
      "下巴与胸口始终留一拳间距，视线看斜上方，依靠呼气卷动上胸椎离地。",
      "下巴與胸口始終留一拳間距，視線看斜上方，依靠呼氣捲動上胸椎離地。",
      "Keep a fist's space under your chin; look diagonally upward and curl ribs toward pelvis."
    ),
    authorityRef: "NSCA / Stuart McGill Core Safety",
    breathPhases: [
      t("1. 贴腰吸气", "1. 貼腰吸氣", "1. Flat Back Inhale"),
      t("2. 呼气卷起", "2. 呼氣捲起", "2. Exhale & Curl"),
      t("3. 顶峰停顿", "3. 頂峰停頓", "3. Squeeze 1s"),
      t("4. 吸气缓落", "4. 吸氣緩落", "4. Slow Lower"),
    ],
    muscles: [
      { ids: lr("rectus_abdominis"), role: "drive", plain: t("腹直肌（上腹卷曲主力）", "腹直肌（上腹捲曲主力）", "Rectus Abdominis"), anatomy: "Rectus abdominis" },
      { ids: lr("external_oblique"), role: "assist", plain: t("腹外斜肌（侧腹协同）", "腹外斜肌（側腹協同）", "External Obliques"), anatomy: "External oblique" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("腹横肌（深层稳腰）", "腹橫肌（深層穩腰）", "Transversus Abdominis"), anatomy: "Transversus abdominis" },
    ],
    keywords: "卷腹 徒手 腹肌 减脂 核心 零基础 护颈 仰卧起坐 crunch juanfu juan fu",
    motion: {
      kind: "clip",
      clipName: "crunch",
      mistakeOffsets: {
        neck_01: { flexion: 10 },
        neck_02: { flexion: 10 },
        head: { flexion: 12 },
      },
      mistakeRiskJoints: ["neck_01"],
    },
  },
  {
    id: "jumping_jack",
    name: t("开合跳", "開合跳", "Jumping Jack"),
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
      "落地膝盖内扣震痛或脚跟重砸地面。",
      "落地膝蓋內扣震痛或腳跟重砸地面。",
      "Inward knee collapse on landing or heavy heel pounding."
    ),
    mistakeSummary: t(
      "常见错误：落地时膝盖向内夹紧、双肩耸起僵硬。",
      "常見錯誤：落地時膝蓋向內夾緊、雙肩聳起僵硬。",
      "Mistake: Knees collapsing inward on landing with shrugged shoulders."
    ),
    safetyTip: t(
      "前脚掌轻快着地、落地瞬间膝盖微屈缓冲且对准脚尖，切忌直腿硬砸地板。",
      "前腳掌輕快著地、落地瞬間膝蓋微屈緩衝且對準腳尖，切忌直腿硬砸地板。",
      "Land softly on the balls of your feet with knees slightly bent and aligned with toes."
    ),
    authorityRef: "ACSM Warm-Up & Cardio Guidelines",
    breathPhases: [
      t("1. 站直准备", "1. 站直準備", "1. Tall Start"),
      t("2. 轻跳分腿", "2. 輕跳分腿", "2. Jump & Reach"),
      t("3. 微屈缓冲", "3. 微屈緩衝", "3. Soft Absorb"),
      t("4. 轻快还原", "4. 輕快還原", "4. Crisp Return"),
    ],
    muscles: [
      { ids: [...lr("deltoid_lateral"), ...lr("deltoid_anterior")], role: "drive", plain: t("三角肌中前束（举臂）", "三角肌中前束（舉臂）", "Deltoids (Arm Raise)"), anatomy: "Deltoid lateral / anterior" },
      { ids: lr("gluteus_medius"), role: "drive", plain: t("臀中肌（分腿稳膝）", "臀中肌（分腿穩膝）", "Gluteus Medius"), anatomy: "Gluteus medius" },
      { ids: [...lr("gastrocnemius_medial"), ...lr("gastrocnemius_lateral"), ...lr("soleus")], role: "assist", plain: t("小腿肌群（弹跳缓冲）", "小腿肌群（彈跳緩衝）", "Calves (Spring)"), anatomy: "Gastrocnemius / Soleus" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("深层核心稳定", "深層核心穩定", "Core Stability"), anatomy: "Transversus abdominis" },
    ],
    keywords: "开合跳 徒手 减脂 燃脂 减肥 热身 有氧 心肺 零基础 居家 jumping jack kaihetiao kai he tiao",
    motion: {
      kind: "clip",
      clipName: "jumping_jack",
      mistakeOffsets: {
        thigh_l: { rotation: -18 },
        thigh_r: { rotation: -18 },
        shoulder_l: { elevation: 16 },
        shoulder_r: { elevation: 16 },
      },
      mistakeRiskJoints: ["shin_l", "shin_r"],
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
