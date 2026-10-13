# DARPA Agent 与 Prompt 资源重构

2026-10-13，用户确认 Harness 提供 Agent 定义基础能力及内置子智能体，Applications 定义具体主智能体和专属子智能体，也可复用内置角色；随后授权开始重构，并要求考虑 Prompt 共享。

## 最终归属

以下路径相对开发机 `darpa_backend/app/modules/agent/`：

```text
agent/
├── bootstrap.py
├── harness/
│   ├── assistants/
│   │   ├── base.py / manager.py / bundle.py
│   │   └── builtin/
│   │       └── <role>/
│   │           ├── definition.py
│   │           └── prompts/zh.md
│   └── prompts/
│       ├── CHANGELOG.md
│       └── shared/zh/process_language.md
└── applications/
    ├── chat/
    │   ├── assistant/{definition.py,prompts/zh.md}
    │   ├── wiki_fixer/{definition.py,prompts/zh.md}
    │   └── subagents/                 # 五个配置变体，继承内置 Prompt
    └── persona/
        └── assistant/{definition.py,prompts/zh.md}
```

六个内置角色为 researcher、synthesizer、data_analyst、writer、reviewer、diagram_designer。应用角色包入口继续导出原定义类，保留调用路径。基础定义不自动注册内置角色，由 bootstrap 统一装配；依赖方向为 Applications → Harness。

## Prompt 共享方式

- 整份 Prompt：应用子类继承内置角色的 `prompt_path`，资源归属不随子类目录改变。
- 共享片段：Jinja 静态 include 原位展开，使用相同渲染上下文。调研、写作、数据分析 Prompt 原有相同的七行语言规范提取为 `harness/prompts/shared/zh/process_language.md`。
- 场景附录：沿用 `prompt_appendix_paths`，按声明顺序追加。
- 应用内部共享片段由应用维护；无需提前创建没有消费者的共享目录。

主模板和附录路径统一相对 `agent/`，支持根路径的 `{runtime_language}`。include/import/extends 依赖按 Jinja 字面资源名解析，不在依赖中替换语言占位符。启动时递归校验资源缺失、语法错误、动态依赖及循环；校验与运行使用同一加载器。打包规则 `app.modules.agent = ["**/prompts/**/*.md"]` 覆盖角色、Harness 共享片段及未来应用共享片段。

## 验证与实施边界

- 14 个角色、搜索开启／关闭，共 28 组迁移前后完整渲染逐字节一致。
- 真实 AssistantBundle 验证附录顺序；删除附录后启动校验拒绝。
- Wheel 包含全部 10 份当前模板资源，不含旧 `prompts/default/` 或 `harness/subagents/` 文件；从解压后的安装包实际导入，再验证渲染和附录。
- 独立源码复审通过，复审者没有独立执行测试。
- 测试治理检查通过；全套非 external 回归 **1,325 passed、2 skipped、30 deselected**，17 条 warning，用时 719.25 秒。未运行 external 测试，也未用模型输出评估行为质量；本轮等价验证针对 Prompt 装配后的文本。

远端目标为 `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/darpa_backend`，任务起点 HEAD 为 `5993126`。开发机原有主 Prompt 精简、交付区和 presentation 重构等并行未提交修改，本轮以开始时工作树快照制作增量补丁，保留原改动与知识库 TODOS 暂存内容。由于移动的 Prompt 和部分共享文件依赖这些既有修改，不混合创建后端提交；未 push、部署或重启服务。

后端维护说明位于 `docs/experience/assistant-prompt-resources.md`。基线、补丁与验证日志保存在远端 `.test-impact/assistant-resources-20261013/`。第一次打包发现旧 build 缓存包含已删除目录，已将原 build 可恢复地移入上述证据目录，再干净构建。

## 工作区提交

同日用户明确要求整理并提交 DARPA 工作区。检查已有改动与验证记录后，按以下范围提交：

- 后端 `9e06473`：知识库接入与后续维护待办，包含暂存区和工作树中的完整文档。
- 后端 `a018014`：Agent 定义及共享 Prompt、主 Prompt 精简、交付区文件与图片资源处理、presentation 命名重构及相关测试。共 116 个文件，这些修改共用 bootstrap、角色定义和资源配置，作为一组提交。
- 前端 `291e971`：项目协作规则。

两个后端提交分别运行 `quality_gate.py commit --staged`，均为 946 passed、2 skipped、6 deselected；日志为上述证据目录中的 `commit-todos.log` 和 `commit-agent.log`。本次只整理已有改动，没有新增功能代码；先前完整非 external 回归结果仍见上文。提交后前后端 `git status --short` 均为空，保留忽略的运行数据及验证材料。未推送、部署或重启服务。
