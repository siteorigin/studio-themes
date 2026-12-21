/**
 * Check that the live catalogue lists a release run's releases, as an app reads it: the index at the catalogue's URL,
 * verified with the catalogue keys the pinned Studio trusts and usable now, listing each release in the artifact
 * folder at its version and manifest digest, with an archive at its URL that is the bytes the index names, the run's
 * content counts, and a previews file at its URL that Studio reads as this release's, listing every cover and full-length
 * capture the run drew, at each of its widths, each width served as that file names it.
 *
 *   npx tsx --tsconfig tsconfig.json .agents/skills/release/scripts/live.ts <artifact dir> [base URL] [--listed <catalogue-digests.json>]
 *
 * `--listed` is what the catalogue listed before the release (preflight.sh's `<theme>@<version>` to manifest digest). A
 * release it did not list was published by this run, so its previews file must list exactly the covers and full-length
 * captures the run drew, at every width; one it listed keeps the pictures first published, and a difference is a note.
 *
 * Prints one line per release and exits 1 if any check fails. The index is asked for past the edge cache. The archives,
 * covers and captures are fetched 32 at a time (`LIVE_CONCURRENCY` sets it), so a wave of new themes checks in a few minutes.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CataloguePictures } from '@catalogue/catalogue-index';
import { readCataloguePreviews, verifyCatalogueIndex } from '@builder/main/packs/catalogue-index';

const USAGE = 'usage: live.ts <artifact dir> [base URL] [--listed <catalogue-digests.json>]';
const argv = process.argv.slice(2);
const at = argv.indexOf('--listed');
const listedFile = at >= 0 ? argv[at + 1] : undefined;
const positional = at >= 0 ? [...argv.slice(0, at), ...argv.slice(at + 2)] : argv;
// Nothing else is taken, so a misspelled option stops the check rather than running it without what it asks for.
if ((at >= 0 && (!listedFile || listedFile.startsWith('--'))) || positional.length < 1 || positional.length > 2 || positional.some((a) => a.startsWith('--'))) throw new Error(USAGE);
const [dir, base = 'https://themes.siteorigin.com/'] = positional;
/** The releases the catalogue listed before this run published, when `--listed` names them. */
const before: Record<string, string> | undefined = listedFile ? JSON.parse(readFileSync(listedFile, 'utf8')) : undefined;
const root = base.endsWith('/') ? base : `${base}/`;
const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const concurrency = Number(process.env.LIVE_CONCURRENCY ?? '') || 32;

/** `url`'s bytes, or null with its status: tried again on a dropped connection or a 5xx, as a reader would. */
async function bytesOf(url: string): Promise<{ bytes: Uint8Array | null; status: number | string }> {
  for (let n = 1; ; n++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (r.ok) return { bytes: new Uint8Array(await r.arrayBuffer()), status: r.status };
      if (r.status < 500 || n >= 4) return { bytes: null, status: r.status };
    } catch (e) {
      if (n >= 4) return { bytes: null, status: String((e as Error)?.message ?? e) };
    }
    await new Promise((resolve) => setTimeout(resolve, 500 * n));
  }
}

/** Every fetch the checks below queue, run `concurrency` at a time once they are all queued. */
const jobs: (() => Promise<void>)[] = [];
async function runJobs(): Promise<void> {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, async () => { while (next < jobs.length) await jobs[next++](); }));
}

const res = await fetch(`${root}index.json?fresh=${Date.now()}`, { cache: 'no-store' });
if (!res.ok) throw new Error(`${root}index.json answered ${res.status}.`);
const verified = verifyCatalogueIndex(new Uint8Array(await res.arrayBuffer()), { seen: null, now: new Date() });
if (!verified.ok) throw new Error(`The live index is refused as an app would refuse it: ${verified.reason}`);
if (!verified.discovery.ok) throw new Error(`The live index can't be used: ${verified.discovery.reason}`);
const { index } = verified;
console.log(`ok    index ${index.sequence}, signed with ${verified.keyId}, expires ${index.expiresAt}: ${index.themes.map((t) => `${t.id} (${t.releases.map((r) => r.version).join(', ')})`).join('; ')}`);

let failed = false;
const reports: { id: string; record: { version: string }; listed: (typeof index.themes)[number]['releases'][number] | undefined; pictures: CataloguePictures; problems: string[]; notes: string[] }[] = [];
for (const id of readdirSync(dir).filter((d) => existsSync(join(dir, d, 'release.json')))) {
  const record = JSON.parse(readFileSync(join(dir, id, 'release.json'), 'utf8'));
  const listed = index.themes.find((t) => t.id === id)?.releases.find((r) => r.version === record.version);
  const problems: string[] = [];
  const notes: string[] = [];
  // Every picture of the release, as its previews file lists them: a publish gives every listed release one.
  let pictures: CataloguePictures = { covers: [] };
  if (listed?.offers.previews) {
    const { url } = listed.offers.previews;
    const { bytes, status } = await bytesOf(url);
    const read = bytes && readCataloguePreviews(bytes, id, listed);
    if (!read) problems.push(`${url} answered ${status}`);
    else if (!read.ok) problems.push(`${url} is not its previews file: ${read.reason}`);
    else pictures = read.previews;
  } else if (listed) problems.push('its pictures are in no previews file');
  reports.push({ id, record, listed, pictures, problems, notes });
  if (!listed) problems.push('not listed');
  else {
    if (listed.digest !== record.manifestDigest) problems.push(`listed as manifest ${listed.digest}, not ${record.manifestDigest}`);
    if (listed.status !== 'listed') problems.push(`its status is ${listed.status}`);
    if (index.revoked.some((r) => r.digest === listed.digest)) problems.push('revoked');
    jobs.push(async () => {
      const { bytes, status } = await bytesOf(listed.archive.url);
      if (!bytes) problems.push(`${listed.archive.url} answered ${status}`);
      // A release already listed keeps the archive it was first published with: the same pack.json, so the same release.
      else if (bytes.length !== listed.archive.size || sha256(bytes) !== listed.archive.sha256)
        problems.push(`${listed.archive.url} is not the archive the index names`);
      else if (listed.archive.sha256 !== record.archive.sha256) notes.push(`its archive is the one first published (${listed.archive.sha256.slice(0, 12)}), the same pack.json`);
    });
    // Its content counts and every full-length capture the run drew, each served as the index names it.
    if (JSON.stringify(listed.offers.counts) !== JSON.stringify(record.offers?.counts)) problems.push('its content counts are not the run\'s');
    // A full-length capture of every kit page on both screens in the kit's own style, each where the run drew it: the same
    // kit, page, screen and style, the same picture. A listing that already had its captures keeps them (a capture the
    // index names is never replaced), so a rebuild's other pictures of the same release are a note, not a failure.
    const renders = pictures.renders ?? [];
    for (const k of listed.offers.siteKits)
      for (const p of k.pages)
        for (const v of ['desktop', 'phone'])
          if (!renders.some((r) => r.kit === k.id && r.page === p.key && r.viewport === v && r.variation === undefined)) problems.push(`no ${v} full-length capture of ${k.id}/${p.key}`);
    // A picture with every width it is listed at: its full size, then each smaller one (siteorigin/studio#5652).
    type Width = { sha256: string; size: number; width: number; height: number };
    type Picture = Width & { kit: string; page: string; viewport: string; variation?: string; sizes?: Width[] };
    const widths = (r: Picture) => [r, ...(r.sizes ?? [])].map((w) => `${w.sha256}/${w.size}/${w.width}x${w.height}`).join('+');
    const where = (r: Picture) => `${r.kit}/${r.variation ?? ''}/${r.page}/${r.viewport}/${widths(r)}`;
    const same = (listedHere: Picture[], drawn: Picture[]) => {
      const have = new Set(listedHere.map(where));
      return listedHere.length === drawn.length && drawn.every((w) => have.has(where(w)));
    };
    // Published by this run: its previews file lists exactly what the run drew. Listed before it: a listing keeps the pictures
    // first published (a picture the index names is never replaced), so a rebuild's other pictures are a note.
    const fresh = before !== undefined && before[`${id}@${record.version}`] === undefined;
    const differs = (what: string, listedCount: number, drawnCount: number) =>
      fresh
        ? problems.push(`it does not list the ${drawnCount} ${what} this run drew, each at every width`)
        : notes.push(`it keeps the ${listedCount} ${what} first published, not the ${drawnCount} this run drew`);
    const drawnRenders = (record.offers?.renders ?? []) as Picture[];
    if (!same(renders, drawnRenders)) differs('full-length captures', renders.length, drawnRenders.length);
    const drawnCovers = (record.offers?.covers ?? []) as Picture[];
    if (!same(pictures.covers, drawnCovers)) differs('covers', pictures.covers.length, drawnCovers.length);
    // Every width of every cover and capture, each served as the previews file names it.
    for (const [what, list] of [['cover', pictures.covers], ['capture', renders]] as const)
      for (const r of list)
        for (const w of [r, ...(r.sizes ?? [])])
          jobs.push(async () => {
            const { bytes: picture } = await bytesOf(w.url);
            if (!picture || picture.length !== w.size || sha256(picture) !== w.sha256) problems.push(`${w.url} is not the ${what} its previews file names`);
          });
  }
}
await runJobs();
for (const { id, record, listed, pictures, problems, notes } of reports) {
  if (problems.length) {
    failed = true;
    console.log(`FAIL  ${id} ${record.version}: ${problems.join('; ')}`);
  } else
    console.log(
      `ok    ${id} ${record.version}: listed as ${listed!.digest.slice(0, 12)}, archive at ${listed!.archive.url}, ${pictures.covers.length} covers, ${pictures.renders?.length ?? 0} full-length captures${notes.length ? ` (${notes.join('; ')})` : ''}`
    );
}
process.exit(failed ? 1 : 0);
