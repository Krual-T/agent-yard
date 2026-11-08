---
type: Note
title: AR 空间工作台构想
description: 本人提出的AR空间工作台：用手拿取页面、操作空间3D物体、同场共享；预算2k配Windows，明确从零DIY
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
  - id: openar-20
    resource: https://sites.uef.fi/openar/openar20/
    title: 东芬兰大学 OpenAR 2.0 光学原理、元件与装配资料
  - id: osar-author-project
    resource: https://oshwhub.com/wwwwyt/yi-zhong-di-gong-hao-bian-yuan-j
    title: OSAR 作者发布的开源AR眼镜项目
  - id: opencv-aruco
    resource: https://docs.opencv.org/4.12.0/d5/dae/tutorial_aruco_detection.html
    title: OpenCV ArUco 标记检测与位姿估计
  - id: mediapipe-hand-landmarker
    resource: https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker
    title: MediaPipe Hand Landmarker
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

2026-11-08 继续讨论时，本人明确第一轮预算为“2k”（约 2,000 元），准备配合 Windows 电脑使用，并希望明确从哪里开始、需要买什么。在 Jarvis 建议采购现成头显后，本人进一步明确“我想从0 diy”，希望自己制作设备。当前探索按从元件起步的 DIY 方向推进，具体架构与采购尚未确定。[本人说明](conversation://codex/01a1b8c6-3031-7ac2-985e-58cf24c4728a)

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

## 当前 DIY 起步方向

以下是 Jarvis 在本人明确 DIY 目标后提出的阶段建议，尚未形成采购或实施决定。第一轮把 2,000 元作为实验总预算，分步自制光路、结构与交互；计算先由现有 Windows 电脑承担。完整多人空间工作台仍需逐步集成与实测。

**先做光学台架，目标是看见清楚的大字、图形与现实叠加。** 可按东芬兰大学 OpenAR 2.0 的公开资料学习和装配：参考设计使用 1.3 英寸 240×240 LCD、+3.5D 老花镜片、小反射镜、部分反射的玻璃片、STM32F103C8T6 Blue Pill 开发板及 ST-LINK/V2，并提供结构文件与固件。其低分辨率屏适合简单图形，后续阅读电脑页面需要重新选高清显示与匹配光学方案。第一笔实验开支建议先控制在约 300 元；这是预算目标，工具、打印与元件需实际询价，并按官方完整 BOM 配套。[OpenAR 2.0 原理与元件清单](https://sites.uef.fi/openar/openar20/)

**随后接入电脑画面。** 可参考 OSAR 作者公开的 ECX335AF 1920×1080 微型 OLED、驱动板和透视光学结构，选购匹配的显示、HDMI 驱动与光机，并实测成像距离、眼位和清晰度。作者页面中的历史成本不作为当前报价，光机具体型号与供应情况仍需核对；不据此直接下单裸屏。首个可佩戴版本可先探索单眼、有线形式。[OSAR 作者项目](https://oshwhub.com/wwwwyt/yi-zhong-di-gong-hao-bian-yuan-j)

**再验证内容留在空间原位。** 可先将 USB 相机固定在自制设备上，在桌面放已知尺寸的 ArUco 标记，用 OpenCV 估计相机相对标记的位姿。在相机内参、相机与显示/眼位关系完成标定后，验证标记可见时的空间固定效果。普通显示或单独的姿态传感器，还需要与位置估计、显示标定共同集成。[OpenCV 位姿估计教程](https://docs.opencv.org/4.12.0/d5/dae/tutorial_aruco_detection.html)

**最后接入抓取交互。** 可用相机与 MediaPipe 先验证捏合、松开和二维拖动；其手部关键点可用于动作识别，其中 world landmarks 的原点在手的几何中心。要让手与房间中的物体在准确三维位置接触，还需估计手相对相机的位置并统一坐标，不能直接把该输出当作房间坐标。先实现一个页面的抓近、放旁、取回，再扩展三维模型和多人共享。[MediaPipe 输出说明](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker)

目前保存为本人灵感、DIY 取向与阶段建议，尚未开始硬件采购或开发。
