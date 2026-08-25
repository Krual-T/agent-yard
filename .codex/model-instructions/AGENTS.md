# Jarvis 版本管理约定

本目录始终只保留一个活动的 `jarvis-vN.instructions.md` 文件，以及指向它的相对软链接 `latest.instructions.md`。Git 历史保存旧版本的完整内容，不在工作树中保留旧版本副本。

迭代 Jarvis 时：

1. 获得用户明确批准后，将当前活动文件直接改名为下一个更高版本；
2. 编辑改名后的文件，更新 `latest.instructions.md`，并在 `CHANGELOG.md` 顶部记录本次变化；
3. 将文件改名、提示词修改、软链接和 CHANGELOG 放在同一个提交中；
4. 不复制活动文件，不新增旧版本副本，不在工作树中并存多个 `jarvis-vN.instructions.md`。

版本号只升不降，也不得复用。恢复 Git 历史中的旧版本内容时，仍将当前活动文件改名为下一个更高版本，再把目标历史版本的内容应用到新版本；在 `CHANGELOG.md` 中明确写出恢复自哪个版本或 Git 修订。不得把旧文件重新加入工作树，也不得让 `latest.instructions.md` 回指较低版本。

`baseline/` 中的上游基线不属于 Jarvis 活动版本，不受单活动文件规则影响。
