const CONFIG = {
    api: {
        scriptURL: 'https://script.google.com/macros/s/AKfycbwybhG9pUi_9SDq_HyFe0wTvXDFjqRLB90p7P2K6Sh6DLSWKHMSddeJ23NqVD3meTFD7g/exec',
        publicMirrorSheetId: '1jZOwzSx2Q3uHc4VpfBxOvLoM5eW6FAt01VNcnUpcZQA'
    },

    app: {
        name: "Acervo dos Entusiastas",
        version: "1.0.0",
        description: "Sistemas de Alta Performance com instalação em 3 minutos"
    }
};

const MIRROR_SHEET_STORAGE_KEY = 'skullstore_gviz_mirror_id';

function isValidMirrorSheetId(id) {
    return /^[A-Za-z0-9_-]{20,}$/.test(String(id || '').trim());
}

function resolvePublicMirrorSheetId() {
    const configured = CONFIG.api.publicMirrorSheetId;
    if (isValidMirrorSheetId(configured)) return configured.trim();
    try {
        const saved = localStorage.getItem(MIRROR_SHEET_STORAGE_KEY);
        if (isValidMirrorSheetId(saved)) return saved.trim();
    } catch (_) {}
    return '';
}

function savePublicMirrorSheetId(id) {
    const clean = String(id || '').trim();
    if (!isValidMirrorSheetId(clean)) return;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(MIRROR_SHEET_STORAGE_KEY, clean);
        }
    } catch (e) {}
}

function getConfig(key, defaultValue = null) {
    const parts = key.split('.');
    let result = CONFIG;

    for (const part of parts) {
        if (result && typeof result === 'object' && part in result) {
            result = result[part];
        } else {
            return defaultValue;
        }
    }

    return result !== undefined ? result : defaultValue;
}

const GasEnvelopeCrypto = (function () {
    const ENVELOPE_VERSION = 1;
    const EK_REGEX = /^[A-Za-z0-9_-]{43}$/;
    const SHA256_K = new Uint32Array([
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]);
    const textEncoder = new TextEncoder();
    const textDecoder = new TextDecoder('utf-8');

    function toBase64Url(bytes) {
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            const slice = bytes.subarray(i, Math.min(i + chunk, bytes.length));
            for (let j = 0; j < slice.length; j++) bin += String.fromCharCode(slice[j]);
        }
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function fromBase64Url(input) {
        let b64 = String(input || '').replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4 !== 0) b64 += '=';
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    function bytesToHex(bytes) {
        let out = '';
        for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0');
        return out;
    }

    function sha256Bytes(data) {
        const bitLenHi = Math.floor((data.length * 8) / 0x100000000);
        const bitLenLo = (data.length * 8) >>> 0;
        const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
        const padded = new Uint8Array(paddedLen);
        padded.set(data);
        padded[data.length] = 0x80;
        const view = new DataView(padded.buffer);
        view.setUint32(paddedLen - 8, bitLenHi, false);
        view.setUint32(paddedLen - 4, bitLenLo, false);

        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
        let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Uint32Array(64);

        for (let offset = 0; offset < paddedLen; offset += 64) {
            for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
            for (let i = 16; i < 64; i++) {
                const w15 = w[i - 15], w2 = w[i - 2];
                const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
                const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
            for (let i = 0; i < 64; i++) {
                const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
                const ch = (e & f) ^ (~e & g);
                const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
                const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const temp2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + temp1) >>> 0;
                d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
            }
            h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
            h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }
        const digest = new Uint8Array(32);
        const dv = new DataView(digest.buffer);
        dv.setUint32(0, h0, false); dv.setUint32(4, h1, false); dv.setUint32(8, h2, false); dv.setUint32(12, h3, false);
        dv.setUint32(16, h4, false); dv.setUint32(20, h5, false); dv.setUint32(24, h6, false); dv.setUint32(28, h7, false);
        return digest;
    }

    function hmacSha256Bytes(keyBytes, msgBytes) {
        const key = keyBytes.length > 64 ? sha256Bytes(keyBytes) : keyBytes;
        const ipad = new Uint8Array(64 + msgBytes.length);
        const opad = new Uint8Array(64 + 32);
        for (let i = 0; i < 64; i++) {
            const kb = i < key.length ? key[i] : 0;
            ipad[i] = kb ^ 0x36;
            opad[i] = kb ^ 0x5c;
        }
        ipad.set(msgBytes, 64);
        const inner = sha256Bytes(ipad);
        opad.set(inner, 64);
        return sha256Bytes(opad);
    }

    function chaCha20Xor(keyBytes, nonceBytes, counter, inputBytes) {
        const len = inputBytes.length;
        const output = new Uint8Array(len);
        const ks = new Uint8Array(64);
        const s0 = 0x61707865, s1 = 0x3320646e, s2 = 0x79622d32, s3 = 0x6b206574;
        const s4 = (keyBytes[0] | (keyBytes[1] << 8) | (keyBytes[2] << 16) | (keyBytes[3] << 24)) >>> 0;
        const s5 = (keyBytes[4] | (keyBytes[5] << 8) | (keyBytes[6] << 16) | (keyBytes[7] << 24)) >>> 0;
        const s6 = (keyBytes[8] | (keyBytes[9] << 8) | (keyBytes[10] << 16) | (keyBytes[11] << 24)) >>> 0;
        const s7 = (keyBytes[12] | (keyBytes[13] << 8) | (keyBytes[14] << 16) | (keyBytes[15] << 24)) >>> 0;
        const s8 = (keyBytes[16] | (keyBytes[17] << 8) | (keyBytes[18] << 16) | (keyBytes[19] << 24)) >>> 0;
        const s9 = (keyBytes[20] | (keyBytes[21] << 8) | (keyBytes[22] << 16) | (keyBytes[23] << 24)) >>> 0;
        const s10 = (keyBytes[24] | (keyBytes[25] << 8) | (keyBytes[26] << 16) | (keyBytes[27] << 24)) >>> 0;
        const s11 = (keyBytes[28] | (keyBytes[29] << 8) | (keyBytes[30] << 16) | (keyBytes[31] << 24)) >>> 0;
        let s12 = counter >>> 0;
        const s13 = (nonceBytes[0] | (nonceBytes[1] << 8) | (nonceBytes[2] << 16) | (nonceBytes[3] << 24)) >>> 0;
        const s14 = (nonceBytes[4] | (nonceBytes[5] << 8) | (nonceBytes[6] << 16) | (nonceBytes[7] << 24)) >>> 0;
        const s15 = (nonceBytes[8] | (nonceBytes[9] << 8) | (nonceBytes[10] << 16) | (nonceBytes[11] << 24)) >>> 0;

        for (let offset = 0; offset < len; offset += 64) {
            let x0 = s0, x1 = s1, x2 = s2, x3 = s3;
            let x4 = s4, x5 = s5, x6 = s6, x7 = s7;
            let x8 = s8, x9 = s9, x10 = s10, x11 = s11;
            let x12 = s12, x13 = s13, x14 = s14, x15 = s15;
            let t = 0;

            for (let r = 0; r < 10; r++) {
                x0 = (x0 + x4) >>> 0; t = x12 ^ x0; x12 = ((t << 16) | (t >>> 16)) >>> 0;
                x8 = (x8 + x12) >>> 0; t = x4 ^ x8; x4 = ((t << 12) | (t >>> 20)) >>> 0;
                x0 = (x0 + x4) >>> 0; t = x12 ^ x0; x12 = ((t << 8) | (t >>> 24)) >>> 0;
                x8 = (x8 + x12) >>> 0; t = x4 ^ x8; x4 = ((t << 7) | (t >>> 25)) >>> 0;

                x1 = (x1 + x5) >>> 0; t = x13 ^ x1; x13 = ((t << 16) | (t >>> 16)) >>> 0;
                x9 = (x9 + x13) >>> 0; t = x5 ^ x9; x5 = ((t << 12) | (t >>> 20)) >>> 0;
                x1 = (x1 + x5) >>> 0; t = x13 ^ x1; x13 = ((t << 8) | (t >>> 24)) >>> 0;
                x9 = (x9 + x13) >>> 0; t = x5 ^ x9; x5 = ((t << 7) | (t >>> 25)) >>> 0;

                x2 = (x2 + x6) >>> 0; t = x14 ^ x2; x14 = ((t << 16) | (t >>> 16)) >>> 0;
                x10 = (x10 + x14) >>> 0; t = x6 ^ x10; x6 = ((t << 12) | (t >>> 20)) >>> 0;
                x2 = (x2 + x6) >>> 0; t = x14 ^ x2; x14 = ((t << 8) | (t >>> 24)) >>> 0;
                x10 = (x10 + x14) >>> 0; t = x6 ^ x10; x6 = ((t << 7) | (t >>> 25)) >>> 0;

                x3 = (x3 + x7) >>> 0; t = x15 ^ x3; x15 = ((t << 16) | (t >>> 16)) >>> 0;
                x11 = (x11 + x15) >>> 0; t = x7 ^ x11; x7 = ((t << 12) | (t >>> 20)) >>> 0;
                x3 = (x3 + x7) >>> 0; t = x15 ^ x3; x15 = ((t << 8) | (t >>> 24)) >>> 0;
                x11 = (x11 + x15) >>> 0; t = x7 ^ x11; x7 = ((t << 7) | (t >>> 25)) >>> 0;

                x0 = (x0 + x5) >>> 0; t = x15 ^ x0; x15 = ((t << 16) | (t >>> 16)) >>> 0;
                x10 = (x10 + x15) >>> 0; t = x5 ^ x10; x5 = ((t << 12) | (t >>> 20)) >>> 0;
                x0 = (x0 + x5) >>> 0; t = x15 ^ x0; x15 = ((t << 8) | (t >>> 24)) >>> 0;
                x10 = (x10 + x15) >>> 0; t = x5 ^ x10; x5 = ((t << 7) | (t >>> 25)) >>> 0;

                x1 = (x1 + x6) >>> 0; t = x12 ^ x1; x12 = ((t << 16) | (t >>> 16)) >>> 0;
                x11 = (x11 + x12) >>> 0; t = x6 ^ x11; x6 = ((t << 12) | (t >>> 20)) >>> 0;
                x1 = (x1 + x6) >>> 0; t = x12 ^ x1; x12 = ((t << 8) | (t >>> 24)) >>> 0;
                x11 = (x11 + x12) >>> 0; t = x6 ^ x11; x6 = ((t << 7) | (t >>> 25)) >>> 0;

                x2 = (x2 + x7) >>> 0; t = x13 ^ x2; x13 = ((t << 16) | (t >>> 16)) >>> 0;
                x8 = (x8 + x13) >>> 0; t = x7 ^ x8; x7 = ((t << 12) | (t >>> 20)) >>> 0;
                x2 = (x2 + x7) >>> 0; t = x13 ^ x2; x13 = ((t << 8) | (t >>> 24)) >>> 0;
                x8 = (x8 + x13) >>> 0; t = x7 ^ x8; x7 = ((t << 7) | (t >>> 25)) >>> 0;

                x3 = (x3 + x4) >>> 0; t = x14 ^ x3; x14 = ((t << 16) | (t >>> 16)) >>> 0;
                x9 = (x9 + x14) >>> 0; t = x4 ^ x9; x4 = ((t << 12) | (t >>> 20)) >>> 0;
                x3 = (x3 + x4) >>> 0; t = x14 ^ x3; x14 = ((t << 8) | (t >>> 24)) >>> 0;
                x9 = (x9 + x14) >>> 0; t = x4 ^ x9; x4 = ((t << 7) | (t >>> 25)) >>> 0;
            }

            const w0 = (x0 + s0) >>> 0, w1 = (x1 + s1) >>> 0, w2 = (x2 + s2) >>> 0, w3 = (x3 + s3) >>> 0;
            const w4 = (x4 + s4) >>> 0, w5 = (x5 + s5) >>> 0, w6 = (x6 + s6) >>> 0, w7 = (x7 + s7) >>> 0;
            const w8 = (x8 + s8) >>> 0, w9 = (x9 + s9) >>> 0, w10 = (x10 + s10) >>> 0, w11 = (x11 + s11) >>> 0;
            const w12 = (x12 + s12) >>> 0, w13 = (x13 + s13) >>> 0, w14 = (x14 + s14) >>> 0, w15 = (x15 + s15) >>> 0;

            ks[0] = w0 & 255; ks[1] = (w0 >>> 8) & 255; ks[2] = (w0 >>> 16) & 255; ks[3] = (w0 >>> 24) & 255;
            ks[4] = w1 & 255; ks[5] = (w1 >>> 8) & 255; ks[6] = (w1 >>> 16) & 255; ks[7] = (w1 >>> 24) & 255;
            ks[8] = w2 & 255; ks[9] = (w2 >>> 8) & 255; ks[10] = (w2 >>> 16) & 255; ks[11] = (w2 >>> 24) & 255;
            ks[12] = w3 & 255; ks[13] = (w3 >>> 8) & 255; ks[14] = (w3 >>> 16) & 255; ks[15] = (w3 >>> 24) & 255;
            ks[16] = w4 & 255; ks[17] = (w4 >>> 8) & 255; ks[18] = (w4 >>> 16) & 255; ks[19] = (w4 >>> 24) & 255;
            ks[20] = w5 & 255; ks[21] = (w5 >>> 8) & 255; ks[22] = (w5 >>> 16) & 255; ks[23] = (w5 >>> 24) & 255;
            ks[24] = w6 & 255; ks[25] = (w6 >>> 8) & 255; ks[26] = (w6 >>> 16) & 255; ks[27] = (w6 >>> 24) & 255;
            ks[28] = w7 & 255; ks[29] = (w7 >>> 8) & 255; ks[30] = (w7 >>> 16) & 255; ks[31] = (w7 >>> 24) & 255;
            ks[32] = w8 & 255; ks[33] = (w8 >>> 8) & 255; ks[34] = (w8 >>> 16) & 255; ks[35] = (w8 >>> 24) & 255;
            ks[36] = w9 & 255; ks[37] = (w9 >>> 8) & 255; ks[38] = (w9 >>> 16) & 255; ks[39] = (w9 >>> 24) & 255;
            ks[40] = w10 & 255; ks[41] = (w10 >>> 8) & 255; ks[42] = (w10 >>> 16) & 255; ks[43] = (w10 >>> 24) & 255;
            ks[44] = w11 & 255; ks[45] = (w11 >>> 8) & 255; ks[46] = (w11 >>> 16) & 255; ks[47] = (w11 >>> 24) & 255;
            ks[48] = w12 & 255; ks[49] = (w12 >>> 8) & 255; ks[50] = (w12 >>> 16) & 255; ks[51] = (w12 >>> 24) & 255;
            ks[52] = w13 & 255; ks[53] = (w13 >>> 8) & 255; ks[54] = (w13 >>> 16) & 255; ks[55] = (w13 >>> 24) & 255;
            ks[56] = w14 & 255; ks[57] = (w14 >>> 8) & 255; ks[58] = (w14 >>> 16) & 255; ks[59] = (w14 >>> 24) & 255;
            ks[60] = w15 & 255; ks[61] = (w15 >>> 8) & 255; ks[62] = (w15 >>> 16) & 255; ks[63] = (w15 >>> 24) & 255;

            const blockLen = Math.min(64, len - offset);
            for (let j = 0; j < blockLen; j++) output[offset + j] = inputBytes[offset + j] ^ ks[j];
            s12 = (s12 + 1) >>> 0;
        }
        return output;
    }

    function generateEphemeralKey() {
        const raw = new Uint8Array(32);
        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
            crypto.getRandomValues(raw);
        } else {
            for (let i = 0; i < raw.length; i++) raw[i] = Math.floor(Math.random() * 256);
        }
        return toBase64Url(raw);
    }

    function isEncryptedEnvelope(value) {
        if (!value || typeof value !== 'object') return false;
        return value.v === ENVELOPE_VERSION
            && typeof value.n === 'string' && value.n.length >= 16
            && typeof value.d === 'string' && value.d.length > 0
            && typeof value.m === 'string' && value.m.length >= 32;
    }

    function decryptEnvelope(envelope, ekB64Url) {
        const ek = String(ekB64Url || '').trim();
        if (!EK_REGEX.test(ek)) throw new Error('Chave efemera invalida ao decifrar resposta.');

        const nonceB64 = String(envelope.n);
        const dB64 = String(envelope.d);
        const macReceived = String(envelope.m);

        const kMacHex = bytesToHex(sha256Bytes(textEncoder.encode(`sk-env-v1:mac:${ek}:${nonceB64}`)));
        const expectedMac = toBase64Url(
            hmacSha256Bytes(textEncoder.encode(kMacHex), textEncoder.encode(`v1.${nonceB64}.${dB64}`))
        );

        let diff = macReceived.length ^ expectedMac.length;
        const len = Math.max(macReceived.length, expectedMac.length);
        for (let i = 0; i < len; i++) {
            diff |= (macReceived.charCodeAt(i) || 0) ^ (expectedMac.charCodeAt(i) || 0);
        }
        if (diff !== 0) throw new Error('Assinatura criptografica da resposta invalida.');

        const nonce = fromBase64Url(nonceB64);
        const kEnc = sha256Bytes(textEncoder.encode(`sk-env-v1:enc:${ek}:${nonceB64}`));
        const cipherBytes = fromBase64Url(dB64);
        const plainBytes = chaCha20Xor(kEnc, nonce, 1, cipherBytes);
        return JSON.parse(textDecoder.decode(plainBytes));
    }

    function unwrapGasResponse(rawText, ekB64Url, requireEnvelope) {
        const parsed = JSON.parse(rawText);
        if (isEncryptedEnvelope(parsed)) return decryptEnvelope(parsed, ekB64Url);
        if (requireEnvelope) throw new Error('Resposta do gateway sem envelope criptografado valido.');
        return parsed;
    }

    async function unwrapCompressedGasResponse(rawText, ekB64Url, requireEnvelope) {
        const parsed = unwrapGasResponse(rawText, ekB64Url, requireEnvelope);
        if (!parsed || parsed.encoding !== 'gzip-base64') return parsed;
        if (typeof parsed.payload !== 'string' || parsed.payload.length > 2000000) {
            throw new Error('Resposta comprimida invalida.');
        }
        const bytes = fromBase64Url(parsed.payload);
        const stream = new Response(bytes.buffer).body;
        if (!stream || typeof DecompressionStream !== 'function') {
            throw new Error('Descompressao gzip indisponivel.');
        }
        const reader = stream.pipeThrough(new DecompressionStream('gzip')).getReader();
        const decoder = new TextDecoder();
        let text = '';
        let size = 0;
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > 4000000) throw new Error('Resposta descomprimida excede o limite permitido.');
                text += decoder.decode(value, { stream: true });
            }
            text += decoder.decode();
            return JSON.parse(text);
        } finally {
            await reader.cancel();
        }
    }

    return {
        generateEphemeralKey,
        isEncryptedEnvelope,
        decryptEnvelope,
        unwrapGasResponse,
        unwrapCompressedGasResponse
    };
})();

const SkullIdentity = (() => {
    function formatarCPF(value) {
        let v = String(value || '').replace(/\D/g, '').substring(0, 11);
        if (v.length > 9) return v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
        if (v.length > 6) return v.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
        if (v.length > 3) return v.replace(/(\d{3})(\d{1,3})/, '$1.$2');
        return v;
    }
    function validarCPF(cpf) {
        const cpfLimpo = String(cpf || '').replace(/\D/g, '');
        if (cpfLimpo.length !== 11 || /^(\d)\1{10}$/.test(cpfLimpo)) return false;
        let soma = 0, resto;
        for (let i = 1; i <= 9; i++) soma += parseInt(cpfLimpo.substring(i - 1, i)) * (11 - i);
        resto = (soma * 10) % 11;
        if (resto === 10 || resto === 11) resto = 0;
        if (resto !== parseInt(cpfLimpo.substring(9, 10))) return false;
        soma = 0;
        for (let i = 1; i <= 10; i++) soma += parseInt(cpfLimpo.substring(i - 1, i)) * (12 - i);
        resto = (soma * 10) % 11;
        if (resto === 10 || resto === 11) resto = 0;
        return resto === parseInt(cpfLimpo.substring(10, 11));
    }
    function processSmartInput(val, currentVal, allowCpf = false) {
        if (val.length < currentVal.length) return val;
        if (!val.includes('@') && allowCpf && /\d/.test(val) && !/[a-zA-Z]/.test(val)) return formatarCPF(val);
        return val;
    }
    function normalizarEmail(value) { return String(value || '').trim().toLowerCase(); }
    function validarEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizarEmail(value)); }
    function identificador(value) {
        const raw = String(value || '').trim();
        if (raw.includes('@')) return validarEmail(raw) ? { tipo: 'email', valor: normalizarEmail(raw) } : null;
        if (/^[\d.\-\s]+$/.test(raw) && validarCPF(raw)) return { tipo: 'cpf', valor: raw.replace(/\D/g, '') };
        return null;
    }
    return { formatarCPF, validarCPF, processSmartInput, normalizarEmail, validarEmail, identificador };
})();

const SkullSession = (() => {
    const KEY = 'skullstore_user_session';
    const PENDING = 'skullstore_pending_by_user';
    let verified = null, generation = 0, flight = null, expiryTimer = null;
    // Dados privados de curta duração, nunca serializados junto com a sessão.
    let perfilRecente=null;
    function guardarPerfil(data){
        perfilRecente=null;
        if(!verified||!data?.perfil||!data.revisaoPerfil)return;
        const {nome,cpf,cpfCadastrado,telefone,instagram,facebook}=data.perfil;
        if(typeof cpfCadastrado!=='boolean'||![nome,cpf,telefone,instagram,facebook].every(v=>typeof v==='string'))return;
        perfilRecente={ate:Date.now()+90000,perfil:{nome,cpf,cpfCadastrado,telefone,instagram,facebook},revisao:data.revisaoPerfil};
    }
    function lerPerfil(){
        if(!isVerified()||Date.now()>=perfilRecente?.ate)perfilRecente=null;
        return perfilRecente&&{sucesso:true,perfil:{...perfilRecente.perfil},revisao:perfilRecente.revisao};
    }
    const vip = value => value === true || value === 'true';
    function read() {
        try {
            const data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
            if (!data || !SkullIdentity.validarEmail(data.email) || typeof data.sessionToken !== 'string' ||
                !/^[A-Za-z0-9_-]{16,128}$/.test(data.sessionToken) || !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now()) return null;
            return { ...data, email: SkullIdentity.normalizarEmail(data.email), isVIP: vip(data.isVIP) };
        } catch (_) { return null; }
    }
    function clear() {
        const owner = verified?.email || read()?.email || SkullIdentity.normalizarEmail(sessionStorage.getItem('currentUser'));
        const payment = sessionStorage.getItem('pagamentoAtual');
        if (owner && payment && payment.length <= 256) {
            let saved;
            try { saved = JSON.parse(sessionStorage.getItem(PENDING) || '{}'); } catch (_) { saved = {}; }
            if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
            saved[owner] = payment;
            sessionStorage.setItem(PENDING, JSON.stringify(saved));
        }
        verified = null; generation++; flight = null; perfilRecente=null;
        if (expiryTimer) clearTimeout(expiryTimer);
        expiryTimer = null;
        ['currentUser','currentUserName','isVIP',KEY,'skullstore_api_token','pagamentoAtual','justLoggedIn'].forEach(key => sessionStorage.removeItem(key));
        ['skullstore_data_cache','skullstore_products_cache','flash_store_cart','skullstore_products_timestamp','savedUserPassword'].forEach(key => localStorage.removeItem(key));
    }
    function accept(data) {
        const email = SkullIdentity.normalizarEmail(data.email);
        const expiresAt = Number(data.sessionExpiresAt || data.expiresAt);
        if (!SkullIdentity.validarEmail(email) || typeof data.sessionToken !== 'string' ||
            !/^[A-Za-z0-9_-]{16,128}$/.test(data.sessionToken) || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) throw new Error('Sessão inválida. Entre novamente.');
        const previous = read();
        if (previous && previous.email !== email) clear();
        else if (previous && previous.sessionToken !== data.sessionToken) generation++;
        const troca=verified?.sessionToken!==data.sessionToken||verified?.email!==email;
        verified = { email, nome: String(data.nome || ''), sessionToken: data.sessionToken, expiresAt, isVIP: vip(data.isVIP) };
        if(troca||data.perfil)guardarPerfil(data);
        sessionStorage.setItem(KEY, JSON.stringify(verified));
        sessionStorage.setItem('currentUser', email);
        sessionStorage.setItem('currentUserName', verified.nome);
        sessionStorage.setItem('isVIP', String(verified.isVIP));
        try {
            const saved = JSON.parse(sessionStorage.getItem(PENDING) || '{}');
            if (typeof saved[email] === 'string') {
                sessionStorage.setItem('pagamentoAtual', saved[email]);
                delete saved[email]; sessionStorage.setItem(PENDING, JSON.stringify(saved));
            }
        } catch (_) {}
        if (expiryTimer) clearTimeout(expiryTimer);
        expiryTimer = setTimeout(() => {
            clear();
            window.dispatchEvent(new CustomEvent('skull-session-expired'));
        }, Math.min(expiresAt - Date.now(), 2147483647));
        return verified;
    }
    async function request(action, payload = {}) {
        const local = (globalThis.location?.protocol==='file:' || ['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname)) &&
            ['login','validarSessaoUsuario','cadastro'].includes(action);
        if(['login','validarSessaoUsuario','cadastro'].includes(action))
            payload={...payload,agendaCupons:'1',janelasCupons:'1',...(local?{previaLocal:'1'}:{})};
        const ek = GasEnvelopeCrypto.generateEphemeralKey();
        const controller = new AbortController();
        const deadline = setTimeout(() => controller.abort(), payload.incluirLoja ? 30000 : 15000);
        try {
        const response = await fetch(getConfig('api.scriptURL'), {
            method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: new URLSearchParams({ ...payload, action, enc:'1', ek }).toString(), referrerPolicy:'no-referrer', cache: 'no-store', signal: controller.signal
        });
        if (!response.ok) throw new Error('Não foi possível validar a sessão. Tente novamente.');
        const data=await GasEnvelopeCrypto.unwrapCompressedGasResponse(await response.text(), ek, false);
        if(local && data?.sucesso && data.sessionToken && data.adminLocal!==true)
            return {sucesso:false,mensagem:'Acesso local restrito a administradores ativos.'};
        return data;
        } finally { clearTimeout(deadline); }
    }
    async function validate(force = false, knownCatalogHash = '', receberCatalogo = null, knownPublicHash = '', incluirLoja = false) {
        const stored = read();
        if (!stored) { clear(); return null; }
        if (!force && isVerified()) return verified;
        if (flight) return flight;
        const epoch = generation;
        const pending = (async () => {
            const params = { sessionToken: stored.sessionToken, email: stored.email };
            if (incluirLoja) params.incluirLoja = '1';
            if (incluirLoja || knownCatalogHash) {
                if (knownCatalogHash) params.knownCatalogHash = knownCatalogHash;
                let tecnico;
                try { tecnico = JSON.parse(sessionStorage.getItem('skullstore_api_token')); } catch {}
                if (!tecnico?.token || !(tecnico.expiresAt > Date.now())) params.autoToken = '1';
                if (knownPublicHash) params.knownPublicHash = knownPublicHash;
                if (typeof DecompressionStream === 'function') params.compression = 'gzip';
            }
            const data = await request('validarSessaoUsuario', params);
            if (generation !== epoch || read()?.sessionToken !== stored.sessionToken) return null;
            if (!data || data.sucesso !== true || SkullIdentity.normalizarEmail(data.email) !== stored.email) { clear(); return null; }
            const session = accept(data);
            if (receberCatalogo) receberCatalogo(data);
            return session;
        })();
        flight = pending;
        try { return await pending; } finally { if (flight === pending) flight = null; }
    }
    function isVerified() { const stored = read(); return Boolean(verified && stored?.sessionToken === verified.sessionToken && stored.email === verified.email && verified.expiresAt > Date.now()); }
    function updateVip(value) {
        if (!isVerified()) return;
        verified.isVIP = vip(value);
        sessionStorage.setItem(KEY, JSON.stringify(verified));
        sessionStorage.setItem('isVIP', String(verified.isVIP));
    }
    async function end() {
        const previous = read();
        clear();
        if (previous) {
            try { await request('encerrarSessaoUsuario', { sessionToken: previous.sessionToken, email: previous.email }); } catch (_) {}
        }
    }
    return { lerPerfil, guardarPerfil, read, accept, clear, validate, end, isVerified, updateVip, vip, request, current: () => isVerified() ? verified : null, generation: () => generation };
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SkullIdentity, SkullSession, CONFIG, getConfig, GasEnvelopeCrypto, isValidMirrorSheetId, resolvePublicMirrorSheetId, savePublicMirrorSheetId };
} else {
    try { localStorage.removeItem('savedUserPassword'); } catch (_) {}
    window.SkullIdentity = SkullIdentity;
    window.SkullSession = SkullSession;
    window.CONFIG = CONFIG;
    window.getConfig = getConfig;
    window.GasEnvelopeCrypto = GasEnvelopeCrypto;
    window.isValidMirrorSheetId = isValidMirrorSheetId;
    window.resolvePublicMirrorSheetId = resolvePublicMirrorSheetId;
    window.savePublicMirrorSheetId = savePublicMirrorSheetId;
};
(function (global) {
    'use strict';
    if (global.SkullMotion) return;

    // Bloqueia as ações nativas sobre imagens, sem interceptar a navegação da
    // galeria, a seleção de texto ou a cópia do código Pix.
    const imageStyle = document.createElement('style');
    imageStyle.textContent = 'img{-webkit-touch-callout:none;-webkit-user-drag:none;-webkit-user-select:none;user-select:none}';
    document.head.appendChild(imageStyle);
    const imageTarget = event => event.target.closest?.('img, picture, a[href$=".png" i], a[href$=".jpg" i], a[href$=".webp" i], a[href$=".gif" i]');
    const preventImageAction = event => {
        if (imageTarget(event)) event.preventDefault();
    };
    for (const type of ['dragstart','auxclick']) document.addEventListener(type,preventImageAction,true);
    document.addEventListener('click',event=>{
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.target.closest?.('a[href] img')) preventImageAction(event);
    },true);
    // Desestímulo visual. A autorização de cada operação pertence ao servidor.
    const editavel = alvo => alvo.isContentEditable || alvo.closest?.('input,textarea,select,[role="textbox"]');
    document.addEventListener('contextmenu',event=>{
        if (!editavel(event.target) && (imageTarget(event) || !global.getSelection()?.toString())) event.preventDefault();
    },true);
    document.addEventListener('keydown',event=>{
        if (event.isComposing || event.getModifierState?.('AltGraph')) return;
        const key = event.key?.toLowerCase();
        const comando = event.ctrlKey || event.metaKey;
        if (key === 'f12' || (comando && (event.shiftKey || (event.metaKey && event.altKey)) &&
            ['i','j','c'].includes(key)) || (comando && !editavel(event.target) && ['s','u'].includes(key))) {
            event.preventDefault();
        }
    },true);
    document.addEventListener('copy',event=>{
        const selection=global.getSelection();
        if (event.target.closest?.('input,textarea,[contenteditable]')) return;
        if (imageTarget(event) || (selection?.rangeCount && !selection.isCollapsed &&
            selection.getRangeAt(0).cloneContents().querySelector('img'))) {
            if (selection?.toString()) event.clipboardData?.setData('text/plain',selection.toString());
            event.preventDefault();
        }
    },true);

    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    const updatePointer = () => document.documentElement.classList.toggle('has-hover', hover.matches);
    updatePointer();
    hover.addEventListener('change', updatePointer);

    function removeHint(element) {
        if (!element.hasAttribute('title')) return;
        const label = element.getAttribute('title');
        if (label && !element.hasAttribute('aria-label')) element.setAttribute('aria-label', label);
        element.removeAttribute('title');
    }
    function removeHints(root) {
        if (root.nodeType !== 1) return;
        removeHint(root);
        root.querySelectorAll('[title]').forEach(removeHint);
    }
    function initHints() {
        removeHints(document.body);
        new MutationObserver(records => {
            records.forEach(record => {
                if (record.type === 'attributes') removeHint(record.target);
                else record.addedNodes.forEach(removeHints);
            });
        }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHints, { once: true });
    else initHints();

    function getViewport() {
        const viewport = global.visualViewport;
        let top = viewport?.offsetTop || 0;
        let left = viewport?.offsetLeft || 0;
        let bottom = top + (viewport?.height || global.innerHeight);
        let right = left + (viewport?.width || global.innerWidth);
        const header = document.getElementById('site-header')?.getBoundingClientRect();
        const nav = document.getElementById('bottom-nav')?.getBoundingClientRect();
        if (header?.height && header.bottom > top && header.top < bottom) top = Math.max(top, header.bottom);
        if (nav?.height && nav.top < bottom && nav.bottom > top) bottom = Math.min(bottom, nav.top);
        try {
            const frame = global.frameElement;
            if (frame && global.parent.SkullMotion) {
                const parent = global.parent.SkullMotion.getViewport();
                const rect = frame.getBoundingClientRect();
                top = Math.max(top, parent.top - rect.top - frame.clientTop);
                bottom = Math.min(bottom, parent.bottom - rect.top - frame.clientTop);
                left = Math.max(left, parent.left - rect.left - frame.clientLeft);
                right = Math.min(right, parent.right - rect.left - frame.clientLeft);
            }
        } catch (_) {}
        return { top, bottom, left, right, width: right - left, height: bottom - top };
    }

    function layoutRect(card, rect) {
        const transform = getComputedStyle(card).transform;
        let x = 0, y = 0;
        if (transform !== 'none') {
            const values = transform.slice(transform.indexOf('(') + 1, -1).split(',').map(Number);
            x = values.length === 16 ? values[12] : values[4];
            y = values.length === 16 ? values[13] : values[5];
        }
        return { top: rect.top - (y || 0), bottom: rect.bottom - (y || 0), left: rect.left - (x || 0), right: rect.right - (x || 0), height: rect.height, width: rect.width };
    }

    function createCardFocus(options) {
        let root = null, dirty = true, frame = 0, focused = null;
        const nearby = new Set(), cards = new Set();
        const className = options.className || 'center-focus';
        const removers = [];
        const movingHeaders = new Set();
        function listen(target, name, fn, settings) {
            target?.addEventListener(name, fn, settings);
            removers.push(() => target?.removeEventListener(name, fn, settings));
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(update);
        }
        function refresh() { dirty = true; schedule(); }
        function trackHeader(header) {
            if (!header) return;
            listen(header, 'transitionrun', event => {
                if (event.target === header && event.propertyName === 'transform') { movingHeaders.add(header); schedule(); }
            });
            for (const name of ['transitionend', 'transitioncancel']) listen(header, name, event => {
                if (event.target === header && event.propertyName === 'transform') { movingHeaders.delete(header); schedule(); }
            });
            if (header.getAnimations?.().some(animation => animation.transitionProperty === 'transform' && animation.playState === 'running')) movingHeaders.add(header);
        }
        function commit(next) {
            if (next === focused) return;
            if (next) {
                next.classList.add(className);
                next.querySelector('.gallery-icon')?.classList.add('auto-show');
            }
            if (focused) {
                focused.classList.remove(className);
                focused.querySelector('.gallery-icon')?.classList.remove('auto-show');
            }
            focused = next;
        }
        const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting && root?.contains(entry.target)) nearby.add(entry.target);
                else nearby.delete(entry.target);
            });
            schedule();
        }, { rootMargin: '100% 0px' }) : null;
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
        const containsCard = node => node.nodeType === 1 &&
            (cards.has(node) || node.matches(options.selector) || node.querySelector(options.selector));
        const mutation = new MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'childList') {
                    if ([...record.addedNodes,...record.removedNodes].some(containsCard)) return refresh();
                    // Uma troca de preço ou texto pode mover vizinhos, sem trocar os cartões.
                    schedule();
                } else if (record.target.classList.contains('filter-hidden') !==
                    String(record.oldValue || '').split(/\s+/).includes('filter-hidden')) schedule();
            }
        });
        function update() {
            frame = 0;
            const mobile = global.innerWidth <= 768 || !hover.matches;
            const nextRoot = mobile ? options.getRoot() : null;
            if (nextRoot !== root || dirty) {
                dirty = false;
                mutation.disconnect();
                if (root) resize?.unobserve(root);
                root = nextRoot;
                const next = new Set(root?.querySelectorAll(options.selector));
                for (const card of cards) if (!next.has(card)) {
                    observer?.unobserve(card);
                    nearby.delete(card);
                    cards.delete(card);
                }
                for (const card of next) if (!cards.has(card)) {
                    cards.add(card);
                    observer?.observe(card);
                }
                if (root) {
                    resize?.observe(root);
                    mutation.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
                }
            }
            if (!root) { commit(null); return; }
            if (document.hidden || document.body.classList.contains('no-scroll')) return;
            try { if (global.frameElement && global.parent.document.body.classList.contains('no-scroll')) return; } catch (_) {}
            const viewport = getViewport();
            if (viewport.height <= 0 || viewport.width <= 0) return;
            // O observador atualiza a vizinhança inclusive em saltos grandes.
            const candidates = observer ? nearby : cards;
            let best = null, bestScore = Infinity, currentScore = Infinity, oversized = null, oversizedScore = Infinity;
            candidates.forEach(card => {
                if (!card.isConnected || card.classList.contains('filter-hidden')) return;
                const visual = card.getBoundingClientRect();
                if (!visual.width || !visual.height || visual.bottom < viewport.top - 12 || visual.top > viewport.bottom + 12) return;
                const rect = layoutRect(card, visual);
                const score = Math.abs((rect.top + rect.bottom - viewport.top - viewport.bottom) / 2) + Math.abs((rect.left + rect.right - viewport.left - viewport.right) / 2) * 0.2;
                const complete = rect.top >= viewport.top - 0.5 && rect.bottom <= viewport.bottom + 0.5 && rect.left >= viewport.left - 0.5 && rect.right <= viewport.right + 0.5;
                if (complete) {
                    if (score < bestScore) { best = card; bestScore = score; }
                    if (card === focused) currentScore = score;
                } else if (rect.height > viewport.height && Math.min(rect.bottom, viewport.bottom) - Math.max(rect.top, viewport.top) >= viewport.height * 0.8 && score < oversizedScore) {
                    oversized = card; oversizedScore = score;
                }
            });
            const previousValid = focused?.isConnected && root.contains(focused) && !focused.classList.contains('filter-hidden');
            const next = best ? (previousValid && currentScore <= bestScore + 24 ? focused : best) : (previousValid ? focused : oversized);
            commit(next || null);
            movingHeaders.forEach(header => {
                if (!header.isConnected || !header.getAnimations?.().some(animation => animation.transitionProperty === 'transform' && animation.playState === 'running')) movingHeaders.delete(header);
            });
            if (movingHeaders.size) schedule();
        }
        listen(global, 'scroll', schedule, { capture: true, passive: true });
        listen(global, 'resize', refresh, { passive: true });
        listen(hover, 'change', refresh);
        listen(global, 'pageshow', refresh);
        listen(global.visualViewport, 'resize', schedule, { passive: true });
        listen(global.visualViewport, 'scroll', schedule, { passive: true });
        listen(document, 'load', schedule, true);
        listen(document, 'visibilitychange', refresh);
        function layoutSettled(event) {
            if (root && event.target instanceof Element && event.target.contains(root)) schedule();
        }
        listen(document, 'animationend', layoutSettled, true);
        listen(document, 'transitionend', layoutSettled, true);
        const bodyObserver = new MutationObserver(schedule);
        bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        resize?.observe(document.body);
        for (const id of ['site-header', 'bottom-nav']) {
            const element = document.getElementById(id);
            if (element) resize?.observe(element);
            trackHeader(element);
        }
        try {
            if (global.frameElement) {
                listen(global.parent, 'scroll', schedule, { capture: true, passive: true });
                listen(global.parent, 'resize', refresh, { passive: true });
                trackHeader(global.parent.document.getElementById('site-header'));
                const parentObserver = new MutationObserver(refresh);
                let ancestor = global.frameElement;
                while (ancestor) {
                    parentObserver.observe(ancestor, { attributes: true, attributeFilter: ['class', 'style'] });
                    ancestor = ancestor.parentElement;
                }
                removers.push(() => parentObserver.disconnect());
            }
        } catch (_) {}
        document.fonts?.ready.then(schedule);
        refresh();
        return { refresh, schedule, getFocused: () => focused, destroy() {
            cancelAnimationFrame(frame); observer?.disconnect(); resize?.disconnect(); mutation.disconnect(); bodyObserver.disconnect();
            removers.forEach(remove => remove()); commit(null);
        } };
    }
    function getDuration() {
        const value = getComputedStyle(document.documentElement).getPropertyValue('--ui-motion-duration').trim();
        return (parseFloat(value) || 0) * (value.endsWith('ms') ? 1 : 1000);
    }
    global.SkullMotion = { createCardFocus, getViewport, getDuration };
})(window);;
// =================================================================================
// CONFIGURAÇÃO INICIAL E VARIÁVEIS GLOBAIS
// =================================================================================

const scriptURL = getConfig('api.scriptURL');

let currentUser = null;
let currentUserName = null;
let isVIP = false;
let autocompletouEmail = false;

window.processando = {
    login: false,
    verificarIdentificador: false,
    redefinirSenha: false,
    cadastro: false
};

// =================================================================================
// META TAGS DE TEMA
// =================================================================================

function updateMetaTags(backgroundColor) {
    const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
    if (themeMetas.length === 0) {
        const metaThemeColor = document.createElement('meta');
        metaThemeColor.name = 'theme-color';
        metaThemeColor.content = backgroundColor;
        document.head.appendChild(metaThemeColor);
    } else {
        themeMetas.forEach(m => { m.content = backgroundColor; });
    }

    let metaAppleStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (!metaAppleStatusBar) {
        metaAppleStatusBar = document.createElement('meta');
        metaAppleStatusBar.name = 'apple-mobile-web-app-status-bar-style';
        document.head.appendChild(metaAppleStatusBar);
    }
    metaAppleStatusBar.content = 'black';
}

// =================================================================================
// FUNÇÕES UTILITÁRIAS E DE VALIDAÇÃO
// =================================================================================

function showLoading(buttonId) {
    const button = document.getElementById(buttonId);
    if (button) button.classList.add('loading');
}

function hideLoading(buttonId) {
    const button = document.getElementById(buttonId);
    if (button) button.classList.remove('loading');
}

function capitalizarPalavras(texto) {
    return texto.split(' ').map(palavra => 
        palavra.charAt(0).toUpperCase() + palavra.slice(1).toLowerCase()
    ).join(' ');
}

function validarEmailGmail(email) {
    return SkullIdentity.validarEmail(email);
}

function validarNomeCompleto(nome) {
    const palavras = nome.trim().split(/\s+/);
    return palavras.length >= 2;
}

function validarSenha(senha, novaSenha = true) {
    const senhaTrimmed = senha.trim();
    if (senhaTrimmed === '') {
        return { valido: false, mensagem: 'A senha não pode estar em branco.' };
    }
    if (novaSenha && senhaTrimmed.length < 6) {
        return { valido: false, mensagem: 'A senha deve ter no mínimo 6 caracteres.' };
    }
    return { valido: true, mensagem: '' };
}

function validarCPF(cpf) {
    return { valido: SkullIdentity.validarCPF(cpf), mensagem: 'CPF inválido. Verifique os dígitos informados.' };
}

function formatarCPF(value) {
    return SkullIdentity.formatarCPF(value);
}

function detectarTipoIdentificador(texto) {
    if (texto.includes('@') || (texto.includes('.') && texto.match(/[a-zA-Z]/))) {
        return 'email';
    }
    
    if (texto.replace(/[\d.-]/g, '').length === 0) {
        return 'cpf';
    }
    
    return 'texto';
}

function toggleFormFields(containerId, disabled) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    const inputs = container.querySelectorAll('input, button:not(.toggle-password):not(.close-modal)');
    inputs.forEach(input => {
        if (!['login-btn', 'cadastro-btn', 'verificar-identificador-btn', 'redefinir-senha-btn'].includes(input.id)) {
            input.disabled = disabled;
        }
    });
}

let authViewGeneration = 0;

function resetAuthProcessing() {
    authViewGeneration++;
    Object.keys(window.processando).forEach(key => { window.processando[key] = false; });
    ['login-container','cadastro-container','etapa-verificacao','etapa-redefinicao'].forEach(id => toggleFormFields(id, false));
    ['login-btn','cadastro-btn','verificar-identificador-btn','redefinir-senha-btn'].forEach(id => {
        hideLoading(id);
        const button = document.getElementById(id);
        if (button) button.disabled = false;
    });
    verificarCamposLogin();
}

function verificarCamposLogin() {
    const button = document.getElementById('login-btn');
    if (!button) return;
    const valid = Boolean(SkullIdentity.identificador(document.getElementById('login-email').value)) &&
        validarSenha(document.getElementById('login-password').value, false).valido && !window.processando.login;
    button.disabled = !valid;
    button.classList.toggle('desabilitado', !valid);
}

async function _fetchAuthEncrypted(url, options = {}) {
    const ek = GasEnvelopeCrypto.generateEphemeralKey();
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 15000);
    try {
    const body = new URLSearchParams(options.body);
    body.set('enc','1'); body.set('ek',ek);
    const response = await fetch(url,{...options,method:'POST',body,referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
    if (!response.ok) throw new Error('Não foi possível conectar ao servidor. Tente novamente.');
    const data = await GasEnvelopeCrypto.unwrapCompressedGasResponse(await response.text(), ek, false);
    if (!data || typeof data.sucesso !== 'boolean') throw new Error('Resposta inválida do servidor. Tente novamente.');
    return data;
    } finally { clearTimeout(deadline); }
}

async function login() {
    if (window.processando.login) return;
    const input = document.getElementById('login-email');
    const identity = SkullIdentity.identificador(input.value);
    const senha = document.getElementById('login-password').value.trim();
    if (!identity) { mostrarNotificacao('Informe um e-mail ou CPF válido.', 'erro'); input.focus(); return; }
    const passwordCheck = validarSenha(senha, false);
    if (!passwordCheck.valido) { mostrarNotificacao(passwordCheck.mensagem, 'erro'); return; }
    const remember = document.getElementById('remember-me').checked;
    const epoch = authViewGeneration;
    window.processando.login = true;
    verificarCamposLogin(); toggleFormFields('login-container', true); showLoading('login-btn');
    try {
        const host = window.frameElement;
        if (!host?.entrarLoja) throw new Error('Abra a página de acesso pela loja.');
        const result = await host.entrarLoja(identity.valor, identity.tipo, senha);
        if (epoch !== authViewGeneration) return;
        if (!result.sucesso) { mostrarNotificacao(result.mensagem || 'E-mail/CPF ou senha inválidos.', 'erro'); return; }
        try {
            localStorage.removeItem('savedUserPassword');
            if (remember) localStorage.setItem('savedUserIdentifier', identity.tipo === 'cpf' ? formatarCPF(identity.valor) : identity.valor);
            else localStorage.removeItem('savedUserIdentifier');
        } catch { /* A preferência de preenchimento é opcional. */ }
        document.getElementById('login-password').value = '';
        host.concluirEntrada();
    } catch (error) {
        if (epoch === authViewGeneration) mostrarNotificacao(error.message || 'Não foi possível entrar. Tente novamente.', 'erro');
    } finally {
        if (epoch === authViewGeneration && window.frameElement?.isConnected) {
            window.processando.login = false; hideLoading('login-btn'); toggleFormFields('login-container', false); verificarCamposLogin();
        }
    }
}

async function verificarIdentificador() {
    if (window.processando.verificarIdentificador) return;
    const input = document.getElementById('recuperacao-identificador');
    const identity = SkullIdentity.identificador(input.value);
    if (!identity) { mostrarNotificacao('Informe um e-mail ou CPF válido.', 'erro'); input.focus(); return; }
    const epoch = authViewGeneration;
    window.processando.verificarIdentificador = true;
    toggleFormFields('etapa-verificacao', true); showLoading('verificar-identificador-btn');
    document.getElementById('verificar-identificador-btn').disabled = true;
    try {
        const result = await _fetchAuthEncrypted(scriptURL, {
            method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: new URLSearchParams({ action: 'solicitarCodigoRecuperacao', identificador: identity.valor }).toString()
        });
        if (epoch !== authViewGeneration) return;
        if (!result.sucesso || typeof result.challengeId !== 'string') { mostrarNotificacao(result.mensagem || 'Não foi possível solicitar o código.', 'erro'); return; }
        const step = document.getElementById('etapa-verificacao');
        step.dataset.identificador = identity.valor;
        step.dataset.challengeId = result.challengeId;
        step.style.display = 'none';
        document.getElementById('etapa-redefinicao').style.display = 'block';
        document.getElementById('recuperacao-codigo').value = '';
        document.getElementById('recuperacao-codigo').focus();
        mostrarNotificacao(result.mensagem || 'Confira o e-mail cadastrado para obter o código.', 'sucesso');
    } catch (error) {
        if (epoch === authViewGeneration) mostrarNotificacao(error.message, 'erro');
    } finally {
        if (epoch === authViewGeneration) {
            window.processando.verificarIdentificador = false; hideLoading('verificar-identificador-btn');
            toggleFormFields('etapa-verificacao', false); document.getElementById('verificar-identificador-btn').disabled = false;
        }
    }
}

async function redefinirSenha() {
    if (window.processando.redefinirSenha) return;
    const code = document.getElementById('recuperacao-codigo').value.trim();
    const challengeId = document.getElementById('etapa-verificacao').dataset.challengeId || '';
    const senha = document.getElementById('nova-senha').value.trim();
    const confirm = document.getElementById('confirmar-nova-senha').value.trim();
    if (!/^\d{6}$/.test(code) || !challengeId) { mostrarNotificacao('Informe o código de seis dígitos enviado ao seu e-mail.', 'erro'); return; }
    const passwordCheck = validarSenha(senha);
    if (!passwordCheck.valido) { mostrarNotificacao(passwordCheck.mensagem, 'erro'); return; }
    if (senha !== confirm) { mostrarNotificacao('As senhas não coincidem.', 'erro'); return; }
    const epoch = authViewGeneration;
    window.processando.redefinirSenha = true;
    toggleFormFields('etapa-redefinicao', true); showLoading('redefinir-senha-btn'); document.getElementById('redefinir-senha-btn').disabled = true;
    try {
        const result = await _fetchAuthEncrypted(scriptURL, {
            method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: new URLSearchParams({ action: 'redefinirSenha', challengeId, codigo: code, novaSenha: senha }).toString()
        });
        if (epoch !== authViewGeneration) return;
        if (!result.sucesso) { mostrarNotificacao(result.mensagem || 'Não foi possível redefinir a senha.', 'erro'); return; }
        SkullSession.clear();
        document.getElementById('login-password').value = '';
        sessionStorage.setItem('identificadorRecuperado', document.getElementById('recuperacao-identificador').value.trim());
        toggleEsqueceuSenha(false);
        mostrarNotificacao('Senha redefinida. Entre com a nova senha.', 'sucesso');
    } catch (error) {
        if (epoch === authViewGeneration) mostrarNotificacao(error.message, 'erro');
    } finally {
        if (epoch === authViewGeneration) {
            window.processando.redefinirSenha = false; hideLoading('redefinir-senha-btn');
            toggleFormFields('etapa-redefinicao', false); document.getElementById('redefinir-senha-btn').disabled = false;
        }
    }
}

async function cadastro() {
    if (window.processando.cadastro) return;
    const nome = document.getElementById('cadastro-nome').value.trim();
    const email = SkullIdentity.normalizarEmail(document.getElementById('cadastro-email').value);
    const senha = document.getElementById('cadastro-password').value.trim();
    const cpf = document.getElementById('cadastro-cpf').value;
    if (!validarNomeCompleto(nome)) { mostrarNotificacao('Digite seu nome completo.', 'erro'); return; }
    if (!SkullIdentity.validarEmail(email)) { mostrarNotificacao('Informe um e-mail válido.', 'erro'); return; }
    const passwordCheck = validarSenha(senha), cpfCheck = validarCPF(cpf);
    if (!passwordCheck.valido) { mostrarNotificacao(passwordCheck.mensagem, 'erro'); return; }
    if (!cpfCheck.valido) { mostrarNotificacao(cpfCheck.mensagem, 'erro'); return; }
    const challengeId = document.getElementById('cadastro-container').dataset.challengeId || '';
    const codigo = document.getElementById('cadastro-codigo').value.trim();
    if (challengeId && !/^\d{6}$/.test(codigo)) { mostrarNotificacao('Informe o código de seis dígitos enviado ao seu e-mail.', 'erro'); return; }
    const epoch = authViewGeneration;
    window.processando.cadastro = true;
    toggleFormFields('cadastro-container', true); showLoading('cadastro-btn'); document.getElementById('cadastro-btn').disabled = true;
    try {
        const campos = { nome: capitalizarPalavras(nome), email, senha, cpf: formatarCPF(cpf) };
        const host = window.frameElement;
        const aviso = document.getElementById('cadastro-aviso');
        aviso.hidden = true;
        const result = challengeId
            ? await host.confirmarCadastro({ ...campos, challengeId, codigo })
            : await _fetchAuthEncrypted(scriptURL, {
                method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: new URLSearchParams({ action: 'solicitarCodigoCadastro', ...campos }).toString()
            });
        if (epoch !== authViewGeneration) return;
        if (!result.sucesso) {
            if (!challengeId) mostrarNotificacao(result.mensagem || 'Não foi possível cadastrar.', 'erro');
            else {
                aviso.textContent = result.mensagem || 'Confira o código ou solicite outro.';
                aviso.hidden = false;
                document.getElementById('cadastro-codigo').value = '';
            }
            return;
        }
        if (result.confirmacaoEmailNecessaria && typeof result.challengeId === 'string') {
            document.getElementById('cadastro-container').dataset.challengeId = result.challengeId;
            document.getElementById('cadastro-confirmacao').style.display = 'block';
            document.getElementById('cadastro-dados').style.display = 'none';
            document.querySelectorAll('.notificacao-erro, .notificacao-sucesso').forEach(n => n.remove());
            document.getElementById('cadastro-titulo').textContent = 'Confirme seu e-mail';
            document.getElementById('cadastro-descricao').textContent = 'Digite o código enviado para ' + email + ' para criar sua conta e entrar na loja.';
            document.querySelector('#cadastro-btn span').textContent = 'Criar conta e entrar';
            ['cadastro-nome','cadastro-email','cadastro-password','cadastro-cpf'].forEach(id => document.getElementById(id).readOnly = true);
            document.getElementById('cadastro-codigo').value = '';
            document.querySelector('#cadastro-container .auth-box').scrollTop = 0;
            return;
        }
        if (challengeId && !result.entrarManualmente) {
            document.getElementById('cadastro-password').value = '';
            document.getElementById('cadastro-codigo').value = '';
            host.concluirEntrada();
            return;
        }
        sessionStorage.setItem('emailCadastrado', email);
        toggleCadastro(false);
        mostrarNotificacao('Cadastro realizado. Entre com seu e-mail ou CPF.', 'sucesso');
    } catch (error) {
        if (epoch === authViewGeneration) mostrarNotificacao(error.message, 'erro');
    } finally {
        if (epoch === authViewGeneration && window.frameElement?.isConnected) {
            window.processando.cadastro = false; hideLoading('cadastro-btn');
            toggleFormFields('cadastro-container', false); document.getElementById('cadastro-btn').disabled = false;
            if (document.getElementById('cadastro-container').dataset.challengeId) document.getElementById('cadastro-codigo').focus();
        }
    }
}

function toggleEsqueceuSenha(mostrar, cpfPreenchido = null) {
    resetAuthProcessing();
    resetCadastroConfirmacao();
    document.getElementById('cadastro-password').value = '';
    delete document.getElementById('etapa-verificacao').dataset.challengeId;
    delete document.getElementById('etapa-verificacao').dataset.identificador;
    document.getElementById('recuperacao-codigo').value = '';
    document.getElementById('etapa-verificacao').style.display = 'block';
    document.getElementById('etapa-redefinicao').style.display = 'none';
    document.getElementById('login-container').style.display = mostrar ? 'none' : 'flex';
    document.getElementById('esqueceu-senha-container').style.display = mostrar ? 'flex' : 'none';
    document.getElementById('cadastro-container').style.display = 'none';
    
    if (!mostrar) {
        document.getElementById('recuperacao-identificador').value = '';
        document.getElementById('nova-senha').value = '';
        document.getElementById('confirmar-nova-senha').value = '';
        
        document.getElementById('etapa-verificacao').style.display = 'block';
        document.getElementById('etapa-redefinicao').style.display = 'none';
        
        toggleFormFields('login-container', false);
        toggleFormFields('etapa-verificacao', false);
        toggleFormFields('etapa-redefinicao', false);

        const identificadorRecuperado = sessionStorage.getItem('identificadorRecuperado');
        if (identificadorRecuperado) {
            document.getElementById('login-email').value = identificadorRecuperado;
            document.getElementById('login-password').focus();
            sessionStorage.removeItem('identificadorRecuperado');
        }

    } else {
        if (cpfPreenchido) {
            document.getElementById('recuperacao-identificador').value = cpfPreenchido;
        }
        toggleFormFields('etapa-verificacao', false);
    }
    
    verificarCamposLogin();
}

function resetCadastroConfirmacao() {
    delete document.getElementById('cadastro-container').dataset.challengeId;
    document.getElementById('cadastro-confirmacao').style.display = 'none';
    document.getElementById('cadastro-dados').style.display = 'block';
    document.getElementById('cadastro-aviso').hidden = true;
    document.getElementById('cadastro-titulo').textContent = 'Crie sua conta';
    document.getElementById('cadastro-descricao').textContent = 'Preencha os dados para receber seu código.';
    document.getElementById('cadastro-codigo').value = '';
    document.querySelector('#cadastro-btn span').textContent = 'Enviar código';
    ['cadastro-nome','cadastro-email','cadastro-password','cadastro-cpf'].forEach(id => document.getElementById(id).readOnly = false);
}

function corrigirCadastro() {
    if (window.processando.cadastro) return;
    resetCadastroConfirmacao();
    document.querySelector('#cadastro-container .auth-box').scrollTop = 0;
    document.getElementById('cadastro-email').focus();
}

function toggleCadastro(ativo) {
    resetAuthProcessing();
    resetCadastroConfirmacao();
    document.getElementById('cadastro-password').value = '';
    delete document.getElementById('etapa-verificacao').dataset.challengeId;
    document.getElementById('login-container').style.display = ativo ? 'none' : 'flex';
    document.getElementById('cadastro-container').style.display = ativo ? 'flex' : 'none';
    document.getElementById('esqueceu-senha-container').style.display = 'none';
    
    if (ativo) {
        document.getElementById('cadastro-nome').value = '';
        document.getElementById('cadastro-email').value = '';
        document.getElementById('cadastro-password').value = '';
        document.getElementById('cadastro-cpf').value = '';
        toggleFormFields('cadastro-container', false);
    } else {
        const emailCadastrado = sessionStorage.getItem('emailCadastrado');
        if (emailCadastrado) {
            document.getElementById('login-email').value = emailCadastrado;
            document.getElementById('login-password').focus();
            sessionStorage.removeItem('emailCadastrado');
        }
        document.getElementById('login-password').value = '';
        verificarCamposLogin();
        toggleFormFields('login-container', false);
    }
}

function goBack() {
    if (window.frameElement?.voltarLoja) return window.frameElement.voltarLoja();
    window.location.href = '../../index.html';
}

// =================================================================================
// FUNÇÕES DE EXIBIÇÃO E SETUP DA UI
// =================================================================================

function mostrarNotificacao(mensagem, tipo) {
    document.querySelectorAll('.notificacao-sucesso, .notificacao-erro').forEach(n => n.remove());
    const notificacao = document.createElement('div');
    notificacao.className = `notificacao-${tipo}`;
    const icone = document.createElement('i');
    icone.className = tipo === 'sucesso' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
    notificacao.appendChild(icone);
    const textoSpan = document.createElement('span');
    textoSpan.textContent = mensagem;
    notificacao.appendChild(textoSpan);
    notificacao.style.animation = 'fadeSimple var(--ui-motion-duration) var(--ui-motion-easing) forwards';
    document.body.appendChild(notificacao);
    setTimeout(() => {
        notificacao.style.transition = 'opacity var(--ui-motion-duration) var(--ui-motion-easing)';
        notificacao.style.opacity = '0';
        setTimeout(() => { if (notificacao.parentNode) notificacao.parentNode.removeChild(notificacao); }, SkullMotion.getDuration());
    }, 3000);
}

function setupPasswordToggle(inputId, toggleId) {
    const toggle = document.getElementById(toggleId);
    if (!toggle) return;
    toggle.classList.add('fa-eye');
    toggle.addEventListener('click', function() {
        const input = document.getElementById(inputId);
        if (input.type === 'password') {
            input.type = 'text';
            this.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
            input.type = 'password';
            this.classList.replace('fa-eye-slash', 'fa-eye');
        }
    });
}

function setupInputFormatters() {
    const nome = document.getElementById('cadastro-nome');
    if (nome) nome.addEventListener('input', function() { this.value = capitalizarPalavras(this.value); });
    ['login-email','recuperacao-identificador','cadastro-email','cadastro-cpf'].forEach(id => {
        const input = document.getElementById(id);
        if (!input) return;
        let previous = input.value;
        input.addEventListener('input', function() {
            this.value = id === 'cadastro-cpf' ? formatarCPF(this.value) : SkullIdentity.processSmartInput(this.value, previous, id !== 'cadastro-email');
            previous = this.value;
            if (id === 'login-email') verificarCamposLogin();
        });
    });
    ['recuperacao-codigo','cadastro-codigo'].forEach(id => document.getElementById(id)?.addEventListener('input', function() { this.value = this.value.replace(/\D/g, '').slice(0, 6); }));
}

document.addEventListener('DOMContentLoaded', function() {
    window.frameElement?.acessoPronto?.();
    updateMetaTags('#0c0f15');
    
    setupPasswordToggle('login-password', 'toggle-login-password');
    setupPasswordToggle('cadastro-password', 'toggle-cadastro-password');
    setupPasswordToggle('nova-senha', 'toggle-nova-senha');
    setupPasswordToggle('confirmar-nova-senha', 'toggle-confirmar-senha');
    setupInputFormatters();
    
    
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) { loginBtn.classList.remove('desabilitado'); loginBtn.disabled = true; verificarCamposLogin(); }
    
    const params = new URLSearchParams(window.location.search);
    if (window === window.top) {
        const destino = new URL('../../index.html', location.href);
        if (params.get('action') || !SkullSession.read()) {
            destino.searchParams.set('entrar', '1');
            if (params.get('action')) destino.searchParams.set('action', params.get('action'));
        }
        location.replace(destino.href);
        return;
    }
    if (params.get('action') === 'cadastro') {
        toggleCadastro(true);
    } else if (params.get('action') === 'recuperar') {
        toggleEsqueceuSenha(true);
    }
    
    const keypressMap = {
        'login-email': () => document.getElementById('login-password')?.focus(), 'login-password': login,
        'recuperacao-codigo': () => document.getElementById('nova-senha')?.focus(),
        'recuperacao-identificador': verificarIdentificador, 'nova-senha': () => document.getElementById('confirmar-nova-senha')?.focus(),
        'confirmar-nova-senha': redefinirSenha, 'cadastro-nome': () => document.getElementById('cadastro-email')?.focus(),
        'cadastro-email': () => document.getElementById('cadastro-password')?.focus(), 'cadastro-password': () => document.getElementById('cadastro-cpf')?.focus(),
        'cadastro-cpf': cadastro, 'cadastro-codigo': cadastro
    };
    Object.keys(keypressMap).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keypress', e => { if (e.key === 'Enter') { e.preventDefault(); keypressMap[id](); } });
    });
    document.getElementById('login-email')?.addEventListener('input', verificarCamposLogin);
    document.getElementById('login-password')?.addEventListener('input', verificarCamposLogin);
    
    const lembrar = document.getElementById('remember-me');
    let savedIdentifier;
    try {
        localStorage.removeItem('savedUserPassword');
        lembrar.checked = localStorage.getItem('rememberIdentifier') !== '0';
        savedIdentifier = localStorage.getItem('savedUserIdentifier');
    } catch { /* O login funciona sem preenchimento persistente. */ }
    lembrar.addEventListener('change', () => {
        try {
            if (!lembrar.checked) localStorage.removeItem('savedUserIdentifier');
            localStorage.setItem('rememberIdentifier', lembrar.checked ? '1' : '0');
        } catch { /* Preferência apenas nesta tela. */ }
    });
    if (lembrar.checked && savedIdentifier && SkullIdentity.identificador(savedIdentifier)) {
        document.getElementById('login-email').value = savedIdentifier;
    }
    verificarCamposLogin();
    const notice = sessionStorage.getItem('skullstore_auth_notice');
    if (notice) { sessionStorage.removeItem('skullstore_auth_notice'); mostrarNotificacao(notice, 'erro'); }
    if (sessionStorage.getItem('currentUser') && !SkullSession.read()) SkullSession.clear();

    const backBtn = document.getElementById('back-to-store-btn');
    if (backBtn) {
        backBtn.addEventListener('click', function(e) {
            e.preventDefault();
            goBack();
        });
    }
});;