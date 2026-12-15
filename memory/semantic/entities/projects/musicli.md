---
type: Project
title: Musicli 音乐项目与配套技能
description: 小新 WSL 的 music 项目已于 2026-10-27 迁入 ThinkPad，保留源码、音频与 APK，并安装 use-musicli 技能
tags: [music, musicli, skill, migration]
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T19:30:35+08:00"
sources:
  - id: migration-request
    resource: conversation://codex/01a17c60-e11e-7f22-9651-8eb344d6e120
    author: human:tang-shaokun
  - id: source-inspection
    resource: command://ssh/XiaoXin/2026-10-27-music-migration
    author: system:remote
  - id: local-validation
    resource: command://local/2026-10-27-musicli-migration-validation
    author: system:local
---

# Musicli 音乐项目与配套技能

2026-10-27，汤少坤要求将小新上的 `\\wsl.localhost\Ubuntu-24.04\home\krual\projects\music` 迁到当前机器，随后明确要求配套 Skill 一并迁移。项目现位于 ThinkPad 的 `/home/Shaokun.Tang/Projects/music`；小新原件保留。[本人要求](conversation://codex/01a17c60-e11e-7f22-9651-8eb344d6e120)

## 项目与使用入口

项目提供 Python CLI `musicli`，另有 `music` 别名。主要命令为 `search` 和 `download`，支持 `kw`、`kg`、`wy`、`tx` 四个音源。项目 README 将其描述为根据青听 APK 重建的搜索、下载工作流；目录内同时保存 APK 和分析材料。

配套技能为 `use-musicli`：

- 随项目迁入的原始文件：`/home/Shaokun.Tang/Projects/music/.agents/skills/use-musicli/SKILL.md`，配套配置为 `agents/openai.yaml`。
- 本机全局安装：`/home/Shaokun.Tang/.codex/skills/use-musicli/SKILL.md`，含对应 UI 元数据。安装副本补充了本机项目目录，保留原有搜索、下载和默认音质规则。
- CLI 使用当前工作目录定位 `.music-cli/last-search.json`，下载默认保存到 `downloads/`。从其他目录使用时，通过 `--directory` 固定项目目录。

```bash
uv run --directory /home/Shaokun.Tang/Projects/music musicli search "明明就" --source tx --limit 5
uv run --directory /home/Shaokun.Tang/Projects/music musicli download "tx:000oW8J53xPhZA"
```

下载需要歌曲 ID 存在于最近一次搜索缓存；新一轮搜索会替换该缓存。项目默认按 `lossless -> exhigh -> standard` 回退音质，并保存、内嵌歌词与封面。

## 迁移与验证

- 源位置：通过 `XiaoXin` SSH 进入 `Ubuntu-24.04`，用户 `krual`，目录 `/home/krual/projects/music`。设备访问身份见[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)。源项目没有 Git 仓库。
- 源码、技能、文档、APK、解包材料、已有音频及隐藏状态目录共迁入 2,100 个普通文件，约 119.27 MB。传输后用 rsync dry-run 核对，文件大小、时间戳及目录属性没有待同步差异。
- 源 `.venv` 在小新保留；本机用 Python 3.12.3 和原 `uv.lock` 重建环境，执行 `uv sync --locked --python /usr/bin/python3.12 --project /home/Shaokun.Tang/Projects/music`。
- 当日验证通过：`musicli` 与 `music` 帮助命令；技能格式校验；已有 10 条搜索缓存读取；3 个 MP3 的音频元数据读取；四个音源的在线搜索。搜索验证直接调用适配器，保留了迁入的搜索缓存。
- 本次未执行新的音频下载，下载链路与第三方接口的后续可用性按实际使用确认。

项目文件和运行数据保存在独立的 `music` 目录。LifeKernel 记录使用入口与迁移结果，原始 APK、音频、缓存和虚拟环境不进入 LifeKernel Git。
