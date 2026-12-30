# 交付交接单：M2-04A（Round 5 终审收口）

## 1. Round 5 针对 Codex Round 4 剩余全部 2×P1 + 2×P2 的逐项收敛
- **P1-3（从高清纯骨骼 / 透视降档时即刻恢复肌肉显示）**：[src/three/RigStage.ts](../../src/three/RigStage.ts) 在 `setQualityMode("lite")` 切回 `anatomyMode = "muscles"` 时，于发起异步请求前立即调用 `applyAnatomyMeshVisibility(); paintPalette(); requestRender(); syncTelemetryAttr();`，确保降档响应挂起、成功、失败与取消全过程按钮态、内部模式、实体网格与透明层 100% 一致。[tests/rigAssets.test.ts](../../tests/rigAssets.test.ts) 新增从 `hd/bones_only` 与 `hd/xray` 发起降档并在挂起与失败态逐帧校验 `nonBoneMeshes.visible === true` 与 `veilMeshes.visible === false`。
- **P1-7（窄屏 `390×844` 重置视角全身入画 + 零工具栏遮挡）**：[src/three/RigStage.ts](../../src/three/RigStage.ts) `setCameraPreset` 对窄屏（`cw < 520`）自动增加浮动工具栏留白（`hudMarginPx = clamp(ch * 0.24, 108, 128)`）；同快照 `dist/assets/index-pYy1s9ST.js` 全量重采 **20 张原图** 与 `docs/active/evidence/session_trace.json`，其中 `r5_mobile_390_goblet.png` 在 `390×844`（`canvas 380×460`、`cameraPreset: "hero45"`）点击「重置视角」后头脚、双手与竖直六角哑铃完整入画，上下浮动工具栏零遮挡。
- **P2-1（延迟加载期间锁帧 + 新 Clip 首帧渲染 `progress = 0`）**：[src/three/RigStage.ts](../../src/three/RigStage.ts) 在 `seekProgress` / `seekToPhase` 增加 `if (this.isPendingBakedClip) return;` 保护，挂起期间拖进度（`0.9`）、切阶段（`0`）与切画质均保持上一完整姿态与道具不动；`loadAndApplyBakedClip` 绑定成功后立即（前台态）绘制 `progress = 0` 首帧（后台隐藏态由 `awaitingFirstBakedRender` 暂存延迟定位，待首帧 `p=0` 绘制完成后再应用）。[tests/rigAssets.test.ts](../../tests/rigAssets.test.ts) 实测挂起期间 `seekProgress(0.9)` + `seekToPhase(0)` + `setQualityMode("lite")` 保持高脚杯蹲底根骨高度与哑铃可见性，并钩住 `renderer.render` 验证绑定后立即插入 `seekProgress(0.75)` 时首帧实测仍严格为 `progress = 0`。
- **P2-2（烘焙器生产三角面未舍入 10 指硬门禁先于写盘）**：[scripts/bake_m203_clips.mjs](../../scripts/bake_m203_clips.mjs) 直接用与 `RigStage.GOBLET_PART_SPECS` 完全一致的生产 `goblet_top_plate` + `goblet_top_cap` 三角面网格计算**未舍入**原始浮点距离（去除 `.toFixed(2)` 截断），最终偏移后独立判定左右 10 指（全 115 帧最差 `0.4985–2.7623 mm`），超 `6.0 mm`（含 `6.004 mm` 与六角顶角 `6.351 mm` 反例）均于写盘前抛出非零退出且不触碰已有文件。

## 2. 自动化门禁退出码
- `node scripts/bake_m203_clips.mjs` → `0`（生产三角面未舍入 10 指最差 `0.4985–2.7623 mm`，0 穿入，0 三角面相交）
- `pnpm typecheck` → `0`
- `pnpm test` → **27/27 通过**
- `pnpm build` → `dist/assets/index-pYy1s9ST.js`（`0`）
