# Metadata Builder (ADN)

**Node ID:** `ADN_Image_Metadata_Builder_Node`  
**Category:** `ADN/Image data`

## Overview
A generic utility node that builds or enriches a JSON metadata string by adding or updating a custom key-value pair. Multiple instances of this node can be chained together to construct complete metadata payloads before saving an image with **Image Saver (ADN)**.

## Inputs

### Required

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `metadata_key` | `STRING` | The name of the JSON key to add or update (e.g., `title`, `date`, `city`, `country`, `latitude`, `longitude`, `description`). |
| `metadata_value` | `STRING` | The text value assigned to the key. If empty, no entry is added or modified. |

### Optional

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `metadata_json` | `STRING` | Existing JSON metadata string (e.g., from **Image Loader (ADN)** or another **Metadata Builder (ADN)** node). |

## Outputs

| Output | Type | Description |
| :--- | :--- | :--- |
| `metadata_json` | `STRING` | The updated JSON string containing the merged key-value pairs (or `""` if empty). |

## Behavior & Compatibility
* **Pass-through:** If `metadata_value` (or `metadata_key`) is empty, the input `metadata_json` is returned unchanged.
* **Chaining:** Connect the `metadata_json` output of one node into the `metadata_json` input of the next to stack multiple fields.
* **Supported Keys for EXIF/XMP Embedding:** When connected to **Image Saver (ADN)**, the following standard keys are automatically mapped to EXIF, XMP, and PNG metadata tags:
  * `date` (ISO format recommended, e.g., `2026-12-08T10:30:00`)
  * `title`
  * `description`
  * `city`
  * `country`
  * `latitude` & `longitude` (decimal degrees as strings, e.g., `"48.8566"`, `"2.3522"`)
