# MoveRight 视觉与交互设计系统索引

> **状态**：已直接落地为真实 Three.js WebGL2 可交互应用（`pnpm dev` → `http://127.0.0.1:5173/`），复用 `robin38n/human-muscle-rig` `v1.2.0` 真人解剖骨骼肌肉模型与实时调色板染色，废弃早期静态 2D 占位页。
> **唯一需求规范**：[docs/SPEC.md](../docs/SPEC.md)

## 设计系统速查（`src/styles/app.css` 对照基准）

| Token | 色值 | 用途 |
| --- | --- | --- |
| `--bg-canvas` | `#090e1a` | 3D 解剖舞台深炭蓝底色 |
| `--bg-panel` | `#111827` | 侧栏与顶栏表面底色 |
| `--bg-elevated` | `#192234` | 卡片、输入框与浮层底色 |
| `--border` | `rgba(148, 163, 184, 0.18)` | 面板细边框 |
| `--muscle-drive` | `#ff4d4f` | 主导发力肌群（暖红） |
| `--muscle-assist` | `#f59e0b` | 协同辅助肌群（琥珀橙） |
| `--muscle-hold` | `#22d3ee` | 核心稳定肌群（青蓝） |
| `--muscle-stretch` | `#60a5fa` | 明显拉伸肌群（冷蓝） |
| `--risk` | `#fb7185` | 错误姿势高风险关节警示脉冲 |
| `--ok` | `#10b981` | 正确姿势 / 应该酸胀正向提示 |
