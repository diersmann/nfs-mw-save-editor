/**
 * The `20CM` container that Most Wanted, Underground 2 and Carbon PC saves share:
 *
 *   0x00 magic · 0x04 file length · 0x08 length of block A · 0x0C length of block B
 *   0x10 CRC of A · 0x14 CRC of B · 0x18 CRC of the header up to here · 0x1C block A, then B
 */
export const CONTAINER_HEADER_SIZE = 0x1c;

const TABLE = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i << 24;
  for (let k = 0; k < 8; k++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
  return c;
});

/** EA's CRC-32: most significant bit first, seeded with the inverted first four bytes. */
export function eaCrc(data: Uint8Array): number {
  if (data.length < 4) return 0;
  let r = ~((data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3]);
  for (let i = 4; i < data.length; i++) r = ((r << 8) | data[i]) ^ TABLE[r >>> 24];
  return ~r >>> 0;
}

export function hasContainerMagic(buffer: Uint8Array): boolean {
  return buffer[0] === 0x32 && buffer[1] === 0x30 && buffer[2] === 0x43 && buffer[3] === 0x4d;
}

export interface ContainerCrc {
  label: string;
  offset: number;
  stored: number;
  computed: number;
}

/** The three header CRCs in the order they must be written, or null if the block lengths don't add up. */
export function readContainerCrcs(buffer: Uint8Array): ContainerCrc[] | null {
  if (buffer.length < CONTAINER_HEADER_SIZE) return null;
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const endA = CONTAINER_HEADER_SIZE + view.getUint32(0x08, true);
  if (endA + view.getUint32(0x0c, true) !== buffer.length) return null;
  const entry = (label: string, offset: number, start: number, end: number): ContainerCrc => ({
    label,
    offset,
    stored: view.getUint32(offset, true),
    computed: eaCrc(buffer.subarray(start, end)),
  });
  return [
    entry('Block A', 0x10, CONTAINER_HEADER_SIZE, endA),
    entry('Block B', 0x14, endA, buffer.length),
    entry('Header', 0x18, 0, 0x18),
  ];
}

/** Rewrites the three CRCs in place. The header CRC covers the other two, so it goes last. */
export function repairContainerCrcs(buffer: Uint8Array): void {
  const crcs = readContainerCrcs(buffer);
  if (!crcs) return;
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  view.setUint32(0x10, crcs[0].computed, true);
  view.setUint32(0x14, crcs[1].computed, true);
  view.setUint32(0x18, eaCrc(buffer.subarray(0, 0x18)), true);
}
