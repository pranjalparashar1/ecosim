// Copies the site into _site and stamps the commit into the service worker and version file.
//   node scripts/build.mjs <commit sha>
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

const OUT = '_site';
const STAMP = '__BUILD__';
const FILES = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'src', 'content', 'icons', 'images'];

const sha = process.argv[2] ?? 'local';
await rm(OUT, { recursive: true, force: true });
for (const file of FILES) {
  if (!existsSync(file)) continue;
  await mkdir(dirname(join(OUT, file)), { recursive: true });
  await cp(file, join(OUT, file), { recursive: true });
}
for (const file of ['sw.js', 'src/version.js']) {
  const path = join(OUT, file);
  const text = await readFile(path, 'utf8');
  if (!text.includes(STAMP)) throw new Error(`${file}: no ${STAMP} to replace`);
  await writeFile(path, text.replace(STAMP, sha));
}
await writeFile(join(OUT, '.nojekyll'), '');
console.log(`Built ${OUT} at ${sha}`);
