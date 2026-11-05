# PR 与 Git 证据

日常复盘先复用 Wiki。需要核实某个实现、结果或冲突时，通过本机 yx 定点读取对应 PR，参数在 projects.json 的 git 组件中。范围仍是 Registry 登记的三个仓库；Git 未提交内容、其他项目和额外会话不在范围内。

先写清本次回查要解决的疑点，再读对应 PR 的状态、版本及相关文件／hunk。只就实际读到的内容形成结论，保留具体缺口；已解释且版本未变的差异继续引用原记录。下方的全窗口采集及完整差异覆盖用于历史封存报告或明确要求的专项核查，不是新的日常复盘前置条件。定点回查可以直接使用下方 view、patchsets 和 diff 工具，跳过全窗口 list。

## 历史 PR 采集与可复用工具

git.collection_mode 为 pull_requests 时，由 pr_records.py 使用本机已登录的 yx，organization_id 和 repository_id 显式取配置；不依赖当前目录或 CLI 默认仓库。不读取或输出鉴权配置。

按 updated_at 倒序分页列出全部状态，检查分页有前进且仓库匹配；筛选窗口内创建、更新、合并或有版本变化的 PR。updated_at 早于窗口 start 后停止。更新发生在 end 之后的旧 PR 仍需查询窗口前版本，避免漏掉当日活动。

逐 PR 使用：

```bash
yx pr list --org ORG --repo REPO --order-by updated_at --sort desc --page 1 --per-page 100 --json
yx pr view REPO PR --org ORG --json
yx pr patchsets REPO PR --org ORG --json
yx pr diff REPO PR --org ORG --from BASE_VERSION --to SOURCE_VERSION --limit 100000 --json
yx api get /oapi/v1/codeup/organizations/ORG/repositories/REPO/compares --query from=TARGET_COMMIT --query to=SOURCE_COMMIT --query straight=false --json
```

选择 end 前最后一个 source patchset 及对应 target patchset，读取合并基线到 PR 源版本的完整文本差异。当前 yx 的 pr diff --patch 使用两端直接比较，分支分歧时会带入目标分支已有内容的反向变化；采集器通过 yx api get 显式指定 straight=false。列表、标题和 diffstat 用于定位，不能代替 diff。diff 默认摘要上限200文件；采集器显式提高文件列表上限，核对缺失和额外 patch 路径、增删行数、truncated 与 warning，异常记 partial。二进制只记录文件变化提示。

记录 PR 链接、作者、源/目标分支、实际观察时间和版本。只有窗口 end 前已知的状态可写作该日状态；后续观察到的合并另注明时间。PR 说明属于参与者陈述，源码变化、测试结果、合入与部署分别表述。

同一仓库/PR/源与目标版本的差异读一次，跨日未变则引用已读理解，更新才读新增差异。同步 PR 登记关系并复用重复改动的解释。大 diff 按文件或连续 hunk 分段，保留已读位置与缺口；准备时限见实例流程。

## 历史 Git 工具

git_records.py 保留用于用户明确要求的提交历史核查及既有证据恢复。它只读 Registry 登记仓库的本地 heads/remotes、HEAD 与登记 worktree HEAD 可达提交，按 committer time 筛选半开窗口，merge 比较第一父；不会 fetch、checkout 或读取未提交内容。此范围不等于 PR 或部署历史。

历史 kind=git_commit 与新 kind=git_pull_request 都可由原证据入口回读。sealed run 保持原样；原始 patch、API 响应和元数据在 ignored 临时证据中采集，核验后归档 S3，不进入 Git。
