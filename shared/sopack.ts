/**
 * A published theme's release as the file Studio installs it from: `pack.json` signed (`pack.sig`) and packed
 * into a `.sopack`, exactly as Studio's own `npm run pack:sopack` makes one (studio/scripts/packs/sopack.ts), and
 * then installed through Studio's installed-theme path (installPackFile), which takes a release with code of its
 * own only when a key it trusts signed it. scripts/sopack.ts is the command.
 *
 * The release key is SiteOrigin's: a release signed with it is publishable. Without it (a fork, or before the key is
 * set up) a release is signed with this repository's test key, which no released Studio trusts, so the whole path
 * still runs and its output is never publishable.
 */
import { createHash, createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';
import { lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PACK_MANIFEST, type PackManifest, type ThemePack } from '@catalogue/pack';
import { PACK_SIGNATURE, TRUSTED_PACK_KEYS, checkPackSignature, signPackManifest, trustPackKeyForTests } from '@builder/main/packs/signing';
import { installPackFile } from '@builder/main/packs/install-file';
import { loadPackDir } from '@builder/main/packs/loader';
import { zipEntries } from '@builder/main/zip';
import { rebuildReviewStops } from '@builder-scripts/packs/rebuild-reviews';
import { rebuildReviewProblems } from '@engine/rebuild-review';
import { placementProblems, stopsSigning, type Attestations } from './static-html';
import { copyReport, copyReviewProblems, type CopyReview } from './copy-check';

/** The key ID SiteOrigin's release key signs under, which Studio trusts (signing.ts TRUSTED_PACK_KEYS). */
export const RELEASE_KEY_ID = 'siteorigin-release-2026';
/** The key ID of this repository's test key, which no Studio trusts. */
export const TEST_KEY_ID = 'builder-themes-test';

/**
 * The test key's Ed25519 seed: public on purpose, and fixed, so a release signed with it is the same bytes every time.
 * A Studio trusts it only for the moment `installed()` checks a release.
 */
const TEST_KEY_SEED = createHash('sha256').update('builder-themes test key: never trusted by a released SiteOrigin Builder').digest();

/** The key a release is signed with. */
export interface SigningKey {
  keyId: string;
  privateKey: KeyObject;
  /** SubjectPublicKeyInfo PEM. */
  publicKey: string;
  /** SiteOrigin's release key, which the pinned Studio trusts: what it signs is publishable. */
  production: boolean;
}

/** This repository's test key. */
export function testKey(): SigningKey {
  // An Ed25519 private key is its 32-byte seed in a fixed PKCS #8 wrapping.
  const privateKey = createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), TEST_KEY_SEED]), format: 'der', type: 'pkcs8' });
  return { keyId: TEST_KEY_ID, privateKey, publicKey: pem(privateKey), production: false };
}

const pem = (privateKey: KeyObject) => createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }).toString();
const der = (publicKey: string | KeyObject) => createPublicKey(publicKey).export({ type: 'spki', format: 'der' });

/**
 * The key to sign with. `privateKeyPem` is the release key when there is one: it must be an Ed25519 key whose public half
 * is the one the pinned Studio trusts under `keyId`, or this throws (a key that is set up wrong is never quietly swapped
 * for the test key). Without one, the test key, unless `requireProduction`.
 */
export function signingKey({ privateKeyPem, keyId = RELEASE_KEY_ID, requireProduction = false }: { privateKeyPem?: string; keyId?: string; requireProduction?: boolean } = {}): SigningKey {
  if (Object.hasOwn(TRUSTED_PACK_KEYS, TEST_KEY_ID)) throw new Error(`The pinned Studio trusts the key ID "${TEST_KEY_ID}", which is this repository's public test key.`);
  if (!privateKeyPem?.trim()) {
    if (requireProduction) throw new Error('No release key was given (SOPACK_RELEASE_KEY or --key-file), and --require-production refuses the test key.');
    return testKey();
  }
  let privateKey: KeyObject;
  try {
    privateKey = createPrivateKey(privateKeyPem);
  } catch (e) {
    throw new Error(`The release key could not be read: ${(e as Error).message}`);
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error(`The release key is ${privateKey.asymmetricKeyType ?? 'not an asymmetric key'}, not Ed25519.`);
  const trusted = Object.hasOwn(TRUSTED_PACK_KEYS, keyId) ? TRUSTED_PACK_KEYS[keyId] : undefined;
  if (!trusted) throw new Error(`The pinned Studio trusts no key "${keyId}" (src/main/packs/signing.ts TRUSTED_PACK_KEYS).`);
  if (!der(privateKey).equals(der(trusted))) throw new Error(`The release key given is not the one the pinned Studio trusts as "${keyId}".`);
  return { keyId, privateKey, publicKey: pem(privateKey), production: true };
}

/** A `.sopack` and what identifies it. */
export interface Packed {
  archive: Buffer;
  /** The SHA-256 of the archive, hex. */
  sha256: string;
  /** The SHA-256 of the release's pack.json, hex: the digest a project pins. */
  manifestDigest: string;
}

const sha256 = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/**
 * Sign the release in `dir` (a folder named after its theme, as `npm run build` writes one) and pack it, as Studio's
 * `npm run pack:sopack` does: `pack.sig` is written beside `pack.json`, and the archive holds `<id>/pack.json`,
 * `<id>/pack.sig` and exactly the files the manifest lists, each a plain file, in Studio's deterministic ZIP (sorted,
 * fixed dates and modes). The same release and key make the same bytes. `manifest` is the `pack.json` to sign, as the
 * caller read and checked it; it is written back before it is signed, so the archive holds exactly those bytes.
 */
export async function packRelease(dir: string, id: string, key: SigningKey, manifest: Buffer = readFileSync(join(dir, PACK_MANIFEST))): Promise<Packed> {
  const sig = signPackManifest(manifest, key.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), key.keyId);
  // The release key is checked against Studio's own trust; the test key is trusted for this check alone.
  const untrust = key.production ? () => undefined : trustPackKeyForTests(key.keyId, key.publicKey);
  try {
    const checked = checkPackSignature(manifest, sig);
    if (!checked.ok) throw new Error(checked.reason);
  } finally {
    untrust();
  }
  writeFileSync(join(dir, PACK_MANIFEST), manifest);
  writeFileSync(join(dir, PACK_SIGNATURE), sig);
  const listed = [PACK_MANIFEST, PACK_SIGNATURE, ...Object.keys((JSON.parse(manifest.toString('utf8')) as { files: Record<string, unknown> }).files).sort()];
  const entries = listed.map((rel) => {
    if (!lstatSync(join(dir, rel)).isFile()) throw new Error(`${rel} is not a plain file.`);
    return { name: `${id}/${rel}`, data: rel === PACK_MANIFEST ? manifest : readFileSync(join(dir, rel)) };
  });
  const archive = await zipEntries(entries);
  return { archive, sha256: sha256(archive), manifestDigest: sha256(manifest) };
}

/**
 * Install `file` into an empty themes folder through Studio's installed-theme path, as a person installs a theme
 * from a file, and load it back: it must install, signed, as the theme and version expected, with `manifestDigest`.
 * The test key is trusted only while this runs; the release key needs nothing, Studio trusts it. Returns the
 * release as Studio loaded it; throws with Studio's reason otherwise.
 */
export async function installed(file: string, key: Pick<SigningKey, 'keyId' | 'publicKey' | 'production'>, want: { id: string; version: string; manifestDigest: string }): Promise<ThemePack> {
  const userDir = mkdtempSync(join(tmpdir(), 'so-sopack-install-'));
  const untrust = key.production ? () => undefined : trustPackKeyForTests(key.keyId, key.publicKey);
  try {
    // No reviewed code: a release with code of its own installs only because it is signed.
    const result = await installPackFile(file, userDir, new Set<string>());
    if (!result.ok) throw new Error(`Studio does not install it: ${result.message}`);
    if (!result.signed) throw new Error('Studio installs it as unsigned.');
    if (result.id !== want.id || result.version !== want.version) throw new Error(`Studio installs it as ${result.id} ${result.version}, not ${want.id} ${want.version}.`);
    const { pack } = await loadPackDir(join(userDir, want.id), { dir: userDir, source: 'user' });
    if (!pack.signed) throw new Error('The installed release does not load as signed.');
    if (pack.digest !== want.manifestDigest) throw new Error(`The installed release's digest is ${pack.digest}, not ${want.manifestDigest}.`);
    return pack;
  } finally {
    untrust();
    rmSync(userDir, { recursive: true, force: true });
  }
}

/**
 * Each built pass's `pack.json` (`dir` is a release folder; `digest` is its manifest's SHA-256 as it was built), read
 * once and checked before any is signed: a release changed since it was built, one whose static-HTML attestations
 * are not the reviewed baseline (stopsSigning), or one whose components declare as copy what their Svelte does not
 * show only as copy, unless `copy` (the theme's themes/<id>/copy-review.json) records it as read in that source
 * (copyReviewProblems), or one with a section that says it was reviewed for Make it my own in code it no longer has
 * (rebuildReviewStops, which Studio's own packager holds a release to), is never signed at all. Returns the bytes to
 * sign, in order.
 */
export async function checkedManifests(passes: readonly { dir: string; digest: string }[], attestations: Attestations, copy: CopyReview): Promise<Buffer[]> {
  const out: Buffer[] = [];
  for (const [i, { dir, digest }] of passes.entries()) {
    const manifest = readFileSync(join(dir, PACK_MANIFEST));
    if (sha256(manifest) !== digest) throw new Error(`pass ${i + 1}'s release changed after it was built: build it again.`);
    const parsed = JSON.parse(manifest.toString('utf8')) as PackManifest;
    const stop = await stopsSigning(parsed, attestations);
    if (stop) throw new Error(`pass ${i + 1}: ${stop}`);
    const unread = copyReviewProblems(copyReport(parsed.id, parsed.components, copy));
    if (unread.length) throw new Error(`pass ${i + 1}: its copy fields are not what its components show as copy:\n    ${unread.join('\n    ')}`);
    // A malformed one says nothing (Studio reads it as no review), so it is asked about by itself.
    const outgrown = [...parsed.components.flatMap((c) => rebuildReviewProblems(c).map((p) => `${c.componentId}: ${p}`)), ...rebuildReviewStops(parsed)];
    if (outgrown.length) throw new Error(`pass ${i + 1}: its Make it my own reviews don't hold:\n    ${outgrown.join('\n    ')}`);
    out.push(manifest);
  }
  return out;
}

/**
 * Sign the release in `dir` with the `manifest` checkedManifests passed, pack it into `<dir>.sopack`, install it back
 * through Studio (installed), and put what it attests through Studio's plain-HTML check as a site installs it
 * (placementProblems). Throws, with every reason, when any of it fails.
 */
export async function signedRelease(dir: string, id: string, key: SigningKey, manifest: Buffer, version: string): Promise<Packed> {
  const packed = await packRelease(dir, id, key, manifest);
  const file = `${dir}.sopack`;
  writeFileSync(file, packed.archive);
  const pack = await installed(file, key, { id, version, manifestDigest: packed.manifestDigest });
  const problems = await placementProblems(pack);
  if (problems.length) throw new Error(`Studio's plain-HTML check does not hold for what it attests:\n    ${problems.join('\n    ')}`);
  return packed;
}

/** Why two builds of a release differ, or null when their archives are the same bytes. */
export function difference(a: { packed: Packed; dir: string }, b: { packed: Packed; dir: string }): string | null {
  if (a.packed.archive.equals(b.packed.archive)) return null;
  if (a.packed.manifestDigest === b.packed.manifestDigest) return 'pack.json is the same, but the archives differ.';
  const files = (dir: string) => (JSON.parse(readFileSync(join(dir, PACK_MANIFEST), 'utf8')) as { files: Record<string, { sha256: string }> }).files;
  const [fa, fb] = [files(a.dir), files(b.dir)];
  const changed = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].sort().filter((f) => fa[f]?.sha256 !== fb[f]?.sha256);
  if (changed.length) return `${changed.length} ${changed.length === 1 ? 'file differs' : 'files differ'}: ${changed.slice(0, 5).join(', ')}${changed.length > 5 ? ', …' : ''}.`;
  return 'pack.json differs, though every file it lists is the same.';
}
