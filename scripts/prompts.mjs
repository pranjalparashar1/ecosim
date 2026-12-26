// Writes docs/image-prompts.md from the content file: the style sentence and one prompt
// per scene and per life, ready to paste into an image tool.  npm run prompts
import { readFileSync, writeFileSync } from 'node:fs';
import { imagePath, imagePrompts } from '../src/engine.js';

const content = JSON.parse(readFileSync('content/regency-1811.json', 'utf8'));
const lines = [
  '# Picture prompts',
  '',
  `Generated from \`content/regency-1811.json\` by \`npm run prompts\`. Edit the content file, not this one.`,
  '',
  'Every prompt ends with the same style sentence, so the pictures look like one set:',
  '',
  `> ${content.meta.styleSentence}`,
  '',
  'Save each picture as the file named under it (a landscape image, about 1600 × 900, JPEG), put it in `images/`, and add `"image": "images/<file>"` to that scene in the content file. Portraits are not shown yet.',
  '',
];
for (const p of imagePrompts(content)) {
  const [lifeId, n] = p.id.split(/-(?=\d+$|portrait$)/);
  const file = n === 'portrait' ? `images/${lifeId}-portrait.jpg` : imagePath(lifeId, Number(n) - 1);
  lines.push(`## ${p.title}`, '', `File: \`${file}\``, '', p.prompt, '');
}
writeFileSync('docs/image-prompts.md', lines.join('\n'));
console.log(`Wrote docs/image-prompts.md`);
