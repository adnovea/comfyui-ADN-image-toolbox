"""
================================================================================
Module Name   : Web Media Preview (ADN)
Author        : ADN
Version       : 1.1.0
Date          : December 2026
Environment   : ComfyUI (Custom Nodes)
Dependencies  : os, io, json, time, wave, base64, asyncio, threading, numpy,
                Pillow (PIL), aiohttp, server (optional: soundfile)

Description :
    ComfyUI custom nodes that encode image and audio tensors directly in RAM
    and broadcast them in real time to a unified external web browser viewer
    via a dedicated HTTP and WebSocket server on a configurable TCP port.

Included Nodes :
    - Image Web Preview (ADN) : Real-time RAM-based JPEG image streamer.
    - Audio Web Preview (ADN) : Real-time RAM-based FLAC/WAV audio streamer.
================================================================================
"""

import os
import io
import json
import time
import wave
import base64
import asyncio
import threading
import numpy as np
from PIL import Image
from aiohttp import web
from server import PromptServer

try:
    import soundfile as sf
    HAS_SOUNDFILE = True
except ImportError:
    HAS_SOUNDFILE = False

# Expose the 'web' folder so ComfyUI loads the frontend node extension
WEB_DIRECTORY = "./web"
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
# Must match the exact folder name containing media_web_viewer.html and media_web_viewer.js
WEB_DIR_PATH = os.path.join(CURRENT_DIR, "web_viewer")

# Global registry to track active HTTP/WebSocket servers by port
ACTIVE_SERVERS = {}
SERVER_LOCK = threading.Lock()


class PortWebServer:
    """
    Manages a standalone aiohttp HTTP and WebSocket server on a dedicated port
    inside a background daemon thread for both image and audio media streams.
    """

    def __init__(self, host: str, port: int):
        """
        Initializes the server parameters and starts the background thread.

        Args:
            host (str): Bind IP address ('127.0.0.1' or '0.0.0.0').
            port (int): TCP port number to listen on.
        """
        self.host = host
        self.port = port
        self.clients = set()
        self.last_image_payload = None
        self.last_audio_payload = None
        self.loop = asyncio.new_event_loop()
        self.start_error = None
        self.started_event = threading.Event()

        self.thread = threading.Thread(target=self._run_event_loop, daemon=True)
        self.thread.start()
        self.started_event.wait(timeout=5.0)

        if self.start_error is not None:
            raise self.start_error

    def _run_event_loop(self):
        """
        Configures routes, starts the TCP site, and runs the asyncio event loop forever.
        """
        asyncio.set_event_loop(self.loop)
        app = web.Application()
        app.router.add_get("/", self._handle_index)
        app.router.add_get("/media_web_viewer.js", self._handle_js)
        app.router.add_get("/locales/{filename}", self._handle_locale)
        app.router.add_get("/ws", self._handle_websocket)

        try:
            runner = web.AppRunner(app)
            self.loop.run_until_complete(runner.setup())
            site = web.TCPSite(runner, self.host, self.port)
            self.loop.run_until_complete(site.start())
        except Exception as e:
            self.start_error = e
            self.started_event.set()
            return

        self.started_event.set()
        self.loop.run_forever()

    async def _handle_index(self, request: web.Request) -> web.Response:
        """
        Serves the main HTML media web viewer page from disk.
        """
        html_path = os.path.join(WEB_DIR_PATH, "media_web_viewer.html")
        if not os.path.isfile(html_path):
            return web.Response(text="Media viewer HTML file not found.", status=404)
        return web.FileResponse(html_path)

    async def _handle_js(self, request: web.Request) -> web.Response:
        """
        Serves the standalone JavaScript logic for the media viewer page.
        """
        js_path = os.path.join(WEB_DIR_PATH, "media_web_viewer.js")
        if not os.path.isfile(js_path):
            return web.Response(text="Media viewer JS file not found.", status=404)
        return web.FileResponse(js_path)

    async def _handle_locale(self, request: web.Request) -> web.Response:
        """
        Serves JSON translation files from web_viewer/locales/.
        """
        filename = os.path.basename(request.match_info.get("filename", ""))
        if not filename.endswith(".json"):
            return web.Response(text="Invalid locale file.", status=400)

        locale_path = os.path.join(WEB_DIR_PATH, "locales", filename)
        if not os.path.isfile(locale_path):
            return web.Response(text="Locale file not found.", status=404)
        return web.FileResponse(locale_path)

    async def _handle_websocket(self, request: web.Request) -> web.WebSocketResponse:
        """
        Handles incoming WebSocket connections, registers clients, and sends cached media.
        """
        ws = web.WebSocketResponse()
        await ws.prepare(request)
        self.clients.add(ws)

        # Immediately push cached image and/or audio batches to newly connected browsers
        for cached_payload in (self.last_image_payload, self.last_audio_payload):
            if cached_payload:
                try:
                    await ws.send_str(cached_payload)
                except Exception:
                    pass

        try:
            async for _ in ws:
                pass
        finally:
            self.clients.discard(ws)

        return ws

    async def _safe_send(self, ws: web.WebSocketResponse, payload_str: str):
        """
        Safely sends a string message to a single WebSocket client.
        """
        try:
            if not ws.closed:
                await ws.send_str(payload_str)
        except Exception:
            self.clients.discard(ws)

    def broadcast(self, payload_str: str, media_kind: str = "image"):
        """
        Thread-safe method to broadcast a JSON media payload to all connected clients.

        Args:
            payload_str (str): Serialized JSON string containing base64 media and metadata.
            media_kind (str): Media stream type ('image' or 'audio').
        """
        if media_kind == "audio":
            self.last_audio_payload = payload_str
        else:
            self.last_image_payload = payload_str

        for ws in list(self.clients):
            asyncio.run_coroutine_threadsafe(self._safe_send(ws, payload_str), self.loop)

def ensure_server_running(host: str, port: int) -> PortWebServer:
    """
    Retrieves an existing PortWebServer instance for the given port or starts a new one.

    Args:
        host (str): Bind IP address.
        port (int): Target TCP port.

    Returns:
        PortWebServer: Active server instance.
    """
    with SERVER_LOCK:
        if port not in ACTIVE_SERVERS:
            ACTIVE_SERVERS[port] = PortWebServer(host, port)
        return ACTIVE_SERVERS[port]


@PromptServer.instance.routes.post("/adn/start_port")
async def api_start_port(request: web.Request) -> web.Response:
    """
    ComfyUI API endpoint triggered by the node button to initialize the port
    before workflow execution begins.
    """
    data = await request.json()
    port = int(data.get("port", 8101))
    allow_lan = bool(data.get("allow_lan", True))
    host = "0.0.0.0" if allow_lan else "127.0.0.1"

    try:
        ensure_server_running(host, port)
        return web.json_response({"status": "ok", "port": port})
    except Exception as e:
        return web.json_response({"status": "error", "message": str(e)}, status=500)


class _BaseWebPreviewHelper:
    """Shared filename and metadata sanitization helpers for web preview nodes."""

    @staticmethod
    def _sanitize_filename(raw_value) -> str:
        """
        Extracts a clean base filename and filters out None or empty values.
        """
        if raw_value is None:
            return ""
        text = str(raw_value).strip()
        if text in ("", "None", "null", "undefined"):
            return ""
        return os.path.basename(text)

    @staticmethod
    def _parse_metadata_json(raw_value) -> dict:
        """
        Safely parses a JSON string into a dictionary of metadata key-value pairs.
        """
        if not raw_value or not isinstance(raw_value, str) or not raw_value.strip():
            return {}
        try:
            parsed = json.loads(raw_value)
            return parsed if isinstance(parsed, dict) else {}
        except Exception as e:
            print(f"[Media_Web_Preview] Error parsing metadata_json: {e}")
            return {}


# ==============================================================================
# DISPLAY IMAGE IN A WEB INTERFACE WITHOUT SAVING PERMANENT FILES
# ==============================================================================
class Image_Web_Preview_Node(_BaseWebPreviewHelper):
    """
    ComfyUI Custom Node that encodes image tensors in RAM and broadcasts them
    to the external media web viewer via WebSocket on a configurable port.
    """

    DESCRIPTION = "Displays high-resolution or interactive image previews inside the external media web viewer without saving permanent files."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "images": ("IMAGE",),
                "port": ("INT", {"default": 8101, "min": 1024, "max": 65535}),
                "quality": ("INT", {"default": 85, "min": 10, "max": 100}),
                "allow_lan": ("BOOLEAN", {"default": True}),
            },
            "optional": {
                "file_name": ("STRING", {"forceInput": True}),
                "metadata_json": ("STRING", {"forceInput": True}),
            },
        }

    RETURN_TYPES = ()
    FUNCTION = "send_images"
    OUTPUT_NODE = True
    CATEGORY = "ADN/Media web"

    def send_images(self, images, port: int, quality: int, allow_lan: bool, file_name=None, metadata_json=None):
        """
        Converts batch tensors to JPEG base64 strings in memory and broadcasts them.
        """
        host = "0.0.0.0" if allow_lan else "127.0.0.1"
        server = ensure_server_running(host, port)

        is_fn_list = isinstance(file_name, (list, tuple))
        default_filename = "" if is_fn_list else self._sanitize_filename(file_name)

        is_meta_list = isinstance(metadata_json, (list, tuple))
        default_metadata = {} if is_meta_list else self._parse_metadata_json(metadata_json)

        encoded_images = []
        for idx, img_tensor in enumerate(images):
            img_np = np.clip(255.0 * img_tensor.cpu().numpy(), 0, 255).astype(np.uint8)
            pil_img = Image.fromarray(img_np)
            width, height = pil_img.size

            buffer = io.BytesIO()
            pil_img.save(buffer, format="JPEG", quality=quality)
            b64_str = base64.b64encode(buffer.getvalue()).decode("utf-8")

            if is_fn_list:
                raw_item = file_name[idx] if idx < len(file_name) else (file_name[-1] if file_name else "")
                item_filename = self._sanitize_filename(raw_item)
            else:
                item_filename = default_filename

            if is_meta_list:
                raw_meta = metadata_json[idx] if idx < len(metadata_json) else (metadata_json[-1] if metadata_json else "")
                item_metadata = self._parse_metadata_json(raw_meta)
            else:
                item_metadata = default_metadata

            encoded_images.append({
                "type": "image",
                "b64": b64_str,
                "w": width,
                "h": height,
                "filename": item_filename,
                "metadata": item_metadata,
            })

        payload = json.dumps({
            "timestamp": time.time(),
            "images": encoded_images,
        })
        server.broadcast(payload, media_kind="image")
        return ()

# ==============================================================================
# STREAM AUDIO IN THE UNIFIED WEB INTERFACE WITHOUT SAVING PERMANENT FILES
# ==============================================================================
class Audio_Web_Preview_Node(_BaseWebPreviewHelper):
    """
    ComfyUI Custom Node that encodes AUDIO tensors in RAM (FLAC or WAV) and
    broadcasts them to the unified external media web viewer via WebSocket.
    """

    DESCRIPTION = "Streams audio previews directly to the external media web viewer with playback controls and metadata inspection without saving files."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "audio": ("AUDIO",),
                "port": ("INT", {"default": 8101, "min": 1024, "max": 65535}),
                "format": (["flac", "wav"], {"default": "flac"}),
                "allow_lan": ("BOOLEAN", {"default": True}),
            },
            "optional": {
                "file_name": ("STRING", {"forceInput": True}),
                "metadata_json": ("STRING", {"forceInput": True}),
            },
        }

    RETURN_TYPES = ()
    FUNCTION = "send_audio"
    OUTPUT_NODE = True
    CATEGORY = "ADN/Media web"

    @staticmethod
    def _encode_audio_buffer(wav_np: np.ndarray, sample_rate: int, fmt: str) -> tuple[str, str]:
        """
        Encodes a [Channels, Samples] float32 numpy array into a base64 audio string.
        Returns (base64_string, mime_type).
        """
        pcm_float = np.clip(wav_np.T, -1.0, 1.0)
        buffer = io.BytesIO()

        if fmt == "flac" and HAS_SOUNDFILE:
            sf.write(buffer, pcm_float, sample_rate, format="FLAC", subtype="PCM_16")
            mime = "audio/flac"
        else:
            pcm_int16 = (pcm_float * 32767.0).astype(np.int16)
            channels = pcm_int16.shape[1] if pcm_int16.ndim == 2 else 1
            with wave.open(buffer, "wb") as wf:
                wf.setnchannels(channels)
                wf.setsampwidth(2)
                wf.setframerate(sample_rate)
                wf.writeframes(pcm_int16.tobytes())
            mime = "audio/wav"

        b64_str = base64.b64encode(buffer.getvalue()).decode("utf-8")
        return b64_str, mime

    def send_audio(self, audio, port: int, format: str, allow_lan: bool, file_name=None, metadata_json=None):
        """
        Converts batch audio tensors to FLAC/WAV base64 strings in memory and broadcasts them.
        """
        host = "0.0.0.0" if allow_lan else "127.0.0.1"
        server = ensure_server_running(host, port)

        waveform = audio["waveform"]
        sample_rate = int(audio["sample_rate"])

        if waveform.ndim == 2:
            waveform = waveform.unsqueeze(0)

        is_fn_list = isinstance(file_name, (list, tuple))
        default_filename = "" if is_fn_list else self._sanitize_filename(file_name)

        is_meta_list = isinstance(metadata_json, (list, tuple))
        default_metadata = {} if is_meta_list else self._parse_metadata_json(metadata_json)

        encoded_audios = []
        for idx in range(waveform.shape[0]):
            wav_np = waveform[idx].detach().cpu().float().numpy()
            channels = wav_np.shape[0]
            num_samples = wav_np.shape[1]
            duration_sec = round(num_samples / float(sample_rate), 3) if sample_rate > 0 else 0.0

            b64_str, mime_type = self._encode_audio_buffer(wav_np, sample_rate, format)

            if is_fn_list:
                raw_item = file_name[idx] if idx < len(file_name) else (file_name[-1] if file_name else "")
                item_filename = self._sanitize_filename(raw_item)
            else:
                item_filename = default_filename

            if is_meta_list:
                raw_meta = metadata_json[idx] if idx < len(metadata_json) else (metadata_json[-1] if metadata_json else "")
                item_metadata = self._parse_metadata_json(raw_meta)
            else:
                item_metadata = default_metadata

            encoded_audios.append({
                "type": "audio",
                "b64": b64_str,
                "mime": mime_type,
                "duration": duration_sec,
                "sample_rate": sample_rate,
                "channels": channels,
                "filename": item_filename,
                "metadata": item_metadata,
            })

        payload = json.dumps({
            "timestamp": time.time(),
            "audios": encoded_audios,
        })
        server.broadcast(payload, media_kind="audio")
        return ()


NODE_CLASS_MAPPINGS = {
    "ADN_Image_Web_Preview_Node": Image_Web_Preview_Node,
    "ADN_Audio_Web_Preview_Node": Audio_Web_Preview_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_Image_Web_Preview_Node": "Image Web Preview (ADN)",
    "ADN_Audio_Web_Preview_Node": "Audio Web Preview (ADN)",
}
