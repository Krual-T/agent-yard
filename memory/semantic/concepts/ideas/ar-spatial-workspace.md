---
type: Note
title: AR 空间工作台构想
description: 少坤想用约 2,000 元配合现有 Windows 电脑，从元件开始自制 AR 空间工作台。最先值得验证的体验是把一个页面抓到眼前、放到旁边，再伸手取回。
tags:
- 灵感
- AR
- MR
- 空间计算
- 手势交互
- 多人协作
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/ar-spatial-workspace.md
  title: AR 空间工作台构想（重写前全文）
- resource: "conversation://codex/01a1b8c6-3031-7ac2-985e-58cf24c4728a"
  title: "AR 空间工作台构想 · user-confirmation-20261108"
- resource: "https://chat.deepseek.com/share/mu6sc7ulzltmvht5w2"
  title: "本人分享的空中成像与AR交互讨论"
- resource: "https://support.apple.com/en-us/118515"
  title: "AR 空间工作台构想 · Arrange your space in Apple Vision Pro"
- resource: "https://developer.apple.com/videos/play/wwdc2025/318/"
  title: "AR 空间工作台构想 · Share visionOS experiences with nearby people"
- resource: "https://github.com/oculus-samples/Unity-FirstHand"
  title: "Meta First Hand 官方交互示例"
- resource: "https://github.com/oculus-samples/Unity-SharedSpatialAnchors"
  title: "Meta Shared Spatial Anchors 官方示例"
- resource: "https://support.apple.com/en-al/118521"
  title: "AR 空间工作台构想 · Use your Mac with Apple Vision Pro"
- resource: "https://sites.uef.fi/openar/openar20/"
  title: "东芬兰大学 OpenAR 2.0 光学原理、元件与装配资料"
- resource: "https://oshwhub.com/wwwwyt/yi-zhong-di-gong-hao-bian-yuan-j"
  title: "OSAR 作者发布的开源AR眼镜项目"
- resource: "https://docs.opencv.org/4.12.0/d5/dae/tutorial_aruco_detection.html"
  title: "OpenCV ArUco 标记检测与位姿估计"
- resource: "https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker"
  title: "AR 空间工作台构想 · MediaPipe Hand Landmarker"
---

# AR 空间工作台构想

少坤最初想低成本把电脑画面投到空中，讨论 AR 后，最在意的是能直接用手摆弄空间里的内容。页面可以随手放到一旁，三维物体留在原位，人走到另一边能看见背面。两个人在同一房间里看到同一位置的物体，各自视角随站位变化。我曾建议买现成头显，少坤进一步说明“我想从0 diy”。第一轮总预算约 2,000 元，计算先交给 Windows 电脑。

## 从看清图像到拿起页面

1. **验证光路。** 我建议先把台架实验控制在约 300 元，参考 OpenAR 2.0 的 1.3 英寸 240×240 LCD、+3.5D 老花镜片、小反射镜、部分反射玻璃和 Blue Pill 开发板，验证大字与图形能否清楚叠在现实上。工具、打印和完整元件仍需询价。
2. **接入电脑。** 阅读页面需要更高分辨率，可参考 OSAR 的 ECX335AF 1920×1080 微型 OLED，核对 HDMI 驱动板与透视光机是否匹配，先试单眼有线结构，测眼位、成像距离和清晰度。二维串流能沿用现有软件，手势点击和滚动需要映射成电脑输入，绕看物体还需要模型或重建的三维数据。
3. **固定空间位置。** 在设备上固定 USB 相机，用已知尺寸的桌面 ArUco 标记和 OpenCV 估计位姿，标定相机内参与显示、眼位的关系，先看标记可见时页面是否稳定。
4. **验证手势。** 用 MediaPipe 试捏合、松开和拖动。它的 world landmarks 以手的几何中心为原点，三维接触还需把手、相机和房间坐标对齐。要实测怎样区分抓页面与点击内容，以及松手后停在哪里。

多人原型需要各自佩戴支持定位和手部追踪的设备，共享空间锚点并同步物体状态，还要处理同时抓取和个人页面可见性。讨论结束时尚未选定硬件架构、采购或开发。

[MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker) · [OpenCV ArUco 标记检测与位姿估计](https://docs.opencv.org/4.12.0/d5/dae/tutorial_aruco_detection.html)

[《AR 空间工作台构想》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/ideas/ar-spatial-workspace.md)
