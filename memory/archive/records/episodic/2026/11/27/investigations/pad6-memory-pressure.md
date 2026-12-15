---
type: Diagnostic Record
title: Pad 6 内存压力、Clash 被杀与 7860 断连排查
description: 11月27日重启前系统原生堆4.14GiB，4.5小时后64—69MiB；Clash持续运行，7860规则停止，泄漏函数待查
tags: [pad6, android, memory, clash, ssh, codex-yard]
status: draft
generated:
  by: agent:jarvis
  at: '2026-11-27T05:38:55+08:00'
sources:
  - id: owner-report
    resource: conversation://codex/01a218c0-c6dd-72e0-81fb-34be50468194
    author: human:tang-shaokun
    title: 本人反馈Pad回环7860时通时断、Clash自行关闭，并要求排查内存泄漏
  - id: runtime-evidence
    resource: s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/evidence-0100.json?versionId=dcbdb2bb-6262-4024-a5ec-cfeecf9708fa
    author: agent:jarvis
    title: 只读内存、分配器、进程退出和内核低内存日志，上传后按指定版本回读并经cmp核对
  - id: forwarding-snapshot
    resource: command://yard/2026-11-27-pad6-port-forwarding-snapshot
    author: agent:jarvis
    title: 通过正式Yard的port-forwarding只读接口取得Pad规则错误，并从Pad回环请求复核
  - id: after-reboot-evidence
    resource: s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/after-reboot-0105.json?versionId=527d6aa9-9fa3-4f59-80d1-a82ffc3aafda
    author: agent:jarvis
    title: 本人重启后01时04分41秒至01时05分44秒五次内存与低内存事件采样，按指定版本回读并经cmp核对
  - id: recheck-0539-evidence
    resource: s3://lifekernel/data/wiki/pad6/memory-pressure/2026-11-27/recheck-0539.json?versionId=6daaa973-063d-4a0d-bf78-72eeb78913b8
    author: agent:jarvis
    title: 重启约4.5小时后内存、Clash进程启动时间及低内存记录，按指定版本回读并经cmp核对
  - id: heap-profiling-reference
    resource: https://perfetto.dev/docs/data-sources/native-heap-profiler
    author: project:perfetto
    title: 原生分配栈采样及user构建的进程限制
  - id: pss-setting-reference
    resource: https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r2/core/java/android/provider/Settings.java
    author: project:aosp
    title: FORCE_ENABLE_PSS_PROFILING使AppProfiler按PSS采集进程内存统计
---

2026-11-27，北京时间约00:48—00:59，从ThinkPad经已有`pad6` SSH入口取证。本人确认访问的是Pad自己的`http://127.0.0.1:7860/`，自行关闭的也是Pad上的Clash。设备已连续运行约29天。

## 已确认的内存与退出机制

内核`simple_lmk`日志明确记录Clash被低内存机制终止；退出历史对应`SIGKILL`（信号9）。00:40:28、00:44:05、00:49:20均杀掉了`com.github.metacubex.clash.meta:background`；00:50:50、00:51:24、00:52:24又杀掉主进程。同期输入法、桌面和Chrome子进程也反复被杀。

| 指标 | 现场数值与口径 |
| --- | --- |
| 系统可见物理内存 | 5,783,824 KiB，约5.52 GiB |
| 系统可用内存 | 取证期间约246—436 MiB，随杀进程和应用重启波动 |
| 交换空间 | 总计4,194,300 KiB，剩余约0—4 KiB |
| `system_server`原生堆 | 00:59:22已分配4,343,781 KiB，约4.14 GiB；包括已换出的部分 |
| 同一进程的驻留与换出 | 总RSS 1,556,492 KiB；SwapPss 3,304,263 KiB。二者分别描述驻留物理页与换出页 |
| Java堆 | 已分配41,357 KiB，约40.4 MiB |
| 原生分配器Scudo | 00:56:02统计约2153万个未释放块；多个小块分配区各占约256 MiB，利用率接近100% |

`/proc/1859/smaps`将大部分异常内存归到`[anon:scudo:primary]`。`dumpsys meminfo --logstats 1859`给出了已使用块的数量和分配／释放计数。短窗口内原生堆分配量在4.14 GiB附近波动；结合长期保留的大量小块，Jarvis高度怀疑`system_server`中的原生内存泄漏。需要重启后的基线和触发对照继续定位积累来源。

## 转发与Clash自动化

正式Yard中，Pad的“蓝藻标注”规则为`error`，错误为`SSH 连接已结束 (255)：Connection to 100.115.42.124 closed by remote host.`；Pad本机请求7860立即连接失败。来源为3090的`127.0.0.1:7860`，ThinkPad已有隧道仍能取得HTTP 401登录响应，小新的独立规则仍为`running`。

当前Yard实现会在SSH退出后释放该规则的隧道，并保持错误状态，需要手动重新启动。Pad隧道此次退出的直接触发尚未捕获，需要在后续事件中把SSH和VPN日志按时间对齐。

Clash自动化现场仍为`state=visible`、`closeDeadlineUptime=0`，SSH保活标记为`1`；事件日志没有近期的隐藏30秒停止请求。低内存杀进程已有直接内核证据。

## 具体泄漏代码与处理状态

执行了8秒、1 MiB缓冲的系统自带Perfetto原生堆采样资格检查。设备明确返回`1859 (system_server) is not profileable`和`heapprofd_client not initialized`，生成851字节的空采样文件，heapprofd随后自动停止。当前ROM的`ro.build.type=user`、`ro.debuggable=0`；本轮没有修改这些属性或SELinux策略。

进程映射中可见Vector和Zygisk框架；只读查询已启用模块的`android/system`作用域没有返回条目。具体泄漏函数和所属组件仍待定位。后续可在释放积累后，以相同使用过程测量原生堆变化，再安排ROM与注入框架的对照；本轮未调整模块。

重启前仅完成诊断。DroidBridge的远程MCP协商未成功，本轮使用设备维护说明保留的root shell诊断入口取证；未变更Clash、校园网、SSH、Yard及注入模块的配置。

## 本人重启后的基线

本人随后说明已重启Pad，并在系统开发者模式中开启内存分析。01:03:37复查，设备uptime约1分钟，`system_server`变为PID 1875；01:03:46该进程原生堆已分配31,512 KiB，约30.8 MiB。可用内存约1.9 GiB，4 GiB交换空间使用量为0。Clash主进程及后台均在运行，重启后内核日志尚无新的低内存杀进程记录。

实机设置为`force_enable_pss_profiling=1`，活动管理器显示`disable_app_profiler_pss_profiling=false`。该开关启用按共享页分摊的PSS内存统计，适合观察占用趋势；分配调用栈采样仍受上述ROM构建限制。`init.svc.heapprofd=stopped`。

01:04:41—01:05:44，每约15秒采样一次，共5次。原生堆已分配量为27,599、26,854、26,816、27,398、27,495 KiB，约26.2—27.0 MiB；可用内存在1.56—1.75 GiB间波动，交换空间使用量始终为0。各次内核日志均无新的低内存杀进程记录。该观察覆盖重启后短时使用；长期积累的触发操作和增长速度仍待复现。

01:03—01:05时，Yard中的Pad转发仍停在原SSH错误状态，Pad本机7860没有监听。后续需重新启动现有规则，并在原使用条件下验证Clash、转发及系统原生堆的长期稳定性。本人执行了这次重启；助手尚未恢复转发或调整设置。

## 05:37—05:39，重启约四个半小时后复查

本人再次询问当前状态。设备uptime约4小时35分钟，`system_server`仍为PID 1875。其原生堆已分配量先为70,966 KiB、后为65,702 KiB，约64.2—69.3 MiB；01:05的基线为26.2—27.0 MiB。当前已有开机初期与四个半小时后的对照，增长阶段及泄漏触发操作仍待后续多点取样定位。

Clash主进程PID 3439、后台PID 4213均与01:03相同，`/proc`启动时间也保持在本次开机初期，表明这两个进程连续运行至此次复查。后台PSS约55 MiB。内核05:36:16记录了3个低优先级后台进程被低内存机制回收，优先级调整值为955—965；这次保留日志中的被杀对象没有Clash。自动化仍为`visible`，停止计时为0，开发者PSS统计设置仍为1。

可用物理内存约1.0—1.2 GiB，交换空间约使用1.8—2.0 GiB／4 GiB。`dumpsys meminfo`显示系统内存状态为`normal`，压缩交换实际占用物理内存约0.52 GiB。按当次系统PSS输出，阅读应用`com.dragon.read`及两个附属进程合计约0.88 GiB，Chrome主进程及两个子进程合计约0.65 GiB。

本次Yard只读快照中，Pad的7860规则为`stopped`，小新规则为`running`；Pad回环7860请求仍立即连接失败。助手没有启动或修改规则，本轮继续保留只读检查范围。

设备访问身份及Clash常驻机制入口见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md#pad-6-clash-常驻)。三份取证JSON均已按指定S3版本回读并逐字节核对；初次诊断的临时采样文件和MCP诊断隧道已清理。
