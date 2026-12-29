// Runs after `vite build`. Writes one HTML file per page in src/site.ts, with its opening
// screen readable without JavaScript, and adds the tags and files that need the site's
// absolute address. Set SITE_URL to build for a different one.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const outDir = 'node_modules/.tmp/prerender';
await build({
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir, emptyOutDir: true, copyPublicDir: false },
});
const { render, PAGES, SITE_NAME } = await import(new URL(`../${outDir}/entry-server.js`, import.meta.url).href);

const dist = new URL('../dist/', import.meta.url);
const template = await readFile(new URL('index.html', dist), 'utf8');
const { origin } = new URL(process.env.SITE_URL || 'https://nfs.diersmann.eu');

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const meta = (key, name, content) => `<meta ${key}="${name}" content="${escape(content)}" />`;

for (const page of PAGES) {
  let html = template;
  const insert = (marker, replacement) => {
    if (!html.includes(marker)) throw new Error(`dist/index.html is missing ${marker}`);
    html = html.replace(marker, () => replacement);
  };
  const url = origin + page.path;
  const image = page.shareImage;
  insert('<div id="root"></div>', `<div id="root">${render(page.path)}</div>`);
  insert(
    `<title>${SITE_NAME}</title>`,
    [
      `<title>${escape(page.title)}</title>`,
      meta('name', 'description', page.description),
      `<link rel="canonical" href="${url}" />`,
      meta('property', 'og:type', 'website'),
      meta('property', 'og:site_name', SITE_NAME),
      meta('property', 'og:title', page.shareTitle),
      meta('property', 'og:description', page.shareDescription),
      meta('property', 'og:url', url),
      ...(image
        ? [
            meta('property', 'og:image', origin + image.path),
            meta('property', 'og:image:width', '1200'),
            meta('property', 'og:image:height', '630'),
            meta('property', 'og:image:alt', image.alt),
          ]
        : []),
      meta('name', 'twitter:card', image ? 'summary_large_image' : 'summary'),
    ].join('\n    '),
  );
  const folder = new URL(`.${page.path}`, dist);
  await mkdir(folder, { recursive: true });
  await writeFile(new URL('index.html', folder), html);
}

await writeFile(new URL('robots.txt', dist), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(
    ({ path }) => `  <url><loc>${origin}${path}</loc></url>\n`,
  ).join('')}</urlset>\n`,
);

await rm(outDir, { recursive: true, force: true });
console.log(`Prerendered ${PAGES.length} pages`);
