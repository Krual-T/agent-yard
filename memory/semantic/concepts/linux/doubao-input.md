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
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/doubao-input.md
  title: Linux 输入法增强：免费社区方案与豆包适配（重写前全文）
- resource: "conversation://codex/01a154e1-ba8d-7820-8a83-a393bbcb55c0"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · request"
- resource: "https://ime.doubao.com/pc"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · official-site"
- resource: "https://ime.doubao.com/api/v1/app/download_url?platform=windows"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · windows-download"
- resource: "https://ime.doubao.com/api/v1/app/download_url?platform=android"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · android-download"
- resource: "https://docs.volcengine.com/docs/DoubaoVoice/bidirectional-streaming-automatic-speech-recognition-websocket?lang=zh"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · speech-api"
- resource: "https://github.com/devcxl/fcitx5-voice-input"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · voice-addon"
- resource: "https://github.com/xdqi/rime-winime"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · ime-bridge"
- resource: "https://github.com/xifan2333/fcitx5-vinput"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · offline-voice"
- resource: "https://github.com/xifan2333/vinput-registry/blob/main/registry/models.json"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · offline-models"
- resource: "https://github.com/LeonardNJU/VocoType-linux"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · vocotype"
- resource: "https://github.com/iDvel/rime-ice/blob/main/others/recipes/grammar.recipe.yaml"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · rime-grammar-recipe"
- resource: "https://github.com/xifan2333/fcitx5-vinput/releases/tag/v2.4.2"
  title: "v2.4.2 发行资产"
- resource: "https://github.com/xifan2333/fcitx5-vinput/blob/main/packaging/debian/control"
  title: "构建依赖"
- resource: "https://github.com/LeonardNJU/VocoType-linux/blob/master/docs/integrations/fcitx5.md"
  title: "VoCoType Fcitx5 集成"
- resource: "https://github.com/xifan2333/fcitx5-vinput/blob/main/site/src/content/docs/zh-cn/asr/index.md"
  title: "本地 ASR 与热词说明"
- resource: "https://github.com/k2-fsa/sherpa/blob/master/docs/source/onnx/sense-voice/pretrained.rst"
  title: "SenseVoice 对应版本说明"
- resource: "https://github.com/Kishibe-Miru/SayIt-Linux"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · SayIt-Linux"
- resource: "https://github.com/amzxyz/rime-wanxiang-data/releases/tag/LTS"
  title: "模型发布页"
- resource: "https://github.com/iDvel/rime-ice/tree/main/lua/cold_word_drop"
  title: "雾凇脚本"
- resource: "https://lf-wave.doubaocdn.com/obj/doubao-ime/app/windows/DoubaoIME_Installer_0.9.2.7_release.exe"
  title: "EXE 安装包"
- resource: "https://lf-wave.doubaocdn.com/obj/doubao-ime/app/android/doubaoime_v1.5.2_100502008_official_arm64_release.apk"
  title: "Linux 输入法增强：免费社区方案与豆包适配 · ARM64 APK"
- resource: "https://lf-wave.doubaocdn.com/obj/doubao-ime/app/macos/DoubaoImeInstaller_v1000207_release_20261010_175807_23027789.zip"
  title: "ZIP 安装包"
- resource: "https://ime.doubao.com/api/v1/app/download_url?platform=linux"
  title: "官网 Linux 查询"
- resource: "https://github.com/rime/librime/blob/1.10.0/src/rime/gear/script_translator.cc"
  title: "1.10.0 源码"
- resource: "https://github.com/rime/librime/blob/master/src/rime/gear/script_translator.cc"
  title: "当前源码"
- resource: "https://github.com/iDvel/rime-ice"
  title: "雾凇说明"
- resource: "https://github.com/devcxl/fcitx5-voice-input/blob/513daa12fdf0d86da052c2780a0b48e817fef4b1/src/addon/asr/volcengine_asr.cpp"
  title: "插件源码"
- resource: "https://docs.volcengine.com/docs/DoubaoVoice/Billinginstructions-21?lang=zh"
  title: "计费说明"
- resource: "https://github.com/wurong98/doubao-input-for-linux"
  title: "项目说明"
- resource: "https://gist.github.com/aldok10/f84be295e87eaf80afecd2458a1acaae"
  title: "可阅读的社区解包脚本"
---

# Linux 输入法增强：免费社区方案与豆包适配

少坤询问能否用豆包安装包做 Linux 版，也想找免费的拼音和语音增强方案。安装微信社区版前，ThinkPad 运行 Ubuntu 24.04、KDE/X11、Fcitx5 5.1.7、fcitx5-rime 5.1.4 和 librime 1.10.0，使用雾凇。i5-10210U 有 4 核 8 线程，配约 8 GB 内存和 Intel 核显，我倾向先试 CPU 小模型。

### 保留雾凇能改善什么

机器已有 Octagram 1.10.0，缺少 `.gram` 文件和 `grammar` 配置。雾凇有接入万象 LTS 的配方，简体模型文件约 400 MB，作用是改善已输入拼音的词句排序。可以用少坤常打的长句比较需要改选几次。长词补全另有版本问题，配置虽已开启 `enable_word_completion`，librime 1.10.0 却没有读取逻辑，需要配套评估引擎和插件升级。

### 离线听写怎样选

首选候选是 `fcitx5-vinput` v2.4.2 完整版，Lite 缺本地识别运行时。另下载模型，选本地 ASR，关闭外部识别和 LLM 改写即可免用付费 API。X-ASR Zipformer 中英标点 INT8 压缩包约 136 MB，支持热词。约 166 MB 的 SenseVoice INT8 对照版本缺原生热词和标点。备选 VoCoType-linux 支持本地 FunASR，语音修改选区另需 AI 端点，Chrome、Electron、VS Code 的 X11 输入桥还缺所需上下文。实际比较要看术语、等待时间、内存、取消和切窗误上屏。

### 豆包复用到哪一步

官网当时未列 Linux 包。Windows 0.9.2.7 的 TSF 前端通过 `doubaoime-rpc-new.dll` 与 `ImeService.exe` 通信，导出按键、候选、预编辑、上屏及语音结果接口。可研究由 Fcitx5 经 Wine 调用原服务，参数签名、运行依赖和语音流程仍未知。Android 1.5.2 的原生库依赖 ARM64 和 Android 环境，无法直接装入这台 x86-64 电脑。此次只做静态检查，未运行豆包、试装上述增强或实测出字。少坤后来选择的微信社区版已另行安装。

延伸阅读　[微信输入法社区版：ThinkPad 安装与试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md) · [2026 年近半年 Linux 中文输入法社区选择与趋势](/semantic/concepts/linux/input-methods.md) · [提问前判断记录：2026-W43](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md)

[《Linux 输入法增强：免费社区方案与豆包适配》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/doubao-input.md)
