/* ==============================================================================
  Module Name   : media_web_viewer.js
  Author        : ADN
  Version       : 2.0.0
  Date          : December 19 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  : locales/*.json

  Description :
    ComfyUI frontend extension to expose images and audio using http://<server>:<port>
    over WebSocket, with automatic i18n localization and language selector.

  Releases:
    1.0.0     Initial release
    1.0.1     Improve interface features and internationalization
    2.0.0     Generalize to Media Viewer ADN (unified image & audio preview)
   ============================================================================== */

// ==============================================================================
// APPLICATION METADATA
// ==============================================================================
const VIEWER_NAME = "ADN Media Viewer";
const VIEWER_VERSION = "v2.0.0";
const VIEWER_DATE = "December 19, 2026";
const VIEWER_CREDITS = `AdNovea® - ©2005-${new Date().getFullYear()}`;
const VIEWER_WEBSITE = "https://github.com/adnovea/comfyui-ADN-toolbox";
const VIEWER_COPYRIGHT = "Licence GPL3";

// ==============================================================================
// INTERNATIONALIZATION (i18n)
// ==============================================================================
const DEFAULT_TRANSLATIONS = {
    title: "Multi-Media Viewer (ADN)",
    grid_btn: "Grid (Batch)",
    single_btn: "Fullscreen",
    keep_history: "Keep history",
    history_all: "Keep all history",
    history_50: "Keep last 50 items",
    history_20: "Keep last 20 items",
    history_none: "None",
    clear_btn: "Clear",
    status_disconnected: "Disconnected",
    status_connected: "Connected",
    status_reconnecting: "Reconnecting...",
    counter_zero: "0 items",
    counter_one: "1 item",
    counter_many: "{count} items",
    zoom_label: "Zoom: {pct}%",
    info_btn_title: "About",
    about_description: "Real-time web media viewer (images & audio) for ComfyUI via WebSocket.",
    about_date_label: "Date",
    about_credits_label: "Credits",
    about_copyright_label: "Copyright",
    about_close_btn: "Close"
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

function t(key, params = {}) {
    let text = translations[key] || DEFAULT_TRANSLATIONS[key] || key;
    for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{${k}}`, v);
    }
    return text;
}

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

function updateCounterUI() {
    if (!counterEl) {
        return;
    }
    const count = mediaList.length;
    if (count === 0) {
        counterEl.textContent = t("counter_zero");
    } else if (count === 1) {
        counterEl.textContent = t("counter_one");
    } else {
        counterEl.textContent = t("counter_many", { count });
    }
}

function updateHistorySelectorUI() {
    const historySelectEl = document.getElementById("history-limit-select");
    if (!historySelectEl) {
        return;
    }
    const currentValue = historySelectEl.value || historyLimitMode;
    const options = [
        { value: "all", key: "history_all" },
        { value: "50", key: "history_50" },
        { value: "20", key: "history_20" },
        { value: "none", key: "history_none" }
    ];

    historySelectEl.innerHTML = "";
    options.forEach((opt) => {
        const optionEl = document.createElement("option");
        optionEl.value = opt.value;
        optionEl.textContent = t(opt.key);
        historySelectEl.appendChild(optionEl);
    });
    historySelectEl.value = currentValue;
}

function updateAboutModalUI() {
    const infoBtnEl = document.getElementById("info-btn");
    if (infoBtnEl) {
        infoBtnEl.title = t("info_btn_title");
        infoBtnEl.setAttribute("aria-label", t("info_btn_title"));
    }

    const modalEl = document.getElementById("about-modal");
    if (!modalEl) {
        return;
    }

    const descEl = modalEl.querySelector("[data-about='description']");
    const dateLabelEl = modalEl.querySelector("[data-about='date-label']");
    const creditsLabelEl = modalEl.querySelector("[data-about='credits-label']");
    const copyrightLabelEl = modalEl.querySelector("[data-about='copyright-label']");
    const closeBtnEl = modalEl.querySelector("[data-about='close-btn']");

    if (descEl) descEl.innerHTML = t("about_description");
    if (dateLabelEl) dateLabelEl.textContent = t("about_date_label");
    if (creditsLabelEl) creditsLabelEl.textContent = t("about_credits_label");
    if (copyrightLabelEl) copyrightLabelEl.textContent = t("about_copyright_label");
    if (closeBtnEl) closeBtnEl.textContent = t("about_close_btn");
}

function updateModeButtonUI() {
    const toggleBtn = document.getElementById("btn-toggle-mode");
    if (!toggleBtn) {
        return;
    }
    toggleBtn.textContent = currentMode === "grid" ? t("single_btn") : t("grid_btn");
}

function applyTranslationsToDOM() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (key) {
            el.textContent = t(key);
        }
    });
    updateModeButtonUI();
    updateHistorySelectorUI();
    updateAboutModalUI();
    updateConnectionStatusUI();
    updateCounterUI();
    updateToolbarInfo();
}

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

function initHistorySelector() {
    let historySelectEl = document.getElementById("history-limit-select");
    if (!historySelectEl) {
        historySelectEl = document.createElement("select");
        historySelectEl.id = "history-limit-select";
        historySelectEl.setAttribute("aria-label", "History limit");
        historySelectEl.style.backgroundColor = "#2a2a2a";
        historySelectEl.style.color = "#e0e0e0";
        historySelectEl.style.border = "1px solid #444";
        historySelectEl.style.borderRadius = "4px";
        historySelectEl.style.padding = "3px 6px";
        historySelectEl.style.fontSize = "12px";
        historySelectEl.style.cursor = "pointer";

        if (keepHistoryEl) {
            const parentLabel = keepHistoryEl.closest("label");
            if (parentLabel && parentLabel.parentElement) {
                parentLabel.parentElement.replaceChild(historySelectEl, parentLabel);
            } else if (keepHistoryEl.parentElement) {
                keepHistoryEl.parentElement.replaceChild(historySelectEl, keepHistoryEl);
            }
        } else {
            const clearBtn = document.getElementById("btn-clear");
            if (clearBtn && clearBtn.parentElement) {
                clearBtn.parentElement.insertBefore(historySelectEl, clearBtn);
            }
        }
    }

    historySelectEl.value = historyLimitMode;
    updateHistorySelectorUI();

    historySelectEl.addEventListener("change", (event) => {
        historyLimitMode = event.target.value;
        enforceHistoryLimit();
    });
}

function initAboutPopup() {
    if (!document.getElementById("info-btn") && statusEl && statusEl.parentElement) {
        const infoBtn = document.createElement("button");
        infoBtn.id = "info-btn";
        infoBtn.type = "button";
        infoBtn.textContent = "?";
        infoBtn.style.width = "20px";
        infoBtn.style.height = "20px";
        infoBtn.style.borderRadius = "50%";
        infoBtn.style.border = "1px solid #888";
        infoBtn.style.backgroundColor = "#2a2a2a";
        infoBtn.style.color = "#e0e0e0";
        infoBtn.style.fontSize = "12px";
        infoBtn.style.fontWeight = "bold";
        infoBtn.style.lineHeight = "18px";
        infoBtn.style.textAlign = "center";
        infoBtn.style.padding = "0";
        infoBtn.style.marginRight = "8px";
        infoBtn.style.cursor = "pointer";

        infoBtn.addEventListener("click", () => toggleAboutModal(true));
        statusEl.parentElement.insertBefore(infoBtn, statusEl);
    }

    if (!document.getElementById("about-modal")) {
        const overlay = document.createElement("div");
        overlay.id = "about-modal";
        overlay.style.display = "none";
        overlay.style.position = "fixed";
        overlay.style.inset = "0";
        overlay.style.backgroundColor = "rgba(0, 0, 0, 0.65)";
        overlay.style.zIndex = "9999";
        overlay.style.alignItems = "center";
        overlay.style.justifyContent = "center";

        overlay.innerHTML = `
            <div style="background:#1e1e1e;color:#e0e0e0;border:1px solid #444;border-radius:8px;padding:20px 24px;max-width:400px;width:90%;box-shadow:0 8px 24px rgba(0,0,0,0.5);font-family:sans-serif;font-size:13px;line-height:1.5;">
                <div style="font-size:16px;margin-bottom:8px;">
                    <strong style="color:#4da6ff;">${escapeHtml(VIEWER_NAME)}</strong> <span style="color:#aaa;font-size:13px;"> &nbsp; ${escapeHtml(VIEWER_VERSION)}</span>
                </div>
                <p data-about="description" style="margin:0 0 12px 0;color:#ccc;"></p>
                <div style="border-top:1px solid #333;padding-top:10px;margin-bottom:14px;font-size:12px;color:#bbb;">
                    <div><strong data-about="credits-label"></strong> : ${escapeHtml(VIEWER_CREDITS)}</div>
                    <div><strong data-about="date-label"></strong> : ${escapeHtml(VIEWER_DATE)}</div>
                    <div><strong data-about="copyright-label"></strong> : ${escapeHtml(VIEWER_COPYRIGHT)}</div>
                    <div><strong data-about="copyright-site"></strong> &#127760; : <a href="${escapeHtml(VIEWER_WEBSITE)}" target="_blank" rel="noopener noreferrer" style="color:#4da6ff;text-decoration:underline;">${escapeHtml(VIEWER_WEBSITE)}</a></div>
                </div>
                <div style="text-align:right;">
                    <button type="button" data-about="close-btn" style="background:#333;color:#fff;border:1px solid #555;border-radius:4px;padding:5px 14px;cursor:pointer;font-size:12px;"></button>
                </div>
            </div>
        `;

        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) {
                toggleAboutModal(false);
            }
        });

        const closeBtn = overlay.querySelector("[data-about='close-btn']");
        if (closeBtn) {
            closeBtn.addEventListener("click", () => toggleAboutModal(false));
        }

        document.body.appendChild(overlay);
    }

    updateAboutModalUI();
}

function toggleAboutModal(show) {
    const modalEl = document.getElementById("about-modal");
    if (!modalEl) {
        return;
    }
    modalEl.style.display = show ? "flex" : "none";
}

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
        selectEl.style.marginRight = "8px";

        const toolbarEl = document.querySelector(".toolbar, #toolbar, header") || (statusEl ? statusEl.parentElement : null);
        const anchorEl = document.getElementById("info-btn") || statusEl;
        if (toolbarEl) {
            if (anchorEl && anchorEl.parentElement === toolbarEl) {
                toolbarEl.insertBefore(selectEl, anchorEl);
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

async function initI18n() {
    const urlParams = new URLSearchParams(window.location.search);
    const forcedLang = urlParams.get("lang");
    const browserLang = navigator.language || navigator.userLanguage || "en";
    const initialLang = forcedLang || browserLang;

    initHistorySelector();
    initAboutPopup();
    await loadLanguage(initialLang);
    initLanguageSelector();
}

// ==============================================================================
// APPLICATION STATE
// ==============================================================================
let mediaList = [];
let currentIndex = 0;
let currentMode = "grid";
let historyLimitMode = "20";
const TOOLBAR_HEIGHT = 42;

let hoverTimer = null;
const HOVER_DELAY_MS = 1000;
const tooltipEl = document.getElementById("metadata-tooltip");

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

const viewerEl = document.getElementById("viewer");
const statusEl = document.getElementById("status");
const counterEl = document.getElementById("counter");
const zoomInfoEl = document.getElementById("zoom-info");
const filenameInfoEl = document.getElementById("filename-info");
const keepHistoryEl = document.getElementById("keep-history");

function enforceHistoryLimit() {
    if (historyLimitMode === "all") {
        return;
    }
    const maxItems = historyLimitMode === "none" ? 1 : parseInt(historyLimitMode, 10);
    if (!Number.isNaN(maxItems) && mediaList.length > maxItems) {
        mediaList = mediaList.slice(0, maxItems);
        if (currentIndex >= mediaList.length) {
            currentIndex = 0;
        }
        renderGallery();
    }
}

function getViewportSize() {
    const w = viewerEl.clientWidth > 0 ? viewerEl.clientWidth : window.innerWidth;
    const h = viewerEl.clientHeight > 0 ? viewerEl.clientHeight : Math.max(100, window.innerHeight - TOOLBAR_HEIGHT);
    return { w, h };
}

function getCurrentFullscreenTarget() {
    if (currentMode !== "single" || mediaList.length === 0) {
        return null;
    }
    const currentItem = viewerEl.querySelector(".item.current");
    if (!currentItem) {
        return null;
    }
    const img = currentItem.querySelector("img");
    const meta = mediaList[currentIndex];
    return img && meta ? { img, meta } : null;
}

function updateToolbarInfo() {
    if (!zoomInfoEl || !filenameInfoEl) {
        return;
    }
    if (currentMode !== "single" || mediaList.length === 0) {
        zoomInfoEl.style.display = "none";
        filenameInfoEl.style.display = "none";
        return;
    }

    const currentMeta = mediaList[currentIndex];
    const isAudio = currentMeta && (currentMeta.mediaType === "audio" || currentMeta.type === "audio");

    if (isAudio) {
        zoomInfoEl.style.display = "none";
    } else {
        const pct = Math.round(viewState.scale * 100);
        zoomInfoEl.textContent = t("zoom_label", { pct });
        zoomInfoEl.style.display = "inline";
    }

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

function clampPan() {
    const vp = getViewportSize();
    const scaledW = viewState.imgW * viewState.scale;
    const scaledH = viewState.imgH * viewState.scale;

    const maxPanX = Math.max(0, (scaledW - vp.w) / 2);
    const maxPanY = Math.max(0, (scaledH - vp.h) / 2);

    viewState.panX = Math.min(maxPanX, Math.max(-maxPanX, viewState.panX));
    viewState.panY = Math.min(maxPanY, Math.max(-maxPanY, viewState.panY));
}

function applyTransform() {
    const target = getCurrentFullscreenTarget();
    if (!target) {
        return;
    }
    clampPan();
    target.img.style.transform = `translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.scale})`;
    updateToolbarInfo();
}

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

function setDisplayMode(mode) {
    hideMetadataTooltip();
    currentMode = mode;
    viewerEl.className = mode;
    updateModeButtonUI();
    renderGallery();
}

function stepMedia(direction) {
    if (mediaList.length === 0) {
        return;
    }
    currentIndex = (currentIndex + direction + mediaList.length) % mediaList.length;
    renderGallery();
}

function clearGallery() {
    mediaList = [];
    currentIndex = 0;
    renderGallery();
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function hideMetadataTooltip() {
    if (hoverTimer !== null) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
    }
    const tip = tooltipEl || document.getElementById("metadata-tooltip");
    if (tip) {
        tip.style.display = "none";
        tip.innerHTML = "";
    }
}

function showMetadataTooltip(metadata, clientX, clientY) {
    const tip = tooltipEl || document.getElementById("metadata-tooltip");
    if (!tip || !metadata || typeof metadata !== "object") {
        return;
    }
    const entries = Object.entries(metadata).filter(
        ([k, v]) => k && v !== null && v !== undefined && String(v).trim() !== ""
    );
    if (entries.length === 0) {
        return;
    }

    tip.innerHTML = entries
        .map(([key, val]) => {
            const displayVal = (typeof val === "object" && val !== null) ? JSON.stringify(val) : String(val);
            return `<div class="meta-row"><span class="meta-key">${escapeHtml(key)} :</span> ${escapeHtml(displayVal)}</div>`;
        })
        .join("");

    tip.style.display = "block";

    const offset = 14;
    const rect = tip.getBoundingClientRect();
    let left = clientX + offset;
    let top = clientY + offset;

    if (left + rect.width > window.innerWidth - 8) {
        left = Math.max(8, clientX - rect.width - offset);
    }
    if (top + rect.height > window.innerHeight - 8) {
        top = Math.max(8, window.innerHeight - rect.height - 8);
    }

    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
}

function bindHoverMetadata(element, metadata) {
    element.addEventListener("mouseenter", (event) => {

        if (currentMode !== "grid" || event.target.tagName === "AUDIO") {
            return;
        }
        if (!metadata || Object.keys(metadata).length === 0) {
            return;
        }
        const enterX = event.clientX;
        const enterY = event.clientY;
        hideMetadataTooltip();
        hoverTimer = setTimeout(() => {
            showMetadataTooltip(metadata, enterX, enterY);
        }, HOVER_DELAY_MS);
    });

    element.addEventListener("mouseleave", () => {
        hideMetadataTooltip();
    });

    element.addEventListener("mousedown", () => {
        hideMetadataTooltip();
    });
}

function renderGallery() {
    hideMetadataTooltip();
    const navButtons = Array.from(viewerEl.querySelectorAll(".nav-btn"));
    viewerEl.innerHTML = "";
    navButtons.forEach((btn) => viewerEl.appendChild(btn));

    updateCounterUI();

    mediaList.forEach((mediaObj, index) => {
        const card = document.createElement("div");
        card.className = "item" + (index === currentIndex ? " current" : "");

        const badge = document.createElement("span");
        badge.className = "badge";

        const isAudio = mediaObj.mediaType === "audio" || mediaObj.type === "audio";

        if (isAudio) {
            badge.textContent = `#${index + 1} (${mediaObj.duration}s • ${mediaObj.sample_rate}Hz • ${mediaObj.channels}ch)`;

            const body = document.createElement("div");
            body.className = "audio-card-body";

            const icon = document.createElement("div");
            icon.className = "audio-icon";
            icon.innerHTML = "&#127925;";

            const audioEl = document.createElement("audio");
            audioEl.controls = true;
            audioEl.preload = "metadata";
            audioEl.src = `data:${mediaObj.mime || "audio/flac"};base64,${mediaObj.b64}`;

            body.addEventListener("click", (event) => {
                if (event.target === audioEl) {
                    return;
                }
                if (currentMode === "grid") {
                    currentIndex = index;
                    setDisplayMode("single");
                } else {
                    setDisplayMode("grid");
                }
            });

            body.appendChild(icon);
            body.appendChild(audioEl);
            card.appendChild(badge);
            card.appendChild(body);
        } else {
            badge.textContent = `#${index + 1} (${mediaObj.w}x${mediaObj.h})`;

            const img = document.createElement("img");
            img.src = "data:image/jpeg;base64," + mediaObj.b64;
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

            card.appendChild(badge);
            card.appendChild(img);
        }

        const rawName = mediaObj && mediaObj.filename ? mediaObj.filename : "";
        const fname = rawName !== "None" ? rawName : "";
        if (currentMode === "grid" && fname) {
            const caption = document.createElement("div");
            caption.className = "filename-caption";
            caption.textContent = fname;
            caption.title = fname;
            card.appendChild(caption);
        }

        bindHoverMetadata(card, mediaObj.metadata);
        viewerEl.appendChild(card);
    });

    if (currentMode === "single") {
        requestAnimationFrame(() => resetFullscreenTransform());
    } else {
        updateToolbarInfo();
    }
}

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
        const incoming = [
            ...(Array.isArray(payload.images) ? payload.images.map((item) => ({ ...item, mediaType: "image" })) : []),
            ...(Array.isArray(payload.audios) ? payload.audios.map((item) => ({ ...item, mediaType: "audio" })) : [])
        ];
        if (incoming.length === 0) {
            return;
        }

        if (historyLimitMode === "none") {
            mediaList = incoming;
        } else if (historyLimitMode === "all") {
            mediaList = incoming.concat(mediaList);
        } else {
            const maxItems = parseInt(historyLimitMode, 10);
            mediaList = incoming.concat(mediaList).slice(0, maxItems);
        }

        currentIndex = 0;
        renderGallery();
    };
}

function initEventListeners() {
    document.getElementById("btn-toggle-mode").addEventListener("click", () => {
        setDisplayMode(currentMode === "grid" ? "single" : "grid");
    });
    document.getElementById("btn-clear").addEventListener("click", clearGallery);
    document.getElementById("prev-btn").addEventListener("click", () => stepMedia(-1));
    document.getElementById("next-btn").addEventListener("click", () => stepMedia(1));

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
        if (viewState.isSmallImage || mediaList.length === 0 || !getCurrentFullscreenTarget()) {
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
        const modalEl = document.getElementById("about-modal");
        if (event.key === "Escape" && modalEl && modalEl.style.display === "flex") {
            toggleAboutModal(false);
            return;
        }
        if (currentMode === "single") {
            if (event.key === "ArrowLeft") stepMedia(-1);
            if (event.key === "ArrowRight") stepMedia(1);
            if (event.key === "Escape") setDisplayMode("grid");
        }
    });
}

(async () => {
    await initI18n();
    initEventListeners();
    connectWebSocket();
})();


