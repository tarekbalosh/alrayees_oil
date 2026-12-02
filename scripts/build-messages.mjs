// Merges messages/src/<namespace>/{en,ar}.json into messages/en.json and messages/ar.json.
// Run: node scripts/build-messages.mjs   (also runs automatically before dev/build)
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', 'messages');
const src = join(root, 'src');
const namespaces = readdirSync(src, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

for (const locale of ['en', 'ar']) {
  const out = {};
  for (const ns of namespaces) {
    const file = join(src, ns, locale + '.json');
    if (existsSync(file)) out[ns] = JSON.parse(readFileSync(file, 'utf8'));
  }
  writeFileSync(join(root, locale + '.json'), JSON.stringify(out, null, 2) + '\n');
}
console.log('messages built:', namespaces.join(', '));
