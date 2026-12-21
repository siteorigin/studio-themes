/** `npm run catalogue`: see scripts/catalogue.ts, which runs this once it holds the catalogue key. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  catalogueKey,
  nextIndex,
  readPublished,
  separatePreviews,
  signIndex,
  signedSize,
  stageRelease,
  verifyingKeys,
  writeOutput,
  readEditorial,
  type PublishedIndex,
  type IndexDetails,
  type ReleaseRecord,
  type Revocation,
  type StagedRelease
} from '../shared/catalogue';
import type { CatalogueFeatured } from '@catalogue/catalogue-index';
import { takeCatalogueKey } from './catalogue-key';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const FLAGS = ['first', 'renew', 'require-production'];
const OPTIONS = ['releases', 'current', 'out', 'base-url', 'key-id', 'key-file', 'now'];
for (let i = 0; i < args.length; i++) {
  const name = args[i].replace(/^--/, '');
  if (OPTIONS.includes(name) && args[i].startsWith('--') && i + 1 < args.length) i++;
  else if (!FLAGS.includes(name) || !args[i].startsWith('--')) throw new Error(`Unknown or incomplete argument ${args[i]}: see scripts/catalogue.ts.`);
}
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const flag = (name: string) => args.includes(`--${name}`);

const renew = flag('renew');
const first = flag('first');
const releasesDir = opt('releases');
const currentFile = opt('current');
const requireProduction = flag('require-production');
const out = resolve(opt('out') ?? join(root, '.tmp', 'catalogue'));
const baseUrl = opt('base-url') ?? process.env.CATALOGUE_BASE_URL ?? 'https://themes.siteorigin.com/';
const now = opt('now') ? new Date(opt('now')!) : new Date();
if (Number.isNaN(now.getTime())) throw new Error(`--now ${opt('now')} is not a time.`);
if (!/^https:\/\//.test(baseUrl)) throw new Error(`The catalogue's base URL must be https: ${baseUrl}`);
if (renew && (releasesDir || first)) throw new Error('--renew re-signs the published index alone: it takes neither --releases nor --first.');
if (!renew && !releasesDir) throw new Error('Pass --releases <dir> (a release run\'s sopack-release artifact), or --renew.');
// The first index is asked for by name, so a published index that could not be fetched is never taken for none.
if (!first && !currentFile) throw new Error('Pass --current <index.json> (the index published now), or --first when none is.');
if (first && currentFile) throw new Error('Pass --current or --first, not both.');

// The key is settled before anything is read, so a key that is set up wrong fails at once.
const keyFile = opt('key-file');
const key = catalogueKey({ privateKeyPem: keyFile ? readFileSync(keyFile, 'utf8') : takeCatalogueKey(), keyId: opt('key-id'), requireProduction });
if (!key.production) console.warn(`⚠ Signed with this repository's catalogue test key (${key.keyId}), not SiteOrigin's catalogue key: the index is not publishable.`);

const published: PublishedIndex | null = currentFile ? readPublished(readFileSync(currentFile), verifyingKeys(key), now) : null;

/** The app version Studio at `commit` is: the lowest a release built against it runs in. */
function appVersionAt(commit: string): string {
  // A full commit ID and nothing else reaches git, so a record can't name a ref or pass an option.
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`"${commit}" is not a Studio commit ID.`);
  const builder = join(root, 'studio');
  const read = () => JSON.parse(execFileSync('git', ['-C', builder, 'show', `${commit}:package.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).version as string;
  try {
    return read();
  } catch {
    // A shallow submodule may not hold the commit a release was built against: fetch just that one.
    execFileSync('git', ['-C', builder, 'fetch', '--quiet', '--depth', '1', 'origin', commit], { stdio: 'inherit' });
    return read();
  }
}

// The files read out of the archives and the previews files live in the output. Only what this writes is cleared first:
// the index, the plan and those folders.
const work = join(out, 'files');
for (const f of [work, join(out, 'previews'), join(out, 'index.json'), join(out, 'uploads.json')]) rmSync(f, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
{
  const publishedAt = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const staged: StagedRelease[] = [];
  if (releasesDir) {
    const dirs = readdirSync(releasesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(join(releasesDir, e.name, 'release.json')))
      .map((e) => resolve(releasesDir, e.name))
      .sort();
    if (!dirs.length) throw new Error(`${releasesDir} holds no release (a folder with a release.json).`);
    for (const dir of dirs) {
      const record = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8')) as ReleaseRecord;
      staged.push(await stageRelease(dir, { baseUrl, appMin: appVersionAt(record.source.builder), publishedAt, work: join(work, record.id), requireProduction }));
    }
  }
  const revocations: Revocation[] = renew ? [] : JSON.parse(readFileSync(join(root, 'catalogue', 'revoked.json'), 'utf8'));
  // Reviewed files: the designs the gallery leads with, in order, and each theme's rating and launch date. Both are
  // applied by a renewal too, which uploads the index alone, so a change to either needs no theme release.
  const reviewed = (): IndexDetails => {
    const featured = JSON.parse(readFileSync(join(root, 'catalogue', 'featured.json'), 'utf8')) as unknown;
    const editorial = readEditorial(JSON.parse(readFileSync(join(root, 'catalogue', 'editorial.json'), 'utf8')));
    if (!Array.isArray(featured)) throw new Error('catalogue/featured.json is not a list.');
    return { featured: featured as CatalogueFeatured[], editorial };
  };
  let next: ReturnType<typeof nextIndex>;
  if (!renew) {
    const details = reviewed();
    // A theme reaches the catalogue rated and dated by hand: its entry is reviewed with it.
    const unlisted = staged.filter((s) => !Object.hasOwn(details.editorial!, s.theme.id)).map((s) => s.theme.id);
    if (unlisted.length) throw new Error(`catalogue/editorial.json has no rating and launch date for ${unlisted.join(', ')}: add them before publishing.`);
    next = nextIndex(published?.index ?? null, staged, revocations, now, undefined, details);
  } else {
    // A renewal keeps the index from lapsing whatever the reviewed files say: if they can't be read, or the index they
    // make can't be signed, it re-signs the published one as it is, and says why.
    try {
      next = nextIndex(published?.index ?? null, staged, revocations, now, undefined, reviewed());
      signIndex(next.index, key, published?.seen ?? null, now);
    } catch (e) {
      console.warn(`⚠ catalogue/featured.json or catalogue/editorial.json makes no index that can be signed (${(e as Error).message}): renewed without them.`);
      next = nextIndex(published?.index ?? null, staged, revocations, now);
    }
  }
  if (next.unfeatured.length) {
    const say = `catalogue/featured.json features ${next.unfeatured.join(', ')}, which no listed release offers.`;
    // A renewal keeps the index from lapsing whatever the file says; a publish stops, so the file is fixed first.
    if (!renew) throw new Error(`${say} Take them out, or publish the release that offers them.`);
    console.warn(`⚠ ${say} Left out of the index.`);
  }
  if (next.clashes.length) {
    // As with the featured order: a renewal applies every other entry and leaves these as the index had them; a
    // publish stops, so the file is fixed first.
    if (!renew) throw new Error(next.clashes.join('\n'));
    for (const c of next.clashes) console.warn(`⚠ ${c} Left as the index had it.`);
  }
  // A publish puts every listed release's pictures in a previews file, uploaded before the index that names it. A renewal
  // may write the index alone, so it leaves each release listed as it was published.
  const { index, files: previews } = renew ? { index: next.index, files: [] } : separatePreviews(next.index, baseUrl);
  // Said before signing, which refuses an index with no room left.
  const number = (n: number) => n.toLocaleString('en-US');
  const size = signedSize(index, key.keyId);
  console.log(
    `Projected index: ${number(size.bytes)} bytes signed, ${((size.bytes / size.limit) * 100).toFixed(1)}% of the ${number(size.limit)} Studio reads, ` +
      (size.left >= 0 ? `${number(size.left)} left.` : `${number(-size.left)} too many.`)
  );
  const signed = signIndex(index, key, published?.seen ?? null, now);
  const { planFile, plan } = writeOutput(out, signed, [...next.added, ...next.enriched], previews);
  const renders = (o: { renders?: unknown[] }) => o.renders?.length ?? 0;
  for (const s of next.added)
    console.log(`+ ${s.theme.id} ${s.release.version}: manifest ${s.release.digest.slice(0, 12)}, ${s.release.offers.siteKits.length} kits, ${s.release.offers.covers.length} covers, ${renders(s.release.offers)} full-length captures, runs in ${s.release.compatibility.app.min} and later`);
  for (const e of next.enriched) console.log(`~ ${e.theme} ${e.version}: already published, the same release, now with its counts and ${e.files.length} new full-length captures`);
  for (const p of previews) console.log(`> ${p.theme} ${p.version}: its ${number(p.pictures)} covers and full-length captures listed in ${p.key} (${number(p.bytes.length)} bytes)`);
  for (const u of next.unchanged) console.log(`= ${u.replace('@', ' ')}: already published, the same release`);
  for (const r of next.replaced.filter((x) => !next.withdrawn.includes(x)))
    console.log(`- ${r.replace('@', ' ')}: replaced, kept archived for the projects made with it (the daily sweep deletes its pictures no sooner than 14 days from now, never its archive)`);
  for (const w of next.withdrawn) console.log(`x ${w.replace('@', ' ')}: withdrawn, out of the index (the daily sweep deletes its archive and pictures no sooner than 14 days from now)`);
  console.log(
    `Index ${index.sequence} signed with ${key.keyId}${key.production ? '' : ' (not publishable)'}, expires ${index.expiresAt}: ${index.themes.length} themes, ${index.revoked.length} revoked, ${index.featured?.length ?? 0} featured, ${plan.length} uploads → ${planFile}`
  );
}
