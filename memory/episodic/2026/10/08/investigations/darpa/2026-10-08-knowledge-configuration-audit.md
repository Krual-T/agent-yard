---
type: Research Record
title: DARPA 知识库解析配置核查
description: 对 DARPA 接入分支 `6ed7d37` 的核查发现，交付 CLI 与上传服务共用文档处理逻辑，但调度和重试不同。隔离实验还复现了父子分段预览失真、零重叠失效和部分解析器无法调用。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-configuration-audit.md
  title: DARPA 知识库解析配置核查（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-08-knowledge-configuration-audit.md"
  title: "DARPA 知识库解析配置核查 · original-research-record"
---

# DARPA 知识库解析配置核查

少坤想先弄清配置究竟控制什么。核查时，开发机原后端配置指向的数据库里没有有效知识库或文档，父4096、子384字符都是代码默认值。CLI 需显式指定已存在的永久文档知识库，关闭 Wiki。项目与公告 ID 用于过滤检索范围，知识库无需绑定 Agent。

### 批量导入如何运行

上传 API 保存原件后投递 Celery 任务。交付 CLI 保留材料 UUID 和直接关系，逐份调用相同的解析、切分、图片增强、embedding、索引及后处理服务。它没有队列级超时、最多三次自动重试和后续整库简介任务，失败后需再次运行 `process`。

当时 CLI 同库互斥、逐份串行。Celery 普通与重任务配置分别为4和1，两类 worker 都消费 `knowledge_core`。1024维的 `qwen3.7-text-embedding` 每批10段，文档内顺序请求。图片增强默认并发4，解析器限流只在进程内生效。建议复用队列调度，从材料并发4起试，另限解析和模型请求量，远端吞吐尚未测量。

### 实测配置与执行的差异

同一文本用 `legacy`、父2048、子256，预览得到40段，正式处理却有79个检索子段，两条路径调用了不同函数。显式重叠0被改成80。默认父子模式下，子段重叠取子段长度的五分之一，384字符对应76。另有 `mineru`、`mineru_cloud`、`paddleocr_vl_cloud`、`weknora_cloud` 四个可提交选项未注册，实际调用报 `ParserUnavailableError`。

源码还显示，同一文档可能被重复领取，取消后在途结果仍可能写回，重建索引等待向量时也可能写回旧归属，尚未实跑这些并发时序。文档开关和单段开关独立，禁用子段后，父段或摘要中仍可能出现相同文字。整文重解析会重建分段，人工修改与单段禁用随之丢失。连修改图片描述语言也会触发重解析。文档摘要与整库简介各有开关，关闭简介仍会产生逐文档摘要请求。

此次只做核查。正式英文正文、表格和长附件的切分质量仍需拿真实检索样例检验。

[《DARPA 知识库解析配置核查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/10/08/investigations/darpa/2026-10-08-knowledge-configuration-audit.md)
