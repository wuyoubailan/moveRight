# human-muscle-rig v1.2.0 资产映射

本索引以仓库内两份 JSON 的 Python 解析结果为准，同时核对了本地文件和三份压缩动画载荷。空间单位为米，角色自身上方 +Y、前方 +Z、左方 +X。姿态 DOF 以度记录，编译姿态四元数为 glTF 顺序 [x, y, z, w]。模型资产采用 CC BY 4.0，随附的署名包含 Robin Neubauer 与 BodyParts3D。 [主资产](../../public/assets/human-muscle-rig/human-muscle-rig.json) · [动作源](../../public/assets/human-muscle-rig/human-muscle-rig.motion.json) · [署名](../../public/assets/human-muscle-rig/human-muscle-rig.NOTICE.md)

## 资产清点

主资产含 328 个 structures、118 个 joints、48 个 anchors、29 个已编译 poses、8 条 clip 索引和 5 个 setup 索引。动作源有 68 个命名 poses、8 个 clips 和 5 个 setups。当前本地有完整和 lite 两份 meshopt GLB、palette PNG、构建元数据、三份下列压缩帧载荷以及单杠 setup GLB。其他 clip/setup 的文件名可出现在索引中，本地帧或道具可用性按实际文件核对。

**调色板**共有 512 格，每格横向 4 像素，共 8 行，纹理尺寸 2048 × 8。shadeMin = 0.42，isolateShadeMin = 0.72。glTF 采样用 u = (cell + 0.5) / cells，v = (0.5 + shade × (rows − 1)) / rows。USD 使用 1 − v。结构染色使用 structures[].cell。

| layer | index / USD prim | RGB | 调色板格区间 | 结构数 / 三角面 |
| --- | --- | --- | --- | --- |
| `muscles` | 0 / `/Figure/Rig/Muscles` | 150, 152, 158 | 128–383、420–479 | 258 / 136328 |
| `bones` | 1 / `/Figure/Rig/Bones` | 232, 226, 205 | 0–111 | 39 / 53252 |
| `connective` | 2 / `/Figure/Rig/Connective` | 214, 219, 228 | 384–419 | 22 / 13824 |
| `shell` | 3 / `/Figure/Rig/Shell` | 150, 152, 158 | 480–495 | 9 / 3616 |

**肩带联动**由 drivers 给出。shoulder_rhythm 对 upper_arm 的起始参数 from = 30、share = 0.36、limit = 55，分配系数 girdle.lift = 0.6913、acromion.turn = 0.8243。with 将 shoulder.elevation 以 −0.85 系数映射到 acromion.level。follow 描述 clavicle 随 scapula，at.between = [scapula, clavicle]，point = [−0.14349, 1.345919, 0.066715]。重建姿态时要区分显式关节角、联动结果与最终烘焙旋转，避免叠加驱动。同样需处理 jointRules.rules 的耦合限位，例如伸膝时的髋屈曲、屈膝角度对膝旋转的影响，以及肩带、肩袖相关姿势限制。upper_arm 的 jointRules 内可见派生量 turn，动作数据的可写 DOF 以 joints[].dof 为准。

## 常用训练关节与 DOF

关节标识取 joints[].name。path 是层级路径，parent、mirror 引用关节名。每个 dof 值是三元轴向量，左右侧轴向须分别读取。表中双侧数值范围一致；同一数值角度可按各侧自身轴计算。easy 和 limit 是资产里的单轴区间。缺项用「—」表示。脊柱部位列为运动学层级的近似分区。

### 上肢

| 对应部位 | 关节键 | DOF | easy（°） | limit（°） |
| --- | --- | --- | --- | --- |
| 肩带 | `girdle_l` / `girdle_r` | `lift` | — | — |
| 肩带耸降 | `shoulder_l` / `shoulder_r` | `elevation` | [-5, 12] | [-10, 25] |
| 肩峰 | `acromion_l` / `acromion_r` | `level` | — | — |
| 肩峰 | `acromion_l` / `acromion_r` | `turn` | — | — |
| 锁骨 | `clavicle_l` / `clavicle_r` | — | — | — |
| 肩胛 | `scapula_l` / `scapula_r` | `protraction` | [-10, 15] | [-20, 25] |
| 肩胛 | `scapula_l` / `scapula_r` | `elevation` | [-5, 15] | [-10, 25] |
| 肩胛 | `scapula_l` / `scapula_r` | `upward` | [-5, 55] | [-10, 60] |
| 肩肱 | `upper_arm_l` / `upper_arm_r` | `horizontal` | [-30, 60] | [-45, 90] |
| 肩肱 | `upper_arm_l` / `upper_arm_r` | `flexion` | [-40, 150] | [-130, 180] |
| 肩肱 | `upper_arm_l` / `upper_arm_r` | `abduction` | [-20, 150] | [-40, 170] |
| 肩肱 | `upper_arm_l` / `upper_arm_r` | `rotation` | [-60, 90] | [-110, 130] |
| 肘 | `forearm_l` / `forearm_r` | `flexion` | [0, 140] | [-8, 150] |
| 前臂旋转 | `radius_l` / `radius_r` | `supination` | [-150, 0] | [-170, 10] |
| 腕 | `hand_l` / `hand_r` | `flexion` | [-60, 70] | [-115, 90] |
| 腕 | `hand_l` / `hand_r` | `deviation` | [-15, 30] | [-25, 40] |

### 躯干

| 对应部位 | 关节键 | DOF | easy（°） | limit（°） |
| --- | --- | --- | --- | --- |
| 根节点 | `root` | `flexion` | — | — |
| 根节点 | `root` | `side_bend` | — | — |
| 根节点 | `root` | `rotation` | — | — |
| 骨盆 | `pelvis` | `flexion` | [-20, 45] | [-45, 90] |
| 骨盆 | `pelvis` | `side_bend` | [-15, 15] | [-40, 40] |
| 骨盆 | `pelvis` | `rotation` | [-30, 30] | [-60, 60] |
| 腰部段 | `spine_01` | `flexion` | [-6, 12] | [-12, 18] |
| 腰部段 | `spine_01` | `side_bend` | [-3, 3] | [-4, 4] |
| 腰部段 | `spine_01` | `rotation` | [-2, 2] | [-3, 3] |
| 腰部段 | `spine_02` | `flexion` | [-6, 12] | [-12, 18] |
| 腰部段 | `spine_02` | `side_bend` | [-6, 6] | [-9, 9] |
| 腰部段 | `spine_02` | `rotation` | [-3, 3] | [-4, 4] |
| 腰胸过渡段 | `spine_03` | `flexion` | [-6, 12] | [-12, 18] |
| 腰胸过渡段 | `spine_03` | `side_bend` | [-8, 8] | [-11, 11] |
| 腰胸过渡段 | `spine_03` | `rotation` | [-4, 4] | [-6, 6] |
| 胸部段 | `spine_04` | `flexion` | [-5, 10] | [-10, 15] |
| 胸部段 | `spine_04` | `side_bend` | [-8, 8] | [-11, 11] |
| 胸部段 | `spine_04` | `rotation` | [-12, 12] | [-18, 18] |
| 胸部段 | `spine_05` | `flexion` | [-5, 10] | [-10, 15] |
| 胸部段 | `spine_05` | `side_bend` | [-6, 6] | [-9, 9] |
| 胸部段 | `spine_05` | `rotation` | [-9, 9] | [-14, 14] |
| 颈部段 | `neck_01` | `flexion` | [-15, 12] | [-25, 20] |
| 颈部段 | `neck_01` | `side_bend` | [-13, 13] | [-19, 19] |
| 颈部段 | `neck_01` | `rotation` | [-10, 10] | [-16, 16] |
| 颈部段 | `neck_02` | `flexion` | [-15, 12] | [-25, 20] |
| 颈部段 | `neck_02` | `side_bend` | [-12, 12] | [-18, 18] |
| 颈部段 | `neck_02` | `rotation` | [-15, 15] | [-22, 22] |
| 头部 | `head` | `flexion` | [-15, 12] | [-25, 20] |
| 头部 | `head` | `side_bend` | [-5, 5] | [-8, 8] |
| 头部 | `head` | `rotation` | [-36, 36] | [-46, 46] |

### 下肢

| 对应部位 | 关节键 | DOF | easy（°） | limit（°） |
| --- | --- | --- | --- | --- |
| 髋 | `thigh_l` / `thigh_r` | `flexion` | [-20, 120] | [-55, 150] |
| 髋 | `thigh_l` / `thigh_r` | `abduction` | [-20, 45] | [-30, 90] |
| 髋 | `thigh_l` / `thigh_r` | `rotation` | [-30, 40] | [-60, 60] |
| 膝 | `shin_l` / `shin_r` | `flexion` | [0, 140] | [-5, 160] |
| 膝 | `shin_l` / `shin_r` | `rotation` | [-25, 30] | [-30, 40] |
| 踝 | `foot_l` / `foot_r` | `dorsiflexion` | [-45, 20] | [-60, 40] |
| 踝 | `foot_l` / `foot_r` | `inversion` | [-15, 25] | [-25, 35] |
| 趾 | `toes_l` / `toes_r` | `extension` | [-30, 60] | [-40, 80] |

## 肌群与结构 ID

下表均为双侧结构，_l 和 _r 是角色自身的左右。以 structures[].id 定位可着色结构，以 base、side 和 mirror 找配对。菱形肌群由 rhomboids 两侧资产表示。胸大肌分锁骨、胸肋和腹部，肱二头肌分长短头，背阔肌每侧一块。胸大肌「内侧」和背阔肌「下部」可作为讲解部位，着色使用表内实际结构。部分字符串同时是关节名和结构 ID，例如 trapezius_middle_r，需按字段使用对应命名空间。

| 部位 | 结构 ID（左 / 右） | 上游英文名 | 中文解剖名 | 健身名称 | layer |
| --- | --- | --- | --- | --- | --- |
| 胸 | `pectoralis_major_clavicular_l` / `pectoralis_major_clavicular_r` | Pectoralis major, clavicular part | 胸大肌锁骨部 | 上胸 | `muscles` |
| 胸 | `pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r` | Pectoralis major, sternocostal part | 胸大肌胸肋部 | 胸肌主体 | `muscles` |
| 胸 | `pectoralis_major_abdominal_l` / `pectoralis_major_abdominal_r` | Pectoralis major, abdominal part | 胸大肌腹部 | 下胸 | `muscles` |
| 胸 | `pectoralis_minor_l` / `pectoralis_minor_r` | Pectoralis minor | 胸小肌 | 深层胸肌 | `muscles` |
| 背 | `latissimus_dorsi_l` / `latissimus_dorsi_r` | Latissimus dorsi | 背阔肌 | 背阔 | `muscles` |
| 背 | `teres_major_l` / `teres_major_r` | Teres major | 大圆肌 | 腋后大圆肌 | `muscles` |
| 背 | `rhomboids_l` / `rhomboids_r` | Rhomboids | 菱形肌群 | 肩胛内侧肌 | `muscles` |
| 背 | `trapezius_upper_l` / `trapezius_upper_r` | Trapezius, upper part | 斜方肌上部 | 上斜方 | `muscles` |
| 背 | `trapezius_middle_l` / `trapezius_middle_r` | Trapezius, middle part | 斜方肌中部 | 中斜方 | `muscles` |
| 背 | `trapezius_lower_l` / `trapezius_lower_r` | Trapezius, lower part | 斜方肌下部 | 下斜方 | `muscles` |
| 背 | `levator_scapulae_l` / `levator_scapulae_r` | Levator scapulae | 肩胛提肌 | 提肩胛肌 | `muscles` |
| 肩 | `deltoid_anterior_l` / `deltoid_anterior_r` | Deltoid, front part | 三角肌前部 | 前束 | `muscles` |
| 肩 | `deltoid_lateral_l` / `deltoid_lateral_r` | Deltoid, middle part | 三角肌中部 | 中束 | `muscles` |
| 肩 | `deltoid_posterior_l` / `deltoid_posterior_r` | Deltoid, rear part | 三角肌后部 | 后束 | `muscles` |
| 肩 | `supraspinatus_l` / `supraspinatus_r` | Supraspinatus | 冈上肌 | 肩袖 | `muscles` |
| 肩 | `infraspinatus_l` / `infraspinatus_r` | Infraspinatus | 冈下肌 | 肩袖 | `muscles` |
| 肩 | `teres_minor_l` / `teres_minor_r` | Teres minor | 小圆肌 | 肩袖 | `muscles` |
| 肩 | `subscapularis_l` / `subscapularis_r` | Subscapularis | 肩胛下肌 | 肩袖 | `muscles` |
| 肩 | `serratus_anterior_l` / `serratus_anterior_r` | Serratus anterior | 前锯肌 | 侧胸锯齿肌 | `muscles` |
| 手臂 | `biceps_brachii_long_l` / `biceps_brachii_long_r` | Biceps brachii, long head | 肱二头肌长头 | 二头长头 | `muscles` |
| 手臂 | `biceps_brachii_short_l` / `biceps_brachii_short_r` | Biceps brachii, short head | 肱二头肌短头 | 二头短头 | `muscles` |
| 手臂 | `brachialis_l` / `brachialis_r` | Brachialis | 肱肌 | 二头深层 | `muscles` |
| 手臂 | `brachioradialis_l` / `brachioradialis_r` | Brachioradialis | 肱桡肌 | 前臂外侧屈肘肌 | `muscles` |
| 手臂 | `coracobrachialis_l` / `coracobrachialis_r` | Coracobrachialis | 喙肱肌 | 上臂内侧深肌 | `muscles` |
| 手臂 | `triceps_long_l` / `triceps_long_r` | Triceps brachii, long head | 肱三头肌长头 | 三头长头 | `muscles` |
| 手臂 | `triceps_lateral_l` / `triceps_lateral_r` | Triceps brachii, lateral head | 肱三头肌外侧头 | 三头外侧头 | `muscles` |
| 手臂 | `triceps_medial_l` / `triceps_medial_r` | Triceps brachii, medial head | 肱三头肌内侧头 | 三头内侧头 | `muscles` |
| 手臂 | `supinator_l` / `supinator_r` | Supinator | 旋后肌 | 前臂旋后肌 | `muscles` |
| 手臂 | `pronator_teres_l` / `pronator_teres_r` | Pronator teres | 旋前圆肌 | 前臂旋前肌 | `muscles` |
| 手臂 | `pronator_quadratus_l` / `pronator_quadratus_r` | Pronator quadratus | 旋前方肌 | 前臂深层旋前肌 | `muscles` |
| 手臂 | `flexor_digitorum_superficialis_l` / `flexor_digitorum_superficialis_r` | Flexor digitorum superficialis | 指浅屈肌 | 握力肌 | `muscles` |
| 手臂 | `flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r` | Flexor digitorum profundus | 指深屈肌 | 握力肌 | `muscles` |
| 手臂 | `flexor_carpi_radialis_l` / `flexor_carpi_radialis_r` | Flexor carpi radialis | 桡侧腕屈肌 | 屈腕肌 | `muscles` |
| 手臂 | `extensor_carpi_radialis_longus_l` / `extensor_carpi_radialis_longus_r` | Extensor carpi radialis longus | 桡侧腕长伸肌 | 伸腕肌 | `muscles` |
| 核心 | `rectus_abdominis_l` / `rectus_abdominis_r` | Rectus abdominis | 腹直肌 | 六块腹肌 | `muscles` |
| 核心 | `transversus_abdominis_l` / `transversus_abdominis_r` | Transversus abdominis | 腹横肌 | 深层腹肌 | `muscles` |
| 核心 | `external_oblique_l` / `external_oblique_r` | External oblique | 腹外斜肌 | 外侧腹肌 | `muscles` |
| 核心 | `internal_oblique_l` / `internal_oblique_r` | Internal oblique | 腹内斜肌 | 内层侧腹 | `muscles` |
| 核心 | `erector_spinae_l` / `erector_spinae_r` | Erector spinae | 竖脊肌 | 下背伸肌 | `muscles` |
| 核心 | `deep_spinal_muscles_l` / `deep_spinal_muscles_r` | Deep spinal muscles (multifidus group) | 脊柱深层肌群（多裂肌群） | 深层背肌 | `muscles` |
| 核心 | `quadratus_lumborum_l` / `quadratus_lumborum_r` | Quadratus lumborum | 腰方肌 | 侧腰深肌 | `muscles` |
| 臀腿 | `gluteus_maximus_l` / `gluteus_maximus_r` | Gluteus maximus | 臀大肌 | 臀部主肌 | `muscles` |
| 臀腿 | `gluteus_medius_l` / `gluteus_medius_r` | Gluteus medius | 臀中肌 | 侧臀 | `muscles` |
| 臀腿 | `gluteus_minimus_l` / `gluteus_minimus_r` | Gluteus minimus | 臀小肌 | 深层侧臀 | `muscles` |
| 臀腿 | `iliacus_l` / `iliacus_r` | Iliacus | 髂肌 | 髂腰肌组成 | `muscles` |
| 臀腿 | `psoas_major_l` / `psoas_major_r` | Psoas major | 腰大肌 | 髂腰肌组成 | `muscles` |
| 臀腿 | `rectus_femoris_l` / `rectus_femoris_r` | Rectus femoris | 股直肌 | 股四头肌 | `muscles` |
| 臀腿 | `vastus_lateralis_l` / `vastus_lateralis_r` | Vastus lateralis | 股外侧肌 | 股四头外侧 | `muscles` |
| 臀腿 | `vastus_medialis_l` / `vastus_medialis_r` | Vastus medialis | 股内侧肌 | 股四头内侧 | `muscles` |
| 臀腿 | `vastus_intermedius_l` / `vastus_intermedius_r` | Vastus intermedius | 股中间肌 | 股四头深层 | `muscles` |
| 臀腿 | `adductor_magnus_l` / `adductor_magnus_r` | Adductor magnus | 大收肌 | 大腿内侧 | `muscles` |
| 臀腿 | `biceps_femoris_long_l` / `biceps_femoris_long_r` | Biceps femoris, long head | 股二头肌长头 | 腿后侧 | `muscles` |
| 臀腿 | `semitendinosus_l` / `semitendinosus_r` | Semitendinosus | 半腱肌 | 腿后侧 | `muscles` |
| 臀腿 | `semimembranosus_l` / `semimembranosus_r` | Semimembranosus | 半膜肌 | 腿后侧 | `muscles` |
| 臀腿 | `biceps_femoris_short_l` / `biceps_femoris_short_r` | Biceps femoris, short head | 股二头肌短头 | 腿后侧 | `muscles` |
| 臀腿 | `gastrocnemius_medial_l` / `gastrocnemius_medial_r` | Gastrocnemius, medial head | 腓肠肌内侧头 | 小腿肚内侧 | `muscles` |
| 臀腿 | `gastrocnemius_lateral_l` / `gastrocnemius_lateral_r` | Gastrocnemius, lateral head | 腓肠肌外侧头 | 小腿肚外侧 | `muscles` |
| 臀腿 | `soleus_l` / `soleus_r` | Soleus | 比目鱼肌 | 小腿深层 | `muscles` |
| 臀腿 | `tibialis_anterior_l` / `tibialis_anterior_r` | Tibialis anterior | 胫骨前肌 | 小腿前侧 | `muscles` |

## 动作文件与 Hold

| Clip | 时长 / 帧率 / 帧数 | 源关键点 | 已编译接触事件 | 本地数据文件 |
| --- | --- | --- | --- | --- |
| `chin_up` | 5.5 s / 30 / 166 | 13，悬垂 → 顶部 → 悬垂 | 双掌对杠轴线 | `human-muscle-rig.clip.chin_up.json.deflate` |
| `push_up` | 3.3 s / 30 / 100 | 6，直臂撑 → 底部 → 直臂撑 | 双掌平面，双足平面再 pin | `human-muscle-rig.clip.push_up.json.deflate` |
| `squat` | 3.8 s / 30 / 115 | 9，站立 → 蹲底 → 站立 | 双足跟与前脚掌地面平面 | `human-muscle-rig.clip.squat.json.deflate` |

主 JSON 的 clips 是按 name 标识的数组，含 duration、fps、frames、loop、usdStart、usdEnd、usdFile、dataFile，并按需带 setup、holds 和 use。上表三条均可循环。三个本地 .json.deflate 经 Python zlib 以 wbits = −15 解压，含 rotations（关节名到逐帧四元数数组）、rootTranslation（逐帧三元向量）、holds 及播放元数据。每条轨道与 frames 对齐。主 JSON 的静态 poses 则按 pose 名索引，含单一 rootTranslation、rotations，可附 setup、hold、use。

**动作源 poses** 以名称为键，姿态可含 angles（关节名 → DOF → 度数）、hold、setup、reach 和布尔 step。比如 chin_up_hang 通过 hold.palm = {prop: "bar"}、setup 与角度描述悬垂。plank 的源约束是双掌与前脚掌触地，对应直臂俯卧撑的顶部姿态。

**动作源 clips** 以名称为键，条目含 loop、checkAt（秒）、keys、use、effort，chin_up 另有 setup。keys 的基础字段为 time（秒）和 pose（引用 poses 的名称），实测还可带 pass、reach、hold、letGo。reach 可见无侧别的关节基名，例如 upper_arm。上述字段应在导入时保留，以便与上游结果对照。

**肌肉 use 和 effort**。源 clip.use 是 drives、assists、holds 到「肌肉基名或侧别结构 ID → 权重」的映射，权重为 0–1。主 JSON 的编译 use 可见已展开的结构 ID。源 clip.effort 是「肌肉键 → 数值数组」，三条所读数组的数值合计范围 4–100。chin_up、push_up、squat 各有 56、34、39 个采样，数量与 0.1 s 等距采样含首尾一致，源字段未显式声明采样率。它们分别对应 166、100、115 个动画帧，时间轴需独立采样。三个压缩帧载荷均单独存运动数据，主 JSON 的这三条 clip 索引亦未内嵌 effort。肌肉角色和数值用于上游可视化，资料没有提供可将其直接换算成 EMG、人体肌力或器械阻力的标定。项目的 stretched 可结合独立伸长测量，资产的 stretch.threshold = 1.045、stretch.full = 1.2。

**接触 hold 与肌肉 use.holds 使用各自的数据结构**。源 pose.hold 和 clip.keys[].hold 是「锚点 → 约束」，如 palm → {prop: "bar"}、flat_palm → {prop: "floor"}、ball → {pin: true}。其他源姿态还出现 at、face、anchor、swing 和 tilt。烘焙 clip.holds 是按序保存的 [{time, hold}] 事件，侧别展开后使用主资产 anchors 的具体键。约束值实见 plane（prop、point、normal）、line（prop、point、axis）、pin，以及 pose 中的 point（prop、point、可选 tilt）和 body（anchor）。push_up 在 0 s 先有双足 plane，再有双足 pin，保持事件原序可保留这一变更。floor 平面样本原点 [0, 0, 0]、法向 [0, 1, 0]。bar 的 line 仅描述轴线，固定握距或禁止沿杠滑动还需要保存每只手的轴向位置。

**单杠 pullup_bar**。主 JSON 的 setup 含 files 和 props，源 motion 的同名 setup 含 props。props 中 bar 为钢制 cylinder，中心 [0, 2.3, 0]、沿 x 轴、半径 0.014 m、长度 1.2 m。两根竖杆 post_r / post_l 沿 y 轴，中心 x = −0.64 / +0.64 m，高度中心 y = 1.195 m，半径 0.0375 m、长 2.39 m。collar_r / collar_l 位于同侧 x、y = 2.3 m，半径 0.044 m、长 0.06 m。对应手锚 palm_r / palm_l，编译接触线的 axis 为 [1, 0, 0]。运行时可加载本地 human-muscle-rig.setup.pullup_bar.glb。
