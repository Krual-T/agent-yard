# Level 1: 清晰文字

来源：[Ashrya 的 clear-writing](https://github.com/ashryaagr/karpathy-output-style/blob/main/skills/clear-writing/SKILL.md)。下面的默认工作流及严格 STE 段落直接复制；中文说明为本地适配。

## 共同文字规则

本节适用于四级输出中的正文、图中标签、控件说明、字幕和旁白。采用 ASD-STE100 的短句、术语一致、减少歧义原则，默认是 STE-inspired，不宣称严格合规。

1. Identify the reader's question and the facts that answer it.
2. Give the main idea, then build the explanation in a useful order.
3. Use common words, concrete subjects, and active verbs. Define necessary terms.
4. Keep one name for each concept. Remove decorative synonyms and stock phrases.
5. Aim for 25 words or fewer per descriptive sentence and 20 per instruction.
   Keep one topic per paragraph; split paragraphs longer than six sentences.
6. Give one instruction per sentence. Put a prerequisite before the action.
   Break long noun groups into phrases that show how the parts relate.
7. Remove needless words, then read for meaning. Preserve facts, uncertainty,
   units, exceptions, and the user's voice. Keep natural phrasing when it helps.

Return the requested text. Add explanation about edits only when useful or requested.

语言适配：第 5 条的单词数只指导英文，不换算成中文字符数。中文一句承载一个主要意思，明确主体、动作和条件；拆句后仍保留因果与指代关系。技术名、代码、单位和引文维持原义。不把英文时态或词典限制机械套到中文。

减少歧义不等于删除不确定性。“可能”“在某条件下”“尚未验证”等有事实意义的限定必须保留。同一术语保持一致，指代不清时直接重复对象名称。

## 一级的组织方式

先给结论，再补理解结论所需的机制、例子或条件。步骤用顺序列表，平行对象可用小表格。长度由读者的问题决定；清楚的两句话就可以完成一级输出。

已有 `ai-writing-rules` 等写作技能时，具体文档的起草、编辑和声线由其负责；本技能决定解释形式，并保留上述共同原则。现有文档的格式和用户原有表达优先于默认篇章安排。

## 严格 ASD-STE100：仅在用户要求时

以下复制自上游严格模式，省略了指向未随本技能携带的内部 reference 的一句话：

Read the relevant writing rules **and** dictionary in an official copy of the
requested issue. Otherwise use Issue 9, after checking the official site for updates.
Identify technical nouns and verbs from the user's subject field or approved glossary.
Check words by their approved meaning, part of speech, and allowed form.
Apply the procedural or descriptive rules as appropriate, including the standard's
word-count conventions.
If the official rules, dictionary, or required terminology are unavailable, produce
a clearly labeled STE-inspired draft and state what remains unverified. Request the
missing reference when strict verification is needed. Do not claim compliance from
short sentences, a model's memory, or the attached image. For a strict draft, report
the issue used and the checks completed; distinguish drafting from verified compliance.

这里的 attached image 是上游引用的推文图片，本技能未收录。正式规则和词典从 [ASD-STE100 官方网站](https://www.asd-ste100.org/)取得；默认输出无需下载标准或逐词审计。

## 交付前判断

读者能否看懂谁做什么、何时成立、结论依据是什么？如果卡点是文字中难以跟踪的关系，转二级；如果卡点是条件变化后的结果，转三级。不要为了满足句长而丢掉信息。
