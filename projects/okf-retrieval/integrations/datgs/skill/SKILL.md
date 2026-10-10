---
name: maintain-datgs-wiki
description: Review unreviewed DATGS develop-branch first-parent commits and prepare evidence-backed updates to the local developer OKF Wiki. Use only when the user explicitly invokes $maintain-datgs-wiki and requests review or update-review; never invoke implicitly during ordinary DATGS development.
---

# Maintain DATGS Wiki

维护 `/home/tsk/projects/datgs-backend/wiki/` 这个独立 Git 仓库。Wiki 只服务开发者和开发智能体，不是 DATGS 产品功能，不修改 `server/` 产品代码。

## 固定边界

- 按长期知识价值覆盖整个 DATGS 后端；不做逐目录镜像，也不把普通实现细节写入 Wiki。
- Wiki 权威事实必须能追溯到 merge、当前源码、测试或现有文档；不把推测写成事实。
- L0/L1 只用于路由；作重要判断时读取 L2，并用当前源码和测试核验。
- 每轮处理 cursor 后沿 `develop` first-parent 的全部提交，按旧到新顺序；merge、直接提交、重命名和删除都不能跳过。
- 在首个语义歧义处停止并询问；不得跳过后继续推进 cursor。
- 未展示完整候选 diff 并得到用户确认前，不写真实 Wiki、不提交、不推进 cursor。

## 选择模式

- `review`：运行 `git fetch origin develop`，只分析 `origin/develop`，不切分支或修改 DATGS 工作树。
- `update-review`：先确认当前分支是 `develop` 且工作树干净，再运行 `git pull --ff-only origin develop`。

使用确定性采集脚本：

```bash
python3 .agents/skills/maintain-datgs-wiki/scripts/merge_review.py collect \
  --mode review \
  --datgs-root /home/tsk/projects/datgs-backend \
  --wiki-root /home/tsk/projects/datgs-backend/wiki
```

完整 cursor、范围和候选契约见 [维护契约](references/maintenance-contract.md)。

## 生成候选

1. 读取采集 JSON 中每个 commit 的路径与类型。逐个审阅 `git diff <commit>^1 <commit>`；merge 还要读取分支提交，并用 target ref 的当前源码和测试核验最终事实。
2. 将真实 Wiki clone 到 `mktemp -d` 下；记录真实 Wiki 起始 HEAD。
3. 在临时 clone 更新已有页面或新增页面。不要复制大段源码；记录稳定结论、边界、失败机制、流程、来源与 `x-datgs.code_refs`。
4. 即使没有知识变化，也只在临时 clone 中把 `maintenance/merge-cursor.yaml` 升级到 schema v2，并更新 `last_reviewed_commit`。
5. 运行：

```bash
wiki-retrieval validate --wiki-root "$CANDIDATE_WIKI"
wiki-retrieval sync --wiki-root "$CANDIDATE_WIKI"
```

6. 对受影响概念运行查询回归；至少覆盖本轮新增或改写的别名、中文问题和英文规范词，并断言目标页面，不只检查命令成功。
7. 展示 commit SHA 范围、逐项来源、完整 Wiki 候选 `git diff --no-ext-diff`、验证结果和查询结果，明确询问是否应用。

## 确认后应用

只有用户在看到当前候选 diff 后明确确认，才可运行：

```bash
python3 .agents/skills/maintain-datgs-wiki/scripts/merge_review.py apply-candidate \
  --wiki-root /home/tsk/projects/datgs-backend/wiki \
  --expected-head "$WIKI_HEAD" \
  --patch "$PATCH_FILE" \
  --query-check "<expected-page-path>::<affected concept regression query>" \
  --message "wiki: review DATGS commits <first-short-sha>..<last-short-sha>"
```

脚本会拒绝已变化的 Wiki HEAD，执行 patch check、应用、重新 validate/sync 并提交。失败时保留现场，不推进 cursor，不自行重置或丢弃内容。
