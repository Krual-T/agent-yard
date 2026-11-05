# Jarvis 指令维护约定

Jarvis 的实际指令固定保存在 `Jarvis.md`，由 `../config.toml` 直接加载。Git 保存完整历史，`CHANGELOG.md` 记录对用户可见的变化。

1. 在用户明确批准的范围内，直接修改 `Jarvis.md`，保持文件名与配置路径稳定。
2. 在 `CHANGELOG.md` 顶部按日期记录变化，将正文、配套配置和变更说明放在同一个提交中。
3. 恢复历史内容时，将目标内容应用到 `Jarvis.md`，并在变更说明中记录来源 Git 修订。

`baseline/` 单独保存上游比较基线，按其来源与范围维护。
