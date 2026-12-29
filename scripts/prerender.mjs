// Runs after `vite build`. Writes the opening screen into dist/index.html so it can be
// read without JavaScript, and adds the tags and files that need the site's absolute
// address. Set SITE_URL to build for a different one.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const outDir = 'node_modules/.tmp/prerender';
await build({
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir, emptyOutDir: true, copyPublicDir: false },
});
const { render } = await import(new URL(`../${outDir}/entry-server.js`, import.meta.url).href);

const page = new URL('../dist/index.html', import.meta.url);
let html = await readFile(page, 'utf8');

function insert(marker, replacement) {
  if (!html.includes(marker)) throw new Error(`dist/index.html is missing ${marker}`);
  html = html.replace(marker, () => replacement);
}

insert('<div id="root"></div>', `<div id="root">${render()}</div>`);

const { origin } = new URL(process.env.SITE_URL || 'https://nfs.diersmann.eu');
const home = `${origin}/`;
insert(
  '</head>',
  `  <link rel="canonical" href="${home}" />
    <meta property="og:url" content="${home}" />
    <meta property="og:image" content="${origin}/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="NFS Classics save editor for Most Wanted (2005) and Underground 2, next to a BMW M3 GTR" />
  </head>`,
);
await writeFile(
  new URL('../dist/robots.txt', import.meta.url),
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
);
await writeFile(
  new URL('../dist/sitemap.xml', import.meta.url),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${home}</loc></url>\n</urlset>\n`,
);

await writeFile(page, html);
await rm(outDir, { recursive: true, force: true });
console.log('Prerendered dist/index.html');
