# Delay (ADN)

**Node ID:** `ADN_Delay_Node`  
**Category:** `ADN/Utils`

## Overview
A pass-through utility node that pauses workflow execution for a configurable duration (`0` to `99` seconds) before forwarding any input data unchanged. It is particularly useful for rate-limiting external API requests (such as OpenStreetMap/Nominatim queries) or pacing sequential batch workflows.

## Inputs

### Required

| Parameter | Type | Default | Range | Description |
| :--- | :--- | :--- | :--- | :--- |
| `any_input` | `*` (Any) | — | — | Any data type (`IMAGE`, `STRING`, `LATENT`, `INT`, etc.) to hold and pass through after the delay. |
| `delay_seconds` | `FLOAT` | `1.0` | `0.0` – `99.0` | Duration to pause execution in seconds (step: `0.1` s). |

## Outputs

| Output | Type | Description |
| :--- | :--- | :--- |
| `any_output` | `*` (Any) | The exact input data forwarded unchanged once the delay completes. |

## Behavior & Features
* **Universal Pass-Through:** Connects to any socket type without altering the underlying data.
* **Responsive Cancellation:** Checks ComfyUI's interruption flag every `0.1` seconds so clicking **Cancel** immediately aborts the wait instead of freezing the queue.
* **Always Evaluates:** Uses `IS_CHANGED` so the delay is consistently applied on every execution run.
