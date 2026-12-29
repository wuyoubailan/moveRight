# 交付单 HANDOFF_M2-02

- **任务编号**：`M2-02`｜**返工轮次**：`4`
- **执行上下文**：owner=`Antigravity (Gemini)`（前端/3D/数据/测试端到端）+ `Codex (GPT)`（循证档案初稿 `runId=5513ddd9ec79`）｜`baseCommit=13534d4`｜`threadId=01a2c217-fc79-7180-bb25-1ba487c91387`
- **唯一同快照构建产物**：`dist/assets/index-Li1yC-v5.js` + `dist/assets/index-1p5KctfD.css`（`docs/active/evidence/` 下全部 13 张实拍图 `G01`–`G13` 与 18 组完整自动播放轨迹 + 桌面/窄屏聚焦生命周期 `host_audit_trace.json` 均 100% 采自此同一构建，零旧快照混入）
- **契约变更说明**：升级 `src/types/exercise.ts`（`MuscleRole` 增 `"minor"`；新增 `HeatViewMode`、`ExerciseCategory`、`DumbbellGripType`、`MistakeVariant`、`TrackedMuscleDetail`、`AnatomyCalloutPin`；`EquipmentId` 增 `"barbell"`；`PropType` 增 `"wall" | "doorway"`；`EffortSource` 增 `"upstream_pose_use"`；`ExerciseMotionSpec` 增 `kind: "static_pose"` 并将 `mistakeOffsets`/`mistakeRiskJoints` 统一为 `mistakes: MistakeVariant[]`）。

## 1. 实际改动文件清单

- **新增**：
  - `docs/research/EXERCISES_AUTHORITY_DOSSIER.md`
  - `docs/active/TASK_M2-02.md`
  - `docs/active/HANDOFF_M2-02.md`
  - `docs/active/evidence/host_audit_trace.json` 及 13 张唯一终态快照（`index-Li1yC-v5.js`）实拍原图（`G01` ~ `G13`）
- **修改**：
  - `docs/active/ACTIVE_TASK.md`
  - `docs/README.md`
  - `src/types/exercise.ts`
  - `src/three/muscleMetrics.ts`
  - `src/three/RigStage.ts`
  - `src/data/exercises.ts`
  - `src/App.tsx`
  - `src/styles/app.css`
  - `tests/muscleMetrics.test.ts`
  - `tests/rigAssets.test.ts`
- **越界说明**：无。

## 2. 第一级自审证据（100% 同快照 `index-Li1yC-v5.js`，0 控制台/页面报错）

| 检查项 / 交互场景 | 环境与视口尺寸 | 退出码 / 结果 | 可复现证据（路径 / 摘要） |
| --- | --- | --- | --- |
| `pnpm typecheck` | 宿主 TS 5.8 | `0` / PASS | 零类型错误 |
| `pnpm test` (`vitest run`) | 宿主 Vitest 3.2.7 | `0` / PASS (17/17) | `muscleMetrics.test.ts` 10/10；`rigAssets.test.ts` 7/7（P1-1 43,306 样本 + 5 组越界负对照；P1-2 生产 `RigStage.buildSetupGroup` 28/28 接触 + 移墙 10mm 负对照；P1-3 卷腹枕部手位；全道具 16×6 取景 0 裁切） |
| `pnpm build` | 宿主 Vite 6.4.6 | `0` / PASS | `dist/assets/index-Li1yC-v5.js` + `index-1p5KctfD.css` |
| **18/18 组（9 动态动作 × 正/侧面）真实自动播放完整周期** | 宿主浏览器 `1280×800`（`index-Li1yC-v5.js`） | PASS (0 errors) | 见 [host_audit_trace.json](./evidence/host_audit_trace.json) `liveAutoPlayback18Runs`：全部 18 组非暂停真实播放均命中 `phasesSeen: [0,1,2,3]`、末段 `maxProgress = 0.838–0.989`、真实循环回绕 `wrapTransition`（如 `0.976→0.133`、`0.989→0.093`、`0.972→0.044`、`0.946→0.040`）与连续 3D 骨骼位移 |
| **桌面 & 窄屏「展开全部 → 点选肌肉 3D 高亮 → 取消清零」全生命周期 + 引线对齐** | 宿主浏览器 `1280×800` & `390×844`（`index-Li1yC-v5.js`） | PASS (0 errors) | 见 [host_audit_trace.json](./evidence/host_audit_trace.json) `desktop.focusLifecycle` 与 `mobile.focusLifecycle`：均实测 `before: [] (clearBtn=0)` → 点选 `左 Vastus lateralis` → `afterFocus: ["vastus_lateralis_l"] (clearBtn=1)` → 点 `取消定位` → `afterClear: [] (clearBtn=0)`；引线误差桌面 `0.012 px`、窄屏 `0.002 px`（6 引脚全落于 390px 内） |
| **全部 13 张唯一同快照实拍原图（`G01`–`G13`）** | CSS `1280×800`（`1024×640`）& 原生 `390×844` | PASS (0 errors) | 100% 采自 `index-Li1yC-v5.js`（旧图已移入回收站）：[G01](./evidence/G01_1280x800_squat_pins_expanded_focus.png) ~ [G13](./evidence/G13_390x844_mobile_expanded_focus.png) |

- **未验证项及原因**：无。

## 3. Round 4 审查意见回填（对应 thread `01a2c217-fc79-7180-bb25-1ba487c91387`）

- **P1-4（18 组正侧面真实自动播放整周期 + 桌面/窄屏聚焦高亮完整生命周期）→ 采纳**：
  1. 在 `RigStage.getInspectionSnapshot()` 增加 `phaseIndex` 与 `focusedMuscleIds` 并在 `setFocusedMuscles()` 实时同步至 `data-rig-telemetry`；
  2. 在最终产物 `index-Li1yC-v5.js` 的真实宿主浏览器中，不暂停且不点击分期按钮，逐一为全部 9 个动态动作的 `front` 与 `side` 两个机位（共 18 组）执行真实自动播放采样，全部 18 组均完整录得 `[0,1,2,3]` 四分期、末段进度（`0.838–0.989`）、循环回绕跳变及连续骨骼位移（`pelvisY`/`headY`/`handLY`），写入 [host_audit_trace.json](./evidence/host_audit_trace.json)；
  3. 桌面 `1280×800` 与窄屏 `390×844` 均实测录得完整三态聚焦生命周期：`before: [] (0)` → 展开点选 `左 Vastus lateralis` → `afterFocus: ["vastus_lateralis_l"] (1)` → 点击 `取消定位` → `afterClear: [] (0)`，并替换全部 13 张原图为 `index-Li1yC-v5.js` 唯一终态快照（`G01`–`G13`）。
