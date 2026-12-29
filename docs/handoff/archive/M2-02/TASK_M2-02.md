# 任务书 TASK_M2-02

- **任务 / 里程碑**：`M2-02` / `M2`（依赖：`M2-01` 已通过 `133a133`，规范更新提交 `13534d4`）
- **角色与基线**：owner=`Antigravity (Gemini)`（前端/3D/数据/测试端到端）+ `Codex (GPT)`（循证档案 `docs/research/EXERCISES_AUTHORITY_DOSSIER.md` 写入与独立只读 `high` 审查）｜baseCommit=`13534d4`｜threadId=`见 ACTIVE_TASK.md`
- **最小读入范围**：`docs/SPEC.md`、`docs/DEFECTS.md`、`docs/active/SESSION_HANDOFF.md`、`src/types/exercise.ts`、`src/data/exercises.ts`、`src/three/RigStage.ts`、`src/three/muscleMetrics.ts`、`src/App.tsx`、`src/styles/app.css`、`tests/rigAssets.test.ts`、`tests/muscleMetrics.test.ts`

## 1. 目标与不做

- **目标**：
  1. 沉淀 `docs/research/EXERCISES_AUTHORITY_DOSSIER.md`，覆盖全部 8 条上游动态 Clip + 高脚杯深蹲的权威循证出处、关节角度基准、卷腹手位依据与多错姿判据，并完整列出上游 29/29 编译 Pose 的归属与展示方式。
  2. 上架本地 GLB 剩余 3 条动态 Clip（`side_bend`、`pike_push_up`、`handstand_push_up`），达成 8/8 上游动态 Clip 全上架（连同高脚杯深蹲共 9 个动态动作），同时上架 7 个独立静力/拉伸 Pose（`wall_sit`、`plank`、`glute_bridge`、`deep_lunge`、`doorway_stretch`、`overhead_triceps_stretch`、`half_kneeling_stretch`）并补齐精准程序化 `wall`/`doorway` 场景道具。
  3. 落地新角色配色（深猩红 `#A51C3C` 主力 / 蓝 `#347FBE` 协同稳定 / 暖黄 `#D9AB3D` 少量参与，在线性 RGB 空间与 `#A6ABB3` 混合）+ 独立紫罗兰 `#8052B7`「看发力 / 看拉伸」视图切换；右栏每动作默认展示 5–6 组大白话核心肌群 + 一键「展开全部」露出全部上游追踪肌群并支持点击高亮定位 3D 肌肉。
  4. 修复「解剖术语」工具栏按钮：开启后在 3D 视口直接叠加关键肌群的真 3D 指示引脚（SVG 引线 + 浮动解剖标签）并同步右栏解剖名；补充卷腹指尖轻触耳侧/抱胸/忌拽后脑勺三语说明。
  5. 契约升级 `mistakes: MistakeVariant[]`，切入常见错误模式后在视口上方并排展示该动作全部常见错误芯片，覆盖全部 9 个动态动作（其中深蹲、高脚杯、俯卧撑配 3 条，反握引体、卷腹、开合跳、侧屈、折刀俯卧撑、倒立撑各配 2 条）及 7 个独立静力/拉伸姿态的经典错姿，并全部过 59 关节生理限位测试。
- **不做**：
  - 本阶段不做离线固定 Clip JSON 烘焙管线、不重做高脚杯握姿、不做运动热气粒子特效（均归 M2-03）；
  - 不上架未经过正侧面核验的居家杠铃/单手或双手哑铃/臂力棒动作（均归 M2-04）。

## 2. 允许修改路径（`allowedPaths`）

- `docs/active/`
- `docs/research/EXERCISES_AUTHORITY_DOSSIER.md`
- `docs/DEFECTS.md`
- `docs/README.md`
- `src/types/exercise.ts`
- `src/data/exercises.ts`
- `src/three/RigStage.ts`
- `src/three/muscleMetrics.ts`
- `src/App.tsx`
- `src/styles/app.css`
- `tests/muscleMetrics.test.ts`
- `tests/rigAssets.test.ts`

## 3. 前置决策（契约影响）

- **选型与契约影响**：升级 `src/types/exercise.ts`：`MuscleRole` 增 `"minor"`；新增 `HeatViewMode`、`"barbell"` 器械枚举与 `DumbbellGripType`；`PropType` 增 `"wall" | "doorway"`；`EffortSource` 增 `"upstream_pose_use"`；`ExerciseMotionSpec` 增 `kind: "static_pose"` 并将 `mistakeOffsets`/`mistakeRiskJoints` 升级为 `mistakes: MistakeVariant[]`；新增 `TrackedMuscleDetail` 与 `AnatomyCalloutPin` 接口。所有受影响文件同步更新并由 `pnpm typecheck` + `pnpm test` 全覆盖。
- **高风险/不可逆操作与回滚**：无。
- **授权状态**：`APPROVED`（已在 `docs/SPEC.md` 及 M2-02~04 计划中获用户确认并通过 GPT Preflight）。

## 4. 验收与验证

- **工程门禁**：`pnpm typecheck`、`pnpm test`（覆盖 9 个动态动作全错姿 24 帧 × 59 有限位关节 0 越限、7 个独立 Pose 接触与限位、16 个动作 × 6 容器 × 正侧面取景投影 0 裁切、线性 RGB 配色混合与多词筛选）、`pnpm build`。
- **宿主真机自审（Level 1）**：桌面（`1280×800`）与窄屏（`390×844`）真实浏览器验证 8/8 动态 Clip + 高脚杯 + 7 独立 Pose 的正侧面整周期画面、全错姿芯片切换与风险圈/口令同步、「解剖术语」3D 引脚可见性、看发力/看拉伸切换、右栏 5–6 组 + 展开全部点击 3D 定位、卷腹手位文案、三语/空态/重置。
- **独立只读审查（Level 2）**：新开 Codex `high` 只读线程核查 diff 与实拍证据至 `PASS`，随后共审更新 `docs/DEFECTS.md` 类别 3 改后对照数据并归档收口。
