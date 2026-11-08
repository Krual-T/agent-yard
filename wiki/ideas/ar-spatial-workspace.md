---
type: Note
title: AR 空间工作台构想
description: 11月8日本人确认的灵感：用手拿取和摆放电脑页面、操作固定在空间中的3D物体，并支持同空间多人共享
tags: [灵感, AR, MR, 空间计算, 手势交互, 多人协作]
status: stable
sources:
  - id: user-confirmation-20261108
    resource: conversation://codex/01a1b8c6-3031-7ac2-985e-58cf24c4728a
    author: human:tang-shaokun
  - id: original-idea-conversation
    resource: https://chat.deepseek.com/share/mu6sc7ulzltmvht5w2
    title: 本人分享的空中成像与AR交互讨论
  - id: apple-spatial-windows
    resource: https://support.apple.com/en-us/118515
    title: Arrange your space in Apple Vision Pro
  - id: apple-nearby-sharing
    resource: https://developer.apple.com/videos/play/wwdc2025/318/
    title: Share visionOS experiences with nearby people
  - id: meta-hand-interaction
    resource: https://github.com/oculus-samples/Unity-FirstHand
    title: Meta First Hand 官方交互示例
  - id: meta-shared-anchors
    resource: https://github.com/oculus-samples/Unity-SharedSpatialAnchors
    title: Meta Shared Spatial Anchors 官方示例
  - id: apple-mac-display
    resource: https://support.apple.com/en-al/118521
    title: Use your Mac with Apple Vision Pro
---

# AR 空间工作台构想

2026-11-08，汤少坤确认[所分享对话](https://chat.deepseek.com/share/mu6sc7ulzltmvht5w2)中的想法来自本人，并要求记录到灵感箱。[本人确认](conversation://codex/01a1b8c6-3031-7ac2-985e-58cf24c4728a)

## 本人的想法

最初想低成本自行实现可交互的空中成像，把电脑画面投出来；随后探索用 AR 技术实现，关注点逐渐明确为直接用手操作空间中的内容。

- **接入现有电脑软件。** 希望现有软件尽量不需要专门适配，并能把电脑画面或页面放进空间里。
- **直接用手交互。** 希望像摆弄真实物体一样操作虚拟内容；具体手势和交互逻辑尚未想好。
- **多人在同一空间共享内容。** 例如两人在同一房间，看见放在同一位置的同一个内容。原话称“多人同视角”，结合后续描述，记录为共享内容和空间位置，各人的观察角度随自身位置变化。
- **三维物体固定在空间里。** 走动时能看到不同角度，也能用手摆弄，感觉像真实物体。
- **页面可以放到旁边，再自由拿回来看。** 希望页面能成为可拿取、摆放的空间对象。

2026-11-08 继续讨论时，本人明确第一轮预算为“2k”（约 2,000 元），准备配合 Windows 电脑使用，并希望明确从哪里开始、需要买什么。设备形式与采购尚未确定。

## Jarvis 的初步可行性判断

以下是 2026-11-08 根据官方资料形成的判断与建议，供后续探索使用。

**在参与者各自佩戴具备空间定位和手部追踪能力的 AR/MR 设备的前提下，核心体验能够做出原型。** 现有能力已经覆盖空间窗口、手部交互和共享坐标；将它们接成可日常使用的工作台，仍需实际验证定位稳定性、手势误触、显示清晰度、延迟与佩戴舒适度。

| 想实现的体验 | 已有依据与实现条件 |
| --- | --- |
| 页面放到旁边、拿近、重新摆放 | Apple 官方说明支持捏合拖动窗口、调整远近，并将窗口固定在空间或墙面；部分应用支持固定。[空间窗口](https://support.apple.com/en-us/118515) |
| 裸手抓取、转动三维物体 | Meta First Hand 提供 Hand Grab、双手变换、触碰与远距离抓取示例；具体抓取规则可在支持手部追踪的应用中实现。[手部交互](https://github.com/oculus-samples/Unity-FirstHand) |
| 多人看见同一位置的物体 | Apple 有同空间共享窗口与共享世界锚点能力；Meta 官方示例演示共享锚点对齐，让联网物体在不同设备上处于相同位置与朝向。物体被移动后的状态仍需同步。[Apple 同空间共享](https://developer.apple.com/videos/play/wwdc2025/318/)、[Meta 共享锚点](https://github.com/oculus-samples/Unity-SharedSpatialAnchors) |
| 尽量沿用现有电脑软件 | 可先将电脑画面接入为二维空间窗口。Apple 的 Mac Virtual Display 已提供这类显示方式，其官方输入方式仍包括电脑键盘、鼠标或触控板。若要用手直接点击、滚动电脑软件，需要接入相应输入映射。[电脑画面接入](https://support.apple.com/en-al/118521) |

三维内容需要模型或场景数据及相应交互接口。二维画面串流保留的是可见图像；要绕到物体背面观察，需要额外取得或重建三维内容。这是“尽量不适配现有软件”与三维交互之间需要具体设计的接入问题。

工程重点还包括：页面抓取与内容点击如何区分、松手后页面停在哪里、两个人同时抓同一物体时由谁控制，以及共享内容与个人页面的可见范围。将手势变成可靠操作，需要围绕实际任务验证。

## 建议先验证的体验

Jarvis 建议优先复用成熟设备已有的定位与手部追踪能力，先验证一个具体体验：**显示一个电脑页面，用手拿近、放到旁边，再拿回来，页面中的点击与滚动仍可用。** 随后加入一个能固定和转动的三维模型，最后验证两人在同一房间共同查看、轮流操作同一内容。

按本人补充的 2,000 元与 Windows 条件，Jarvis 建议先租借体验 Quest 3S；若购买，优先考察 Quest 3S 128GB 全套二手，设备采购目标控制在 1,800 元以内，数据线预留约 50 元，其余预算留给运费等实际需要。这是预算分配建议，尚未核验具体卖家的成交价或形成采购决定。Quest 3S 自带空间定位、彩色透视与手部追踪，适合先验证交互；阅读清晰度和佩戴感需试戴确认。[官方设备能力](https://developers.meta.com/horizon/essentials/compare-devices/)

第一步可用头显自带浏览器体验手势和窗口摆放，再在 Windows 与头显上安装 Immersed，先验证电脑画面接入与清晰度；其 Starter 档在本次查询时免费，Windows 客户端要求 Windows 10/11 64 位，并需按官方要求联网连接。[免费档](https://immersed.com/modes)、[Windows 与连接要求](https://www.immersed.com/faq) 这一步的现有软件体验与后续定制的页面抓取、手势输入规则分别验证。

开始定制原型时，可从 Quest 浏览器里的 WebXR 页面入手，使用 JavaScript/TypeScript 和 Three.js 等工具接入手部追踪、空间内容与透视；另一个选择是沿用官方 Unity 交互示例。[官方 WebXR 开发路径](https://developers.meta.com/vr/discover/platforms/) 本轮预算覆盖单人阶段，多人同场验证需要另有第二台设备。购买前先确认自己的 Meta 账号、初始设置与后续开发模式所需条件可用。[开发准备](https://developers.meta.com/vr/documentation/spatial-sdk/ts-mqdh-getting-started/)

共享对话中提到的 OSAR、Triton、自制硬件成本和“代理锚点”等说法，保留在原始讨论中。本次核查采用上述官方能力作为依据；具体自制方案的定位能力、兼容性和完整成本待按原项目核实。预算应计入每位参与者的设备、电脑连接与开发集成，尚未形成报价。

目前保存为灵感及初步判断；设备选型、采购和开发尚未确定。
