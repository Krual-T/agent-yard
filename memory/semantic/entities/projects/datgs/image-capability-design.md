---
type: Note
title: DATGS 图像理解能力设计
description: DATGS 图像理解评审稿采用 GLM 主调用、DeepSeek 单级兜底，图片直接随请求发送。评审时后端改动尚未提交，前端接入、公开路径保护、动态附件提示和真实模型验证仍未完成。
tags:
- work
- datgs
- agent-runtime
- image
- attachment
- vision
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/image-capability-design.md
  title: DATGS 图像理解能力设计（重写前全文）
- resource: "conversation://lifekernel/2026-09-04-datgs-image-capability"
  title: "DATGS 图像理解能力设计 · datgs-image-design-request"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-backend?worktree=2026-09-07&head=99ddffce332937a6f2127b842377cdec654a41ac&origin=7a74dae523048c3745d825b802f7e7fec895d164"
  title: "DATGS 图像理解能力设计 · datgs-image-implementation-review"
- resource: "ssh://fayu-dev-tsk/home/tsk/projects/datgs-frontend?ref=9f79bcf854292680a205b77729e55c6f409f4133"
  title: "DATGS 图像理解能力设计 · datgs-image-frontend-review"
- resource: "https://lawftech.feishu.cn/docx/MfJndTZFgoaALBx341FcDKBknyf"
  title: "DATGS 图像理解能力设计 · datgs-image-design-cloud-doc"
---

# DATGS 图像理解能力设计

## 视觉工具与附件链路

评审稿 revision 86 对应开发机工作树中的 `view_image(file_path, prompt)`。公开参数只有文件路径和 1～4000 字符的提问，Runtime 注入配置。图片以 Base64 data URI 放入 `image_url`，无需上传供应商临时文件。

主模型为 `zhipu/glm-5.3-flash`，单级兜底为 `deepseek/deepseek-v4-flash-vision-exp`。连接错误、HTTP/2 中断、401、408、409、429、5xx 或 `x-should-retry:true` 可触发一次切换。确定性 400、403、404、422 或 `x-should-retry:false` 不切换，最终失败统一返回 `vision_unavailable`。

后端用 Pillow 实际解码 PNG/JPG/JPEG，核对格式、MIME、像素和解压风险。合格图片进入 `available + source_only`，跳过 Markdown 生成和文本解析。上传允许单文件 10 MiB，视觉工具另限 5,000,000 字节、单边 6000 像素及总像素数，4000 万像素上限仍待确认。

## 开放前要解决的问题

Agent 获得完整观察、MIME 和字节数，公开 Tool Cell 只应显示业务路径和结果。英文会话及路径解析失败时，运行中的 Cell 仍可能暴露内部路径。首轮和后续附件提示也要按实际工具集合生成。授权随角色及写作阶段收窄，冻结的 `default_202605*` 和纯规划、协调角色不接入。

按缓存输入、非缓存输入、输出计，每百万 Token 人民币价格约定为 GLM `0.115/0.4/1.4`、DeepSeek `0.1/3/9`。工作树 GLM 配置高了一倍。后端 `99ddffce` 落后远端 23 个提交，还涉及 registrant 改名。前端 `9f79bcf8` 缺图片白名单、文案和测试，两种模型均只做过模拟测试。

[《DATGS 图像理解能力设计》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/datgs/image-capability-design.md)
