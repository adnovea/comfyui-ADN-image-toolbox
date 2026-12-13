

 A FAIRE : Verifier les CATAGORY et ajouter le ADN_Delay_Node



# ComfyUI ADN Image Toolbox

A modular suite of 10 custom nodes for **ComfyUI** designed for image loading, tonal and color correction, batch processing, EXIF/IPTC/GPS metadata injection, and real-time remote previewing in an external web browser.

---

## Overview

**ComfyUI ADN Image Toolbox** extends ComfyUI with practical utilities for end-to-end image preparation and asset management:

* **Single & Batch I/O**: Load individual images or traverse directories sequentially while preserving filenames, metadata, and folder structures.
* **Image Correction**: Apply non-destructive exposure, contrast, gamma, saturation, sharpness, and color balance adjustments directly within your workflow.
* **Metadata & Geotagging**: Build structured EXIF/IPTC metadata payloads and resolve geographic coordinates via OpenStreetMap.
* **Remote Web Preview**: Stream generated images in real time to any local or LAN web browser through an embedded HTTP/WebSocket viewer.

![batch image processing.jpg](https://github.com/adnovea/comfyui-ADN-image-toolbox/blob/main/docs/batch%20image%20processing.jpg?raw=true)
*General workflow combining batch loading, image correction, metadata tagging, and saving.*

---

## Feature Workflows

### 1. Basic Image Loading & Correction
**Nodes:** `Image Loader (ADN)`, `Image Processing (ADN)`

Load single images from `input`, `output`, or custom directories* with automatic EXIF orientation handling, and perform standard tonal and color adjustments (brightness, contrast, gamma, saturation, sharpness, and RGB balance) directly inside ComfyUI.

* `use a primitive STRING node to select a folder not in the list. Defined folder must be accessible by Comfyui.`

![basic image correction.jpg](https://github.com/adnovea/comfyui-ADN-image-toolbox/blob/main/docs/basic%20image%20correction.jpg?raw=true)

---

### 2. Batch Image Processing & Saving
**Nodes:** `Batch Image Loader (ADN)`, `Image Saver (ADN)`

Iterate through folders of images sequentially or in batches, apply consistent processing pipelines across all files, and export results in PNG, JPEG, or WebP formats with customizable naming tokens, subfolder routing, and optional dry-run previewing.

![batch image correction.jpg](https://github.com/adnovea/comfyui-ADN-image-toolbox/blob/main/docs/batch%20image%20correction.jpg?raw=true)

---

### 3. Metadata & Geotagging
**Nodes:** `Metadata Builder (ADN)`, `GetOSM Coordinate (ADN)`

Query OpenStreetMap (`Nominatim`) to retrieve latitude and longitude coordinates from a place name or address, and embed clean EXIF/IPTC tags (author, copyright, description, keywords, and GPS coordinates) directly into saved image files.

![geo tagging.jpg](https://github.com/adnovea/comfyui-ADN-image-toolbox/blob/main/docs/geo%20tagging.jpg?raw=true)

---

### 4. Remote Web Browser Preview
**Nodes:** `Image Web Preview (ADN)`

Start a lightweight HTTP and WebSocket server directly from the node to stream rendered batches to a secondary monitor, tablet, or another workstation on your local network. Includes a responsive multilingual Grid/Fullscreen viewer, interactive zoom and pan, filename captions, and hover metadata inspection.


![remote display.jpg](https://github.com/adnovea/comfyui-ADN-image-toolbox/blob/main/docs/remote%20display.jpg?raw=true)

---

## Node Reference

| Node Name | Category | Description |
| :--- | :--- | :--- |
| **Image Loader (ADN)** | `ADN/io` | Loads a single image with EXIF auto-rotation and extracts embedded metadata. |
| **Batch Image Loader (ADN)** | `ADN/IO` | Iterates over image directories with filtering, sorting, and index tracking. |
| **Image Saver (ADN)** | `ADN/IO` | Saves images with dynamic path templates, format options, and metadata injection. |
| **Image Processing (ADN)** | `ADN/Image` | Adjusts exposure, contrast, saturation, sharpness, and color channels. |
| **Metadata Builder (ADN)** | `ADN/Metadata` | Assembles EXIF, IPTC, and GPS dictionaries for downstream export nodes. |
| **GetOSM Coordinate (ADN)** | `ADN/Metadata` | Geocodes location strings into GPS coordinates using OpenStreetMap. |
| **Image Web Preview (ADN)** | `ADN/Image web` | Broadcasts live JPEG previews over WebSocket to a standalone web viewer. |

---

## Installation

### Via ComfyUI-Manager (Recommended)
1. Open **ComfyUI-Manager** from the main ComfyUI menu.
2. Click **Install Custom Nodes** (or **Install via Git URL** if enabled in your Manager configuration).
3. Search for **`comfyui-ADN-image-toolbox`** or paste `https://github.com`, install it, and restart ComfyUI.

### Manual Installation
1. Navigate to your ComfyUI `custom_nodes` directory:
   ```bash
   cd ComfyUI/custom_nodes
   ```
2. Clone this repository:
   ```bash
   git clone https://github.com
   ```
3. Install Python dependencies (if any are listed in `requirements.txt`):
   ```bash
   cd comfyui-ADN-image-toolbox
   pip install -r requirements.txt
   ```
4. Restart ComfyUI.

---

## Repository Structure

```text
+-- __init__.py          # Node mappings and WEB_DIRECTORY registration
+-- pyproject.toml       # Comfy Registry metadata
+-- requirements.txt     # Python package dependencies
+-- web/                 # ComfyUI frontend extensions (node buttons & UI hooks)
+-- web_viewer/          # Standalone HTML/JS/CSS viewer & i18n locale files
+-- docs/                # Workflow screenshots and documentation
```

---

## License

This project is released under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).
