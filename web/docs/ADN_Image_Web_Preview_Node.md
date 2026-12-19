# Image Web Preview (ADN)

**Node ID:** `ADN_Image_Web_Preview_Node`  
**Category:** `ADN/Media web`

## Overview
The **Image Web Preview (ADN)** node runs a lightweight, built-in HTTP and WebSocket server inside ComfyUI to stream generated images in real time to the unified external **Media Viewer ADN** in a web browser (such as a second monitor, tablet, or local network device). It encodes image tensors directly in RAM as JPEG and supports Grid and Fullscreen modes, interactive zoom/pan, live filename display, and hover metadata inspection without saving permanent files.

---

## Parameters

### Required Inputs
* **`images`** (`IMAGE`) : The image batch (tensor) to encode as JPEG in RAM and broadcast live to the external media web viewer.
* **`port`** (`INT` — default: `8101`, min: `1024`, max: `65535`) : The local TCP port used by the HTTP/WebSocket server (accessible at `http://<server-ip>:<port>`). Can be shared with `Audio Web Preview (ADN)` on the same port.
* **`quality`** (`INT` — default: `85`, min: `10`, max: `100`) : The JPEG compression quality applied before streaming over WebSocket. Higher values preserve image detail; lower values reduce bandwidth and latency.
* **`allow_lan`** (`BOOLEAN` — default: `True`) : Enables access to the media web viewer from other devices on the local network (`0.0.0.0`). When disabled (`False`), access is restricted to the local machine only (`127.0.0.1`).

### Optional Inputs
* **`file_name`** (`STRING`, forceInput) : The filename (or list of filenames for batches) displayed beneath the thumbnail in **Grid** mode and to the right of the zoom indicator in **Fullscreen** mode. Left hidden if empty.
* **`metadata_json`** (`STRING`, forceInput) : Optional JSON metadata dictionary (or list of JSON strings) displayed in a hover tooltip after 1 second in **Grid** mode.

---

## Quick Usage
1. Set the desired **`port`** (e.g., `8101`) and click the **Show media in browser** button on the node (or open `http://<server-ip>:8101` manually).
2. Connect any `IMAGE` output in your workflow to the **`images`** input (and optionally link **`file_name`** and **`metadata_json`**).
3. On each execution, the image batch, filenames, and metadata are immediately pushed to the connected **Media Viewer ADN** via WebSocket.
