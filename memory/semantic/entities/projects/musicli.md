---
type: Project
title: Musicli 音乐项目与配套技能
description: Musicli 从小新 WSL 迁到 ThinkPad，源码、青听 APK、分析材料、音频和搜索缓存一并保留，`use-musicli` 已安装到 Codex 全局技能目录。下载依赖最近一次搜索缓存，跨目录调用时应固定项目目录。
tags:
- music
- musicli
- skill
- migration
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/musicli.md
  title: Musicli 音乐项目与配套技能（重写前全文）
- resource: "conversation://codex/01a17c60-e11e-7f22-9651-8eb344d6e120"
  title: "Musicli 音乐项目与配套技能 · migration-request"
---

# Musicli 音乐项目与配套技能

Musicli 是根据项目 README 所述的青听 APK 工作流重建的 Python 命令行工具，入口为 `musicli`，别名 `music`，支持 `kw`、`kg`、`wy`、`tx` 四个音源。ThinkPad 上的项目目录为 `/home/Shaokun.Tang/Projects/music`。项目自带 `use-musicli`，全局安装副本位于 `~/.codex/skills/use-musicli/`，补充了本机路径。

## 搜索与下载

```bash
uv run --directory /home/Shaokun.Tang/Projects/music musicli search "明明就" --source tx --limit 5
uv run --directory /home/Shaokun.Tang/Projects/music musicli download "tx:000oW8J53xPhZA"
```

CLI 从工作目录读取 `.music-cli/last-search.json`。每次搜索都会覆盖上次结果，下载前要让目标 ID 留在缓存中。音质依次尝试 `lossless`、`exhigh`、`standard`，默认保存到 `downloads/`，同时保存并内嵌歌词与封面。

少坤要求连同技能一起迁移。小新 Ubuntu-24.04 的 `/home/krual/projects/music` 原件保留，源项目没有 Git 仓库。迁入 2,100 个普通文件，约 119.27 MB，rsync 复核无待同步差异。ThinkPad 用 Python 3.12.3 和原 `uv.lock` 重建环境。迁移验收通过两个命令入口、技能格式、10 条缓存、3 个 MP3 元数据和四个音源的在线搜索。搜索直接调用适配器，保留了原缓存，未实际下载新音频。APK、音频、缓存和环境留在独立项目目录。

延伸阅读　[设备与访问](/semantic/entities/infrastructure/devices-and-access.md)

[《Musicli 音乐项目与配套技能》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/entities/projects/musicli.md)
