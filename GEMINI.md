# moveRight Antigravity 主控速查

> 本文件仅面向 Antigravity 主控，不重复 [AGENTS.md](./AGENTS.md) 规则，只放日常调度命令与按需指针。

## 1. 常用调度命令（`codex_dispatch.py`）

- Skill 根目录：`C:\Users\32362\.gemini\config\skills\A-gemini-gpt`
- **低风险后端/数据小修（零锁零表、`medium`）**：直接通过 `stdin` 派单，收回 `finalReply` 后核查 `git diff` 与退出码。
- **中高风险实现（`medium` + 沙箱外防篡改运行单）**：
  ```powershell
  $prompt | python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\codex_dispatch.py" --mode start --cwd . --sandbox workspace-write --effort medium --manifest "<外部目录>\run.json" --allow "<路径1>" --allow "<路径2>"
  python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --manifest "<外部目录>\run.json"
  ```
- **独立只读审查 / 调研（`high`、`read-only`）**：加 `--sandbox read-only --effort high`（需联网查资料可加 `--network on`，指定模型加 `--model <name>`）。

## 2. 派单短模板（均须写清最小读入范围，禁贴长历史）

| 场景 | 精简派单模板 |
| --- | --- |
| 轻量小修（`medium`） | 仅读 `<目标文件与测试>`，在 `<授权路径>` 内完成 `<目标>`，跑 `<定向命令>`，回复改动清单与退出码；勿提交。 |
| 正式实现（`medium`） | 核对 `ACTIVE_TASK.md` 与 `docs/active/TASK_<ID>.md`。仅读相关契约与模块，先复用现有代码、守反过度防御红线，按需开 `0–2`（上限 `3`）子代理，写精简 `HANDOFF_<ID>.md`；勿提交。 |
| 调研 / 页面盘点（`high`，只读） | 只读盘点 `<目标页面/模块>` 实际入口、状态、图标、配色与交互，对照 [docs/SPEC.md](./docs/SPEC.md) 输出差异清单，不改任何文件。 |
| 独立审查 / 前审（`high`，只读） | 独立只读按基线核查真实 diff、红线、复用、过度防御与交互证据，仅输出 P0/P1/P2（仅 P0/P1 阻断），禁改业务代码。 |
| 返工（`medium`） | 仅修未收敛 P0/P1 与本轮回归，回传验证退出码后复审至 `PASS`。 |

## 3. 按需查阅指针

- 本项目验收矩阵 / 设计稿索引 / 里程碑收口 → [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md)
- 调度参数 / 写锁冲突（`ACTIVE_WRITER_CONFLICT`）/ 协议恢复 → Skill `references/dispatch.md`
- Spec Preflight / 收口“清锁归档” / 临时跨会话交接 → Skill `references/workflow.md`
