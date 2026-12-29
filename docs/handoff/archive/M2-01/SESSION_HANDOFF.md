# 临时跨会话交接单（位于 docs/active/SESSION_HANDOFF.md，续接完成后归档或移入回收站）

> 仅在工作未完且需切换新对话时生成；提交后 SHA 以 `git show -s --format="%H|%cI|%s" HEAD` 为准，严禁含凭据或隐私。

```yaml
transitionId: "M1-TO-M2-V4-20261229"
milestone: "M2"
lastPassedTaskId: "SKILL-V4-MIGRATION"
nextTaskId: "M2-01"
nextFirstAction: "阅读 docs/DEFECTS.md 与 docs/SPEC.md，按 AGENTS.md v4.0.0（前端/3D 全归 Gemini 单人闭环 → 必交自审证据 → GPT 独立只读 high 审查）执行 M2-01：先用上游自带动作跑通全身包围盒取景、真实逐肌肉 effort/stretch 染色与去 AI 味清爽界面，再逐个修透自建器械动作（先做单哑铃双手握点的高脚杯深蹲并正侧面整周期无穿模验收），严禁批量堆半成品。"
activeThreadId: "N/A"
```

## 1. 原始完整目标与未完成项

- **原始完整目标**：构建面向零基础与运动初学者的纯静态 3D 运动发力拆解与训练指引网站 **MoveRight**（Vite + React + TypeScript + Three.js，直接复用 `robin38n/human-muscle-rig` v1.2.0 328 结构真人解剖模型，纯静态脚本部署，默认简体中文 + 繁體/English 下拉切换，唯一产品规范见 [docs/SPEC.md](../SPEC.md)）。
- **已完成与已实测验证**：
  - `A-gemini-gpt` 已升级至 **`v4.0.0`** 并发布到私有仓库 `wuyoubailan/ai-collab-skill`（tag `v4.0.0`，23/23 单测全绿，GPT 独立只读 `high` 审查 `PASS`），已同步至本机 4 处工具目录（`.gemini`/`.codex`/`.agents`/`.cc-switch`）；
  - `moveRight` 已完成 `v4.0.0` 目录迁移（写锁与临时交接单迁入 `docs/active/`，新增 [docs/DEFECTS.md](../DEFECTS.md) 记录 4 类改前基线缺陷与 [docs/README.md](../README.md)）；
  - Vite + React + Three.js 工程脚手架与真实 `human-muscle-rig.meshopt.glb` 加载已跑通（`pnpm typecheck`、`pnpm build` 通过，Edge 真机渲染深蹲已通）。
- **未完成项与 M2 硬标准（必须逐项达标并提交两级证据审查）**：
  1. **全身包围盒自动取景**：按整周期人体 + 器械包围盒和当前视口宽高比求默认相机距离与中心，桌面和窄屏下站姿/卧姿/悬垂均完整露出头、脚与器械，不被控件遮挡。
  2. **真·逐肌肉独立计算**：先以上游自带动作（`squat` / `push_up` / `chin_up` / `crunch` / `jumping_jack`）接入 `human-muscle-rig.motion.json` 逐肌肉 `effort` 曲线和基于 `attachments` 的 `stretch` 拉伸长度比（标注模型估算，缺数据时明确显示）。
  3. **彻底去“AI 味”清爽专业界面**：对照 `human-muscle-rig` 官方简洁构图，删掉按钮装饰 emoji、冗余标签云和无用玻璃层，保留必要筛选、三语下拉、多词模糊搜索与新手自查。
  4. **自建器械动作“做一个验透一个”，零穿模**：先修透高脚杯深蹲（**单哑铃双手握点**，不往已有手臂姿态乱叠角），再逐个对照权威专业教学标准精修其余哑铃/臂力棒/单杠/平板支撑动作；**每个动作须正面 + 侧面整周期截图自审无穿模**，未验透的动作绝不以半成品上架。
  5. **两级审查与缺陷闭环**：Gemini 完成全部自审证据后交 GPT 做独立只读 `high` 审查至 `PASS`；阶段收尾与 GPT 共审更新 `docs/DEFECTS.md` 的「改后」次数与验收覆盖量，并将本临时交接单归档或移入回收站。

## 2. 新会话首步

1. 执行 `git show -s --format="%H|%cI|%s" HEAD` 与 `git status`，核对基线、`docs/active/ACTIVE_TASK.md` 与 `docs/DEFECTS.md`。
2. 读取 [docs/SPEC.md](../SPEC.md) 与 [AGENTS.md](../../AGENTS.md)（已升级 `v4.0.0`），确认 `pnpm dev` / `pnpm typecheck` / `pnpm build`。
3. 按 `nextFirstAction` 开展 M2 重构与逐项自审，再提交 GPT 独立只读 `high` 审查。
