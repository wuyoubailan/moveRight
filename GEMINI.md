# moveRight Antigravity 主控速查

> 本文件仅面向 Antigravity 主控，不重复 [AGENTS.md](./AGENTS.md) 规则，只放日常调度命令与按需指针。

## 1. 常用调度命令（`codex_dispatch.py`）

- Skill 根目录：`C:\Users\32362\.gemini\config\skills\A-gemini-gpt`
- **低风险解耦小修（零锁零表、`medium`）**：直接通过 `stdin` 派单，收回 `finalReply` 后核查 `git diff` 与退出码。
- **中高风险解耦实现（`medium` + 沙箱外防篡改运行单）**：
  ```powershell
  $prompt | python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\codex_dispatch.py" --mode start --cwd . --sandbox workspace-write --effort medium --network off --manifest "<外部目录>\run.json" --allow "<路径1>"
  python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --manifest "<外部目录>\run.json"
  ```
- **独立只读审查 / 调研（`high`、`read-only`）**：加 `--sandbox read-only --effort high --network off`（确需联网查资料再加 `--network on`）。

## 2. 派单短模板（均须写清最小读入范围，禁贴长历史）

| 场景 | 精简派单模板 |
| --- | --- |
| 轻量解耦小修（`medium`） | 仅读 `<目标文件与测试>`，在 `<授权路径>` 内完成 `<目标>`，跑 `<定向命令>`，回复改动清单与退出码；勿提交。 |
| 正式解耦实现（`medium`） | 核对 `docs/active/ACTIVE_TASK.md` 与 `docs/active/TASK_<ID>.md`。仅读相关契约与模块，先复用现有代码、守反过度防御红线，写精简 `docs/active/HANDOFF_<ID>.md`；勿提交。 |
| 调研 / 盘点（`high`，只读） | 只读盘点 `<目标模块/文档>`，对照 [docs/SPEC.md](./docs/SPEC.md) 输出差异清单，不改任何文件。 |
| 独立审查 / 前审（`high`，只读） | 独立只读核查 `<快照/diff>`、自审证据覆盖度、红线与边界，仅输出 P0/P1/P2，必填客观复验通过条件，候选修法选填且标明非强制，禁改业务代码。 |
| 返工（`medium`） | 仅修未收敛 P0/P1 与本轮回归，回填采纳/更优方案及验证退出码后复审至 `PASS`。 |

## 3. 按需查阅指针

- 本项目验收矩阵 / 3D 自审清单 / 里程碑收口 → [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md)
- 项目级同类缺陷改前/改后追踪 → [DEFECTS.md](./docs/DEFECTS.md)
- 文档目录速查 → [docs/README.md](./docs/README.md)
- 调度参数 / 写锁冲突 / 收口与交接 → Skill `references/dispatch.md`、`references/workflow.md`
