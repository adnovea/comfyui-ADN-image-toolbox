# Image Loader (ADN)

**Node ID:** `ADN_Image_Loader_Node`  
**Category:** `ADN/Image io`

## Overview
**Image Loader (ADN)** (`ADN_Image_Loader_Node`) loads a single image from any subfolder inside ComfyUI's `input/`, `output/`, or `temp/` directories. It automatically applies EXIF orientation correction, displays an inline node thumbnail alongside hover previews in the dropdown list, and extracts embedded EXIF, XMP, and PNG metadata into a standardized JSON string.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `sub_folder` | `COMBO` | Target folder path across `input/`, `output/`, or `temp/` (default: `input/`). Dynamically filters the `image_file` dropdown list. |
| **Required Input** | `image_file` | `COMBO` | Image filename to load (supports `.jpg`, `.jpeg`, `.png`, `.tif`, `.tiff`, `.webp` as well as direct UI image upload). |
| **Output** | `image` | `IMAGE` | Loaded RGB image tensor normalized to `[0.0, 1.0]` (`[1, H, W, 3]`) with EXIF orientation automatically transposed. |
| **Output** | `file_name` | `STRING` | Base filename of the loaded image (including its extension). |
| **Output** | `metadata_json` | `STRING` | Standardized JSON string containing extracted metadata (`date`, `title`, `description`, `city`, `country`, `latitude`, `longitude`), or empty if none is found. |

---

## Parameter Settings

* **`sub_folder`** (Dropdown list, default `input/`):
  * Selects the source directory (`input`, `input/<subfolder>`, `output`, `output/<subfolder>`, `temp`, or `temp/<subfolder>`).
  * Changing this value triggers an immediate refresh of the `image_file` dropdown list and updates the inline node preview.
* **`image_file`** (Dropdown list + Upload button):
  * Displays all supported image files located in the selected `sub_folder` (`no_image.jpg` if the folder is empty).
  * Hovering over an entry in the dropdown displays a floating thumbnail preview; clicking **Choose file to upload** imports a local file into ComfyUI.
