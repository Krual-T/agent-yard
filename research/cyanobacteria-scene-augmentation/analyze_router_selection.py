#!/usr/bin/env python3
"""用 numpy 和标准库诊断图像路由选择；不加载图像、模型或训练依赖。"""

import argparse
import csv
import itertools
import json
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np


EXPERTS = ("dark_shadow", "low_contrast", "glare_wave")
LEVELS = ("weak", "medium", "strong")
COUNTS = ("tn", "fp", "fn", "tp")
METRICS = ("foreground_iou", "background_iou", "miou", "winner_accuracy", "mean_regret")
TOL = 1e-12


def entropy(probabilities):
    """Shannon entropy in nats; zero probabilities contribute zero."""
    p = np.asarray(probabilities, dtype=float)
    return -(p * np.log(np.maximum(p, np.finfo(float).tiny))).sum(axis=-1)


def ratios(confusion):
    """Compute pixel-pooled IoU, using the matrix's zero-denominator -> 0 rule."""
    tn, fp, fn, tp = np.asarray(confusion, dtype=np.float64).T
    fg_den, bg_den = tp + fp + fn, tn + fp + fn
    fg = np.divide(tp, fg_den, out=np.zeros_like(tp), where=fg_den != 0)
    bg = np.divide(tn, bg_den, out=np.zeros_like(tn), where=bg_den != 0)
    return fg, bg, (fg + bg) / 2


def load_inputs(matrix, predictions):
    with Path(matrix).open(encoding="utf-8") as stream:
        rows = [json.loads(line) for line in stream if line.strip()]
    if not rows:
        raise ValueError("矩阵为空")
    images = [r["image"] for r in rows]
    if len(set(images)) != len(images):
        raise ValueError("矩阵 image 重复")
    with Path(predictions).open(newline="", encoding="utf-8-sig") as stream:
        records = list(csv.DictReader(stream))
    indexed = {r["image"]: r for r in records}
    if len(indexed) != len(records) or set(indexed) != set(images):
        raise ValueError("CSV image 重复或与矩阵覆盖范围不同")
    choices, probabilities = [], []
    for row in rows:
        record = indexed[row["image"]]
        for key in ("date", "scene", "level", "source_id"):
            if key in record and str(record[key]) != str(row[key]):
                raise ValueError(f"CSV 与矩阵 {key} 不一致: {row['image']}")
        choices.append(EXPERTS.index(record["selected"]))
        probabilities.append([float(record[e]) for e in EXPERTS])
    probabilities = np.asarray(probabilities, dtype=float)
    if (not np.isfinite(probabilities).all() or np.any(probabilities < 0)
            or np.any(probabilities > 1)
            or not np.allclose(probabilities.sum(axis=1), 1, rtol=0, atol=1e-5)):
        raise ValueError("预测概率必须有限、介于 0 和 1、各行和为 1（容差 1e-5）")
    # Float32 softmax CSV can differ from 1 by rounding; normalize before entropy.
    probabilities /= probabilities.sum(axis=1, keepdims=True)
    return rows, np.asarray(choices, dtype=int), probabilities


class AnalysisData:
    def __init__(self, rows):
        self.rows = rows
        self.n = len(rows)
        self.quality = np.asarray([[r["performance"][e]["foreground_iou"]
                                   for e in EXPERTS] for r in rows], dtype=float)
        counts = np.asarray([[[r["performance"][e]["confusion"][c] for c in COUNTS]
                              for e in EXPERTS] for r in rows], dtype=float)
        if (not np.isfinite(counts).all() or np.any(counts < 0)
                or np.any(counts != np.floor(counts))):
            raise ValueError("像素 confusion 必须是非负有限整数")
        self.confusion = counts.astype(np.int64)
        fg = ratios(self.confusion.reshape(-1, 4))[0].reshape(self.n, 3)
        if not np.allclose(fg, self.quality, rtol=0, atol=TOL):
            raise ValueError("矩阵逐图 foreground_iou 与 confusion 重算不一致")
        self.winner = self.quality.argmax(axis=1)
        self.best = self.quality.max(axis=1)
        self.dates = np.asarray([str(r["date"]) for r in rows])
        self.scenes = np.asarray([r["scene"] for r in rows])
        self.levels = np.asarray([r["level"] for r in rows])
        self.groups = {"overall": np.arange(self.n)}
        self.groups.update({f"scene/{e}": np.flatnonzero(self.scenes == e) for e in EXPERTS})
        self.groups.update({f"date/{d}": np.flatnonzero(self.dates == d)
                            for d in sorted(set(self.dates))})
        cells = list(itertools.product(EXPERTS, LEVELS))
        sources = defaultdict(dict)
        source_dates = {}
        for i, row in enumerate(rows):
            source, date = str(row["source_id"]), str(row["date"])
            if source in source_dates and source_dates[source] != date:
                raise ValueError(f"同一 source_id 跨日期: {source}")
            source_dates[source] = date
            cell = (row["scene"], row["level"])
            if cell in sources[source]:
                raise ValueError(f"源图 scene/level 重复: {source} {cell}")
            sources[source][cell] = i
        self.sources = {}
        by_date = defaultdict(list)
        for source in sorted(sources):
            if set(sources[source]) != set(cells):
                raise ValueError(f"源图必须有完整三场景×三强度九视图: {source}")
            block = np.asarray([sources[source][cell] for cell in cells], dtype=int)
            self.sources[source] = block
            by_date[source_dates[source]].append(block)
        self.blocks = {date: np.stack(blocks) for date, blocks in sorted(by_date.items())}
        strata = sorted(set(zip(self.dates, self.scenes, self.levels)))
        lookup = {key: i for i, key in enumerate(strata)}
        self.stratum = np.asarray([lookup[key] for key in zip(self.dates, self.scenes, self.levels)])
        self.n_strata = len(strata)
        self.groups.update({"stratum/" + "/".join(key): np.flatnonzero(self.stratum == k)
                            for key, k in lookup.items()})

    def permutation_indices(self, rng):
        """Destination image i receives the aligned donor choice at indices[i]."""
        indices = np.arange(self.n)
        for blocks in self.blocks.values():
            indices[blocks.ravel()] = blocks[rng.permutation(len(blocks))].ravel()
        return indices

    def stratum_counts(self, choices):
        return np.bincount(self.stratum * 3 + choices, minlength=self.n_strata * 3)

    def metrics(self, choices, indices):
        picked = choices[indices]
        confusion = self.confusion[indices, picked].sum(axis=0)
        fg, bg, miou = ratios(confusion)
        regret = self.best[indices] - self.quality[indices, picked]
        return {"foreground_iou": float(fg), "background_iou": float(bg), "miou": float(miou),
                "winner_accuracy": float(np.mean(picked == self.winner[indices])),
                "mean_regret": float(regret.mean()),
                "regret_above_5pp_count": int(np.sum(regret > .05)),
                "regret_above_5pp_rate": float(np.mean(regret > .05)),
                "confusion": dict(zip(COUNTS, map(int, confusion)))}

    def selection_stats(self, choices, probabilities, indices):
        count = np.bincount(choices[indices], minlength=3)
        p = count / len(indices)
        confusion = np.bincount(self.winner[indices] * 3 + choices[indices], minlength=9).reshape(3, 3)
        probs = probabilities[indices]
        ent = entropy(probs)
        return {"views": len(indices),
                "sources": len({self.rows[i]["source_id"] for i in indices}),
                "selection_count": dict(zip(EXPERTS, map(int, count))),
                "selection_fraction": dict(zip(EXPERTS, map(float, p))),
                "onehot_population_variance": dict(zip(EXPERTS, map(float, p * (1 - p)))),
                "normalized_selection_entropy": float(entropy(p) / np.log(3)),
                "probability_mean": dict(zip(EXPERTS, map(float, probs.mean(axis=0)))),
                "probability_population_variance": dict(zip(EXPERTS, map(float, probs.var(axis=0)))),
                "mean_probability_entropy_nats": float(ent.mean()),
                "mean_normalized_probability_entropy": float(ent.mean() / np.log(3)),
                "selected_vs_probability_argmax_mismatches": int(np.sum(choices[indices] != probs.argmax(axis=1))),
                "winner_confusion_rows_true_columns_selected": confusion.tolist(),
                **self.metrics(choices, indices)}


def delta_summary(values):
    values = np.asarray(values, dtype=float)
    if not len(values):
        return {"n": 0, "mean_iou_delta": None, "positive": 0, "negative": 0, "unchanged": 0,
                "positive_rate": None, "negative_rate": None, "unchanged_rate": None}
    return {"n": len(values), "mean_iou_delta": float(values.mean()),
            "positive": int(np.sum(values > TOL)), "negative": int(np.sum(values < -TOL)),
            "unchanged": int(np.sum(np.abs(values) <= TOL)),
            "positive_rate": float(np.mean(values > TOL)),
            "negative_rate": float(np.mean(values < -TOL)),
            "unchanged_rate": float(np.mean(np.abs(values) <= TOL))}


def condition_pairs(data):
    """Matched source pairs; each unordered condition pair appears once."""
    grids = np.stack(list(data.sources.values())).reshape(-1, 3, 3)
    pairs = []
    for a, b in itertools.combinations(range(3), 2):
        for k, level in enumerate(LEVELS):
            pairs.append({"kind": "same_level_cross_scene", "left_scene": EXPERTS[a],
                          "right_scene": EXPERTS[b], "level": level,
                          "left": grids[:, a, k], "right": grids[:, b, k]})
        for k, scene in enumerate(EXPERTS):
            pairs.append({"kind": "same_scene_cross_level", "scene": scene,
                          "left_level": LEVELS[a], "right_level": LEVELS[b],
                          "left": grids[:, k, a], "right": grids[:, k, b]})
    return pairs


def gain_arrays(data, choices, left, right):
    changed = choices[left] != choices[right]
    gain = .5 * (data.quality[left, choices[left]] - data.quality[left, choices[right]]
                 + data.quality[right, choices[right]] - data.quality[right, choices[left]])
    return changed, gain


def pair_summary(data, choices, left, right):
    left, right = np.asarray(left), np.asarray(right)
    switched = choices[left] != choices[right]
    winner_changed = data.winner[left] != data.winner[right]
    both = (choices[left] == data.winner[left]) & (choices[right] == data.winner[right])
    n_changed = int(winner_changed.sum())
    output = {"pairs": len(left), "selection_changed_count": int(switched.sum()),
              "selection_changed_rate": float(switched.mean()),
              "winner_changed_count": n_changed,
              "both_correct_when_winner_changed_count": int(np.sum(both & winner_changed)),
              "both_correct_when_winner_changed_rate": float(both[winner_changed].mean()) if n_changed else None}
    _, gain = gain_arrays(data, choices, left, right)
    output["symmetric_gain"] = {"all_pairs": delta_summary(gain),
                                "selection_changed": delta_summary(gain[switched])}
    for label, origin, target in (("left_to_right", left, right), ("right_to_left", right, left)):
        delta = (data.quality[target, choices[target]] - data.quality[target, choices[origin]])
        output[label] = {"all_pairs": delta_summary(delta),
                         "selection_changed": delta_summary(delta[switched]),
                         "winner_changed": delta_summary(delta[winner_changed]),
                         "selection_and_winner_changed": delta_summary(delta[switched & winner_changed])}
    return output


def source_stats(data, choices):
    per_source, comparisons = [], []
    for source, block in data.sources.items():
        grid = block.reshape(3, 3)
        per_source.append({"source_id": source, "date": str(data.dates[block[0]]),
                           "unique_experts_across_9_views": len(set(choices[block])),
                           "by_level": {level: {"unique_experts_across_scenes": len(set(choices[grid[:, k]])),
                                               "choices_by_scene": {e: EXPERTS[choices[grid[j, k]]]
                                                                    for j, e in enumerate(EXPERTS)}}
                                        for k, level in enumerate(LEVELS)}})
    for pair in condition_pairs(data):
        comparisons.append({key: value for key, value in pair.items() if key not in ("left", "right")}
                           | pair_summary(data, choices, pair["left"], pair["right"]))
    return {"unique_expert_count_histogram": {str(k): sum(r["unique_experts_across_9_views"] == k
                                                               for r in per_source) for k in (1, 2, 3)},
            "by_level_unique_expert_histogram": {
                level: {str(k): sum(r["by_level"][level]["unique_experts_across_scenes"] == k
                                   for r in per_source) for k in (1, 2, 3)} for level in LEVELS},
            "per_source": per_source,
            "same_source_same_level_scene_pairs": [p for p in comparisons if p["kind"] == "same_level_cross_scene"],
            "same_source_same_scene_level_pairs": [p for p in comparisons if p["kind"] == "same_scene_cross_level"],
            "symmetric_gain_definition": "G=.5*(q_u(a_u)-q_u(a_v)+q_v(a_v)-q_v(a_u)); each unordered source-condition pair counted once; switched denominator only when a_u != a_v; |G|<=1e-12 is zero.",
            "delta_definition": "A→B: q(B, choice(B)) - q(B, choice(A)); arithmetic mean of per-image foreground IoU differences. Reverse direction evaluated on A. No cross-image q subtraction."}


def reference_summary(samples, observed, lower_is_better=False):
    samples = np.asarray(samples, dtype=float)
    equal = np.isclose(samples, observed, rtol=0, atol=TOL)
    less = (samples < observed) & ~equal
    tail = (less | equal) if lower_is_better else (~less)
    constant = bool(np.all(samples == samples[0]))
    return {"observed": observed,
            "mean": float(samples[0] if constant else samples.mean()),
            "standard_deviation_ddof0": 0.0 if constant else float(samples.std()),
            "q025": float(np.quantile(samples, .025)), "q975": float(np.quantile(samples, .975)),
            "observed_midrank_percentile": float(100 * (less.sum() + .5 * equal.sum()) / len(samples)),
            "one_sided_mc_tail_probability": float((1 + tail.sum()) / (len(samples) + 1)),
            "tail": "permuted <= observed" if lower_is_better else "permuted >= observed"}


def permutation_reference(data, choices, permutations, seed):
    if permutations < 1:
        raise ValueError("permutations 必须至少为 1")
    rng = np.random.default_rng(seed)
    scopes = {name: idx for name, idx in data.groups.items() if name == "overall" or name.startswith("scene/")}
    samples = {name: np.empty((permutations, len(METRICS))) for name in scopes}
    pairs = condition_pairs(data)
    gain_pairs = {kind: (np.concatenate([p["left"] for p in pairs if p["kind"] == kind]),
                         np.concatenate([p["right"] for p in pairs if p["kind"] == kind]))
                  for kind in ("same_level_cross_scene", "same_scene_cross_level")}
    gain_samples = {kind: np.empty((permutations, 2)) for kind in gain_pairs}
    changed_counts = {kind: int(gain_arrays(data, choices, *pair)[0].sum()) for kind, pair in gain_pairs.items()}
    expected = data.stratum_counts(choices)
    for iteration in range(permutations):
        donor = data.permutation_indices(rng)
        shuffled = choices[donor]
        if not np.array_equal(expected, data.stratum_counts(shuffled)):
            raise AssertionError("置乱改变了 date/scene/level 的专家选择次数")
        for name, idx in scopes.items():
            metrics = data.metrics(shuffled, idx)
            samples[name][iteration] = [metrics[key] for key in METRICS]
        for kind, pair in gain_pairs.items():
            changed, gain = gain_arrays(data, shuffled, *pair)
            if int(changed.sum()) != changed_counts[kind]:
                raise AssertionError("整组置乱改变了切换配对数")
            gain_samples[kind][iteration] = [gain.mean(), gain[changed].mean() if changed.any() else 0]
    result = {}
    for name, idx in scopes.items():
        observed = data.metrics(choices, idx)
        result[name] = {metric: reference_summary(samples[name][:, k], observed[metric], metric == "mean_regret")
                        for k, metric in enumerate(METRICS)}
    gain_result = {}
    for kind, pair in gain_pairs.items():
        changed, gain = gain_arrays(data, choices, *pair)
        gain_result[kind] = {
            "observed_all_pairs": delta_summary(gain), "observed_selection_changed": delta_summary(gain[changed]),
            "all_pairs_mean_reference": reference_summary(gain_samples[kind][:, 0], float(gain.mean())),
            "selection_changed_mean_reference": reference_summary(gain_samples[kind][:, 1], float(gain[changed].mean())) if changed.any() else None}
    return {"permutations": permutations, "seed": seed,
            "method": "同日期内源图整组九视图均匀随机置换；scene/level 对齐；允许固定点；每次各日期独立置换",
            "interpretation": "条件置乱参考分布，不是性能置信区间；不保证同航次源图交换性。保留日期/场景/强度选择频次及源图九视图选择相关结构，检验给定这些结构后的图像-选择对应关系。不能据此单独证明因果或跨日期泛化。",
            "tail_definition": "(1 + 至少同样有利的置乱次数)/(B+1)；regret 用下尾，其余上尾；相等计入尾部；数值相等容差 1e-12；百分位用数值从小到大的 midrank，恒定分布为 50。",
            "frequency_invariance_checks_passed": permutations, "groups": result,
            "symmetric_gain": gain_result,
            "switch_rate_note": "整组置乱保留两类同源条件切换率；切换率本身不能证明学会选择。G参考分布使用与IoU完全相同的每一次置乱；无切换时条件G均值及其参考分布为null。"}


def self_test(data, choices, probabilities):
    """Independent scalar aggregation and block invariants on the real matrix."""
    rng = np.random.default_rng(119)
    for _ in range(20):
        donor = data.permutation_indices(rng)
        np.testing.assert_array_equal(np.sort(donor), np.arange(data.n))
        np.testing.assert_array_equal(data.stratum, data.stratum[donor])
        np.testing.assert_array_equal(data.stratum_counts(choices), data.stratum_counts(choices[donor]))
        for block in data.sources.values():
            if len({data.rows[i]["source_id"] for i in donor[block]}) != 1:
                raise AssertionError("源图九视图结构被拆散")
        for constant in range(3):
            fixed = np.full(data.n, constant, dtype=int)
            np.testing.assert_array_equal(fixed[donor], fixed)
            for idx in data.groups.values():
                if data.metrics(fixed, idx) != data.metrics(fixed[donor], idx):
                    raise AssertionError("恒定选择的置乱性能发生变化")
    for idx in data.groups.values():
        summary = data.selection_stats(choices, probabilities, idx)
        confusion = np.asarray(summary["winner_confusion_rows_true_columns_selected"])
        if confusion.shape != (3, 3) or confusion.sum() != len(idx):
            raise AssertionError("winner confusion 数量错误")
        np.testing.assert_allclose(np.trace(confusion) / len(idx), summary["winner_accuracy"], atol=TOL)
        scalar = {c: sum(data.rows[i]["performance"][EXPERTS[choices[i]]]["confusion"][c]
                         for i in idx) for c in COUNTS}
        if scalar != summary["confusion"]:
            raise AssertionError("像素 confusion 加总不一致")
        tn, fp, fn, tp = [scalar[c] for c in COUNTS]
        fg = tp / (tp + fp + fn) if tp + fp + fn else 0
        bg = tn / (tn + fp + fn) if tn + fp + fn else 0
        np.testing.assert_allclose([summary[k] for k in METRICS[:3]], [fg, bg, (fg + bg) / 2], rtol=0, atol=TOL)
    for expert in range(3):
        reference = permutation_reference(data, np.full(data.n, expert, dtype=int), 12, 43)
        for group in reference["groups"].values():
            for metric in group.values():
                if not (metric["standard_deviation_ddof0"] == 0
                        and metric["q025"] == metric["observed"] == metric["q975"]
                        and metric["one_sided_mc_tail_probability"] == 1):
                    raise AssertionError("恒选参考分布必须严格不变且尾概率为 1")
    # Explicit directional fixture: B gains .5 by switching; A gains .6 in reverse.
    class Fixture:
        quality = np.array([[.8, .2, .1], [.1, .6, .3]])
        winner = quality.argmax(axis=1)
    pair = pair_summary(Fixture(), np.array([0, 1]), [0], [1])
    np.testing.assert_allclose(pair["left_to_right"]["selection_changed"]["mean_iou_delta"], .5)
    np.testing.assert_allclose(pair["right_to_left"]["selection_changed"]["mean_iou_delta"], .6)
    np.testing.assert_allclose(pair["symmetric_gain"]["selection_changed"]["mean_iou_delta"], .55)
    assert pair["both_correct_when_winner_changed_rate"] == 1
    return {"passed": True, "checks": ["20次随机索引为同日期双射且九视图不拆组",
            "date×scene×level 选择计数保持", "整体/场景/日期 3×3 winner confusion 总数与准确率",
            "逐项标准库加总 confusion 与 numpy fg/bg/mIoU 一致", "三种恒选输入全部指标置乱严格不变",
            "人为跨场景切换正反方向、对称G与两边正确率"]}


def analyze(data, choices, probabilities, permutations=1000, seed=42):
    policies = {f"always_{e}": np.full(data.n, k, dtype=int) for k, e in enumerate(EXPERTS)}
    policies["known_scene"] = np.asarray([EXPERTS.index(scene) for scene in data.scenes])
    return {"experts": list(EXPERTS), "levels": list(LEVELS),
            "definitions": {"units": "JSON IoU/accuracy/regret/proportion 均为 0–1；MD 指标显示百分比或百分点。",
                            "variance": "onehot p(1-p)；跨图预测概率方差 ddof=0；不计算整数类别标签方差。",
                            "winner": "逐图前景 IoU argmax；完全并列按 EXPERTS 顺序取首个，非全局 IoU oracle。",
                            "regret": "max_j q(image,j) - q(image,selected)，逐图算术平均；高代价错选严格 >0.05。",
                            "aggregation": "fg/bg 先加总选择专家的像素 confusion 再相除；mIoU=(fg+bg)/2；零分母置0。",
                            "probabilities": "CSV selected 决定实际选择，softmax输出不是选择正确率（pairwise输出尤其不保证校准）；仅用于分布诊断，和接近1的浮点概率重新归一化。"},
            "selection": {name: data.selection_stats(choices, probabilities, idx) for name, idx in data.groups.items()},
            "source_views": source_stats(data, choices),
            "non_learning_controls": {name: {scope: data.metrics(policy, idx) for scope, idx in data.groups.items()
                                             if not scope.startswith("stratum/")}
                                      for name, policy in policies.items()},
            "conditional_permutation": permutation_reference(data, choices, permutations, seed)}


def display(value, scale=1):
    return "—" if value is None else f"{value * scale:.4f}"


def markdown(result):
    lines = ["# 路由选择统计", "", "专家顺序：" + "、".join(EXPERTS) + "。",
             "", "选择变化不等于选对；需结合非学习对照、逐图 regret 与条件置乱一起判断。", ""]
    lines += [f"- {text}" for text in result["definitions"].values()]
    lines += ["", "## 整体、场景与日期", "",
              "| 范围 | 视图/源图 | 选择熵/log(3) | fg% | bg% | mIoU% | winner acc% | regret点 | >5点错选数/比例% |",
              "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for name, s in result["selection"].items():
        if name.startswith("stratum/"):
            continue
        lines.append(f"| {name} | {s['views']}/{s['sources']} | {display(s['normalized_selection_entropy'])} | "
                     + " | ".join(display(s[k], 100) for k in METRICS)
                     + f" | {s['regret_above_5pp_count']}/{display(s['regret_above_5pp_rate'], 100)} |")
    for name, s in result["selection"].items():
        if name.startswith("stratum/"):
            continue
        lines += ["", f"### {name} 选择与概率", "",
                  "| 专家 | 次数 | 比例% | onehot方差 | 平均概率 | 概率跨图方差 |",
                  "| --- | --- | --- | --- | --- | --- |"]
        for e in EXPERTS:
            lines.append(f"| {e} | {s['selection_count'][e]} | {display(s['selection_fraction'][e], 100)} | "
                         + " | ".join(display(s[k][e]) for k in ("onehot_population_variance", "probability_mean", "probability_population_variance")) + " |")
        lines += ["", f"平均预测熵：{display(s['mean_probability_entropy_nats'])} nats；归一化："
                  f"{display(s['mean_normalized_probability_entropy'])}；selected 与概率 argmax 不一致："
                  f"{s['selected_vs_probability_argmax_mismatches']}。", "",
                  "winner 混淆矩阵：行=真实 winner，列=实际选择，顺序同专家列表。", "",
                  "| winner \\ selected | " + " | ".join(EXPERTS) + " |", "| --- | --- | --- | --- |"]
        for e, row in zip(EXPERTS, s["winner_confusion_rows_true_columns_selected"]):
            lines.append(f"| {e} | " + " | ".join(map(str, row)) + " |")
    lines += ["", "## 同日期、场景、强度内选择变化", "",
              "三元组均按暗光／弱分离／反光专家顺序；完整概率方差与混淆矩阵见JSON。", "",
              "| 日期/场景/强度 | 图数 | 选择次数 | one-hot方差 |", "| --- | ---: | --- | --- |"]
    for name, s in result["selection"].items():
        if name.startswith("stratum/"):
            counts = "/".join(str(s["selection_count"][e]) for e in EXPERTS)
            variances = "/".join(display(s["onehot_population_variance"][e]) for e in EXPERTS)
            lines.append(f"| {name.removeprefix('stratum/')} | {s['views']} | {counts} | {variances} |")
    source = result["source_views"]
    lines += ["", "## 同源九视图与同强度跨场景", "",
              "| 视图范围 | 选1种专家的源图数 | 选2种 | 选3种 |", "| --- | --- | --- | --- |"]
    for name, hist in [("九视图", source["unique_expert_count_histogram"]), *source["by_level_unique_expert_histogram"].items()]:
        lines.append(f"| {name} | " + " | ".join(str(hist[str(k)]) for k in (1, 2, 3)) + " |")
    lines += ["", "逐源图九视图选择和每强度选择明细保存在 JSON 的 source_views.per_source。", "",
              "| 场景A / 场景B | 强度 | 配对数 | 选择变化数/比例% | winner变化数 | winner变化时两边都对数/比例% |",
              "| --- | --- | --- | --- | --- | --- |"]
    pairs = source["same_source_same_level_scene_pairs"]
    for p in pairs:
        lines.append(f"| {p['left_scene']} / {p['right_scene']} | {p['level']} | {p['pairs']} | "
                     f"{p['selection_changed_count']}/{display(p['selection_changed_rate'], 100)} | {p['winner_changed_count']} | "
                     f"{p['both_correct_when_winner_changed_count']}/{display(p['both_correct_when_winner_changed_rate'], 100)} |")
    lines += ["", "A→B 的收益 = B图用自身选择的IoU − B图沿用A图选择的IoU；B→A独立反向计算。"
              "均为逐图差值的算术平均，不是聚合IoU之差。未切换样本在全部配对均值中计零。", "",
              "| 方向 | 强度 | 全部配对均值(点) | 实际切换数 | 切换均值(点) | 切换后提升/降低/不变 | winner变化时切换数 | 对应均值(点) |",
              "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for p in pairs:
        for direction, a, b in (("left_to_right", "left_scene", "right_scene"), ("right_to_left", "right_scene", "left_scene")):
            d = p[direction]
            sw, both = d["selection_changed"], d["selection_and_winner_changed"]
            lines.append(f"| {p[a]}→{p[b]} | {p['level']} | {display(d['all_pairs']['mean_iou_delta'], 100)} | "
                         f"{sw['n']} | {display(sw['mean_iou_delta'], 100)} | {sw['positive']}/{sw['negative']}/{sw['unchanged']} | "
                         f"{both['n']} | {display(both['mean_iou_delta'], 100)} |")
    lines += ["", "## 对称切换收益 G：跨场景与跨强度", "",
              "G = 0.5 × [q_u(a_u) − q_u(a_v) + q_v(a_v) − q_v(a_u)]。每对源图条件只计一次。"
              "正/零/负比例及切换均值的分母均为实际选择不同专家的配对数；无切换显示 —。", "",
              "| 条件u / 条件v | 固定条件 | 全部配对数 | 切换数 | 切换G均值(点) | 正% | 零% | 负% | winner变化数 | 两边都对数/比例% |",
              "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for p in pairs + source["same_source_same_scene_level_pairs"]:
        if p["kind"] == "same_level_cross_scene":
            label, fixed = f"{p['left_scene']} / {p['right_scene']}", p["level"]
        else:
            label, fixed = f"{p['left_level']} / {p['right_level']}", p["scene"]
        g = p["symmetric_gain"]["selection_changed"]
        lines.append(f"| {label} | {fixed} | {p['pairs']} | {g['n']} | {display(g['mean_iou_delta'], 100)} | "
                     + " | ".join(display(g[k], 100) for k in ("positive_rate", "unchanged_rate", "negative_rate"))
                     + f" | {p['winner_changed_count']} | {p['both_correct_when_winner_changed_count']}/"
                     f"{display(p['both_correct_when_winner_changed_rate'], 100)} |")
    ref = result["conditional_permutation"]
    lines += ["", "## 条件置乱参考分布", "", ref["method"] + "。", "", "**" + ref["interpretation"] + "**", "",
              f"重复 {ref['permutations']} 次，seed={ref['seed']}；频次不变验证通过 {ref['frequency_invariance_checks_passed']} 次。",
              "", ref["tail_definition"], "",
              "下表 observed/均值/标准差/分位数统一 ×100；regret单位为点，其余为%。分位范围不是性能CI；多场景多指标尾概率未做多重比较校正。", "",
              "| 范围 | 指标 | observed | 置乱均值 | 标准差 | 2.5% | 97.5% | observed百分位 | 单侧MC尾概率 |",
              "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for name, group in ref["groups"].items():
        for metric, s in group.items():
            lines.append(f"| {name} | {metric} | " + " | ".join(display(s[k], 100) for k in
                         ("observed", "mean", "standard_deviation_ddof0", "q025", "q975"))
                         + f" | {display(s['observed_midrank_percentile'])} | {display(s['one_sided_mc_tail_probability'])} |")
    lines += ["", "### 同批置乱的对称 G 对照", "", ref["switch_rate_note"], "",
              "同强度跨场景、同场景跨强度分别合并各自的所有无序条件配对；各配对等权。G、标准差和分位数单位为百分点。", "",
              "| 配对类型 | 分母范围 | n | observed G | 置乱均值 | 标准差 | 2.5% | 97.5% | 百分位 | 上尾MC概率 |",
              "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for kind, group in ref["symmetric_gain"].items():
        for key, stat in (("all_pairs_mean_reference", "observed_all_pairs"),
                          ("selection_changed_mean_reference", "observed_selection_changed")):
            s = group[key]
            label = "全部配对" if stat == "observed_all_pairs" else "仅实际切换"
            if s is None:
                lines.append(f"| {kind} | {label} | 0 | — | — | — | — | — | — | — |")
            else:
                lines.append(f"| {kind} | {label} | {group[stat]['n']} | "
                             + " | ".join(display(s[k], 100) for k in ("observed", "mean", "standard_deviation_ddof0", "q025", "q975"))
                             + f" | {display(s['observed_midrank_percentile'])} | {display(s['one_sided_mc_tail_probability'])} |")
    lines += ["", "## 非学习对照", "", "known_scene 直接选择与已知场景同名的专家。", "",
              "| 策略 | 范围 | fg% | bg% | mIoU% | winner acc% | regret点 |", "| --- | --- | --- | --- | --- | --- | --- |"]
    for name, groups in result["non_learning_controls"].items():
        for scope, metrics in groups.items():
            lines.append(f"| {name} | {scope} | " + " | ".join(display(metrics[k], 100) for k in METRICS) + " |")
    if "self_test" in result:
        lines += ["", "## 自检", "", *[f"- 通过：{s}" for s in result["self_test"]["checks"]]]
    return "\n".join(lines) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--matrix", type=Path, required=True)
    parser.add_argument("--predictions", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--permutations", type=int, default=1000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--self-test", action="store_true", help="增加真实数据不变量、三专家恒选与方向公式自检")
    args = parser.parse_args()
    if args.permutations < 1:
        parser.error("--permutations 必须至少为 1")
    rows, choices, probabilities = load_inputs(args.matrix, args.predictions)
    data = AnalysisData(rows)
    result = analyze(data, choices, probabilities, args.permutations, args.seed)
    result["inputs"] = {"matrix": str(args.matrix.resolve()), "predictions": str(args.predictions.resolve())}
    if args.self_test:
        result["self_test"] = self_test(data, choices, probabilities)
    # A fresh output directory avoids replacing another run's evidence.
    args.output.mkdir(parents=True, exist_ok=False)
    json_path, md_path = args.output / "selection_analysis.json", args.output / "selection_analysis.md"
    json_path.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    md_path.write_text(markdown(result), encoding="utf-8")
    print(json.dumps({"json": str(json_path.resolve()), "markdown": str(md_path.resolve()),
                      "self_test_passed": result.get("self_test", {}).get("passed")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
