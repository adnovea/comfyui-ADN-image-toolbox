# Batch Image Loader (ADN)

**Node ID:** `ADN_Image_Loader_Batch_Node`  
**Category:** `ADN/Image io`

## Overview
**Batch Image Loader (ADN)** (`ADN_Image_Loader_Batch_Node`) sequentially loads images one by one from a selected subfolder inside ComfyUI's `input/`, `output/`, or `temp/` directories using 1-based indexing. It supports both single-image testing and automatic workflow chaining across a full or count-limited batch, while displaying live thumbnail previews and extracting embedded EXIF, XMP, and PNG metadata.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `sub_folder` | `COMBO` | Source folder path across `input/`, `output/`, or `temp/` (default: `input/`). |
| **Required Input** | `process_batch` | `BOOLEAN` | Toggles between single-image **TEST** mode (`False`) and automatic **BATCH** chaining (`True`). |
| **Required Input** | `image_start` | `INT` | 1-based starting index of the image to load (default: `1`, range: `1` to `999999`). |
| **Required Input** | `image_number` | `INT` | Maximum number of images to process in batch mode (default: `-1` for all remaining images, range: `-1` to `999999`). |
| **Output** | `image` | `IMAGE` | Loaded RGB image tensor normalized to `[0.0, 1.0]` (`[1, H, W, 3]`) with automatic EXIF orientation transpose. |
| **Output** | `file_name` | `STRING` | Filename of the currently loaded image (including extension). |
| **Output** | `metadata_json` | `STRING` | Standardized JSON string containing extracted metadata (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`). |
| **Output** | `switch` | `BOOLEAN` | Returns `True` while running in batch mode, or `False` in test mode / once the batch limit is reached. |

---

## Parameter Settings

* **`sub_folder`** (Dropdown list, default `input/`):
  * Selects the folder containing the sorted image sequence (`.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`, `.webp`).
* **`process_batch`** (Boolean toggle, default `False`):
  * **`False` (`TEST (1 image by index)`)**: Loads only the single image at `image_start` without queuing subsequent runs.
  * **`True` (`BATCH (Auto-chain)`)**: Automatically enqueues the next image in ComfyUI's execution queue until `image_number` or the end of the folder is reached.
* **`image_start`** (Integer, default `1`, min `1`):
  * 1-based position of the first image to load (`1` = first file in alphabetical order). Scrubbing this value updates the inline node preview in real time.
* **`image_number`** (Integer, default `-1`, min `-1`):
  * **`-1`**: Processes every image from `image_start` through the end of the folder.
  * **`N > 0`**: Stops after processing `N` images starting from `image_start`.
  * **`0`**: Skips processing immediately and outputs `switch = False`.
