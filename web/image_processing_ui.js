/**
 * ==============================================================================
 * Module Name   : Image Processing UI Updater (ADN)
 * Author        : ADN
 * Version       : 1.2.0
 * Date          : December 2026
 * Environment   : ComfyUI Frontend (LiteGraph / BaseWidget Extension)
 * Dependencies  : ../../scripts/app.js, ../../scripts/api.js
 *
 * Description :
 *     Frontend extension for the "ADN_Image_Processing_Node" custom node.
 *     Listens for backend execution payloads and dynamically synchronizes
 *     UI widget values (sliders and numeric inputs) when parameters are
 *     overridden via the optional 'corrections_in' JSON input, and adds a
 *     button to reset all 16 correction parameters (including auto switches)
 *     to their default values.
 * ==============================================================================
 */

import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// Boolean auto-correction switches (reset only when clicking the Reset button)
const AUTO_SWITCH_KEYS = new Set(["level_auto", "contrast_auto", "color_auto"]);

// Default parameter values matching ADN_Image_Processing_Node.INPUT_TYPES in Python
const DEFAULT_IMAGE_PROCESSING_PARAMS = {
    brightness: 0.0,
    contrast: 1.0,
    gamma: 1.0,
    cyan_red_balance: 0.0,
    magenta_green_balance: 0.0,
    yellow_blue_balance: 0.0,
    noise_reduction: 0,
    edge_sharpening: 0.0,
    local_contrast_clahe: 0.0,
    black_level_offset: 0.0,
    black_threshold_pct: 0.0,
    white_threshold_pct: 100.0,
    global_saturation: 1.0,
    level_auto: false,
    contrast_auto: false,
    color_auto: false,
};



/**
 * RESET THE PARAMETERS
 * Applies parameter values to matching widgets on the target node
 * using ComfyUI's BaseWidget.setValue API (with fallback to direct assignment).
 *
 * @param {Object}  node               - The LiteGraph node instance.
 * @param {Object}  updatedParams      - Dictionary of parameter names and values.
 * @param {boolean} [includeSwitches=false] - Whether to also update boolean auto switches.
 */
function syncNodeWidgets(node, updatedParams, includeSwitches = false) {
    if (!node || !node.widgets || !updatedParams) return;

    for (const widget of node.widgets) {
        if (!includeSwitches && AUTO_SWITCH_KEYS.has(widget.name)) {
            continue;
        }

        if (Object.prototype.hasOwnProperty.call(updatedParams, widget.name)) {
            const newVal = updatedParams[widget.name];

            widget.value = newVal;

            if (typeof widget.callback === "function") {
                widget.callback(newVal, app.canvas, node, [0, 0], null);
            }

            if (typeof widget.setValue === "function") {
                try {
                    widget.setValue(newVal, { e: null, node, canvas: app.canvas });
                } catch (_) {
                    // Ignore if internal signature differs
                }
            }
        }
    }

    node.setDirtyCanvas(true, true);
}


// ==============================================================================
// COMFYUI FRONTEND EXTENSION REGISTRATION
// ==============================================================================

app.registerExtension({
    name: "ADN.Image_Processing_UI",

    setup() {
        // Listen globally to backend node execution events (works reliably across ComfyUI V1 & V2)
        api.addEventListener("executed", ({ detail }) => {
            if (!detail || !detail.output || !detail.output.applied_params) return;

            const node =
                app.graph?.getNodeById(Number(detail.node)) ||
                app.graph?.getNodeById(String(detail.node));

            if (node && node.comfyClass === "ADN_Image_Processing_Node" && detail.output.applied_params.length > 0) {
                syncNodeWidgets(node, detail.output.applied_params[0]);
            }
        });
    },

    /**
     * Adds the "Reset paramètres" button when an ADN_Image_Processing_Node instance is created.
     *
     * @param {Object} node - The newly created LiteGraph node instance.
     */
    nodeCreated(node) {
        if (node.comfyClass !== "ADN_Image_Processing_Node") return;

        node.addWidget("button", "Reset parametres", null, () => {
            syncNodeWidgets(node, DEFAULT_IMAGE_PROCESSING_PARAMS, true);
        });
    },

    /**
     * Hooks into the node definition lifecycle before registration in LiteGraph.
     *
     * @param {Object} nodeType - The LiteGraph node class prototype.
     * @param {Object} nodeData - Metadata exported from the Python backend node.
     */
    async beforeRegisterNodeDef(nodeType, nodeData) {
        // Target only the Image Processing Node
        if (nodeData.name === "ADN_Image_Processing_Node") {
            const onExecuted = nodeType.prototype.onExecuted;

            /**
             * Fallback handler triggered when LiteGraph receives a direct UI payload.
             *
             * @param {Object} message - The UI payload sent by the Python backend.
             */
            nodeType.prototype.onExecuted = function (message) {
                onExecuted?.apply(this, arguments);

                if (message && message.applied_params && message.applied_params.length > 0) {
                    syncNodeWidgets(this, message.applied_params[0]);
                }
            };
        }
    },
});
