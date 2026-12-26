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
// OTIMIZAÇÃO E PRÉ-CARREGAMENTO SOB DEMANDA DE IMAGENS
// =================================================================================

const CAPA_INDISPONIVEL = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320" width="480" height="320">' +
    '<rect width="480" height="320" fill="#10151d"/><g stroke="#8294a9" stroke-width="5" fill="none">' +
    '<rect x="194" y="108" width="92" height="70" rx="8"/><circle cx="258" cy="127" r="7"/>' +
    '<path d="M195 165l29-30 22 22 13-9 26 22"/></g><text x="240" y="213" text-anchor="middle" ' +
    'fill="#bdc7d2" font-family="sans-serif" font-size="17">Imagem indisponível</text></svg>');

// Contrato de mídia compartilhado pela vitrine, pedidos, carrinho e visualizador.
// Guardar a identidade sem tamanho permite reaproveitar o índice público e o cache offline.
const MidiaLegion = (() => {
    const larguras = [480,800,1280];
    const idValido = /^[\w-]{10,}$/;
    const drive = /^https:\/\/lh[3-6]\.googleusercontent\.com\/d\/([\w-]+)(?:=[^?#]*)?(?:\?v=([\w-]+))?$/;
    function normalizar(valor, versao) {
        const s = String(valor || '').trim();
        if (!s || s === '-' || s === '\\' || /^n\/?a$/i.test(s)) return '';
        if (s === CAPA_INDISPONIVEL || /^data:image\/(?:png|webp|jpeg|gif);base64,/i.test(s)) return s;
        let id = s;
        if (!idValido.test(s)) {
            if (/^(?:assets|public|src)\//.test(s)) return s;
            if (/^\.?\.?\//.test(s) && !s.startsWith('//')) return s;
            let u;
            try { u = new URL(s.startsWith('//') ? 'https:'+s : s); } catch { return ''; }
            if (!/^https?:$/.test(u.protocol) || u.username || u.password) return '';
            if (!/^(?:drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com|lh[3-6]\.googleusercontent\.com)$/.test(u.hostname)) return u.href;
            if (/\/folders?\//i.test(u.pathname)) return '';
            id = u.pathname.match(/\/d\/([\w-]+)/)?.[1] || u.searchParams.get('id');
            if (!id || (!idValido.test(id) && !drive.test(s))) return '';
            versao ||= u.searchParams.get('v');
        }
        return 'https://lh3.googleusercontent.com/d/'+id+(versao && /^[\w-]+$/.test(versao) ? '?v='+versao : '');
    }
    function lista(p) {
        const fotos = new Map();
        function incluir(valor,v) {
            const url = normalizar(valor,v);
            if (!url) return;
            const id = drive.exec(url)?.[1] || url;
            if (!fotos.has(id) || url.includes('?v=')) fotos.set(id,url);
        }
        for (const valor of [p.capa,p.imagemCapaUrl,p.imagem,p.capaLinha]) incluir(valor);
        const partes = String(p.imagensDrive || '').split(/[\s,;]+/);
        const pasta = partes.map(s=>s.match(/\/folders\/([\w-]+)/)?.[1]).find(Boolean);
        for (const item of [...(p.imagensAdicionais || []),...partes]) if (item!==pasta) incluir(item);
        if (!pasta || !p.media?.driveFolderId || pasta===p.media.driveFolderId)
            for (const item of p.media?.images || []) incluir(item.id,item.v);
        return [...fotos.values()];
    }
    function tamanho(valor, largura, webp=true) {
        const url = normalizar(valor);
        return url.replace(drive,(_,id,v)=>'https://lh3.googleusercontent.com/d/'+id+'=w'+largura+(webp?'-rw':'')+(v?'?v='+v:''));
    }
    function alternativas(valor, largura) {
        const m = drive.exec(normalizar(valor));
        if (!m || !idValido.test(m[1])) return [];
        const v = m[2] ? '&v='+m[2] : '';
        return ['https://drive.google.com/thumbnail?id='+m[1]+'&sz=w'+largura+v,
            'https://drive.usercontent.google.com/download?id='+m[1]+'&export=view'+v];
    }
    const preparados = new Map();
    const prontas = new Set();
    function preparar(src) {
        if (preparados.has(src)) return preparados.get(src);
        const foto = new Image();
        foto.decoding='async';
        foto.referrerPolicy='no-referrer';
        foto.fetchPriority='low';
        foto.src=src;
        let timer;
        const carga = Promise.race([foto.decode(),new Promise((_,rejeitar)=>{
            timer=setTimeout(()=>rejeitar(new Error('Tempo de imagem excedido')),12000);
        })]).then(()=>{
            if (preparados.get(src)===carga) prontas.add(src);
            return src;
        }).catch(()=>{
            if (preparados.get(src)===carga) preparados.delete(src);
            return null;
        }).finally(()=>clearTimeout(timer));
        preparados.set(src,carga);
        if (preparados.size>128) {
            const antiga=preparados.keys().next().value;
            preparados.delete(antiga);
            prontas.delete(antiga);
        }
        return carga;
    }
    async function recuperar(original, vigente) {
        for (const url of alternativas(original,1600)) {
            if (!vigente()) break;
            if (await preparar(url)) return url;
        }
        return null;
    }
    const visiveis = new Set(), ativas = new Set();
    function cancelar(card) { clearTimeout(card._timerFoto); }
    function agendar(card,intencao) {
        cancelar(card);
        const src = card._primeiraFoto;
        const fraco = navigator.deviceMemory<=2 || navigator.hardwareConcurrency<=2;
        if (!src || preparados.has(src) || (!intencao && (fraco || visiveis.size>=2 || visiveis.has(src)))) return;
        card._timerFoto=setTimeout(async()=>{
            if (document.getElementById('pix-modal')?.style.display==='flex' || !card.isConnected || document.hidden || !navigator.onLine || document.body.classList.contains('no-scroll') ||
                ['economia','lenta'].includes(alcanceCapas()) || ativas.size>=2 || ativas.has(src) ||
                (!intencao && (visiveis.size>=2 || visiveis.has(src)))) return;
            if (!intencao) visiveis.add(src);
            ativas.add(src);
            try { await preparar(src); } finally { ativas.delete(src); }
        },intencao?100:500);
    }
    const observador = typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
        for (const e of entries) {
            if (e.intersectionRatio>=0.6) agendar(e.target,false);
            else cancelar(e.target);
        }
    },{threshold:0.6}) : null;
    function observar(card, foto) {
        const src = foto ? tamanho(foto,1024) : '';
        if (card._primeiraFoto===src) return;
        cancelar(card);
        observador?.unobserve(card);
        card._primeiraFoto=src;
        if (!src) return;
        if (!card._eventosFoto) {
            card._eventosFoto=true;
            for (const evento of ['mouseenter','focusin']) card.addEventListener(evento,()=>agendar(card,true));
            for (const evento of ['mouseleave','focusout']) card.addEventListener(evento,()=>cancelar(card));
        }
        observador?.observe(card);
    }
    return {larguras,normalizar,lista,tamanho,alternativas,recuperar,observar,
        pronta:foto=>{const src=tamanho(foto,1024);return prontas.has(src)?src:'';},
        previa:foto=>{const src=tamanho(foto,1024);return preparados.get(src);}};
})();

function getOptimizedImageUrl(url,width=1024,preferWebp=true) {
    return MidiaLegion.tamanho(url,width,preferWebp);
}

// Poucas variantes por arquivo evitam criar uma entrada de cache por pixel.
function larguraDaPrevia(largura, miniatura = false) {
    const densidade = navigator.connection?.saveData ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const alvo = largura * densidade;
    const opcoes = miniatura ? [100, 160, 200] : MidiaLegion.larguras;
    return opcoes.find(n=>n>=alvo) || opcoes[opcoes.length-1];
}

function fonteCapa(img, incluirEmCarga) {
    if (!img?.hasAttribute('src') || img.src === CAPA_INDISPONIVEL) return '';
    if (img.complete && img.naturalWidth && img.currentSrc === img.src) return img.currentSrc;
    return incluirEmCarga && !img.complete ? img.src : '';
}

function capaEmUso(original, incluirEmCarga = false) {
    let emCarga = '';
    for (const grade of ['product-grid','pedidos-list']) {
        const img = document.getElementById(grade)?.querySelector('.product-img[data-original="'+CSS.escape(original)+'"]');
        const src = fonteCapa(img,incluirEmCarga);
        if (src && img.complete) return src;
        if (src) emCarga = src;
    }
    return emCarga;
}

function getOptimizedCoverUrl(url) {
    url=MidiaLegion.normalizar(url) || CAPA_INDISPONIVEL;
    return capaEmUso(url,true) || getOptimizedImageUrl(url, larguraDaPrevia(100,true));
}

function ajustarCapa(img, largura) {
    const original = img.dataset.original;
    if (!largura || !original) return;
    const tamanho = larguraDaPrevia(largura);
    if (img._larguraCapa >= tamanho) return;
    img._larguraCapa = tamanho;
    img.dataset.fallbackApplied='';
    img.referrerPolicy='no-referrer';
    img.src = getOptimizedImageUrl(original, tamanho);
}

const tamanhoCapas = typeof ResizeObserver === 'function' ? new ResizeObserver(entries=>{
    for (const e of entries) ajustarCapa(e.target, e.contentRect.width);
}) : null;
// As capas da primeira tela têm preferência. Preparar o restante da vitrine
// em pequenos lotes, interrompendo o trabalho quando a loja fica em segundo plano.
const filaCapas = new Set();
let loteCapasAtivo = false;
let gruposPrioritarios = 0;
const telaCompacta = window.matchMedia('(max-width: 768px), (pointer: coarse)');
function alcanceCapas() {
    const rede = navigator.connection;
    if (rede?.saveData) return 'economia';
    if (['slow-2g','2g','3g'].includes(rede?.effectiveType)) return 'lenta';
    return telaCompacta.matches || rede?.type === 'cellular' ? 'movel' : 'completa';
}
let alcanceAtual = alcanceCapas();
let antecipacaoCapas;
function enfileirarCapa(img) {
    if (alcanceAtual === 'completa') filaCapas.add(img);
    else antecipacaoCapas?.observe(img);
}
function configurarAntecipacao() {
    antecipacaoCapas?.disconnect();
    antecipacaoCapas = null;
    filaCapas.clear();
    alcanceAtual = alcanceCapas();
    if (typeof IntersectionObserver !== 'function') return;
    if (alcanceAtual === 'movel' || alcanceAtual === 'lenta') {
        // Medidas em px para que a distância acompanhe a altura real da tela.
        const margem = Math.max(250,Math.round(innerHeight*(alcanceAtual === 'lenta' ? 0.75 : 1.5)));
        antecipacaoCapas = new IntersectionObserver((entries,observer)=>{
            if (observer !== antecipacaoCapas) return;
            for (const {target,isIntersecting} of entries) {
                if (!target.isConnected || target._larguraCapa) observer.unobserve(target);
                if (isIntersecting && target.isConnected && !target._larguraCapa) filaCapas.add(target);
                else filaCapas.delete(target);
            }
            if (filaCapas.size) requestAnimationFrame(prepararRestanteVitrine);
        },{rootMargin:margem+'px 0px'});
    }
    document.querySelectorAll('#product-grid .product-img[data-original]:not([src])').forEach(enfileirarCapa);
    if (filaCapas.size) requestAnimationFrame(prepararRestanteVitrine);
}
configurarAntecipacao();
telaCompacta.addEventListener('change',configurarAntecipacao);
navigator.connection?.addEventListener?.('change',()=>{
    if (alcanceAtual !== alcanceCapas()) configurarAntecipacao();
});
function iniciarGrupoCapas(grupo) {
    // Cada capa aparece assim que estiver pronta. A espera limita somente o próximo lote.
    const prontas = grupo.map(({img,largura})=>{
        img.loading = 'eager';
        ajustarCapa(img,largura);
        return img.decode().catch(()=>{});
    });
    let limite;
    return Promise.race([
        Promise.all(prontas),
        new Promise(resolve=>{ limite = setTimeout(resolve,900); })
    ]).finally(()=>clearTimeout(limite));
}
async function prepararRestanteVitrine() {
    if (loteCapasAtivo || gruposPrioritarios || !filaCapas.size || document.hidden || !navigator.onLine ||
        navigator.connection?.saveData || document.body.classList.contains('no-scroll') ||
        document.getElementById('pix-modal')?.style.display === 'flex') return;
    const grupo = [];
    for (const img of filaCapas) {
        if (!img.isConnected || img._larguraCapa) { filaCapas.delete(img); continue; }
        const largura = img.clientWidth;
        if (!largura) continue;
        filaCapas.delete(img);
        antecipacaoCapas?.unobserve(img);
        img.fetchPriority = 'low';
        grupo.push({img,largura});
        if (grupo.length===(alcanceAtual==='lenta' ? 1 : alcanceAtual==='movel' ? 2 : 4)) break;
    }
    if (!grupo.length) return;
    loteCapasAtivo = true;
    try { await iniciarGrupoCapas(grupo); }
    finally { loteCapasAtivo = false; }
    if (filaCapas.size) requestAnimationFrame(prepararRestanteVitrine);
}
document.addEventListener('visibilitychange',prepararRestanteVitrine);
window.addEventListener('online',prepararRestanteVitrine);
function observarRetomadaCapas() {
    const body = document.body;
    let pausado = body.classList.contains('no-scroll');
    new MutationObserver(()=>{
        const agora = body.classList.contains('no-scroll');
        if (pausado && !agora && filaCapas.size) requestAnimationFrame(prepararRestanteVitrine);
        pausado = agora;
    }).observe(body,{attributes:true,attributeFilter:['class']});
}
if (document.body) observarRetomadaCapas();
else document.addEventListener('DOMContentLoaded',observarRetomadaCapas,{once:true});
const proximidadeCapas = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries=>{
    const visiveis = [];
    for (const {target,isIntersecting,boundingClientRect} of entries) {
        if (!target.isConnected) {
            proximidadeCapas.unobserve(target);
            antecipacaoCapas?.unobserve(target);
            filaCapas.delete(target);
        }
        if (!isIntersecting || !target.isConnected) tamanhoCapas?.unobserve(target);
        else {
            // Aproveitar a primeira medição sem contar o zoom visual do cartão.
            const largura = target.clientWidth;
            const visual = boundingClientRect.width;
            const medida = Math.abs(visual-largura)<=0.5 ? visual : largura;
            filaCapas.delete(target);
            antecipacaoCapas?.unobserve(target);
            if (!target._larguraCapa && medida && target.closest('#product-grid')) {
                target.fetchPriority = 'high';
                visiveis.push({img:target,largura:medida});
            } else ajustarCapa(target,medida || (tamanhoCapas ? 0 : 300));
            tamanhoCapas?.observe(target);
        }
    }
    if (visiveis.length) {
        gruposPrioritarios++;
        iniciarGrupoCapas(visiveis).finally(()=>{
            gruposPrioritarios--;
            prepararRestanteVitrine();
        });
    }
    else if (entries.some(e=>e.isIntersecting)) prepararRestanteVitrine();
},{rootMargin:'250px 0px'}) : null;

function prepararCapa(img) {
    proximidadeCapas?.unobserve(img);
    antecipacaoCapas?.unobserve(img);
    tamanhoCapas?.unobserve(img);
    filaCapas.delete(img);
    img._larguraCapa = 0;
    const url = img.dataset.original;
    img.referrerPolicy='no-referrer';
    if (getOptimizedImageUrl(url,480) === url) {
        img.src = url;
    } else if (proximidadeCapas) {
        img.removeAttribute('src');
        if (img.closest('#product-grid')) enfileirarCapa(img);
        proximidadeCapas.observe(img);
    } else ajustarCapa(img,img.clientWidth || 300);
}

function handleImageFallback(imgEl, originalUrl) {
    if (!imgEl || imgEl.getAttribute('src') === CAPA_INDISPONIVEL) return;
    const largura = imgEl.matches('.image-thumbnail') ? 320 : imgEl._larguraCapa || 1024;
    const opcoes = MidiaLegion.alternativas(originalUrl,largura);
    if (imgEl.matches('.product-img') && navigator.onLine) {
        for (const extra of imgEl._outrasCapas || []) {
            opcoes.push(MidiaLegion.pronta(extra) || getOptimizedImageUrl(extra,largura),...MidiaLegion.alternativas(extra,largura));
        }
    }
    const atual = opcoes.indexOf(imgEl.src);
    if (atual<0 && imgEl.dataset.fallbackApplied==='true') {
        imgEl.src=CAPA_INDISPONIVEL;
        return;
    }
    imgEl.dataset.fallbackApplied = 'true';
    imgEl.referrerPolicy = 'no-referrer';
    imgEl.src = opcoes[atual + 1] || CAPA_INDISPONIVEL;
}

window.getOptimizedImageUrl = getOptimizedImageUrl;
window.getOptimizedCoverUrl = getOptimizedCoverUrl;
window.handleImageFallback = handleImageFallback;
// Projeção de mídia isolada do catálogo assinado, dos pedidos e dos valores.
// Somente IDs de imagens. O índice não fornece links, nomes, HTML ou ações.
const indiceGaleria = (() => {
    const origem = 'https://lh3.googleusercontent.com/d/';
    const arquivo = 'https://raw.githubusercontent.com/chrismfer/wyznew_site_testes/indice-galeria/galeria.json';
    const chave = 'skull.galeria.publica.v1';
    const obterId = u => /^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]{10,150})(?:\?v=[\w-]+)?$/.exec(u)?.[1];
    const urls = p => [p.imagem,...(p.imagensAdicionais || [])].filter(Boolean);
    let aplicado = new Map(), revisao = 0, agendado = 0, lendo = false, anterior, compras;
    function visual(p) {
        if (!p || !aplicado.size) return p;
        const entrada = aplicado.get(String(p.code));
        if (!entrada || entrada.base !== JSON.stringify(urls(p))) return p;
        return {...p,imagem:entrada.fotos[0] || '',imagensAdicionais:entrada.fotos.slice(1)};
    }
    function validar(d) {
        if (d?.v !== 1 || !Number.isSafeInteger(d.revisao) || d.revisao <= 0 ||
            !Array.isArray(d.itens) || d.itens.length>200) throw Error('Índice inválido');
        const mapa = new Map();
        for (const linha of d.itens) {
            if (!Array.isArray(linha) || linha.length!==2) throw Error('Linha inválida');
            const [k,ids]=linha;
            if (typeof k!=='string' || !/^[a-f0-9]{64}$/.test(k) || mapa.has(k) ||
                !Array.isArray(ids) || ids.length>100 || new Set(ids).size!==ids.length ||
                ids.some(id=>typeof id!=='string' || !/^[\w-]{10,150}$/.test(id))) throw Error('IDs inválidos');
            mapa.set(k,ids);
        }
        return mapa;
    }
    async function projetar(d,lista) {
        const mapa=validar(d), novo=new Map();
        if (!mapa.size) return novo;
        await Promise.all(lista.map(async p=>{
            const fotos=urls(p), ids=fotos.map(obterId), codigo=String(p.code);
            if (!ids.length || ids.includes(undefined)) return;
            const dados=new TextEncoder().encode(JSON.stringify([codigo,ids]));
            const hash=await crypto.subtle.digest('SHA-256',dados);
            const k=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
            if (!mapa.has(k)) return;
            const manter=new Map(ids.map((id,i)=>[id,fotos[i]]));
            novo.set(codigo,{base:JSON.stringify(fotos), fotos:mapa.get(k).map(id=>manter.get(id) || origem+id)});
        }));
        return novo;
    }
    function lerCache() {
        try {
            const dados=localStorage.getItem(chave);
            if (!dados || dados.length>65000) return;
            const cache=JSON.parse(dados);
            validar(cache.d);
            if (cache.tempo<=Date.now() && Date.now()-cache.tempo<86400000) return cache;
        } catch {}
    }
    async function obter() {
        const cache=lerCache();
        if (cache && Date.now()-cache.tempo<115000) return cache.d;
        if (!vitrineEmRepouso()) return;
        const r=await fetch(arquivo,{credentials:'omit',referrerPolicy:'no-referrer',
            redirect:'error',priority:'low',signal:AbortSignal.timeout?.(9000)});
        if (!r.ok || Number(r.headers.get('content-length'))>64000) throw Error('Índice indisponível');
        const texto=await r.text();
        if (texto.length>64000) throw Error('Índice extenso');
        const d=JSON.parse(texto);
        validar(d);
        if (cache && d.revisao<cache.d.revisao) return cache.d;
        try {localStorage.setItem(chave,JSON.stringify({tempo:Date.now(),d}));} catch {}
        return d;
    }
    async function aplicar(d) {
        const loja=window.produtos, pedidos=window.produtosComprados;
        if (!d || d.revisao<revisao || (d.revisao===revisao && loja===anterior && pedidos===compras)) return;
        const porCodigo=new Map();
        for (const p of [...loja,...(pedidos || []).flatMap(o=>o.itens || [])])
            if (!porCodigo.has(String(p.code))) porCodigo.set(String(p.code),p);
        const novos=await projetar(d,[...porCodigo.values()]);
        if (!vitrineEmRepouso() || loja!==window.produtos || pedidos!==window.produtosComprados) return;
        const mudaram=new Set([...aplicado.keys(),...novos.keys()]);
        for (const c of mudaram) if (JSON.stringify(aplicado.get(c))===JSON.stringify(novos.get(c))) mudaram.delete(c);
        aplicado=novos;
        anterior=loja;
        compras=pedidos;
        revisao=d.revisao;
        if (!mudaram.size) return;
        popularDetalhesCache(loja,pedidos);
        atualizarVisuaisAbertos();
        carregarProdutos(true);
        lastRenderedOrdersSignature=null;
        if (document.querySelector('#pedidos.active')) renderizarPedidos();
    }
    function atualizarCapasCarrinho() {
        if (!document.querySelector('#carrinho.active')) return;
        for (const linha of document.querySelectorAll('#cart-items .cart-item-professional[data-code]')) {
            const img=linha.querySelector('.cart-item-img-professional');
            const p=window.produtos.find(item=>String(item.code)===linha.dataset.code);
            if (!img || !p) continue;
            const url=visual(p).imagem || CAPA_INDISPONIVEL;
            if (img.dataset.original===url) continue;
            img.dataset.original=url;
            delete img.dataset.fallbackApplied;
            img.src=getOptimizedCoverUrl(url);
        }
    }
    function conferir() {
        if (lendo || !window.produtos?.length || !crypto.subtle || !vitrineEmRepouso()) return false;
        if (revisao) atualizarCapasCarrinho();
        const agora=Date.now(), cache=lerCache();
        const renovar=agora>=agendado;
        if (!renovar && (!cache || (cache.d.revisao===revisao && anterior===window.produtos &&
            compras===window.produtosComprados))) return false;
        lendo=true;
        if (renovar) agendado=agora+120000;
        const receber=async()=>{
            if (!renovar) return cache?.d;
            try {return await (navigator.locks ? navigator.locks.request(chave,obter) : obter());}
            catch {return cache?.d;}
        };
        receber().then(aplicar).catch(()=>{}).finally(()=>{lendo=false;});
        return renovar;
    }
    return {visual,conferir};
})();

// Cada evento considera apenas imagens que estão na área visível da tela atual.
function observarImagensDaLoja() {
    if (!('serviceWorker' in navigator) || !('IntersectionObserver' in window)) return;
    const sw = navigator.serviceWorker;
    const seletor = [3, 4, 5, 6].map(n => 'img[src^="https://lh' + n + '.googleusercontent.com/d/"]').join(',');
    const naTela = new Set();
    const galeria = document.getElementById('image-viewer-modal');
    const inspecionandoFoto = () => galeria?.style.display === 'block' && galeria._zoom?.ampliada;
    const podeRenovar = () => sw.controller && !document.hidden && navigator.onLine &&
        document.getElementById('pix-modal')?.style.display !== 'flex';
    const chave = img => {
        const url = new URL(img.src);
        url.searchParams.delete('__skimg');
        return url.href;
    };
    function visiveis() {
        const modal = ['image-viewer-modal', 'product-detail-modal']
            .map(id => document.getElementById(id)).find(el => el?.style.display && el.style.display !== 'none');
        return [...naTela].filter(img => (!modal || modal.contains(img)) &&
            img.isConnected && !img._ampliando &&
            !(img.id==='viewer-main-image' && modal?._filaFotos?.itens.length) &&
            img.matches(seletor) && img.getClientRects().length);
    }
    const fontes = new WeakMap();
    const entradas = new Set();
    const solicitadas = new Set();
    function retirarOcultas(visiveisAgora) {
        if (!solicitadas.size) return;
        const atuais = new Set(podeRenovar() ? (visiveisAgora || visiveis()).map(chave) : []);
        const urls = [...solicitadas].filter(key => !atuais.has(key));
        if (urls.length) {
            urls.forEach(key => solicitadas.delete(key));
            sw.controller?.postMessage({type:'RELEASE_PRODUCT_IMAGES',urls});
        }
    }
    function solicitar(alvos, opcoes) {
        if (inspecionandoFoto()) return;
        const versoes = new Map();
        const capas = new Set();
        const reutilizadas = [];
        const miniaturas = [];
        let originalGaleria;
        let inicioOriginal;
        for (const img of alvos) {
            const key = chave(img);
            if (img.id === 'viewer-main-image' && !opcoes.sincronizar &&
                (!opcoes.desde || img._preparada === key)) {
                originalGaleria = key;
                inicioOriginal = img._inicioCarga;
            }
            img._preparada = null;
            if (!opcoes.sincronizar && (img.matches('.image-thumbnail') ||
                (!opcoes.desde && img.matches('.product-img')))) capas.add(key);
            if (img.matches('.image-thumbnail')) miniaturas.push(key);
            if (img.matches('.image-thumbnail') && /=w(?:360|480|640|800|960|1280)-rw(?:\?|$)/.test(key))
                reutilizadas.push(key);
            const version = new URL(img.src).searchParams.get('__skimg') || '';
            if (!versoes.has(key) || Number(version) < Number(versoes.get(key))) versoes.set(key,version);
            solicitadas.add(key);
        }
        const urls = [...versoes.keys()];
        const versions = Object.fromEntries([...versoes].filter(([,v]) => v));
        if (urls.length) sw.controller.postMessage({type:'VISIBLE_PRODUCT_IMAGES', urls, versions, originalGaleria, inicioOriginal, capas:[...capas], reutilizadas, miniaturas, ...opcoes});
    }
    let lote = 0, inicio = 0;
    function agendar(img) {
        if (!podeRenovar()) return;
        if (img) entradas.add(img);
        else if (!inicio) inicio = Date.now();
        if (lote) return;
        // Um único disparo por grupo de eventos. Aguarda a troca de tela/filtro.
        lote = setTimeout(function enviarLote() {
            // Até uma foto em memória pode disparar uma consulta ao Drive.
            // Reunir as trocas rápidas no mesmo lote, sem atrasar a pintura.
            const espera = principal?._revalidarApos - performance.now();
            if (espera > 0 && !principal._ampliando &&
                document.getElementById('image-viewer-modal')?.style.display === 'block') {
                lote = setTimeout(enviarLote,Math.ceil(espera));
                return;
            }
            lote = 0;
            const desde = inicio;
            inicio = 0;
            if (!podeRenovar()) { entradas.clear(); return; }
            const atuais = visiveis();
            const alvos = atuais.filter(img => entradas.has(img) ||
                (desde && !img.matches('.image-thumbnail,#product-detail-background')));
            entradas.clear();
            retirarOcultas(atuais);
            solicitar(alvos,{desde});
        }, 90);
    }
    let ultimaNavegacao = 0, ultimoRetorno = 0;
    function conferir() {
        retirarOcultas();
        if (!podeRenovar()) return;
        if (filaCapas.size) requestAnimationFrame(prepararRestanteVitrine);
        ultimaNavegacao = Date.now();
        agendar();
        if (ultimaNavegacao-ultimoRetorno < 250) inicio = Math.min(inicio,ultimoRetorno);
    }
    const observer = new IntersectionObserver(entries => {
        for (const e of entries) {
            if (e.isIntersecting) {
                naTela.add(e.target);
                if (e.target.matches(seletor)) {
                    fontes.set(e.target, chave(e.target));
                    agendar(e.target);
                }
            }
            else naTela.delete(e.target);
            if (!e.target.isConnected) observer.unobserve(e.target);
        }
        if (entries.some(e => !e.isIntersecting)) retirarOcultas();
    });
    document.addEventListener('load', e => {
        if (e.target instanceof HTMLImageElement && e.target.matches(seletor)) {
            observer.observe(e.target);
            const key = chave(e.target);
            if (naTela.has(e.target) && fontes.get(e.target) !== key) {
                retirarOcultas();
                agendar(e.target);
            }
            fontes.set(e.target, key);
        }
    }, true);
    document.querySelectorAll(seletor).forEach(img => observer.observe(img));
    sw.addEventListener('message', ({data}) => {
        if (!podeRenovar() || inspecionandoFoto() || !['PRODUCT_IMAGE_CHANGED','PRODUCT_IMAGE_VERSION'].includes(data?.type)) return;
        const atuais = visiveis();
        if (data.type === 'PRODUCT_IMAGE_CHANGED') {
            const familia = key => {
                const url = new URL(key);
                return url.pathname.split('=')[0] + url.search;
            };
            const alterada = familia(data.key);
            solicitar(atuais.filter(img => chave(img) !== data.key && familia(chave(img)) === alterada),
                {sincronizar:data.key});
        }
        for (const img of atuais) {
            if (chave(img) !== data.key) continue;
            const url = new URL(data.key);
            url.searchParams.set('__skimg', data.version);
            const anterior = Number(new URL(img.src).searchParams.get('__skimg'));
            if (Number(data.version) > anterior) img.src = url.href;
        }
    });
    const pix = document.getElementById('pix-modal');
    if (pix) new MutationObserver(() => { conferir(); if (typeof aplicarDiferencasPendentes === 'function') aplicarDiferencasPendentes(); }).observe(pix, {attributes: true, attributeFilter: ['style']});
    sw.addEventListener('controllerchange', () => visiveis().forEach(img => agendar(img)));
    // Observar o resultado da ação, inclusive teclado e navegação assíncrona.
    // O mesmo filtro, o fundo da galeria e cliques inertes não alteram o estado.
    const estado = () => JSON.stringify([
        document.querySelector('.tab-content.active')?.id,
        document.querySelector('[data-filter-key].active')?.dataset.filterKey,
        document.getElementById('caminho-catalogo')?.dataset.selecao,
        ...['product-detail-modal','image-viewer-modal'].map(id => {
            const el = document.getElementById(id);
            if (!el?.style.display || el.style.display === 'none') return false;
            const foto = el.querySelector('#viewer-main-image');
            if (foto?._origem) return foto._origem;
            return foto?.matches(seletor) ? chave(foto) : el.dataset.code || true;
        })
    ]);
    let anterior = estado();
    const navegacao = new MutationObserver(() => {
        const atual = estado();
        if (anterior === atual) return;
        anterior = atual;
        conferir();
    });
    document.querySelectorAll('.filter-pill,#caminho-catalogo,.tab-content,#product-detail-modal,#image-viewer-modal')
        .forEach(el => navegacao.observe(el,{attributes:true,attributeFilter:['class','style','data-code','data-selecao']}));
    const principal = document.getElementById('viewer-main-image');
    document.getElementById('image-viewer-modal')?.addEventListener('galeria-estabilizada',conferir);
    if (principal) navegacao.observe(principal,{attributes:true,attributeFilter:['src']});
    const retornar = () => {
        if (!podeRenovar()) { retirarOcultas(); return; }
        if (inspecionandoFoto()) return;
        if (Date.now()-ultimaNavegacao >= 250) {
            ultimoRetorno = Date.now();
            conferir();
        }
    };
    window.addEventListener('focus', retornar);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) ultimaNavegacao = 0;
        retornar();
    });
    window.addEventListener('pagehide', () => {
        solicitadas.clear();
        sw.controller?.postMessage({type:'RELEASE_PRODUCT_IMAGES'});
    });
    window.addEventListener('pageshow', e => { if (e.persisted) retornar(); });
    window.addEventListener('online', conferir);
    window.addEventListener('offline', () => retirarOcultas());
    // Acompanhamento só de imagens públicas visíveis. Um item por vez, sem
    // tocar no catálogo, na planilha ou nas APIs autenticadas do Drive.
    if (typeof vitrineEmRepouso === 'function') {
        const revisoes = new Map();
        let timer, cursor = 0;
        function pausar() {
            clearTimeout(timer);
            timer = undefined;
        }
        function agendarConferencia() {
            if (timer !== undefined || !podeRenovar() || navigator.connection?.saveData) return;
            timer = setTimeout(()=>{
                timer = undefined;
                if (!podeRenovar() || navigator.connection?.saveData) return;
                if (catalogoPronto && vitrineEmRepouso()) {
                    if (indiceGaleria.conferir()) return agendarConferencia();
                    const fotos = visiveis().filter(img=>img.complete &&
                        img.matches('.product-img,#product-detail-image,#viewer-main-image'));
                    const ativos = new Map(fotos.map(img=>[chave(img),img]));
                    for (const key of revisoes.keys()) if (!ativos.has(key)) revisoes.delete(key);
                    const lista = [...ativos.keys()];
                    const agora = Date.now();
                    for (let n=0;n<lista.length;n++) {
                        const key = lista[cursor++ % lista.length];
                        const img = ativos.get(key);
                        const estado = revisoes.get(key);
                        if (estado?.proxima > agora && estado.fonte === img.src) continue;
                        const espera = estado?.fonte === img.src ? Math.min(estado.espera*2,120000) : 18000;
                        revisoes.set(key,{proxima:agora+espera,fonte:img.src,espera});
                        solicitar([img],{repouso:true,desde:agora-15000});
                        break;
                    }
                }
                agendarConferencia();
            },4000+Math.floor(Math.random()*1000));
        }
        function retomar() {
            if (!podeRenovar() || navigator.connection?.saveData) pausar();
            else agendarConferencia();
        }
        document.addEventListener('visibilitychange',retomar);
        window.addEventListener('pagehide',pausar);
        window.addEventListener('pageshow',retomar);
        window.addEventListener('online',retomar);
        window.addEventListener('offline',pausar);
        navigator.connection?.addEventListener?.('change',retomar);
        sw.addEventListener('controllerchange',retomar);
        if (pix) new MutationObserver(retomar).observe(pix,{attributes:true,attributeFilter:['style']});
        agendarConferencia();
    }

}

function imagemIntegral(url) {
    return url.replace(/^(https:\/\/lh[3-6]\.googleusercontent\.com\/d\/[\w-]+)(?=\?|$)/, '$1=s0');
}

// A ampliação pertence apenas ao modal aberto. Descartar respostas atrasadas
// de uma seleção anterior sem substituir a capa nem o fundo desfocado.
function ampliarDetalhe(modal, img, original, aoExibir) {
    const url = imagemIntegral(original);
    const selecao = modal._selecaoImagem = {};
    img._ampliando = false;
    if (url === original || img.src === url) return;
    img._ampliando = true;
    const vigente = () => modal._selecaoImagem === selecao &&
        modal.style.display !== 'none' && img.isConnected;
    const carregar = async()=>{
        let src=url;
        if (!vigente()) return;
        const pronta = modal._vizinha?.src===src ? modal._vizinha : null;
        const inicioCarga=pronta?._inicioCarga || Date.now();
        const foto = pronta || new Image();
        foto.referrerPolicy='no-referrer';
        foto.decoding = 'async';
        foto.fetchPriority = 'high';
        if (!pronta) foto.src = src;
        else modal._vizinha = null;
        try {
            try { await (foto._decodificacao || foto.decode()); }
            catch (erro) {
                src = await MidiaLegion.recuperar(original,vigente);
                if (!src) throw erro;
            }
            // Uma resposta em memória pode chegar no mesmo quadro da abertura.
            // Entregar o quadro da capa antes de promover o original em Detalhes.
            if (modal.id === 'product-detail-modal' && !navigator.serviceWorker?.controller)
                await new Promise(requestAnimationFrame);
            if (vigente()) {
                img._ampliando = false;
                // Só o worker pode confirmar se esta seleção transferiu um original novo.
                img._preparada = modal.id==='image-viewer-modal' ? src : null;
                img._inicioCarga=inicioCarga;
                img.src = src;
                aoExibir?.();
            }
        } catch {
            if (!vigente()) return;
            img._ampliando = false;
            if (modal.id === 'image-viewer-modal') {
                img.parentElement.removeAttribute('aria-busy');
                if (typeof descartarFotoInvalida==='function' && descartarFotoInvalida(original)) return;
                img.src = CAPA_INDISPONIVEL;
            }
        }
    };
    if (modal.id === 'image-viewer-modal' || navigator.serviceWorker?.controller)
        queueMicrotask(carregar);
    else requestAnimationFrame(carregar);
}

// =================================================================================
// PROJEÇÃO PÚBLICA GVIZ (VELOCIDADE NÍVEL FIREBASE SOBRE APPS SCRIPT + CIRCUIT BREAKER)
// =================================================================================

const GvizClient = (function () {
    const GVIZ_PREFIX_RE = /google\.visualization\.Query\.setResponse\(([\s\S]+)\);?\s*$/;
    const MAX_GZIP_B64_LEN = 2000000;
    const MAX_GUNZIP_BYTES = 4000000;
    const CIRCUIT_FAILURE_THRESHOLD = 2;
    const CIRCUIT_COOLDOWN_MS = 60000;

    let consecutiveFailures = 0;
    let circuitOpenUntil = 0;
    const inFlight = new Map();

    function isCircuitOpen() {
        try {
            const pausa = Number(sessionStorage.getItem('gviz-pausa-' + resolvePublicMirrorSheetId()));
            if (pausa > Date.now()) return true;
        } catch {}
        return circuitOpenUntil > Date.now();
    }

    function recordSuccess() {
        consecutiveFailures = 0;
        circuitOpenUntil = 0;
    }

    function recordFailure() {
        consecutiveFailures += 1;
        if (consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
            circuitOpenUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
        }
    }

    function canUse() {
        // Um arquivo aberto diretamente tem origem nula, recusada pelo GViz.
        if (location.protocol === 'file:') return false;
        if (typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return false;
        if (navigator.onLine === false) return false;
        if (isCircuitOpen()) return false;
        const id = typeof resolvePublicMirrorSheetId === 'function' ? resolvePublicMirrorSheetId() : '';
        return Boolean(id);
    }

    function buildUrl(mirrorId, sheet, filtro = '') {
        return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(mirrorId)}/gviz/tq?tqx=out:json&headers=1&tq=select%20A%2CB${encodeURIComponent(filtro)}&sheet=${sheet}&rev=${Date.now()}`;
    }

    function takeInlineEarly(expectedKind, mirrorId) {
        const holder = window.__SKULL_EARLY_GVIZ__;
        if (!holder || holder.kind !== expectedKind || holder.mirrorId !== mirrorId) return null;
        delete window.__SKULL_EARLY_GVIZ__;
        return holder;
    }

    function parseGvizRows(rawText, incluirTipo = false) {
        const match = GVIZ_PREFIX_RE.exec(String(rawText || ''));
        if (!match) throw new Error('Formato GViz invalido.');
        const parsed = JSON.parse(match[1]);
        if (!parsed || parsed.status !== 'ok' || !parsed.table || !Array.isArray(parsed.table.rows)) {
            throw new Error('Resposta GViz sem tabela valida.');
        }
        const rows = [];
        for (let i = 0; i < parsed.table.rows.length; i++) {
            const row = parsed.table.rows[i];
            const rawK = row && row.c && row.c[0] ? (row.c[0].f !== undefined && row.c[0].f !== null ? row.c[0].f : row.c[0].v) : null;
            const v = row && row.c && row.c[1] ? row.c[1].v : '';
            const valStr = v !== undefined && v !== null ? String(v) : '';
            if (rawK !== undefined && rawK !== null && String(rawK).trim() !== '') {
                const item = [String(rawK).trim(), valStr];
                if (incluirTipo && row.c[2]?.v) item.push(String(row.c[2].v));
                rows.push(item);
            } else if (valStr.startsWith('{"schemaVersion":')) {
                rows.push(['meta', valStr]);
            }
        }
        return rows;
    }

    function base64ToUint8Array(input) {
        let b64 = String(input || '').replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
        while (b64.length % 4 !== 0) b64 += '=';
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    async function decompressGzipBase64Json(b64, meta) {
        if (!b64 || b64.length > MAX_GZIP_B64_LEN) throw new Error('Payload GViz invalido.');
        const bytes = base64ToUint8Array(b64);
        const stream = new Response(bytes.buffer).body;
        if (!stream) throw new Error('Fluxo GViz vazio.');
        const reader = stream.pipeThrough(new DecompressionStream('gzip')).getReader();
        const decoder = new TextDecoder();
        let text = '';
        let total = 0;
        try {
            while (true) {
                const step = await reader.read();
                if (step.done) break;
                total += step.value.byteLength;
                if (total > MAX_GUNZIP_BYTES) throw new Error('Payload GViz excede o limite.');
                text += decoder.decode(step.value, { stream: true });
            }
            text += decoder.decode();
            if (meta?.schemaVersion === 2) {
                if (meta.bytes !== text.length || meta.gzipB64Bytes !== b64.length ||
                    meta.encoding !== 'gzip-base64' || !/^[a-f0-9]{64}$/.test(meta.sha256))
                    throw Error('Metadados BOOT inconsistentes');
                if (window.crypto?.subtle) {
                    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
                    const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
                    if (hash !== meta.sha256) throw Error('BOOT corrompido');
                }
            }
            return JSON.parse(text);
        } finally {
            await reader.cancel();
        }
    }

    async function fetchSheetText(mirrorId, sheet, timeoutMs, inlineKind, filtro = '') {
        const flightKey = `${mirrorId}:${sheet}:${filtro}`;
        if (inFlight.has(flightKey)) return inFlight.get(flightKey);

        const inline = inlineKind ? takeInlineEarly(inlineKind, mirrorId) : null;
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        let timer = null;

        const run = (async () => {
            try {
                const req = (inline && inline.p)
                    ? inline.p
                    : fetch(buildUrl(mirrorId, sheet, filtro), {
                        mode: 'cors',
                        credentials: 'omit',
                        referrerPolicy: 'no-referrer',
                        cache: 'no-store',
                        signal: ctrl ? ctrl.signal : undefined
                    }).then(resp => {
                        if (!resp.ok) throw new Error(`GViz HTTP ${resp.status}`);
                        return resp.text();
                    });

                return await Promise.race([
                    req,
                    new Promise((_, reject) => {
                        timer = setTimeout(() => {
                            try { if (ctrl) ctrl.abort(); } catch (e) {}
                            reject(new Error('GViz timeout'));
                        }, timeoutMs);
                    })
                ]);
            } catch (erro) {
                // Uma falha de rede/CORS afeta todas as abas do mesmo espelho.
                if ((erro instanceof TypeError || /^(?:GViz )?HTTP (403|429|5\d\d)$/.test(erro.message)) && navigator.onLine !== false) {
                    circuitOpenUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
                    try { sessionStorage.setItem('gviz-pausa-' + mirrorId, String(circuitOpenUntil)); } catch {}
                }
                throw erro;
            } finally {
                if (timer) clearTimeout(timer);
                if (inFlight.get(flightKey) === run) inFlight.delete(flightKey);
            }
        })();

        inFlight.set(flightKey, run);
        return run;
    }

    async function fetchMeta(base = '', prazo = 2200) {
        if (!canUse()) return null;
        try {
            const filtro = /^[a-zA-Z0-9_-]{1,80}$/.test(base) ? " where A != 'idx_" + base + "'" : '';
            const raw = await fetchSheetText(resolvePublicMirrorSheetId(), 'META', prazo, null, filtro);
            const meta = Object.fromEntries(parseGvizRows(raw));
            if (!meta.catalogHash) throw new Error('META sem revisão');
            recordSuccess();
            return meta;
        } catch {
            recordFailure();
            return null;
        }
    }

    async function fetchBoot(timeoutMs = 3000) {
        if (!canUse()) return null;
        const mirrorId = resolvePublicMirrorSheetId();
        try {
            const raw = await fetchSheetText(mirrorId, 'BOOT', timeoutMs, 'boot');
            const rows = parseGvizRows(raw);
            let meta = null;
            const parts = new Map();
            for (let i = 0; i < rows.length; i++) {
                const key = rows[i][0];
                const val = rows[i][1];
                if (key === 'meta') {
                    if (meta) throw Error('Metadados BOOT repetidos');
                    meta = JSON.parse(val);
                } else if (/^\d+$/.test(key)) {
                    if (parts.has(Number(key))) throw Error('Bloco BOOT repetido');
                    parts.set(Number(key), val);
                }
            }
            if (!meta || !Number.isSafeInteger(Number(meta.chunks)) || Number(meta.chunks) < 1 || parts.size !== Number(meta.chunks)) {
                throw new Error('Metadados BOOT invalidos');
            }
            let joined = '';
            for (let c = 0; c < Number(meta.chunks); c++) {
                const chunk = parts.get(c);
                if (typeof chunk !== 'string') throw new Error('Bloco BOOT ausente');
                joined += chunk;
            }
            const payload = await decompressGzipBase64Json(joined,meta);
            if (!payload || !payload.catalogHash || !Array.isArray(payload.produtos) ||
                payload.catalogHash !== meta.catalogHash || !camposPublicos(payload.produtos) ||
                (meta.count != null && Number(meta.count) !== payload.produtos.length) ||
                (meta.updatedAt && meta.updatedAt !== payload.updatedAt)) throw new Error('Payload BOOT invalido');
            recordSuccess();
            receberCampanhas(meta.campanhas);
            return payload;
        } catch (err) {
            recordFailure();
            return null;
        }
    }

    async function chaveProduto(produto) {
        const bytes = new TextEncoder().encode(JSON.stringify(produto));
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        return 'p' + Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    }

    async function seletivo(meta, lista, vigente, prazo = 3000) {
        const texto = meta['idx_' + meta.catalogHash];
        if (!texto || !window.crypto?.subtle || !Array.isArray(lista)) return null;
        const {boot, itens} = JSON.parse(texto);
        if (!Number.isSafeInteger(boot) || boot < 1 || !Array.isArray(itens) ||
            itens.length !== Number(meta.count)) return null;
        const tamanhos = new Map(itens);
        if (tamanhos.size !== itens.length || itens.some(([k,n]) =>
            !/^p[a-f0-9]{64}$/.test(k) || !Number.isSafeInteger(n) || n < 0)) return null;

        // Calcula as chaves apenas quando META aponta uma revisão diferente.
        const locais = camposPublicos(lista.filter(p => String(p.code) !== '360' && !['VIP','VIP_COM_SOFTWARES'].includes(p.tipo)));
        if (!locais) return null;
        const disponiveis = new Map();
        await Promise.all([...locais.values()].map(async p => {
            disponiveis.set(await chaveProduto(p), p);
        }));
        const faltam = [...tamanhos.keys()].filter(k => !disponiveis.has(k));
        if (faltam.length) {
            if (faltam.length === itens.length || faltam.some(k => !tamanhos.get(k))) return null;
            const filtro = " where A matches '" + faltam.join('|') + "'";
            // Inclui chave, envelope da linha e filtro no custo estimado.
            const custo = faltam.reduce((s,k) => s + tamanhos.get(k) + k.length + 40, encodeURIComponent(filtro).length);
            const mirror = resolvePublicMirrorSheetId();
            if (custo >= boot || buildUrl(mirror, 'PRODUTOS', filtro).length > 1900 || !vigente()) return null;
            const raw = await fetchSheetText(mirror, 'PRODUTOS', prazo, null, filtro);
            const linhas = parseGvizRows(raw);
            if (linhas.length !== faltam.length || !vigente()) return null;
            const esperados = new Set(faltam);
            for (const [key, b64] of linhas) {
                if (!esperados.delete(key) || b64.length !== tamanhos.get(key)) return null;
                const p = await decompressGzipBase64Json(b64);
                if (await chaveProduto(p) !== key) return null;
                disponiveis.set(key, p);
            }
        }
        const produtos = itens.map(([key]) => disponiveis.get(key));
        if (!camposPublicos(produtos)) return null;
        return {catalogHash: meta.catalogHash, updatedAt: meta.updatedAt, produtos};
    }

    async function atualizar(base, lista, vigente, aoLerVersao, conferirCache = false, emRepouso = false) {
        // Sem bloquear a interface, tolerar rede lenta antes de desistir ou baixar BOOT.
        const prazo = emRepouso ? 8000 : undefined;
        const meta = await fetchMeta(base, prazo);
        if (!meta || !vigente()) return null;
        if(meta.campanhas){try{receberCampanhas(JSON.parse(meta.campanhas))}catch{} }
        if (meta.previas_0 && typeof receberPrevias === 'function') {
            try {
                let texto = '';
                for (let i=0; typeof meta['previas_'+i]==='string'; i++) texto += meta['previas_'+i];
                receberPrevias(JSON.parse(texto),false,true);
            } catch { /* Uma prévia inválida não impede a carga dos produtos. */ }
        }
        if (aoLerVersao) aoLerVersao(Number(meta.versaoPrecos));
        const mesmaRevisao = meta.catalogHash === base;
        if (mesmaRevisao && (currentUser || !meta.count || Number(meta.count) === lista?.length)) {
            // Uma edição local pode conservar o número de linhas e a revisão armazenada.
            // Conferir apenas na reabertura, sem custo nas interações seguintes.
            if (!conferirCache || currentUser || !window.crypto?.subtle || !/^[a-f0-9]{64}$/.test(base)) return null;
            const publicos = camposPublicos(lista);
            if (publicos && await chaveProduto(['publico-v1', [...publicos.values()]]) === 'p' + base) return null;
        }
        let dados;
        try { if (!mesmaRevisao) dados = await seletivo(meta, lista, vigente, prazo); }
        catch { /* Índice ou resposta inválida. Recuperar uma única vez pelo BOOT. */ }
        if (!dados && vigente()) dados = await fetchBoot();
        if (!dados || !vigente() || dados.catalogHash !== meta.catalogHash ||
            (meta.updatedAt && dados.updatedAt !== meta.updatedAt) ||
            (meta.count && Number(meta.count) !== dados.produtos.length)) return null;
        return dados;
    }

    async function classificacao() {
        if (!canUse()) throw new Error('Espelho indisponível');
        const raw = await fetchSheetText(resolvePublicMirrorSheetId(), 'CLASSIFICACAO', 6000, null, ',C');
        return parseGvizRows(raw, true);
    }

    return { canUse, atualizar, fetchMeta, fetchBoot, classificacao, parseGvizRows, decompressGzipBase64Json };
})();

// =================================================================================
// LÓGICA CENTRAL E UTILITÁRIOS
// =================================================================================

const API_TOKEN_STORAGE_KEY = 'skullstore_api_token';
const API_TOKEN_CLIENT_TTL_MS = 12 * 60 * 1000; // 12 min (servidor mantém 15 min)
let apiToken = null;
let apiTokenExpiresAt = 0;
let apiTokenPromise = null;

function loadCachedApiToken() {
  try {
    const raw = sessionStorage.getItem(API_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.token === 'string' && parsed.token && Number.isFinite(parsed.expiresAt) && Date.now() < parsed.expiresAt) {
      apiToken = parsed.token;
      apiTokenExpiresAt = parsed.expiresAt;
      return apiToken;
    }
    sessionStorage.removeItem(API_TOKEN_STORAGE_KEY);
  } catch (e) {
    sessionStorage.removeItem(API_TOKEN_STORAGE_KEY);
  }
  return null;
}

function saveApiToken(token) {
  apiToken = token;
  apiTokenExpiresAt = Date.now() + API_TOKEN_CLIENT_TTL_MS;
  try {
    sessionStorage.setItem(API_TOKEN_STORAGE_KEY, JSON.stringify({
      token: token,
      expiresAt: Date.now() + API_TOKEN_CLIENT_TTL_MS
    }));
  } catch (e) {
    // Ignora falha de storage em modo privado restrito
  }
}

async function getApiToken(forceRefresh = false) {
  if (!forceRefresh && ((apiToken && apiTokenExpiresAt > Date.now()) || loadCachedApiToken())) {
    return apiToken;
  }

  if (apiTokenPromise) {
    return apiTokenPromise;
  }

  const generation = SkullSession.generation();
  const pending = (async () => {
    try {
      const cryptoMod = typeof GasEnvelopeCrypto !== 'undefined' ? GasEnvelopeCrypto : null;
      const ek = cryptoMod ? cryptoMod.generateEphemeralKey() : '';
      const body = new URLSearchParams({action:'getApiToken'});
      if (ek) { body.set('enc','1'); body.set('ek',ek); }
      const response = await fetch(scriptURL,{method:'POST',body,cache:'no-store',referrerPolicy:'no-referrer'});
      if (!response.ok) return null;
      const rawText = await response.text();
      const data = cryptoMod
        ? await cryptoMod.unwrapCompressedGasResponse(rawText, ek, false)
        : JSON.parse(rawText);
      if (generation !== SkullSession.generation()) return null;
      if (data.sucesso && typeof data.token === 'string' && data.token) {
        saveApiToken(data.token);
        return apiToken;
      } else {
        apiToken = null;
        return null;
      }
    } catch (error) {
      if (generation === SkullSession.generation()) apiToken = null;
      return null;
    }
  })();
  apiTokenPromise = pending;
  try { return await pending; } finally { if (apiTokenPromise === pending) apiTokenPromise = null; }
}

async function fetchAPI(url, options = {}, _retried = false, somentePrecos = false) {
  const requestGeneration = SkullSession.generation();
  if (currentUser && !SkullSession.isVerified()) {
    invalidateUserSession();
    return { sucesso: false, sessionInvalid: true };
  }
  if (apiTokenExpiresAt <= Date.now()) apiToken = null;
  const isInitialStoreCall = url.includes('action=getInitialStoreData');
  const base = !isInitialStoreCall && currentUser && catalogoPronto && !options.body ? currentCatalogHash : '';
  const sequencia = sequenciaCatalogo;
  if (!apiToken) {
    loadCachedApiToken();
  }
  const useAutoToken = Boolean(isInitialStoreCall && !apiToken && !_retried);
  if (!apiToken && !useAutoToken) {
    await getApiToken();
  }
  if (!apiToken && !useAutoToken) {
    mostrarNotificacao("Erro de segurança. A página será recarregada.", "erro");
    setTimeout(() => window.location.reload(), 2000);
    throw new Error("Token de API ausente.");
  }

  const cryptoMod = typeof GasEnvelopeCrypto !== 'undefined' ? GasEnvelopeCrypto : null;
  const ek = cryptoMod ? cryptoMod.generateEphemeralKey() : '';
  let extraParams = useAutoToken ? 'autoToken=1' : `token=${encodeURIComponent(apiToken)}`;
  if (base) {
    extraParams += '&knownCatalogHash=' + encodeURIComponent(base);
    if (ordersHash && url.includes('action=getDownloadLink&')) extraParams += '&knownOrdersHash=' + encodeURIComponent(ordersHash);
    if (hashPublico) extraParams += '&knownPublicHash=' + encodeURIComponent(hashPublico);
  }
  if (ek) {
    extraParams += `&enc=1&ek=${encodeURIComponent(ek)}`;
    if ((isInitialStoreCall || base) && typeof DecompressionStream === 'function') {
      extraParams += '&compression=gzip';
    }
  }
  const session = SkullSession.current();
  if (session) extraParams += `&sessionToken=${encodeURIComponent(session.sessionToken)}&sessionEmail=${encodeURIComponent(session.email)}`;
  if (requestGeneration !== SkullSession.generation()) return { sucesso: false, sessionInvalid: true };
  // A URL interna é apenas uma descrição da operação. Nunca enviá-la ao navegador.
  const destino = new URL(url);
  const body = new URLSearchParams(options.body || '');
  for (const [k,v] of destino.searchParams) body.set(k,v);
  for (const [k,v] of new URLSearchParams(extraParams)) body.set(k,v);
  if (!body.get('action')) throw Error('Operação ausente.');

  try {
    const response = await fetch(scriptURL,{...options,method:'POST',body,cache:'no-store',referrerPolicy:'no-referrer'});
    if (!response.ok) {
        throw new Error(`Erro de rede: ${response.statusText}`);
    }
    const rawText = await response.text();
    const data = cryptoMod
      ? await cryptoMod.unwrapCompressedGasResponse(rawText, ek, false)
      : JSON.parse(rawText);

    if (requestGeneration !== SkullSession.generation()) return { sucesso: false, sessionInvalid: true };
    if (data && data.sessionInvalid === true) { if (!somentePrecos) invalidateUserSession(); return data; }
    if (data && typeof data.token === 'string' && data.token) {
      saveApiToken(data.token);
    }

    // Renovação transparente caso o token de 15 min expire com a aba aberta (ou fallback se autoToken não suportado)
    if (
      !_retried && !somentePrecos &&
      data &&
      data.sucesso === false &&
      typeof data.erro === 'string' &&
      data.erro.includes('Token inválido')
    ) {
      sessionStorage.removeItem(API_TOKEN_STORAGE_KEY);
      apiToken = null;
      await getApiToken(true);
      if (apiToken) {
        return fetchAPI(url, options, true);
      }
    }

    if (base) {
        const aplicada = aplicarAtualizacaoRecebida(data,base,sequencia);
        if (data?.confirmado || data?.mudancasDetectadas) data.lojaAplicada = aplicada;
    }
    return data;
  } catch (error) {
    throw error;
  }
}

const scriptURL = getConfig('api.scriptURL');
const DATA_CACHE_KEY = 'skullstore_data_cache';

var currentUser = null;
var currentUserName = null;
var isVIP = false;
let sessionNavigationPending = false;

let prazoSeloCupom, agendaVisitante=[], grupoCupom, inicioCicloCupom;
function receberCampanhas(lista) {
    if(!Array.isArray(lista))return;
    if(JSON.stringify(lista)===JSON.stringify(agendaVisitante))return;
    const publicadas=itens=>JSON.stringify(itens.filter(o=>o?.codigo));
    const mudou=publicadas(lista)!==publicadas(agendaVisitante);
    agendaVisitante=lista;
    if(currentUser&&(lista.some(o=>o?.progressivo)||window.ofertasCupons?.some(o=>o?.progressivo))){
        window.ofertasCupons=lista;
        atualizarSeloCupom();
        if(typeof cart!=='undefined'&&cart.length)atualizarResumoCarrinho();
        return;
    }
    if(currentUser && !mudou){
        // Uma nova janela sem nome é só informação de vitrine. Validar uso no clique.
        const atuais=(window.ofertasCupons||[]).filter(o=>o.codigo);
        const novas=lista.filter(o=>o && !o.codigo && !atuais.some(a=>
            a.inicio===o.inicio && a.ate===o.ate && a.minimo===o.minimo && a.percentual===o.percentual));
        window.ofertasCupons=atuais.concat(novas);
    }
    if(!currentUser || !mudou) atualizarSeloCupom();
    else if(catalogoPronto && SkullSession.isVerified() && !document.hidden)
        revalidateUserSession();
}

function atualizarSeloCupom() {
    clearTimeout(prazoSeloCupom);
    const agora=Date.now();
    const lista=currentUser ? window.ofertasCupons || [] : agendaVisitante;
    const disponiveis=lista.filter(o=>o && (o.codigo ? /^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(o.codigo)
        : Number.isFinite(o.inicio) && o.inicio>0 && o.inicio<o.ate && Number.isSafeInteger(o.minimo) && o.minimo>=0) &&
        o.percentual>0 && o.percentual<100 && Number.isFinite(o.ate) && o.ate>agora);
    const ativas=disponiveis.filter(o=>!o.inicio || o.inicio<=agora).sort((a,b)=>(b.inicio||0)-(a.inicio||0));
    const grupo=ativas.map(o=>[o.codigo,o.inicio,o.ate,o.percentual,o.minimo].join(':')).join('|');
    if(grupoCupom!==grupo){
        grupoCupom=grupo;inicioCicloCupom=agora;
        if(currentUser && document.querySelector('#carrinho.active') && typeof atualizarResumoCarrinho==='function'){
            const campo=document.getElementById('codigo-cupom');
            if(campo && !campo.disabled){
                const valor=campo.value,foco=campo===document.activeElement,pos=campo.selectionStart;
                atualizarResumoCarrinho();
                const novo=document.getElementById('codigo-cupom');
                if(novo && novo!==campo){
                    novo.value=valor;
                    novo.dispatchEvent(new Event('input'));
                    if(foco){novo.focus({preventScroll:true});novo.setSelectionRange(pos,pos)}
                }
            }
        }
    }
    const decorrido=Math.max(0,agora-inicioCicloCupom);
    const oferta=ativas.length?ativas[Math.floor(decorrido/8000)%ativas.length]:null;
    const grade=document.getElementById('product-grid');
    if(!grade)return;
    const dois=n=>String(n).padStart(2,'0');
    const segundos=oferta?Math.ceil((oferta.ate-agora)/1000):0;
    const dias=Math.floor(segundos/86400);
    const tempo=(dias?dias+'d ':'')+dois(Math.floor(segundos/3600)%24)+':'+dois(Math.floor(segundos/60)%60)+':'+dois(segundos%60);
    const reduzir=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fase=Math.floor(decorrido/4000)%2;
    const nome=oferta?.codigo ? 'CUPOM EXCLUSIVO: '+oferta.codigo : 'CUPOM LIBERADO NO CARRINHO';
    const desconto=oferta ? 'RECEBA '+Number(oferta.percentual).toLocaleString('pt-BR')+'% OFF' : '';
    for(const faixa of grade.querySelectorAll('.faixa-cupom')){
        if(!oferta){
            if(!faixa.hidden){faixa.hidden=true;faixa.replaceChildren();faixa.removeAttribute('title')}
            continue;
        }
        if(faixa.hidden){
            faixa.hidden=false;
            faixa.innerHTML='<span class="mensagem-cupom"></span><time></time>';
        }
        const texto=reduzir ? desconto+' · '+(oferta.codigo||'NO CARRINHO') : fase?nome:desconto;
        const msg=faixa.firstChild;
        if(msg.textContent!==texto){
            const trocar=!!msg.textContent;
            msg.textContent=texto;
            faixa.title=desconto+' · '+nome+(oferta.minimo>1?' · A partir de '+oferta.minimo+' produtos':'');
            faixa.classList.toggle('cupom-longo',texto.length>26);
            if(trocar && !reduzir && msg.animate)
                msg.animate([{transform:'translateX(-12px)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:340,easing:'ease-out'});
        }
        if(faixa.lastChild.textContent!==tempo)faixa.lastChild.textContent=tempo;
    }
    if(!document.hidden && disponiveis.length){
        const proximo=Math.min(...disponiveis.map(o=>o.inicio>agora?o.inicio:o.ate));
        prazoSeloCupom=setTimeout(atualizarSeloCupom,Math.min(2147483647,Math.max(0,proximo-Date.now()),oferta?1000:Infinity));
    }
}
document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clearTimeout(prazoSeloCupom);
    else atualizarSeloCupom();
});
window.addEventListener('pageshow',e=>{if(e.persisted)atualizarSeloCupom()});

function resetPrivateInterface() {
    document.getElementById('perfil')?.close();
    document.getElementById('perfil-pendente')?.remove();
    window.ofertasCupons=[];
    clearTimeout(prazoSeloCupom);
    queueMicrotask(atualizarSeloCupom);
    clearTimeout(timerElite);
    timerElite = null;
    currentUser = null; currentUserName = null; isVIP = false;
    fecharCanalPedidos();
    versaoPrecosConta = 0;
    currentCatalogHash = ''; ordersHash = ''; catalogoPronto = false; sequenciaCatalogo++;
    basePrivada = null; hashPublico = ''; hashPublicoDaConta = ''; revisaoLocal++;
    projecaoCompartilhada = null; diferencasPendentes = [];
    apiToken = null; apiTokenExpiresAt = 0; apiTokenPromise = null;
    if (typeof interromperPix === 'function') interromperPix();
    exibirEstadoPedidos('');
    document.getElementById('sync-status-indicator')?.classList.remove('show');
    if (typeof cart !== 'undefined') cart = [];
    window.produtos = []; window.produtosComprados = [];
    if (typeof detalhesCache !== 'undefined') Object.keys(detalhesCache).forEach(key => delete detalhesCache[key]);
    if (typeof lastRenderedOrdersSignature !== 'undefined') lastRenderedOrdersSignature = null;
    ['product-detail-modal','image-viewer-modal','pix-modal'].forEach(id => {
        const modal = document.getElementById(id); if (modal) modal.style.display = 'none';
    });
    const action = document.getElementById('add-to-cart-detail');
    if (action) { action.onclick = null; action.disabled = true; action.style.display = 'none'; }
    document.body.classList.remove('no-scroll', 'cart-active', 'user-logged-in');
    document.body.classList.add('user-guest');
    if(typeof esquecerCupom==='function')esquecerCupom();
    ['product-grid','pedidos-list','cart-items','cart-coupon','cart-summary'].forEach(id => { const element = document.getElementById(id); if (element) element.innerHTML = ''; });
    document.querySelectorAll('.tab-content').forEach(element => element.classList.toggle('active', element.id === 'loja'));
    if (typeof atualizarContadorCarrinho === 'function') atualizarContadorCarrinho();
    updateUserInterface();
}

function invalidateUserSession(message = 'Sua sessão expirou. Entre novamente.') {
    SkullSession.clear();
    resetPrivateInterface();
    if (sessionNavigationPending) return;
    sessionNavigationPending = true;
    sessionStorage.setItem('skullstore_auth_notice', message);
    window.location.replace('index.html?entrar=1');
}

function applyVerifiedSession(session) {
    ultimaValidacaoSessao = Date.now();
    const nextVip = SkullSession.vip(session.isVIP);
    const accessChanged = Boolean(currentUser) && isVIP !== nextVip;
    if (!currentUser) {
        document.querySelectorAll('.filter-guide').forEach(guide => {
            const saved = sessionStorage.getItem(`filterGuideState-${guide.id}`);
            guide.classList.toggle('collapsed', saved ? saved === 'collapsed' : true);
            guide.querySelector('.filter-guide-header')?.setAttribute('aria-expanded',String(!guide.classList.contains('collapsed')));
        });
    }
    if (currentUser && isVIP !== nextVip && typeof cart !== 'undefined' && cart.length) {
        cart = [];
        atualizarCarrinho(); atualizarContadorCarrinho();
        mostrarNotificacao('Seu acesso foi atualizado. Revise os produtos e adicione novamente ao carrinho.', 'sucesso');
    }
    currentUser = session.email; currentUserName = session.nome; isVIP = nextVip;
    updateUserInterface();
    if (accessChanged) {
        if (typeof closeProductDetails === 'function') closeProductDetails();
        populateAndRenderActiveTab();
    }
}

let ultimaValidacaoSessao = 0;
// Reutilizar somente leituras concorrentes da mesma sessão. Não memorizar resultados financeiros.
const leiturasEmCurso = new Map();
function compartilharLeitura(nome, executar) {
    const chave = nome + ':' + SkullSession.generation();
    if (leiturasEmCurso.has(chave)) return leiturasEmCurso.get(chave);
    const leitura = executar().finally(() => leiturasEmCurso.delete(chave));
    leiturasEmCurso.set(chave, leitura);
    return leitura;
}

function revalidateUserSession() {
    return compartilharLeitura('sessao', revalidarSessaoAtual);
}

async function revalidarSessaoAtual() {
    const stored = SkullSession.read();
    if (!stored) {
        if (currentUser || sessionStorage.getItem('currentUser')) invalidateUserSession();
        return null;
    }
    try {
        const base = catalogoPronto ? currentCatalogHash : '';
        const sequencia = sequenciaCatalogo;
        let resposta;
        const session = await SkullSession.validate(true, base, data => { resposta = data; }, hashPublico);
        if (!session) { invalidateUserSession(); return null; }
        if (resposta?.token) saveApiToken(resposta.token);
        const changed = currentUser !== session.email || isVIP !== session.isVIP;
        applyVerifiedSession(session);
        if(Array.isArray(resposta?.ofertasCupons)){
            window.ofertasCupons=resposta.ofertasCupons;
            atualizarSeloCupom();
            if(document.getElementById('carrinho')?.classList.contains('active')||window.ofertasCupons.some(o=>o.progressivo))atualizarResumoCarrinho();
        }
        conectarPedidos(resposta);
        const aplicada = aplicarAtualizacaoRecebida(resposta, base, sequencia);
        if (changed && !aplicada) await sincronizarComServidor();
        return session;
    } catch (_) {
        if (!SkullSession.isVerified()) {
            resetPrivateInterface();
            mostrarNotificacao('Não foi possível validar sua sessão. Confira sua conexão e tente novamente.', 'erro');
        }
        return null;
    }
}

window.addEventListener('skull-session-expired', () => invalidateUserSession());
window.addEventListener('pageshow', event => {
    if (!event.persisted || document.body?.classList.contains('auth-pendente')) return;
    solicitarAtualizacaoPublica();
    if (!SkullSession.read()) {
        if (currentUser) invalidateUserSession();
    }
    else revalidateUserSession();
});
window.addEventListener('storage', event => {
    if (event.key !== 'skullstore_logout_event' || !event.newValue) return;
    try {
        const data = JSON.parse(event.newValue);
        if (currentUser && data.email === currentUser) invalidateUserSession('Você saiu desta conta. Entre novamente.');
    } catch (_) {}
});
document.addEventListener('visibilitychange', () => {
    if (document.body?.classList.contains('auth-pendente')) return;
    if (!document.hidden) solicitarAtualizacaoPublica();
    if (document.hidden || !navigator.onLine || (!currentUser && !SkullSession.read())) return;
    if (!SkullSession.isVerified() || Date.now() - ultimaValidacaoSessao >= 120000) revalidateUserSession();
});

var currentCatalogHash = '';
let ordersHash = '';
let versaoPrecosConta = 0;

// Canal privado opcional. A chave da conta fica apenas na memória desta sessão.
let canalPedidos = null;
let ultimaLeituraPedidos = 0;
function fecharCanalPedidos() {
    canalPedidos?.canal.close();
    canalPedidos = null;
    ultimaLeituraPedidos = 0;
}

function conectarPedidos(resposta) {
    const sessao = SkullSession.current();
    if (!sessao || sessao.sessionToken !== resposta?.sessionToken || sessao.email !== currentUser) return;
    if (canalPedidos?.token === sessao.sessionToken) return;
    fecharCanalPedidos();
    const hex = resposta.chavePedidos;
    if (!/^[a-f0-9]{64}$/.test(hex || '') || !window.crypto?.subtle || !window.BroadcastChannel) return;
    try {
        const bytes = Uint8Array.from(hex.match(/../g), b => parseInt(b,16));
        const canal = new BroadcastChannel('skullstore-pedidos-v1');
        const estado = canalPedidos = {canal, token: sessao.sessionToken,
            grupo: crypto.subtle.digest('SHA-256', bytes)
                .then(hash => Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join(''))
                .catch(()=>null),
            chave: crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt','decrypt']).catch(()=>null)};
        canal.onmessage = async ({data}) => {
            try {
                if (!(data?.iv instanceof Uint8Array) || data.iv.length !== 12 || !(data.bloco instanceof ArrayBuffer)) return;
                const chave = await estado.chave;
                if (!chave || !canalVigente(estado)) return;
                const buffer = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.iv}, chave, data.bloco);
                const loja = JSON.parse(new TextDecoder().decode(buffer));
                if (loja.revisaoComercial) {
                    if (canalVigente(estado)) receberPrecosDaConta(estado,loja.revisaoComercial);
                    return;
                }
                if (loja.recuperacao) {
                    if (canalVigente(estado)) estado.recuperacoes?.forEach(fn=>fn(loja.recuperacao));
                    return;
                }
                if (loja.abertura) {
                    if (canalVigente(estado)) {
                        estado.abertura?.(loja.abertura);
                        estado.pix?.abertura(loja.abertura);
                    }
                    return;
                }
                if (loja.combinar) {
                    if (!canalVigente(estado)) return;
                    const msg = loja.combinar;
                    if (msg.tipo === 'sondar' || msg.tipo === 'agendar') estado.pix?.combinar(msg);
                    else estado.combinacao?.(msg);
                    return;
                }
                if (loja.pix) {
                    if (canalVigente(estado)) estado.pix?.aviso(loja.pix);
                    return;
                }
                if (loja.conferencia) {
                    if (canalVigente(estado)) {
                        estado.espera?.(loja.conferencia);
                        if (loja.conferencia.rodada) estado.combinacao?.({
                            tipo:'concluiu', rodada:loja.conferencia.rodada, id:loja.conferencia.foco
                        });
                    }
                    return;
                }
                if (!canalVigente(estado) || !catalogoPronto || !ordersHash || !loja.ordersHash ||
                    loja.ordersHash === ordersHash || !(Number(loja.timestamp) > ultimaLeituraPedidos) ||
                    loja.catalogHash !== currentCatalogHash || loja.publicHash !== hashPublico) return;
                if (document.getElementById('pix-modal')?.style.display === 'flex') {
                    if (estado.pix) await estado.pix.pedidos(loja);
                    else estado.abertura?.pedidos?.(loja);
                    return;
                }
                if (_processarRespostaStoreData(loja, false, true)) {
                    refletirEntregaRecebida(loja);
                    estado.espera?.();
                }
            } catch { /* Outra conta, mensagem inválida ou canal indisponível. */ }
        };
    } catch { fecharCanalPedidos(); }
}

function refletirEntregaRecebida(loja) {
    const id = sessionStorage.getItem('pagamentoAtual');
    if (id && !loja.pedidos.some(p => String(p.numero) === id)) return;
    if (id) sessionStorage.removeItem('pagamentoAtual');
    if (document.getElementById('pedidos')?.classList.contains('active')) {
        exibirEstadoPedidos('Seus produtos foram atualizados.', false, true);
    }
}

function canalVigente(estado) {
    const sessao = SkullSession.current();
    return estado === canalPedidos && sessao?.sessionToken === estado.token && sessao.email === currentUser;
}

// Usar apenas a resposta privada que já chegou. O GViz nunca transporta valores.
// Uma revisão de preços não é uma entrega e não altera o histórico desta aba.
function compartilharPrecosDaConta(loja) {
    if (!canalPedidos || !loja.publicHash || !loja.ordersHash || !loja.timestamp) return;
    const {catalogHash,publicHash,ordersHash,timestamp,isVIP,produtos,produtosUnchanged,userOverlay,versaoPrecos} = loja;
    enviarNoCanalPedidos(canalPedidos,{revisaoComercial:{
        catalogHash,publicHash,ordersHash,timestamp,isVIP,produtos,produtosUnchanged,userOverlay,versaoPrecos
    }});
}

function receberPrecosDaConta(estado,loja) {
    if (!canalVigente(estado) || !catalogoPronto || !SkullSession.isVerified() ||
        !loja.catalogHash || loja.catalogHash === currentCatalogHash ||
        !ordersHash || loja.ordersHash !== ordersHash || loja.isVIP !== isVIP ||
        !hashPublico || loja.publicHash !== hashPublico ||
        !(Number(loja.timestamp) > ultimaLeituraPedidos) ||
        (versaoPrecosConta && !(loja.versaoPrecos >= versaoPrecosConta)) ||
        (!Array.isArray(loja.produtos) && !(loja.produtosUnchanged && loja.userOverlay?.precosByCode))) return;
    if (document.getElementById('pix-modal')?.style.display === 'flex') {
        if (!estado.precoAguardando || Number(estado.precoAguardando.timestamp)<Number(loja.timestamp))
            estado.precoAguardando = loja;
        return;
    }
    _processarRespostaStoreData({...loja,sucesso:true,pedidos:window.produtosComprados},false,true,true);
}

function compartilharPedidos(loja) {
    // Lista explícita para nunca replicar tokens, respostas de download ou código Pix.
    const {catalogHash,publicHash,ordersHash,timestamp,pedidos,isVIP,produtos,produtosUnchanged,userOverlay} = loja;
    return enviarNoCanalPedidos(canalPedidos, {sucesso:true,catalogHash,publicHash,ordersHash,timestamp,pedidos,isVIP,produtos,produtosUnchanged,userOverlay});
}

async function enviarNoCanalPedidos(estado, mensagem) {
    try {
        if (!estado || !canalVigente(estado)) return;
        const dados = JSON.stringify(mensagem);
        const chave = await estado.chave;
        if (!chave || !canalVigente(estado)) return;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const bloco = await crypto.subtle.encrypt({name:'AES-GCM',iv},chave,new TextEncoder().encode(dados));
        if (canalVigente(estado)) estado.canal.postMessage({iv,bloco});
    } catch { /* A entrega original independe da sincronização local. */ }
}

function precoEmReais(valor) {
    if (typeof valor === 'string') {
        let texto = valor.trim().replace(/^R\$\s*/i, '');
        if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(texto)) texto = texto.replace(/\./g, '');
        if (!/^\d+(?:[.,]\d{1,2})?$/.test(texto)) return NaN;
        valor = Number(texto.replace(',', '.'));
    }
    if (!Number.isFinite(valor) || valor < 0) return NaN;
    const centavos = Math.round(valor * 100);
    return Number.isSafeInteger(centavos) && Math.abs(valor * 100 - centavos) < 1e-6 ? centavos / 100 : NaN;
}

function precoFinalProduto(produto, vip) {
    if (!produto) return NaN;
    const base = precoEmReais(produto.valorAvulso);
    if (!Number.isFinite(base)) return NaN;
    const assinante = precoEmReais(produto.valorAssinante);
    const promocao = precoEmReais(produto.valorPromocao);
    if (vip && assinante > 0 && !['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo) && String(produto.code)!=='360') return assinante;
    return promocao > 0 ? promocao : base;
}

function formatarMoeda(valor) {
    const numero = precoEmReais(valor) || 0;
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function showLoading(buttonId) {
    const button = document.getElementById(buttonId);
    if (button) button.classList.add('loading');
}

function hideLoading(buttonId) {
    const button = document.getElementById(buttonId);
    if (button) button.classList.remove('loading');
}

function mostrarNotificacao(mensagem, tipo) {
    const notificacoesExistentes = document.querySelectorAll('.notificacao-flutuante');
    notificacoesExistentes.forEach(n => n.remove());

    const notificacao = document.createElement('div');
    notificacao.className = `notificacao-flutuante notificacao-${tipo}`;

    const icone = document.createElement('i');
    icone.className = tipo === 'sucesso' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
    notificacao.appendChild(icone);

    const textoSpan = document.createElement('span');
    textoSpan.textContent = mensagem;
    notificacao.appendChild(textoSpan);

    document.body.appendChild(notificacao);
    void notificacao.offsetWidth;
    notificacao.classList.add('show');

    setTimeout(() => {
        notificacao.classList.remove('show');
        notificacao.classList.add('hide');
        setTimeout(() => {
            if (notificacao.parentNode) {
                notificacao.parentNode.removeChild(notificacao);
            }
        }, SkullMotion.getDuration());
    }, 3000);
    return notificacao;
}

async function redirectToLogin() {
    if (currentUser || document.getElementById('acesso-loja')) return;
    sessionStorage.setItem('bypassLanding', 'true');
    const carga = await aguardarLogin();
    if (!carga) {
        solicitarAtualizacaoPublica();
        return;
    }
    if (!SkullSession.isVerified()) { invalidateUserSession(); return; }
    suspenderVerificacoesVitrine();
    catalogoPronto = false;
    sequenciaCatalogo++;
    applyVerifiedSession(SkullSession.current());
    if (carga.token) saveApiToken(carga.token);
    await concluirCargaLoja(carga);
}

// =================================================================================
// ARQUITETURA DE DADOS E SINCRONIZAÇÃO
// =================================================================================

function carregarDadosDoCache(copia) {
    try {
        const cachedData = copia === undefined ? JSON.parse(localStorage.getItem(DATA_CACHE_KEY)) : copia;
        if (!cachedData || (cachedData.mirrorId && cachedData.mirrorId !== resolvePublicMirrorSheetId())) return false;
        if (cachedData.user === (currentUser || 'guest')) {
            // O espelho público não contém os preços da sessão autenticada.
            if (currentUser && (!Array.isArray(cachedData.produtos) || cachedData.produtos.some(produto =>
                produto.valorAvulso === undefined || produto.valorAvulso === null ||
                String(produto.valorAvulso).trim() === '' || !Number.isFinite(precoEmReais(produto.valorAvulso))
            ))) return false;
            if (!currentUser && (!Array.isArray(cachedData.produtos) || !camposPublicos(cachedData.produtos))) return false;
            if (!currentUser && typeof recuperarClassificacaoPublica === 'function') recuperarClassificacaoPublica(cachedData);
            if (typeof receberPrevias === 'function') receberPrevias(cachedData.previas,!!currentUser);
            window.produtos = cachedData.produtos || [];
            window.produtosComprados = cachedData.pedidos || [];
            isVIP = currentUser ? SkullSession.vip(SkullSession.current()?.isVIP) : false;
            currentCatalogHash = String((currentUser ? cachedData.catalogHash : cachedData.publicHash) || '');
            basePrivada = null;
            hashPublicoDaConta = currentUser ? String(cachedData.publicHash || '') : '';
            // O cache anterior à separação não identifica a revisão pública de forma independente.
            hashPublico = currentUser ? hashPublicoDaConta : currentCatalogHash;
            if (currentUser && hashPublicoDaConta && cachedData.visual?.hash) {
                const publicos = Array.isArray(cachedData.visual.produtos)
                    ? camposPublicos(cachedData.visual.produtos)
                    : restaurarDiferenca(cachedData.produtos, cachedData.visual);
                if (publicos) {
                    projecaoCompartilhada = {hash: cachedData.visual.hash, lista: [...publicos.values()]};
                    const visual = combinarVisualPublico(publicos);
                    window.produtos = visual.produtos;
                    window.produtosComprados = visual.pedidos;
                    hashPublico = cachedData.visual.hash;
                }
            }
            return Array.isArray(cachedData.produtos) && (cachedData.produtos.length > 0 ||
                window.produtosComprados.length > 0 || (!currentUser && !!currentCatalogHash));
        }
        return false;
    } catch (error) {
        console.error("Erro ao ler o cache de dados:", error);
        return false;
    }
}

function salvarDadosNoCache(storeData) {
    try {
        if (storeData && storeData.mirrorSheetId && typeof savePublicMirrorSheetId === 'function') {
            savePublicMirrorSheetId(storeData.mirrorSheetId);
        }
        const hashToSave = String((storeData && storeData.catalogHash) || currentCatalogHash || '');
        if (hashToSave) currentCatalogHash = hashToSave;
        const anterior = localStorage.getItem(DATA_CACHE_KEY);
        if (anterior) {
            try {
                const salvo = JSON.parse(anterior);
                if (salvo.mirrorId === resolvePublicMirrorSheetId() && !salvo.visual && salvo.user === (currentUser || 'guest') && salvo.catalogHash === hashToSave &&
                    salvo.publicHash === hashPublico &&
                    salvo.isVIP === storeData.isVIP && mesmosDados(salvo.produtos, storeData.produtos) &&
                    mesmosDados(salvo.pedidos, storeData.pedidos)) return;
            } catch { /* Substituir cache inválido. */ }
        }
        const cachePayload = {
            mirrorId: resolvePublicMirrorSheetId(),
            user: currentUser || 'guest',
            previas: typeof previasAtuais === 'function' ? previasAtuais() : [],
            produtos: storeData.produtos,
            pedidos: storeData.pedidos,
            isVIP: storeData.isVIP,
            catalogHash: hashToSave,
            publicHash: hashPublico,
            timestamp: new Date().getTime()
        };
        localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(cachePayload));
    } catch (error) {
        console.error("Não foi possível salvar os dados no cache:", error);
    }
}

function _aplicarOverlayUsuarioNoCatalogo(baseProdutos, overlay, vipFlag) {
    const listaBase = Array.isArray(baseProdutos) ? baseProdutos : [];
    const precosByCode = (overlay && overlay.precosByCode) ? overlay.precosByCode : {};
    const compradosSet = new Set(Array.isArray(overlay && overlay.compradosCodes) ? overlay.compradosCodes.map(String) : []);
    const resultado = [];

    for (let i = 0; i < listaBase.length; i++) {
        const item = listaBase[i];
        if (!item || !item.code) continue;
        const code = String(item.code);
        if (code === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(item.tipo)) continue;
        if (compradosSet.has(code)) continue;
        const precoInfo = precosByCode[code] || {};
        resultado.push({
            ...item, ...precoInfo,
            data: precoInfo.data !== undefined ? precoInfo.data : item.data,
            valorAssinante: precoInfo.valorAssinante !== undefined ? precoInfo.valorAssinante : item.valorAssinante,
            valorAvulso: precoInfo.valorAvulso !== undefined ? precoInfo.valorAvulso : item.valorAvulso,
            valorPromocao: precoInfo.valorPromocao !== undefined ? precoInfo.valorPromocao : item.valorPromocao,
            temPromocao: precoInfo.temPromocao !== undefined ? precoInfo.temPromocao : item.temPromocao
        });
    }

    if (overlay?.vips?.length) resultado.unshift(...overlay.vips);
    else if (!vipFlag && overlay && overlay.vipProduct) {
        resultado.unshift(overlay.vipProduct);
    }
    return resultado;
}

function _montarUrlInitialStoreData(usarKnownHash = true) {
    const params = ['action=getInitialStoreData'];
    if(!currentUser)params.push('agendaCupons=1');
    if (currentUser) params.push(`email=${encodeURIComponent(currentUser)}`);
    if (usarKnownHash && currentCatalogHash && Array.isArray(window.produtos) && window.produtos.length > 0) {
        params.push(`knownCatalogHash=${encodeURIComponent(currentCatalogHash)}`);
        if (currentUser && hashPublico) params.push(`knownPublicHash=${encodeURIComponent(hashPublico)}`);
    }
    return `${scriptURL}?${params.join('&')}`;
}

// Preserva objetos sem alterações, mesmo quando a ordem dos campos mudou no transporte.
function mesmosDados(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const chaves = Object.keys(a);
    return chaves.length === Object.keys(b).length && chaves.every(k =>
        Object.prototype.hasOwnProperty.call(b, k) && mesmosDados(a[k], b[k]));
}

function reconciliarLista(antigos, novos, campo) {
    const mapa = new Map(antigos.map(p => [p[campo], p]));
    let igual = antigos.length === novos.length;
    const lista = novos.map((p, i) => {
        const anterior = mapa.get(p[campo]);
        const item = mesmosDados(anterior, p) ? anterior : p;
        if (antigos[i] !== item) igual = false;
        return item;
    });
    return igual ? antigos : lista;
}

function atualizarLinhaCarrinho(linha,item) {
    const img = linha.querySelector('.cart-item-img-professional');
    const original = item.imagem || CAPA_INDISPONIVEL;
    if (img.dataset.original !== original) {
        img.dataset.original = original;
        delete img.dataset.fallbackApplied;
        img.src = getOptimizedCoverUrl(original);
    }
    if (img.alt !== item.nome) {
        img.alt = item.nome;
        linha.querySelector('.cart-item-title-professional').textContent = item.nome;
    }
    const preco = linha.querySelector('.cart-item-price-professional');
    const texto = formatarMoeda(item.preco);
    if (typeof cupomAtivo!=='undefined'&&cupomAtivo)return;
    if (preco.textContent !== texto) preco.textContent = texto;
}

function refletirMudancasNoCarrinho(antes) {
    if (typeof cart === 'undefined' || !cart.length || typeof atualizarItensDoCatalogo !== 'function') return;
    const anteriores = new Map(antes.map(p => [p.code, p]));
    const atuais = new Map(window.produtos.map(p => [p.code, p]));
    const itens = cart;
    let valores = false;
    let visual = false;
    for (const item of itens) {
        const p = atuais.get(item.code);
        if (!p || precoFinalProduto(p, isVIP) !== item.preco ||
            anteriores.get(item.code)?.valorAvulso !== p.valorAvulso) valores = true;
        if (p && (p.nome !== item.nome || (p.imagem || CAPA_INDISPONIVEL) !== item.imagem)) visual = true;
    }
    if (!valores && !visual) return;
    atualizarItensDoCatalogo();
    if (cart.length !== itens.length) atualizarContadorCarrinho();
    if(valores&&typeof modoProgressivo==='function'&&modoProgressivo()&&!document.querySelector('#carrinho.active'))atualizarCarrinho();
    if (!document.getElementById('carrinho')?.classList.contains('active')) return;
    const linhas = document.querySelectorAll('#cart-items .cart-item-professional');
    if (!cart.length || linhas.length !== itens.length) return atualizarCarrinho();
    const restantes = new Map(cart.map(item => [item.code, item]));
    itens.forEach((antigo, i) => {
        const item = restantes.get(antigo.code);
        const linha = linhas[i];
        if (!item) return linha.remove();
        atualizarLinhaCarrinho(linha,item);
    });
    if (valores) atualizarResumoCarrinho();
}

// Comparar apenas referências de imagens. Uma compra pode mover uma capa
// da vitrine para os pedidos sem que o arquivo deixe de ser usado.
function descartarImagensRemovidas(antes, depois) {
    const worker = navigator.serviceWorker?.controller;
    if (!worker || !antes.produtos.length && !antes.pedidos.length) return;
    const listar = (base, visitar) => {
        const item = p => {
            if (p.imagem) visitar(p.imagem);
            if (Array.isArray(p.imagensAdicionais)) p.imagensAdicionais.forEach(visitar);
        };
        base.produtos.forEach(item);
        base.pedidos.forEach(p=>p.itens?.forEach(item));
    };
    const removidas = new Set();
    listar(antes,url=>{
        if (typeof url==='string' && /^https:\/\/lh[3-6]\.googleusercontent\.com\/d\/[\w-]+(?:\?v=[\w-]+)?$/.test(url)) removidas.add(url);
    });
    if (!removidas.size) return;
    listar(depois,url=>removidas.delete(url));
    if (removidas.size) worker.postMessage({type:'REMOVED_PRODUCT_IMAGES',urls:[...removidas]});
}

// Uma consulta no vencimento. Só o servidor confirma a perda ou renovação do acesso.
let timerElite = null;
function agendarVencimentoElite(dados) {
    if (!isVIP) {
        clearTimeout(timerElite);
        timerElite = null;
        return;
    }
    const fim = Date.parse(dados.validadeElite || window.produtos.find(p => p.origem === 'VIP')?.validade);
    if (!Number.isFinite(fim)) return;
    clearTimeout(timerElite);
    const geracao = SkullSession.generation();
    const restante = fim - (Number(dados.timestamp) || Date.now());
    const prazo = Date.now() + (restante > 0 ? restante + 250 : 60000);
    let falhas = 0;
    const livre = () => !document.hidden && navigator.onLine && SkullSession.isVerified() &&
        verificacaoStatusInterval === null &&
        document.getElementById('pix-modal')?.style.display !== 'flex' && !document.querySelector('button.loading');
    function agendar(ms) {
        const id = timerElite = setTimeout(async () => {
            const vigente = () => timerElite === id && geracao === SkullSession.generation() &&
                currentUser && isVIP && !sessionNavigationPending;
            if (!vigente()) return;
            if (Date.now() < prazo) return agendar(prazo - Date.now());
            if (!livre()) return agendar(1500);
            const pix = operacaoPix;
            try {
                const resposta = await consultarComLimite(_montarUrlInitialStoreData(true));
                if (vigente() && livre() && pix === operacaoPix) _processarRespostaStoreData(resposta);
            } catch { /* Uma falha de rede não revoga o acesso. */ }
            if (vigente()) agendar(Math.min(900000, 30000 * 2 ** falhas++));
        }, Math.min(2147483647, ms));
    }
    agendar(prazo - Date.now());
}

function _processarRespostaStoreData(freshData, apenasVisual = false, viaCanal = false, silenciosa = false) {
    const instante = Number(freshData?.timestamp);
    if (!apenasVisual && currentUser && instante && instante < ultimaLeituraPedidos) {
        return freshData.ordersHash === ordersHash && freshData.catalogHash === currentCatalogHash;
    }
    if (currentUser && !SkullSession.isVerified()) return false;
    if (!freshData || !freshData.sucesso) return false;

    if (freshData.mirrorSheetId && typeof savePublicMirrorSheetId === 'function') {
        savePublicMirrorSheetId(freshData.mirrorSheetId);
    }
    // Um complemento só pode ser aplicado à revisão visual que o servidor confirmou.
    const delta = freshData.produtosUnchanged === true && freshData.userOverlay;
    const sobreTela = delta && freshData.publicHash && freshData.publicHash === hashPublico;
    if (delta && freshData.publicHash && !sobreTela && freshData.publicHash !== hashPublicoDaConta) return false;
    const hashAnterior = currentCatalogHash;
    const tinhaVisual = !!basePrivada;
    if (freshData.catalogHash) {
        currentCatalogHash = String(freshData.catalogHash);
    }

    if(!currentUser && freshData.campanhas)receberCampanhas(freshData.campanhas);
    if (typeof receberPrevias === 'function' && !apenasVisual) receberPrevias(freshData.previas,!!currentUser, true);
    if (freshData.unchanged === true) {
        return true;
    }

    const listaBase = sobreTela ? window.produtos : (basePrivada?.produtos || window.produtos);
    const produtosNovos = delta
        ? _aplicarOverlayUsuarioNoCatalogo(listaBase, freshData.userOverlay, Boolean(currentUser) && SkullSession.vip(freshData.isVIP))
        : (freshData.produtos || []);

    if (!apenasVisual) {
        revisaoLocal++;
        basePrivada = null;
        hashPublicoDaConta = currentUser ? String(freshData.publicHash || '') : '';
        hashPublico = currentUser ? hashPublicoDaConta : currentCatalogHash;
    }

    const dadosAntigos = {
        produtos: window.produtos || [],
        pedidos: window.produtosComprados || [],
        isVIP: Boolean(isVIP)
    };
    const dadosNovos = {
        produtos: reconciliarLista(dadosAntigos.produtos, produtosNovos, 'code'),
        pedidos: reconciliarLista(dadosAntigos.pedidos, freshData.pedidos || [], 'numero'),
        isVIP: Boolean(currentUser) && SkullSession.vip(freshData.isVIP)
    };

    const inicial = !catalogoPronto || !Array.isArray(window.produtos);
    const acesso = isVIP !== dadosNovos.isVIP;
    const grade = dadosAntigos.produtos !== dadosNovos.produtos;
    const pedidos = dadosAntigos.pedidos !== dadosNovos.pedidos;
    if ((grade || pedidos) && freshData.catalogHash && (Array.isArray(freshData.produtos) || delta)) {
        try { descartarImagensRemovidas(dadosAntigos,dadosNovos); } catch { /* Não interromper entrega ou troca de aba. */ }
    }
    if (inicial || acesso || grade || pedidos) {
        window.produtos = dadosNovos.produtos;
        window.produtosComprados = dadosNovos.pedidos;
        if (currentUser && isVIP !== dadosNovos.isVIP && document.getElementById('product-detail-modal')?.style.display === 'flex') closeProductDetails();
        if (currentUser && isVIP !== dadosNovos.isVIP && typeof cart !== 'undefined' && cart.length) {
            cart = []; atualizarCarrinho(); atualizarContadorCarrinho();
            mostrarNotificacao('Seu acesso foi atualizado. Revise os produtos e adicione novamente ao carrinho.', 'sucesso');
        }
        isVIP = dadosNovos.isVIP;
        if (grade || acesso) refletirMudancasNoCarrinho(dadosAntigos.produtos);
        if (currentUser && !apenasVisual && (inicial || acesso)) {
            SkullSession.updateVip(isVIP);
            sessionStorage.setItem('isVIP', isVIP);
        }

        if (inicial || acesso) updateUserInterface();
        if (inicial) populateAndRenderActiveTab();
        else {
            popularDetalhesCache(window.produtos, window.produtosComprados);
            atualizarVisuaisAbertos();
            if (grade || acesso) carregarProdutos(silenciosa);
            if (pedidos && document.getElementById('pedidos')?.classList.contains('active')) renderizarPedidos();
        }
    }

    if (!apenasVisual) {
        if (currentUser) agendarVencimentoElite(freshData);
        if (currentUser && Number.isSafeInteger(freshData.versaoPrecos) && freshData.versaoPrecos > 0)
            versaoPrecosConta = freshData.versaoPrecos;
        const anterior = ordersHash;
        ordersHash = currentUser ? String(freshData.ordersHash || '') : '';
        if (ordersHash && instante) {
            ultimaLeituraPedidos = instante;
            if (!viaCanal && anterior !== ordersHash && dadosNovos.pedidos.length) compartilharPedidos(freshData);
            if (!viaCanal && hashAnterior !== currentCatalogHash && (inicial || anterior === ordersHash))
                compartilharPrecosDaConta(freshData);
            if (viaCanal) canalPedidos?.recuperacoes?.forEach(fn=>fn());
        }
        if (viaCanal) return true;
    }
    if (apenasVisual || (!inicial && !grade && !pedidos && !acesso && !tinhaVisual && hashAnterior === currentCatalogHash)) return true;
    salvarDadosNoCache({
        produtos: dadosNovos.produtos,
        pedidos: dadosNovos.pedidos,
        isVIP: dadosNovos.isVIP,
        catalogHash: currentCatalogHash,
        mirrorSheetId: freshData.mirrorSheetId || ''
    });
    return true;
}

let sequenciaCatalogo = 0;
async function consultarComLimite(url, prazo = 30000) {
    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(),prazo);
    try { return await fetchAPI(url,{signal:controle.signal}); }
    finally { clearTimeout(limite); }
}

async function sincronizarComServidor() {
    const pedido = ++sequenciaCatalogo;
    const usuario = currentUser;
    try {
        const freshData = await consultarComLimite(_montarUrlInitialStoreData(true));
        if (usuario === currentUser && pedido === sequenciaCatalogo) return _processarRespostaStoreData(freshData);
    } catch (_) {
        return false;
    }
}

// Apenas para recuperar pedidos após uma resposta incompleta. O aviso entre
// abas não comprova pagamento: os dados e os itens já devem estar aplicados.
async function recuperarPedidosEntreAbas(vigente, entregue = null) {
    const estado = canalPedidos;
    const base = currentCatalogHash, publico = hashPublico, anterior = ordersHash;
    const inicio = performance.timeOrigin + performance.now();
    let leitura, limite, recebido;
    const local = () => vigente() ? (leitura ??= sincronizarComServidor()) : false;
    if (!estado || !base || !publico || !anterior || !navigator.locks?.request || !canalVigente(estado)) return local();
    const compativel = () => vigente() && canalVigente(estado) &&
        base === currentCatalogHash && publico === hashPublico;
    const pronto = () => compativel() && recebido && recebido.revisao === ordersHash &&
        (!entregue || entregue());
    let avisar;
    const aplicado = new Promise(resolve=>{ avisar=resolve; });
    const receber = msg => {
        if (msg && msg.base===base && msg.publico===publico && msg.anterior===anterior &&
            msg.fim>=inicio && msg.revisao) recebido=msg;
        if (pronto()) avisar();
    };
    (estado.recuperacoes ??= new Set()).add(receber);
    try {
        const grupo = await estado.grupo;
        if (!grupo || !await estado.chave || !compativel()) return local();
        const nome = 'skullstore-recuperacao-' + grupo;
        const executar = async () => {
            if (pronto()) return true;
            const ok = await local();
            if (ok && compativel()) await enviarNoCanalPedidos(estado,{recuperacao:{
                base,publico,anterior,revisao:ordersHash,fim:performance.timeOrigin+performance.now()
            }});
            return !!ok;
        };
        const primeira = await navigator.locks.request(nome,{ifAvailable:true},lock=>lock ? executar() : null);
        if (primeira!==null) return primeira;
        const controle = new AbortController();
        limite = setTimeout(()=>controle.abort(),32000);
        return await navigator.locks.request(nome,{signal:controle.signal},async()=>{
            clearTimeout(limite);
            // A mensagem cifrada e os pedidos podem chegar em qualquer ordem.
            if (!pronto()) await Promise.race([aplicado,new Promise(resolve=>{ limite=setTimeout(resolve,500); })]);
            return executar();
        });
    } catch (_) {
        return pronto() || local();
    } finally {
        clearTimeout(limite);
        estado.recuperacoes.delete(receber);
    }
}

let catalogoPronto = false;
// As consultas por evento e as pontuais compartilham o limite de frequência.
const INTERVALO_GVIZ_MS = 5000;
let ultimaConsultaPublica = -Infinity;
let consultaPublica = null;
let hashPublico = '';
let hashPublicoDaConta = '';
let basePrivada = null;
let revisaoLocal = 0;

function podeAtualizarVitrine() {
    return catalogoPronto && !document.hidden && !sessionNavigationPending && !document.getElementById('acesso-loja') &&
        (!currentUser || SkullSession.isVerified()) &&
        document.getElementById('pix-modal')?.style.display !== 'flex';
}

function camposPublicos(lista) {
    const publicos = new Map();
    for (const item of lista) {
        const {code, nome, versao, tempo, data, disponibilidade, tipo, categoria, linha, filtro, imagem, imagensAdicionais, descricao} = item;
        if (typeof code !== 'string' || !code || code === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(item.tipo) || item.categoria === 'VIP_COM_SOFTWARES' || publicos.has(code) ||
            typeof nome !== 'string' || !Array.isArray(filtro) || !Array.isArray(imagensAdicionais)) return;
        const {finalidade,capaCategoria,capaLinha}=item;
        publicos.set(code, {code, nome, versao, tempo, ...(disponibilidade ? {data, disponibilidade, tipo, categoria, linha} : {}),
            ...(finalidade!==undefined?{finalidade,capaCategoria,capaLinha}:{}), filtro, imagem, imagensAdicionais, descricao});
    }
    return publicos;
}

function combinarVisualPublico(publicos) {
    basePrivada ??= {produtos: window.produtos, pedidos: window.produtosComprados || []};
    const privados = new Map(basePrivada.produtos.map(p => [String(p.code), p]));
    const adquiridos = new Set();
    const pedidos = basePrivada.pedidos.map(pedido => ({
        ...pedido,
        itens: (pedido.itens || []).map(item => {
            const codigo = String(item.code);
            adquiridos.add(codigo);
            const p = publicos.get(codigo);
            return p ? {...item, nome: p.nome, versao: p.versao, imagem: p.imagem,
                imagensAdicionais: p.imagensAdicionais, descricao: p.descricao} : item;
        })
    }));
    const produtos = basePrivada.produtos.filter(p => String(p.code) === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(p.tipo));
    for (const [codigo, produto] of publicos) {
        if (privados.has(codigo) || !adquiridos.has(codigo)) produtos.push({...privados.get(codigo), ...produto});
    }
    return {sucesso: true, produtos, pedidos, isVIP};
}

// A base privada e o hash usados no checkout continuam sendo os do servidor.
// O patch contém somente campos do espelho. A ordem completa só viaja quando mudou.
function diferencaPublica(base, publicos) {
    const anteriores = new Map(base.filter(p => String(p.code) !== '360' && !['VIP','VIP_COM_SOFTWARES'].includes(p.tipo)).map(p => [String(p.code), p]));
    const ordem = [...publicos.keys()];
    const alteracoes = [];
    for (const [code, p] of publicos) {
        const anterior = anteriores.get(code);
        const campos = {};
        for (const [k, valor] of Object.entries(p)) {
            if (k !== 'code' && !mesmosDados(anterior?.[k], valor)) campos[k] = valor;
        }
        if (!anterior || Object.keys(campos).length) alteracoes.push([code, campos]);
    }
    return {ordem: mesmosDados(ordem, [...anteriores.keys()]) ? null : ordem, alteracoes};
}

function restaurarDiferenca(base, delta) {
    const anteriores = new Map(base.filter(p => String(p.code) !== '360' && !['VIP','VIP_COM_SOFTWARES'].includes(p.tipo)).map(p => [String(p.code), p]));
    const mudancas = new Map(delta.alteracoes);
    const ordem = delta.ordem || [...anteriores.keys()];
    return camposPublicos(ordem.map(code => ({...anteriores.get(code), ...mudancas.get(code), code})));
}

function aplicarVisualPublico(publicos, hash, silenciosa = false) {
    if (!currentUser) {
        return _processarRespostaStoreData({sucesso: true, catalogHash: hash, produtos: [...publicos.values()]},false,false,silenciosa);
    }
    if (!_processarRespostaStoreData(combinarVisualPublico(publicos), true, false, silenciosa)) return false;
    hashPublico = hash;
    salvarVisualPublico(publicos, hash);
    return true;
}

// Nunca transportar sessão, preços ou pedidos. Só usar uma diferença sobre a mesma base pública.
let canalVisual;
let projecaoCompartilhada = null;
let diferencasPendentes = [];
function receberDiferencaVisual(delta) {
    if (!catalogoPronto || !delta?.hash || delta.base !== (diferencasPendentes.at(-1)?.hash || hashPublico) ||
        delta.mirror !== resolvePublicMirrorSheetId() || delta.hash === delta.base) return;
    if (!(delta.silenciosa ? vitrineEmRepouso() : podeAtualizarVitrine())) {
        if (diferencasPendentes.length < 10) diferencasPendentes.push(delta);
        else diferencasPendentes = [];
        return;
    }
    // Uma conta pode não ter a projeção completa (itens já comprados). Nesse caso aguarde o GViz.
    if (currentUser && projecaoCompartilhada?.hash !== delta.base) return;
    const lista = projecaoCompartilhada?.hash === delta.base ? projecaoCompartilhada.lista : window.produtos || [];
    const publicos = restaurarDiferenca(lista, delta);
    if (!publicos || publicos.size !== delta.total) return;
    if (aplicarVisualPublico(publicos, delta.hash, delta.silenciosa)) {
        projecaoCompartilhada = {hash: delta.hash, lista: [...publicos.values()]};
        revisaoLocal++;
        ultimaConsultaPublica = performance.now();
        if (!delta.silenciosa) atualizarClassificacaoVisivel();
    }
}
try {
    canalVisual = new BroadcastChannel('skullstore-vitrine-v1');
    canalVisual.onmessage = ({data}) => {
        try { receberDiferencaVisual(data); } catch { /* Uma próxima interação consulta o espelho. */ }
    };
} catch { /* Navegação sem comunicação entre abas. */ }

function salvarVisualPublico(publicos, hash) {
    try {
        const dados = JSON.parse(localStorage.getItem(DATA_CACHE_KEY));
        if (dados?.user !== currentUser || dados.catalogHash !== currentCatalogHash || dados.visual?.hash === hash) return;
        if (hash === hashPublicoDaConta) delete dados.visual;
        else dados.visual = {hash, ...diferencaPublica(dados.produtos, publicos)};
        localStorage.setItem(DATA_CACHE_KEY, JSON.stringify(dados));
    } catch {
        // Sem espaço ou armazenamento bloqueado, a interface permanece atualizada em memória.
    }
}

function aplicarDiferencasPendentes() {
    if (!diferencasPendentes.length || !podeAtualizarVitrine()) return;
    const fila = diferencasPendentes;
    diferencasPendentes = [];
    for (const delta of fila) {
        try { receberDiferencaVisual(delta); } catch { break; }
    }
}

function atualizarClassificacaoVisivel() {
    const painel = document.getElementById('painel-linhas');
    if (typeof carregarClassificacaoLoja !== 'function' || !painel) return;
    if (!painel.hidden || (window.produtos || []).some(p=>!['VIP','VIP_COM_SOFTWARES'].includes(p.tipo) && String(p.code)!=='360' && (!p.tipo||!p.categoria||!p.linha)))
        carregarClassificacaoLoja({reutilizar:true});
}

// Intervalos após cada resposta. Uma revisão nova reabre a janela curta.
const intervalosVitrine = [15000,30000,45000,60000];
let esperaVitrine;
function suspenderVerificacoesVitrine() {
    clearTimeout(esperaVitrine);
    esperaVitrine = undefined;
}
function agendarVerificacoesVitrine() {
    if (esperaVitrine !== undefined || !catalogoPronto || document.hidden || !navigator.onLine) return;
    function proxima(indice) {
        const id = esperaVitrine = setTimeout(async()=>{
            const anterior = hashPublico;
            try {
                if (vitrineEmRepouso()) await solicitarAtualizacaoPublica(true);
            } finally {
                // Uma suspensão ou retomada durante a leitura invalida este ciclo.
                if (esperaVitrine === id) {
                    esperaVitrine = undefined;
                    if (!document.hidden && navigator.onLine && catalogoPronto)
                        proxima(hashPublico !== anterior ? 0 : Math.min(indice+1,intervalosVitrine.length-1));
                }
            }
        },intervalosVitrine[indice]);
    }
    proxima(0);
}
function vitrineEmRepouso() {
    const galeria = document.getElementById('image-viewer-modal');
    const emGaleria = galeria?.style.display === 'block' && !!galeria.dataset.code;
    const detalhes = document.getElementById('product-detail-modal');
    const emDetalhes = detalhes?.style.display === 'flex' && !!detalhes.dataset.code;
    // Uma foto aberta também recebe o delta, sem interromper navegação ou pagamentos.
    return podeAtualizarVitrine() && navigator.onLine && !navigator.connection?.saveData &&
        (emGaleria || emDetalhes || document.querySelector('#loja.active') ||
         (currentUser && (document.querySelector('#pedidos.active') || (cart.length && document.querySelector('#carrinho.active'))))) &&
        (!document.body.classList.contains('no-scroll') || emGaleria || emDetalhes) &&
        !(emGaleria && (galeria._filaFotos?.itens?.length || galeria._zoom?.ampliada)) &&
        !document.querySelector('button.loading,dialog[open]') &&
        !sessionStorage.getItem('pagamentoAtual') && verificacaoStatusInterval === null &&
        (!cart.length || !!versaoPrecosConta) && !leiturasEmCurso.size;
}
document.addEventListener('visibilitychange',()=>{
    if (document.hidden) suspenderVerificacoesVitrine();
    else agendarVerificacoesVitrine();
});
window.addEventListener('offline',suspenderVerificacoesVitrine);
window.addEventListener('pagehide',suspenderVerificacoesVitrine);
window.addEventListener('online',agendarVerificacoesVitrine);
window.addEventListener('pageshow',agendarVerificacoesVitrine);

// META já foi lida. Só uma revisão comercial mais nova autoriza a busca
// da oferta privada. Não criar relógios, chamadas de sondagem ou retentativas.
async function receberVersaoComercial(versao, vigente) {
    if (!Number.isSafeInteger(versao) || !versaoPrecosConta || versao <= versaoPrecosConta ||
        !currentUser || !vigente()) return false;
    const estado = canalPedidos;
    const sessao = leiturasEmCurso.get('sessao:' + SkullSession.generation());
    if (sessao) await sessao;
    const podeLer = () => vigente() && versao > versaoPrecosConta &&
        !sessionStorage.getItem('pagamentoAtual') && verificacaoStatusInterval === null;
    const consultar = async()=>{
        if (!podeLer()) return false;
        const operacao = operacaoPix;
        const resposta = await fetchAPI(_montarUrlInitialStoreData(true),
            {signal:AbortSignal.timeout(15000)},false,true);
        if (!podeLer() || operacao !== operacaoPix || !resposta?.sucesso ||
            !Number.isSafeInteger(resposta.versaoPrecos) || resposta.versaoPrecos < versao ||
            !resposta.catalogHash || !resposta.publicHash || !Array.isArray(resposta.pedidos) ||
            !(Array.isArray(resposta.produtos) || (resposta.produtosUnchanged && resposta.userOverlay?.precosByCode)))
            return false;
        return _processarRespostaStoreData(resposta,false,false,true);
    };
    const grupo = estado && await estado.grupo;
    if (grupo && navigator.locks && canalVigente(estado) && await estado.chave) {
        return navigator.locks.request('skullstore-precos-'+grupo,{ifAvailable:true},lock=>
            lock ? consultar() : false);
    }
    return consultar();
}

function solicitarAtualizacaoPublica(silenciosa = false) {
    if (!silenciosa) aplicarDiferencasPendentes();
    if (consultaPublica) return consultaPublica;
    if (!podeAtualizarVitrine() || !GvizClient.canUse() ||
        performance.now() - ultimaConsultaPublica < INTERVALO_GVIZ_MS) return;
    ultimaConsultaPublica = performance.now();
    if (!silenciosa) atualizarClassificacaoVisivel();
    const geracao = SkullSession.generation();
    const usuario = currentUser;
    const revisao = revisaoLocal;
    const sequencia = sequenciaCatalogo;
    const vigente = () => (silenciosa ? vitrineEmRepouso() : podeAtualizarVitrine()) && geracao === SkullSession.generation() &&
        usuario === currentUser && revisao === revisaoLocal && sequencia === sequenciaCatalogo;
    consultaPublica = (async () => {
        const base = hashPublico;
        const lista = projecaoCompartilhada?.hash === base ? projecaoCompartilhada.lista : window.produtos;
        let versao;
        const boot = await GvizClient.atualizar(base, lista, vigente, v=>{versao=v},false,silenciosa);
        if (usuario && vigente()) {
            try { if (await receberVersaoComercial(versao,vigente)) return; }
            catch { /* O catálogo anterior e o Pix continuam disponíveis. */ }
        }
        if (!boot || !vigente()) return;
        const publicos = camposPublicos(boot.produtos);
        if (!publicos) return;
        // Só gerar um delta comum a partir de uma projeção pública completa.
        const anterior = projecaoCompartilhada?.hash === base ? projecaoCompartilhada.lista :
            (!usuario ? window.produtos : null);
        if (!aplicarVisualPublico(publicos, boot.catalogHash, silenciosa)) return;
        projecaoCompartilhada = {hash: boot.catalogHash, lista: [...publicos.values()]};
        if (canalVisual && anterior && base && base !== boot.catalogHash) {
            canalVisual.postMessage({silenciosa,mirror: resolvePublicMirrorSheetId(), base, hash: boot.catalogHash,
                total: publicos.size, ...diferencaPublica(anterior, publicos)});
        }
    })().catch(() => {
        // O espelho é opcional. Outra interação poderá tentar novamente.
    }).finally(() => { consultaPublica = null; });
    return consultaPublica;
}

function aplicarAtualizacaoRecebida(resposta, base, sequencia) {
    const loja = resposta?.catalogUpdate;
    const entrega = resposta?.confirmado === true || resposta?.mudancasDetectadas === true || resposta?.pedidosAtualizados === true;
    if (!base || !catalogoPronto || !currentUser || !resposta?.sucesso || !loja?.sucesso ||
        !loja.catalogHash || loja.catalogHash !== resposta.catalogHash || (!entrega && loja.catalogHash === base) ||
        base !== currentCatalogHash || sequencia !== sequenciaCatalogo ||
        (!Array.isArray(loja.produtos) && !(loja.produtosUnchanged && loja.publicHash && loja.userOverlay?.precosByCode)) ||
        !Array.isArray(loja.pedidos) ||
        SkullSession.current()?.email !== currentUser) return false;
    try {
        if (resposta.confirmado && !loja.pedidos.some(p=>String(p.numero)===String(resposta.idPagamento))) return false;
        const aplicada = _processarRespostaStoreData(loja);
        if (entrega && aplicada) sequenciaCatalogo++;
        if (aplicada && resposta.pedidosAtualizados) refletirEntregaRecebida(loja);
        return aplicada;
    } catch (_) {
        // A atualização da tela nunca deve rejeitar a operação que trouxe os dados.
        return false;
    }
}

// =================================================================================
// INICIALIZAÇÃO E CONTROLE DE SESSÃO (FLUXO ATUALIZADO)
// =================================================================================

function paginaInterna(caminho) {
    const destino = new URL(caminho, location.href);
    const revisao = document.querySelector('meta[name="skull-revision"]')?.content;
    if (revisao) destino.searchParams.set('__versao', revisao);
    return destino;
}

// A página principal faz o POST. O formulário recebe apenas o resultado da tentativa.
function aguardarLogin(acao) {
    return new Promise(resolve => {
        const modal = document.createElement('dialog');
        modal.id = 'acesso-loja';
        const frame = document.createElement('iframe');
        frame.title = 'Acesso à loja';
        frame.onload = frame.acessoPronto = () => modal.classList.add('pronto');
        const destino = paginaInterna('assets/pages/auth.html');
        if (acao) destino.searchParams.set('action', acao);
        if(location.protocol==='file:'){
            // O frame herda a origem. Nenhuma credencial ou parâmetro entra no HTML.
            frame.srcdoc='<!doctype html><html lang="pt-BR"><meta charset="utf-8">'+
                document.getElementById('acesso-admin-local').innerHTML+'</html>';
        }else frame.src = destino.href;
        let ativa = true, tentativa = 0, recebida;
        const fechar = async dados => {
            if (!ativa) return;
            ativa = false;
            if (modal.classList.contains('pronto') && !matchMedia('(prefers-reduced-motion: reduce)').matches && modal.animate) {
                await modal.animate([{opacity: 0}], {duration: 160, fill: 'forwards'}).finished.catch(()=>{});
            }
            modal.close();
            modal.remove();
            resolve(dados);
        };
        frame.voltarLoja = () => fechar(null);
        modal.oncancel = event => { event.preventDefault(); fechar(null); };
        frame.entrarLoja = (identificador, tipo, senha) => entrar('login', { identificador, tipo, senha });
        frame.confirmarCadastro = ({ nome, email, cpf, senha, challengeId, codigo }) =>
            entrar('cadastro', { nome, email, cpf, senha, challengeId, codigo });
        async function entrar(acao, campos) {
            const numero = ++tentativa;
            recebida = null;
            const params = { ...campos, incluirLoja: '1' };
            if (typeof DecompressionStream === 'function') params.compression = 'gzip';
            let base;
            try {
                const cache = JSON.parse(localStorage.getItem(DATA_CACHE_KEY));
                if (cache?.user === 'guest' && (!cache.mirrorId || cache.mirrorId === resolvePublicMirrorSheetId()) && cache.publicHash && cache.produtos?.length) {
                    const itens = camposPublicos(cache.produtos);
                    if (itens?.size) {
                        base = [...itens.values()];
                        params.knownPublicHash = cache.publicHash;
                    }
                }
            } catch { /* Solicitar os produtos completos. */ }
            const dados = await SkullSession.request(acao, params);
            if (!ativa || numero !== tentativa || dados?.sucesso !== true) {
                return { sucesso: false, mensagem: dados?.mensagem };
            }
            if (acao === 'cadastro' && !dados.sessionToken) return { sucesso: true, entrarManualmente: true };
            const emailEsperado = acao === 'cadastro' ? campos.email : (campos.tipo === 'email' ? campos.identificador : '');
            if (!/^[A-Za-z0-9_-]{16,128}$/.test(dados.sessionToken || '') ||
                !(Number(dados.sessionExpiresAt || dados.expiresAt) > Date.now()) ||
                !SkullIdentity.validarEmail(dados.email) || (emailEsperado && SkullIdentity.normalizarEmail(dados.email) !== emailEsperado)) {
                throw new Error('Resposta inválida. Entre novamente.');
            }
            const loja = dados.catalogUpdate;
            if (loja?.produtosUnchanged && loja.publicHash === params.knownPublicHash && base && loja.userOverlay?.precosByCode) {
                const precos = loja.userOverlay.precosByCode;
                if (base.length === Object.keys(precos).length && base.every(item => Object.prototype.hasOwnProperty.call(precos, item.code) && precos[item.code]?.valorAvulso != null)) {
                    loja.produtos = _aplicarOverlayUsuarioNoCatalogo(base, loja.userOverlay, dados.isVIP);
                    delete loja.produtosUnchanged;
                    delete loja.userOverlay;
                }
            }
            recebida = dados;
            return { sucesso: true };
        }
        frame.concluirEntrada = () => {
            if (!ativa || !recebida) return;
            SkullSession.clear();
            SkullSession.accept(recebida);
            if (document.body.classList.contains('auth-pendente')) sessionStorage.setItem('justLoggedIn', 'true');
            fechar(recebida);
        };
        modal.appendChild(frame);
        document.body.appendChild(modal);
        modal.showModal();
    });
}

document.addEventListener('DOMContentLoaded', async function() {
    let carga;
    if (document.body.classList.contains('auth-pendente')) {
        const acao = new URLSearchParams(location.search).get('action');
        if (acao || !SkullSession.read()) carga = await aguardarLogin(acao);
        history.replaceState(null, '', 'index.html');
        document.body.classList.remove('auth-pendente');
    }
    const preview = SkullSession.read();
    if (carga && !SkullSession.isVerified()) { invalidateUserSession(); return; }
    initializeAppUI();
    updateUserInterface(preview);
    setupGlobalListeners();
    const hasIdentity = Boolean(sessionStorage.getItem('currentUser') || SkullSession.read());
    let copia;
    if (carga && SkullSession.isVerified()) {
        applyVerifiedSession(SkullSession.current());
        if (carga.token) saveApiToken(carga.token);
    } else if (hasIdentity) {
        try {
            carga = null;
            // Conferir somente a identificação da base. Exibir dados apenas depois da validação.
            let publico = '';
            try {
                copia = JSON.parse(localStorage.getItem(DATA_CACHE_KEY));
                const salvo = copia;
                if (preview && salvo?.user === preview.email && (!salvo.mirrorId || salvo.mirrorId === resolvePublicMirrorSheetId()) && salvo.publicHash && salvo.produtos?.length) {
                    publico = salvo.visual?.hash || salvo.publicHash;
                }
            } catch { copia = null; }
            const session = await SkullSession.validate(true, '', data => { carga = data; }, publico, true);
            if (!session) { invalidateUserSession(); return; }
            applyVerifiedSession(session);
            if (carga?.token) saveApiToken(carga.token);
        } catch (_) {
            resetPrivateInterface();
            mostrarNotificacao('Não foi possível validar sua sessão. Confira sua conexão e tente novamente.', 'erro');
        }
    }
    await concluirCargaLoja(carga, copia);
});

async function concluirCargaLoja(carga, copia) {
    if (document.getElementById('site-header')) {
        window.ofertasCupons=currentUser && SkullSession.isVerified() && Array.isArray(carga?.ofertasCupons)
            ? carga.ofertasCupons.map(o=>({...o,ate:o.ate||Date.now()+o.validadeMs})) : [];
        atualizarSeloCupom();
        conectarPedidos(carga);
        const loja = carga?.catalogUpdate;
        const completa = Array.isArray(loja?.produtos);
        const parcial = loja?.produtosUnchanged && loja.userOverlay?.precosByCode && loja.publicHash;
        const valida = currentUser && carga?.sessionToken === SkullSession.current()?.sessionToken && loja?.isVIP === isVIP && loja?.sucesso && loja.catalogHash && loja.catalogHash === carga.catalogHash &&
            Array.isArray(loja.pedidos) && (completa || (parcial && carregarDadosDoCache(copia)));
        if (!valida || !_processarRespostaStoreData(loja)) await initializeDataFlow();
        catalogoPronto = true;
        agendarVerificacoesVitrine();
    }
}

async function initializeDataFlow() {
    const dataGeneration = SkullSession.generation();
    // 1. Renderiza imediatamente do cache local (0ms de espera pela rede)
    const cacheLoaded = carregarDadosDoCache();
    if (cacheLoaded) {
        updateUserInterface();
        populateAndRenderActiveTab();
    }

    // Sem cache, uma única leitura do BOOT. Com cache, reutilizar os produtos válidos.
    if (!currentUser && GvizClient.canUse()) {
        const vigente = () => dataGeneration === SkullSession.generation() && !currentUser;
        const boot = cacheLoaded && currentCatalogHash
            ? await GvizClient.atualizar(currentCatalogHash, window.produtos, vigente, () => {
                // A abertura com cache já consultou META. Compartilhar a janela com os filtros.
                ultimaConsultaPublica = performance.now();
            }, true)
            : await GvizClient.fetchBoot(3000);
        if (dataGeneration !== SkullSession.generation() || currentUser) return;
        if (boot?.catalogHash && Array.isArray(boot.produtos)) {
            projecaoCompartilhada = {hash: boot.catalogHash, lista: boot.produtos};
            _processarRespostaStoreData({ sucesso: true, produtos: boot.produtos, catalogHash: boot.catalogHash, previas:boot.previas });
            return;
        }
    }

    // Uma falha do GViz não justifica consultar o Apps Script só para comparar versões.
    if (!currentUser && cacheLoaded && (location.protocol !== 'file:' || navigator.onLine === false)) return;
    // Usuário autenticado ou visitante sem dados disponíveis.
    if (cacheLoaded) {
        await sincronizarComServidor();
    } else {
        await loadAndRenderData();
    }
}

function setupGlobalListeners() {
    window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'iframeResize') {
            const manualIframe = document.getElementById('manual-iframe');
            const conhecerIframe = document.getElementById('conhecer-iframe');
            if (manualIframe && manualIframe.contentWindow === event.source) {
                manualIframe.style.height = event.data.height + 'px';
            }
            if (conhecerIframe && conhecerIframe.contentWindow === event.source) {
                conhecerIframe.style.height = event.data.height + 'px';
            }
        } else if (event.data && event.data.type === 'openLightbox') {
            const imageViewerModal = document.getElementById('image-viewer-modal');
            if (!imageViewerModal || !Array.isArray(event.data.images)) return;
            delete imageViewerModal.dataset.code;
            window.currentProductImages = event.data.images.map(img => {
                const raw = img && img.image ? String(img.image) : '';
                if (!raw) return '';
                if (MidiaLegion.normalizar(raw) && !raw.startsWith('../')) return MidiaLegion.normalizar(raw);
                if (/^(https?:|data:|\/|assets\/|public\/|src\/)/i.test(raw)) return raw;
                if (raw.startsWith('../assets/')) return raw.replace(/^\.\.\//, '');
                if (raw.startsWith('../img/')) return `assets/${raw.slice(3)}`;
                return `public/${raw}`;
            }).filter(Boolean);
            window.currentImageIndex = event.data.startIndex || 0;
            if (typeof atualizarImageViewer === 'function') {
                imageViewerModal.style.display = 'block';
                document.body.classList.add('no-scroll');
                atualizarImageViewer();
            } else {
                console.error("Função 'atualizarImageViewer' não encontrada.");
            }
        } else if (event.data && event.data.type === 'scrollToManual') {
            const manualContainer = document.getElementById('manual');
            const manualIframe = document.getElementById('manual-iframe');
            if (manualContainer && manualIframe && manualIframe.contentWindow === event.source) {
                const appScrollContainer = _getAppScrollContainer();
                if (manualContainer.scrollHeight > manualContainer.clientHeight + 10) {
                    manualContainer.scrollTo({
                        top: event.data.offset,
                        behavior: 'smooth'
                    });
                } else if (appScrollContainer) {
                    const iframeTop = manualIframe.getBoundingClientRect().top - appScrollContainer.getBoundingClientRect().top + appScrollContainer.scrollTop;
                    appScrollContainer.scrollTo({
                        top: Math.max(0, iframeTop + event.data.offset - 70),
                        behavior: 'smooth'
                    });
                } else {
                    const iframeTop = manualIframe.getBoundingClientRect().top + window.scrollY;
                    window.scrollTo({
                        top: Math.max(0, iframeTop + event.data.offset - 70),
                        behavior: 'smooth'
                    });
                }
            }
        }
    });
}

async function loadAndRenderData() {
    try {
        const storeData = await fetchAPI(_montarUrlInitialStoreData(false));

        if (storeData.sucesso) {
            _processarRespostaStoreData(storeData);
        } else {
            throw new Error(storeData.mensagem || "Falha ao carregar dados da loja.");
        }
    } catch (err) {
        console.error("Erro crítico na inicialização da loja:", err);
        const grupo = document.querySelector('.usos-opcoes[aria-busy]');
        if (grupo) {
            for (const botao of grupo.querySelectorAll('button')) botao.hidden = true;
            document.getElementById('total-catalogo').textContent = 'Catálogo indisponível';
        }
        const productGrid = document.getElementById('product-grid');
        if(productGrid) productGrid.innerHTML = '<div class="placeholder-message erro-placeholder">Não foi possível carregar a loja. Tente recarregar a página.</div>';
    }
}

function populateAndRenderActiveTab() {
    if(typeof popularDetalhesCache === 'function') {
        popularDetalhesCache(window.produtos, window.produtosComprados);
        atualizarVisuaisAbertos();
    }
    
    if (typeof carregarProdutos === 'function') {
        carregarProdutos();
    }
    
    const activeTab = document.querySelector('.tab-content.active');
    if (activeTab) {
        if (activeTab.id === 'pedidos' && typeof renderizarPedidos === 'function') {
            renderizarPedidos();
        } else if (activeTab.id === 'carrinho' && typeof atualizarCarrinho === 'function') {
            atualizarCarrinho();
        }
    }
    
    if (currentUser && typeof atualizarContadorCarrinho === 'function') {
        atualizarContadorCarrinho();
    }
}

// =================================================================================
// ATUALIZAÇÃO DA INTERFACE DE USUÁRIO
// =================================================================================

function updateUserInterface(preview = null) {
    const signedIn = Boolean(preview || (currentUser && SkullSession.isVerified()));
    document.body.classList.toggle('user-logged-in', signedIn);
    document.body.classList.toggle('user-guest', !signedIn);
    const guestLoginBtnDesktop = document.getElementById('guest-login-btn-desktop');
    const guestLoginBtnMobile = document.getElementById('guest-login-btn-mobile');
    const pillsContainer = document.querySelector('.filters-pills-container');

    if (!signedIn) {
        if (guestLoginBtnDesktop) guestLoginBtnDesktop.onclick = redirectToLogin;
        if (guestLoginBtnMobile) guestLoginBtnMobile.onclick = redirectToLogin;

        const isLojaTabActive = document.getElementById('loja')?.classList.contains('active');
        if (pillsContainer) pillsContainer.style.display = isLojaTabActive ? '' : 'none';

    } else {
        const isLojaTabActive = document.getElementById('loja')?.classList.contains('active');
        if (pillsContainer) pillsContainer.style.display = isLojaTabActive ? '' : 'none';
        
        const userInfoDesktop = document.getElementById('user-info-desktop');
        const userNameDesktop = document.getElementById('user-name-desktop');
        const userAccessStatusDesktop = document.getElementById('user-access-status');
        const userInfoMobile = document.getElementById('user-info-mobile');
        const userNameMobile = document.getElementById('user-name-mobile');
        const userAccessStatusMobile = document.getElementById('user-access-status-mobile');
        
        const primeiroNome = String(preview?.nome || currentUserName || '').split(' ')[0];
        if (userNameDesktop) userNameDesktop.textContent = primeiroNome;
        if (userNameMobile) userNameMobile.textContent = primeiroNome;

        if (preview ? preview.isVIP : isVIP) {
            const vipStatusHTML = '<i class="fas fa-crown"></i> Acesso Elite';
            if (userAccessStatusDesktop) userAccessStatusDesktop.innerHTML = vipStatusHTML;
            if (userInfoDesktop) {
                userInfoDesktop.classList.remove('access-default');
                userInfoDesktop.classList.add('access-vip');
            }
            if (userAccessStatusMobile) userAccessStatusMobile.innerHTML = vipStatusHTML;
            if (userInfoMobile) {
                userInfoMobile.classList.remove('access-default');
                userInfoMobile.classList.add('access-vip');
            }
        } else {
            const defaultStatusHTML = '<i class="fas fa-bolt"></i> Acesso: Padrão';
            if (userAccessStatusDesktop) userAccessStatusDesktop.innerHTML = defaultStatusHTML;
            if (userInfoDesktop) {
                userInfoDesktop.classList.remove('access-vip');
                userInfoDesktop.classList.add('access-default');
            }
            if (userAccessStatusMobile) userAccessStatusMobile.innerHTML = defaultStatusHTML;
            if (userInfoMobile) {
                userInfoMobile.classList.remove('access-vip');
                userInfoMobile.classList.add('access-default');
            }
        }

        if (userInfoDesktop) userInfoDesktop.classList.remove('user-info-loading');
        if (userInfoMobile) userInfoMobile.classList.remove('user-info-loading');
    }
    
    const siteHeader = document.getElementById('site-header');
    if (siteHeader) siteHeader.style.display = 'flex';

    const storeContainer = document.getElementById('store-container');
    if (storeContainer) storeContainer.style.display = 'flex';
}

function linkSocialPerfil_(rede,valor){
  if(!valor)return '';
  if(valor.length>512)return null;
  const m=/^https:\/\/(?:(www|m)\.)?(instagram|facebook)\.com\/([a-z0-9._-]+)\/?(?:\?([a-z0-9_=&.%+-]+))?$/i.exec(valor);
  if(!m||m[2].toLowerCase()!==rede)return null;
  const insta=rede==='instagram',nome=m[3],base='https://www.'+rede+'.com/';
  if(insta&&m[1]?.toLowerCase()==='m')return null;
  if(!insta&&nome==='profile.php'){
    const id=/^id=([1-9]\d{0,19})(?:&|$)/.exec(m[4]||'');
    return id?base+'profile.php?id='+id[1]:null;
  }
  if(/^(?:p|reels?|stories|explore|accounts|direct|tv|share|groups|watch|marketplace|login|help|events|photos|videos|pages|friends|settings)$/i.test(nome)||
     /\.php$|^\.|\.$|\.\./i.test(nome))return null;
  if(!(insta?/^[\w.]{1,30}$/:/^[a-z0-9.]{1,80}$/i).test(nome))return null;
  return base+nome;
}
function iniciarPerfil(){
    const dialog=document.getElementById('perfil');
    if(!dialog)return;
    const form=dialog.querySelector('form'),campos=form.elements,conteudo=document.getElementById('perfil-conteudo');
    const msg=document.getElementById('perfil-mensagem'),salvar=form.querySelector('button');
    const fechar=document.getElementById('perfil-fechar'),seguranca=document.getElementById('perfil-seguranca');
    const chaves=['nome','telefone','instagram','facebook'];
    let original=null,versao='',sessao=null,rodada=0,gravando=false,ultimaNotificacao=null;
    const vigente=n=>n===rodada&&dialog.open&&sessao===SkullSession.current()?.sessionToken;
    const enviar=(action,params={})=>fetchAPI(scriptURL,{body:new URLSearchParams({action,...params})});
    // Contatos não afetam autenticação ou preço. A loja segue disponível durante o único POST.
    async function salvarContatos(dados){
        const token=sessao,geracao=SkullSession.generation();
        const mesmaConta=()=>geracao===SkullSession.generation()&&token===SkullSession.current()?.sessionToken;
        const aviso=document.createElement('div');
        aviso.id='perfil-pendente';
        aviso.setAttribute('role','status');
        aviso.textContent='Salvando contatos…';
        document.body.appendChild(aviso);
        const params={dados:JSON.stringify(dados),revisao:versao};
        dialog.close();
        const falha='Não foi possível confirmar. Reabra Meu perfil para conferir.';
        try{
            const r=await enviar('salvarPerfil',params);
            if(!mesmaConta())return;
            if(!r.sucesso||!r.perfil||!r.revisaoPerfil){
                mostrarNotificacao(r.mensagem||falha,'erro');
                return;
            }
            SkullSession.guardarPerfil(r);
            ultimaNotificacao=mostrarNotificacao('Contatos salvos.','sucesso');
        }catch{
            if(mesmaConta())mostrarNotificacao(falha,'erro');
        }finally{aviso.remove()}
    }
    function atualizar(){
        const confirmar=(!original?.cpfCadastrado&&!!campos.cpf.value)||seguranca.open;
        for(const rede of ['instagram','facebook']){
            const campo=campos[rede];
            const invalido=linkSocialPerfil_(rede,campo.value.trim())===null;
            campo.setCustomValidity(invalido?'Cole o link HTTPS do seu perfil no '+rede+'.':'');
        }
        document.getElementById('perfil-validar').hidden=!confirmar;
        campos.senhaAtual.required=confirmar;
        if(!confirmar)campos.senhaAtual.value='';
        for(const k of ['novaSenha','confirmacao']){
            campos[k].required=seguranca.open;
            if(!seguranca.open)campos[k].value='';
        }
        salvar.disabled=gravando||!original||!(confirmar||chaves.some(k=>campos[k].value!==original[k]));
    }
    function limpar(){
        rodada++;original=null;sessao=null;versao='';gravando=false;
        form.reset();seguranca.open=false;conteudo.hidden=true;conteudo.inert=false;
        fechar.disabled=false;msg.textContent='';salvar.disabled=true;
        document.getElementById('perfil-email').textContent='';
    }
    dialog.addEventListener('close',()=>{if(!dialog.open)limpar()});
    dialog.addEventListener('cancel',e=>{if(gravando)e.preventDefault()});
    fechar.onclick=()=>dialog.close();
    seguranca.ontoggle=()=>{atualizar();if(seguranca.open)campos.novaSenha.focus()};
    campos.telefone.onpaste=e=>{
        if(!e.clipboardData)return;
        e.preventDefault();
        const campo=campos.telefone;
        const v=e.clipboardData.getData('text').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
        if(!v||campo.value.length+v.length-(campo.selectionEnd-campo.selectionStart)>11){
            msg.textContent='Cole o WhatsApp com DDD, com 10 ou 11 dígitos.';return;
        }
        campo.setRangeText(v,campo.selectionStart,campo.selectionEnd,'end');
        campo.dispatchEvent(new Event('input',{bubbles:true}));
    };
    form.oninput=e=>{
        if(e.target===campos.telefone)campos.telefone.value=campos.telefone.value.replace(/\D/g,'').slice(0,11);
        if(e.target===campos.cpf)campos.cpf.value=SkullIdentity.formatarCPF(campos.cpf.value);
        msg.textContent='';atualizar();
    };
    async function abrir(){
        const conta=SkullSession.current();
        if(!conta||conta.email!==currentUser||dialog.open)return;
        if(document.getElementById('perfil-pendente')){closeMenuLateral();return}
        limpar();closeMenuLateral();
        const n=rodada;sessao=conta.sessionToken;
        document.getElementById('perfil-email').textContent=conta.email;
        msg.textContent='Carregando cadastro…';dialog.showModal();
        try{
            const recente=SkullSession.lerPerfil();
            const r=recente||await compartilharLeitura('perfil',()=>enviar('obterPerfil'));
            if(!vigente(n))return;
            if(!recente&&r.sucesso)SkullSession.guardarPerfil({perfil:r.perfil,revisaoPerfil:r.revisao});
            if(!r.sucesso||!r.perfil||!r.revisao){msg.textContent=r.mensagem||'Não foi possível abrir o perfil.';return}
            original=r.perfil;versao=r.revisao;
            for(const k of chaves)campos[k].value=original[k];
            campos.cpf.value=original.cpfCadastrado?original.cpf||'':'';
            campos.cpf.readOnly=campos.cpf.disabled=original.cpfCadastrado;
            campos.cpf.required=!original.cpfCadastrado;
            campos.cpf.placeholder=original.cpfCadastrado?'CPF cadastrado':'000.000.000-00';
            document.getElementById('perfil-cpf-info').textContent=original.cpfCadastrado?
                'CPF vinculado e protegido contra edição.':'Informe o CPF para salvar. Depois de cadastrado, ele não poderá ser alterado.';
            msg.textContent='';conteudo.hidden=false;conteudo.scrollTop=0;atualizar();
        }catch{if(vigente(n))msg.textContent='Falha de conexão. Feche e reabra o perfil.'}
    }
    for(const b of document.querySelectorAll('button.header-user-info'))b.addEventListener('click',abrir);
    form.onsubmit=async e=>{
        e.preventDefault();
        const n=rodada;
        if(gravando||!original||!vigente(n)||salvar.disabled)return;
        const dados={};
        for(const k of chaves)if(campos[k].value!==original[k])dados[k]=campos[k].value.trim();
        if(campos.cpf.value&&!original.cpfCadastrado){
            if(!SkullIdentity.validarCPF(campos.cpf.value)){msg.textContent='Confira os dígitos do CPF.';campos.cpf.focus();return}
            dados.cpf=campos.cpf.value;
        }
        if(seguranca.open){
            if(campos.novaSenha.value!==campos.confirmacao.value){msg.textContent='As senhas não coincidem.';campos.confirmacao.focus();return}
            dados.novaSenha=campos.novaSenha.value;
        }
        if(!Object.keys(dados).length)return;
        ultimaNotificacao?.remove();ultimaNotificacao=null;
        SkullSession.guardarPerfil(null);
        if(Object.keys(dados).every(k=>['telefone','instagram','facebook'].includes(k)))return salvarContatos(dados);
        gravando=true;salvar.disabled=true;fechar.disabled=true;conteudo.inert=true;msg.textContent='Salvando…';
        try{
            const r=await enviar('salvarPerfil',{dados:JSON.stringify(dados),revisao:versao,
                senhaAtual:dados.cpf||dados.novaSenha?campos.senhaAtual.value:''});
            if(!vigente(n))return;
            if(!r.sucesso){msg.textContent=r.mensagem||'Não foi possível salvar.';return}
            dialog.close();
            if(r.entrarNovamente){logout();return}
            currentUserName=r.nome;
            SkullSession.accept({...SkullSession.current(),nome:r.nome});
            SkullSession.guardarPerfil(r);
            updateUserInterface();
            ultimaNotificacao=mostrarNotificacao('Perfil atualizado.','sucesso');
        }catch{if(vigente(n))msg.textContent='Não foi possível confirmar. Reabra o perfil para conferir.'}
        finally{if(vigente(n)){gravando=false;conteudo.inert=false;fechar.disabled=false;atualizar()}}
    };
}

function logout() {
    const email = currentUser || SkullSession.read()?.email;
    if (email) localStorage.setItem('skullstore_logout_event', JSON.stringify({ email, at: Date.now(), nonce: Math.random() }));
    SkullSession.end();
    resetPrivateInterface();
    window.location.replace('index.html');
}

function _getAppScrollContainer() {
    // Scroll nativo no documento (window) em desktop e mobile para o navegador recolher/desprender a barra nativa ao arrastar
    return null;
}

function _getAppScrollTop() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
}

function _scrollAppToTop(behavior = 'auto') {
    window.scrollTo({ top: 0, behavior });
    mostrarCabecalhoLoja(0);
    refreshMobileProductFocus();
}

function mostrarCabecalhoLoja(topo = _getAppScrollTop()) {
    lastScrollTop = topo;
    const header = document.getElementById('site-header');
    if (header) {
        header.classList.remove('hide');
        header.classList.add('show');
    }
}

let lastScrollTop = 0;
let headerScrollTicking = false;
function handleHeaderVisibility() {
    if (headerScrollTicking) return;
    headerScrollTicking = true;
    requestAnimationFrame(() => {
        headerScrollTicking = false;
        const header = document.getElementById('site-header');
        if (!header) return;
        const currentScrollTop = _getAppScrollTop();
        if (Math.abs(currentScrollTop - lastScrollTop) < 6) return;
        if (currentScrollTop > lastScrollTop && currentScrollTop > 60) {
            header.classList.add('hide');
            header.classList.remove('show');
        } else {
            header.classList.remove('hide');
            header.classList.add('show');
        }
        lastScrollTop = currentScrollTop <= 0 ? 0 : currentScrollTop;
    });
}

function toggleMenuLateral() {
    if (!currentUser) return;
    const menu = document.getElementById('mobile-menu');
    const overlay = document.getElementById('overlay');
    if (!menu || !overlay) return;
    menu.classList.toggle('active');
    overlay.classList.toggle('active');
    document.body.classList.toggle('no-scroll');
}

function closeMenuLateral() {
    const menu = document.getElementById('mobile-menu');
    const overlay = document.getElementById('overlay');
    if (!menu || !overlay) return;
    menu.classList.remove('active');
    overlay.classList.remove('active');
    document.body.classList.remove('no-scroll');
}

function closeModal(modalId = 'product-modal') {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = 'none';
    document.body.classList.remove('no-scroll');
    if (modalId === 'pix-modal') {
        modal?.querySelector('.ml-checkout-steps')?.remove();
        document.getElementById('pix-resumo')?.replaceChildren();
        if (typeof interromperPix === 'function') interromperPix();
        const estado = canalPedidos;
        if (estado?.precoAguardando) {
            const loja = estado.precoAguardando;
            delete estado.precoAguardando;
            queueMicrotask(()=>{
                try { receberPrecosDaConta(estado,loja); }
                catch { /* Uma resposta privada futura reconciliará a oferta. */ }
            });
        }
    }
}

function mostrarModalErroDownload(mensagem) {
    const modal = document.getElementById('download-error-modal');
    const messageElement = document.getElementById('download-error-message');
    if (!modal || !messageElement) {
        mostrarNotificacao(mensagem, 'erro');
        return;
    }
    messageElement.textContent = "Conforme as regras da plataforma, estipuladas no manual geral, " + mensagem.toLowerCase();
    modal.style.display = 'flex';
    document.body.classList.add('no-scroll');
}

// =================================================================================
// VERIFICAÇÃO DE PAGAMENTOS E NAVEGAÇÃO
// =================================================================================

function verificarEAtualizarPedidosPendentes(automatico = false) {
    return compartilharLeitura('pendencias', () => consultarPendenciasDaConta(automatico));
}

function exibirEstadoPedidos(texto, tentar = false, sucesso = false) {
    const painel = document.getElementById('estado-pedidos');
    if (!painel) return;
    painel.hidden = !texto;
    painel.classList.toggle('pedido-confirmado', sucesso);
    painel.querySelector('span').textContent = texto;
    painel.querySelector('button').hidden = !tentar;
}

function abrirProdutosConfirmados() {
    document.querySelectorAll('.header-nav-btn, .bottom-nav-item').forEach(btn =>
        btn.classList.toggle('active',btn.dataset.tab === 'pedidos'));
    document.querySelectorAll('.tab-content').forEach(el => el.classList.toggle('active',el.id === 'pedidos'));
    for (const id of ['filters-pills-container']) {
        const filtros=document.getElementById(id) || document.querySelector('.'+id);
        if (filtros) filtros.style.display='none';
    }
    closeMenuLateral();
    renderizarPedidos();
    _scrollAppToTop('auto');
}

function urlPendencias(id, ativos, completa = true) {
    const params = new URLSearchParams({action:'verificarPagamentosPendentes',email:currentUser});
    if (ordersHash) params.set('knownOrdersHash', ordersHash);
    if (id) params.set('pagamentoAtual',id);
    if (ativos?.length > 1) {
        params.set('pixAtivos',ativos.join(','));
        if (!completa) params.set('somenteAtivos','1');
    }
    return scriptURL + '?' + params;
}

function compartilharConferencia(estado, res, foco, inicioBase, publico, anterior, rodada) {
    if (!res.sucesso || (res.mudancasDetectadas && !res.lojaAplicada) ||
        (res.catalogUpdate && res.catalogUpdate.ordersHash !== ordersHash) ||
        (res.catalogHash && res.catalogHash !== currentCatalogHash)) return;
    return enviarNoCanalPedidos(estado, {conferencia:{
        inicioBase, publico, anterior, rodada, fim:performance.timeOrigin + performance.now(),
        raiz:currentCatalogHash, revisao:ordersHash, foco, status:res.estadoAtual,
        mudou:res.mudancasDetectadas, pendentes:res.pendentes, falhas:res.falhas, estadosPix:res.estadosPix
    }});
}

// Só a aba que ganhou a fila de Meus Produtos negocia a próxima leitura.
// Sem aceite, a conferência comum continua disponível. Nenhum resultado é persistido.
async function combinarComPix(estado, id, base, publico, anterior, pronto, resultado, compativel, imediata) {
    const rodada = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    const pedido = {rodada, imediata, base, publico, anterior, foco:id, inicio:performance.timeOrigin + performance.now()};
    let oferta, iniciar, concluir, desistir, limite;
    const oferecido = new Promise(resolve => { oferta = resolve; });
    const iniciou = new Promise(resolve => { iniciar = resolve; });
    const concluiu = new Promise(resolve => { concluir = resolve; });
    const falha = new Promise(resolve => { desistir = resolve; });
    const aguardar = async (evento, ms) => {
        try {
            return await Promise.race([evento, falha, new Promise(resolve => { limite = setTimeout(resolve, ms); })]);
        } finally { clearTimeout(limite); }
    };
    let escolhido;
    estado.combinacao = msg => {
        if (msg.rodada !== rodada || !compativel()) return;
        if (msg.tipo === 'oferta' && (!id || id === msg.id)) oferta(msg.id);
        if (escolhido && escolhido === msg.id) {
            if (msg.tipo === 'iniciou') iniciar(true);
            if (msg.tipo === 'concluiu') { iniciar(true); concluir(true); }
            if (msg.tipo === 'falhou') desistir();
        }
    };
    try {
        await enviarNoCanalPedidos(estado,{combinar:{...pedido,tipo:'sondar'}});
        escolhido = await aguardar(oferecido, 120);
        if (!escolhido || !compativel()) return null;
        if (document.getElementById('pedidos')?.classList.contains('active')) {
            exibirEstadoPedidos(imediata ? 'Conferindo seus pagamentos…' : 'Conferindo suas compras na próxima atualização do Pix…');
        }
        await enviarNoCanalPedidos(estado,{combinar:{...pedido,tipo:'agendar',id:escolhido}});
        if (!await aguardar(iniciou, imediata ? 1500 : 11500)) return resultado();
        if (await aguardar(concluiu, 26000) && !resultado()) {
            // O resumo pode chegar antes do catálogo cifrado.
            await aguardar(pronto, 500);
        }
        return resultado();
    } finally {
        delete estado.combinacao;
    }
}

async function conciliarEntreAbas(id, vigente, consultar, automatico) {
    const estado = canalPedidos;
    const base = currentCatalogHash, publico = hashPublico, anterior = ordersHash;
    const compativel = () => vigente() && canalVigente(estado) &&
        document.getElementById('pix-modal')?.style.display !== 'flex';
    if (!estado || !base || !anterior || !navigator.locks?.request || !compativel()) return consultar();

    // Uma falha do navegador após iniciar a leitura não pode repeti-la na mesma aba.
    let leitura;
    const local = () => {
        if (!vigente()) return {sucesso:false};
        return leitura ??= consultar();
    };
    let espera, limite;
    const controle = new AbortController();
    try {
        const grupo = await estado.grupo;
        if (!grupo || !await estado.chave || !compativel()) return local();
        const nome = 'skullstore-pendencias-' + grupo;
        const inicio = performance.timeOrigin + performance.now();
        let recebido, avisar;
        const pronto = new Promise(resolve => { avisar = resolve; });
        // O catálogo chega pelo canal já existente. Compartilhar só o resumo da conferência.
        espera = estado.espera = resumo => {
            if (resumo && resumo.inicioBase === base && resumo.publico === publico &&
                resumo.anterior === anterior && resumo.fim >= inicio) recebido = resumo;
            if (recebido && recebido.raiz === currentCatalogHash && recebido.revisao === ordersHash) avisar();
        };
        const resultado = () => {
            if (!recebido || !compativel() || recebido.raiz !== currentCatalogHash ||
                recebido.revisao !== ordersHash) return null;
            const mesmo = recebido.foco === id;
            const entregue = id && window.produtosComprados?.some(p => String(p.numero) === id);
            const especifico = id && recebido.estadosPix?.[id];
            if (id && !mesmo && !entregue && !especifico) return null;
            return {sucesso:true, lojaAplicada:true, mudancasDetectadas:recebido.mudou,
                pendentes:recebido.pendentes, falhas:recebido.falhas,
                estadoAtual:especifico || (mesmo ? recebido.status : (entregue ? 'Pago' : ''))};
        };
        const executar = async () => {
            clearTimeout(limite);
            if (compativel()) {
                const compartilhada = await combinarComPix(estado, id, base, publico, anterior, pronto, resultado, compativel, !automatico);
                if (compartilhada) return compartilhada;
            }
            const res = await local();
            if (compativel()) await compartilharConferencia(estado, res, id, base, publico, anterior);
            return res;
        };
        // Só limita a espera por outra aba suspensa. Não agenda consultas periódicas.
        // A fila também pode incluir uma rodada do QR e a recuperação de rede.
        limite = setTimeout(() => controle.abort(), 105000);
        const signal = controle.signal;
        const primeira = await navigator.locks.request(nome, {ifAvailable:true}, lock =>
            lock ? (resultado() || executar()) : null);
        if (primeira) return primeira;
        return await navigator.locks.request(nome, {signal}, async () => {
            clearTimeout(limite);
            if (!resultado()) {
                // A liberação do lock pode chegar antes da mensagem ou da decifragem.
                let atraso;
                try { await Promise.race([pronto, new Promise(resolve => { atraso = setTimeout(resolve, 500); })]); }
                finally { clearTimeout(atraso); }
            }
            return resultado() || executar();
        });
    } catch (_) {
        return local();
    } finally {
        clearTimeout(limite);
        if (estado.espera === espera) delete estado.espera;
    }
}

async function consultarPendenciasDaConta(automatico) {
    if (!currentUser || !SkullSession.isVerified()) return;
    const geracao = SkullSession.generation();
    const vigente = () => geracao === SkullSession.generation() && SkullSession.isVerified();
    const indicador = document.getElementById('sync-status-indicator');
    const id = sessionStorage.getItem('pagamentoAtual');
    try {
        exibirEstadoPedidos('');
        indicador?.classList.add('show');
        const res = await conciliarEntreAbas(id, vigente, () =>
            consultarComLimite(urlPendencias(id),60000), automatico);
        if (!vigente()) return;
        if (!res.sucesso) throw new Error();
        const entregue = () => window.produtosComprados?.some(p=>String(p.numero)===id);
        const faltando = () => res.estadoAtual==='Pago' && !entregue();
        if ((res.mudancasDetectadas && !res.lojaAplicada) || faltando()) {
            const ok = await recuperarPedidosEntreAbas(vigente, res.estadoAtual==='Pago' ? entregue : null);
            if (!vigente()) return;
            if (!ok || faltando()) {
                exibirEstadoPedidos('Não foi possível atualizar a lista de produtos.', true);
                return;
            }
        }
        if (id && id===sessionStorage.getItem('pagamentoAtual') &&
            (entregue() || ['Recusado','Cancelado','Expirado'].includes(res.estadoAtual))) {
            sessionStorage.removeItem('pagamentoAtual');
        }
        exibirEstadoPedidos('');
        if (res.falhas) exibirEstadoPedidos('Alguns pagamentos ainda não puderam ser conferidos.', true);
        else if (res.pendentes) exibirEstadoPedidos(res.pendentes===1 ? 'Um Pix aguarda confirmação.' : res.pendentes+' pagamentos aguardam confirmação.',true);
        else if (res.mudancasDetectadas) exibirEstadoPedidos('Seus produtos foram atualizados.',false,true);
        else if (['Recusado','Cancelado','Expirado'].includes(res.estadoAtual)) exibirEstadoPedidos('Pix encerrado sem aprovação. Você pode gerar outro código.');
    } catch (_) {
        if (vigente()) exibirEstadoPedidos('Não foi possível conferir seus pagamentos. Seus produtos continuam disponíveis.',true);
    } finally {
        if (geracao === SkullSession.generation()) indicador?.classList.remove('show');
    }
}

function initUINavigation() {
    const navButtons = document.querySelectorAll('.header-nav-btn, .bottom-nav-item, #menu-instructions, #guest-login-btn-desktop, #guest-login-btn-mobile');
    const tabContents = document.querySelectorAll('.tab-content');
    const pillsContainer = document.querySelector('.filters-pills-container');

    navButtons.forEach(button => {
        button.addEventListener('click', async function(e) {
            if (this.id.includes('guest-login-btn')) return;
            if (this.tagName === 'A' && !this.hasAttribute('data-tab')) return;
            e.preventDefault();
            
            const tabId = this.getAttribute('data-tab');
            if (!tabId) return;
            if (!currentUser && SkullSession.read()) {
                try { await SkullSession.validate(); } catch { return; }
                if (!currentUser) return;
            }
            if (['pedidos','carrinho'].includes(tabId) && (!currentUser || !SkullSession.isVerified())) { redirectToLogin(); return; }

            const entrando = !document.getElementById(tabId)?.classList.contains('active');
            const isLojaTab = tabId === 'loja';
            if ((isLojaTab || tabId === 'carrinho') && entrando) solicitarAtualizacaoPublica();
            if (pillsContainer) pillsContainer.style.display = isLojaTab ? '' : 'none';
            if (!isLojaTab) document.querySelectorAll('.perguntas-loja details[open]').forEach(faq => faq.open = false);

            navButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            document.querySelectorAll(`[data-tab="${tabId}"]`).forEach(b => b.classList.add("active"));
            const currentTabContent = document.getElementById(tabId);
            if (currentTabContent) currentTabContent.classList.add("active");
            
            if (tabId === 'manual') {
                const manualIframe = document.getElementById('manual-iframe');
                if (manualIframe && manualIframe.dataset.loaded !== 'true') {
                    manualIframe.src = paginaInterna('assets/pages/manual.html').href;
                    manualIframe.dataset.loaded = 'true';
                }
            } else if (tabId === 'conhecer') {
                const conhecerIframe = document.getElementById('conhecer-iframe');
                if (conhecerIframe && conhecerIframe.dataset.loaded !== 'true') {
                    conhecerIframe.src = paginaInterna('assets/pages/landing.html').href;
                    conhecerIframe.dataset.loaded = 'true';
                }
            }
            
            if (currentUser) {
                if (tabId === 'pedidos') {
                    if (typeof renderizarPedidos === 'function') renderizarPedidos();
                    if (entrando) verificarEAtualizarPedidosPendentes(true);
                }
                if (tabId === 'carrinho' && typeof atualizarCarrinho === 'function') atualizarCarrinho();
            }
            
            if (window.innerWidth <= 992) closeMenuLateral();
            _scrollAppToTop('auto');
        });
    });

    const menuToggleBottomNav = document.getElementById('bottom-nav-menu-toggle');
    const menuToggleInMenu = document.getElementById('menu-toggle-in-menu');
    const overlay = document.getElementById('overlay');

    if (menuToggleBottomNav) menuToggleBottomNav.addEventListener('click', toggleMenuLateral);
    if (menuToggleInMenu) menuToggleInMenu.addEventListener('click', toggleMenuLateral);
    if (overlay) overlay.addEventListener('click', closeMenuLateral);

    document.getElementById('menu-logout-mobile')?.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    document.getElementById('logout-btn-desktop')?.addEventListener('click', logout);
    iniciarPerfil();
    
    document.querySelectorAll('.close-modal').forEach(button => {
        button.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) closeModal(modal.id);
        });
    });

    initMobileProductFocus();
}

// =================================================================================
// FUNÇÃO DE FOCO AUTOMÁTICO NO SCROLL (SEM LAYOUT THRASHING)
// =================================================================================

let mobileProductFocus = null;
function refreshMobileProductFocus() { mobileProductFocus?.refresh(); }
function initMobileProductFocus() {
    if (mobileProductFocus) return;
    mobileProductFocus = SkullMotion.createCardFocus({
        getRoot: () => document.querySelector('.tab-content.active .product-grid, .tab-content.active #cart-items'),
        selector: '.product-card, .cart-item-professional',
        className: 'center-focus'
    });
}
function checarProdutoCentral() { mobileProductFocus?.schedule(); }

// =================================================================================
// INICIALIZAÇÃO DA APLICAÇÃO
// =================================================================================

function prepararAvisoMelhorias() {
    const aviso = document.getElementById('aviso-melhorias');
    const abrir = document.getElementById('abrir-aviso');
    const data = document.getElementById('aviso-data');
    let virada;
    function atualizarData() {
        clearTimeout(virada);
        if (!aviso.open || document.hidden) return;
        const hoje = new Date();
        const dia = hoje.toLocaleDateString('pt-BR', {day:'2-digit', month:'2-digit', year:'numeric'});
        data.dateTime = dia.split('/').reverse().join('-');
        data.textContent = 'Hoje · ' + dia;
        const amanha = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()+1);
        virada = setTimeout(atualizarData, amanha - hoje);
    }
    aviso.addEventListener('close', () => { if (!aviso.open) clearTimeout(virada); });
    document.addEventListener('visibilitychange', atualizarData);
    function exibir() {
        if (aviso.open || document.querySelector('dialog[open]')) return;
        aviso.showModal();
        atualizarData();
        aviso.querySelector('.aviso-leitura').scrollTop = 0;
    }
    abrir.addEventListener('click', exibir);
    aviso.addEventListener('cancel', evento => evento.preventDefault());
    document.getElementById('confirmar-aviso').addEventListener('click', () => aviso.close());
    if (!sessionStorage.getItem('pagamentoAtual')) exibir();
}

function initializeAppUI() {
    prepararAvisoMelhorias();
    if (typeof initUINavigation === 'function') initUINavigation();
    if (typeof handleHeaderVisibility === 'function') {
        window.addEventListener('scroll', handleHeaderVisibility, { passive: true });
        const appContainer = document.querySelector('.container');
        if (appContainer) appContainer.addEventListener('scroll', handleHeaderVisibility, { passive: true });
    }
    if (typeof initFilters === 'function') initFilters();
    observarImagensDaLoja();
};
// =================================================================================
// VARIÁVEIS GLOBAIS E DADOS DOS FILTROS
// =================================================================================

const DOWNLOAD_BROWSER_WARNING = 'O download está bloqueado neste navegador. Acesse Meus Produtos pelo Google Chrome, Microsoft Edge, Mozilla Firefox ou Opera em um computador ou dispositivo Android.';

function isDownloadBrowserSupported() {
    const ua = navigator.userAgent || '';
    // iPadOS pode anunciar um Mac, inclusive no modo de site para computador.
    const appleMobile = /iPad|iPhone|iPod/i.test(ua) ||
        (/Mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
    const webkit = /AppleWebKit\//i.test(ua);
    const otherEngine = /(?:Chrome|Chromium|CriOS|Edg(?:e|A|iOS)?|OPR|OPiOS|Firefox|FxiOS)\//i.test(ua);
    return !appleMobile && !(webkit && !otherEngine);
}

function obterUrlDownload(link) {
    let url;
    try { url = new URL(String(link || '').trim()); }
    catch (_) { throw new Error('O endereço do arquivo precisa ser revisado pela loja.'); }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('O endereço do arquivo precisa ser revisado pela loja.');
    const drive = ['drive.google.com', 'drive.usercontent.google.com'].includes(url.hostname);
    const legacyDrive = url.hostname === 'docs.google.com' && /^\/(?:uc|file\/d\/)/.test(url.pathname);
    if (!drive && !legacyDrive) return url.href;
    // A API pode devolver a pasta para escolha manual do arquivo.
    if (url.hostname === 'drive.google.com' &&
        (/^\/(?:drive\/)?(?:u\/\d+\/)?folders\/[A-Za-z0-9_-]{10,160}\/?$/.test(url.pathname) ||
         (/^\/(?:folderview|open)\/?$/.test(url.pathname) && /^[A-Za-z0-9_-]{10,160}$/.test(url.searchParams.get('id'))))) {
        return url.href;
    }
    const match = url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)(?:\/|$)/);
    const id = match ? match[1] : url.searchParams.get('id');
    if (!id || !/^[A-Za-z0-9_-]{10,160}$/.test(id)) throw new Error('O link do arquivo ou da pasta do Google Drive precisa ser revisado pela loja.');
    // O Drive pode exigir confirmação visível, especialmente para arquivos grandes.
    const arquivo = new URL(`https://drive.google.com/file/d/${id}/view?usp=sharing`);
    const resourceKey = url.searchParams.get('resourcekey');
    if (resourceKey) arquivo.searchParams.set('resourcekey', resourceKey);
    return arquivo.href;
}

function reservarAbaDownload() {
    // Abrir durante o clique evita o bloqueio de pop-ups após aguardar a API.
    let aba;
    try {
        aba = window.open('about:blank', '_blank');
        if (!aba) return null;
        aba.opener = null;
        aba.document.title = 'Download • Skull Legion';
        aba.document.body.textContent = 'Verificando seu acesso ao arquivo…';
        return aba;
    } catch {
        aba?.close();
        return null;
    }
}

function abrirArquivoDownload(url, destino) {
    const link = destino.createElement('a');
    link.href = url;
    link.rel = 'noreferrer noopener';
    link.target = '_self';
    link.click();
}

function _escapeAttr(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// --- INÍCIO DA MODIFICAÇÃO: Textos mais convincentes e didáticos ---
const filterExplanations = {
    legado: ['O que faz parte do legado?', 'A categoria ECHO reúne versões anteriores. Confira a versão e a compatibilidade com seu computador antes de escolher.'],
    elite: ['O que inclui a assinatura avulsa?', 'Enquanto a assinatura estiver ativa, você tem preços Elite em produtos elegíveis e pode voltar a baixar suas compras após 24 horas. As licenças mantêm seus próprios prazos. A assinatura avulsa não inclui softwares.'],
    vip: ['Como funciona o acesso Elite?', 'Como Membro de Elite, você tem desconto em todos os softwares e pode economizar até 80% nos produtos da loja. Se quiser, use os softwares premium elegíveis da mesma linha sem precisar assinar cada um separadamente. Enquanto o acesso Elite estiver ativo, você também pode baixar novamente os produtos que comprou, mesmo após 24 horas. Cada licença mantém seu próprio prazo de uso.'],
    software: ['Como escolher um software?', 'Confira o sistema operacional exigido, a versão e as condições de licença nos detalhes do produto.'],
    especializado: ['Como escolher uma edição especializada?', 'A categoria DELTA reúne edições para áreas profissionais, como arquitetura. Compare a lista de programas da edição com as ferramentas e versões que você usa.'],
    '1': ['O que priorizar para jogar?', 'Comece pelos jogos que você usa. Nos detalhes do produto, confira se a versão é compatível com os drivers da placa de vídeo, os serviços de jogos e o sistema antitrapaça de cada título.'],
    '2': ['O que avaliar para o escritório?', 'Pense nos programas que precisam funcionar juntos. Se você usa planilhas, videoconferências e impressão, confira nos detalhes da versão o suporte aos aplicativos e periféricos do seu dia a dia.'],
    '3': ['Como escolher para uso doméstico?', 'Para estudar, navegar e assistir a vídeos, compare os requisitos da versão com a memória e o espaço livre do seu computador. Verifique também o suporte ao navegador e aos aplicativos da família.'],
    '4': ['O que conferir para arquitetura?', 'Use como referência o programa mais exigente dos seus projetos. Compare a versão do sistema com os requisitos do seu software de modelagem ou renderização e do driver gráfico.']
};
// --- FIM DA MODIFICAÇÃO ---

// =================================================================================
// RENDERIZAÇÃO E FILTRAGEM DE PRODUTOS (LÓGICA UNIFICADA)
// =================================================================================

function carregarProdutos(silenciosa = false) {
    aplicarFiltrosLoja(silenciosa);
}

// As referências ficam nos nós. A remoção de um card também libera seu estado.
const estadoCards = new WeakMap();
const documentoModelo = document.createElement('template').content.ownerDocument;

function atualizarPartesCard(card, modelo, anterior, atual) {
    const imagem = card.querySelector('.product-img');
    const nova = modelo.querySelector('.product-img');
    if (anterior.imagem !== atual.imagem) {
        imagem.removeAttribute('data-fallback-applied');
        imagem.dataset.original = nova.dataset.original;
    }
    if (imagem.alt !== nova.alt) {
        imagem.alt = nova.alt;
        imagem.parentElement.setAttribute('aria-label',nova.parentElement.getAttribute('aria-label'));
    }
    for (const classe of ['vip-product','vip-subscription-card','software-card'])
        card.classList.toggle(classe, modelo.classList.contains(classe));
    for (const attr of ['filtro','categoria']) {
        if (card.dataset[attr] !== modelo.dataset[attr]) card.dataset[attr] = modelo.dataset[attr];
    }
    // O modelo inerte não dispara downloads. Só os trechos diferentes entram na página.
    for (const seletor of ['.faixa-entrega','.product-title','.product-version','.product-price-container',
        '.vip-discount-badge, .promocao-badge','.purchase-date-badge','.gallery-icon']) {
        const antes = card.querySelector(seletor);
        const depois = modelo.querySelector(seletor);
        if (!depois) { antes?.remove(); continue; }
        if (antes) {
            if (!antes.isEqualNode(depois)) {
                if (antes.className === depois.className && antes.innerHTML !== depois.innerHTML)
                    antes.replaceChildren(...depois.childNodes);
                else antes.replaceWith(depois);
            }
        } else if (seletor === '.product-version') card.querySelector('.product-title').after(depois);
        else if (seletor === '.gallery-icon') imagem.parentElement.append(depois);
        else imagem.after(depois);
    }
    // Um botão em uso pode estar desabilitado ou exibindo um spinner.
    if (anterior.acao !== atual.acao) {
        const botoes = card.querySelector('.product-buttons');
        botoes.querySelector('button:not(.details-label)')?.remove();
        const acao = modelo.querySelector('.product-buttons button:not(.details-label)');
        if (acao) botoes.append(acao);
    }
}

function sincronizarCards(grade, itens, compras = false) {
    const antigos = new Map();
    for (const card of grade.querySelectorAll(':scope > .product-card')) {
        const estado = estadoCards.get(card);
        if (estado) antigos.set(estado.chave, card);
        else card.remove();
    }
    const repeticoes = new Map();
    const registros = itens.map(p => {
        if (typeof indiceGaleria !== 'undefined') p = indiceGaleria.visual(p);
        if (typeof MidiaLegion!=='undefined') {
            const fotos=MidiaLegion.lista(p);
            p={...p,imagem:fotos[0] || '',imagensAdicionais:fotos.slice(1)};
        }
        const id = JSON.stringify([String(p.code), compras ? p.numeroPedido : null]);
        const n = repeticoes.get(id) || 0;
        repeticoes.set(id, n + 1);
        const chave = id + ':' + n;
        const card = antigos.get(chave);
        antigos.delete(chave);
        return {p, chave, card};
    });
    let estrutura = antigos.size > 0;
    let filtrosMudaram = false;
    antigos.forEach(card => {
        if (typeof MidiaLegion!=='undefined') MidiaLegion.observar(card,null);
        card.remove();
    });
    let cursor = grade.firstElementChild;
    registros.forEach(({p, chave, card}, i) => {
        const acao = compras ? [!!p.downloadDisponivel, !!p.semArquivo, isDownloadBrowserSupported()].join()
            : [!!currentUser, isVIP, p.tipo, ofertaFutura(p), isProductActionAvailable(p), precoFinalProduto(p, isVIP) === 0].join();
        const assinatura = JSON.stringify([p.nome, p.versao, p.imagem, p.tempo, p.tipo, p.categoria, p.linha, p.validade, p.situacao, p.disponibilidade, acao, compras
            ? [p.dataCompra, p.categoria]
            : [isVIP, p.filtro, p.imagensAdicionais?.length, p.valorAvulso, p.valorPromocao, p.valorAssinante, p.temPromocao]]);
        const anterior = estadoCards.get(card);
        if (anterior?.assinatura !== assinatura) {
            const estado = {chave, assinatura, acao, imagem: p.imagem};
            const modelo = compras ? criarProdutoCompradoCard(p, p.dataFormatada, p.numeroPedido) : criarProductCard(p, i);
            if (card && card.dataset.filtro !== modelo.dataset.filtro) filtrosMudaram = true;
            if (card) atualizarPartesCard(card, modelo, anterior, estado);
            else card = modelo;
            estadoCards.set(card, estado);
        }
        if (card !== cursor) {
            if (card.parentElement === grade && grade.moveBefore) grade.moveBefore(card, cursor);
            else grade.insertBefore(card, cursor);
            estrutura = true;
        }
        const capa=card.querySelector('.product-img');
        capa._outrasCapas=p.imagensAdicionais || [];
        if (!anterior || anterior.imagem !== p.imagem) prepararCapa(capa);
        if (!compras && typeof MidiaLegion!=='undefined') MidiaLegion.observar(card,p.imagensAdicionais?.[0]);
        cursor = card.nextElementSibling;
        if (!compras && anterior?.acao !== acao && currentUser && typeof cart !== 'undefined' &&
            cart.some(item => item.code === p.code)) atualizarBotoesAddCarrinho(p.code);
    });
    // Após todas as inserções, medir em lote. A primeira tela de pedidos não
    // precisa aguardar IntersectionObserver nem uma segunda decisão de lazy loading.
    if (compras && grade.getClientRects().length) {
        const iniciais=[];
        for (const img of grade.querySelectorAll('.product-img[data-original]:not([src])')) {
            const r=img.getBoundingClientRect();
            if (r.top>=innerHeight) break;
            if (r.bottom>0 && r.left<innerWidth && r.right>0 && img.clientWidth)
                iniciais.push({img,largura:img.clientWidth});
        }
        for (const {img,largura} of iniciais) {
            img.loading='eager';
            img.fetchPriority='high';
            ajustarCapa(img,largura);
        }
    }
    setupGridEventDelegation(grade);
    return estrutura || filtrosMudaram;
}

function aplicarFiltrosLoja(silenciosa = false) {
    const productGrid = document.getElementById('product-grid');
    if (!productGrid) return;
    let placeholder = productGrid.querySelector('.filter-empty-placeholder');
    if (!placeholder) {
        placeholder = document.createElement('div');
        placeholder.className = 'placeholder-message filter-empty-placeholder';
        placeholder.textContent = 'Nenhum produto encontrado com os critérios selecionados.';
        productGrid.replaceChildren(placeholder);
    }
    const grupoInicial = document.querySelector('.usos-opcoes[aria-busy]');
    const escolhaInicial = grupoInicial?.querySelector('.active')?.dataset.filterKey;
    grupoInicial?.removeAttribute('aria-busy');
    if (classificacaoLoja.conta !== currentUser) {
        const entradaNaLoja = !classificacaoLoja.conta && currentUser && productGrid.querySelector('.product-card');
        classificacaoLoja.conta = currentUser;
        if (!entradaNaLoja) {
            classificacaoLoja.escolhas = [];
            duracoesEscolhidas.clear();
            for (const b of document.querySelectorAll('.filter-pill[data-filter-key]')) b.classList.toggle('active', b.dataset.filterKey === (escolhaInicial || 'todos'));
        }
    }
    const estrutura = sincronizarCards(productGrid, window.produtos || []);
    prepararFiltrosCatalogo();
    filtrarCards(productGrid, estrutura);
    // BOOT já contém a classificação. Só completar dados ausentes ou slogans sob demanda.
    if (!silenciosa) atualizarClassificacaoVisivel();
}

function filtrarCards(productGrid, estrutura = false) {
    const { aceita, porCodigo } = opcoesCatalogo();
    const exibidos = organizarOfertas(productGrid, aceita, porCodigo);
    let visibleCount = 0;
    for (const card of productGrid.querySelectorAll('.product-card')) {
        const selo = card.querySelector('.produto-linha');
        if (selo) {
            const item = porCodigo.get(card.dataset.id);
            const nome = card.classList.contains('vip-subscription-card')
                ? (usoCategoria(item?.[3],item?.[1]) === 'vip' ? 'Elite + ' + (item?.[2] || 'Software') : 'Assinatura Elite')
                : item ? [item[1],String(item[2]||'').replace(/^linha\s*[:\-]?\s+/i,'')].filter(Boolean).join(' - ') : '';
            if (selo.textContent !== nome) {
                selo.querySelector('span').textContent = nome;
                selo.title = nome;
                selo.hidden = !nome;
                estrutura = true;
            }
        }
        const matches = exibidos.has(card.dataset.id);
        if (card.classList.contains('filter-hidden') === matches) {
            card.classList.toggle('filter-hidden', !matches);
            estrutura = true;
        }
        if (matches) visibleCount++;
    }
    if(typeof atualizarSeloCupom==='function')atualizarSeloCupom();
    const total = document.getElementById('total-catalogo');
    if (total) {
        const texto = visibleCount + (visibleCount === 1 ? ' produto' : ' produtos');
        if (total.textContent !== texto) total.textContent = texto;
    }
    const vazio = productGrid.querySelector('.filter-empty-placeholder');
    if (vazio) {
        vazio.style.display = visibleCount ? 'none' : 'flex';
        if (!visibleCount) {
            const ativo = document.querySelector('.usos-opcoes [aria-pressed="true"]');
            vazio.textContent = ativo?.querySelector('em') ? 'Em breve. Esta categoria ainda não tem produtos à venda.' :
                ativo?.dataset.filterKey === 'elite' ? 'Nenhum plano avulso disponível no momento.' :
                ativo?.dataset.filterKey === 'vip' ? 'Nenhum pacote com software disponível no momento.' :
                'Nenhum produto encontrado com os critérios selecionados.';
        }
    }
    if (estrutura && typeof refreshMobileProductFocus === 'function') refreshMobileProductFocus();
}

function criarProductCard(produto, index = 0) {
    const productCard = documentoModelo.createElement('div');
    productCard.className = 'product-card';
    
    if (isVIP) {
        productCard.classList.add('vip-product');
    }
    
    if (produto.code.toString() === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo)) {
        productCard.classList.add('vip-subscription-card');
    }

    if (produto.tipo === 'SOFTWARES') productCard.classList.add('software-card');
    productCard.dataset.id = produto.code;
    productCard.dataset.filtro = Array.isArray(produto.filtro) ? produto.filtro.join(',') : '';

    const imagemOriginal = produto.imagem || CAPA_INDISPONIVEL;
    const imgPriorityAttrs = index < 4 ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
    const qtdImagens = (produto.imagensAdicionais?.length || 0) + (produto.imagem ? 1 : 0);

    let nomeProduto = produto.nome;
    let versaoProduto = produto.versao || '';
    if (ofertaFutura(produto) && /^(?:✅\s*)?\[?em breve\]?(?:\s+linha\s*:\s*.+)?$/i.test(versaoProduto.trim())) versaoProduto = '';
    
    const isGratuito = precoFinalProduto(produto, isVIP) === 0;
    
    const displayPreco = getPrecoDisplay(produto, isGratuito);
    const isPromocao = produto.temPromocao && precoEmReais(produto.valorPromocao) > 0;
    let promocaoBadge = '';

    if (isVIP && precoFinalProduto(produto,true) < precoFinalProduto(produto,false) && !isGratuito) {
        promocaoBadge = `<div class="vip-discount-badge"><div class="vip-discount-badge-content"><span class="vip-discount-text">DESCONTO ELITE</span></div></div>`;
    } else if (isPromocao) {
        promocaoBadge = `<div class="promocao-badge"><div class="promocao-badge-content"><span class="promocao-text">PROMOÇÃO</span></div></div>`;
    }

    let botoesHTML = '';
    
    if (!currentUser && !ofertaFutura(produto)) {
        botoesHTML = `
            <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
            <button type="button" class="product-login-btn"><i class="fas fa-sign-in-alt"></i> Fazer login</button>
        `;
    } else if (isProductActionAvailable(produto)) {
        if (isGratuito) {
            botoesHTML = `
                <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
                <button class="rescue-btn" data-id="${produto.code}" id="rescue-btn-${produto.code}"><span><i class="fas fa-gift"></i> Resgatar</span><div class="spinner"></div></button>
            `;
        } else if (produto.code.toString() === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo)) {
            botoesHTML = `
                <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
                <button class="subscribe-vip" data-id="${produto.code}" id="subscribe-btn-${produto.code}"><span><i class="fas fa-crown"></i> ${isVIP ? 'Renovar' : 'Assinar'}</span><div class="spinner"></div></button>
            `;
        } else {
            botoesHTML = `
                <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
                <button class="add-to-cart" data-id="${produto.code}"><i class="fas fa-cart-plus"></i> Adicionar</button>
            `;
        }
    } else { 
        botoesHTML = `
            <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
        `;
    }

    const emBreve = ofertaFutura(produto);
    const entrega = emBreve
        ? '<div class="faixa-entrega aviso-lancamento"><i class="fas fa-clock" aria-hidden="true"></i>Em breve</div>'
        : '<div class="faixa-entrega" title="Após a confirmação do pagamento ou do resgate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2 3 14h8l-1 8 11-12h-8z"/></svg>Entrega imediata</div>';
    productCard.innerHTML = `
        <div class="faixa-cupom" hidden></div>
        ${entrega}
        <div class="product-img-container" tabindex="0" role="button" aria-label="Ver galeria de ${_escapeAttr(produto.nome)}">
            <img alt="${_escapeAttr(produto.nome)}" class="product-img" ${imgPriorityAttrs} data-original="${_escapeAttr(imagemOriginal)}" onerror="handleImageFallback(this,this.dataset.original)">
            ${promocaoBadge}
            ${qtdImagens > 1 ? `<div class="gallery-icon" aria-label="${qtdImagens} imagens disponíveis"><i class="fas fa-images"></i> Ver galeria</div>` : ''}
        </div>
        <div class="produto-linha" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4a5 5 0 0 1 8 0 5 5 0 0 1 4 4 5 5 0 0 1 0 8 5 5 0 0 1-4 4 5 5 0 0 1-8 0 5 5 0 0 1-4-4 5 5 0 0 1 0-8 5 5 0 0 1 4-4Z"/><path d="m8 12 3 3 5-6"/></svg><span></span></div>
        <div class="product-info">
            <h3 class="product-title">${nomeProduto}</h3>
            ${versaoProduto ? `<div class="product-version">${versaoProduto}</div>` : ''}
            <div class="espaco-preco" aria-hidden="true"></div>
            <div class="product-price-container">${displayPreco}</div>
            <div class="product-buttons">${botoesHTML}</div>
        </div>
    `;

    return productCard;
}

function hasValidProductPrice(produto) {
    return Number.isFinite(precoFinalProduto(produto, isVIP));
}

function isProductActionAvailable(produto) {
    return Boolean(produto) && produto.validade !== 'Vitalício' && !ofertaFutura(produto) && Boolean(currentUser) && SkullSession.isVerified() && hasValidProductPrice(produto) &&
        ((String(produto.code) !== '360' && !['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo)) || precoFinalProduto(produto, false) > 0);
}

function getPrecoDisplay(produto, isGratuito = false) {
    if (!currentUser) {
        return '<span class="product-price-login-prompt">Faça login para ver preços</span>';
    }
    if (!hasValidProductPrice(produto)) {
        return '<span class="product-price-login-prompt">Preço pendente de atualização</span>';
    }

    const valorAvulso = precoEmReais(produto.valorAvulso) || 0;
    const valorPromocao = precoEmReais(produto.valorPromocao) || 0;
    const valorAssinante = precoEmReais(produto.valorAssinante) || 0;
    const temPromocao = valorPromocao > 0;
    let htmlPreco = '';

    if (isGratuito) {
        const precoAntigoHTML = valorAvulso > 0 ? `<span class="product-price-old">${formatarMoeda(valorAvulso)}</span>` : '';
        htmlPreco = `${precoAntigoHTML}<span class="product-price-highlight">Grátis</span>`;
    } else if (isVIP && valorAssinante > 0 && !['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo) && String(produto.code)!=='360') {
        htmlPreco = `<span class="product-price-old">${formatarMoeda(valorAvulso)}</span><span class="product-price-highlight vip-price">${formatarMoeda(valorAssinante)}</span>`;
    } else if (temPromocao) {
        htmlPreco = `<span class="product-price-old">${formatarMoeda(valorAvulso)}</span><span class="product-price-highlight">${formatarMoeda(valorPromocao)}</span>`;
    } else {
        htmlPreco = `<span class="product-price">${formatarMoeda(valorAvulso)}</span>`;
    }
    return htmlPreco;
}

// =================================================================================
// RENDERIZAÇÃO DE PRODUTOS COMPRADOS
// =================================================================================

function criarProdutoCompradoCard(produto, dataCompra, numeroPedido) {
    const productCard = documentoModelo.createElement('div');
    productCard.className = 'product-card purchased-product';
    productCard.dataset.id = produto.code;
    productCard.dataset.categoria = produto.categoria || 'comprado';
    
    if (produto.code.toString() === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo)) {
        productCard.classList.add('vip-subscription-card');
    }

    const imagemOriginal = produto.imagem || CAPA_INDISPONIVEL;
    let nomeProduto = produto.nome;
    let versaoProduto = produto.versao || ''; 

    if (produto.code.toString() === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo)) {
        nomeProduto = produto.nome || 'Membro de Elite';
        versaoProduto = [produto.versao,produto.tempo].filter(Boolean).join(' · ');
    } else {
        if (!versaoProduto) {
            const matchVersions = produto.nome.match(/(Windows|Office)\s+(\d+)(\s|\w|\d)+/i);
            if (matchVersions) {
                const indexSeparacao = produto.nome.indexOf(matchVersions[2]) + matchVersions[2].length;
                nomeProduto = produto.nome.substring(0, indexSeparacao).trim();
                versaoProduto = produto.nome.substring(indexSeparacao).trim();
            }
        }
    }

    const browserSupported = isDownloadBrowserSupported();
    const botaoDownloadHTML = produto.semArquivo ? '' : !produto.downloadDisponivel
        ? `<button class="download-btn" data-code="${produto.code}" disabled><i class="fas fa-clock"></i> Acesso Expirado</button>`
        : browserSupported
            ? `<button class="download-btn" data-code="${produto.code}"><i class="fas fa-download"></i> Download</button>`
            : `<button class="download-btn" data-code="${produto.code}" disabled aria-disabled="true" aria-describedby="download-browser-warning"><i class="fas fa-ban" aria-hidden="true"></i> Incompatível</button>`;

    productCard.innerHTML = `
        <div class="product-img-container" tabindex="0" role="button" aria-label="Ver galeria de ${_escapeAttr(produto.nome)}">
            <img alt="${_escapeAttr(produto.nome)}" class="product-img" loading="lazy" decoding="async" data-original="${_escapeAttr(imagemOriginal)}" onerror="handleImageFallback(this,this.dataset.original)">
            <div class="purchase-date-badge"><div class="purchase-date-content"><span class="purchase-date-text">COMPRADO EM</span><span class="purchase-date">${dataCompra}</span></div></div>
            <div class="gallery-icon" aria-label="Ver imagem ampliada"><i class="fas fa-images"></i> Ver galeria</div>
        </div>
        <div class="product-info">
            <h3 class="product-title">${nomeProduto}</h3>
            ${versaoProduto ? `<div class="product-version">${versaoProduto}</div>` : ''}
            <div class="product-price-container"><span class="product-pedido-number">Pedido: #${numeroPedido}</span>${produto.validade ? '<small>' + _escapeAttr(produto.validade + ' · ' + produto.situacao) + '</small>' : ''}</div>
            <div class="product-buttons">
                <button class="details-label" data-code="${produto.code}"><i class="fas fa-info-circle"></i> Detalhes</button>
                ${botaoDownloadHTML}
            </div>
        </div>
    `;

    return productCard;
}

// =================================================================================
// FILTRAGEM E EVENT LISTENERS
// =================================================================================

function displayFilterExplanation(filterKey) {
    const faq = document.getElementById('filter-explanation-container');
    if (!faq) return;
    const escolha = filterExplanations[filterKey];
    faq.open = false;
    faq.hidden = !escolha;
    faq.querySelector('summary').textContent = escolha?.[0] || '';
    faq.querySelector('p').textContent = escolha?.[1] || '';
}

// --- MODIFICAÇÃO: Lógica para múltiplos Guias Interativos e estado inicial para usuários logados ---
function initFilters() {
    const filterGuides = document.querySelectorAll('.filter-guide');
    const justLoggedIn = sessionStorage.getItem('justLoggedIn') === 'true';

    // Se o usuário acabou de fazer login, resetamos o estado salvo dos guias.
    // Isso garante que o estado de "visitante" (guia expandido) não persista.
    if (justLoggedIn) {
        Object.keys(sessionStorage).forEach(key => {
            if (key.startsWith('filterGuideState-')) {
                sessionStorage.removeItem(key);
            }
        });
        sessionStorage.removeItem('justLoggedIn');
    }
    
    filterGuides.forEach(guide => {
        const guideHeader = guide.querySelector('.filter-guide-header');
        const guideId = guide.id;
        const storageKey = `filterGuideState-${guideId}`;
        const hasSessionState = sessionStorage.getItem(storageKey) !== null;

        guide.classList.toggle('collapsed', !hasSessionState || sessionStorage.getItem(storageKey) !== 'expanded');
        guideHeader.tabIndex = 0;
        guideHeader.setAttribute('role','button');
        guideHeader.setAttribute('aria-expanded',String(!guide.classList.contains('collapsed')));
        guideHeader.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); guideHeader.click(); }
        });

        guideHeader?.addEventListener('click', () => {
            guide.classList.toggle('collapsed');
            guideHeader.setAttribute('aria-expanded',String(!guide.classList.contains('collapsed')));
            // Salva o novo estado (recolhido ou expandido) na sessão.
            if (guide.classList.contains('collapsed')) {
                sessionStorage.setItem(storageKey, 'collapsed');
            } else {
                sessionStorage.setItem(storageKey, 'expanded');
            }
        });
    });

    // Adiciona listener para o link interno da aba "Conhecer"
    document.querySelectorAll('.guide-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation(); // Impede que o guia se feche ao clicar no link
            const tabId = this.getAttribute('data-tab');
            // Encontra o botão de navegação correspondente (desktop ou mobile) e o clica
            const targetTabButton = document.querySelector(`.header-nav-btn[data-tab="${tabId}"], .bottom-nav-item[data-tab="${tabId}"]`);
            if (targetTabButton) {
                targetTabButton.click();
            }
        });
    });
    
    document.querySelector('.filters-pills-container')?.addEventListener('click', evento => {
        const pill = evento.target.closest('button[data-filter-key]');
        if (!pill || pill.disabled) return;
        if (pill.dataset.filterKey === 'todos') duracoesEscolhidas.clear();
        if (pill.dataset.filterKey !== 'todos' && pill.classList.contains('active')) {
            document.querySelector('[data-filter-key="todos"]').click();
            return;
        }
        classificacaoLoja.escolhas = [];
        const topo = _getAppScrollTop();
        document.querySelectorAll('.filter-pill[data-filter-key]').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        
        filtrarCards(document.getElementById('product-grid'));
        const apenasInformacoes = pill.hasAttribute('data-sem-oferta');
        if (!apenasInformacoes && pill.dataset.filterKey !== 'todos') carregarClassificacaoLoja({reutilizar:true});
        // A grade menor pode limitar a rolagem. Não interpretar esse ajuste
        // de layout como um gesto do usuário para reabrir o cabeçalho.
        if (_getAppScrollTop() !== topo) window.scrollTo({top:topo,behavior:'instant'});
        lastScrollTop = _getAppScrollTop();
        if (!apenasInformacoes) solicitarAtualizacaoPublica();
    });
}

function setupGridEventDelegation(container) {
    if (!container || container.dataset.delegationBound === 'true') return;
    container.dataset.delegationBound = 'true';
    container.addEventListener('keydown',e=>{
        if (e.target.matches('.product-img-container') && (e.key==='Enter' || e.key===' ')) {
            e.preventDefault();
            if (!e.repeat) e.target.click();
        }
    });

    container.addEventListener('click', function(e) {
        const target = e.target;
        if (!target || !target.closest) return;

        const isPedidos = Boolean(container.closest('#pedidos-list'));

        if (target.closest('.product-login-btn')) {
            e.stopPropagation();
            redirectToLogin();
            return;
        }

        const detailsBtn = target.closest('.details-label');
        if (detailsBtn) {
            e.stopPropagation();
            const code = detailsBtn.getAttribute('data-code');
            if (typeof window.openProductDetails === 'function') {
                window.openProductDetails(code, isPedidos ? 'pedido' : 'loja');
            }
            return;
        }

        if (isPedidos) {
            const downloadBtn = target.closest('.download-btn');
            if (downloadBtn) {
                e.stopPropagation();
                if (!currentUser) return;
                if (!isDownloadBrowserSupported()) {
                    mostrarModalErroDownload(DOWNLOAD_BROWSER_WARNING);
                    return;
                }
                const downloadSession = SkullSession.current();
                if (!downloadSession) return;
                const downloadGeneration = SkullSession.generation();
                if (downloadBtn.disabled) {
                    mostrarModalErroDownload('Seu acesso de 24 horas expirou. Com acesso Elite ativo, você pode baixar seus produtos comprados sem limite de 24 horas.');
                    return;
                }
                const code = downloadBtn.getAttribute('data-code');
                const originalText = downloadBtn.innerHTML;
                downloadBtn.innerHTML = '<span><i class="fas fa-spinner fa-spin"></i> Verificando...</span>';
                downloadBtn.disabled = true;

                const aba = reservarAbaDownload();
                const espera = aba?.document;
                const abaEmEspera = () => {
                    // O usuário pode fechar a aba ou navegar para outro domínio.
                    try { return aba && !aba.closed && aba.document === espera; }
                    catch { return false; }
                };
                let encaminhado = false;
                fetchAPI(`${scriptURL}?action=getDownloadLink&email=${encodeURIComponent(currentUser)}&code=${encodeURIComponent(code)}`)
                    .then(res => {
                        if (SkullSession.generation() !== downloadGeneration || SkullSession.current()?.sessionToken !== downloadSession.sessionToken) return;
                        if (res.sucesso && res.link) {
                            if (aba && !abaEmEspera()) return;
                            let url;
                            try {
                                url = obterUrlDownload(res.link);
                            } catch (erro) {
                                mostrarModalErroDownload(erro.message);
                                return;
                            }
                            // Se o navegador bloquear a nova aba, usar a própria página.
                            abrirArquivoDownload(url, espera || document);
                            encaminhado = true;
                        } else {
                            mostrarModalErroDownload(res.mensagem || 'Não foi possível obter o link.');
                        }
                    })
                    .catch(err => {
                        console.error('Erro ao buscar link de download:', err);
                        mostrarNotificacao('Erro de rede. Tente novamente.', 'erro');
                    })
                    .finally(() => {
                        downloadBtn.innerHTML = originalText;
                        downloadBtn.disabled = false;
                        if (!encaminhado && abaEmEspera()) aba.close();
                    });
                return;
            }
        } else {
            const addBtn = target.closest('.add-to-cart');
            if (addBtn && addBtn.hasAttribute('data-id')) {
                e.stopPropagation();
                if (addBtn.disabled) return;
                handleAddToCart(addBtn.getAttribute('data-id'));
                return;
            }

            const rescueBtn = target.closest('.rescue-btn');
            if (rescueBtn) {
                e.stopPropagation();
                const produto = (window.produtos || []).find(p => p.code === rescueBtn.getAttribute('data-id'));
                if (rescueBtn.disabled || !isProductActionAvailable(produto)) return;
                if (typeof handleResgatarProduto === 'function') {
                    handleResgatarProduto(rescueBtn.getAttribute('data-id'));
                }
                return;
            }

            const subscribeBtn = target.closest('.subscribe-vip');
            if (subscribeBtn) {
                e.stopPropagation();
                const produto = (window.produtos || []).find(p => p.code === subscribeBtn.getAttribute('data-id'));
                if (subscribeBtn.disabled || !isProductActionAvailable(produto)) return;
                if (typeof checkoutDiretoVIP === 'function') {
                    checkoutDiretoVIP(subscribeBtn.getAttribute('data-id'), subscribeBtn.id);
                } else {
                    console.error("Função checkoutDiretoVIP não encontrada.");
                    mostrarNotificacao("Erro ao processar assinatura.", "erro");
                }
                return;
            }
        }

        const galleryTrigger = target.closest('.product-img-container');
        if (galleryTrigger) {
            const card = galleryTrigger.closest('.product-card');
            if (card && card.dataset.id) {
                e.stopPropagation();
                if (typeof window.abrirGaleriaUnificada === 'function') {
                    window.abrirGaleriaUnificada(card.dataset.id);
                }
            }
        }
    });
}

function reattachEventListeners(container) {
    setupGridEventDelegation(container);
}

async function handleResgatarProduto(code) {
    const produto = (window.produtos || []).find(p => p.code === code);
    if (!isProductActionAvailable(produto) || precoFinalProduto(produto, isVIP) !== 0) return;
    const botao = document.getElementById('rescue-btn-' + code);
    if (!botao || botao.disabled) return;
    botao.disabled = true;
    try {
        const body = new URLSearchParams({ action: 'resgatarProdutoGratuito', code, email: currentUser });
        const resposta = await fetchAPI(scriptURL, { method: 'POST', body });
        if (resposta.sucesso) await sincronizarComServidor();
        mostrarNotificacao(resposta.mensagem || 'Confira seus produtos.', resposta.sucesso ? 'sucesso' : 'erro');
    } catch { mostrarNotificacao('Não foi possível resgatar o produto.', 'erro'); }
    finally { botao.disabled = false; }
}

function handleAddToCart(code) {
    if (!currentUser) {
        redirectToLogin();
        return;
    }
    const produto = (window.produtos || []).find(p => p.code === code);
    if (!isProductActionAvailable(produto)) return;
    if (typeof window.adicionarAoCarrinho === 'function') {
        window.adicionarAoCarrinho(code);
    }
}

// A classificação é uma projeção independente. Nunca altera window.produtos ou currentCatalogHash.
const classificacaoLoja = { linhas: [], escolhas: [], revisao: '', iniciado: false };

// A categoria define a seção. Finalidade também permite usos adicionais por código.
const publicoCategoria = new Map([
    ['ALPHA','3'], ['BRAVO','1'], ['CHARLIE','2'], ['DELTA','4'],
    ['VIP_COM_SOFTWARES','vip'], ['VIP','elite'], ['ECHO','legado'], ['SOFTWARES','software']
]);
const rotulosUso = {
    '1':'Gamers', '2':'Escritórios', '3':'Uso doméstico', '4':'Arquitetura',
    vip:'Softwares Exclusivos + Benefícios Elite', elite:'Benefícios Elite', legado:'Legado', software:'Softwares', especializado:'Especializado'
};

const categoriasPorUso = new Map([...publicoCategoria].map(([cat,key]) => [key,cat]));
const ordemFiltros = new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
// Somente nomes e disponibilidade. Prévias nunca integram a lista de ofertas.
function usoCategoria(tipo,cat){
    if (tipo === 'VIP_COM_SOFTWARES' || cat?.toUpperCase() === 'VIP_COM_SOFTWARES') return 'vip';
    if (tipo === 'VIP') return 'elite';
    if (!cat) return;
    return publicoCategoria.get(cat.trim().toUpperCase()) || JSON.stringify([tipo,cat]);
}
function previaVip([tipo,cat]) {
    return ['VIP','VIP_COM_SOFTWARES'].includes(tipo) || cat.toUpperCase() === 'VIP_COM_SOFTWARES';
}
function previasAtuais() {
    const estado=classificacaoLoja;
    return (estado.previas || []).filter(p=>!previaVip(p) || (currentUser && estado.titular===currentUser));
}
function receberPrevias(dados,privado,atualizar=false) {
    if (!Array.isArray(dados) || !dados.every(p=>Array.isArray(p) && (p.length===4 ||
        (p.length===5 && p[4] && ['finalidade','capaCategoria','capaLinha'].every(k=>typeof p[4][k]==='string'&&p[4][k].length<=200))) &&
        p.slice(0,3).every(v=>typeof v==='string' && v.length<=100) && p[0] && p[1] && typeof p[3]==='boolean')) return;
    const estado=classificacaoLoja;
    const lista=privado && currentUser ? dados.slice() :
        dados.filter(p=>!previaVip(p)).concat(previasAtuais().filter(previaVip));
    lista.sort((a,b)=>ordemFiltros.compare(a[1],b[1]) || ordemFiltros.compare(a[2],b[2]));
    if(privado)estado.titular=currentUser;
    if (JSON.stringify(estado.previas)===JSON.stringify(lista)) return;
    estado.previas=lista;
    const grade=document.getElementById('product-grid');
    if (atualizar && estado.iniciado && grade) filtrarCards(grade);
}
function familiaOferta(code) {
    return String(code).replace(/__tempo_(?:\d+[dma]|v)$/,'');
}
function capaClassificacao(alvo,url,linha=false){
    const origem=typeof url==='string'&&/^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]{10,150}$/.test(url)?url:'';
    const anterior=alvo.querySelector('.capa-classificacao');
    if(anterior&&anterior.dataset.origem===origem)return;
    anterior?.remove();
    if(!origem)return;
    const img=document.createElement('img');
    img.className='capa-classificacao';
    img.dataset.origem=origem;
    img.alt='';
    img.decoding='async';
    img.referrerPolicy='no-referrer';
    img.onerror=()=>img.remove();
    img.src=origem+(linha?'=w100':'=w360');
    alvo.prepend(img);
}
function opcoesCatalogo() {
    const estado = classificacaoLoja;
    const porCodigo = new Map(estado.linhas.map(item => [item[0],item]));
    const usos = new Map();
    const ativos = new Set();
    const categorias = new Map(categoriasPorUso);
    const apresentacoes=new Map(),capasLinha=new Map();
    function registrar(tipo,cat,linha,dados){
        const chave=usoCategoria(tipo,cat);
        if(!dados||!chave)return;
        if(dados.finalidade||dados.capaCategoria)apresentacoes.set(chave,dados);
        if(dados.capaLinha)capasLinha.set(JSON.stringify([tipo,cat,linha]),dados.capaLinha);
    }
    for (const p of window.produtos || []) {
        const id = String(p.code ?? '').trim();
        if (!id || (!currentUser && (id === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(p.tipo))) || !String(p.nome || '').trim()) continue;
        if (p.categoria && p.tipo && (p.linha || !porCodigo.has(id))) {
            const anterior = porCodigo.get(id);
            const antigo = anterior?.[1] === p.categoria && anterior[2] === p.linha && anterior[3] === p.tipo ? anterior : null;
            porCodigo.set(id,[id,p.categoria,p.linha || '',p.tipo,antigo?.[4] || '',antigo?.[5] || '']);
        }
        const item = porCodigo.get(id);
        const publico = usoCategoria(p.tipo || item?.[3],p.categoria || item?.[1]);
        if (publico && !categorias.has(publico)) categorias.set(publico,p.categoria || item?.[1]);

        registrar(p.tipo,p.categoria,p.linha,p);
        const legado = publico === 'legado' && /^legad[ao]s?(?:\s+skull)?$/i.test((item?.[2] || '').trim());
        const chaves = publico ? [publico] : [];
        if ((legado || (p.finalidade && p.tipo==='SISTEMAS OPERACIONAIS')) && Array.isArray(p.filtro))
            chaves.push(...p.filtro.map(String).filter(k=>/^(?:[1-4]|AIO)$/.test(k)&&k!==publico));
        usos.set(id,chaves);
        if (!ofertaFutura(p)) ativos.add(id);
    }
    const atende = (id, chave) => {
        if (chave === 'todos') return true;
        const lista = usos.get(id);
        return !!lista && (lista.includes(chave) || (/^[1-4]$/.test(chave) && lista.includes('AIO')));
    };
    const previas=previasAtuais();
    for (const [tipo,cat,linha,,dados] of previas) {
        registrar(tipo,cat,linha,dados);
        const chave=usoCategoria(tipo,cat);
        if (!categorias.has(chave)) categorias.set(chave,cat);
    }
    const grupo=document.querySelector('.usos-opcoes');
    if (grupo) {
        const extras=new Map([...grupo.querySelectorAll('[data-extra]')].map(b=>[b.dataset.filterKey,b]));
        for (const [key,b] of extras) if (!categorias.has(key)) b.remove();
        for (const key of categorias.keys()) {
            if (categoriasPorUso.has(key) || extras.has(key)) continue;
            const b=document.createElement('button'), icone=document.createElement('i');
            b.type='button';
            b.className='filter-pill';
            b.dataset.extra='';
            b.dataset.filterKey=key;
            icone.className='fas fa-layer-group';
            icone.setAttribute('aria-hidden','true');
            b.append(icone);
            const [tipo] = JSON.parse(key);
            const setor = tipo === 'SOFTWARES' ? '.softwares-opcoes' :
                tipo === 'SISTEMAS OPERACIONAIS' ? '.categorias-base' : '.outras-opcoes';
            grupo.querySelector(setor).append(b);
        }
    }
    // Um catálogo antigo pode trazer os cards antes da classificação.
    // Não interpretar essa janela como ausência de todas as categorias.
    const aguardando = usos.size > 0 && !previas.length && ![...usos.values()].some(lista=>lista.length);
    const botoes = document.querySelectorAll('.filter-pill[data-filter-key]');
    let finalidade = document.querySelector('[data-filter-key].active')?.dataset.filterKey || 'todos';
    const guiaPublicos = document.getElementById('guia-publicos');
    const futuras=new Set(previas.filter(p=>!p[3]).map(p=>usoCategoria(p[0],p[1])));
    const disponiveis = [];
    for (const botao of botoes) {
        const chave = botao.dataset.filterKey;
        if (chave === 'todos') continue;
        const assinatura = chave === 'vip' || chave === 'elite';
        if (aguardando) {
            botao.hidden = !categoriasPorUso.has(chave) || assinatura;
            botao.disabled = false;
            botao.querySelector('em')?.remove();
            delete botao.dataset.rotulo;
            continue;
        }
        const ids = [...usos.keys()];
        // Uma oferta ECHO pode atender ao uso antes do lançamento da linha própria.
        const futura=futuras.has(chave) && !ids.some(id=>ativos.has(id) && atende(id,chave));
        const disponivel=ids.some(id=>atende(id,chave));
        // Uma prévia abre as informações da linha, sem criar oferta ou habilitar compra.
        botao.hidden = assinatura ? !currentUser :
            !futura && (!disponivel || (chave==='legado' && ids.every(id=>atende(id,chave))));
        botao.disabled = false;
        botao.toggleAttribute('data-sem-oferta', !disponivel);
        if (botao.hidden && chave === finalidade) {
            finalidade = 'todos';
            estado.escolhas = [];
        }
        if (botao.hidden) continue;
        const apresentacao=apresentacoes.get(chave);
        const finalidadeTexto=apresentacao?.finalidade;
        const titulo = !assinatura && finalidadeTexto &&
            !['DOMÉSTICO','EMPRESARIAL','ESPECIAL','GAMER','LEGADO','SOFTWARES'].includes(finalidadeTexto)
            ? finalidadeTexto : rotulosUso[chave] || categorias.get(chave);
        const categoria = categorias.get(chave);
        const legenda = !rotulosUso[chave] || chave === 'software' || assinatura ? '' : categoria;
        const linhasFuturas=previas.filter(p=>usoCategoria(p[0],p[1])===chave && p[2]);
        const detalhe=chave==='vip' ? 'Assinatura da plataforma inclusa' :
            chave==='elite' ? 'Só assinatura, sem softwares' :
            futura ? linhasFuturas.map(p=>p[2]).join(' · ') : '';
        const rotulo = titulo + legenda + detalhe + (futura ? ' • Em breve' : '');
        if (botao.dataset.rotulo !== rotulo) {
            botao.dataset.rotulo = rotulo;
            const texto = document.createElement('span');
            texto.textContent = titulo;
            if (legenda) {
                const sub = document.createElement('small');
                sub.textContent = legenda;
                texto.prepend(sub,' ');
            }
            if(detalhe){
                const linha=document.createElement('small');
                linha.textContent=detalhe;
                texto.append(' ',linha);
            }
            if(futura){
                const selo=document.createElement('em');
                selo.textContent='Em breve';
                texto.append(' ',selo);
            }
            botao.replaceChildren(botao.querySelector('i'),texto);
        }
        capaClassificacao(botao,apresentacao?.capaCategoria);
        if (filterExplanations[chave]) disponiveis.push([titulo,legenda,botao.querySelector('i').className,chave]);
    }
    if (grupo) {
        const elite = grupo.querySelector('.elite-opcoes');
        if (elite) elite.hidden = aguardando || !currentUser;
        // Contar cada família uma vez, mesmo quando ECHO atende a vários usos.
        for (const setor of grupo.querySelectorAll('.setor-loja')) {
            const chaves = new Set([...setor.querySelectorAll('button')].map(b=>b.dataset.filterKey));
            const familias = new Set();
            for (const [id,[principal]] of usos) if (chaves.has(principal)) familias.add(familiaOferta(id));
            const total = setor.querySelector('.setor-titulo small');
            const texto = aguardando ? '' : familias.size + (familias.size===1?' produto':' produtos');
            if (total.textContent !== texto) total.textContent = texto;
        }
        if (aguardando) grupo.setAttribute('aria-busy','true');
        else grupo.removeAttribute('aria-busy');
    }
    if (aguardando) {
        document.getElementById('painel-linhas').hidden = true;
        const limpar = document.querySelector('[data-filter-key="todos"]');
        limpar.classList.remove('active');
        limpar.hidden = true;
        return {porCodigo, aceita:()=>true};
    }
    const assinaturaGuia = JSON.stringify(disponiveis);
    if (guiaPublicos && estado.guia !== assinaturaGuia) {
        estado.guia = assinaturaGuia;
        guiaPublicos.replaceChildren(...disponiveis.map(([titulo,legenda,icone,chave]) => {
            const item = document.createElement('li');
            const simbolo = document.createElement('i');
            simbolo.className = icone;
            const texto = document.createElement('div');
            const nome = document.createElement('strong');
            nome.textContent = legenda ? legenda + ' · ' + titulo : titulo;
            texto.append(nome,document.createElement('br'),filterExplanations[chave][1]);
            item.append(simbolo,texto);
            return item;
        }));
    }
    const area = document.getElementById('caminho-catalogo');
    if (!area) return { porCodigo, aceita:id => atende(id,finalidade) };
    let pares = [...porCodigo.values()].filter(([id]) => usos.has(id) && atende(id,finalidade));
    const filtrando = finalidade !== 'todos';
    const painel = document.getElementById('painel-linhas');
    painel.hidden = !filtrando;
    const resumo = document.getElementById('resumo-elite');
    resumo.hidden = finalidade !== 'vip' && finalidade !== 'elite';
    if (!resumo.hidden) resumo.textContent = finalidade === 'vip'
        ? 'A assinatura Elite já está incluída no pacote pelo período escolhido.'
        : 'A assinatura avulsa dá acesso a preços Elite e permite baixar suas compras após 24 horas, sem incluir licenças de software.';
    for (const botao of botoes) {
        const ativo = filtrando && botao.dataset.filterKey === finalidade;
        botao.classList.toggle('active', ativo);
        if (botao.dataset.filterKey === 'todos') botao.hidden = !filtrando;
        else botao.setAttribute('aria-pressed', String(ativo));
    }
    if (estado.contexto !== finalidade) {
        estado.contexto = finalidade;
        displayFilterExplanation(finalidade);
    }
    // O público pode incluir ECHO. Cada opção preserva a combinação real do cadastro.
    const opcoes = new Map();
    if (filtrando) for (const [,cat,linha,tipo] of pares) {
        if (!linha) continue;
        opcoes.set(JSON.stringify([tipo,cat,linha]), {cat,linha});
    }
    const nomes = new Set([...opcoes.values()].map(o=>o.linha));
    const pendentes = filtrando ? previas.filter(([tipo,cat,linha])=>
        usoCategoria(tipo,cat)===finalidade && linha && !opcoes.has(JSON.stringify([tipo,cat,linha]))) : [];
    if (!opcoes.has(estado.escolhas[0])) estado.escolhas = [];
    const selecionada = estado.escolhas[0];
    const assinatura = JSON.stringify([finalidade,[...opcoes.keys()],pendentes,selecionada,[...capasLinha]]);
    if (area.dataset.selecao !== assinatura) {
        const foco = area.contains(document.activeElement) ? document.activeElement.dataset.valor : null;
        area.dataset.selecao = assinatura;
        area.hidden = !opcoes.size && !pendentes.length;
        const titulo = document.createElement('strong');
        titulo.textContent = opcoes.size + pendentes.length > 1 ? 'Linhas' : 'Linha';
        const itens = [titulo];
        for (const [chave,{cat,linha}] of [...opcoes].sort((a,b)=>ordemFiltros.compare(a[1].linha,b[1].linha))) {
            const b = document.createElement(opcoes.size>1?'button':'span');
            b.textContent = nomes.size<opcoes.size ? cat+' · '+linha : linha;
            if (opcoes.size>1) {
                b.type='button';
                b.className='filter-pill'+(selecionada===chave?' active':'');
                b.dataset.valor=chave;
                b.setAttribute('aria-pressed',String(selecionada===chave));
            }
            capaClassificacao(b,capasLinha.get(chave),true);
            itens.push(b);
        }
        for (const [,,linha,,dados] of pendentes) {
            const aviso=document.createElement('span');
            aviso.className='linha-futura';
            aviso.textContent=linha+' · Em breve';
            capaClassificacao(aviso,dados?.capaLinha,true);
            itens.push(aviso);
        }
        area.replaceChildren(...itens);
        if (foco) itens.find(b=>b.dataset.valor===foco)?.focus({preventScroll:true});
    }
    if (selecionada) pares=pares.filter(([,cat,linha,tipo])=>JSON.stringify([tipo,cat,linha])===selecionada);
    const faq = document.getElementById('faq-linha');
    const guia = document.getElementById('slogans-catalogo');
    const descricoes = new Map();
    for (const [,categoria,linha,,sc,sl] of pares) {
        if (sc || sl) descricoes.set(JSON.stringify([categoria,linha]), [categoria,linha,sc,sl]);
    }
    const textos = [...descricoes.values()].sort((a,b) => ordemFiltros.compare(a[0],b[0]) || ordemFiltros.compare(a[1],b[1]));
    const chave = JSON.stringify([finalidade,assinatura,textos]);
    if (faq && guia && estado.chaveFaq !== chave) {
        estado.chaveFaq = chave;
        faq.open = false;
        faq.hidden = !textos.length;
        const linha = textos[0]?.[1] || '';
        faq.querySelector('summary').textContent = textos.length === 1
            ? 'O que caracteriza a ' + (/^linha\s/i.test(linha) ? '' : 'linha ') + linha + '?' : 'Como as linhas se diferenciam?';
        guia.replaceChildren(...textos.map(([categoria,linha,sc,sl]) => {
            const bloco = document.createElement('div');
            for (const [titulo, frase] of [['Categoria ' + categoria,sc],[/^linha\s/i.test(linha) ? linha : 'Linha ' + linha,sl]]) {
                if (!frase) continue;
                const p = document.createElement('p');
                const nome = document.createElement('strong');
                nome.textContent = titulo;
                p.append(nome,frase);
                bloco.append(p);
            }
            return bloco;
        }));
    }
    const selecionados = selecionada ? new Set(pares.map(p => p[0])) : null;
    return { porCodigo, aceita:id => selecionados ? selecionados.has(id) : atende(id,finalidade) };
}
function baseClassificacao(produtos) {
    return JSON.stringify(produtos.map(p=>[p.code,p.tipo,p.categoria,p.linha]));
}
function classificacaoValida(dados) {
    return Array.isArray(dados) && dados.length > 0 && dados.every(p => Array.isArray(p) && [3,6].includes(p.length) &&
        p.every((v,i) => typeof v === 'string' && (i >= 4 || v.trim())));
}
function recuperarClassificacaoPublica(cache) {
    const salvo = cache.classificacao;
    if (!salvo || !cache.publicHash || salvo.hash !== cache.publicHash ||
        salvo.base !== baseClassificacao(cache.produtos) || !classificacaoValida(salvo.linhas)) return;
    classificacaoLoja.linhas = salvo.linhas;
}
async function carregarClassificacaoLoja({reutilizar=false}={}) {
    const estado = classificacaoLoja;
    const base = baseClassificacao(window.produtos || []);
    const conta = currentUser;
    const hash = currentCatalogHash;
    if (reutilizar && estado.base === base && estado.consultado && Date.now()-estado.consultado < 30000) return;
    if (estado.lendo || document.hidden || navigator.onLine === false) return;
    estado.lendo = true;
    try {
        let dados;
        try {
            const rows = await GvizClient.classificacao();
            if (!rows.length || rows.some(([rev]) => rev !== rows[0][0])) throw Error();
            dados = rows.map(([,str,meta]) => {
                const trio = JSON.parse(str);
                if (!Array.isArray(trio) || trio.length !== 3) throw Error();
                return meta ? trio.concat(JSON.parse(meta)) : trio;
            });
            if (!dados.every(p => [3,6].includes(p.length))) throw Error();
        } catch {
            if (estado.falha && Date.now() - estado.falha < 120000) return;
            estado.falha = Date.now();
            const r = await fetchAPI(scriptURL + '?action=getClassificacao',{signal:AbortSignal.timeout(8000)});
            dados = r?.linhas;
        }
        if (!classificacaoValida(dados) || conta !== currentUser || base !== baseClassificacao(window.produtos || [])) return;
        if (!conta && hash && hash === currentCatalogHash && window.produtos.some(p=>!p.categoria || !p.tipo)) {
            try {
                const cache = JSON.parse(localStorage.getItem(DATA_CACHE_KEY));
                if (cache?.user === 'guest' && cache.publicHash === hash && baseClassificacao(cache.produtos) === base) {
                    const ids = new Set(cache.produtos.map(p=>String(p.code)));
                    const linhas = dados.filter(p=>ids.has(p[0]) && !previaVip([p[3],p[1]]));
                    cache.classificacao = {hash,base,linhas};
                    localStorage.setItem(DATA_CACHE_KEY,JSON.stringify(cache));
                }
            } catch { /* A classificação também funciona sem armazenamento local. */ }
        }
        estado.base = base;
        estado.consultado = Date.now();
        const revisao = JSON.stringify(dados);
        if (estado.revisao === revisao) return;
        estado.revisao = revisao;
        estado.linhas = dados;
        const grid = document.getElementById('product-grid');
        if (grid) filtrarCards(grid);
    } catch { /* A vitrine segue disponível com a última classificação válida. */ }
    finally { estado.lendo = false; }
}
function prepararFiltrosCatalogo() {
    const area = document.getElementById('caminho-catalogo');
    if (!area || classificacaoLoja.iniciado) return;
    classificacaoLoja.iniciado = true;
    area.closest('section').addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        const marcado = document.querySelector('.usos-opcoes .active');
        if (marcado) {
            document.querySelector('[data-filter-key="todos"]').click();
            marcado.focus({preventScroll:true});
        }
    });
    // O atalho fixo não pode interceptar um toque nos filtros.
    const suporte = document.getElementById('telegram-fab');
    const painel = area.closest('.filters-pills-container');
    if (suporte && painel && window.IntersectionObserver) {
        let observador;
        const observarSobreposicao = () => {
            observador?.disconnect();
            const r = suporte.getBoundingClientRect();
            const margem = [-r.top, r.right - innerWidth, r.bottom - innerHeight, -r.left];
            observador = new IntersectionObserver(([entrada]) => {
                suporte.classList.toggle('sobre-filtros', entrada.isIntersecting);
            }, { rootMargin: margem.map(n => Math.round(n) + 'px').join(' ') });
            observador.observe(painel);
        };
        observarSobreposicao();
        window.addEventListener('resize', observarSobreposicao);
    }
    area.addEventListener('click', evento => {
        const botao = evento.target.closest('button[data-valor]');
        if (!botao) return;
        classificacaoLoja.escolhas = botao.getAttribute('aria-pressed')==='true' ? [] : [botao.dataset.valor];
        filtrarCards(document.getElementById('product-grid'));
        lastScrollTop = _getAppScrollTop();
        solicitarAtualizacaoPublica();
    });
}

const duracoesEscolhidas = new Map();
function ofertaFutura(p) {
    return p.disponibilidade ? p.disponibilidade !== 'Disponível' : /\bem\s+breve\b/i.test(p.versao || '');
}
function organizarOfertas(grade, aceita, classificacao) {
    const normal = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const cards = new Map([...grade.querySelectorAll('.product-card')].map(c => [c.dataset.id,c]));
    const familias = new Map(), visiveis = new Set();
    const base = p => familiaOferta(p.code);
    const precos = p => {
        if (!currentUser || ofertaFutura(p)) return Infinity;
        const valor = precoFinalProduto(p,isVIP);
        return Number.isFinite(valor) ? valor : Infinity;
    };
    for (const p of window.produtos || []) {
        const id = String(p.code);
        if (!cards.has(id) || !aceita(id)) continue;
        const chave = base(p);
        if (!familias.has(chave)) familias.set(chave,[]);
        familias.get(chave).push(p);
    }
    function mostrar(chave, lista) {
        lista.sort((a,b)=>precos(a)-precos(b));
        const p = lista.find(x => String(x.code) === duracoesEscolhidas.get(chave) && !ofertaFutura(x)) || lista[0];
        const id = String(p.code), card = cards.get(id);
        visiveis.add(id);
        const info = card.querySelector('.product-info');
        const antes = info.querySelector('.tempo-oferta');
        const assinatura = JSON.stringify([lista.map(x=>[x.code,x.tempo,precos(x),x.disponibilidade]),p.validade,p.origem]);
        if (antes?.dataset.estado === assinatura) {
            // Ao reexibir o card, o seletor ainda pode apontar para a última troca.
            const seletor = antes.querySelector('select');
            if (seletor && seletor.value !== id) seletor.value = id;
            return;
        }
        antes?.remove();
        if (!p.tempo) return;
        const label = document.createElement('label');
        label.className = 'tempo-oferta';
        label.dataset.estado = assinatura;
        if (lista.length > 1) {
            const titulo = document.createElement('span');
            titulo.textContent = 'Validade';
            label.append(titulo);
            const select = document.createElement('select');
            select.setAttribute('aria-label','Validade de ' + p.nome);
            for (const o of lista) {
                const opcao = new Option(o.tempo,o.code,false,o===p);
                opcao.disabled = ofertaFutura(o) || (!!currentUser && !Number.isFinite(precos(o)));
                if (ofertaFutura(o)) opcao.setAttribute('aria-label',o.tempo + ' · Em breve');
                select.add(opcao);
            }
            label.addEventListener('click', e => e.stopPropagation());
            select.onchange = () => {
                duracoesEscolhidas.set(chave,select.value);
                filtrarCards(grade);
                cards.get(select.value)?.querySelector('.tempo-oferta select')?.focus({preventScroll:true});
            };
            label.append(select);
        } else label.append('Validade ' + p.tempo);
        if (p.validade && !['VIP','VIP_COM_SOFTWARES'].includes(p.tipo) && id !== '360') {
            const nota = document.createElement('small');
            const data = new Date(p.validade);
            nota.textContent = (p.origem==='VIP'?'Elite':p.origem || 'Licença') + ' · ' + (isNaN(+data) ? p.validade : data.toLocaleDateString('pt-BR'));
            label.append(nota);
        }
        info.querySelector('.product-price-container').before(label);
    }
    for (const [k,lista] of familias) {
        if (new Set(lista.map(p=>normal(p.tempo))).size === lista.length) mostrar(k,lista);
        else lista.forEach(p=>mostrar(String(p.code),[p]));
    }
    const ordem = new Map();
    const itens = (window.produtos || []).filter(p=>cards.has(String(p.code)));
    for (const p of itens) if (!ordem.has(base(p))) ordem.set(base(p),ordem.size);
    itens.sort((a,b)=>ordem.get(base(a))-ordem.get(base(b)));
    let cursor = grade.querySelector('.product-card');
    for (const p of itens) {
        const card = cards.get(String(p.code));
        if (card !== cursor) grade.insertBefore(card,cursor);
        cursor = card.nextElementSibling;
    }
    return visiveis;
};
// ='ordersManager.js' - Gerenciador da aba "Meus Produtos"

// =================================================================================
// VARIÁVEIS GLOBAIS
// =================================================================================

// A variável `pedidosLocaisCache` não é mais necessária, pois os dados são
// carregados de forma definitiva na variável global `window.produtosComprados`.
let isSyncing = false; // Mantida para evitar renderizações múltiplas acidentais
let lastRenderedOrdersSignature = null;

// =================================================================================
// FUNÇÕES DE RENDERIZAÇÃO DA UI
// =================================================================================

function dataCompraLocal(valor) {
    const texto = String(valor || '').trim();
    const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})(?: |$)/);
    if (br) return br[1]+'/'+br[2]+'/'+br[3];
    const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (iso) return iso[3]+'/'+iso[2]+'/'+iso[1];
    const data = new Date(texto);
    return Number.isFinite(data.getTime()) ? data.toLocaleDateString('pt-BR', {timeZone:'America/Sao_Paulo'}) : 'Data indisponível';
}

function renderizarPedidos() {
    const pedidosList = document.getElementById('pedidos-list');
    if (!pedidosList || isSyncing) {
        return;
    }

    const pedidosTab = document.getElementById('pedidos');
    const pedidosAtuais = Array.isArray(window.produtosComprados) ? window.produtosComprados : [];
    const browserSupported = isDownloadBrowserSupported();
    if (lastRenderedOrdersSignature?.pedidos === pedidosAtuais &&
        lastRenderedOrdersSignature.browserSupported === browserSupported && pedidosList.childElementCount &&
        pedidosTab?.querySelector('.orders-info-card')) {
        return;
    }

    isSyncing = true;
    try {
    pedidosList.className = 'product-grid';

    // --- Card de informações posicionado acima da grade para não espremer quando houver 1-3 itens ---
    if (pedidosTab && !pedidosTab.querySelector('.orders-info-card')) {
        const infoCard = document.createElement('div');
        infoCard.className = 'orders-info-card';
        infoCard.innerHTML = `
            <div id="download-browser-warning" class="orders-browser-warning" role="alert" hidden>
                <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
                <div><strong>Use um navegador compatível para baixar</strong><span>${DOWNLOAD_BROWSER_WARNING}</span></div>
            </div>
            <p class="info-line">
                <i class="fas fa-exclamation-triangle icon-warning"></i>
                <span><strong>Regra de Acesso (24h):</strong> Para membros padrão, o botão de download fica disponível por <strong>24 horas</strong> após a compra. Guarde o arquivo em local seguro! Com acesso Elite ativo, você pode baixar seus produtos comprados sem limite de 24 horas. O prazo de uso da licença é independente.</span>
            </p>
            <p class="info-line">
                <i class="fas fa-desktop icon-tip"></i>
                <span><strong>Dica de Download:</strong> Toque em <strong>Download</strong> para abrir o arquivo. No Google Drive, toque em <strong>Download</strong> novamente. Para arquivos grandes, o Google pode pedir uma confirmação adicional.</span>
            </p>
            <div class="info-footer">
                <a href="#" class="manual-link"><i class="fas fa-book-open"></i> Dúvidas? Consulte o manual completo</a>
            </div>
        `;

        infoCard.querySelector('.manual-link').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const manualTabButton = document.querySelector('#menu-instructions, .header-nav-btn[data-tab="manual"]');
            if (manualTabButton) {
                manualTabButton.click();
            }
        });
        pedidosTab.insertBefore(infoCard, pedidosList);
    }

    const browserWarning = pedidosTab?.querySelector('#download-browser-warning');
    if (browserWarning) browserWarning.hidden = browserSupported;

    pedidosList.querySelector('.placeholder-message')?.remove();
    // Uma passagem, mantendo o primeiro VIP no topo e a ordem recebida da API.
    const itensParaExibir = [];
    const itensElite = new Map();
    for (const pedido of pedidosAtuais) {
        const dataFormatada = dataCompraLocal(pedido.data);
        for (const item of pedido.itens || []) {
            const vip = String(item.code) === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(item.tipo);
            const codigo = String(item.code).replace(/__tempo_(?:\d+[dma]|v)$/,'');
            if (vip && itensElite.has(codigo)) continue;
            const produto = {...item, dataCompra:pedido.data, numeroPedido:pedido.numero, dataFormatada};
            if (vip) itensElite.set(codigo,produto);
            else itensParaExibir.push(produto);
        }
    }
    itensParaExibir.unshift(...itensElite.values());

    if (itensParaExibir.length === 0) {
        const placeholder = document.createElement('div');
        placeholder.className = 'placeholder-message';
        placeholder.textContent = 'Você ainda não realizou nenhuma compra.';
        placeholder.style.gridColumn = '1 / -1';
        pedidosList.replaceChildren(placeholder);

        lastRenderedOrdersSignature = {browserSupported, pedidos: pedidosAtuais};
        return;
    }

    if (sincronizarCards(pedidosList, itensParaExibir, true)) refreshMobileProductFocus();
    lastRenderedOrdersSignature = {browserSupported, pedidos: pedidosAtuais};
    } finally { isSyncing = false; }
};
// =================================================================================
// CACHE DE DETALHES E FORMATAÇÃO
// =================================================================================

// Entradas e listas de imagens estáveis conservam sua identidade.
const detalhesCache = Object.create(null);

function formatarMoedaSegura(valor) {
    const numero = precoEmReais(valor) || 0;
    return numero.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Função para popular o cache de detalhes a partir dos dados já carregados.
// Esta função deve ser chamada em `core.js` após a chamada `getInitialStoreData`.
function popularDetalhesCache(produtosDaLoja, produtosComprados) {
    const vistos = new Set();
    function incluir(p) {
        if (typeof indiceGaleria !== 'undefined') p = indiceGaleria.visual(p);
        const code = String(p.code);
        if (vistos.has(code)) return;
        vistos.add(code);
        const anterior = detalhesCache[code];
        const descricao = p.descricao || 'Descrição não disponível.';
        const imagens = typeof MidiaLegion!=='undefined' ? MidiaLegion.lista(p) : [p.imagem, ...(p.imagensAdicionais || [])].filter(Boolean);
        const iguais = anterior && imagens.length === anterior.imagens.length &&
            imagens.every((url,i) => anterior.imagens[i] === url);
        if (!iguais || anterior.descricao !== descricao) {
            detalhesCache[code] = {descricao, imagens: iguais ? anterior.imagens : imagens};
        }
    }
    (produtosDaLoja || []).forEach(incluir);
    (produtosComprados || []).forEach(p => (p.itens || []).forEach(incluir));
    for (const code of Object.keys(detalhesCache)) if (!vistos.has(code)) delete detalhesCache[code];
}

// =================================================================================
// FUNCIONALIDADE PRINCIPAL DE DETALHES (SEM API CALLS)
// =================================================================================

function produtoParaDetalhes(code, comprado) {
    const id = String(code);
    if (!comprado) return (window.produtos || []).find(p => String(p.code) === id);
    for (const pedido of window.produtosComprados || []) {
        const item = pedido.itens?.find(p => String(p.code) === id);
        if (item) return {...item, numeroPedido: pedido.numero, dataCompra: pedido.data};
    }
}

function atualizarVisuaisAbertos() {
    const modal = document.getElementById('product-detail-modal');
    if (modal?.style.display === 'flex' && modal.dataset.code) {
        const comprado = modal.dataset.purchased === 'true';
        const produto = produtoParaDetalhes(modal.dataset.code, comprado);
        if (produto) abrirModalDetalhes(produto, comprado, true);
        else closeProductDetails();
    }
    const galeria = document.getElementById('image-viewer-modal');
    if (galeria?.style.display === 'block' && galeria.dataset.code) {
        const imagens = detalhesCache[galeria.dataset.code]?.imagens;
        if (!imagens?.length) closeImageViewer();
        else if (imagens !== window.currentProductImages) {
            const indice = imagens.indexOf(window.currentProductImages[window.currentImageIndex]);
            window.currentImageIndex = indice >= 0 ? indice : Math.min(window.currentImageIndex, imagens.length - 1);
            window.currentProductImages = imagens;
            atualizarImageViewer(null, true);
        }
    }
}

function openProductDetails(code, source = 'loja') {
    const isPurchased = source === 'pedido' || source === 'pedidos';
    const produto = produtoParaDetalhes(code,isPurchased);
    
    if (!produto) {
        console.error(`❌ Produto ${code} não encontrado nos dados locais.`);
        mostrarNotificacao('Erro ao carregar detalhes do produto.', 'erro');
        return;
    }

    abrirModalDetalhes(produto, isPurchased);
    solicitarAtualizacaoPublica();
}

function abrirModalDetalhes(produto, isPurchased, atualizando = false) {
    if (typeof indiceGaleria !== 'undefined') produto = indiceGaleria.visual(produto);
    if (typeof MidiaLegion!=='undefined') produto={...produto,imagem:MidiaLegion.lista(produto)[0]};
    const modal = document.getElementById('product-detail-modal');
    const modalTitle = document.getElementById('product-detail-title');
    const modalDescription = document.getElementById('product-detail-description');
    const originalPrice = document.getElementById('product-detail-original-price');
    const currentPrice = document.getElementById('product-detail-current-price');
    const metadata = document.getElementById('product-metadata');
    const addToCartBtn = document.getElementById('add-to-cart-detail');
    const productImage = document.getElementById('product-detail-image');
    const productBackground = document.getElementById('product-detail-background');
    
    if (!modal || !modalTitle || !modalDescription || !addToCartBtn || !productImage || !productBackground) {
        console.error("Elementos do modal de detalhes não encontrados");
        return;
    }

    const anterior = atualizando ? modal._campos : null;
    const itemInCart = typeof cart !== 'undefined' && cart.some(item => item.code === produto.code);
    const campos = {
        nome: produto.nome, imagem: produto.imagem,
        descricao: detalhesCache[produto.code]?.descricao || 'Detalhes não disponíveis.',
        meta: JSON.stringify(isPurchased ? [produto.dataCompra, produto.numeroPedido] : [produto.data, produto.versao, produto.tempo]),
        preco: JSON.stringify([isVIP, produto.valorAvulso, produto.valorAssinante, produto.valorPromocao, produto.temPromocao]),
        acao: JSON.stringify([itemInCart, isPurchased, isProductActionAvailable(produto), precoFinalProduto(produto, isVIP) === 0])
    };
    const mudou = campo => !anterior || anterior[campo] !== campos[campo];
    if (mudou('nome')) {
        modalTitle.textContent = produto.nome;
        productImage.alt = produto.nome;
    }
    if (mudou('imagem')) {
        const original = produto.imagem || CAPA_INDISPONIVEL;
        // Usar a URL exata da capa já decodificada, inclusive a versão do SW.
        const integral = imagemIntegral(original);
        const capa = capaEmUso(original,true) || integral;
        const atual = new URL(productImage.currentSrc || location.href);
        atual.searchParams.delete('__skimg');
        const manterOriginal = productImage.dataset.original === original &&
            productImage.complete && productImage.naturalWidth && productImage.src === productImage.currentSrc &&
            atual.href === integral;
        productImage.dataset.original = original;
        for (const img of [productImage, productBackground]) {
            if (img === productImage && manterOriginal) continue;
            const src = capa;
            img.referrerPolicy='no-referrer';
            img.decoding = 'async';
            if (img.src === src && img.complete && img.naturalWidth) continue;
            img.dataset.fallbackApplied = '';
            img.fetchPriority = 'high';
            img.parentElement.setAttribute('aria-busy','true');
            img.onload = () => img.parentElement.removeAttribute('aria-busy');
            img.onerror = () => handleImageFallback(img, original);
            img.src = src;
            if (img.complete && img.naturalWidth) img.parentElement.removeAttribute('aria-busy');
        }
        if (manterOriginal) {
            modal._selecaoImagem = null;
            productImage._ampliando = false;
        } else ampliarDetalhe(modal,productImage,original);
    }
    if (mudou('descricao')) formatProductDescription(campos.descricao, modalDescription);
    if (mudou('meta')) setupProductMetadata(produto, metadata, isPurchased);
    if (isPurchased && mudou('acao')) {
        originalPrice.style.display = 'none';
        currentPrice.textContent = 'Produto adquirido';
        currentPrice.classList.remove('vip-price');
        addToCartBtn.style.display = 'none';
        addToCartBtn.disabled = true;
        addToCartBtn.onclick = null;
        addToCartBtn.setAttribute('aria-hidden', 'true');
    } else if (!isPurchased) {
        if (mudou('preco')) setupProductPricing(produto, originalPrice, currentPrice);
        if (mudou('acao')) setupAddToCartButton(produto, addToCartBtn, itemInCart);
    }
    modal._campos = campos;
    if (atualizando) return;
    modal.dataset.code = produto.code;
    modal.dataset.purchased = String(isPurchased);
    modal.style.display = 'flex';
    document.body.classList.add('no-scroll');
}

// =================================================================================
// GALERIA DE IMAGENS (LENDO DO CACHE)
// =================================================================================

function abrirGaleriaUnificada(code, imageIndex = 0, consultar = true) {
    // As imagens agora vêm DIRETAMENTE do cache populado na carga inicial.
    const imagensDoProduto = detalhesCache[code]?.imagens || [];
    
    if (!imagensDoProduto || imagensDoProduto.length === 0) {
        mostrarNotificacao("Nenhuma imagem disponível para este produto.", "erro");
        return;
    }
    
    window.currentProductImages = imagensDoProduto;
    window.currentImageIndex = imageIndex >= 0 && imageIndex < imagensDoProduto.length ? imageIndex : 0;
    
    const imageViewerModal = document.getElementById('image-viewer-modal');
    if (imageViewerModal) {
        if (imageViewerModal.dataset.code !== String(code)) {
            document.getElementById('viewer-main-image')?.removeAttribute('src');
        }
        const abrindo = imageViewerModal.style.display !== 'block';
        if (abrindo) imageViewerModal._retorno = document.activeElement;
        imageViewerModal.dataset.code = code;
        imageViewerModal.style.display = 'block';
        document.body.classList.add('no-scroll');
        atualizarImageViewer();
        if (abrindo) imageViewerModal.querySelector('.close-image-viewer')?.focus({preventScroll:true});
        if (consultar) solicitarAtualizacaoPublica();
    }
}

// =================================================================================
// FUNÇÕES RESTAURADAS: CONTROLES DA GALERIA DE IMAGENS
// =================================================================================

let lastGallerySignature = null;

function podePrepararOriginal() {
    return !document.hidden && navigator.onLine && navigator.serviceWorker?.controller &&
        navigator.connection?.type!=='cellular' && !['economia','lenta'].includes(alcanceCapas()) &&
        document.getElementById('pix-modal')?.style.display!=='flex';
}

// Uma única vizinha por seleção. Não reiniciar a espera ao entrar na seta.
function prepararVizinha(modal, imagem, passo, espera = 300) {
    const indice = window.currentImageIndex;
    const lista = window.currentProductImages;
    const proxima = lista?.[indice+passo];
    if (!passo || !proxima || proxima===imagem._origem) return;
    const src = imagemIntegral(proxima);
    if (modal._filaFotos?.itens.length || src===proxima || modal._vizinha || modal._alvoVizinha===src) return;
    clearTimeout(modal._esperaVizinha);
    modal._alvoVizinha = src;
    const selecao = modal._selecaoImagem;
    const cancelada = ()=>modal._alvoVizinha!==src || modal._selecaoImagem!==selecao || modal.style.display!=='block' ||
            window.currentProductImages!==lista || window.currentImageIndex!==indice ||
            !podePrepararOriginal();
    modal._esperaVizinha = setTimeout(async()=>{
        if (cancelada() || modal._vizinha) return;
        try {
            if (await caches.match(src,{cacheName:'skull-store-images-persistent-v1'}) || cancelada() || modal._vizinha) return;
        } catch { return; }
        const foto = new Image();
        foto.referrerPolicy='no-referrer';
        foto.fetchPriority='low';
        foto.decoding='async';
        modal._vizinha = foto;
        foto._inicioCarga=Date.now();
        foto.src = src;
        try {
            foto._decodificacao = foto.decode();
            await foto._decodificacao;
        }
        catch { if (modal._vizinha===foto) modal._vizinha=null; }
    },espera);
}

const miniaturasProximas = new Set();
const miniaturasEmCarga = new Set();
function distribuirMiniaturas() {
    const barra = document.getElementById('image-thumbnails');
    if (document.getElementById('image-viewer-modal')?.style.display!=='block') return;
    const indice = window.currentImageIndex;
    const destino = barra.firstElementChild?.children[barra._prioridade ?? indice];
    const rede = alcanceCapas();
    const limite = rede==='completa' ? 4 : rede==='movel' ? 3 : 2;
    // Uma vaga de urgência permite saltar para uma foto fora da faixa em carga.
    while (miniaturasEmCarga.size <= limite) {
        let proxima = destino && !destino.hasAttribute('src') ? destino : null;
        if (!proxima) {
            if (miniaturasEmCarga.size >= limite) return;
            let distancia = Infinity;
            for (const item of miniaturasProximas) {
                if (!item.isConnected || item.hasAttribute('src')) {
                    miniaturasProximas.delete(item);
                    continue;
                }
                const d = Math.abs(Number(item.dataset.index)-indice);
                if (d < distancia) { distancia=d; proxima=item; }
            }
        }
        if (!proxima) return;
        miniaturasProximas.delete(proxima);
        faixaGaleria?.unobserve(proxima);
        miniaturasEmCarga.add(proxima);
        const liberar = () => {
            proxima.removeEventListener('load',liberar);
            proxima.removeEventListener('error',liberar);
            if (miniaturasEmCarga.delete(proxima)) distribuirMiniaturas();
        };
        proxima.addEventListener('load',liberar);
        proxima.addEventListener('error',liberar);
        proxima.fetchPriority = proxima===destino ? 'auto' : 'low';
        proxima.src=proxima._fonte;
    }
}

const faixaGaleria = typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
        if (isIntersecting && target.isConnected && !target.hasAttribute('src')) miniaturasProximas.add(target);
        else miniaturasProximas.delete(target);
    }
    distribuirMiniaturas();
},{root:document.getElementById('image-thumbnails'),rootMargin:'0px 160px'}) : null;

// O índice pedido acumula gestos. A faixa só acompanha a foto exibida.
function refletirFotoExibida(indice, rolar = true) {
    const faixa = document.getElementById('image-thumbnails');
    const miniatura = faixa.firstElementChild?.children[indice];
    if (!miniatura) return;
    // Medir antes de alterar as classes. A miniatura ativa cresce 5% por lado.
    let deslocar = false;
    if (rolar && faixa.scrollWidth > faixa.clientWidth) {
        const limites = faixa.getBoundingClientRect();
        const posicao = miniatura.getBoundingClientRect();
        const margem = miniatura.classList.contains('active') ? 0 : posicao.width * 0.05;
        deslocar = posicao.left-margem < limites.left || posicao.right+margem > limites.right;
    }
    const contador = document.getElementById('image-counter');
    const texto = `${indice + 1} / ${window.currentProductImages.length}`;
    if (contador.textContent !== texto) contador.textContent = texto;
    const anterior = faixa.querySelector('.image-thumbnail.active');
    if (anterior !== miniatura) {
        anterior?.removeAttribute('aria-current');
        anterior?.classList.remove('active');
        miniatura.setAttribute('aria-current','true');
        miniatura.classList.add('active');
    }
    if (deslocar || (rolar && faixa.scrollWidth>faixa.clientWidth))
        miniatura.scrollIntoView({behavior:deslocar || matchMedia('(prefers-reduced-motion:reduce)').matches || pressaoGaleria ? 'instant':'smooth',block:'nearest',inline:'center'});
}

// Uma falha definitiva vale só para a sessão aberta. Não alterar o catálogo.
function descartarFotoInvalida(original) {
    const modal=document.getElementById('image-viewer-modal');
    if (modal?.style.display!=='block' || !navigator.onLine || !MidiaLegion.alternativas(original,1600).length) return false;
    const fotos=window.currentProductImages;
    const i=fotos.indexOf(original);
    if (i<0) return false;
    cancelarFilaFotos(modal);
    window.currentProductImages=fotos.filter(url=>url!==original);
    window.currentImageIndex=Math.max(0,Math.min(i,window.currentProductImages.length-1));
    atualizarImageViewer();
    return true;
}

function atualizarImageViewer(direcao = null, atualizando = false) {
    const mainImage = document.getElementById('viewer-main-image');
    const imageCounter = document.getElementById('image-counter');
    const thumbnailsContainer = document.getElementById('image-thumbnails');

    if (!mainImage || !imageCounter || !thumbnailsContainer) return;

    const images = window.currentProductImages || [];
    const currentIndex = window.currentImageIndex || 0;

    const dialogo=document.getElementById('image-viewer-modal');
    dialogo.classList.toggle('sem-fotos',!images.length);
    dialogo.classList.toggle('foto-unica',images.length===1);
    if (!images.length) {
        mainImage.removeAttribute('src');
        imageCounter.textContent='Nenhuma imagem disponível';
        for (const thumb of thumbnailsContainer.querySelectorAll('.image-thumbnail')) {
            faixaGaleria?.unobserve(thumb);
            miniaturasProximas.delete(thumb);
            miniaturasEmCarga.delete(thumb);
        }
        thumbnailsContainer.replaceChildren();
        lastGallerySignature=null;
        return;
    }
    const gallerySignature = direcao ? lastGallerySignature : JSON.stringify(images);
    if (gallerySignature !== lastGallerySignature || !thumbnailsContainer.querySelector('.image-thumbnail')) {
        lastGallerySignature = gallerySignature;
        let wrapper = thumbnailsContainer.querySelector('.thumbnails-center-wrapper');
        if (!wrapper) {
            wrapper = document.createElement('div');
            wrapper.className = 'thumbnails-center-wrapper';
            thumbnailsContainer.replaceChildren(wrapper);
        }
        const existentes = new Map();
        for (const thumb of wrapper.children) {
            if (!existentes.has(thumb._origem)) existentes.set(thumb._origem, []);
            existentes.get(thumb._origem).push(thumb);
        }
        const ordem = images.map(src => existentes.get(src)?.shift());
        for (const restantes of existentes.values()) restantes.forEach(el => {
            faixaGaleria?.unobserve(el);
            miniaturasProximas.delete(el);
            miniaturasEmCarga.delete(el);
            el.remove();
        });
        // Uma única leitura das capas para toda a montagem, sem reter o índice.
        const capas = new Map();
        if (ordem.some(thumb => !thumb)) {
            for (const img of document.querySelectorAll('#product-grid .product-img[src],#pedidos-list .product-img[src]')) {
                const src = fonteCapa(img,true);
                if (src && (img.complete || !capas.has(img.dataset.original))) capas.set(img.dataset.original,src);
            }
        }
        images.forEach((src, idx) => {
            let thumb = ordem[idx];
            if (!thumb) {
                thumb = document.createElement('img');
                thumb._origem = src;
                thumb.className = 'image-thumbnail';
                thumb.decoding = 'async';
                thumb.referrerPolicy='no-referrer';
                thumb.draggable=false;
                thumb.width = thumb.height = 80;
                thumb.tabIndex=0;
                thumb.setAttribute('role','button');
                thumb.onkeydown=e=>{
                    if (e.key==='Enter' || e.key===' ') { e.preventDefault(); thumb.click(); }
                };
                thumb.loading = 'eager';
                thumb.dataset.original = src;
                thumb.onerror = () => handleImageFallback(thumb, src);
                thumb._fonte = capas.get(src) || MidiaLegion.pronta(src) || getOptimizedImageUrl(src, larguraDaPrevia(thumb.width,true));
                if (faixaGaleria) faixaGaleria.observe(thumb);
                else miniaturasProximas.add(thumb);
                thumb.onclick = function() {
                    const alvo = Number(this.dataset.index);
                    if (alvo === window.currentImageIndex) { cancelarFilaFotos(document.getElementById('image-viewer-modal')); return; }
                    const dir = alvo > window.currentImageIndex ? 'next' : 'prev';
                    window.currentImageIndex = alvo;
                    atualizarImageViewer(dir);
                };
            }
            if (thumb.dataset.index !== String(idx)) {
                thumb.dataset.index = idx;
                thumb.alt = 'Miniatura ' + (idx + 1);
                thumb.setAttribute('aria-label','Exibir imagem '+(idx+1));
            }
            if (wrapper.children[idx] !== thumb) wrapper.insertBefore(thumb, wrapper.children[idx] || null);
        });
    }

    const original = images[currentIndex];
    const modal = document.getElementById('image-viewer-modal');
    if (modal._filaFotos?.lista!==images) cancelarFilaFotos(modal);
    thumbnailsContainer._prioridade = currentIndex;
    if (!direcao) {
        const ativa = atualizando && thumbnailsContainer.querySelector('.image-thumbnail.active');
        refletirFotoExibida(ativa ? Number(ativa.dataset.index) : currentIndex,!atualizando);
    }
    if (original && (!atualizando || mainImage._origem !== original)) {
        cancelarFilaFotos(modal);
        modal._zoom?.reset();
        mainImage._revalidarApos = direcao ? performance.now()+250 : 0;
        const full = imagemIntegral(original);
        clearTimeout(modal._esperaVizinha);
        modal._alvoVizinha = null;
        if (!direcao) modal._vizinha = null;
        modal._selecaoImagem = null;
        mainImage._ampliando = false;
        mainImage._origem = original;
        mainImage.referrerPolicy='no-referrer';
        mainImage.draggable=false;
        mainImage.decoding = 'async';
        mainImage.fetchPriority = 'high';
        mainImage.dataset.fallbackApplied = '';
        mainImage.onerror = () => {
            if (mainImage._ampliando) return;
            if (mainImage.src===MidiaLegion.alternativas(original,1600).at(-1) && descartarFotoInvalida(original)) return;
            handleImageFallback(mainImage,original);
        };
        if (modal._vizinha?.src!==full) modal._vizinha=null;
        const atual = new URL(mainImage.src || location.href);
        atual.searchParams.delete('__skimg');
        const painel = mainImage.parentElement;
        painel.removeAttribute('aria-busy');
        let pendente = Boolean(direcao || atualizando);
        const confirmar = () => {
            if (!pendente || modal.style.display!=='block' ||
                window.currentProductImages[window.currentImageIndex]!==original) return;
            pendente = false;
            refletirFotoExibida(window.currentImageIndex);
        };
        mainImage.onload = () => {
            if (mainImage._ampliando || modal.style.display!=='block' ||
                window.currentProductImages[window.currentImageIndex]!==original) return;
            painel.removeAttribute('aria-busy');
            confirmar();
            modal._ultimaExibicao=performance.now();
            if (modal._filaFotos?.itens.length) {
                processarFilaFotos(modal);
            } else if (mainImage.src!==CAPA_INDISPONIVEL && !modal._alvoVizinha)
                prepararVizinha(modal,mainImage,direcao==='prev'?-1:1,!direcao ? 150 : 300);
        };
        if (full !== original && atual.href !== full) {
            // Trocar a foto em um único quadro, sem limpar a área entre seleções.
            painel.setAttribute('aria-busy','true');
            if (!direcao || MidiaLegion.pronta(original)) {
                const capa = capaEmUso(original) || MidiaLegion.pronta(original);
                if (capa) mainImage.src = capa;
                else {
                    mainImage.removeAttribute('src');
                    MidiaLegion.previa(original)?.then(url=>{
                        if (url && mainImage._ampliando && mainImage._origem===original && modal.style.display==='block') mainImage.src=url;
                    });
                }
            }
            ampliarDetalhe(modal,mainImage,original,confirmar);
            if (!direcao && mainImage.hasAttribute('src') && !atualizando)
                prepararVizinha(modal,mainImage,1,60);
        } else if (atual.href !== full || !mainImage.naturalWidth) mainImage.src = full;
        else if (mainImage.complete) mainImage.onload();
    }
    queueMicrotask(distribuirMiniaturas);

}

// Um comando manual é preservado. Apenas as repetições da pressão contínua
// podem ser descartadas ao soltar ou inverter o sentido.
let pressaoGaleria = null;
function pararPressaoGaleria() {
    const atual=pressaoGaleria;
    if (!atual) return;
    pressaoGaleria=null;
    clearTimeout(atual.timer);
    const fila=atual.modal._filaFotos;
    if (!fila) return;
    const primeiro=fila.itens.findIndex(item=>item.pressao===atual);
    if (primeiro===0) {
        cancelarFilaFotos(atual.modal);
        atual.modal.dispatchEvent(new Event('galeria-estabilizada'));
    }
    else if (primeiro>0) fila.itens.splice(primeiro);
}

function continuarPressaoGaleria(atual) {
    if (!atual || atual!==pressaoGaleria || !atual.repetindo) return;
    const {modal,lista,passo}=atual;
    if (document.hidden || modal.style.display!=='block' || lista!==window.currentProductImages)
        return pararPressaoGaleria();
    const limite=Math.min(lista.length-1,['economia','lenta'].includes(alcanceCapas()) ? 1 : 2);
    for (let i=modal._filaFotos?.itens.length || 0;i<limite;i++) navegarImagens(passo,atual);
}

function iniciarPressaoGaleria(passo,controle) {
    pararPressaoGaleria();
    const modal=document.getElementById('image-viewer-modal');
    const lista=window.currentProductImages;
    if (modal?.style.display!=='block' || !lista || lista.length<2) return;
    navegarImagens(passo);
    const atual=pressaoGaleria={modal,lista,passo,controle,inicio:performance.now()};
    atual.timer=setTimeout(()=>{
        if (pressaoGaleria!==atual) return;
        // Consumir só a vizinha já preparada ou em trânsito. Não pedir
        // outro arquivo até confirmar a pressão contínua.
        const alvo=lista[window.currentImageIndex+passo];
        if (!modal._filaFotos?.itens.length && alvo && modal._vizinha?.src===imagemIntegral(alvo))
            navegarImagens(passo,atual);
        atual.timer=setTimeout(()=>{
            atual.repetindo=true;
            continuarPressaoGaleria(atual);
        },Math.max(0,atual.inicio+230-performance.now()));
    },160);
}

function cancelarFilaFotos(modal) {
    if (pressaoGaleria?.modal===modal) {
        clearTimeout(pressaoGaleria.timer);
        pressaoGaleria=null;
    }
    const fila = modal._filaFotos;
    if (!fila) return;
    clearTimeout(fila.ritmo);
    cancelAnimationFrame(fila.quadro);
    fila.itens.length = 0;
    modal._filaFotos = null;
}

// Baixar em paralelo somente os destinos já pedidos. Apenas o primeiro item
// pode alterar a tela, mesmo se as respostas chegarem em ordem inversa.
function processarFilaFotos(modal) {
    const fila = modal._filaFotos;
    if (!fila?.itens.length || modal.style.display!=='block') return;
    if (fila.lista!==window.currentProductImages) return cancelarFilaFotos(modal);
    const principal = document.getElementById('viewer-main-image');
    const limite = ['economia','lenta'].includes(alcanceCapas()) ? 2 : 3;
    for (const item of fila.itens.slice(0,limite)) {
        if (item.foto) continue;
        const pronta = modal._vizinha?.src===item.src ? modal._vizinha : null;
        const foto = item.foto = pronta || new Image();
        item.inicioCarga = foto._inicioCarga || Date.now();
        if (pronta) modal._vizinha=null;
        foto.decoding='async';
        foto.referrerPolicy='no-referrer';
        foto.fetchPriority='high';
        if (!pronta) foto.src=item.src;
        item.pronta=(foto._decodificacao || foto.decode()).then(()=>foto.src,()=>MidiaLegion.recuperar(fila.lista[item.indice],()=>modal._filaFotos===fila));
    }
    if (fila.ocupada || principal._ampliando || !principal.complete) return;
    fila.ocupada=true;
    const item=fila.itens[0];
    item.pronta.then(src=>{
        if (modal._filaFotos!==fila) return;
        if (!src) {
            if (descartarFotoInvalida(fila.lista[item.indice])) return;
            cancelarFilaFotos(modal);
            return;
        }
        const exibir=(agora)=>{
            if (modal._filaFotos!==fila || modal.style.display!=='block' ||
                window.currentProductImages!==fila.lista) return;
            // Dar tempo de pintura a cada foto, sem acumular temporizadores por gesto.
            const intervalo=item.pressao ? 100 : 32;
            if (agora - (modal._ultimaExibicao ?? -Infinity) < intervalo) {
                fila.quadro=requestAnimationFrame(exibir);
                return;
            }
            modal._ultimaExibicao=agora;
            fila.itens.shift();
            window.currentImageIndex=item.indice;
            modal._zoom?.reset();
            principal._origem=fila.lista[item.indice];
            principal._preparada=src;
            principal._inicioCarga=item.inicioCarga;
            principal._revalidarApos=performance.now()+250;
            principal.onerror=()=>handleImageFallback(principal,principal._origem);
            principal.onload=()=>processarFilaFotos(modal);
            principal.src=src;
            const faixa=document.getElementById('image-thumbnails');
            faixa._prioridade=item.indice;
            distribuirMiniaturas();
            refletirFotoExibida(item.indice);
            fila.ocupada=false;
            continuarPressaoGaleria(pressaoGaleria);
            if (fila.itens.length) processarFilaFotos(modal);
            else if (src!==CAPA_INDISPONIVEL && !item.pressao) {
                // Sobrepor o preparo à espera pela repetição. Agrupar os
                // primeiros 60 ms para não antecipar durante cliques rápidos.
                const atraso=pressaoGaleria?.passo===item.passo
                    ? Math.max(0,pressaoGaleria.inicio+60-performance.now()) : 100;
                prepararVizinha(modal,principal,item.passo,atraso);
            }
        };
        const espera=item.pressao ? (modal._ultimaExibicao || 0)+95-performance.now() : 0;
        if (espera>0) fila.ritmo=setTimeout(()=>{fila.quadro=requestAnimationFrame(exibir);},espera);
        else fila.quadro=requestAnimationFrame(exibir);
    });
}

function navegarImagens(direcao,pressao=null) {
    if (!pressao) pararPressaoGaleria();
    const lista=window.currentProductImages;
    const modal=document.getElementById('image-viewer-modal');
    if (!lista || lista.length<=1 || modal?.style.display!=='block') return;
    if (modal._filaFotos?.lista!==lista) cancelarFilaFotos(modal);
    const principal=document.getElementById('viewer-main-image');
    principal._revalidarApos=performance.now()+250;
    const fila=modal._filaFotos ||= {lista,itens:[]};
    const ultimo=fila.itens.at(-1)?.indice ?? window.currentImageIndex;
    const indice=(ultimo+direcao+lista.length)%lista.length;
    clearTimeout(modal._esperaVizinha);
    modal._alvoVizinha=null;
    fila.itens.push({indice,pressao,passo:direcao,src:imagemIntegral(lista[indice])});
    processarFilaFotos(modal);
}

function closeImageViewer() {
    const imageViewerModal = document.getElementById('image-viewer-modal');
    if (imageViewerModal) {
        cancelarFilaFotos(imageViewerModal);
        clearTimeout(imageViewerModal._esperaVizinha);
        imageViewerModal._alvoVizinha = null;
        imageViewerModal._vizinha = null;
        imageViewerModal._selecaoImagem = null;
        imageViewerModal._zoom?.reset();
        imageViewerModal.style.display = 'none';
        imageViewerModal._retorno?.focus?.({preventScroll:true});
        imageViewerModal._retorno = null;
    }
    if (document.getElementById('product-detail-modal')?.style.display !== 'flex')
        document.body.classList.remove('no-scroll');
    window.currentImageIndex = 0;
}

// =================================================================================
// FUNÇÕES RESTAURADAS: MANIPULADORES DE EVENTOS DA GALERIA
// =================================================================================

// A ampliação usa a foto já decodificada. Os deslocamentos são em pixels da tela.
function prepararZoomGaleria(modal) {
    const area = modal.querySelector('.main-image-viewer');
    const foto = area?.querySelector('img');
    const barra = modal.querySelector('.zoom-foto');
    if (!foto || !barra || modal._zoom) return;
    const [menos, nivel, mais] = barra.querySelectorAll('button');
    const pontos = new Map();
    let escala = 1, x = 0, y = 0, toque = null;
    function aplicar(valor, dx = 0, dy = 0, foco = null) {
        const nova = Math.max(1, Math.min(5, valor));
        if (nova > 1 && !foto.naturalWidth) return;
        const r = area.getBoundingClientRect();
        const ajuste = Math.min(1, r.width / foto.naturalWidth, r.height / foto.naturalHeight);
        const limiteX = Math.max(0, (foto.naturalWidth * ajuste * nova - r.width) / 2);
        const limiteY = Math.max(0, (foto.naturalHeight * ajuste * nova - r.height) / 2);
        const ax = foco ? foco.x - r.left - r.width / 2 : 0;
        const ay = foco ? foco.y - r.top - r.height / 2 : 0;
        x = Math.max(-limiteX, Math.min(limiteX, ax + (x - ax) * nova / escala + dx));
        y = Math.max(-limiteY, Math.min(limiteY, ay + (y - ay) * nova / escala + dy));
        escala = nova;
        foto.style.transform = escala === 1 ? '' : 'translate('+x+'px,'+y+'px) scale('+escala+')';
        area.classList.toggle('ampliada', escala > 1);
        const texto = Math.round(escala * 100) + '%';
        if (nivel.textContent !== texto) nivel.textContent = texto;
        menos.disabled = escala === 1;
        mais.disabled = escala === 5;
    }
    const passo = delta => aplicar(delta ? escala + delta * .5 : 1);
    barra.addEventListener('click', e => {
        const b = e.target.closest('[data-zoom]');
        if (b) {
            passo(Number(b.dataset.zoom));
            if (b.disabled) nivel.focus({preventScroll:true});
        }
    });
    const posicao = e => ({x:e.clientX, y:e.clientY});
    const distancia = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
    const centro = (a,b) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    const alternar = p => aplicar(escala > 1 ? 1 : 2.5, 0, 0, p);
    area.addEventListener('pointerdown', e => {
        if (e.button !== 0 || pontos.size >= 2) return;
        const p = posicao(e);
        pontos.set(e.pointerId, p);
        if (e.isTrusted) e.target.setPointerCapture(e.pointerId);
        if (pontos.size === 2) toque = null;
        else if (e.pointerType === 'touch') {
            const agora = performance.now();
            if (toque && agora-toque.hora < 300 && distancia(toque,p) < 28) {
                alternar(p);
                toque = null;
            } else toque = {...p,hora:agora};
        }
    });
    area.addEventListener('dblclick', e => {
        if (e.pointerType !== 'touch' && !e.sourceCapabilities?.firesTouchEvents) alternar(posicao(e));
    });
    area.addEventListener('pointermove', e => {
        const antes = pontos.get(e.pointerId);
        if (!antes) return;
        const p = posicao(e);
        pontos.set(e.pointerId,p);
        if (toque && distancia(toque,p)>10) toque = null;
        if (pontos.size === 2) {
            const outro = [...pontos.values()].find(v=>v!==p);
            const inicio = centro(antes,outro), fim = centro(p,outro);
            aplicar(escala * distancia(p,outro) / Math.max(1,distancia(antes,outro)),
                fim.x-inicio.x,fim.y-inicio.y,inicio);
        } else if (escala > 1) aplicar(escala,p.x-antes.x,p.y-antes.y);
    });
    for (const tipo of ['pointerup','pointercancel','lostpointercapture'])
        area.addEventListener(tipo,e=>pontos.delete(e.pointerId));
    const ajustar = () => { if (escala > 1) aplicar(escala); };
    window.addEventListener('resize', ajustar);
    foto.addEventListener('load', ajustar);
    modal._zoom = {
        get ampliada() { return escala > 1; },
        reset() {
            pontos.clear();
            toque = null;
            if (escala > 1) aplicar(1);
        },
        tecla(e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return false;
            if (['+','=','-','0'].includes(e.key)) passo(e.key==='0' ? 0 : e.key==='-' ? -1 : 1);
            else if (escala > 1 && e.key==='Escape') this.reset();
            else if (escala > 1 && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
                aplicar(escala, e.key==='ArrowLeft'?80:e.key==='ArrowRight'?-80:0,
                    e.key==='ArrowUp'?80:e.key==='ArrowDown'?-80:0);
            } else return false;
            e.preventDefault();
            return true;
        }
    };
}

function handleKeyNavigation(e) {
    const imageViewerModal = document.getElementById('image-viewer-modal');
    if (imageViewerModal && imageViewerModal.style.display === 'block') {
        
        if (e.key === 'Tab') {
            const botoes = [...imageViewerModal.querySelectorAll('button:enabled,.image-thumbnail')].filter(b=>b.getClientRects().length);
            const i = botoes.indexOf(document.activeElement);
            if (botoes.length) {
                e.preventDefault();
                const destino = i < 0 ? (e.shiftKey ? botoes.length-1 : 0) : (i + (e.shiftKey ? -1 : 1) + botoes.length) % botoes.length;
                botoes[destino].focus({preventScroll:true});
            }
            return;
        }
        if (imageViewerModal._zoom?.tecla(e)) return;
        if (e.key==='Escape') return closeImageViewer();
        if ((e.key==='Home' || e.key==='End') && window.currentProductImages.length) {
            e.preventDefault();
            cancelarFilaFotos(imageViewerModal);
            const alvo=e.key==='Home'?0:window.currentProductImages.length-1;
            if (alvo!==window.currentImageIndex) {
                window.currentImageIndex=alvo;
                atualizarImageViewer(e.key==='Home'?'prev':'next');
            }
            return;
        }
        if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
        e.preventDefault?.();
        if (e.repeat) return;
        const passo=e.key==='ArrowLeft' ? -1 : 1;
        if (e.type==='keydown') iniciarPressaoGaleria(passo,e.key);
        else navegarImagens(passo);
        
    }
}

function setupTouchListeners() {
    const container = document.querySelector('.image-viewer-container');
    if (!container) return;
    const modal = document.getElementById('image-viewer-modal');
    prepararZoomGaleria(modal);
    modal.addEventListener('click',e=>{
        if (!modal._zoom?.ampliada && e.target.matches('.image-viewer-modal,.image-viewer-content,.image-viewer-container,.main-image-viewer')) closeImageViewer();
    });

    document.addEventListener('keyup',e=>{
        if (pressaoGaleria?.controle===e.key) pararPressaoGaleria();
    });
    window.addEventListener('blur',pararPressaoGaleria);
    document.addEventListener('visibilitychange',()=>{if (document.hidden) pararPressaoGaleria();});
    for (const [seletor,passo] of [['.prev-image',-1],['.next-image',1]]) {
        const botao=document.querySelector(seletor);
        if (!botao) continue;
        let acionado=false;
        botao.addEventListener('pointerdown',e=>{
            if (e.button!==0 || !e.isPrimary) return;
            acionado=true;
            if (e.isTrusted) botao.setPointerCapture?.(e.pointerId);
            iniciarPressaoGaleria(passo,e.pointerId);
        });
        const soltar=e=>{
            if (pressaoGaleria?.controle===e.pointerId) pararPressaoGaleria();
        };
        for (const tipo of ['pointerup','pointercancel','lostpointercapture']) botao.addEventListener(tipo,soltar);
        botao.addEventListener('click',e=>{
            if (!acionado || e.detail===0) navegarImagens(passo);
            acionado=false;
        });
    }
    let startX = 0, startY = 0, isDragging = false;
    
    container.addEventListener('touchstart', e => {
        isDragging = !modal._zoom?.ampliada && e.touches.length === 1 && !e.target.closest('.image-navigation');
        if (!isDragging) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY || 0;
    }, { passive: true });
    container.addEventListener('touchcancel',()=>{ isDragging=false; },{passive:true});

    container.addEventListener('touchend', e => {
        if (!isDragging || modal._zoom?.ampliada) return;
        const endX = e.changedTouches[0].clientX;
        const diffX = endX - startX;
        const diffY = (e.changedTouches[0].clientY || 0)-startY;
        if (Math.abs(diffX) > 50 && Math.abs(diffX)>Math.abs(diffY)) {
            navegarImagens(diffX > 0 ? -1 : 1);
        }
        isDragging = false;
    }, { passive: true });
}

// =================================================================================
// FUNÇÕES DE CONFIGURAÇÃO DA UI DO MODAL
// =================================================================================

function setupProductPricing(produto, originalPriceEl, currentPriceEl) {
    originalPriceEl.style.display = 'none';
    originalPriceEl.textContent = '';
    currentPriceEl.classList.remove('vip-price');
    if (!currentUser || !hasValidProductPrice(produto)) {
        const message = currentUser ? 'Preço pendente de atualização' : 'Faça login para ver o preço';
        currentPriceEl.innerHTML = `<span class="product-price-login-prompt" style="font-size: 1rem;">${message}</span>`;
        return;
    }
    
    const valorAvulso = precoEmReais(produto.valorAvulso) || 0;
    const valorPromocao = precoEmReais(produto.valorPromocao) || 0;
    const valorAssinante = precoEmReais(produto.valorAssinante) || 0;
    const temPromocao = valorPromocao > 0;
    const userIsVIP = Boolean(window.isVIP);

    originalPriceEl.style.display = 'none';
    currentPriceEl.classList.remove('vip-price');

    if (userIsVIP && valorAssinante > 0 && !['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo) && String(produto.code)!=='360') {
        originalPriceEl.textContent = formatarMoedaSegura(valorAvulso);
        originalPriceEl.style.display = 'inline';
        currentPriceEl.textContent = formatarMoedaSegura(valorAssinante);
        currentPriceEl.classList.add('vip-price'); 
    } else if (temPromocao) {
        originalPriceEl.textContent = formatarMoedaSegura(valorAvulso);
        originalPriceEl.style.display = 'inline';
        currentPriceEl.textContent = formatarMoedaSegura(valorPromocao);
    } else {
        currentPriceEl.textContent = formatarMoedaSegura(valorAvulso);
    }
}

function formatProductDescription(description, descriptionContainer) {
    const rawDescription = description !== null && description !== undefined ? String(description).trim() : '';
    if (!rawDescription) {
        descriptionContainer.innerHTML = `<p>Descrição não disponível.</p>`;
        return;
    }
    
    const formattedContainer = document.createElement('div');
    formattedContainer.className = 'formatted-description';
    let formattedText = rawDescription.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/__(.+?)__/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/_(.+?)_/g, '<em>$1</em>')
        .replace(/==(.+?)==/g, '<span class="highlight">$1</span>')
        .replace(/^(#{1,3}) (.+)$/gm, (match, hashes, content) => `<h${hashes.length + 2}>${content}</h${hashes.length + 2}>`)
        .replace(/^[*-] (.+)$/gm, '<li>$1</li>');

    formattedText = formattedText.replace(/(<li>.+?<\/li>)+/gs, '<ul>$&</ul>');
    formattedContainer.innerHTML = formattedText.split('\n\n').map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
    
    descriptionContainer.innerHTML = '';
    descriptionContainer.appendChild(formattedContainer);
}

function setupProductMetadata(produto, metadataContainer, isPurchased) {
    metadataContainer.innerHTML = '';
    
    if (isPurchased) {
        const dataCompra = produto.dataCompra || produto.data;
        if (dataCompra) {
             const dataFormatada = dataCompraLocal(dataCompra);
             metadataContainer.innerHTML += `<div class="metadata-item"><i class="fas fa-calendar-check"></i> Comprado em: ${dataFormatada}</div>`;
        }
        if (produto.validade) {
            const prazo = document.createElement('div');
            prazo.className = 'metadata-item';
            prazo.textContent = 'Validade ' + produto.validade + ' · ' + produto.situacao;
            metadataContainer.append(prazo);
        }
        if (produto.numeroPedido) {
            metadataContainer.innerHTML += `<div class="metadata-item"><i class="fas fa-receipt"></i> Pedido: #${produto.numeroPedido}</div>`;
        }
    } else {
        if (produto.data) metadataContainer.innerHTML += `<div class="metadata-item"><i class="fas fa-calendar-alt"></i> Data: ${produto.data}</div>`;
        if (produto.versao) metadataContainer.innerHTML += `<div class="metadata-item"><i class="fas fa-code-branch"></i> Versão: ${produto.versao}</div>`;
        if (produto.tempo) metadataContainer.innerHTML += `<div class="metadata-item"><i class="fas fa-clock"></i> Duração: ${produto.tempo}</div>`;
    }
    
    if (metadataContainer.children.length === 0) {
        metadataContainer.innerHTML = `<div class="metadata-item"><i class="fas fa-info-circle"></i> ${isPurchased ? 'Produto adquirido' : 'Produto disponível'}</div>`;
    }
}

function setupAddToCartButton(produto, button, itemInCart) {
    button.onclick = null;
    button.disabled = true;
    button.style.display = 'none';
    button.setAttribute('aria-hidden', 'true');
    button.classList.remove('in-cart');
    if (!isProductActionAvailable(produto)) return;

    const isVipProduct = produto.code.toString() === '360' || ['VIP','VIP_COM_SOFTWARES'].includes(produto.tipo);
    button.style.display = 'flex';
    button.removeAttribute('aria-hidden');
    
    if (precoFinalProduto(produto, isVIP) === 0) {
        button.textContent = 'Resgatar';
        button.disabled = false;
        button.onclick = () => { closeProductDetails(); handleResgatarProduto(produto.code); };
    } else if (isVipProduct) {
        button.innerHTML = '<span><i class="fas fa-crown"></i> ' + (isVIP ? 'Renovar' : 'Assinar Agora') + '</span><div class="spinner"></div>';
        button.classList.remove('in-cart');
        button.disabled = false;
        button.onclick = function() {
            const currentProduct = (window.produtos || []).find(p => p.code === produto.code);
            if (!isProductActionAvailable(currentProduct)) {
                setupAddToCartButton(currentProduct, this);
                return;
            }
            if (typeof window.checkoutDiretoVIP === 'function') {
                window.checkoutDiretoVIP(produto.code, this.id);
            }
        };
    } else {
        if (itemInCart) {
            button.innerHTML = '<i class="fas fa-check"></i> No Carrinho';
            button.classList.add('in-cart');
            button.disabled = true;
        } else {
            button.innerHTML = '<i class="fas fa-cart-plus"></i> Adicionar ao Carrinho';
            button.classList.remove('in-cart');
            button.disabled = false;
            button.onclick = function() {
                const currentProduct = (window.produtos || []).find(p => p.code === produto.code);
                if (!isProductActionAvailable(currentProduct)) {
                    setupAddToCartButton(currentProduct, this);
                    return;
                }
                if (typeof handleAddToCart === 'function') {
                    handleAddToCart(produto.code);
                    closeProductDetails();
                }
            };
        }
    }
}

function closeProductDetails() {
    const modal = document.getElementById('product-detail-modal');
    if (modal) modal.style.display = 'none';
    document.body.classList.remove('no-scroll');
}

// =================================================================================
// INICIALIZAÇÃO DO MÓDULO (com os listeners corretos)
// =================================================================================

function initializeProductDetails() {
    document.getElementById('modal-close-btn')?.addEventListener('click', closeProductDetails);
    
    const modal = document.getElementById('product-detail-modal');
    if (modal) {
        modal.addEventListener('click', e => { if (e.target === modal) closeProductDetails(); });
    }
    
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && document.getElementById('image-viewer-modal')?.style.display !== 'block' &&
            modal?.style.display === 'flex') closeProductDetails();
    });
    
    // Listeners para os botões da galeria
    document.querySelector('.close-image-viewer')?.addEventListener('click', closeImageViewer);
    for (const [seletor,passo] of [['.prev-image',-1],['.next-image',1]]) {
        const botao=document.querySelector(seletor);
        botao?.addEventListener('pointerenter',evento=>{
            if (evento.pointerType!=='mouse') return;
            const foto=document.getElementById('viewer-main-image');
            if (foto?.naturalWidth && !foto._ampliando)
                prepararVizinha(document.getElementById('image-viewer-modal'),foto,passo,60);
        });
    }
    
    // Configura os listeners de teclado e toque para a galeria
    document.addEventListener('keydown', handleKeyNavigation);
    setupTouchListeners();
    
    // Exporta as funções para o escopo global
    window.openProductDetails = openProductDetails;
    window.abrirGaleriaUnificada = abrirGaleriaUnificada;
    window.popularDetalhesCache = popularDetalhesCache;
}

document.addEventListener('DOMContentLoaded', initializeProductDetails);;
// Executado no pacote publicado. A revisão e a data vêm da mesma compilação do manifesto.
(() => {
    const meta = nome => document.querySelector('meta[name="' + nome + '"]')?.content;
    const atual = meta('skull-revision');
    const publicada = Date.parse(meta('skull-built-at'));
    if (!atual || !Number.isFinite(publicada) || location.protocol !== 'https:' ||
        ['localhost','127.0.0.1','[::1]'].includes(location.hostname) || window !== top) return;

    const url = new URL(location.href);
    const chave = 'skull-release-' + new URL('./', url).pathname;
    const porVersao = url.searchParams.get('__versao');
    if (porVersao === atual) {
        url.searchParams.delete('__versao');
        history.replaceState(history.state, '', url);
    }
    let proxima = 0, timer, consultando = false, navegando = false;
    let pausaAte = Date.now() + 2000;
    const interacao = () => { pausaAte = Date.now() + 5000; };
    for (const evento of ['pointerdown','keydown','input','scroll','touchstart']) {
        addEventListener(evento, interacao, {capture:true, passive:true});
    }

    const pix = document.getElementById('pix-modal');
    function pixPendente() {
        return pix?.style.display === 'flex' || verificacaoStatusInterval !== null ||
            !!sessionStorage.getItem('pagamentoAtual');
    }

    // Uma trava por origem e caminho. Não transmitir dados do pedido entre abas.
    let liberar, revisarTrava;
    const prefixo = chave + ':pix:';
    const marcador = prefixo + Math.random().toString(36).slice(2);
    function outraAbaComPix() {
        const agora = Date.now();
        for (const k of Object.keys(localStorage)) {
            if (!k.startsWith(prefixo)) continue;
            if (Number(localStorage.getItem(k)) > agora) return true;
            localStorage.removeItem(k);
        }
        return false;
    }
    function acompanharPix() {
        clearTimeout(revisarTrava);
        if (!navigator.locks) {
            if (pixPendente()) {
                localStorage.setItem(marcador, String(Date.now()+180000));
                revisarTrava = setTimeout(acompanharPix,30000);
            } else localStorage.removeItem(marcador);
            return;
        }
        if (!pixPendente()) {
            liberar?.();
            liberar = null;
            return;
        }
        if (!liberar) {
            const espera = new Promise(resolve => { liberar = resolve; });
            navigator.locks.request(chave, {mode:'shared'}, () => espera).catch(() => { liberar = null; });
        }
        revisarTrava = setTimeout(acompanharPix, 3000);
    }

    function segura() {
        return !navegando && navigator.onLine && podeAtualizarVitrine() &&
            !pixPendente() && !cart.length && !leiturasEmCurso.size && Date.now() >= pausaAte &&
            document.querySelector('#loja.active, #pedidos.active, #carrinho.active, #manual.active, #conhecer.active') &&
            !document.querySelector('.tab-content.active iframe:focus') &&
            !document.querySelector('dialog[open], body.no-scroll, .mobile-menu.active, .sync-status-indicator.show, button.loading') &&
            !document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
    }

    async function obter(destino) {
        const res = await fetch(destino, {cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
        if (!res.ok) throw Error('Publicação incompleta');
        return res;
    }

    // Cada aba confere o manifesto e o HTML. Só os oito arquivos com hash são compartilhados.
    async function conferirPacote(info, arquivos, conferir) {
        if (!navigator.locks) return conferir();
        const nome = chave + ':pacote';
        const identidade = JSON.stringify([info.revision,info.builtAt,arquivos]);
        return navigator.locks.request(nome, async () => {
            let recibo;
            try { recibo = JSON.parse(localStorage.getItem(nome)); } catch {}
            const idade = Date.now() - recibo?.instante;
            if (recibo?.id === identidade && idade >= 0 && idade < 30000) return;
            await conferir();
            try { localStorage.setItem(nome, JSON.stringify({id:identidade,instante:Date.now()})); } catch {}
        });
    }

    async function verificar() {
        if (!segura()) return;
        const manifesto = new URL('assets/version.json', location.href);
        manifesto.searchParams.set('v', Date.now());
        const info = await (await obter(manifesto)).json();
        const versao = info.revision;
        if (info.app !== 'Skull Store' || versao === atual || !/^[\w.-]+$/.test(versao) ||
            !(Date.parse(info.builtAt) > publicada) || !segura()) return;

        // Pages pode entregar HTML e manifesto de publicações diferentes por alguns segundos.
        const destino = new URL(location.href);
        destino.searchParams.set('__versao', versao);
        const html = await (await obter(destino)).text();
        if (!html.includes('name="skull-revision" content="' + versao + '"') ||
            !html.includes('name="skull-built-at" content="' + info.builtAt + '"')) return;
        // Conferir as páginas da mesma revisão antes de trocar o pacote da loja.
        const paginas = await Promise.all(['auth','landing','manual'].map(async nome => {
            const pagina = await (await obter('assets/pages/'+nome+'.html?__versao='+versao)).text();
            if (!pagina.includes('name="skull-revision" content="' + versao + '"') ||
                !pagina.includes('name="skull-built-at" content="' + info.builtAt + '"')) {
                throw Error('Página interna de outra publicação');
            }
            return pagina;
        }));
        const arquivos = [];
        for (const ext of ['js','css']) {
            for (const [i,nome] of ['store','payment','auth','landing'].entries()) {
                const a = info.assets[ext][i];
                if (!a?.startsWith('assets/'+ext+'/'+nome+'.') || !a.endsWith('.'+ext) ||
                    !/^assets\/(js|css)\/\w+\.[\w-]+\.(js|css)$/.test(a)) return;
                if (i<2 ? !html.includes('./'+a) : !paginas[i-2].includes('../'+a.slice(7))) return;
                arquivos.push(a);
            }
        }
        await conferirPacote(info, arquivos, () => Promise.all(arquivos.map(async a => {
            const res = await fetch(a,{cache:'no-cache',redirect:'error',signal:AbortSignal.timeout(12000)});
            const tipo = a.endsWith('.js') ? /^(text|application)\/javascript\b/i : /^text\/css\b/i;
            if (!res.ok || !tipo.test(res.headers.get('content-type'))) throw Error('Tipo de arquivo divergente');
            const bytes = await res.arrayBuffer();
            if (!bytes.byteLength) throw Error('Arquivo indisponível');
            const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
            const prefixo = Array.from(hash.slice(0,4),b=>b.toString(16).padStart(2,'0')).join('');
            if (!a.endsWith('.'+prefixo+'.'+a.split('.').pop())) throw Error('Revisão divergente');
        })));

        // Revalidar após cada espera longa. Nunca trocar os scripts de uma página em uso.
        const aplicar = () => {
            if (!segura()) return;
            const aba = document.querySelector('.tab-content.active')?.id;
            sessionStorage.setItem(chave, JSON.stringify({versao,aba,instante:Date.now()}));
            navegando = true;
            location.replace(destino.href);
        };
        if (navigator.locks) {
            // Aguardar as outras navegações breves, sem ficar na fila durante um Pix.
            const controlador = new AbortController();
            const limite = setTimeout(()=>controlador.abort(), 400);
            try { await navigator.locks.request(chave,{signal:controlador.signal},aplicar); }
            finally { clearTimeout(limite); }
        } else if (!outraAbaComPix()) aplicar();
    }

    function agendar(ms) {
        clearTimeout(timer);
        if (!document.hidden && !navegando) timer = setTimeout(consultar, ms);
    }
    async function consultar() {
        if (consultando || document.hidden || navegando) return;
        consultando = true;
        try {
            if (Date.now() >= proxima && segura()) {
                proxima = Date.now() + 60000;
                await verificar();
            }
        } catch { /* Sem rede ou publicação parcial: preservar a página atual. */ }
        finally {
            consultando = false;
            agendar(Math.max(6000, proxima - Date.now()));
        }
    }

    function iniciar() {
        let anterior;
        try { anterior = JSON.parse(sessionStorage.getItem(chave) || 'null'); }
        catch { /* Um marcador inválido não deve desativar futuras atualizações. */ }
        sessionStorage.removeItem(chave);
        if (anterior?.versao === atual && ['pedidos','carrinho','manual','conhecer'].includes(anterior.aba)) {
            const restaurar = () => {
                if (Date.now()-anterior.instante > 30000) return;
                if (!catalogoPronto) return setTimeout(restaurar,250);
                if (Boolean(currentUser) === (anterior.aba !== 'conhecer') &&
                    document.querySelector('#loja.active') && !pixPendente()) {
                    document.querySelector('.header-nav-btn[data-tab="'+anterior.aba+'"]')?.click();
                }
            };
            restaurar();
        } else if (anterior && Date.now()-anterior.instante < 120000) {
            proxima = anterior.instante + 120000;
        }
        if (pix) new MutationObserver(acompanharPix).observe(pix,{attributes:true,attributeFilter:['style']});
        acompanharPix();
        agendar(2500);
    }
    const retomar = () => { agendar(1200); };
    document.addEventListener('visibilitychange',retomar);
    addEventListener('online',()=>{proxima=0;retomar();});
    addEventListener('pageshow',e=>{if(e.persisted){navegando=false;acompanharPix();retomar();}});
    addEventListener('pagehide', () => {
        clearTimeout(timer);
        clearTimeout(revisarTrava);
        liberar?.();
        liberar = null;
        if (!navigator.locks) localStorage.removeItem(marcador);
    });
    navigator.serviceWorker?.addEventListener('controllerchange',()=>{proxima=0;retomar();});
    addEventListener('DOMContentLoaded',iniciar,{once:true});
})();;