# 临时跨会话交接单（位于 docs/active/SESSION_HANDOFF.md，续接完成后归档或移入回收站）

> 仅在工作未完且需切换新对话时生成；提交后 SHA 以 `git show -s --format="%H|%cI|%s" HEAD` 为准，严禁含凭据或隐私。

```yaml
transitionId: "<唯一标识>"
milestone: "<当前里程碑>"
lastPassedTaskId: "<最近通过任务>"
nextTaskId: "<下一任务>"
nextFirstAction: "<续接后首个动作>"
activeThreadId: "<关联 threadId 或 N/A>"
```

## 1. 原始完整目标与未完成项

- **原始完整目标**：...
- **已完成与已实测验证**：...
- **未完成项与未验证项**：...

## 2. 新会话首步

1. 执行 `git show -s --format="%H|%cI|%s" HEAD` 与 `git status`，核对基线及 `docs/active/ACTIVE_TASK.md`。
2. 按 `nextFirstAction` 续接 `nextTaskId`；本批次结束或里程碑收口时将本临时文件归档或移入回收站。
