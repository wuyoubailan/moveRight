# 交付单 HANDOFF_M2-01

- **任务编号**：`M2-01`｜**返工轮次**：`3`
- **执行上下文**：owner=`Antigravity (Gemini)`｜`agentCount=1 (browser self-audit)`｜`threadId=01a2c1d8-d6a6-73d1-8816-3f41e2ccde41`｜`runId=M2-01-R3`
- **基线提交（baseCommit）**：`da1b4bd`
- **待审快照 / Diff 摘要（可复算 9 文件原始字节拼接 SHA-256）**：`ffdffe096ac9b1f7e0bc94d7ba7af1457626170102bf7aca8cedc69e2950201c`
  - **可复算命令**：
    ```powershell
    python -c "import hashlib, pathlib; files=['docs/SPEC.md','src/App.tsx','src/data/exercises.ts','src/styles/app.css','src/three/RigStage.ts','src/three/muscleMetrics.ts','src/types/exercise.ts','tests/muscleMetrics.test.ts','tests/rigAssets.test.ts']; h=hashlib.sha256(); [h.update(pathlib.Path(f).read_bytes()) for f in files]; print(h.hexdigest())"
    ```
- **契约变更 / 微小跨界说明**：按 `TASK_M2-01` 约定扩展 `src/types/exercise.ts`；新增 `src/three/muscleMetrics.ts`、`tests/muscleMetrics.test.ts` 与 `tests/rigAssets.test.ts`；同步更新 `docs/SPEC.md` 第 6 节。

## 1. 实际改动文件清单

- **新增**：
  - `src/three/muscleMetrics.ts`（上游 `effort` 曲线采样、`use` 角色展开、精确球面外切测地线拉伸计算与归一化）
  - `tests/muscleMetrics.test.ts`（8 项纯逻辑单测）
  - `tests/rigAssets.test.ts`（5 项真实 GLB 生物力学与取景校验：P1-1 暂停往返幂等与卷腹仰卧、P1-2 全 59 有限位关节 × 6 动作 × 24 帧 × 正误双态限位与残差容差、P1-3 6 容器正误取景、P1-4 高脚杯 24 帧逐帧左右手 `< 8 mm` 贴合与 `0.00 mm` 穿模、P1-6 暂停 50% 单杠失败与重试恢复全 118 骨骼保真）
  - `docs/active/TASK_M2-01.md`、`docs/active/HANDOFF_M2-01.md`、`docs/active/REVIEW_M2-01.md`、`docs/active/evidence/*.png`（5 张宿主浏览器实拍原图）
- **修改**：
  - `src/types/exercise.ts`、`src/three/RigStage.ts`、`src/data/exercises.ts`、`src/App.tsx`、`src/styles/app.css`、`docs/SPEC.md`、`docs/active/ACTIVE_TASK.md`
- **越界说明**：无。

## 2. 本轮（Round 2）针对剩余 4 条 P1 的精准收口

1. **P1-2（全 59 有限位关节与开合跳残差闭环）**：`tests/rigAssets.test.ts` 升级为遍历全部 59 个有限位关节 × 6 动作 × 24 帧 × 正误双态，用有序多轴 DOF 拟合核对逐 DOF 限位与重构残差；实测 0 个限位越界，且定位开合跳 `foot_*` 残差（`1.088°`）源自上游 `human-muscle-rig.meshopt.glb` 原始接触 IK 关键帧本身（原始 `kf=21` 为 `1.339°`）、`shin_*` 为 2-DOF 插值非交换残差（`0.383°`），其余关节均 `≤ 0.25°`，已写入显式容差断言。
2. **P1-4（Round 3 最终收口：生产 DOF 顺序下全 2,556,360 顶点 0.000 mm 零穿模 + 1.17 mm 逐帧双手贴合）**：同步 `tests/rigAssets.test.ts` 的 `composeJoint` 为生产 `RigStage.composeJointRotation` 的精确元数据顺序（`Object.entries(jm.dof)`：`horizontal → flexion → abduction → rotation`），消除测试与生产差异；将单哑铃六角顶/底片外接圆半径由 `0.068 m` 收紧至 `0.063 m`（倒角帽 `0.061 m / 0.051 m`）；全 24 帧 × 100% 全部蒙皮顶点（无步进跳采）对哑铃全部 5 部件实测穿入深度严格 **`0.000 mm`**，左右手到上铃片逐帧最近间隙均 **`1.17 mm`**（远小于 `8 mm`）。
3. **P1-6（暂停 50% 单杠重试保留全部 118 骨骼姿态 + 真机 HTTP 404→重试恢复实测）**：修复 `RigStage.computeCycleBounds()` 末尾遗漏恢复现场骨骼的缺陷（还原 `isMistake` 与 `progress` 后立即执行 `this.applyCurrentFramePose()`），并在 `retryPullupBar()` 同步刷新肌群指标与调色板；`tests/rigAssets.test.ts` 调用真实 `computeCycleBounds()` 断言暂停在 `progress = 0.50` 重试成功后，单杠可见、错误清除、视角重算、进度/暂停/正误状态不变且全部 118 根骨骼四元数与位置差均 `< 1e-5`；并通过本地 127.0.0.1:5188 代理在宿主真实浏览器完成 HTTP 404 降级弹窗 → 其余动作正常 → 点击 `重试加载单杠` → HTTP 200 恢复单杠并正侧面入画全流程实测。
4. **P1-7（可复算 9 文件指纹与新鲜同快照仓内原图）**：固化 9 文件原始字节拼接 SHA-256 复算命令；重采当前最终快照的桌面三栏高脚杯正面+悬停图（含内联 `模型估算（非实测 EMG）` 与 `拉伸: 0.86×`）及单杠 404 重试恢复后反握引体正面图，共 5 张仓内可读原图。顺手修正 `RigStage.ts` 注释 `217+` → `208`（P2-1）。

## 3. 第一级自审证据（真实浏览器 WebGL2 + 13/13 自动化校验，均 0 非预期控制台错）

| 检查项 / 交互场景 | 环境与视口尺寸 | 退出码 / 结果 | 仓内可读证据与实测摘要 |
| --- | --- | --- | --- |
| `pnpm typecheck && pnpm test --pool threads && pnpm build` | 宿主 Windows / Node + Vitest 3.2.7 + Vite 6.4.6 | `0` / PASS | `tsc --noEmit` 0 错；13/13 通过（含 59 关节限位、24 帧高脚杯 `1.166 mm` 贴合 / `0.000 mm` 穿模、6 容器正误取景、118 骨骼暂停 50% 单杠重试保真）；`vite build` 正常 |
| 桌面 6/6 动作正侧面整周期 + 高脚杯普通/X 光正面与侧面 + 悬停 EMG 声明 | 宿主真实浏览器 WebGL2 · `1280×800` | PASS（0 控制台错） | 全 6 动作正侧面头脚与器械完整入画；卷腹保持地板仰卧；当前快照高脚杯 Phase 3 正面悬停显示 `Biceps brachii, long head 稳定 / 发力: 42% 拉伸: 0.86× / 模型估算（非实测 EMG）`，右栏全显示有效拉伸比（`94%·1.14×` / `79%·1.33×` / `63%·1.00×` / `46%·1.00×`）；原图：`docs/active/evidence/desktop_3col_goblet_front.png`（`222594 B`, `1e5b9dac1d74`）、`docs/active/evidence/goblet_side_normal.png`（`88011 B`, `10fcd7f32f61`）、`docs/active/evidence/goblet_side_xray.png`（`239925 B`, `77217d47966e`） |
| 暂停态正误往返（俯卧撑 & 高脚杯深蹲 Phase 3）+ X 光开关 + 拼音/三语/清空/空态/拖拽后重置 | 宿主真实浏览器 WebGL2 · `1280×800` | PASS（0 控制台错） | 暂停往返零累加/零回弹；X 光开关恢复实体肌层；`shen dun`/`shendun` 返回 2/6；简/繁/英含 `document.title` 全本地化；空态点击清空恢复 6/6；拖拽旋转后点 `重置视角` 复原 |
| 窄屏 `390×844`（站姿/卧姿/悬垂 3/3 类）+ 极窄屏 `280×760`（俯卧撑正误侧视） | 宿主真实浏览器 WebGL2 · `390×844` & `280×760` | PASS（0 控制台错） | 全 3 类姿态正侧面全身与器械入画；`.mistake-banner`（`y=198`）流式堆叠于 `.stage-top-bar`（底边 `192`）下方零重叠，见 `docs/active/evidence/mobile_390_pushup_mistake.png`（`67991 B`, `6fbdee08e32a`）；`280×760` 俯卧撑正误侧视全身入画无裁切 |
| 单杠 GLB 真实 HTTP 404 降级与点击重试恢复 | 宿主真实浏览器 WebGL2 · `1280×800`（经 `127.0.0.1:5188` 代理前 2 次返回 404、随后返回 200） | PASS（0 非预期错） | `徒手深蹲` 不受影响正常渲染；切至 `反握引体向上` 弹出 `[role="alert"]` 降级卡片（`单杠 3D 资产加载失败` + `重试加载单杠`）并暂停播放；点 `重试加载单杠` 后 200 恢复，弹窗消失、单杠 3D 渲染且正侧面全身+单杠完整入画，见 `docs/active/evidence/pullup_recovered_front.png`（`200043 B`, `8a8ac09f6ac7`） |

- **未验证项及原因**：其余 11 个居家/徒手动作按“做一个验透一个”原则未上架，留待 M2-02+ 逐个精修双视角验证后入库。
- **对 Round 1 审查意见回填**：
  - `P1-2` → 采纳：全 59 有限位关节 × 6 × 24 × 2 纳入自动化测试并闭环说明/断言开合跳上游 `foot_*` / `shin_*` 残差容差。
  - `P1-4 (Round 3)` → 采纳：统一 `tests/rigAssets.test.ts` 四元数乘法顺序与生产 `RigStage` 一致（`Object.entries(jm.dof)`），并将六角顶/底片外接圆由 `0.068 m` 调至 `0.063 m`；全 2,556,360 蒙皮顶点实测 `maxPen = 0.000 mm`，24 帧左右手逐帧间隙均 `1.17 mm < 8 mm`。
  - `P1-6` → 采纳：`computeCycleBounds()` 末尾恢复现场骨骼姿态 + `retryPullupBar()` 同步刷新肌群调色板 + 真实 `computeCycleBounds()` 118 骨骼保真单测 + 宿主 404 代理重试全流程实机实测。
  - `P1-7` → 采纳：提供可复算 9 文件原始字节拼接 SHA-256 命令，补采当前快照正面悬停原图与单杠恢复原图共 5 张仓内可读原图。
