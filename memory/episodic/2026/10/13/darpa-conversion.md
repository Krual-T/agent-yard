---
type: Research Record
title: Office 转换超时与收尾修复方案
description: DARPA 的 Office 转换修复为每份文档建立独占进程组，超时或取消后先收回后代进程，再清理临时目录。部署后整批13,922份最终完成13,921份，唯一失败是尚无解析器支持的 IFM。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md
  title: Office 转换超时与收尾修复方案（重写前全文）
- resource: "git://lifekernel/cf433a9a74ce8ec1540e970367655a9e111f89b1/research/darpa/2026-10-13-conversion-cleanup-design.md"
  title: "Office 转换超时与收尾修复方案 · original-research-record"
---

# Office 转换超时与收尾修复方案

六份 Office 原件串行复测都能转换，故障附近的采样却显示严重 I/O 等待。旧实现超时只终止直接子进程，真实 PPTX 故障注入复现了隔离父进程退出后 LibreOffice 后代仍存活。残留进程继续写 profile 可以解释 `Directory not empty`，历史失败现场缺少写入追踪。

### 超时和取消怎样结束

修复让每份 AnyDoc 任务独占进程组，Office 与矢量图转换都留在组内。维持5份文档并发、LibreOffice 单次90秒、外层隔离转换125秒、地址空间4 GiB、输出文件100 MiB。成功、失败、超时或取消后均检查残存进程，先发 TERM，最多等5秒，再按需发 KILL，最多再等5秒。只有确认停止写入才删临时目录。遇到不可中断 I/O，保留目录和诊断，主错误与清理异常分别保存。

`asyncio.to_thread` 的等待被取消后，解析线程仍可能运行。新版通过线程 Event 传递取消，等待线程实际收尾，重复取消也不能提前释放任务。仍持有领取权时，清理完成的中断任务恢复 queued，清理未完成则记 `parser.cleanup_failed` 并进入 failed，避免自动重领。正常暂停只停止新领取。该版未增加转换自动重试。

### 部署与整批结果

10项真实清理专项通过，分段去重验证713项通过、4项跳过，排除29项 external。六份原件新版转换耗时3.64至47.13秒，最长的旧 DOC 得到55页、140,964字符和3张图片。转换专项没有调用模型或写业务数据。

修复 `21c55ab` 与另一项 Prompt 改动合并为 `d61836e`。暂停后4份在途任务自然完成，原13,392份完成记录保持一致，重启后恢复原队列。原六份、后来四份同类转换失败及一份供应商 `InternalError` 经正式接口重提后均完成。整批结束时无等待和运行任务，唯一失败文件为 `DARPAForm601.ifm`，错误为 `no parser supports this document type`。

延伸阅读　[DARPA 导入进度与失败分类](/episodic/2026/10/13/investigations/darpa/2026-10-13-concurrency-retry-and-failure-diagnosis.md) · [范浩良 DARPA 交付包检查](/episodic/2026/10/10/investigations/darpa/2026-10-10-delivery-package-audit.md)

[《Office 转换超时与收尾修复方案》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/2026-10-13-conversion-cleanup-design.md)
