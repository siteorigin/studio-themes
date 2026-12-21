/**
 * A theme's effective base foundations, for a `new-theme` run's Gate A2 (#103): its tokens, contrast pairs, base CSS,
 * fonts and default motion, read from the pack the theme exports, the way the release reads them, so a value imported
 * from another module, set in `pack.ts` or held in a constant counts as what it is. Kit content, style variations and
 * the rest of the pack are left out. Prints the snapshot as JSON; `shared/run-state-io.ts` runs it.
 *
 *   tsx --tsconfig tsconfig.json scripts/run-state-foundations.ts <id> [<checkout>]
 *
 * `<checkout>` is where the theme's files are read from (an older revision extracted for adoption); the packages its
 * fonts come from are this checkout's.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AuthoredPack } from '@catalogue/pack';
import { buildFont } from '@builder/main/packs/build';
import { canonical, type FoundationsSnapshot } from '../shared/run-state.ts';

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');

type Foundations = Partial<Pick<AuthoredPack, 'tokens' | 'contrastPairs' | 'baseCss' | 'fonts' | 'defaults'>>;

/** The package a module path names: `@scope/name` or `name`. */
const packageOf = (spec: string) => spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');

/**
 * The snapshot of a pack's foundations. Fonts are built from the packages installed under `root`, and each also carries
 * its packages' entries in `lock` (a `package-lock.json`'s `packages`), so a revision read from an older commit with
 * today's packages still differs where the font packages it pinned did.
 */
export function foundationsOf(pack: Foundations, root: string, lock: Record<string, unknown> = {}): FoundationsSnapshot {
  const fonts: Record<string, string> = {};
  for (const source of pack.fonts ?? []) {
    const { font, files } = buildFont(source, root);
    const bytes = Object.fromEntries([...files].map(([rel, abs]) => [rel, sha256(readFileSync(abs))]));
    const specs = [source.css, source.italicCss, source.noticeFile].filter((x): x is string => !!x);
    // A package's bytes as the lockfile pins them: its integrity, else its version and source; nothing else of the entry.
    const pin = (entry: unknown) => {
      const e = (entry ?? {}) as { integrity?: string; version?: string; resolved?: string };
      return e.integrity ?? (e.version || e.resolved ? `${e.version ?? ''} ${e.resolved ?? ''}` : null);
    };
    const pins = Object.fromEntries([...new Set(specs.map(packageOf))].map((p) => [p, pin(lock[`node_modules/${p}`])]));
    fonts[source.name] = sha256(canonical({ font, bytes, pins }));
  }
  return {
    tokens: Object.fromEntries((pack.tokens ?? []).map((t) => [t.id, canonical(t)])),
    contrast: sha256(canonical(pack.contrastPairs ?? [])),
    baseCss: sha256(pack.baseCss ?? ''),
    fonts,
    motion: canonical(pack.defaults?.motion ?? null),
  };
}

/** The pack `themes/<id>/index.ts` exports: the export whose `id` is the theme's. */
export async function themePack(checkout: string, id: string): Promise<Foundations> {
  const mod = (await import(pathToFileURL(join(checkout, 'themes', id, 'index.ts')).href)) as Record<string, unknown>;
  const pack = Object.values(mod).find((v) => !!v && typeof v === 'object' && (v as { id?: unknown }).id === id);
  if (!pack) throw new Error(`themes/${id}/index.ts exports no pack with the id "${id}"`);
  return pack as Foundations;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [id, checkout = process.cwd()] = process.argv.slice(2);
  if (!id) throw new Error('Name the theme.');
  const lockFile = join(resolve(checkout), 'package-lock.json');
  const lock = existsSync(lockFile) ? ((JSON.parse(readFileSync(lockFile, 'utf8')) as { packages?: Record<string, unknown> }).packages ?? {}) : {};
  void themePack(resolve(checkout), id).then((pack) => process.stdout.write(JSON.stringify(foundationsOf(pack, process.cwd(), lock)) + '\n'));
}
