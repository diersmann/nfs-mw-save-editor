<img src="assets/icon.svg" width="64" height="64" alt="">

# NFS Classics Save Editor

Edit your PC saves from *Need for Speed: Most Wanted* (2005) and *Need for Speed: Underground 2* in the browser. Change your cash, cars, parts and career progress, then export a new copy. Your save never leaves your device.

**[nfs.diersmann.eu](https://nfs.diersmann.eu)**

![Opening screen with a 3D BMW M3 GTR and a card for opening the save file](docs/opening-screen.webp)

## What you can change

### Most Wanted (2005)

- **Blacklist:** your current rival, and your race wins and milestones for each of the 15
- **Cash and alias**
- **Backroom:** Junkman parts, visual parts, and police and bonus markers
- **Cars:** add cars, swap models, set performance parts, and edit bounty, heat, impound strikes, escapes and busts for each car

Shortcuts cover the common jobs, like adding a Junkman set, maxing out every car, or completing everything a rival asks for.

![The editor: the Blacklist on the left, and what you still need for Webster, cash, backroom and cars on the right](docs/editor.webp)

### Underground 2

- **Career:** your stage, from the prologue to the end. Earlier races aren't marked as won
- **Cash and driver name**
- **Cars:** set each performance category to stock, street, pro or extreme, and fit unique parts, for the career cars you own

The performance totals stored for street parts are estimates. Adding or swapping cars and editing visual parts aren't supported yet.

### Every game

You can undo every edit, and see its old and new value before you export. Bytes the editor doesn't understand are kept as they were, and the checksums are recalculated on export. It can also repair a save that the game rejects because of a wrong checksum.

![A car's panel with its upgrades, Junkman parts and pursuit record](docs/car.webp)

## Edit a save

> [!WARNING]
> Back up your save before you edit it. You use this editor at your own risk. The author takes no responsibility for corrupted or broken saves.

1. Close the game and back up your save folder.
2. Open the save. It has no file extension, and the editor detects the game.
   - Most Wanted: `Documents\NFS Most Wanted\<alias>\<alias>`
   - Underground 2: `%LOCALAPPDATA%\NFS Underground 2\<driver>\<driver>`
3. Make your changes and export the new copy.
4. Replace the file in the save folder. The file and its folder must both be named after your alias or driver.

To look around without a save, choose **Try a demo**, or add `?demo=1` (Most Wanted) or `?demo=underground-2` to the address.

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

Every push to `main` is tested and built by [GitHub Actions](.github/workflows/deploy.yml). If that passes, the built site goes to the `site` branch, and the server installs it within about a minute. The server only makes outgoing requests, so GitHub needs no access to it.

To set up a Debian server, copy the [deploy](deploy) folder to it and run `sh install.sh` there as root. To see past deployments, run `journalctl -u nfs-site`.

To build it yourself:

```sh
npm run build
```

Serve the contents of `dist/` from the root of a domain or subdomain with any static web server. There is no backend.

The build writes the opening screen into `index.html` so search engines can read it without JavaScript. It also adds the canonical link, link preview image, `robots.txt` and `sitemap.xml` for `https://nfs.diersmann.eu`. To host it somewhere else, set `SITE_URL` when you build:

```sh
SITE_URL=https://example.com npm run build
```

## License and credits

The code is available under the [MIT License](LICENSE). The 3D car, images of it and the fonts are not covered by it and keep their own licenses.

The 3D car is based on ["BMW M3 GTR - NFS MW"](https://sketchfab.com/3d-models/bmw-m3-gtr-nfs-mw-d90658fa572a48d7b4fff084f354bbde) by Q.SARDOR, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [model-credits.txt](public/model-credits.txt) for the changes.

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo), [Big Shoulders](https://github.com/xotypeco/big_shoulders) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), all under the [SIL Open Font License 1.1](https://openfontlicense.org).

Which races count towards each rival was checked against the list in [sprintstate/nfs-mw-save-editor](https://github.com/sprintstate/nfs-mw-save-editor). The save layout for race wins and milestones comes from the [nfsmw](https://github.com/dbalatoni13/nfsmw) and [reNFSMW](https://github.com/Romalu86/reNFSMW) decompilation projects.

Underground 2 save format research and test saves come from [hackch/NFSU2-Savegame-Editor](https://github.com/hackch/NFSU2-Savegame-Editor) and [Starladdey/nfsu2-save-editor](https://github.com/Starladdey/nfsu2-save-editor), both MIT licensed. See [THIRD-PARTY.txt](src/games/underground-2/THIRD-PARTY.txt).

Unofficial fan project. Not affiliated with or endorsed by EA or BMW.

Created in [T3 Code](https://t3.codes).
