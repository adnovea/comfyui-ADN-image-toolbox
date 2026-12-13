"""
================================================================================
Module Name   : Image Metrics Extraction (ADN)
Author        : ADN
Version       : 1.3.2
Date          : December 2026
Environment   : ComfyUI (Custom Node)
Dependencies  : json, torch

Description :
    Image_Analysis_Node: Extracts radiometric statistics from the source image
    as JSON and generates the structured prompt for the Vision-Language Model
    (VLM).
================================================================================
"""

import json
import torch
import torch.nn.functional as F


# ==============================================================================
# PRE-EXTRACTION OF METRICS FOR AI IMAGE ANALYSIS
# ==============================================================================

class Image_Analysis_Node:
    """
    Extracts radiometric statistics from the source image, outputting them
    as JSON alongside the structured prompt for the Vision-Language Model (VLM).
    """

    DESCRIPTION = "Extracts radiometric statistics and quality metrics (luminance, RGB channel averages, dynamic range, saturation, and   sharpness) as JSON."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
            }
        }

    RETURN_TYPES = ("STRING", "STRING")
    RETURN_NAMES = ("metrics_out", "ollama_user_prompt")
    FUNCTION = "extract_metrics"
    CATEGORY = "ADN/Image analysis"

    def extract_metrics(self, image):
        # Extract the first image tensor from the batch [H, W, C], float32 in [0.0, 1.0]
        img = image[0].float()
        r, g, b = img[..., 0], img[..., 1], img[..., 2]

        # Compute Rec. 709 perceived luminance and global tonal distribution
        luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
        mean_luma = torch.mean(luma).item()
        std_luma = torch.std(luma).item()

        # Compute 1st and 99th percentiles to detect black floor haze and highlight clipping
        p01 = torch.quantile(luma, 0.01).item()
        p99 = torch.quantile(luma, 0.99).item()

        # Compute individual RGB channel averages and their deviation from neutral luminance
        r_mean = torch.mean(r).item()
        g_mean = torch.mean(g).item()
        b_mean = torch.mean(b).item()

        dev_r = r_mean - mean_luma
        dev_g = g_mean - mean_luma
        dev_b = b_mean - mean_luma

        # Compute 2D Laplacian spatial variance for noise/sharpness metrics
        luma_4d = luma.unsqueeze(0).unsqueeze(0)
        laplacian_kernel = torch.tensor(
            [[[[0.0, 1.0, 0.0], [1.0, -4.0, 1.0], [0.0, 1.0, 0.0]]]],
            device=img.device,
            dtype=torch.float32,
        )
        edges = F.conv2d(luma_4d, laplacian_kernel, padding=1)
        lap_std = torch.std(edges).item()

        # Compute mean HSV saturation across the image
        max_c, _ = torch.max(img, dim=-1)
        min_c, _ = torch.min(img, dim=-1)
        sat = torch.where(max_c > 0, (max_c - min_c) / (max_c + 1e-6), torch.zeros_like(max_c))
        mean_sat = torch.mean(sat).item()

        # Package raw radiometric stats into JSON
        metrics_payload = {
            "raw_stats": {
                "mean_luma": mean_luma,
                "std_luma": std_luma,
                "p01": p01,
                "p99": p99,
                "r_mean": r_mean,
                "g_mean": g_mean,
                "b_mean": b_mean,
                "lap_std": lap_std,
                "mean_sat": mean_sat,
            }
        }
        metrics_out = json.dumps(metrics_payload, indent=2)

        # Force visual scene identification FIRST before evaluating numeric luminance metrics
        prompt = (
            "Step 1 (Visual Inspection): Identify the main subject and setting in 'visual_subject' and determine 'environment' (outdoor vs indoor) strictly from visual cues (sky, horizon, tarmac, aircraft, buildings, or enclosed room walls). Do NOT assume 'indoor' because of dark ground or shadows.\n\n"
            "Step 2 (Radiometric Evaluation): Use these exact measured pixel metrics alongside your visual inspection:\n"
            f"- Mean Luminance: {mean_luma:.3f} (ideal midtone ~0.48), Contrast (std): {std_luma:.3f} (flat if <0.16)\n"
            f"- Black Floor (P01): {p01:.3f} (veiled/hazy if >0.04), White Ceiling (P99): {p99:.3f}\n"
            f"- Channel Means: R={r_mean:.3f} ({dev_r:+.3f}), G={g_mean:.3f} ({dev_g:+.3f}), B={b_mean:.3f} ({dev_b:+.3f})\n\n"
            "Step 3 (Diagnosis): Distinguish true film dye degradation/color cast from legitimate scene elements (such as blue sky, green foliage, dark asphalt tarmac, or sunset). Detect if human skin tones or dominant sky/water areas are present. Output strictly valid JSON."
        )
        return (metrics_out, prompt)


# ==============================================================================
# COMFYUI NODE REGISTRATION
# ==============================================================================

NODE_CLASS_MAPPINGS = {
    "ADN_Image_Analysis_Node": Image_Analysis_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_Image_Analysis_Node": "Image Metrics (ADN)",
}
