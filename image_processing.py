"""
================================================================================
Module Name   : Image Processing (ADN)
Author        : ADN
Version       : 1.3.0
Date          : December 2026
Environment   : ComfyUI (Custom Node)
Dependencies  : json, re, torch, numpy, opencv-python (cv2)

Description :
    1. Image_Processing_Node: Color restoration and image enhancement node
       designed to correct color casts and aging effects on scanned slides.
    2. Image_Optimization_Node: Fuses VLM semantic diagnostics with pre-extracted
       radiometric metrics to compute final clamped restoration parameters.
================================================================================
"""

import json
import re
import torch
import numpy as np
import cv2


# ==============================================================================
# SHARED CONSTANTS, DICOTIONARY & HELPERS
# ==============================================================================

DEFAULT_PARAMS = {
    "brightness": 0.00,
    "contrast": 1.00,
    "gamma": 1.00,
    "cyan_red_balance": 0.00,
    "magenta_green_balance": 0.00,
    "yellow_blue_balance": 0.00,
    "noise_reduction": 0,
    "edge_sharpening": 0.0,
    "local_contrast_clahe": 0.0,
    "black_level_offset": 0.00,
    "black_threshold_pct": 0.0,
    "white_threshold_pct": 100.0,
    "global_saturation": 1.00,
    "level_auto": False,
    "contrast_auto": False,
    "color_auto": False,
}

# Mapping between internal English parameter names and legacy JSON keys for backward compatibility
PARAM_TO_JSON_KEY = {
    "brightness": "luminosite",
    "contrast": "contraste",
    "gamma": "gamma",
    "cyan_red_balance": "balance_cyan_rouge",
    "magenta_green_balance": "balance_magenta_vert",
    "yellow_blue_balance": "balance_jaune_bleu",
    "noise_reduction": "reduction_bruit",
    "edge_sharpening": "amelioration_contours",
    "local_contrast_clahe": "contraste_local_clahe",
    "black_level_offset": "decalage_seuil_noir",
    "black_threshold_pct": "seuil_noir_pct",
    "white_threshold_pct": "seuil_blanc_pct",
    "global_saturation": "saturation_globale",
    "level_auto": "niveau_auto",
    "contrast_auto": "contraste_auto",
    "color_auto": "couleur_auto",
}


def clamp(val, min_v, max_v):
    """Restricts a numeric value within allowed bounds."""
    return max(min_v, min(max_v, val))


# ==============================================================================
# PHOTOSHOP CS3 AUTO CORRECTION ALGORITHMS (0.5% DEFAULT CLIPPING)
# ==============================================================================

def apply_contrast_auto(img_uint8, clip_pct=0.5):
    """
    Replicates Photoshop CS3 Auto Contrast (Enhance Monochromatic Contrast).
    Computes min/max bounds from the combined RGB composite histogram using
    CS3's default 0.5% clipping and applies identical linear scaling to R, G,
    and B to preserve original hue and color ratios.
    """
    low, high = np.percentile(img_uint8, (clip_pct, 100.0 - clip_pct))

    if high - low < 1.0:
        return img_uint8

    stretched = (img_uint8.astype(np.float32) - low) * (255.0 / (high - low))
    return np.clip(stretched, 0, 255).astype(np.uint8)


def apply_level_auto(img_uint8, clip_pct=0.5):
    """
    Replicates Photoshop CS3 Auto Levels (Enhance Per Channel Contrast).
    Independently stretches each R, G, B channel histogram to [0, 255] using
    CS3's default 0.5% shadow and highlight clip thresholds.
    """
    channels = cv2.split(img_uint8)
    stretched_channels = []

    for ch in channels:
        low, high = np.percentile(ch, (clip_pct, 100.0 - clip_pct))
        if high - low < 1.0:
            stretched_channels.append(ch)
        else:
            ch_f = (ch.astype(np.float32) - low) * (255.0 / (high - low))
            stretched_channels.append(np.clip(ch_f, 0, 255).astype(np.uint8))

    return cv2.merge(stretched_channels)


def apply_color_auto(img_uint8, clip_pct=0.5):
    """
    Replicates Photoshop CS3 Auto Color (Find Dark & Light Colors + Snap Neutral Midtones).
    1. Averages local 3x3 neighborhoods to ignore isolated grain/dust before
       locating the 0.5% darkest and lightest RGB vectors.
    2. Stretches each channel between its dark and light targets (0 to 255).
    3. Isolates low-saturation midtone pixels (true near-neutrals) and applies
       per-channel gamma curves to snap them to achromatic gray without yellowing.
    """
    smoothed = cv2.blur(img_uint8, (3, 3)).astype(np.float32)
    img_f = img_uint8.astype(np.float32)

    luma = 0.299 * smoothed[:, :, 0] + 0.587 * smoothed[:, :, 1] + 0.114 * smoothed[:, :, 2]
    low_thresh, high_thresh = np.percentile(luma, (clip_pct, 100.0 - clip_pct))

    dark_mask = luma <= low_thresh
    light_mask = luma >= high_thresh

    dark_rgb = smoothed[dark_mask].mean(axis=0) if np.any(dark_mask) else np.zeros(3, dtype=np.float32)
    light_rgb = smoothed[light_mask].mean(axis=0) if np.any(light_mask) else np.full(3, 255.0, dtype=np.float32)

    # Step 1: Per-channel linear stretch between spatial dark and light targets
    norm_channels = []
    for c in range(3):
        denom = max(light_rgb[c] - dark_rgb[c], 1.0)
        ch_norm = np.clip((img_f[:, :, c] - dark_rgb[c]) / denom, 0.0, 1.0)
        norm_channels.append(ch_norm)

    stretched_f = np.stack(norm_channels, axis=-1)

    # Step 2: Snap neutral midtones using ONLY low-saturation midtone pixels
    stretched_luma = (
        0.299 * stretched_f[:, :, 0]
        + 0.587 * stretched_f[:, :, 1]
        + 0.114 * stretched_f[:, :, 2]
    )
    chroma_spread = np.max(stretched_f, axis=-1) - np.min(stretched_f, axis=-1)
    mid_mask = (stretched_luma >= 0.35) & (stretched_luma <= 0.65) & (chroma_spread <= 0.20)

    if np.any(mid_mask):
        mid_rgb = stretched_f[mid_mask].mean(axis=0)
        target_gray = float(np.clip(np.mean(mid_rgb), 0.1, 0.9))

        for c in range(3):
            c_mid = float(np.clip(mid_rgb[c], 0.05, 0.95))
            if abs(c_mid - target_gray) > 1e-4:
                gamma = np.log(target_gray) / np.log(c_mid)
                gamma = clamp(gamma, 0.75, 1.35)
                stretched_f[:, :, c] = np.power(stretched_f[:, :, c], gamma)

    return np.clip(stretched_f * 255.0, 0, 255).astype(np.uint8)


# ==============================================================================
# CORE IMAGE PROCESSING FUNCTION
# ==============================================================================

def process_image_array(
    img_np,
    brightness,
    contrast,
    gamma,
    cyan_red_balance,
    magenta_green_balance,
    yellow_blue_balance,
    noise_reduction,
    edge_sharpening,
    local_contrast_clahe,
    black_level_offset,
    black_threshold_pct,
    white_threshold_pct,
    global_saturation,
    level_auto=False,
    contrast_auto=False,
    color_auto=False,
):

    """
    Processes a single RGB uint8 NumPy image array through a multi-stage
    restoration pipeline:
      1. Dynamic percentile levels stretching & manual black level offset.
      2. Global tonal curve adjustments (contrast, brightness, gamma).
      3. 6-axis per-channel color balance correction.
      4. CIE LAB chroma/luma denoising and global saturation scaling.
      5. Local contrast enhancement (CLAHE) and unsharp mask sharpening.
    """
    # 1. Dynamic levels stretching & black level offset (RGB space)
    if black_threshold_pct == 0.0 and white_threshold_pct == 100.0 and black_level_offset == 0.0:
        r_n, g_n, b_n = cv2.split(img_np.astype(np.float32) / 255.0)
    else:
        r, g, b = cv2.split(img_np)
        stretched = []
        for ch in (r, g, b):
            low, high = np.percentile(ch, (black_threshold_pct, white_threshold_pct))
            low_adjusted = low + (black_level_offset * 255.0)
            ch_norm = np.clip((ch.astype(np.float32) - low_adjusted) / max(high - low_adjusted, 1.0), 0.0, 1.0)
            stretched.append(ch_norm)
        r_n, g_n, b_n = stretched

    # 2. Global tonal curve: contrast, brightness & gamma
    rgb_float = cv2.merge([r_n, g_n, b_n])
    if contrast != 1.0 or brightness != 0.0:
        rgb_float = np.clip((rgb_float - 0.5) * contrast + 0.5 + brightness, 0.0, 1.0)

    if gamma != 1.0:
        rgb_float = np.power(rgb_float, 1.0 / max(gamma, 0.05))

    r_n, g_n, b_n = cv2.split(rgb_float)

    # 3. 6-axis color balance (per-channel gamma shift)
    gamma_r = max(1.0 + cyan_red_balance - (yellow_blue_balance * 0.35), 0.1)
    gamma_g = max(1.0 + magenta_green_balance - (yellow_blue_balance * 0.35), 0.1)
    gamma_b = max(1.0 + yellow_blue_balance, 0.1)

    r_n = np.power(r_n, 1.0 / gamma_r)
    g_n = np.power(g_n, 1.0 / gamma_g)
    b_n = np.power(b_n, 1.0 / gamma_b)

    restored_rgb = np.clip(cv2.merge([r_n, g_n, b_n]) * 255.0, 0, 255).astype(np.uint8)

    # 4. Noise reduction & saturation in CIE LAB space
    lab = cv2.cvtColor(restored_rgb, cv2.COLOR_RGB2LAB)
    l, a, b_lab = cv2.split(lab)

    if noise_reduction > 0:
        ksize = min(int(noise_reduction) * 2 + 1, 21)
        a = cv2.GaussianBlur(a, (ksize, ksize), 0)
        b_lab = cv2.GaussianBlur(b_lab, (ksize, ksize), 0)
        l = cv2.bilateralFilter(
            l,
            d=5,
            sigmaColor=float(noise_reduction) * 8.0,
            sigmaSpace=float(noise_reduction) * 2.0,
        )

    if global_saturation != 1.0:
        a = np.clip((a.astype(np.float32) - 128.0) * global_saturation + 128.0, 0, 255).astype(np.uint8)
        b_lab = np.clip((b_lab.astype(np.float32) - 128.0) * global_saturation + 128.0, 0, 255).astype(np.uint8)

    # 5. Local contrast (CLAHE) & edge sharpening (Unsharp Mask)
    if local_contrast_clahe > 0.0:
        clahe = cv2.createCLAHE(clipLimit=local_contrast_clahe, tileGridSize=(8, 8))
        l = clahe.apply(l)

    if edge_sharpening > 0.0:
        blurred_l = cv2.GaussianBlur(l, (0, 0), sigmaX=1.2)
        l = cv2.addWeighted(l, 1.0 + edge_sharpening, blurred_l, -edge_sharpening, 0)

    # 6. Final reconstruction to RGB
    out_rgb = cv2.cvtColor(cv2.merge([l, a, b_lab]), cv2.COLOR_LAB2RGB)

    # 7. Post-processing Photoshop CS3 auto corrections (0.5% default clipping)
    if contrast_auto:
        out_rgb = apply_contrast_auto(out_rgb, clip_pct=0.5)

    if level_auto:
        out_rgb = apply_level_auto(out_rgb, clip_pct=0.5)

    if color_auto:
        out_rgb = apply_color_auto(out_rgb, clip_pct=0.5)

    return out_rgb


# ==============================================================================
# 1. COMFYUI IMAGE PROCESSING NODE
# ==============================================================================
class Image_Processing_Node:
    """
    ComfyUI Node wrapper handling PyTorch tensor conversions, batch processing,
    and UI widget layout with optional JSON parameter override via corrections_in.
    """

    DESCRIPTION = "Restores and enhances image tonality, 6-axis color balance, sharpness, and local contrast."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "brightness": ("FLOAT", {"default": DEFAULT_PARAMS["brightness"], "min": -0.50, "max": 0.50, "step": 0.01}),
                "contrast": ("FLOAT", {"default": DEFAULT_PARAMS["contrast"], "min": 0.50, "max": 2.00, "step": 0.02}),
                "gamma": ("FLOAT", {"default": DEFAULT_PARAMS["gamma"], "min": 0.20, "max": 3.00, "step": 0.05}),
                "cyan_red_balance": ("FLOAT", {"default": DEFAULT_PARAMS["cyan_red_balance"], "min": -0.80, "max": 1.50, "step": 0.05}),
                "magenta_green_balance": ("FLOAT", {"default": DEFAULT_PARAMS["magenta_green_balance"], "min": -0.80, "max": 1.50, "step": 0.05}),
                "yellow_blue_balance": ("FLOAT", {"default": DEFAULT_PARAMS["yellow_blue_balance"], "min": -0.80, "max": 1.50, "step": 0.05}),
                "noise_reduction": ("INT", {"default": DEFAULT_PARAMS["noise_reduction"], "min": 0, "max": 10, "step": 1}),
                "edge_sharpening": ("FLOAT", {"default": DEFAULT_PARAMS["edge_sharpening"], "min": 0.0, "max": 2.5, "step": 0.1}),
                "local_contrast_clahe": ("FLOAT", {"default": DEFAULT_PARAMS["local_contrast_clahe"], "min": 0.0, "max": 5.0, "step": 0.1}),
                "black_level_offset": ("FLOAT", {"default": DEFAULT_PARAMS["black_level_offset"], "min": -0.30, "max": 0.30, "step": 0.01}),
                "black_threshold_pct": ("FLOAT", {"default": DEFAULT_PARAMS["black_threshold_pct"], "min": 0.0, "max": 10.0, "step": 0.1}),
                "white_threshold_pct": ("FLOAT", {"default": DEFAULT_PARAMS["white_threshold_pct"], "min": 90.0, "max": 100.0, "step": 0.1}),
                "global_saturation": ("FLOAT", {"default": DEFAULT_PARAMS["global_saturation"], "min": 0.00, "max": 2.00, "step": 0.05}),
                "level_auto": ("BOOLEAN", {"default": DEFAULT_PARAMS["level_auto"]}),
                "contrast_auto": ("BOOLEAN", {"default": DEFAULT_PARAMS["contrast_auto"]}),
                "color_auto": ("BOOLEAN", {"default": DEFAULT_PARAMS["color_auto"]}),
            },
            "optional": {
                "corrections_in": ("STRING", {"forceInput": True}),
            }
        }

    RETURN_TYPES = ("IMAGE",)
    RETURN_NAMES = ("restored_image",)
    FUNCTION = "restore"
    OUTPUT_NODE = True
    CATEGORY = "ADN/Image color"

    def _apply_json_overrides(self, params, corrections_in):
        """Overrides manual UI parameters with valid values from corrections_in JSON string."""
        if not corrections_in or not isinstance(corrections_in, str) or not corrections_in.strip():
            return params

        bool_keys = {"level_auto", "contrast_auto", "color_auto"}

        try:
            data = json.loads(corrections_in)
            if isinstance(data, dict):
                source = data.get("parameters", data)
                if isinstance(source, dict):
                    for key in params:
                        if key in source and source[key] is not None:
                            if key in bool_keys:
                                params[key] = bool(source[key])
                            elif key == "noise_reduction":
                                params[key] = int(round(float(source[key])))
                            else:
                                params[key] = float(source[key])
        except (json.JSONDecodeError, ValueError, TypeError):
            pass

        return params

    def restore(self, image, corrections_in="", **kwargs):
        """Iterates over each image in the ComfyUI batch tensor [B, H, W, C] and applies restoration."""
        params = {key: kwargs.get(key, default_val) for key, default_val in DEFAULT_PARAMS.items()}
        params = self._apply_json_overrides(params, corrections_in)

        batch_out = []
        for img_tensor in image:
            img_np = (img_tensor.cpu().numpy() * 255.0).clip(0, 255).astype(np.uint8)
            restored_rgb = process_image_array(img_np, **params)
            batch_out.append(torch.from_numpy(restored_rgb.astype(np.float32) / 255.0))

        return {
            "ui": {"applied_params": [params]},
            "result": (torch.stack(batch_out, dim=0),),
        }


# ==============================================================================
# 2. POST-PROCESSING OF METRICS USING VLM DIAGNOSTICS
# ==============================================================================

class Image_Optimization_Node:
    """
    Fuses semantic VLM diagnostics (JSON) with pre-extracted radiometric metrics
    (JSON) to compute final clamped restoration parameters as JSON.
    """
    
    DESCRIPTION = "Fuses semantic VLM scene diagnostics with radiometric image metrics to automatically compute clamped restoration parameters."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "metrics_in": ("STRING", {"forceInput": True}),
            },
            "optional": {
                "ollama_result": ("STRING", {"forceInput": True}),
            },
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("corrections_out",)
    FUNCTION = "analyze_and_compute"
    CATEGORY = "ADN/Image color"

    def _parse_metrics_in(self, raw_metrics):
        """Safely parses the raw radiometric statistics from ImageAnalysisNode."""
        default_stats = {
            "mean_luma": 0.48,
            "std_luma": 0.22,
            "p01": 0.0,
            "p99": 1.0,
            "r_mean": 0.48,
            "g_mean": 0.48,
            "b_mean": 0.48,
            "lap_std": 0.02,
            "mean_sat": 0.32,
        }
        if not raw_metrics:
            return default_stats

        try:
            data = json.loads(raw_metrics)
            if isinstance(data, dict):
                source = data.get("raw_stats", data)
                if isinstance(source, dict):
                    for k in default_stats:
                        if k in source and source[k] is not None:
                            default_stats[k] = float(source[k])
        except (json.JSONDecodeError, ValueError, TypeError):
            pass

        return default_stats

    def _parse_ollama_json(self, raw_text):
        """Safely extracts and validates the JSON payload returned by Ollama."""
        defaults = {
            "visual_subject": "unknown",
            "environment": "outdoor",
            "scene_type": "daylight",
            "has_skin_tones": False,
            "sky_or_water_dominant": False,
            "exposure": "normal",
            "contrast": "normal",
            "color_cast": "none",
            "cast_severity": "none",
            "haze_veil": "none",
            "grain_noise": "low",
            "sharpness": "normal",
        }
        if not raw_text:
            return defaults

        match = re.search(r"\{.*\}", raw_text, re.DOTALL)
        if not match:
            return defaults

        try:
            parsed = json.loads(match.group(0))
            for k, default_val in defaults.items():
                if k in parsed:
                    if isinstance(default_val, bool) and isinstance(parsed[k], bool):
                        defaults[k] = parsed[k]
                    elif isinstance(default_val, str) and isinstance(parsed[k], str):
                        defaults[k] = parsed[k].strip() if k == "visual_subject" else parsed[k].strip().lower()

            if defaults["environment"] == "outdoor" and defaults["scene_type"] == "indoor":
                defaults["scene_type"] = "daylight"
        except json.JSONDecodeError:
            pass

        return defaults

    def analyze_and_compute(self, metrics_in, ollama_result=""):
        """Main execution method combining VLM scene rules and incoming JSON metrics."""
        stats = self._parse_metrics_in(metrics_in)
        vlm = self._parse_ollama_json(ollama_result)

        mean_luma = stats["mean_luma"]
        std_luma = stats["std_luma"]
        p01 = stats["p01"]
        p99 = stats["p99"]
        r_mean = stats["r_mean"]
        g_mean = stats["g_mean"]
        b_mean = stats["b_mean"]
        lap_std = stats["lap_std"]
        mean_sat = stats["mean_sat"]

        # 1. Tonality & Exposure
        target_luma_map = {
            "night": 0.22,
            "snow_bright": 0.62,
            "sunset_sunrise": 0.42,
            "overcast_outdoor": 0.46,
            "indoor": 0.45,
            "portrait": 0.48,
            "daylight": 0.48,
        }
        target_luma = target_luma_map.get(vlm["scene_type"], 0.48)

        exp_weight_map = {
            "severely_underexposed": 1.0,
            "underexposed": 0.75,
            "normal": 0.25,
            "overexposed": 0.75,
            "severely_overexposed": 1.0,
        }
        exp_weight = exp_weight_map.get(vlm["exposure"], 0.5)

        luma_diff = target_luma - mean_luma
        brightness = round(clamp(luma_diff * 0.45 * exp_weight, -0.50, 0.50), 3)

        raw_gamma = (target_luma / max(mean_luma, 0.06)) ** (0.55 * exp_weight)
        gamma = round(clamp(raw_gamma, 0.20, 3.00), 3)

        contrast_weight_map = {
            "very_flat_faded": 1.0,
            "low": 0.75,
            "normal": 0.30,
            "high": 0.0,
        }
        c_weight = contrast_weight_map.get(vlm["contrast"], 0.5)
        raw_contrast = 1.0 + ((0.22 - std_luma) * 2.2 * c_weight)
        contrast = round(clamp(raw_contrast, 0.50, 2.00), 3)

        # 2. 6-Color Balance (with semantic safeguards)
        severity_mult = {
            "none": 0.0,
            "mild": 0.45,
            "moderate": 0.80,
            "severe": 1.15,
        }.get(vlm["cast_severity"], 0.0)

        if vlm["color_cast"] == "none" or severity_mult == 0.0:
            bal_cr, bal_mg, bal_yb = 0.0, 0.0, 0.0
        else:
            diff_r = (mean_luma - r_mean) * 2.2 * severity_mult
            diff_g = (mean_luma - g_mean) * 2.2 * severity_mult
            diff_b = (mean_luma - b_mean) * 2.2 * severity_mult

            cast = vlm["color_cast"]
            if cast == "magenta":
                diff_g = max(diff_g, 0.15 * severity_mult)
                diff_r = min(diff_r, -0.05 * severity_mult)
            elif cast == "red":
                diff_r = min(diff_r, -0.15 * severity_mult)
            elif cast == "yellow":
                diff_b = max(diff_b, 0.15 * severity_mult)
            elif cast == "green":
                diff_g = min(diff_g, -0.15 * severity_mult)
            elif cast == "cyan":
                diff_r = max(diff_r, 0.15 * severity_mult)
            elif cast == "blue":
                diff_b = min(diff_b, -0.15 * severity_mult)

            if vlm["sky_or_water_dominant"] and cast not in ("blue", "cyan"):
                diff_b = max(diff_b, 0.0)
                diff_r = min(diff_r, 0.05)

            if vlm["has_skin_tones"]:
                diff_g *= 0.75
                diff_b *= 0.80

            bal_cr = round(clamp(diff_r, -0.80, 1.50), 3)
            bal_mg = round(clamp(diff_g, -0.80, 1.50), 3)
            bal_yb = round(clamp(diff_b, -0.80, 1.50), 3)

        # 3. Noise, Sharpness & Local Contrast
        noise_base = {"low": 1, "medium": 4, "high": 7}.get(vlm["grain_noise"], 2)
        metric_noise = int(round(clamp(lap_std * 45.0, 0, 10)))
        noise_reduction = int(clamp(round((noise_base * 0.7) + (metric_noise * 0.3)), 0, 10))

        sharp_base = {"soft_blurry": 0.9, "normal": 0.4, "sharp": 0.15}.get(vlm["sharpness"], 0.4)
        noise_penalty = 0.6 if noise_reduction >= 6 else 1.0
        skin_sharp_mult = 0.85 if vlm["has_skin_tones"] else 1.0
        edge_sharpening = round(clamp(sharp_base * noise_penalty * skin_sharp_mult, 0.0, 2.5), 3)

        clahe_map = {"very_flat_faded": 1.6, "low": 1.0, "normal": 0.5, "high": 0.0}
        raw_clahe = clahe_map.get(vlm["contrast"], 0.5)
        if vlm["has_skin_tones"]:
            raw_clahe *= 0.70
        local_contrast_clahe = round(clamp(raw_clahe, 0.0, 5.0), 3)

        # 4. Black/White Levels & Global Saturation
        haze_mult = {"none": 0.3, "light": 0.75, "heavy": 1.0}.get(vlm["haze_veil"], 0.5)
        if p01 > 0.02:
            black_level_offset = round(clamp(p01 * 0.85 * haze_mult, -0.30, 0.30), 3)
        elif vlm["exposure"] in ("severely_underexposed", "underexposed"):
            black_level_offset = -0.04
        else:
            black_level_offset = 0.0

        black_threshold_pct = round(
            1.5 if (p01 > 0.05 or vlm["haze_veil"] == "heavy")
            else (0.2 if vlm["scene_type"] == "night" else 1.0),
            2,
        )
        white_threshold_pct = round(
            98.5 if (p99 < 0.90 and vlm["contrast"] == "very_flat_faded")
            else (99.8 if vlm["scene_type"] == "snow_bright" else 99.0),
            2,
        )

        target_sat = 0.36 if vlm["contrast"] == "very_flat_faded" else 0.32
        raw_sat = (target_sat / max(mean_sat, 0.08)) ** 0.5
        if vlm["contrast"] == "very_flat_faded":
            raw_sat = max(raw_sat, 1.15)
        if vlm["has_skin_tones"]:
            raw_sat = min(raw_sat, 1.18)

        global_saturation = round(clamp(raw_sat, 0.0, 2.0), 3)

        # 5. Serialize final parameters to JSON
        final_params = {
            "brightness": brightness,
            "contrast": contrast,
            "gamma": gamma,
            "cyan_red_balance": bal_cr,
            "magenta_green_balance": bal_mg,
            "yellow_blue_balance": bal_yb,
            "noise_reduction": noise_reduction,
            "edge_sharpening": edge_sharpening,
            "local_contrast_clahe": local_contrast_clahe,
            "black_level_offset": black_level_offset,
            "black_threshold_pct": black_threshold_pct,
            "white_threshold_pct": white_threshold_pct,
            "global_saturation": global_saturation,
        }
        return (json.dumps(final_params, indent=2),)


# ==============================================================================
# COMFYUI NODE REGISTRATION
# ==============================================================================

NODE_CLASS_MAPPINGS = {
    "ADN_Image_Processing_Node": Image_Processing_Node,
    "ADN_Image_Optimization_Node": Image_Optimization_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_Image_Processing_Node": "Image Processing (ADN)",
    "ADN_Image_Optimization_Node": "Image Correction Calculator (ADN)",
}
