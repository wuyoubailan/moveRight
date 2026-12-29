# moveRight 文档目录速查

> 日常干活只盯 **`docs/active/`**；看产品规范与同类错题看 **`docs/SPEC.md`** 与 **`docs/DEFECTS.md`**；已完成阶段归档在 **`docs/handoff/`**。

| 路径 | 用途 | 生命周期 |
| --- | --- | --- |
| [docs/SPEC.md](./SPEC.md) | 唯一产品与技术需求规范 | 长期维护（只留最新） |
| [docs/DEFECTS.md](./DEFECTS.md) | 项目级同类缺陷累计与「改前 / 改后」改进对照 | 阶段收尾共审更新 |
| `docs/active/` | **进行中工作台**：常驻写锁 `ACTIVE_TASK.md`、临时 `SESSION_HANDOFF.md` 及本阶段 `TASK_*` / `HANDOFF_*` / `REVIEW_*` | 阶段收口后把 `TASK_*/HANDOFF_*/REVIEW_*` 统一迁入 `docs/handoff/archive/<阶段>/`，`ACTIVE_TASK.md` 留原地复位 `IDLE` |
| `docs/handoff/archive/` | 已验收完成的历史阶段归档与阶段总结 | 长期沉淀 |
| [docs/handoff/PLAYBOOK.md](./handoff/PLAYBOOK.md) | 本项目门禁命令、3D 自审必查项与低频操作手册 | 按需查阅 |
| `docs/handoff/templates/` | 项目内空白任务/交付/审查/交接模板 | 静态参考 |
| `docs/research/` | 生物力学、[权威循证动作档案](./research/EXERCISES_AUTHORITY_DOSSIER.md) 与 [human-muscle-rig 资产映射](./research/HMR_ASSET_MAP.md) | 长期参考 |
