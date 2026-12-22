// Builds the site into _site: the files as they are, stamped with the commit, plus
// the-dollar-counter.html, the whole game in one file that can be opened or sent anywhere.
//   node scripts/build.mjs <commit sha>
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';

const OUT = '_site';
const STAMP = '__BUILD__';
const FILES = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js', 'src', 'fonts', 'icons', 'docs/Glossary.md'];

function swap(text, find, replacement, where) {
  if (!text.includes(find)) throw new Error(`${where}: nothing to replace for ${find}`);
  return text.replace(find, () => replacement);
}

async function site(sha) {
  await rm(OUT, { recursive: true, force: true });
  for (const file of FILES) {
    await mkdir(dirname(join(OUT, file)), { recursive: true });
    await cp(file, join(OUT, file), { recursive: true });
  }
  for (const file of ['sw.js', 'src/version.js']) {
    const path = join(OUT, file);
    await writeFile(path, swap(await readFile(path, 'utf8'), STAMP, sha, file));
  }
}

const IMPORT = /^import [\s\S]*? from '(\.\/[^']+)';\n/gm;

/** Every module in dependency order, joined into one scope. Clashing names fail the syntax check. */
async function joinModules(entry, seen = new Set()) {
  if (seen.has(entry)) return '';
  seen.add(entry);
  const code = await readFile(entry, 'utf8');
  let before = '';
  for (const [, path] of code.matchAll(IMPORT)) before += await joinModules(posix.join(posix.dirname(entry), path), seen);
  return `${before}\n// ${entry}\n${code.replace(IMPORT, '').replace(/^export /gm, '')}`;
}

async function oneFile() {
  const base64 = async (file) => (await readFile(file)).toString('base64');
  let css = await readFile('styles.css', 'utf8');
  for (const weight of ['400', '700']) {
    for (const font of [`fonts/kalam-latin-${weight}.woff2`, `fonts/kalam-rupee-${weight}.woff2`]) {
      css = swap(css, `url('${font}')`, `url('data:font/woff2;base64,${await base64(font)}')`, 'styles.css');
    }
  }
  css = swap(css, "url('icons/paper.png')", `url('data:image/png;base64,${await base64('icons/paper.png')}')`, 'styles.css');
  const js = swap(await joinModules('src/app.js'), STAMP, 'one-file', 'src/version.js');
  let html = await readFile('index.html', 'utf8');
  html = swap(html, '<link rel="manifest" href="manifest.webmanifest">\n', '', 'index.html');
  html = swap(html, '<link rel="apple-touch-icon" href="icons/icon-180.png">\n', '', 'index.html');
  html = swap(html, 'href="icons/icon.svg"', `href="data:image/svg+xml;base64,${await base64('icons/icon.svg')}"`, 'index.html');
  html = swap(html, '<link rel="stylesheet" href="styles.css">', `<style>\n${css}</style>`, 'index.html');
  html = swap(html, '<script type="module" src="src/app.js"></script>', `<script type="module">${js}</script>`, 'index.html');
  await writeFile(join(OUT, 'the-dollar-counter.html'), html);
  return js;
}

const sha = process.argv[2] ?? 'local';
await site(sha);
const js = await oneFile();
await writeFile(join(OUT, '.joined.mjs'), js);
const { execFileSync } = await import('node:child_process');
try {
  execFileSync(process.execPath, ['--check', join(OUT, '.joined.mjs')], { stdio: 'inherit' });
} finally {
  await rm(join(OUT, '.joined.mjs'));
}
console.log(`Built ${OUT} at ${sha}`);
