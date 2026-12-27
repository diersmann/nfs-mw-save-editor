import {
  MD5_DATA_END,
  MD5_DATA_START,
  MD5_HASH_LENGTH,
  MD5_HASH_OFFSET,
} from './constants';
import type { ChecksumInfo } from './types';

const S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20, 5,  9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const K = new Uint32Array(64);
for (let i = 0; i < 64; i++) {
  K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

/**
 * Pure TypeScript RFC 1321 MD5 digest over any Uint8Array.
 * Works identically in browser and Node with zero dependencies.
 */
export function md5(data: Uint8Array): Uint8Array {
  const origLen = data.length;
  const bitLen = origLen * 8;
  const padLen = ((56 - ((origLen + 1) % 64)) + 64) % 64;
  const totalLen = origLen + 1 + padLen + 8;

  const msg = new Uint8Array(totalLen);
  msg.set(data);
  msg[origLen] = 0x80;

  const view = new DataView(msg.buffer);
  view.setUint32(totalLen - 8, bitLen >>> 0, true);
  view.setUint32(totalLen - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }

    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      F = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      const shift = S[i];
      B = (B + ((F << shift) | (F >>> (32 - shift)))) >>> 0;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function computeSaveMd5(buffer: Uint8Array): Uint8Array {
  return md5(buffer.subarray(MD5_DATA_START, MD5_DATA_END));
}

export function verifySaveChecksum(buffer: Uint8Array): ChecksumInfo {
  const stored = buffer.subarray(MD5_HASH_OFFSET, MD5_HASH_OFFSET + MD5_HASH_LENGTH);
  const computed = computeSaveMd5(buffer);
  const storedMd5Hex = bytesToHex(stored);
  const computedMd5Hex = bytesToHex(computed);
  return {
    storedMd5Hex,
    computedMd5Hex,
    isValid: storedMd5Hex === computedMd5Hex,
  };
}

export function repairSaveChecksum(buffer: Uint8Array): Uint8Array {
  const computed = computeSaveMd5(buffer);
  buffer.set(computed, MD5_HASH_OFFSET);
  return computed;
}
