# Audio Loader (ADN)

**Node ID:** `ADN_Audio_Loader_Node`  
**Category:** `ADN/Audio io`

## Overview
**Audio Loader (ADN)** (`ADN_Audio_Loader_Node`) loads a single audio file (`.wav`, `.flac`, `.ogg`, `.mp3`) from subfolders inside ComfyUI's `input`, `output`, or `temp` directories. It decodes the waveform using `soundfile` (with automatic `torchaudio` and `FFmpeg` fallbacks), computes exact duration and sample rate, and extracts embedded container/ID3v2 metadata tags into a standardized `metadata_json` payload.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `sub_folder` | `COMBO` | Target subfolder inside ComfyUI's `input`, `output`, or `temp` directories (default: `"input"`). |
| **Required Input** | `audio_file` | `COMBO` | Audio file to load (supports direct UI upload and dynamic subfolder file listing). |
| **Output** | `audio` | `AUDIO` | Decoded ComfyUI audio dictionary containing the float32 `waveform` tensor `[1, C, T]` and `sample_rate`. |
| **Output** | `metadata_json` | `STRING` | Extracted metadata tags normalized to the ADN JSON schema (`title`, `author`, `date`, `country`, `style`, and custom keys). |
| **Output** | `file_name` | `STRING` | Base filename (including extension) of the loaded audio file. |
| **Output** | `duration_sec` | `FLOAT` | Audio duration in seconds, rounded to 3 decimal places. |
| **Output** | `sample_rate` | `INT` | Audio sample rate in Hz. |

---

## Parameter Settings

* **`sub_folder`** (Dropdown):
  * Lists all non-hidden subdirectories across `ComfyUI/input`, `ComfyUI/output`, and `ComfyUI/temp`. Selecting a folder dynamically filters the available files via `/adn/list_audio`.
* **`audio_file`** (Dropdown / Upload):
  * Selects a `.wav`, `.flac`, `.ogg`, or `.mp3` file from the chosen subfolder, or accepts newly uploaded audio files directly in the ComfyUI interface.
