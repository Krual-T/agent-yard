---
type: Diagnostic
title: Yard 特定对话进入慢与插件查询超时
description: 11月21日已部署插件云端默认关闭及代理设置，目标对话冷恢复由30秒超时降至288毫秒；当天另有五次全局OOM
tags: [codex-yard, performance, plugins, memory]
status: stable
generated:
  by: agent:jarvis
  at: '2026-11-21T13:48:35+08:00'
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
  - id: deployed-fix
    resource: git://lifekernel/4cad882698b2aab16659c1cfa2d9a52e1ead8ed2/projects/codex-yard/src/native/plugins.ts
    title: 默认只读本地插件清单，设置可开启云端查询并配置独立代理
  - id: deployed-verification
    resource: file:///home/Shaokun.Tang/Projects/LifeKernel/projects/codex-yard/.local/plugin-network-20261121/deployment/live-verification.json
    author: agent:jarvis
    title: 正式8765的默认开关、本地清单及原报错对话冷恢复计时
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

13:48，按汤少坤本轮要求完成修复并重新部署。`plugin/installed` 接口保留，默认关闭插件云端访问，从目标主机的有效配置、本地安装缓存和本地市场读取状态；目录与搜索同样遵守该开关。设置 → Plugins → Cloud plugin access 可以开启云端访问，并保存 HTTP 代理地址或端口，例如 `7897`。代理只用于本机的云端安装清单、目录和搜索；SSH 主机沿用自己的网络环境。原生安装、卸载、本地详情和 MCP 授权继续走已有后端。

CLI 的代理在进程启动时生效，所以选择插件代理时，由独立的临时 CLI 进程查询插件元数据；关闭开关、修改代理或空闲30秒后退出。设置保存在 Yard 自身状态中，重启后保留。会话 daemon 和共享 `config.toml` 未改动。

实现已合入本地 `main`，正式8765部署提交为 `4cad8826`，Yard PID为`343471`，共享 CLI daemon PID仍为`2220244`。467项自动化测试通过，设置与定时任务页面、真实CLI原名插件生命周期、关闭App安装目录后的干净检出验收通过。使用虚构账号和回环代理，实测真实CLI的`/ps/plugins/installed`请求经过指定代理；关闭开关后，查询进程退出，后续本地读取不再产生代理流量。

正式实例复测：11个已安装插件读取为22.7毫秒；原截图目标对话在daemon尚未加载的条件下，`thread/resume`成功，耗时287.6毫秒，最近两轮摘要读取为3.7毫秒。设置接口确认`cloudEnabled=false`、代理地址为空。内存耗尽的历史事件保留为独立问题，本轮未调整主机内存配置。
