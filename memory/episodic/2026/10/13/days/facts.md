---
type: Daily Fact Record
title: 2026-10-13 日事实记录
description: 13 日，导师认可少坤的 MAE 第一创新点，第二点仍缺独立方向。DARPA 导入约完成三分之二时仍有个例失败，少坤同时推进分阶段恢复、文件交付和助手角色简化。
tags:
- report
- daily
- personal
status: stable
x-lifekernel:
  period: day
  period_id: '2026-10-13'
  start: '2026-10-12T23:30:00+08:00'
  end: '2026-10-13T23:30:00+08:00'
  coverage: complete
  profile: periodic-review/v2
  evidence_run: 20261013T233138+0800
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/episodic/2026/10/13/days/facts.md
  title: 2026-10-13 日事实记录（重写前全文）
---

# 2026-10-13 日事实记录

## 找论文的缘由

上午少坤还在考虑第一创新点够不够。午后助手找回《Adaptive Expert Selection for Crack Segmentation Using a Top-K Mixture-of-Experts Framework with Out-of-Fold Supervision》和本地调研笔记，未找到 PDF。18 日少坤补述，13 日老师听他提及这篇论文后让他发来看看，并认可 MAE 足够作为第一点。第二点要有独立贡献，单纯补第一点的不足容易显得拆分生硬。当时两人都没有具体方向。

## 导入中的失败与恢复

助手上午报告 19 份失败，5 份等待模型名额超过 120 秒，另有 10 份摘要、2 份 Office、2 份图片。少坤先让等待超时的材料重排，又要求恢复时跳过已完成步骤，避免索引失败就重写摘要、后处理失败就重读正文。助手称等 4 份在途任务完成后才部署，恢复一个 worker、五并发。Taskiq 凌晨已报告接入 12 类知识库任务，正式导入仍用 Celery。

摘要遇到 `data_inspection_failed` 后，少坤要求支持 `disable_content_safety`，随后重排 12 份摘要。Office 限制放宽至单文件 100 MiB、内存 4 GiB。图片历史 HTTP 400 未复现。下午少坤向刘洋估计已完成约三分之二，主要受 embedding 等模型并发限制。

晚间又有 3 份 Office 转换超过 90 秒、3 份清理时目录非空。I/O 拥堵和残留子进程仍是猜测。修订方案要求取消时停止尝试其他解析器，限时等待进程组退出，清理完成才能重新排队，否则记失败。当天尚未实现验证。

## 助手交付与团队协作

少坤选用 `../交付区` 和相对路径，让下载的 ZIP、Word、PDF 能带上图片。主助手移到 `assistants/main`，用 `model_id` 统一模型标识，六个内置子角色使用 DeepSeek V4 Pro，撤掉 Wiki Fixer 专用角色，保留底层工具。助手报告改动已提交，未部署，图片显示尚未在浏览器实测。

少坤换上完整附件后，助手报告已按 ISO 24495-1:2023 原有条款、示例和附录重做 `output-style` 文字层，标注非官方译文。少坤另完成贵州版后端审阅，请刘洋连前端一起合并。陈泽自行接回 DeepSeek 吞吐与首 token 延迟测试。晚间少坤提出展示思考过程或许能让用户感到有进展，当天尚未验证。

延伸阅读　[2026-10-12 日事实记录](/episodic/2026/10/12/days/facts.md) · [2026-10-13 本人复盘补充](/episodic/2026/10/13/days/reflection.md)

[《2026-10-13 日事实记录》的完整记录与原始材料](/archive/records/episodic/2026/10/13/days/facts.md)
