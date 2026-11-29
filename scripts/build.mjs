import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'public');
const output = join(root, 'dist');
const config = JSON.parse(await readFile(join(root, 'site.config.json'), 'utf8'));
const url = new URL(config.url);
if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
  throw new Error('site.config.json: url must be an HTTPS origin without a path.');
}
const origin = url.origin;

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(source, output, { recursive: true });

// Keep a fresh page from reusing styles from an older layout.
const stylesheetVersion = createHash('sha256')
  .update(await readFile(join(output, 'assets/css/style.css')))
  .digest('hex').slice(0, 12);

async function render(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await render(path);
    else if (entry.name.endsWith('.html')) {
      const text = (await readFile(path, 'utf8'))
        .replaceAll('{{SITE_URL}}', origin)
        .replace(/href="(\/?assets\/css\/style\.css)"/g, (_, href) => `href="${href}?v=${stylesheetVersion}"`);
      await writeFile(path, text);
    }
  }
}
await render(output);
await writeFile(join(output, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile(join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n</urlset>\n`);
console.log(`Built static website in dist/ (canonical: ${origin}/).`);
