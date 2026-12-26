// Checks that every script parses, every file the page and service worker name exists,
// and that the content file is valid JSON. Run before every commit: npm run check
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const problems = [];
const js = ['sw.js', ...readdirSync('src').map((f) => join('src', f)), ...readdirSync('scripts').map((f) => join('scripts', f))].filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
for (const file of js) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    problems.push(`${file} does not parse: ${error.stderr}`);
  }
}

try {
  JSON.parse(readFileSync('content/regency-1811.json', 'utf8'));
  JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
} catch (error) {
  problems.push(`JSON: ${error.message}`);
}

const html = readFileSync('index.html', 'utf8');
for (const [, ref] of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) if (!existsSync(ref)) problems.push(`index.html names a missing file: ${ref}`);

const sw = readFileSync('sw.js', 'utf8');
const shell = JSON.parse(sw.match(/const SHELL = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
for (const path of shell) if (path !== './' && !existsSync(path)) problems.push(`sw.js caches a missing file: ${path}`);
for (const file of readdirSync('src')) if (!shell.includes(`src/${file}`)) problems.push(`sw.js does not cache src/${file}`);

const content = JSON.parse(readFileSync('content/regency-1811.json', 'utf8'));
if (content.meta.coverImage && !existsSync(content.meta.coverImage)) problems.push(`meta: coverImage ${content.meta.coverImage} is missing`);
for (const life of content.lives) {
  if (life.portrait && !existsSync(life.portrait)) problems.push(`${life.id}: portrait ${life.portrait} is missing`);
  for (const entry of life.timeline) {
    if (entry.scene?.image && !existsSync(entry.scene.image)) problems.push(`${life.id}: image ${entry.scene.image} is missing`);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`Checked ${js.length} scripts, the content file and the page.`);
