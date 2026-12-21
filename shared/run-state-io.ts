/**
 * The `new-theme` run state on disk and in Git (#103): the state file, its lock, the step's Git range, and the gate
 * packet. `shared/run-state.ts` holds the table and the checks that need none of this.
 *
 * Everything lives under `.tmp/new-theme/` in the checkout: `active` names the one theme whose run this worktree holds,
 * `<id>/state.json` is its position, `<id>/packets/` the packets built from it. The run's own evidence sits beside them:
 * `<id>/pool.json` (the reference pool), `<id>/synthesis.json`, `<id>/previews.json` (the live previews' addresses) and
 * the page slices a synthesis names. Only this module writes the state, under one lock, by atomic rename.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  GATES,
  STEPS,
  briefSubstance,
  changedDecisions,
  changedTokenIds,
  changedUsageRules,
  checkPool,
  checkSynthesis,
  decisions,
  foundationChanges,
  gatePrerequisites,
  gateQuestion,
  mayChange,
  openBriefLines,
  openDecisions,
  roundFindings,
  section,
  slicePaths,
  type FoundationsSnapshot,
  type Gate,
  type PacketRecord,
  type Pool,
  type PreviewIdentity,
  type RunState,
  type SynthesisQuestion,
} from './run-state.ts';
import { REVISION_FILE, isRecord, rendererDigest, themeTreeDigest, type ShowcaseStamp } from './run-state-tree.ts';

/** Where a run keeps the evidence it writes and reads (pool, synthesis, previews, notes, packets): in the checkout. */
export const RUN_DIR = '.tmp/new-theme';

/** The worktree's own Git directory (`.git`, or where a linked worktree's `.git` file points). */
export function gitDirOf(root: string): string {
  const dotGit = join(root, '.git');
  try {
    if (statSync(dotGit).isDirectory()) return dotGit;
    const pointer = /^gitdir:\s*(.+)$/m.exec(readFileSync(dotGit, 'utf8'));
    if (pointer) return resolve(root, pointer[1].trim());
  } catch {
    // Not a checkout: fall through.
  }
  return dotGit;
}

/**
 * Where a run keeps what holds it (the marker naming the active theme, each theme's state, the lock): inside the
 * worktree's Git directory, out of reach of any command on the working tree (`rm -rf .tmp`, `git clean -x`,
 * `git stash --all`, a copy or move), so the hooks can't be switched off by tidying up.
 */
export const stateDir = (root: string) => join(gitDirOf(root), 'new-theme');

export function runPaths(root: string, theme: string) {
  const dir = join(root, RUN_DIR, theme);
  return {
    dir,
    state: join(stateDir(root), theme, 'state.json'),
    packets: join(dir, 'packets'),
    pool: join(dir, 'pool.json'),
    synthesis: join(dir, 'synthesis.json'),
    previews: join(dir, 'previews.json'),
    // Kept with the state, so clearing the evidence can't lose the pool Gate A1 approved.
    approvedPool: join(stateDir(root), theme, 'pool-approved.json'),
  };
}

export const activeFile = (root: string) => join(stateDir(root), 'active');

/** The theme whose run this checkout holds, or nothing: the fast path every hook takes first. */
export function activeTheme(root: string): string | undefined {
  try {
    return readFileSync(activeFile(root), 'utf8').trim() || undefined;
  } catch {
    return undefined;
  }
}

export function loadState(root: string, theme: string): RunState | undefined {
  const file = runPaths(root, theme).state;
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, 'utf8')) as RunState;
}

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * A lock whose owner has died is abandoned at once. One whose owner still runs is abandoned only after this long: a
 * holder only reads and writes the state (packets and previews are built outside the lock), so it never takes minutes.
 */
const LOCK_STALE_MS = 5 * 60_000;

function lockOwner(lock: string): string | undefined {
  try {
    return readFileSync(join(lock, 'owner'), 'utf8');
  } catch {
    return undefined;
  }
}

function abandoned(lock: string, owner: string | undefined): boolean {
  if (owner === undefined) {
    // A lock is published whole (below), so one without an owner is not this protocol's: treat it by age.
    try {
      return Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS;
    } catch {
      return false;
    }
  }
  const [pid, at] = owner.split(' ').map(Number);
  try {
    process.kill(pid, 0);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ESRCH') return true;
  }
  return Date.now() - at > LOCK_STALE_MS;
}

/**
 * Runs `fn` holding the checkout's run-state lock. The lock is a directory published whole by renaming a prepared one
 * (its owner's pid, time and a random token inside) into place, so it is never seen without an owner. An abandoned one
 * is reclaimed by renaming it aside and checking it was the one judged abandoned: a lock someone took in between is put
 * back. A holder removes the lock only while it is still its own.
 */
export function withLock<T>(root: string, fn: () => T): T {
  const base = stateDir(root);
  const lock = join(base, '.lock');
  mkdirSync(base, { recursive: true });
  const deadline = Date.now() + 10_000;
  const token = `${process.pid} ${Date.now()} ${Math.random().toString(36).slice(2)}`;
  const mine = join(base, `.lock-${process.pid}-${Math.random().toString(36).slice(2)}`);
  for (;;) {
    mkdirSync(mine, { recursive: true });
    writeFileSync(join(mine, 'owner'), token);
    try {
      renameSync(mine, lock);
      break;
    } catch {
      rmSync(mine, { recursive: true, force: true });
      const seen = lockOwner(lock);
      if (abandoned(lock, seen)) {
        const aside = `${lock}-abandoned-${process.pid}-${Math.random().toString(36).slice(2)}`;
        try {
          renameSync(lock, aside);
          if (lockOwner(aside) === seen) rmSync(aside, { recursive: true, force: true });
          else renameSync(aside, lock);
        } catch {
          // Another contender reclaimed it first, or took the lock again.
        }
      } else if (Date.now() > deadline) throw new Error(`The run-state lock ${lock} is held; try again.`);
      else {
        // For the tests that hold the lock: a mark that this process is waiting for it.
        if (process.env.RUN_STATE_TEST_WAITING) writeFileSync(process.env.RUN_STATE_TEST_WAITING, '');
        sleep(50);
      }
    }
  }
  try {
    return fn();
  } finally {
    // Renamed aside before it is removed: a lock emptied in place could take a contender's rename onto it.
    if (lockOwner(lock) === token) {
      const released = `${lock}-released-${process.pid}-${Math.random().toString(36).slice(2)}`;
      renameSync(lock, released);
      rmSync(released, { recursive: true, force: true });
    }
  }
}

/** Writes the state atomically. Call it inside `withLock`, after reading the state there. */
export function saveState(root: string, state: RunState): void {
  const file = runPaths(root, state.theme).state;
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n');
  renameSync(tmp, file);
}

/** Reads, changes and writes the state under the lock. */
export function updateState(root: string, theme: string, change: (state: RunState) => void): RunState {
  return withLock(root, () => {
    const state = loadState(root, theme);
    if (!state) throw new Error(`No run state for ${theme}.`);
    change(state);
    saveState(root, state);
    return state;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Git.

export function git(root: string, args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

export const headOf = (root: string) => git(root, ['rev-parse', 'HEAD']).trim();
export const branchOf = (root: string) => git(root, ['rev-parse', '--abbrev-ref', 'HEAD']).trim();

export function commitExists(root: string, commit: string): boolean {
  try {
    git(root, ['cat-file', '-e', `${commit}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

export function isAncestor(root: string, a: string, b: string): boolean {
  try {
    git(root, ['merge-base', '--is-ancestor', a, b]);
    return true;
  } catch {
    return false;
  }
}

/** Paths changed in the working tree and index, untracked files included, both sides of a rename. */
export function dirtyPaths(root: string): string[] {
  const out = git(root, ['status', '--porcelain=v1', '-z', '-uall']);
  const parts = out.split('\0').filter(Boolean);
  const paths: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const status = parts[i].slice(0, 2);
    paths.push(parts[i].slice(3));
    if (status.includes('R') || status.includes('C')) paths.push(parts[++i]);
  }
  return paths;
}

/**
 * Paths the branch changed since a commit, along its first-parent line, a change made then undone included. A merge
 * counts for what it resolved and for the commits it brought in that no remote base branch (`develop`, `main`,
 * `master`, or the remote's default) has: a topic's edits count whether or not it, or the run branch, was pushed, and a
 * merge of the base counts only for its resolutions.
 */
export function committedPathsSince(root: string, since: string): string[] {
  const names = (args: string[]) => git(root, args).split(/[\0\n]/).filter(Boolean);
  // The base branches on origin: a commit one of them has came from the base, not from the run. A fork's, a topic's or
  // any other remote's ref doesn't count, wherever the run branch is pushed.
  const bases = names(['for-each-ref', '--format=%(refname)', 'refs/remotes/origin']).filter((r) => /^refs\/remotes\/origin\/(develop|main|master|HEAD)$/.test(r));
  // A commit a base branch has came from the base (a fast-forward onto it included), not from the run.
  const paths = names(['log', '--first-parent', '--no-merges', '--format=', '--name-only', '-z', '--no-renames', `${since}..HEAD`, ...(bases.length ? ['--not', ...bases] : [])]);
  for (const merge of names(['log', '--first-parent', '--merges', '--format=%H', `${since}..HEAD`, ...(bases.length ? ['--not', ...bases] : [])])) {
    paths.push(...names(['diff-tree', '--cc', '--no-commit-id', '--name-only', '-z', '-r', merge]));
    paths.push(...names(['log', '--no-merges', '--format=', '--name-only', '-z', '--no-renames', `${merge}^1..${merge}`, '--not', ...bases]));
    // A merge inside what it brought in (a topic that merged the base) counts for what it resolved too.
    for (const inner of names(['log', '--merges', '--format=%H', `${merge}^1..${merge}`, '--not', ...bases])) {
      paths.push(...names(['diff-tree', '--cc', '--no-commit-id', '--name-only', '-z', '-r', inner]));
    }
  }
  return [...new Set(paths)];
}

/** Paths under the theme that it renders from, changed between two commits (its records, BRIEF.md, REVIEW.md and READMEs, aside). */
export function renderedChanges(root: string, theme: string, from: string, to = 'HEAD'): string[] {
  const prefix = `themes/${theme}/`;
  return git(root, ['diff', '--name-only', '-z', '--no-renames', from, to, '--', `themes/${theme}`])
    .split('\0')
    .filter((p) => p.startsWith(prefix) && !isRecord(p.slice(prefix.length)));
}

/** Why the checkout no longer stands where the run left it: another branch, or HEAD moved behind the step. */
export function positionProblems(root: string, state: RunState): string[] {
  const out: string[] = [];
  const branch = branchOf(root);
  if (branch !== state.branch) out.push(`the run is on ${state.branch}, not ${branch}`);
  // On the first-parent line, so the step's own commits are the ones the range checks walk.
  const line = git(root, ['rev-list', '--first-parent', 'HEAD']).split('\n');
  if (!line.includes(state.stepCommit)) out.push(`HEAD does not descend from ${state.stepCommit.slice(0, 7)}, where ${state.step} began, along its first parents`);
  return out;
}

/**
 * Whether the theme was scaffolded when the step began: read from that commit, so a step can't make itself eligible
 * for the theme's paths by adding the file that marks a scaffold.
 */
export function scaffoldedAt(root: string, state: RunState): boolean {
  if (state.step === 'scaffold') return true;
  try {
    git(root, ['cat-file', '-e', `${state.stepCommit}:themes/${state.theme}/index.ts`]);
    return true;
  } catch {
    return false;
  }
}

/**
 * The theme's effective base foundations (scripts/run-state-foundations.ts): at the working tree, or at `commit`, whose
 * theme and shared helpers are extracted under `.tmp/` and read with this checkout's packages. Throws with the reason
 * when the pack can't be read: a gate never counts foundations it couldn't resolve as unchanged.
 */
export function foundationsSnapshot(root: string, theme: string, commit?: string): FoundationsSnapshot {
  const tsx = join(root, 'node_modules', '.bin', 'tsx');
  if (!existsSync(tsx)) throw new Error('the foundations are read with tsx, which is not installed: run npm run setup');
  const checkout = commit ? join(root, '.tmp', 'run-state-foundations', `${commit.slice(0, 12)}-${process.pid}`) : root;
  try {
    if (commit) {
      // The theme and shared helpers as they were, and the lockfile that pinned the font packages then.
      rmSync(checkout, { recursive: true, force: true });
      mkdirSync(checkout, { recursive: true });
      const paths = [`themes/${theme}`, 'shared', ...(readAt(root, commit, 'package-lock.json') ? ['package-lock.json'] : [])];
      const tar = execFileSync('git', ['archive', '--format=tar', commit, '--', ...paths], { cwd: root, maxBuffer: 1024 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
      execFileSync('tar', ['-x', '-C', checkout], { input: tar, stdio: ['pipe', 'ignore', 'pipe'] });
    }
    const out = execFileSync(tsx, ['--tsconfig', join(root, 'tsconfig.json'), join(root, 'scripts', 'run-state-foundations.ts'), theme, checkout], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(out) as FoundationsSnapshot;
  } catch (e) {
    const err = e as { stderr?: string | Buffer; message: string };
    const lines = String(err.stderr ?? '').split('\n');
    const at = lines.findIndex((l) => /Error\b/.test(l));
    const why = at >= 0 ? lines.slice(at, at + 3).map((l) => l.trim()).filter(Boolean).join(' ') : err.message.split('\n')[0];
    throw new Error(`${theme}'s foundations can't be read${commit ? ` at ${commit.slice(0, 7)}` : ''}: ${why}`);
  } finally {
    if (checkout !== root) rmSync(checkout, { recursive: true, force: true });
  }
}

/**
 * Why each approved gate no longer holds what the author approved, by gate (#103). Gate A1: the brief outside its
 * Progress section differs from the one at the approved commit, or pool.json from the pool it approved. Gate A2: the
 * effective base foundations differ from the snapshot taken at approval, or a usage-map rule in REVIEW.md's Decisions
 * changed since. Missing evidence counts as a change, never as a pass. Only the gates named are checked, so the
 * foundations are resolved only when they are asked about. Read at HEAD (the records) and the working tree (the pack).
 */
export function approvalsMoved(
  root: string,
  state: RunState,
  gates: readonly Gate[] = GATES,
  current: () => FoundationsSnapshot = () => foundationsSnapshot(root, state.theme),
): Map<Gate, string[]> {
  const out = new Map<Gate, string[]>();
  const t = `themes/${state.theme}`;
  const a1 = state.approvals.A1;
  if (a1 && gates.includes('A1')) {
    const why: string[] = [];
    if (!commitExists(root, a1.commit)) why.push(`the brief Gate A1 approved (${a1.commit.slice(0, 7)}) can't be read`);
    else if (briefSubstance(readAt(root, a1.commit, `${t}/BRIEF.md`)) !== briefSubstance(readAt(root, 'HEAD', `${t}/BRIEF.md`))) {
      why.push('the brief changed outside its Progress section');
    }
    const pool = readIf(runPaths(root, state.theme).pool);
    // A missing pool is restored, not taken for a new one.
    if (a1.pool && pool === undefined) throw new Error(`pool.json is missing: restore the pool Gate A1 approved from ${runPaths(root, state.theme).approvedPool}`);
    if (a1.pool && pool !== undefined && sha256(pool) !== a1.pool) why.push('pool.json is not the reference pool it approved');
    if (why.length) out.set('A1', why);
  }
  const a2 = state.approvals.A2;
  if (a2 && gates.includes('A2')) {
    const why: string[] = [];
    if (!a2.foundations) why.push('no snapshot of the foundations it approved is recorded');
    else {
      const changed = foundationChanges(a2.foundations, current());
      if (changed.length) why.push(`the foundations changed: ${changed.join('; ')}`);
    }
    if (!commitExists(root, a2.commit)) why.push(`the usage map Gate A2 approved (${a2.commit.slice(0, 7)}) can't be read`);
    else {
      const rules = changedUsageRules(readAt(root, a2.commit, `${t}/REVIEW.md`), readAt(root, 'HEAD', `${t}/REVIEW.md`));
      if (rules.length) why.push(`usage-map rules changed: ${rules.join(', ')}`);
    }
    if (why.length) out.set('A2', why);
  }
  return out;
}

/** Every path changed since the step began, committed or not, that the step may not change. */
export function stepViolations(root: string, state: RunState): string[] {
  const scaffolded = scaffoldedAt(root, state);
  const paths = new Set([...committedPathsSince(root, state.stepCommit), ...dirtyPaths(root)]);
  return [...paths].flatMap((p) => {
    const r = mayChange({ theme: state.theme, step: state.step, scaffolded }, p);
    return r.ok ? [] : [r.reason!];
  });
}

export function readAt(root: string, commit: string, rel: string): string {
  try {
    return git(root, ['show', `${commit}:${rel}`]);
  } catch {
    return '';
  }
}

export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function readIf(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The gate packet.

export interface PacketInputs {
  digest: string;
  head: string;
  tree: string;
  pool?: Pool;
  /** The SHA-256 of the pool.json bytes the packet shows. */
  poolSha: string;
  synthesis?: { questions?: SynthesisQuestion[] };
  previews: { url: string }[];
  problems: string[];
}

/**
 * Everything the author is shown, hashed: the commit, the rendered tree, the records, the pool, the synthesis and its
 * slices, the preview addresses and the score. The process audit is given this digest and the packet's own digest adds
 * the audit, so a slice replaced at the same commit, or an audit of other inputs, never passes for this packet.
 */
export function packetInputs(root: string, state: RunState, gate: Gate): PacketInputs {
  const paths = runPaths(root, state.theme);
  const problems: string[] = [];
  const head = headOf(root);
  const tree = themeTreeDigest(root, state.theme);
  // Each file read once: what the packet shows and what its digest binds are the same bytes.
  const poolText = readIf(paths.pool);
  const synthesisText = readIf(paths.synthesis);
  const previewsText = readIf(paths.previews);
  const parse = <T>(text: string | undefined): T | undefined => {
    try {
      return text === undefined ? undefined : (JSON.parse(text) as T);
    } catch {
      return undefined;
    }
  };
  const pool = parse<Pool>(poolText);
  const synthesis = parse<{ questions?: SynthesisQuestion[] }>(synthesisText);
  if (synthesisText !== undefined && !synthesis) problems.push('synthesis.json is not valid JSON');
  if (poolText !== undefined && !pool) problems.push('pool.json is not valid JSON');
  const previewsRaw = parse<unknown>(previewsText);
  const previews = Array.isArray(previewsRaw) ? (previewsRaw as { url: string }[]).filter((p) => typeof p?.url === 'string') : [];
  const slices: Record<string, string> = {};
  for (const rel of slicePaths(synthesis)) {
    const file = join(root, rel);
    if (!existsSync(file)) problems.push(`the slice ${rel} does not exist`);
    else slices[rel] = sha256(readFileSync(file));
  }
  const t = join(root, 'themes', state.theme);
  const digest = sha256(
    JSON.stringify({
      theme: state.theme,
      gate,
      round: state.round,
      head,
      tree,
      brief: sha256(readIf(join(t, 'BRIEF.md')) ?? ''),
      review: sha256(readIf(join(t, 'REVIEW.md')) ?? ''),
      pool: sha256(poolText ?? ''),
      synthesis: sha256(synthesisText ?? ''),
      previews: sha256(previewsText ?? ''),
      slices,
      score: state.score ?? null,
    }),
  );
  return { digest, head, tree, pool, poolSha: sha256(poolText ?? ''), synthesis, previews, problems };
}

export async function fetchStamp(url: string, timeoutMs = 4000): Promise<ShowcaseStamp | string> {
  try {
    const page = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'manual' });
    if (page.status < 200 || page.status > 299) return `${url} answers ${page.status}`;
    await page.arrayBuffer();
    const stampUrl = new URL(`/${REVISION_FILE}`, url).toString();
    const res = await fetch(stampUrl, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' });
    if (!res.ok) return `${url} serves no ${REVISION_FILE}: start it with \`npm run showcase\``;
    const stamp = (await res.json()) as ShowcaseStamp;
    return stamp;
  } catch (e) {
    return `${url} does not answer (${(e as Error).message})`;
  }
}

/**
 * Whether each preview answers and serves this tree and, when the packet recorded them, the same site it served then.
 * At Gate B the showcase and every kit the theme registers (as the stamps report them) need one.
 */
export async function checkPreviews(
  root: string,
  state: RunState,
  gate: Gate,
  inputs: PacketInputs,
  expected?: PreviewIdentity[],
): Promise<{ failures: string[]; lines: string[]; identities: PreviewIdentity[] }> {
  const failures: string[] = [];
  const lines: string[] = [];
  const identities: PreviewIdentity[] = [];
  if (gate === 'A1') return { failures, lines, identities };
  if (!inputs.previews.length) failures.push(`previews.json lists no live preview; Gate ${gate} shows the real pages`);
  const served = new Set<string>();
  const kits = new Set<string>();
  // The renderer as this checkout has it: one whose Studio revision can't be read stands for nothing.
  const renderers = new Map<string, string | Error>();
  const renderer = (mix: string[]) => {
    const key = mix.join(',');
    if (!renderers.has(key)) {
      try {
        renderers.set(key, rendererDigest(root, mix));
      } catch (e) {
        renderers.set(key, e as Error);
      }
    }
    return renderers.get(key)!;
  };
  for (const p of inputs.previews) {
    const stamp = await fetchStamp(p.url);
    if (typeof stamp === 'string') {
      failures.push(stamp);
      continue;
    }
    const id: PreviewIdentity = { url: p.url, starter: stamp.starter ?? null, variation: stamp.variation ?? null, mix: stamp.mix?.length ? stamp.mix : null };
    identities.push(id);
    const was = expected?.find((e) => e.url === p.url);
    if (stamp.theme !== state.theme) failures.push(`${p.url} serves ${stamp.theme}, not ${state.theme}`);
    else if (stamp.tree !== inputs.tree) failures.push(`${p.url} serves another revision of ${state.theme}: rebuild it or run it with --watch`);
    else if (renderer(stamp.mix ?? []) instanceof Error) failures.push(`${p.url} can't be checked: ${(renderer(stamp.mix ?? []) as Error).message}`);
    else if (stamp.renderer !== renderer(stamp.mix ?? [])) failures.push(`${p.url} was drawn by another Studio or shared helpers than this checkout has: restart it`);
    else if (expected && (!was || JSON.stringify(was) !== JSON.stringify(id))) failures.push(`${p.url} serves another site than the packet showed`);
    else served.add(id.starter ?? 'showcase');
    for (const k of stamp.kits ?? []) kits.add(k);
    lines.push(`- ${p.url}: ${id.starter ? `kit ${id.starter}` : 'the showcase'}${id.variation ? `, ${id.variation}` : ''}`);
  }
  if (gate === 'B') {
    if (inputs.previews.length && !kits.size) failures.push('the previews report no site kit: Gate B shows every kit');
    for (const want of ['showcase', ...[...kits].sort()]) {
      if (!served.has(want)) failures.push(`no live preview of ${want === 'showcase' ? 'the showcase' : `kit ${want}`} at this revision`);
    }
  }
  return { failures, lines, identities };
}

function scoreProblems(root: string, state: RunState, gate: Gate): string[] {
  if (gate === 'A1') return [];
  const s = state.score;
  if (!s) return [`no design-loop score is recorded (\`npm run run-state -- score ${state.theme} <value> --commit <sha> --surface ${gate === 'B' ? 'theme' : 'foundations'}\`)`];
  if (gate === 'B' && s.surface !== 'theme') return ['Gate B needs the whole theme scored, not its foundations'];
  if (!commitExists(root, s.commit) || !isAncestor(root, s.commit, 'HEAD')) return [`the score's commit ${s.commit.slice(0, 7)} is not in this branch`];
  const since = renderedChanges(root, state.theme, s.commit);
  if (since.length) return [`the theme changed after the score's commit ${s.commit.slice(0, 7)} (${since.slice(0, 3).join(', ')}${since.length > 3 ? ', …' : ''}): re-score it`];
  return [];
}

export interface BuiltPacket {
  markdown: string;
  record: PacketRecord;
  file: string;
}

/** Builds the packet for the current gate at HEAD and checks it. Writes nothing but the packet file. */
export async function buildPacket(root: string, state: RunState): Promise<BuiltPacket> {
  const gate = STEPS[state.step].gate;
  if (!gate) throw new Error(`${state.theme} is at ${state.step}, not a gate.`);
  const theme = state.theme;
  const t = `themes/${theme}`;
  const inputs = packetInputs(root, state, gate);
  const failures = [...inputs.problems, ...gatePrerequisites(state, gate)];

  failures.push(...positionProblems(root, state));
  const dirty = dirtyPaths(root);
  if (dirty.length) failures.push(`uncommitted changes (${dirty.slice(0, 3).join(', ')}${dirty.length > 3 ? ', …' : ''}): a gate shows committed work`);
  failures.push(...stepViolations(root, state));

  const review = readIf(join(root, t, 'REVIEW.md')) ?? '';
  const brief = readIf(join(root, t, 'BRIEF.md'));
  if (!brief) failures.push(`${t}/BRIEF.md does not exist`);
  for (const o of [...openDecisions(review, `${t}/REVIEW.md`), ...openBriefLines(brief ?? '', `${t}/BRIEF.md`)]) {
    failures.push(`${o.file}:${o.line}${o.id ? ` ${o.id}` : ''} leaves a value open (${o.what}): settle it by synthesis or the brief, with the reason`);
  }

  // Changes since the last approval of this gate, first: from the run's start when that revision can't be read.
  const approvedAt = state.approvals[gate]?.commit;
  const base = [approvedAt, state.startCommit].find((c): c is string => !!c && commitExists(root, c));
  const changedFiles = base ? git(root, ['diff', '--name-status', base, 'HEAD', '--', t]).trim() : '';
  const dec = changedDecisions(base ? readAt(root, base, `${t}/REVIEW.md`) : '', review);
  // An earlier gate whose approval no longer holds comes first: `next` takes the run back to it, with no answer.
  let snapshot: FoundationsSnapshot | undefined;
  const current = () => (snapshot ??= foundationsSnapshot(root, theme));
  try {
    for (const [g, why] of approvalsMoved(root, state, GATES.slice(0, GATES.indexOf(gate)), current)) {
      failures.push(`Gate ${g}'s approval no longer holds (${why.join('; ')}): \`npm run run-state -- next ${theme}\` takes the run back through Gate ${g}`);
    }
  } catch (e) {
    failures.push((e as Error).message);
  }
  const a2 = state.approvals.A2;
  const foundationLines: string[] = [];
  if (gate === 'A2' && a2?.foundations) {
    // Once Gate A2 has approved the foundations, every token whose resolved value changes has a Decisions row, changed
    // since, that names it: a value is settled in the usage map first, then applied.
    try {
      const now = current();
      const before = decisions(readAt(root, a2.commit, `${t}/REVIEW.md`));
      const touched = [...decisions(review).values()].filter((d) => before.get(d.id)?.row !== d.row).map((d) => d.row);
      const unexplained = changedTokenIds(a2.foundations, now).filter((id) => !touched.some((row) => row.includes(id)));
      if (unexplained.length) {
        failures.push(`tokens ${unexplained.join(', ')} changed since Gate A2 with no Decisions row changed that names ${unexplained.length > 1 ? 'them' : 'it'}: a value is settled in the usage map first`);
      }
      const changed = foundationChanges(a2.foundations, now);
      const rules = changedUsageRules(readAt(root, a2.commit, `${t}/REVIEW.md`), review);
      foundationLines.push(`Foundations changed: ${changed.join('; ') || 'none'}. Usage-map rules changed: ${rules.join(', ') || 'none'}.`, '');
    } catch (e) {
      failures.push((e as Error).message);
    }
  }

  if (gate === 'A1') {
    if (!inputs.pool) failures.push(`no reference pool (.tmp/new-theme/${theme}/pool.json): build it from the brief (owner-review.md, step 4)`);
    else failures.push(...checkPool(inputs.pool));
  } else {
    if (!decisions(review).size) failures.push(`${t}/REVIEW.md has no Decisions: the usage map comes before Gate A2`);
    const approvedPool = state.approvals.A1?.pool;
    if (!approvedPool) failures.push('no reference pool was approved at Gate A1');
    // A changed pool reopens Gate A1 (above); a missing one is restored.
    else if (!inputs.pool) failures.push(`pool.json is missing: restore it from ${runPaths(root, theme).approvedPool}`);
    if (inputs.synthesis) failures.push(...checkSynthesis(inputs.synthesis, inputs.pool, state.round));
  }
  failures.push(...scoreProblems(root, state, gate));

  let findingRows: string[] = [];
  if (state.round > 0 && review) {
    const r = roundFindings(review, state.round);
    if (!r.findings?.length) failures.push(`${t}/REVIEW.md has no Findings for round ${state.round}`);
    const block = section(review, new RegExp(`^##\\s+Round\\s+${state.round}\\b`));
    const sub = block && section(block.lines.join('\n'), /^###\s+Findings\b/);
    findingRows = sub ? sub.lines.slice(1).filter((l) => l.trim()) : [];
  }

  const previews = await checkPreviews(root, state, gate, inputs);
  failures.push(...previews.failures);

  if (!state.audit) failures.push(`no process audit for this packet (references/codex.md, "Process audit"; give it inputs ${inputs.digest})`);
  else if (state.audit.inputs !== inputs.digest) failures.push(`the process audit read other inputs (${state.audit.inputs.slice(0, 12)}); audit this packet's (${inputs.digest})`);
  else if (state.audit.verdict !== 'pass') failures.push('the process audit failed: a process failure blocks the gate');

  // The question names everything the author is shown, not only the inputs: the audit read and the sites served.
  const evidence = sha256(JSON.stringify({ inputs: inputs.digest, audit: state.audit?.report ?? null, previews: previews.identities }));
  const question = gateQuestion(theme, gate, state.round, evidence);
  const md: string[] = [`# Gate ${gate}: ${theme}, round ${state.round}`, '', `Commit ${inputs.head}. Inputs ${inputs.digest}.`, ''];
  md.push('## Changes since the last approval', '');
  md.push(
    state.approvals[gate] && base === approvedAt
      ? `Since Gate ${gate} was approved at ${state.approvals[gate]!.commit.slice(0, 7)} (${state.approvals[gate]!.provenance}, ${state.approvals[gate]!.at}).`
      : `${approvedAt ? `The revision Gate ${gate} approved (${approvedAt.slice(0, 7)}) can't be read` : `Gate ${gate} has not been approved before`}; ${base ? `compared with ${base.slice(0, 7)}, where the run began` : 'no earlier revision can be read to compare with'}.`,
  );
  md.push('', `Decisions added: ${dec.added.join(', ') || 'none'}. Changed: ${dec.changed.join(', ') || 'none'}. Removed: ${dec.removed.join(', ') || 'none'}.`, '');
  md.push(...foundationLines);
  md.push(changedFiles ? ['```text', changedFiles, '```'].join('\n') : 'No file under the theme changed.', '');
  if (gate === 'A1') {
    md.push('## The brief', '', `${t}/BRIEF.md at ${inputs.head.slice(0, 7)}.`, '');
    md.push('## The reference pool', '');
    if (inputs.pool) {
      md.push(`Traits: ${inputs.pool.traits.map((x) => `${x.id} (${x.text})`).join('; ')}.`, '');
      md.push('| Site | Use | Fit | Why |', '| --- | --- | --- | --- |');
      for (const s of inputs.pool.sites) {
        const fit = Object.values(s.scores ?? {}).reduce((a, b) => a + b, 0);
        md.push(`| ${s.name} (${s.url}) | ${s.use} | ${fit} of ${inputs.pool.traits.length * 2} | ${s.why} |`);
      }
      md.push('');
    }
  } else {
    md.push('## Live previews', '', ...(previews.lines.length ? previews.lines : ['None.']), '');
    md.push('## Score', '');
    md.push(state.score ? `${state.score.value} for the ${state.score.surface}, scored at ${state.score.commit.slice(0, 7)} (${state.score.at}).` : 'None.', '');
  }
  if (state.round > 0) md.push(`## Findings, round ${state.round}`, '', ...(findingRows.length ? findingRows : ['None.']), '');
  const candidates = (inputs.synthesis?.questions ?? []).filter((q) => q.round === state.round && q.candidates?.length);
  if (candidates.length) {
    md.push('## Candidates', '', 'Each value is settled; the others are shown beside it at 1280 and 390.', '');
    for (const q of candidates) {
      md.push(`- ${q.id} (${q.decision}, ${q.role}): ${q.range}`);
      for (const c of q.candidates!) md.push(`  - ${c.settled ? 'settled' : 'beside it'}: ${c.value} (${Object.entries(c.slices).map(([w, p]) => `${w}: ${p}`).join(', ')})`);
    }
    md.push('');
  }
  md.push('## Process audit', '', state.audit ? `${state.audit.verdict}, on inputs ${state.audit.inputs.slice(0, 12)} (report ${state.audit.report.slice(0, 12)}).` : 'None.', '');
  md.push('## The question', '', question, '', 'Approve, Change or Stop here. Anything typed is kept as Change notes.', '');
  if (failures.length) md.push('## Not ready', '', ...failures.map((f) => `- ${f}`), '');
  const markdown = md.join('\n');
  const digest = sha256(markdown);
  const file = join(runPaths(root, theme).packets, `${gate}-r${state.round}-${inputs.digest.slice(0, 12)}.md`);
  return {
    markdown,
    file,
    record: {
      gate,
      round: state.round,
      head: inputs.head,
      inputs: inputs.digest,
      digest,
      question,
      audit: state.audit?.report,
      previews: previews.identities,
      ok: failures.length === 0,
      failures,
      at: new Date().toISOString(),
    },
  };
}

/**
 * Why the recorded packet no longer describes what the author would see: HEAD, the tree or any evidence moved since it
 * was built. Checked before the question is asked, when its answer arrives, and when `next` consumes it. No network.
 */
/** What the author reads is the packet recorded: the file's bytes hash to its digest. */
export function packetFileProblems(root: string, theme: string, p: PacketRecord): string[] {
  const file = join(runPaths(root, theme).packets, `${p.gate}-r${p.round}-${p.inputs.slice(0, 12)}.md`);
  let bytes: Buffer;
  try {
    bytes = readFileSync(file);
  } catch {
    return [`${file} is missing: build the packet again`];
  }
  return sha256(bytes) === p.digest ? [] : [`${file} is not the packet recorded: build it again`];
}

export function packetStale(root: string, state: RunState): string[] {
  const gate = STEPS[state.step].gate;
  const p = state.packet;
  if (!gate) return [`${state.step} is not a gate`];
  if (!p || p.gate !== gate || p.round !== state.round) return [`no packet is built for Gate ${gate}, round ${state.round}`];
  if (!p.ok) return [`the packet fails: ${p.failures.slice(0, 3).join('; ')}`];
  const now = packetInputs(root, state, gate);
  const out: string[] = [...positionProblems(root, state)];
  if (!state.audit || state.audit.report !== p.audit || state.audit.inputs !== p.inputs || state.audit.verdict !== 'pass') {
    out.push('the process audit changed after the packet was built');
  }
  out.push(...packetFileProblems(root, state.theme, p));
  if (now.head !== p.head) out.push(`HEAD moved from ${p.head.slice(0, 7)} to ${now.head.slice(0, 7)} after the packet was built`);
  else if (now.digest !== p.inputs) out.push('the packet inputs changed after it was built');
  const dirty = dirtyPaths(root);
  if (dirty.length) out.push(`uncommitted changes (${dirty.slice(0, 3).join(', ')})`);
  if (out.length) out.push(`rebuild it: npm run run-state -- packet ${state.theme}`);
  return out;
}

export function writePacket(built: BuiltPacket): void {
  mkdirSync(join(built.file, '..'), { recursive: true });
  writeFileSync(built.file, built.markdown);
}
