# moveRight Antigravity 主控速查

> 仅面向 Antigravity 主控，不重复 [AGENTS.md](./AGENTS.md)，只放调度与指针。

## 1. 锁档与派单铁律

- **不中途切档**：单对话锁死模型与档位；规划冻结后，长交互 3D/UI 编码新开 `Neon Medium`，短命活派 `Neon Medium`/`Helium Medium` 子代理（仅当用户主动说明 Neon 没额度或显式切换时 Helium 可临时编排，Agent 严禁自行查额度或擅自降级）。
- **对齐 `--cwd`**：始终传 `moveRight` 仓库根（`.`）为 `--cwd`（归入 Codex App 对应项目）；`stderr` 默认实时输出进展（`--quiet-progress` 关闭）。
- **切档/盲审必新开**：角色或档位变化、独立审查一律 `--mode start`。

## 2. 调度命令（`codex_dispatch.py`；禁 `low`）

- Skill 根目录：`C:\Users\32362\.gemini\config\skills\A-gemini-gpt`

```powershell
# 解耦实现（medium；中高风险加 --manifest）
$prompt | python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\codex_dispatch.py" --mode start --cwd . --sandbox workspace-write --effort medium --network off --manifest "<外部>\run.json" --allow "<路径>"
python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --manifest "<外部>\run.json"
```

- **独立只读（`--sandbox read-only --network off`，确需联网加 `--network on`）**：常规调研/审查 `--effort high`；高风险前审/终审/冲突 `--effort xhigh`；极端攻坚显式 `--effort max`。

## 3. 派单短模板（带最小交接包 5 项，禁贴长历史）

| 场景 | 精简模板 |
| --- | --- |
| 解耦实现（`medium`） | 仅读 `<readScope>`，在 `<allowedPaths>` 按 `<contract>` 实现并跑 `<acceptance>`，遇模糊按 `<stopAndEscalate>` 停报；勿提交。 |
| 独立审查（`high`/`xhigh`/`max`） | 独立只读核查 `<快照/diff>` 与自审证据，输出 P0/P1/P2 与客观复验条件（修法非强制），禁改代码。 |
| 返工（`medium`） | 仅修未收敛 P0/P1 与回归，回填方案与退出码后复审至 `PASS`。 |

## 4. 按需指针

- 档位 / Neon-Helium / 缓存切片 → Skill `references/cache-slicing.md`
- 调度 / 实时进展 / 写锁冲突 → Skill `references/dispatch.md`
- 两级审查 / 缺陷复盘 / 收口 → Skill `references/workflow.md`
- 本项目门禁 / 3D 自审清单 / 缺陷 → [PLAYBOOK.md](./docs/handoff/PLAYBOOK.md) · [DEFECTS.md](./docs/DEFECTS.md) · [docs/README.md](./docs/README.md)
