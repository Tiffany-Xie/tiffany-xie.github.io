import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
const config = JSON.parse(await readFile(join(root, 'site.config.json'), 'utf8'));
const errors = [];
const htmlByPath = new Map();
const paths = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else paths.push(path);
  }
}
await walk(output);
for (const path of paths) {
  const name = relative(output, path);
  if (extname(path) === '.html') htmlByPath.set(path, await readFile(path, 'utf8'));
  if (name.startsWith('.') || /(^|\/)(README|AGENTS|site\.config|scripts)(\.|\/|$)/i.test(name)) {
    errors.push(`Non-public project file included in dist/: ${name}`);
  }
  if (extname(path) === '.js') {
    try { execFileSync(process.execPath, ['--check', path], { stdio: 'pipe' }); }
    catch (error) { errors.push(`JavaScript syntax: ${name}\n${error.stderr}`); }
  }
}

async function checkReference(from, reference) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(reference)) return;
  const [rawPath, fragment] = reference.split('#', 2);
  let decoded;
  try { decoded = decodeURIComponent(rawPath.split('?')[0]); }
  catch { errors.push(`Invalid URL in ${relative(output, from)}: ${reference}`); return; }
  let target = decoded.startsWith('/') ? resolve(output, '.' + decoded) : resolve(dirname(from), decoded || '.');
  if (!decoded) target = from;
  if (target !== output && !target.startsWith(output + sep)) {
    errors.push(`Reference leaves published directory: ${reference}`); return;
  }
  try {
    if ((await stat(target)).isDirectory()) target = join(target, 'index.html');
    await stat(target);
  } catch { errors.push(`Missing asset in ${relative(output, from)}: ${reference}`); return; }
  if (fragment && htmlByPath.has(target)) {
    const ids = new Set([...htmlByPath.get(target).matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]));
    if (!ids.has(fragment)) errors.push(`Missing anchor in ${relative(output, from)}: ${reference}`);
  }
}

for (const [path, original] of htmlByPath) {
  const html = original.replace(/<!--[\s\S]*?-->/g, '');
  if (/\{\{[^}]+\}\}/.test(html)) errors.push(`Unrendered template in ${relative(output, path)}`);
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  if (new Set(ids).size !== ids.length) errors.push(`Duplicate HTML IDs in ${relative(output, path)}`);
  for (const match of html.matchAll(/\b(?:href|src|data-structure)=["']([^"']+)["']/g)) {
    await checkReference(path, match[1]);
  }
  for (const match of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt=/.test(match[0])) errors.push(`Image needs alt text in ${relative(output, path)}`);
  }
}
for (const path of paths.filter(p => extname(p) === '.css')) {
  const css = await readFile(path, 'utf8');
  for (const match of css.matchAll(/url\(\s*["']?([^\s)'";]+)["']?\s*\)/g)) await checkReference(path, match[1]);
}

const homepage = htmlByPath.get(join(output, 'index.html')) || '';
assert(homepage, 'dist/index.html must exist.');
if (!homepage.includes(`<link rel="canonical" href="${new URL(config.url).origin}/">`)) errors.push('Canonical URL does not match site.config.json.');
for (const required of ['404.html', 'favicon.svg', 'robots.txt', 'sitemap.xml', '_headers']) {
  try { await stat(join(output, required)); }
  catch { errors.push(`Missing production file: ${required}`); }
}
if (errors.length) {
  console.error(errors.map(error => `- ${error}`).join('\n'));
  process.exit(1);
}
console.log(`Checks passed: ${paths.length} published files; local links, anchors, JavaScript syntax, metadata, and error page.`);
