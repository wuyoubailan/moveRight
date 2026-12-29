# 交付交接单 HANDOFF_M2-03（Round 5 终审版）

- **任务**：`M2-03`（固定 Clip 管线 + 高脚杯深蹲 Dan John 竖直仰掌托底重做 + 臀桥完整动态循环 + 前臂平板支撑 + 徒手深蹲「机器轰鸣感」运动热气单动作试点）
- **基线**：`11dd500`｜**执行方**：`Antigravity (Gemini)`｜**审查线程**：`01a2c320-9545-7e61-8f23-96a21ae0dc6b`
- **同快照交付构建**：`dist/assets/index-CWbBYuvN.js`（全部 49 张 `R3_*.png`、双端 180 帧原始 `recentIntervalsMs`、浏览器 5 秒延迟加载/损坏 Clip 注入恢复与 5 项退场门控均采自此同一最终构建）

## 1. Round 3 审查意见（5 P1 + 3 P2）逐项闭环摘要

| 编号 | 缺陷摘要 | 实际修复方案与复验结果 |
| --- | --- | --- |
| **P1-1** | Clip 等待加载时误报播放结束 | `RigStage.advancePlaybackStep()` 对 `kind === "baked_clip" && !this.activeBakedClip` 立即返回，等待期保持 `progress === 0` 且不触发 `onPlayStateChange(false)`；`setExercise()` 在挂起异步加载前即 `syncTelemetryAttr()`；`bakedClipLoadToken` 隔离过期请求。浏览器 `index-CWbBYuvN.js` 实测补全全部 4 组 5 秒延迟分支：① 首次 5 秒延迟等待期 `progress=0, isPlaying=true, endEvents=[]`，到包后续播；② 等待期点击暂停后 `isPlaying=false`，到包后保持 `progress=0, isPlaying=false`；③ 注入溢出/塌缩报错后单次重试延迟 5 秒期间 `progress=0, isPlaying=true, endEvents=[]`，到包清错续播；④ 等待期切换动作后，过期 5 秒成功或 500 失败均被隔离，新动作姿态/错误/播放状态不受影响（见 `host_audit_trace.json.browserLoaderProofs`）。 |
| **P1-2** | 损坏 Clip (`duration=1e40, fps=1e-40` 或时间采样塌缩) 仍通过校验并入缓存 | `RigStage.validateBakedClipData()` 校验 `Math.fround(duration)`、`Math.fround(fps)` 有限正数，并逐帧校验 `Float32` 时间戳 `t32 = Math.fround((i/(frames-1))*duration)` 严格单调递增（`t32 > prevF32Time`）。浏览器 CDP 实测分别注入 `duration=1e40, fps=1e-40` 与 `duration=1e-45, fps=100, frames=3`，均进入可见错误态且 `bakedClipCache.has(...) === false`，单次重试（含 5 秒延迟）恢复。 |
| **P1-3** | 臀桥手与前臂穿地 | `scripts/bake_m203_clips.mjs` 补齐 `upper_arm/forearm/radius` 含全部 `ease` 骨骼与手/指的 `armHandL/RVerts`，逐帧分段微调 `upper_arm_l/r.flexion` 使双臂轻贴垫面且加全躯干 `-1.0 mm` 兜底钳位；`glute_bridge.clip.json` 217 帧/半帧与测试扫描地面圆盘（`r ≤ 1.5 m`）内 100% 可见蒙皮顶点：`belowFloor = 0.0000 mm`（`minY ≥ -2.001 mm`），同时保持足底高度 `2.05 mm`、水平漂移 `2.50 mm`、上背 `1.00 mm`（均 `< 5 mm`）及循环接缝通过。 |
| **P1-4** | 高脚杯 `lumbar_round` / `forward_collapse` 失去纯掌侧托底 | 移除导致掌心侧移的 `abduction/horizontal` 偏移，仅用零离轴残差 `upper_arm_l/r.flexion` + 1-DOF `forearm_l/r.flexion` 补偿躯干前倾（`lumbar_round`: `upper_arm=21, forearm=6`；`forward_collapse`: `upper_arm=16, forearm=6`）。`tests/rigAssets.test.ts` 对正姿 + 全 3 项错姿各复验 229 帧/半帧：纯掌侧左右至上铃片底面均 `< 8 mm`、掌心法线 `≤ 25°`、铃轴 `≤ 3°`、顶点穿入 `0.0000 mm`、三角面相交 `0`、46,197 关节-姿态样本 `0` 离轴违例。 |
| **P1-5** | 同快照缺少双端正侧面整周期覆盖 | `docs/active/evidence/` 补齐同一构建 `index-CWbBYuvN.js` 下桌面 `1280×800` 与窄屏 `390×844` 上 **高脚杯深蹲** 与 **臀桥** 的正面 & 侧面完整 5 阶段整周期（`start/mid1/peak/return/seam`，各 5 张 PNG + 遥测）及高脚杯蹲底手部斜侧特写、前臂平板支撑双端正误（6 张）、热气双端顶峰（2 张）共 49 张原生 PNG。 |
| **P2-1** | 高脚杯三角面粗筛漏检 | `scripts/bake_m203_clips.mjs` 与 `tests/rigAssets.test.ts` 均改用三角面 AABB 重叠粗筛，并在 `tests/rigAssets.test.ts` 抽出唯一共享函数 `countGobletTriangleHits()` 同时服务正姿、全 3 错姿扫描及「3 顶点全在筛选盒外但三角面贯穿铃杆」负对照，验证真实同一粗筛+窄相路径必检出且四姿态仍为 `0` 相交。 |
| **P2-2** | `loop:false` 结束后点播放立即再停 | `RigStage.setPlaying(true)` 检测 `!loop && progress >= 1 - 1e-6` 时自动复位 `progress = 0` 并同步首帧姿态与 UI 进度条，单测验证点击一次播放即从头重播并在下次到达末帧时同步停止。 |
| **P2-3** | 热气交接单 drawCalls 与稳态遥测分配 | 移除 `emitMuscleMetrics()` 125ms 循环中的 `syncTelemetryAttr()`，并在 `syncTelemetryAttr()` 中以 `getSteamTelemetry(false)` 配合预分配 `steamSortedScratch`（`Float32Array(180)` 原地排序）省略 `recentIntervalsMs` 数组，实现稳定渲染期零遥测分配；保留 `getSteamTelemetry(true)` 按需导出连续 180 帧及慢帧；交接单如实记录各退场模式场景总 `drawCalls`。 |

## 2. 自动化门禁结果（全部实测通过，退出码 0）

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `node scripts/bake_m203_clips.mjs` | `0` | 3 份 Clip 全部通过烘焙内置硬门禁（高脚杯 `0.0000 mm` / `5.42 mm` / `20.23°` / `0.000°`；臀桥足底 `2.05 mm` / 漂移 `2.50 mm` / 上背 `1.00 mm` / `belowFloor 0.0000 mm`；平板 `0.50/2.50/0.50 mm`） |
| `pnpm typecheck` | `0` | `tsc --noEmit` 0 错误 |
| `pnpm test` | `0` | **2/2 文件、21/21 用例全通过**（46,197 关节-姿态样本 0 违例；高脚杯正姿+全 3 错姿 229 步 3 项独立断言 + 三角面 AABB 负对照全过；臀桥 217 步全身 `belowFloor <= 0.001 mm` + 接缝；17×6 取景 0 裁切；延迟加载/Float32 溢出与重合/`loop:false` 重播/稳态零分配全部通过） |
| `pnpm build` | `0` | Vite 生产构建通过（`dist/assets/index-CWbBYuvN.js`，2.07 s） |

## 3. 同快照宿主实测汇总（`dist/assets/index-CWbBYuvN.js`，`consoleErrors=0, pageErrors=0`）

- **证据目录**：[host_audit_trace.json](./evidence/host_audit_trace.json) 与 49 张原生视口 PNG（Edge Headless GPU ANGLE D3D11 + CDP）。
- **双端运动热气性能对照（保留全部慢帧，180 帧连续采样，稳态 `dataset.steamTelemetry` 无 `recentIntervalsMs` 分配）**：
  - 桌面 `1280×800`：OFF `drawCalls=9, n=180, p50=16.7 ms, p95=16.9 ms, max=17.6 ms` vs ON `drawCalls=10, n=180, p50=16.7 ms, p95=16.9 ms, max=17.1 ms` → **`+1` draw call，`p95Delta = 0.0 ms ≤ 1.0 ms`**；
  - 窄屏 `390×844`：OFF `drawCalls=9, n=180, p50=16.7 ms, p95=17.8 ms, max=18.1 ms` vs ON `drawCalls=10, n=180, p50=16.7 ms, p95=17.8 ms, max=18.0 ms` → **`+1` draw call，`p95Delta = 0.0 ms ≤ 1.0 ms`**。
- **全部 5 项退场门控实测（同模式下额外热气 draw call 均降为 `0`）**：
  - `1a_pause`：暂停退场 `steamActive=false, steamParticles=0, drawCalls=9` → 恢复 `drawCalls=10`；
  - `1b_continuous_timeline_scrub`：持续拖动 `[data-testid="timeline-scrubber"]` 退场 `isScrubbing=true, steamActive=false, steamParticles=0, drawCalls=9` → 松手恢复 `drawCalls=10`；
  - `2_xray`：X 光退场 `isXray=true, steamActive=false, steamParticles=0, drawCalls=13`（含 X 光半透膜层 4 个 mesh，`+0` 热气 draw call）→ 退出 X 光恢复 `drawCalls=10`；
  - `3_mistake`：常见错误退场 `isMistake=true, steamActive=false, steamParticles=0, drawCalls=11`（含 2 个风险关节脉冲圈，`+0` 热气 draw call）→ 切回正确示范恢复 `drawCalls=10`；
  - `4_prefers_reduced_motion_cdp`：CDP `Emulation.setEmulatedMedia` 退场 `reducedMotion=true, steamActive=false, steamParticles=0, drawCalls=9` → 恢复 `drawCalls=10`。
