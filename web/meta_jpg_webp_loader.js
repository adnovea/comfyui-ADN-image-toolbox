/* ==============================================================================
  Module Name   : meta_jpg_webp_loader.js
  Author        : ADN
  Version       : 1.1.0
  Date          : December 10 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  : 
  
  Description :
    ComfyUI frontend extension to intercept JPEG/WEBP drag-and-drop events,
    parse embedded EXIF UserComment JSON metadata, and load the
    corresponding workflow graph onto the canvas without spawning a duplicate
    LoadImage node.
   ============================================================================== */

import { app } from "../../scripts/app.js";

/**
 * Parses a raw TIFF binary block to locate and decode the EXIF UserComment (tag 0x9286).
 *
 * @param {DataView} view - DataView covering the entire dropped file buffer.
 * @param {number} tiffStart - Byte offset where the TIFF header ("II" or "MM") begins.
 * @returns {string|null} The decoded JSON string if found, otherwise null.
 */
function parseTiffUserComment(view, tiffStart) {
    if (tiffStart + 8 > view.byteLength) return null;

    // Determine byte order: 0x4949 ("II") = Little Endian, 0x4D4D ("MM") = Big Endian
    const byteOrder = view.getUint16(tiffStart);
    if (byteOrder !== 0x4949 && byteOrder !== 0x4D4D) return null;
    const littleEndian = byteOrder === 0x4949;

    const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
    const ifd0Start = tiffStart + firstIfdOffset;
    if (ifd0Start + 2 > view.byteLength) return null;

    const entries = view.getUint16(ifd0Start, littleEndian);

    // Locate the ExifIFDPointer tag (0x8769) inside IFD0
    let exifIfdOffset = null;
    for (let i = 0; i < entries; i++) {
        const entryOffset = ifd0Start + 2 + i * 12;
        if (entryOffset + 12 > view.byteLength) break;

        if (view.getUint16(entryOffset, littleEndian) === 0x8769) {
            exifIfdOffset = view.getUint32(entryOffset + 8, littleEndian);
            break;
        }
    }

    // Parse Exif SubIFD to locate the UserComment tag (0x9286)
    if (exifIfdOffset !== null) {
        const exifIfdStart = tiffStart + exifIfdOffset;
        if (exifIfdStart + 2 > view.byteLength) return null;

        const exifEntries = view.getUint16(exifIfdStart, littleEndian);

        for (let i = 0; i < exifEntries; i++) {
            const entryOffset = exifIfdStart + 2 + i * 12;
            if (entryOffset + 12 > view.byteLength) break;

            if (view.getUint16(entryOffset, littleEndian) === 0x9286) {
                const count = view.getUint32(entryOffset + 4, littleEndian);
                const valueOffset = tiffStart + view.getUint32(entryOffset + 8, littleEndian);

                if (count <= 8 || valueOffset + count > view.byteLength) return null;

                // Skip the 8-byte character code prefix ("ASCII\0\0\0") and decode UTF-8 payload
                const bytes = new Uint8Array(view.buffer, valueOffset + 8, count - 8);
                return new TextDecoder("utf-8").decode(bytes);
            }
        }
    }
    return null;
}

/**
 * Extracts and decodes the EXIF UserComment (tag 0x9286) from a JPEG ArrayBuffer.
 *
 * @param {ArrayBuffer} buffer - Raw binary content of the dropped JPEG file.
 * @returns {string|null} The decoded JSON string if found, otherwise null.
 */
function extractJpegExifUserComment(buffer) {
    const view = new DataView(buffer);

    // Verify JPEG SOI (Start of Image) marker (0xFFD8)
    if (view.byteLength < 4 || view.getUint16(0) !== 0xFFD8) return null;

    let offset = 2;
    while (offset + 2 <= view.byteLength) {
        // Every JPEG marker must begin with 0xFF
        if (view.getUint8(offset) !== 0xFF) break;

        // Skip optional 0xFF fill bytes preceding a marker (ITU-T T.81)
        while (offset < view.byteLength && view.getUint8(offset) === 0xFF) {
            offset++;
        }
        if (offset >= view.byteLength) break;

        const markerByte = view.getUint8(offset);
        offset += 1;

        // Stop scanning once Start of Scan (SOS, 0xFFDA) or End of Image (EOI, 0xFFD9) is reached
        if (markerByte === 0xDA || markerByte === 0xD9) {
            break;
        }

        // Skip standalone markers without a length field (TEM 0x01, RST0-RST7 0xD0-0xD7, SOI 0xD8)
        if (markerByte === 0x01 || (markerByte >= 0xD0 && markerByte <= 0xD8)) {
            continue;
        }

        // Ensure 2 bytes are available for the segment length
        if (offset + 2 > view.byteLength) break;
        const length = view.getUint16(offset);
        if (length < 2 || offset + length > view.byteLength) break;

        // Check for APP1 marker (0xFFE1) where EXIF data is stored
        if (markerByte === 0xE1 && length >= 8) {
            const exifHeader = String.fromCharCode(
                view.getUint8(offset + 2),
                view.getUint8(offset + 3),
                view.getUint8(offset + 4),
                view.getUint8(offset + 5)
            );

            if (exifHeader === "Exif" && view.getUint16(offset + 6) === 0x0000) {
                // TIFF header starts 8 bytes after the APP1 marker length field
                return parseTiffUserComment(view, offset + 8);
            }
        }

        // Advance past the current segment payload
        offset += length;
    }
    return null;
}


/**
 * Extracts and decodes the EXIF UserComment (tag 0x9286) from a WebP (RIFF) ArrayBuffer.
 *
 * @param {ArrayBuffer} buffer - Raw binary content of the dropped WebP file.
 * @returns {string|null} The decoded JSON string if found, otherwise null.
 */
function extractWebpExifUserComment(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12) return null;

    // Verify RIFF container and WEBP signature
    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    const webp = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
    if (riff !== "RIFF" || webp !== "WEBP") return null;

    // Iterate through RIFF chunks starting after the 12-byte file header
    let offset = 12;
    while (offset + 8 <= view.byteLength) {
        const chunkFourCC = String.fromCharCode(
            view.getUint8(offset),
            view.getUint8(offset + 1),
            view.getUint8(offset + 2),
            view.getUint8(offset + 3)
        );
        // RIFF chunk sizes are always encoded in Little Endian
        const chunkSize = view.getUint32(offset + 4, true);
        const chunkDataStart = offset + 8;

        // Check for the "EXIF" chunk where EXIF data is stored
        if (chunkFourCC === "EXIF") {
            let tiffStart = chunkDataStart;

            // Skip optional 6-byte "Exif\0\0" header if prepended by the encoder (e.g., Pillow)
            if (chunkDataStart + 6 <= view.byteLength) {
                const prefix = String.fromCharCode(
                    view.getUint8(chunkDataStart),
                    view.getUint8(chunkDataStart + 1),
                    view.getUint8(chunkDataStart + 2),
                    view.getUint8(chunkDataStart + 3)
                );
                if (prefix === "Exif" && view.getUint16(chunkDataStart + 4) === 0x0000) {
                    tiffStart += 6;
                }
            }

            return parseTiffUserComment(view, tiffStart);
        }

        // Skip non-EXIF chunks, accounting for 1-byte padding on odd chunk sizes
        offset = chunkDataStart + chunkSize + (chunkSize % 2);
    }
    return null;
}

// Register the ComfyUI frontend extension
app.registerExtension({
    name: "ADN.JpgWebpWorkflowLoader",
    setup() {
        // Attach a capture-phase drop listener to intercept JPEG/WebP files before ComfyUI's default handler
        document.addEventListener(
            "drop",
            async (e) => {
                const file = e.dataTransfer?.files?.[0];
                if (!file) return;

                // Filter exclusively for JPEG or WebP files by MIME type or file extension
                const isJpeg = file.type === "image/jpeg" || /\.jpe?g$/i.test(file.name);
                const isWebp = file.type === "image/webp" || /\.webp$/i.test(file.name);

                if (isJpeg || isWebp) {
                    // Prevent default drop behavior synchronously before any 'await' to avoid spawning a LoadImage node
                    e.preventDefault();
                    e.stopImmediatePropagation();

                    let workflowLoaded = false;

                    try {
                        const buffer = await file.arrayBuffer();
                        const rawComment = isJpeg
                            ? extractJpegExifUserComment(buffer)
                            : extractWebpExifUserComment(buffer);

                        if (rawComment) {
                            // Strip trailing null padding bytes and sanitize non-standard NaN/Infinity tokens
                            const sanitizedComment = rawComment
                                .replace(/\0+$/, "")
                                .replace(/:\s*-?Infinity\b/g, ": null")
                                .replace(/:\s*NaN\b/g, ": null")
                                .replace(/\[\s*NaN\b/g, "[null")
                                .replace(/,\s*NaN\b/g, ", null");

                            const data = JSON.parse(sanitizedComment);

                            // If a valid ComfyUI workflow object is present, load graph onto canvas
                            if (data && data.workflow) {
                                await app.loadGraphData(data.workflow, true, true, file.name);
                                workflowLoaded = true;
                            }
                        }
                    } catch (err) {
                        console.error("[ADN] Failed to parse JSON workflow from EXIF metadata:", err);
                    }

                    // Restore ComfyUI's default file handling (e.g., LoadImage node) if no workflow was embedded
                    if (!workflowLoaded && typeof app.handleFile === "function") {
                        await app.handleFile(file);
                    }
                }
            },
            true
        );
    },
});
