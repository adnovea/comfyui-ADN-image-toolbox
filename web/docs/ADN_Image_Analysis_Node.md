# Image Metrics (ADN)

**Node ID:** `ADN_Image_Analysis_Node`  
**Category:** `ADN/Image analysis`

## Overview
**Image Metrics (ADN)** (`ADN_Image_Analysis_Node`) extracts objective radiometric, tonal, color-channel, sharpness, and saturation statistics from a source image. It outputs these measurements as a structured JSON payload (`metrics_out`) for **Image Correction Calculator (ADN)** (`ADN_Image_Optimization_Node`) alongside a pre-formatted prompt (`ollama_user_prompt`) designed to guide a Vision-Language Model (VLM) in diagnosing scene characteristics and film degradation.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `image` | `IMAGE` | Source RGB image tensor (`[B, H, W, C]`, float32 normalized to `[0.0, 1.0]`). Only the first image in the batch (`image[0]`) is analyzed. |
| **Output** | `metrics_out` | `STRING` | JSON string containing the `raw_stats` object with 9 measured radiometric metrics. |
| **Output** | `ollama_user_prompt` | `STRING` | Structured 3-step text prompt embedding the measured pixel metrics to instruct a VLM (e.g., Ollama) to return a JSON visual diagnostic. |

---

## Parameter Settings & Extracted Metrics

### Node Input Parameters
* **`image`** (`IMAGE`, required):
  * No manual sliders or numeric widgets are required; connect any loaded or rendered `IMAGE` output directly to this port.

### Extracted JSON Metrics (`metrics_out` → `raw_stats`)
* **`mean_luma`** (`float`): Average Rec. 709 perceived luminance (`0.2126 R + 0.7152 G + 0.0722 B`, ideal midtone target around `0.48`).
* **`std_luma`** (`float`): Standard deviation of luminance measuring global tonal contrast (values `< 0.16` indicate a flat or faded image).
* **`p01`** (`float`): 1st percentile luminance floor used to detect atmospheric haze or lifted black veil (values `> 0.04` indicate haze/veil).
* **`p99`** (`float`): 99th percentile luminance ceiling used to detect highlight clipping or compressed whites.
* **`r_mean`, `g_mean`, `b_mean`** (`float`): Mean intensity values for the Red, Green, and Blue channels used to measure color-cast deviations against `mean_luma`.
* **`lap_std`** (`float`): Standard deviation of a 2D Laplacian edge filter used to estimate high-frequency film grain, noise, or sharpness.
* **`mean_sat`** (`float`): Average HSV pixel saturation across the image.
