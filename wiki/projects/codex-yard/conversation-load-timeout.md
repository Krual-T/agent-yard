---
type: Diagnostic
title: Yard 特定对话进入慢与插件查询超时
description: 11月21日定位冷恢复等待联网插件清单30秒；当天另有五次全局OOM，修复与部署尚未执行
tags: [codex-yard, performance, plugins, memory]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-21T13:07:47+08:00'
sources:
  - id: user-report
    resource: conversation://codex/01a1fc76-758f-76f1-b394-61f3092b455d
    author: human:tang-shaokun
    title: 截图反馈特定对话进入慢及Codex响应超时，要求排查新功能与内存
  - id: local-probes
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/conversation-load-timeout-20261121/diagnosis.json
    author: agent:jarvis
    title: 正式8765与真实daemon的请求计时、内核OOM及插件联网失败记录
  - id: regression
    resource: git://lifekernel/c23ed58cc89134eecb4a86eb2c7fe19281698d86/projects/codex-yard/src/native/server.ts
    title: 11月21日11:37独立插件接入为新建、分叉与冷恢复增加同步plugin/installed查询
  - id: upstream-plugin-handler
    resource: https://github.com/openai/codex/blob/main/codex-rs/app-server/src/request_processors/plugins.rs
    title: 上游plugin/installed合并本地与远端安装清单，plugin/list另读取推荐插件
---

2026年11月21日，正式8765运行`369c3a46`、CLI daemon为`0.169.1`。本轮稳定复现到冷恢复会话等待联网插件清单30秒后失败；当天主机还发生过五次全局内存耗尽。这两项问题均有直接证据。原截图发生时的完整调用与内存采样未保留，因此按本次复现说明确定的触发路径。

截图中的对话为`01a1fbe9-8044-7711-9346-027b6be6c4e9`，显示名称是“🚀 Codex｜codex-yard｜迁移与部署｜日程和设置：统一新版页面与无刷新导航”。通过正式Yard的`/native-host`测量：

| 请求 | 耗时与结果 |
| --- | --- |
| `thread/read`，仅元数据 | 15毫秒 |
| `thread/turns/list`，最近两轮摘要 | 17毫秒 |
| `thread/resume`，不返回轮次 | 30,032毫秒，返回截图中的超时提示 |
| `model/list` | 5,029毫秒 |
| 本轮排查对话的恢复，已驻留daemon | 42毫秒 |

直接连接同一个daemon复测，目标对话元数据和摘要分别为3、5毫秒；读取100轮上限的`notLoaded`目录为2毫秒，实际四轮。另一个未驻留的短对话对应三项分别为2、5、3毫秒。`config/read`为8毫秒，`plugin/installed`则在30,000毫秒触发Yard连接层的超时。

冷恢复的阻塞来自11:37提交`c23ed58c`加入的`sessionToolsConfig()`：它先读取配置，再等待`plugin/installed`，最后才发出真正的`thread/resume`。已驻留会话跳过这段工具配置准备，因此特定会话会表现出明显差异。新建、分叉和部分供应商切换也复用这段函数。

后端日志在13:01:54、13:02:58记录了`plugin/installed`远端请求失败，目标为`https://chatgpt.com/backend-api/ps/plugins/installed?limit=200`。上游处理器会同步合并远端安装列表，网络失败后返回本地市场；Yard的30秒等待在结果返回前到期。本次属于把联网查询串入交互关键路径的依赖问题。

另测`plugin/list`并显式限定`marketplaceKinds:["local"]`，8秒内仍未返回；13:03:53的后端日志显示它还等待`/backend-api/plugins/featured?platform=codex`。后续修复需要验证所用入口确实只读本地安装状态。

主机物理内存约7.4 GiB，2 GiB swap在排查期间接近用满。内核当天11:43:54、12:08:59、12:12:45、12:21:34、12:22:21分别杀过RustFS、RustFS、plasmashell、Chrome、RustFS。排查初期可用内存约2.3 GiB，实时内存压力一度为0；此时仍能复现30秒插件等待。

建议优先让冷恢复的工具配置准备读取本地安装状态，将远端目录刷新移出必经路径，并用远端不可达场景验证新建、冷恢复及原名工具仍可用。内存治理另行控制同机浏览器验收与构建的并发负载。当前完成诊断，运行代码、共享服务和全局配置均保持现状。
