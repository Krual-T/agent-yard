# incidents

## 文档

* [DATGS 百炼 Token 限流导致交付回复中断](/semantic/entities/projects/datgs/incidents/bailian-token-throttle.md) - 恢复 9 月 28 日会话 9d024f33 的 429 限流证据、已保存稿件、追问后恢复与错误提示缺口
* [DATGS prod 历史思考耗时误显示小于一秒](/semantic/entities/projects/datgs/incidents/historical-duration-zero.md) - 恢复历史 Agent Session 耗时为零、前端误显示小于一秒的生产排查结论与修复边界
* [DATGS Agent 聊天 PPT 上传排查](/semantic/entities/projects/datgs/incidents/ppt-upload-formats.md) - 2026年11月16日用本人原文件复现：内部为PPTX但后缀为ppt，prod和test均在后端内容校验拒绝；样本没有幻灯片，按pptx解析也没有有效文字
* [DATGS 生产问答残句被标为完成](/semantic/entities/projects/datgs/incidents/short-answer-stop.md) - 恢复生产残句证据及 PR 824 收窄范围：只调整 default 与 quick-insight，保留显式子模型及其他体系
* [AI4SS、箴研子智能体流式积压与三种 Harness 的处理方式](/semantic/entities/projects/datgs/incidents/subagent-stream-backlog.md) - 核对三个产品入口的逐增量发布路径，复现并行交错使现有合批失效，对比 Pi、DeepSeek Harness 和 Codex CLI 的实际代码
* [DATGS prod 网页读取故障排查](/semantic/entities/projects/datgs/incidents/web-reader-incident.md) - 恢复 2026-08-27 prod 网页阅读失败的根因、线上实现缺口和待执行修复
* [DATGS prod Workspace Tree 同名草稿目录](/semantic/entities/projects/datgs/incidents/workspace-tree-collision.md) - 恢复 prod 会话同名草稿目录的根因、开发分支修复与待处理边界
