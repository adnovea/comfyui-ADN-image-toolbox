/* ==============================================================================
  Module Name   : audio_loader.js
  Author        : ADN
  Version       : 1.0.0
  Date          : December 19 2026
  Environment   : ComfyUI (Custom Nodes - BaseWidget setValue API)
  Dependencies  : /adn/list_audio backend route, /view ComfyUI endpoint

  Description :
    ComfyUI frontend extension for ADN_Audio_Loader_Node to dynamically filter
    the audio_file dropdown based on the selected sub_folder, embed an inline
    HTML5 audio player widget directly inside the node, and provide a floating
    hover audio preview player when browsing filenames in the dropdown list.
   ============================================================================== */

import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// Shared floating tooltip element for hover audio previews in the file dropdown
let hoverTooltip = null;
let hoverAudio = null;
let hoverLabel = null;
let hoverPlayTimer = null;
let activeHoverContext = null;

/**
 * Lazily initializes and returns the floating DOM tooltip for audio hover previews.
 */
function getHoverTooltip() {
    if (!hoverTooltip) {
        hoverTooltip = document.createElement("div");
        Object.assign(hoverTooltip.style, {
            position: "fixed",
            zIndex: "9999999",
            pointerEvents: "none",
            display: "none",
            backgroundColor: "rgba(25, 25, 28, 0.96)",
            border: "1px solid #666",
            borderRadius: "6px",
            padding: "8px",
            boxShadow: "0 6px 18px rgba(0, 0, 0, 0.7)",
            width: "260px",
            textAlign: "center",
        });

        hoverAudio = document.createElement("audio");
        hoverAudio.controls = true;
        hoverAudio.preload = "metadata";
        Object.assign(hoverAudio.style, {
            width: "100%",
            height: "32px",
            display: "block",
            borderRadius: "4px",
        });

        hoverLabel = document.createElement("div");
        Object.assign(hoverLabel.style, {
            color: "#eee",
            fontSize: "11px",
            fontFamily: "sans-serif",
            marginTop: "6px",
            wordBreak: "break-all",
        });

        hoverTooltip.appendChild(hoverAudio);
        hoverTooltip.appendChild(hoverLabel);
        document.body.appendChild(hoverTooltip);
    }
    return hoverTooltip;
}

/**
 * Stops playback and hides the floating hover audio preview tooltip.
 */
function hideHoverPreview() {
    if (hoverPlayTimer) {
        clearTimeout(hoverPlayTimer);
        hoverPlayTimer = null;
    }
    if (hoverAudio) {
        hoverAudio.pause();
        hoverAudio.removeAttribute("src");
        hoverAudio.load();
    }
    if (hoverTooltip) {
        hoverTooltip.style.display = "none";
    }
}

/**
 * Builds the ComfyUI /view URL for a given audio file, subfolder, and root type.
 */
function buildViewUrl(filename, subfolder, rootType) {
    const params = new URLSearchParams({
        filename: filename,
        type: rootType || "input",
        subfolder: subfolder || "",
    });
    return api.apiURL(`/view?${params.toString()}`);
}

/**
 * Hooks into ComfyUI's official BaseWidget.setValue method and legacy callback
 * to react cleanly whenever a widget value changes without breaking Vue proxies.
 */
function watchWidgetValue(widget, onChange) {
    if (!widget || widget._adnWatched) return;
    widget._adnWatched = true;

    let lastValue = widget.value;
    const notifyIfChanged = (val) => {
        if (val !== lastValue) {
            lastValue = val;
            onChange(val);
        }
    };

    if (typeof widget.setValue === "function") {
        const origSetValue = widget.setValue;
        widget.setValue = function (value, options) {
            const res = origSetValue.apply(this, arguments);
            notifyIfChanged(this.value);
            return res;
        };
    }

    const origCallback = widget.callback;
    widget.callback = function (value) {
        if (origCallback) origCallback.apply(this, arguments);
        notifyIfChanged(this.value !== undefined ? this.value : value);
    };
}

/**
 * Resolves the folder context matching the hovered dropdown option.
 */
function resolveContextForFilename(filename) {
    if (activeHoverContext?.files?.includes(filename)) {
        return activeHoverContext;
    }
    const nodes = app.graph?._nodes || [];
    const selectedLoader = nodes.find(
        (n) => n.comfyClass === "ADN_Audio_Loader_Node" && n.is_selected && n._adnFolderState?.files?.includes(filename)
    );
    if (selectedLoader) {
        return selectedLoader._adnFolderState;
    }
    const anyLoader = nodes.find(
        (n) => n.comfyClass === "ADN_Audio_Loader_Node" && n._adnFolderState?.files?.includes(filename)
    );
    return anyLoader ? anyLoader._adnFolderState : null;
}

// Global mousemove listener supporting LiteGraph (.litecontextmenu) and ComfyUI V2 / PrimeVue dropdowns
document.addEventListener("mousemove", (e) => {
    const target = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (!target) {
        hideHoverPreview();
        return;
    }

    const menuEl = target.closest(
        ".litecontextmenu, .p-select-overlay, .p-listbox, .p-popover, [role='listbox']"
    );
    if (!menuEl) {
        hideHoverPreview();
        return;
    }

    const entryEl = target.closest(
        ".litemenu-entry, .p-select-option, .p-listbox-option, [role='option']"
    );
    if (!entryEl) {
        hideHoverPreview();
        return;
    }

    const filename = entryEl.textContent?.trim();
    if (!filename || filename === "no_audio.wav") {
        hideHoverPreview();
        return;
    }

    const ctx = resolveContextForFilename(filename);
    if (!ctx) {
        hideHoverPreview();
        return;
    }

    const tooltip = getHoverTooltip();
    const url = buildViewUrl(filename, ctx.subfolder, ctx.rootType);
    if (hoverAudio.dataset.currentUrl !== url) {
        hoverAudio.dataset.currentUrl = url;
        hoverAudio.src = url;
        hoverLabel.textContent = filename;

        if (hoverPlayTimer) clearTimeout(hoverPlayTimer);
        hoverPlayTimer = setTimeout(() => {
            hoverAudio.play().catch(() => {
                // Ignore browser autoplay restrictions if user hasn't interacted yet
            });
        }, 350);
    }

    const rect = menuEl.getBoundingClientRect();
    const tooltipWidth = 276;
    let left = rect.right + 10;
    if (left + tooltipWidth > window.innerWidth) {
        left = Math.max(10, rect.left - tooltipWidth - 10);
    }
    const top = Math.min(Math.max(10, e.clientY - 40), window.innerHeight - 110);

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.display = "block";
}, true);

// Stop hover audio and hide tooltip when clicking anywhere
document.addEventListener("mousedown", () => {
    hideHoverPreview();
}, true);

// Register the ComfyUI frontend extension using the post-creation nodeCreated hook
app.registerExtension({
    name: "ADN.AudioLoaderDynamicPreview",
    nodeCreated(node) {
    
        // =====================================================================
        // UNIFIED AUDIO SAVER NODE (ADN_Audio_Saver_Node)
        // =====================================================================
        if (node.comfyClass === "ADN_Audio_Saver_Node") {
            const saverContainer = document.createElement("div");
            Object.assign(saverContainer.style, {
                width: "100%",
                padding: "4px 6px",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
            });

            const saverAudioEl = document.createElement("audio");
            saverAudioEl.controls = true;
            saverAudioEl.preload = "metadata";
            Object.assign(saverAudioEl.style, {
                width: "100%",
                height: "32px",
                outline: "none",
            });
            saverContainer.appendChild(saverAudioEl);

            if (typeof node.addDOMWidget === "function") {
                node.addDOMWidget("audio_saver_preview", "custom", saverContainer, {
                    serialize: false,
                    hideOnZoom: false,
                });
            }

            // Update inline audio player when the node finishes executing
            const origOnExecuted = node.onExecuted;
            node.onExecuted = function (output) {
                if (origOnExecuted) origOnExecuted.apply(this, arguments);

                const audioList = output?.audio;
                if (Array.isArray(audioList) && audioList.length > 0) {
                    const first = audioList[0];
                    const url = buildViewUrl(first.filename, first.subfolder, first.type);
                    saverAudioEl.src = url;
                    saverAudioEl.load();
                    node.setDirtyCanvas(true, true);
                }
            };

            // Stop playback if the node is deleted
            const origOnRemoved = node.onRemoved;
            node.onRemoved = function () {
                saverAudioEl.pause();
                saverAudioEl.removeAttribute("src");
                if (origOnRemoved) return origOnRemoved.apply(this, arguments);
            };

            return;
        }
    
        // =====================================================================
        // SINGLE AUDIO LOADER NODE (ADN_Audio_Loader_Node)
        // =====================================================================
        if (node.comfyClass !== "ADN_Audio_Loader_Node") return;

        const folderWidget = node.widgets?.find((w) => w.name === "sub_folder");
        const fileWidget = node.widgets?.find((w) => w.name === "audio_file");
        if (!folderWidget || !fileWidget) return;

        // Helper to cleanly update a widget value via BaseWidget.setValue or fallback
        const setWidgetValueSafe = (widget, newValue) => {
            if (!widget) return;
            if (typeof widget.setValue === "function") {
                widget.setValue(newValue, { e: null, node, canvas: app.canvas });
            } else {
                widget.value = newValue;
            }
        };

        node._adnFolderState = {
            rootType: "input",
            subfolder: "",
            files: [],
        };

        // Create an inline HTML5 audio player widget embedded inside the node
        const playerContainer = document.createElement("div");
        Object.assign(playerContainer.style, {
            width: "100%",
            padding: "4px 6px",
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
        });

        const audioEl = document.createElement("audio");
        audioEl.controls = true;
        audioEl.preload = "metadata";
        Object.assign(audioEl.style, {
            width: "100%",
            height: "32px",
            outline: "none",
        });
        playerContainer.appendChild(audioEl);

        if (typeof node.addDOMWidget === "function") {
            node.addDOMWidget("audio_preview", "custom", playerContainer, {
                serialize: false,
                hideOnZoom: false,
            });
        }

        // Updates the inline node audio player source for the selected file
        const updateInlineAudioPlayer = (filename) => {
            if (!filename || filename === "no_audio.wav") {
                audioEl.pause();
                audioEl.removeAttribute("src");
                audioEl.load();
                return;
            }
            const url = buildViewUrl(
                filename,
                node._adnFolderState.subfolder,
                node._adnFolderState.rootType
            );
            if (audioEl.dataset.currentUrl !== url) {
                audioEl.dataset.currentUrl = url;
                audioEl.src = url;
            }
        };

        // Fetches the sorted audio file list for the selected sub_folder
        const refreshAudioFolder = async (preserveCurrentSelection = false) => {
            const folderSpec = folderWidget.value || "input";
            try {
                const resp = await api.fetchApi(
                    `/adn/list_audio?folder=${encodeURIComponent(folderSpec)}`
                );
                if (!resp.ok) {
                    console.error("[ADN] /adn/list_audio returned HTTP", resp.status);
                    return;
                }
                const data = await resp.json();
                const files = data.files && data.files.length > 0 ? data.files : ["no_audio.wav"];

                node._adnFolderState.rootType = data.root_type || "input";
                node._adnFolderState.subfolder = data.subfolder || "";
                node._adnFolderState.files = files;
                activeHoverContext = node._adnFolderState;

                // Update dropdown options dynamically
                if (fileWidget.options) {
                    fileWidget.options.values = files;
                }

                const currentFile = fileWidget.value;
                if (preserveCurrentSelection && files.includes(currentFile)) {
                    updateInlineAudioPlayer(currentFile);
                } else {
                    const nextFile = files[0];
                    setWidgetValueSafe(fileWidget, nextFile);
                    updateInlineAudioPlayer(nextFile);
                }

                node.setDirtyCanvas(true, true);
            } catch (err) {
                console.error("[ADN] Failed to fetch subfolder audio files:", err);
            }
        };

        // Track active node context when user clicks/opens the dropdown
        const origOnMouseDown = node.onMouseDown;
        node.onMouseDown = function () {
            activeHoverContext = node._adnFolderState;
            if (origOnMouseDown) return origOnMouseDown.apply(this, arguments);
        };

        // Watch sub_folder changes via BaseWidget.setValue
        watchWidgetValue(folderWidget, () => {
            refreshAudioFolder(false);
        });

        // Watch audio_file changes via BaseWidget.setValue
        watchWidgetValue(fileWidget, (newFilename) => {
            activeHoverContext = node._adnFolderState;
            updateInlineAudioPlayer(newFilename);
        });

        // Stop inline audio when node is removed from the graph
        const origOnRemoved = node.onRemoved;
        node.onRemoved = function () {
            audioEl.pause();
            audioEl.removeAttribute("src");
            if (origOnRemoved) return origOnRemoved.apply(this, arguments);
        };

        // Initial synchronization once node values are hydrated
        setTimeout(() => refreshAudioFolder(true), 100);
    },
});

