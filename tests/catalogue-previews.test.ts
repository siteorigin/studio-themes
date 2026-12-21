/**
 * Every release's pictures in a previews file of its own (#232; shared/catalogue.ts separatePreviews), so the signed
 * index stays small as the library grows: a library of 100 themes planned, signed and read by the pinned Studio; a
 * theme left as it is by a run that releases another; the listings published before previews files moved to them; and
 * the sweep, which keeps every picture a previews file lists. Everything is in memory or a scratch folder, signed with
 * test keys: nothing here reaches the production catalogue.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { catalogueKitCovers, pickWidth, pictureWidths } from '@catalogue/kit-covers';
import { CATALOGUE_INDEX_LIMITS, CATALOGUE_PREVIEWS_LIMITS, readCataloguePreviews } from '@builder/main/packs/catalogue-index';
import { canonicalJson } from '@shared/editorial/bytes';
import { createCatalogueImages } from '@builder/main/packs/catalogue-images';
import { createThemeCatalogue } from '@builder/main/packs/theme-catalogue';
import { memoryCatalogueStore } from '@builder/main/packs/theme-catalogue-cache';
import type { SafeFetch } from '@builder/main/safe-fetch/types';
import {
  INDEX_KEY,
  SWEEPABLE_KEY,
  SWEEP_GRACE_MS,
  catalogueTestKey,
  namedKeys,
  nextIndex,
  objectKeyOf,
  previewsKey,
  readPublished,
  separatePreviews,
  signIndex,
  signedSize,
  sweepPlan,
  verifyingKeys,
  writeOutput,
  type PreviewsFile,
  type PublishedIndex,
  type StagedRelease
} from '../shared/catalogue';
import { BASE, pictureBytes, releaseKeys, sha256, testRelease } from './helpers/catalogue-release';

const NOW = new Date('2026-12-16T06:00:00Z');
const LATER = new Date('2026-12-20T06:00:00Z');
const SMALL = { kits: 2, pages: 4, styles: 2 };
const key = catalogueTestKey();
const keys = verifyingKeys(key);

const dirs: string[] = [];
const temp = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

/** A publish after `published`, as scripts/catalogue-run.ts makes one: the index an app reads, and its new previews files. */
const publish = (published: PublishedIndex | null, staged: StagedRelease[], now = NOW) => {
  const next = nextIndex(published?.index ?? null, staged, [], now);
  const { index, files } = separatePreviews(next.index, BASE);
  const file = signIndex(index, key, published?.seen ?? null, now);
  return { next, file, files, read: readPublished(Buffer.from(file), keys, now) };
};
/** The previews files given, by SHA-256, as the sweep takes them. */
const bytesOf = (...files: PreviewsFile[]) => new Map(files.map((f) => [f.sha256, f.bytes]));
const releaseOf = (p: { read: PublishedIndex }, id: string) => p.read.index.themes.find((t) => t.id === id)!.releases[0];

describe('a library of 100 themes', () => {
  // Four or five kits each, with the page and style counts the published themes have.
  const pages = [6, 7, 6, 9, 7, 6, 8, 20, 7, 10];
  const styles = [6, 4, 6, 7, 6, 8, 5];
  const staged = Array.from({ length: 100 }, (_, i) => testRelease(`theme-${i}`, { kits: 4 + (i % 2), pages: pages[i % pages.length], styles: styles[i % styles.length] }));
  /** Published once, for both tests. */
  let once: ReturnType<typeof publish> | undefined;
  const published = () => (once ??= publish(null, staged));

  it('is planned and signed well within what Studio reads, and says so before signing, where the pictures themselves would not fit', () => {
    const { next, file, files, read } = published();
    // Listed in the index, as every release was before: too large, and the plan says by how much though it can't be signed.
    expect(signedSize(next.index, key.keyId).left).toBeLessThan(0);
    const size = signedSize(read.index, key.keyId);
    expect(size).toEqual({ bytes: Buffer.byteLength(file), limit: CATALOGUE_INDEX_LIMITS.bytes, left: CATALOGUE_INDEX_LIMITS.bytes - Buffer.byteLength(file) });
    expect(size.bytes).toBeLessThan(size.limit / 4);
    expect(files).toHaveLength(100);
    expect(Math.max(...files.map((f) => f.bytes.length))).toBeLessThan(CATALOGUE_PREVIEWS_LIMITS.bytes / 2);

    // Read back as Studio reads them, the index and each file say all the release did: every page, style, screen, width,
    // label and full-length capture.
    for (const [i, { theme, release }] of staged.entries()) {
      const listed = read.index.themes[i].releases[0];
      const { covers, renders, ...rest } = release.offers;
      const { covers: opening, previews, ...kept } = listed.offers;
      expect(kept).toEqual(rest);
      expect(previews).toEqual({ url: `${BASE}${files[i].key}`, size: files[i].bytes.length, sha256: files[i].sha256 });
      // Each kit's Home on both screens, and the first page that tells it from the theme's other kits.
      expect(opening.map((c) => [c.kit, c.page, c.viewport, c.variation])).toEqual(
        release.offers.siteKits.flatMap((k) => [[k.id, 'page-0', 'desktop', undefined], [k.id, 'page-0', 'phone', undefined], [k.id, `${k.id}-page-3`, 'desktop', undefined]])
      );
      const list = readCataloguePreviews(files[i].bytes, theme.id, listed);
      if (!list.ok) throw new Error(list.reason);
      expect(canonicalJson({ covers: list.previews.covers, renders: list.previews.renders }) === canonicalJson({ covers, renders }), theme.id).toBe(true);
    }
  }, 120_000);

  it('opens in Studio with one small download, then a page past Home, in another style, on a phone, from the theme\'s own file', async () => {
    const { file, files } = published();
    const site = new Map<string, Uint8Array>([[INDEX_KEY, Buffer.from(file)], ...files.map((f) => [f.key, f.bytes] as const)]);
    const asked: string[] = [];
    const fetch: SafeFetch = async (url) => {
      const at = objectKeyOf(url, BASE);
      asked.push(at);
      const bytes = site.get(at);
      if (!bytes) return { ok: false, code: 'http-status', status: 404, message: 'Not found.', host: new URL(url).host, redirected: false };
      return { ok: true, url, status: 200, contentType: 'application/json', sniffed: 'text', size: bytes.length, redirected: false, bytes: Buffer.from(bytes) };
    };
    const { format, schemaVersion } = staged[0].release.compatibility;
    const source = { kind: 'remote' as const, url: `${BASE}${INDEX_KEY}` };
    const catalogue = createThemeCatalogue({
      source,
      fetch,
      store: memoryCatalogueStore(),
      app: { version: '1.0.0', format, schemaVersion },
      loaded: () => ({ packs: [], committed: new Set() }),
      keys: () => keys,
      now: () => NOW,
      setTimeout: () => null,
      clearTimeout: () => undefined
    });
    const images = createCatalogueImages({ source, offered: (d) => catalogue.offeredPicture(d), offeredPreviews: (d) => catalogue.offeredPreviews(d), fetch, dir: temp('so-cat-images-'), now: () => NOW });
    await catalogue.check();
    const view = await catalogue.view();
    expect(view.state).toBe('fresh');
    expect(view.themes).toHaveLength(100);
    expect(asked).toEqual([INDEX_KEY]);

    // The 58th theme's third kit: its last page, which no other kit has, in its fourth style, on a phone.
    const { theme, release } = staged[57];
    const { offers } = view.themes.find((t) => t.id === theme.id)!.releases[0];
    const kit = offers.siteKits[2];
    const page = kit.pages.at(-1)!;
    const style = offers.styleVariations[2].id;
    expect(page.key).not.toBe(kit.home);
    // Not among the covers the index lists.
    expect(catalogueKitCovers(offers, kit.id, style)).toEqual([]);
    const list = await images.previews(offers.previews!.sha256);
    if (list.state !== 'ready') throw new Error(list.reason);
    const shown = catalogueKitCovers({ ...offers, ...list }, kit.id, style).find((p) => p.key === page.key)!;
    for (const [folder, shot, width] of [['covers', shown.phone!, 390], ['renders', shown.full!.phone!, 780]] as const) {
      // At the width the place needs: a cover's smaller size, and the whole page at its full one.
      const pick = pickWidth(pictureWidths(shot)!, width);
      expect(pick.width).toBe(width);
      const bytes = pictureBytes(theme.id, release.version, folder, { kit: kit.id, page: page.key, viewport: 'phone', variation: style }, width);
      site.set(`${folder}/${pick.sha256}.webp`, bytes);
      const image = await images.get(pick.sha256);
      if (image.state !== 'ready') throw new Error(image.reason);
      expect(Buffer.from(image.bytes).equals(bytes)).toBe(true);
      expect(shot.alt).toContain(`${page.title} page of its ${kit.name} site kit in its Style 2 style, on a phone`);
    }
    // That theme's file and those two pictures were all it took.
    expect(asked.slice(1)).toEqual([files[57].key, expect.stringMatching(/^covers\//), expect.stringMatching(/^renders\//)]);
  }, 120_000);
});

describe('a run that releases one theme of two', () => {
  const aurora = testRelease('aurora', SMALL);
  const borealis = testRelease('borealis', SMALL);
  const first = publish(null, [aurora, borealis]);
  const newer = testRelease('aurora', SMALL, '1.1.0', '2026-12-20T06:00:00Z');
  // One page looks the same in both: the capture, at each width, is the same files, which no index has ever listed.
  const unmoved = newer.release.offers.renders!.length - 1;
  const same = aurora.release.offers.renders![unmoved];
  newer.release.offers.renders![unmoved] = same;
  const second = publish(first.read, [newer], LATER);

  it('leaves the other listed as it was, its previews file named and not uploaded again', () => {
    expect(first.files.map((f) => f.theme)).toEqual(['aurora', 'borealis']);
    expect(second.files.map((f) => [f.theme, f.version])).toEqual([['aurora', '1.1.0']]);
    expect(releaseOf(second, 'borealis')).toEqual(releaseOf(first, 'borealis'));
    // Staged again beside it, built with other pictures: still the ones first published, never listed in the index.
    const redrawn = testRelease('borealis', { ...SMALL, styles: 3 });
    const again = publish(first.read, [newer, { ...redrawn, release: { ...redrawn.release, digest: borealis.release.digest } }], LATER);
    expect(again.next.unchanged).toEqual(['borealis@1.0.0']);
    expect(again.next.enriched).toEqual([]);
    expect(releaseOf(again, 'borealis')).toEqual(releaseOf(first, 'borealis'));
    // The upload plan: the new release's previews file, then the index.
    const { plan } = writeOutput(temp('so-cat-out-'), second.file, second.next.added, second.files);
    expect(plan.map((u) => u.key)).toEqual([second.files[0].key, INDEX_KEY]);
    expect(sha256(readFileSync(plan[0].file))).toBe(plan[0].sha256);
  });

  it('adds counts, and nothing else, to a listing that lacks them', () => {
    const { counts: _c, ...bare } = borealis.release.offers;
    const uncounted = publish(null, [{ ...borealis, release: { ...borealis.release, offers: bare } }]);
    const counted = publish(uncounted.read, [borealis], LATER);
    expect(counted.next.enriched).toEqual([{ theme: 'borealis', version: '1.0.0', files: [] }]);
    expect(counted.files).toEqual([]);
    const was = releaseOf(uncounted, 'borealis');
    expect(releaseOf(counted, 'borealis')).toEqual({ ...was, offers: { ...was.offers, counts: borealis.release.offers.counts } });
  });

  it('sweeps the replaced release\'s previews file and its pictures 14 days on, and never a picture a named file lists', () => {
    const files = bytesOf(...first.files, ...second.files);
    const bucket = [...new Set([...[aurora, borealis, newer].flatMap(releaseKeys), ...[...first.files, ...second.files].map((f) => f.key), INDEX_KEY, 'previews/notes.json'])].map((k) => ({
      key: k,
      lastModified: '2026-11-01T00:00:00Z'
    }));
    // Its previews file and every picture at every width (two kits' four pages in two styles, at three widths on a desktop
    // and two on a phone, as a cover and as a capture), but for the capture the newer release has too.
    const shared = [same, ...same.sizes!].map((f) => objectKeyOf(f.url, BASE));
    const gone = [...releaseKeys(aurora).slice(1).filter((k) => !shared.includes(k)), first.files[0].key].sort();
    expect(gone).toHaveLength(2 * 4 * 2 * (3 + 2) * 2 - shared.length + 1);
    const plan = (now: Date, previews = files) => sweepPlan(second.read.index, BASE, bucket, now, previews);
    expect(plan(new Date(LATER.getTime() + SWEEP_GRACE_MS - 1000))).toEqual({ remove: [], waiting: gone });
    const due = new Date(LATER.getTime() + SWEEP_GRACE_MS);
    expect(plan(due)).toEqual({ remove: gone, waiting: [] });
    expect(gone.every((k) => SWEEPABLE_KEY.test(k))).toBe(true);
    // What is left is all the index and the files it names list, and the replaced release's archive.
    expect(namedKeys(second.read.index, BASE, files)).toEqual(new Set([...[newer, borealis].flatMap(releaseKeys), releaseKeys(aurora)[0], second.files[0].key, first.files[1].key]));

    // What a file lists can't be known without it, so a sweep that lacks one, or has another in its place, plans nothing.
    expect(() => plan(due, bytesOf(second.files[0]))).toThrow(/names the previews file of borealis 1\.0\.0 .* was not given/);
    const damaged = Buffer.from(first.files[1].bytes);
    damaged[40] ^= 1;
    expect(() => plan(due, new Map([...files, [first.files[1].sha256, damaged]]))).toThrow(/borealis 1\.0\.0 .* can't be read as it/);
    const moved = structuredClone(second.read.index);
    moved.themes[1].releases[0].offers.previews!.url = `${BASE}previews/elsewhere.json`;
    expect(() => sweepPlan(moved, BASE, bucket, due, files)).toThrow(/is not its address/);
  });
});

describe('releases listed before previews files', () => {
  // As the live index lists them: every picture in the index.
  const listed = [testRelease('aurora', SMALL), testRelease('borealis', SMALL)];
  const old = () => {
    const file = signIndex(nextIndex(null, listed, [], NOW).index, key, null, NOW);
    return readPublished(Buffer.from(file), keys, NOW);
  };

  it('all move to one at the next publish, whatever it releases, with every file still named', () => {
    const before = old();
    // Enriched and moved in one run: a listing with no captures gains them, in its file.
    const { renders: _r, ...bare } = listed[1].release.offers;
    const uncaptured = structuredClone(before.index);
    uncaptured.themes[1].releases[0].offers = bare;
    const newcomer = testRelease('corona', SMALL, '1.0.0', '2026-12-20T06:00:00Z');
    const moved = publish(before, [newcomer], LATER);
    expect(moved.files.map((f) => f.theme)).toEqual(['aurora', 'borealis', 'corona']);
    const named = namedKeys(moved.read.index, BASE, bytesOf(...moved.files));
    for (const k of namedKeys(before.index, BASE)) expect(named.has(k), k).toBe(true);
    // Moved in a run that releases nothing, the count of what the index stopped naming still starts at no file at all.
    const alone = publish(before, [], LATER);
    const bucket = [...namedKeys(before.index, BASE), ...alone.files.map((f) => f.key)].map((k) => ({ key: k, lastModified: '2026-11-01T00:00:00Z' }));
    expect(sweepPlan(alone.read.index, BASE, bucket, new Date('2027-06-01T00:00:00Z'), bytesOf(...alone.files))).toEqual({ remove: [], waiting: [] });

    const { index, files } = separatePreviews(nextIndex(uncaptured, [listed[1]], [], LATER).index, BASE);
    const release = index.themes[1].releases[0];
    const read = readCataloguePreviews(files[1].bytes, 'borealis', release);
    if (!read.ok) throw new Error(read.reason);
    expect(release.offers.renders).toBeUndefined();
    expect(read.previews.covers).toEqual(listed[1].release.offers.covers);
    expect(read.previews.renders).toEqual(listed[1].release.offers.renders!.map(({ sizes: _s, ...r }) => r));
  });

  it('make the same file each time, so a run that stopped part-way finds its own', () => {
    const [a, b] = [publish(old(), [], LATER), publish(old(), [], new Date('2026-12-22T06:00:00Z'))];
    expect(a.files.map((f) => f.theme)).toEqual(['aurora', 'borealis']);
    expect(a.files.map((f) => f.key)).toEqual(b.files.map((f) => f.key));
    // And one that has its file is left alone from then on.
    expect(publish(a.read, [], new Date('2026-12-23T06:00:00Z')).files).toEqual([]);
  });
});

describe('scripts/catalogue-sweep.sh', () => {
  /**
   * The script, run against a folder standing in for the bucket: `aws` answers from it (every object long since written),
   * and `npm run catalogue:sweep` runs the sweep trusting the catalogue test key, which the script itself never does.
   */
  const sweep = (bucket: string, now: Date, ...args: string[]) => {
    const bin = temp('so-cat-bin-');
    const write = (name: string, text: string) => {
      writeFileSync(join(bin, name), text);
      chmodSync(join(bin, name), 0o755);
    };
    write(
      'aws',
      `#!/usr/bin/env node
const fs = require('node:fs'), path = require('node:path');
const args = process.argv.slice(2);
const opt = (n) => args[args.indexOf(n) + 1];
const root = ${JSON.stringify(bucket)};
const command = args.find((a) => /^(get|head|delete)-object$|^list-objects-v2$/.test(a));
if (command === 'list-objects-v2') {
  const dir = path.join(root, opt('--prefix'));
  const files = fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()) : [];
  console.log(JSON.stringify({ Contents: files.map((f) => ({ Key: path.relative(root, path.join(f.parentPath, f.name)), LastModified: '2026-11-01T00:00:00Z' })) }));
} else {
  const file = path.join(root, opt('--key'));
  if (!fs.existsSync(file)) { console.error('An error occurred (NoSuchKey)'); process.exit(254); }
  if (command === 'delete-object') fs.rmSync(file);
  else if (command === 'head-object') console.log('"e1"');
  else { fs.copyFileSync(file, args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--')).at(-1)); console.log(JSON.stringify({ ETag: '"e1"' })); }
}
`
    );
    write('npm', `#!/usr/bin/env bash\nshift 4\nexec ${JSON.stringify(resolve('node_modules/.bin/tsx'))} --tsconfig tsconfig.json scripts/catalogue-sweep.ts "$@" --test-key --now ${now.toISOString()}\n`);
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, R2_BUCKET: 'b', R2_ACCOUNT_ID: 'a', R2_ACCESS_KEY_ID: 'k', R2_SECRET_ACCESS_KEY: 's', CATALOGUE_BASE_URL: BASE };
    return new Promise<{ code: number; out: string }>((done) =>
      execFile('bash', ['scripts/catalogue-sweep.sh', ...args], { env }, (e, stdout, stderr) => done({ code: e ? Number(e.code) : 0, out: stdout + stderr }))
    );
  };
  const held = (bucket: string) => readdirSync(bucket, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(bucket.length + 1)).sort();

  it('deletes a replaced release\'s previews file and pictures, and nothing at all while it can\'t read one the index names', async () => {
    const tiny = { kits: 1, pages: 2, styles: 1 };
    const [old, other, newer] = [testRelease('aurora', tiny), testRelease('borealis', tiny), testRelease('aurora', tiny, '1.1.0', '2026-12-20T06:00:00Z')];
    const first = publish(null, [old, other]);
    const second = publish(first.read, [newer], LATER);
    const bucket = temp('so-cat-bucket-');
    const put = (at: string, bytes: string | Uint8Array) => {
      mkdirSync(dirname(join(bucket, at)), { recursive: true });
      writeFileSync(join(bucket, at), bytes);
    };
    for (const k of [old, other, newer].flatMap(releaseKeys)) put(k, k);
    for (const f of [...first.files, ...second.files]) put(f.key, f.bytes);
    put(INDEX_KEY, second.file);
    const all = held(bucket);

    // The day a replaced release's files go, and a second before.
    const due = new Date(LATER.getTime() + SWEEP_GRACE_MS);
    const early = new Date(due.getTime() - 1000);
    const kept = previewsKey(first.files[1].sha256);
    rmSync(join(bucket, kept));
    const refused = await sweep(bucket, due);
    expect(refused.code, refused.out).toBe(1);
    expect(refused.out).toContain(`The index names ${kept}, which could not be read: nothing was deleted.`);
    put(kept, 'not the file');
    const damaged = await sweep(bucket, due);
    expect(damaged.code, damaged.out).not.toBe(0);
    expect(damaged.out).toMatch(/can't be read as it/);
    expect(held(bucket)).toEqual(all);

    put(kept, first.files[1].bytes);
    for (const spared of await Promise.all([sweep(bucket, due, '--dry-run'), sweep(bucket, early)])) expect(spared.code, spared.out).toBe(0);
    expect(held(bucket)).toEqual(all);
    const swept = await sweep(bucket, due);
    expect(swept.code, swept.out).toBe(0);
    expect(existsSync(join(bucket, first.files[0].key))).toBe(false);
    const gone = new Set([...releaseKeys(old).slice(1), first.files[0].key]);
    expect(held(bucket)).toEqual(all.filter((k) => !gone.has(k)));
  }, 60_000);
});
