---
type: Diagnostic Record
title: Pad 6 内存压力、Clash 被杀与 7860 断连排查
description: Pad 6连续运行约29天后，系统原生堆已分配4.14 GiB，交换空间耗尽，内核多次杀掉Clash。少坤重启约四个半小时后Clash仍连续运行，但Pad本机7860转发仍停着，原生内存积累的具体来源也未定位。
tags:
- pad6
- android
- memory
- clash
- ssh
- codex-yard
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/investigations/pad6-memory-pressure.md
  title: Pad 6 内存压力、Clash 被杀与 7860 断连排查（重写前全文）
- resource: "conversation://codex/01a218c0-c6dd-72e0-81fb-34be50468194"
  title: "本人反馈Pad回环7860时通时断、Clash自行关闭，并要求排查内存泄漏"
- resource: "s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/evidence-0100.json?versionId=dcbdb2bb-6262-4024-a5ec-cfeecf9708fa"
  title: "只读内存、分配器、进程退出和内核低内存日志，上传后按指定版本回读并经cmp核对"
- resource: "s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/after-reboot-0105.json?versionId=527d6aa9-9fa3-4f59-80d1-a82ffc3aafda"
  title: "本人重启后01时04分41秒至01时05分44秒五次内存与低内存事件采样，按指定版本回读并经cmp核对"
- resource: "s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/recheck-0539.json?versionId=6daaa973-063d-4a0d-bf78-72eeb78913b8"
  title: "重启约4.5小时后内存、Clash进程启动时间及低内存记录，按指定版本回读并经cmp核对"
- resource: "https://perfetto.dev/docs/data-sources/native-heap-profiler"
  title: "原生分配栈采样及user构建的进程限制"
- resource: "https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r2/core/java/android/provider/Settings.java"
  title: "FORCE_ENABLE_PSS_PROFILING使AppProfiler按PSS采集进程内存统计"
---

# Pad 6 内存压力、Clash 被杀与 7860 断连排查

少坤说Pad上的Clash会自行关闭，访问Pad自己的`127.0.0.1:7860`也时通时断。我从ThinkPad经已有SSH入口检查，发现两件事各有直接证据，隧道退出与低内存事件之间还缺时间对应关系。

### Clash为何退出

Pad当时已连续运行约29天。系统可见物理内存约5.52 GiB，可用仅246—436 MiB，4 GiB交换空间只剩0—4 KiB。内核`simple_lmk`在约12分钟内先后三次杀掉Clash后台、三次杀掉主进程，退出历史为SIGKILL。输入法、桌面和Chrome子进程也反复被回收。Clash自动化仍显示可见，停止计时为0，近期没有隐藏30秒后停止的请求。

`system_server`原生堆已分配约4.14 GiB，包含换出部分，Java堆约40.4 MiB。Scudo约有2,153万个未释放块，多处小块分配区接近满载。我怀疑系统服务里存在长期积累的原生分配。该ROM为`user`构建，Perfetto拒绝对`system_server`采样，没拿到分配调用栈。开发者选项开启的PSS统计能看占用趋势，具体函数和组件仍待定位。

### 重启后恢复了什么

少坤重启Pad并开启内存分析。开机初期连续五次采样，原生堆为26.2—27.0 MiB，交换空间使用量为0。约4小时35分钟后，原生堆为64.2—69.3 MiB，可用物理内存约1.0—1.2 GiB，交换使用约1.8—2.0 GiB。Clash主进程和后台的启动时间都保持在开机初期。内核又回收过三个低优先级进程，其中没有Clash。两段采样之间的增长过程和触发操作还不清楚。

### 7860仍未恢复

Yard最初显示Pad的蓝藻标注隧道被远端关闭，SSH退出码255。同期ThinkPad隧道能收到3090服务的HTTP 401，小新规则也在运行。当时Yard在SSH退出后会释放隧道，需手动重启规则。最后复查时Pad规则为`stopped`，回环端口仍拒绝连接。我全程只读检查，未重启转发。要查清断线触发点，还缺同一时段的SSH与VPN日志。

[对话《少坤反馈Pad回环7860时通时断、Clash自行关闭，并要求排查内存泄漏》](conversation://codex/01a218c0-c6dd-72e0-81fb-34be50468194) · [存档《少坤重启后01时04分41秒至01时05分44秒五次内存与低内存事件采样，按指定版本回读并经cmp核对》](s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/after-reboot-0105.json?versionId=527d6aa9-9fa3-4f59-80d1-a82ffc3aafda)

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Pad 6 内存压力、Clash 被杀与 7860 断连排查》的完整记录与原始材料](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/episodic/2026/11/27/investigations/pad6-memory-pressure.md)
