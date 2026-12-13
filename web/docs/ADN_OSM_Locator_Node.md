# Get OSM coordinates (ADN)

**Node ID:** `ADN_OSM_Locator_Node`  
**Category:** `ADN/Image data`

## Overview
**Get OSM coordinates (ADN)** (`ADN_OSM_Locator_Node`) queries the OpenStreetMap Nominatim geocoding API to resolve a landmark, city, or street address into decimal GPS coordinates (`latitude`, `longitude`) along with the full formatted `address` and standardized English `city` and `country` names. It caches results in memory and injects them directly into a standardized `metadata_json` payload.

---

## Inputs & Outputs

| Direction | Port Name | Type | Description |
| :--- | :--- | :--- | :--- |
| **Required Input** | `city_or_address` | `STRING` | Place name, landmark, city, or full address to geocode (e.g., `"Oranjestad, Aruba"`). |
| **Required Input** | `overwrite_location` | `BOOLEAN` | Overwrites existing `address`, `city`, and `country` fields in `metadata_json` when `True` (default: `True`). |
| **Required Input** | `user_agent` | `STRING` | Descriptive HTTP `User-Agent` header required by OpenStreetMap Nominatim's usage policy. |
| **Optional Input** | `metadata_json` | `STRING` | Existing JSON metadata string to enrich with resolved GPS and location fields. |
| **Output** | `metadata_json` | `STRING` | Updated JSON metadata string containing `latitude`, `longitude`, `address`, `city`, and `country`. |
| **Output** | `address` | `STRING` | Full formatted street/place address (`display_name` or structured street, postcode, city, and country). |
| **Output** | `city` | `STRING` | Resolved locality name (`city`, `town`, `village`, `municipality`, or `county`). |
| **Output** | `country` | `STRING` | Resolved country name in English. |
| **Output** | `latitude` | `STRING` | Resolved latitude rounded to 6 decimal places (empty string if lookup fails). |
| **Output** | `longitude` | `STRING` | Resolved longitude rounded to 6 decimal places (empty string if lookup fails). |

---

## Parameter Settings

* **`city_or_address`** (String):
  * Search query sent to Nominatim (`format=jsonv2`, `addressdetails=1`, `limit=1`, `Accept-Language: en`). Identical queries are cached in memory during the ComfyUI session to avoid redundant network calls.
* **`overwrite_location`** (Boolean, default `True`):
  * **`True`**: Always updates `address`, `city`, and `country` in `metadata_json` with the geocoded values.
  * **`False`**: Only populates `address`, `city`, and `country` if those keys are missing or empty in the incoming `metadata_json` (GPS coordinates are still updated).
* **`user_agent`** (String, default `"ComfyUI/1.2 (EXIF Geotagging Node)"`):
  * Custom identifier sent in the HTTP request header. Customize this with a unique application name or contact address if Nominatim rate-limits or blocks generic user agents.
