/**
 * The release skill's check of the live catalogue (.agents/skills/release/scripts/live.ts), against a catalogue in
 * memory signed with a test key: it reads each release's pictures from its previews file, holds them to what the run
 * drew, and fetches every one.
 */
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pictureFiles } from '@catalogue/catalogue-index';
import { trustCatalogueKeyForTests } from '@builder/main/packs/catalogue-index';
import { INDEX_KEY, archiveKey, catalogueTestKey, nextIndex, objectKeyOf, separatePreviews, signIndex } from '../shared/catalogue';
import { BASE, pictureBytes, sha256, testRelease } from './helpers/catalogue-release';

const key = catalogueTestKey();
const untrust = trustCatalogueKeyForTests(key.keyId, key.publicKey);
const dirs: string[] = [];
const argv = process.argv;
afterEach(() => {
  process.argv = argv;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(() => {
  untrust();
  dirs.forEach((d) => rmSync(d, { recursive: true, force: true }));
});

const NOW = new Date();
const archive = Buffer.from('the archive of aurora 1.0.0');
const drawn = testRelease('aurora', { kits: 2, pages: 3, styles: 2 });
const staged = { ...drawn, release: { ...drawn.release, archive: { url: `${BASE}${archiveKey('aurora', '1.0.0', sha256(archive))}`, size: archive.length, sha256: sha256(archive) } } };
const { offers } = staged.release;
const { index, files } = separatePreviews(nextIndex(null, [staged], [], NOW).index, BASE);
const picture = pictureFiles(offers).at(-1)!;

/** The run's record of the release, in a folder of its own, beside what the catalogue listed before the run published. */
const artifact = (listed: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), 'release-live-'));
  dirs.push(dir);
  mkdirSync(join(dir, 'aurora'));
  const { version, digest } = staged.release;
  // As a release records them: each picture by its file beside the release, where the index has its URL.
  const recorded = (folder: 'covers' | 'renders') =>
    offers[folder]!.map(({ url: _u, sizes, ...p }, i) => ({ ...p, file: `${folder}/${i}.webp`, sizes: sizes!.map(({ url: _w, ...w }) => ({ ...w, file: `${folder}/${i}.${w.width}w.webp` })) }));
  writeFileSync(join(dir, 'aurora', 'release.json'), JSON.stringify({ id: 'aurora', version, manifestDigest: digest, archive: { sha256: sha256(archive) }, offers: { ...offers, covers: recorded('covers'), renders: recorded('renders') } }));
  writeFileSync(join(dir, 'listed.json'), JSON.stringify(listed));
  return dir;
};

let runs = 0;
/** Run the check against the catalogue `serve` answers for (a key's bytes, or null for a 404), as a release just published unless it was `listed` before. */
const check = async (serve: (at: string) => Uint8Array | null, listing = index, listed: Record<string, string> = {}) => {
  const file = Buffer.from(signIndex(listing, key, null, NOW));
  vi.stubGlobal('fetch', async (url: string) => {
    const at = objectKeyOf(url.replace(/\?fresh=\d+$/, ''), BASE);
    const bytes = at === INDEX_KEY ? file : serve(at);
    return bytes ? new Response(Buffer.from(bytes)) : new Response('', { status: 404 });
  });
  const said: string[] = [];
  vi.spyOn(console, 'log').mockImplementation((line: string) => void said.push(line));
  const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  const dir = artifact(listed);
  process.argv = ['node', 'live.ts', dir, BASE, '--listed', join(dir, 'listed.json')];
  await import(/* @vite-ignore */ `${resolve('.agents/skills/release/scripts/live.ts')}?run=${++runs}`);
  // What it says of the release, after its line on the index itself.
  expect(said.shift()).toMatch(/^ok {4}index 1, /);
  return { code: exit.mock.calls.at(-1)?.[0], said: said.join('\n') };
};

describe('the check of the live catalogue', () => {
  /** Everything the catalogue holds of the release: its archive, its previews file and each picture at each width. */
  const held = new Map<string, Uint8Array>([[objectKeyOf(staged.release.archive.url, BASE), archive], ...files.map((f) => [f.key, f.bytes] as const)]);
  for (const folder of ['covers', 'renders'] as const)
    for (const p of offers[folder]!) for (const w of [p, ...p.sizes!]) held.set(objectKeyOf(w.url, BASE), pictureBytes('aurora', '1.0.0', folder, p, w.width));
  const served = (at: string) => held.get(at) ?? null;

  it('passes a release whose previews file lists what the run drew, once it has fetched every picture at every width', async () => {
    const asked = new Set<string>();
    const { code, said } = await check((at) => (asked.add(at), served(at)));
    expect(said).toContain(`ok    aurora 1.0.0: listed as ${staged.release.digest.slice(0, 12)}`);
    expect(said).toContain(`${offers.covers.length} covers, ${offers.renders!.length} full-length captures`);
    expect(code).toBe(0);
    expect([...asked].sort()).toEqual([...held.keys()].sort());
  });

  it('fails when a picture the index itself does not list is not served as its previews file names it', async () => {
    const at = objectKeyOf(picture.url, BASE);
    expect(JSON.stringify(index)).not.toContain(picture.sha256);
    // Missing, or as long and not the same.
    const altered = Buffer.from(served(at)!);
    altered[altered.length - 1] ^= 1;
    for (const there of [null, altered]) {
      const { code, said } = await check((k) => (k === at ? there : served(k)));
      expect(code).toBe(1);
      expect(said).toBe(`FAIL  aurora 1.0.0: ${picture.url} is not the capture its previews file names`);
    }
  });

  it('fails a release whose previews file is missing, damaged or not named', async () => {
    const damaged = Buffer.from(files[0].bytes);
    damaged[50] ^= 1;
    for (const [there, why] of [[null, /FAIL {2}aurora 1\.0\.0: https:\S+previews\/[0-9a-f]{64}\.json answered 404/], [damaged, /is not its previews file: The list of previews is not the one the theme catalog names/]] as const) {
      const { code, said } = await check((k) => (k === files[0].key ? there : served(k)));
      expect(code).toBe(1);
      expect(said).toMatch(why);
    }
    const whole = nextIndex(null, [staged], [], NOW).index;
    const unsplit = await check(served, whole);
    expect(unsplit.code).toBe(1);
    expect(unsplit.said).toContain('its pictures are in no previews file');
  });

  it('fails when the file lists other pictures than the run drew, and only notes it of a release listed before the run', async () => {
    // One cover, one capture's smaller width, or one capture gone: everything the file lists is served as it says.
    const another = Buffer.from('another picture');
    const swap = <W extends { url: string; size: number; sha256: string }>(w: W): W => ({ ...w, url: `${BASE}renders/${sha256(another)}.webp`, size: another.length, sha256: sha256(another) });
    const { covers, renders } = offers;
    const changed = [
      ['covers', covers.length, { covers: covers.map((c, i) => (i === 0 ? swap(c) : c)) }],
      ['full-length captures', renders!.length, { renders: renders!.map((r, i) => (i === 0 ? { ...r, sizes: r.sizes!.map((w, j) => (j === 0 ? swap(w) : w)) } : r)) }],
      ['full-length captures', renders!.length, { renders: renders!.slice(0, -1) }]
    ] as const;
    for (const [what, count, other] of changed) {
      const listing = separatePreviews(nextIndex(null, [{ ...staged, release: { ...staged.release, offers: { ...offers, ...other } } }], [], NOW).index, BASE);
      const serve = (at: string) => (at === objectKeyOf(swap(covers[0]).url, BASE) ? another : (listing.files.find((f) => f.key === at)?.bytes ?? served(at)));
      const fresh = await check(serve, listing.index);
      expect(fresh.said).toBe(`FAIL  aurora 1.0.0: it does not list the ${count} ${what} this run drew, each at every width`);
      expect(fresh.code).toBe(1);
      const before = await check(serve, listing.index, { 'aurora@1.0.0': staged.release.digest });
      expect(before.said).toMatch(new RegExp(`^ok .* ${what} first published, not the ${count} this run drew`));
      expect(before.code).toBe(0);
    }
  });
});
