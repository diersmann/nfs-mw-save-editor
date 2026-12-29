import type { GameId } from './games/registry';

export const SITE_NAME = 'NFS Classics Save Editor';

export interface PageMeta {
  path: string;
  game: GameId | null;
  title: string;
  description: string;
  /** Link previews. */
  shareTitle: string;
  shareDescription: string;
  shareImage?: { path: string; alt: string };
}

/** Every page the build writes. */
export const PAGES: PageMeta[] = [
  {
    path: '/',
    game: null,
    title: 'NFS Save Editor – Most Wanted (2005) and Underground 2',
    description:
      'Free save editor for classic Need for Speed PC games: Most Wanted (2005) and Underground 2. Change cash, cars, parts and career progress in your browser, with no upload.',
    shareTitle: SITE_NAME,
    shareDescription:
      'Edit Most Wanted (2005) and Underground 2 PC saves in your browser. Your save stays on your device.',
  },
  {
    path: '/most-wanted/',
    game: 'most-wanted',
    title: 'NFS Most Wanted (2005) Save Editor – Free, in Your Browser',
    description:
      'Edit your Need for Speed: Most Wanted (2005) PC save in the browser. Change cash, cars, bounty, Junkman parts and Blacklist progress. Free, with no upload.',
    shareTitle: 'NFS Most Wanted (2005) Save Editor',
    shareDescription:
      'Change cash, cars, bounty, Junkman parts and Blacklist progress in your browser. Your save stays on your device.',
    shareImage: { path: '/og.jpg', alt: 'NFS Most Wanted (2005) save editor, next to a BMW M3 GTR' },
  },
  {
    path: '/underground-2/',
    game: 'underground-2',
    title: 'NFS Underground 2 Save Editor – Free, in Your Browser',
    description:
      'Edit your Need for Speed: Underground 2 PC save in the browser. Change cash, driver name, career stage, performance parts and unique parts. Free, with no upload.',
    shareTitle: 'NFS Underground 2 Save Editor',
    shareDescription:
      'Change cash, career stage, performance parts and unique parts in your browser. Your save stays on your device.',
  },
];

/** The page for an address, with or without the trailing slash. Unknown addresses get the home page. */
export const pageFor = (pathname: string) =>
  PAGES.find((page) => page.path === pathname.replace(/\/*$/, '/')) ?? PAGES[0];
