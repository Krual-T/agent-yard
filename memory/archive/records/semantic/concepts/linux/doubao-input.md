---
type: Research
title: Linux 输入法增强：免费社区方案与豆包适配
description: 免费本地语音、雾凇语法模型和补全能力的备选增强方案，以及豆包安装包静态分析；后续微信社区版安装状态另页维护
tags: [linux, input-method, doubao, fcitx5, rime, wine, local-asr]
status: draft
sources:
  - id: request
    resource: conversation://codex/01a154e1-ba8d-7820-8a83-a393bbcb55c0
    author: human:tang-shaokun
  - id: official-site
    resource: https://ime.doubao.com/pc
  - id: windows-download
    resource: https://ime.doubao.com/api/v1/app/download_url?platform=windows
  - id: android-download
    resource: https://ime.doubao.com/api/v1/app/download_url?platform=android
  - id: speech-api
    resource: https://docs.volcengine.com/docs/DoubaoVoice/bidirectional-streaming-automatic-speech-recognition-websocket?lang=zh
  - id: voice-addon
    resource: https://github.com/devcxl/fcitx5-voice-input
  - id: ime-bridge
    resource: https://github.com/xdqi/rime-winime
  - id: offline-voice
    resource: https://github.com/xifan2333/fcitx5-vinput
  - id: offline-models
    resource: https://github.com/xifan2333/vinput-registry/blob/main/registry/models.json
  - id: vocotype
    resource: https://github.com/LeonardNJU/VocoType-linux
  - id: rime-grammar-recipe
    resource: https://github.com/iDvel/rime-ice/blob/main/others/recipes/grammar.recipe.yaml
generated:
  by: agent:jarvis
  at: 2026-10-20T00:23:00+08:00
---

# Linux 输入法增强：免费社区方案与豆包适配

本轮从 2026-10-19 深夜持续到 10-20 凌晨。汤少坤希望加强 Linux 输入法，并调查能否利用豆包安装包制作 Linux 版本；随后确认拼音打字和语音输入“两者都要”，继续询问免费的 Linux 语音、打字方案，以及能增强现有配置的社区功能。当前优先回答免费增强需求，不将这次询问外推为长期拒绝付费服务。[提问前判断与本人答复](/archive/records/semantic/entities/projects/lifekernel/pre-question-judgments/2026-W43.md#2026-10-20--0001--linux-输入法增强应优先复用哪部分豆包能力)

**本页形成时的建议：保留 Fcitx5＋Rime＋雾凇，先评估万象 LTS 语法模型与新版补全，再加本地离线语音。** 免费社区方案已覆盖这两类能力，值得验证其对本人日常输入的改善。语音首选试用 `xifan2333/fcitx5-vinput` 完整版，`LeonardNJU/VocoType-linux` 为备选；关闭外部 ASR 与 AI 后处理时，本地识别不需要付费 API。

00:10 曾因豆包包内找到明确 RPC 边界，将 Wine 桥接提高为优先实验。新的需求重点与已核实的免费社区项目使该路线降为后续兼容研究；包内接口证据仍成立，但不能证明 Wine 可运行，也不能证明完整移植已可用。

用户随后追问最近一年、尤其近半年大家在 Linux 上的实际选择。近期使用讨论、语音工具反馈和微信输入引擎社区移植，另见[2026 年近半年社区趋势](/semantic/concepts/linux/input-methods.md)；本页继续维护本人电脑的增强方案和豆包静态检查。

同日后续，用户明确选择安装微信社区移植版。当前输入法选择、验证与回退入口以[微信输入法试用](/episodic/2026/10/20/experiments/linux-input-method-trends/%E5%BE%AE%E4%BF%A1%E8%BE%93%E5%85%A5%E6%B3%95%E8%AF%95%E7%94%A8.md)为准；本页的语音和 Rime 增强仍是尚未执行的备选方案，下面的原始配置检查反映安装微信版之前的状态。

## 免费语音：本机优先试哪一套

2026-10-20 只读核实本机为 i5-10210U、4 核 8 线程、约 8 GB 物理内存、Intel 核显。选择先从 CPU 小模型开始，不默认增加常驻大语言模型。以下是文档、源码和发行资产调查结果，尚未安装、录音或实测延迟、内存及准确率。

| 方案 | 能改善什么 | 与本机的适配依据及限制 |
| --- | --- | --- |
| **首试：fcitx5-vinput 完整版** | 在当前光标处语音输入；短按切换录音、按住说话；本地中英识别、可选热词；可继续用 Rime 打字 | GPL-3.0；当前 release v2.4.2 提供 `fcitx5-vinput_2.4.2-1_ubuntu24.04_amd64.deb`，约 15.2 MB。构建声明和 Debian 元数据没有额外列出高于本机的 Fcitx5 最低版本；这仍不替代实际安装验收。默认触发键为右 Alt，可修改 |
| **备选：VoCoType-linux** | 默认按住 F9 听写；本地 FunASR、中文热词、术语保护、日期金额格式化；图形设置 | GPL-3.0；有 Fcitx5 专用 DEB。项目声明 CPU 可用、最低 4 GB／推荐 8 GB，属于作者要求，未在本机测量。普通听写与现有 Rime 共存；AI 润色和语音编辑另需模型端点 |

来源：[fcitx5-vinput](https://github.com/xifan2333/fcitx5-vinput) · [v2.4.2 发行资产](https://github.com/xifan2333/fcitx5-vinput/releases/tag/v2.4.2) · [构建依赖](https://github.com/xifan2333/fcitx5-vinput/blob/main/packaging/debian/control) · [VoCoType 项目说明](https://github.com/LeonardNJU/VocoType-linux) · [VoCoType Fcitx5 集成](https://github.com/LeonardNJU/VocoType-linux/blob/master/docs/integrations/fcitx5.md)

fcitx5-vinput 要选**完整版**，Lite 版没有本地识别运行时。安装后还需下载一个本地模型，并选择本地 ASR、关闭 LLM 改写。其当前资源目录提供：

| 可供第一轮比较的模型 | 目录中的压缩下载大小 | 选择理由与限制 |
| --- | --- | --- |
| X-ASR Zipformer 中英＋标点 INT8，离线版 | 136,396,739 字节，约 136 MB | 目录标注 CPU、中英、支持热词；适合先检验本人常说的项目名、英文术语和标点效果 |
| SenseVoice INT8，2025-09-09 版本 | 165,675,008 字节，约 166 MB | 可作识别效果对照；该条目标注不支持原生热词，上游还注明该版本不输出标点 |

下载大小不等于解压体积或运行内存。上述模型的效果排名尚未测得，不能把体积、README 的速度宣传或其他设备的测试当作本机结果。[当前模型目录](https://github.com/xifan2333/vinput-registry/blob/main/registry/models.json) · [本地 ASR 与热词说明](https://github.com/xifan2333/fcitx5-vinput/blob/main/site/src/content/docs/zh-cn/asr/index.md) · [SenseVoice 对应版本说明](https://github.com/k2-fsa/sherpa/blob/master/docs/source/onnx/sense-voice/pretrained.rst)

VoCoType 的“说话修改选中文本”需要额外 AI 端点和应用提供上下文。其文档明确：Chrome、Electron、VS Code 的 X11 输入法桥不提供所需 surrounding text，普通语音听写不受此限制。因此这项高级功能不作为当前 KDE/X11 上的通用承诺。

另有 [SayIt-Linux](https://github.com/Kishibe-Miru/SayIt-Linux)，提供本地识别、悬浮窗和历史记录。不过其公开验证环境为 Ubuntu 26.04、GNOME Wayland、Fcitx5 5.1.19，与本机差异较大，暂不作为首选。此前找到的豆包网页协议工具仍可供研究，但稳定性依赖登录与非公开协议，不作为本轮免费离线方案的默认组成。

## 打字侧：现有雾凇值得增强什么

### 优先试语法模型，再补齐引擎版本能力

**万象 LTS 语法模型**是现有雾凇最直接的长句候选实验。雾凇官方已提供接入配方，无需先更换整套输入方案。2026-10-20 查询简体模型文件为 398,497,836 字节，约 400 MB；这是文件体积，不是内存测量。原 `amzxyz/RIME-LMDG` 已重定向到 `amzxyz/rime-wanxiang-data`。[雾凇官方配方](https://github.com/iDvel/rime-ice/blob/main/others/recipes/grammar.recipe.yaml) · [模型发布页](https://github.com/amzxyz/rime-wanxiang-data/releases/tag/LTS)

本机已有 `librime-plugin-octagram 1.10.0`，但尚无模型文件和 `grammar` 配置。可以先在保留原方案的情况下验证加载及本人常用长句，比较修改候选的次数。它改善的是已有拼音的词句排序，不等于能任意续写后文；雾凇上游也明确不保证所有句子都变好。

**新版长词补全**有明确版本缺口：本机 librime 为 1.10.0，雾凇配置已经写了 `enable_word_completion: true`，但旧引擎没有相应读取逻辑。应评估配套更新 librime 与其插件，避免只替换一个库引起版本不匹配。下面“原生替代路线”保留具体源码依据。

### 专用词与候选整理

- **自定义短语和专业词：** 复用已有 `custom_phrase.txt`、个人词库与中英混输。可为常用项目名、技术术语、固定回复设置明确短码；不把整个代码库或私人材料自动导入词典。输入法词库与语音热词各有用途，不能假定改一处另一处会同步生效。
- **候选降频和隐藏：** 目录已有 `cold_word_drop` Lua 文件，但当前生成方案没有挂载其 processor/filter。适合处理反复挡在前面的生僻候选。脚本默认使用 Ctrl+J 降频、Ctrl+X 隐藏、Ctrl+D 全局过滤词条；启用时应按个人按键习惯选键，并说明与普通用户词典删除的区别。[雾凇脚本](https://github.com/iDvel/rime-ice/tree/main/lua/cold_word_drop)
- **按真实错拼调规则：** 当前雾凇已经启用若干拼写纠错，例如 `hzi` 对应 `zhi`、`egn` 对应 `eng`；`corrector` Lua 另负责错音错字提示。不要把所有模糊音和纠错规则一起打开，配置自身注明部分规则会干扰简拼混输。
- **双拼作为后续选择：** 若输入量大、愿意学习键位，可另开小鹤双拼方案比较。当前还没有用户愿意切换键位的证据，先做不改变输入习惯的增强。

### 已配置好、现在就可尝试的功能

以下来自本机 `rime_ice.schema.yaml`、`default.yaml`、生成方案和对应 Lua／词典；尚未模拟按键验证实际应用中的结果。均需在雾凇中文状态下输入。

| 输入或操作 | 配置中的用途 |
| --- | --- |
| `rq`、`sj`、`xq` | 日期、时间、星期 |
| `cC12*3` | 计算器，表达式结果为 36；注意前缀大小写 |
| `uUxixi` | 用“喜＋喜”拆字查“囍”；词典确有 `囍 xi'xi` |
| 选中候选“世界”后按 `[` 或 `]` | 以词定字，分别取“世”或“界” |
| `uuid`、`ts` | 生成 UUID、当前时间戳 |

这些不是本轮新装的功能；当前系统配置保持原样。

## 官方安装包

以下地址来自官网前端实际调用的 `/api/v1/app/download_url?platform=...`，于 2026-10-20 核实。

| 平台 | 官网版本与发布日期 | 官方直链 | 本轮操作 |
| --- | --- | --- | --- |
| Windows | 页面 V0.9.2，包版本 0.9.2.7；2026-10-10 | [EXE 安装包](https://lf-wave.doubaocdn.com/obj/doubao-ime/app/windows/DoubaoIME_Installer_0.9.2.7_release.exe) | 下载并解包检查；123,961,912 字节，约 118.2 MiB |
| Android | v1.5.2，version_code 100502008；2026-10-19 | [ARM64 APK](https://lf-wave.doubaocdn.com/obj/doubao-ime/app/android/doubaoime_v1.5.2_100502008_official_arm64_release.apk) | 下载并检查原生库；177,660,782 字节，约 169.4 MiB |
| macOS | V1.0.2；2026-10-10 | [ZIP 安装包](https://lf-wave.doubaocdn.com/obj/doubao-ime/app/macos/DoubaoImeInstaller_v1000207_release_20261010_175807_23027789.zip) | 获取官方元数据，未下载 |
| Linux | 未列出 | [官网 Linux 查询](https://ime.doubao.com/api/v1/app/download_url?platform=linux) | 返回空 URL、空版本、空日期 |

这些结果说明本轮没有找到公开官方 Linux 包；不能据此断言厂商没有内部 Linux 开发。搜索结果中存在多个近似豆包名称的非官方域名，本轮下载均由 `doubao.com` 官网返回的 `doubaocdn.com` 地址取得。

## 安装包揭示的复用条件

### Windows：已有进程间接口，可以考虑桥接

安装器使用 Inno Setup 6.7.0。安装器本身为 x86，抽取检查的主要运行组件为 x86-64；包内另有 x86 前端文件，不能用安装器架构代替运行组件架构。

关键文件包括：

- `bootstrap/tsf-oime.dll`：Windows TSF/COM 入口，导出 `DllGetClassObject`、`DllRegisterServer` 等。
- `versions/v0.9.2.7/tsf-oime-core.dll`：前端核心，导入下表的候选、按键和提交接口。
- `versions/v0.9.2.7/ImeService.exe`：输入服务。字符串中可见拼音转换状态、候选选择、云候选请求与语音识别逻辑；包内附带字典、语音和手写资源。
- `versions/v0.9.2.7/doubaoime-rpc-new.dll`：进程间通信库。导出表和日志字符串指向 Windows 命名管道通信。

| 实际导出名 | 对兼容前端的意义 | 尚未验证 |
| --- | --- | --- |
| `CreateRpcClient`、`RpcPipe_EnsureServerRunning` | 建立客户端、请求服务就绪的候选入口 | 参数签名、安装目录与运行依赖 |
| `RpcPipe_KeyEvent`、`RpcPipe_KeyDown`、`RpcPipe_KeyUp` | 向原版服务传入按键 | 键码、修饰键和返回值语义 |
| `RpcPipe_GetCandidateListUtf8` | 获取候选列表 | 数据结构、分页及选择行为 |
| `RpcPipe_GetCompTextUtf8`、`RpcPipe_GetCommitTextUtf8` | 获取预编辑和上屏文字 | 内存所有权、长度与提交流程 |
| `RpcPipe_FocusInExChecked`、`RpcPipe_UpdateHostContextUtf8` | 传入焦点和上下文 | 会话检查、上下文格式及生命周期 |
| `RpcPipe_PeekVoiceCommitUtf8`、`RpcPipe_AckVoiceCommit` | 读取和确认语音结果的候选入口 | 麦克风采集、启停触发、联网与认证 |

可验证的路线是：Linux 应用通过 Fcitx5 接收按键，适配程序在 Wine 内调用原版 RPC 库，原版 `ImeService.exe` 返回候选和提交文本，再交给 Fcitx5 展示与上屏。适配程序需要自己实现，两端的转换格式还没有确定。

这条路线仍依赖 Windows 组件。输入服务导入了图形、音频、会话管理及 ONNX Runtime 等库；导出名不证明这些依赖能在 Wine 中全部正常工作，也不等于已经拿到公开 SDK 或函数头文件。语音接口存在不能推出完整语音链路可用。

`rime-winime` 是可参考的桥接先例，其公开支持列表是搜狗和 QQ，使用 Win32 IMM `.ime` 接口。豆包包内检查到的是 TSF 前端及独立 RPC，不能把豆包 DLL 直接填入该项目便宣称支持。[项目说明](https://github.com/xdqi/rime-winime)

### Android：本次包不适合直接在这台电脑加载

APK 原生库位于 `lib/arm64-v8a/`。抽取的 `libkeyboard.so` 是 AArch64 ELF，依赖 `libandroid.so`、`liblog.so`、`libime_ui_android_platform.so`、`libshell.so` 等。当前电脑为 x86-64 Linux，因此既有指令集差异，也有 Android 运行环境依赖。

模拟器或 Android 容器仍需解决架构执行和向 Linux 桌面应用上屏的问题。对于这台机器，Windows 服务桥接比直接复用本次 APK 更值得先验证。包内出现 `.micro.x64` 数据文件不代表包含可在 Linux x86-64 直接运行的输入引擎。

## 原生替代路线：当前设备已经具备什么

本机只读检查得到：Ubuntu 24.04 系列、KDE/X11、Fcitx5 5.1.7、fcitx5-rime 5.1.4、librime 1.10.0。当前输入方案是 `rime_ice`，配置版本标为 `2025-11-02`。

打字侧有两项具体检查结果：

1. 配置启用了 `translator/enable_word_completion`，注释注明需要更新的 librime。本轮对照 librime 1.10.0 与当前上游 `script_translator.cc`，旧版未读取这个选项，新版包含读取和对应逻辑。当前配置不能据此获得新版的长词补全行为。[1.10.0 源码](https://github.com/rime/librime/blob/1.10.0/src/rime/gear/script_translator.cc) · [当前源码](https://github.com/rime/librime/blob/master/src/rime/gear/script_translator.cc)
2. 当前生成方案没有查到 `grammar` 配置，用户目录也没有 `.gram` 文件。雾凇上游已提供可选语法模型接入，但模型对具体输入的改善需要实测，不能仅凭启用就保证优于豆包。[雾凇说明](https://github.com/iDvel/rime-ice)

因此，原生方案应先评估引擎版本、现有方案与语法模型，再考虑额外的大模型候选扩展。每次按键等待远程大模型会影响输入延迟；若增加联网联想，可采用用户明确触发并保留本地候选的方式。此处是实现建议，本轮未修改配置。

首轮语音调查还核对了 `devcxl/fcitx5-voice-input`，它不是本轮免费本地语音的首选。阅读源码版本 `513daa12fdf0d86da052c2780a0b48e817fef4b1`，确认它构造豆包 WebSocket 请求、处理凭据和识别结果，并非只在 README 中列出计划。官方语音 API 提供增量识别、标点、数字规整、语义顺滑及热词能力；具体参数和模型版本以官方文档为准。[插件源码](https://github.com/devcxl/fcitx5-voice-input/blob/513daa12fdf0d86da052c2780a0b48e817fef4b1/src/addon/asr/volcengine_asr.cpp) · [官方接口](https://docs.volcengine.com/docs/DoubaoVoice/bidirectional-streaming-automatic-speech-recognition-websocket?lang=zh)

接入有两项实际前提：

- 插件 README 标注 Fcitx5 至少 5.1.19，当前机器是 5.1.7；构建还需要 ONNX Runtime 等依赖。本轮未构建，不能直接承诺当前 Ubuntu 软件包即可满足要求。
- 火山引擎接口需要独立开通和凭据，按服务规则计费；豆包消费端免费不能推导为开发接口免费。调用会把录音发送到服务端，本轮没有开通账号、读取密钥、录音或调用识别服务。[计费说明](https://docs.volcengine.com/docs/DoubaoVoice/Billinginstructions-21?lang=zh)

还找到 `wurong98/doubao-input-for-linux`：它复用了豆包网页版语音协议，作者实测环境是 GNOME/Wayland，通过剪贴板和模拟粘贴上屏，需要登录态及输入设备权限。它是语音工具，不提供原版拼音引擎，也未证明适配当前 KDE/X11，因此不作为本机直接安装结论。[项目说明](https://github.com/wurong98/doubao-input-for-linux)

## 下一步最小验证

当前建议先验证原生免费方案：用本人常用短句、长句、中英混输对比启用语法模型前后的选词次数；语音则选一个本地模型，检验按住说话、松开后上屏、取消、切换窗口不误上屏，以及常用人名和技术术语。测试时记录实际等待和资源占用，再决定是否更换模型或启用实时预览。本轮仅做调查，尚未执行这些部署和验证步骤。

若免费原生方案仍不能满足本人明确指出的差距，再恢复原版服务桥接实验：在独立 Wine prefix 中启动对应版本服务，确认 RPC 参数后输入 `nihao`，取得包含“你好”的候选并完成选词提交，随后验证退格、翻页、焦点与清空上下文。语音另验录音启停、末尾文本收齐和取消，不能由拼音成功推定语音成功。

持久安装前保留现有 Fcitx5/Rime 配置和用户词典，通过新增可切换方案试用；退出实验应能切回原方案。公开分发原版二进制或使用豆包品牌前，需单独确认适用许可与授权。本轮没有取得这类授权，也没有发布任何软件。

## 已完成与边界

已完成官方地址核实、两个豆包安装包下载、Android 库架构和依赖检查、Windows 文件清单及六个组件的静态检查、既有开源路线源码核对、本机输入法配置盘点，以及免费语音项目的文档、发行包元数据和模型目录核实。

Windows 6.7.0 包使用[可阅读的社区解包脚本](https://gist.github.com/aldok10/f84be295e87eaf80afecd2458a1acaae)处理；运行前已通读脚本，仅抽取明确选择的六个文件，再以 `file`、`objdump` 和 `strings` 检查。本轮没有执行豆包程序、安装系统软件、启动 Wine、修改输入法、重启 Fcitx5 或验收实际出字。工具包只解开到临时目录使用，安装包和抽取文件没有进入 Git；后续可从上方固定版本地址重新获取。
