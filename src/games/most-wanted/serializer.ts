import { repairSaveChecksum } from './checksum';
import {
  ACTIVE_CAR_HANDLE_OFFSET,
  ALIAS_MAX_LENGTH,
  ALIAS_OFFSET,
  BLACKLIST_RANK_OFFSET,
  CAR_IDENTITY_OFFSET,
  CAR_IDENTITY_STRIDE,
  CASH_OFFSET,
  CUSTOMIZATION_BLOCK_OFFSET,
  CUSTOMIZATION_MAX_SLOTS,
  CUSTOMIZATION_RECORD_STRIDE,
  JUNKMAN_MASK_REL_OFFSET,
  PERF_LEVELS_REL_OFFSET,
  PURSUIT_BLOCK_OFFSET,
  PURSUIT_MAX_SLOTS,
  PURSUIT_RECORD_STRIDE,
  REWARD_MARKER_MAX_SLOTS,
  REWARD_MARKER_STRIDE,
  REWARD_MARKERS_OFFSET,
} from './constants';
import { writeProgress } from './progress';
import type { RewardMarkerEntry, SaveProfile } from './types';

function markersEqual(a: RewardMarkerEntry[], b: RewardMarkerEntry[]): boolean {
  const normA = a.filter((m) => m.quantity > 0).sort((x, y) => x.typeId - y.typeId);
  const normB = b.filter((m) => m.quantity > 0).sort((x, y) => x.typeId - y.typeId);
  if (normA.length !== normB.length) return false;
  for (let i = 0; i < normA.length; i++) {
    if (normA[i].typeId !== normB[i].typeId || normA[i].quantity !== normB[i].quantity) {
      return false;
    }
  }
  return true;
}

function readOriginalMarkers(buffer: Uint8Array): RewardMarkerEntry[] {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const counts = new Map<number, number>();
  for (let s = 0; s < REWARD_MARKER_MAX_SLOTS; s++) {
    const base = REWARD_MARKERS_OFFSET + s * REWARD_MARKER_STRIDE;
    const typeId = view.getUint8(base);
    const qty = view.getUint8(base + 8);
    if (typeId !== 0 && qty > 0) {
      counts.set(typeId, (counts.get(typeId) ?? 0) + qty);
    }
  }
  return Array.from(counts.entries())
    .map(([typeId, quantity]) => ({ typeId, quantity }))
    .sort((a, b) => a.typeId - b.typeId);
}

/**
 * Losslessly patches all edits onto a clone of the original 63,596-byte buffer
 * and recalculates the MD5 integrity checksum at 0xF85C..0xF86C.
 */
export function serializeSaveFile(
  originalBuffer: Uint8Array,
  profile: SaveProfile,
  options?: { forceRepairChecksum?: boolean },
): Uint8Array {
  const out = new Uint8Array(originalBuffer);
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);

  // 1. Profile basics
  view.setUint32(ACTIVE_CAR_HANDLE_OFFSET, profile.activeCarHandle >>> 0, true);
  view.setUint8(BLACKLIST_RANK_OFFSET, Math.max(1, Math.min(15, profile.currentBlacklistRank)));
  view.setUint32(CASH_OFFSET, Math.max(0, Math.min(0xffffffff, Math.floor(profile.cash))) >>> 0, true);

  // Alias (null-terminated ASCII up to 16 bytes)
  const sanitizedAlias = profile.alias.replace(/[^\x20-\x7e]/g, '').slice(0, ALIAS_MAX_LENGTH);
  for (let i = 0; i < ALIAS_MAX_LENGTH; i++) {
    out[ALIAS_OFFSET + i] = i < sanitizedAlias.length ? sanitizedAlias.charCodeAt(i) : 0;
  }

  // 2. Junkman / Reward Markers (59 slots x 12 bytes)
  // Only rewrite slots if marker inventory changed, preserving exact original slot order on round-trip
  const origMarkers = readOriginalMarkers(originalBuffer);
  if (!markersEqual(origMarkers, profile.markers)) {
    out.fill(0, REWARD_MARKERS_OFFSET, REWARD_MARKERS_OFFSET + REWARD_MARKER_MAX_SLOTS * REWARD_MARKER_STRIDE);
    let slot = 0;
    const sorted = [...profile.markers]
      .filter((m) => m.quantity > 0 && m.typeId > 0)
      .sort((a, b) => a.typeId - b.typeId);

    for (const entry of sorted) {
      for (let q = 0; q < entry.quantity && slot < REWARD_MARKER_MAX_SLOTS; q++) {
        const base = REWARD_MARKERS_OFFSET + slot * REWARD_MARKER_STRIDE;
        out[base + 0] = entry.typeId & 0xff;
        out[base + 8] = 1;
        slot++;
      }
    }
  }

  // 3. Race wins and milestones
  writeProgress(out, originalBuffer, profile.progress);

  // 4. Car Identity & Per-Car Pursuit records
  for (const car of profile.cars) {
    const carBase = CAR_IDENTITY_OFFSET + car.slotIndex * CAR_IDENTITY_STRIDE;
    view.setUint32(carBase + 0x00, car.handle >>> 0, true);
    view.setUint32(carBase + 0x04, car.vltHash >>> 0, true);
    view.setUint32(carBase + 0x08, car.secondaryHash >>> 0, true);
    view.setUint16(carBase + 0x0c, car.locationFlags & 0xffff, true);
    view.setUint8(carBase + 0x10, car.partsSlot & 0xff);
    view.setUint8(carBase + 0x11, car.careerSlot & 0xff);
    // Preserve 0xCDCD tail if adding to an empty slot
    if (out[carBase + 0x12] === 0 && out[carBase + 0x13] === 0) {
      out[carBase + 0x12] = 0xcd;
      out[carBase + 0x13] = 0xcd;
    }

    if (car.pursuit && car.pursuit.pursuitSlot >= 0 && car.pursuit.pursuitSlot < PURSUIT_MAX_SLOTS) {
      const pBase = PURSUIT_BLOCK_OFFSET + car.pursuit.pursuitSlot * PURSUIT_RECORD_STRIDE;
      const isUninitialized =
        out[pBase + 1] === 0xcd && out[pBase + 2] === 0xcd && out[pBase + 3] === 0xcd;
      if (isUninitialized) {
        out.fill(0, pBase, pBase + PURSUIT_RECORD_STRIDE);
        out[pBase + 0x01] = 0xcd;
        out[pBase + 0x06] = 0x01;
        out[pBase + 0x0a] = 0xcd;
        out[pBase + 0x0b] = 0xcd;
      }
      view.setUint8(pBase + 0x00, car.pursuit.careerSlotByte & 0xff);
      view.setUint8(pBase + 0x02, Math.max(1, Math.min(5, car.pursuit.maxImpoundStrikes)));
      view.setUint8(
        pBase + 0x03,
        Math.max(0, Math.min(car.pursuit.maxImpoundStrikes, car.pursuit.impoundStrikes)),
      );
      view.setFloat32(pBase + 0x0c, Math.max(0, Math.min(10, car.pursuit.heat)), true);
      view.setUint32(pBase + 0x10, Math.max(0, Math.floor(car.pursuit.bounty)) >>> 0, true);
      view.setUint16(pBase + 0x14, Math.max(0, Math.min(0xffff, Math.floor(car.pursuit.escapes))), true);
      view.setUint16(pBase + 0x16, Math.max(0, Math.min(0xffff, Math.floor(car.pursuit.busts))), true);
    }

    if (car.performance && car.partsSlot >= 0 && car.partsSlot < CUSTOMIZATION_MAX_SLOTS) {
      const cBase = CUSTOMIZATION_BLOCK_OFFSET + car.partsSlot * CUSTOMIZATION_RECORD_STRIDE;
      if (cBase + CUSTOMIZATION_RECORD_STRIDE <= out.length) {
        for (let idx = 0; idx < 7; idx++) {
          const lvl = Math.max(0, Math.min(4, Math.floor(car.performance.levels[idx] ?? 0)));
          view.setUint32(cBase + PERF_LEVELS_REL_OFFSET + idx * 4, lvl >>> 0, true);
        }
        view.setUint32(cBase + JUNKMAN_MASK_REL_OFFSET, (car.performance.junkmanMask & 0x7f) >>> 0, true);
      }
    }
  }

  // 5. Checksum repair
  let dataChanged = false;
  for (let i = 0; i < 0xf85c; i++) {
    if (out[i] !== originalBuffer[i]) {
      dataChanged = true;
      break;
    }
  }
  if (dataChanged || options?.forceRepairChecksum || !profile.checksum.isValid) {
    repairSaveChecksum(out);
  }

  return out;
}
