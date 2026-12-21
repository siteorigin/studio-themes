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

/** The run's record of the release, in a folder of its own: its offers with a file for each picture's URL. */
const artifact = () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-live-'));
  dirs.push(dir);
  mkdirSync(join(dir, 'aurora'));
  const { version, digest } = staged.release;
  writeFileSync(join(dir, 'aurora', 'release.json'), JSON.stringify({ id: 'aurora', version, manifestDigest: digest, archive: { sha256: sha256(archive) }, offers }));
  writeFileSync(join(dir, 'listed.json'), '{}');
  return dir;
};

let runs = 0;
/** Run the check against the catalogue `serve` answers for (a key's bytes, or null for a 404), as a release just published. */
const check = async (serve: (at: string) => Uint8Array | null, listing = index) => {
  const file = Buffer.from(signIndex(listing, key, null, NOW));
  vi.stubGlobal('fetch', async (url: string) => {
    const at = objectKeyOf(url.replace(/\?fresh=\d+$/, ''), BASE);
    const bytes = at === INDEX_KEY ? file : serve(at);
    return bytes ? new Response(Buffer.from(bytes)) : new Response('', { status: 404 });
  });
  const said: string[] = [];
  vi.spyOn(console, 'log').mockImplementation((line: string) => void said.push(line));
  const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  const dir = artifact();
  process.argv = ['node', 'live.ts', dir, BASE, '--listed', join(dir, 'listed.json')];
  await import(/* @vite-ignore */ `${resolve('.agents/skills/release/scripts/live.ts')}?run=${++runs}`);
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
    const { code, said } = await check((k) => (k === at ? null : served(k)));
    expect(code).toBe(1);
    expect(said).toContain(`FAIL  aurora 1.0.0: ${picture.url} is not the capture its previews file names`);
  });

  it('fails a release whose previews file is missing, damaged or not named', async () => {
    expect((await check(() => null)).said).toMatch(/FAIL {2}aurora 1\.0\.0: https:\S+previews\/[0-9a-f]{64}\.json answered 404/);
    const damaged = Buffer.from(files[0].bytes);
    damaged[50] ^= 1;
    expect((await check(() => damaged)).said).toMatch(/is not its previews file: The list of previews is not the one the theme catalog names/);
    const whole = nextIndex(null, [staged], [], NOW).index;
    const unsplit = await check(served, whole);
    expect(unsplit.code).toBe(1);
    expect(unsplit.said).toContain('its pictures are in no previews file');
  });

  it('fails when the file lists other pictures than the run drew', async () => {
    const fewer = { ...staged, release: { ...staged.release, offers: { ...offers, renders: offers.renders!.map((r, i) => (i === 0 ? { ...r, sha256: sha256('another') } : r)) } } };
    const other = separatePreviews(nextIndex(null, [fewer], [], NOW).index, BASE);
    const { code, said } = await check((at) => other.files.find((f) => f.key === at)?.bytes ?? null, other.index);
    expect(code).toBe(1);
    expect(said).toContain(`it does not list the ${offers.renders!.length} full-length captures this run drew, each at every width`);
  });
});
