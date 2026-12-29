<img src="assets/icon.svg" width="64" height="64" alt="">

# NFS Classics Save Editor

Edit your PC saves from *Need for Speed: Most Wanted* (2005) and *Need for Speed: Underground 2* in the browser. Change your cash, cars, parts and career progress, then export a new copy. Your save never leaves your device.

**[nfs.diersmann.eu](https://nfs.diersmann.eu)**

![Opening screen with a 3D BMW M3 GTR and a drop area for the save file](docs/opening-screen.webp)

## What you can change

### Most Wanted (2005)

- **Profile:** alias and cash
- **Garage:** add cars, swap models, set performance parts, and edit bounty, heat, impound strikes, escapes and busts for each car
- **Markers:** Junkman parts, visual parts, and police and bonus markers in the backroom
- **Blacklist:** your current rival, from #15 to #1

### Underground 2

- **Profile:** driver name, cash and career stage
- **Garage:** set each performance category to stock, street, pro or extreme, and fit unique parts, for the career cars you own

The stored performance totals for street parts are estimates. Adding or swapping cars and editing visual parts aren't supported yet.

### Every game

The Changes tab lists the old and new value of every edit. Bytes the editor doesn't understand are kept as they were, and the checksums are recalculated on export. It can also repair a save that the game rejects because of a wrong checksum.

![Garage tab showing three cars and the selected car's pursuit record and parts](docs/garage.webp)

## Edit a save

1. Close the game and back up your save folder.
2. Open the save. It has no file extension, and the editor detects the game.
   - Most Wanted: `Documents\NFS Most Wanted\<alias>\<alias>`
   - Underground 2: `%LOCALAPPDATA%\NFS Underground 2\<driver>\<driver>`
3. Make your changes and export the new copy.
4. Replace the file in the save folder. The file and its folder must both be named after your alias or driver.

To look around without a save, choose **Try a demo** on a game's page.

**Supported:** PC saves from Most Wanted v1.3 and Black Edition (63,596 bytes), and from Underground 2 (54,966 bytes). Console saves and the 2012 *Most Wanted* won't open.

## Development

You need Node.js 22 or newer.

```sh
npm ci
npm run dev
npm test
```

Each game lives in its own folder in `src/games` and is listed in `src/games/registry.ts`. Checksums and other code shared between games are in `src/core`.

## Deployment

```sh
npm run build
```

Serve the contents of `dist/` from the root of a domain or subdomain with any static web server. There is no backend.

The build writes the home page and each game's page as HTML so search engines can read them without JavaScript. It also adds the canonical links, link preview image, `robots.txt` and `sitemap.xml` for `https://nfs.diersmann.eu`. To host it somewhere else, set `SITE_URL` when you build:

```sh
SITE_URL=https://example.com npm run build
```

## Credits

The 3D car is based on ["BMW M3 GTR - NFS MW"](https://sketchfab.com/3d-models/bmw-m3-gtr-nfs-mw-d90658fa572a48d7b4fff084f354bbde) by Q.SARDOR, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [model-credits.txt](public/model-credits.txt) for the changes.

Underground 2 save format research and test saves come from [hackch/NFSU2-Savegame-Editor](https://github.com/hackch/NFSU2-Savegame-Editor) and [Starladdey/nfsu2-save-editor](https://github.com/Starladdey/nfsu2-save-editor), both MIT licensed. See [THIRD-PARTY.txt](src/games/underground-2/THIRD-PARTY.txt).

Unofficial fan project. Not affiliated with or endorsed by EA or BMW.

Created in [T3 Code](https://t3.codes).
