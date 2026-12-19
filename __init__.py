"""
================================================================================
Module Name   : ComfyUI Custom Nodes Package Initialization (ADN)
Author        : ADN
Version       : 1.1.0
Date          : December 2026
Environment   : ComfyUI (Custom Nodes)

Description :
    Aggregates all node class mappings, display names, and frontend web extensions
    from individual modules so ComfyUI can register them at startup.

================================================================================
"""

import importlib

# Define the list of node submodules to register in ComfyUI.
# Simply add, remove, or comment out a module name below to enable/disable it.
NODE_MODULES = [
    ".audio_io",            # Audio load/save utility nodes
    ".image_processing",    # Image restoration and VLM optimization nodes
    ".image_analysis",      # Image radiometric metrics extraction node
    ".image_io",            # Image load/save utility nodes
    ".media_websocket",     # WebSocket media web viewer nodes (image & audio) and frontend directory
    ".metadata",            # Metadata construction node
    ".osm_locator",         # OpenStreetMap Nominatim API coordinates lookup node
    ".utilities",           # Utilities nodes
]

NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}
WEB_DIRECTORY = "./web"   # Default fallback if no submodule defines WEB_DIRECTORY

for module_name in NODE_MODULES:
    try:
        module = importlib.import_module(module_name, package=__name__)
        NODE_CLASS_MAPPINGS.update(getattr(module, "NODE_CLASS_MAPPINGS", {}))
        NODE_DISPLAY_NAME_MAPPINGS.update(getattr(module, "NODE_DISPLAY_NAME_MAPPINGS", {}))
        if hasattr(module, "WEB_DIRECTORY"):
            WEB_DIRECTORY = module.WEB_DIRECTORY
    except Exception as e:
        print(f"[ADN Toolbox] Failed to load {module_name}: {e}")

# Explicitly expose required symbols to ComfyUI's module loader
__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]
