# Custom Nodes for ComfyUI
# AdNovea (ADN)

These nodes are developed by ADN to provide advanced features for image loading, saving, metadata management, and restoration.

---

## Categories

### IMAGE
* **Image Loader (ADN)** : Loads a single image with subfolder selection and thumbnail preview.
* **Batch Image Loader (ADN)** : Sequentially loads an entire folder (image by image) with an index-based TEST mode.
* **Image Saver (ADN)** : Saves images with subfolder management, filename prefix, metadata embedding, and JPEG/TIFF quality control.

### IMAGE / Color
* **Image Correction Calculator (ADN)** : Optimizes and calculates image correction parameters using an Ollama VLM.
* **Image Restoration (ADN)** : Restores old slides and photographs using calculated image parameters.

### IMAGE / Analysis
* **Image Metrics (ADN)** : Computes key image metrics: brightness, contrast, gamma, color balance, offset, thresholds, and saturation.

### IMAGE / Data
* **EXIF Metadata (ADN)** : Provides date, title, city, and GPS coordinates as EXIF/XMP metadata for image saving.
* **Get OSM coordinates (ADN)** : Retrieves geographic coordinates (latitude/longitude) for a location using OpenStreetMap (OSM).

### IMAGE / Web
* **Image Web Preview (ADN)** : Streams and displays generated images in real time in a standard web browser.

---

## Installation

1. Copy the **comfyui-ADN-tools** folder into your ComfyUI **custom\_nodes** directory.
2. Restart ComfyUI.
3. Refresh your browser (`CTRL + F5`).
4. Search for **(ADN)** in the ComfyUI node menu.

---

## Usage

* View the built-in documentation for each node by clicking its **Info** (`i`) icon.
