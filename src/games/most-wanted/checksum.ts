import { repairContainerCrcs } from '../../core/eaCrc';
import { bytesToHex, md5 } from '../../core/md5';
import {
  MD5_DATA_END,
  MD5_DATA_START,
  MD5_HASH_LENGTH,
  MD5_HASH_OFFSET,
} from './constants';
import type { ChecksumInfo } from './types';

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

/** Rewrites the MD5, then the header CRCs, one of which covers the MD5. */
export function repairSaveChecksum(buffer: Uint8Array): void {
  buffer.set(computeSaveMd5(buffer), MD5_HASH_OFFSET);
  repairContainerCrcs(buffer);
}
