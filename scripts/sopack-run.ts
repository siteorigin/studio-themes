/**
 * `npm run sopack`, after scripts/sopack.ts has taken the release key out of the environment: see that file for what it
 * does and how it is run.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { AuthoredPack, PackManifest } from '@catalogue/pack';
import { PUBLISHED_THEMES } from '../themes/index';
import { stageRelease } from '../shared/build';
import { packOf, releaseFailure } from '../shared/release';
import { releaseProblems, siteThemeProblems } from '../shared/builder-requirements';
import { checkedManifests, difference, signedRelease, signingKey, type Packed, type SigningKey } from '../shared/sopack';
import { themeAttestations } from '../shared/static-html';
import { copyReport, copyReviewProblems, readCopyReview } from '../shared/copy-check';
import { CAPTURES_INDEX, COVERS_INDEX } from '@builder-scripts/packs/previews';
import { offersProblem, releaseCovers, releaseOffers, releaseRenders } from '../shared/release-offers';
import { atCommitTime } from '../shared/commit-time';
import { releaseKitHealthProblems } from '../shared/kit-health';
import { buildKitWebsites } from '../shared/kit-websites';
import { takeReleaseKey } from './sopack-key';

const keyFromEnv = takeReleaseKey();

const root = process.cwd();
const git = (...a: string[]) => {
  try {
    return execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};
const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const value = args[i + 1];
  if (value === undefined || value === '' || value.startsWith('--')) throw new Error(`--${name} needs a value.`);
  return value;
};
const flag = (name: string) => args.includes(`--${name}`);
// Anything else is a mistake, not something to ignore.
const FLAGS = ['build-only', 'sign-only', 'reproducible', 'require-production'];
const OPTIONS = ['only', 'key-file', 'key-id'];
for (let i = 0; i < args.length; i++) {
  const name = args[i].replace(/^--/, '');
  if (OPTIONS.includes(name)) i++;
  else if (!FLAGS.includes(name) || !args[i].startsWith('--')) throw new Error(`Unknown argument ${args[i]}: see scripts/sopack.ts.`);
}
const only = opt('only');
const buildOnly = flag('build-only');
const signOnly = flag('sign-only');
const reproducible = flag('reproducible');
if (buildOnly && signOnly) throw new Error('Pass --build-only or --sign-only, not both.');
const work = join(root, '.tmp', 'sopack');
// Fixed folders, as `npm run build` writes dist/packs/: each theme's folder in them is replaced whole.
const out = join(root, 'dist', 'sopack');
const github = !!process.env.GITHUB_ACTIONS;
const requireProduction = flag('require-production');

// `--only` names one theme, or several separated by commas (the Sopack workflow signs the themes it built that way).
const onlyIds = only?.split(',').map((id) => id.trim()).filter(Boolean);
if (only !== undefined && !onlyIds?.length) throw new Error('--only names no theme.');
const unknown = onlyIds?.filter((id) => !PUBLISHED_THEMES.some((t) => t.id === id)) ?? [];
if (unknown.length) throw new Error(`No published theme has the ID ${unknown.map((id) => `"${id}"`).join(', ')} (PUBLISHED_THEMES, themes/index.ts).`);
const themes: AuthoredPack[] = PUBLISHED_THEMES.filter((t) => !onlyIds || onlyIds.includes(t.id));
// Foundation is always published, so a run that would pack nothing is a mistake, never a success.
if (!themes.length) throw new Error('No theme is published (PUBLISHED_THEMES in themes/index.ts is empty): there is nothing to pack.');

// The key is settled before anything is built, so a key that is set up wrong fails at once.
const key: SigningKey | null = buildOnly
  ? null
  : signingKey({ privateKeyPem: opt('key-file') ? readFileSync(opt('key-file')!, 'utf8') : keyFromEnv, keyId: opt('key-id'), requireProduction });
if (key && !key.production) {
  const say = `Signed with this repository's test key (${key.keyId}), not SiteOrigin's release key: the output is not publishable.`;
  console.warn(github ? `::warning title=Test key::${say}` : `⚠ ${say}`);
}

/** The components `theme` attests for plain HTML and the reviewed baseline they must match: both committed beside it (shared/static-html.ts). */
const attestationsOf = (theme: AuthoredPack) => themeAttestations(theme.id, root);

/** What the build step leaves for the signing step, in `.tmp/sopack/<id>/build.json`. */
interface Built {
  id: string;
  name: string;
  version: string;
  /** How many times the release was built: once, or twice to compare (`pass-<n>/<id>/`). */
  passes: number;
  /** Each pass's manifest digest, as it was built: what is signed must still be it. */
  digests: string[];
  /** What it was built from, which the signing step must still be at. */
  source: Source;
}

interface Source {
  commit: string | null;
  dirty: boolean;
  builder: string | null;
}

const source = (): Source => ({ commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain') !== '', builder: git('-C', 'studio', 'rev-parse', 'HEAD') });
const passDir = (dir: string, n: number, id: string) => join(dir, `pass-${n}`, id);
/**
 * Where the first pass writes the covers and full-length captures of the theme's kit pages, beside the release and
 * never in it (`covers.json` and `covers/`, `captures.json` and `captures/`). They are drawn once: the second pass
 * compares the archive, which holds none of them.
 */
const picturesDir = (dir: string) => join(dir, 'pass-1-pictures');

/** Build `theme`'s release (twice, with `--reproducible`) into `.tmp/sopack/<id>/`. */
async function build(theme: AuthoredPack): Promise<void> {
  // What Studio's own release build checks, the components and layouts it asks a site's theme for, and the copy its
  // components declare for a Copy Editor (checked again on what is signed).
  const dir = join(work, theme.id);
  // An earlier build is gone before anything else, so a build that fails leaves nothing behind to sign.
  rmSync(dir, { recursive: true, force: true });
  const copy = copyReviewProblems(copyReport(theme.id, packOf(theme, root).pack.components, readCopyReview(theme.id, root)));
  const problems = [...(await releaseProblems(theme, root)), ...(await siteThemeProblems(theme)), ...copy];
  if (problems.length) throw new Error(`not ready to publish:\n    ${problems.join('\n    ')}`);
  const from = source();
  const passes = reproducible ? 2 : 1;
  const { declared } = attestationsOf(theme);
  const { first, digests } = await atCommitTime(root, async () => {
    let first: Awaited<ReturnType<typeof stageRelease>> | undefined;
    const digests: string[] = [];
    for (let n = 1; n <= passes; n++) {
      // Each pass draws every thumbnail afresh: a cached one would hide a renderer that draws differently each time.
      const drawing = { require: true, cache: join(dir, `pass-${n}-previews`), ...(n === 1 ? { pictures: picturesDir(dir) } : {}) };
      const staged = await stageRelease(theme, root, passDir(dir, n, theme.id), drawing, declared);
      first ??= staged;
      digests.push(staged.digest);
      console.log(`  ${theme.id} pass ${n}: ${staged.previews} previews${n === 1 ? `, ${staged.covers} covers, ${staged.captures} full-length captures` : ''}, digest ${staged.digest.slice(0, 12)}`);
    }
    return { first: first!, digests };
  });
  // A new site from each of its kits, made from the release just staged as the app loads it, starts with no error in
  // Studio's Project health, and no warning about its headings or layout: nothing is recorded as built, so nothing is
  // signed, while one does.
  const health = await releaseKitHealthProblems(passDir(dir, 1, theme.id), dirname(passDir(dir, 1, theme.id)));
  if (health.length) throw new Error(`a new site from its kits starts with problems in Project health:\n    ${health.join('\n    ')}`);
  const { pack } = first.release;
  const built: Built = { id: pack.id, name: pack.name, version: pack.version, passes, digests, source: from };
  // Each of its kits built as the production website Studio's Export files builds, from the release just staged:
  // nothing is recorded as built, so nothing is signed, while one does not build (#233). Outside `.tmp/sopack/`,
  // which a release run uploads whole.
  await atCommitTime(root, () => buildKitWebsites(first.release, { work: join(root, '.tmp', 'kit-websites', `sopack-${theme.id}`), root, log: console.log }));
  writeFileSync(join(dir, 'build.json'), JSON.stringify(built, null, 2) + '\n');
}

/** Sign, pack and install-check what `build` left for `theme`, and write its output folder. */
async function sign(theme: AuthoredPack, key: SigningKey): Promise<string> {
  const dir = join(work, theme.id);
  if (!existsSync(join(dir, 'build.json'))) throw new Error(`nothing built in ${dir}: run --build-only first.`);
  const built = JSON.parse(readFileSync(join(dir, 'build.json'), 'utf8')) as Built;
  if (built.id !== theme.id || (built.passes !== 1 && built.passes !== 2) || built.digests?.length !== built.passes) throw new Error(`${dir}/build.json is not a build of ${theme.id}: build it again.`);
  // The release is signed for what it was built from, which must be what is checked out now; with the release key, a
  // commit with no changes on top.
  const now = source();
  const at = (s: Source) => `${s.commit ?? 'an unknown commit'}${s.dirty ? ' with changes' : ''} (builder ${s.builder ?? 'unknown'})`;
  if (built.source.commit !== now.commit || built.source.builder !== now.builder || built.source.dirty !== now.dirty)
    throw new Error(`it was built from ${at(built.source)}, and this is ${at(now)}: build it again here.`);
  if (key.production && (now.dirty || !now.commit)) throw new Error(`the release key signs only a clean commit, and this is ${at(now)}.`);
  if (reproducible && built.passes < 2) throw new Error('it was built once, so there is nothing to compare: build it with --build-only --reproducible.');
  // Every pass is checked before any is signed: a release changed since it was built, one that attests components
  // for plain HTML other than the reviewed baseline in this checkout, or one that declares copy its components do not
  // show only as copy and this checkout has not recorded as read, is never signed at all.
  const releases = built.digests.map((digest, i) => ({ dir: passDir(dir, i + 1, built.id), digest }));
  const manifests = await checkedManifests(releases, attestationsOf(theme), readCopyReview(theme.id, root));
  const packs: { packed: Packed; dir: string }[] = [];
  for (const [i, { dir: release }] of releases.entries()) {
    try {
      packs.push({ packed: await signedRelease(release, built.id, key, manifests[i], built.version), dir: release });
    } catch (e) {
      throw new Error(`pass ${i + 1}: ${(e as Error).message}`);
    }
  }
  if (packs.length === 2) {
    const differs = difference(packs[0], packs[1]);
    if (differs) throw new Error(`two builds of the same commit are not the same archive: ${differs}`);
  }
  const [{ packed }] = packs;
  // The manifest signed, as checkedManifests read it: what the archive holds, whatever is on disk.
  const manifest = JSON.parse(manifests[0].toString('utf8')) as PackManifest;
  const archive = `${built.id}-${built.version}.sopack`;
  // Written beside the output, and put in place whole only once every file is there.
  const stage = join(out, `.staging-${process.pid}`, built.id);
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  writeFileSync(join(stage, archive), packed.archive);
  writeFileSync(join(stage, `${archive}.sha256`), `${packed.sha256}  ${archive}\n`);
  // A release the catalogue could not list leaves nothing behind in the output folder.
  const record = await (async () => {
    // What the signed pack.json offers, and the covers and full-length captures the first pass drew beside the release,
    // each checked against Studio's list naming this release and copied out with it.
    const pictures = picturesDir(dir);
    const signed = releaseOffers(manifest);
    const named = { id: built.id, version: built.version, digest: packed.manifestDigest };
    const covers = releaseCovers(pictures, named, signed);
    const renders = releaseRenders(pictures, named, signed);
    // Only the lists and the files they list, as checked: nothing else in the folder goes out with the release.
    for (const [folder, list, files] of [['covers', COVERS_INDEX, covers], ['captures', CAPTURES_INDEX, renders]] as const) {
      mkdirSync(join(stage, folder), { recursive: true });
      // Every width of each picture: its full size and each of its smaller sizes.
      for (const f of files.flatMap((p) => [p, ...p.sizes])) copyFileSync(join(pictures, f.file), join(stage, f.file));
      copyFileSync(join(pictures, list), join(stage, list));
    }
    const offers = { ...signed, covers, renders };
    const record = {
      id: built.id,
      name: built.name,
      version: built.version,
      description: manifest.description,
      license: manifest.license,
      format: manifest.format,
      schemaVersion: manifest.schemaVersion,
      archive: { path: archive, bytes: packed.archive.length, sha256: packed.sha256 },
      manifestDigest: packed.manifestDigest,
      keyId: key.keyId,
      publishable: key.production,
      reproducible: packs.length === 2,
      source: built.source,
      offers
    };
    const refused = offersProblem(record);
    if (refused) throw new Error(`the catalogue could not list it: ${refused}`);
    return record;
  })().catch((e: unknown) => {
    rmSync(join(out, `.staging-${process.pid}`), { recursive: true, force: true });
    throw e;
  });
  writeFileSync(join(stage, 'release.json'), JSON.stringify(record, null, 2) + '\n');
  // The previous output is set aside, not removed, until the new one is in place.
  const dest = join(out, built.id);
  const aside = join(out, `.staging-${process.pid}`, `${built.id}.previous`);
  const had = existsSync(dest);
  if (had) renameSync(dest, aside);
  try {
    renameSync(stage, dest);
  } catch (e) {
    if (had) renameSync(aside, dest);
    throw e;
  }
  rmSync(join(out, `.staging-${process.pid}`), { recursive: true, force: true });
  return `${built.id} ${built.version}: ${basename(archive)}, ${packed.archive.length} bytes, sha256 ${packed.sha256.slice(0, 12)}, manifest ${packed.manifestDigest.slice(0, 12)}, signed with ${key.keyId}${key.production ? '' : ' (not publishable)'}${packs.length === 2 ? ', the same bytes built twice' : ''} → ${join(out, built.id)}`;
}

const failures: string[] = [];
const started = Date.now();
for (const theme of themes) {
  try {
    if (!signOnly) await build(theme);
    if (key) console.log(await sign(theme, key));
    else console.log(`${theme.id}: built into ${join(work, theme.id)}; sign it with --sign-only.`);
  } catch (e) {
    const failure = releaseFailure(theme, e);
    failures.push(failure);
    console.error(github ? `::error title=${theme.id} sopack::${failure.replace(/\n/g, '%0A')}` : `✗ ${failure}`);
  }
}
console.log(`${themes.length - failures.length} of ${themes.length} theme${themes.length === 1 ? '' : 's'} done in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
if (failures.length) process.exitCode = 1;
