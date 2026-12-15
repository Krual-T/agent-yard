---
type: Research
title: 2026 年近半年 Linux 中文输入法社区选择与趋势
description: 2026 年春秋间的 Linux 中文社区讨论中，Fcitx5 自带拼音、Rime＋雾凇或万象、IBus 中文引擎都有实际使用线索。值得关注的新选择是叠加在键盘输入上的语音插件，以及把 Android 微信输入引擎接入 Fcitx5 的社区项目。
tags:
- linux
- input-method
- fcitx5
- ibus
- rime
- speech
- community-trends
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/input-methods.md
  title: 2026 年近半年 Linux 中文输入法社区选择与趋势（重写前全文）
- resource: "conversation://codex/01a154e1-ba8d-7820-8a83-a393bbcb55c0"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · request"
- resource: "https://linux.do/t/topic/2617879"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · rime-community-july"
- resource: "https://pengs.top/wanxiang-fcitx5-on-archlinux/"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · arch-switch-april"
- resource: "https://blog.qiaoyangvy.cn/posts/ubuntu-fcitx5-rime.html"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · ubuntu-rime-august"
- resource: "https://www.reddit.com/r/debian/comments/1vprupg/cant_get_the_mandarin_pinyin_method_to_work/"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · ibus-community-august"
- resource: "https://lists.ubuntu.com/archives/stonking-changes/2026-August/006895.html"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · ibus-maintenance-august"
- resource: "https://linux.do/t/topic/2091957"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · sogou-community-may"
- resource: "https://linux.do/t/topic/1943202"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · vinput-community"
- resource: "https://v2ex.com/t/1244377"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · wetype-community-september"
- resource: "https://github.com/yu1745/wetype-ime-linux"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · wetype-project"
- resource: "https://v2ex.com/t/1223515"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · voice-plugin-june"
- resource: "https://v2ex.com/t/1245129"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · doubao-say-september"
- resource: "https://linux.do/t/topic/2091957/17"
  title: "5 月 1 日搜狗评价"
- resource: "https://linux.do/t/topic/2617879?page=2"
  title: "后续回复"
- resource: "https://v2ex.com/t/1176592"
  title: "LazyTyper Linux 发布"
- resource: "https://github.com/yu1745/wetype-ime-linux/releases/tag/v0.1.8"
  title: "2026 年近半年 Linux 中文输入法社区选择与趋势 · v0.1.8"
- resource: "https://linux.do/t/topic/2074496"
  title: "4 月 28 日位置问题"
- resource: "https://v2ex.com/t/1220011"
  title: "6 月微信缩放问题"
---

# 2026 年近半年 Linux 中文输入法社区选择与趋势

少坤想知道近期 Linux 用户实际在用什么。我重点看了 2026 年 4 月 20 日至 10 月 20 日的中文讨论，向前补看一年内的使用经历。V2EX、LINUX DO、博客和 GitHub 更容易找到愿意自行配置的用户，缺少能估算全体用户占比的调查。

Fcitx5 和 IBus 是框架，Rime 是两者都能接入的引擎，雾凇和万象则是 Rime 方案。有人放弃跨平台统一配置，日常使用 `fcitx5-chinese-addons`。Ubuntu 用户分享过迁到雾凇的过程，Arch 用户 Peng 从万象换回雾凇，觉得小一些的词库更合自己的输入习惯。Debian 社区仍有人推荐 `ibus-libpinyin` 和 `ibus-rime`，Ubuntu 也在维护相关包。搜狗 Linux 有零星使用评价。

语音可以保留原来的拼音，另用快捷键听写。`fcitx5-vinput` 有实际使用者称好，也有人遇到识别率和快捷键配置问题。云端插件作者提到轻薄本运行本地模型的负担，项目之间还缺同硬件、同录音的比较。非官方的“豆包说”提供桌面语音，未带来豆包拼音引擎。

当时新出现的 `yu1745/wetype-ime-linux` v0.1.8 已能在 Fcitx5 中使用微信拼音、候选、纠错和本地学习。x86-64 通过 QEMU 执行 Android ARM64 引擎，ARM64 主机有原生路径。适配层开源，原引擎仍属专有软件。账号关联、词库和可选剪贴板同步来自后续 VType 衍生版，原版没有接入。少坤随后选择试用微信路线，已另行安装。选型还要在实际桌面和应用中检查候选框位置与缩放，尤其是 Wayland 环境。

延伸阅读　[Linux 输入法增强：免费社区方案与豆包适配](/semantic/concepts/linux/doubao-input.md) · [微信输入法社区版：ThinkPad 安装与试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md)

[《2026 年近半年 Linux 中文输入法社区选择与趋势》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/linux/input-methods.md)
