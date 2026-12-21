/**
 * A digest of what a theme renders from: every file under `themes/<id>/` but its records (BRIEF.md and REVIEW.md
 * at its root, and any README.md), read from the working tree. A Markdown file a module loads is rendered, so it
 * counts. The showcase stamps it into the site it serves (`showcase-revision.json`), and a gate packet (shared/run-state-io.ts) refuses a preview whose stamp is not the
 * digest of the tree the author is being asked about, so a server left running from another revision can't stand in.
 *
 * Node built-ins only, so a hook can load it under plain `node`.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const REVISION_FILE = 'showcase-revision.json';

export interface ShowcaseStamp {
  theme: string;
  starter: string | null;
  /** The style variation the site is drawn in: the one asked for, else the kit's own; null when unvaried. */
  variation: string | null;
  tree: string;
  /** The code outside the theme that drew it: the pinned Studio and this repository's shared helpers. */
  renderer: string;
  /** The other themes the showcase's Mixed page draws from, if any. */
  mix: string[] | null;
  /** The site kits the theme registers, so a gate can ask for a preview of each. */
  kits: string[];
}

/** Whether a path under `themes/<id>/` is one of the theme's records, which nothing renders. */
export function isRecord(themeRelative: string): boolean {
  return themeRelative === 'BRIEF.md' || themeRelative === 'REVIEW.md' || /(^|\/)README\.md$/.test(themeRelative) || /(^|\/)\.DS_Store$/.test(themeRelative);
}

function walk(dir: string, rel: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(join(dir, entry.name), path, out);
    else if (entry.isFile() && !isRecord(path)) out.push(path);
  }
}

export function themeTreeDigest(root: string, theme: string): string {
  const dir = join(root, 'themes', theme);
  const files: string[] = [];
  walk(dir, '', files);
  const hash = createHash('sha256');
  for (const f of files.sort()) {
    hash.update(f);
    hash.update('\0');
    hash.update(readFileSync(join(dir, f)));
    hash.update('\0');
  }
  return hash.digest('hex');
}

/** The Studio submodule's checked-out commit, or nothing when there is no checkout or Git can't read it. */
export function studioHead(root: string): string | undefined {
  if (!existsSync(join(root, 'studio', '.git'))) return undefined;
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: join(root, 'studio'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, GIT_DIR: undefined, GIT_WORK_TREE: undefined } }).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** The files outside the theme that draw a showcase or kit preview of it: `shared/` and the showcase scripts. */
function rendererFiles(root: string): string[] {
  const files: string[] = [];
  if (existsSync(join(root, 'shared'))) {
    const inShared: string[] = [];
    walk(join(root, 'shared'), '', inShared);
    files.push(...inShared.map((f) => `shared/${f}`));
  }
  if (existsSync(join(root, 'scripts'))) {
    files.push(...readdirSync(join(root, 'scripts')).filter((f) => /^showcase[\w.-]*\.ts$/.test(f)).map((f) => `scripts/${f}`));
  }
  return files.sort();
}

/**
 * A digest of what renders a theme besides its own files: the Studio submodule's checked-out commit (its generator,
 * runtime and templates), every file under `shared/`, the showcase scripts, and the trees of the themes a Mixed page
 * draws from. A preview drawn before any of them moved no longer shows the theme as it renders now. Throws when the
 * Studio revision can't be read, so a digest never silently leaves the renderer out.
 */
export function rendererDigest(root: string, mix: string[] = []): string {
  const studio = studioHead(root);
  if (!studio) throw new Error("the Studio submodule's revision (studio/) can't be read: run npm run setup");
  const hash = createHash('sha256');
  hash.update(`studio ${studio}\0`);
  for (const f of rendererFiles(root)) {
    hash.update(f);
    hash.update('\0');
    hash.update(readFileSync(join(root, f)));
    hash.update('\0');
  }
  for (const theme of mixed(mix)) hash.update(`mix ${theme} ${existsSync(join(root, 'themes', theme)) ? themeTreeDigest(root, theme) : 'missing'}\0`);
  return hash.digest('hex');
}

/** The themes a Mixed page draws from: those named, and Foundation for its fixture, which renders Foundation's own. */
function mixed(mix: string[]): string[] {
  return [...new Set([...mix, ...(mix.includes('foundation-alt') ? ['foundation'] : [])])].sort();
}

/** When a file the renderer reads (see `rendererDigest`) last changed, in milliseconds since the epoch. */
export function rendererNewestChange(root: string, mix: string[] = []): number {
  let newest = 0;
  for (const f of rendererFiles(root)) newest = Math.max(newest, statSync(join(root, f)).mtimeMs);
  for (const theme of mixed(mix)) if (existsSync(join(root, 'themes', theme))) newest = Math.max(newest, newestChange(root, theme));
  return newest;
}

/**
 * When a file the theme renders from last changed (milliseconds since the epoch). A generator that started after this
 * read the tree it digests; one that started before may have loaded an older module, whatever the digest says now.
 */
export function newestChange(root: string, theme: string): number {
  const dir = join(root, 'themes', theme);
  const files: string[] = [];
  walk(dir, '', files);
  let newest = statSync(dir).mtimeMs;
  for (const f of files) newest = Math.max(newest, statSync(join(dir, f)).mtimeMs);
  return newest;
}
