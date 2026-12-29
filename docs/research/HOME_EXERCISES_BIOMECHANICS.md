# 首批 12 个居家动作生物力学映射

动作范围取自 [SPEC 第 3 节](../SPEC.md#3-mvp-首批动作规划居家四类共-12-个高频动作)。资产事实见 [HMR 资产索引](HMR_ASSET_MAP.md)。节拍、难度、观察视角、肌肉分工和项目参考角是 M0 动画制作建议。肌肉角色随阶段变化，stretched 表示典型相对拉长，可与离心制动同时出现；这些角色用于教学着色，实测肌肉激活量与个体耐受范围需要独立数据。

角度行用「预备 → 向心顶峰」，深蹲与俯卧撑另列离心底部。用 rig 自身 DOF 的度数，0° 表示资产中立，负值按该 DOF 的轴计算。上臂的单个 DOF 与实际大臂相对躯干或世界的夹角并非一一对应。双侧行对左右各用相同数值与各自轴。root 的整体朝向由接触求解，主资产未给 root 数值限位。参考端点完成单轴 limit 核对；实现时还需检查 jointRules、接触误差、碰撞、完整轨迹与左右镜像。错误变体的箭头表示相对于正确同相位的偏移方向，风险是受力提示。标为「保持」的通道在同次动作中限制漂移，允许接触求解作必要的小修正。

呼吸节拍统一写为「向心–顶峰–离心」，开始先吸气准备。器械阻力箭头与主动意图箭头分层画，长度按示意归一化。站姿动作约束双足跟和前脚掌接触地面，并保持重心投影与支撑区相容。握把用两端各自的手掌坐标系刚体绑定。

臂力棒示意以直杆中轴横跨左右为起点，曲率方向用弹簧中点相对「两握端连线」的偏移描述。双手对握端施加相反方向的弯矩，弹簧在每一端施加使杆回直的反向恢复力矩。合拢的手距与弯曲平面共同决定形变，手距本身无法确定弧形朝向。用设备许可的弯曲方向和轻阻力，在开始前按器械说明将两侧防脱绳分别套在手腕并确认牢固，检查手柄、弹簧与防脱绳，维持握把与前臂受力线对齐。动画不给定牛顿、牛顿米或安全极限。回程持续握紧并缓慢制动。

三项单杠动作使用左右掌锚约束到固定杠位并锁定各自沿杠坐标及抓握方向，起跳或上杠过程另处理。居家实际操作先检查安装、承重和防滑。肩胛在可控悬垂与拉起之间自然活动，顶部以胸口靠近杠和颈部中立为视觉提示。

## 哑铃二头弯举

**基础元数据**　`dumbbell_bicep_curl` · Dumbbell Bicep Curl · 哑铃 · 入门 · 45°斜侧 · 自建

**动作分期与呼吸**　预备站稳、掌心向前并吸气 → 2 s 呼气屈肘，拳沿弧线上行 → 1 s 顶峰保持肘位置 → 3 s 吸气下放。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 肱二头肌长头（`biceps_brachii_long_l` / `biceps_brachii_long_r`）、肱二头肌短头（`biceps_brachii_short_l` / `biceps_brachii_short_r`）、肱肌（`brachialis_l` / `brachialis_r`）
- `assists`（协同肌） · 肱桡肌（`brachioradialis_l` / `brachioradialis_r`）、旋后肌（`supinator_l` / `supinator_r`）
- `holds`（稳定肌） · 指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、桡侧腕长伸肌（`extensor_carpi_radialis_longus_l` / `extensor_carpi_radialis_longus_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）
- `stretched`（典型拉伸肌） · 肱二头肌长头（`biceps_brachii_long_l` / `biceps_brachii_long_r`）、肱二头肌短头（`biceps_brachii_short_l` / `biceps_brachii_short_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 0 | 0 |
| `forearm_l.flexion` / `forearm_r.flexion` | 8 | 125 |
| `radius_l.supination` / `radius_r.supination` | -10 | -5 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |
| `hand_l.deviation` / `hand_r.deviation` | 0 | 0 |
| `spine_02.flexion` | 0 | 0 |

上臂贴近体侧，腰椎和骨盆保持中立。

**力学与 3D 提示**　重力竖直向下。发力沿前臂屈肘切线箭头，哑铃中心绕肘走弧线；前臂近水平时重力对肘的力臂较长。

**典型错误代偿**

- **抬肘追重量**。`upper_arm_l.flexion` / `upper_arm_r.flexion` ↑，肩前侧及肱二头肌长头腱负荷增加。口令「肘留在肋旁」。
- **甩腰**。`spine_02.flexion` ↓，腰椎伸展负荷增加。口令「肋骨收住，慢慢举」。


## 哑铃侧平举

**基础元数据**　`dumbbell_lateral_raise` · Dumbbell Lateral Raise · 哑铃 · 入门 · 45°斜侧 · 自建

**动作分期与呼吸**　预备立稳并吸气 → 2 s 呼气沿肩胛平面抬肘，手臂在额状面前约 30° → 1 s 稳在肩高附近或更低 → 3 s 吸气缓降。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 三角肌中部（`deltoid_lateral_l` / `deltoid_lateral_r`）
- `assists`（协同肌） · 冈上肌（`supraspinatus_l` / `supraspinatus_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）、前锯肌（`serratus_anterior_l` / `serratus_anterior_r`）、斜方肌下部（`trapezius_lower_l` / `trapezius_lower_r`）
- `holds`（稳定肌） · 冈下肌（`infraspinatus_l` / `infraspinatus_r`）、肩胛下肌（`subscapularis_l` / `subscapularis_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）
- `stretched`（典型拉伸肌） · 三角肌中部（`deltoid_lateral_l` / `deltoid_lateral_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 5 | 60 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 5 | 32 |
| `forearm_l.flexion` / `forearm_r.flexion` | 15 | 15 |
| `scapula_l.upward` / `scapula_r.upward` | 0 | 8 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |
| `hand_l.deviation` / `hand_r.deviation` | 0 | 0 |

骨盆保持水平、肘维持微屈。肩胛允许上回旋，显式肩胛角与肩带驱动合成后核对世界轨迹和实际肩高。

**力学与 3D 提示**　重力竖直向下，哑铃描画斜外上行弧；主动箭头沿弧线外上，力臂随手离身体中线增大。

**典型错误代偿**

- **耸肩抢先**。`shoulder_l.elevation` / `shoulder_r.elevation` ↑、`scapula_l.elevation` / `scapula_r.elevation` ↑，颈肩区域负荷集中。口令「把肘向外送，脖子留长」。


## 俯身单臂/双臂哑铃划船

**基础元数据**　`bent_over_dumbbell_row` · Bent-Over Dumbbell Row · 哑铃 · 中级 · 45°斜侧 · 自建

**动作分期与呼吸**　预备髋铰链、哑铃垂在肩下并吸气 → 2 s 呼气把肘拉向髋侧 → 1 s 顶峰停顿 → 3 s 吸气伸肘并让肩胛受控前移。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、菱形肌群（`rhomboids_l` / `rhomboids_r`）
- `assists`（协同肌） · 斜方肌中部（`trapezius_middle_l` / `trapezius_middle_r`）、大圆肌（`teres_major_l` / `teres_major_r`）、三角肌后部（`deltoid_posterior_l` / `deltoid_posterior_r`）、肱肌（`brachialis_l` / `brachialis_r`）
- `holds`（稳定肌） · 竖脊肌（`erector_spinae_l` / `erector_spinae_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）、臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）、指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）
- `stretched`（典型拉伸肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、菱形肌群（`rhomboids_l` / `rhomboids_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `thigh_l.flexion` / `thigh_r.flexion` | 50 | 50 |
| `shin_l.flexion` / `shin_r.flexion` | 22 | 22 |
| `spine_02.flexion` | 0 | 0 |
| `spine_03.rotation` | 0 | 0 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 45 | -8 |
| `forearm_l.flexion` / `forearm_r.flexion` | 10 | 95 |
| `scapula_l.protraction` / `scapula_r.protraction` | 8 | -10 |
| `radius_l.supination` / `radius_r.supination` | -75 | -75 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |

双臂版两侧同步。单臂版仅工作侧采用上肢轨迹及主导、协同、拉伸标记，躯干与腿仍双侧稳定，握力稳定肌仅标持铃侧。空手侧可支撑稳固台面，固定支撑掌的位置，按台面高度求解其上肢。

**力学与 3D 提示**　重力竖直向下，手从肩下沿近躯干弧线向后上、朝同侧髋移动。显示肩伸力矩及哑铃重量，到顶保持躯干与骨盆朝向。

**典型错误代偿**

- **转体拉铃**。`spine_03.rotation` 偏离 0，朝持铃侧抬肩时右侧持铃趋正、左侧趋负，腰胸交界受扭。口令「两边肋骨始终朝地」。


## 哑铃高脚杯深蹲

**基础元数据**　`dumbbell_goblet_squat` · Dumbbell Goblet Squat · 哑铃 · 入门 · 45°斜侧 · 微调上游 `squat` 的下肢与地面约束，重做托铃上肢与深度

**动作分期与呼吸**　站姿抱铃吸气并用 3 s 下蹲至可控底部 → 2 s 呼气蹬地站起 → 1 s 站直稳定 → 3 s 吸气下蹲进入下一次。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）、股外侧肌（`vastus_lateralis_l` / `vastus_lateralis_r`）、股内侧肌（`vastus_medialis_l` / `vastus_medialis_r`）、股中间肌（`vastus_intermedius_l` / `vastus_intermedius_r`）
- `assists`（协同肌） · 股直肌（`rectus_femoris_l` / `rectus_femoris_r`）、大收肌（`adductor_magnus_l` / `adductor_magnus_r`）
- `holds`（稳定肌） · 臀中肌（`gluteus_medius_l` / `gluteus_medius_r`）、竖脊肌（`erector_spinae_l` / `erector_spinae_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）、肱肌（`brachialis_l` / `brachialis_r`）
- `stretched`（典型拉伸肌） · 臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）、股外侧肌（`vastus_lateralis_l` / `vastus_lateralis_r`）、比目鱼肌（`soleus_l` / `soleus_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `thigh_l.flexion` / `thigh_r.flexion` | 90 | 5 |
| `thigh_l.abduction` / `thigh_r.abduction` | 14 | 8 |
| `thigh_l.rotation` / `thigh_r.rotation` | 10 | 8 |
| `shin_l.flexion` / `shin_r.flexion` | 95 | 5 |
| `foot_l.dorsiflexion` / `foot_r.dorsiflexion` | 18 | 3 |
| `spine_01.flexion` | 0 | 0 |
| `pelvis.flexion` | 0 | 0 |
| `forearm_l.flexion` / `forearm_r.flexion` | 105 | 105 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 25 | 25 |

此表预备列为首趟下蹲后的离心底部，顶峰列也用于开场站姿。双足跟 `heel_l` / `heel_r` 与前脚掌 `ball_l` / `ball_r` 保持接地。

**力学与 3D 提示**　离心底部参考 `thigh_l.flexion` / `thigh_r.flexion` 90°、`thigh_l.abduction` / `thigh_r.abduction` 14°、`thigh_l.rotation` / `thigh_r.rotation` 10°、`shin_l.flexion` / `shin_r.flexion` 95°、`foot_l.dorsiflexion` / `foot_r.dorsiflexion` 18°。双足跟（`heel_l` / `heel_r`）与前脚掌（`ball_l` / `ball_r`）保持地面接触，膝盖沿脚尖方向运动，哑铃重力垂直向下，发力矢量经足中向上推起。骨盆相对躯干保持中立，整体前倾由根朝向和接触求解。

**典型错误代偿**

- **膝内扣**。`thigh_l.abduction` / `thigh_r.abduction` ↓ 且 `thigh_l.rotation` / `thigh_r.rotation` 朝内旋、数值下降，膝前和内侧组织受力增加。口令「膝盖朝脚尖」。
- **蹲底骨盆眨眼**。`pelvis.flexion` ↓ 并伴 `spine_01.flexion` ↑，腰椎在负荷下屈曲。口令「深度停在腰背形状开始改变之前」。


## 胸前正握下压弯折

**基础元数据**　`power_twister_chest_press` · Chest Press Power Twister · 臂力棒 · 中级 · 45°斜侧 · 自建

**动作分期与呼吸**　预备在胸前横握并吸气，保留肘弯 → 2 s 呼气让握端向下、向中线合拢 → 1 s 在可控弯幅停留 → 4 s 吸气抗回弹、双手等速分开。节拍 2-1-4。

**肌肉映射**

- `drives`（主导肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、胸大肌锁骨部（`pectoralis_major_clavicular_l` / `pectoralis_major_clavicular_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）
- `assists`（协同肌） · 肱三头肌外侧头（`triceps_lateral_l` / `triceps_lateral_r`）、前锯肌（`serratus_anterior_l` / `serratus_anterior_r`）
- `holds`（稳定肌） · 指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、桡侧腕长伸肌（`extensor_carpi_radialis_longus_l` / `extensor_carpi_radialis_longus_r`）、桡侧腕屈肌（`flexor_carpi_radialis_l` / `flexor_carpi_radialis_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）
- `stretched`（典型拉伸肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.horizontal` / `upper_arm_r.horizontal` | 8 | 35 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 42 | 27 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 30 | 18 |
| `forearm_l.flexion` / `forearm_r.flexion` | 78 | 58 |
| `radius_l.supination` / `radius_r.supination` | -140 | -140 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |
| `hand_l.deviation` / `hand_r.deviation` | 0 | 0 |
| `scapula_l.elevation` / `scapula_r.elevation` | 0 | -3 |

双掌 `palm_l` / `palm_r` 分别绑握端。正握由手柄姿态与前臂旋前对齐，腕屈伸和偏移保持近中立。脚底固定，躯干直立。

**力学与 3D 提示**　握端向下（−Y）且相向移动，中间弹簧相对握端弦向上（+Y）拱起，保持器械位于胸前并留出脸部间距。沿同一平面画镜像手端弧线，主动切向箭头向下、向内。恢复力矩试图打开双端，回程沿相反弧减速。两侧防脱绳分别套腕，松手或突然泄力会让握柄外上弹回。

**典型错误代偿**

- **腕撑不住向后折**。`hand_l.flexion` / `hand_r.flexion` ↓、`hand_l.deviation` / `hand_r.deviation` 偏离 0，腕背和前臂肌腱负荷集中。口令「拳面跟前臂一条线，减小阻力」。
- **耸肩压棒**。`shoulder_l.elevation` / `shoulder_r.elevation` ↑，颈肩受力集中。口令「脖子留长，用双手同速合拢」。


## 胸前反握内收弯折

**基础元数据**　`power_twister_reverse_grip_chest_squeeze` · Reverse-Grip Chest Squeeze · 臂力棒 · 中级 · 正面 · 自建

**动作分期与呼吸**　预备掌心朝上、肘微屈并吸气 → 2 s 呼气内收双上臂，双握端向内略抬 → 1 s 胸前停顿 → 4 s 吸气缓慢打开。节拍 2-1-4。

**肌肉映射**

- `drives`（主导肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、胸大肌锁骨部（`pectoralis_major_clavicular_l` / `pectoralis_major_clavicular_r`）
- `assists`（协同肌） · 肱二头肌长头（`biceps_brachii_long_l` / `biceps_brachii_long_r`）、肱二头肌短头（`biceps_brachii_short_l` / `biceps_brachii_short_r`）、喙肱肌（`coracobrachialis_l` / `coracobrachialis_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）
- `holds`（稳定肌） · 旋后肌（`supinator_l` / `supinator_r`）、冈下肌（`infraspinatus_l` / `infraspinatus_r`）、指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、桡侧腕长伸肌（`extensor_carpi_radialis_longus_l` / `extensor_carpi_radialis_longus_r`）
- `stretched`（典型拉伸肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.horizontal` / `upper_arm_r.horizontal` | 0 | 38 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 30 | 38 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 23 | 17 |
| `upper_arm_l.rotation` / `upper_arm_r.rotation` | 18 | 18 |
| `forearm_l.flexion` / `forearm_r.flexion` | 72 | 94 |
| `radius_l.supination` / `radius_r.supination` | -12 | -5 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |
| `hand_l.deviation` / `hand_r.deviation` | 0 | 0 |

双掌 `palm_l` / `palm_r` 分别绑握端。前臂旋后，上臂保持轻微外旋，肩前侧有不适时缩小幅度。胸大肌整体按实际分部着色，「胸肌内侧」用文字指示。

**力学与 3D 提示**　此版本选用厂家允许的胸前向上合拢方案，握端相向并略向上（+Y），弹簧中点相对握端弦向下（−Y）偏移。把两手和弹簧留在躯干前方，回弹路径避开脸部。合拢时双端施加反向弯矩，恢复力矩促使握端分开并回落。两侧防脱绳分别套腕，回程维持握持与手腕中立，避免一侧先放导致握柄甩转。

**典型错误代偿**

- **反握变成屈腕硬掰**。`hand_l.flexion` / `hand_r.flexion` ↑，腕掌侧和屈腕肌腱承受集中负荷。口令「掌心托住握把，手腕拉直」。
- **含胸向前顶**。`spine_05.flexion` ↑、`scapula_l.protraction` / `scapula_r.protraction` 过度 ↑，肩前侧受力增加。口令「胸廓稳住，让上臂彼此靠近」。


## 颈后/头顶下拉弯折

**基础元数据**　`power_twister_overhead_pull` · Overhead/Behind-Neck Power Twister · 臂力棒 · 高级 · 45°斜侧 · 自建，默认头顶略前

**动作分期与呼吸**　预备双手置于头顶略前、保留肘屈并吸气 → 2 s 呼气小幅将握端向外侧肩方向下拉并收近 → 1 s 顶峰停顿 → 4 s 吸气受控回到头顶。节拍 2-1-4。

**肌肉映射**

- `drives`（主导肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、肱三头肌长头（`triceps_long_l` / `triceps_long_r`）、三角肌后部（`deltoid_posterior_l` / `deltoid_posterior_r`）
- `assists`（协同肌） · 大圆肌（`teres_major_l` / `teres_major_r`）、肱三头肌外侧头（`triceps_lateral_l` / `triceps_lateral_r`）、斜方肌下部（`trapezius_lower_l` / `trapezius_lower_r`）
- `holds`（稳定肌） · 冈下肌（`infraspinatus_l` / `infraspinatus_r`）、肩胛下肌（`subscapularis_l` / `subscapularis_r`）、腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）、指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、桡侧腕长伸肌（`extensor_carpi_radialis_longus_l` / `extensor_carpi_radialis_longus_r`）
- `stretched`（典型拉伸肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、大圆肌（`teres_major_l` / `teres_major_r`）、肱三头肌长头（`triceps_long_l` / `triceps_long_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 137 | 108 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 22 | 24 |
| `forearm_l.flexion` / `forearm_r.flexion` | 74 | 61 |
| `radius_l.supination` / `radius_r.supination` | -115 | -115 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |
| `hand_l.deviation` / `hand_r.deviation` | 0 | 0 |
| `spine_02.flexion` | 0 | 0 |
| `neck_02.flexion` | 0 | 0 |

双掌 `palm_l` / `palm_r` 绑握端，胸廓与骨盆相叠，颈部中立。头顶略前是默认演示。颈后位置需要较大抬臂与外旋、且握柄回弹经过头颈附近，作为风险对照。肩部不能无痛稳定抬臂时省略。

**力学与 3D 提示**　握端下拉（−Y）并小幅向中线，弹簧中点相对握端弦向上（+Y）拱起，器械整体保持在头顶略前的空间。用两条下内侧短弧画主动轨迹，用反向打开力矩表示回弹。双侧防脱绳分别套腕，保持腕中立和双手同步，避免快速恢复时握把向头面扫过，也避免弹簧碰头颈。

**典型错误代偿**

- **挺腰换抬臂**。`spine_02.flexion` ↓，腰椎后方受力上升。口令「肋骨叠在骨盆上，缩小幅度」。
- **低头让棒穿过颈后**。`neck_02.flexion` ↑，高举时头颈接近回弹路径，肩前侧也可能被迫承载。口令「把杆移回头顶略前，头别躲杆」。


## 标准正握引体向上

**基础元数据**　`standard_pull_up` · Standard Pull-Up · 单杠 · 高级 · 45°斜侧 · 微调上游 `chin_up` 的身体升降与杠约束，重做正握上肢

**动作分期与呼吸**　预备正握稳定悬垂、吸气 → 2 s 呼气，肩胛先启动，再向下拉肘 → 1 s 胸口靠近杠、下巴自然越杠 → 3 s 吸气回到可控悬垂。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、斜方肌下部（`trapezius_lower_l` / `trapezius_lower_r`）、肱肌（`brachialis_l` / `brachialis_r`）
- `assists`（协同肌） · 斜方肌中部（`trapezius_middle_l` / `trapezius_middle_r`）、菱形肌群（`rhomboids_l` / `rhomboids_r`）、大圆肌（`teres_major_l` / `teres_major_r`）、肱桡肌（`brachioradialis_l` / `brachioradialis_r`）
- `holds`（稳定肌） · 指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）、臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）
- `stretched`（典型拉伸肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、大圆肌（`teres_major_l` / `teres_major_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 155 | 30 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 14 | 15 |
| `forearm_l.flexion` / `forearm_r.flexion` | 5 | 123 |
| `radius_l.supination` / `radius_r.supination` | -140 | -140 |
| `scapula_l.elevation` / `scapula_r.elevation` | 2 | -7 |
| `scapula_l.protraction` / `scapula_r.protraction` | 0 | -8 |
| `thigh_l.flexion` / `thigh_r.flexion` | 8 | 8 |
| `neck_02.flexion` | 0 | 0 |

双掌 `palm_l` / `palm_r` 固定同一杠上略宽于肩的左右点。重算肩旋转、前臂旋前和腕姿态以满足抓握朝向。骨盆与腿控制摆动。

**力学与 3D 提示**　重力向下，双手对杠施力向下，杠对人体反力向上。显示胸骨或身体重心近竖直上升并小幅靠杠的轨迹，双掌轨迹为固定点。

**典型错误代偿**

- **蹬腿摆荡**。`thigh_l.flexion` / `thigh_r.flexion` ↑ 后快速 ↓，伴 `spine_02.flexion` ↓，肩肘在回摆时承受峰值拉力。口令「腿先稳住，肘往下拉」。
- **仰头够杠**。`neck_02.flexion` ↓，颈后侧受力集中。口令「眼睛看前，胸口找杠」。


## 反握引体向上

**基础元数据**　`chin_up` · Chin-Up · 单杠 · 中级 · 45°斜侧 · 可直接复用上游 `chin_up` 的姿态，节拍可重定时

**动作分期与呼吸**　预备肩宽反握、稳定悬垂并吸气 → 2 s 呼气拉肘向下、屈肘抬身 → 1 s 到顶稳住 → 3 s 吸气慢放。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、肱二头肌长头（`biceps_brachii_long_l` / `biceps_brachii_long_r`）、肱二头肌短头（`biceps_brachii_short_l` / `biceps_brachii_short_r`）、肱肌（`brachialis_l` / `brachialis_r`）
- `assists`（协同肌） · 大圆肌（`teres_major_l` / `teres_major_r`）、斜方肌下部（`trapezius_lower_l` / `trapezius_lower_r`）、菱形肌群（`rhomboids_l` / `rhomboids_r`）
- `holds`（稳定肌） · 指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）、臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）
- `stretched`（典型拉伸肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、肱二头肌长头（`biceps_brachii_long_l` / `biceps_brachii_long_r`）、肱二头肌短头（`biceps_brachii_short_l` / `biceps_brachii_short_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 167.8 | 24.6 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | -3.5 | -6.4 |
| `forearm_l.flexion` / `forearm_r.flexion` | 3.7 | 131.8 |
| `radius_l.supination` / `radius_r.supination` | -6.5 | 8.9 |
| `hand_l.flexion` / `hand_r.flexion` | -2.5 | -6.8 |
| `scapula_l.elevation` / `scapula_r.elevation` | 0.2 | -9 |
| `scapula_l.protraction` / `scapula_r.protraction` | -0.5 | -12 |

上述取自源 `chin_up_hang` 与 `chin_up_top`。双掌 `palm_l` / `palm_r` 固定在杠上，保留旋后握持。可按个人腕肘活动度调整。背阔肌下部只作为发力讲解位置。

**力学与 3D 提示**　身体重量向下，手对杠拉力向下、杠对身向上。胸骨小幅向杠内收再上升，重心近垂直升降，双手沿杠轴的坐标保持。

**典型错误代偿**

- **一侧抢先**。先发力侧的 `forearm_l.flexion` / `forearm_r.flexion` ↑ 更早，`spine_03.rotation` 偏离 0，先拉侧肘和肩受力集中。口令「两肘一起向下」。


## 悬垂举腿 / 屈膝提腿

**基础元数据**　`hanging_knee_leg_raise` · Hanging Knee / Leg Raise · 单杠 · 中级（屈膝）/ 高级（直腿） · 侧面 · 复用 `chin_up_hang` 作悬垂参考，自建轨迹

**动作分期与呼吸**　预备无摆动悬垂并吸气 → 2 s 呼气提膝或抬直腿，末段把骨盆向肋骨卷起 → 1 s 稳住 → 3 s 吸气展开骨盆并控制腿回垂。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 髂肌（`iliacus_l` / `iliacus_r`）、腰大肌（`psoas_major_l` / `psoas_major_r`）、腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）
- `assists`（协同肌） · 股直肌（`rectus_femoris_l` / `rectus_femoris_r`）、腹外斜肌（`external_oblique_l` / `external_oblique_r`）、腹内斜肌（`internal_oblique_l` / `internal_oblique_r`）
- `holds`（稳定肌） · 背阔肌（`latissimus_dorsi_l` / `latissimus_dorsi_r`）、斜方肌下部（`trapezius_lower_l` / `trapezius_lower_r`）、指深屈肌（`flexor_digitorum_profundus_l` / `flexor_digitorum_profundus_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）
- `stretched`（典型拉伸肌） · 股二头肌长头（`biceps_femoris_long_l` / `biceps_femoris_long_r`）、半腱肌（`semitendinosus_l` / `semitendinosus_r`）、半膜肌（`semimembranosus_l` / `semimembranosus_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 163 | 163 |
| `forearm_l.flexion` / `forearm_r.flexion` | 7 | 7 |
| `radius_l.supination` / `radius_r.supination` | -140 | -140 |
| `thigh_l.flexion` / `thigh_r.flexion` | 8 | 86 |
| `shin_l.flexion` / `shin_r.flexion` | 70 | 95 |
| `pelvis.flexion` | 0 | -10 |
| `spine_01.flexion` | 0 | 6 |

表为屈膝版，开始即维持适度屈膝。直腿版改 `shin_l.flexion` / `shin_r.flexion` 为 8° → 8°、`thigh_l.flexion` / `thigh_r.flexion` 为 8° → 72°，保留骨盆卷起但可缩小幅度。双掌 `palm_l` / `palm_r` 固定，肘角近似保持。表中腿后肌拉长主要用于直腿版，屈膝版减弱对应着色。

**力学与 3D 提示**　重力向下。髂肌与腰大肌抬起股骨，腹直肌在末段主导骨盆后倾。主动箭头先沿膝或踝绕髋的前上弧、末段再指骨盆卷向胸廓；屈膝缩短重力力臂，直腿加长。

**典型错误代偿**

- **摆腿无骨盆卷曲**。`thigh_l.flexion` / `thigh_r.flexion` 快速 ↑，`pelvis.flexion` 保持近 0 或 ↑，`spine_01.flexion` ↓ 时腰部与握持肩负荷增大。口令「停住摆动，最后把耻骨卷向肋骨」。


## 标准俯卧撑

**基础元数据**　`standard_push_up` · Standard Push-Up · 徒手 · 入门至中级 · 45°斜侧 · 可直接复用 `push_up` 支撑和运动节奏，按视效复核肘路

**动作分期与呼吸**　预备直臂撑并吸气，用 3 s 下到可控底部 → 2 s 呼气推地起身 → 1 s 顶端支撑并主动推地 → 3 s 吸气下放。节拍 2-1-3。

**肌肉映射**

- `drives`（主导肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、胸大肌锁骨部（`pectoralis_major_clavicular_l` / `pectoralis_major_clavicular_r`）、肱三头肌长头（`triceps_long_l` / `triceps_long_r`）、肱三头肌外侧头（`triceps_lateral_l` / `triceps_lateral_r`）、肱三头肌内侧头（`triceps_medial_l` / `triceps_medial_r`）
- `assists`（协同肌） · 三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）、前锯肌（`serratus_anterior_l` / `serratus_anterior_r`）
- `holds`（稳定肌） · 腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）、臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）
- `stretched`（典型拉伸肌） · 胸大肌胸肋部（`pectoralis_major_sternocostal_l` / `pectoralis_major_sternocostal_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `forearm_l.flexion` / `forearm_r.flexion` | 5 | 5 |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 65 | 65 |
| `upper_arm_l.abduction` / `upper_arm_r.abduction` | 7 | 7 |
| `scapula_l.protraction` / `scapula_r.protraction` | 7 | 7 |
| `radius_l.supination` / `radius_r.supination` | -145 | -145 |
| `hand_l.flexion` / `hand_r.flexion` | -88 | -88 |
| `spine_02.flexion` | 0 | 0 |

表为顶部预备与向心顶峰。离心底部参考 `forearm_l.flexion` / `forearm_r.flexion` 95°、`upper_arm_l.flexion` / `upper_arm_r.flexion` −10°、`upper_arm_l.abduction` / `upper_arm_r.abduction` 18°、`scapula_l.protraction` / `scapula_r.protraction` −8°、`hand_l.flexion` / `hand_r.flexion` −83°。双掌 `flat_palm_l` / `flat_palm_r` 与前脚掌 `ball_l` / `ball_r` 固定接地，用世界空间复核底部大臂相对躯干约 45°。

**力学与 3D 提示**　重力向下，手掌推地向下，地反力向上。掌和足位置固定，胸骨沿近垂直、略带前后分量的路径升降。身体从头到脚跟整体移动。

**典型错误代偿**

- **大臂横摆**。`upper_arm_l.abduction` / `upper_arm_r.abduction` ↑，大臂趋近与躯干垂直，肩前外侧受力上升。口令「肘朝斜后，大臂留约 45°」。
- **塌腰**。`spine_02.flexion` ↓ 且 `pelvis.flexion` ↑，腰椎后部受力上升。口令「夹臀收肋，胸和髋一起走」。


## 平板支撑

**基础元数据**　`forearm_plank` · Forearm Plank · 徒手 · 入门 · 侧面 · 上游 `plank` 可作直线体位参考，前臂支撑轨迹自建

**动作分期与呼吸**　预备前臂与前脚掌着地并吸气 → 2 s 呼气建立张力、推地与骨盆微后倾 → 保持 10–20 s 自然换气 → 2–3 s 受控放膝并卸力。主体为等长保持，后两段用来对应统一时间轴。

**肌肉映射**

- `drives`（主导肌） · 腹直肌（`rectus_abdominis_l` / `rectus_abdominis_r`）、腹横肌（`transversus_abdominis_l` / `transversus_abdominis_r`）
- `assists`（协同肌） · 腹外斜肌（`external_oblique_l` / `external_oblique_r`）、腹内斜肌（`internal_oblique_l` / `internal_oblique_r`）
- `holds`（稳定肌） · 前锯肌（`serratus_anterior_l` / `serratus_anterior_r`）、臀大肌（`gluteus_maximus_l` / `gluteus_maximus_r`）、三角肌前部（`deltoid_anterior_l` / `deltoid_anterior_r`）、脊柱深层肌群（多裂肌群）（`deep_spinal_muscles_l` / `deep_spinal_muscles_r`）
- `stretched`（典型拉伸肌） · 髂肌（`iliacus_l` / `iliacus_r`）、腰大肌（`psoas_major_l` / `psoas_major_r`）

**关键关节轨迹**

| 关节与 DOF | 预备（°） | 顶峰（°） |
| --- | ---: | ---: |
| `upper_arm_l.flexion` / `upper_arm_r.flexion` | 74 | 76 |
| `forearm_l.flexion` / `forearm_r.flexion` | 90 | 90 |
| `radius_l.supination` / `radius_r.supination` | -100 | -100 |
| `scapula_l.protraction` / `scapula_r.protraction` | 5 | 10 |
| `pelvis.flexion` | 0 | -5 |
| `spine_02.flexion` | 0 | 2 |
| `shin_l.flexion` / `shin_r.flexion` | 5 | 5 |
| `hand_l.flexion` / `hand_r.flexion` | 0 | 0 |

前臂锚 `forearm_l` / `forearm_r` 与前脚掌 `ball_l` / `ball_r` 接地，肩叠肘，接触求解需保证前臂后侧至肘的支撑段贴地。髋屈肌拉长仅作微后倾时的相对长度提示，强拉伸提示应以实测变形为准。

**力学与 3D 提示**　身体重量向下，前臂推地向下，地面反力向上。着地点静止，胸廓在主动推地时可轻微抬起，重心目标为近静止。

**典型错误代偿**

- **髋下沉**。`spine_02.flexion` ↓、`pelvis.flexion` ↑，腰椎后方受力上升。口令「轻夹臀，把腰拉长」。
- **肩胛下陷**。`scapula_l.protraction` / `scapula_r.protraction` ↓，肩带稳定负荷增加。口令「前臂把地板推远」。

## 生物力学参考

- 分期动作、抓握方式和肌肉角色以仓库规范及上游姿态为起点。臂力棒的具体弯折平面采用本页的可视化设定，实际方向和安全绳佩戴方式由所用器械的说明确定。 [SPEC](../SPEC.md) · [上游动作源](../../public/assets/human-muscle-rig/human-muscle-rig.motion.json)
