# 跨会话交接单（SESSION_HANDOFF）

- **生成时间**：2026-12-30｜**分支 / 基线**：`main` @ `11dd500`（已推送远端）
- **当前写锁**：[ACTIVE_TASK.md](./ACTIVE_TASK.md)（`taskId: M2-03`，`round: 2`，`status: REVIEWING`，最新构建快照：`dist/assets/index-DF5y-Q6L.js`）

## 1. 阶段总览

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| **M2-02** | **DONE & PUSHED (`11dd500`)** | 16 项动作、新配色+看发力/拉伸切换、右栏 5–6 组+展开全部、3D 解剖术语标注、卷腹手位、多错姿、权威循证档案均已通过 Codex Round 4 `PASS`、归档 `docs/handoff/archive/M2-02/`、通过 `validate_handoff.py --strict-closeout` 并推送 `origin/main`。 |
| **M2-03** | **代码与自动化测试 100% 就绪，待最终同快照真机证据 + Codex Round 3 终审收口** | 历经 Codex Round 1（7 P1 + 1 P2）与 Round 2（4 P1 + 1 P2，线程 `01a2c2cb-954b-7750-912d-1e78b9fff938`）独立高思考只读审查；Round 2 剩余全部代码/烘焙/单测问题已 100% 修完且全门禁通过（退出码 `0`）。 |

## 2. M2-03 已完成并实测通过项

- **离线烘焙管线与 3 份固定 Clip（`node scripts/bake_m203_clips.mjs` 退出码 `0`，内置硬门禁非零退出）**：
  - `public/assets/clips/goblet_squat.clip.json`（115 帧 / `3.80 s` / `30 fps`）：按 Dan John 竖直仰掌托底标准烘焙，纯掌侧（`hand_l/r ≥ 0.5` 且 30 根指骨权重严格 `=== 0`、排除手背）至上铃片底面 **`5.42 mm`（`< 8 mm`）**；铃轴偏离 `+Y` **`0.000°`（`≤ 3°`）**；双掌法线偏离 `+Y` **`20.23°`（`≤ 25°`）**；以 `RigStage.buildGobletConvexParts()` 生产 5 部件精确凸多面体（含 `70→58 mm` 锥台 + 16 棱竖杆）对正姿 + 全部 3 项错姿共 `4×229 = 916` 点逐顶点及三角面相交复核：**`0.0000 mm` 穿入、0 三角面穿入**（显式容差 `1e-6 m`），含 4 项负对照。
  - `public/assets/clips/glute_bridge.clip.json`（109 帧 / `3.60 s`）：3D 固定足底支点 IK + 上背支点锁定，217 帧/半帧与循环接缝实测：足底高度 **`1.04 mm`**、水平漂移 **`2.50 mm`**、上背 **`2.01 mm`**（全部 `< 5 mm`）。
  - `public/assets/clips/forearm_plank.clip.json`（61 帧 / `2.00 s` 静态保持）：分侧实蒙皮 `foreL/R = 0.50 mm`、`handL/R = 2.50 mm`、`footL/R = 0.50 mm`（零穿地），双错姿 `hip_sag`（带 `rootOffset` 接地掉髋）与 `head_drop`（低头垂颈）均保持双前臂与双前掌零穿地。
- **播放器、校验、运动热气试点与全套自动化测试**：
  - `src/three/RigStage.ts`：`validateBakedClipData()` 严校验全部 8 类损坏载荷（含未知骨骼轨、`fps/frames/duration` 一致性、`holds` 数组结构、`Float32` 溢出、必需 `propTracks`、`skeletonSha256`），先校验并绑定成功后再入缓存；`seekProgress` 改为 `[0, 1]` 钳位不回绕；`advancePlaybackStep` 支持 `loop: false` 末帧停止并通过 `onPlayStateChange` 同步 UI 播放按钮。
  - `src/three/EffortSteamSystem.ts` + `src/App.tsx` + `src/styles/app.css`：徒手深蹲单动作试点单批次 GPU `THREE.Points`（`≤ 1` 额外 draw call、`depthTest=true`、`depthWrite=false`、零逐帧 JS 分配）、顶栏「运动热气」开关、播放条 `[data-testid="timeline-scrubber"]` 持续拖动退场，以及全部 5 项退场门控（暂停 / 持续拖动 / X 光 / 常见错误 / `prefers-reduced-motion: reduce`）；采样器保留全部慢帧并导出原始连续 `recentIntervalsMs`。
  - **已实测全绿命令（最新构建 `dist/assets/index-DF5y-Q6L.js`）**：`pnpm typecheck`（`0`）、`pnpm test`（**2/2 文件、21/21 用例全绿**，含 `46,197` 关节-姿态样本 0 违规、17×6 取景 0 裁切）、`pnpm build`（`0`）。

## 3. 未提交工作区改动

全部位于 `docs/active/ACTIVE_TASK.md` 授权路径内：
- 新增：`scripts/bake_m203_clips.mjs`、`src/three/EffortSteamSystem.ts`、`public/assets/clips/{goblet_squat,glute_bridge,forearm_plank}.clip.json`、`docs/active/TASK_M2-03.md`、`docs/active/HANDOFF_M2-03.md`、`docs/active/evidence/*`
- 修改：`src/types/exercise.ts`、`src/three/RigStage.ts`、`src/data/exercises.ts`、`src/App.tsx`、`src/styles/app.css`、`tests/muscleMetrics.test.ts`、`tests/rigAssets.test.ts`、`docs/research/EXERCISES_AUTHORITY_DOSSIER.md`、`docs/active/ACTIVE_TASK.md`、`docs/active/SESSION_HANDOFF.md`

## 4. 新会话立即可执行的下一步（仅剩证据补拍 + Round 3 终审 + 收口推送）

1. **启动/确认本地预览**：确保 `pnpm preview --host 127.0.0.1 --port 4173` 服务最新 `dist/assets/index-DF5y-Q6L.js`（旧预览进程若已退出则重新启动）。
2. **补齐最终同快照真机证据（解决 Round 2 P1-7，全部采自 `index-DF5y-Q6L.js`）**：
   - 在 **桌面 `1280×800`** 与 **窄屏 `390×844`** 两个规定视口下：
     - 高脚杯深蹲 **正面 & 侧面整周期**（起/降/底/起/接缝）+ **蹲底手部斜侧特写**；
     - 臀桥 **正面 & 侧面整周期**（起/升/顶/落/接缝）；
     - 前臂平板支撑正姿 + 双错姿（`hip_sag`、`head_drop`，特别是**窄屏 390×844** 补齐）；
     - 徒手深蹲热气双端开关各 ≥ 120 帧原始 `recentIntervalsMs`（验证 `p95` 增量 `≤ 1.0 ms`、`+1` draw call、无持续掉帧）+ 暂停/持续拖动/X 光/错姿 + 本机 Edge CDP `prefers-reduced-motion: reduce` 实时退场。
   - 用本批同快照 PNG（清空旧 `R2_*.png` 走回收站）与新 `host_audit_trace.json` 更新 `docs/active/evidence/` 与 `docs/active/HANDOFF_M2-03.md`，将 `ACTIVE_TASK.md` 标为 `round: 3, status: REVIEWING`。
3. **派发 Codex Round 3 独立 `high` 只读审查至 `PASS`**（`--mode start --sandbox read-only --effort high --network off`，注意规避旧线程 `ACTIVE_WRITER_CONFLICT`）。
4. **M2-03 正式收口与推送**：
   - 共审更新 `docs/DEFECTS.md` 类别 1（关闭高脚杯深蹲握法缺陷）；
   - 写 `REVIEW_M2-03.md` 与 `docs/handoff/archive/M2-03/README.md`，更新 `docs/handoff/archive/INDEX.md`，迁移 `docs/active/` 本轮任务包与 `evidence/` 至 `docs/handoff/archive/M2-03/`，复位 `ACTIVE_TASK.md` 为 `IDLE`；
   - 跑 `validate_handoff.py --repo . --strict-closeout --templates docs/handoff/templates`，核对 `git diff --cached --check`，一次性提交并推送 `origin/main`（禁 `--force`）。
