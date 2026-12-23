// Checks the unit tests can't make: syntax, the offline file list, the manifest, part names
// against the Glossary, colour contrast, and the version in every place it is written.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const problems = [];
const expect = (ok, message) => { if (!ok) problems.push(message); };
const text = (file) => readFileSync(file, 'utf8');
const list = (dir, end) => readdirSync(dir).filter((f) => f.endsWith(end)).map((f) => `${dir}/${f}`);

/* Syntax */
for (const file of [...list('src', '.js'), ...list('scripts', '.mjs'), ...list('tests', '.mjs'), 'sw.js']) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    problems.push(`${file} does not parse:\n${error.stderr}`);
  }
}

/* Offline file list */
const shell = [...text('sw.js').match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
for (const file of shell) expect(file === './' || existsSync(file), `sw.js lists ${file}, which does not exist`);
const needed = [
  'index.html', 'styles.css', 'manifest.webmanifest',
  ...list('src', '.js'), ...list('fonts', '.woff2'), ...list('icons', '.svg'), ...list('icons', '.png'),
];
for (const file of needed) expect(shell.includes(file), `sw.js does not list ${file}`);

/* Manifest and icons */
const manifest = JSON.parse(text('manifest.webmanifest'));
for (const key of ['start_url', 'scope']) expect(manifest[key] === './', `manifest ${key} is not relative`);
expect(manifest.icons.some((i) => i.purpose === 'maskable'), 'manifest has no maskable icon');
for (const icon of manifest.icons.filter((i) => i.type === 'image/png')) {
  const size = readFileSync(icon.src).readUInt32BE(16);
  expect(icon.sizes === `${size}x${size}`, `${icon.src} is ${size} wide, not ${icon.sizes}`);
}

/* Part names */
const code = list('src', '.js').filter((f) => !/dev-mode|debug/.test(f)).map(text).join('\n');
const used = new Set([...code.matchAll(/(?:'data-part'|\bpart): '([\w-]+)'/g)].map((m) => m[1]));
const named = new Set([...text('docs/Glossary.md').matchAll(/^\| `([\w-]+)` \|/gm)].map((m) => m[1]));
for (const part of used) expect(named.has(part), `docs/Glossary.md does not name ${part}`);
for (const part of named) expect(used.has(part), `docs/Glossary.md names ${part}, which no longer exists`);

/* Contrast */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const css = text('styles.css');
for (const theme of ['light', 'dark']) {
  const block = css.match(new RegExp(`^:root\\[data-theme='${theme}'\\] \\{([\\s\\S]*?)\\n\\}`, 'm'))[1];
  const token = Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  // Ink must read on paper and on every wash it is drawn over.
  const washes = ['card', 'ochre', 'sage', 'clay', 'brick', 'moss', 'wood', 'mist', 'skin', 'pale'];
  const pairs = [
    ['fg', 'bg', 10], ['fg', 'surface', 10], ['muted', 'bg', 4.5], ['muted', 'surface', 4.5],
    ['accent', 'bg', 4.5], ['accent', 'surface', 4.5], ['bg', 'fg', 4.5],
    ...washes.map((wash) => ['fg', wash, 3]),
  ];
  for (const [front, back, least] of pairs) {
    const got = contrast(token[front], token[back]);
    expect(got >= least, `${theme}: ${front} on ${back} is ${got.toFixed(2)}, under ${least}`);
  }
}
const rules = css.replace(/^(:root|@media \(color-gamut)[\s\S]*?\n\}/gm, '');
expect(!/#[0-9a-f]{3,8}\b(?!\w* \{)/i.test(rules.replace(/#(app|curtain)\b/g, '')), 'styles.css uses a literal colour outside the tokens');

/* Version */
const version = text('src/version.js').match(/VERSION = '([^']+)'/)[1];
expect(JSON.parse(text('package.json')).version === version, 'package.json has a different version');
expect(text('PROGRESS.md').match(/^### (\S+)/m)?.[1] === version, 'the newest PROGRESS.md changelog entry has a different version');

if (problems.length) {
  console.error(problems.map((p) => `- ${p}`).join('\n'));
  process.exit(1);
}
console.log(`Checks passed: ${shell.length} offline files, ${used.size} named parts, version ${version}`);
