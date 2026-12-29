# MoveRight · 3D 居家运动发力拆解与解剖可视化

> 用可交互 Three.js 3D 人体肌肉骨骼模型，拆解居家训练动作的**正确发力路径、关节安全区间、正误姿势对比与目标肌群实时激活**。

## 核心特性（规划与开发中）

- **3D 解剖人体与实时肌肉高亮**：基于开源解剖骨架底座 [robin38n/human-muscle-rig](https://github.com/robin38n/human-muscle-rig) `v1.2.0`（328 个独立肌肉/骨骼/肌腱结构、118 个可编程关节），按发力角色区分**主导肌 / 协同肌 / 稳定肌 / 拉伸肌**，支持 X 光透视与 360° 视角观察。
- **居家器材优先**：首批聚焦**哑铃（Dumbbell）**、**臂力棒（Power Twister）**、**单杠（Pull-up Bar）**与**基础徒手（Bodyweight）** 12 个高频动作，联动 3D 器材形态（含臂力棒弹性弯曲形变与安全警示）。
- **动作分期与正误对比**：
  - 时间轴拆解（预备 / 向心发力 / 顶峰收缩 / 离心控制），支持播放、暂停、逐帧拖拽与倍速；
  - 3D 发力方向箭头、末端轨迹线、关节安全角度与呼吸节奏提示；
  - **正确姿势 vs 常见代偿错误**切换对比，标注高风险受力关节与纠正口令。

## 文档与双 Agent 协作规范

- 唯一产品与技术规范：[docs/SPEC.md](./docs/SPEC.md)
- 双 Agent 协作宪章（`A-gemini-gpt` v3.0.0：Gemini 负责设计稿与可见 UI/3D 视觉，GPT 负责生物力学资料/运动学核心/校验与独立只读审查）：[AGENTS.md](./AGENTS.md)
- 生物力学与解剖映射资料（M0 阶段沉淀）：`docs/research/`

---

## 开源协议与第三方引用声明（License & Attribution）

### 本项目代码许可
- **MoveRight 自研代码与文档**：采用 **[MIT License](./LICENSE)** 开源。

### 引用的开源 3D 解剖底座（必须保留署名）
本项目的 3D 人体骨骼肌肉模型与解剖元数据（位于 [public/assets/human-muscle-rig/](./public/assets/human-muscle-rig/)）直接引用自开源项目 **[robin38n/human-muscle-rig](https://github.com/robin38n/human-muscle-rig)**（Release `v1.2.0`）：

- **上游代码与管线许可**：[MIT License](https://github.com/robin38n/human-muscle-rig/blob/main/LICENSE)
- **上游发布模型与元数据资产许可**：[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/)
- **完整第三方声明文件**：[public/assets/human-muscle-rig/human-muscle-rig.NOTICE.md](./public/assets/human-muscle-rig/human-muscle-rig.NOTICE.md)

按上游 CC BY 4.0 协议要求，完整保留以下署名（后续也会在网站界面关于/许可区展示）：

> human-muscle-rig © 2026 Robin Neubauer, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Adapted from BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/).
