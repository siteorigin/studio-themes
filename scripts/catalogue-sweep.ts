/**
 * The catalogue's sweep: which archives, pictures and previews files in its bucket neither the published index nor a
 * previews file it names lists any more, and which of them may be deleted now (shared/catalogue.ts sweepPlan).
 * scripts/catalogue-sweep.sh lists the bucket, runs this, and deletes what it says.
 *
 *   npm run catalogue:sweep -- --current <index.json> --previews <dir> --objects <objects.json> --out <plan.json>
 *
 * `--current` is the published index, `--previews` a folder of the previews files it names (`<sha256>.json`; it fails,
 * and nothing is deleted, if one is missing or is not the file the index names), and `--objects` the bucket's archives,
 * pictures and previews files (`[{ "key", "lastModified" }]`). Options: `--base-url <url>` (CATALOGUE_BASE_URL, or
 * https://themes.siteorigin.com/), `--now <ISO time>`, and `--test-key`, which reads an index signed with this
 * repository's catalogue test key rather than one the pinned Studio trusts (for trying it out). It writes `<plan.json>`:
 * `{ "remove": [keys], "waiting": [keys] }`. It needs no key: the index is only read, and checked as an app checks it.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TRUSTED_CATALOGUE_KEYS } from '@builder/main/packs/catalogue-index';
import { catalogueTestKey, lastNamingChange, readPublished, sweepPlan, verifyingKeys, type BucketObject } from '../shared/catalogue';

const args = process.argv.slice(2);
const OPTIONS = ['current', 'previews', 'objects', 'out', 'base-url', 'now'];
for (let i = 0; i < args.length; i++) {
  const name = args[i].replace(/^--/, '');
  if (OPTIONS.includes(name) && args[i].startsWith('--') && i + 1 < args.length) i++;
  else if (args[i] !== '--test-key') throw new Error(`Unknown or incomplete argument ${args[i]}: see scripts/catalogue-sweep.ts.`);
}
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const need = (name: string) => opt(name) ?? (() => { throw new Error(`Pass --${name}: see scripts/catalogue-sweep.ts.`); })();
const time = (name: string, value: string) => {
  const t = new Date(value);
  if (Number.isNaN(t.getTime())) throw new Error(`--${name} ${value} is not a time.`);
  return t;
};

const now = opt('now') ? time('now', opt('now')!) : new Date();
const baseUrl = opt('base-url') ?? process.env.CATALOGUE_BASE_URL ?? 'https://themes.siteorigin.com/';
const keys = args.includes('--test-key') ? verifyingKeys(catalogueTestKey()) : TRUSTED_CATALOGUE_KEYS;
const { index } = readPublished(readFileSync(need('current')), keys, now);
const objects = JSON.parse(readFileSync(need('objects'), 'utf8')) as BucketObject[];
if (!Array.isArray(objects) || !objects.every((o) => typeof o?.key === 'string' && typeof o?.lastModified === 'string'))
  throw new Error(`${opt('objects')} is not a list of { key, lastModified }.`);
const lists = need('previews');
const previews = new Map(readdirSync(lists).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -'.json'.length), readFileSync(join(lists, f))]));
const plan = sweepPlan(index, baseUrl, objects, now, previews);
writeFileSync(need('out'), JSON.stringify(plan, null, 2) + '\n');
console.log(
  `Index ${index.sequence}, last published at ${lastNamingChange(index).toISOString()}: ${objects.length} archives, pictures and previews files in the bucket, ${plan.remove.length} to delete now, ${plan.waiting.length} no longer named and kept until 14 days after that.`
);
