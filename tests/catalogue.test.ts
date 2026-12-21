/**
 * The catalogue index (shared/catalogue.ts): each release entered from its own archive and record, the rules of the
 * index's history (the current release alone, published once, rising versions, revocations kept, a rising sequence), signing with the catalogue key,
 * and the uploads that publish it.
 */
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PACK_MANIFEST, type PackManifest } from '@catalogue/pack';
import { CATALOGUE_PICTURE_LIMITS, catalogueRelease, listedReleases, releaseForPin, type CatalogueIndex } from '@catalogue/catalogue-index';
import { captureFile, coverFile, coverPixels, smallerSizes, type KitCapture, type KitCover } from '@catalogue/content';
import { CAPTURES_INDEX, COVERS_INDEX, writeCaptures, writeCovers } from '@builder-scripts/packs/previews';
import { readCataloguePreviews, verifyCatalogueIndex } from '@builder/main/packs/catalogue-index';
import { designKey, type Design } from '@builder/renderer/src/lib/design-gallery';
import { designDiscovery, sortDesigns } from '@builder/renderer/src/lib/design-order';
import { acrossThemes } from '@builder/renderer/src/components/welcome-picks';
import { catalogueEntries } from '@catalogue/theme-catalogue';
import { trustPackKeyForTests } from '@builder/main/packs/signing';
import { installCatalogueRelease } from '@builder/main/packs/install-catalogue';
import { keptReleaseDir, keptReleaseFolders } from '@builder/main/packs/install-recovery';
import { installMissingTheme, missingThemeOffer } from '@builder/main/packs/missing-theme';
import { findTheme, registerPacks, themePinProblem, themeRelease } from '@catalogue/index';
import { loadPackDir } from '@builder/main/packs/loader';
import type { SafeFetch } from '@builder/main/safe-fetch/types';
import { extractEntries, readZipEntries } from '@builder/main/unzip';
import { zipEntries } from '@builder/main/zip';
import { FOUNDATION_PACK, PUBLISHED_THEMES } from '@themes/index';
import { stageRelease as buildRelease } from '../shared/build';
import { TEST_KEY_ID, packRelease, signingKey, testKey, type SigningKey } from '../shared/sopack';
import { themeAttestations } from '../shared/static-html';
import {
  CATALOGUE_TEST_KEY_ID,
  type Editorial,
  type IndexDetails,
  IMMUTABLE_CACHE,
  INDEX_CACHE,
  archivedRelease,
  catalogueKey,
  catalogueTestKey,
  nextIndex,
  lastNamingChange,
  namedKeys,
  objectKeyOf,
  readEditorial,
  readPublished,
  signIndex,
  SWEEP_GRACE_MS,
  SWEEPABLE_KEY,
  sweepPlan,
  stageRelease,
  uploadPlan,
  verifyingKeys,
  writeOutput,
  type Revocation,
  type StagedRelease
} from '../shared/catalogue';
import { releaseCounts } from '../shared/release-offers';
import { webp } from './helpers/sharp-stand-in';

vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

// Stand-ins for SiteOrigin's release and catalogue keys, which Studio trusts under their own IDs in this file only.
const KEYS = await vi.hoisted(async () => {
  const { generateKeyPairSync } = await import('node:crypto');
  const pair = (keyId: string) => {
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    return { keyId, publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(), privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
  };
  return { release: pair('stand-in-release'), catalogue: pair('stand-in-catalogue') };
});
vi.mock('@builder/main/packs/signing', async (original) => {
  const signing = await original<typeof import('@builder/main/packs/signing')>();
  return { ...signing, TRUSTED_PACK_KEYS: { ...signing.TRUSTED_PACK_KEYS, [KEYS.release.keyId]: KEYS.release.publicKey } };
});
vi.mock('@builder/main/packs/catalogue-index', async (original) => {
  const index = await original<typeof import('@builder/main/packs/catalogue-index')>();
  return { ...index, TRUSTED_CATALOGUE_KEYS: { ...index.TRUSTED_CATALOGUE_KEYS, [KEYS.catalogue.keyId]: KEYS.catalogue.publicKey } };
});

const dirs: string[] = [];
const temp = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const theme = FOUNDATION_PACK;
const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const BASE = 'https://themes.example.test/';
const NOW = new Date('2026-12-09T06:00:00Z');
const LATER = new Date('2026-12-16T06:00:00Z');

/** The smallest WebP of the size given, carrying `mark` so no two covers are the same bytes. */
function marked(width: number, height: number, mark: string): Buffer {
  const head = webp(width, height);
  const data = Buffer.from(mark);
  const chunk = Buffer.alloc(8 + data.length + (data.length % 2));
  chunk.write('MARK', 0, 'latin1');
  chunk.writeUInt32LE(data.length, 4);
  data.copy(chunk, 8);
  const out = Buffer.concat([head, chunk]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

const attestations = themeAttestations(theme.id, process.cwd());

/**
 * A release run's output for Foundation at `version`: its release built, signed with `key` and packed, beside the
 * `release.json` a run writes, in `<dir>/foundation/`, with a cover of every kit page on both screens in every style
 * beside it, as Studio writes them (writeCovers); unless `captures` is false, with a full-length capture of every
 * kit page on both screens too (writeCaptures). `authored` changes the theme as built (its tokens or base CSS).
 */
async function releaseRun(
  key: SigningKey = testKey(),
  version = theme.version,
  { captures = true, authored = {} }: { captures?: boolean; authored?: Partial<typeof theme> } = {}
): Promise<{ dir: string; digest: string; archiveSha: string; manifest: PackManifest }> {
  const built = join(temp('so-cat-build-'), theme.id);
  // Each component says which release it comes from, so a release at another version says that version.
  const components = theme.components.map((c) => (c.provenance ? { ...c, provenance: { ...c.provenance, packVersion: version } } : c));
  await buildRelease({ ...theme, components, ...authored, version }, process.cwd(), built, undefined, attestations.declared);
  const manifest = JSON.parse(readFileSync(join(built, PACK_MANIFEST), 'utf8')) as PackManifest;
  const packed = await packRelease(built, theme.id, key);
  const run = temp('so-cat-run-');
  const dir = join(run, theme.id);
  mkdirSync(dir);
  const archive = `${theme.id}-${version}.sopack`;
  writeFileSync(join(dir, archive), packed.archive);
  const record = {
    id: theme.id,
    version,
    archive: { path: archive, bytes: packed.archive.length, sha256: packed.sha256 },
    manifestDigest: packed.manifestDigest,
    keyId: key.keyId,
    publishable: key.production,
    source: { commit: 'a'.repeat(40), dirty: false, builder: 'b'.repeat(40) }
  };
  writeFileSync(join(dir, 'release.json'), JSON.stringify(record, null, 2));
  const covers: KitCover[] = [];
  const coverBytes = new Map<string, Buffer>();
  for (const kit of manifest.siteKits!) {
    // The kit's own style, then each other style variation of the theme, as Studio draws them (#5133).
    const styles = [undefined, ...(manifest.styleVariations ?? []).map((v) => v.id).filter((id) => id !== kit.variation)];
    for (const variation of styles)
      for (const p of kit.pages)
        for (const viewport of ['desktop', 'phone'] as const) {
          const { width, height } = coverPixels(viewport);
          const file = coverFile(kit.id, p.key, viewport, variation);
          coverBytes.set(file, marked(width, height, `${version}:${file}`));
          // Each smaller width Studio makes beside it (#5652), a file of its own.
          const sizes = smallerSizes(viewport, { width, height }).map((s) => {
            const at = coverFile(kit.id, p.key, viewport, variation, s.width);
            coverBytes.set(at, marked(s.width, s.height, `${version}:${at}`));
            return { file: at, ...s };
          });
          covers.push({ kit: kit.id, page: p.key, viewport, ...(variation ? { variation } : {}), file, width, height, sizes, alt: `${kit.name}: its ${p.title} page${variation ? `, in ${variation}` : ''}.` });
        }
  }
  writeCovers(dir, { list: covers, bytes: coverBytes, count: covers.length, weight: 0, drawn: covers.length }, { id: theme.id, version, digest: packed.manifestDigest });
  if (captures) {
    const list: KitCapture[] = [];
    const bytes = new Map<string, Buffer>();
    for (const kit of manifest.siteKits!)
      for (const p of kit.pages)
        for (const viewport of ['desktop', 'phone'] as const) {
          const file = captureFile(kit.id, p.key, viewport);
          const width = CATALOGUE_PICTURE_LIMITS.renderWidth[viewport];
          const height = viewport === 'desktop' ? 3200 : 5400;
          bytes.set(file, marked(width, height, `${version}:${file}`));
          const sizes = smallerSizes(viewport, { width, height }).map((s) => {
            const at = captureFile(kit.id, p.key, viewport, undefined, s.width);
            bytes.set(at, marked(s.width, s.height, `${version}:${at}`));
            return { file: at, ...s };
          });
          list.push({ kit: kit.id, page: p.key, viewport, file, width, height, sizes, cut: false, alt: `${kit.name}: its ${p.title} page, from top to bottom.` });
        }
    writeCaptures(dir, { list, bytes, count: list.length, weight: 0, drawn: list.length }, { id: theme.id, version, digest: packed.manifestDigest });
  }
  return { dir, digest: packed.manifestDigest, archiveSha: packed.sha256, manifest };
}

const stage = (dir: string, requireProduction = false) => stageRelease(dir, { baseUrl: BASE, appMin: '0.1.0', publishedAt: '2026-12-09T06:00:00Z', work: temp('so-cat-work-'), requireProduction });

describe('a release entered in the index', () => {
  it('lists it from its own archive and the pictures beside it: its digest, archive URL, kits and every cover at a content-addressed URL', async () => {
    const run = await releaseRun();
    const s = await stage(run.dir);
    expect(s.theme).toEqual({ id: 'foundation', name: theme.name, description: theme.description, license: 'MIT-0' });
    expect(s.release.digest).toBe(run.digest);
    expect(s.release.archive.url).toBe(`${BASE}releases/foundation/${theme.version}/${run.archiveSha}.sopack`);
    expect(s.release.status).toBe('listed');
    expect(s.release.compatibility.app).toEqual({ min: '0.1.0' });
    expect(s.release.offers.siteKits.map((k) => k.id)).toEqual(['business', 'studio', 'journal']);
    const pages = s.release.offers.siteKits.reduce((n, k) => n + k.pages.length, 0);
    // A desktop and a phone cover of every page, in the kit's own style (no variation) and in each other style: never
    // again in the style the kit is made in.
    const styles = [undefined, ...s.release.offers.styleVariations.map((v) => v.id)];
    expect(styles).toEqual([undefined, 'night', 'dusk', 'terracotta', 'mono', 'harbour']);
    expect(s.release.offers.siteKits.map((k) => k.variation)).toEqual([undefined, 'dusk', 'harbour']);
    const drawnIn = (kit: { variation?: string }) => styles.filter((v) => v === undefined || v !== kit.variation);
    expect(s.release.offers.covers).toHaveLength(s.release.offers.siteKits.reduce((n, k) => n + k.pages.length * 2 * drawnIn(k).length, 0));
    for (const kit of s.release.offers.siteKits)
      for (const variation of drawnIn(kit))
        for (const page of kit.pages)
          for (const viewport of ['desktop', 'phone'])
            expect(
              s.release.offers.covers.filter((c) => c.kit === kit.id && c.variation === variation && c.page === page.key && c.viewport === viewport),
              `${kit.id}/${variation}/${page.key}/${viewport}`
            ).toHaveLength(1);
    // Every width of each cover at a content-addressed URL, uploaded with the release: its full size and each smaller
    // width Studio makes, narrowest first, each its own file.
    for (const c of s.release.offers.covers) {
      expect(c.sizes?.map((w) => [w.width, w.height]), c.url).toEqual(c.viewport === 'desktop' ? [[640, 400], [1280, 800]] : [[390, 844]]);
      for (const w of [c, ...c.sizes!]) {
        expect(w.url).toBe(`${BASE}covers/${w.sha256}.webp`);
        const file = s.files.find((f) => f.key === `covers/${w.sha256}.webp`)!;
        expect(sha256(readFileSync(file.file))).toBe(w.sha256);
        expect(readFileSync(file.file).length).toBe(w.size);
      }
    }
    expect(s.files[0]).toMatchObject({ key: `releases/foundation/${theme.version}/${run.archiveSha}.sopack`, sha256: run.archiveSha });
    // What it brings, counted as Studio counts an installed theme's: shell parts aside.
    const { manifest } = run;
    expect(s.release.offers.counts).toEqual(releaseCounts(manifest));
    expect(s.release.offers.counts).toEqual({
      components: manifest.components.filter((c) => c.category !== 'shell').length,
      pageLayouts: manifest.pageLayouts!.length,
      patterns: manifest.patterns!.length
    });
    expect(manifest.components.some((c) => c.category === 'shell')).toBe(true);
    expect(Object.values(s.release.offers.counts!).every((n) => n > 0)).toBe(true);
    // A full-length capture of every page on both screens, at a content-addressed URL, uploaded with the release.
    const renders = s.release.offers.renders!;
    expect(renders).toHaveLength(pages * 2);
    for (const r of renders) {
      expect(r).toMatchObject({ width: CATALOGUE_PICTURE_LIMITS.renderWidth[r.viewport] });
      expect(r.variation).toBeUndefined();
      expect(r.sizes?.map((w) => w.width)).toEqual(r.viewport === 'desktop' ? [640, 1280] : [390]);
      for (const w of [r, ...r.sizes!]) {
        expect(w.url).toBe(`${BASE}renders/${w.sha256}.webp`);
        expect(sha256(readFileSync(s.files.find((f) => f.key === `renders/${w.sha256}.webp`)!.file))).toBe(w.sha256);
      }
    }
    // Every file the release's pictures name, at every width, is uploaded with it, and nothing else is.
    const named = [...s.release.offers.covers, ...renders].flatMap((p) => [p.url, ...p.sizes!.map((w) => w.url)]).map((u) => objectKeyOf(u, BASE));
    expect(new Set(named)).toEqual(new Set(s.files.slice(1).map((f) => f.key)));
    // The index an app reads takes every width.
    expect(verifyCatalogueIndex(Buffer.from(signIndex(nextIndex(null, [s], [], NOW).index, catalogueTestKey(), null, NOW)), { seen: null, now: NOW, keys: verifyingKeys(catalogueTestKey()) }).ok).toBe(true);
  });

  it('checks the covers beside the archive against the release: its own list, each file, and every page on both screens in every style', async () => {
    const run = await releaseRun();
    // The archive carries none: covers travel beside it.
    expect((await readZipEntries(join(run.dir, `${theme.id}-${theme.version}.sopack`))).some((e) => e.path.includes('/covers/'))).toBe(false);
    const list = JSON.parse(readFileSync(join(run.dir, COVERS_INDEX), 'utf8'));
    const write = (o: unknown) => writeFileSync(join(run.dir, COVERS_INDEX), JSON.stringify(o));
    write({ ...list, digest: '0'.repeat(64) });
    await expect(stage(run.dir)).rejects.toThrow(/covers\.json is of foundation .* not this release/);
    write({ ...list, covers: list.covers.slice(1) });
    await expect(stage(run.dir)).rejects.toThrow(/has no desktop cover of its Home page \(home\): build it/);
    write({ ...list, covers: list.covers.filter((c: KitCover) => !(c.variation === 'mono' && c.page === 'about')) });
    await expect(stage(run.dir)).rejects.toThrow(/no desktop or phone cover of its About page \(about\) in the Monochrome style \(mono\)/);
    write({ ...list, covers: [{ ...list.covers[0], variation: 'fog' }, ...list.covers.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/in the style "fog", which is not one of the theme's other style variations/);
    write({ ...list, covers: [...list.covers, list.covers[0]] });
    await expect(stage(run.dir)).rejects.toThrow(/lists two desktop covers of business\/home/);
    write({ ...list, covers: [{ ...list.covers[0], height: list.covers[0].height + 1 }, ...list.covers.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/and covers\.json lists it as/);
    write({ ...list, covers: [{ ...list.covers[0], file: '../release.json' }, ...list.covers.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/is not where the cover/);
    write(list);
    // A byte changed in place: the same size, another picture.
    const first = join(run.dir, list.covers[0].file);
    const original = readFileSync(first);
    const changed = Buffer.from(original);
    changed[changed.length - 1] ^= 0xff;
    writeFileSync(first, changed);
    await expect(stage(run.dir)).rejects.toThrow(/is not the file covers\.json lists/);
    // Drawn at another density than Studio draws covers at, listed as it is.
    const small = marked(1280, 800, 'half');
    writeFileSync(first, small);
    write({ ...list, covers: [{ ...list.covers[0], width: 1280, height: 800, size: small.length, sha256: sha256(small) }, ...list.covers.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/is 1280×800; a desktop cover is 2560×1600/);
    // None beside it at all.
    rmSync(join(run.dir, COVERS_INDEX));
    await expect(stage(run.dir)).rejects.toThrow(/foundation .*: no covers beside the release \(covers\.json\)/);
    // Each staging installs the archive and checks every width of every cover: ten of them take longer than the default.
  }, 30_000);

  it('checks the full-length captures against the release: its own list, each file, and every page on both screens', async () => {
    const run = await releaseRun();
    const list = JSON.parse(readFileSync(join(run.dir, CAPTURES_INDEX), 'utf8'));
    const write = (o: unknown) => writeFileSync(join(run.dir, CAPTURES_INDEX), JSON.stringify(o));
    write({ ...list, digest: '0'.repeat(64) });
    await expect(stage(run.dir)).rejects.toThrow(/not this release/);
    write({ ...list, captures: list.captures.slice(1) });
    await expect(stage(run.dir)).rejects.toThrow(/no full-length desktop capture of its Home page/);
    write({ ...list, captures: [{ ...list.captures[0], height: list.captures[0].height + 1 }, ...list.captures.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/and captures\.json lists it as/);
    write({ ...list, captures: [{ ...list.captures[0], file: '../release.json' }, ...list.captures.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/is not where the capture/);
    write(list);
    // A byte changed in place: the same size, another picture.
    const first = join(run.dir, list.captures[0].file);
    const original = readFileSync(first);
    const changed = Buffer.from(original);
    changed[changed.length - 1] ^= 0xff;
    writeFileSync(first, changed);
    await expect(stage(run.dir)).rejects.toThrow(/is not the file captures\.json lists/);
    // A picture that is not a WebP, listed as one.
    const png = Buffer.from(original);
    png.write('PNG!', 8, 'latin1');
    writeFileSync(first, png);
    write({ ...list, captures: [{ ...list.captures[0], sha256: sha256(png) }, ...list.captures.slice(1)] });
    await expect(stage(run.dir)).rejects.toThrow(/is not a WebP picture/);
    // A publishable release always has them; one without is still read for a test index.
    const bare = await releaseRun(undefined, undefined, { captures: false });
    expect((await stage(bare.dir)).release.offers.renders).toBeUndefined();
  });

  it('refuses an archive that is not the one its record names, or a record that is not publishable when production is required', async () => {
    const run = await releaseRun();
    const record = JSON.parse(readFileSync(join(run.dir, 'release.json'), 'utf8'));
    await expect(stage(run.dir, true)).rejects.toThrow(/not publishable/);
    writeFileSync(join(run.dir, 'release.json'), JSON.stringify({ ...record, manifestDigest: '0'.repeat(64) }));
    await expect(stage(run.dir)).rejects.toThrow(/not the manifest digest/);
    writeFileSync(join(run.dir, 'release.json'), JSON.stringify({ ...record, archive: { ...record.archive, sha256: '0'.repeat(64) } }));
    await expect(stage(run.dir)).rejects.toThrow(/not the size and SHA-256/);
    writeFileSync(join(run.dir, 'release.json'), JSON.stringify({ ...record, source: { ...record.source, dirty: true } }));
    await expect(stage(run.dir)).rejects.toThrow(/uncommitted changes/);
  });

  it('with production required, takes a release signed with a key Studio trusts for theme code, and no other', async () => {
    // Studio's own install check, which packing runs, trusts the stand-in only for this test.
    const untrust = trustPackKeyForTests(KEYS.release.keyId, KEYS.release.publicKey);
    try {
      const signed = await releaseRun(signingKey({ privateKeyPem: KEYS.release.privateKey, keyId: KEYS.release.keyId }));
      expect((await stage(signed.dir, true)).release.digest).toBe(signed.digest);
    } finally {
      untrust();
    }
    // A record that claims to be publishable does not make a test-signed archive so.
    const test = await releaseRun();
    const record = JSON.parse(readFileSync(join(test.dir, 'release.json'), 'utf8'));
    writeFileSync(join(test.dir, 'release.json'), JSON.stringify({ ...record, publishable: true }));
    await expect(stage(test.dir, true)).rejects.toThrow(/does not trust/);
  });
  it('installs the whole archive as an app does, so a file changed after signing is refused', async () => {
    const run = await releaseRun();
    const record = JSON.parse(readFileSync(join(run.dir, 'release.json'), 'utf8'));
    const archive = join(run.dir, record.archive.path);
    const entries = await readZipEntries(archive);
    const dir = temp('so-cat-repack-');
    await extractEntries(archive, entries, '', dir);
    // A file of the release the index says nothing of, which the signed manifest lists: one of its fonts.
    const font = entries.find((e) => !e.directory && /\/fonts\/[^/]+\.woff2$/.test(e.path))!.path;
    writeFileSync(join(dir, font), Buffer.concat([readFileSync(join(dir, font)), Buffer.from([0])]));
    const files = entries.filter((e) => !e.directory).map((e) => ({ name: e.path, data: readFileSync(join(dir, e.path)) }));
    const repacked = await zipEntries(files);
    writeFileSync(archive, repacked);
    writeFileSync(join(run.dir, 'release.json'), JSON.stringify({ ...record, archive: { ...record.archive, bytes: repacked.length, sha256: sha256(repacked) } }));
    await expect(stage(run.dir)).rejects.toThrow(/does not install it/);
  });
});

describe('the index', () => {
  const key = catalogueTestKey();
  /** The index after `published` with `staged`, signed and read back as an app reads it. */
  const publish = (published: ReturnType<typeof readPublished> | null, staged: StagedRelease[], revocations: Revocation[] = [], now = NOW, details: IndexDetails = {}) => {
    const next = nextIndex(published?.index ?? null, staged, revocations, now, undefined, details);
    const file = signIndex(next.index, key, published?.seen ?? null, now);
    return { next, file, read: readPublished(Buffer.from(file), verifyingKeys(key), now) };
  };

  it('starts at 1 and lists each staged release, issued now and good for 30 days', async () => {
    const s = await stage((await releaseRun()).dir);
    const { next, read } = publish(null, [s]);
    expect(next.index.sequence).toBe(1);
    expect(next.index.issuedAt).toBe('2026-12-09T06:00:00Z');
    expect(next.index.expiresAt).toBe('2027-01-08T06:00:00Z');
    expect(next.added).toEqual([s]);
    expect(read.index.themes).toHaveLength(1);
    expect(read.index.themes[0]).toMatchObject({ id: 'foundation', author: 'SiteOrigin', license: 'MIT-0' });
    expect(read.index.themes[0].tags).toEqual(expect.arrayContaining(['small business', 'portfolio', 'blog']));
    expect(read.index.themes[0].releases.map((r) => r.digest)).toEqual([s.release.digest]);
    // Every cover as the app reads it back, its style with it: the kit's own (none) and each other style variation.
    const covers = read.index.themes[0].releases[0].offers.covers;
    expect(covers).toEqual(s.release.offers.covers);
    expect([...new Set(covers.map((c) => c.variation))]).toEqual([undefined, 'night', 'dusk', 'terracotta', 'mono', 'harbour']);
  });

  /** A version above the theme's own, for a later release. */
  const NEWER = theme.version.replace(/^(\d+)\.(\d+)\..*$/, (_, major: string, minor: string) => `${major}.${Number(minor) + 1}.0`);
  /** A later release of the theme, as staging gives one (a real one is built from a theme at that version). */
  /** A picture drawn again for `version`: other bytes at each of its widths. */
  const redrawn = <P extends { sha256: string; url: string; sizes?: { sha256: string; url: string }[] }>(p: P, folder: string, version: string): P => {
    const again = <W extends { sha256: string; url: string }>(w: W): W => {
      const sha = sha256(Buffer.from(`${version}:${w.sha256}`));
      return { ...w, sha256: sha, url: `${BASE}${folder}/${sha}.webp` };
    };
    return { ...again(p), ...(p.sizes ? { sizes: p.sizes.map(again) } : {}) };
  };
  const later = (s: StagedRelease, version: string, mark: string): StagedRelease => ({
    ...s,
    release: {
      ...s.release,
      version,
      digest: mark.repeat(64),
      publishedAt: '2026-12-16T06:00:00Z',
      archive: { ...s.release.archive, url: `${BASE}releases/foundation/${version}/${'d'.repeat(64)}.sopack`, sha256: 'd'.repeat(64) },
      // Its covers and renders are new pictures at every width, but for the first cover, which it shares with the release
      // before it.
      offers: {
        ...s.release.offers,
        covers: s.release.offers.covers.map((c, i) => (i === 0 ? c : redrawn(c, 'covers', version))),
        renders: s.release.offers.renders?.map((r) => redrawn(r, 'renders', version))
      }
    }
  });

  it('lists a theme\'s current release alone: a newer version replaces the one before, which it keeps archived, and a release it lists is left as it is', async () => {
    const old = await stage((await releaseRun()).dir);
    const first = publish(null, [old]);
    const newer = later(old, NEWER, 'e');
    const second = publish(first.read, [newer], [], LATER);
    expect(second.next.index.sequence).toBe(2);
    expect(second.next.added).toEqual([newer]);
    expect(second.next.replaced).toEqual([`foundation@${theme.version}`]);
    expect(second.next.withdrawn).toEqual([]);
    // The one it replaced stays, archived, exactly as published but for what it offers, which is nothing.
    expect(second.read.index.themes[0].releases.map((r) => [r.version, r.status])).toEqual([
      [NEWER, 'listed'],
      [theme.version, 'archived']
    ]);
    expect(second.read.index.themes[0].releases[1]).toEqual(archivedRelease(first.read.index.themes[0].releases[0]));
    expect(second.read.index.themes[0].releases[1].offers).toEqual({ siteKits: [], styleVariations: [], fonts: [], covers: [] });
    // An app that saw the old release accepts the index that no longer names it.
    expect(verifyCatalogueIndex(Buffer.from(second.file), { seen: first.read.seen, now: LATER, keys: verifyingKeys(key) }).ok).toBe(true);
    // The release it lists, staged again, is left as it is and keeps the date it was first published.
    const third = publish(second.read, [newer], [], new Date('2026-12-20T06:00:00Z'));
    expect(third.next.added).toEqual([]);
    expect(third.next.unchanged).toEqual([`foundation@${NEWER}`]);
    expect(third.next.replaced).toEqual([]);
    expect(third.read.index.themes[0].releases[0].publishedAt).toBe(second.read.index.themes[0].releases[0].publishedAt);
  });

  it('sweeps what the index no longer names 14 days after the release that replaced it: a replaced release\'s pictures, never its archive, a file it names, nor one a new release shares', async () => {
    const old = await stage((await releaseRun()).dir);
    const first = publish(null, [old]);
    const newer = later(old, NEWER, 'e');
    const second = publish(first.read, [newer], [], LATER);
    const key = (url: string) => objectKeyOf(url, BASE);
    // Every width of every cover and render is a file the index names.
    const widths = (p: { url: string; sizes?: { url: string }[] }) => [p.url, ...(p.sizes ?? []).map((w) => w.url)];
    const urls = (x: StagedRelease) => [x.release.archive.url, ...x.release.offers.covers.flatMap(widths), ...(x.release.offers.renders ?? []).flatMap(widths)];
    const oldKeys = urls(old).map(key);
    const newKeys = urls(newer).map(key);
    const bucket = (at: string) => [...new Set([...oldKeys, ...newKeys, 'index.json', 'robots.txt', 'renders/kept.webp', 'covers/kept.webp'])].map((k) => ({ key: k, lastModified: at }));
    // The archive of the release it replaced, which it keeps archived.
    const archive = key(old.release.archive.url);
    const replaced = oldKeys.filter((k) => !newKeys.includes(k) && k !== archive).sort();
    // Its pictures but the first cover's widths, which the newer release shares.
    expect(replaced).toHaveLength(oldKeys.length - 2 - old.release.offers.covers[0].sizes!.length);
    expect(replaced.some((k) => k === key(old.release.offers.covers[1].sizes![0].url))).toBe(true);
    // Two weeks from the release that replaced them, so anyone still looking at the old release keeps its files.
    expect(SWEEP_GRACE_MS).toBe(14 * 24 * 60 * 60 * 1000);
    const old2026 = bucket('2026-12-01T00:00:00Z');
    // Just published, or 13 days and 23 hours on: what the index stopped naming waits.
    expect(sweepPlan(second.read.index, BASE, old2026, LATER)).toEqual({ remove: [], waiting: replaced });
    expect(sweepPlan(second.read.index, BASE, old2026, new Date('2026-12-30T05:00:00Z')).remove).toEqual([]);
    // Fourteen days on, it goes, and nothing the index names, nor the index or anything else, ever does.
    const due = new Date('2026-12-30T06:00:00Z');
    expect(sweepPlan(second.read.index, BASE, old2026, due)).toEqual({ remove: replaced, waiting: [] });
    expect(replaced.every((k) => SWEEPABLE_KEY.test(k))).toBe(true);
    // The weekly renewal rewrites the index but changes nothing it names: the count still runs from the publish.
    const renewed = publish(second.read, [], [], new Date('2026-12-28T06:00:00Z'));
    expect(lastNamingChange(renewed.next.index)).toEqual(LATER);
    expect(sweepPlan(renewed.read.index, BASE, old2026, due).remove).toEqual(replaced);
    // An object written less than 14 days ago (a publish under way, or one that failed before its index) waits too.
    expect(sweepPlan(second.read.index, BASE, bucket('2026-12-29T00:00:00Z'), due).remove).toEqual([]);
    // A URL the sweep can't map to exactly one key stops it rather than guess.
    expect(() => objectKeyOf(`${BASE}covers/${'a'.repeat(64)}.webp?v=1`, BASE)).toThrow(/not a file under/);
    expect(() => objectKeyOf(`https://elsewhere.example.test/covers/${'a'.repeat(64)}.webp`, BASE)).toThrow(/not a file under/);
    expect(namedKeys(second.read.index, BASE)).toEqual(new Set([...newKeys, archive]));
  });

  it('re-indexes a release it lists at the same digest with its counts and full-length captures, and nothing else', async () => {
    // As a release published before them was listed: no counts, no captures.
    const run = await releaseRun();
    const full = await stage(run.dir);
    // Its covers at their full size alone, as every release published before pictures came in sizes lists them.
    const { counts: _c, renders: _r, ...bare } = full.release.offers;
    bare.covers = bare.covers.map(({ sizes: _s, ...c }) => c);
    const first = publish(null, [{ ...full, release: { ...full.release, offers: bare } }]);
    const again = await stageRelease(run.dir, { baseUrl: BASE, appMin: '0.2.0', publishedAt: '2026-12-16T06:00:00Z', work: temp('so-cat-work-'), requireProduction: false });
    const second = publish(first.read, [again], [], LATER);
    expect(second.next.added).toEqual([]);
    expect(second.next.unchanged).toEqual([]);
    // At their full size alone: a release already published keeps one width, and gains the others with its next version.
    const fullSize = new Set(again.release.offers.renders!.map((r) => `renders/${r.sha256}.webp`));
    expect(second.next.enriched).toEqual([{ theme: 'foundation', version: theme.version, files: again.files.filter((f) => fullSize.has(f.key)) }]);
    expect(second.next.enriched[0].files).toHaveLength(again.release.offers.renders!.length);
    const listed = second.read.index.themes[0].releases[0];
    expect(listed.offers.counts).toEqual(full.release.offers.counts);
    expect(listed.offers.renders).toEqual(full.release.offers.renders!.map(({ sizes: _sizes, ...r }) => r));
    // The listing is otherwise as first published: its date, archive, covers and the app versions it runs in.
    const was = first.read.index.themes[0].releases[0];
    expect({ ...listed, offers: { ...listed.offers, counts: undefined, renders: undefined } }).toEqual({ ...was, offers: { ...was.offers, counts: undefined, renders: undefined } });
    // Apps that saw it without them take it.
    expect(verifyCatalogueIndex(Buffer.from(second.file), { seen: first.read.seen, now: LATER, keys: verifyingKeys(key) }).ok).toBe(true);
    // Once listed with them, the same release again changes nothing, even built to another archive with other
    // captures: what the listing names stays named.
    const rebuilt = later(again, theme.version, 'x');
    const other = { ...rebuilt, release: { ...rebuilt.release, digest: again.release.digest } };
    const third = publish(second.read, [other], [], new Date('2026-12-20T06:00:00Z'));
    expect(third.next.enriched).toEqual([]);
    expect(third.next.unchanged).toEqual([`foundation@${theme.version}`]);
    expect(third.read.index.themes[0].releases[0].offers.renders).toEqual(full.release.offers.renders!.map(({ sizes: _sizes, ...r }) => r));
    expect(third.read.index.themes[0].releases[0].archive).toEqual(was.archive);
  });

  it('re-indexes a listing that has its captures but no counts with the counts alone, uploading nothing', async () => {
    const full = await stage((await releaseRun()).dir);
    const { counts: _c, ...noCounts } = full.release.offers;
    const first = publish(null, [{ ...full, release: { ...full.release, offers: noCounts } }]);
    const second = publish(first.read, [full], [], LATER);
    expect(second.next.enriched).toEqual([{ theme: 'foundation', version: theme.version, files: [] }]);
    expect(second.read.index.themes[0].releases[0].offers.counts).toEqual(full.release.offers.counts);
  });

  it('re-indexes a listed release built to another archive with the same pack.json, and keeps the archive first published', async () => {
    const run = await releaseRun();
    const full = await stage(run.dir);
    const { counts: _c, renders: _r, ...bare } = full.release.offers;
    const first = publish(null, [{ ...full, release: { ...full.release, offers: bare } }]);
    const rebuilt = later(full, theme.version, 'y');
    const second = publish(first.read, [{ ...rebuilt, release: { ...rebuilt.release, digest: full.release.digest } }], [], LATER);
    const listed = second.read.index.themes[0].releases[0];
    expect(listed.archive).toEqual(first.read.index.themes[0].releases[0].archive);
    expect(listed.offers.covers).toEqual(first.read.index.themes[0].releases[0].offers.covers);
    // At their full size alone, as the release was first listed.
    expect(listed.offers.renders).toEqual(rebuilt.release.offers.renders!.map(({ sizes: _sizes, ...r }) => r));
  });

  /** `s`'s next release: a kit of its own (`shop`), and without journal. */
  const withShop = (s: StagedRelease): StagedRelease => {
    const newer = later(s, NEWER, 'e');
    const kits = [...newer.release.offers.siteKits.filter((k) => k.id !== 'journal'), { ...newer.release.offers.siteKits[0], id: 'shop' }];
    const offers = { ...newer.release.offers, siteKits: kits, covers: newer.release.offers.covers.filter((c) => c.kit !== 'journal'), renders: newer.release.offers.renders!.filter((r) => r.kit !== 'journal') };
    return { ...newer, release: { ...newer.release, offers } };
  };

  it('dates each theme and kit once: kept across releases, and a new kit from its release', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [s]);
    const t = first.read.index.themes[0];
    expect(t.firstPublishedAt).toBe(s.release.publishedAt);
    expect(t.rating).toBeUndefined();
    expect(t.kitDebuts).toEqual(['business', 'studio', 'journal'].map((kit) => ({ kit, firstPublishedAt: s.release.publishedAt })));
    // A later release, with a kit of its own and without journal: the dates the index has stay, the new kit takes the
    // release's, and journal, no longer offered, loses its date.
    const u = publish(first.read, [withShop(s)], [], LATER).read.index.themes[0];
    expect(u.firstPublishedAt).toBe(s.release.publishedAt);
    expect(u.kitDebuts).toEqual([
      { kit: 'business', firstPublishedAt: s.release.publishedAt },
      { kit: 'studio', firstPublishedAt: s.release.publishedAt },
      { kit: 'shop', firstPublishedAt: '2026-12-16T06:00:00Z' }
    ]);
  });

  it('dates kits from a replaced release that was listed undated, before it leaves the index', async () => {
    const s = await stage((await releaseRun()).dir);
    // An index from before dates: no theme date and no kit dates.
    const legacy = publish(null, [s]);
    const undated: CatalogueIndex = structuredClone(legacy.read.index);
    delete undated.themes[0].firstPublishedAt;
    delete undated.themes[0].kitDebuts;
    const newer = later(s, NEWER, 'e');
    const next = nextIndex(undated, [newer], [], LATER);
    expect(next.index.themes[0].firstPublishedAt).toBe(s.release.publishedAt);
    expect(next.index.themes[0].kitDebuts!.map((d) => d.firstPublishedAt)).toEqual([s.release.publishedAt, s.release.publishedAt, s.release.publishedAt]);
    // A release dated to the millisecond, as the index takes them, dates its kits too.
    const fine: CatalogueIndex = structuredClone(undated);
    fine.themes[0].releases[0].publishedAt = '2026-12-09T06:00:00.250Z';
    const kept = nextIndex(fine, [newer], [], LATER);
    expect(kept.index.themes[0].kitDebuts!.map((d) => d.firstPublishedAt)).toEqual(['2026-12-09T06:00:00.250Z', '2026-12-09T06:00:00.250Z', '2026-12-09T06:00:00.250Z']);
  });

  /** `s` as the release of another theme, `id`, in the same run. */
  const asTheme = (s: StagedRelease, id: string): StagedRelease => {
    const sha = createHash('sha256').update(id).digest('hex');
    return {
      ...s,
      theme: { ...s.theme, id, name: id },
      release: { ...s.release, digest: sha, archive: { ...s.release.archive, url: `${BASE}releases/${id}/${s.release.version}/${sha}.sopack`, sha256: sha } }
    };
  };

  it('puts each theme\'s rating and launch date in the index, with the kits it launched with, and moves them at a renewal', async () => {
    const s = await stage((await releaseRun()).dir);
    const launch = '2026-11-01T00:00:00Z';
    const editorial: Editorial = { foundation: { rating: 8.91, launchedAt: launch } };
    const first = publish(null, [s], [], NOW, { editorial });
    const t = first.read.index.themes[0];
    expect(t.rating).toBe(8.91);
    expect(t.firstPublishedAt).toBe(launch);
    expect(t.kitDebuts).toEqual(['business', 'studio', 'journal'].map((kit) => ({ kit, firstPublishedAt: launch })));
    // A later release adds shop: the kits the theme launched with keep its date, and shop takes its release's.
    const second = publish(first.read, [withShop(s)], [], LATER, { editorial });
    const shop = { kit: 'shop', firstPublishedAt: '2026-12-16T06:00:00Z' };
    expect(second.read.index.themes[0].kitDebuts).toEqual([{ kit: 'business', firstPublishedAt: launch }, { kit: 'studio', firstPublishedAt: launch }, shop]);
    expect(second.next.clashes).toEqual([]);
    // Only the values change, and a renewal publishes them: the theme and the kits it launched with take the new date,
    // shop keeps its own, the releases are as they were, and the index is all there is to upload.
    const RENEWED = new Date('2026-12-20T06:00:00Z');
    const renew = (entry: Editorial[string]) => publish(second.read, [], [], RENEWED, { editorial: { foundation: entry } });
    const moved = '2026-11-20T00:00:00.500Z';
    const renewed = renew({ rating: 7.5, launchedAt: moved });
    const r = renewed.read.index.themes[0];
    expect(renewed.read.index.sequence).toBe(second.read.index.sequence + 1);
    expect(r.releases).toEqual(second.read.index.themes[0].releases);
    expect(r.rating).toBe(7.5);
    expect(r.firstPublishedAt).toBe(moved);
    expect(r.kitDebuts).toEqual([{ kit: 'business', firstPublishedAt: moved }, { kit: 'studio', firstPublishedAt: moved }, shop]);
    expect([...renewed.next.added, ...renewed.next.enriched]).toEqual([]);
    expect(writeOutput(temp('so-cat-out-'), renewed.file, []).plan.map((u) => u.key)).toEqual(['index.json']);
    // The rating alone (to 0, which is a rating), and the date alone.
    const rated = renew({ rating: 0, launchedAt: launch }).read.index.themes[0];
    expect(rated).toEqual({ ...second.read.index.themes[0], rating: 0 });
    const dated = renew({ rating: 8.91, launchedAt: moved }).read.index.themes[0];
    expect(dated).toEqual({ ...r, rating: 8.91 });
    // Back from millisecond precision, the kits it launched with are still found, and follow.
    const back = publish(renewed.read, [], [], RENEWED, { editorial }).read.index.themes[0];
    expect(back.kitDebuts).toEqual([{ kit: 'business', firstPublishedAt: launch }, { kit: 'studio', firstPublishedAt: launch }, shop]);
    // A theme with no entry, or a renewal given none, keeps what the index has.
    expect(publish(renewed.read, [], [], RENEWED, { editorial: {} }).read.index.themes).toEqual(renewed.read.index.themes);
    expect(publish(renewed.read, [], [], RENEWED).read.index.themes).toEqual(renewed.read.index.themes);
  });

  it('applies each theme\'s entry alone, and none whose launch date is the date a later release added a kit it keeps', async () => {
    const s = await stage((await releaseRun()).dir);
    const launch = '2026-11-01T00:00:00Z';
    const first = publish(null, [s, asTheme(s, 'other')], [], NOW, { editorial: { foundation: { rating: 8, launchedAt: launch }, other: { rating: 9, launchedAt: launch } } });
    const second = publish(first.read, [withShop(s)], [], LATER, { editorial: { foundation: { rating: 8, launchedAt: launch } } });
    const RENEWED = new Date('2026-12-20T06:00:00Z');
    // At shop's date, to the second or the millisecond, foundation is left as the index had it and said why; other,
    // with no entry, keeps its own; and every other entry is applied.
    for (const launchedAt of ['2026-12-16T06:00:00Z', '2026-12-16T06:00:00.000Z']) {
      const next = nextIndex(second.read.index, [], [], RENEWED, undefined, { editorial: { foundation: { rating: 1, launchedAt }, other: { rating: 2, launchedAt: '2026-11-05T00:00:00Z' } } });
      expect(next.clashes).toEqual([`catalogue/editorial.json launches foundation at ${launchedAt}, the date a later release added its kit "shop": give the theme another launch date, so the kits it launched with stay apart from that one.`]);
      expect(next.index.themes[0]).toEqual(second.read.index.themes[0]);
      expect(next.index.themes[1]).toMatchObject({ id: 'other', rating: 2, firstPublishedAt: '2026-11-05T00:00:00Z' });
      expect(nextIndex(second.read.index, [], [], RENEWED, undefined, { editorial: { foundation: { rating: 1, launchedAt } } }).index.themes[1]).toEqual(second.read.index.themes[1]);
    }
    // A release that drops shop leaves nothing to clash with.
    const newer = later(withShop(s), '0.99.0', 'a');
    const dropped = { ...newer, release: { ...newer.release, publishedAt: '2026-12-20T06:00:00Z', offers: { ...newer.release.offers, siteKits: newer.release.offers.siteKits.filter((k) => k.id !== 'shop') } } };
    const third = nextIndex(second.read.index, [dropped], [], RENEWED, undefined, { editorial: { foundation: { rating: 1, launchedAt: '2026-12-16T06:00:00Z' } } });
    expect(third.clashes).toEqual([]);
    expect(third.index.themes[0].kitDebuts).toEqual(['business', 'studio'].map((kit) => ({ kit, firstPublishedAt: '2026-12-16T06:00:00Z' })));
    // A release published at the very launch date the index has adds a kit, not a launch kit: it clashes, rather than
    // following the theme's date from then on.
    const atLaunch = { ...withShop(s), release: { ...withShop(s).release, publishedAt: launch } };
    const clashing = nextIndex(first.read.index, [atLaunch], [], LATER, undefined, { editorial: { foundation: { rating: 8, launchedAt: launch } } });
    expect(clashing.clashes).toHaveLength(1);
    expect(clashing.index.themes[0].kitDebuts!.find((d) => d.kit === 'shop')).toEqual({ kit: 'shop', firstPublishedAt: launch });
    // An index that dates only some of the kits a release it lists offered at the launch: the others launched too.
    const partial: CatalogueIndex = structuredClone(first.read.index);
    partial.themes[0].kitDebuts = partial.themes[0].kitDebuts!.filter((d) => d.kit !== 'studio');
    partial.themes[0].releases[0].publishedAt = launch;
    const filled = nextIndex(partial, [], [], LATER, undefined, { editorial: { foundation: { rating: 8, launchedAt: '2026-11-03T00:00:00Z' } } });
    expect(filled.clashes).toEqual([]);
    expect(filled.index.themes[0].kitDebuts).toEqual(['business', 'studio', 'journal'].map((kit) => ({ kit, firstPublishedAt: '2026-11-03T00:00:00Z' })));
  });

  it('renews from catalogue/editorial.json at the command line, with the releases untouched', async () => {
    const s = await stage((await releaseRun()).dir);
    const editorial = readEditorial(JSON.parse(readFileSync('catalogue/editorial.json', 'utf8')));
    const first = publish(null, [s]);
    const dir = temp('so-cat-cli-');
    writeFileSync(join(dir, 'current.json'), first.file);
    execFileSync('npx', ['tsx', '--tsconfig', 'tsconfig.json', 'scripts/catalogue.ts', '--renew', '--current', join(dir, 'current.json'), '--out', join(dir, 'out'), '--now', LATER.toISOString()], {
      env: { ...process.env, SOPACK_CATALOGUE_KEY: '' },
      stdio: 'pipe'
    });
    const renewed = readPublished(readFileSync(join(dir, 'out', 'index.json')), verifyingKeys(key), LATER).index.themes[0];
    expect(renewed.rating).toBe(editorial.foundation.rating);
    expect(renewed.firstPublishedAt).toBe(editorial.foundation.launchedAt);
    expect(renewed.kitDebuts!.map((d) => d.firstPublishedAt)).toEqual(['business', 'studio', 'journal'].map(() => editorial.foundation.launchedAt));
    expect(renewed.releases).toEqual(first.read.index.themes[0].releases);
  }, 120_000);

  it('publishes at the command line as the live catalogue will next be: every theme\'s pictures in a previews file, uploaded before the index, with the room left said first', async () => {
    const run = await releaseRun();
    const s = await stage(run.dir);
    // Every published theme listed as the live index lists them, with all its pictures, Foundation at an older version.
    const template = s.release.offers.siteKits[0];
    const listed = PUBLISHED_THEMES.map((pack): StagedRelease => {
      const t = pack.id === 'foundation' ? later(s, '0.0.1', 'f') : asTheme(s, pack.id);
      const kits = pack.siteKits!.map((k) => ({ ...template, id: k.id, name: k.name, siteTypes: [...k.siteTypes!] }));
      const as = <P extends { kit: string }>(list: readonly P[]) => kits.flatMap((k) => list.filter((p) => p.kit === template.id).map((p) => ({ ...p, kit: k.id })));
      return { ...t, release: { ...t.release, offers: { ...t.release.offers, defaultKit: kits[0].id, siteKits: kits, covers: as(t.release.offers.covers), renders: as(t.release.offers.renders!) } } };
    });
    const before = publish(null, listed);
    const dir = temp('so-cat-cli-');
    const current = join(dir, 'current.json');
    writeFileSync(current, before.file);
    // Built on the pinned Studio, whose version says what it runs in.
    const record = JSON.parse(readFileSync(join(run.dir, 'release.json'), 'utf8'));
    const pin = execFileSync('git', ['-C', 'studio', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    writeFileSync(join(run.dir, 'release.json'), JSON.stringify({ ...record, source: { ...record.source, builder: pin } }));
    const cli = (...args: string[]) =>
      execFileSync('npx', ['tsx', '--tsconfig', 'tsconfig.json', 'scripts/catalogue.ts', ...args], { env: { ...process.env, SOPACK_CATALOGUE_KEY: '', CATALOGUE_BASE_URL: BASE }, stdio: 'pipe', encoding: 'utf8' });

    const out = join(dir, 'out');
    const said = cli('--releases', join(run.dir, '..'), '--current', current, '--out', out, '--now', LATER.toISOString());
    const file = readFileSync(join(out, 'index.json'));
    const { index } = readPublished(file, verifyingKeys(key), LATER);
    const number = (n: number) => n.toLocaleString('en-US');
    const limit = 16 * 1024 * 1024;
    expect(said).toContain(`Projected index: ${number(file.length)} bytes signed, ${((file.length / limit) * 100).toFixed(1)}% of the ${number(limit)} Studio reads, ${number(limit - file.length)} left.`);
    expect(said.indexOf('Projected index')).toBeLessThan(said.indexOf('Index 2 signed'));
    expect(file.length).toBeLessThan(before.file.length / 5);
    // One previews file for each theme, the new release's its own; the index names each, and the plan uploads them all first.
    const plan = JSON.parse(readFileSync(join(out, 'uploads.json'), 'utf8')) as { key: string; file: string; sha256: string }[];
    const lists = plan.filter((u) => u.key.startsWith('previews/'));
    expect(plan.at(-1)!.key).toBe('index.json');
    const current_ = index.themes.map((t) => ({ theme: t.id, release: t.releases.find((r) => r.status === 'listed')! }));
    expect(current_.map((c) => c.release.version)).toEqual(PUBLISHED_THEMES.map(() => theme.version));
    expect(lists.map((u) => u.sha256).sort()).toEqual(current_.map((c) => c.release.offers.previews!.sha256).sort());
    const previews = new Map(lists.map((u) => [u.sha256, readFileSync(u.file)]));
    // Foundation's lists what the new release brought, and every other theme's all its listing did.
    for (const { theme: id, release } of current_) {
      const read = readCataloguePreviews(previews.get(release.offers.previews!.sha256)!, id, release);
      if (!read.ok) throw new Error(read.reason);
      const { covers, renders } = id === 'foundation' ? s.release.offers : listed.find((l) => l.theme.id === id)!.release.offers;
      expect(renders!.length, id).toBeGreaterThan(0);
      expect({ covers: read.previews.covers, renders: read.previews.renders }, id).toEqual({ covers, renders });
    }
    // Whatever the index or a file it names points at was already published or is in the plan.
    const there = new Set([...namedKeys(before.read.index, BASE), ...plan.map((u) => u.key)]);
    expect([...namedKeys(index, BASE, previews)].filter((k) => !there.has(k))).toEqual([]);

    // The weekly renewal writes the index alone, so it lists each release as it was: one with a previews file, or without.
    for (const [from, was] of [[join(out, 'index.json'), index], [current, before.read.index]] as const) {
      const renewed = join(dir, 'renewed');
      cli('--renew', '--current', from, '--out', renewed, '--now', '2026-12-28T06:00:00Z');
      expect((JSON.parse(readFileSync(join(renewed, 'uploads.json'), 'utf8')) as { key: string }[]).map((u) => u.key)).toEqual(['index.json']);
      const again = readPublished(readFileSync(join(renewed, 'index.json')), verifyingKeys(key), LATER).index;
      expect(again.themes.map((t) => t.releases)).toEqual(was.themes.map((t) => t.releases));
    }
  }, 180_000);

  it('sets two themes released in one run apart under Studio\'s Newest order by their launch dates', async () => {
    const s = await stage((await releaseRun()).dir);
    const other = asTheme(s, 'other');
    expect(other.release.publishedAt).toBe(s.release.publishedAt);
    const app = { version: '99.0.0', format: s.release.compatibility.format, schemaVersion: s.release.compatibility.schemaVersion };
    /** The designs of the index `editorial` makes, as theme/kit, in Studio's Newest order. */
    const newest = (editorial?: Editorial) => {
      const { index } = publish(null, [s, other], [], NOW, { editorial }).read;
      const entries = catalogueEntries(index, app, NOW, { packs: [], committed: new Set() });
      const discovery = designDiscovery({ themes: entries, featured: index.featured ?? [], revoked: index.revoked });
      const designs = entries.flatMap((t) =>
        t.releases[0].offers.siteKits.map((k) => ({ key: designKey(t.id, k.id), theme: { id: t.id, name: t.name, choice: { kind: 'catalogue' } }, kit: { id: k.id, name: k.name } }) as unknown as Design)
      );
      return sortDesigns(designs, 'newest', discovery).map((d) => `${d.theme.id}/${d.kit.id}`);
    };
    const kits = (id: string) => ['business', 'studio', 'journal'].map((kit) => `${id}/${kit}`);
    // Released together, undated by hand: the same date, so index order.
    expect(newest()).toEqual([...kits('foundation'), ...kits('other')]);
    // The later launch leads, every kit of it, against index order; swapped, the other way.
    expect(newest({ foundation: { rating: 9, launchedAt: '2026-12-01T00:00:00Z' }, other: { rating: 9, launchedAt: '2026-12-02T00:00:00Z' } })).toEqual([...kits('other'), ...kits('foundation')]);
    expect(newest({ foundation: { rating: 9, launchedAt: '2026-12-02T00:00:00Z' }, other: { rating: 9, launchedAt: '2026-12-01T00:00:00Z' } })).toEqual([...kits('foundation'), ...kits('other')]);
  });

  it('leads with the featured designs in their order, left as published when none are given, and leaves out one no release offers', async () => {
    const s = await stage((await releaseRun()).dir);
    const featured = [
      { theme: 'foundation', kit: 'studio' },
      { theme: 'foundation', kit: 'business' }
    ];
    const first = publish(null, [s], [], NOW, { featured });
    expect(first.read.index.featured).toEqual(featured);
    // A renewal that gives none keeps them; one that gives a new order publishes it, with nothing else to upload.
    const kept = publish(first.read, [], [], LATER);
    expect(kept.read.index.featured).toEqual(featured);
    const reordered = publish(first.read, [], [], LATER, { featured: [{ theme: 'foundation', kit: 'journal' }, { theme: 'foundation', kit: 'gone' }, { theme: 'other', kit: 'x' }] });
    expect(reordered.read.index.featured).toEqual([{ theme: 'foundation', kit: 'journal' }]);
    expect(reordered.next.unfeatured).toEqual(['foundation/gone', 'other/x']);
    expect(reordered.next.added).toEqual([]);
    expect(publish(first.read, [], [], LATER, { featured: [] }).read.index.featured).toBeUndefined();
    // Each design once, at its first place.
    expect(publish(first.read, [], [], LATER, { featured: [...featured, featured[0]] }).read.index.featured).toEqual(featured);
    // A published order loses a design once no listed release offers it.
    const newer = later(s, NEWER, 'e');
    const offers = { ...newer.release.offers, siteKits: newer.release.offers.siteKits.filter((k) => k.id !== 'studio'), covers: newer.release.offers.covers.filter((c) => c.kit !== 'studio'), renders: newer.release.offers.renders!.filter((r) => r.kit !== 'studio') };
    expect(publish(first.read, [{ ...newer, release: { ...newer.release, offers } }], [], LATER).read.index.featured).toEqual([{ theme: 'foundation', kit: 'business' }]);
  });

  it('publishes the reviewed featured order (catalogue/featured.json) from test releases of every published theme, leading Studio\'s gallery and first run', async () => {
    const s = await stage((await releaseRun()).dir);
    const offers = s.release.offers;
    const template = offers.siteKits[0];
    /** A test release of each published theme, offering its own kits (Foundation's first kit, renamed, and its pictures). */
    const staged = PUBLISHED_THEMES.map((pack): StagedRelease => {
      const t = asTheme(s, pack.id);
      const kits = pack.siteKits!.map((k) => ({ ...template, id: k.id, name: k.name, siteTypes: [...k.siteTypes!] }));
      const as = <P extends { kit: string }>(list: readonly P[]) => kits.flatMap((k) => list.filter((p) => p.kit === template.id).map((p) => ({ ...p, kit: k.id })));
      return { ...t, release: { ...t.release, offers: { ...offers, defaultKit: kits[0].id, siteKits: kits, covers: as(offers.covers), renders: as(offers.renders ?? []) } } };
    });
    const featured = JSON.parse(readFileSync('catalogue/featured.json', 'utf8')) as { theme: string; kit: string }[];
    const editorial = readEditorial(JSON.parse(readFileSync('catalogue/editorial.json', 'utf8')));
    const { next, read } = publish(null, staged, [], LATER, { featured, editorial });
    // Every design it features is one a listed release offers, so the index carries the order whole.
    expect(next.unfeatured).toEqual([]);
    expect(read.index.featured).toEqual(featured);
    // Eight places, eight themes: no theme takes two of them.
    expect(new Set(featured.map((f) => f.theme)).size).toBe(featured.length);
    // Ratings and launch dates stay as editorial.json has them.
    for (const t of read.index.themes) {
      expect(t.rating, t.id).toBe(editorial[t.id].rating);
      expect(t.firstPublishedAt, t.id).toBe(editorial[t.id].launchedAt);
    }
    const app = { version: '99.0.0', format: s.release.compatibility.format, schemaVersion: s.release.compatibility.schemaVersion };
    const entries = catalogueEntries(read.index, app, LATER, { packs: [], committed: new Set() });
    const discovery = designDiscovery({ themes: entries, featured: read.index.featured ?? [], revoked: read.index.revoked });
    const designs = entries.flatMap((t) =>
      t.releases[0].offers.siteKits.map(
        (k) => ({ key: designKey(t.id, k.id), theme: { id: t.id, name: t.name, choice: { kind: 'catalogue' } }, kit: { id: k.id, name: k.name, siteTypes: k.siteTypes } }) as unknown as Design
      )
    );
    const named = (list: readonly Design[]) => list.map((d) => `${d.theme.id}/${d.kit.id}`);
    const order = featured.map((f) => `${f.theme}/${f.kit}`);
    // Browsing (Hot, the gallery's default): the featured designs first, in their order. A search and Top picks don't lead with them.
    const hot = sortDesigns(designs, 'hot', discovery, { now: LATER.getTime() });
    expect(named(hot).slice(0, order.length)).toEqual(order);
    const best = Object.entries(editorial).sort(([, a], [, b]) => b.rating - a.rating)[0][0];
    const top = sortDesigns(designs, 'top', discovery, { now: LATER.getTime() });
    expect(top[0].theme.id).toBe(best);
    expect(named(top).slice(0, order.length)).not.toEqual(order);
    // A first run, at each grid Welcome draws (2, 3 or 4 a row, one or two rows, or three of four): as many of the featured
    // designs as there is room for, in their order. The first four say four kinds of site, so a row of up to four never
    // labels two cards alike, and a large screen's twelve go on to the themes not featured.
    const keys = new Set(featured.map((f) => designKey(f.theme, f.kit)));
    for (const max of [2, 3, 4, 6, 8]) expect(named(acrossThemes(hot, max, keys).map((p) => p.design)), `${max}`).toEqual(order.slice(0, max));
    expect(new Set(acrossThemes(hot, 4, keys).map((p) => p.kind)).size).toBe(4);
    const twelve = acrossThemes(hot, 12, keys);
    expect(twelve).toHaveLength(12);
    expect(named(twelve.map((p) => p.design)).slice(0, 8)).toEqual(order);
    const featuredThemes = new Set(featured.map((f) => f.theme));
    expect(twelve.slice(8).every((p) => !featuredThemes.has(p.design.theme.id))).toBe(true);
  });

  it('refuses a version older than the one it lists: versions only rise', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [later(s, NEWER, 'e')]);
    expect(() => nextIndex(first.read.index, [s], [], LATER)).toThrow(new RegExp(`older than ${NEWER.replaceAll('.', '\\.')}, which the catalogue lists: versions only rise`));
  });

  it('revokes a release in the run that replaces it', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [s]);
    const second = publish(first.read, [later(s, NEWER, 'e')], [{ theme: 'foundation', version: theme.version, reason: 'Withdrawn in a test.' }], LATER);
    expect(second.read.index.revoked.map((r) => r.digest)).toEqual([s.release.digest]);
    expect(second.read.index.themes[0].releases.map((r) => r.version)).toEqual([NEWER]);
  });

  it('keeps a revocation of a release a newer one replaced', async () => {
    const s = await stage((await releaseRun()).dir);
    const revocation = { theme: 'foundation', version: theme.version, reason: 'Withdrawn in a test.' };
    const first = publish(null, [s], [revocation]);
    const second = publish(first.read, [later(s, NEWER, 'e')], [revocation], LATER);
    expect(second.read.index.themes[0].releases.map((r) => r.version)).toEqual([NEWER]);
    expect(second.read.index.revoked).toEqual(first.read.index.revoked);
  });

  it('revokes a release a newer one replaced: archived, by its theme and version; gone from the index, by its digest', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [s]);
    const second = publish(first.read, [later(s, NEWER, 'e')], [], LATER);
    const withdrawn = { theme: 'foundation', version: theme.version, reason: 'Withdrawn in a test.' };
    // Archived, the index names it: its theme and version are enough, and a digest given must be its own.
    const third = publish(second.read, [], [withdrawn], new Date('2026-12-20T06:00:00Z'));
    expect(third.read.index.revoked.map((r) => r.digest)).toEqual([s.release.digest]);
    expect(() => nextIndex(second.read.index, [], [{ ...withdrawn, digest: 'f'.repeat(64) }], LATER)).toThrow(/lists it as/);
    // One the index no longer names (replaced before releases were archived) is named by its digest, or refused.
    const before: CatalogueIndex = structuredClone(second.read.index);
    before.themes[0].releases = before.themes[0].releases.filter((r) => r.status === 'listed');
    expect(() => nextIndex(before, [], [withdrawn], LATER)).toThrow(/give its manifest digest/);
    expect(nextIndex(before, [], [{ ...withdrawn, digest: s.release.digest }], LATER).index.revoked.map((r) => r.digest)).toEqual([s.release.digest]);
    expect(() => nextIndex(second.read.index, [], [{ theme: 'foundation', version: NEWER, reason: 'x', digest: 'f'.repeat(64) }], LATER)).toThrow(/lists it as/);
  });

  it('refuses a version the index lists as another release: a version is published once', async () => {
    const a = await stage((await releaseRun()).dir);
    const first = publish(null, [a]);
    const other: StagedRelease = { ...a, release: { ...a.release, digest: 'f'.repeat(64) } };
    expect(() => nextIndex(first.read.index, [other], [], LATER)).toThrow(/already published as manifest .* a version is published once/);
  });

  it('renews with nothing new: the next sequence, a fresh expiry, the same releases and revocations', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [s], [{ theme: 'foundation', version: theme.version, reason: 'A test revocation.' }]);
    const renewed = publish(first.read, [], [], LATER);
    expect(renewed.next.index.sequence).toBe(2);
    expect(renewed.next.index.expiresAt).toBe('2027-01-15T06:00:00Z');
    expect(renewed.read.index.themes).toEqual(first.read.index.themes);
    expect(renewed.read.index.revoked).toEqual(first.read.index.revoked);
    expect(renewed.next.added).toEqual([]);
  });

  it('revokes only a release it lists, by its digest, and never drops a revocation', async () => {
    const s = await stage((await releaseRun()).dir);
    const first = publish(null, [s]);
    expect(() => nextIndex(first.read.index, [], [{ theme: 'foundation', version: '9.9.9', reason: 'x' }], LATER)).toThrow(/does not list/);
    const revoked = publish(first.read, [], [{ theme: 'foundation', version: theme.version, reason: 'Withdrawn in a test.' }], LATER);
    expect(revoked.read.index.revoked).toEqual([{ theme: 'foundation', version: theme.version, digest: s.release.digest, reason: 'Withdrawn in a test.' }]);
    // An index that left it out would be refused by every app that saw it revoked.
    const dropped = { ...nextIndex(revoked.read.index, [], [], new Date('2026-12-20T06:00:00Z')).index, revoked: [] };
    expect(() => signIndex(dropped, key, revoked.read.seen, new Date('2026-12-20T06:00:00Z'))).toThrow(/no longer revokes/);
  });

  it('is refused by an app unless signed with a catalogue key it trusts', async () => {
    const s = await stage((await releaseRun()).dir);
    const { file } = publish(null, [s]);
    expect(verifyCatalogueIndex(Buffer.from(file), { seen: null, now: NOW }).ok).toBe(false);
    expect(verifyCatalogueIndex(Buffer.from(file), { seen: null, now: NOW, keys: { [CATALOGUE_TEST_KEY_ID]: key.publicKey } }).ok).toBe(true);
  });

  it('signs with SiteOrigin\'s catalogue key only when it is the one Studio trusts, and never quietly with the test key', async () => {
    const production = catalogueKey({ privateKeyPem: KEYS.catalogue.privateKey, keyId: KEYS.catalogue.keyId, requireProduction: true });
    expect(production.production).toBe(true);
    const s = await stage((await releaseRun()).dir);
    const file = signIndex(nextIndex(null, [s], [], NOW).index, production, null, NOW);
    // An app that trusts the stand-in as SiteOrigin's key accepts it.
    expect(verifyCatalogueIndex(Buffer.from(file), { seen: null, now: NOW, keys: { [KEYS.catalogue.keyId]: KEYS.catalogue.publicKey } }).ok).toBe(true);
    expect(() => catalogueKey({ requireProduction: true })).toThrow(/refuses the test key/);
    expect(() => catalogueKey({ privateKeyPem: KEYS.release.privateKey, keyId: KEYS.catalogue.keyId })).toThrow(/not the one the pinned Studio trusts/);
    expect(() => catalogueKey({ privateKeyPem: KEYS.catalogue.privateKey, keyId: 'nobody' })).toThrow(/trusts no catalogue key/);
    expect(catalogueKey().keyId).toBe(CATALOGUE_TEST_KEY_ID);
  });
  describe('a release a newer one replaced, kept for the projects made with it', () => {
    /** A Studio that reads `s`'s release format and schema, at `version`. */
    const appAt = (s: StagedRelease, version = '99.0.0') => ({ version, format: s.release.compatibility.format, schemaVersion: s.release.compatibility.schemaVersion });
    /** The catalogue's bucket: every file a publish uploaded, by key, to its local file. */
    const uploaded = (...releases: StagedRelease[]) => new Map(releases.flatMap((s) => s.files.map((f) => [f.key, f.file] as const)));
    /** Studio's fetch, answered from `bucket` by the key the URL names: a file it doesn't hold is a 404. */
    const fetchFrom =
      (bucket: Map<string, string>): SafeFetch =>
      async (url, { sink }) => {
        const file = bucket.get(objectKeyOf(url, BASE));
        if (!file) return { ok: false, code: 'http-status', status: 404, message: 'Not found.', host: new URL(url).host, redirected: false };
        const bytes = readFileSync(file);
        await sink!(bytes);
        return { ok: true, url, status: 200, contentType: 'application/zip', sniffed: 'binary', size: bytes.length, redirected: false };
      };
    /** `run` while Studio trusts the test key that signs these releases. */
    const trusting = async <T>(run: () => Promise<T>): Promise<T> => {
      const untrust = trustPackKeyForTests(TEST_KEY_ID, testKey().publicKey);
      try {
        return await run();
      } finally {
        untrust();
      }
    };
    /**
     * `want` downloaded by Studio's catalogue installer into the themes folder `userDir`, from `bucket`, by a Studio
     * like `app` that accepted `index` (`beside`: next to a newer release installed, as a missing theme's repair puts it).
     */
    const download = (index: CatalogueIndex, app: ReturnType<typeof appAt>, at: Date, bucket: Map<string, string>, userDir: string, want: { theme: string; version: string; digest: string }, beside = false) =>
      trusting(() =>
        installCatalogueRelease(want, {
          catalogue: {
            ready: async () => undefined,
            release: (w) => {
              const found = catalogueRelease(index, w, app, at);
              return found.ok ? { ok: true, release: found.release, name: found.theme.name } : found;
            }
          },
          fetch: fetchFrom(bucket),
          userDir,
          reviewed: new Set(),
          // As Studio's main process passes them: never keeping a release that didn't load (the default), and `beside`
          // only for a repair that puts the release next to a newer one.
          install: { keepUnloaded: false, ...(beside ? { beside: true } : {}) }
        })
      );
    /** The release in `dir`, loaded as Studio loads an installed one. */
    const load = (dir: string, userDir: string) => trusting(async () => (await loadPackDir(dir, { dir: userDir, source: 'user' })).pack);
    /** Studio's themes, as the themes folder `userDir` has them: the release installed under the theme's ID, and each kept one. */
    const reload = async (userDir: string) => {
      const current = existsSync(join(userDir, 'foundation')) ? [await load(join(userDir, 'foundation'), userDir)] : [];
      const kept = await Promise.all((await keptReleaseFolders(userDir)).map((f) => load(f.dir, userDir)));
      registerPacks(current, kept);
    };
    afterEach(() => registerPacks([]));
    /**
     * The project made on A (`pin`), open read-only on a computer without it, repaired as Studio repairs it: the offer
     * it works out (missingThemeOffer), then the download it chooses, beside a newer release installed or not
     * (installMissingTheme), and the reopen, which loads the themes folder again and holds the project to its pin.
     */
    const repair = async (index: CatalogueIndex, app: ReturnType<typeof appAt>, at: Date, bucket: Map<string, string>, userDir: string, pin: { theme: string; version: string; digest: string }) => {
      const project = {
        opening: 'project',
        state: { site: { themeId: pin.theme }, themeLock: { theme: { id: pin.theme, version: pin.version, digest: pin.digest } } },
        readOnly: { themeMissing: true as const }
      };
      const catalogue = { forPin: (p: { theme: string; version: string; digest?: string }) => releaseForPin(index, p, app, at) };
      const offer = () => missingThemeOffer(project, catalogue, new Set());
      const shown = offer();
      if (shown?.state !== 'download') throw new Error(`Studio offers no download: ${JSON.stringify(shown)}`);
      const adopted: unknown[] = [];
      const done = await installMissingTheme(
        { opening: project.opening, requestId: 'repair', version: shown.version, digest: shown.digest },
        {
          current: () => project,
          offer,
          install: (request, how) => download(index, app, at, bucket, userDir, request, how?.beside === true),
          reopen: async (_opening, adopt) => {
            adopted.push(adopt);
            await reload(userDir);
            const problem = themePinProblem(project.state);
            return problem ? { ok: false, message: problem } : { ok: true };
          }
        }
      );
      return { shown, done, adopted };
    };

    // A, then B: the next version, with another display face and more base CSS.
    const marker = '/* B: another release */';
    const build = async () => {
      const a = await releaseRun();
      const b = await releaseRun(testKey(), NEWER, {
        authored: {
          baseCss: `${theme.baseCss}\n${marker}\n:where(.so-section) { letter-spacing: 0.01em; }\n`,
          tokens: theme.tokens.map((t) => (t.id === 'font.display' ? { ...t, value: "Georgia, 'Times New Roman', serif" } : t))
        }
      });
      const sa = await stage(a.dir);
      const sb = await stageRelease(b.dir, { baseUrl: BASE, appMin: '0.1.0', publishedAt: '2026-12-16T06:00:00Z', work: temp('so-cat-work-'), requireProduction: false });
      // A project made on A pins that exact release in its theme lock.
      const pin = { theme: 'foundation', version: theme.version, digest: a.digest };
      return { a, b, sa, sb, pin };
    };
    /** Built once, by the first test that needs them. */
    let once: ReturnType<typeof build> | undefined;
    const built = () => (once ??= build());

    it('downloads the exact release a project pins on a fresh profile, past the sweep and the renewal, and offers new projects the new one alone', async () => {
      const { a, b, sa, sb, pin } = await built();
      const first = publish(null, [sa]);
      const bucket = uploaded(sa, sb);
      const second = publish(first.read, [sb], [], LATER);
      expect(second.next.replaced).toEqual([`foundation@${theme.version}`]);
      // Past the sweep's grace, then the weekly renewal.
      const past = new Date('2027-01-06T06:00:00Z');
      const swept = sweepPlan(second.read.index, BASE, [...bucket.keys()].map((k) => ({ key: k, lastModified: '2026-12-09T06:00:00Z' })), past);
      swept.remove.forEach((k) => bucket.delete(k));
      const renewed = publish(second.read, [], [], past);
      // A's archive stays; its pictures, which nothing names any more, go; B's stay.
      const archive = objectKeyOf(sa.release.archive.url, BASE);
      const bFiles = new Set(sb.files.map((f) => f.key));
      const aPictures = sa.files.map((f) => f.key).filter((k) => k !== archive && !bFiles.has(k));
      expect(aPictures.length).toBeGreaterThan(0);
      expect(swept).toEqual({ remove: [...aPictures].sort(), waiting: [] });
      expect([...bucket.keys()].sort()).toEqual([archive, ...bFiles].sort());
      // An app that saw every index accepts the renewed one, and so does a fresh profile.
      expect(verifyCatalogueIndex(Buffer.from(renewed.file), { seen: first.read.seen, now: past, keys: verifyingKeys(key) }).ok).toBe(true);
      const fresh = verifyCatalogueIndex(Buffer.from(renewed.file), { seen: null, now: past, keys: verifyingKeys(key) });
      if (!fresh.ok) throw new Error(fresh.reason);
      const app = appAt(sa);
      const found = releaseForPin(fresh.index, pin, app, past);
      expect(found).toMatchObject({ ok: true, exact: true, release: { version: theme.version, digest: a.digest, status: 'archived', archive: sa.release.archive, publishedAt: sa.release.publishedAt, compatibility: sa.release.compatibility } });
      // Archived without its kits or pictures: nothing of it reaches a picker or the first download but the release.
      expect(fresh.index.themes[0].releases[1].offers).toEqual({ siteKits: [], styleVariations: [], fonts: [], covers: [] });
      // Repaired as Studio repairs it into an empty themes folder: the exact release offered and downloaded, and the
      // project reopened on it, its lock unmoved. It generates from A: A's base CSS and type.
      const userDir = temp('so-cat-profile-');
      const repaired = await repair(fresh.index, app, past, bucket, userDir, pin);
      expect(repaired.shown).toMatchObject({ state: 'download', exact: true, version: theme.version, digest: a.digest, size: sa.release.archive.size });
      expect(repaired.done).toEqual({ ok: true });
      expect(repaired.adopted).toEqual([undefined]);
      const pack = themeRelease('foundation', a.digest)!;
      expect(findTheme('foundation')?.digest).toBe(a.digest);
      expect(pack.baseCss).not.toContain(marker);
      expect(pack.tokens.find((t) => t.id === 'font.display')?.value).toContain('Fraunces');
      expect(b.manifest.baseCss).toContain(marker);
      expect(b.manifest.tokens.find((t) => t.id === 'font.display')?.value).toContain('Georgia');
      // A new project sees B alone, and the gallery's pictures are B's.
      expect(listedReleases(fresh.index, app).map((t) => [t.theme.id, t.releases.map((r) => r.version)])).toEqual([['foundation', [NEWER]]]);
      expect(catalogueEntries(fresh.index, app, past, { packs: [], committed: new Set() }).map((t) => t.releases.map((r) => r.digest))).toEqual([[b.digest]]);
    });

    it('downloads the exact release beside a newer one installed already, which stays the theme\'s', async () => {
      const { a, b, sa, sb, pin } = await built();
      const { read } = publish(publish(null, [sa]).read, [sb], [], LATER);
      const bucket = uploaded(sa, sb);
      const app = appAt(sa);
      const userDir = temp('so-cat-profile-');
      expect(await download(read.index, app, LATER, bucket, userDir, { theme: 'foundation', version: NEWER, digest: b.digest })).toMatchObject({ ok: true, version: NEWER });
      await reload(userDir);
      // The catalogue still names A exactly, though B is listed and installed: Studio downloads it beside B and reopens
      // the project on it, its lock unmoved, while B stays the theme's.
      const repaired = await repair(read.index, app, LATER, bucket, userDir, pin);
      expect(repaired.shown).toMatchObject({ state: 'download', exact: true, digest: a.digest });
      expect(repaired.done).toEqual({ ok: true });
      expect(repaired.adopted).toEqual([undefined]);
      expect(themeRelease('foundation', a.digest)?.version).toBe(theme.version);
      expect(findTheme('foundation')?.digest).toBe(b.digest);
      expect((await load(keptReleaseDir(userDir, 'foundation', a.digest), userDir)).digest).toBe(a.digest);
    });

    it('never offers a withdrawn release: refused at once, out of the index with the next release, and its archive swept 14 days after', async () => {
      const { a, b, sa, sb, pin } = await built();
      const second = publish(publish(null, [sa]).read, [sb], [], LATER);
      const bucket = uploaded(sa, sb);
      const app = appAt(sa);
      const archive = objectKeyOf(sa.release.archive.url, BASE);
      const revocation = { theme: 'foundation', version: theme.version, reason: 'Withdrawn in a test.' };
      // Revoked in a run that adds no release (here, as a re-signing would carry it).
      const at = new Date('2026-12-20T06:00:00Z');
      const third = publish(second.read, [], [revocation], at);
      expect(third.read.index.revoked.map((r) => r.digest)).toEqual([a.digest]);
      // Studio refuses it at once: the project is offered B in its place, and the installer won't fetch A.
      expect(catalogueRelease(third.read.index, pin, app, at)).toMatchObject({ ok: false, code: 'withdrawn' });
      expect(releaseForPin(third.read.index, pin, app, at)).toMatchObject({ ok: true, exact: false, release: { digest: b.digest } });
      expect(await download(third.read.index, app, at, bucket, temp('so-cat-profile-'), pin)).toMatchObject({ ok: false, reason: 'withdrawn' });
      // The index names it until a run adds a release, so the sweep's grace counts from that run: a run that stages only
      // releases it has already is not one.
      expect(third.next.withdrawn).toEqual([]);
      expect(namedKeys(third.read.index, BASE).has(archive)).toBe(true);
      const restaged = publish(second.read, [sb, sa], [revocation], at);
      expect([restaged.next.added, restaged.next.withdrawn]).toEqual([[], []]);
      expect(namedKeys(restaged.read.index, BASE).has(archive)).toBe(true);
      const next = new Date('2027-01-01T06:00:00Z');
      const other = asTheme(sb, 'other');
      const fourth = publish(third.read, [{ ...other, release: { ...other.release, publishedAt: '2027-01-01T06:00:00Z' } }], [], next);
      expect(fourth.next.withdrawn).toEqual([`foundation@${theme.version}`]);
      expect(fourth.read.index.themes.find((t) => t.id === 'foundation')!.releases.map((r) => r.version)).toEqual([NEWER]);
      expect(fourth.read.index.revoked.map((r) => r.digest)).toEqual([a.digest]);
      expect(releaseForPin(fourth.read.index, pin, app, next)).toMatchObject({ ok: true, exact: false, release: { digest: b.digest } });
      const objects = [...bucket.keys()].map((k) => ({ key: k, lastModified: '2026-12-09T06:00:00Z' }));
      expect(sweepPlan(fourth.read.index, BASE, objects, new Date('2027-01-15T05:00:00Z')).waiting).toContain(archive);
      expect(sweepPlan(fourth.read.index, BASE, objects, new Date('2027-01-15T06:00:00Z')).remove).toContain(archive);
      // Revoked by the run that replaces it, it is never archived at all.
      const replacing = publish(publish(null, [sa]).read, [sb], [revocation], LATER);
      expect(replacing.next.replaced).toEqual([`foundation@${theme.version}`]);
      expect(replacing.next.withdrawn).toEqual([`foundation@${theme.version}`]);
      expect(replacing.read.index.themes[0].releases.map((r) => r.version)).toEqual([NEWER]);
    });

    it('downloads the exact release only into a Studio it runs in, and offers the newer one where only that runs', async () => {
      const { a, b, sa, sb, pin } = await built();
      // A runs in Studio from 0.1.0 up to 0.2.0; B from 0.1.0 on.
      const narrow: StagedRelease = { ...sa, release: { ...sa.release, compatibility: { ...sa.release.compatibility, app: { min: '0.1.0', below: '0.2.0' } } } };
      const { read } = publish(publish(null, [narrow]).read, [sb], [], LATER);
      const bucket = uploaded(sa, sb);
      // The archived release keeps the app versions it was published for.
      expect(read.index.themes[0].releases[1].compatibility).toEqual(narrow.release.compatibility);
      expect(releaseForPin(read.index, pin, appAt(sa, '0.1.5'), LATER)).toMatchObject({ ok: true, exact: true, release: { digest: a.digest } });
      // In 0.3.0 A doesn't run: B is offered as the update the author may choose, and A is never downloaded.
      expect(releaseForPin(read.index, pin, appAt(sa, '0.3.0'), LATER)).toMatchObject({ ok: true, exact: false, release: { digest: b.digest }, instead: expect.stringMatching(/does not run in this version/) });
      expect(await download(read.index, appAt(sa, '0.3.0'), LATER, bucket, temp('so-cat-profile-'), pin)).toMatchObject({ ok: false, reason: 'incompatible' });
      // A Studio that reads another release format runs neither.
      expect(releaseForPin(read.index, pin, { ...appAt(sa), format: appAt(sa).format + 1 }, LATER)).toMatchObject({ ok: false, code: 'incompatible' });
    });

    it('leaves an archived release as it is when it is published again, and holds its version to its digest', async () => {
      const { sa, sb } = await built();
      const second = publish(publish(null, [sa]).read, [sb], [], LATER);
      const at = new Date('2026-12-20T06:00:00Z');
      for (const staged of [[sa], [sa, sb], [sb, sa]]) {
        const again = publish(second.read, staged, [], at);
        expect(again.next.added).toEqual([]);
        expect(again.next.enriched).toEqual([]);
        expect(again.next.replaced).toEqual([]);
        expect(again.next.unchanged.sort()).toEqual(staged.map((s) => `foundation@${s.release.version}`).sort());
        expect(again.read.index.themes).toEqual(second.read.index.themes);
      }
      // Another release at its version is refused, and so is any version below the one listed.
      expect(() => nextIndex(second.read.index, [{ ...sa, release: { ...sa.release, digest: 'f'.repeat(64) } }], [], at)).toThrow(/a version is published once/);
      const between = theme.version.replace(/\.(\d+)$/, (_, patch: string) => `.${Number(patch) + 1}`);
      expect(() => nextIndex(second.read.index, [later(sa, between, 'c')], [], at)).toThrow(new RegExp(`older than ${NEWER.replaceAll('.', '\\.')}`));
    });

    it('publishes nothing for a listing the run that replaces it would have added to', async () => {
      const { sa, sb } = await built();
      // A listed as releases were before content counts and full-length captures.
      const { counts: _c, renders: _r, ...bare } = sa.release.offers;
      const first = publish(null, [{ ...sa, release: { ...sa.release, offers: bare } }]);
      for (const staged of [[sa, sb], [sb, sa]]) {
        const { next } = publish(first.read, staged, [], LATER);
        expect(next.added.map((s) => s.release.version)).toEqual([NEWER]);
        expect(next.enriched).toEqual([]);
        expect(next.unchanged).toEqual([`foundation@${theme.version}`]);
        expect(next.index.themes[0].releases.map((r) => [r.version, r.status])).toEqual([
          [NEWER, 'listed'],
          [theme.version, 'archived']
        ]);
        expect(next.index.themes[0].releases[1].offers).toEqual({ siteKits: [], styleVariations: [], fonts: [], covers: [] });
        // Nothing of A's is uploaded: B's files alone.
        expect(new Set([...next.added, ...next.enriched].flatMap((s) => s.files.map((f) => f.key)))).toEqual(new Set(sb.files.map((f) => f.key)));
      }
      // A new release of another theme in the same run leaves this listing's additions alone.
      const { next } = publish(first.read, [sa, asTheme(sb, 'other')], [], LATER);
      expect(next.enriched.map((e) => `${e.theme}@${e.version}`)).toEqual([`foundation@${theme.version}`]);
      expect(next.enriched[0].files.length).toBe(sa.release.offers.renders!.length);
    });

    it('keeps every release replaced in turn, each archived and its archive named, through the sweep and renewals, two years on', async () => {
      const { a, b, sa, sb } = await built();
      const NEWEST = NEWER.replace(/^(\d+)\.(\d+)\..*$/, (_, major: string, minor: string) => `${major}.${Number(minor) + 1}.0`);
      const c = later(sb, NEWEST, 'c');
      const sc: StagedRelease = { ...c, release: { ...c.release, publishedAt: '2026-12-23T06:00:00Z' } };
      const second = publish(publish(null, [sa]).read, [sb], [], LATER);
      const third = publish(second.read, [sc], [], new Date('2026-12-23T06:00:00Z'));
      expect(third.next.replaced).toEqual([`foundation@${NEWER}`]);
      expect(third.read.index.themes[0].releases.map((r) => [r.version, r.status])).toEqual([
        [NEWEST, 'listed'],
        [NEWER, 'archived'],
        [theme.version, 'archived']
      ]);
      const archives = [sa, sb].map((s) => objectKeyOf(s.release.archive.url, BASE));
      const bucket = [...uploaded(sa, sb).keys()].map((k) => ({ key: k, lastModified: '2026-12-09T06:00:00Z' }));
      const swept = sweepPlan(third.read.index, BASE, bucket, new Date('2027-01-07T06:00:00Z'));
      expect(swept.remove.length).toBeGreaterThan(0);
      expect(archives.filter((k) => swept.remove.includes(k) || swept.waiting.includes(k))).toEqual([]);
      // Renewed two years after B replaced A, both are still the exact releases their projects pin.
      const at = new Date('2028-12-24T06:00:00Z');
      const renewed = publish(third.read, [], [], at);
      const app = appAt(sa);
      for (const [version, digest] of [[theme.version, a.digest], [NEWER, b.digest]])
        expect(releaseForPin(renewed.read.index, { theme: 'foundation', version, digest }, app, at)).toMatchObject({ ok: true, exact: true, release: { digest, status: 'archived' } });
      expect(archives.every((k) => namedKeys(renewed.read.index, BASE).has(k))).toBe(true);
    });

    it('dates only the kits a listed release offers, whatever an archived one says', async () => {
      const { sa } = await built();
      const first = publish(null, [sa]);
      const second = publish(first.read, [withShop(sa)], [], LATER);
      // An index whose archived release still names its kits, journal among them, as this publisher never writes one.
      const index: CatalogueIndex = structuredClone(second.read.index);
      index.themes[0].releases[1].offers = structuredClone(first.read.index.themes[0].releases[0].offers);
      index.themes[0].kitDebuts!.push({ kit: 'journal', firstPublishedAt: sa.release.publishedAt });
      expect(nextIndex(index, [], [], new Date('2026-12-20T06:00:00Z')).index.themes[0].kitDebuts!.map((d) => d.kit)).toEqual(['business', 'studio', 'shop']);
    });
  });
});

describe('the uploads', () => {
  it('put each archive, cover and render once, immutable, and the index last, short-lived', async () => {
    const s = await stage((await releaseRun()).dir);
    const out = temp('so-cat-out-');
    const signed = signIndex(nextIndex(null, [s], [], NOW).index, catalogueTestKey(), null, NOW);
    const { plan } = writeOutput(out, signed, [s, s]);
    expect(plan.at(-1)).toMatchObject({ key: 'index.json', cacheControl: INDEX_CACHE, immutable: false, contentType: 'application/json' });
    const rest = plan.slice(0, -1);
    expect(rest.every((u) => u.immutable && u.cacheControl === IMMUTABLE_CACHE)).toBe(true);
    expect(new Set(rest.map((u) => u.key)).size).toBe(rest.length);
    // Every width of each cover and render.
    const widths = (list: { sizes?: unknown[] }[]) => list.reduce((n, p) => n + 1 + (p.sizes?.length ?? 0), 0);
    expect(rest).toHaveLength(1 + widths(s.release.offers.covers) + widths(s.release.offers.renders!));
    for (const u of plan) expect(sha256(readFileSync(u.file))).toBe(u.sha256);
    for (const u of rest) expect(u.contentType, u.key).toBe(/^releases\/foundation\/[^/]+\/[0-9a-f]{64}\.sopack$/.test(u.key) ? 'application/zip' : /^(covers|renders)\/[0-9a-f]{64}\.webp$/.test(u.key) ? 'image/webp' : 'unexpected');
    expect(rest.filter((u) => u.key.startsWith('renders/'))).toHaveLength(widths(s.release.offers.renders!));
    // With nothing new, only the index is uploaded.
    expect(uploadPlan([], join(out, 'index.json')).map((u) => u.key)).toEqual(['index.json']);
  });
});
