/* ==============================================================================
  Module Name   : meta_audio_loader.js
  Author        : ADN
  Version       : 1.2.0
  Date          : December 19 2026
  Environment   : ComfyUI (Custom Nodes)
  Dependencies  : None (Pure browser DataView / TextDecoder)

  Description :
    ComfyUI frontend extension to intercept MP3, WAV, and OGG drag-and-drop
    events on window (capture phase), reassemble multi-page OGG Vorbis comment
    packets or decode ID3v2.3/2.4 TXXX frames, and load the workflow graph.
   ============================================================================== */

import { app } from "../../scripts/app.js";

function readSynchsafeUint32(view, offset) {
    return (
        ((view.getUint8(offset) & 0x7f) << 21) |
        ((view.getUint8(offset + 1) & 0x7f) << 14) |
        ((view.getUint8(offset + 2) & 0x7f) << 7) |
        (view.getUint8(offset + 3) & 0x7f)
    );
}

function decodeId3Text(bytes, encodingByte) {
    if (!bytes || bytes.length === 0) return "";
    try {
        if (encodingByte === 0x03) return new TextDecoder("utf-8").decode(bytes);
        if (encodingByte === 0x01) return new TextDecoder("utf-16").decode(bytes);
        if (encodingByte === 0x02) return new TextDecoder("utf-16be").decode(bytes);
        return new TextDecoder("iso-8859-1").decode(bytes);
    } catch (_) {
        return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    }
}

function findId3NullTerminator(payload, encodingByte) {
    const isTwoByte = encodingByte === 0x01 || encodingByte === 0x02;
    if (isTwoByte) {
        for (let i = 0; i + 1 < payload.length; i += 2) {
            if (payload[i] === 0x00 && payload[i + 1] === 0x00) {
                return { descEnd: i, valStart: i + 2 };
            }
        }
    } else {
        for (let i = 0; i < payload.length; i++) {
            if (payload[i] === 0x00) {
                return { descEnd: i, valStart: i + 1 };
            }
        }
    }
    return { descEnd: payload.length, valStart: payload.length };
}

function parseId3v2Block(buffer, id3Start = 0) {
    const view = new DataView(buffer);
    if (id3Start + 10 > view.byteLength) return null;

    if (
        view.getUint8(id3Start) !== 0x49 ||
        view.getUint8(id3Start + 1) !== 0x44 ||
        view.getUint8(id3Start + 2) !== 0x33
    ) {
        return null;
    }

    const majorVersion = view.getUint8(id3Start + 3);
    if (majorVersion < 3 || majorVersion > 4) return null;

    const flags = view.getUint8(id3Start + 5);
    const tagSize = readSynchsafeUint32(view, id3Start + 6);
    const tagEnd = Math.min(view.byteLength, id3Start + 10 + tagSize);

    let offset = id3Start + 10;
    if ((flags & 0x40) !== 0 && offset + 4 <= tagEnd) {
        const extSize =
            majorVersion === 4
                ? readSynchsafeUint32(view, offset)
                : view.getUint32(offset, false);
        offset += majorVersion === 4 ? extSize : 4 + extSize;
    }

    while (offset + 10 <= tagEnd) {
        const b0 = view.getUint8(offset);
        if (b0 === 0x00) break;

        const frameId = String.fromCharCode(
            b0,
            view.getUint8(offset + 1),
            view.getUint8(offset + 2),
            view.getUint8(offset + 3)
        );
        const frameSize =
            majorVersion === 4
                ? readSynchsafeUint32(view, offset + 4)
                : view.getUint32(offset + 4, false);

        const frameDataStart = offset + 10;
        if (frameSize <= 0 || frameDataStart + frameSize > tagEnd) break;

        if (frameId === "TXXX" && frameSize >= 2) {
            const encodingByte = view.getUint8(frameDataStart);
            const payload = new Uint8Array(buffer, frameDataStart + 1, frameSize - 1);
            const { descEnd, valStart } = findId3NullTerminator(payload, encodingByte);
            const description = decodeId3Text(payload.subarray(0, descEnd), encodingByte)
                .trim()
                .toLowerCase();

            if (description === "workflow" && valStart < payload.length) {
                return decodeId3Text(payload.subarray(valStart), encodingByte).replace(/\0+$/, "");
            }
        }
        offset = frameDataStart + frameSize;
    }
    return null;
}

function extractWavWorkflow(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 12) return null;

    const riff = String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3));
    const wave = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
    if (riff !== "RIFF" || wave !== "WAVE") return null;

    let offset = 12;
    while (offset + 8 <= view.byteLength) {
        const fourCC = String.fromCharCode(
            view.getUint8(offset),
            view.getUint8(offset + 1),
            view.getUint8(offset + 2),
            view.getUint8(offset + 3)
        );
        const chunkSize = view.getUint32(offset + 4, true);
        const dataStart = offset + 8;

        if (fourCC.toLowerCase() === "id3 ") {
            return parseId3v2Block(buffer, dataStart);
        }
        offset = dataStart + chunkSize + (chunkSize % 2);
    }
    return null;
}

/**
 * Reassembles logical OGG packets across multiple OggS pages so large workflows
 * (> 64 KB) are decoded intact without OggS page header corruption.
 */
function extractOggWorkflow(buffer) {
    const bytes = new Uint8Array(buffer);
    let offset = 0;
    const packets = [];
    let currentPacketChunks = [];
    let currentPacketLen = 0;

    while (offset + 27 <= bytes.length && packets.length < 6) {
        // Verify "OggS" page capture pattern
        if (
            bytes[offset] !== 0x4f ||
            bytes[offset + 1] !== 0x67 ||
            bytes[offset + 2] !== 0x67 ||
            bytes[offset + 3] !== 0x53
        ) {
            break;
        }
        const numSegments = bytes[offset + 26];
        if (offset + 27 + numSegments > bytes.length) break;

        let dataOffset = offset + 27 + numSegments;
        for (let s = 0; s < numSegments; s++) {
            const segLen = bytes[offset + 27 + s];
            if (dataOffset + segLen > bytes.length) break;
            if (segLen > 0) {
                currentPacketChunks.push(bytes.subarray(dataOffset, dataOffset + segLen));
                currentPacketLen += segLen;
            }
            dataOffset += segLen;

            // A segment < 255 bytes marks the end of the current logical OGG packet
            if (segLen < 255) {
                const fullPacket = new Uint8Array(currentPacketLen);
                let p = 0;
                for (const chunk of currentPacketChunks) {
                    fullPacket.set(chunk, p);
                    p += chunk.length;
                }
                packets.push(fullPacket);
                currentPacketChunks = [];
                currentPacketLen = 0;
                if (packets.length >= 3) break;
            }
        }
        offset = dataOffset;
    }

    // Packet #1 (index 1) is either Vorbis Comment (0x03 + "vorbis") or Opus Comment ("OpusTags")
    for (const pkt of packets) {
        const isVorbisComment =
            pkt.length > 15 &&
            pkt[0] === 0x03 &&
            pkt[1] === 0x76 &&
            pkt[2] === 0x6f &&
            pkt[3] === 0x72 &&
            pkt[4] === 0x62 &&
            pkt[5] === 0x69 &&
            pkt[6] === 0x73;

        const isOpusTags =
            pkt.length > 16 &&
            pkt[0] === 0x4f && // 'O'
            pkt[1] === 0x70 && // 'p'
            pkt[2] === 0x75 && // 'u'
            pkt[3] === 0x73 && // 's'
            pkt[4] === 0x54 && // 'T'
            pkt[5] === 0x61 && // 'a'
            pkt[6] === 0x67 && // 'g'
            pkt[7] === 0x73;   // 's'

        if (isVorbisComment || isOpusTags) {
            const pktView = new DataView(pkt.buffer, pkt.byteOffset, pkt.byteLength);
            let pos = isOpusTags ? 8 : 7;
            const vendorLen = pktView.getUint32(pos, true);
            pos += 4 + vendorLen;
            if (pos + 4 > pkt.length) return null;
            const commentCount = pktView.getUint32(pos, true);
            pos += 4;

            const decoder = new TextDecoder("utf-8", { fatal: false });
            for (let c = 0; c < commentCount && pos + 4 <= pkt.length; c++) {
                const entryLen = pktView.getUint32(pos, true);
                pos += 4;
                if (pos + entryLen > pkt.length) break;
                const entry = decoder.decode(pkt.subarray(pos, pos + entryLen));
                pos += entryLen;
                const eqIdx = entry.indexOf("=");
                if (eqIdx > 0) {
                    const key = entry.slice(0, eqIdx).trim().toLowerCase();
                    if (key === "workflow" || key === "comment") {
                        return entry.slice(eqIdx + 1);
                    }
                }
            }
        }
    }
    return null;
}

app.registerExtension({
    name: "ADN.AudioWorkflowLoader",
    setup() {
        const handleAudioDrop = async (e) => {
            const file = e.dataTransfer?.files?.[0];
            if (!file) return;

            const isMp3 = file.type === "audio/mpeg" || file.type === "audio/mp3" || /\.mp3$/i.test(file.name);
            const isWav = file.type === "audio/wav" || file.type === "audio/x-wav" || /\.wav$/i.test(file.name);
            const isOgg = file.type === "audio/ogg" || file.type === "application/ogg" || /\.ogg$/i.test(file.name);

            if (isMp3 || isWav || isOgg) {
                e.preventDefault();
                e.stopImmediatePropagation();

                let workflowLoaded = false;

                try {
                    const buffer = await file.arrayBuffer();
                    let rawWorkflowJson = null;

                    if (isMp3) rawWorkflowJson = parseId3v2Block(buffer, 0);
                    else if (isWav) rawWorkflowJson = extractWavWorkflow(buffer);
                    else if (isOgg) rawWorkflowJson = extractOggWorkflow(buffer);

                    if (rawWorkflowJson) {
                        const sanitizedJson = rawWorkflowJson
                            .replace(/\0+$/, "")
                            .replace(/:\s*-?Infinity\b/g, ": null")
                            .replace(/:\s*NaN\b/g, ": null")
                            .replace(/\[\s*NaN\b/g, "[null")
                            .replace(/,\s*NaN\b/g, ", null");

                        const workflowObj = JSON.parse(sanitizedJson);

                        if (workflowObj && typeof workflowObj === "object") {
                            const graphData = workflowObj.workflow ? workflowObj.workflow : workflowObj;
                            await app.loadGraphData(graphData, true, true, file.name);
                            workflowLoaded = true;
                        }
                    }
                } catch (err) {
                    console.error("[ADN] Audio workflow load error:", err);
                }

                if (!workflowLoaded && typeof app.handleFile === "function") {
                    await app.handleFile(file);
                }
            }
        };

        window.addEventListener("drop", handleAudioDrop, true);
        document.addEventListener("drop", handleAudioDrop, true);
    },
});
