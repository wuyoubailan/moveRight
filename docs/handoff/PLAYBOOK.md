# moveRight 协作低频操作手册（PLAYBOOK · 按需查阅）

> 平时不加载；通用调度与收口流程见 `A-gemini-gpt` Skill 的 `references/dispatch.md` 与 `references/workflow.md`，本文件只记录本项目专有细则。

## 1. 本项目验收分层矩阵

- **沙箱与宿主分工**：Codex 沙箱负责纯逻辑单测、类型检查与动作数据校验；Antigravity 宿主负责构建与真实浏览器 WebGL2 / Three.js 渲染及交互验收。
- **门禁命令**：
  - 规范与交接校验：`python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --strict-closeout --templates docs/handoff/templates`
  - 代码工程门禁：`pnpm typecheck`、`pnpm build`（单测与动作数据校验脚本由 M2 阶段补充启用 `pnpm test`）

## 2. 本项目设计稿与专有索引

- 唯一需求规范：[docs/SPEC.md](../SPEC.md)
- 设计稿索引：[design/README.md](../../design/README.md)（已直接落地为真实 Three.js WebGL2 交互应用；通用两阶段原则见 Skill `references/workflow.md`）。

## 3. 里程碑收口命令

```powershell
python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --strict-closeout --templates docs/handoff/templates
```
