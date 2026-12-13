# ==============================================================================
# Module Name   : geo_coords.py
# Author        : ADN
# Version       : 1.2.0
# Date          : December 11 2026
# Environment   : ComfyUI (Custom Nodes)
# Dependencies  : urllib.request, urllib.parse, json
#
# Description :
#   ComfyUI custom node to query geographic coordinates (latitude, longitude,
#   full address, locality name, and country) from a site name, landmark, or
#   address using the OpenStreetMap Nominatim API, and inject them into
#   standardized EXIF JSON.
# ==============================================================================

import json             # JSON parsing and serialization for API responses and EXIF metadata
import urllib.parse     # URL query parameter encoding for Nominatim requests
import urllib.request   # HTTP GET requests to OpenStreetMap Nominatim geocoding service

# In-memory cache to avoid redundant network requests for identical queries
_GEOCODE_CACHE = {}

DEFAULT_USER_AGENT = "ComfyUI/1.2 (EXIF Geotagging Node)"


# ==============================================================================
# HELPER FUNCTIONS FOR GEOCODING
# ==============================================================================
def _query_nominatim(place_query, user_agent=DEFAULT_USER_AGENT):
    """Query OpenStreetMap Nominatim API and return (lat_str, lon_str, address_str, city_str, country_str)."""
    clean_query = str(place_query).strip()
    if not clean_query:
        return "", "", "", "", ""

    clean_ua = str(user_agent).strip() or DEFAULT_USER_AGENT
    cache_key = (clean_query.lower(), clean_ua)
    if cache_key in _GEOCODE_CACHE:
        return _GEOCODE_CACHE[cache_key]

    params = urllib.parse.urlencode({
        "q": clean_query,
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 1,
    })

    # Request URL to Nominatim API
    base_api = "https://nominatim" + ".openstreetmap.org/search"
    url = f"{base_api}?{params}"

    # Nominatim usage policy requires a descriptive User-Agent header
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": clean_ua,
            "Accept-Language": "en",
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            raw_body = response.read().decode("utf-8")
            results = json.loads(raw_body)

            if not results or not isinstance(results, list):
                print(f"[OSM_Locator_Node] No GPS coordinates found for: '{clean_query}'")
                return "", "", "", "", ""

            top = results[0]
            lat_str = f"{round(float(top['lat']), 6)}"
            lon_str = f"{round(float(top['lon']), 6)}"

            # Extract full formatted address and structured address details
            address = top.get("address", {})
            address_str = str(top.get("display_name") or "").strip()

            # Fallback: build concise address from street/postcode/locality if display_name is absent
            if not address_str and isinstance(address, dict):
                street = " ".join(
                    part for part in [address.get("house_number"), address.get("road")] if part
                ).strip()
                parts = [
                    street,
                    address.get("postcode"),
                    address.get("city") or address.get("town") or address.get("village"),
                    address.get("country"),
                ]
                address_str = ", ".join(str(p).strip() for p in parts if p)

            city_str = str(
                address.get("city")
                or address.get("town")
                or address.get("village")
                or address.get("municipality")
                or address.get("county")
                or ""
            ).strip()
            country_str = str(address.get("country") or "").strip()

            result = (lat_str, lon_str, address_str, city_str, country_str)
            _GEOCODE_CACHE[cache_key] = result

            print(
                f"[OSM_Locator_Node] Found for '{clean_query}': "
                f"lat={lat_str}, lon={lon_str}, address={address_str}, "
                f"city={city_str}, country={country_str}"
            )
            return result

    except Exception as e:
        print(f"[OSM_Locator_Node] Geocoding request failed for '{clean_query}': {e}")
        return "", "", "", "", ""


# ==============================================================================
# GPS COORDINATES LOOKUP NODE CLASS
# ==============================================================================
class OSM_Locator_Node:

    """Node to resolve latitude, longitude, address, city, and country from a site name or address."""

    DESCRIPTION = "Queries OpenStreetMap (Nominatim) to retrieve GPS coordinates (latitude and longitude) from a city, address, or landmark name."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "city_or_address": ("STRING", {"default": "", "multiline": False}),
                "overwrite_location": ("BOOLEAN", {"default": True}),
                "user_agent": ("STRING", {"default": DEFAULT_USER_AGENT, "multiline": False}),
            },
            "optional": {
                "metadata_json": ("STRING", {"forceInput": True}),
            },
        }

    RETURN_TYPES = ("STRING", "STRING", "STRING", "STRING", "STRING", "STRING")
    RETURN_NAMES = ("metadata_json", "address", "city", "country", "latitude", "longitude")
    FUNCTION = "locate_site"
    CATEGORY = "ADN/Image data"

    def locate_site(
        self,
        city_or_address,
        overwrite_location=True,
        user_agent=DEFAULT_USER_AGENT,
        metadata_json=None,
    ):
        metadata = {}

        # Load base metadata from optional JSON input if provided
        if metadata_json and isinstance(metadata_json, str) and metadata_json.strip():
            try:
                parsed = json.loads(metadata_json)
                if isinstance(parsed, dict):
                    metadata.update(parsed)
            except Exception as e:
                print(f"[OSM_Locator_Node] Error parsing input metadata_json: {e}")

        lat_str, lon_str, address_str, city_str, country_str = _query_nominatim(
            city_or_address, user_agent
        )

        if address_str and (overwrite_location or not str(metadata.get("address", "")).strip()):
            metadata["address"] = address_str

        if city_str and (overwrite_location or not str(metadata.get("city", "")).strip()):
            metadata["city"] = city_str

        if country_str and (overwrite_location or not str(metadata.get("country", "")).strip()):
            metadata["country"] = country_str

        if lat_str and lon_str:
            metadata["latitude"] = float(lat_str)
            metadata["longitude"] = float(lon_str)

        out_json = json.dumps(metadata, ensure_ascii=False) if metadata else ""
        return (out_json, address_str, city_str, country_str, lat_str, lon_str)


# ==============================================================================
# COMFYUI NODE REGISTRATION MAPPINGS
# ==============================================================================
NODE_CLASS_MAPPINGS = {
    "ADN_OSM_Locator_Node": OSM_Locator_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_OSM_Locator_Node": "Get OSM coordinates (ADN)",
}
