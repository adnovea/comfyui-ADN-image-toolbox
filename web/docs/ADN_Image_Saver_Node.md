# Image Saver (ADN)

**Node ID:** `ADN_Image_Saver_Node`  
**Category:** `ADN/Image io`

## Overview
**Image Saver (ADN)** (`ADN_Image_Saver_Node`) saves single or batch images to `output/`, `input/`, or `temp/` subfolders in PNG, JPEG, or WebP formats. It embeds ComfyUI workflows along with standardized EXIF, XMP, and PNG metadata, prevents filename overwrites via incremental numbering, and provides a dry-run preview mode with inline UI thumbnails.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `image` | `IMAGE` | Single image or image batch tensor (`[B, H, W, C]`) to save or preview. |
| **Required Input** | `file_name` | `STRING` | Base output filename (default: `"image"`). Existing extensions are stripped automatically. |
| **Required Input** | `output_subfolder` | `COMBO` | Destination directory across `output/`, `input/`, or `temp/` (default: `output/`). |
| **Required Input** | `file_prefix` | `STRING` | Optional prefix prepended to the output filename (default: `""`). |
| **Required Input** | `file_type` | `COMBO` | Output image format: `png`, `jpeg`, or `webp` (default: `jpeg`). |
| **Required Input** | `compression_quality` | `INT` | Encoding quality for JPEG and WebP (default: `95`, range: `50` to `100`). |
| **Required Input** | `enable_save` | `BOOLEAN` | Enables disk writing (`True`) or runs in preview-only dry-run mode (`False`). |
| **Required Input** | `save_workflow` | `BOOLEAN` | Embeds the ComfyUI workflow and prompt into the output file metadata (default: `True`). |
| **Optional Input** | `metadata_json` | `STRING` | Standardized JSON metadata string (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`). |
| **Output** | `file_path` | `STRING` | Full path of the saved file (prefixed with `[NOT SAVED]` when `enable_save` is `False`). |

---

## Parameter Settings

* **`file_name` & `file_prefix`** (Strings):
  * Combine to form `<file_prefix><file_name>.<ext>`. If a file already exists at the destination, an incremental suffix (`_[1]`, `_[2]`, ...) is appended automatically to prevent overwrites.
* **`output_subfolder`** (Dropdown list, default `output/`):
  * Selects the target subfolder inside `ComfyUI/output`, `input`, or `temp`.
* **`file_type`** (`png` / `jpeg` / `webp`, default `jpeg`):
  * **`png`**: Lossless compression with PNG text chunks (`Title`, `Description`, `City`, `Country`, `GPS`, `workflow`) and EXIF.
  * **`jpeg`**: High-quality `4:4:4` subsampling (`subsampling=0`) with binary EXIF and Adobe XMP metadata.
  * **`webp`**: Lossy/near-lossless WebP (`method=4`) with embedded EXIF and XMP packets.
* **`compression_quality`** (Integer, `50`–`100`, default `95`):
  * Controls compression quality for `jpeg` and `webp` outputs (ignored for `png`).
* **`enable_save`** (Boolean toggle, default `True`):
  * **`True` (`ACTIVE (Save to disk)`)**: Writes final files with full metadata to `output_subfolder`.
  * **`False` (`INACTIVE (Preview only)`)**: Generates lightweight temporary previews in `ComfyUI/temp` for UI inspection without writing to disk.
* **`save_workflow`** (Boolean, default `True`):
  * Embeds ComfyUI graph data into PNG text chunks or EXIF `UserComment` (automatically falls back to workflow-only if combined payload exceeds the 64 KB EXIF limit).
