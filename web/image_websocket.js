/* ==============================================================================
  Module Name   : image_websocket.js
  Author        : ADN
  Version       : 1.0.0
  Date          : December 7 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  : 
  
  Description :
    ComfyUI frontend extension to display generated image into a browser
    using a http://<ai_server>:port.
    Suppport multiple photos and history
   ============================================================================== */



import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

/**
 * Registers the frontend extension to add an action button on the ADN_Image_Web_Preview_Node node.
 */
app.registerExtension({
    name: "ADN.WebViewer",

    /**
     * Hooks into node definition registration to inject the custom button widget.
     * @param {Object} nodeType - The LiteGraph node prototype.
     * @param {Object} nodeData - Metadata definition of the node.
     */
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "ADN_Image_Web_Preview_Node") {
            return;
        }

        const onNodeCreated = nodeType.prototype.onNodeCreated;

        nodeType.prototype.onNodeCreated = function () {
            const result = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

            // Add interactive button to launch the external viewer
            this.addWidget("button", "Show image into browser", null, async () => {
                await openWebViewer(this);
            });

            return result;
        };
    }
});

/**
 * Reads widget values, ensures the backend port is started, and opens a new browser tab.
 * @param {Object} nodeInstance - The active LiteGraph node instance.
 */
async function openWebViewer(nodeInstance) {
    const portWidget = nodeInstance.widgets.find((w) => w.name === "port");
    const lanWidget = nodeInstance.widgets.find((w) => w.name === "allow_lan");

    const port = portWidget ? portWidget.value : 8189;
    const allow_lan = lanWidget ? lanWidget.value : false;

    // Request backend to bind the port immediately
    await api.fetchApi("/adn/start_port", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port, allow_lan })
    });

    const targetUrl = `http://${window.location.hostname}:${port}`;
//    window.open(targetUrl, "_blank");
    const viewerWindow = window.open(targetUrl, `adn_web_viewer_${port}`);
    if (viewerWindow) {
        viewerWindow.focus();
    }
}
