import type { MarkerCategory } from './types';
import { vltHash32 } from './vltHash';

// Verified PC v1.3 / Black Edition save file layout
export const SAVE_FILE_SIZE = 63596; // 0xF86C
export const SAVE_MAGIC_EXPECTED = '20CM'; // 'MC02' little-endian

// MD5 Integrity Checksum: MD5(data[0x0034 .. 0xF85C]) stored at 0xF85C..0xF86C
export const MD5_DATA_START = 0x0034;
export const MD5_DATA_END = 0xf85c;
export const MD5_HASH_OFFSET = 0xf85c;
export const MD5_HASH_LENGTH = 16;

// Profile & Career Offsets
export const ACTIVE_CAR_HANDLE_OFFSET = 0x4034; // u32
export const BLACKLIST_RANK_OFFSET = 0x4038; // u8 (1..15)
export const CASH_OFFSET = 0x4039; // u32 (unaligned LE)
export const ALIAS_OFFSET = 0x5a31; // ASCII null-terminated
export const ALIAS_MAX_LENGTH = 16;
export const ALIAS_CLASSIC_MAX = 7;

// Junkman / Reward Markers (59 slots x 12 bytes)
export const REWARD_MARKERS_OFFSET = 0x5769;
export const REWARD_MARKER_STRIDE = 0x0c;
export const REWARD_MARKER_MAX_SLOTS = 59;

// Car Identity Block (0x14 bytes per slot)
export const CAR_IDENTITY_OFFSET = 0x6219;
export const CAR_IDENTITY_STRIDE = 0x14;
export const CAR_IDENTITY_MAX_SLOTS = 75;

// Car Customization / Performance Parts Block (FECustomizationRecord, 0x198 bytes per partsSlot)
export const CUSTOMIZATION_BLOCK_OFFSET = 0x6b65;
export const CUSTOMIZATION_RECORD_STRIDE = 0x198;
export const CUSTOMIZATION_MAX_SLOTS = 75;
export const PERF_LEVELS_REL_OFFSET = 0x118; // 7 x u32
export const JUNKMAN_MASK_REL_OFFSET = 0x134; // u32 bitmask (bits 0..6)

export interface PerfCategoryMeta {
  index: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  bit: number;
  name: string;
  maxTier: number;
}

export const PERF_CATEGORIES: PerfCategoryMeta[] = [
  { index: 0, bit: 1 << 0, name: 'Tires', maxTier: 3 },
  { index: 1, bit: 1 << 1, name: 'Brakes', maxTier: 3 },
  { index: 2, bit: 1 << 2, name: 'Suspension', maxTier: 3 },
  { index: 3, bit: 1 << 3, name: 'Transmission', maxTier: 3 },
  { index: 4, bit: 1 << 4, name: 'Engine', maxTier: 3 },
  { index: 5, bit: 1 << 5, name: 'Turbo / Supercharger', maxTier: 3 },
  { index: 6, bit: 1 << 6, name: 'Nitrous', maxTier: 3 },
];

export const PERF_TIER_LABELS = ['Stock', 'Street / Pro', 'Super Pro', 'Ultimate'];

// Per-Car Pursuit / Rap Sheet Block (0x38 bytes per slot)
export const PURSUIT_BLOCK_OFFSET = 0xe2ed;
export const PURSUIT_RECORD_STRIDE = 0x38;
export const PURSUIT_MAX_SLOTS = 25;

// Car location bitflags at +0x0C of Car Identity
export const CAR_FLAG_CAREER = 0x0002;
export const CAR_FLAG_MY_CARS = 0x0001;
export const CAR_FLAG_PINK_SLIP = 0x0040;

export interface CarCatalogItem {
  id: string;
  name: string;
  manufacturer: string;
  category: 'career' | 'bonus' | 'police';
  vltHash: number;
}

const RAW_CAR_CATALOG: Array<{
  id: string;
  name: string;
  manufacturer: string;
  category: 'career' | 'bonus' | 'police';
}> = [
  // Career & Blacklist Cars
  { id: 'punto', name: 'Fiat Punto', manufacturer: 'Fiat', category: 'career' },
  { id: 'cobaltss', name: 'Chevrolet Cobalt SS', manufacturer: 'Chevrolet', category: 'career' },
  { id: 'gti', name: 'Volkswagen Golf GTI', manufacturer: 'Volkswagen', category: 'career' },
  { id: 'is300', name: 'Lexus IS 300', manufacturer: 'Lexus', category: 'career' },
  { id: 'a4', name: 'Audi A4 3.2 FSI quattro', manufacturer: 'Audi', category: 'career' },
  { id: 'a3', name: 'Audi A3 3.2 quattro', manufacturer: 'Audi', category: 'career' },
  { id: 'tt', name: 'Audi TT 3.2 quattro', manufacturer: 'Audi', category: 'career' },
  { id: 'eclipsegt', name: 'Mitsubishi Eclipse GT', manufacturer: 'Mitsubishi', category: 'career' },
  { id: 'rx8', name: 'Mazda RX-8', manufacturer: 'Mazda', category: 'career' },
  { id: 'rx7', name: 'Mazda RX-7', manufacturer: 'Mazda', category: 'career' },
  { id: 'supra', name: 'Toyota Supra', manufacturer: 'Toyota', category: 'career' },
  { id: 'clio', name: 'Renault Clio V6', manufacturer: 'Renault', category: 'career' },
  { id: 'cts', name: 'Cadillac CTS', manufacturer: 'Cadillac', category: 'career' },
  { id: 'mustanggt', name: 'Ford Mustang GT', manufacturer: 'Ford', category: 'career' },
  { id: 'gto', name: 'Pontiac GTO', manufacturer: 'Pontiac', category: 'career' },
  { id: 'monaro', name: 'Vauxhall Monaro VXR', manufacturer: 'Vauxhall', category: 'career' },
  { id: 'elise', name: 'Lotus Elise', manufacturer: 'Lotus', category: 'career' },
  { id: 'caymans', name: 'Porsche Cayman S', manufacturer: 'Porsche', category: 'career' },
  { id: 'lancerevo8', name: 'Mitsubishi Lancer Evolution VIII', manufacturer: 'Mitsubishi', category: 'career' },
  { id: 'imprezawrx', name: 'Subaru Impreza WRX STi', manufacturer: 'Subaru', category: 'career' },
  { id: 'clk500', name: 'Mercedes-Benz CLK 500', manufacturer: 'Mercedes-Benz', category: 'career' },
  { id: 'sl500', name: 'Mercedes-Benz SL 500', manufacturer: 'Mercedes-Benz', category: 'career' },
  { id: '997s', name: 'Porsche 911 Carrera S', manufacturer: 'Porsche', category: 'career' },
  { id: '911turbo', name: 'Porsche 911 Turbo S', manufacturer: 'Porsche', category: 'career' },
  { id: 'db9', name: 'Aston Martin DB9', manufacturer: 'Aston Martin', category: 'career' },
  { id: 'viper', name: 'Dodge Viper SRT10', manufacturer: 'Dodge', category: 'career' },
  { id: 'gallardo', name: 'Lamborghini Gallardo', manufacturer: 'Lamborghini', category: 'career' },
  { id: 'corvette', name: 'Chevrolet Corvette C6', manufacturer: 'Chevrolet', category: 'career' },
  { id: 'fordgt', name: 'Ford GT', manufacturer: 'Ford', category: 'career' },
  { id: 'slr', name: 'Mercedes-Benz SLR McLaren', manufacturer: 'Mercedes-Benz', category: 'career' },
  { id: 'murcielago', name: 'Lamborghini Murciélago', manufacturer: 'Lamborghini', category: 'career' },
  { id: 'carreragt', name: 'Porsche Carrera GT', manufacturer: 'Porsche', category: 'career' },
  // Bonus & Special Cars
  { id: 'bmwm3gtre46', name: 'BMW M3 GTR (Hero)', manufacturer: 'BMW', category: 'bonus' },
  { id: 'bmwm3gtr', name: 'BMW M3 GTR (Street)', manufacturer: 'BMW', category: 'bonus' },
  { id: 'corvettec6r', name: 'Chevrolet Corvette C6.R', manufacturer: 'Chevrolet', category: 'bonus' },
  { id: 'camaro', name: 'Chevrolet Camaro SS (Black Edition)', manufacturer: 'Chevrolet', category: 'bonus' },
  { id: '911gt2', name: 'Porsche 911 GT2', manufacturer: 'Porsche', category: 'bonus' },
  { id: 'sl65', name: 'Mercedes-Benz SL65 AMG', manufacturer: 'Mercedes-Benz', category: 'bonus' },
  // Police Vehicles
  { id: 'copmidsize', name: 'Civic Cruiser (Heat 1-2)', manufacturer: 'Rockport PD', category: 'police' },
  { id: 'copgto', name: 'Federal Pursuit GTO (Heat 3-4)', manufacturer: 'Rockport PD', category: 'police' },
  { id: 'copghost', name: 'Undercover Cruiser', manufacturer: 'Rockport PD', category: 'police' },
  { id: 'copsuv', name: 'Heavy Rhino SUV', manufacturer: 'Rockport PD', category: 'police' },
  { id: 'copsport', name: 'Federal Corvette C6 (Heat 5)', manufacturer: 'Rockport PD', category: 'police' },
  { id: 'copsportghost', name: 'Cross Corvette C6 (Undercover)', manufacturer: 'Rockport PD', category: 'police' },
];

export const CAR_CATALOG: CarCatalogItem[] = RAW_CAR_CATALOG.map((item) => ({
  ...item,
  vltHash: vltHash32(item.id),
}));

export const CAR_BY_HASH = new Map<number, CarCatalogItem>(
  CAR_CATALOG.map((car) => [car.vltHash, car]),
);

export const CAR_BY_ID = new Map<string, CarCatalogItem>(
  CAR_CATALOG.map((car) => [car.id, car]),
);

export interface MarkerCatalogItem {
  typeId: number;
  name: string;
  description: string;
  category: MarkerCategory;
}

export const MARKER_CATALOG: MarkerCatalogItem[] = [
  // Performance Junkman Parts (1..7)
  { typeId: 1, name: 'Junkman Brakes', description: 'Unique performance brake upgrade', category: 'performance' },
  { typeId: 2, name: 'Junkman Engine', description: 'Unique performance engine block', category: 'performance' },
  { typeId: 3, name: 'Junkman Nitrous', description: 'Unique nitrous oxide system', category: 'performance' },
  { typeId: 4, name: 'Junkman Supercharger', description: 'Unique forced induction kit', category: 'performance' },
  { typeId: 5, name: 'Junkman Suspension', description: 'Unique coilover & swaybar kit', category: 'performance' },
  { typeId: 6, name: 'Junkman Tires', description: 'Unique high-grip compound tires', category: 'performance' },
  { typeId: 7, name: 'Junkman Transmission', description: 'Unique close-ratio gearbox', category: 'performance' },

  // Visual & Custom Markers (8..16)
  { typeId: 8, name: 'Unique Body Kit', description: 'Free custom body kit token', category: 'visual' },
  { typeId: 9, name: 'Unique Hood', description: 'Free custom hood token', category: 'visual' },
  { typeId: 10, name: 'Unique Spoiler', description: 'Free custom spoiler token', category: 'visual' },
  { typeId: 11, name: 'Unique Rims', description: 'Free custom rims token', category: 'visual' },
  { typeId: 12, name: 'Unique Roof Scoop', description: 'Free roof scoop token', category: 'visual' },
  { typeId: 13, name: 'Unique Gauges', description: 'Free custom HUD gauge token', category: 'visual' },
  { typeId: 14, name: 'Unique Vinyl', description: 'Free unique vinyl token', category: 'visual' },
  { typeId: 15, name: 'Unique Paint', description: 'Free unique paint token', category: 'visual' },
  { typeId: 16, name: 'Unique Decal / Tint', description: 'Free decal & window tint token', category: 'visual' },

  // Police & Impound Markers (17..21)
  { typeId: 17, name: 'Get Out of Jail Free', description: 'Avoid bust penalties and keep car', category: 'police' },
  { typeId: 18, name: 'Cash Bonus Marker', description: 'Bonus cash reward token', category: 'police' },
  { typeId: 19, name: 'Impound Release', description: 'Reclaim an impounded vehicle', category: 'police' },
  { typeId: 20, name: 'Extra Impound Strike', description: 'Adds +1 impound strike capacity', category: 'police' },
  { typeId: 21, name: 'Rival Pink Slip Token', description: 'Boss vehicle pink slip marker', category: 'police' },
];

export const MARKER_BY_ID = new Map<number, MarkerCatalogItem>(
  MARKER_CATALOG.map((m) => [m.typeId, m]),
);

export interface BlacklistRivalMeta {
  rank: number;
  alias: string;
  fullName: string;
  carName: string;
  carId: string;
  bountyTarget: number;
  racesRequired: number;
  milestonesRequired: number;
}

export const BLACKLIST_ROSTER: BlacklistRivalMeta[] = [
  { rank: 1, alias: 'Razor', fullName: 'Clarence Callahan', carName: 'BMW M3 GTR', carId: 'bmwm3gtre46', bountyTarget: 10000000, racesRequired: 9, milestonesRequired: 5 },
  { rank: 2, alias: 'Bull', fullName: 'Toru Sato', carName: 'Mercedes-Benz SLR McLaren', carId: 'slr', bountyTarget: 7550000, racesRequired: 8, milestonesRequired: 5 },
  { rank: 3, alias: 'Ronnie', fullName: 'Ronald McCrea', carName: 'Aston Martin DB9', carId: 'db9', bountyTarget: 5550000, racesRequired: 8, milestonesRequired: 5 },
  { rank: 4, alias: 'JV', fullName: 'Joe Vega', carName: 'Dodge Viper SRT10', carId: 'viper', bountyTarget: 4050000, racesRequired: 7, milestonesRequired: 5 },
  { rank: 5, alias: 'Webster', fullName: 'Wes Allen', carName: 'Chevrolet Corvette C6', carId: 'corvette', bountyTarget: 3050000, racesRequired: 7, milestonesRequired: 4 },
  { rank: 6, alias: 'Ming', fullName: 'Hector Domingo', carName: 'Lamborghini Gallardo', carId: 'gallardo', bountyTarget: 2300000, racesRequired: 7, milestonesRequired: 4 },
  { rank: 7, alias: 'Kaze', fullName: 'Kira Nakazato', carName: 'Mercedes-Benz CLK 500', carId: 'clk500', bountyTarget: 1680000, racesRequired: 7, milestonesRequired: 4 },
  { rank: 8, alias: 'Jewels', fullName: 'Jade Barrett', carName: 'Ford Mustang GT', carId: 'mustanggt', bountyTarget: 1180000, racesRequired: 6, milestonesRequired: 4 },
  { rank: 9, alias: 'Earl', fullName: 'Eugene James', carName: 'Mitsubishi Lancer Evolution VIII', carId: 'lancerevo8', bountyTarget: 790000, racesRequired: 5, milestonesRequired: 4 },
  { rank: 10, alias: 'Baron', fullName: 'Karl Smit', carName: 'Porsche Cayman S', carId: 'caymans', bountyTarget: 500000, racesRequired: 5, milestonesRequired: 4 },
  { rank: 11, alias: 'Big Lou', fullName: 'Lou Park', carName: 'Mitsubishi Eclipse GT', carId: 'eclipsegt', bountyTarget: 300000, racesRequired: 5, milestonesRequired: 3 },
  { rank: 12, alias: 'Izzy', fullName: 'Isabel Diaz', carName: 'Mazda RX-8', carId: 'rx8', bountyTarget: 180000, racesRequired: 4, milestonesRequired: 3 },
  { rank: 13, alias: 'Vic', fullName: 'Victor Vasquez', carName: 'Toyota Supra', carId: 'supra', bountyTarget: 100000, racesRequired: 4, milestonesRequired: 3 },
  { rank: 14, alias: 'Taz', fullName: 'Vince Kilic', carName: 'Lexus IS 300', carId: 'is300', bountyTarget: 50000, racesRequired: 4, milestonesRequired: 3 },
  { rank: 15, alias: 'Sonny', fullName: 'Ho Seun', carName: 'Volkswagen Golf GTI', carId: 'gti', bountyTarget: 20000, racesRequired: 3, milestonesRequired: 3 },
];
