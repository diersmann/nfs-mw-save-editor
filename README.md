<img src="assets/icon.svg" width="64" height="64" alt="">

# NFS Most Wanted (2005) save editor

Edit your *Need for Speed: Most Wanted* (2005) PC save in the browser. Change your cash, cars, bounty, Junkman parts and Blacklist progress, then export a new copy. Your save never leaves your device.

**[nfs.diersmann.eu](https://nfs.diersmann.eu)**

![Opening screen with a 3D BMW M3 GTR and a card for opening the save file](docs/opening-screen.webp)

## What you can change

- **Blacklist:** your current rival, and your race wins and milestones for each of the 15
- **Cash and alias**
- **Backroom:** Junkman parts, visual parts, and police and bonus markers
- **Cars:** add cars, swap models, set performance parts, and edit bounty, heat, impound strikes, escapes and busts for each car

Shortcuts cover the common jobs, like adding a Junkman set, maxing out every car, or completing everything a rival asks for. You can undo any of them.

![The editor: the Blacklist on the left, and what you still need for Webster, cash, backroom and cars on the right](docs/editor.webp)

You can see the old and new value of every edit before you export. Bytes the editor doesn't understand are kept as they were, and the checksum is recalculated on export. It can also repair a save that the game rejects because of a wrong checksum.

![A car's panel with its upgrades, Junkman parts and pursuit record](docs/car.webp)

## Edit a save

> [!WARNING]
> Back up your save before you edit it. You use this editor at your own risk. The author takes no responsibility for corrupted or broken saves.

1. Close the game and back up your save folder.
2. Open the save from `Documents\NFS Most Wanted\<alias>\<alias>`. It has no file extension.
3. Make your changes and export the new copy.
4. Replace the file in the save folder. The file and its folder must both be named after your alias.

To look around without a save, choose **Try a demo** or add `?demo=1` to the address.

**Supported:** PC saves from v1.3 and Black Edition (63,596 bytes). Console saves and the 2012 *Most Wanted* won't open.

## Development

You need Node.js 22 or newer.

```sh
npm ci
npm run dev
npm test
```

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

Unofficial fan project. Not affiliated with or endorsed by EA or BMW.

Created in [T3 Code](https://t3.codes).
