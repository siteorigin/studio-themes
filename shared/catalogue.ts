/**
 * The theme catalogue index (siteorigin/studio#4979): the one signed list of published releases that SiteOrigin
 * Studio fetches from the catalogue to learn which themes it may install. This module builds the next index from the
 * one already published and the releases a release run signed, signs it with the catalogue key, and plans the uploads
 * that publish it (#96).
 *
 * The rules it keeps, which Studio's verifier holds every app to as well:
 *
 * - The index lists each theme's current release alone: a new release replaces the one before it as the one Studio
 *   offers. The one it replaces stays in the index, archived (`archivedRelease`, #280), so a project made with it can
 *   still download that exact release on a computer that has never had it (Studio's releaseForPin), while every
 *   picker shows the current one alone. An archived release keeps its archive, manifest digest, publish date and
 *   compatibility, and offers nothing, so none of its pictures reach any app's first download. A withdrawn release is
 *   never kept archived: once a newer release has replaced it, it leaves the index in the next run that adds a release,
 *   of any theme; its revocation stays.
 * - Every picture of a listed release is in a previews file of its own (`separatePreviews`, #232), which the index names
 *   by address, size and SHA-256 and Studio fetches when someone opens the design. The index itself lists only the
 *   covers a gallery opens with, so it grows with the kits and not with their pages, styles and screens.
 * - A daily sweep (`sweepPlan`) deletes from the bucket every archive, cover, capture and previews file that neither the
 *   index nor a previews file it names lists any more, 14 days after the release that stopped it: a replaced release's pictures (someone still looking at it has two
 *   weeks before they go) and a withdrawn release's archive. An archived release's archive is named, so it stays.
 * - Recovery: a replaced release that is not withdrawn stays archived for at least 730 days after the release that
 *   replaced it (the supported recovery period), for any Studio it runs in. Nothing ages it out yet: an archived
 *   release costs about 700 bytes of the signed index and its archive's 6 to 30 MB in the bucket, and Studio holds a
 *   theme to 500 releases and the index to 16 MiB, which a publish would reach long before the period mattered.
 * - So a theme version is published once, and versions only rise: a release with the theme and version of the listed
 *   one and another manifest digest is refused, a release that is the listed one (the same digest) is left as it is,
 *   and a release older than the listed one is refused, since its version may be one an earlier index named.
 * - The sequence always rises, and every index is issued afresh with a new expiry, so a run with nothing new re-signs
 *   the index and it never lapses while nothing ships.
 * - A revocation is never dropped. New ones come only from `catalogue/revoked.json`, a reviewed change; re-signing
 *   alone (`renew`) carries the published revocations and adds none.
 *
 * A release enters the index from its own archive: the `.sopack` must be the size and SHA-256 its `release.json`
 * records, its `pack.json` the recorded manifest digest, signed with a key the pinned Studio trusts for theme code,
 * and its offers (kits, variations, fonts, counts) are read from that `pack.json`, and its covers and full-length
 * captures from beside the archive, each checked against Studio's list of them naming that manifest digest
 * (shared/release-offers.ts). So the index describes exactly what the download holds, whatever `release.json` says.
 */
import { createHash, createPrivateKey, createPublicKey, type KeyObject } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATALOGUE_INDEX_FORMAT,
  pictureFiles,
  type CatalogueFeatured,
  type CatalogueIndex,
  type CatalogueRelease,
  type CatalogueRender,
  type CatalogueTheme,
  type RevokedRelease
} from '@catalogue/catalogue-index';
import {
  CATALOGUE_INDEX_LIMITS,
  TRUSTED_CATALOGUE_KEYS,
  readCataloguePreviews,
  signCatalogueIndex,
  splitCataloguePreviews,
  verifyCatalogueIndex,
  type CatalogueIndexSeen
} from '@builder/main/packs/catalogue-index';
import { PACK_ID_RE, PACK_MANIFEST, comparePackVersions, type PackManifest } from '@catalogue/pack';
import { PACK_SIGNATURE, TRUSTED_PACK_KEYS, checkPackSignature } from '@builder/main/packs/signing';
import { extractEntries, readZipEntries } from '@builder/main/unzip';
import { canonicalJson } from '@shared/editorial/bytes';
import { CAPTURES_INDEX } from '@builder-scripts/packs/previews';
import { cataloguePicture, releaseCovers, releaseOffers, releaseRenders, type ReleasePictureSize } from './release-offers';
import { TEST_KEY_ID, installed, testKey } from './sopack';

/** The key ID SiteOrigin's catalogue key signs under, which Studio trusts (TRUSTED_CATALOGUE_KEYS). */
export const CATALOGUE_KEY_ID = 'siteorigin-catalogue-2026';
/** The key ID of this repository's catalogue test key, which no Studio trusts. */
export const CATALOGUE_TEST_KEY_ID = 'builder-themes-catalogue-test';
/** How long an index is good for: the scheduled renewal re-signs it well before then. */
export const INDEX_LIFETIME_DAYS = 30;
/** Who publishes every theme in the catalogue. */
export const CATALOGUE_AUTHOR = 'SiteOrigin';

/** Cache-Control for an object that never changes once written: archives, pictures and previews files, on content-addressed paths. */
export const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
/** Cache-Control for the index, which is replaced: an app sees a new one within about a minute. */
export const INDEX_CACHE = 'public, max-age=60';
/** Where the index is published, in the catalogue's bucket and under its base URL. */
export const INDEX_KEY = 'index.json';

const TEST_KEY_SEED = createHash('sha256').update('builder-themes catalogue test key: never trusted by a released SiteOrigin Builder').digest();
const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

/** The key an index is signed with. */
export interface CatalogueKey {
  keyId: string;
  privateKey: KeyObject;
  /** SubjectPublicKeyInfo PEM. */
  publicKey: string;
  /** SiteOrigin's catalogue key, which the pinned Studio trusts: what it signs is publishable. */
  production: boolean;
}

const pem = (privateKey: KeyObject) => createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }).toString();
const der = (key: string | KeyObject) => createPublicKey(key).export({ type: 'spki', format: 'der' });

/** This repository's catalogue test key: public on purpose and fixed, so an index signed with it is reproducible. */
export function catalogueTestKey(): CatalogueKey {
  const privateKey = createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), TEST_KEY_SEED]), format: 'der', type: 'pkcs8' });
  return { keyId: CATALOGUE_TEST_KEY_ID, privateKey, publicKey: pem(privateKey), production: false };
}

/**
 * The key to sign with. `privateKeyPem` is the catalogue key when there is one: an Ed25519 key whose public half is the
 * one the pinned Studio trusts under `keyId`, or this throws, so a key set up wrong is never swapped for the test key.
 * Without one, the test key, unless `requireProduction`.
 */
export function catalogueKey({ privateKeyPem, keyId = CATALOGUE_KEY_ID, requireProduction = false }: { privateKeyPem?: string; keyId?: string; requireProduction?: boolean } = {}): CatalogueKey {
  if (Object.hasOwn(TRUSTED_CATALOGUE_KEYS, CATALOGUE_TEST_KEY_ID)) throw new Error(`The pinned Studio trusts the catalogue key ID "${CATALOGUE_TEST_KEY_ID}", which is this repository's public test key.`);
  if (!privateKeyPem?.trim()) {
    if (requireProduction) throw new Error('No catalogue key was given (SOPACK_CATALOGUE_KEY or --key-file), and --require-production refuses the test key.');
    return catalogueTestKey();
  }
  let privateKey: KeyObject;
  try {
    privateKey = createPrivateKey(privateKeyPem);
  } catch (e) {
    throw new Error(`The catalogue key could not be read: ${(e as Error).message}`);
  }
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error(`The catalogue key is ${privateKey.asymmetricKeyType ?? 'not an asymmetric key'}, not Ed25519.`);
  const trusted = Object.hasOwn(TRUSTED_CATALOGUE_KEYS, keyId) ? TRUSTED_CATALOGUE_KEYS[keyId] : undefined;
  if (!trusted) throw new Error(`The pinned Studio trusts no catalogue key "${keyId}" (src/main/packs/catalogue-index.ts TRUSTED_CATALOGUE_KEYS).`);
  if (!der(privateKey).equals(der(trusted))) throw new Error(`The catalogue key given is not the one the pinned Studio trusts as "${keyId}".`);
  return { keyId, privateKey, publicKey: pem(privateKey), production: true };
}

/** The keys an index signed with `key` is checked against: Studio's own, or the test key alone. */
export const verifyingKeys = (key: CatalogueKey): Readonly<Record<string, string>> => (key.production ? TRUSTED_CATALOGUE_KEYS : { [key.keyId]: key.publicKey });

/** The published index: what it says, and what an app that accepted it remembers (the next index is held to it). */
export interface PublishedIndex {
  index: CatalogueIndex;
  seen: CatalogueIndexSeen;
}

/**
 * Read the index published now, checked as an app checks it: signed by a key in `keys`, well formed. An expired one is
 * still read (the next index replaces it); one an app would refuse outright stops the run, since nothing built on it
 * could be trusted.
 */
export function readPublished(file: Uint8Array, keys: Readonly<Record<string, string>>, now = new Date()): PublishedIndex {
  const verified = verifyCatalogueIndex(file, { seen: null, now, keys });
  if (!verified.ok) throw new Error(`The published catalogue index is not one this can build on: ${verified.reason}`);
  return { index: verified.index, seen: verified.seen };
}

/** A release run's record of one release (`release.json`, scripts/sopack-run.ts), as far as the index reads it. */
export interface ReleaseRecord {
  id: string;
  version: string;
  archive: { path: string; bytes: number; sha256: string };
  manifestDigest: string;
  keyId: string;
  publishable: boolean;
  source: { commit: string; dirty: boolean; builder: string };
}

/** A release ready for the index: its entry, and the files to publish for it (by their path under the base URL). */
export interface StagedRelease {
  theme: { id: string; name: string; description: string; license: string };
  release: CatalogueRelease;
  /** The archive and every width of its covers and renders to upload: object key → local file. */
  files: { key: string; file: string; sha256: string; contentType: string }[];
}

/** The object key of a release's archive: content-addressed, so a path never holds two different files. */
export const archiveKey = (id: string, version: string, sha: string) => `releases/${id}/${version}/${sha}.sopack`;
/** The object key of a cover: content-addressed. */
export const coverKey = (sha: string) => `covers/${sha}.webp`;
/** The object key of a render, a kit page's full-length capture: content-addressed. */
export const renderKey = (sha: string) => `renders/${sha}.webp`;
/** The object key of a release's previews file, the list of every picture it has: content-addressed. */
export const previewsKey = (sha: string) => `previews/${sha}.json`;
const urlOf = (base: string, key: string) => new URL(key, base.endsWith('/') ? base : `${base}/`).toString();

/** Read one file out of a release archive: `<id>/<name>`. */
async function archiveFile(archive: string, id: string, name: string, out: string): Promise<Buffer> {
  const entries = (await readZipEntries(archive)).filter((e) => !e.directory && e.path === `${id}/${name}`);
  if (entries.length !== 1) throw new Error(`the archive holds no ${id}/${name}.`);
  mkdirSync(out, { recursive: true });
  await extractEntries(archive, entries, `${id}/`, out);
  return readFileSync(join(out, name));
}

/**
 * The release in `dir` (`<dir>/release.json` and its archive), checked and described for the index. `appMin` is the
 * lowest app version it runs in: the version of Studio it was built against. `work` is a folder of its own for the
 * files read out of the archive. With `requireProduction`, a release that is not publishable is refused.
 */
export async function stageRelease(
  dir: string,
  { baseUrl, appMin, publishedAt, work, requireProduction }: { baseUrl: string; appMin: string; publishedAt: string; work: string; requireProduction: boolean }
): Promise<StagedRelease> {
  const record = JSON.parse(readFileSync(join(dir, 'release.json'), 'utf8')) as ReleaseRecord;
  const name = `${record.id} ${record.version}`;
  const fail = (why: string): never => {
    throw new Error(`${name}: ${why}`);
  };
  if (requireProduction && record.publishable !== true) fail('its release.json says it is not publishable (signed with the test key).');
  if (record.source?.dirty) fail('it was built from a checkout with uncommitted changes.');
  const archive = join(dir, record.archive.path);
  if (!existsSync(archive)) fail(`its archive ${record.archive.path} is missing.`);
  const bytes = readFileSync(archive);
  if (bytes.length !== record.archive.bytes || sha256(bytes) !== record.archive.sha256) fail('its archive is not the size and SHA-256 its release.json records.');

  const manifestBytes = await archiveFile(archive, record.id, PACK_MANIFEST, join(work, 'manifest'));
  if (sha256(manifestBytes) !== record.manifestDigest) fail(`its ${PACK_MANIFEST} is not the manifest digest its release.json records.`);
  const manifest = JSON.parse(manifestBytes.toString('utf8')) as PackManifest;
  if (manifest.id !== record.id || manifest.version !== record.version) fail(`its ${PACK_MANIFEST} is ${manifest.id} ${manifest.version}.`);
  const trusted = Object.hasOwn(TRUSTED_PACK_KEYS, record.keyId) ? TRUSTED_PACK_KEYS[record.keyId] : undefined;
  if (requireProduction) {
    if (record.publishable !== true || !trusted) fail(`it is signed under "${record.keyId}", which the pinned Studio does not trust for theme code.`);
    const sig = (await archiveFile(archive, record.id, PACK_SIGNATURE, join(work, 'signature'))).toString('utf8');
    const checked = checkPackSignature(manifestBytes, sig, TRUSTED_PACK_KEYS);
    if (!checked.ok) fail(checked.reason);
  }
  // The whole archive, installed as an app installs it: every file it ships, not only the ones the index describes. A
  // release signed with the test key is installed trusting that key for the moment, as the release build checks it.
  const publicKey = trusted ?? (record.keyId === TEST_KEY_ID ? testKey().publicKey : undefined);
  if (!publicKey) fail(`it is signed under "${record.keyId}", which neither the pinned Studio nor this repository knows.`);
  await installed(archive, { keyId: record.keyId, publicKey: publicKey!, production: !!trusted }, { id: record.id, version: record.version, manifestDigest: record.manifestDigest }).catch((e: Error) =>
    fail(e.message)
  );

  /** What `check` gives, or the release refused, named, for the reason it throws. */
  const held = <T>(check: () => T): T => {
    try {
      return check();
    } catch (e) {
      return fail((e as Error).message);
    }
  };
  const offers = held(() => releaseOffers(manifest));
  const named = { id: record.id, version: record.version, digest: record.manifestDigest };
  const files: StagedRelease['files'] = [{ key: archiveKey(record.id, record.version, record.archive.sha256), file: archive, sha256: record.archive.sha256, contentType: 'application/zip' }];
  /**
   * A picture beside the release as the index lists it: each of its files, its full size and each of its smaller sizes
   * (siteorigin/studio#5652), published at the content-addressed key `keyOf` makes of its SHA-256, and uploaded once.
   */
  const keys = new Set(files.map((f) => f.key));
  const publish = <P extends { file: string; sha256: string; sizes: ReleasePictureSize[] }>(keyOf: (sha: string) => string, picture: P) => {
    const urls = new Map<string, string>();
    for (const { file, sha256: sha } of [picture, ...picture.sizes]) {
      const key = keyOf(sha);
      if (!keys.has(key)) files.push({ key, file: join(dir, file), sha256: sha, contentType: 'image/webp' });
      keys.add(key);
      urls.set(file, urlOf(baseUrl, key));
    }
    return cataloguePicture(picture, (file) => urls.get(file)!);
  };
  // The covers the release run drew beside the archive, each checked against the list naming this release
  // (releaseCovers): every page of every kit on both screens, in every style.
  const covers = held(() => releaseCovers(dir, named, offers)).map((c) => publish(coverKey, c));
  // The full-length captures the release run drew beside the archive, each checked against the list naming this
  // release (releaseRenders). A publishable release always has them.
  const hasCaptures = existsSync(join(dir, CAPTURES_INDEX));
  if (requireProduction && !hasCaptures) fail(`it has no full-length captures beside it (${CAPTURES_INDEX}).`);
  const renders: CatalogueRender[] | undefined = hasCaptures
    ? held(() => releaseRenders(dir, named, offers)).map((r) => publish(renderKey, r))
    : undefined;
  return {
    theme: { id: manifest.id, name: manifest.name, description: manifest.description, license: manifest.license },
    release: {
      version: record.version,
      archive: { url: urlOf(baseUrl, files[0].key), size: record.archive.bytes, sha256: record.archive.sha256 },
      digest: record.manifestDigest,
      publishedAt,
      status: 'listed',
      compatibility: { format: manifest.format, schemaVersion: manifest.schemaVersion, app: { min: appMin } },
      offers: { ...offers, covers, ...(renders ? { renders } : {}) }
    },
    files
  };
}

/**
 * A revocation as `catalogue/revoked.json` makes it: the release by theme and version, and why. A release the index no
 * longer lists (a newer one replaced it) is named by its manifest digest too, which its release record gives.
 */
export interface Revocation {
  theme: string;
  version: string;
  reason: string;
  digest?: string;
}

/**
 * A theme's reviewed catalogue values (`catalogue/editorial.json`, #195): its editorial priority from 0 to 10, which
 * orders Studio's gallery and the web gallery and is never shown, and its launch date, which dates it and the kits
 * it launched with under Studio's Newest order. Both reach the signed index at every publish and renewal, so a
 * change to either needs no theme release.
 */
export interface EditorialEntry {
  rating: number;
  launchedAt: string;
}
export type Editorial = Record<string, EditorialEntry>;

/** What a publish adds beside the releases: each theme's rating and launch date, and the featured order. */
export interface IndexDetails {
  /**
   * Each theme's rating and launch date (`catalogue/editorial.json`). A theme with no entry, or every theme when none
   * is given, keeps the rating and date the index has (or, new, is dated by its release).
   */
  editorial?: Editorial;
  /**
   * The designs the gallery leads with, in order (`catalogue/featured.json`); left as published when not given. Any the
   * index can't offer (no listed release has the kit) is left out, and named in NextIndex `unfeatured`.
   */
  featured?: CatalogueFeatured[];
}

/** What `nextIndex` makes: the index, and which of the staged releases it adds (the rest it already listed). */
export interface NextIndex {
  index: CatalogueIndex;
  added: StagedRelease[];
  /**
   * Releases it already listed at the same digest whose offers the staged release adds to (its content counts, its
   * full-length captures), with the files that adds: the release itself, its archive and covers, stay as listed.
   */
  enriched: { theme: string; version: string; files: StagedRelease['files'] }[];
  /** Releases it already listed, as theme@version, unchanged. */
  unchanged: string[];
  /**
   * Releases the published index listed that a newer one replaced, as theme@version: each stays in it, archived, for
   * the projects made with it (archivedRelease), unless it is also in `withdrawn`.
   */
  replaced: string[];
  /**
   * Releases that leave the index for good because SiteOrigin withdrew them, as theme@version: a replaced release
   * revoked by the run that replaces it, or an archived release revoked since (taken out only by a run that adds a
   * release, so the sweep's grace counts from it; lastNamingChange). The sweep then deletes their archives.
   */
  withdrawn: string[];
  /** Featured designs left out, as theme/kit: no listed release offers the kit. */
  unfeatured: string[];
  /**
   * Why an entry of `details.editorial` was not applied: its launch date is the very date a later release added a kit
   * of the theme. That theme keeps the rating and dates the index had (or, new, is dated by its release).
   */
  clashes: string[];
}

/** An instant as the index takes them: ISO 8601 in UTC, to the second or the millisecond (Studio's own rule), and a real day and time. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
const instant = (t: unknown): string | undefined =>
  typeof t === 'string' && INSTANT.test(t) && !Number.isNaN(Date.parse(t)) && new Date(t).toISOString().slice(0, 19) === t.slice(0, 19) ? t : undefined;
const earliest = (times: string[]): string | undefined =>
  times.map(instant).reduce<string | undefined>((a, b) => (b === undefined ? a : a === undefined || Date.parse(b) < Date.parse(a) ? b : a), undefined);

/** Whether `a` and `b` are the same instant, whichever precision each is written to. */
const sameInstant = (a: string | undefined, b: string | undefined) => a !== undefined && b !== undefined && Date.parse(a) === Date.parse(b);

/**
 * `theme`'s first-appearance dates (#118) and rating (#195): its own, and each kit any listed release offers, in the
 * order they are offered. Without `entry`, a date the theme already carries is kept, else the earliest `publishedAt` of a
 * listed release (offering the kit). With it, the theme takes the authored launch date and rating, and so does each kit
 * that launched with it; a kit a later release added keeps that release's date. The kits it launched with are those
 * dated at the theme's own date as it stood: by the index, else by the earliest release the index already lists that
 * offers them. Every kit of a theme new to the index launched with it, and a kit only `added` (this run's release of
 * the theme) offers did not.
 *
 * A later kit dated at the very launch date would be taken for a launch kit by every index after this one, and follow
 * the theme's date wherever it moved. So when one of the kits the index will keep (`kept`) is, the entry is not applied
 * (the theme is dated as without one) and the reason is returned. A kit no listed release offers loses its date, as the
 * index requires (in nextIndex, once replaced releases leave).
 */
function dateTheme(theme: CatalogueTheme, entry: EditorialEntry | undefined, added: CatalogueRelease | undefined, kept: ReadonlySet<string>): string | undefined {
  const own = theme.firstPublishedAt ?? earliest(theme.releases.map((r) => r.publishedAt));
  const kits = [...new Set(theme.releases.flatMap((r) => r.offers.siteKits.map((k) => k.id)))];
  const had = new Map((theme.kitDebuts ?? []).map((d) => [d.kit, d.firstPublishedAt]));
  const listed = theme.releases.filter((r) => r !== added);
  const offering = (releases: CatalogueRelease[], kit: string) => releases.filter((r) => r.offers.siteKits.some((k) => k.id === kit)).map((r) => r.publishedAt);
  const dates = kits.map((kit) => {
    const known = had.get(kit);
    const at = known ?? earliest(offering(theme.releases, kit))!;
    // A kit the index dates launched with the theme when it dates it at the theme's own date. One it doesn't date did
    // when a release it already lists offered it then, and every kit of a theme new to it did; a kit only this run's
    // release offers is new, whenever that release was published.
    const launch = known !== undefined ? sameInstant(known, own) : listed.length === 0 ? sameInstant(at, own) : sameInstant(earliest(offering(listed, kit)), own);
    return { kit, at, launch };
  });
  const clash = entry && dates.find((d) => !d.launch && kept.has(d.kit) && sameInstant(d.at, entry.launchedAt));
  const use = clash ? undefined : entry;
  theme.kitDebuts = dates.map((d) => ({ kit: d.kit, firstPublishedAt: use && d.launch ? use.launchedAt : d.at }));
  theme.firstPublishedAt = use?.launchedAt ?? own;
  if (use) theme.rating = use.rating;
  return clash
    ? `catalogue/editorial.json launches ${theme.id} at ${entry.launchedAt}, the date a later release added its kit "${clash.kit}": give the theme another launch date, so the kits it launched with stay apart from that one.`
    : undefined;
}

/**
 * `catalogue/editorial.json` as nextIndex takes it: each theme ID with exactly a rating (a number from 0 to 10) and a
 * launch date (an instant as the index takes them). Throws, naming the theme, for anything else.
 */
export function readEditorial(raw: unknown): Editorial {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('catalogue/editorial.json is not an object.');
  const editorial: Editorial = {};
  for (const [id, entry] of Object.entries(raw)) {
    const say = (what: string) => new Error(`catalogue/editorial.json: ${id} ${what}.`);
    if (!PACK_ID_RE.test(id)) throw say('is not a theme ID');
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw say('is not an object');
    const extra = Object.keys(entry).filter((k) => k !== 'rating' && k !== 'launchedAt');
    if (extra.length) throw say(`has ${extra.join(', ')}, and takes only rating and launchedAt`);
    const { rating, launchedAt } = entry as Record<string, unknown>;
    if (typeof rating !== 'number' || !Number.isFinite(rating) || rating < 0 || rating > 10) throw say('needs a rating from 0 to 10');
    if (instant(launchedAt) === undefined) throw say('needs a launchedAt that is an instant in UTC, such as 2026-12-12T04:32:15Z');
    editorial[id] = { rating, launchedAt: launchedAt as string };
  }
  return editorial;
}

/** A theme's tags: the tags of the kits of its newest release, each once, as many as the index takes. */
function themeTags(release: CatalogueRelease): string[] {
  return [...new Set(release.offers.siteKits.flatMap((k) => k.tags))].slice(0, 40);
}

/**
 * A replaced release as the index keeps it for the projects made with it (#280): archived, so Studio installs it only
 * for a project that pins it (studio catalogueRelease, releaseForPin) and never offers it to a new one, with its
 * archive, manifest digest, publish date and compatibility exactly as published. It offers nothing: no picker shows an
 * archived release, so its kits and pictures would only weigh on every app's first download (siteorigin/studio#5877),
 * and once the index stops naming its covers and captures the sweep deletes them, while its archive stays.
 */
export function archivedRelease(release: CatalogueRelease): CatalogueRelease {
  return { ...release, status: 'archived', offers: { siteKits: [], styleVariations: [], fonts: [], covers: [] } };
}

/**
 * The index after `published` (null for the first): every release it lists, the staged releases it does not yet list,
 * and the revocations it makes and `revocations` adds, at the next sequence, issued at `now`, with every theme and kit
 * dated, `details`' ratings and launch dates, and its featured order. A staged release it lists at the same digest adds its content counts and
 * full-length captures to that listing (so a release published before they existed is re-indexed with them), and
 * leaves the rest as published. A theme's new release replaces the one listed, which stays archived (archivedRelease);
 * a staged release the index has archived is left as it is. Throws for a staged release whose theme and version the index lists with another
 * digest, and for a revocation of a release it does not list.
 */
export function nextIndex(
  published: CatalogueIndex | null,
  staged: StagedRelease[],
  revocations: Revocation[],
  now: Date,
  lifetimeDays = INDEX_LIFETIME_DAYS,
  details: IndexDetails = {}
): NextIndex {
  const themes: CatalogueTheme[] = structuredClone(published?.themes ?? []);
  const added: StagedRelease[] = [];
  const enriched: NextIndex['enriched'] = [];
  const unchanged: string[] = [];
  const replaced: string[] = [];
  for (const s of staged) {
    let theme = themes.find((t) => t.id === s.theme.id);
    const listed = theme?.releases.find((r) => r.version === s.release.version);
    if (listed) {
      if (listed.digest !== s.release.digest)
        throw new Error(
          `${s.theme.id} ${s.release.version} is already published as manifest ${listed.digest}, and this release is ${s.release.digest}: a version is published once, so give the theme a new version.`
        );
      // An archived release is kept for recovery alone, as it was archived: it never gains pictures or counts again.
      if (listed.status === 'archived') {
        unchanged.push(`${s.theme.id}@${s.release.version}`);
        continue;
      }
      // Only what the listing lacks is added, never replaced: a capture it names stays named (so the sweep, which counts
      // from the release's publishedAt, never deletes a picture the index stopped naming moments ago), and its archive
      // and covers are the ones first published.
      const counts = listed.offers.counts === undefined ? s.release.offers.counts : undefined;
      // A release already published keeps the one width it was published with: its captures are added at their full
      // size alone, as its covers are listed, and it gains the smaller widths with its next version. One whose pictures
      // are in a previews file has its captures there, and the index never lists them beside it.
      const renders = listed.offers.renders === undefined && !listed.offers.previews ? s.release.offers.renders?.map(({ sizes: _sizes, ...r }) => r) : undefined;
      if (counts === undefined && renders === undefined) {
        unchanged.push(`${s.theme.id}@${s.release.version}`);
        continue;
      }
      if (counts !== undefined) listed.offers.counts = counts;
      const files: StagedRelease['files'] = [];
      if (renders !== undefined) {
        listed.offers.renders = renders;
        const keys = new Set(renders.map((r) => renderKey(r.sha256)));
        files.push(...s.files.filter((f) => keys.has(f.key)));
      }
      enriched.push({ theme: s.theme.id, version: s.release.version, files });
      continue;
    }
    const newer = theme?.releases.find((r) => comparePackVersions(r.version, s.release.version) > 0);
    if (newer)
      throw new Error(
        `${s.theme.id} ${s.release.version} is older than ${newer.version}, which the catalogue lists: versions only rise, so give the theme a version after ${newer.version}.`
      );
    if (added.some((a) => a.theme.id === s.theme.id)) throw new Error(`${s.theme.id} has more than one new release in this run.`);
    if (!theme) {
      theme = { id: s.theme.id, name: s.theme.name, description: s.theme.description, author: CATALOGUE_AUTHOR, license: s.theme.license, tags: [], releases: [] };
      themes.push(theme);
    }
    theme.releases.push(s.release);
    added.push(s);
  }
  // A theme a release was added to is described by its newest release; any other is left exactly as published, so an
  // index re-signed with nothing new says what the last one said.
  for (const theme of themes.filter((t) => added.some((s) => s.theme.id === t.id))) {
    const newest = theme.releases.reduce((a, b) => (comparePackVersions(b.version, a.version) > 0 ? b : a));
    const own = added.find((s) => s.theme.id === theme.id && s.release.version === newest.version);
    if (own) Object.assign(theme, { name: own.theme.name, description: own.theme.description, license: own.theme.license });
    theme.tags = themeTags(newest);
  }
  // Revocations are resolved before the replaced releases leave the index, so a release can be revoked in the run that
  // replaces it. One made before its release was replaced stays, though the release is no longer listed.
  const revoked: RevokedRelease[] = structuredClone(published?.revoked ?? []);
  for (const r of revocations) {
    if (revoked.some((x) => x.theme === r.theme && x.version === r.version)) continue;
    const release = themes.find((t) => t.id === r.theme)?.releases.find((x) => x.version === r.version);
    if (release && r.digest !== undefined && r.digest !== release.digest)
      throw new Error(`catalogue/revoked.json revokes ${r.theme} ${r.version} as manifest ${r.digest}, and the catalogue lists it as ${release.digest}.`);
    const digest = release?.digest ?? r.digest;
    if (!digest || !/^[0-9a-f]{64}$/.test(digest))
      throw new Error(`catalogue/revoked.json revokes ${r.theme} ${r.version}, which the catalogue does not list: give its manifest digest (its release.json's manifestDigest).`);
    if (!revoked.some((x) => x.digest === digest)) revoked.push({ theme: r.theme, version: r.version, digest, reason: r.reason });
  }
  // Dated before the replaced releases leave, so a kit a replaced release offered keeps that release's date. A launch
  // date clashes only with a kit the index keeps: the new release's, where the theme has one.
  const clashes: string[] = [];
  for (const theme of themes) {
    const entry = details.editorial && Object.hasOwn(details.editorial, theme.id) ? details.editorial[theme.id] : undefined;
    const newest = added.find((s) => s.theme.id === theme.id)?.release;
    const kept = new Set((newest ? [newest] : theme.releases).flatMap((r) => r.offers.siteKits.map((k) => k.id)));
    const clash = dateTheme(theme, entry, newest, kept);
    if (clash) clashes.push(clash);
  }
  // A theme's new release replaces every one before it as the one listed. Each it replaces stays, archived, for the
  // projects made with it (archivedRelease).
  for (const theme of themes.filter((t) => added.some((s) => s.theme.id === t.id))) {
    const newest = added.find((s) => s.theme.id === theme.id)!.release;
    const before = theme.releases.filter((r) => r !== newest);
    for (const r of before) if (r.status === 'listed') replaced.push(`${theme.id}@${r.version}`);
    theme.releases = [newest, ...before.map((r) => (r.status === 'listed' ? archivedRelease(r) : r))];
  }
  // What the staged releases would have added to a listing this run archives is never published: an archived
  // release offers no pictures.
  const stillListed = (e: NextIndex['enriched'][number]) =>
    themes.some((t) => t.id === e.theme && t.releases.some((r) => r.version === e.version && r.status === 'listed'));
  for (const e of enriched.filter((x) => !stillListed(x))) {
    enriched.splice(enriched.indexOf(e), 1);
    unchanged.push(`${e.theme}@${e.version}`);
  }
  // A withdrawn release is never kept archived: it leaves the index, and the sweep deletes its archive. Only a run that
  // adds a release takes anything out, so the index stops naming a file only when its newest publishedAt moves, and the
  // sweep's grace (lastNamingChange) counts from the very moment; until then Studio refuses it by its revocation.
  const withdrawn: string[] = [];
  if (added.length)
    for (const theme of themes)
      theme.releases = theme.releases.filter((r) => {
        const gone = r.status === 'archived' && revoked.some((x) => x.digest === r.digest);
        if (gone) withdrawn.push(`${theme.id}@${r.version}`);
        return !gone;
      });
  // A kit no listed release offers any more loses its date, as the index requires.
  for (const theme of themes) {
    const offered = new Set(theme.releases.filter((r) => r.status === 'listed').flatMap((r) => r.offers.siteKits.map((k) => k.id)));
    theme.kitDebuts = theme.kitDebuts?.filter((d) => offered.has(d.kit));
  }
  // The featured order: as given, less any design no listed release offers; otherwise as published.
  const unfeatured: string[] = [];
  const offered = (f: CatalogueFeatured) => themes.some((t) => t.id === f.theme && t.releases.some((r) => r.status === 'listed' && r.offers.siteKits.some((k) => k.id === f.kit)));
  const once = new Set<string>();
  const first = (f: CatalogueFeatured) => !once.has(`${f.theme}/${f.kit}`) && !!once.add(`${f.theme}/${f.kit}`);
  const featured = details.featured
    ? details.featured.filter((f) => (offered(f) || (unfeatured.push(`${f.theme}/${f.kit}`), false)) && first(f))
    : (published?.featured ?? []).filter(offered);
  const issuedAt = new Date(Math.floor(now.getTime() / 1000) * 1000);
  return {
    index: {
      format: CATALOGUE_INDEX_FORMAT,
      sequence: (published?.sequence ?? 0) + 1,
      issuedAt: issuedAt.toISOString().replace('.000Z', 'Z'),
      expiresAt: new Date(issuedAt.getTime() + lifetimeDays * 86_400_000).toISOString().replace('.000Z', 'Z'),
      revoked,
      themes,
      ...(featured.length ? { featured } : {})
    },
    added,
    enriched,
    unchanged,
    replaced,
    withdrawn,
    unfeatured,
    clashes
  };
}

/** A release's previews file to publish: every picture it has, as the index would list them (Studio's CataloguePreviews). */
export interface PreviewsFile {
  theme: string;
  version: string;
  key: string;
  sha256: string;
  bytes: Uint8Array;
  /** How many covers and full-length captures it lists, each at every width it is published in. */
  pictures: number;
}

/**
 * `index` with the pictures of every listed release moved into a previews file of its own (#232), and those files, to be
 * published before it: the index then lists the covers a gallery opens with, and names the file by address, size and
 * SHA-256 (Studio's splitCataloguePreviews, which checks each file as the app will read it). A release that has one
 * already is left as published, file and all. One listed before previews files were published moves too, from what the
 * index says of it: every picture it names stays named, by its file, so the sweep has nothing more to delete. The same
 * pictures always make the same file, so a run that stopped part-way finds its own again. A renewal, which may write the
 * index alone, never calls this.
 */
export function separatePreviews(index: CatalogueIndex, baseUrl: string): { index: CatalogueIndex; files: PreviewsFile[] } {
  const files: PreviewsFile[] = [];
  const separate = (theme: string, release: CatalogueRelease): CatalogueRelease => {
    if (release.status !== 'listed' || release.offers.previews) return release;
    const split = splitCataloguePreviews(theme, release, (sha) => urlOf(baseUrl, previewsKey(sha)));
    const sha = split.release.offers.previews!.sha256;
    const pictures = release.offers.covers.length + (release.offers.renders?.length ?? 0);
    files.push({ theme, version: release.version, key: previewsKey(sha), sha256: sha, bytes: split.file, pictures });
    return split.release;
  };
  const themes = index.themes.map((t) => ({ ...t, releases: t.releases.map((r) => separate(t.id, r)) }));
  return { index: { ...index, themes }, files };
}

/** How big an index is once signed, against the most an app reads. */
export interface IndexSize {
  /** The signed file's size in bytes. */
  bytes: number;
  /** The largest signed file Studio reads (CATALOGUE_INDEX_LIMITS). */
  limit: number;
  /** What is left of it; below zero for an index Studio would refuse. */
  left: number;
}

/**
 * The size `index` will have signed under `keyId`, worked out without signing it, so a plan says how much room is left
 * even when there is none (signing then refuses): the payload in base64, in the file signCatalogueIndex writes around it.
 */
export function signedSize(index: CatalogueIndex, keyId: string): IndexSize {
  const payload = Math.ceil(Buffer.byteLength(canonicalJson(index)) / 3) * 4;
  // An Ed25519 signature is 64 bytes: 88 characters of base64.
  const around = Buffer.byteLength(JSON.stringify({ keyId, signature: '-'.repeat(88), payload: '' }, null, '\t') + '\n');
  const bytes = payload + around;
  return { bytes, limit: CATALOGUE_INDEX_LIMITS.bytes, left: CATALOGUE_INDEX_LIMITS.bytes - bytes };
}

/** An object key the sweep may delete: a release archive, a cover, a render or a previews file, never the index or anything else. */
export const SWEEPABLE_KEY = /^(releases\/[a-z0-9][a-z0-9-]*\/[0-9A-Za-z.+-]+\/[0-9a-f]{64}\.sopack|(covers|renders)\/[0-9a-f]{64}\.webp|previews\/[0-9a-f]{64}\.json)$/;

/**
 * How long a file the index stops naming stays after the release that stopped it (a replaced release's previews file and
 * the pictures it lists, a withdrawn release's archive), and how old any object must be before the sweep deletes it. A running
 * Studio installs from the index it last accepted for up to four hours (CATALOGUE_CHECK_INTERVAL_MS), and someone may
 * have the old release's covers open for longer: two weeks covers both.
 */
export const SWEEP_GRACE_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * When the index last changed what it names: its newest release's `publishedAt` (only a run that adds a release
 * takes anything out of it, a replaced release's pictures or a withdrawn release, and a renewal changes nothing it
 * names), or when it was issued if it lists none. A file it no longer names stopped being
 * named then or earlier, so the sweep counts its grace from here, never from when the index file was last written,
 * which the weekly renewal moves.
 */
export function lastNamingChange(index: CatalogueIndex): Date {
  const times = index.themes.flatMap((t) => t.releases.map((r) => new Date(r.publishedAt).getTime()));
  return new Date(times.length ? Math.max(...times) : new Date(index.issuedAt).getTime());
}

/**
 * The bucket key a URL the index gives names: its path under `baseUrl`. Throws for a URL outside `baseUrl`, or with a
 * query or fragment, so a key is never guessed and the sweep fails rather than delete what the index still names.
 */
export function objectKeyOf(url: string, baseUrl: string): string {
  const base = new URL(baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  const u = new URL(url);
  if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname) || u.search || u.hash || u.username || u.password)
    throw new Error(`The index names ${url}, which is not a file under the catalogue's base URL ${base}.`);
  return decodeURIComponent(u.pathname.slice(base.pathname.length));
}

/** The previews files an index names, as they are in the bucket: their bytes, by SHA-256. */
export type PreviewsBytes = ReadonlyMap<string, Uint8Array>;

/**
 * The bucket key of every file an index points at: its archives, its opening covers and its previews files, and every
 * cover and render those files list, which are as much in use as if the index listed them. Each file it names must be in
 * `previews` and be the one it names, of that release (Studio's readCataloguePreviews): with one missing or damaged this
 * throws, since what it lists can't be known, and the sweep would take its pictures for files nothing names.
 */
export function namedKeys(index: CatalogueIndex, baseUrl: string, previews: PreviewsBytes = new Map()): Set<string> {
  const keys = new Set<string>();
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if (k === 'url' && typeof x === 'string') keys.add(objectKeyOf(x, baseUrl));
        else walk(x);
      }
  };
  walk(index.themes);
  for (const theme of index.themes)
    for (const release of theme.releases) {
      const file = release.offers.previews;
      if (!file) continue;
      const of = `the previews file of ${theme.id} ${release.version} (${previewsKey(file.sha256)})`;
      if (objectKeyOf(file.url, baseUrl) !== previewsKey(file.sha256)) throw new Error(`The index names ${of} at ${file.url}, which is not its address.`);
      const bytes = previews.get(file.sha256);
      if (!bytes) throw new Error(`The index names ${of}, which was not given: what it lists can't be told from what nothing names.`);
      const read = readCataloguePreviews(bytes, theme.id, release);
      if (!read.ok) throw new Error(`The index names ${of}, and the one given can't be read as it: ${read.reason}`);
      for (const { url } of pictureFiles(read.previews)) keys.add(objectKeyOf(url, baseUrl));
    }
  return keys;
}

/** An object in the catalogue's bucket, as a listing gives it. */
export interface BucketObject {
  key: string;
  lastModified: string;
}

/** What the sweep deletes now, and what it will once the grace has passed. */
export interface SweepPlan {
  remove: string[];
  waiting: string[];
}

/**
 * The archives, pictures and previews files in the bucket that neither the published index nor a previews file it names
 * (`previews`, their bytes) lists: deleted now when the index last changed what it names (lastNamingChange) and the
 * object was written at least SWEEP_GRACE_MS ago, and otherwise left for a later sweep. It is worked out afresh from the
 * bucket, the index and its previews files each time, so a sweep that stopped part-way loses nothing. Throws, planning
 * nothing, when a previews file the index names is missing from `previews` or can't be read (namedKeys).
 */
export function sweepPlan(index: CatalogueIndex, baseUrl: string, objects: BucketObject[], now: Date, previews: PreviewsBytes = new Map()): SweepPlan {
  const named = namedKeys(index, baseUrl, previews);
  const changed = lastNamingChange(index);
  const plan: SweepPlan = { remove: [], waiting: [] };
  const old = (at: Date) => now.getTime() - at.getTime() >= SWEEP_GRACE_MS;
  for (const o of objects) {
    if (!SWEEPABLE_KEY.test(o.key) || named.has(o.key)) continue;
    const at = new Date(o.lastModified);
    if (Number.isNaN(at.getTime())) throw new Error(`${o.key} has no time it was written (${o.lastModified}).`);
    (old(changed) && old(at) ? plan.remove : plan.waiting).push(o.key);
  }
  plan.remove.sort();
  plan.waiting.sort();
  return plan;
}

/**
 * Sign `index` with `key` as the file to publish, held to what the published index's apps remember (`seen`), then
 * checked as an app will read it, with the keys an app trusts for it: a file the app would refuse is never written.
 */
export function signIndex(index: CatalogueIndex, key: CatalogueKey, seen: CatalogueIndexSeen | null, now: Date): string {
  const file = signCatalogueIndex(index, key.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), key.keyId, seen);
  const checked = verifyCatalogueIndex(Buffer.from(file, 'utf8'), { seen, now, keys: verifyingKeys(key) });
  if (!checked.ok) throw new Error(`The signed index does not verify: ${checked.reason}`);
  if (!checked.discovery.ok) throw new Error(`The signed index can't be used: ${checked.discovery.reason}`);
  return file;
}

/** One object to upload, in order: every archive, picture and previews file first, the index last. */
export interface Upload {
  key: string;
  file: string;
  sha256: string;
  contentType: string;
  cacheControl: string;
  /** An immutable object is written only where nothing is: an existing one must be the same bytes. */
  immutable: boolean;
}

/** The uploads that publish `added` (new releases, what enriched listings gain, and previews files) and then the index in `indexFile`. */
export function uploadPlan(added: { files: StagedRelease['files'] }[], indexFile: string): Upload[] {
  const seen = new Set<string>();
  const objects: Upload[] = [];
  for (const s of added)
    for (const f of s.files) {
      if (seen.has(f.key)) continue;
      seen.add(f.key);
      objects.push({ ...f, cacheControl: IMMUTABLE_CACHE, immutable: true });
    }
  objects.push({ key: INDEX_KEY, file: indexFile, sha256: sha256(readFileSync(indexFile)), contentType: 'application/json', cacheControl: INDEX_CACHE, immutable: false });
  return objects;
}

/** Write the signed index, the previews files it names for the first time (separatePreviews) and the upload plan into `out`. */
export function writeOutput(
  out: string,
  signed: string,
  added: { files: StagedRelease['files'] }[],
  previews: PreviewsFile[] = []
): { indexFile: string; planFile: string; plan: Upload[] } {
  mkdirSync(join(out, 'previews'), { recursive: true });
  const indexFile = join(out, INDEX_KEY);
  writeFileSync(indexFile, signed);
  const lists = previews.map(({ key, sha256: sha, bytes }) => {
    const file = join(out, key);
    writeFileSync(file, bytes);
    return { key, file, sha256: sha, contentType: 'application/json' };
  });
  const plan = uploadPlan([...added, { files: lists }], indexFile);
  const planFile = join(out, 'uploads.json');
  writeFileSync(planFile, JSON.stringify(plan, null, 2) + '\n');
  return { indexFile, planFile, plan };
}
