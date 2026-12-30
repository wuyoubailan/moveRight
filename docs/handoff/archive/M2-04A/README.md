# 阶段归档：M2-04A

- **目标**：彻底去实时化预烘焙 17 动作 × 208 肌群拉伸曲线与整周期包围盒（`curves.json`），默认加载 3.9 万面 `lite` 模型 + 工具栏一键切 20.7 万面 `高清`，相位锁定 30 fps 与按需零空转（暂停/错姿/静姿/后台 `0 rAF / 0 render`）；修复 `boneMesh===null` 骨骼重复克隆与肉色残留，落地「肌肉 / 透视 / 纯骨骼」三态视图；按 Dan John 视频对照重做哑铃高脚杯深蹲（手-械刚性锁定 `≤ 0.5 mm` 杜绝胸口/空气挤动 + 全部 30 根手指关节贴合扣握上铃头，沉淀 `scripts/grip_presets.mjs`）；同步更新 `docs/SPEC.md`、`docs/DEFECTS.md` 与 `docs/research/EXERCISES_AUTHORITY_DOSSIER.md`。
- **验收结论**：`PASS`（Codex / GPT 独立只读 `high` Round 5 终审 `threadId=01a2c630-49ee-79d3-b8aa-41158bc03c3a`；P0: 0 / P1: 0 / P2: 0；27/27 自动化回归全过；20 张 `dist/assets/index-pYy1s9ST.js` 同快照原图与完整遥测通过；关闭 `docs/DEFECTS.md` 类别 1 改进 3 与类别 5 改进 1）。
- **文件清单**：
  - [TASK_M2-04A.md](./TASK_M2-04A.md)
  - [HANDOFF_M2-04A.md](./HANDOFF_M2-04A.md)
  - [REVIEW_M2-04A.md](./REVIEW_M2-04A.md)
  - `evidence/`（20 张 `index-pYy1s9ST.js` 同快照实拍原图 `r5_*.png` + 完整遥测轨迹 `session_trace.json`）
