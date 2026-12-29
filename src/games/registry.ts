import { hasContainerMagic } from '../core/eaCrc';
import type { BaseProfile, GameModule } from './types';

export type GameId = 'most-wanted' | 'underground-2';

export interface GameEntry {
  id: GameId;
  path: string;
  name: string;
  year: number;
  /** What the editor covers, for the game list. */
  summary: string;
  detect: (buffer: Uint8Array) => boolean;
  load: () => Promise<GameModule>;
}

/** The shell never looks inside a profile, so it can treat every game's module alike. */
const erase = <P extends BaseProfile>(module: GameModule<P>) => module as unknown as GameModule;

export const GAMES: GameEntry[] = [
  {
    id: 'most-wanted',
    path: '/most-wanted/',
    name: 'Most Wanted',
    year: 2005,
    summary: 'Cash, cars, bounty, Junkman parts and the Blacklist',
    detect: (b) => b.length === 63596 && hasContainerMagic(b),
    load: async () => erase((await import('./most-wanted/module')).mostWanted),
  },
  {
    id: 'underground-2',
    path: '/underground-2/',
    name: 'Underground 2',
    year: 2004,
    summary: 'Cash, career stage, performance and unique parts',
    detect: (b) => b.length === 54966 && hasContainerMagic(b),
    load: async () => erase((await import('./underground-2/module')).underground2),
  },
];

export const gameById = (id: GameId) => GAMES.find((game) => game.id === id)!;
export const detectGame = (buffer: Uint8Array) => GAMES.find((game) => game.detect(buffer));
