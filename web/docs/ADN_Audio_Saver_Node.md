# Audio Saver (ADN)

**Node ID:** `ADN_Audio_Saver_Node`  
**Category:** `ADN/Audio io`

## Overview
**Audio Saver (ADN)** (`ADN_Audio_Saver_Node`) is a unified audio exporter supporting `WAV`, `FLAC`, `OGG` (Opus/Vorbis), and `MP3` formats across ComfyUI's `output`, `input`, and `temp` subfolders. It provides an inline UI audio player, a non-destructive dry-run preview toggle, automatic filename collision handling, ComfyUI workflow/prompt embedding (for drag-and-drop workflow restoration), and standard/custom JSON metadata injection.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `audio` | `AUDIO` | ComfyUI audio dictionary (`waveform` tensor and `sample_rate`) to encode and save. |
| **Required Input** | `file_name` | `STRING` | Base output filename (default: `"audio"`; any existing extension is replaced by `file_type`). |
| **Required Input** | `output_subfolder` | `COMBO` | Destination subfolder inside ComfyUI's `output`, `input`, or `temp` directories (default: `"output"`). |
| **Required Input** | `file_prefix` | `STRING` | Optional prefix prepended to `file_name` (default: `""`). |
| **Required Input** | `file_type` | `COMBO` | Output audio container/codec: `wav`, `flac`, `ogg`, or `mp3` (default: `"flac"`). |
| **Required Input** | `compression_quality` | `INT` | Compression quality level from `1` to `10` (default: `8`), mapped to `64–320 kbps` for OGG and MP3. |
| **Required Input** | `enable_save` | `BOOLEAN` | Toggles disk saving (`True`) versus dry-run preview mode (`False`) (default: `True`). |
| **Required Input** | `save_workflow` | `BOOLEAN` | Embeds ComfyUI `prompt` and `workflow` metadata into the saved audio file when `True` (default: `True`). |
| **Optional Input** | `metadata_json` | `STRING` | JSON metadata string whose keys are mapped to standard audio tags (`title`, `artist`, `date`, `country`, `genre`) and custom tags. |
| **Output** | `file_path` | `STRING` | Full path of the saved file (or first file in a batch), prefixed with `[NOT SAVED] ` when `enable_save` is `False`. |

---

## Parameter Settings

* **`file_name` & `file_prefix`** (String):
  * Combined as `{file_prefix}{file_name}.{file_type}`. Batch outputs append `_0`, `_1`, etc., and existing files are preserved by appending an incremental `_[1]`, `_[2]` suffix.
* **`file_type`** (Dropdown, default `"flac"`):
  * **`wav`**: Uncompressed 16-bit PCM with an appended RIFF `id3 ` chunk for metadata and workflow tags.
  * **`flac`**: Lossless native PyAV FLAC encoding with Vorbis comments.
  * **`ogg`**: Encoded via PyAV `libopus` (resampling to 48 kHz if required) with fallback to native `vorbis`.
  * **`mp3`**: Encoded via `soundfile` with ID3v2.3 tag injection, falling back automatically to `FFmpeg` (`libmp3lame`) if needed.
* **`compression_quality`** (Integer `1–10`, default `8`):
  * Scales bitrate linearly from `64 kbps` (quality `1`) to `320 kbps` (quality `10`) for lossy formats (`ogg` and `mp3`).
* **`enable_save`** (Boolean, default `True`):
  * **`True` (`ACTIVE`)**: Writes the final audio file(s) to `output_subfolder` and displays them in the inline UI player.
  * **`False` (`INACTIVE`)**: Runs in dry-run mode—writes temporary `.flac` preview files to `ComfyUI/temp` for UI playback without writing to the target directory.
* **`save_workflow`** (Boolean, default `True`):
  * Embeds serialized ComfyUI `prompt` and `workflow` tags into the audio container (respected unless ComfyUI is launched with `--disable-metadata`).
