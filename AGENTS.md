# moveRight AI 协作规范

> **basedOnSkillVersion**: `4.1.0`
> **文档优先级**：[docs/SPEC.md](./docs/SPEC.md)（唯一产品规范） > `AGENTS.md`（协作宪章） > [GEMINI.md](./GEMINI.md)（仅 Antigravity 主控速查）。
> **项目文档**：需求真源见 [docs/SPEC.md](./docs/SPEC.md)；同类缺陷改前/改后见 [docs/DEFECTS.md](./docs/DEFECTS.md)；目录见 [docs/README.md](./docs/README.md)。需求变更须同步更新 [docs/SPEC.md](./docs/SPEC.md) 并提醒用户。

---

## 1. 角色分工、思考档位与三问划界

默认单写者操作同一检出目录；并行写入用独立 worktree。**有 Gemini 时，全部前端、3D 渲染、姿态/道具绑定、相机取景、交互与动作驱动数据由 Gemini 100% 单人闭环；GPT 仅承接可脱离界面独立验收的离线校验/资料调研与独立只读审查。**

### 派单三问划界（任一不过即由 Gemini 单人实现，GPT 只读审查）
1. **行为**：是否决定页面状态、导航、手势、播放、布局、3D 渲染或用户反馈？涉及即归 Gemini。
2. **接口**：能否定死输入/输出/错误/取消与清理，脱离界面用固定夹具独立验收？不能即归 Gemini。
3. **收益**：GPT 能否独立交付、Gemini 直接接线？需来回改同一控制器或磨逐帧表现，保留单人闭环。

### 双模型思考档位与边界（全员最低 `Medium`/`medium`，禁 `Low`/`low`）

| 模型 | 思考档位与职责 | 可写路径与边界 |
| --- | --- | --- |
| **Gemini Neon** | 规划/方案/常规审查 `High`；跨模块架构/全局设计稿/核心终审 `XHigh`（上限）；编码与 3D/浏览器联调 `Medium` | 总控、契约、全部前端/Three.js 3D/姿态道具/动作驱动/UI、状态锁、缺陷汇总与 Git；`docs/active/`、`docs/handoff/`、`docs/SPEC.md`、`docs/DEFECTS.md`、`docs/README.md`、`design/`、`src/App.tsx`、`src/main.tsx`、`src/components/`、`src/pages/`、`src/styles/`、`src/three/`、`src/data/`、`public/`；禁同模型冒充独立审查 |
| **Gemini Helium** | 默认仅受控短命执行子代理：`Medium`（单文件复杂可 `High`），常规禁主导规划/设计/审查；**仅当用户主动说明 Neon 没额度或显式切换时可临时接管编排（Agent 严禁自行查额度或擅自降级）** | 常规仅改最小交接包锁死局部文件，禁擅自提交/推送或递归派生；**临时接管仍须遵守共享契约/根配置/依赖/迁移/权限/发布审批，正式审查必走独立 GPT/Codex 只读线程（Helium 自审不计）** |
| **Codex · GPT** | 编码与并行子代理固定 `medium`；规划/调研/常规审查 `high`；高风险前审/跨模块契约/里程碑终审/冲突 `xhigh`；**`max` 仅作 GPT 专属极端攻坚** | 解耦离线调研/动作资产校验脚本/纯逻辑单测/授权无 UI 计算模块；`docs/active/HANDOFF_*.md`、`REVIEW_*.md`、`docs/research/`、`scripts/`、`tests/` 及授权非 UI 路径；有 Gemini 时禁改任何前端/3D/UI；无 Gemini 时 `medium` 接管前端，恢复后 Gemini 视觉复核 |

- **微小跨界豁免**：单次低风险顺手修（`≤2` 文件、`≤20` 行，不触及契约/根配置/依赖/迁移/权限/返回栈/可见 UI 或 3D/发布脚本）允许直接修改，摘要注明并由主控核 diff。
- **特殊路径与子代理**：改根配置（`package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`tsconfig.json`、`vite.config.ts`、`vitest.config.ts`）/依赖须授权；改共享契约（`src/types/`）须先报影响确认；执行方禁暂存/提交/推送。GPT 不可用时单 AI 独立只读复核记 `SOLO-AI` 并在恢复后补审；Codex 并行子代理 `0–2`（上限 `3`）个且固定 `medium`。

---

## 2. 缓存锁档、任务切片与工作台

- **单对话锁档保缓存**：同一对话/线程全程固定单一 `model + effort/thinking_level`，禁中途切档（防 100% 前缀缓存失效）。短命有界切片派子代理；规划/设计稿转连续 3D/UI/浏览器联调时冻结 `SPEC.md`/`TASK.md` 并新开 `Neon Medium` 对话；**正式独立审查必新开独立只读对话/线程**（主控+子代理 ≠ 独立审查）。
- **任务切片硬规则**：按「契约边界 → 读写分离 → 物理单写者 → 阶段串接」切分；健康切片读入 `≤8` 文件、写入 `1–5` 文件、独立命令可验、子代理 `≤4` 轮收敛；完整前端/3D 交互链、契约/迁移/根配置禁拆多写者。派单必填最小交接包 5 项（`readScope`/`allowedPaths`/`contract`/`acceptance`/`stopAndEscalate`）。
- **工作台与两档任务**：干活只盯 `docs/active/`（常驻 [ACTIVE_TASK.md](./docs/active/ACTIVE_TASK.md)、临时 `SESSION_HANDOFF.md` 与当前任务包），收口统一迁入 `docs/handoff/archive/<阶段>/`。低风险小修**零锁零表**；正式任务登记锁与 `TASK_<ID>.md`，派 GPT 写入优先加 `--manifest <外部.json> --allow <路径>...`。

| 按需查阅 | 位置 |
| --- | --- |
| 6 场景档位矩阵、Neon/Helium 边界、缓存编排与切片决策树 | Skill `references/cache-slicing.md` |
| 本项目门禁、3D 自审清单与设计索引 | [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md) |
| 两级审查细则、前审、缺陷复盘、收口与交接 | Skill `references/workflow.md` |
| `codex_dispatch.py` 调度、实时进展、写锁冲突与 `--manifest` | Skill `references/dispatch.md` |

---

## 3. 代码红线、两级审查与缺陷追踪

- **开源资产与署名红线**：集成 `robin38n/human-muscle-rig` 时必须保留其 `NOTICE.md` 与 CC BY 4.0 / BodyParts3D 署名；严禁复制无开源许可证仓库（如 `alex-chan/movement-lab`）的代码或模型资产。
- **反过度防御与复用**：① 仅校验系统边界；② 禁吞异常空 `catch` 与无依据假数据兜底；③ `≥2` 处真实复用才抽象；④ 优先复用既有实现与夹具。
- **两级证据审查**：凡涉**可见 UI/样式/3D/交互**或**高风险非 UI 变更**（契约/核心引擎/权限/返回栈/断点/门禁脚本），必走两级：① 执行方先跑通真实宿主浏览器自审并交可复现证据（正侧面关键帧与整周期画面、全身入画、道具握持无穿模、正向/取消/空态正常；未过禁派审/交付）；② 独立只读 `high`（高风险/终审/冲突用 `xhigh`，极端攻坚显式 `max`）新线程盲审同一快照。审查单必填客观复验条件，`候选修法`非强制；P0/P1 返工至 `PASS`，P2 记录不阻断，连 2 轮无收敛升级用户裁决。
- **项目级缺陷复盘（[docs/DEFECTS.md](./docs/DEFECTS.md)）**：只记用户指出与双方互审真问题，做「改前 / 改后 + 验收覆盖量」对照，阶段收尾共审更新并汇报；**晋升全局 Skill 须用户批准**。

---

## 4. 验证分层、安全与 Git 交付

- **沙箱与宿主分工**：Codex 沙箱运行纯逻辑单测、TypeScript 类型检查与动作资产校验脚本；Antigravity 宿主运行构建、真实浏览器 WebGL2 / Three.js 渲染与全动作交互自审（宿主失败仅回传 `命令 + 环境 + 退出码 + 首个失败点 + ~15 行上下文 + 脱敏日志路径`）。
- **验证分层（严格区分“已实测通过”与“未验证”）**：
  - 规范与交接：`validate_handoff.py --repo . --strict-closeout --templates docs/handoff/templates`
  - 工程门禁：`pnpm typecheck`、`pnpm build`（单测与数据校验补齐后启用 `pnpm test`、`pnpm run check:exercises`）
  - 局部跑定向单测与静态检查（涉 UI/3D 须真机浏览器走查正向/取消/空态与正侧面整周期，单测不可替代 UI 实测）；里程碑合并前跑全仓总验。
- **安全与 Git 交付**：代码/夹具/文档/交接/日志严禁含凭据/私钥/隐私，禁用 `--dangerously-bypass-approvals-and-sandbox` 与 `--full-auto`。个人单仓默认“验收通过即提交并推送 `main`（严禁 `git push --force`）”。提交前核对 `git diff --cached --check`，仅暂存已验证改动，中文提交信息与 diff 一致，推送后核对远端。
