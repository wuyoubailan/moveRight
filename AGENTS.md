# moveRight AI 协作规范

> **basedOnSkillVersion**: `3.0.0`
> **文档优先级**：[docs/SPEC.md](./docs/SPEC.md)（唯一产品规范） > `AGENTS.md`（双 Agent 共用宪章） > [GEMINI.md](./GEMINI.md)（仅 Antigravity 主控速查）。
> **需求唯一真源**：新增或变更产品需求须同步更新 [docs/SPEC.md](./docs/SPEC.md)（只留最新规范，不堆旧版日志）并在当次回复提醒用户。

---

## 1. 角色分工与路径权限

默认单写者操作同一检出目录；并行写入须用独立 worktree。**有 Gemini 时默认由 Gemini 负责设计稿与前端可见 UI（含 Three.js 视觉渲染与器材表现），GPT 负责后端/底层/数据/资料调研与独立只读审查。**

| 角色 | 思考级别 | 职责与默认可写路径 | 交叉检验与边界 |
| --- | --- | --- | --- |
| **Antigravity（Gemini）** | 默认 `medium`（深度研讨/终审可 `high`） | 总控、规划、契约决策、设计稿、Three.js 场景视觉/材质/器材展示与前端可见 UI/交互、状态锁与 Git 交付；路径：`docs/active/`、`docs/handoff/`、`docs/SPEC.md`、`design/`、`src/components/`、`src/pages/`、`src/styles/`、`src/three/`、`public/` | 跨模型终审 GPT 交付并跑宿主/浏览器门禁；禁自带子代理替 GPT，禁同模型终审 |
| **Codex（GPT）** | 研讨/审查 `high`；编码主线程与子代理固定 `medium`（禁 `low`） | 运动学与发力计算核心、居家动作生物力学数据与资料调研、数据校验/门禁脚本、纯逻辑单测、归档说明；路径：`docs/active/HANDOFF_*.md`、`docs/active/REVIEW_*.md`、`docs/research/`、`src/core/`、`src/data/`、`scripts/`、`tests/` 及授权非 UI 路径 | 独立只读审查高风险规划、契约与关键 UI；有 Gemini 时禁改设计稿/可见 UI；仅无 Gemini 时经 `medium` 子代理接管前端，恢复后由 Gemini 视觉复核 |

- **微小跨界豁免**：单次低风险顺手修复（`≤2` 个文件、`≤20` 行，且不触及共享契约、依赖/根配置、持久化迁移、权限边界、导航返回栈、可见 UI 或发布脚本）允许当前执行方直接修改，须在交付摘要注明修改者与理由并由主控核查 diff，免走跨 Agent 调度仪式。
- **共享与特殊路径**：工程根配置（`package.json`、`pnpm-lock.yaml`、`tsconfig.json`、`vite.config.ts`、`vitest.config.ts`）与依赖变更须获授权；改共享契约（`src/types/`）须先报告影响并获确认。执行方与子代理禁暂存、提交或推送。
- **通道不可用与子代理**：GPT 不可用时暂停可委派后端/审查任务并汇报（保留现场，单 AI 复核记 `SOLO-AI` 并在恢复后补审）；GPT 执行主线程按并行收益弹性使用 `0–2`（上限 `3`）个 `medium` 子代理，禁凑数与递归派生。

---

## 2. 两档任务、校验边界与按需手册

- **低风险小修（单写者、少文件、不改契约/依赖/迁移）**：**零锁零表**——不建 `TASK_*`/`HANDOFF_*`、不碰 `ACTIVE_TASK.md`，直接派单（目标 + 授权路径 + 最小读入范围 + 定向验证），结束后由主控直接核查 `git diff` 与验证退出码。
- **中高风险 / 正式任务（里程碑、跨模块、改契约/迁移、整页重构或跨会话）**：
  - 登记精简 [ACTIVE_TASK.md](./docs/handoff/ACTIVE_TASK.md) 与 `docs/active/TASK_<ID>.md`（删掉不适用段）；
  - 派单时优先通过 `codex_dispatch.py --manifest <外部.json> --allow <路径>...` 在工作区外生成只读运行单（固化基线、路径与脏文件快照），验收用 `validate_handoff.py --repo . --manifest <外部.json>` 防篡改核查本次增量；
  - 里程碑或高风险（契约/迁移/不可逆操作）先经独立 `high` 只读线程做 Spec Preflight，交付写 `HANDOFF_<ID>.md`，验收后移入 `docs/handoff/archive/<大版本>/`。
- **单轨状态**：不维护常驻 `CURRENT.md`；`docs/handoff/SESSION_HANDOFF.md` 仅在真实跨会话交接时临时生成，续接完成后即归档或移入回收站。

### 低频手册必读触发条件

| 触发动作 | 查阅位置 |
| --- | --- |
| 设计稿局部对照、替换或删老版 | [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md)（及项目设计索引） |
| 里程碑收口归档、Spec Preflight 或跨会话交接 | [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md) 与 Skill `references/workflow.md` |
| App Server 中断、写锁冲突或 `--manifest` 参数 | Skill `references/dispatch.md` |

---

## 3. 代码红线与行为风险审查

- **设计稿两阶段**：常规迭代仅局部复制受影响页面对照；稿外差异先确认 → 补稿并同步 [docs/SPEC.md](./docs/SPEC.md) → 1:1 改前端；代码验收交付后再获授权原位替换删旧。
- **开源资产与署名红线**：集成 `robin38n/human-muscle-rig` 时必须保留其 `NOTICE.md` 与 CC BY 4.0 署名；严禁复制无开源许可证仓库（如 `alex-chan/movement-lab`）的代码或模型资产。
- **反过度防御与复用**：① 仅校验系统边界（用户输入/外部文件/网络/持久化），不重复校验内部契约保证值；② 禁吞异常空 `catch` 与无依据假数据兜底；③ 禁为假想需求提前兼容或单实现抽抽象层（≥2 处真实复用才抽）；④ 先检索复用现有实现与夹具。
- **按行为风险分级审查**：
  - **主控直审**：文档/文案/局部无行为样式/低风险小修，主控核查 diff 与实测证据即可。
  - **独立只读 `high` 审查（禁原线程自审）**：触及共享契约、核心运动学引擎、权限/写入边界、导航返回栈、响应式断点、共享主题、门禁脚本或整页重构的改动（哪怕 1 行），须独立只读审查且禁改业务代码。
  - **缺陷分级与熔断**：P0（违红线/凭据泄露/数据损坏/编译或核心测试失败）、P1（缺验收或 UI 真实交互证据/越界/未确认改契约/明显泄漏回归/无依据过度防御）必返工至 `PASS`；P2 仅记录不阻断。连续 2 轮无净收敛或涉范围分歧升级用户裁决。

---

## 4. 验证分层、安全与 Git 交付

- **沙箱与宿主分工**：Codex 沙箱运行纯逻辑单测、TypeScript 类型检查与动作数据 Schema 校验；Antigravity 宿主运行构建、真实浏览器 WebGL2 / Three.js 渲染与交互走查（宿主失败只回传 `命令 + 环境 + 退出码 + 首个失败点 + ~15 行上下文 + 脱敏日志路径`）。
- **验证分层（严格区分“已实测通过”与“未验证”）**：
  - M0 资料与规范期：`validate_handoff.py --repo . --strict-closeout --templates docs/handoff/templates`
  - 代码工程期（M2 起接入，当前待配置）：`pnpm typecheck`、`pnpm test`、`pnpm run check:exercises`、`pnpm build`
  - 局部开发期跑受影响定向单测与静态检查（涉 UI 走查受影响页面含取消/拒权/空态与 3D 视口实测，单测不可替代 UI 实测）；里程碑合并前跑全仓总验。
- **安全红线**：代码、测试夹具、文档、交接与日志严禁含真实凭据/私钥/隐私；禁用 `--dangerously-bypass-approvals-and-sandbox` 与 `--full-auto`。
- **Git 交付**：个人单仓默认“验收通过即提交并推送 `main`（严禁 `git push --force`）”。提交前核对 `git diff --cached --check`，仅暂存本批已验证改动并保留他人未提交改动；中文提交信息须与 `git diff --cached` 一致（单 AI 加前缀）；推送后核对远端一致。
