# 任务书 TASK_M2-03

- **任务 / 里程碑**：`M2-03` / `M2`（依赖：`M2-02` 已通过 `11dd500`）
- **角色与基线**：owner=`Antigravity (Gemini)`｜reviewer=`Codex (GPT)`｜baseCommit=`11dd500`｜threadId=`见 ACTIVE_TASK.md`
- **最小读入范围**：`docs/SPEC.md`、`docs/DEFECTS.md`、`docs/research/EXERCISES_AUTHORITY_DOSSIER.md`、`src/types/exercise.ts`、`src/three/RigStage.ts`、`src/data/exercises.ts`、`src/App.tsx`、`src/styles/app.css`、`tests/rigAssets.test.ts`

## 1. 目标与不做

- **目标**：
  1. 搭建离线固定 Clip JSON 烘焙脚本（`scripts/bake_m203_clips.mjs`）与 `RigStage` 播放器扩展（`kind: "baked_clip"`，支持 `duration`、`fps`、`frames`、`loop`、`rotations`、`rootTranslation`、`holds`、`propTracks`、`skeletonSha256` 校验与显式加载失败重试）。
  2. 用固定 Clip 管线按 Dan John 权威标准彻底重做 **高脚杯深蹲**（`public/assets/clips/goblet_squat.clip.json`）：单哑铃世界竖直紧贴胸前、双掌掌心向上托住上铃片底面、双肘自然朝下收紧；全烘焙帧 + 关键过渡加密插值通过 3 项独立几何断言（`0.000 mm` 无穿入、双掌面至上铃片底面 `< 8 mm`、铃轴偏离世界 `+Y ≤ 3°` 且左右掌心法线朝 `+Y` 偏差 `≤ 25°`），宿主补拍正侧面整周期 + 蹲底手部斜侧特写。
  3. 同管线补齐 **臀桥完整动态循环**（`public/assets/clips/glute_bridge.clip.json`）与 **前臂平板支撑静态保持**（`public/assets/clips/forearm_plank.clip.json`），全部过 59 关节硬限位与地面接触断言（`< 5 mm`）。
  4. 在 **徒手深蹲** 单动作试点落地 **“机器轰鸣感”运动热气特效**（`src/three/EffortSteamSystem.ts` + 顶栏 `运动热气` 一键开关）：单批次 GPU 粒子缓冲（`≤ 1` 额外 draw call、每帧零 JS 分配、深度测试开启），桌面（`1280×800`）与窄屏（`390×844`）同场景开关对照连续采 ≥ 120 帧验证 **p95 帧耗时增量 `≤ 1.0 ms`**，真机逐项验证 4 种退场条件（暂停/拖动、X 光透视、常见错误模式、`prefers-reduced-motion: reduce`）。
- **不做**：
  - 不在 M2-03 上架 M2-04 的 13 个居家哑铃/杠铃/单杠/臂力棒动作，也不将热气特效铺开至全部动作库（均归 M2-04）。

## 2. 允许修改路径（`allowedPaths`）

- `docs/active/`
- `docs/DEFECTS.md`
- `docs/research/EXERCISES_AUTHORITY_DOSSIER.md`
- `public/assets/clips/`
- `scripts/bake_m203_clips.mjs`
- `src/types/exercise.ts`
- `src/data/exercises.ts`
- `src/three/RigStage.ts`
- `src/three/EffortSteamSystem.ts`
- `src/App.tsx`
- `src/styles/app.css`
- `tests/muscleMetrics.test.ts`
- `tests/rigAssets.test.ts`

## 3. 前置决策（契约影响）

- **契约升级**：`ExerciseMotionSpec` 新增 `kind: "baked_clip"`（`clipUrl: string`、`mistakes: MistakeVariant[]`），并新增 `BakedClipData` 类型与 `steamPilot?: boolean` 标记；旧 `clip` / `static_pose` 保持完全兼容。
- **授权状态**：`APPROVED`（已写入 `docs/SPEC.md` 并在 M2-02~04 计划通过 GPT Preflight）。

## 4. 验收与验证

- **工程门禁**：`pnpm typecheck`、`pnpm test`（覆盖高脚杯 3 项独立几何断言 + 全部 17 动作 59 关节硬限位 + 臀桥/前臂平板接触 + 6 容器取景 + 固定 Clip `skeletonSha256` 校验）、`pnpm build`。
- **宿主真机自审（Level 1）**：桌面 `1280×800` 与窄屏 `390×844` 实测高脚杯正侧面整周期 + **蹲底手部斜侧特写**、臀桥完整动态循环、前臂平板支撑、运动热气特效 `≤ 1` draw call 与 ≥ 120 帧对照 p95 增量 `≤ 1.0 ms` 及 4 种退场条件。
- **独立只读审查（Level 2）**：新开 Codex `high` 只读线程复验至 `PASS`，共审更新 `docs/DEFECTS.md` 类别 1（关闭高脚杯握法缺陷）并归档推送。
