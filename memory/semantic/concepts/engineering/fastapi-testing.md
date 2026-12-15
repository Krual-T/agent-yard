---
type: Research
title: FastAPI 测试源码实例与一次实际运行
description: FastAPI测试应从业务规则选择执行入口，并独立检查响应和实际副作用。我在SQLModel官方示例里故意省略数据库删除操作，接口仍返回成功，已有测试通过回查数据库发现了缺陷。
status: stable
generated:
  by: agent:jarvis
  at: '2026-12-15T22:05:11+08:00'
sources:
- resource: git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/fastapi-testing.md
  title: FastAPI 测试源码实例与一次实际运行（重写前全文）
- resource: "conversation://codex/01a169a9-dc19-7b21-a571-917e30311114"
  title: "FastAPI 测试源码实例与一次实际运行"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/tree/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests"
  title: "FastAPI 测试源码实例与一次实际运行"
- resource: "https://github.com/polarsource/polar/tree/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests"
  title: "FastAPI 测试源码实例与一次实际运行"
- resource: "https://github.com/fastapi/sqlmodel/tree/462b59d9cd1cc3d9072735435330ef9ab6d15cbf/docs_src/tutorial/fastapi/app_testing/tutorial001_py310"
  title: "FastAPI 测试源码实例与一次实际运行"
- resource: "https://github.com/fastapi/sqlmodel/blob/462b59d9cd1cc3d9072735435330ef9ab6d15cbf/docs_src/tutorial/fastapi/app_testing/tutorial001_py310/test_main.py"
  title: "完整测试文件"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/conftest.py"
  title: "FastAPI 测试源码实例与一次实际运行 · fixture"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/api/routes/test_items.py"
  title: "资源 API"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/crud/test_user.py"
  title: "用户 CRUD"
- resource: "https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_endpoints.py"
  title: "HTTP 接口"
- resource: "https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_service.py"
  title: "FastAPI 测试源码实例与一次实际运行 · Service"
- resource: "https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/customer/test_repository.py"
  title: "FastAPI 测试源码实例与一次实际运行 · Repository"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/tests/utils/user.py"
  title: "用户测试辅助函数"
- resource: "https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/fixtures/base.py"
  title: "FastAPI 测试源码实例与一次实际运行 · HTTP fixture"
- resource: "https://github.com/polarsource/polar/blob/bb1bac7333eed44a6759e3f5582714b2d434d482/server/tests/fixtures/database.py"
  title: "数据库 fixture"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/.github/workflows/test-backend.yml"
  title: "FastAPI 测试源码实例与一次实际运行 · CI"
- resource: "https://github.com/fastapi/full-stack-fastapi-template/blob/b1125d8839482cb7bbae603ddc6d0081bf87532e/backend/scripts/test.sh"
  title: "测试脚本"
---

# FastAPI 测试源码实例与一次实际运行

少坤担心Agent写测试时漏掉关键步骤。我沿着数据准备、身份、请求、断言和清理读了三套实际代码，最有用的区别在于每套测试究竟覆盖了哪段行为。

- SQLModel官方示例为每条用例建立独立内存SQLite，覆盖数据库依赖，通过TestClient发请求，检查响应和数据库，结束后清理覆盖。
- FastAPI全栈模板从真实登录接口取得普通用户令牌，分别测试资源API和CRUD。数据库按会话共享，Client按模块共享，会话结束统一清理。
- Polar将HTTP、Service和Repository分开测试。HTTP用例注入身份，请求前清除Session已加载的ORM对象，便于暴露关系加载错误。每个worker有独立PostgreSQL测试库，每条用例用事务回滚。登录和令牌校验另测。

## 一条删除断言怎样发现缺陷

我在SQLModel提交 `462b59d9cd1cc3d9072735435330ef9ab6d15cbf` 的隔离副本运行 `tutorial001_py310/test_main.py`，7条全部通过，用时2.99秒。随后只省略数据库删除调用，保留提交和成功响应。删除用例在1.79秒后失败，原因是记录仍在。恢复源码后该用例1.68秒通过。全栈模板和Polar此次只读了源码。

## 怎样判断Agent落实了测试要求

DATGS和DARPA当时的测试规范已要求场景设计、副作用断言和缺陷回归先失败。检验执行情况可挑一条明确的权限合同。若规定用户B删除A的资源应返回403，就复用项目身份工厂、真实数据库和HTTP入口，再回查归属与内容未变。保留旧代码触发业务断言失败、修复后通过以及受影响范围的执行结果。

SQLite适合演示依赖覆盖，涉及PostgreSQL查询、锁和事务时要用对应数据库。Polar模拟任务投递的做法还需考虑DARPA当时禁止替身的项目约定。

[《FastAPI 测试源码实例与一次实际运行》的完整记录和引用](git://lifekernel/cd1788e16b393e162b7b82c74307a1cf1aad2d9a/memory/archive/records/semantic/concepts/engineering/fastapi-testing.md)
