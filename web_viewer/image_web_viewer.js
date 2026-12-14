/* ==============================================================================
  Module Name   : image_web_viewer.js
  Author        : ADN
  Version       : 1.9.0
  Date          : December 14 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  : locales/*.json
  
  Description :
    ComfyUI frontend extension to expose image using a http://<server>:<port>
    using web socket, with automatic i18n localization and language selector.
   ============================================================================== */

// ==============================================================================
// INTERNATIONALIZATION (i18n)
// ==============================================================================
const DEFAULT_TRANSLATIONS = {
    title: "Multi-Image Viewer (ADN)",
    grid_btn: "Grid (Batch)",
    single_btn: "Fullscreen",
    keep_history: "Keep history",
    clear_btn: "Clear",
    status_disconnected: "Disconnected",
    status_connected: "Connected",
    status_reconnecting: "Reconnecting...",
    counter_zero: "0 images",
    counter_one: "1 image",
    counter_many: "{count} images",
    zoom_label: "Zoom: {pct}%"
};

const SUPPORTED_LANGUAGES = [
    { code: "en", file: "en", label: "English" },
    { code: "fr", file: "fr", label: "Français" },
    { code: "de", file: "de", label: "Deutsch" },
    { code: "es", file: "es", label: "Español" },
    { code: "it", file: "it", label: "Italiano" },
    { code: "pt", file: "pt", label: "Português" },
    { code: "zh", file: "zh", label: "简体中文" },
    { code: "zh-tw", file: "zh-TW", label: "繁體中文" },
    { code: "hi", file: "hi", label: "हिन्दी" },
    { code: "id", file: "id", label: "Bahasa Indonesia" },
    { code: "ar", file: "ar", label: "العربية" },
    { code: "bn", file: "bn", label: "বাংলা" },
    { code: "ja", file: "ja", label: "日本語" },
    { code: "ko", file: "ko", label: "한국어" },
    { code: "ur", file: "ur", label: "اردو" }
];

let currentLang = "en";
let translations = { ...DEFAULT_TRANSLATIONS };
let wsConnectionState = "disconnected";

/**
 * Translates a key and interpolates optional {param} placeholders.
 * @param {string} key - Translation key.
 * @param {object} [params={}] - Key-value replacement parameters.
 * @returns {string}
 */
function t(key, params = {}) {
    let text = translations[key] || DEFAULT_TRANSLATIONS[key] || key;
    for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, v);
    }
    return text;
}

/**
 * Resolves a language tag to a supported language entry.
 * @param {string} rawLang - Raw browser or URL language tag.
 * @returns {{code: string, file: string, label: string}}
 */
function resolveSupportedLanguage(rawLang) {
    const normalized = String(rawLang || "en").trim().toLowerCase();
    const exact = SUPPORTED_LANGUAGES.find((item) => item.code === normalized);
    if (exact) {
        return exact;
    }
    const base = normalized.split("-")[0];
    const baseMatch = SUPPORTED_LANGUAGES.find((item) => item.code === base);
    return baseMatch || SUPPORTED_LANGUAGES.find((item) => item.code === "en");
}

/**
 * Updates the WebSocket status label using the active translation dictionary.
 */
function updateConnectionStatusUI() {
    if (!statusEl) {
        return;
    }
    if (wsConnectionState === "connected") {
        statusEl.textContent = t("status_connected");
    } else if (wsConnectionState === "reconnecting") {
        statusEl.textContent = t("status_reconnecting");
    } else {
        statusEl.textContent = t("status_disconnected");
    }
}

/**
 * Updates the image counter label using the active translation dictionary.
 */
function updateCounterUI() {
    if (!counterEl) {
        return;
    }
    const count = imagesList.length;
    if (count === 0) {
        counterEl.textContent = t("counter_zero");
    } else if (count === 1) {
        counterEl.textContent = t("counter_one");
    } else {
        counterEl.textContent = t("counter_many", { count });
    }
}

/**
 * Applies loaded translations to all DOM elements carrying a [data-i18n] attribute
 * and refreshes dynamic UI labels.
 */
function applyTranslationsToDOM() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (key) {
            el.textContent = t(key);
        }
    });
    updateConnectionStatusUI();
    updateCounterUI();
    updateToolbarInfo();
}

/**
 * Loads locales/{file}.json for the requested language and applies translations.
 * @param {string} rawLang - Language code to load.
 */
async function loadLanguage(rawLang) {
    const entry = resolveSupportedLanguage(rawLang);

    try {
        const response = await fetch(`/locales/${entry.file}.json`, { cache: "no-cache" });
        if (response.ok) {
            const loaded = await response.json();
            translations = { ...DEFAULT_TRANSLATIONS, ...loaded };
            currentLang = entry.code;
        } else if (entry.code !== "en") {
            const fallbackResponse = await fetch("/locales/en.json", { cache: "no-cache" });
            if (fallbackResponse.ok) {
                translations = { ...DEFAULT_TRANSLATIONS, ...(await fallbackResponse.json()) };
            } else {
                translations = { ...DEFAULT_TRANSLATIONS };
            }
            currentLang = "en";
        } else {
            translations = { ...DEFAULT_TRANSLATIONS };
            currentLang = "en";
        }
    } catch (err) {
        console.warn(`[i18n] Could not load locale '${entry.file}', using built-in English fallback.`, err);
        translations = { ...DEFAULT_TRANSLATIONS };
        currentLang = "en";
    }

    const selectEl = document.getElementById("lang-select");
    if (selectEl && selectEl.value !== currentLang) {
        selectEl.value = currentLang;
    }

    applyTranslationsToDOM();
}

/**
 * Populates or injects the language dropdown selector in the toolbar.
 */
function initLanguageSelector() {
    let selectEl = document.getElementById("lang-select");

    if (!selectEl) {
        selectEl = document.createElement("select");
        selectEl.id = "lang-select";
        selectEl.setAttribute("aria-label", "Language");
        selectEl.style.backgroundColor = "#2a2a2a";
        selectEl.style.color = "#e0e0e0";
        selectEl.style.border = "1px solid #444";
        selectEl.style.borderRadius = "4px";
        selectEl.style.padding = "3px 6px";
        selectEl.style.fontSize = "12px";
        selectEl.style.cursor = "pointer";
        selectEl.style.marginLeft = "8px";

        const toolbarEl = document.querySelector(".toolbar, #toolbar, header") || (statusEl ? statusEl.parentElement : null);
        if (toolbarEl) {
            if (statusEl && statusEl.parentElement === toolbarEl) {
                toolbarEl.insertBefore(selectEl, statusEl);
            } else {
                toolbarEl.appendChild(selectEl);
            }
        }
    }

    selectEl.innerHTML = "";
    SUPPORTED_LANGUAGES.forEach((lang) => {
        const option = document.createElement("option");
        option.value = lang.code;
        option.textContent = lang.label;
        selectEl.appendChild(option);
    });

    selectEl.value = currentLang;
    selectEl.addEventListener("change", async (event) => {
        await loadLanguage(event.target.value);
    });
}

/**
 * Detects browser or URL language, initializes the selector, and loads translations.
 */
async function initI18n() {
    const urlParams = new URLSearchParams(window.location.search);
    const forcedLang = urlParams.get("lang");
    const browserLang = navigator.language || navigator.userLanguage || "en";
    const initialLang = forcedLang || browserLang;

    await loadLanguage(initialLang);
    initLanguageSelector();
}

// ==============================================================================
// APPLICATION STATE
// ==============================================================================
let imagesList = [];
let currentIndex = 0;
let currentMode = "grid";
const MAX_HISTORY_ITEMS = 50;
const TOOLBAR_HEIGHT = 42;

// Hover tooltip state for grid mode
let hoverTimer = null;
const HOVER_DELAY_MS = 1000;
const tooltipEl = document.getElementById("metadata-tooltip");

// Zoom and pan state for fullscreen mode
let viewState = {
    scale: 1,
    minScale: 1,
    maxScale: 1,
    panX: 0,
    panY: 0,
    imgW: 0,
    imgH: 0,
    isSmallImage: false,
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0
};

// DOM references
const viewerEl = document.getElementById("viewer");
const statusEl = document.getElementById("status");
const counterEl = document.getElementById("counter");
const zoomInfoEl = document.getElementById("zoom-info");
const filenameInfoEl = document.getElementById("filename-info");
const keepHistoryEl = document.getElementById("keep-history");

/**
 * Returns the guaranteed viewport dimensions for the viewer area.
 * @returns {{w: number, h: number}}
 */
function getViewportSize() {
    const w = viewerEl.clientWidth > 0 ? viewerEl.clientWidth : window.innerWidth;
    const h = viewerEl.clientHeight > 0 ? viewerEl.clientHeight : Math.max(100, window.innerHeight - TOOLBAR_HEIGHT);
    return { w, h };
}

/**
 * Returns the currently active image element and metadata in fullscreen mode.
 * @returns {{img: HTMLImageElement, meta: object}|null}
 */
function getCurrentFullscreenTarget() {
    if (currentMode !== "single" || imagesList.length === 0) {
        return null;
    }
    const currentItem = viewerEl.querySelector(".item.current");
    if (!currentItem) {
        return null;
    }
    const img = currentItem.querySelector("img");
    const meta = imagesList[currentIndex];
    return img && meta ? { img, meta } : null;
}

/**
 * Updates the zoom percentage and filename indicators in the toolbar.
 */
function updateToolbarInfo() {
    if (!zoomInfoEl || !filenameInfoEl) {
        return;
    }
    if (currentMode !== "single" || imagesList.length === 0) {
        zoomInfoEl.style.display = "none";
        filenameInfoEl.style.display = "none";
        return;
    }
    const pct = Math.round(viewState.scale * 100);
    zoomInfoEl.textContent = t("zoom_label", { pct });
    zoomInfoEl.style.display = "inline";

    const currentMeta = imagesList[currentIndex];
    const rawName = currentMeta && currentMeta.filename ? currentMeta.filename : "";
    const fname = rawName !== "None" ? rawName : "";
    if (fname) {
        filenameInfoEl.textContent = fname;
        filenameInfoEl.style.display = "inline";
    } else {
        filenameInfoEl.textContent = "";
        filenameInfoEl.style.display = "none";
    }
}

/**
 * Clamps pan offsets so the image stays within valid display bounds.
 */
function clampPan() {
    const vp = getViewportSize();
    const scaledW = viewState.imgW * viewState.scale;
    const scaledH = viewState.imgH * viewState.scale;

    const maxPanX = Math.max(0, (scaledW - vp.w) / 2);
    const maxPanY = Math.max(0, (scaledH - vp.h) / 2);

    viewState.panX = Math.min(maxPanX, Math.max(-maxPanX, viewState.panX));
    viewState.panY = Math.min(maxPanY, Math.max(-maxPanY, viewState.panY));
}

/**
 * Applies the current transform (pan + scale) to the active fullscreen image.
 */
function applyTransform() {
    const target = getCurrentFullscreenTarget();
    if (!target) {
        return;
    }
    clampPan();
    target.img.style.transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.scale})`;
    updateToolbarInfo();
}

/**
 * Initializes scale bounds and resets pan for the current fullscreen image.
 */
function resetFullscreenTransform() {
    const target = getCurrentFullscreenTarget();
    if (!target) {
        updateToolbarInfo();
        return;
    }
    const { img, meta } = target;
    const vp = getViewportSize();

    const w = img.naturalWidth > 0 ? img.naturalWidth : meta.w;
    const h = img.naturalHeight > 0 ? img.naturalHeight : meta.h;
    viewState.imgW = w;
    viewState.imgH = h;

    img.style.width = `${w}px`;
    img.style.height = `${h}px`;

    const isSmallerThanViewport = w <= vp.w && h <= vp.h;
    viewState.isSmallImage = isSmallerThanViewport;
    viewState.panX = 0;
    viewState.panY = 0;
    viewState.isDragging = false;
    viewState.hasMoved = false;
    img.classList.remove("dragging");

    const fitScale = Math.min(vp.w / w, vp.h / h);

    if (isSmallerThanViewport) {
        viewState.minScale = fitScale;
        viewState.maxScale = fitScale;
        viewState.scale = fitScale;
    } else {
        viewState.minScale = fitScale;
        viewState.maxScale = 1.0;
        viewState.scale = 1.0;
    }

    applyTransform();
}

/**
 * Switches the display layout between 'grid' and 'single' (fullscreen carousel).
 * @param {string} mode - Target display mode ('grid' or 'single').
 */
function setDisplayMode(mode) {
    hideMetadataTooltip();
    currentMode = mode;
    viewerEl.className = mode;
    document.getElementById("btn-grid").classList.toggle("active", mode === "grid");
    document.getElementById("btn-single").classList.toggle("active", mode === "single");
    renderGallery();
}

/**
 * Navigates forward or backward in fullscreen carousel mode.
 * @param {number} direction - Step offset (-1 for previous, +1 for next).
 */
function stepImage(direction) {
    if (imagesList.length === 0) {
        return;
    }
    currentIndex = (currentIndex + direction + imagesList.length) % imagesList.length;
    renderGallery();
}

/**
 * Clears all stored images from browser memory and resets the view.
 */
function clearGallery() {
    imagesList = [];
    currentIndex = 0;
    renderGallery();
}

/**
 * Escapes HTML special characters to prevent markup injection in tooltip values.
 * @param {any} value - Raw metadata value.
 * @returns {string}
 */
function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Cancels any pending hover timer and hides the metadata tooltip.
 */
function hideMetadataTooltip() {
    if (hoverTimer !== null) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
    }
    if (tooltipEl) {
        tooltipEl.style.display = "none";
        tooltipEl.innerHTML = "";
    }
}

/**
 * Populates and positions the metadata tooltip near the cursor within viewport bounds.
 * @param {object} metadata - Key-value metadata dictionary.
 * @param {number} clientX - Cursor X coordinate.
 * @param {number} clientY - Cursor Y coordinate.
 */
function showMetadataTooltip(metadata, clientX, clientY) {
    if (!tooltipEl || !metadata || typeof metadata !== "object") {
        return;
    }
    const entries = Object.entries(metadata).filter(
        ([k, v]) => k && v !== null && v !== undefined && String(v).trim() !== ""
    );
    if (entries.length === 0) {
        return;
    }

    tooltipEl.innerHTML = entries
        .map(([key, val]) => `<div class="meta-row"><span class="meta-key">${escapeHtml(key)} :</span> ${escapeHtml(val)}</div>`)
        .join("");

    tooltipEl.style.display = "block";

    const offset = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let left = clientX + offset;
    let top = clientY + offset;

    if (left + rect.width > window.innerWidth - 8) {
        left = Math.max(8, clientX - rect.width - offset);
    }
    if (top + rect.height > window.innerHeight - 8) {
        top = Math.max(8, window.innerHeight - rect.height - 8);
    }

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
}

/**
 * Rebuilds the DOM gallery elements based on the current imagesList and display mode.
 */
function renderGallery() {
    hideMetadataTooltip();
    const navButtons = Array.from(viewerEl.querySelectorAll(".nav-btn"));
    viewerEl.innerHTML = "";
    navButtons.forEach((btn) => viewerEl.appendChild(btn));

    updateCounterUI();

    imagesList.forEach((imgObj, index) => {
        const card = document.createElement("div");
        card.className = "item" + (index === currentIndex ? " current" : "");

        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = `#${index + 1} (${imgObj.w}x${imgObj.h})`;

        const img = document.createElement("img");
        img.src = "data:image/jpeg;base64," + imgObj.b64;
        img.draggable = false;

        img.addEventListener("dragstart", (event) => {
            event.preventDefault();
        });

        img.addEventListener("click", (event) => {
            if (event.button !== 0) {
                return;
            }
            if (currentMode === "grid") {
                currentIndex = index;
                setDisplayMode("single");
            } else if (!viewState.hasMoved) {
                setDisplayMode("grid");
            }
            viewState.hasMoved = false;
        });

        img.addEventListener("mouseenter", (event) => {
            if (currentMode !== "grid") {
                return;
            }
            const meta = imgObj.metadata;
            if (!meta || Object.keys(meta).length === 0) {
                return;
            }
            const enterX = event.clientX;
            const enterY = event.clientY;
            hideMetadataTooltip();
            hoverTimer = setTimeout(() => {
                showMetadataTooltip(meta, enterX, enterY);
            }, HOVER_DELAY_MS);
        });

        img.addEventListener("mouseleave", () => {
            hideMetadataTooltip();
        });

        img.addEventListener("mousedown", () => {
            hideMetadataTooltip();
        });

        card.appendChild(badge);
        card.appendChild(img);

        const rawName = imgObj && imgObj.filename ? imgObj.filename : "";
        const fname = rawName !== "None" ? rawName : "";
        if (currentMode === "grid" && fname) {
            const caption = document.createElement("div");
            caption.className = "filename-caption";
            caption.textContent = fname;
            caption.title = fname;
            card.appendChild(caption);
        }

        viewerEl.appendChild(card);
    });

    if (currentMode === "single") {
        requestAnimationFrame(() => resetFullscreenTransform());
    } else {
        updateToolbarInfo();
    }
}

/**
 * Establishes and maintains an auto-reconnecting WebSocket connection to the backend.
 */
function connectWebSocket() {
    const ws = new WebSocket(`ws://${location.host}/ws`);

    ws.onopen = () => {
        wsConnectionState = "connected";
        statusEl.className = "connected";
        updateConnectionStatusUI();
    };

    ws.onclose = () => {
        wsConnectionState = "reconnecting";
        statusEl.className = "";
        updateConnectionStatusUI();
        setTimeout(connectWebSocket, 1500);
    };

    ws.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        if (!payload.images) {
            return;
        }

        if (keepHistoryEl.checked) {
            imagesList = payload.images.concat(imagesList).slice(0, MAX_HISTORY_ITEMS);
        } else {
            imagesList = payload.images;
        }

        currentIndex = 0;
        renderGallery();
    };
}

/**
 * Binds UI toolbar buttons, mouse wheel zoom, drag pan, and keyboard shortcuts.
 */
function initEventListeners() {
    document.getElementById("btn-grid").addEventListener("click", () => setDisplayMode("grid"));
    document.getElementById("btn-single").addEventListener("click", () => setDisplayMode("single"));
    document.getElementById("btn-clear").addEventListener("click", clearGallery);
    document.getElementById("prev-btn").addEventListener("click", () => stepImage(-1));
    document.getElementById("next-btn").addEventListener("click", () => stepImage(1));

    viewerEl.addEventListener("mousedown", (event) => {
        if (currentMode !== "single" || event.button !== 0) {
            return;
        }
        if (event.target.closest(".nav-btn")) {
            return;
        }
        const target = getCurrentFullscreenTarget();
        if (!target) {
            return;
        }
        event.preventDefault();
        viewState.hasMoved = false;

        if (!viewState.isSmallImage) {
            viewState.isDragging = true;
            viewState.startX = event.clientX;
            viewState.startY = event.clientY;
            viewState.origPanX = viewState.panX;
            viewState.origPanY = viewState.panY;
            target.img.classList.add("dragging");
        }
    }, true);

    document.addEventListener("wheel", (event) => {
        if (currentMode !== "single" || !viewerEl.contains(event.target)) {
            return;
        }
        if (viewState.isSmallImage || imagesList.length === 0) {
            return;
        }
        event.preventDefault();

        const oldScale = viewState.scale;
        const zoomFactor = 1.15;
        const rawNextScale = event.deltaY < 0
            ? oldScale * zoomFactor
            : oldScale / zoomFactor;

        const newScale = Math.min(viewState.maxScale, Math.max(viewState.minScale, rawNextScale));
        if (newScale === oldScale) {
            return;
        }

        const rect = viewerEl.getBoundingClientRect();
        const mouseX = event.clientX - (rect.left + rect.width / 2);
        const mouseY = event.clientY - (rect.top + rect.height / 2);

        const ratio = newScale / oldScale;
        viewState.panX = mouseX - (mouseX - viewState.panX) * ratio;
        viewState.panY = mouseY - (mouseY - viewState.panY) * ratio;
        viewState.scale = newScale;

        applyTransform();
    }, { capture: true, passive: false });

    window.addEventListener("mousemove", (event) => {
        if (!viewState.isDragging || currentMode !== "single") {
            return;
        }
        const dx = event.clientX - viewState.startX;
        const dy = event.clientY - viewState.startY;

        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            viewState.hasMoved = true;
        }

        viewState.panX = viewState.origPanX + dx;
        viewState.panY = viewState.origPanY + dy;
        applyTransform();
    }, true);

    window.addEventListener("mouseup", (event) => {
        if (!viewState.isDragging || event.button !== 0) {
            return;
        }
        viewState.isDragging = false;
        const target = getCurrentFullscreenTarget();
        if (target) {
            target.img.classList.remove("dragging");
        }
    }, true);

    window.addEventListener("resize", () => {
        if (currentMode === "single") {
            resetFullscreenTransform();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (currentMode === "single") {
            if (event.key === "ArrowLeft") stepImage(-1);
            if (event.key === "ArrowRight") stepImage(1);
            if (event.key === "Escape") setDisplayMode("grid");
        }
    });
}

// Initialize i18n first, then bind listeners and connect WebSocket
(async () => {
    await initI18n();
    initEventListeners();
    connectWebSocket();
})();
