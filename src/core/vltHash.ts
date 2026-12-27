/**
 * EA VLT Jenkins lookup2 32-bit hash (initval = 0xABCDEF00).
 * Verified against real NFS: Most Wanted (2005) PC v1.3 save car signatures:
 *   vltHash32('gallardo')   === 0x7B2CC40B
 *   vltHash32('caymans')    === 0x41555BEB
 *   vltHash32('lancerevo8') === 0xCCEEFBB6
 *   vltHash32('elise')      === 0x313D4936
 */
export function vltHash32(input: string, initval = 0xabcdef00): number {
  const key = new TextEncoder().encode(input);
  let len = key.length;
  let a = 0x9e3779b9;
  let b = 0x9e3779b9;
  let c = initval >>> 0;
  let i = 0;

  while (len >= 12) {
    a = (a + key[i] + (key[i + 1] << 8) + (key[i + 2] << 16) + (key[i + 3] << 24)) >>> 0;
    b = (b + key[i + 4] + (key[i + 5] << 8) + (key[i + 6] << 16) + (key[i + 7] << 24)) >>> 0;
    c = (c + key[i + 8] + (key[i + 9] << 8) + (key[i + 10] << 16) + (key[i + 11] << 24)) >>> 0;

    a = (a - b - c) >>> 0; a = (a ^ (c >>> 13)) >>> 0;
    b = (b - c - a) >>> 0; b = (b ^ (a << 8)) >>> 0;
    c = (c - a - b) >>> 0; c = (c ^ (b >>> 13)) >>> 0;
    a = (a - b - c) >>> 0; a = (a ^ (c >>> 12)) >>> 0;
    b = (b - c - a) >>> 0; b = (b ^ (a << 16)) >>> 0;
    c = (c - a - b) >>> 0; c = (c ^ (b >>> 5)) >>> 0;
    a = (a - b - c) >>> 0; a = (a ^ (c >>> 3)) >>> 0;
    b = (b - c - a) >>> 0; b = (b ^ (a << 10)) >>> 0;
    c = (c - a - b) >>> 0; c = (c ^ (b >>> 15)) >>> 0;

    i += 12;
    len -= 12;
  }

  c = (c + key.length) >>> 0;
  if (len >= 11) c = (c + (key[i + 10] << 24)) >>> 0;
  if (len >= 10) c = (c + (key[i + 9] << 16)) >>> 0;
  if (len >= 9)  c = (c + (key[i + 8] << 8)) >>> 0;
  if (len >= 8)  b = (b + (key[i + 7] << 24)) >>> 0;
  if (len >= 7)  b = (b + (key[i + 6] << 16)) >>> 0;
  if (len >= 6)  b = (b + (key[i + 5] << 8)) >>> 0;
  if (len >= 5)  b = (b + key[i + 4]) >>> 0;
  if (len >= 4)  a = (a + (key[i + 3] << 24)) >>> 0;
  if (len >= 3)  a = (a + (key[i + 2] << 16)) >>> 0;
  if (len >= 2)  a = (a + (key[i + 1] << 8)) >>> 0;
  if (len >= 1)  a = (a + key[i]) >>> 0;

  a = (a - b - c) >>> 0; a = (a ^ (c >>> 13)) >>> 0;
  b = (b - c - a) >>> 0; b = (b ^ (a << 8)) >>> 0;
  c = (c - a - b) >>> 0; c = (c ^ (b >>> 13)) >>> 0;
  a = (a - b - c) >>> 0; a = (a ^ (c >>> 12)) >>> 0;
  b = (b - c - a) >>> 0; b = (b ^ (a << 16)) >>> 0;
  c = (c - a - b) >>> 0; c = (c ^ (b >>> 5)) >>> 0;
  a = (a - b - c) >>> 0; a = (a ^ (c >>> 3)) >>> 0;
  b = (b - c - a) >>> 0; b = (b ^ (a << 10)) >>> 0;
  c = (c - a - b) >>> 0; c = (c ^ (b >>> 15)) >>> 0;

  return c >>> 0;
}
