# LifeKernel 工作区约定

## 活跃项目与服务器路由

涉及代码开发、分支、Worktree、PR、远端编辑或服务重启前，先读取 [`通用开发协作原则`](wiki/projects/development.md) 和目标项目的 `AGENTS.md`，并在回复开头用一句话写明本次操作的**主机、路径和分支**。

| 项目 | 开发主机 | 远端仓库路径 | 本机按需挂载 | 目标分支 | 项目规则入口 |
| --- | --- | --- | --- | --- | --- |
| LifeKernel | 本机 (ThinkPad) | `/home/Shaokun.Tang/Projects/LifeKernel` | — | `main` | 本文件 |
| DATGS / AI4SS | `fayu-dev-tsk` | `/home/tsk/projects/datgs` | `remotes/fayu-dev-tsk/datgs` | `develop` | `fayu-dev-tsk:/home/tsk/projects/datgs/AGENTS.md` |
| DARPA | `fayu-dev-tsk` | `/home/tsk/projects/darpa_fullstack` | `remotes/fayu-dev-tsk/darpa_fullstack` | `main` | `fayu-dev-tsk:/home/tsk/projects/darpa_fullstack/AGENTS.md`（后端另读 `darpa_backend/AGENTS.md`） |
| 蓝藻水华 (`cyanobacteria_mae`) | `hhu-lab-3090-tsk` | `/home/tsk/projects/cyanobacteria_mae` | `remotes/hhu-lab-3090-tsk/cyanobacteria_mae` | `main` | `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_mae/AGENTS.md` |
| 蓝藻业务平台 (`cyanobacteria_platform`) | `hhu-lab-3090-tsk` | `/home/tsk/projects/cyanobacteria_platform` | `remotes/hhu-lab-3090-tsk/cyanobacteria_platform` | `main` | `hhu-lab-3090-tsk:/home/tsk/projects/cyanobacteria_platform/AGENTS.md` |
| Agent Yard | 本机 (ThinkPad) | `projects/agent-yard` | — | `main` | `projects/agent-yard/AGENTS.md` |

> 新增或停用活跃项目时，只更新本表和 `scripts/devices/mounts.tsv`。

## 仓库内容落位与操作底线

- **仓库目录边界（禁止再向 `research/`、`reports/` 写入内容，两目录已退役）**：
  - **笔记、调研、项目状态与交接说明**：统一进入 `wiki/`（`sources/`、`topics/`、`projects/`、`journal/`），遵守 `using-wiki`；需要单文件外发或离线阅读的导出副本放 `tmp/`。
  - **做着玩的视频、临时交互演示与一次性脚本/截图**：源码和成片一律放 `tmp/`，不入 Git；值得复用的文字经验沉淀进 `wiki/`。
  - **外部合作代码与实验室资料**：在各自开发主机维护（按上方路由表），本机查阅/暂存放 `.gitignore` 忽略的 `projects/lab/` 或按需挂载目录，不在本库重复跟踪源码。
  - **本库自有代码与大件附件**：程序和配置放 `scripts/`、`projects/okf-retrieval/`、`projects/agent-yard/`、`.agents/`、`.codex/`；大体积二进制原件（PDF 原文、录音、快照包与冻结实验存档）按不可变版本上传本机 RustFS，在 `wiki/` 留 `s3://` 指针（详则见 [`数据放置与 Git 策略`](wiki/decisions/lifekernel-data-placement.md)）。
- **记忆读写与检索**：查/写个人记忆、设备/飞书/收藏/RustFS 等专题信息，统一通过 `using-wiki` 按需检索或直读原文；稳定身份见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)，全量设备与服务器访问见 [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md)。用户明确陈述或纠正、以后仍需回想的信息可直接写入或更新 Wiki，当轮新说法优先于旧记忆。
- **操作边界**：已授权范围内的读取、整理、草稿和本地可逆操作直接推进；对外发送消息、代用户表态、修改外部共享状态或高风险/不可逆操作必须先确认。密钥、token、raw 附件和运行环境禁止入 Git。
- **Prompt 与规则编辑**：新增或修改 `AGENTS.md`、`SKILL.md`、模型指令及协作规则前，先读 [Prompt 编写原则](.agents/skills/writing-pack/ai-writing-rules/references/prompt-writing.md)（正面机制优先、原则加示例、热路径极简、不堆防御性禁令）。
- **个人习惯与偏好**：
  - **本地正式汇报 PDF 字体**：在本工作区使用 `markdown-to-pdf` 导出正式中文汇报时，显式传入 `--song-font SimSun --hei-font SimHei --latin-font 'Times New Roman'` 对应本机原版 `simsun.ttc`、`SimHei.ttf`、`Times New Roman.ttf`，不使用思源字体替代。
  - **Codex 对话标题图标**：在 Codex 会话生成或整理对话标题时，开头统一加一个语义图标和一个空格（优先于插件默认颜色方块，除非当轮另有指定）：分析/诊断 `🤔`、修复/实现 `🛠️`、验证/测试 `🩺`、交付/同步 `🚀`、审查/评审 `📝`、文档/汇报 `🖊️`、环境/工具/自动化 `⚙️`。

## 最近

<!-- memory-recent:start -->
- [蓝藻项目交付与导师汇报](wiki/projects/cyanobacteria/delivery-and-report.md) — 本人与导师录音中的二值验收口径、面积算法与API优先顺序；连接开题待办和历史汇报
- [蓝藻分割研究](wiki/projects/cyanobacteria/segmentation.md) — 三强Hard五折运行至Fold2；Fold1五级42.26%、较DINO高0.78点，暗光零选YOLO；原图单模型最高仍DINO60.61%
- [蓝藻分类研究](wiki/projects/cyanobacteria/classification.md) — 五级分类当前结论；连接标签版本、原图损失对照、NIMA专家与路由，旧形态分类独立回查
- [DATGS 知识库 v2](wiki/projects/datgs/knowledge-base-v2.md) — 11月24日与陈泽明确分工：少坤优先社科知识构建并核查抽取、摘要与格式流程；陈泽负责检索、推理及索引进度显示
- [LifeKernel 周期复盘](wiki/projects/lifekernel-periodic-review-v2.md) — RustFS 静默日摘要、Wiki 每周人工复盘及历史记录的入口 <!-- memory-recent:fixed -->
<!-- memory-recent:end -->
