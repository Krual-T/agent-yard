---
type: Continuity Handoff
title: DATGS 图像理解能力设计
description: 恢复 view_image、视觉模型 fallback、图片附件、Agent 授权和评审稿的当前状态
tags: [continuity, work, datgs, agent-runtime, image, attachment, vision]
status: stable
generated:
  by: lifekernel-continuity/1
  at: 2026-09-07T16:20:00+08:00
sources:
  - id: datgs-image-design-request
    resource: conversation://lifekernel/2026-09-04-datgs-image-capability
    author: human:tang-shaokun
  - id: datgs-image-implementation-review
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?worktree=2026-09-07&head=99ddffce332937a6f2127b842377cdec654a41ac&origin=7a74dae523048c3745d825b802f7e7fec895d164
    author: project:datgs-backend
  - id: datgs-image-frontend-review
    resource: ssh://fayu-dev-tsk/home/tsk/projects/datgs-frontend?ref=9f79bcf854292680a205b77729e55c6f409f4133
    author: project:datgs-frontend
  - id: datgs-image-design-cloud-doc
    resource: https://lawftech.feishu.cn/docx/MfJndTZFgoaALBx341FcDKBknyf
    author: process:jarvis
---

# DATGS 图像理解能力设计

## 当前状态

技术设计评审稿已按 2026-09-07 的开发机实现更新：<https://lawftech.feishu.cn/docx/MfJndTZFgoaALBx341FcDKBknyf>。当前文档 revision 为 86，三张画板和五条局部评论已经回读确认。

本次同步以真实代码为准，修正了原稿中“DeepSeek 是唯一主视觉模型”“不配置 fallback”“可能使用 Files API”“修改各 Agent 静态 Prompt”等过时结论。评审稿明确区分当前工作树、远端代码和仍待实现的前端范围，没有把未提交实现写成已经合并或发布。

## 当前实现判断

- view_image(file_path, prompt) 的主模型是 zhipu/glm-5.3-flash，deepseek/deepseek-v4-flash-vision-exp 是单级兜底。
- fallback 由模型配置、get_fallback_llm_for_model() 和计费代理统一处理。连接错误、HTTP/2 中断、HTTP 401、408、409、429、5xx 或 x-should-retry:true 可以触发一次切换；确定性 400、403、404、422 或 x-should-retry:false 不切换。最终异常收敛为 vision_unavailable。
- 图片通过 Base64 data URI 的 image_url content block 发送。当前实现没有 Files API、file_id、远端临时文件或调用后删除流程。
- 工具输入公开 schema 只有 file_path 和 prompt；config 由 Runtime 注入。Prompt 长度是 1～4,000 字符。
- 工具读取限制是 5,000,000 bytes、单边 6,000 像素和全局像素上限；上传入口仍允许单文件 10 MiB。上传成功不保证图片一定符合视觉工具限制。
- Agent 内部获得完整文本观察、规范 MIME 和字节数；公开 Tool Cell 隐藏 prompt、视觉全文、内部路径和供应商异常，只显示业务文件路径与成功/失败状态。
- 静态 Agent Prompt 没有修改。能力感知的动态附件上下文仍待实现：当前 render_attachments() 不接收工具集合，并继续提示直接读取 source_path；首轮注入和后续附件变化同步都需要改造。
- Agent 接入按能力矩阵和写作阶段收窄；default_202605* 冻结快照和纯规划、协调角色不接入。
- 后端图片上传已经在工作树中实现 PNG/JPG/JPEG 的 Pillow 实解码、格式一致性、规范 MIME、解压炸弹和像素校验；图片进入 available + source_only，不生成 Markdown、不投递文本解析任务。
- 公共文件路径投影尚未失败闭合：英文会话和解析失败分支可能在 running Tool Cell 中回显原始内部路径，开放工具前必须修复。

## 实现与价格风险

- 后端图像能力全部还在未提交工作树，混合存在于 staged、unstaged 和 untracked 文件中。
- 开发机本地后端 develop@99ddffce 落后 origin/develop@7a74dae5 23 个提交。远端已经重命名 Assistant registrant，当前旧路径改动需要先迁移，不能直接合并。
- 前端真实远端 develop@9f79bcf8 已让写作 Assistant 复用共享附件链，但截至 2026-09-05 仍只允许 PDF、DOCX、TXT、MD、CSV、XLSX。PNG/JPG/JPEG 白名单、错误文案和前端测试尚未实现。
- 价格字段依次为缓存输入、非缓存输入、输出，单位 CNY / 1M tokens。设计与发布合同固定为：DeepSeek 0.1 / 3 / 9，GLM 0.115 / 0.4 / 1.4。当前 GLM 工作树配置是 0.23 / 0.8 / 2.8，属于提交前必须修正的实现缺陷。
- 当前模型测试全部使用 mock；真实 GLM 和 DeepSeek contract/smoke 尚未执行。

## 评审稿已同步

- 开头结论、首期模型范围、核心决策、伪代码、错误语义、Prompt 策略、计费、测试、发布计划和附录已按实现重写。
- 总体架构图显示 GLM 主调用、DeepSeek 单级兜底、失败收敛、前端待实现状态，并把能力感知附件上下文标成当前待实现。
- view_image 时序图显示具体 fallback 分类和一次切换。
- 上传时序图标明后端 source-only 路径已经设计完成，前端图片白名单与测试仍待提交。
- 删除了 DeepSeek-only 的外部接口表述和三个已经不再支撑当前方案的 Files API 书签。
- 在核心决策、计费、前端改动、输入投影和 Prompt 改造五个章节添加局部评论，保留实现阶段决策变化、独立审阅缺口和价格冲突。

## 下一步

1. 把 GLM 代码计费配置改为 0.115 / 0.4 / 1.4。
2. 实现能力感知的动态附件上下文，并修复公共路径投影的英文和异常分支。
3. 后端工作树同步最新远端，迁移被重命名的 registrant 路径，并修正文档目录中残留的 DeepSeek Files API 旧说明。
4. 完成前端 PNG/JPG/JPEG 白名单、提示文案和测试。
5. 运行后端单元、集成、能力矩阵与写作阶段回归。
6. 对 GLM 主模型和 DeepSeek 兜底执行真实多模态 contract/smoke。
7. 继续确认 40,000,000 像素上限、审验普通图片附件整备和附件卡预览范围。
