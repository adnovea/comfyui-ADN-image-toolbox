# Web Image Preview (ADN)

**Node ID:** `ADN_Image_Web_Preview_Node`  
**Category:** `ADN/Image web`

## Overview
The **Web Image Preview (ADN)** node runs a lightweight, built-in HTTP and WebSocket server inside ComfyUI to stream generated images in real time to an external web browser (such as a second monitor, tablet, or local network device). It provides a responsive external viewer supporting Grid and Fullscreen modes, interactive zoom/pan, and live filename display without cluttering the ComfyUI canvas.

---

## Parameters

### Required Inputs
* **`images`** (`IMAGE`) : The image batch (tensor) to encode as JPEG and broadcast live to the web viewer.
* **`port`** (`INT` — default: `8101`, min: `1024`, max: `65535`) : The local TCP port used by the HTTP/WebSocket server (accessible at `http://<server-ip>:<port>`).
* **`qualite_jpeg`** (`INT` — default: `90`, min: `10`, max: `100`) : The JPEG compression quality applied before streaming over WebSocket. Higher values preserve image detail; lower values reduce bandwidth and latency.
* **`allow_lan`** (`BOOLEAN` — default: `True`) : Enables access to the web viewer from other devices on the local network (`0.0.0.0`). When disabled (`False`), access is restricted to the local machine only (`127.0.0.1`).

### Optional Inputs
* **`nom_fichier`** (`STRING` — default: `""`) : The filename (with or without extension) displayed beneath the thumbnail in **Grid** mode and to the right of the zoom indicator in **Fullscreen** mode. Left hidden if empty.

---

## Quick Usage
1. Set the desired **`port`** (e.g., `8101`) and open the corresponding URL in your web browser.
2. Connect any `IMAGE` output in your workflow to the **`images`** input.
3. On each execution, the image and its **`nom_fichier`** are immediately pushed to the connected browser via WebSocket.
