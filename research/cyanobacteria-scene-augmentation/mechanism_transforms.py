"""Mask-free, geometry-preserving RGB scene augmentations (NumPy + OpenCV).

Public API::

    image, params = augment(rgb, scene, level, seed, reference=None)

``rgb`` and ``reference`` are HWC RGB uint8 arrays. ``seed`` is an integer
or a numpy.random.Generator. A fresh generator with the same seed reproduces
the result; an existing generator is consumed. Inputs are never modified.
Keep the source mask unchanged: no mask is accepted and no image is warped.
Only low_contrast requires a reference, which may have a different size.
The builder MUST select references from real TRAIN images, verify their split,
and record reference IDs alongside the returned JSON-serializable parameters.
An array alone cannot establish provenance or target/background separation.

These are engineering hypotheses, not camera-calibrated simulations or exact
paper reproductions. See EVIDENCE_REVIEW_20261004.md and the actual-image review
in wiki/research/cyanobacteria/segmentation/v1-scene-routing/results-epoch-20261004/visual-review.md. Darkening borrows the approximate
inverse-ISP/exposure/shot-read-noise mechanism discussed for MAET. Appearance
transfer uses bounded real-reference color/low-frequency statistics, not FDA
phase/amplitude replacement. Glare uses non-periodic oriented random spots,
not the previous sinusoidal contours or a physical water renderer.

Parameter units: EV is log2 exposure; shot_scale is sensor-domain Poisson
variance/signal; read_std is sensor-domain Gaussian standard deviation.
Appearance statistics use luma and R-G/B-G in normalized *sRGB* (not Lab);
detail is retained separately from a smooth base. Glare radiance/mixing uses
linear RGB; lengths are fractions of the shorter image side, angles radians.
All scene knobs live in SCENES. Their ranges are conservative starting points,
not fitted camera or lake parameters. Geometry preservation does not guarantee
that every tiny target remains recognizable; inspect real train examples.

Run ``python -B mechanism_transforms.py --self-test`` for a disk-free check.
"""

from __future__ import annotations

import argparse
import json

import cv2
import numpy as np


VERSION = "mechanism-transforms-v1"
LEVELS = ("weak", "medium", "strong")
SCENES = {
    "dark_shadow": {
        "title": "暗光：近似逆ISP曝光与传感器噪声",
        "mechanism": "approximate inverse ISP, exposure, Poisson shot and Gaussian read noise",
        "common": {
            "gamma_range": [2.0, 2.4], "red_gain_range": [1.7, 2.1],
            "blue_gain_range": [1.4, 1.8], "ev_jitter": 0.08,
            "shadow_center_range": [0.25, 0.75],
            "shadow_radius_range": [0.25, 0.50], "sensor_bits": 12,
        },
        "levels": [
            {"ev": -0.65, "shadow": 0.08, "shot_scale": 0.00010, "read_std": 0.00030},
            {"ev": -1.20, "shadow": 0.16, "shot_scale": 0.00022, "read_std": 0.00060},
            {"ev": -1.80, "shadow": 0.24, "shot_scale": 0.00045, "read_std": 0.00100},
        ],
    },
    "low_contrast": {
        "title": "弱藻水分离：真实训练参考外观迁移",
        "mechanism": "reference-guided low-frequency color statistics with source detail retained",
        "common": {
            "blur_fraction": 0.018, "blur_passes": 3,
            "strength_jitter": 0.03, "stat_std_floor": 0.015,
            "luma_ratio_bounds": [0.55, 0.95],
            "chroma_ratio_bounds": [0.25, 0.75],
            "mean_shift_limit": [0.08, 0.12, 0.12],
        },
        "levels": [
            {"strength": 0.30, "chroma_detail_keep": 0.98},
            {"strength": 0.58, "chroma_detail_keep": 0.95},
            {"strength": 0.84, "chroma_detail_keep": 0.90},
        ],
    },
    "glare_wave": {
        "title": "镜面反光：非周期局部方向性耀斑",
        "mechanism": "localized multiscale random glints with soft saturation and contrast mixing",
        "common": {
            "center_range": [0.25, 0.75],
            "envelope_major_range": [0.38, 0.48],
            "envelope_minor_range": [0.23, 0.31],
            "spot_count": 1800, "spot_position_std": 0.48,
            "spot_scale_ranges": [[0.001, 0.003], [0.003, 0.006], [0.006, 0.012]],
            "spot_scale_probabilities": [0.70, 0.25, 0.05],
            "spot_aspect_range": [0.12, 0.38], "min_spot_sigma_pixels": 0.60,
            "angle_jitter": 0.22, "direction_drift": 0.45,
            "spot_amplitude_range": [0.45, 1.35],
            "spot_cutoff_sigma": 4.0, "veil": 0.08,
            "reflection_tint_min": [0.96, 0.98, 0.94],
            "reflection_radiance": 1.12,
        },
        "levels": [
            {"opacity": 0.38}, {"opacity": 0.62}, {"opacity": 0.82},
        ],
    },
}


def _validate_rgb(rgb, name):
    if not isinstance(rgb, np.ndarray) or rgb.dtype != np.uint8:
        raise TypeError(f"{name} must be a numpy uint8 RGB array")
    if rgb.ndim != 3 or rgb.shape[2] != 3 or min(rgb.shape[:2]) < 1:
        raise ValueError(f"{name} must have nonempty shape (height, width, 3)")


def _uint8(x):
    return np.rint(np.clip(x, 0.0, 1.0) * 255.0).astype(np.uint8)


def _to_linear(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def _from_linear(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * x ** (1.0 / 2.4) - 0.055)


def _smooth_base(x, fraction, passes):
    """Three reflected box passes approximate a Gaussian; no FFT wrap.

    Filtering only estimates a base. The input is never resized or resampled.
    OpenCV retains float32 output without full-image float64 cumulative arrays.
    REFLECT_101 matches numpy.pad(mode="reflect"), excluding the edge sample.
    """
    radius = max(1, round(min(x.shape[:2]) * fraction))
    result = x
    for _ in range(passes):
        result = cv2.boxFilter(result, ddepth=-1, ksize=(2 * radius + 1, 2 * radius + 1),
                               normalize=True, borderType=cv2.BORDER_REFLECT_101)
    return result


def _opponent(rgb):
    r, g, b = np.moveaxis(rgb, -1, 0)
    return np.stack((0.2126 * r + 0.7152 * g + 0.0722 * b, r - g, b - g), axis=-1)


def _rgb_from_opponent(x):
    luma, rg, bg = np.moveaxis(x, -1, 0)
    green = luma - 0.2126 * rg - 0.0722 * bg
    return np.stack((green + rg, green, green + bg), axis=-1)


def _dark(x, rng, p):
    # Undo a smoothstep tone curve, then gamma and channel gains. This is a
    # matched, approximate ISP pair, not recovery of the camera's unknown RAW.
    gamma = float(rng.uniform(*p["gamma_range"]))
    gains = np.array([rng.uniform(*p["red_gain_range"]), 1.0,
                      rng.uniform(*p["blue_gain_range"])], dtype=np.float32)
    ev = float(p["ev"] + rng.uniform(-p["ev_jitter"], p["ev_jitter"]))
    height, width = x.shape[:2]
    cx, cy = rng.uniform(*p["shadow_center_range"], size=2)
    radius = float(rng.uniform(*p["shadow_radius_range"]))
    yy, xx = np.ogrid[:height, :width]
    shadow = np.exp(-0.5 * (((xx + 0.5) / width - cx) ** 2
                            + ((yy + 0.5) / height - cy) ** 2) / radius ** 2)
    exposure = (2.0 ** ev * (1.0 - p["shadow"] * shadow)).astype(np.float32)
    inverse_tone = 0.5 - np.sin(np.arcsin(np.clip(1.0 - 2.0 * x, -1.0, 1.0)) / 3.0)
    sensor = inverse_tone ** gamma / gains * exposure[..., None]
    # Exact Poisson shot noise: Var(signal) = shot_scale * E(signal).
    sensor = rng.poisson(sensor / p["shot_scale"]).astype(np.float32) * p["shot_scale"]
    sensor += rng.normal(0.0, p["read_std"], sensor.shape).astype(np.float32)
    steps = float(2 ** p["sensor_bits"] - 1)
    sensor = np.rint(np.clip(sensor, 0.0, 1.0) * steps) / steps
    encoded = np.clip(sensor * gains, 0.0, 1.0) ** (1.0 / gamma)
    result = encoded * encoded * (3.0 - 2.0 * encoded)
    return result, {"gamma": gamma, "channel_gains": gains.tolist(), "sampled_ev": ev,
                    "shadow_center_xy": [float(cx), float(cy)], "shadow_radius": radius,
                    "effective_exposure_range": [float(exposure.min()), float(exposure.max())]}


def _appearance(x, reference, rng, p):
    source = _opponent(x)
    target = _opponent(reference.astype(np.float32) / 255.0)
    base = _smooth_base(source, p["blur_fraction"], p["blur_passes"])
    target_base = _smooth_base(target, p["blur_fraction"], p["blur_passes"])
    mean = base.mean(axis=(0, 1), dtype=np.float64)
    target_mean = target_base.mean(axis=(0, 1), dtype=np.float64)
    std = base.std(axis=(0, 1), dtype=np.float64)
    target_std = target_base.std(axis=(0, 1), dtype=np.float64)
    ratio = target_std / np.maximum(std, p["stat_std_floor"])
    ratio[0] = np.clip(ratio[0], *p["luma_ratio_bounds"])
    ratio[1:] = np.clip(ratio[1:], *p["chroma_ratio_bounds"])
    strength = float(p["strength"] * rng.uniform(1.0 - p["strength_jitter"], 1.0 + p["strength_jitter"]))
    scale = 1.0 + strength * (ratio - 1.0)
    limits = np.asarray(p["mean_shift_limit"])
    shift = strength * np.clip(target_mean - mean, -limits, limits)
    detail_gain = np.array([1.0, p["chroma_detail_keep"], p["chroma_detail_keep"]], dtype=np.float32)
    # Reference geometry never enters the output: transfer statistics only.
    # Shared smooth operators apply to EVERY pixel, independent of GT labels.
    transformed = (base - mean) * scale + mean + shift + (source - base) * detail_gain
    result = _rgb_from_opponent(transformed.astype(np.float32))
    return result, {"sampled_strength": strength, "base_scale_luma_rg_bg": scale.tolist(),
                    "mean_shift_luma_rg_bg": shift.tolist(),
                    "source_base_mean": mean.tolist(), "reference_base_mean": target_mean.tolist(),
                    "source_base_std": std.tolist(), "reference_base_std": target_std.tolist(),
                    "detail_gain_luma_rg_bg": detail_gain.tolist()}


def _glare_field(shape, rng, p):
    height, width = shape
    short = min(shape)
    cx = float(rng.uniform(*p["center_range"]) * width)
    cy = float(rng.uniform(*p["center_range"]) * height)
    angle = float(rng.uniform(-np.pi, np.pi))
    major = float(rng.uniform(*p["envelope_major_range"]) * short)
    minor = float(rng.uniform(*p["envelope_minor_range"]) * short)
    cosine, sine = np.cos(angle), np.sin(angle)
    yy, xx = np.ogrid[:height, :width]
    u = ((xx + 0.5 - cx) * cosine + (yy + 0.5 - cy) * sine) / major
    v = (-(xx + 0.5 - cx) * sine + (yy + 0.5 - cy) * cosine) / minor
    support = np.clip(1.0 - u * u - v * v, 0.0, 1.0).astype(np.float32)
    envelope = support * support * (3.0 - 2.0 * support)
    spots = np.zeros(shape, dtype=np.float32)
    for _ in range(p["spot_count"]):
        along, across = rng.normal(0.0, p["spot_position_std"], size=2)
        px = cx + along * major * cosine - across * minor * sine
        py = cy + along * major * sine + across * minor * cosine
        scale = int(rng.choice(len(p["spot_scale_ranges"]), p=p["spot_scale_probabilities"]))
        sx = max(p["min_spot_sigma_pixels"], float(rng.uniform(*p["spot_scale_ranges"][scale])) * short)
        sy = max(p["min_spot_sigma_pixels"], sx * float(rng.uniform(*p["spot_aspect_range"])))
        theta = angle + p["direction_drift"] * across + rng.normal(0.0, p["angle_jitter"])
        amplitude = float(rng.uniform(*p["spot_amplitude_range"]))
        extent = p["spot_cutoff_sigma"] * max(sx, sy)
        left, right = max(0, int(np.floor(px - extent))), min(width, int(np.ceil(px + extent)) + 1)
        top, bottom = max(0, int(np.floor(py - extent))), min(height, int(np.ceil(py + extent)) + 1)
        if left >= right or top >= bottom:
            continue
        gy, gx = np.ogrid[top:bottom, left:right]
        dx, dy = gx + 0.5 - px, gy + 0.5 - py
        local_u = (dx * np.cos(theta) + dy * np.sin(theta)) / sx
        local_v = (-dx * np.sin(theta) + dy * np.cos(theta)) / sy
        patch = amplitude * np.exp(-0.5 * (local_u * local_u + local_v * local_v))
        spots[top:bottom, left:right] += patch.astype(np.float32)
    # Positive blobs have no periodic phase, ridges or closed contour lines.
    field = envelope * (p["veil"] + (1.0 - p["veil"]) * (-np.expm1(-spots)))
    peak = float(field.max())
    if peak > 0:
        field /= peak
    return field, {"center_xy_fraction": [cx / width, cy / height], "angle": angle,
                    "envelope_axes_short_side": [major / short, minor / short],
                    "support_fraction": float(np.mean(envelope > 0))}


def _glare(x, rng, p):
    field, sampled = _glare_field(x.shape[:2], rng, p)
    tint = rng.uniform(p["reflection_tint_min"], 1.0, size=3).astype(np.float32)
    alpha = (p["opacity"] * field)[..., None]
    linear = _to_linear(x)
    # Reflection veils local contrast, instead of simply drawing white lines.
    # The compact soft envelope leaves the rest of the photograph untouched.
    reflected = tint * p["reflection_radiance"]
    mixed = (1.0 - alpha) * linear + alpha * reflected
    result = _from_linear(mixed)
    sampled.update(reflection_tint=tint.tolist(), max_opacity=float(alpha.max()),
                   affected_fraction=float(np.mean(alpha[..., 0] > 0.01)),
                   high_opacity_fraction=float(np.mean(alpha[..., 0] > 0.65)),
                   newly_clipped_fraction=float(np.mean(np.any(mixed >= 1.0, axis=2)
                                                        & ~np.any(linear >= 1.0, axis=2))))
    return result, sampled


def augment(rgb, scene, level, seed, reference=None):
    """Return (same-size RGB uint8, JSON-serializable params); never touch masks.

    ``scene`` is one of SCENES; ``level`` is weak/medium/strong. Integer seeds
    reset the random stream per call, making side-by-side levels spatially
    matched. A Generator instead advances its own stream normally. Reference
    provenance belongs to the builder; missing low_contrast references fail
    explicitly instead of silently falling back to global gray compression.
    """
    _validate_rgb(rgb, "rgb")
    if scene not in SCENES:
        raise ValueError(f"Unknown scene {scene!r}; choose from {tuple(SCENES)}")
    if level not in LEVELS:
        raise ValueError(f"Unknown level {level!r}; choose from {LEVELS}")
    if scene == "low_contrast":
        if reference is None:
            raise ValueError("low_contrast requires a real train RGB reference")
        _validate_rgb(reference, "reference")
    if isinstance(seed, np.random.Generator):
        rng, seed_value = seed, None
    elif isinstance(seed, (int, np.integer)) and not isinstance(seed, (bool, np.bool_)):
        seed_value = int(seed)
        rng = np.random.default_rng(seed_value)
    else:
        raise TypeError("seed must be an integer or numpy.random.Generator")
    specification = SCENES[scene]
    # Copy nested values too: mutating a returned manifest must not change later runs.
    settings = json.loads(json.dumps({**specification["common"],
                                      **specification["levels"][LEVELS.index(level)]}))
    x = rgb.astype(np.float32) / 255.0
    if scene == "dark_shadow":
        transformed, sampled = _dark(x, rng, settings)
    elif scene == "low_contrast":
        transformed, sampled = _appearance(x, reference, rng, settings)
    else:
        transformed, sampled = _glare(x, rng, settings)
    result = _uint8(transformed)
    params = {"version": VERSION, "scene": scene, "level": level, "seed": seed_value,
              "rng_bit_generator": type(rng.bit_generator).__name__,
              "settings": settings, "sampled": sampled,
              "reference_required": scene == "low_contrast", "mask_policy": "unchanged; no mask input",
              "out_of_gamut_fraction": float(np.mean(np.any((transformed < 0) | (transformed > 1), axis=2)))}
    return result, params


def self_test():
    """Small checks for actual risks: noise, texture, locality, mutation and RNG."""
    rng = np.random.default_rng(71)
    height, width = 128, 160
    yy, xx = np.mgrid[:height, :width]
    x = np.zeros((height, width, 3), dtype=np.float32) + [0.35, 0.48, 0.34]
    x[:, width // 2:] += [-0.04, 0.08, -0.02]
    texture = rng.normal(0, 0.012, (height, width, 1))
    rgb = _uint8(x + texture)
    reference = _uint8(np.full((73, 91, 3), [0.43, 0.48, 0.40])
                       + rng.normal(0, 0.008, (73, 91, 1)))
    original, original_reference = rgb.copy(), reference.copy()
    rgb.flags.writeable = reference.flags.writeable = False
    brightness, separation, glare_change = [], [], []
    for scene in SCENES:
        for level in LEVELS:
            result, params = augment(rgb, scene, level, 42, reference)
            repeated, repeated_params = augment(rgb, scene, level, 42, reference)
            assert result.dtype == np.uint8 and result.shape == rgb.shape
            assert np.array_equal(result, repeated) and params == repeated_params
            json.dumps(params, allow_nan=False)
            if scene == "dark_shadow":
                brightness.append(float(result.mean()))
            elif scene == "low_contrast":
                separation.append(float(np.linalg.norm(result[:, :width // 4].mean((0, 1))
                                                       - result[:, -width // 4:].mean((0, 1)))))
                # Existing fine luma texture must survive, with no new label edge.
                source_luma = _opponent(rgb.astype(np.float32) / 255.0)[..., 0]
                output_luma = _opponent(result.astype(np.float32) / 255.0)[..., 0]
                source_diff = np.diff(source_luma[:, :width // 3], axis=0).ravel()
                output_diff = np.diff(output_luma[:, :width // 3], axis=0).ravel()
                assert np.corrcoef(source_diff, output_diff)[0, 1] > 0.97
            else:
                glare_change.append(float(np.mean(result.astype(float) - rgb)))
                assert params["sampled"]["support_fraction"] < 0.50
                assert np.mean(np.all(result == rgb, axis=2)) > 0.50
                assert params["sampled"]["newly_clipped_fraction"] < 0.02
    assert brightness[0] > brightness[1] > brightness[2]
    assert separation[0] > separation[1] > separation[2]
    assert glare_change[0] < glare_change[1] < glare_change[2]
    assert np.array_equal(rgb, original) and np.array_equal(reference, original_reference)
    # Constant patches expose noise: a plain multiplicative darkener fails this.
    patch = np.full((128, 128, 3), 100, dtype=np.uint8)
    noisy, _ = augment(patch, "dark_shadow", "medium", 2)
    assert np.std(np.diff(noisy.astype(float), axis=0)) > 1.0
    a, _ = augment(rgb, "glare_wave", "medium", np.random.default_rng(9))
    b, _ = augment(rgb, "glare_wave", "medium", 9)
    c, _ = augment(rgb, "glare_wave", "medium", 10)
    assert np.array_equal(a, b) and not np.array_equal(a, c)
    # Singleton dimensions and strided input are valid RGB, not resize requests.
    for sample in (rgb[:1, :1], rgb[:1], rgb[:, :1], rgb[::2, ::-2]):
        for scene in SCENES:
            result, _ = augment(sample, scene, "strong", 3, reference[:1, :1])
            assert result.shape == sample.shape and result.dtype == np.uint8
    try:
        augment(rgb, "low_contrast", "weak", 42)
    except ValueError:
        pass
    else:
        raise AssertionError("Missing train reference must not silently fall back")
    print(json.dumps({"status": "PASS", "dark_mean_weak_to_strong": brightness,
                      "color_separation_weak_to_strong": separation,
                      "glare_mean_change_weak_to_strong": glare_change,
                      "checks": ["determinism", "input immutability", "shape/dtype", "JSON parameters",
                                 "severity ordering", "texture retention", "noise", "glare locality",
                                 "Generator input", "singleton/strided input", "reference required"]}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--self-test", action="store_true", required=True)
    parser.parse_args()
    self_test()
