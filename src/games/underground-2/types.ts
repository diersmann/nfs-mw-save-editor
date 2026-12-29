import type { ContainerCrc } from '../../core/eaCrc';
import type { BaseProfile } from '../types';

export interface U2Car {
  /** 0 to 4 */
  slot: number;
  state: 'owned' | 'open' | 'locked';
  typeHash: number;
  name: string;
  /** Installed part IDs for each of the nine categories. */
  parts: number[][];
  /** Whether each category's unique part is fitted. */
  uniques: boolean[];
}

export interface U2Profile extends BaseProfile {
  checksum: { isValid: boolean; crcs: ContainerCrc[] };
  name: string;
  cash: number;
  stage: number;
  cars: U2Car[];
}
