/** EA's name hash in Underground 2: h = h * 33 + c, starting from 0xFFFFFFFF. */
export function nameHash(name: string): number {
  let h = 0xffffffff;
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 33) + name.charCodeAt(i)) >>> 0;
  return h;
}

/** Internal names as the game spells them, typos included. */
export const CAR_NAMES: Record<string, string> = {
  '240SX': 'Nissan 240SX',
  '3000GT': 'Mitsubishi 3000GT',
  '350Z': 'Nissan 350Z',
  A3: 'Audi A3',
  CELICA: 'Toyota Celica',
  CIVIC: 'Honda Civic Si',
  COROLLA: 'Toyota Corolla GT-S (AE86)',
  CORSA: 'Vauxhall Corsa',
  ECLIPSE: 'Mitsubishi Eclipse',
  ESCALADE: 'Cadillac Escalade',
  FOCUS: 'Ford Focus ZX3',
  G35: 'Infiniti G35',
  GOLF: 'Volkswagen Golf GTI',
  GTO: 'Pontiac GTO',
  HUMMER: 'Hummer H2',
  IMPREZAWRX: 'Subaru Impreza WRX STi',
  IS300: 'Lexus IS 300',
  LANCEREVO8: 'Mitsubishi Lancer Evolution VIII',
  MIATA: 'Mazda MX-5 Miata',
  MUSTANGGT: 'Ford Mustang GT',
  NAVIGATOR: 'Lincoln Navigator',
  PEUGOT: 'Peugeot 206',
  PEUGOT106: 'Peugeot 106',
  RSX: 'Acura RSX',
  RX7: 'Mazda RX-7',
  RX8: 'Mazda RX-8',
  SENTRA: 'Nissan Sentra SE-R Spec V',
  SKYLINE: 'Nissan Skyline GT-R (R34)',
  SUPRA: 'Toyota Supra',
  TIBURON: 'Hyundai Tiburon GT',
  TT: 'Audi TT',
};

const NAME_BY_HASH = new Map(Object.entries(CAR_NAMES).map(([id, name]) => [nameHash(id), name]));

export const carName = (hash: number) =>
  NAME_BY_HASH.get(hash) ?? `Unknown car (0x${hash.toString(16).toUpperCase().padStart(8, '0')})`;

/** Splits "Nissan Skyline" so the model can lead. Every make in the list is one word. */
export function splitName(hash: number) {
  const name = carName(hash);
  const space = name.indexOf(' ');
  return NAME_BY_HASH.has(hash) ? { make: name.slice(0, space), model: name.slice(space + 1) } : { make: '', model: name };
}
