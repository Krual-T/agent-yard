---
type: Research Report
title: LLM Wiki 的链接路径与工具兼容
description: LifeKernel 旧 Wiki 的正文适合保留文件相对 Markdown 链接，Agent 则可用 Wiki 根路径定位页面。两种写法能否互换，取决于编辑器、来源校验器和迁移工具如何解释根目录。
tags:
- wiki
- markdown
- links
- okf
- obsidian
- lifekernel
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/wiki-link-paths.md
  title: LLM Wiki 的链接路径与工具兼容（重写前全文）
- resource: "conversation://codex/01a20b4b-d578-7d71-a373-9554937ab924"
  title: "LLM Wiki 的链接路径与工具兼容 · owner-question"
- resource: "https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f"
  title: "LLM Wiki 的链接路径与工具兼容 · karpathy"
- resource: "https://github.com/nvk/llm-wiki/blob/master/AGENTS.md"
  title: "LLM Wiki 的链接路径与工具兼容 · nvk"
- resource: "https://github.com/eugenelim/llm-wiki-kit/blob/main/core/files/AGENTS.md"
  title: "LLM Wiki 的链接路径与工具兼容 · wiki-kit"
- resource: "https://github.com/TrueHOOHA/LLM-Wiki/blob/main/AGENTS.md"
  title: "LLM Wiki 的链接路径与工具兼容 · truehooha"
- resource: "https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md"
  title: "LLM Wiki 的链接路径与工具兼容 · okf-02"
- resource: "https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md"
  title: "LLM Wiki 的链接路径与工具兼容 · okf-03"
- resource: "https://obsidian.md/help/links"
  title: "LLM Wiki 的链接路径与工具兼容 · obsidian"
- resource: "https://code.visualstudio.com/docs/languages/markdown#_path-completions"
  title: "LLM Wiki 的链接路径与工具兼容 · vscode"
- resource: "https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links"
  title: "LLM Wiki 的链接路径与工具兼容 · github"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/scripts/migrate_wiki_layout.py"
  title: "LLM Wiki 的链接路径与工具兼容 · local-migration"
- resource: "git://lifekernel/32ac1ec8d92aa26c1920be5eda7b0c2e21ee7204/projects/okf-retrieval/src/okf_retrieval/core.py"
  title: "LLM Wiki 的链接路径与工具兼容 · local-retrieval"
---

# LLM Wiki 的链接路径与工具兼容

少坤问过，LLM Wiki 是否通常从当前文件引用其他页面，改从 Wiki 根目录引用会不会更方便。社区里两种思路都有。Karpathy 把链接约定留给具体实现，`nvk/llm-wiki` 并列写 Obsidian 双链和文件相对 Markdown 链接，`llm-wiki-kit` 与 `TrueHOOHA/LLM-Wiki` 则依靠笔记名或别名解析双链。

旧 LifeKernel 声明采用的 OKF 0.2 支持两种 Markdown 路径，推荐以 `/` 开头的 bundle 根路径。0.3 取消了偏好，要求读取工具兼容两者。实际困难在于 LifeKernel 的 bundle 根是仓库内的 `wiki/`，GitHub 却从仓库根解析 `/`，VS Code 从工作区根解析，Obsidian 又有自己的 vault 根。

我在临时 Wiki 中从 `topics/demo.md` 引用 `sources/proof.md`。`../sources/proof.md` 能找到文件并通过来源校验。`/sources/proof.md` 能解析，却被校验器拒绝。直接去掉前导斜杠，路径就会从 `topics/` 下开始寻找。迁移脚本也只会改写文件相对链接。

当时的 `get_document` 能把三种常见根路径写法归一，并返回原页 `path` 和正文。因此我建议检索时用根路径，沿正文链接时结合原页位置解析，原件继续用固定版本的 S3 URI。若以后主要靠统一查看器阅读，且经常单独移动引用页，根路径才更值得考虑。移动目标页仍须修复入链。这次调研没有改变旧 Wiki 规则，也未比较问答准确率。现行记忆由 Mneme 维护。

延伸阅读　[LifeKernel Wiki 的 sources、topics、journal 与 ingest 流程](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/wiki-organization-ingest.md)

[《LLM Wiki 的链接路径与工具兼容》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/knowledge-systems/wiki-link-paths.md)
