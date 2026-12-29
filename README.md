# MoveRight · 3D 居家运动发力拆解与解剖可视化

> 用可交互 3D 人体肌肉骨骼模型，拆解居家训练动作的**正确发力路径、关节安全区间、正误姿势对比与目标肌群实时激活**。

## 核心特性（规划中）

- **3D 解剖人体与实时肌肉高亮**：基于开源解剖骨架底座 [robin38n/human-muscle-rig](https://github.com/robin38n/human-muscle-rig)（328 个独立肌肉/骨骼/肌腱结构、118 个可编程关节），区分**主导肌 / 协同肌 / 稳定肌 / 拉伸肌**并支持 X 光透视与任意视角旋转。
- **居家器材优先**：首批覆盖**哑铃（Dumbbell）**、**臂力棒（Power Twister）**、**单杠（Pull-up Bar）**与**基础徒手（Bodyweight）**高频动作，并实现 3D 器械形态联动（含臂力棒弯曲形变与反弹警示）。
- **发力与姿势拆解**：
  - 动作分期时间轴（预备 / 向心发力 / 顶峰收缩 / 离心控制），支持播放、暂停、逐帧拖拽与倍速控制；
  - 3D 发力方向箭头、关节角度指示与呼吸节奏提示；
  - **正确姿势 vs 常见代偿错误**一键切换对比，标注受伤风险部位与纠正口令。

## 文档与协作规范

- 唯一产品与技术规范：[docs/SPEC.md](./docs/SPEC.md)
- 双 Agent 协作宪章（Gemini 负责设计稿与可见 UI/3D 视觉，GPT 负责生物力学数据/核心计算/校验与独立审查）：[AGENTS.md](./AGENTS.md)

## 致谢与许可

- 3D 解剖模型底座复用 [robin38n/human-muscle-rig](https://github.com/robin38n/human-muscle-rig)（代码 MIT，BodyParts3D 衍生解剖资产 CC BY 4.0，集成模型时须同步保留 `NOTICE.md` 署名）。
