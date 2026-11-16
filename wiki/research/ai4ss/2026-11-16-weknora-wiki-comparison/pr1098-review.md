---
type: Code Review
title: DATGS 后端 PR1098：Wiki 内核对齐意图复审
description: 六项缺口已修复并更新原PR；后端296项、前端相关35项通过，保留模型质量与扩展回归边界
tags: [datgs, ai4ss, wiki, weknora, code-review]
status: draft
generated:
  by: agent:jarvis
  at: 2026-11-17T02:41:49+08:00
sources:
  - id: original-request
    resource: conversation://codex/01a1e2e1-ce4a-7e20-9c22-f8df4be6d34b
    author: human:tang-shaokun
    title: 完全对齐WeKnora实际内核并授权开始实现
  - id: review-request
    resource: conversation://codex/01a1e466-78c1-7713-a28f-688fccf0765e
    author: human:tang-shaokun
    title: 审阅Wiki后端PR是否符合当时开发意图
  - id: pull-request
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/change/1098
    author: project:datgs-backend
    title: 对齐WeKnora的AI4SS Wiki增量生成与维护内核
  - id: reference
    resource: https://github.com/Tencent/WeKnora/tree/ad9149dd1bd27eafcdd100a6ab48dfbce26080c3
    author: project:Tencent-WeKnora
    title: 本轮对齐使用的固定官方源码
  - id: index-failure-reproduction
    resource: command://ssh/fayu-dev-tsk/tmp/pr1098-review-index-failure.log
    author: agent:jarvis
    title: 正式API与真实PostgreSQL复现INDEX死信后资料仍finalizing
  - id: generation-reproduction
    resource: command://ssh/fayu-dev-tsk/tmp/pr1098-review-generation.log
    author: agent:jarvis
    title: 公开生成入口接受40次重复段落的确定性回放
  - id: explicit-finalize-reproduction
    resource: command://ssh/fayu-dev-tsk/tmp/pr1098-review-forced-finalize.log
    author: agent:jarvis
    title: 关闭自动生成后显式Wiki重建跳过补链与导览的真实数据库复现
  - id: repair-source
    resource: https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/commit/ce647143fd6f87e56606c384664e5d0f020f87b9
    author: agent:jarvis
    title: 六项缺口修复及HTML兼容回归
  - id: repair-validation
    resource: command://ssh/fayu-dev-tsk/tmp/pr1098-fixes-backend-final.log
    author: agent:jarvis
    title: 最终源码18个相关测试文件296项通过
  - id: repair-model-replay
    resource: command://ssh/fayu-dev-tsk/tmp/pr1098-fixes-eval-20261117/report.md
    author: agent:jarvis
    title: 同一合成资料三档粒度及受影响提示修订的真实模型回放
---

# DATGS 后端 PR1098：Wiki 内核对齐意图复审

**当前判断（2026-11-17）：主体机制符合原意，复审指出的六项缺口已修复并更新原PR。**

本人在本会话授权修复，随后明确“12这两个也一起修了”，本轮覆盖全部六项。后端来源为
`ce647143fd6f87e56606c384664e5d0f020f87b9`，通过普通merge同步`develop@6f20bf35`；
配套[前端PR1429](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-frontend/change/1429)
来源为`8f422710054990730dc3ccb18599fcd334094636`，同步`develop@aa7790f18`。均沿用原分支，未合并部署。

| 复审问题 | 修后行为 |
| --- | --- |
| 1．表格补链破坏列及重复嵌套 | 新生成资料导读和主题页通过Prompt统一HTML；正文、历史复用现有安全渲染器，兼容旧Markdown。代码按表格上下文转义，保留HTML实体与原位置，补链、出链、重映射及死链清理保持幂等 |
| 2．索引死信后资料卡在处理中 | 带`finish_material`的INDEX耗尽重试会明确失败、清零待办并保存错误；重投可恢复。普通索引刷新及旧快照不抢资料状态，新WIKI接管时撤销旧INDEX完成意图 |
| 3．关闭自动后的显式重建跳过收尾 | `force_wiki`经整批逻辑或、pending合并及死信重投持续保留，覆盖补链、导览和目录清理；`wiki_enabled`总开关继续生效 |
| 4．循环和异常膨胀缺少拒写 | 摘要、主题融合及撤回在保存前执行代码校验；允许来源撤回缩短正文时仍检查循环，HTML标签开销不触发膨胀误报 |
| 5．粒度只有枚举名 | 首轮、全文补漏、分段回退共用明确的三档筛选规则，补漏句也按当前粒度约束；这部分由Prompt控制语义 |
| 6．完成资料分块启停未传播 | 停用复用持久RETRACT更新受影响正文，保留同资料有效块、其他来源、独立人工引用及历史；恢复触发WIKI。自动/Wiki关闭时保留正文并登记过时问题，快照与CAS保护在途变更 |

最终后端18个文件共**296项通过**，覆盖生成、链接、来源、生命周期、队列及Wiki/资料API；
前端相关**35项及类型检查通过**，Ruff、格式及正常提交静态门禁通过。扩展前端AI4SS回归187项通过，
一项未改动的ResearchLauncher测试仍期望`after_current`，实际流程为`immediate`，单独执行同样失败。
确定性用例使用真实PostgreSQL及生产鉴权，模型和ES为HTTP协议桩。

真实DeepSeek Pro用同一份合成资料做6轮、52次调用，累计198.982秒。最终focused得到三个核心主题，
HTML表格保留原始竖线、42/84和历史行。standard、exhaustive的观察来自前序Prompt版本；
最终补漏句仅复跑focused。新事实在主题页间的分配仍有波动，逐轮版本和边界见后端维护经验，
不把机械规则通过或单次样例作为事实覆盖可靠性估计。

下方保留11月16日固定来源的缺陷依据及初次复现，供核对问题与修法。

## 首次复审范围（2026-11-16）

本次读取了原始对话、当前PR正文、固定来源代码及直接消费者。用户明确要求“完全对齐weknora的做法”，并解释不要求逐字段对齐；随后确认的范围包括知识形成、页面与目录组织、持续维护，以及并发和失败恢复。完整性按这些行为判断。

首次审阅来源固定为 `76fade2b8568b29067c29f5dc93b884fed5729cf`，分支 `user/tangshaokun/weknora-wiki-core`。最初基线为 `develop@7a8d4f2f`；当时fetch后的目标为 `50db6727d85c6616d8e81231c3d761548d09678d`，新增3次提交均属于审验模块。首次审阅未修改应用源码、业务数据、服务或远端PR。

## 首次复审发现的问题（均已修复）

### P2：自动补链破坏表格，重复执行继续嵌套

[wiki_rules.py:265](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/wiki_rules.py#L265)对表格普通提及插入 `[[slug|名称]]`，没有转义作为双链分隔符的竖线。Markdown表格会把它解释为新的列分隔。

直接调用真实 `linkify_content`、`outbound_links` 及项目使用的表格解析器，得到：

```text
原行：       | Beta | 42 |
第一次补链： | [[concept/beta|Beta]] | 42 |
第二次补链： | [[concept/beta|[[concept/beta|Beta]]]] | 42 |
```

原始解析单元格为 `Beta / 42`，第一次补链后变为 `[[concept/beta / Beta]]`，数值42退出解析结果；真实出链为空，重复执行不幂等。原始字符串仍保留42，问题发生在表格结构和链接解析。现有 `test_linkify_preserves_table_quote_and_crlf` 只断言生成字符串，预期本身包含未转义竖线。

建议按表格上下文转义双链分隔符，并用“补链→重新解析→再补链”验证列值、目标身份及幂等性。它直接影响用户要求的知识网络和资料内容保留。

### P2：关闭自动Wiki后，索引死信让资料永久停在处理中

[knowledge_repository.py:938](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/repositories/knowledge_repository.py#L938)新增关闭Wiki或自动生成时走 `INDEX_TASK` 的流程；它负责完成资料生命周期。失败路径 [task_repository.py:509](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/repositories/task_repository.py#L509)在重试耗尽时只收口 `WIKI_TASK`。

隔离用例通过正式HTTP上传与配置、真实PostgreSQL和生产任务入口执行，ES使用HTTP协议桩。连续6次 `knowledge.index_unavailable` 后：

```json
{"pending": [], "dead_letter_task": "knowledge.index", "fail_count": 6,
 "parse_status": "finalizing", "pending_subtasks_count": 1,
 "error_message": null, "processed_at": null}
```

期望资料进入明确终态的断言失败：`1 failed in 28.52s`。任务已不存在，前端仍会持续显示处理。建议为携带 `finish_material` 的索引任务补全失败终态、错误及重试衔接。

### P2：关闭自动生成后，显式重建Wiki跳过补链和导览

主生成允许用户显式重建时通过 `force_wiki` 绕过自动开关，但该意图没有传入收尾任务。[processing_service.py:558](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/processing_service.py#L558)看到 `auto_generate=false`，直接结束并清掉FINALIZE。

隔离用例经正式配置、上传、显式重试HTTP与真实PostgreSQL执行：关闭自动生成，完成原文索引，再显式重建有Station主题及普通提及的资料导读。Wiki和FINALIZE均返回 `completed`，资料导读的普通提及保持原文，`out_links=[]`，`index`不存在，收尾模型调用为0，pending与死信均空。验证补链应完成的断言失败：`1 failed in 47.67s`。

建议把用户这次显式重建的意图传到收尾，仅禁止开关关闭后的后台自动更新；同时保留 `wiki_enabled` 的功能级禁用语义。这关系到“关闭自动生成后仍能显式重建”的完整操作合同。

### P2：缺少WeKnora已有的循环正文和异常膨胀拒写

[wiki_generation_rules.py:173](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/wiki_generation_rules.py#L173)仅检查表格行身份丢失；上游 [wiki_rewrite_quality.go:94](https://github.com/Tencent/WeKnora/blob/ad9149dd1bd27eafcdd100a6ab48dfbce26080c3/internal/application/service/wiki_rewrite_quality.go#L94)还有循环短行、重复散文、重复句子和异常膨胀的拒写规则，并在正文生成链调用。

使用公开 `generate_pages`，已有主题版本7，外部模型边界返回同一段落重复40次；生成器正常返回1559字符的可提交draft，携带 `expected_version=7`。该探针未写数据库、未调用付费模型，验证的是输出拒绝机制。

建议补回这组规则，让异常输出保留旧页并进入现有重试。该差异会改变同一模型响应能否成为下一轮维护的旧正文。

### P2：三种提取粒度没有迁入对应行为定义

[wiki_generation.py:424](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/wiki_generation.py#L424)及引文补漏只把 `focused / standard / exhaustive` 名称交给模型；回退抽取第450行连该名称也没有传递。

上游 [prompts_wiki.go:539](https://github.com/Tencent/WeKnora/blob/ad9149dd1bd27eafcdd100a6ab48dfbce26080c3/internal/agent/prompts_wiki.go#L539)分别定义了主主题筛选、实质讨论的证据门槛、背景提及排除及最大召回等策略；focused还有约3—7项的提示约束。当前模型需要自行解释枚举，回退路径进一步丢掉粒度约束。

建议将三种策略的行为定义应用到首轮、全文补漏和回退抽取。本项来自固定源码与实际发送指令的比较，未运行付费模型对照，不报告主题数量的实测差异。

## 已落实的开发意图

| 用户关心的行为 | 代码核查结果 |
| --- | --- |
| 同主题复用、多资料融合 | 已有身份召回和判同；按canonical主题合批，一次读取完整旧正文与各来源证据融合 |
| 证据与正文 | 全文引文回读、真实分块身份校验、截断续写和表格行保留已实现 |
| 自动目录与页面移动 | 未分类主题规划目录；已有非空目录保留；仅移动不改变正文版本或维护身份 |
| 页面互链和全库网络 | AST补链、来源星形边、独立图接口已实现；表格补链和关闭自动后的显式收尾存在上述缺陷 |
| 人工正文持续维护 | 人工、Agent及恢复后的正文进入后续融合；正文版本冲突重读并重做 |
| 删除资料及恢复 | 持久撤回、共享页重写、最后来源页退出可见集合、延迟收尾和死信重投已实现；索引失败终态有遗漏 |

AI4SS继续保留Celery、PostgreSQL、原件鉴权、软删除、完整历史及实际生效的页数上限，属于当前文档已说明的适配。前32768字符候选、空候选跳过引文、引文失败退details等机制与所对照的WeKnora固定实现一致。

## 首次复审时保留的传播缺口（本轮已修复）

完成资料的分块停用仍只排索引任务，见 [chunk_repository.py:138](https://codeup.aliyun.com/650e8d2192108620057189c1/datgs/datgs-backend/blob/76fade2b8568b29067c29f5dc93b884fed5729cf/app/modules/agent/applications/ai4ss/knowledge/repositories/chunk_repository.py#L138)。页面正文、旧分块引用和过时提示没有对应传播。新增生命周期测试覆盖的是生成在途时分块变化，已完成资料后的动作仍缺覆盖。

这是[原内核对照报告](调研报告.md#9-原资料变更后旧知识怎样失效或撤回)已指出的旧缺口，首次复审未修改该路径；11月17日已按上表补齐，保留其最初来源以核对开发范围。

## 首次复审的验证范围

本次复用了现有277项回归的记录与测试代码，未重跑全组。追加表格解析与幂等性探针、循环正文生成探针，以及索引失败、显式重建收尾两项真实数据库集成复现。两项集成用例均因目标业务断言失败，确认缺陷仍存在。没有新增真实模型质量评测或回放业务资料。

审阅使用开发机 `worktrees/datgs-backend/wiki-pr1098-review`，detached于PR固定来源；完成后已正常回收，来源分支与提交保留。临时复现测试用完删除，日志在开发机 `/tmp/pr1098-review-*`。本轮审阅结论不替代真实研究资料的主题覆盖、事实准确性与引用充分性评估。
