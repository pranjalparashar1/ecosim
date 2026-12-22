// Redraws the PNG icons from icons/icon.svg. Run by hand after changing the SVG.
// Needs Playwright: npm install --no-save playwright && node scripts/icons.mjs
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const svg = await readFile('icons/icon.svg', 'utf8');
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: `icons/icon-${size}.png` });
}
await browser.close();
