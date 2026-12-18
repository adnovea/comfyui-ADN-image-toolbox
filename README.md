# ComfyUI ADN Image Toolbox

A modular suite of 10 custom nodes for **ComfyUI** designed for image loading, tonal and color correction, batch processing, EXIF/IPTC/GPS metadata injection, and real-time remote previewing in an external web browser.

---

## Overview

**ComfyUI ADN Image Toolbox** extends ComfyUI with practical utilities for end-to-end image preparation and asset management:

* **Single & Batch I/O**: Load individual images or traverse directories sequentially while preserving filenames, metadata, and folder structures.
* **Image Correction**: Apply non-destructive exposure, contrast, gamma, saturation, sharpness, and color balance adjustments directly within your workflow.
* **Metadata & Geotagging**: Build structured EXIF/IPTC metadata payloads and resolve geographic coordinates via OpenStreetMap.
* **Remote Web Preview**: Stream generated images in real time to any local or LAN web browser through an embedded HTTP/WebSocket viewer.

<br>

<p align="center">
<img src="./docs/batch%20image%20processing.jpg?raw=true" width="500" />
</p>

*General [workflow](./workflows/ADN_Batch_Image_Processing.json) for old **slide restoration** combining batch loading, image correction, image description, geolocation, metadata tagging, and saving.*

<br>

<p align="center">
<img src="./docs/image%20colorisation.jpg?raw=true" width="500" />
</p>

*General [workflow](./workflows/ADN_Slide_Restoration_Krea.json) for Black & White **photo colorization** combining AI color regeneration with Krea2 Edit, batch loading, image correction, image description, location, metadata tagging, and saving.*

---

## Feature Workflows

### 1. Basic Image Loading & Correction

**Nodes:** `Image Loader (ADN)`, `Image Processing (ADN)`

Load single images from `input`, `output`, or custom directories* with automatic EXIF orientation handling, and perform standard tonal and color adjustments (*brightness, contrast, gamma, saturation, sharpness, and RGB balance*) directly inside ComfyUI.

**use a primitive STRING node to select a not listed folder. Defined folder must be accessible by Comfyui.
<br>

<p align="center">
<img src="./docs/basic%20image%20correction.jpg?raw=true" width="500" />
</p>

---

### 2. Batch Image Processing & Saving

**Nodes:** `Batch Image Loader (ADN)`, `Image Saver (ADN)`

Iterate through folders of images sequentially or in batches, apply consistent processing pipelines across all files, and export results in PNG, JPEG, or WebP formats with customizable naming tokens, subfolder routing, and optional dry-run previewing. 

Image Saver node can also stores the Comfyui workflow into the image file for later drag-drop into the Comfyui interface for retrieving the workflow (*warning: there are some size limitations*).
<br>

<p align="center">
<img src="./docs/batch%20image%20correction.jpg?raw=true" width="500" />
</p>

---

### 3. Automated Image Correction & Restoration

**Nodes:** `Image Correction Calculator (ADN)`, `Image Processing (ADN)`

Fuse objective pixel statistics (*radiometric luminance, percentile levels, RGB balance, Laplacian sharpness, and saturation*) with optional Vision-Language Model (VLM) scene diagnostics to compute 13 clamped restoration parameters in JSON format—covering exposure, 6-axis color balance, CLAHE local contrast, denoising, and black/white clipping thresholds with semantic safeguards for skin tones, sky, and water.

---

### 4. Metadata & Geotagging

**Nodes:** `Metadata Builder (ADN)`, `GetOSM Coordinate (ADN)`

Query OpenStreetMap (`Nominatim`) to retrieve latitude and longitude coordinates from a place name or address, and embed clean EXIF/IPTC tags (author, copyright, description, keywords, and GPS coordinates) directly into saved image files.
<br>

<p align="center">
<img src="./docs/geo%20tagging.jpg?raw=true" width="500" />
</p>

---

### 5. Remote Web Browser Preview

**Nodes:** `Image Web Preview (ADN)`

Start a lightweight HTTP and WebSocket server directly from the node to stream rendered batches to a secondary monitor, tablet, or another workstation on your local network. It includes a responsive, multilingual (*15 languages*) Grid/Fullscreen viewer with interactive zoom and pan, filename captions, and hover metadata inspection.

The node also features a button to open the Image Viewer directly, while allowing users to choose the exposed port and toggle LAN access on or off.
<br>

<p align="center">
<img src="./docs/remote%20display.jpg?raw=true" width="500" />
</p>

* *Ideal for dual-display setups or remote tablet, this node allows real-time monitoring of image generation outputs*.

  <br>

---

### 6. Workflow Utilities

**Nodes:** `Delay (ADN)`

Pause workflow execution for a configurable duration (`0.0` to `99.0` seconds) before passing any connected data type (`*`) through to downstream nodes. The node checks for ComfyUI interruption requests every `0.1` seconds so active runs remain responsive to cancellation, and forces re-evaluation on every workflow execution.

---

## Node Reference

| Node Name                             | Category        | Description                                                                                              |
|:------------------------------------- |:--------------- |:-------------------------------------------------------------------------------------------------------- |
| **Image Loader (ADN)**                | `ADN/io`        | Loads a single image from disk and extracts its embedded metadata.                                       |
| **Batch Image Loader (ADN)**          | `ADN/io`        | Iterates over image directories with filtering, sorting, and index tracking.                             |
| **Image Saver (ADN)**                 | `ADN/io`        | Saves images with dynamic path templates, format options, and metadata injection.                        |
| **Image Processing (ADN)**            | `ADN/color`     | Adjusts exposure, contrast, saturation, sharpness, and color channels.                                   |
| **Image Correction Calculator (ADN)** | `ADN/color`     | Computes 13 clamped restoration parameters (JSON) from pixel metrics and optional VLM scene diagnostics. |
| **Metadata Builder (ADN)**            | `ADN/data`      | Assembles EXIF, IPTC, and GPS dictionaries for downstream export nodes.                                  |
| **GetOSM Coordinate (ADN)**           | `ADN/data`      | Geocodes location strings into GPS coordinates using OpenStreetMap.                                      |
| **Image Web Preview (ADN)**           | `ADN/web`       | Broadcasts live JPEG previews over WebSocket to a standalone web viewer.                                 |
| **Delay (ADN)**                       | `ADN/Utilities` | Pauses workflow execution (`0.0`–`99.0` s) on any data type while supporting ComfyUI cancellation.       |

---

## Installation

### Via ComfyUI-Manager (Recommended)

1. Open **ComfyUI-Manager** from the main ComfyUI menu.
2. Click **Install via Git URL** (*if enabled in your Manager configuration*).
3. Paste `https://github.com/adnovea/comfyui-ADN-image-toolbox`, install it, and restart ComfyUI.

### Manual Installation

1. Navigate to your ComfyUI `custom_nodes` directory:
   ```bash
   cd ComfyUI/custom_nodes
   ```
2. Clone this repository:
   ```bash
   git clone https://github.com/adnovea/comfyui-ADN-image-toolbox
   ```
3. Install Python dependencies (*if any are listed in `requirements.txt` but currently not required*):
   ```bash
   cd comfyui-ADN-image-toolbox
   pip install -r requirements.txt
   ```
4. Restart ComfyUI.

---

## Repository Structure

```text
+-- __init__.py            # Node mappings and WEB_DIRECTORY registration
+-- image_analysis.py      # Image analysis nodes
+-- image_io.py            # Image load/Save nodes
+-- image_processing.py    # Image processing nodess
+-- image_websocket.py     # Remote web display node
+-- osm_locator.py         # Geo tagging node
+-- utilities.py           # Utility nodes
+-- README.md              # This file
+-- pyproject.toml         # Comfy Registry metadata
+-- requirements.txt       # Python package dependencies
+-- docs/                  # Workflow screenshots and documentation
+-- web/                   # ComfyUI frontend extensions (node buttons & UI hooks)
+-- web_viewer/            # Standalone HTML/JS/CSS viewer & i18n locale files
+-- workflows/             # JSON workflow examples
```

---

## License

This project is released under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).
