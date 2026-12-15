---
type: Research
title: Linux 输入法增强：免费社区方案与豆包适配
description: 少坤希望 Linux 上的拼音和语音都能改善。调研发现原有雾凇可尝试万象语法模型与新版 librime，本地听写可另接 fcitx5-vinput，豆包 Windows 包则提供了值得研究的服务接口。少坤后来选择安装微信输入法社区移植版。
tags:
- linux
- input-method
- doubao
- fcitx5
- rime
- wine
- local-asr
status: draft
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: /archive/records/semantic/concepts/linux/doubao-input.md
  title: Linux 输入法增强：免费社区方案与豆包适配（重写前全文）
---

# Linux 输入法增强：免费社区方案与豆包适配

少坤询问能否用豆包安装包做 Linux 版，也想找免费的拼音和语音增强方案。安装微信社区版前，ThinkPad 运行 Ubuntu 24.04、KDE/X11、Fcitx5 5.1.7、fcitx5-rime 5.1.4 和 librime 1.10.0，使用雾凇。i5-10210U 有 4 核 8 线程，配约 8 GB 内存和 Intel 核显，我倾向先试 CPU 小模型。

### 保留雾凇能改善什么

机器已有 Octagram 1.10.0，缺少 `.gram` 文件和 `grammar` 配置。雾凇有接入万象 LTS 的配方，简体模型文件约 400 MB，作用是改善已输入拼音的词句排序。可以用少坤常打的长句比较需要改选几次。长词补全另有版本问题，配置虽已开启 `enable_word_completion`，librime 1.10.0 却没有读取逻辑，需要配套评估引擎和插件升级。

### 离线听写怎样选

首选候选是 `fcitx5-vinput` v2.4.2 完整版，Lite 缺本地识别运行时。另下载模型，选本地 ASR，关闭外部识别和 LLM 改写即可免用付费 API。X-ASR Zipformer 中英标点 INT8 压缩包约 136 MB，支持热词。约 166 MB 的 SenseVoice INT8 对照版本缺原生热词和标点。备选 VoCoType-linux 支持本地 FunASR，语音修改选区另需 AI 端点，Chrome、Electron、VS Code 的 X11 输入桥还缺所需上下文。实际比较要看术语、等待时间、内存、取消和切窗误上屏。

### 豆包复用到哪一步

官网当时未列 Linux 包。Windows 0.9.2.7 的 TSF 前端通过 `doubaoime-rpc-new.dll` 与 `ImeService.exe` 通信，导出按键、候选、预编辑、上屏及语音结果接口。可研究由 Fcitx5 经 Wine 调用原服务，参数签名、运行依赖和语音流程仍未知。Android 1.5.2 的原生库依赖 ARM64 和 Android 环境，无法直接装入这台 x86-64 电脑。此次只做静态检查，未运行豆包、试装上述增强或实测出字。少坤后来选择的微信社区版已另行安装。

延伸阅读　[微信输入法社区版：ThinkPad 安装与试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md) · [2026 年近半年 Linux 中文输入法社区选择与趋势](/semantic/concepts/linux/input-methods.md) · [提问前判断记录：2026-W43](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md)

[《Linux 输入法增强：免费社区方案与豆包适配》的完整记录和引用](/archive/records/semantic/concepts/linux/doubao-input.md)
