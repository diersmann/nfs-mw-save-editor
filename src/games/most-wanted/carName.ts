import { CAR_BY_ID } from './constants';
import type { GarageCar } from './types';

/** Splits "Lamborghini Gallardo" so the model can lead. Unknown cars keep their full label. */
export function carName(car: Pick<GarageCar, 'catalogId' | 'displayName'>) {
  const make = CAR_BY_ID.get(car.catalogId ?? '')?.manufacturer ?? '';
  const model = car.displayName.startsWith(make + ' ') ? car.displayName.slice(make.length + 1) : car.displayName;
  return { make, model };
}
