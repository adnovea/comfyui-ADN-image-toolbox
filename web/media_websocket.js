/* ==============================================================================
  Module Name   : media_websocket.js
  Author        : ADN
  Version       : 1.1.0
  Date          : December 19 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  :

  Description :
    ComfyUI frontend extension to display generated images and audio into an
    external browser using http://<ai_server>:<port>.
    Supports multiple media items and history.
   ============================================================================== */

import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const MEDIA_PREVIEW_NODES = [
    "ADN_Image_Web_Preview_Node",
    "ADN_Audio_Web_Preview_Node"
];

/**
 * Registers the frontend extension to add an action button on the ADN media web preview nodes.
 */
app.registerExtension({
    name: "ADN.MediaWebViewer",

    /**
     * Hooks into node definition registration to inject the custom button widget.
     * @param {Object} nodeType - The LiteGraph node prototype.
     * @param {Object} nodeData - Metadata definition of the node.
     */
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (!MEDIA_PREVIEW_NODES.includes(nodeData.name)) {
            return;
        }

        const onNodeCreated = nodeType.prototype.onNodeCreated;

        nodeType.prototype.onNodeCreated = function () {
            const result = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

            // Add interactive button to launch the external media viewer
            this.addWidget("button", "Show media in browser", null, async () => {
                await openMediaWebViewer(this);
            });

            return result;
        };
    }
});

/**
 * Reads widget values, ensures the backend port is started, and opens a browser tab.
 * @param {Object} nodeInstance - The active LiteGraph node instance.
 */
async function openMediaWebViewer(nodeInstance) {
    const portWidget = nodeInstance.widgets.find((w) => w.name === "port");
    const lanWidget = nodeInstance.widgets.find((w) => w.name === "allow_lan");

    const port = portWidget ? portWidget.value : 8101;
    const allow_lan = lanWidget ? lanWidget.value : true;

    // Request backend to bind the port immediately
    await api.fetchApi("/adn/start_port", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port, allow_lan })
    });

    const targetUrl = `http://${window.location.hostname}:${port}`;
    const viewerWindow = window.open(targetUrl, `adn_media_web_viewer_${port}`);
    if (viewerWindow) {
        viewerWindow.focus();
    }
}
