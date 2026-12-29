# moveRight AI 协作规范

> **basedOnSkillVersion**: `4.0.0`
> **文档优先级**：[docs/SPEC.md](./docs/SPEC.md)（唯一产品规范） > `AGENTS.md`（协作宪章） > [GEMINI.md](./GEMINI.md)（仅 Antigravity 主控速查）。
> **项目级文档**：需求真源见 [docs/SPEC.md](./docs/SPEC.md)；同类缺陷「改前/改后」追踪见 [docs/DEFECTS.md](./docs/DEFECTS.md)；目录速查见 [docs/README.md](./docs/README.md)。新增或变更需求须同步更新 [docs/SPEC.md](./docs/SPEC.md) 并在当次回复提醒用户。

---

## 1. 角色分工、三问划界与路径权限

默认单写者操作同一检出目录；并行写入须用独立 worktree。**有 Gemini 时，全部前端、3D 渲染、姿态/道具绑定、相机取景、交互与动作驱动数据由 Gemini 100% 单人端到端闭环；GPT 仅承接可脱离界面独立验收的离线校验/资料调研与独立只读 `high` 审查。**

### 派单三问划界（任一不过即由 Gemini 单人实现，GPT 只读审查）
1. **行为**：是否决定页面状态、导航、手势、播放、布局、3D 渲染或用户操作反馈？涉及即归 Gemini。
2. **接口**：能否通过稳定接口定死输入/输出/错误/取消与资源释放，脱离界面用固定夹具独立验收？不能即归 Gemini。
3. **收益**：GPT 能否独立交付、Gemini 只需直接接线？若双方需来回改同一控制器或反复磨逐帧表现，保留单人实现。

| 角色 | 思考级别 | 职责与默认可写路径 | 交叉检验与边界 |
| --- | --- | --- | --- |
| **Antigravity（Gemini）** | 默认 `medium`（深度研讨/终审可 `high`） | 总控、规划、契约决策、全部前端/Three.js 3D 场景/姿态道具/动作驱动数据与可见 UI 交互、状态锁、缺陷汇总与 Git 交付；路径：`docs/active/`、`docs/handoff/`、`docs/SPEC.md`、`docs/DEFECTS.md`、`docs/README.md`、`design/`、`src/App.tsx`、`src/main.tsx`、`src/components/`、`src/pages/`、`src/styles/`、`src/three/`、`src/data/`、`public/` | 跨模型终审 GPT 交付并跑宿主/浏览器自审证据门禁；禁自带子代理替 GPT，禁同模型终审 |
| **Codex（GPT）** | 研讨/审查 `high`；编码主线程与子代理固定 `medium`（禁 `low`） | 与界面解耦的离线资料调研、动作资产校验脚本、纯逻辑单测及（仅在有稳定契约与收益时的）无 UI 独立计算模块；路径：`docs/active/HANDOFF_*.md`、`docs/active/REVIEW_*.md`、`docs/research/`、`scripts/`、`tests/` 及授权非 UI 路径 | 独立只读 `high` 审查高风险规划、契约与前端/3D 交付；有 Gemini 时禁改任何前端/渲染/UI 代码；仅无 Gemini 时经 `medium` 子代理接管前端，恢复后由 Gemini 视觉复核 |

- **微小跨界豁免**：单次低风险顺手修复（`≤2` 个文件、`≤20` 行，且不触及共享契约、依赖/根配置、持久化迁移、权限边界、导航返回栈、可见 UI/3D 或发布脚本）允许当前执行方直接修改，须在交付摘要注明修改者与理由并由主控核查 diff。
- **共享与特殊路径**：工程根配置（`package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`tsconfig.json`、`vite.config.ts`、`vitest.config.ts`）与依赖变更须获授权；改共享契约（`src/types/`）须先报告影响并获确认。执行方与子代理禁暂存、提交或推送。
- **通道不可用与子代理**：GPT 不可用时暂停可委派任务并汇报（单 AI 复核记 `SOLO-AI` 并在恢复后补审）；GPT 执行主线程弹性使用 `0–2`（上限 `3`）个 `medium` 子代理，禁凑数与递归派生。

---

## 2. 工作台、两档任务与按需手册

- **工作台与归档分离**：干活只盯 `docs/active/`（常驻写锁 [ACTIVE_TASK.md](./docs/active/ACTIVE_TASK.md)、临时 `SESSION_HANDOFF.md` 与当前阶段 `TASK_*/HANDOFF_*/REVIEW_*`）；阶段验收收口后将任务包统一迁入 `docs/handoff/archive/<阶段>/`，写锁留原地复位 `IDLE`。
- **低风险小修（单写者、少文件、不改契约/依赖/迁移）**：**零锁零表**——不建 `TASK_*`/`HANDOFF_*`、不碰 `ACTIVE_TASK.md`，结束后由主控核查 `git diff` 与验证退出码。
- **中高风险 / 正式任务（里程碑、跨模块、改契约/迁移、整页重构或跨会话）**：
  - 登记精简 [docs/active/ACTIVE_TASK.md](./docs/active/ACTIVE_TASK.md) 与 `docs/active/TASK_<ID>.md`；
  - 派给 GPT 写入时优先用 `codex_dispatch.py --manifest <外部.json> --allow <路径>...`，验收用 `validate_handoff.py --repo . --manifest <外部.json>` 防篡改核查增量；
  - 高风险任务先经独立 `high` 只读线程做 Spec Preflight，交付写 `HANDOFF_<ID>.md`，收口时归档。

| 低频动作 | 查阅位置 |
| --- | --- |
| 本项目门禁、3D 自审清单与设计索引 | [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md) |
| 两级审查、阶段缺陷复盘、里程碑收口与跨会话交接 | Skill `references/workflow.md` |
| App Server 中断、写锁冲突或 `--manifest` 参数 | Skill `references/dispatch.md` |

---

## 3. 代码红线、两级审查与缺陷追踪

- **开源资产与署名红线**：集成 `robin38n/human-muscle-rig` 时必须保留其 `NOTICE.md` 与 CC BY 4.0 / BodyParts3D 署名；严禁复制无开源许可证仓库（如 `alex-chan/movement-lab`）的代码或模型资产。
- **反过度防御与复用**：① 仅校验系统边界，不重复校验内部契约保证值；② 禁吞异常空 `catch` 与无依据假数据兜底；③ 禁为假想需求提前抽象（≥2 处真实复用才抽）；④ 先检索复用现有实现与夹具。
- **两级证据审查（核心防翻车机制）**：
  1. **适用范围（两级必走）**：凡涉及**可见 UI/样式/3D/交互变更**（含无行为变化的可见样式改动），或**高风险非 UI 变更**（共享契约、核心引擎、权限边界、导航返回栈、响应式断点、门禁脚本），均必须完成两级证据审查。仅纯文档/文案小修可由主控直审。
  2. **第一级（执行方必过自审）**：执行方须先在真实宿主浏览器跑通受影响场景并提交可复现证据（快照/命令退出码/视口尺寸/正侧面关键帧与整周期画面，确认全身入画、道具握持无穿模、正向/取消/空态正常）；自审未过或证据缺失禁止派审或交付用户。
  3. **第二级（独立只读 `high` 审查，禁原线程自审）**：针对同一快照核查 diff、自审证据覆盖度与边界，且禁改业务代码。
  - **验收条件必填、修法选填**：审查单必填客观复验通过条件；`候选修法` 选填且非强制参考，执行方发现更优解可直接采用无需再审批，复审按原验收条件验收。
  - **缺陷分级与熔断**：P0/P1 必返工至 `PASS`；P2 仅记录不阻断。连续 2 轮无净收敛或涉需求分歧升级用户裁决。
- **项目级缺陷复盘（[docs/DEFECTS.md](./docs/DEFECTS.md)）**：只记**用户指出**与**双方互审发现**的真问题（自修小错不记）；按大类计数并做「改前 / 改后 + 验收覆盖量」对照；每次大阶段或中间阶段收尾由双 Agent 共审更新并向用户汇报。**晋升全局 Skill 须先获用户明确批准。**

---

## 4. 验证分层、安全与 Git 交付

- **沙箱与宿主分工**：Codex 沙箱运行纯逻辑单测、TypeScript 类型检查与动作资产校验脚本；Antigravity 宿主运行构建、真实浏览器 WebGL2 / Three.js 渲染与全动作交互自审（宿主失败只回传 `命令 + 环境 + 退出码 + 首个失败点 + ~15 行上下文 + 脱敏日志路径`）。
- **验证分层（严格区分“已实测通过”与“未验证”）**：
  - 规范与交接：`validate_handoff.py --repo . --strict-closeout --templates docs/handoff/templates`
  - 工程门禁：`pnpm typecheck`、`pnpm build`（单测与数据校验补齐后启用 `pnpm test`、`pnpm run check:exercises`）
  - 局部开发跑受影响定向单测与静态检查（涉 UI/3D 须真机浏览器走查正向/取消/空态与正侧面整周期，单测不可替代 UI 实测）；里程碑合并前跑全仓总验。
- **安全红线**：代码、夹具、文档、交接与日志严禁含真实凭据/私钥/隐私；禁用 `--dangerously-bypass-approvals-and-sandbox` 与 `--full-auto`。
- **Git 交付**：个人单仓默认“验收通过即提交并推送 `main`（严禁 `git push --force`）”。提交前核对 `git diff --cached --check`，仅暂存本批已验证改动；中文提交信息须与 `git diff --cached` 一致；推送后核对远端一致。
