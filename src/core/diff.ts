export interface ByteDiffEntry {
  offset: number;
  originalByte: number;
  patchedByte: number;
  region: string;
}

export function computeByteDiff(
  original: Uint8Array,
  patched: Uint8Array,
  labelRegion: (offset: number) => string,
): ByteDiffEntry[] {
  const diffs: ByteDiffEntry[] = [];
  const len = Math.min(original.length, patched.length);
  for (let i = 0; i < len; i++) {
    if (original[i] !== patched[i]) {
      diffs.push({ offset: i, originalByte: original[i], patchedByte: patched[i], region: labelRegion(i) });
    }
  }
  return diffs;
}
