/**
 * A published theme's release, signed and packed as a `.sopack` (shared/sopack.ts), installs through Studio's own
 * installed-theme path, which takes a release with Svelte code of its own only when it is signed; two builds of it are
 * the same bytes; and the test key it is signed with when there is no release key is never taken for the release key.
 * Foundation's own release is the one built: it is published, and installs under its own ID.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { copyFileSync, cpSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PACK_MANIFEST, type PackManifest } from '@catalogue/pack';
import { CATALOGUE_PICTURE_LIMITS } from '@catalogue/catalogue-index';
import { coverFile, coverPixels, smallerSizes, type KitCover } from '@catalogue/content';
import { COVERS_INDEX, writeCovers } from '@builder-scripts/packs/previews';
import { listThemes } from '@catalogue/index';
import { installPackFile } from '@builder/main/packs/install-file';
import { PACK_SIGNATURE } from '@builder/main/packs/signing';
import { readZipEntries } from '@builder/main/unzip';
import { zipEntries } from '@builder/main/zip';
import { rebuildRows } from '@builder-scripts/packs/rebuild-reviews';
import { BUNDLED_THEMES, FOUNDATION_PACK, IN_PROGRESS_THEMES, PUBLISHED_THEMES } from '@themes/index';
import { stageRelease } from '../shared/build';
import { RELEASE_KEY_ID, TEST_KEY_ID, checkedManifests, difference, installed, packRelease, signedRelease, signingKey, testKey } from '../shared/sopack';
import { catalogueOffers, offersProblem, releaseCovers, releaseOffers, type ReleaseOffers } from '../shared/release-offers';
import { webp } from './helpers/sharp-stand-in';
import { placementProblems, stopsSigning, themeAttestations } from '../shared/static-html';
import { readCopyReview } from '../shared/copy-check';

// Releases encode their sample pictures with sharp; the stand-in makes the same files without the native library.
vi.mock('sharp', () => import('./helpers/sharp-stand-in'));

// A stand-in for SiteOrigin's release key, which Studio's trusted keys list under its own ID for this file, so a
// release key that matches can be told apart from one that does not.
const STAND_IN = await vi.hoisted(async () => {
  const { generateKeyPairSync } = await import('node:crypto');
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  return { keyId: 'stand-in-release', publicKey: publicKey.export({ type: 'spki', format: 'pem' }).toString(), privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
});
vi.mock('@builder/main/packs/signing', async (original) => {
  const signing = await original<typeof import('@builder/main/packs/signing')>();
  return { ...signing, TRUSTED_PACK_KEYS: { ...signing.TRUSTED_PACK_KEYS, [STAND_IN.keyId]: STAND_IN.publicKey } };
});

const dirs: string[] = [];
const temp = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const theme = FOUNDATION_PACK;
/** The start of the SHA-256 of the test key's public half (SPKI PEM). */
const TEST_KEY_FINGERPRINT = '5c6b07424cdc0a1c';

/** Foundation's components attested for plain HTML, and the reviewed baseline its release is signed against. */
const attestations = themeAttestations(theme.id, process.cwd());
/** The uses of Foundation's declared copy recorded as read (shared/copy-check.ts), which its release is signed against. */
const copy = readCopyReview(theme.id, process.cwd());

/** Foundation's release built afresh, attesting what its declaration does, signed with `key` and written as a `.sopack`. */
async function build(key = testKey()) {
  const dir = join(temp('so-sopack-'), theme.id);
  const { digest, release } = await stageRelease(theme, process.cwd(), dir, undefined, attestations.declared);
  const packed = await packRelease(dir, theme.id, key);
  const file = join(temp('so-sopack-out-'), `${theme.id}.sopack`);
  writeFileSync(file, packed.archive);
  return { dir, digest, packed, file, version: release.pack.version };
}

describe('a signed release', () => {
  it('installs through Studio, signed, with the digest its manifest has; and two builds are the same bytes', async () => {
    const a = await build();
    const b = await build();
    expect(a.packed.manifestDigest).toBe(a.digest);
    expect(a.packed.manifestDigest).toBe(createHash('sha256').update(readFileSync(join(a.dir, PACK_MANIFEST))).digest('hex'));
    expect(a.packed.sha256).toBe(createHash('sha256').update(readFileSync(a.file)).digest('hex'));
    await installed(a.file, testKey(), { id: theme.id, version: a.version, manifestDigest: a.digest });
    // Installed as anything else than what was built, it is refused.
    await expect(installed(a.file, testKey(), { id: theme.id, version: '9.9.9', manifestDigest: a.digest })).rejects.toThrow(/not foundation 9\.9\.9/);
    await expect(installed(a.file, testKey(), { id: theme.id, version: a.version, manifestDigest: '0'.repeat(64) })).rejects.toThrow(/digest is/);
    expect(difference(a, b)).toBeNull();
    expect(b.packed.sha256).toBe(a.packed.sha256);
    // The archive holds exactly the signed manifest, its signature and the files the manifest lists.
    const listed = Object.keys((JSON.parse(readFileSync(join(a.dir, PACK_MANIFEST), 'utf8')) as { files: object }).files);
    const names = (await readZipEntries(a.file)).map((e) => e.path).sort();
    expect(names).toEqual([PACK_MANIFEST, PACK_SIGNATURE, ...listed].map((f) => `${theme.id}/${f}`).sort());
  });

  it('is refused by a Studio that does not trust the test key, and when a file is changed after signing', async () => {
    const { file, dir } = await build();
    const refused = await installPackFile(file, temp('so-sopack-user-'), new Set<string>());
    expect(refused).toMatchObject({ ok: false });
    expect(!refused.ok && refused.message).toContain(TEST_KEY_ID);
    // One byte of a listed file changed after signing, its size kept: the manifest's hash of it no longer matches.
    const entries = await readZipEntries(file);
    const victim = entries.find((e) => e.path.endsWith('.woff2'))!.path;
    const data = entries.map((e) => {
      const bytes = readFileSync(join(dir, e.path.slice(theme.id.length + 1)));
      if (e.path === victim) bytes[bytes.length - 1] ^= 1;
      return { name: e.path, data: bytes };
    });
    const tampered = join(temp('so-sopack-tampered-'), `${theme.id}.sopack`);
    writeFileSync(tampered, await zipEntries(data));
    await expect(installed(tampered, testKey(), { id: theme.id, version: '0', manifestDigest: '' })).rejects.toThrow(/does not match the hash the pack lists/);
    // The test key is trusted only while a check runs: after one that failed, Studio refuses it again.
    expect(await installPackFile(file, temp('so-sopack-user-'), new Set<string>())).toMatchObject({ ok: false });
  });

  it('records the attestations the reviewed baseline holds, which Studio honours, as shipped and as exported, once installed signed', async () => {
    const { dir, file, digest, version } = await build();
    const manifest = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as PackManifest;
    expect(Object.keys(manifest.staticHtml ?? {}).sort()).toEqual(Object.keys(attestations.declared).sort());
    expect(await stopsSigning(manifest, attestations)).toBeNull();
    const pack = await installed(file, testKey(), { id: theme.id, version, manifestDigest: digest });
    expect(pack).toMatchObject({ signed: true, source: 'user' });
    expect(await placementProblems(pack)).toEqual([]);
    // The registered packs are put back as they were.
    expect(listThemes().map((p) => p.id)).not.toContain(theme.id);
    // A record Studio's check does not bear out is named: a shipped digest that is not the code's keeps the page's
    // scripts, an unmarked digest that is not the exported code's is refused, and an unsigned release vouches for nothing.
    const record = pack.staticHtml!;
    const shipped = { ...record, 'hero.split': { ...record['hero.split'], shipped: record['hero.centered'].shipped } };
    expect(await placementProblems({ ...pack, staticHtml: shipped })).toEqual([
      'hero.split (static) as placed, as shipped: keeps its scripts (code), where Studio should serve it as plain HTML.'
    ]);
    const unmarked = { ...record, 'hero.split': { ...record['hero.split'], unmarked: record['hero.split'].shipped } };
    expect(await placementProblems({ ...pack, staticHtml: unmarked })).toEqual([`hero.split: its code without the editor's markers is not the code the release records.`]);
    const strip = { ...pack, components: pack.components.map((c) => (c.componentId === 'logos.strip' ? { ...c, variantAxes: undefined } : c)) };
    expect(await placementProblems(strip)).toEqual(['logos.strip (ticker) has no layout axis passed as variant_layout, which the ticker check reads.']);
    expect(await placementProblems({ ...pack, signed: false })).toEqual([`${theme.id} is not loaded as signed, so Studio takes none of its attestations.`]);
  });

  it('is not signed with a section whose Make it my own review does not hold, in any pass', async () => {
    const { dir } = await build();
    // Each pass's own signed bytes are what is read, whatever the checkout declares. Declared copy is not this test's,
    // so a pass declares none.
    const pass = (declared: Record<string, string> = {}) => {
      const own = temp('so-sopack-review-');
      const manifest = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as PackManifest;
      for (const c of manifest.components) {
        delete c.copyFields;
        delete c.rebuildReview;
        if (declared[c.componentId]) c.rebuildReview = { implementation: declared[c.componentId] };
      }
      const bytes = Buffer.from(JSON.stringify(manifest));
      writeFileSync(join(own, PACK_MANIFEST), bytes);
      return { dir: own, digest: createHash('sha256').update(bytes).digest('hex') };
    };
    const refusal = (passes: ReturnType<typeof pass>[]) => checkedManifests(passes, attestations, {}).then(() => '', (e: Error) => e.message);
    await expect(checkedManifests([pass(), pass()], attestations, {})).resolves.toHaveLength(2);
    const says = (n: number) => new RegExp(`^pass ${n}: its Make it my own reviews do not hold:\\n {4}foundation's hero\\.split changed since its rebuildReview: read it again, then declare ([0-9a-f]{64})\\.`);
    const stale = pass({ 'hero.split': '0'.repeat(64) });
    const refused = await refusal([pass(), stale]);
    expect(refused).toMatch(says(2));
    expect(await refusal([stale, pass()])).toMatch(says(1));
    expect(await refusal([stale])).toMatch(says(1));
    // It is read before the copy is, so a release with both wrong is told of this first.
    await expect(checkedManifests([stale], attestations, copy)).rejects.toThrow(says(1));
    // Declared as the refusal says, it holds; one that is no review at all doesn't, nor one of a form, which Studio never offers.
    await expect(checkedManifests([pass({ 'hero.split': says(2).exec(refused)![1] })], attestations, {})).resolves.toHaveLength(1);
    expect(await refusal([pass(), pass({ 'hero.split': 'unread' })])).toMatch(
      /^pass 2: its Make it my own reviews do not hold:\n {4}foundation's hero\.split: rebuildReview\.implementation must be the SHA-256/
    );
    const form = rebuildRows(JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as PackManifest).find((r) => r.componentId === 'contact.form')!;
    expect(await refusal([pass({ 'contact.form': form.implementation })])).toMatch(/contact\.form declares a rebuildReview that can't apply: /);
  });

  it('is signed only when every pass attests what the reviewed baseline holds, and only once Studio’s check holds', async () => {
    const { dir, digest, version } = await build();
    const passes = [{ dir, digest }];
    const reviewed = await attestations.reviewed();
    const [manifest] = await checkedManifests(passes, attestations, copy);
    expect(manifest.equals(readFileSync(join(dir, PACK_MANIFEST)))).toBe(true);
    // A changed attestation, and a new one, stop it before anything is signed.
    const baseline = (rows: typeof reviewed) => ({ ...attestations, reviewed: async () => rows, baseline: 'themes/foundation/static-html.json' });
    const changed = { ...reviewed, 'hero.split': { ...reviewed['hero.split'], shipped: reviewed['hero.centered'].shipped } };
    await expect(checkedManifests(passes, baseline(changed), copy)).rejects.toThrow(/^pass 1: .*hero\.split changed its shipped since it was reviewed/);
    const { 'logos.strip': _, ...older } = reviewed;
    await expect(checkedManifests(passes, baseline(older), copy)).rejects.toThrow(/logos\.strip is attested as ticker, and the baseline holds no review of it/);
    // So does a pass whose own manifest uses declared copy as something else: each pass's signed bytes are what is
    // read, its declarations and its Svelte, not the checkout's.
    type Manifest = { components: Array<{ componentId: string; source?: string; copyFields?: string[]; rebuildReview?: unknown }> };
    const pass = (edit: (manifest: Manifest) => void) => {
      const own = temp('so-sopack-copy-');
      const manifest = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as Manifest;
      edit(manifest);
      const bytes = Buffer.from(JSON.stringify(manifest));
      writeFileSync(join(own, PACK_MANIFEST), bytes);
      return [...passes, { dir: own, digest: createHash('sha256').update(bytes).digest('hex') }];
    };
    const named = pass((m) => {
      const video = m.components.find((c) => c.componentId === 'block.video')!;
      const shown = '<figcaption data-so-text=';
      expect(video.source).toContain(shown);
      video.source = video.source!.replace(shown, '<figcaption id={caption} data-so-text=');
    });
    await expect(checkedManifests(named, attestations, copy)).rejects.toThrow(
      /^pass 2: its copy fields are not what its components show as copy:\n {4}foundation \/ block\.video \/ caption: “caption” at line \d+ is the id attribute of <figcaption>\. A copy field never does this/
    );
    // A single pass is read the same way.
    await expect(checkedManifests(named.slice(1), attestations, copy)).rejects.toThrow(/^pass 1: its copy fields are not what its components show as copy:\n {4}foundation \/ block\.video \/ caption: /);
    // …and a use nobody has read, as much as a conflict: the caption shown in a landmark list, in a source the first
    // report never read.
    const unread = pass((m) => {
      const video = m.components.find((c) => c.componentId === 'block.video')!;
      video.source = video.source!.replace('>{caption}</figcaption>', '><ul role="list"><li>{caption}</li></ul></figcaption>');
    });
    await expect(checkedManifests(unread.slice(1), attestations, copy)).rejects.toThrow(
      /^pass 1: its copy fields are not what its components show as copy:\n {4}foundation \/ block\.video \/ caption: .*Nothing in themes\/foundation\/copy-review\.json records it as reviewed/
    );
    // A declaration that is never copy. Its Make it my own review is of the declarations it had, and would stop it first.
    const declared = pass((m) => {
      const faq = m.components.find((c) => c.componentId === 'faq.list')!;
      faq.copyFields!.push('startOpen');
      delete faq.rebuildReview;
    });
    await expect(checkedManifests(declared, attestations, copy)).rejects.toThrow(
      /^pass 2: its copy fields are not what its components show as copy:\n {4}foundation \/ faq\.list \/ startOpen: .* A copy field never does this/
    );
    // So does a second pass that differs from the first, however its digest was recorded.
    await expect(checkedManifests([...passes, { dir, digest: '0'.repeat(64) }], attestations, copy)).rejects.toThrow(/pass 2's release changed after it was built/);
    // Signed with what was checked, whatever is on disk by then, it installs and passes Studio's check.
    writeFileSync(join(dir, PACK_MANIFEST), '{}');
    const packed = await signedRelease(dir, theme.id, testKey(), manifest, version);
    expect(packed.manifestDigest).toBe(digest);
    // signedRelease installed it as that digest, so the archive holds the checked bytes; the folder does again too.
    expect(readFileSync(join(dir, PACK_MANIFEST)).equals(manifest)).toBe(true);
    // An attestation the loader takes but Studio's check does not bear out (an unmarked digest that is not the
    // exported code's) is never published.
    const m = JSON.parse(manifest.toString('utf8')) as PackManifest;
    m.staticHtml!['hero.split'].unmarked = m.staticHtml!['hero.split'].shipped;
    await expect(signedRelease(dir, theme.id, testKey(), Buffer.from(JSON.stringify(m, null, '\t') + '\n'), version)).rejects.toThrow(
      /plain-HTML check does not hold for what it attests:\n {4}hero\.split: its code without the editor's markers is not the code the release records\./
    );
  });

  it('names what differs between two builds that are not the same bytes', async () => {
    const a = await build();
    const b = await build();
    const changed = { ...b, packed: { ...b.packed, archive: Buffer.concat([b.packed.archive, Buffer.from([0])]) } };
    expect(difference(a, changed)).toBe('pack.json is the same, but the archives differ.');
    const manifest = JSON.parse(readFileSync(join(b.dir, PACK_MANIFEST), 'utf8')) as { files: Record<string, { sha256: string }> };
    const file = Object.keys(manifest.files)[0];
    manifest.files[file].sha256 = '0'.repeat(64);
    writeFileSync(join(b.dir, PACK_MANIFEST), JSON.stringify(manifest));
    expect(difference(a, { ...changed, packed: { ...changed.packed, manifestDigest: 'other' } })).toBe(`1 file differs: ${file}.`);
  });
});

describe('the signing key', () => {
  it('is the fixed test key, never publishable, when no release key is given', () => {
    const key = signingKey({});
    expect(key).toMatchObject({ keyId: TEST_KEY_ID, production: false });
    expect(key.publicKey).toBe(testKey().publicKey);
    // Fixed, so every build signs with the same key: its public half is always this.
    expect(createHash('sha256').update(key.publicKey).digest('hex').slice(0, 16)).toBe(TEST_KEY_FINGERPRINT);
    expect(signingKey({ privateKeyPem: '  \n' }).production).toBe(false);
  });

  it('is the release key, publishable, when the key given is the one Studio trusts under its ID', () => {
    const key = signingKey({ privateKeyPem: STAND_IN.privateKey, keyId: STAND_IN.keyId, requireProduction: true });
    expect(key).toMatchObject({ keyId: STAND_IN.keyId, production: true });
    expect(key.publicKey).toBe(STAND_IN.publicKey);
  });

  it('refuses the test key when production is required, and a release key that is not the one Studio trusts', () => {
    expect(() => signingKey({ requireProduction: true })).toThrow(/refuses the test key/);
    const ed = generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    expect(() => signingKey({ privateKeyPem: ed })).toThrow(`not the one the pinned Studio trusts as "${RELEASE_KEY_ID}"`);
    expect(() => signingKey({ privateKeyPem: ed, keyId: STAND_IN.keyId, requireProduction: true })).toThrow(`not the one the pinned Studio trusts as "${STAND_IN.keyId}"`);
    expect(() => signingKey({ privateKeyPem: ed, keyId: STAND_IN.keyId })).toThrow(`not the one the pinned Studio trusts as "${STAND_IN.keyId}"`);
    expect(() => signingKey({ privateKeyPem: ed, keyId: 'someone-else' })).toThrow(/trusts no key "someone-else"/);
    const rsa = generateKeyPairSync('rsa', { modulusLength: 1024 }).privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    expect(() => signingKey({ privateKeyPem: rsa })).toThrow(/is rsa, not Ed25519/);
    expect(() => signingKey({ privateKeyPem: 'not a key' })).toThrow(/could not be read/);
  });
});

describe('the themes packed', () => {
  it('are the published ones, Foundation among them: never the development fixture, nor a theme in progress', () => {
    const ids = PUBLISHED_THEMES.map((t) => t.id);
    expect(PUBLISHED_THEMES).toContain(FOUNDATION_PACK);
    expect(ids).not.toContain('foundation-alt');
    for (const t of BUNDLED_THEMES.filter((b) => b.devOnly)) expect(ids).not.toContain(t.id);
    for (const t of PUBLISHED_THEMES) expect(t.devOnly, t.id).toBeFalsy();
    for (const t of IN_PROGRESS_THEMES) expect(ids).not.toContain(t.id);
  });
});

describe('the release record', () => {
  const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');
  type Kit = NonNullable<PackManifest['siteKits']>[number];
  /** A cover as covers.json lists it: each of its smaller sizes with its own size and SHA-256 too. */
  type Listed = Omit<KitCover, 'sizes'> & { size: number; sha256: string; sizes: (KitCover['sizes'][number] & { size: number; sha256: string })[] };

  /** The smallest WebP of the size given, carrying `mark` in a chunk of its own so no two covers are the same bytes. */
  const marked = (width: number, height: number, mark: string) => {
    const head = webp(width, height);
    const data = Buffer.from(mark);
    const chunk = Buffer.alloc(8 + data.length + (data.length % 2));
    chunk.write('MARK', 0, 'latin1');
    chunk.writeUInt32LE(data.length, 4);
    data.copy(chunk, 8);
    const out = Buffer.concat([head, chunk]);
    out.writeUInt32LE(out.length - 8, 4);
    return out;
  };

  /**
   * Foundation's release, signed and packed, with a cover of every kit page on both screens in every style beside it,
   * in `pictures`, as a build that draws them writes them (writeCovers; the tests draw nothing: each is a WebP of the
   * cover's size with no pixels, marked with its file name).
   */
  async function withCovers() {
    const dir = join(temp('so-sopack-covers-'), theme.id);
    await stageRelease(theme, process.cwd(), dir, undefined, attestations.declared);
    const packed = await packRelease(dir, theme.id, testKey());
    const file = join(temp('so-sopack-out-'), `${theme.id}.sopack`);
    writeFileSync(file, packed.archive);
    const manifest = JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as PackManifest;
    const list: KitCover[] = [];
    const bytes = new Map<string, Buffer>();
    for (const kit of manifest.siteKits!) {
      // The kit's own style, then each other style variation of the theme, as Studio draws them (#5133).
      const styles = [undefined, ...(manifest.styleVariations ?? []).map((v) => v.id).filter((id) => id !== kit.variation)];
      for (const variation of styles)
        for (const p of kit.pages)
          for (const viewport of ['desktop', 'phone'] as const) {
            const { width, height } = coverPixels(viewport);
            const at = coverFile(kit.id, p.key, viewport, variation);
            bytes.set(at, marked(width, height, at));
            // Each smaller width Studio makes beside it (#5652), a file of its own.
            const sizes = smallerSizes(viewport, { width, height }).map((w) => {
              const file = coverFile(kit.id, p.key, viewport, variation, w.width);
              bytes.set(file, marked(w.width, w.height, file));
              return { file, ...w };
            });
            const shown = `${kit.name}: its ${p.title} page, ${viewport === 'desktop' ? 'at desktop width' : 'on a phone'}`;
            list.push({ kit: kit.id, page: p.key, viewport, ...(variation ? { variation } : {}), file: at, width, height, sizes, alt: variation ? `${shown}, in ${variation}.` : `${shown}.` });
          }
    }
    const pictures = temp('so-sopack-pictures-');
    const release = { id: theme.id, version: manifest.version, digest: packed.manifestDigest };
    writeCovers(pictures, { list, bytes, count: list.length, weight: 0, drawn: list.length }, release);
    // A release record lists a picture at every width Studio writes it in, as covers.json does.
    const listed = (JSON.parse(readFileSync(join(pictures, COVERS_INDEX), 'utf8')) as { covers: Listed[] }).covers;
    /** The covers beside the release with covers.json listing `change(listed)` instead, put back afterwards. */
    const coversWith = (change: (covers: Listed[]) => unknown[], offers = releaseOffers(manifest), named = release) => {
      const index = join(pictures, COVERS_INDEX);
      const original = readFileSync(index);
      writeFileSync(index, JSON.stringify({ ...JSON.parse(original.toString('utf8')), covers: change(listed) }));
      try {
        return releaseCovers(pictures, named, offers);
      } finally {
        writeFileSync(index, original);
      }
    };
    return { dir, manifest, file, packed, pictures, release, listed, coversWith };
  }
  /** `manifest` with its Studio kit changed: the manifest alone, not the archive it was signed into. */
  const studio = (manifest: PackManifest, change: (k: Kit) => Partial<Kit>): PackManifest => ({ ...manifest, siteKits: manifest.siteKits!.map((k) => (k.id === 'studio' ? { ...k, ...change(k) } : k)) });
  /** The fields offersProblem reads of a release record, for offers made from `manifest`. */
  const record = (manifest: PackManifest, offers: ReleaseOffers) => ({
    id: manifest.id,
    name: manifest.name,
    version: manifest.version,
    format: manifest.format,
    schemaVersion: manifest.schemaVersion,
    manifestDigest: '0'.repeat(64),
    offers
  });

  it('lists every kit with its site types, pages and Home, the default kit, each variation with its swatches, the fonts, and every cover beside the release', async () => {
    const { manifest, file, packed, pictures, release, listed } = await withCovers();
    await installed(file, testKey(), { id: theme.id, version: manifest.version, manifestDigest: packed.manifestDigest });
    // The release carries no cover, and its manifest lists none: they travel beside it.
    expect((await readZipEntries(file)).some((e) => e.path.startsWith(`${theme.id}/covers/`))).toBe(false);
    for (const kit of manifest.siteKits!) expect(kit.covers, kit.id).toBeUndefined();
    expect((await readZipEntries(file)).some((e) => e.path.endsWith('covers.json'))).toBe(false);
    const offers = releaseOffers(manifest);
    const covers = releaseCovers(pictures, release, offers);
    expect(offers.siteKits.map((k) => [k.id, k.siteTypes, k.home, k.pages.map((p) => p.key)])).toEqual([
      ['business', ['business'], 'home', ['home', 'first-visit', 'one-room', 'whole-house', 'about', 'contact']],
      ['studio', ['portfolio', 'business'], 'home', ['home', 'work', 'light-study', 'process', 'about', 'open-studio', 'contact']],
      ['journal', ['publication', 'personal'], 'home', ['home', 'at-home', 'about', 'write-for-us', 'contact']]
    ]);
    const business = manifest.siteKits!.find((k) => k.id === 'business')!;
    expect(offers.siteKits.map(({ id, name, description, tags, pages, samplePictures }) => ({ id, name, description, tags, pages, samplePictures }))).toEqual(
      manifest.siteKits!.map((k) => ({ id: k.id, name: k.name, description: k.description, tags: k.tags ?? [], pages: k.pages.map((p) => ({ key: p.key, title: p.title })), samplePictures: true }))
    );
    expect(offers.siteKits[0].pages[0]).toEqual({ key: 'home', title: business.pages[0].title });
    for (const kit of offers.siteKits) expect(kit.variation, kit.id).toBe(manifest.siteKits!.find((k) => k.id === kit.id)!.variation);
    expect(offers.defaultKit).toBe('business');
    expect(offers.styleVariations.map((v) => v.id)).toEqual(['night', 'dusk', 'terracotta', 'mono', 'harbour']);
    // Surface, ink, primary and accent, as Studio's picker shows an installed theme's variations.
    expect(offers.styleVariations[0]).toEqual({ id: 'night', name: 'Night', swatches: ['#10231f', '#eef2e8', '#b4e8ce', '#e6b672'] });
    expect(offers.fonts).toEqual(['Inter', 'Fraunces', 'Lora']);
    // Every page of every kit on both screens, in its own style and in each of the theme's others (five for Business,
    // four for Studio and Journal, each made in one of them), in Studio's order, each the bytes beside the release
    // that covers.json lists.
    expect(covers).toHaveLength(2 * (6 * 6 + 7 * 5 + 5 * 5));
    expect(covers.slice(0, 2).map((c) => [c.kit, c.page, c.viewport, c.variation, c.file, c.width, c.height])).toEqual([
      ['business', 'home', 'desktop', undefined, 'covers/desktop.business.home.webp', 2560, 1600],
      ['business', 'home', 'phone', undefined, 'covers/phone.business.home.webp', 780, 1688]
    ]);
    const styled = covers.filter((c) => c.kit === 'business' && c.page === 'home' && c.viewport === 'desktop');
    expect(styled.map((c) => [c.variation, c.file])).toEqual([
      [undefined, 'covers/desktop.business.home.webp'],
      ...['night', 'dusk', 'terracotta', 'mono', 'harbour'].map((v) => [v, `covers/desktop-style.business.home.${v}.webp`])
    ]);
    // Each at its full size and every smaller width, narrowest first, each its own file beside the release.
    expect(covers.slice(0, 2).map((c) => c.sizes.map((w) => [w.file, w.width, w.height]))).toEqual([
      [
        ['covers/desktop.business.home.640w.webp', 640, 400],
        ['covers/desktop.business.home.1280w.webp', 1280, 800]
      ],
      [['covers/phone.business.home.390w.webp', 390, 844]]
    ]);
    for (const c of covers) {
      expect(Object.hasOwn(c, 'variation'), c.file).toBe(c.variation !== undefined);
      for (const w of [c, ...c.sizes]) {
        const bytes = readFileSync(join(pictures, w.file));
        expect([bytes.length, sha256(bytes)], w.file).toEqual([w.size, w.sha256]);
      }
    }
    expect(covers).toEqual(listed);
    // The record is what the catalogue index lists, once each cover is given its URL.
    expect(offersProblem(record(manifest, { ...offers, covers }))).toBeNull();
  });

  it('refuses a kit without a site type or a Home page, and a cover that is not the file covers.json lists', async () => {
    const { manifest, pictures, release, listed, coversWith } = await withCovers();
    expect(() => releaseOffers(studio(manifest, () => ({ siteTypes: [] })))).toThrow('The Studio site kit (studio) names no site type');
    const away = studio(manifest, (k) => ({ pages: k.pages.map((p) => ({ ...p, route: p.route === '/' ? '/start/' : p.route })) }));
    expect(() => releaseOffers(away)).toThrow('The Studio site kit (studio) has no Home page');
    // Home is the page at /, whatever its key and wherever it comes in the kit.
    const start = releaseOffers(studio(manifest, (k) => ({ pages: [k.pages[1], { ...k.pages[0], key: 'start' }, ...k.pages.slice(2)] })));
    expect(start.siteKits[1]).toMatchObject({ home: 'start', pages: [{ key: 'work' }, { key: 'start' }, { key: 'light-study' }, { key: 'process' }, { key: 'about' }, { key: 'open-studio' }, { key: 'contact' }] });
    // Of another release, or another build of this one.
    expect(() => releaseCovers(pictures, { ...release, digest: '0'.repeat(64) }, releaseOffers(manifest))).toThrow(/covers\.json is of foundation .*, not this release/);
    // One byte changed, its size kept.
    const victim = join(pictures, 'covers/phone.studio.work.webp');
    const original = readFileSync(victim);
    const changed = Buffer.from(original);
    changed[changed.length - 1] ^= 1;
    writeFileSync(victim, changed);
    expect(() => coversWith((c) => c)).toThrow('covers/phone.studio.work.webp is not the file covers.json lists.');
    writeFileSync(victim, original);
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, file: 'covers/desktop.studio.elsewhere.webp' } : x)))).toThrow('covers/desktop.studio.elsewhere.webp is not where the cover of business/home');
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, width: 2880 } : x)))).toThrow('covers/desktop.business.home.webp is 2560×1600, and covers.json lists it as 2880×1600.');
    expect(() => coversWith((c) => c.map((x, i) => (i === 1 ? { ...x, height: 1700 } : x)))).toThrow('covers/phone.business.home.webp is 780×1688, and covers.json lists it as 780×1700.');
    // A cover of a page the kit lacks, a second cover of a page in one style, and one in a style the theme lacks.
    expect(() => coversWith((c) => [...c, { ...c[0], page: 'gone' }])).toThrow('covers.json lists a cover of business/gone, which the release does not offer.');
    expect(() => coversWith((c) => [...c, c.find((x) => x.variation === 'night')!])).toThrow('covers.json lists two desktop covers of business/home in night.');
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, variation: 'fog' } : x)))).toThrow('in the style "fog", which is not one of the theme\'s other style variations');
  });

  it('takes covers only as plain files where Studio writes them, within their weight, whole WebPs of the size it draws', async () => {
    const { manifest, pictures, release, listed, coversWith } = await withCovers();
    const offers = releaseOffers(manifest);
    const covers = () => releaseCovers(pictures, release, offers);
    expect(covers()).toHaveLength(listed.length);
    // The list and its folder are a plain file and a plain folder, never links out of the folder, and both are there.
    const index = join(pictures, COVERS_INDEX);
    const elsewhere = temp('so-sopack-elsewhere-');
    copyFileSync(index, join(elsewhere, COVERS_INDEX));
    rmSync(index);
    symlinkSync(join(elsewhere, COVERS_INDEX), index);
    expect(covers).toThrow('covers.json is not a plain file.');
    rmSync(index);
    copyFileSync(join(elsewhere, COVERS_INDEX), index);
    cpSync(join(pictures, 'covers'), join(elsewhere, 'covers'), { recursive: true });
    renameSync(join(pictures, 'covers'), join(pictures, 'covers.away'));
    expect(covers).toThrow('covers/ is not a plain folder beside the release.');
    symlinkSync(join(elsewhere, 'covers'), join(pictures, 'covers'));
    expect(covers).toThrow('covers/ is not a plain folder beside the release.');
    rmSync(join(pictures, 'covers'));
    renameSync(join(pictures, 'covers.away'), join(pictures, 'covers'));
    // Of this theme and this version, each on its own.
    expect(() => releaseCovers(pictures, { ...release, id: 'other' }, offers)).toThrow(/not this release/);
    expect(() => releaseCovers(pictures, { ...release, version: '9.9.9' }, offers)).toThrow(/not this release/);
    expect(() => coversWith(() => ({}) as unknown as unknown[])).toThrow('covers.json lists no covers.');
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, kit: 'gone' } : x)))).toThrow('covers.json lists a cover of gone/home, which the release does not offer.');
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, viewport: 'tablet' } : x)))).toThrow('covers/desktop.business.home.webp is on the screen "tablet".');
    // A cover file that is not there, or a link to the same bytes somewhere else.
    const first = join(pictures, listed[0].file);
    const original = readFileSync(first);
    rmSync(first);
    expect(covers).toThrow(`${listed[0].file} is missing.`);
    writeFileSync(join(elsewhere, 'first.webp'), original);
    symlinkSync(join(elsewhere, 'first.webp'), first);
    expect(covers).toThrow(`${listed[0].file} is missing.`);
    rmSync(first);
    writeFileSync(first, original);
    expect(covers()).toHaveLength(listed.length);
    // Its listed size, as well as its SHA-256.
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, size: x.size + 1 } : x)))).toThrow(`${listed[0].file} is not the file covers.json lists.`);
    /** `covers()` with the cover at `at` (listed[at]) replaced by `bytes`, listed as what they are; put back afterwards. */
    const replaced = (at: number, bytes: Buffer, size?: { width: number; height: number }) => {
      const file = join(pictures, listed[at].file);
      const was = readFileSync(file);
      writeFileSync(file, bytes);
      try {
        return coversWith((c) => c.map((x, i) => (i === at ? { ...x, size: bytes.length, sha256: sha256(bytes), ...size } : x)));
      } finally {
        writeFileSync(file, was);
      }
    };
    /** A cover `total` bytes long, marked to that length. */
    const weighing = (viewport: 'desktop' | 'phone', total: number) => {
      const { width, height } = coverPixels(viewport);
      const bare = marked(width, height, '').length;
      return marked(width, height, 'x'.repeat(total - bare));
    };
    // A detailed photograph weighs what it weighs: a cover is taken up to what the app fetches for one picture, on either
    // screen, and refused just over it (a chunk's length is even).
    const most = CATALOGUE_PICTURE_LIMITS.bytes;
    for (const [at, viewport] of [[0, 'desktop'], [1, 'phone']] as const) {
      expect(() => replaced(at, weighing(viewport, 600 * 1024))).not.toThrow();
      expect(() => replaced(at, weighing(viewport, most))).not.toThrow();
      expect(() => replaced(at, weighing(viewport, most + 2))).toThrow(`${listed[at].file} weighs ${most + 2} bytes, more than the ${most} the app fetches for one picture.`);
    }
    // Not a WebP, a RIFF file of another kind, one cut short inside the chunk that says its size, and one longer than its
    // RIFF header says.
    const png = Buffer.from(original);
    png.write('PNG!', 0, 'latin1');
    expect(() => replaced(0, png)).toThrow(`${listed[0].file} is not a WebP picture, whole, that says its size.`);
    const wave = Buffer.from(original);
    wave.write('WAVE', 8, 'latin1');
    expect(() => replaced(0, wave)).toThrow('is not a WebP picture, whole');
    const cut = Buffer.from(original.subarray(0, 24));
    cut.writeUInt32LE(cut.length - 8, 4);
    expect(() => replaced(0, cut)).toThrow('is not a WebP picture, whole');
    expect(() => replaced(0, Buffer.concat([original, Buffer.from([0, 0])]))).toThrow('is not a WebP picture, whole');
    // Drawn a pixel off Studio's size each way, listed as it is.
    expect(() => replaced(0, marked(2559, 1600, 'narrow'), { width: 2559, height: 1600 })).toThrow(`${listed[0].file} is 2559×1600; a desktop cover is 2560×1600.`);
    expect(() => replaced(0, marked(2560, 1599, 'short'), { width: 2560, height: 1599 })).toThrow(`${listed[0].file} is 2560×1599; a desktop cover is 2560×1600.`);
    expect(covers()).toEqual(listed);
  });

  it('takes every smaller width of a cover Studio makes, each checked as the full size is, and lists each in the index', async () => {
    const { manifest, pictures, release, listed, coversWith } = await withCovers();
    const offers = releaseOffers(manifest);
    /** covers.json with the first cover's smaller sizes changed by `change`. */
    const firstSizes = (change: (sizes: Listed['sizes']) => unknown) => coversWith((c) => c.map((x, i) => (i === 0 ? { ...x, sizes: change(x.sizes) } : x)));
    const shown = 'the cover of business/home on a desktop';
    // Listed with none, an empty list, or one that is not a list: a release built before pictures came in sizes.
    expect(() => coversWith((c) => c.map((x, i) => (i === 0 ? (({ sizes: _s, ...rest }) => rest)(x) : x)))).toThrow(`covers.json lists ${shown} with no smaller sizes: build it with the pinned Studio.`);
    expect(() => firstSizes(() => [])).toThrow(`covers.json lists ${shown} at the smaller sizes none; Studio makes it at 640×400, 1280×800.`);
    expect(() => firstSizes(() => 'some')).toThrow(`covers.json lists ${shown} with no smaller sizes`);
    // A width missing, out of order, one more, the wrong height for its width, or a row that is no picture at all.
    expect(() => firstSizes((s) => s.slice(1))).toThrow(`covers.json lists ${shown} at the smaller sizes 1280×800; Studio makes it at 640×400, 1280×800.`);
    expect(() => firstSizes((s) => [s[1], s[0]])).toThrow('at the smaller sizes 1280×800, 640×400;');
    expect(() => firstSizes((s) => [...s, { ...s[1], width: 1920, height: 1200 }])).toThrow('at the smaller sizes 640×400, 1280×800, 1920×1200;');
    expect(() => firstSizes((s) => [{ ...s[0], height: 401 }, s[1]])).toThrow('at the smaller sizes 640×401, 1280×800;');
    expect(() => firstSizes((s) => [null, s[1]])).toThrow('at the smaller sizes null, 1280×800;');
    // Where Studio keeps that width, as the file the list gives, and the picture's size it lists.
    expect(() => firstSizes((s) => [{ ...s[0], file: s[1].file }, s[1]])).toThrow(`${listed[0].sizes[1].file} is not where the 640-pixel cover of business/home on a desktop is kept.`);
    expect(() => firstSizes((s) => [{ ...s[0], size: s[0].size + 1 }, s[1]])).toThrow(`${listed[0].sizes[0].file} is not the file covers.json lists.`);
    expect(() => firstSizes((s) => [{ ...s[0], sha256: '0'.repeat(64) }, s[1]])).toThrow(`${listed[0].sizes[0].file} is not the file covers.json lists.`);
    // A width whose file is not there, a link to its bytes, one byte changed, too heavy, or drawn at another size.
    const file = join(pictures, listed[0].sizes[0].file);
    const original = readFileSync(file);
    const covers = () => releaseCovers(pictures, release, offers);
    try {
      rmSync(file);
      expect(covers).toThrow(`${listed[0].sizes[0].file} is missing.`);
      const elsewhere = temp('so-sopack-width-');
      writeFileSync(join(elsewhere, 'small.webp'), original);
      symlinkSync(join(elsewhere, 'small.webp'), file);
      expect(covers).toThrow(`${listed[0].sizes[0].file} is missing.`);
      rmSync(file);
      const changed = Buffer.from(original);
      changed[changed.length - 1] ^= 1;
      writeFileSync(file, changed);
      expect(covers).toThrow(`${listed[0].sizes[0].file} is not the file covers.json lists.`);
      const most = CATALOGUE_PICTURE_LIMITS.bytes;
      const heavy = marked(640, 400, 'x'.repeat(most));
      writeFileSync(file, heavy);
      expect(() => firstSizes((s) => [{ ...s[0], size: heavy.length, sha256: sha256(heavy) }, s[1]])).toThrow(`${listed[0].sizes[0].file} weighs ${heavy.length} bytes, more than the ${most} the app fetches for one picture.`);
      const wide = marked(641, 400, 'wide');
      writeFileSync(file, wide);
      expect(() => firstSizes((s) => [{ ...s[0], size: wide.length, sha256: sha256(wide) }, s[1]])).toThrow(`${listed[0].sizes[0].file} is 641×400, and covers.json lists it as 640×400.`);
    } finally {
      rmSync(file, { force: true });
      writeFileSync(file, original);
    }
    expect(covers()).toEqual(listed);
    // The index lists every width with its own URL, narrowest first, and an app's reading of the index takes it.
    const all = { ...offers, covers: covers() };
    const indexed = catalogueOffers(all, (f) => `https://themes.example.test/${f}`);
    expect(indexed.covers[0]).toMatchObject({
      url: 'https://themes.example.test/covers/desktop.business.home.webp',
      width: 2560,
      sizes: [
        { url: 'https://themes.example.test/covers/desktop.business.home.640w.webp', width: 640, height: 400, size: listed[0].sizes[0].size, sha256: listed[0].sizes[0].sha256 },
        { url: 'https://themes.example.test/covers/desktop.business.home.1280w.webp', width: 1280, height: 800, size: listed[0].sizes[1].size, sha256: listed[0].sizes[1].sha256 }
      ]
    });
    expect(indexed.covers.every((c) => !('file' in c) && c.sizes!.every((w) => !('file' in w)))).toBe(true);
    expect(offersProblem(record(manifest, all))).toBeNull();
    // A picture with no smaller size lists none in the index, which refuses an empty list.
    expect(catalogueOffers({ ...all, covers: [{ ...all.covers[0], sizes: [] }] }, (f) => f).covers[0]).not.toHaveProperty('sizes');
    // What the app refuses of a width is refused before a record is written.
    const swapped = { ...all, covers: all.covers.map((c, i) => (i === 0 ? { ...c, sizes: [c.sizes[1], c.sizes[0]] } : c)) };
    expect(offersProblem(record(manifest, swapped))).toMatch(/narrowest first/);
    // And so is a release whose pictures make a longer previews file than the app reads (#232), 8 MB: here 5 MB of covers,
    // which it reads, and as much again of captures.
    const wordy = all.covers.map((c) => ({ ...c, alt: '画'.repeat(400) }));
    const many = Math.ceil((5 * 1024 * 1024) / Buffer.byteLength(JSON.stringify(wordy)));
    const kits = Array.from({ length: many }, (_, n) => all.siteKits.map((k) => ({ ...k, id: `${k.id}-${n}` })));
    const long = kits.flatMap((_, n) => wordy.map((c) => ({ ...c, kit: `${c.kit}-${n}` })));
    const heavy = { ...all, defaultKit: undefined, siteKits: kits.flat(), covers: long };
    const tooMany = /previews of foundation .* are too many: the app reads a list of at most 8 MB/;
    expect(offersProblem(record(manifest, { ...heavy, renders: undefined })) ?? '').not.toMatch(tooMany);
    expect(offersProblem(record(manifest, { ...heavy, renders: long }))).toMatch(tooMany);
  });

  it('names the default kit only when it is one of the kits, a kit variation, and sample pictures only for a kit that shows some', async () => {
    const { manifest } = await withCovers();
    const at = (defaults: PackManifest['defaults']) => releaseOffers({ ...manifest, defaults }).defaultKit;
    expect(at({ ...manifest.defaults, siteKit: 'studio' })).toBe('studio');
    expect(at({ ...manifest.defaults, siteKit: 'gone' })).toBeUndefined();
    expect(at(undefined)).toBeUndefined();
    const empty = { rootIds: [], nodes: {} };
    const plain = studio(manifest, (k) => ({ variation: 'mono', header: empty, footer: empty, collections: [], pages: k.pages.map(({ key, title, route }) => ({ key, title, route })) }));
    const offers = releaseOffers(plain);
    expect(offers.siteKits.map((k) => [k.id, k.variation, k.samplePictures])).toEqual([
      ['business', undefined, true],
      ['studio', 'mono', false],
      ['journal', 'harbour', true]
    ]);
    expect(releaseOffers({ ...manifest, styleVariations: undefined }).styleVariations).toEqual([]);
    for (const id of ['blank', 'showcase']) expect(() => releaseOffers(studio(manifest, () => ({ id })))).toThrow(`The Studio site kit's ID, ${id}, is New project's ${id} site`);
  });

  it('names the fonts the tokens set first, as Studio compares families, of the theme and its variations', async () => {
    const { manifest } = await withCovers();
    const fonts = (body: string, display: string, variations: PackManifest['styleVariations'] = []) =>
      releaseOffers({ ...manifest, styleVariations: variations, tokens: manifest.tokens.map((t) => (t.id === 'font.body' ? { ...t, value: body } : t.id === 'font.display' ? { ...t, value: display } : t)) }).fonts;
    // Unquoted, with a run of spaces, and in another case: the same family. A generic name or a fallback is no font.
    expect(fonts('Inter  variable, sans-serif', '"DM Sans Variable", serif')).toEqual(['Inter', 'DM Sans']);
    expect(fonts('serif', "'Comic Sans', 'Lora Variable', serif")).toEqual([]);
    // A variation's own font, and one it reaches through a reference.
    const night = { ...manifest.styleVariations![0], tokens: { 'font.display': { token: 'font.body' }, 'font.body': "'Lora Variable', serif" } };
    expect(fonts("'Inter Variable', sans-serif", "'Inter Variable', sans-serif", [night])).toEqual(['Inter', 'Lora']);
  });

  it('is not written for a theme with no kit, a kit without every cover, or offers the catalogue index refuses', async () => {
    const { manifest, pictures, release, coversWith } = await withCovers();
    const offers = releaseOffers(manifest);
    expect(() => releaseCovers(pictures, release, { ...offers, siteKits: [] })).toThrow('foundation has no site kit');
    const without = (page: string, viewport: string) => (c: Listed[]) => c.filter((x) => !(x.kit === 'studio' && x.page === page && x.viewport === viewport));
    expect(() => coversWith(without('home', 'phone'))).toThrow('The Studio site kit (studio) has no phone cover of its Home page (home)');
    expect(() => coversWith(without('process', 'desktop'))).toThrow('The Studio site kit (studio) has no desktop cover of its Process page (process)');
    expect(() => coversWith((c) => c.filter((x) => !(x.kit === 'journal' && x.page === 'contact')))).toThrow('The Journal site kit (journal) has no desktop or phone cover of its Contact page (contact)');
    expect(() => coversWith((c) => c.filter((x) => x.kit !== 'studio'))).toThrow('The Studio site kit (studio) has no desktop or phone cover of its Home page (home)');
    // A kit drawn in another style only in part: every page on both screens, in every style the theme has.
    expect(() => coversWith((c) => c.filter((x) => !(x.kit === 'studio' && x.variation === 'mono' && x.page === 'process' && x.viewport === 'phone')))).toThrow(
      'The Studio site kit (studio) has no phone cover of its Process page (process) in the Monochrome style (mono)'
    );
    // The kit's own cover is required for itself: a cover in another style never stands in for it.
    expect(() => coversWith((c) => c.filter((x) => !(x.kit === 'studio' && x.variation === undefined && x.page === 'work' && x.viewport === 'desktop')))).toThrow(
      'The Studio site kit (studio) has no desktop cover of its Work page (work): build it with its covers drawn.'
    );
    // Every style the theme has, even one no kit was drawn in.
    expect(() => coversWith((c) => c.filter((x) => x.variation !== 'harbour'))).toThrow('The Business site kit (business) has no desktop or phone cover of its Home page (home) in the Harbour style (harbour)');
    expect(() => coversWith((c) => c.filter((x) => x.kit !== 'studio' || x.variation === undefined))).toThrow('The Studio site kit (studio) has no desktop or phone cover of its Home page (home) in the Night style (night)');
    // A kit made in one of the theme's styles is drawn in the others, never again in its own.
    expect(coversWith((c) => c, offers).filter((c) => c.kit === 'studio')).toHaveLength(2 * 7 * 5);
    const night = releaseOffers({ ...manifest, siteKits: manifest.siteKits!.map((k) => (k.id === 'business' ? { ...k, variation: 'night' } : k)) });
    expect(coversWith((c) => c.filter((x) => !(x.kit === 'business' && x.variation === 'night')), night).filter((c) => c.kit === 'business')).toHaveLength(2 * 6 * 5);
    expect(() => coversWith((c) => c, night)).toThrow('covers.json lists a cover of business/home in the style "night", which is not one of the theme\'s other style variations.');
    const covers = releaseCovers(pictures, release, offers);
    const all = { ...offers, covers };
    // A colour the catalogue's picker can't paint as it is, and a cover of a page the kit lacks.
    const swatch = { ...all, styleVariations: all.styleVariations.map((v, i) => (i === 0 ? { ...v, swatches: ['color(srgb 0.88 0.65 0.42)'] } : v)) };
    expect(offersProblem(record(manifest, swatch))).toMatch(/styleVariations\.0\.swatches\.0/);
    const stray = { ...all, covers: [...covers, { ...covers[0], page: 'gone' }] };
    expect(offersProblem(record(manifest, stray))).toMatch(/is a cover of the page "gone", which the kit lacks/);
    // A cover in a style the release lacks, and a second cover of a page in one style.
    const unknown = { ...all, covers: covers.map((c, i) => (i === 0 ? { ...c, variation: 'fog' } : c)) };
    expect(offersProblem(record(manifest, unknown))).toMatch(/style variation "fog", which the release lacks/);
    const twice = { ...all, covers: [...covers, covers.find((c) => c.variation === 'night')!] };
    expect(offersProblem(record(manifest, twice))).toMatch(/is a second desktop cover of that page in that style/);
  });
});
