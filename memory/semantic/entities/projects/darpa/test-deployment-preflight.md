---
type: Deployment Assessment
title: DARPA 测试机发布记录
description: DARPA 测试机的局长入口与人物头像发布只更新了常规、演示两套前端，后端保持原版本。浏览器确认八人头像正常、七位非局长入口受限，局长可进入聊天页，未发起模型咨询。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/test-deployment-preflight.md
  title: DARPA 测试机发布记录（重写前全文）
- resource: "git://lifekernel/cabc4621e8e9e089c6c5e082abdcc20068530891/wiki/projects/darpa/test-deployment-preflight.md"
  title: "拆分前原文及完整来源"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/37"
  title: "DARPA 测试机发布记录 · #37"
- resource: "https://codeup.aliyun.com/650e8d2192108620057189c1/DARPA/darpa_fullstack/change/38"
  title: "DARPA 测试机发布记录 · #38"
- resource: "http://123.56.234.128:6006/openapi.json"
  title: "DARPA 测试机发布记录 · OpenAPI"
- resource: "http://123.56.234.128:5000/simulator/parallel/dialogue"
  title: "平行对话"
- resource: "http://123.56.234.128:51888/simulator/parallel/dialogue"
  title: "平行对话"
---

# DARPA 测试机发布记录

少坤要求将前端 PR #37、#38 通过普通 merge 合入 `main`。测试机 `darpa-test` 的 `release-20261023T1820Z` 批次将两套前端更新到 `ddc38db5`，后端沿用上一业务稳定批次 `release-20261023T1600Z` 的 `2c2317f8`。

两种生产构建在 Fayu 独立任务工作树完成，测试机接收各自的制品和运行依赖。切换前确认没有同实例发布占锁，活动会话轮次、待办任务、处理中附件与文档、Agent owners 均为零，九个 Taskiq 队列的 pending 和 lag 也都为零。发布沿用服务锁、指定文件切换和失败恢复脚本。

两套组织图均返回 200，各 15 个 JS／CSS 资源、八张原图及八张优化头像通过检查。浏览器里均显示八人、七个原生禁用按钮和两个局长链接。七位非局长的直达地址也显示限制内容，局长地址返回聊天页。搜索 BTO 命中一人，演示版组织图未超出画布，常规版局长页显示输入框、新建对话和发送按钮。认证 health、applications、threads API 正常，后端 PID 未变、重启数为零，未测试模型回答。

恢复材料按批次放在 `/root/.darpa-deploy/` 下的 `audit/` 和两套前端各自的 `backups/` 目录，中间批次 `release-20261023T1800Z` 的制品与备份也保留。任务工作树已回收，来源分支和提交保留。我按少坤授权，以他的身份在 ARPA & TW & US 群发送了 PR #37 标题链接和两条摘要，随后单独发了“已部署”。

延伸阅读　[DARPA 10月测试机发布历史](/semantic/entities/projects/darpa/deployment/release-history-2026-10.md) · [DARPA 开发机前后端联调环境](/semantic/entities/projects/darpa-dev-environment.md) · [DARPA 10月19日发布前检查快照](/episodic/2026/10/19/darpa-preflight.md) · [DARPA 平行对话：愿景、人物包与开发现状](/semantic/entities/projects/darpa/agent/persona.md)

[《DARPA 测试机发布记录》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/darpa/test-deployment-preflight.md)
