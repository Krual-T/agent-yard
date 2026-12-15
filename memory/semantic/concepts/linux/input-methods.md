---
type: Research
title: 2026 年近半年 Linux 中文输入法社区选择与趋势
description: 以近期实际使用讨论区分 Fcitx5 拼音、Rime 与 IBus 路线，并核对语音插件和微信引擎社区移植的新进展；不推算市场份额
tags: [linux, input-method, fcitx5, ibus, rime, speech, community-trends]
status: draft
sources:
  - id: request
    resource: conversation://codex/01a154e1-ba8d-7820-8a83-a393bbcb55c0
    author: human:tang-shaokun
  - id: rime-community-july
    resource: https://linux.do/t/topic/2617879
  - id: arch-switch-april
    resource: https://pengs.top/wanxiang-fcitx5-on-archlinux/
  - id: ubuntu-rime-august
    resource: https://blog.qiaoyangvy.cn/posts/ubuntu-fcitx5-rime.html
  - id: ibus-community-august
    resource: https://www.reddit.com/r/debian/comments/1vprupg/cant_get_the_mandarin_pinyin_method_to_work/
  - id: ibus-maintenance-august
    resource: https://lists.ubuntu.com/archives/stonking-changes/2026-August/006895.html
  - id: sogou-community-may
    resource: https://linux.do/t/topic/2091957
  - id: vinput-community
    resource: https://linux.do/t/topic/1943202
  - id: wetype-community-september
    resource: https://v2ex.com/t/1244377
  - id: wetype-project
    resource: https://github.com/yu1745/wetype-ime-linux
  - id: voice-plugin-june
    resource: https://v2ex.com/t/1223515
  - id: doubao-say-september
    resource: https://v2ex.com/t/1245129
generated:
  by: agent:jarvis
  at: 2026-10-20T00:40:00+08:00
---

# 2026 年近半年 Linux 中文输入法社区选择与趋势

汤少坤希望了解最近一年、尤其最近半年 Linux 用户实际选择哪些输入法，以及正在发生的变化；不接受用几年前的讨论代替当前情况。本报告聚焦中文输入，尤其简体拼音。半年的主要观察窗口为 **2026-04-20 至 2026-10-20**，年度补充窗口为 **2025-10-20 至 2026-10-20**。

**结论：近期可核实的社区样本仍围绕 Fcitx5 与 IBus；主动调整中文输入的用户反复讨论 Fcitx5 自带拼音、Rime＋雾凇、Rime＋万象。新出现的开发与使用尝试包括系统级语音插件，以及把商业输入引擎接入 Fcitx5 的社区移植。** 当前证据支持这样的选择地图与发展方向，不能据此排列全体 Linux 用户的使用率。

这是有目的选取的社区材料分析，不是随机抽样调查。V2EX、LINUX DO、个人博客和 GitHub 偏向开发者与愿意折腾的人，默认输入法用户较少写长教程。项目发布证明功能供应，用户说已使用证明个别采用，维护记录证明仍在更新；三者均不能直接换算成市场份额。未将 Star 数作为使用人数或增长率。

## 大家实际选择的几条路线

| 路线 | 近期直接证据 | 可以支持的判断 |
| --- | --- | --- |
| Fcitx5 自带拼音／`fcitx5-chinese-addons` | 2026-07-20 的讨论中，Enze 明确列出 Linux 使用该方案，并说明自己此前尝试过 Rime 后放弃统一各平台配置 | 这是仍被主动选择的日常路线；不能只调查 Rime 爱好者就漏掉它 |
| Fcitx5＋Rime＋雾凇 | 同一 7 月帖子正文明确列出 Linux 配置；8 月 3 日有 Ubuntu 26.04 的实际迁移记录 | 在近期愿意配置的中文 Linux 用户样本里反复出现，既有安装也有维护需求 |
| Fcitx5＋Rime＋万象 | Arch 用户 1 月 10 日记录使用万象，4 月 26 日改为雾凇；7 月讨论继续出现万象方案与语法模型的正面反馈，但部分回复未注明系统 | 万象仍是活跃的 Rime 候选方案；现有记录支持比较和双向迁移，不能证明它已全面取代雾凇 |
| IBus＋智能拼音／ibus-rime | 8 月 16 日 Debian 用户讨论同时推荐 `ibus-libpinyin` 和 `ibus-rime`；8 月 20 日 Ubuntu 接收新的 ibus-libpinyin 包修订 | IBus 中文路线仍有人实际讨论、发行版仍维护；不能因中文技术社区 Fcitx5 帖子多就判定 IBus 已退出 |
| 搜狗 Linux | 5 月 1 日讨论的第 17 条回复明确评价 Linux 版搜狗；同帖大多数其他回复说的是 Windows、macOS 或手机，未计入 Linux 样本 | 仍能找到近期使用评价；单条记录不足判断用户规模或增长、下降 |

来源：[7 月 20 日 Rime 讨论](https://linux.do/t/topic/2617879) · [Arch 用户的 4 月更新](https://pengs.top/wanxiang-fcitx5-on-archlinux/) · [8 月 3 日 Ubuntu 实践](https://blog.qiaoyangvy.cn/posts/ubuntu-fcitx5-rime.html) · [8 月 16 日 Debian 讨论](https://www.reddit.com/r/debian/comments/1vprupg/cant_get_the_mandarin_pinyin_method_to_work/) · [8 月 20 日 Ubuntu 包维护](https://lists.ubuntu.com/archives/stonking-changes/2026-August/006895.html) · [5 月 1 日搜狗评价](https://linux.do/t/topic/2091957/17)

这些名称不在同一层：Fcitx5、IBus 是框架；Rime 是可接入它们的引擎；雾凇、万象是 Rime 方案。这里按实际组合比较，避免把“Fcitx5 对 Rime”当成二选一。

## 近半年最值得关注的变化

### Rime 的讨论落到方案、语言模型和维护体验

7 月讨论里既有人继续使用雾凇，也有人选择万象与语言模型，另有人需要定期更新、跨端同步或解决词频问题。这说明近期的具体选择已经深入到方案与维护体验，不能只回答“安装 Rime”。但不少回复没有明确运行平台，只能作为 Rime 生态的功能关注线索，不能计作 Linux 用户人数。[7 月讨论](https://linux.do/t/topic/2617879) · [后续回复](https://linux.do/t/topic/2617879?page=2)

一个有价值的反例是：Peng 在 2026-01-10 写了 Arch＋万象的使用记录，又于 **04-26** 明确更新为改用雾凇，理由是个人感觉词库更小、结果更准确。这是同一用户的前后变化，支持“具体词句与输入习惯决定选择”，不支持某个方案对所有人必然更好。文章中有关 Linux 没有搜狗的概括不准确，本报告只采用其本人使用和迁移事实。[原文与更新日期](https://pengs.top/wanxiang-fcitx5-on-archlinux/)

### 语音成为可叠加到现有拼音的能力

2026 年出现多条系统级语音方案，通常保留原有键盘输入，再增加快捷键录音、自动上屏、可选云识别或文本整理。已有实际使用反馈，但项目间尚无足够的同条件比较，不能称为统一成熟的主流。

| 日期 | 可核实的发生事项 | 证据边界 |
| --- | --- | --- |
| 2025-12-03，年度补充 | LazyTyper 发布 Linux 版本介绍，作者称最初测试 Ubuntu X11，2026-02-27 回复称增加 Wayland 支持 | 作者发布与适配声明；同帖一条详细识别延迟反馈来自 macOS，不当作 Linux 实测 |
| 2026-04-11，年度补充 | fcitx5-vinput 维护主帖介绍本地识别，后续持续更新 | 首帖早于半年窗口；下方 7—10 月反馈属于半年窗口 |
| 2026-06-29 | `devcxl/fcitx5-voice-input` 作者介绍 Fcitx5 语音插件、自动检测停顿、云 ASR，并说明自己因轻薄本资源负担选择云端 | 资源占用为作者当时个人体验，不是本机测量，也不代表所有模型 |
| 2026-07-14、07-18、09-30、10-14 | fcitx5-vinput 帖中出现识别率／配置问题、正面使用评价、已经在用与快捷键设置问题 | 同时保留正负反馈；不能只引用自荐说明或点赞 |
| 2026-09-28 | 豆包说发布 Linux 项目介绍，明确支持 Hyprland 与原生 X11，使用网页登录或官方 ASR API | 非官方应用；主要增加桌面语音体验，不提供豆包原版键盘拼音引擎 |

来源：[LazyTyper Linux 发布](https://v2ex.com/t/1176592) · [fcitx5-vinput 维护与用户反馈](https://linux.do/t/topic/1943202) · [6 月 29 日云语音插件](https://v2ex.com/t/1223515) · [9 月 28 日豆包说](https://v2ex.com/t/1245129)

这里能确认的是近期项目供给增加、已有用户开始组合使用。无法从几个帖子推算语音输入渗透率，也没有证据说明普通键盘输入正在被整体替代。软件免费与云识别服务是否收费仍需分别判断。

### 商业输入引擎的社区移植已有新实例

**2026-09-24**，作者在 V2EX 发布 `yu1745/wetype-ime-linux`，将 Android 微信输入法引擎接到 Fcitx5。GitHub API 显示仓库创建于 2026-09-23 18:34 UTC（北京时间 09-24），截至本轮已有 v0.1.8，发布日期为 10-11 18:13 UTC（北京时间 10-12）。这是一项确实发生在最近一个月的进展。[作者发布帖](https://v2ex.com/t/1244377) · [项目](https://github.com/yu1745/wetype-ime-linux) · [v0.1.8](https://github.com/yu1745/wetype-ime-linux/releases/tag/v0.1.8)

当前说明支持键盘拼音、候选、纠错与本地学习；x86-64 使用 QEMU 执行 Android ARM64 引擎，ARM64 主机有原生路径。项目明确非腾讯官方、不是完整客户端移植；账号、云端词库、跨设备剪贴板与同步未接入。作者的性能数据没有在本人电脑验证，也不能将开源适配层等同于整个专有引擎开源。[功能与限制](https://github.com/yu1745/wetype-ime-linux)

这与最初研究豆包引擎复用的想法接近，说明社区确实在做类似尝试。它增加了一个可供以后对照的键盘输入选项，尚不构成“大多数用户转用微信”的证据。后续安装调查还找到 10 月发布的 VType 衍生版，已经增加账号关联、词库和可选剪贴板同步；原版与衍生版的反馈不能混用，详见[微信输入法试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md#其他人的近期反馈)。

### Wayland 与应用兼容仍是选型约束

2026-04-28 的 Ubuntu 讨论聚焦 Fcitx5 候选框位置及 GNOME 面板插件，6 月 12 日 V2EX 讨论聚焦 Wayland 下微信候选框缩放。它们说明近期实际问题还包括桌面、应用与显示缩放的组合，候选准确率不是唯一变量。问题帖存在选择偏差，不能据此声称所有用户都不稳定。[4 月 28 日位置问题](https://linux.do/t/topic/2074496) · [6 月微信缩放问题](https://v2ex.com/t/1220011)

## 对当前电脑的含义

本人的 Fcitx5＋Rime＋雾凇仍属于近期社区持续使用和讨论的路线，语法模型、候选管理与附加语音也仍有比较价值。汤少坤随后明确选择尝试微信路线，已执行安装；当前选择、验证结果和回退入口以[微信输入法试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md)为准。免费语音模型与原有 Rime 增强建议仍见[输入法增强调研](/semantic/concepts/linux/doubao-input.md)。

本页最初的趋势调研没有安装软件、录音或测量识别表现，后续安装另页记录。趋势结论的有效范围是截至 2026-10-20 的近期公开社区样本及项目资料。

## 取舍与未解决的问题

检索时出现 2024 年“各位 Linux 用的输入法都是”和 2025 年 3 月“Linux 输入法推荐”等旧帖，即使近期重新抓取也未作为当前趋势证据。跨平台输入法投票、Windows／手机体验、项目作者的自荐与普通使用者评价分别处理。同一项目的论坛、README 和 release 也没有算成三份独立用户支持。

仍缺少有代表性的近半年 Linux 中文输入法使用率调查，以及跨项目、同录音、同硬件的语音质量比较。因此本报告不提供百分比、用户量排名、热度增长曲线，或“万象／语音已经取代现有主流”的结论。
