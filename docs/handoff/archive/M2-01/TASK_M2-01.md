# 任务书 TASK_M2-01

- **任务 / 里程碑**：`M2-01` / `M2`（依赖：`da1b4bd` / `v4.0.0` 协作规范迁移）
- **角色与基线**：owner=`Antigravity (Gemini)`｜reviewer=`Codex (GPT / high read-only)`｜baseCommit=`da1b4bd`｜threadId=`见 ACTIVE_TASK.md`
- **最小读入范围**：[docs/SPEC.md](../SPEC.md)、[docs/DEFECTS.md](../DEFECTS.md)、[docs/active/SESSION_HANDOFF.md](./SESSION_HANDOFF.md)、`src/types/exercise.ts`、`src/three/RigStage.ts`、`src/data/exercises.ts`、`src/App.tsx`、`src/styles/app.css`

## 1. 目标与不做

- **目标**：
  1. 实现按整周期人体 + 器械世界包围盒与当前视口宽高比自动求距的全景取景（覆盖站姿、卧姿、悬垂三类姿态及桌面/窄屏视口，头脚与器械全程入画且不被 HUD 遮挡）。
  2. 接入 `human-muscle-rig.motion.json` 上游逐肌肉 `effort` 曲线与 `human-muscle-rig.json` 的 `attachments`+`wraps` 实时 `stretch` 拉伸长度比计算，替换全局假正弦波，悬停与列表如实展示并标注“模型估算（非实测 EMG）”，缺数据明确显示。
  3. 去除界面装饰 emoji、冗余标签云与重度玻璃浮层，形成清爽克制的专业解剖教学界面，保留三语下拉、多词模糊搜索、筛选/清空、正误对比、X 光与新手自查。
  4. 高脚杯深蹲改为单哑铃双手握点（基于上游 `squat` 下肢烘焙动画 + 显式替换上肢目标姿态，不叠角），并严格执行“做一个验透一个”，仅上架完成正面+侧面整周期真机自审无穿模的 6 个动作（5 个上游自带动作 + 高脚杯深蹲），未验透自建器械动作暂不上架。
- **不做**：本轮不批量堆砌其余未逐帧精修验证的自建哑铃/臂力棒/单杠/平板支撑动作；不引入额外重型 UI/状态依赖；不提前实现二期跟练模式。

## 2. 允许修改路径（`allowedPaths`，与 `ACTIVE_TASK.md` 一致）

- `src/types/exercise.ts`
- `src/three/`
- `src/data/exercises.ts`
- `src/App.tsx`
- `src/styles/app.css`
- `tests/`
- `docs/active/`
- `docs/DEFECTS.md`
- `docs/SPEC.md`

## 3. 前置决策

- **选型与契约影响**：扩展 `src/types/exercise.ts`，为 `ExerciseSpec` 新增 `effortSource`（`"upstream_clip" | "hybrid_estimate" | "unavailable"`）、`effortClipName`、`prop: "goblet_dumbbell"`，为 `clip` 运动模式新增显式替换上肢链的 `armOverride` 字段（明确目标姿态 vs 增量偏移边界），并在 `PickedStructureInfo` 补充实时 `effort` 与 `stretchRatio` 字段。
- **高风险/不可逆操作与回滚**：无；所有改动位于前端源码与 `docs/`，随时可按 commit 回滚。
- **授权状态**：`APPROVED`（用户指令明确要求执行 M2 重构、真机双视角自审、GPT 独立只读审查及更新 `docs/DEFECTS.md`）。

## 4. 验收与验证（单测不可替代 UI 真实交互）

- **核心路径 / 异常降级 / 代码复用**：复用 `human-muscle-rig.json`、`human-muscle-rig.motion.json` 与已加载骨骼矩阵；`attachments` 拉伸计算与 `effort` 采样抽离为纯函数模块 `src/three/muscleMetrics.ts` 并补齐 Vitest 单测。
- **验证命令与环境**：`pnpm typecheck`、`pnpm test`、`pnpm build`；宿主真实浏览器（桌面 1440×900 与窄屏 390×844）逐动作正面+侧面整周期检查与交互走查。

| UI 真实交互场景（正向 / 取消 / 拒权 / 空态） | 设备与方向 | 结果 | 证据 |
| --- | --- | --- | --- |
| 6 个已上架动作正面 + 侧面整周期无穿模、完整全身入画 | 桌面 1440×900 | 待验 | 见 `HANDOFF_M2-01.md` |
| 站姿/卧姿/悬垂三类姿态窄屏完整全身入画 | 窄屏 390×844 | 待验 | 见 `HANDOFF_M2-01.md` |
| 多词搜索、筛选与清空、空态恢复、三语下拉切换、正误/X光/重置视角 | 桌面 1440×900 | 待验 | 见 `HANDOFF_M2-01.md` |
