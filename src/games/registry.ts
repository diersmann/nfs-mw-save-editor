import { hasContainerMagic } from '../core/eaCrc';
import type { BaseProfile, GameModule } from './types';

export type GameId = 'most-wanted' | 'underground-2';

export interface GameEntry {
  id: GameId;
  name: string;
  detect: (buffer: Uint8Array) => boolean;
  load: () => Promise<GameModule>;
}

/** The shell never looks inside a profile, so it can treat every game's module alike. */
const erase = <P extends BaseProfile>(module: GameModule<P>) => module as unknown as GameModule;

export const GAMES: GameEntry[] = [
  {
    id: 'most-wanted',
    name: 'Most Wanted',
    detect: (b) => b.length === 63596 && hasContainerMagic(b),
    load: async () => erase((await import('./most-wanted/module')).mostWanted),
  },
  {
    id: 'underground-2',
    name: 'Underground 2',
    detect: (b) => b.length === 54966 && hasContainerMagic(b),
    load: async () => erase((await import('./underground-2/module')).underground2),
  },
];

export const gameById = (id: GameId) => GAMES.find((game) => game.id === id)!;
export const detectGame = (buffer: Uint8Array) => GAMES.find((game) => game.detect(buffer));
