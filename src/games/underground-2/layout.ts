// PC career save layout. See THIRD-PARTY.txt for the sources.
export const SAVE_FILE_SIZE = 54966; // 0xD6B6

export const CASH_OFFSET = 0xa16a; // i32
export const STAGE_OFFSET = 0xa175; // u32, 0 (prologue) to 6 (career finished)
export const STAGE_MAX = 6;
export const NAME_OFFSET = 0xd225; // null-padded
export const NAME_FIELD_SIZE = 32;
/** Longest name the game lets you type. */
export const NAME_MAX_LENGTH = 7;

// Five career cars. Offsets below are relative to the start of a record.
export const CAR_OFFSET = 0x5868;
export const CAR_STRIDE = 0x7f2;
export const CAR_SLOTS = 5;
export const CAR_HANDLE_REL = 0x04; // u32
export const CAR_TYPE_REL = 0x1c; // u32, hash of the car's internal name
/** Nine f32: the total the game stores for each category's installed parts. */
export const PART_TOTALS_REL = 0x2c8;
export const UNIQUE_PARTS_REL = 0x2f0; // nine u32 flags
export const PARTS_REL = 0x318; // 68 bytes, 1 = installed
export const PARTS_SIZE = 68;
export const CAR_LOCKED_REL = 0x430; // u8
export const CAR_BOUGHT_REL = 0x431; // u8

export const carOffset = (slot: number) => CAR_OFFSET + slot * CAR_STRIDE;
