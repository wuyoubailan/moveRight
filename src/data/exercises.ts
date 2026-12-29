import type {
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
    badge: "3D 发力拆解",
    modeAnalyze: "🔬 分析模式",
    modeWorkout: "🔥 跟练模式",
    soon: "二期",
    searchPlaceholder: "搜目标、肌肉、器械或运动，空格分隔多词，如：握力 单杠",
    guideText:
      "👋 第一次用？① 左边选目标或直接搜“握力 / 减脂 / 护腰” → ② 中间鼠标拖动 3D 真人肌肉模型 360° 旋转 → ③ 点「常见错误」一眼避坑",
    gotIt: "知道了",
    hotTitle: "一键热门直达（不用打字）",
    resetAll: "重置全部",
    goalTitle: "我想练什么效果（可多选）",
    equipTitle: "我手头有什么器械（可多选）",
    equipHintTitle: "📌 器械效果速览 · 居家与徒手",
    equipHintDesc: "点选上方任意器械，这里会立刻告诉你它最擅长练什么效果、适合哪类新手与安全红线。",
    correctBtn: "✅ 正确示范",
    mistakeBtn: "⚠️ 常见错误（避坑）",
    arrowsBtn: "↗ 发力箭头",
    xrayBtn: "🦴 X 光透视",
    latinBtn: "🔬 专业解剖名",
    gestureHint: "🖱️ 真实 Three.js 3D 模型：左键拖动 360° 旋转 · 滚轮缩放 · 悬停肌肉看名称",
    legDrive: "主导发力",
    legAssist: "协同辅助",
    legHold: "核心稳定",
    legStretch: "明显拉伸",
    camFront: "正面",
    camHero45: "45°黄金视角",
    camSide: "侧面",
    camBack: "背面",
    soreTitle: "🩺 新手自查：应该哪酸 / 哪里不该酸",
    muscleTitle: "🎯 锻炼到的肌肉（大白话优先）",
    sportTitle: "🏅 适用运动 & 新手降阶/安全提示",
    roleDrive: "主导发力",
    roleAssist: "协同辅助",
    roleHold: "核心稳定",
    roleStretch: "明显拉伸",
    emptyTitle: "没找到同时满足条件的动作",
    emptySub: "试试减少一个筛选标签，或点击上方热门快捷词",
    emptyReset: "↺ 一键清空全部条件",
    loadingModel: "正在加载 3D 解剖肌肉骨骼模型（human-muscle-rig）...",
    workoutModalTitle: "🔥 跟练模式（二期规划预告）",
    workoutModalBody:
      "二期上线后，选中预设课表（如《零器械 15 分钟全身唤醒》或《哑铃+单杠提拉入门》）即可进入全屏跟练计时、组间休息提醒与可选激昂/轻快免版权节拍音乐。目前先在「分析模式」里把每个动作的正确发力看明白！",
    workoutModalBtn: "先用分析模式",
    upstreamBadge: "上游精修动画",
    proceduralBadge: "实时骨骼驱动",
  },
  "zh-TW": {
    badge: "3D 發力拆解",
    modeAnalyze: "🔬 分析模式",
    modeWorkout: "🔥 跟練模式",
    soon: "二期",
    searchPlaceholder: "搜目標、肌肉、器械或運動，空格分隔多詞，如：握力 單槓",
    guideText:
      "👋 第一次用？① 左邊選目標或直接搜「握力 / 減脂 / 護腰」 → ② 中間拖動 3D 真人肌肉模型 360° 旋轉 → ③ 點「常見錯誤」一眼避坑",
    gotIt: "知道了",
    hotTitle: "一鍵熱門直達（不用打字）",
    resetAll: "重置全部",
    goalTitle: "我想練什麼效果（可多選）",
    equipTitle: "我手頭有什麼器械（可多選）",
    equipHintTitle: "📌 器械效果速覽 · 居家與徒手",
    equipHintDesc: "點選上方任意器械，這裡會立刻告訴你它最擅長練什麼效果、適合哪類新手與安全紅線。",
    correctBtn: "✅ 正確示範",
    mistakeBtn: "⚠️ 常見錯誤（避坑）",
    arrowsBtn: "↗ 發力箭頭",
    xrayBtn: "🦴 X 光透視",
    latinBtn: "🔬 專業解剖名",
    gestureHint: "🖱️ 真實 Three.js 3D 模型：左鍵拖動 360° 旋轉 · 滾輪縮放 · 懸停肌肉看名稱",
    legDrive: "主導發力",
    legAssist: "協同輔助",
    legHold: "核心穩定",
    legStretch: "明顯拉伸",
    camFront: "正面",
    camHero45: "45°黃金視角",
    camSide: "側面",
    camBack: "背面",
    soreTitle: "🩺 新手自查：應該哪痠 / 哪裡不該痠",
    muscleTitle: "🎯 鍛鍊到的肌肉（大白話優先）",
    sportTitle: "🏅 適用運動 & 新手降階/安全提示",
    roleDrive: "主導發力",
    roleAssist: "協同輔助",
    roleHold: "核心穩定",
    roleStretch: "明顯拉伸",
    emptyTitle: "沒找到同時滿足條件的動作",
    emptySub: "試試減少一個篩選標籤，或點擊上方熱門快捷詞",
    emptyReset: "↺ 一鍵清空全部條件",
    loadingModel: "正在載入 3D 解剖肌肉骨骼模型（human-muscle-rig）...",
    workoutModalTitle: "🔥 跟練模式（二期規劃預告）",
    workoutModalBody:
      "二期上線後，選中預設課表即可進入全螢幕跟練計時、組間休息提醒與可選輕快免版權節拍音樂。目前先在「分析模式」把每個動作的正確發力看清楚！",
    workoutModalBtn: "先用分析模式",
    upstreamBadge: "上游精修動畫",
    proceduralBadge: "即時骨骼驅動",
  },
  en: {
    badge: "3D Biomechanics",
    modeAnalyze: "🔬 Analyze",
    modeWorkout: "🔥 Guided Workout",
    soon: "Phase 2",
    searchPlaceholder: "Search goals, muscles, gear or sports (space-separated, e.g. grip pull)",
    guideText:
      "👋 New here? ① Pick a goal or search on the left → ② Drag the real 3D muscle rig to orbit 360° → ③ Toggle 'Common Mistakes' to prevent injury",
    gotIt: "Got it",
    hotTitle: "One-Click Quick Presets",
    resetAll: "Reset All",
    goalTitle: "Training Goals (Multi-select)",
    equipTitle: "Available Gear (Multi-select)",
    equipHintTitle: "📌 Equipment Overview · Home & Bodyweight",
    equipHintDesc:
      "Click any equipment above to see what results it trains best, beginner suitability, and safety rules.",
    correctBtn: "✅ Proper Form",
    mistakeBtn: "⚠️ Common Mistakes",
    arrowsBtn: "↗ Force Vectors",
    xrayBtn: "🦴 X-Ray",
    latinBtn: "🔬 Anatomy Names",
    gestureHint: "🖱️ Real Three.js 3D Rig: Drag to orbit 360° · Scroll to zoom · Hover any muscle",
    legDrive: "Primary",
    legAssist: "Assist",
    legHold: "Stabilizer",
    legStretch: "Stretched",
    camFront: "Front",
    camHero45: "45° Hero",
    camSide: "Side",
    camBack: "Back",
    soreTitle: "🩺 Beginner Self-Check: Good vs Bad Feel",
    muscleTitle: "🎯 Working Muscles (Plain Language First)",
    sportTitle: "🏅 Sports Fit & Beginner Safety Tips",
    roleDrive: "Primary",
    roleAssist: "Assist",
    roleHold: "Stabilizer",
    roleStretch: "Stretched",
    emptyTitle: "No exercises match all filters",
    emptySub: "Try removing one filter chip or click a quick preset above",
    emptyReset: "↺ Clear All Filters",
    loadingModel: "Loading real 3D anatomical rig (human-muscle-rig)...",
    workoutModalTitle: "🔥 Guided Workout Mode (Phase 2)",
    workoutModalBody:
      "Coming in Phase 2: follow full preset routines with countdown timers, rest cues, and optional upbeat royalty-free workout music. Master clean form in Analyze Mode first!",
    workoutModalBtn: "Back to Analyze",
    upstreamBadge: "Baked Motion Clip",
    proceduralBadge: "Live Rig Solver",
  },
};

export const GOALS: { id: GoalId; icon: string; label: LocalizedText }[] = [
  { id: "fat_loss", icon: "🔥", label: t("减脂燃脂", "減脂燃脂", "Fat Loss") },
  { id: "grip", icon: "💪", label: t("手臂与握力", "手臂與握力", "Arms & Grip") },
  { id: "pull", icon: "🏋️", label: t("提拉与背力", "提拉與背力", "Pull & Back") },
  { id: "posture", icon: "🛡️", label: t("护腰与体态", "護腰與體態", "Posture & Core") },
  { id: "beginner", icon: "🎯", label: t("零基础入门", "零基礎入門", "Beginner Start") },
];

export const HOT_QUERIES: { query: string; label: LocalizedText }[] = [
  { query: "握力", label: t("💪 练握力", "💪 練握力", "💪 Grip") },
  { query: "减脂 徒手", label: t("🔥 零器械减脂", "🔥 零器械減脂", "🔥 Fat Burn") },
  { query: "护腰", label: t("🛡️ 久坐护腰", "🛡️ 久坐護腰", "🛡️ Back Safe") },
  { query: "提拉", label: t("🏋️ 上肢提拉", "🏋️ 上肢提拉", "🏋️ Pull Strength") },
  { query: "臂力棒", label: t("⚡ 臂力棒练胸", "⚡ 臂力棒練胸", "⚡ Power Twister") },
];

export const EQUIPMENT_GUIDES: Record<EquipmentId, EquipmentGuide> = {
  bodyweight: {
    id: "bodyweight",
    name: t("纯徒手", "純徒手", "Bodyweight"),
    summary: t(
      "零器械零门槛，主打全身协调、燃脂心肺与核心护腰；最适合纯新手先建立正确发力感觉。",
      "零器械零門檻，主打全身協調、燃脂心肺與核心護腰；最適合純新手先建立正確發力感覺。",
      "Zero gear needed. Best for fat burn, full-body coordination, and building safe core/posture fundamentals."
    ),
  },
  dumbbell: {
    id: "dumbbell",
    name: t("哑铃", "啞鈴", "Dumbbell"),
    summary: t(
      "居家最全能器械，主打单侧平衡、塑形增肌与手臂/肩膀/背部线条；新手建议先选能稳做 12–15 次的轻重量。",
      "居家最全能器械，主打單側平衡、塑形增肌與手臂/肩膀/背部線條；新手建議先選能穩做 12–15 次的輕重量。",
      "Most versatile home gear for balanced strength and sculpting. Start light enough for 12–15 clean reps."
    ),
  },
  power_twister: {
    id: "power_twister",
    name: t("臂力棒", "臂力棒", "Power Twister"),
    summary: t(
      "主打胸前挤压与前臂/握力静态对抗。⚠️ 务必选轻磅（20–30kg）入门，开练前必套防脱绳，回程 4 秒慢放防弹回！",
      "主打胸前擠壓與前臂/握力靜態對抗。⚠️ 務必選輕磅（20–30kg）入門，開練前必套防脫繩，回程 4 秒慢放防彈回！",
      "Targets chest squeeze and forearm grip tension. Always wear wrist straps, start light (20–30kg), and return slowly!"
    ),
  },
  pullup_bar: {
    id: "pullup_bar",
    name: t("单杠", "單槓", "Pull-Up Bar"),
    summary: t(
      "上肢提拉与握力之王，显著改善圆肩驼背。拉不上去很正常，新手先练「直臂悬垂 20 秒 + 沉肩」和离心慢放。",
      "上肢提拉與握力之王，顯著改善圓肩駝背。拉不上去很正常，新手先練「直臂懸垂 20 秒 + 沉肩」和離心慢放。",
      "King of vertical pulling and grip strength. Can't do a full rep yet? Start with dead hangs + scapular depressions."
    ),
  },
  gym: {
    id: "gym",
    name: t("健身房器械(预告)", "健身房器械(預告)", "Gym Machines (Soon)"),
    comingSoon: true,
    summary: t(
      "架构已原生预留高位下拉、坐姿划船、卧推凳、龙门架与杠铃分类，二期直接追加动作数据即可上线，无需重构。",
      "架構已原生預留高位下拉、坐姿划船、臥推凳、龍門架與槓鈴分類，二期直接追加動作資料即可上線。",
      "Schema already supports gym equipment (lat pulldown, cable row, barbell, bench) for Phase 2 seamless expansion."
    ),
  },
};

export const EXERCISES: ExerciseSpec[] = [
  // === 1. 上游高质量精修动画直接复用（开箱丝滑真动作！） ===
  {
    id: "bodyweight_squat",
    name: t("徒手深蹲", "徒手深蹲", "Bodyweight Squat"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["fat_loss", "beginner", "posture"],
    defaultCamera: "hero45",
    prop: "none",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("下肢综合增力", "下肢綜合增力", "Lower-Body Strength"),
      t("高效燃脂", "高效燃脂", "Fat Burn"),
      t("护膝基础", "護膝基礎", "Knee-Safe Base"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("爬山", "爬山", "Hiking"), t("篮球弹跳", "籃球彈跳", "Basketball")],
    rx: t("12–15次 × 3组 · 组休 45–60s", "12–15次 × 3組 · 組休 45–60s", "12–15 reps × 3 sets · 45–60s rest"),
    regressionTip: t(
      "新手降阶：身后放一把椅子，屁股向后轻碰椅面就站起来，能立刻学会正确重心！",
      "新手降階：身後放一把椅子，屁股向後輕碰椅面就站起來，能立刻學會正確重心！",
      "Beginner tip: Squat back to gently tap a chair behind you to master hip-hinge balance."
    ),
    soreGood: t(
      "✅ 应该酸胀：大腿前侧（股四头肌）与屁股（臀大肌）",
      "✅ 應該痠脹：大腿前側（股四頭肌）與屁股（臀大肌）",
      "✅ Good feel: Front thighs (quads) and glutes working evenly."
    ),
    soreBad: t(
      "❌ 不该痛：膝盖内侧扭痛（膝盖内扣）或蹲底腰酸 → 点此看错误姿势",
      "❌ 不該痛：膝蓋內側扭痛（膝蓋內扣）或蹲底腰痠 → 點此看錯誤姿勢",
      "❌ Bad pain: Inner knee twist (knee valgus) or lower-back rounding → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：下蹲时双膝向内夹紧（膝内扣）且下腰圆背 — 红色脉冲为高风险受力关节",
      "常見錯誤：下蹲時雙膝向內夾緊（膝內扣）且下腰圓背 — 紅色脈衝為高風險受力關節",
      "Mistake: Knees collapsing inward (valgus) with lumbar rounding — red markers show stressed joints"
    ),
    safetyTip: t(
      "口令：双脚略宽于肩、脚尖微外展 15°，下蹲时膝盖始终对准脚尖方向，重心稳在全脚掌。",
      "口令：雙腳略寬於肩、腳尖微外展 15°，下蹲時膝蓋始終對準腳尖方向，重心穩在全腳掌。",
      "Cue: Feet slightly wider than shoulders, toes out ~15°, track knees over toes with weight over mid-foot."
    ),
    authorityRef: "NSCA Essentials / Squat University (Dr. Aaron Horschig)",
    breathPhases: [
      t("1. 吸气收腹准备", "1. 吸氣收腹準備", "1. Inhale & Brace"),
      t("2. 控速屈髋下蹲", "2. 控速屈髖下蹲", "2. Controlled Descent"),
      t("3. 底部稳住不圆腰", "3. 底部穩住不圓腰", "3. Solid Bottom"),
      t("4. 呼气蹬地站起", "4. 呼氣蹬地站起", "4. Exhale & Drive Up"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("rectus_femoris")], role: "drive", plain: t("大腿前侧（站起主力）", "大腿前側（站起主力）", "Front Thighs (Quads)"), anatomy: "Quadriceps femoris" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（蹬地夹臀发力）", "臀大肌（蹬地夾臀發力）", "Glutes (Hip Drive)"), anatomy: "Gluteus maximus" },
      { ids: lr("adductor_magnus"), role: "assist", plain: t("大腿内侧（协同蹬起）", "大腿內側（協同蹬起）", "Inner Thighs"), anatomy: "Adductor magnus" },
      { ids: [...lr("erector_spinae"), ...lr("transversus_abdominis")], role: "hold", plain: t("腰腹核心（撑直脊柱不弓背）", "腰腹核心（撐直脊柱不弓背）", "Core & Spine Brace"), anatomy: "Erector spinae / Transversus abdominis" },
    ],
    keywords: "深蹲 徒手 减脂 减肥 大腿 臀部 跑步 爬山 护膝 篮球 零基础 squat",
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
    id: "chin_up",
    name: t("反握引体向上", "反握引體向上", "Chin-Up"),
    venue: "both",
    equipment: "pullup_bar",
    level: t("单杠入门首选", "單槓入門首選", "Pull-Up Entry"),
    goals: ["pull", "grip"],
    defaultCamera: "hero45",
    prop: "pullup_bar",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("上肢提拉力量", "上肢提拉力量", "Pulling Strength"),
      t("强化抓握力", "強化抓握力", "Grip Strength"),
      t("二头与背阔双练", "二頭與背闊雙練", "Biceps & Lats"),
    ],
    sports: [t("攀岩", "攀岩", "Climbing"), t("体测", "體測", "Fitness Test"), t("羽毛球", "羽毛球", "Badminton")],
    rx: t("4–10次 × 3组 · 掌心朝向自己、与肩同宽", "4–10次 × 3組 · 掌心朝向自己、與肩同寬", "4–10 reps × 3 sets · Palms facing you"),
    regressionTip: t(
      "拉不上去怎么办？先练「直臂悬垂 20 秒练握力」，再踩凳子跳到顶点用 4 秒慢慢放下来！",
      "拉不上去怎麼辦？先練「直臂懸垂 20 秒練握力」，再踩凳子跳到頂點用 4 秒慢慢放下來！",
      "Can't pull up yet? Practice 20s dead hangs + 4-second slow eccentric negatives from a box."
    ),
    soreGood: t(
      "✅ 应该酸胀：大臂前侧（肱二头肌）、腋后上背（背阔肌）与前臂握力",
      "✅ 應該痠脹：大臂前側（肱二頭肌）、腋後上背（背闊肌）與前臂握力",
      "✅ Good feel: Biceps, lats under the armpits, and forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：耸肩脖子僵硬、肩膀前侧卡痛 → 点此看耸肩代偿错误",
      "❌ 不該痛：聳肩脖子僵硬、肩膀前側卡痛 → 點此看聳肩代償錯誤",
      "❌ Bad pain: Neck crunching or front-shoulder pinch → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：启动没先沉肩，全程耸肩缩脖子、拼命仰头伸下巴够杠",
      "常見錯誤：啟動沒先沉肩，全程聳肩縮脖子、拼命仰頭伸下巴夠槓",
      "Mistake: Shrugged shoulders & craning chin over the bar instead of pulling chest up"
    ),
    safetyTip: t(
      "启动口令：先「把肩膀往下沉远离耳朵」，再想象把两只手肘往身体两侧和裤兜方向拉！",
      "啟動口令：先「把肩膀往下沉遠離耳朵」，再想像把兩隻手肘往身體兩側和褲兜方向拉！",
      "Cue: Depress shoulders away from ears first, then drive elbows down toward your ribs."
    ),
    authorityRef: "NSCA / ExRx.net / Jeff Nippard Pull-Up Guide",
    breathPhases: [
      t("1. 悬垂沉肩吸气", "1. 懸垂沉肩吸氣", "1. Hang & Depress"),
      t("2. 呼气肘向下拉起", "2. 呼氣肘向下拉起", "2. Exhale & Pull Up"),
      t("3. 胸近杠顶峰停顿", "3. 胸近槓頂峰停頓", "3. Pause at Top"),
      t("4. 吸气控制慢放", "4. 吸氣控制慢放", "4. Controlled Lower"),
    ],
    muscles: [
      { ids: lr("latissimus_dorsi"), role: "drive", plain: t("上背大翅膀（背阔肌）", "上背大翅膀（背闊肌）", "Lats (Upper Back)"), anatomy: "Latissimus dorsi" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short"), ...lr("brachialis")], role: "drive", plain: t("大臂前侧（肱二头肌主力帮忙）", "大臂前側（肱二頭肌主力幫忙）", "Biceps & Brachialis"), anatomy: "Biceps brachii / Brachialis" },
      { ids: [...lr("teres_major"), ...lr("trapezius_lower"), ...lr("rhomboids")], role: "assist", plain: t("肩胛下沉稳定肌群", "肩胛下沉穩定肌群", "Lower Traps & Rhomboids"), anatomy: "Teres major / Trapezius lower" },
      { ids: [...lr("flexor_digitorum_profundus"), ...lr("brachioradialis")], role: "hold", plain: t("前臂强力抓握肌（握力核心）", "前臂強力抓握肌（握力核心）", "Forearm Grip Muscles"), anatomy: "Flexor digitorum profundus" },
    ],
    keywords: "单杠 反握 引体向上 提拉 握力 二头 手臂 背部 攀岩 体测 chinup",
    motion: {
      kind: "clip",
      clipName: "chin_up",
      mistakeOffsets: {
        shoulder_l: { elevation: 18 },
        shoulder_r: { elevation: 18 },
        neck_01: { flexion: -18 },
      },
      mistakeRiskJoints: ["shoulder_l", "shoulder_r"],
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
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("胸肌与推力基础", "胸肌與推力基礎", "Chest & Push Power"),
      t("全身核心稳定", "全身核心穩定", "Full-Body Core"),
      t("体测达标", "體測達標", "Fitness Test"),
    ],
    sports: [t("体测", "體測", "Fitness Test"), t("篮球对抗", "籃球對抗", "Basketball"), t("游泳", "游泳", "Swimming")],
    rx: t("8–12次 × 3组 · 起不来先做扶桌沿上斜或跪姿", "8–12次 × 3組 · 起不來先做扶桌沿上斜或跪姿", "8–12 reps × 3 sets · Incline/knee regression"),
    regressionTip: t(
      "做不标准千万别塌腰硬凑！双手扶在稳固餐桌或床沿做「上斜俯卧撑」，难度立刻减半且护肩。",
      "做不標準千萬別塌腰硬湊！雙手扶在穩固餐桌或床沿做「上斜伏地挺身」，難度立刻減半且護肩。",
      "Elevate hands on a sturdy table (incline push-up) to cut load in half while keeping a straight torso."
    ),
    soreGood: t(
      "✅ 应该酸胀：胸部（胸大肌）、大臂后侧（肱三头肌）与腹部收紧感",
      "✅ 應該痠脹：胸部（胸大肌）、大臂後側（肱三頭肌）與腹部收緊感",
      "✅ Good feel: Chest, back of arms (triceps), and braced abs."
    ),
    soreBad: t(
      "❌ 不该痛：肩膀前侧夹痛（手肘张成90°T字）或下腰酸（塌腰）→ 点此看错误",
      "❌ 不該痛：肩膀前側夾痛（手肘張成90°T字）或下腰痠（塌腰）→ 點此看錯誤",
      "❌ Bad pain: Front shoulder pinch (90° flared elbows) or sagging lower back → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：大臂向外张成 90° T 字（肩峰撞击风险）且腰部下塌 — 避开野路子错误教法！",
      "常見錯誤：大臂向外張成 90° T 字（肩峰撞擊風險）且腰部下塌",
      "Mistake: Elbows flared out 90° (shoulder impingement risk) with sagging lower back"
    ),
    safetyTip: t(
      "黄金护肩角：从头顶看，大臂与躯干呈约 45° 箭矢形（↑），不要张成 90° 十字（T），全程夹臀收腹不塌腰。",
      "黃金護肩角：從頭頂看，大臂與軀幹呈約 45° 箭矢形（↑），不要張成 90° 十字（T），全程夾臀收腹不塌腰。",
      "Keep elbows ~45° from your torso (arrow shape, not a T) and brace glutes & abs."
    ),
    authorityRef: "NSCA / Athlean-X (Jeff Cavaliere) / ExRx.net",
    breathPhases: [
      t("1. 撑直收腹吸气", "1. 撐直收腹吸氣", "1. Brace & Inhale"),
      t("2. 控速屈肘下放", "2. 控速屈肘下放", "2. Lower ~45° Elbows"),
      t("3. 胸近地稳住不停塌", "3. 胸近地穩住不停塌", "3. Solid Bottom"),
      t("4. 呼气发力推起", "4. 呼氣發力推起", "4. Exhale & Press Up"),
    ],
    muscles: [
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_clavicular")], role: "drive", plain: t("胸肌主体（推起主力）", "胸肌主體（推起主力）", "Chest (Pectoralis Major)"), anatomy: "Pectoralis major" },
      { ids: [...lr("triceps_lateral"), ...lr("triceps_long"), ...lr("triceps_medial")], role: "assist", plain: t("大臂后侧（伸直推起）", "大臂後側（伸直推起）", "Triceps"), anatomy: "Triceps brachii" },
      { ids: [...lr("deltoid_anterior"), ...lr("serratus_anterior")], role: "assist", plain: t("肩前侧与前锯肌", "肩前側與前鋸肌", "Front Delts & Serratus"), anatomy: "Deltoid anterior / Serratus anterior" },
      { ids: [...lr("rectus_abdominis"), ...lr("transversus_abdominis")], role: "hold", plain: t("腹部核心（防塌腰）", "腹部核心（防塌腰）", "Core Anti-Sag"), anatomy: "Rectus & Transversus abdominis" },
    ],
    keywords: "俯卧撑 徒手 胸肌 三头 推力 体测 零基础 居家 篮球 pushup",
    motion: {
      kind: "clip",
      clipName: "push_up",
      mistakeOffsets: {
        upper_arm_l: { abduction: 32 },
        upper_arm_r: { abduction: 32 },
        spine_02: { flexion: -14 },
        pelvis: { flexion: 16 },
      },
      mistakeRiskJoints: ["upper_arm_l", "spine_02"],
    },
  },
  {
    id: "jumping_jack",
    name: t("开合跳（热身燃脂）", "開合跳（熱身燃脂）", "Jumping Jack"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["fat_loss", "beginner"],
    defaultCamera: "front",
    prop: "none",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("全身减脂燃脂", "全身減脂燃脂", "Full-Body Fat Burn"),
      t("快速热身", "快速熱身", "Warm-Up"),
      t("提升心肺活力", "提升心肺活力", "Cardio Boost"),
    ],
    sports: [t("跑步热身", "跑步熱身", "Run Warm-Up"), t("居家有氧", "居家有氧", "Home Cardio")],
    rx: t("30–45秒 × 3组 · 前脚掌轻落地静音护膝", "30–45秒 × 3組 · 前腳掌輕落地靜音護膝", "30–45s × 3 sets · Soft forefoot landing"),
    regressionTip: t(
      "怕吵到楼下或体重偏大？直接做「无跳跃步进开合跳」：左右交替向旁迈一步同时举手，零冲击同样燃脂！",
      "怕吵到樓下或體重偏大？直接做「無跳躍步進開合跳」：左右交替向旁邁一步同時舉手，零衝擊同樣燃脂！",
      "Need quiet / low-impact? Step side-to-side instead of jumping while raising arms."
    ),
    soreGood: t(
      "✅ 应该感受：全身微微发热出汗、小腿弹性发力、肩膀轻快活动开",
      "✅ 應該感受：全身微微發熱出汗、小腿彈性發力、肩膀輕快活動開",
      "✅ Good feel: Elevated heart rate, springy calves, warm shoulders."
    ),
    soreBad: t(
      "❌ 不该痛：膝盖内扣震痛、脚跟重砸地板震头 → 点此看错误姿势",
      "❌ 不該痛：膝蓋內扣震痛、腳跟重砸地板震頭 → 點此看錯誤姿勢",
      "❌ Bad pain: Knee jolt from inward collapse or heavy heel pounding → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：落地时膝盖向内夹紧、肩膀耸起僵硬",
      "常見錯誤：落地時膝蓋向內夾緊、肩膀聳起僵硬",
      "Mistake: Knees collapsing inward on landing with shrugged tight shoulders"
    ),
    safetyTip: t(
      "口令：落地像猫一样轻，膝盖保持微弯缓冲且对准脚尖，切忌直腿硬砸地板。",
      "口令：落地像貓一樣輕，膝蓋保持微彎緩衝且對準腳尖，切忌直腿硬砸地板。",
      "Cue: Land softly on the balls of your feet with knees slightly bent and aligned with toes."
    ),
    authorityRef: "ACSM Warm-Up & Cardio Guidelines",
    breathPhases: [
      t("1. 站直轻吸气", "1. 站直輕吸氣", "1. Tall Start"),
      t("2. 轻跳分腿举臂", "2. 輕跳分腿舉臂", "2. Jump & Reach"),
      t("3. 落地膝微屈缓冲", "3. 落地膝微屈緩衝", "3. Soft Absorb"),
      t("4. 轻快并脚还原", "4. 輕快並腳還原", "4. Crisp Return"),
    ],
    muscles: [
      { ids: [...lr("gastrocnemius_medial"), ...lr("gastrocnemius_lateral"), ...lr("soleus")], role: "drive", plain: t("小腿弹性肌群（轻跳缓冲）", "小腿彈性肌群（輕跳緩衝）", "Calves (Elastic Spring)"), anatomy: "Gastrocnemius / Soleus" },
      { ids: [...lr("deltoid_lateral"), ...lr("deltoid_anterior")], role: "assist", plain: t("肩膀举臂肌群", "肩膀舉臂肌群", "Shoulders (Deltoids)"), anatomy: "Deltoid" },
      { ids: lr("gluteus_medius"), role: "assist", plain: t("臀外侧（开腿稳膝）", "臀外側（開腿穩膝）", "Outer Glutes"), anatomy: "Gluteus medius" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("腹部核心轻收稳定", "腹部核心輕收穩定", "Core Stability"), anatomy: "Transversus abdominis" },
    ],
    keywords: "开合跳 徒手 减脂 燃脂 减肥 热身 有氧 心肺 零基础 居家 jumping jack",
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
  {
    id: "crunch",
    name: t("卷腹（护颈腹肌入门）", "捲腹（護頸腹肌入門）", "Crunch"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["beginner", "fat_loss"],
    defaultCamera: "side",
    prop: "none",
    forceDir: [0, 0.7, 0.7],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("找准腹肌发力感", "找準腹肌發力感", "Ab Activation"),
      t("替代伤腰仰卧起坐", "替代傷腰仰臥起坐", "Spine-Safe Alternative"),
    ],
    sports: [t("体测核心", "體測核心", "Core Test"), t("居家入门", "居家入門", "Home Core")],
    rx: t("12–15次 × 3组 · 下背始终贴地，只需卷起肩胛骨", "12–15次 × 3組 · 下背始終貼地，只需捲起肩胛骨", "12–15 reps × 3 sets · Keep lower back planted"),
    regressionTip: t(
      "双手轻放在大腿前侧，呼气时顺着大腿向上摸到膝盖边缘即可，完全不费脖子！",
      "雙手輕放在大腿前側，呼氣時順著大腿向上摸到膝蓋邊緣即可，完全不費脖子！",
      "Slide hands gently up your thighs toward your knees so you never pull on your neck."
    ),
    soreGood: t(
      "✅ 应该酸胀：上腹部（胸口下方到肚脐之间像手风琴一样折叠收紧）",
      "✅ 應該痠脹：上腹部（胸口下方到肚臍之間像手風琴一樣折疊收緊）",
      "✅ Good feel: Upper abs contracting tightly like folding an accordion."
    ),
    soreBad: t(
      "❌ 不该痛：脖子后侧酸痛（双手抱头硬拽脖子）→ 点此看拉颈错误",
      "❌ 不該痛：脖子後側痠痛（雙手抱頭硬拽脖子）→ 點此看拉頸錯誤",
      "❌ Bad pain: Neck strain from yanking your head forward → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：低头把下巴死压胸口、双手硬拽脖子借力（最常见伤颈坑！）",
      "常見錯誤：低頭把下巴死壓胸口、雙手硬拽脖子借力",
      "Mistake: Jamming chin into chest and yanking neck forward"
    ),
    safetyTip: t(
      "防拉脖子铁律：下巴与胸口始终留一个拳头距离，眼睛看斜上方天花板，靠呼气把肋骨向骨盆方向卷！",
      "防拉脖子鐵律：下巴與胸口始終留一個拳頭距離，眼睛看斜上方天花板，靠呼氣把肋骨向骨盆方向捲！",
      "Keep a fist's space between chin and chest; look diagonally upward and curl ribs toward pelvis."
    ),
    authorityRef: "NSCA / Dr. Stuart McGill Core Safety Principles",
    breathPhases: [
      t("1. 仰卧贴腰吸气", "1. 仰臥貼腰吸氣", "1. Back Flat, Inhale"),
      t("2. 呼气卷起肩胛骨", "2. 呼氣捲起肩胛骨", "2. Exhale & Curl Up"),
      t("3. 顶峰挤紧上腹 1s", "3. 頂峰擠緊上腹 1s", "3. Squeeze Abs 1s"),
      t("4. 吸气缓落不砸头", "4. 吸氣緩落不砸頭", "4. Slow Lower"),
    ],
    muscles: [
      { ids: lr("rectus_abdominis"), role: "drive", plain: t("上腹马甲线（腹直肌）", "上腹馬甲線（腹直肌）", "Abs (Rectus Abdominis)"), anatomy: "Rectus abdominis" },
      { ids: lr("external_oblique"), role: "assist", plain: t("侧腹协同卷曲", "側腹協同捲曲", "Side Abs (Obliques)"), anatomy: "External oblique" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("深层腹横肌贴稳下背", "深層腹橫肌貼穩下背", "Deep Core Brace"), anatomy: "Transversus abdominis" },
    ],
    keywords: "卷腹 徒手 腹肌 减脂 核心 零基础 不伤脖子 仰卧起坐 crunch",
    motion: {
      kind: "clip",
      clipName: "crunch",
      mistakeOffsets: {
        neck_01: { flexion: 20 },
        neck_02: { flexion: 18 },
        head: { flexion: 18 },
      },
      mistakeRiskJoints: ["neck_01"],
    },
  },

  // === 2. 上游高质量姿态插值（臀桥 / 靠墙静蹲） ===
  {
    id: "glute_bridge",
    name: t("臀桥（久坐护腰神动作）", "臀橋（久坐護腰神動作）", "Glute Bridge"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["posture", "beginner"],
    defaultCamera: "side",
    prop: "none",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("唤醒沉睡臀肌", "喚醒沉睡臀肌", "Glute Activation"),
      t("缓解久坐腰酸", "緩解久坐腰痠", "Lower-Back Relief"),
      t("骨盆稳定", "骨盆穩定", "Pelvic Stability"),
    ],
    sports: [t("久坐上班族", "久坐上班族", "Desk Workers"), t("跑步提速", "跑步提速", "Running")],
    rx: t("12–15次 × 3组 · 顶峰夹紧屁股停顿 2 秒", "12–15次 × 3組 · 頂峰夾緊屁股停頓 2 秒", "12–15 reps × 3 sets · Squeeze glutes 2s at top"),
    regressionTip: t(
      "脚后跟往屁股方向稍挪近一掌宽，发力时脚跟蹬地，能立刻减少大腿后侧抽筋、把发力集中在屁股！",
      "腳後跟往屁股方向稍挪近一掌寬，發力時腳跟蹬地，能立刻減少大腿後側抽筋、把發力集中在屁股！",
      "Drive through your heels with shins nearly vertical at the top to maximize glute feel."
    ),
    soreGood: t(
      "✅ 应该酸胀：屁股后侧（臀大肌）紧绷发酸、大腿后侧轻度参与",
      "✅ 應該痠脹：屁股後側（臀大肌）緊繃發痠、大腿後側輕度參與",
      "✅ Good feel: Strong squeeze in glutes with mild hamstring engagement."
    ),
    soreBad: t(
      "❌ 不该痛：下腰顶得酸痛（过度挺腰拱肚子）→ 点此看顶腰错误",
      "❌ 不該痛：下腰頂得痠痛（過度挺腰拱肚子）→ 點此看頂腰錯誤",
      "❌ Bad pain: Lower back pinching from hyperextending → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：屁股顶得过高导致肋骨外翻、下腰过度反弓受压",
      "常見錯誤：屁股頂得過高導致肋骨外翻、下腰過度反弓受壓",
      "Mistake: Over-arching the lower back & flaring ribs instead of squeezing glutes"
    ),
    safetyTip: t(
      "口令：顶到「膝盖—骨盆—肩膀」成一条斜直线就停住，别拼命往天上顶腰！",
      "口令：頂到「膝蓋—骨盆—肩膀」成一條斜直線就停住，別拼命往天上頂腰！",
      "Cue: Stop once knees, hips, and shoulders form a straight diagonal line — no lumbar arch."
    ),
    authorityRef: "Squat University / Bret Contreras Glute Lab / ACSM",
    breathPhases: [
      t("1. 屈膝躺平吸气", "1. 屈膝躺平吸氣", "1. Supine Inhale"),
      t("2. 呼气脚跟蹬地抬臀", "2. 呼氣腳跟蹬地抬臀", "2. Exhale & Lift Hips"),
      t("3. 顶峰夹臀停 2 秒", "3. 頂峰夾臀停 2 秒", "3. Squeeze Glutes 2s"),
      t("4. 吸气逐节落回", "4. 吸氣逐節落回", "4. Slow Return"),
    ],
    muscles: [
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（核心夹臀顶起）", "臀大肌（核心夾臀頂起）", "Glutes (Main Driver)"), anatomy: "Gluteus maximus" },
      { ids: [...lr("biceps_femoris_long"), ...lr("semitendinosus")], role: "assist", plain: t("大腿后侧（协同伸髋）", "大腿後側（協同伸髖）", "Hamstrings"), anatomy: "Biceps femoris / Semitendinosus" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("深层核心（防顶腰）", "深層核心（防頂腰）", "Deep Core Anti-Arch"), anatomy: "Transversus abdominis" },
    ],
    keywords: "臀桥 徒手 护腰 久坐 臀部 翘臀 体态 零基础 办公 跑步 glute bridge",
    motion: {
      kind: "pose_lerp",
      startPose: "supine_rest",
      peakPose: "glute_bridge",
      durationSec: 4.2,
      mistakeOffsets: {
        spine_01: { flexion: -12 },
        spine_02: { flexion: -12 },
      },
      mistakeRiskJoints: ["spine_02"],
    },
  },
  {
    id: "wall_sit",
    name: t("靠墙静蹲（护膝腿力）", "靠牆靜蹲（護膝腿力）", "Wall Sit"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["posture", "beginner", "fat_loss"],
    defaultCamera: "side",
    prop: "none",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["thigh_l", "thigh_r"],
    effects: [
      t("护膝大腿耐力", "護膝大腿耐力", "Knee-Safe Quad Endurance"),
      t("零冲击燃脂", "零衝擊燃脂", "Zero-Impact Burn"),
    ],
    sports: [t("跑步护膝", "跑步護膝", "Runner Knee Care"), t("爬山徒步", "爬山徒步", "Hiking"), t("滑雪", "滑雪", "Skiing")],
    rx: t("保持 30–45秒 × 3组 · 无痛优先，可先浅蹲", "保持 30–45秒 × 3組 · 無痛優先，可先淺蹲", "Hold 30–45s × 3 sets · Pain-free depth"),
    regressionTip: t(
      "如果膝盖前方不舒服，顺着墙往上滑一点（把 90° 改成 115° 浅蹲），同样高效练股四头肌！",
      "如果膝蓋前方不舒服，順著牆往上滑一點（把 90° 改成 115° 淺蹲），同樣高效練股四頭肌！",
      "Slide slightly higher up the wall (115° knee angle) if you feel any kneecap pressure."
    ),
    soreGood: t(
      "✅ 应该酸胀：大腿前侧发酸发热（股四头肌等长耐力）",
      "✅ 應該痠脹：大腿前側發痠發熱（股四頭肌等長耐力）",
      "✅ Good feel: Deep muscular burn in the front of your thighs."
    ),
    soreBad: t(
      "❌ 不该痛：膝盖正前方髌骨刺痛或双膝往里夹 → 点此看错误姿势",
      "❌ 不該痛：膝蓋正前方髕骨刺痛或雙膝往裡夾 → 點此看錯誤姿勢",
      "❌ Bad pain: Sharp front-kneecap pain or inward knee collapse → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：双膝向内夹紧、膝盖过度前冲压迫髌骨",
      "常見錯誤：雙膝向內夾緊、膝蓋過度前衝壓迫髕骨",
      "Mistake: Knees collapsing inward with excessive forward shear"
    ),
    safetyTip: t(
      "口令：后脑勺与后背平贴墙面，小腿尽量垂直地面，双膝稳稳对准脚尖，全程保持均匀呼吸别憋气。",
      "口令：後腦勺與後背平貼牆面，小腿盡量垂直地面，雙膝穩穩對準腳尖，全程保持均勻呼吸別憋氣。",
      "Cue: Back flat against the wall, shins vertical, knees tracking toes, breathe smoothly."
    ),
    authorityRef: "ACSM / Squat University Knee Isometric Rehab",
    breathPhases: [
      t("1. 背贴墙缓缓下蹲", "1. 背貼牆緩緩下蹲", "1. Slide Down Wall"),
      t("2. 稳住 90° 均匀呼吸", "2. 穩住 90° 均勻呼吸", "2. Hold Steady"),
      t("3. 膝对齐脚尖持续发力", "3. 膝對齊腳尖持續發力", "3. Keep Quads Engaged"),
      t("4. 控速起身抖腿放松", "4. 控速起身抖腿放鬆", "4. Controlled Stand"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("rectus_femoris")], role: "drive", plain: t("大腿前侧耐力肌（股四头肌）", "大腿前側耐力肌（股四頭肌）", "Quads (Isometric Hold)"), anatomy: "Quadriceps femoris" },
      { ids: lr("gluteus_maximus"), role: "assist", plain: t("臀大肌协同支撑", "臀大肌協同支撐", "Glutes"), anatomy: "Gluteus maximus" },
      { ids: lr("transversus_abdominis"), role: "hold", plain: t("核心收紧贴稳墙面", "核心收緊貼穩牆面", "Core Wall Brace"), anatomy: "Transversus abdominis" },
    ],
    keywords: "靠墙静蹲 静蹲 徒手 护膝 跑步 爬山 大腿 零基础 滑雪 wall sit",
    motion: {
      kind: "pose_lerp",
      startPose: "squat_stand",
      peakPose: "wall_sit",
      durationSec: 5.0,
      mistakeOffsets: {
        thigh_l: { abduction: -12, rotation: -16 },
        thigh_r: { abduction: -12, rotation: -16 },
      },
      mistakeRiskJoints: ["shin_l", "shin_r"],
    },
  },

  // === 3. 居家特色：臂力棒 3 个动作（真实 3D 骨架 + 实时弯曲弹簧！） ===
  {
    id: "power_twister_chest_press",
    name: t("胸前正握下压弯折", "胸前正握下壓彎折", "Chest Press Power Twister"),
    venue: "home",
    equipment: "power_twister",
    level: t("中级（慎选轻磅）", "中級（慎選輕磅）", "Intermediate (Start Light)"),
    goals: ["grip", "posture"],
    defaultCamera: "hero45",
    prop: "power_twister",
    twisterBendDir: "up",
    forceDir: [0, -1, 0],
    forceAnchorJoints: ["hand_l", "hand_r"],
    effects: [
      t("胸肌挤压塑形", "胸肌擠壓塑形", "Chest Squeeze"),
      t("前臂与握力对抗", "前臂與握力對抗", "Forearm & Grip Tension"),
      t("上肢推力控制", "上肢推力控制", "Upper-Body Control"),
    ],
    sports: [t("羽毛球杀球", "羽毛球殺球", "Badminton"), t("拳击发力", "拳擊發力", "Boxing"), t("推搬重物", "推搬重物", "Daily Pushing")],
    rx: t("8–12次 × 3组 · 节拍 2-1-4（必套安全绳！）", "8–12次 × 3組 · 節拍 2-1-4（必套安全繩！）", "8–12 reps × 3 sets · 2-1-4 tempo (Wear straps!)"),
    regressionTip: t(
      "新手务必从 20–30kg 轻磅开始！若弯折时手腕发抖变形，立刻减磅，宁可少弯一点也绝不折腕。",
      "新手務必從 20–30kg 輕磅開始！若彎折時手腕發抖變形，立刻減磅，寧可少彎一點也絕不折腕。",
      "Start with a 20–30kg bar. Reduce resistance immediately if wrists bend backward."
    ),
    soreGood: t(
      "✅ 应该酸胀：胸口中间与外侧（胸大肌）、前臂抓握肌群",
      "✅ 應該痠脹：胸口中間與外側（胸大肌）、前臂抓握肌群",
      "✅ Good feel: Chest squeezing inward and steady forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：脖子两侧发紧（耸肩）或手腕向后折痛 → 点此看错误姿势",
      "❌ 不該痛：脖子兩側發緊（聳肩）或手腕向後折痛 → 點此看錯誤姿勢",
      "❌ Bad pain: Tight neck (shrugging) or wrist bending backward → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：耸肩压棒 + 手腕撑不住向后塌陷（高风险伤腕、易泄力弹回！）",
      "常見錯誤：聳肩壓棒 + 手腕撐不住向後塌陷（高風險傷腕、易洩力彈回！）",
      "Mistake: Shrugged shoulders + wrists collapsing backward (wrist strain & rebound hazard!)"
    ),
    safetyTip: t(
      "🛡️ 安全红线：开练前必须把两端防脱绳分别套在手腕上；保持器械在胸前远离面部；回程用 4 秒缓慢打开，严禁突然松手弹回！",
      "🛡️ 安全紅線：開練前必須把兩端防脫繩分別套在手腕上；保持器械在胸前遠離面部；回程用 4 秒緩慢打開，嚴禁突然鬆手彈回！",
      "🛡️ Safety: Always loop both wrist straps securely, keep bar away from face, and return slowly over 4 seconds."
    ),
    authorityRef: "Biomechanics Spring Torque / NSCA Wrist Neutrality",
    breathPhases: [
      t("1. 胸前横握沉肩吸气", "1. 胸前橫握沉肩吸氣", "1. Chest Grip & Inhale"),
      t("2. 呼气双手匀速下压弯折", "2. 呼氣雙手勻速下壓彎折", "2. Exhale & Bend Down"),
      t("3. 顶峰可控停顿 1s", "3. 頂峰可控停頓 1s", "3. Controlled Hold 1s"),
      t("4. 吸气 4s 慢放防弹回", "4. 吸氣 4s 慢放防彈回", "4. 4s Anti-Rebound Return"),
    ],
    muscles: [
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_clavicular")], role: "drive", plain: t("胸大肌主体（向中线挤压）", "胸大肌主體（向中線擠壓）", "Chest (Pectoralis Major)"), anatomy: "Pectoralis major" },
      { ids: lr("deltoid_anterior"), role: "drive", plain: t("肩膀前侧", "肩膀前側", "Front Delts"), anatomy: "Deltoid, anterior" },
      { ids: [...lr("triceps_lateral"), ...lr("serratus_anterior")], role: "assist", plain: t("大臂后侧与前锯肌", "大臂後側與前鋸肌", "Triceps & Serratus"), anatomy: "Triceps lateral / Serratus anterior" },
      { ids: [...lr("flexor_digitorum_profundus"), ...lr("extensor_carpi_radialis_longus"), ...lr("flexor_carpi_radialis")], role: "hold", plain: t("前臂与手腕抓握稳定肌（核心握力）", "前臂與手腕抓握穩定肌（核心握力）", "Forearm & Wrist Stabilizers"), anatomy: "Flexor digitorum / ECRL / FCR" },
    ],
    keywords: "臂力棒 胸肌 握力 前臂 推力 居家 正握 下压 弯折 羽毛球 拳击 power twister",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.5,
      startAngles: {
        upper_arm_l: { horizontal: 8, flexion: 42, abduction: 30 },
        upper_arm_r: { horizontal: 8, flexion: 42, abduction: 30 },
        forearm_l: { flexion: 78 },
        forearm_r: { flexion: 78 },
        radius_l: { supination: -140 },
        radius_r: { supination: -140 },
      },
      peakAngles: {
        upper_arm_l: { horizontal: 35, flexion: 27, abduction: 18 },
        upper_arm_r: { horizontal: 35, flexion: 27, abduction: 18 },
        forearm_l: { flexion: 58 },
        forearm_r: { flexion: 58 },
        radius_l: { supination: -140 },
        radius_r: { supination: -140 },
      },
      mistakeOffsets: {
        shoulder_l: { elevation: 18 },
        shoulder_r: { elevation: 18 },
        hand_l: { flexion: -38 },
        hand_r: { flexion: -38 },
      },
      mistakeRiskJoints: ["hand_l", "shoulder_r"],
    },
  },
  {
    id: "power_twister_reverse",
    name: t("胸前反握内收弯折", "胸前反握內收彎折", "Reverse-Grip Chest Squeeze"),
    venue: "home",
    equipment: "power_twister",
    level: t("中级", "中級", "Intermediate"),
    goals: ["grip"],
    defaultCamera: "front",
    prop: "power_twister",
    twisterBendDir: "down",
    forceDir: [0, 0.5, 0.85],
    forceAnchorJoints: ["hand_l", "hand_r"],
    effects: [
      t("胸肌内侧发力感", "胸肌內側發力感", "Inner Chest Squeeze"),
      t("二头与握力协同", "二頭與握力協同", "Biceps & Grip"),
    ],
    sports: [t("对抗抱摔", "對抗抱摔", "Grappling"), t("日常搬抱重物", "日常搬抱重物", "Carrying")],
    rx: t("8–12次 × 3组 · 掌心朝上、慢放 4 秒", "8–12次 × 3組 · 掌心朝上、慢放 4 秒", "8–12 reps × 3 sets · Palms up, 4s return"),
    regressionTip: t(
      "反握时上臂自然外旋，比正握更不易挤压肩峰；若肩前侧不适就缩小弯折幅度。",
      "反握時上臂自然外旋，比正握更不易擠壓肩峰；若肩前側不適就縮小彎折幅度。",
      "Palms-up grip externally rotates the shoulder for extra comfort; shorten range if needed."
    ),
    soreGood: t(
      "✅ 应该酸胀：胸肌中缝附近、大臂前侧（肱二头肌）与前臂",
      "✅ 應該痠脹：胸肌中縫附近、大臂前側（肱二頭肌）與前臂",
      "✅ Good feel: Chest squeeze, biceps assist, and steady forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：手腕向掌侧过度弯折发酸 → 点此看折腕错误",
      "❌ 不該痛：手腕向掌側過度彎折發痠 → 點此看折腕錯誤",
      "❌ Bad pain: Wrist flexing/collapsing inward → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：手腕弯折借力、双侧不同步（容易导致握柄斜向弹甩！）",
      "常見錯誤：手腕彎折借力、雙側不同步",
      "Mistake: Collapsed wrists & uneven control (rebound hazard)"
    ),
    safetyTip: t(
      "🛡️ 必套双腕防脱绳！臂力棒保持在胸前，双侧等速缓慢打开，切勿一侧先松手。",
      "🛡️ 必套雙腕防脫繩！臂力棒保持在胸前，雙側等速緩慢打開，切勿一側先鬆手。",
      "🛡️ Wear wrist straps, keep bar in front of torso, and open both arms evenly."
    ),
    authorityRef: "NSCA Shoulder External Rotation & Neutral Wrist",
    breathPhases: [
      t("1. 反握掌心朝上吸气", "1. 反握掌心朝上吸氣", "1. Palms Up, Inhale"),
      t("2. 呼气双肘内收合拢", "2. 呼氣雙肘內收合攏", "2. Exhale & Squeeze In"),
      t("3. 胸前顶峰停顿 1s", "3. 胸前頂峰停頓 1s", "3. Hold Squeeze 1s"),
      t("4. 吸气 4s 等速打开", "4. 吸氣 4s 等速打開", "4. 4s Even Return"),
    ],
    muscles: [
      { ids: [...lr("pectoralis_major_sternocostal"), ...lr("pectoralis_major_clavicular")], role: "drive", plain: t("胸大肌（掌心朝上更易找夹胸感）", "胸大肌（掌心朝上更易找夾胸感）", "Chest (Pectoralis Major)"), anatomy: "Pectoralis major" },
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short")], role: "assist", plain: t("大臂前侧（肱二头肌协同）", "大臂前側（肱二頭肌協同）", "Biceps"), anatomy: "Biceps brachii" },
      { ids: [...lr("flexor_digitorum_profundus"), ...lr("supinator")], role: "hold", plain: t("前臂旋后与握力肌", "前臂旋後與握力肌", "Forearm Grip & Supinator"), anatomy: "Flexor digitorum / Supinator" },
    ],
    keywords: "臂力棒 反握 胸肌 握力 二头 居家 手臂 power twister",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.5,
      startAngles: {
        upper_arm_l: { horizontal: 0, flexion: 30, abduction: 23, rotation: 18 },
        upper_arm_r: { horizontal: 0, flexion: 30, abduction: 23, rotation: 18 },
        forearm_l: { flexion: 72 },
        forearm_r: { flexion: 72 },
        radius_l: { supination: -12 },
        radius_r: { supination: -12 },
      },
      peakAngles: {
        upper_arm_l: { horizontal: 38, flexion: 38, abduction: 17, rotation: 18 },
        upper_arm_r: { horizontal: 38, flexion: 38, abduction: 17, rotation: 18 },
        forearm_l: { flexion: 94 },
        forearm_r: { flexion: 94 },
        radius_l: { supination: -5 },
        radius_r: { supination: -5 },
      },
      mistakeOffsets: {
        hand_l: { flexion: 35 },
        hand_r: { flexion: 35 },
        shoulder_l: { elevation: 14 },
        shoulder_r: { elevation: 14 },
      },
      mistakeRiskJoints: ["hand_l", "hand_r"],
    },
  },
  {
    id: "power_twister_overhead",
    name: t("头顶/颈后下拉弯折", "頭頂/頸後下拉彎折", "Overhead Power Twister"),
    venue: "home",
    equipment: "power_twister",
    level: t("进阶（肩紧慎做）", "進階（肩緊慎做）", "Advanced"),
    goals: ["pull", "grip"],
    defaultCamera: "back",
    prop: "power_twister",
    twisterBendDir: "overhead",
    forceDir: [0, -1, 0],
    forceAnchorJoints: ["hand_l", "hand_r"],
    effects: [
      t("背阔与三头对抗", "背闊與三頭對抗", "Lats & Triceps"),
      t("上肢过顶稳定", "上肢過頂穩定", "Overhead Control"),
    ],
    sports: [t("过顶扣杀", "過頂扣殺", "Overhead Smash"), t("游泳", "游泳", "Swimming")],
    rx: t("6–10次 × 3组 · 优先放头顶偏前，肩紧别硬压脑后", "6–10次 × 3組 · 優先放頭頂偏前，肩緊別硬壓腦後", "6–10 reps × 3 sets · Keep slightly in front of head"),
    regressionTip: t(
      "肩柔韧度不够的新手请优先放在头顶略偏前方小幅弯折，不要硬往脑后压，或先用哑铃划船替代！",
      "肩柔韌度不夠的新手請優先放在頭頂略偏前方小幅彎折，不要硬往腦後壓，或先用啞鈴划船替代！",
      "Keep the bar slightly in front of your forehead rather than behind the neck if shoulders feel tight."
    ),
    soreGood: t(
      "✅ 应该酸胀：大臂后侧（肱三头肌）、腋后背阔肌与肩后束",
      "✅ 應該痠脹：大臂後側（肱三頭肌）、腋後背闊肌與肩後束",
      "✅ Good feel: Triceps, lats, and rear delts."
    ),
    soreBad: t(
      "❌ 不该痛：低头探颈发酸、肩膀前侧拉扯痛或下腰反弓 → 点此看错误",
      "❌ 不該痛：低頭探頸發痠、肩膀前側拉扯痛或下腰反弓 → 點此看錯誤",
      "❌ Bad pain: Head jutting forward, front-shoulder strain, or arched lower back → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：低头缩脖避让臂力棒 + 下腰过度反弓代偿",
      "常見錯誤：低頭縮脖避讓臂力棒 + 下腰過度反弓代償",
      "Mistake: Forward head jut + hyperextended lower back"
    ),
    safetyTip: t(
      "⚠️ 高风险肩关节提示：必套安全绳、收紧腹部防挺腰，任何肩峰刺痛请立刻停止！",
      "⚠️ 高風險肩關節提示：必套安全繩、收緊腹部防挺腰，任何肩峰刺痛請立刻停止！",
      "⚠️ High-shoulder-mobility move: wear wrist straps, brace abs, and stop if any shoulder pinch occurs."
    ),
    authorityRef: "NSCA Behind-the-Neck Mobility & Safety Guidance",
    breathPhases: [
      t("1. 过顶微屈肘吸气", "1. 過頂微屈肘吸氣", "1. Overhead Inhale"),
      t("2. 呼气小幅向下弯折", "2. 呼氣小幅向下彎折", "2. Exhale & Pull Down"),
      t("3. 顶峰稳住 1s 不低头", "3. 頂峰穩住 1s 不低頭", "3. Hold 1s Neutral Neck"),
      t("4. 吸气 4s 慢放还原", "4. 吸氣 4s 慢放還原", "4. 4s Controlled Return"),
    ],
    muscles: [
      { ids: [...lr("triceps_long"), ...lr("triceps_lateral")], role: "drive", plain: t("大臂后侧（肱三头肌）", "大臂後側（肱三頭肌）", "Triceps"), anatomy: "Triceps brachii" },
      { ids: [...lr("latissimus_dorsi"), ...lr("deltoid_posterior")], role: "assist", plain: t("背阔肌与肩后束", "背闊肌與肩後束", "Lats & Rear Delts"), anatomy: "Latissimus dorsi / Deltoid posterior" },
      { ids: [...lr("transversus_abdominis"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("核心抗反弓与前臂握力", "核心抗反弓與前臂握力", "Core & Grip"), anatomy: "Transversus abdominis / Flexor digitorum" },
    ],
    keywords: "臂力棒 颈后 头顶 背部 三头 握力 提拉 游泳 power twister",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.5,
      startAngles: {
        upper_arm_l: { flexion: 125, abduction: 35, rotation: 25 },
        upper_arm_r: { flexion: 125, abduction: 35, rotation: 25 },
        forearm_l: { flexion: 68 },
        forearm_r: { flexion: 68 },
        radius_l: { supination: -120 },
        radius_r: { supination: -120 },
      },
      peakAngles: {
        upper_arm_l: { flexion: 105, abduction: 52, rotation: 30 },
        upper_arm_r: { flexion: 105, abduction: 52, rotation: 30 },
        forearm_l: { flexion: 95 },
        forearm_r: { flexion: 95 },
        radius_l: { supination: -120 },
        radius_r: { supination: -120 },
      },
      mistakeOffsets: {
        neck_01: { flexion: 18 },
        spine_02: { flexion: -10 },
      },
      mistakeRiskJoints: ["neck_01", "upper_arm_r"],
    },
  },

  // === 4. 居家哑铃 4 个核心动作（真实 3D 骨架 + 实时刚体双哑铃！） ===
  {
    id: "dumbbell_bicep_curl",
    name: t("哑铃二头弯举", "啞鈴二頭彎舉", "Dumbbell Bicep Curl"),
    venue: "both",
    equipment: "dumbbell",
    level: t("零基础友好", "零基礎友好", "Beginner"),
    goals: ["grip", "beginner"],
    defaultCamera: "hero45",
    prop: "dumbbell",
    forceDir: [0, 0.85, 0.5],
    forceAnchorJoints: ["hand_l", "hand_r"],
    effects: [
      t("手臂前侧增力塑形", "手臂前側增力塑形", "Bicep Strength & Shape"),
      t("提升握力与提物", "提升握力與提物", "Grip & Carry"),
    ],
    sports: [t("日常提重物", "日常提重物", "Daily Carrying"), t("攀岩", "攀岩", "Climbing"), t("网球", "網球", "Tennis")],
    rx: t("10–15次 × 3组 · 节拍 2-1-3，手肘固定在肋旁", "10–15次 × 3組 · 節拍 2-1-3，手肘固定在肋旁", "10–15 reps × 3 sets · 2-1-3 tempo, elbows pinned"),
    regressionTip: t(
      "如果发现自己忍不住借力晃腰，靠墙站着做（后脑勺、后背、屁股贴墙），立刻根治借力！",
      "如果發現自己忍不住借力晃腰，靠牆站著做（後腦勺、後背、屁股貼牆），立刻根治借力！",
      "Stand with your back against a wall to eliminate body-swing cheating instantly."
    ),
    soreGood: t(
      "✅ 应该酸胀：大臂前侧鼓起处（肱二头肌）与前臂抓握肌",
      "✅ 應該痠脹：大臂前側鼓起處（肱二頭肌）與前臂抓握肌",
      "✅ Good feel: Front upper arms (biceps) and steady forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：下腰酸（后仰甩腰）或肩膀前侧酸（抬肘借力）→ 点此看错误",
      "❌ 不該痛：下腰痠（後仰甩腰）或肩膀前側痠（抬肘借力）→ 點此看錯誤",
      "❌ Bad pain: Lower back ache (swinging) or front shoulder strain → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：哑铃太重导致后仰甩腰、胳膊肘往前乱抬借力",
      "常見錯誤：啞鈴太重導致後仰甩腰、胳膊肘往前亂抬借力",
      "Mistake: Leaning back and swinging elbows forward with excessive weight"
    ),
    safetyTip: t(
      "口令：大臂像胶水一样贴住肋骨两侧不动，只靠手肘弯曲把哑铃画弧线举起，下放用 3 秒稳住。",
      "口令：大臂像膠水一樣貼住肋骨兩側不動，只靠手肘彎曲把啞鈴畫弧線舉起，下放用 3 秒穩住。",
      "Cue: Glue elbows to your sides, curl smoothly without swinging, and lower for 3 full seconds."
    ),
    authorityRef: "NSCA / ExRx.net / Jeff Nippard Biceps Biomechanics",
    breathPhases: [
      t("1. 垂臂掌心向前吸气", "1. 垂臂掌心向前吸氣", "1. Arms Down, Inhale"),
      t("2. 呼气固定肘屈臂上举", "2. 呼氣固定肘屈臂上舉", "2. Exhale & Curl Up"),
      t("3. 顶峰夹紧二头 1s", "3. 頂峰夾緊二頭 1s", "3. Squeeze Top 1s"),
      t("4. 吸气 3s 慢放回位", "4. 吸氣 3s 慢放回位", "4. 3s Slow Lower"),
    ],
    muscles: [
      { ids: [...lr("biceps_brachii_long"), ...lr("biceps_brachii_short")], role: "drive", plain: t("大臂前侧“小老鼠”（肱二头肌）", "大臂前側「小老鼠」（肱二頭肌）", "Biceps"), anatomy: "Biceps brachii (long & short)" },
      { ids: lr("brachialis"), role: "drive", plain: t("大臂深层（肱肌）", "大臂深層（肱肌）", "Deep Elbow Flexor (Brachialis)"), anatomy: "Brachialis" },
      { ids: [...lr("brachioradialis"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("前臂握力稳定肌", "前臂握力穩定肌", "Forearm Grip Muscles"), anatomy: "Brachioradialis / Flexor digitorum" },
    ],
    keywords: "哑铃 二头 弯举 手臂 握力 提物 居家 零基础 攀岩 网球 bicep curl",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.0,
      startAngles: {
        upper_arm_l: { flexion: 0, abduction: 4 },
        upper_arm_r: { flexion: 0, abduction: 4 },
        forearm_l: { flexion: 8 },
        forearm_r: { flexion: 8 },
        radius_l: { supination: -10 },
        radius_r: { supination: -10 },
      },
      peakAngles: {
        upper_arm_l: { flexion: 2, abduction: 4 },
        upper_arm_r: { flexion: 2, abduction: 4 },
        forearm_l: { flexion: 125 },
        forearm_r: { flexion: 125 },
        radius_l: { supination: -5 },
        radius_r: { supination: -5 },
      },
      mistakeOffsets: {
        upper_arm_l: { flexion: 32 },
        upper_arm_r: { flexion: 32 },
        spine_02: { flexion: -10 },
      },
      mistakeRiskJoints: ["upper_arm_r", "spine_02"],
    },
  },
  {
    id: "dumbbell_lateral_raise",
    name: t("哑铃侧平举", "啞鈴側平舉", "Dumbbell Lateral Raise"),
    venue: "both",
    equipment: "dumbbell",
    level: t("零基础友好", "零基礎友好", "Beginner"),
    goals: ["posture", "beginner"],
    defaultCamera: "front",
    prop: "dumbbell",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["forearm_l", "forearm_r"],
    effects: [
      t("肩部外侧塑形", "肩部外側塑形", "Side-Delt Sculpting"),
      t("改善溜肩体态", "改善溜肩體態", "Broader Posture"),
    ],
    sports: [t("羽毛球高远球", "羽毛球高遠球", "Badminton"), t("排球", "排球", "Volleyball"), t("游泳", "游泳", "Swimming")],
    rx: t("12–15次 × 3组 · 务必用极轻重量（2–5kg）", "12–15次 × 3組 · 務必用極輕重量（2–5kg）", "12–15 reps × 3 sets · Use light weight (2–5kg)"),
    regressionTip: t(
      "这个动作极其容易因为重量选大而耸肩！新手甚至可以先拿两瓶 500ml 矿泉水找到纯粹肩膀外侧发力的感觉。",
      "這個動作極其容易因為重量選大而聳肩！新手甚至可以先拿兩瓶 500ml 礦泉水找到純粹肩膀外側發力的感覺。",
      "Even two 500ml water bottles work great at first so your neck never takes over."
    ),
    soreGood: t(
      "✅ 应该酸胀：肩膀正外侧偏上（三角肌中束）",
      "✅ 應該痠脹：肩膀正外側偏上（三角肌中束）",
      "✅ Good feel: Outer cap of your shoulders (lateral deltoids)."
    ),
    soreBad: t(
      "❌ 不该痛：脖子两侧斜方肌发紧（耸肩）或肩顶弹响 → 点此看耸肩错误",
      "❌ 不該痛：脖子兩側斜方肌發緊（聳肩）或肩頂彈響 → 點此看聳肩錯誤",
      "❌ Bad pain: Tight upper neck (shrugging) or shoulder-top pinch → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：抬手时拼命耸肩，上斜方肌全程代偿抢活干",
      "常見錯誤：抬手時拼命聳肩，上斜方肌全程代償搶活幹",
      "Mistake: Shrugging shoulders up toward ears so upper traps hijack the lift"
    ),
    safetyTip: t(
      "黄金细节：手臂略往前收约 30°（肩胛平面）而非死死向正两侧平举；抬到与肩同高即停，想象手肘往两侧墙推远。",
      "黃金細節：手臂略往前收約 30°（肩胛平面）而非死死向正兩側平舉；抬到與肩同高即停，想像手肘往兩側牆推遠。",
      "Raise ~30° forward of your torso (scapular plane) to shoulder height, reaching elbows outward."
    ),
    authorityRef: "NSCA Scapular Plane / Jeff Nippard / Athlean-X",
    breathPhases: [
      t("1. 沉肩微屈肘吸气", "1. 沉肩微屈肘吸氣", "1. Depress & Inhale"),
      t("2. 呼气沿前30°抬至肩高", "2. 呼氣沿前30°抬至肩高", "2. Exhale & Raise 30°"),
      t("3. 肩高稳停 1s 不耸肩", "3. 肩高穩停 1s 不聳肩", "3. Pause Shoulder Height"),
      t("4. 吸气 3s 缓降控制", "4. 吸氣 3s 緩降控制", "4. 3s Controlled Lower"),
    ],
    muscles: [
      { ids: lr("deltoid_lateral"), role: "drive", plain: t("肩膀外侧（三角肌中束）", "肩膀外側（三角肌中束）", "Side Delts (Main)"), anatomy: "Deltoid, lateral part" },
      { ids: [...lr("supraspinatus"), ...lr("deltoid_anterior")], role: "assist", plain: t("肩袖与前束协同", "肩袖與前束協同", "Rotator Cuff & Front Delt"), anatomy: "Supraspinatus / Deltoid anterior" },
      { ids: [...lr("trapezius_lower"), ...lr("transversus_abdominis")], role: "hold", plain: t("下斜方防耸肩与核心稳定", "下斜方防聳肩與核心穩定", "Lower Traps & Core"), anatomy: "Trapezius lower / Transversus abdominis" },
    ],
    keywords: "哑铃 侧平举 肩膀 三角肌 溜肩 体态 不耸肩 羽毛球 游泳 lateral raise",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.2,
      startAngles: {
        upper_arm_l: { horizontal: 28, abduction: 8 },
        upper_arm_r: { horizontal: 28, abduction: 8 },
        forearm_l: { flexion: 16 },
        forearm_r: { flexion: 16 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
      },
      peakAngles: {
        upper_arm_l: { horizontal: 28, abduction: 82 },
        upper_arm_r: { horizontal: 28, abduction: 82 },
        forearm_l: { flexion: 18 },
        forearm_r: { flexion: 18 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
      },
      mistakeOffsets: {
        shoulder_l: { elevation: 20 },
        shoulder_r: { elevation: 20 },
      },
      mistakeRiskJoints: ["shoulder_l", "shoulder_r"],
    },
  },
  {
    id: "dumbbell_row",
    name: t("俯身哑铃划船", "俯身啞鈴划船", "Bent-Over Dumbbell Row"),
    venue: "both",
    equipment: "dumbbell",
    level: t("新手入门", "新手入門", "Beginner+"),
    goals: ["pull", "posture", "grip"],
    defaultCamera: "side",
    prop: "dumbbell",
    forceDir: [0, 0.85, -0.5],
    forceAnchorJoints: ["hand_l", "hand_r"],
    effects: [
      t("背部提拉力量", "背部提拉力量", "Back Pulling Power"),
      t("改善含胸驼背", "改善含胸駝背", "Fix Rounded Shoulders"),
      t("增强抓握力", "增強抓握力", "Grip Strength"),
    ],
    sports: [t("久坐办公族", "久坐辦公族", "Desk Posture"), t("攀岩", "攀岩", "Climbing"), t("划船", "划船", "Rowing")],
    rx: t("10–12次 × 3组 · 可单手扶稳椅子交替练更护腰", "10–12次 × 3組 · 可單手扶穩椅子交替練更護腰", "10–12 reps × 3 sets · Or single-arm chair-supported"),
    regressionTip: t(
      "觉得双臂俯身腰累？改成「单手扶稳椅子单臂划船」，一只手撑住重量，腰椎瞬间零压力！",
      "覺得雙臂俯身腰累？改成「單手扶穩椅子單臂划船」，一隻手撐住重量，腰椎瞬間零壓力！",
      "Support one hand on a sturdy chair for single-arm rows to take all strain off your lower back."
    ),
    soreGood: t(
      "✅ 应该酸胀：肩胛骨中间与腋后背阔肌、前臂抓握肌",
      "✅ 應該痠脹：肩胛骨中間與腋後背闊肌、前臂抓握肌",
      "✅ Good feel: Middle back, lats, and forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：下腰刺痛（拱背弯腰）或只有手臂酸 → 点此看弓背错误",
      "❌ 不該痛：下腰刺痛（拱背彎腰）或只有手臂痠 → 點此看弓背錯誤",
      "❌ Bad pain: Lower back ache from rounding your spine → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：腰背拱成虾米状且耸肩硬拽，腰椎承受剪切压力",
      "常見錯誤：腰背拱成蝦米狀且聳肩硬拽，腰椎承受剪切壓力",
      "Mistake: Rounded lower back and shrugged shoulders under load"
    ),
    safetyTip: t(
      "口令：屁股向后撅起建立髋铰链、背部像平桌面一样挺直，拉起时手肘向「髋侧裤兜」方向划弧后拉！",
      "口令：屁股向後撅起建立髖鉸鏈、背部像平桌面一樣挺直，拉起時手肘向「髖側褲兜」方向劃弧後拉！",
      "Cue: Hinge hips back with a flat back, and row elbows back toward your hip pockets."
    ),
    authorityRef: "NSCA Hip Hinge / ExRx.net Bent-Over Row",
    breathPhases: [
      t("1. 挺背屈髋俯身吸气", "1. 挺背屈髖俯身吸氣", "1. Flat-Back Hinge"),
      t("2. 呼气肘向髋侧后拉", "2. 呼氣肘向髖側後拉", "2. Exhale & Row to Hip"),
      t("3. 顶峰夹紧肩胛 1s", "3. 頂峰夾緊肩胛 1s", "3. Squeeze Back 1s"),
      t("4. 吸气 3s 缓放伸展", "4. 吸氣 3s 緩放伸展", "4. 3s Controlled Lower"),
    ],
    muscles: [
      { ids: [...lr("latissimus_dorsi"), ...lr("rhomboids")], role: "drive", plain: t("背阔肌与肩胛中间（菱形肌）", "背闊肌與肩胛中間（菱形肌）", "Lats & Rhomboids"), anatomy: "Latissimus dorsi / Rhomboids" },
      { ids: [...lr("trapezius_middle"), ...lr("deltoid_posterior")], role: "assist", plain: t("中斜方与肩后束（改善圆肩）", "中斜方與肩後束（改善圓肩）", "Mid Traps & Rear Delts"), anatomy: "Trapezius middle / Deltoid posterior" },
      { ids: [...lr("erector_spinae"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("竖脊肌护腰与前臂握力", "豎脊肌護腰與前臂握力", "Spinal Erectors & Grip"), anatomy: "Erector spinae / Flexor digitorum" },
    ],
    keywords: "哑铃 划船 背部 提拉 握力 驼背 久坐 体态 办公 攀岩 dumbbell row",
    motion: {
      kind: "procedural",
      basePose: "stand",
      durationSec: 4.2,
      startAngles: {
        pelvis: { flexion: 36 },
        thigh_l: { flexion: 26 },
        thigh_r: { flexion: 26 },
        shin_l: { flexion: 24 },
        shin_r: { flexion: 24 },
        upper_arm_l: { flexion: 35, abduction: 8 },
        upper_arm_r: { flexion: 35, abduction: 8 },
        forearm_l: { flexion: 12 },
        forearm_r: { flexion: 12 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
      },
      peakAngles: {
        pelvis: { flexion: 36 },
        thigh_l: { flexion: 26 },
        thigh_r: { flexion: 26 },
        shin_l: { flexion: 24 },
        shin_r: { flexion: 24 },
        upper_arm_l: { flexion: -30, abduction: 14 },
        upper_arm_r: { flexion: -30, abduction: 14 },
        forearm_l: { flexion: 88 },
        forearm_r: { flexion: 88 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
      },
      mistakeOffsets: {
        spine_01: { flexion: 14 },
        spine_02: { flexion: 14 },
        shoulder_l: { elevation: 16 },
        shoulder_r: { elevation: 16 },
      },
      mistakeRiskJoints: ["spine_02"],
    },
  },
  {
    id: "dumbbell_goblet_squat",
    name: t("哑铃高脚杯深蹲", "啞鈴高腳杯深蹲", "Dumbbell Goblet Squat"),
    venue: "both",
    equipment: "dumbbell",
    level: t("新手最安全负重深蹲", "新手最安全負重深蹲", "Best Loaded Squat"),
    goals: ["fat_loss", "posture", "beginner"],
    defaultCamera: "hero45",
    prop: "dumbbell",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("负重臀腿增力", "負重臀腿增力", "Loaded Leg Strength"),
      t("核心抗前倾", "核心抗前傾", "Upright Core Brace"),
      t("高效燃脂", "高效燃脂", "Metabolic Burn"),
    ],
    sports: [t("跑步", "跑步", "Running"), t("爬山", "爬山", "Hiking"), t("篮球", "籃球", "Basketball")],
    rx: t("10–12次 × 3组 · 双手像捧奖杯一样在胸前托稳", "10–12次 × 3組 · 雙手像捧獎盃一樣在胸前托穩", "10–12 reps × 3 sets · Hold dumbbell upright at chest"),
    regressionTip: t(
      "觉得蹲下去脚后跟爱翘起？脚后跟垫一本薄书或折起来的瑜伽垫，瞬间丝滑蹲稳！",
      "覺得蹲下去腳後跟愛翹起？腳後跟墊一本薄書或折起來的瑜珈墊，瞬間絲滑蹲穩！",
      "Elevate heels slightly on a folded mat if tight ankles make your heels lift."
    ),
    soreGood: t(
      "✅ 应该酸胀：大腿前侧、臀部与上背挺直核心感",
      "✅ 應該痠脹：大腿前側、臀部與上背挺直核心感",
      "✅ Good feel: Quads, glutes, and upright upper-back/core stability."
    ),
    soreBad: t(
      "❌ 不该痛：膝盖内扣或蹲底屁股内卷腰疼 → 点此看错误姿势",
      "❌ 不該痛：膝蓋內扣或蹲底屁股內捲腰疼 → 點此看錯誤姿勢",
      "❌ Bad pain: Knee valgus or lower-back wink at bottom → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：下蹲时膝盖内扣、蹲底超出柔韧度导致骨盆眨眼弓腰",
      "常見錯誤：下蹲時膝蓋內扣、蹲底超出柔韌度導致骨盆眨眼弓腰",
      "Mistake: Knee valgus and lumbar butt-wink at the bottom"
    ),
    safetyTip: t(
      "胸前捧负重天然帮你挺直腰背，深度停在「腰背形状即将开始变圆」之前即可。",
      "胸前捧負重天然幫你挺直腰背，深度停在「腰背形狀即將開始變圓」之前即可。",
      "Front-loaded weight keeps your torso upright; stop depth right before your lower back rounds."
    ),
    authorityRef: "Dan John Goblet Squat / Squat University / NSCA",
    breathPhases: [
      t("1. 胸前捧铃收腹吸气", "1. 胸前捧鈴收腹吸氣", "1. Goblet Hold & Inhale"),
      t("2. 控速屈髋下蹲", "2. 控速屈髖下蹲", "2. Controlled Squat"),
      t("3. 蹲底挺胸稳住", "3. 蹲底挺胸穩住", "3. Tall Chest at Bottom"),
      t("4. 呼气蹬地站起", "4. 呼氣蹬地站起", "4. Exhale & Drive Up"),
    ],
    muscles: [
      { ids: [...lr("vastus_lateralis"), ...lr("vastus_medialis"), ...lr("rectus_femoris")], role: "drive", plain: t("大腿前侧（股四头肌）", "大腿前側（股四頭肌）", "Quads"), anatomy: "Quadriceps femoris" },
      { ids: lr("gluteus_maximus"), role: "drive", plain: t("臀大肌（主推起）", "臀大肌（主推起）", "Glutes"), anatomy: "Gluteus maximus" },
      { ids: [...lr("erector_spinae"), ...lr("transversus_abdominis")], role: "hold", plain: t("脊柱与核心抗前倾", "脊柱與核心抗前傾", "Upright Core Brace"), anatomy: "Erector spinae / Transversus abdominis" },
    ],
    keywords: "哑铃 高脚杯 深蹲 减脂 臀腿 护腰 跑步 爬山 篮球 goblet squat",
    motion: {
      kind: "pose_lerp",
      startPose: "squat_stand",
      peakPose: "squat_bottom",
      durationSec: 4.0,
      peakAngles: {
        upper_arm_l: { flexion: 25, horizontal: 18 },
        upper_arm_r: { flexion: 25, horizontal: 18 },
        forearm_l: { flexion: 108 },
        forearm_r: { flexion: 108 },
      },
      mistakeOffsets: {
        thigh_l: { abduction: -14, rotation: -18 },
        thigh_r: { abduction: -14, rotation: -18 },
        spine_01: { flexion: 14 },
      },
      mistakeRiskJoints: ["shin_l", "spine_01"],
    },
  },

  // === 5. 单杠与徒手核心补充（正握引体 / 悬垂屈膝 / 前臂平板支撑） ===
  {
    id: "standard_pull_up",
    name: t("标准正握引体向上", "標準正握引體向上", "Standard Pull-Up"),
    venue: "both",
    equipment: "pullup_bar",
    level: t("进阶（含新手悬垂降阶）", "進階（含新手懸垂降階）", "Intermediate+"),
    goals: ["pull", "grip", "posture"],
    defaultCamera: "back",
    prop: "pullup_bar",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_04"],
    effects: [
      t("超强上肢提拉", "超強上肢提拉", "Max Pulling Power"),
      t("强化抓握力", "強化抓握力", "Grip Power"),
      t("练宽背阔改善圆肩", "練寬背闊改善圓肩", "Wide Back & Posture"),
    ],
    sports: [t("攀岩", "攀岩", "Climbing"), t("游泳", "游泳", "Swimming"), t("体测", "體測", "Fitness Test")],
    rx: t("3–8次 × 3组 · 新手先练悬垂沉肩 15秒 × 3组", "3–8次 × 3組 · 新手先練懸垂沉肩 15秒 × 3組", "3–8 reps × 3 sets · Or scapular hangs"),
    regressionTip: t(
      "完全拉不动？先练「直臂挂杠沉肩」和「反握引体慢放」，每周坚持 3 次，一个月就能突破第一个！",
      "完全拉不動？先練「直臂掛槓沉肩」和「反握引體慢放」，每週堅持 3 次，一個月就能突破第一個！",
      "Start with dead hangs, scapular pull-ups, and slow eccentric lowers to build your first full rep."
    ),
    soreGood: t(
      "✅ 应该酸胀：腋下后方到整个上背外侧（背阔肌）、前臂抓握肌",
      "✅ 應該痠脹：腋下後方到整個上背外側（背闊肌）、前臂抓握肌",
      "✅ Good feel: Broad upper back (lats) and forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：耸肩脖子前伸、肩膀前侧卡痛 → 点此看耸肩错误",
      "❌ 不該痛：聳肩脖子前伸、肩膀前側卡痛 → 點此看聳肩錯誤",
      "❌ Bad pain: Shrugged neck crunch or front shoulder pinch → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：肩胛没先下沉就硬拉，全程耸肩缩脖子",
      "常見錯誤：肩胛沒先下沉就硬拉，全程聳肩縮脖子",
      "Mistake: Pulling with shrugged shoulders and craning chin forward"
    ),
    safetyTip: t(
      "居家门框单杠每次拉之前先轻吊试承重与防滑！发力口令：胸口去找杠，手肘往两侧裤兜压。",
      "居家門框單槓每次拉之前先輕吊試承重與防滑！發力口令：胸口去找槓，手肘往兩側褲兜壓。",
      "Test doorway bar lock before hanging. Pull chest toward the bar while driving elbows down."
    ),
    authorityRef: "NSCA / ExRx.net / Jeff Nippard",
    breathPhases: [
      t("1. 正握悬垂沉肩吸气", "1. 正握懸垂沉肩吸氣", "1. Overhand Hang"),
      t("2. 呼气胸口向杠拉起", "2. 呼氣胸口向槓拉起", "2. Exhale & Pull Chest Up"),
      t("3. 顶峰夹背停顿 1s", "3. 頂峰夾背停頓 1s", "3. Pause at Top"),
      t("4. 吸气 3s 控速下放", "4. 吸氣 3s 控速下放", "4. 3s Slow Descent"),
    ],
    muscles: [
      { ids: lr("latissimus_dorsi"), role: "drive", plain: t("背阔肌（上背大翅膀主力）", "背闊肌（上背大翅膀主力）", "Lats (Primary)"), anatomy: "Latissimus dorsi" },
      { ids: [...lr("teres_major"), ...lr("trapezius_lower"), ...lr("rhomboids")], role: "assist", plain: t("大圆肌、下斜方与菱形肌", "大圓肌、下斜方與菱形肌", "Lower Traps & Rhomboids"), anatomy: "Teres major / Trapezius lower" },
      { ids: [...lr("brachialis"), ...lr("flexor_digitorum_profundus")], role: "hold", plain: t("肱肌与前臂抓握肌（核心握力）", "肱肌與前臂抓握肌（核心握力）", "Brachialis & Grip"), anatomy: "Brachialis / Flexor digitorum" },
    ],
    keywords: "单杠 引体向上 正握 提拉 握力 背部 背阔肌 攀岩 体测 改善驼背 游泳 pullup",
    motion: {
      kind: "clip",
      clipName: "chin_up",
      mistakeOffsets: {
        shoulder_l: { elevation: 20 },
        shoulder_r: { elevation: 20 },
        neck_01: { flexion: -18 },
      },
      mistakeRiskJoints: ["shoulder_l", "shoulder_r"],
    },
  },
  {
    id: "hanging_knee_raise",
    name: t("悬垂屈膝提腿", "懸垂屈膝提腿", "Hanging Knee Raise"),
    venue: "both",
    equipment: "pullup_bar",
    level: t("中级", "中級", "Intermediate"),
    goals: ["grip", "posture"],
    defaultCamera: "side",
    prop: "pullup_bar",
    forceDir: [0, 0.8, 0.6],
    forceAnchorJoints: ["pelvis"],
    effects: [
      t("下腹卷腹强化", "下腹捲腹強化", "Lower-Ab Strength"),
      t("持久握力耐力", "持久握力耐力", "Grip Endurance"),
    ],
    sports: [t("攀岩核心", "攀岩核心", "Climbing Core"), t("球类滞空", "球類滯空", "Aerial Stability")],
    rx: t("8–12次 × 3组 · 慢上慢下不荡秋千", "8–12次 × 3組 · 慢上慢下不盪鞦韆", "8–12 reps × 3 sets · Zero swinging"),
    regressionTip: t(
      "先练单腿交替屈膝抬起，或者在地板仰卧做反向卷腹，找到「卷起屁股」的感觉再上单杠！",
      "先練單腿交替屈膝抬起，或者在地板仰臥做反向捲腹，找到「捲起屁股」的感覺再上單槓！",
      "Master lying reverse crunches first so you feel pelvic curl instead of hip-flexor swinging."
    ),
    soreGood: t(
      "✅ 应该酸胀：下腹部卷紧发酸、前臂抓杠耐力",
      "✅ 應該痠脹：下腹部捲緊發痠、前臂抓槓耐力",
      "✅ Good feel: Lower abs curling pelvis upward + forearm grip."
    ),
    soreBad: t(
      "❌ 不该痛：大腿根发酸且身体像钟摆前后乱晃 → 点此看甩腿错误",
      "❌ 不該痛：大腿根發痠且身體像鐘擺前後亂晃 → 點此看甩腿錯誤",
      "❌ Bad pain: Hip-flexor takeover with uncontrolled swinging → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：靠惯性猛甩腿、下腰过度晃动，没卷起骨盆",
      "常見錯誤：靠慣性猛甩腿、下腰過度晃動，沒捲起骨盆",
      "Mistake: Swinging legs via momentum without posterior pelvic tilt"
    ),
    safetyTip: t(
      "秘诀：抬膝超过水平后，刻意让「屁股和骨盆往前上方卷起来」，下放到底轻停止摆再做下一次！",
      "秘訣：抬膝超過水平後，刻意讓「屁股和骨盆往前上方捲起來」，下放到底輕停止擺再做下一次！",
      "Curl your tailbone/pelvis upward at the top, and pause gently at the bottom to stop any swing."
    ),
    authorityRef: "NSCA / Athlean-X Posterior Pelvic Tilt Cue",
    breathPhases: [
      t("1. 稳定挂杠沉肩吸气", "1. 穩定掛槓沉肩吸氣", "1. Dead Hang & Stabilize"),
      t("2. 呼气提膝并卷起骨盆", "2. 呼氣提膝並捲起骨盆", "2. Exhale & Curl Pelvis"),
      t("3. 顶峰卷腹停顿 1s", "3. 頂峰捲腹停頓 1s", "3. Hold Curl 1s"),
      t("4. 吸气慢放止住晃动", "4. 吸氣慢放止住晃動", "4. Slow Lower, No Swing"),
    ],
    muscles: [
      { ids: [...lr("rectus_abdominis"), ...lr("external_oblique")], role: "drive", plain: t("下腹卷起主力（腹直肌）", "下腹捲起主力（腹直肌）", "Abs (Pelvic Curl)"), anatomy: "Rectus abdominis / Obliques" },
      { ids: [...lr("psoas_major"), ...lr("iliacus")], role: "assist", plain: t("髋屈肌协同抬腿", "髖屈肌協同抬腿", "Hip Flexors"), anatomy: "Iliopsoas" },
      { ids: [...lr("flexor_digitorum_profundus"), ...lr("latissimus_dorsi")], role: "hold", plain: t("前臂握力与背阔止摆", "前臂握力與背闊止擺", "Grip & Lat Anti-Swing"), anatomy: "Flexor digitorum / Latissimus dorsi" },
    ],
    keywords: "单杠 悬垂 举腿 屈膝 腹肌 握力 核心 攀岩 hanging knee raise",
    motion: {
      kind: "procedural",
      basePose: "chin_up_hang",
      durationSec: 4.0,
      startAngles: {
        thigh_l: { flexion: 6 },
        thigh_r: { flexion: 6 },
        shin_l: { flexion: 12 },
        shin_r: { flexion: 12 },
        pelvis: { flexion: 0 },
      },
      peakAngles: {
        thigh_l: { flexion: 108 },
        thigh_r: { flexion: 108 },
        shin_l: { flexion: 96 },
        shin_r: { flexion: 96 },
        pelvis: { flexion: -22 },
        spine_01: { flexion: 14 },
        spine_02: { flexion: 12 },
      },
      mistakeOffsets: {
        spine_02: { flexion: -12 },
        pelvis: { flexion: 22 },
      },
      mistakeRiskJoints: ["spine_02"],
    },
  },
  {
    id: "forearm_plank",
    name: t("前臂平板支撑", "前臂平板支撐", "Forearm Plank"),
    venue: "both",
    equipment: "bodyweight",
    level: t("零基础入门", "零基礎入門", "Beginner"),
    goals: ["posture", "beginner", "fat_loss"],
    defaultCamera: "side",
    prop: "none",
    forceDir: [0, 1, 0],
    forceAnchorJoints: ["spine_02"],
    effects: [
      t("核心抗塌腰", "核心抗塌腰", "Core Anti-Extension"),
      t("护腰体态基石", "護腰體態基石", "Spine Protection"),
    ],
    sports: [t("游泳", "游泳", "Swimming"), t("跑步核心", "跑步核心", "Running Core"), t("久坐办公", "久坐辦公", "Desk Workers")],
    rx: t("20–45秒 × 3组 · 宁可短而标准，绝不塌腰硬撑", "20–45秒 × 3組 · 寧可短而標準，絕不塌腰硬撐", "20–45s × 3 sets · Quality over duration"),
    regressionTip: t(
      "撑不了 20 秒？直接双膝跪地做「跪姿前臂平板支撑」，同样精准练核心且完全不伤腰！",
      "撐不了 20 秒？直接雙膝跪地做「跪姿前臂平板支撐」，同樣精準練核心且完全不傷腰！",
      "Drop knees gently to the floor (kneeling plank) while keeping ribs tucked and glutes squeezed."
    ),
    soreGood: t(
      "✅ 应该酸胀：肚子一圈收紧发酸、臀部微紧、前臂推地稳固",
      "✅ 應該痠脹：肚子一圈收緊發痠、臀部微緊、前臂推地穩固",
      "✅ Good feel: Braced abs all around, light glute squeeze, active shoulders."
    ),
    soreBad: t(
      "❌ 不该痛：下腰酸痛（塌腰掉屁股）或肩胛骨塌陷 → 点此看塌腰错误",
      "❌ 不該痛：下腰痠痛（塌腰掉屁股）或肩胛骨塌陷 → 點此看塌腰錯誤",
      "❌ Bad pain: Lower back ache from sagging hips → Click to view mistake"
    ),
    mistakeSummary: t(
      "常见错误：腹部松懈导致腰部像吊床一样下塌（腰椎受压！）",
      "常見錯誤：腹部鬆懈導致腰部像吊床一樣下塌（腰椎受壓！）",
      "Mistake: Sagging hips & hyperextended lower back"
    ),
    safetyTip: t(
      "口令：手肘用力把地板推远，屁股微微夹紧，感觉下腰一酸立刻落地休息，别为了拼时长伤腰！",
      "口令：手肘用力把地板推遠，屁股微微夾緊，感覺下腰一痠立刻落地休息，別為了拼時長傷腰！",
      "Cue: Push floor away with forearms, squeeze glutes lightly, and stop immediately if lower back feels strain."
    ),
    authorityRef: "Dr. Stuart McGill / NSCA / ACSM Core Stabilization",
    breathPhases: [
      t("1. 前臂撑地肘在肩下", "1. 前臂撐地肘在肩下", "1. Elbows Under Shoulders"),
      t("2. 呼气微夹臀收紧肚子", "2. 呼氣微夾臀收緊肚子", "2. Brace Abs & Glutes"),
      t("3. 均匀短呼吸保持直线", "3. 均勻短呼吸保持直線", "3. Steady Breathing"),
      t("4. 主动推地防塌肩塌腰", "4. 主動推地防塌肩塌腰", "4. Push Floor Away"),
    ],
    muscles: [
      { ids: [...lr("transversus_abdominis"), ...lr("rectus_abdominis")], role: "drive", plain: t("肚子深层束腰带（腹横肌+腹直肌）", "肚子深層束腰帶（腹橫肌+腹直肌）", "Deep Core & Abs"), anatomy: "Transversus & Rectus abdominis" },
      { ids: lr("serratus_anterior"), role: "assist", plain: t("前锯肌（主动推地防塌肩）", "前鋸肌（主動推地防塌肩）", "Serratus Anterior"), anatomy: "Serratus anterior" },
      { ids: lr("gluteus_maximus"), role: "hold", plain: t("臀大肌微夹防塌腰", "臀大肌微夾防塌腰", "Glutes Anti-Sag"), anatomy: "Gluteus maximus" },
    ],
    keywords: "平板支撑 徒手 核心 护腰 腹肌 体态 游泳 跑步 久坐 零基础 plank",
    motion: {
      kind: "procedural",
      basePose: "plank",
      durationSec: 4.5,
      startAngles: {
        upper_arm_l: { flexion: 82, abduction: 6 },
        upper_arm_r: { flexion: 82, abduction: 6 },
        forearm_l: { flexion: 90 },
        forearm_r: { flexion: 90 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
        pelvis: { flexion: -4 },
      },
      peakAngles: {
        upper_arm_l: { flexion: 82, abduction: 6 },
        upper_arm_r: { flexion: 82, abduction: 6 },
        forearm_l: { flexion: 90 },
        forearm_r: { flexion: 90 },
        radius_l: { supination: -90 },
        radius_r: { supination: -90 },
        pelvis: { flexion: -6 },
        scapula_l: { protraction: 8 },
        scapula_r: { protraction: 8 },
      },
      rootOffset: [0, -0.18, 0],
      mistakeOffsets: {
        pelvis: { flexion: 22 },
        spine_01: { flexion: -12 },
        spine_02: { flexion: -14 },
      },
      mistakeRiskJoints: ["spine_02"],
    },
  },
];

export function filterExercises(
  list: ExerciseSpec[],
  query: string,
  selectedGoals: Set<GoalId>,
  selectedEquips: Set<EquipmentId>
): ExerciseSpec[] {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((ex) => {
    if (selectedGoals.size > 0 && ![...selectedGoals].some((g) => ex.goals.includes(g))) {
      return false;
    }
    if (selectedEquips.size > 0 && !selectedEquips.has(ex.equipment)) {
      return false;
    }
    if (tokens.length === 0) return true;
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
      ex.muscles.map((m) => `${m.plain["zh-CN"]} ${m.plain["zh-TW"]} ${m.plain.en} ${m.anatomy}`).join(" "),
      ex.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}
