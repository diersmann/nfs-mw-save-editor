<img src="assets/icon.svg" width="64" height="64" alt="">

# NFS Most Wanted (2005) save editor

Edit your *Need for Speed: Most Wanted* (2005) PC save in the browser. Change your cash, cars, bounty, Junkman parts and Blacklist progress, then export a new copy. Your save never leaves your device.

**[nfs.diersmann.eu](https://nfs.diersmann.eu)**

![Opening screen with a 3D BMW M3 GTR and a drop area for the save file](docs/opening-screen.webp)

## What you can change

- **Profile:** alias and cash
- **Garage:** add cars, swap models, set performance parts, and edit bounty, heat, impound strikes, escapes and busts for each car
- **Markers:** Junkman parts, visual parts, and police and bonus markers in the backroom
- **Blacklist:** your current rival, from #15 to #1

The Changes tab lists the old and new value of every edit. Bytes the editor doesn't understand are kept as they were, and the checksum is recalculated on export. It can also repair a save that the game rejects because of a wrong checksum.

![Garage tab showing three cars and the selected car's pursuit record and parts](docs/garage.webp)

## Edit a save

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

The fonts are [Archivo](https://github.com/Omnibus-Type/Archivo) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), both under the [SIL Open Font License 1.1](https://openfontlicense.org).

Unofficial fan project. Not affiliated with or endorsed by EA or BMW.

Created in [T3 Code](https://t3.codes).
