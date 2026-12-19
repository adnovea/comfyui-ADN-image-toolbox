# Audio Web Preview (ADN)

**Node ID:** `ADN_Audio_Web_Preview_Node`  
**Category:** `ADN/Media web`

## Overview
The **Audio Web Preview (ADN)** node encodes ComfyUI `AUDIO` tensors directly in RAM (as lossless `FLAC` or 16-bit PCM `WAV`) and streams them in real time over WebSocket to the unified external **Media Viewer ADN** in a web browser. It shares the same multi-port server architecture as `Image Web Preview (ADN)`, providing HTML5 audio playback controls, duration/sample-rate/channel badges, filename captions, and hover metadata inspection without saving files to disk.

---

## Parameters

### Required Inputs
* **`audio`** (`AUDIO`) : The ComfyUI audio dictionary (`waveform` tensor and `sample_rate`) to encode in RAM and broadcast live to the external media web viewer.
* **`port`** (`INT` — default: `8101`, min: `1024`, max: `65535`) : The local TCP port used by the HTTP/WebSocket server (accessible at `http://<server-ip>:<port>`). When set to the same port as `Image Web Preview (ADN)`, both images and audio stream into the same viewer session.
* **`format`** (`COMBO` — `"flac"` or `"wav"`, default: `"flac"`) : The in-memory audio encoding format (`FLAC` via `soundfile` for compact lossless streaming, with automatic fallback to built-in 16-bit PCM `WAV`).
* **`allow_lan`** (`BOOLEAN` — default: `True`) : Enables access to the media web viewer from other devices on the local network (`0.0.0.0`). When disabled (`False`), access is restricted to the local machine only (`127.0.0.1`).

### Optional Inputs
* **`file_name`** (`STRING`, forceInput) : The filename (or list of filenames for batches) displayed beneath the audio card in **Grid** mode and in the toolbar in **Fullscreen** mode. Left hidden if empty.
* **`metadata_json`** (`STRING`, forceInput) : Optional JSON metadata dictionary (or list of JSON strings) displayed in a hover tooltip after 1 second in **Grid** mode.

---

## Quick Usage
1. Set the desired **`port`** (e.g., `8101`) and click the **Show media in browser** button on the node (or open `http://<server-ip>:8101` manually).
2. Connect any `AUDIO` output in your workflow to the **`audio`** input (and optionally link **`file_name`** and **`metadata_json`**).
3. On each execution, the encoded audio stream, duration/sample-rate info, and metadata are immediately pushed to **Media Viewer ADN** for instant browser playback.
