# Image Processing (ADN)

**Node ID:** `ADN_Image_Processing_Node`  
**Category:** `ADN/Image color`

Restores and enhances image tonality, 6-axis color balance, sharpness, and local contrast.

## Tonality & Exposure
- **brightness** (`-0.50` to `+0.50`, default `0.0`): Globally brightens or darkens the image.
- **contrast** (`0.50` to `2.00`, default `1.0`): Expands or compresses midtone contrast.
- **gamma** (`0.20` to `3.00`, default `1.0`): Adjusts the midtone curve (`> 1.0` brightens).

## 6-Axis Color Balance
- **cyan_red_balance** (`-0.80` to `+1.50`): `(-)` adds Cyan / `(+)` adds Red.
- **magenta_green_balance** (`-0.80` to `+1.50`): `(-)` adds Magenta / `(+)` adds Green.
- **yellow_blue_balance** (`-0.80` to `+1.50`): `(-)` adds Yellow (warm) / `(+)` adds Blue (cool).

## Noise, Sharpness & Local Contrast
- **noise_reduction** (`0` to `10`, default `0`): Reduces JPEG/film grain noise without blurring edges.
- **edge_sharpening** (`0.0` to `2.5`, default `0.0`): Enhances edge acutance via unsharp mask.
- **local_contrast_clahe** (`0.0` to `5.0`, default `0.0`): Smooth adaptive local contrast (`0` = off).

## Levels & Saturation
- **black_level_offset** (`-0.30` to `+0.30`, default `0.0`): Shifts black point (`+` removes haze, `-` lifts shadows).
- **black_threshold_pct / white_threshold_pct** (`0.0` / `100.0`): Auto-stretches black & white percentiles (`%`).
- **global_saturation** (`0.0` to `2.0`, default `1.0`): `< 1.0` softens / `> 1.0` boosts colors.

## Auto Corrections
Applied sequentially at the end of the pipeline (`contrast_auto` ? `level_auto` ? `color_auto`) using a `0.5%` default shadow/highlight clip threshold:
- **level_auto** (`False` / `True`, default `False`): Stretches each R, G, and B channel independently to maximize per-channel tonal range.
- **contrast_auto** (`False` / `True`, default `False`): Stretches overall contrast uniformly across the composite RGB histogram while preserving original hue.
- **color_auto** (`False` / `True`, default `False`): Neutralizes color casts by aligning dark/light targets and snapping midtones to neutral gray.
