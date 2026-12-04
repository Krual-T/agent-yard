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
| Agent Yard | 本机 (ThinkPad) | `projects/codex-yard` | — | `main` | `projects/codex-yard/AGENTS.md` |

> 新增或停用活跃项目时，只更新本表和 `scripts/devices/mounts.tsv`。

## 记忆与操作底线

- **记忆读写与检索**：查/写个人记忆、设备/飞书/收藏/RustFS 等专题信息，统一通过 `using-wiki` 按需检索或直读原文；稳定身份见 [`wiki/identity/tang-shaokun.md`](wiki/identity/tang-shaokun.md)，全量设备与服务器访问见 [`wiki/infrastructure/devices-and-access.md`](wiki/infrastructure/devices-and-access.md)。用户明确陈述或纠正、以后仍需回想的信息可直接写入或更新 Wiki，当轮新说法优先于旧记忆。
- **操作边界**：已授权范围内的读取、整理、草稿和本地可逆操作直接推进；对外发送消息、代用户表态、修改外部共享状态或高风险/不可逆操作必须先确认。密钥、token、raw 附件和运行环境禁止入 Git（详则见 [`数据放置与 Git 策略`](wiki/decisions/lifekernel-data-placement.md)）。
- **对话标题图标偏好**：生成或整理 Codex 对话标题时，开头统一加一个语义图标和一个空格（优先于插件默认颜色方块，除非当轮另有指定）：分析/诊断 `🤔`、修复/实现 `🛠️`、验证/测试 `🩺`、交付/同步 `🚀`、审查/评审 `📝`、文档/汇报 `🖊️`、环境/工具/自动化 `⚙️`。

## 最近

<!-- memory-recent:start -->
- [蓝藻项目交付与导师汇报](wiki/projects/cyanobacteria/delivery-and-report.md) — 本人与导师录音中的二值验收口径、面积算法与API优先顺序；连接开题待办和历史汇报
- [蓝藻分割研究](wiki/projects/cyanobacteria/segmentation.md) — 三强Hard五折运行至Fold2；Fold1五级42.26%、较DINO高0.78点，暗光零选YOLO；原图单模型最高仍DINO60.61%
- [蓝藻分类研究](wiki/projects/cyanobacteria/classification.md) — 五级分类当前结论；连接标签版本、原图损失对照、NIMA专家与路由，旧形态分类独立回查
- [DATGS 知识库 v2](wiki/projects/datgs/knowledge-base-v2.md) — 11月24日与陈泽明确分工：少坤优先社科知识构建并核查抽取、摘要与格式流程；陈泽负责检索、推理及索引进度显示
- [LifeKernel 周期复盘](wiki/projects/lifekernel-periodic-review-v2.md) — RustFS 静默日摘要、Wiki 每周人工复盘及历史记录的入口 <!-- memory-recent:fixed -->
<!-- memory-recent:end -->
