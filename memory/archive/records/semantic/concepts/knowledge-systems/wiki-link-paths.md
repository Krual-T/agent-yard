---
type: Research Report
title: LLM Wiki 的链接路径与工具兼容
description: 对照文件相对链接、Wiki 根链接与双链，核实社区样本、OKF 版本和 LifeKernel 消费者，建议正文保留文件相对链接
status: draft
tags: [wiki, markdown, links, okf, obsidian, lifekernel]
sources:
  - id: owner-question
    resource: conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924
    author: human:tang-shaokun
  - id: karpathy
    resource: https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
  - id: nvk
    resource: https://github.com/nvk/llm-wiki/blob/master/AGENTS.md
  - id: wiki-kit
    resource: https://github.com/eugenelim/llm-wiki-kit/blob/main/core/files/AGENTS.md
  - id: truehooha
    resource: https://github.com/TrueHOOHA/LLM-Wiki/blob/main/AGENTS.md
  - id: okf-02
    resource: https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md
  - id: okf-03
    resource: https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md
  - id: obsidian
    resource: https://obsidian.md/help/links
  - id: vscode
    resource: https://code.visualstudio.com/docs/languages/markdown#_path-completions
  - id: github
    resource: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links
  - id: local-validator
    resource: ../../../.agents/skills/memory-pack/periodic-review/scripts/validate_bundle.py
  - id: local-migration
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/migrate_wiki_layout.py
  - id: local-retrieval
    resource: git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
---

# LLM Wiki 的链接路径与工具兼容

2026年11月24日，汤少坤询问：LLM Wiki 使用文件相对引用是否常见，还是从 Wiki 根目录引用更合适。本页记录公开实现、官方规范和本地最小实验。样本用于确认具体做法与兼容条件，没有统计社区采用比例。

Jarvis 的建议是：LifeKernel 当前正文继续使用文件相对 Markdown 链接，Agent 检索与定位使用 Wiki 根路径。已有读取工具提供根路径和原页面位置，两种路径写法可以配合使用。这个建议尚未形成用户采纳的新规则，本轮只保存调研，没有修改链接生成或消费逻辑。

## 社区样本与规范

| 来源 | 核实到的做法 |
| --- | --- |
| [Karpathy 的 LLM Wiki 原文](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) | 通过 schema 约定页面和维护流程，具体实现由使用者与 Agent 制定；原文没有选定唯一链接语法 |
| [nvk/llm-wiki](https://github.com/nvk/llm-wiki/blob/master/AGENTS.md) 的 Core Principles | 同行写 `[[slug|Name]]` 和 `[Name](../category/slug.md)`，兼顾 Obsidian、Agent 与 GitHub；Markdown 部分明确采用文件相对路径 |
| [eugenelim/llm-wiki-kit](https://github.com/eugenelim/llm-wiki-kit/blob/main/core/files/AGENTS.md) 的 Conventions | 优先 `[[note-name]]`，由 Obsidian 与对应工具解析页面名 |
| [TrueHOOHA/LLM-Wiki](https://github.com/TrueHOOHA/LLM-Wiki/blob/main/AGENTS.md) 的 Cross-linking | 为 Obsidian 使用内部双链，按文件名或 aliases 解析，并明确说明这是覆盖 OKF 默认建议的生产者约定 |

这些实现表明文件相对链接和双链都有实际采用，选择与读取工具有关。

我们采用的 [OKF 0.2 §6](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md)支持两种 Markdown 路径，并推荐以 `/` 开头的 bundle 根路径。[当前 OKF 0.3 §6、§13.2](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)保留两种解析形式，取消偏好，要求消费者支持两者。这里核实新版本只用于比较，不改变 LifeKernel 当前声明的 0.2 版本。

## 根目录需要明确是哪一层

在 LifeKernel，仓库根是 LifeKernel，Wiki bundle 根是其 `wiki/` 子目录。对同一个 `/sources/papers/example.md`，不同工具的解析基准有差别：

| 消费者 | 路径基准 |
| --- | --- |
| OKF | 以 `/` 开头指 bundle 根；这里是 `wiki/` |
| [VS Code 的 Markdown 路径解析](https://code.visualstudio.com/docs/languages/markdown#_path-completions) | 以 `/` 开头指当前 workspace 根；打开 LifeKernel 根目录时，它与 Wiki 根不同 |
| [GitHub 的 Markdown 路径解析](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links) | 以 `/` 开头指仓库根 |
| [Obsidian](https://obsidian.md/help/links) | 支持 vault 内路径；其带目录的内部链接从 vault 根定位 |

因此 `/sources/...`、`/wiki/sources/...` 和没有前导斜杠的 `sources/...`，需要各自的解析上下文。单把 `../../` 删除，会改变普通 Markdown 的目标位置。

以 `wiki/topics/computer-vision/example.md` 引用来源摘要为例：

```markdown
文件相对：[论文摘要](../../sources/papers/example.md)
OKF 根路径：[论文摘要](/sources/papers/example.md)
```

根路径能让引用方在 Wiki 内移动时继续指向同一目标，也减少引用时的上级目录换算。整组页面一起搬迁且相互位置保持时，文件相对链接有利于保留组内关系。目标页面自身移动或改名时，两种路径都需要修复指向它的引用。

## LifeKernel 的本地最小实验

在临时 Wiki 中创建 `topics/demo.md` 与 `sources/proof.md`，调用现有 [resolve_resource 与 validate_concept](../../../.agents/skills/memory-pack/periodic-review/scripts/validate_bundle.py)，关闭对象存储检查。四种写法分别作为同页 `sources[].resource` 和正文目标：

| 引用值 | 解析到已有目标 | 来源校验 |
| --- | --- | --- |
| `../sources/proof.md` | 是 | 通过 |
| `/sources/proof.md` | 是 | 被 `local source paths must be relative` 拒绝 |
| `sources/proof.md` | 否，按当前文件目录解析 | 缺少本地来源 |
| `wiki/sources/proof.md` | 否，按当前文件目录解析 | 缺少本地来源 |

这反映当前来源校验器的约束：解析函数能识别根路径，但后续仍要求本地来源使用文件相对路径。它与 OKF 接受两种形式的约定存在差异。

另直接调用现有 [get_document](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py)读取实际蒸馏论文页：`sources/papers/hinton-2015-distilling.md`、`/sources/papers/hinton-2015-distilling.md` 和 `wiki/sources/papers/hinton-2015-distilling.md` 均返回同一规范路径 `sources/papers/hinton-2015-distilling.md`。返回值同时保留 `path` 与 `content`，Agent 能获得相对链接所需的原页面位置。

对现有 [迁移脚本](git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/migrate_wiki_layout.py)提供目标移动映射：文件相对 Markdown 链接被重写到新目标，前导 `/` 的链接保持原样。当前工具尚不能完整维护根路径引用。

以上是路径解析与维护实验，没有测量模型在两种格式下的问答正确率。

## 对当前流程的建议

保留正文的文件相对链接，让普通 Markdown、VS Code 和当前来源校验继续按已有方式工作。Agent 查询、读取与结果标识采用 Wiki 根路径；沿正文链接读取时，结合原页 `path` 解析目标。原件引用继续使用固定版本的 S3 URI。

若未来主要使用统一的 Wiki 查看器，并需要让页面独立搬迁时尽量少改出链，可重新评估以 Wiki 根路径作为正文默认。届时需要同时适配来源校验、迁移脚本，以及查看器的 Wiki 根映射；用真实的阅读、点击和移动场景比较收益。

目录分类、接收材料与归档的现行入口见 [Wiki 组织与 ingest 流程](/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)。
