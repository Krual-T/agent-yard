---
type: Research
title: FastAPI 测试源码实例与一次实际运行
description: 实读官方全栈模板、Polar 和 SQLModel 测试代码，运行官方示例并验证删除缺陷能被断言发现
status: stable
generated:
  by: agent:jarvis
  at: "2026-12-15T20:14:31+08:00"
sources:
  - resource: conversation://codex/01a169a9-dc19-7b21-a571-917e30311114
    author: human:tang-shaokun
  - resource: https://github.com/fastapi/full-stack-fastapi-template/tree/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests
    author: organization:fastapi
  - resource: https://github.com/polarsource/polar/tree/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests
    author: organization:polarsource
  - resource: https://github.com/fastapi/sqlmodel/tree/462b59d9cd1cc3d9072735435330ef9ab6d15cbf/docs_src/tutorial/fastapi/app_testing/tutorial001_py310
    author: organization:fastapi
---

# FastAPI 测试源码实例与一次实际运行

2026-10-24，汤少坤说明希望看到别人实际如何编写 FastAPI 测试，以及 Agent 如何在真实任务中落实；担心现有测试偏离行业惯例、遗漏步骤。本次选择官方示例和一个实际业务项目，沿 fixture、执行入口、断言、隔离与运行命令阅读。以下版本均固定到当日实际读取的提交。

这些实例展示了可直接参考的代码组织与验证手段。项目具体需要哪些场景，仍由该功能的业务合同决定。

## 从哪里读实际代码

| 实例 | 建议阅读入口 | 实际写法 |
| --- | --- | --- |
| SQLModel 官方 FastAPI 示例 | [完整测试文件](https://github.com/fastapi/sqlmodel/blob/462b59d9cd1cc3d9072735435330ef9ab6d15cbf/docs_src/tutorial/fastapi/app_testing/tutorial001_py310/test_main.py) | 每条用例获得独立内存 SQLite；覆盖数据库依赖，使用 TestClient 发请求；检查响应及数据库结果，结束时清理依赖覆盖 |
| FastAPI 官方全栈模板 | [fixture](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/conftest.py)、[资源 API](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/api/routes/test_items.py)、[用户 CRUD](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/crud/test_user.py) | API 测试覆盖正常、资源不存在、权限不足；CRUD 测试直接调用数据操作。两类都可使用真实数据库 |
| Polar 客户业务 | [HTTP 接口](https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_endpoints.py)、[Service](https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_service.py)、[Repository](https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_repository.py) | 同一业务目录分别测试 HTTP 合同、服务决策和持久化查询；Service 用例直接接收数据库 Session 与调用身份 |

官方模板的普通用户 Token 来自真实登录接口，见[用户测试辅助函数](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/utils/user.py)。其数据库 fixture 为 session 级、Client 为 module 级，数据库在会话末尾统一清理。这份模板可学习其场景表达和入口组织；需要严格逐用例隔离的项目应结合自身事务设计。

Polar 的 [HTTP fixture](https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/fixtures/base.py) 覆盖数据库、认证等依赖，并在请求前清除 Session 中已加载的 ORM 对象，暴露请求独立 Session 下可能出现的关系加载错误。它的这些接口用例验证注入身份后的授权与 HTTP 行为；真实登录与 Token 验证需要对应的认证测试。

Polar 的 [数据库 fixture](https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/fixtures/database.py) 按 worker 建立真实 PostgreSQL 测试库，支持迁移或模板克隆；每条用例建立事务并在结束时回滚。其 Repository 测试还会模拟任务投递，验证操作成功或失败时是否投递。真实数据库与有边界的替身可以在一个测试体系内并存；DARPA 当前禁止替身，迁移示例时应遵守项目约束。

官方模板的 [CI](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/.github/workflows/test-backend.yml) 启动数据库与邮件测试服务、迁移数据库，再通过 [测试脚本](https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/scripts/test.sh) 执行 pytest 并生成覆盖率报告。其覆盖率阈值是该仓库的选择，不能直接当作所有 FastAPI 项目的统一阈值。

## 本次实际运行

在本机忽略目录检出 SQLModel 官方仓库，HEAD 为 `462b59d9cd1cc3d9072735435330ef9ab6d15cbf`。本地入口：`tmp/fastapi-reference.S74J5w/sqlmodel/`；源码、依赖缓存和测试缓存均未进入本次 Git 提交。

执行环境为 Python 3.11.15、FastAPI 0.162.0、SQLModel 0.0.48、SQLAlchemy 2.1.6、pytest 9.1.1、HTTPX 0.28.1。在该检出目录可用以下命令重跑：

```bash
uv run --no-project --isolated \
  --with fastapi==0.162.0 --with sqlmodel==0.0.48 \
  --with sqlalchemy==2.1.6 --with pytest==9.1.1 --with httpx==0.28.1 \
  python -m pytest -q -c /dev/null --rootdir=. \
  docs_src/tutorial/fastapi/app_testing/tutorial001_py310/test_main.py
```

实测结果：

1. 原样运行整份官方测试：7 passed，2.99 秒。
2. 在隔离副本中仅省略删除接口里的数据库删除调用，保留提交和成功响应；运行删除用例：1 failed，1.79 秒，失败点为数据库记录仍然存在。
3. 恢复官方代码，重新运行该用例：1 passed，1.68 秒。Git diff 确认源码已恢复。

这项实验说明了具体断言的作用：接口返回成功后，数据库状态检查会发现操作没有实际生效。它是一次用现有测试检查缺陷的实践，不代表执行了官方全栈模板、Polar 或两业务项目的完整测试。

官方教程仍使用弃用的 startup 事件写法；当前组合也产生 TestClient 的 HTTPX 弃用警告。首次运行因 `/dev/null` 配置路径产生额外的 pytest 缓存警告，后续命令指定项目根目录解决。业务断言均按上述结果执行。SQLite 示例适合学习 fixture 与依赖覆盖；PostgreSQL 的查询、锁和事务语义需要真实 PostgreSQL 用例。启动关闭逻辑另通过上下文管理的 Client 或 lifespan 测试验证。

## 给 Agent 的一条具体任务

可从现有项目的一条权限规则开始，任务应直接指向代码与验收结果。例如，资源合同明确规定其他用户删除返回 403 时：

> 阅读目标项目的 AGENTS、测试 Skill、共享 fixture，以及最接近的资源删除测试。为“用户 B 删除用户 A 的资源”补回归测试，沿用现有用户工厂、真实数据库和 HTTP Client。先记录目标路由、现有测试文件及准备复用的 fixture。通过正式 HTTP 入口执行，断言 403，并回查资源仍属于 A、内容未变。在缺陷版本运行用例，保留业务断言失败的结果；修复权限判断后重新执行该用例，再按现有门禁规定验证受影响范围。报告实际命令和结果。

这个任务只需落到正常 pytest 文件、现有 fixture 和业务实现。预期结果来自明确的权限合同；与开源项目比较时，可以直接对照它们如何构造身份、发请求和检查数据。

新功能开发可先用测试表达已确认的输入、输出与错误，再逐条实现。针对缺陷，上述“旧代码失败、修复后通过”的结果能直接供审阅者检查。纯计算、SQL 查询、HTTP 映射和跨进程任务分别选择能验证目标的边界。

## 对 DATGS、DARPA 当前情况的判断

本次重新读取了开发机两份测试 Skill：它们已规定场景生成、层级选择、结果和副作用断言，以及缺陷回归先失败。这些文字要求已经存在。后续应通过一条真实功能的测试代码与执行结果核对落实情况，重点检查准备数据、执行入口、独立观察结果、清理与回归范围。

此前已读的两项目代码使用 pytest、HTTP Client、真实数据库和共享 fixture；这些基本做法与本次开源实例有明确对应。独立 behavior 目录、强制结构化 docstring、项目的替身限制和本地门禁是附加项目约定，需要分别评估价值及成本。对整个项目是否漏场景的判断，需要按具体功能继续阅读；本次样本和单次实验不外推成全仓验收结论。

当前最有价值的补充是可运行的功能范例及 Agent 执行证据：让既有规则对应到真实 fixture、测试和失败原因，再决定哪些约定需要精简。
