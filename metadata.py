"""
================================================================================
Module Name   : Metadata Builder (ADN)
Author        : ADN
Version       : 2.2.0
Date          : December 2026
Environment   : ComfyUI (Custom Nodes)
Dependencies  : json

Description :
    Helper node for ComfyUI to add or override a key-value pair inside an
    existing or new standardized JSON metadata string.

Included Nodes :
    - Metadata Builder (ADN) : Adds or updates a custom key-value pair in a
      metadata JSON string.
================================================================================
"""

import json  # JSON parsing and serialization for metadata payloads


# ==============================================================================
# METADATA JSON BUILDER NODE CLASS
# ==============================================================================
class Image_Metadata_Builder_Node:

    """Generic helper node to add or override a key-value pair in a metadata JSON string."""

    DESCRIPTION = "Adds or updates a custom key-value pair inside an existing or new JSON metadata string."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "metadata_key": ("STRING", {"default": "", "multiline": False}),
                "metadata_value": ("STRING", {"default": "", "multiline": False}),
            },
            "optional": {
                "metadata_json": ("STRING", {"forceInput": True}),
            },
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("metadata_json",)
    FUNCTION = "build_metadata_json"
    CATEGORY = "ADN/Image data"

    def build_metadata_json(
        self,
        metadata_key,
        metadata_value,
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
                print(f"[Image_Metadata_Builder_Node] Error parsing input metadata_json: {e}")

        # Add or update the key-value pair if both key and value are non-empty
        clean_key = metadata_key.strip()
        clean_value = metadata_value.strip()

        if clean_key and clean_value:
            metadata[clean_key] = clean_value

        if not metadata:
            return ("",)

        return (json.dumps(metadata, ensure_ascii=False),)


# ==============================================================================
# COMFYUI NODE REGISTRATION MAPPINGS
# ==============================================================================
NODE_CLASS_MAPPINGS = {
    "ADN_Image_Metadata_Builder_Node": Image_Metadata_Builder_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_Image_Metadata_Builder_Node": "Metadata Builder (ADN)",
}
