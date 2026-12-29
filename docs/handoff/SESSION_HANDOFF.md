# 临时跨会话交接单（续接完成后请归档或移入回收站）

> 仅在工作未完且需切换新对话时生成；提交后 SHA 以 `git show -s --format="%H|%cI|%s" HEAD` 为准，严禁含凭据或隐私。

```yaml
transitionId: "M1-TO-M2-20261229"
milestone: "M2"
lastPassedTaskId: "M1-LIVE-3D-MVP"
nextTaskId: "M2-01"
nextFirstAction: "按 AGENTS.md 登记 ACTIVE_TASK.md 与 docs/active/TASK_M2-01.md，派 GPT（--sandbox workspace-write --effort medium --network off --manifest）补齐 docs/research 剩余 5 个徒手动作 + 17 动作权威循证指南，并落地 src/core 完整运动学/拉伸计算/模糊搜索核心、scripts/check-exercises 校验门禁与 Vitest 单测"
activeThreadId: "N/A"
```

## 1. 原始完整目标与未完成项

- **原始完整目标**：构建面向零基础与运动初学者的纯静态 3D 运动发力拆解与训练指引网站 **MoveRight**（Vite + React + TypeScript + Three.js，直接复⽤ `robin38n/human-muscle-rig` v1.2.0 328 结构真人解剖模型，支持 17 个居家+徒手高频动作、正误姿势对比、四色肌肉热力、X 光透视、多词空格模糊搜索、目标/器械多选、三语下拉切换[简/繁/英]与纯静态服务器脚本部署；唯一产品规范见 [docs/SPEC.md](../SPEC.md)）。
- **已完成与已实测验证**：
  - GitHub 公开仓库 `wuyoubailan/moveRight` 已创建并同步 `origin/main`，已含 MIT `LICENSE` 与完整 `human-muscle-rig` + BodyParts3D CC BY 4.0 署名；
  - `/A-gemini-gpt` v3.0.0 协作规范与模板已就绪（`ACTIVE_TASK.md` 为 `IDLE`）；
  - `public/assets/human-muscle-rig/` 已引入精选 Web 资产（`.meshopt.glb`、`human-muscle-rig.json`、`human-muscle-rig.motion.json`、`setup.pullup_bar.glb` 及 5 份上游入门动画载荷）；
  - 真实 Three.js WebGL2 应用骨架已落地并实测通过：`pnpm typecheck`、`pnpm build` 均退出码 0；已在本地 `http://127.0.0.1:5173/` 启动并在 Edge 浏览器真机截图验证 `human-muscle-rig.meshopt.glb` 实时 3D 渲染、深蹲骨骼动画、2048×8 调色板动态肌肉高亮、三栏布局、搜索框、语言下拉框与正误切换；
  - `src/data/exercises.ts` 全部 80 项肌肉 ID、clip 名与 pose 名已通过 Python 100% 校验对齐 `human-muscle-rig.json`。
- **未完成项与未验证项（下一会话推进）**：
  1. **`M2-01`（GPT/Codex 负责，务必加 `--network off` 避免外网超时）**：
     - 补全 `docs/research/HOME_EXERCISES_BIOMECHANICS.md` 新增 5 个徒手入门动作与 `docs/research/EXERCISES_BEGINNER_GUIDE.md` 权威循证教学指南（NSCA / ACSM / ExRx / Squat University / Jeff Nippard）；
     - 建设 `src/core/`：完整 `human-muscle-rig` 运动学求解（`shoulder_rhythm`、`jointRules` 耦合限位、基于 `attachments` 的实时拉伸率 `stretch` 计算）与增强版多词模糊搜索引擎（支持拼音/别名/权重排序）；
     - 编写 `scripts/check-exercises.mjs`（校验全部 17 动作结构 ID、关节 DOF、角度限位与三语完整性）及 `tests/` Vitest 纯逻辑单测，并在 `package.json` 接入 `check:exercises`。
  2. **`M2-02`（Antigravity/Gemini 负责 3D 精修与全量真机浏览器走查）**：
     - 接入 GPT 的 `src/core/` 拉伸率染色与完整运动学求解；
     - 逐个精调 10 个程序化动作（尤其 3 个臂力棒弯曲姿态、4 个哑铃抓握贴合、前臂平板支撑与悬垂举腿的地面/单杠对齐）以及错误模式下的**半透明正确姿态幽灵参考影（Ghost Overlay）**；
     - 补齐动作要点联动特写机位、移动端响应式交互走查，并对全部 17 个动作在真实 Edge 浏览器做正向/取消/空态/三语/X光/错误对比实测验收，验收后推送上线并跑独立只读 `high` 审查。

## 2. 新会话首步

1. 执行 `git show -s --format="%H|%cI|%s" HEAD` 与 `git status`，核对基线及 `docs/handoff/ACTIVE_TASK.md`。
2. 读取 [docs/SPEC.md](../SPEC.md) 与 [AGENTS.md](../../AGENTS.md)，确认 `pnpm dev` / `pnpm typecheck` / `pnpm build` 状态。
3. 按 `nextFirstAction` 登记正式任务 `M2-01` 派给 GPT（加 `--network off`），完成后主控验收推进 `M2-02`；本批次收口时将本临时文件归档或移入回收站。
