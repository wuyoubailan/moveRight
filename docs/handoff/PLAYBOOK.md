# moveRight 协作低频操作手册（PLAYBOOK · 按需查阅）

> 平时不加载；通用调度、两级审查、缺陷复盘与收口流程见 `A-gemini-gpt` Skill 的 `references/dispatch.md` 与 `references/workflow.md`，本文件只记录本项目专有细则。

## 1. 本项目验收分层矩阵

- **沙箱与宿主分工**：Codex 沙箱负责离线资产校验脚本、纯逻辑单测与独立只读审查；Antigravity 宿主负责全部前端/Three.js 实现、构建与真实浏览器 WebGL2 渲染及交互自审。
- **门禁命令**：
  - 规范与交接校验：`python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --strict-closeout --templates docs/handoff/templates`
  - 代码工程门禁：`pnpm typecheck`、`pnpm build`（单测与数据校验补齐后启用 `pnpm test`、`pnpm run check:exercises`）

## 2. 本项目核心索引与 3D 专有自审必查项

- 唯一需求规范：[docs/SPEC.md](../SPEC.md)
- 项目级缺陷复盘（改前/改后追踪）：[docs/DEFECTS.md](../DEFECTS.md)
- 文档目录速查：[docs/README.md](../README.md)
- 视觉规范索引：[design/README.md](../../design/README.md)
- **3D 与 UI 专有自审必查项（派审前逐项核对）**：
  1. **完整全身取景**：桌面端与窄屏下，站姿、卧姿、悬垂动作的头、脚与器械均完整落于可视区域且不被上下浮层遮挡；
  2. **双视角零穿模**：每个新增或修改的动作须在正面与侧面观察整段动画周期（含端点与过渡帧），确认手部紧握道具、无器械/肢体穿透头部或躯干；
  3. **真实逐肌肉染色**：已接上游 `effort` 曲线与 `stretch` 拉伸率的动作须核对左右侧 ID 与阶段亮暗变化，界面标注模型估算；
  4. **无 AI 味噪音与交互闭环**：无装饰 emoji 堆砌、无冗余标签云；核查正向操作、清空/重置、空态、三语切换、正误切换与 X 光切换。

## 3. 里程碑收口命令

```powershell
python "C:\Users\32362\.gemini\config\skills\A-gemini-gpt\scripts\validate_handoff.py" --repo . --strict-closeout --templates docs/handoff/templates
```
