# 上游来源与恢复

LifeKernel 维护本技能的任务路由，上游内容来自郭兰哲发起的 [LAMDA-NeSy/Research-Starter-Kit](https://github.com/LAMDA-NeSy/Research-Starter-Kit/tree/36ba390d153f5289308ec833e2b633c26b304a7b)。本次保留的上游提交为 `36ba390d153f5289308ec833e2b633c26b304a7b`。

本地原安装在该提交之上有一条适配提交 `6740781079c85bdc185a30161115d0e39f379a75`，将 README 改为带技能描述的入口。2026-10-18 整理后，入口由 LifeKernel Git 跟踪；原始 README 与 assets 保存在忽略的 `.upstream/`，原安装的 Git 历史另有本机备份，详见[整理记录](../../../../wiki/projects/lifekernel-skills-map.md)。

## 补充手册

- [学术会议参会指南](https://dy8q0bnq8y.feishu.cn/wiki/HDYdwMgrki0C35kR147cquf2nph)
- [有哪些能申请的奖学金](https://dy8q0bnq8y.feishu.cn/wiki/SN0Dw5gvhidkMtkcmAYcXbUhnSh)
- [AI 辅助科研的一些 tips](https://lamda3-nju.feishu.cn/wiki/Uf9fwnQFxiJS1akJZkPc87gFniq)

完整作者介绍、致谢和原链接见[上游 README](.upstream/README.md)。该快照不包含飞书手册正文；读取手册仍需要按当前任务访问对应来源。此提交未包含 LICENSE 文件，保留来源信息，不将第三方正文纳入 LifeKernel Git 或擅自宣称再分发授权。

## 恢复本地介绍

路由不依赖 `.upstream/` 才能工作；需要恢复上游介绍和图片时，在本技能目录执行以下命令。先按 `proxy-network-commands` 检查直连，只在需要时使用代理。目标已存在时保留并先比较本地修改。

```bash
set -e
research_source_dir=$(mktemp -d)
git clone --no-checkout https://github.com/LAMDA-NeSy/Research-Starter-Kit.git "$research_source_dir/upstream"
mkdir references/.upstream
git -C "$research_source_dir/upstream" archive 36ba390d153f5289308ec833e2b633c26b304a7b README.md assets |
  tar -x -C references/.upstream
```
