/**
 * The `new-theme` run's position, held in code (#103). A run moves from step to step only through
 * `npm run run-state -- next`, which refuses a move this table does not list or whose exit checks fail, and the hooks
 * in `.claude/settings.json` refuse an edit outside what the current step may change and a question to the author
 * anywhere but a gate whose packet passes.
 *
 * This file is the table and the checks that need no disk, Git or network, so the tests can drive them directly.
 * `shared/run-state-io.ts` reads the repository and keeps the state file. Both run under plain `node` (erasable
 * TypeScript, Node built-ins and relative `.ts` imports only), so a hook costs a Node start and no compiler.
 */

export type Gate = 'A1' | 'A2' | 'B';
export const GATES: Gate[] = ['A1', 'A2', 'B'];

export type Step =
  | 'brief'
  | 'gate-A1'
  | 'scaffold'
  | 'foundations'
  | 'gate-A2'
  | 'components'
  | 'content'
  | 'review'
  | 'notes'
  | 'trace'
  | 'synthesis'
  | 'decide'
  | 'apply'
  | 'rescore'
  | 'gate-B'
  | 'handover'
  | 'stopped'
  | 'done';

/** The only answers a gate offers, as the dialog's option labels. Anything else the author types is Change notes. */
export const ANSWERS = ['Approve', 'Change', 'Stop here'] as const;
export type Answer = (typeof ANSWERS)[number];

export interface Approval {
  /** The commit the author was shown. */
  commit: string;
  at: string;
  /** `dialog`: a receipt the PostToolUse hook stored. `adopted`: a revision named at `start --at` for a theme begun before run state. */
  provenance: 'dialog' | 'adopted';
  /** The packet's inputs digest, for a dialog approval. */
  inputs?: string;
  /** The tool_use_id of the receipt it consumed. */
  receipt?: string;
  /** At A1: the digest of the reference pool it approved. */
  pool?: string;
  /** At A2: the effective base foundations it approved, resolved from the pack (scripts/run-state-foundations.ts). */
  foundations?: FoundationsSnapshot;
}

export interface Receipt {
  gate: Gate;
  round: number;
  inputs: string;
  /** The digest of the packet the question was asked about: an answer counts for that packet alone. */
  packet: string;
  answer: Answer;
  /** What the dialog returned: the label, or the text the author typed (kept as Change notes). */
  text: string;
  sessionId: string;
  toolUseId: string;
  at: string;
  /**
   * False when the packet had changed by the time the answer arrived, or when the question was asked again after it
   * (a dismissed or replaced dialog supersedes every earlier answer): such a receipt is never consumed.
   */
  current: boolean;
  consumed: boolean;
}

export interface Pending {
  gate: Gate;
  round: number;
  inputs: string;
  packet: string;
  question: string;
  sessionId: string;
  promptId?: string;
  toolUseId: string;
  at: string;
}

export interface Score {
  value: number;
  /** The revision the design loop scored, as its report names it. */
  commit: string;
  surface: 'foundations' | 'theme';
  at: string;
}

export interface AuditRecord {
  verdict: 'pass' | 'fail';
  /** The packet inputs digest the auditor was given. */
  inputs: string;
  /** SHA-256 of the report file. */
  report: string;
  at: string;
}

export interface PreviewIdentity {
  url: string;
  starter: string | null;
  variation: string | null;
  /** The other themes a showcase's Mixed page draws from, if any. */
  mix: string[] | null;
}

export interface PacketRecord {
  gate: Gate;
  round: number;
  head: string;
  inputs: string;
  digest: string;
  question: string;
  /** The SHA-256 of the passing process audit report the packet carries. */
  audit?: string;
  /** What each live preview served when the packet was built: the same address must serve the same site when asked. */
  previews?: PreviewIdentity[];
  ok: boolean;
  failures: string[];
  at: string;
}

export interface RunState {
  version: 1;
  theme: string;
  branch: string;
  step: Step;
  /** The round of author notes: the highest `## Round <n>` in REVIEW.md, raised by each Change. */
  round: number;
  /** HEAD when the current step began: every commit after it is held to the step's paths. */
  stepCommit: string;
  startCommit: string;
  approvals: Partial<Record<Gate, Approval>>;
  /** Gates whose approval a round reopened, still to be shown again. */
  outstanding: Gate[];
  /** Where the run goes once no gate is outstanding. */
  continuation?: Step;
  /** The gate or step a round of notes was opened from. */
  opened?: Step;
  /** The gates the round's findings named when trace ended: a later edit can add to them, never take one away. */
  roundGates?: Gate[];
  /** The step a Stop here left, and the commit it began at, for resuming. */
  stoppedAt?: Step;
  stoppedCommit?: string;
  score?: Score;
  audit?: AuditRecord;
  packet?: PacketRecord;
  pending?: Pending;
  receipts: Receipt[];
  history: { from: Step; to: Step; at: string; commit: string }[];
}

interface StepDef {
  summary: string;
  gate?: Gate;
  /** Repository paths the step may change, `T` standing for `themes/<id>`. */
  may: string[];
  /** Paths it may not change even where `may` matches. */
  not?: string[];
  /** The steps `next` may move to, the first being the default (a gate's move is decided by the author's answer). */
  next: Step[];
}

/** The files that carry the theme's values: they change at the foundations, or in a round's `apply`, never elsewhere. */
export const FOUNDATION_FILES = ['T/tokens.ts', 'T/fonts.ts', 'T/fonts/**', 'T/base.css.ts', 'T/contrast.ts'];
const RECORDS = ['T/BRIEF.md', 'T/REVIEW.md'];

export const STEPS: Record<Step, StepDef> = {
  brief: { summary: 'Write the spec and build the reference pool from it.', may: ['T/BRIEF.md'], next: ['gate-A1'] },
  'gate-A1': { summary: 'Gate A1: the brief and the reference pool, before the author.', gate: 'A1', may: RECORDS, next: [] },
  scaffold: {
    summary: 'Scaffold the theme and register it in progress.',
    may: ['T/**', 'themes/index.ts', 'docs/THEMES.md'],
    next: ['foundations'],
  },
  foundations: {
    summary: 'Tokens, fonts, base CSS, contrast, motion, and the usage map in REVIEW.md.',
    may: [...FOUNDATION_FILES, 'T/pack.ts', 'T/content.ts', ...RECORDS],
    next: ['gate-A2'],
  },
  'gate-A2': { summary: 'Gate A2: the foundations and the usage map on a real page.', gate: 'A2', may: RECORDS, next: [] },
  components: {
    summary: 'The shell, one journey, then every family. Values stay as the usage map has them.',
    may: ['T/**'],
    not: FOUNDATION_FILES,
    next: ['content', 'notes'],
  },
  content: {
    summary: 'Kits, layouts, patterns, collections, variations, media and defaults.',
    may: ['T/**'],
    not: FOUNDATION_FILES,
    next: ['review', 'notes'],
  },
  review: { summary: 'Review the whole result; findings that need source changes go through a round.', may: RECORDS, next: ['rescore', 'notes'] },
  notes: { summary: "Write up the author's notes as observations in this round of REVIEW.md.", may: RECORDS, next: ['trace'] },
  trace: { summary: 'Trace each observation to its source; the Findings table names the gate each belongs to.', may: RECORDS, next: ['synthesis'] },
  synthesis: { summary: 'Settle each open value by reference synthesis on the pool approved at A1.', may: RECORDS, next: ['decide'] },
  decide: { summary: 'One settled decision per question, in the usage map, with its reason.', may: RECORDS, next: ['apply'] },
  apply: { summary: 'Apply each decision everywhere it reaches, and commit.', may: ['T/**'], next: ['rescore'] },
  rescore: { summary: 'Score the applied result with the design loop, against the commit it reviewed.', may: RECORDS, next: [] },
  'gate-B': { summary: 'Gate B: the finished sites and showcase, before the author.', gate: 'B', may: RECORDS, next: [] },
  handover: {
    summary: 'The handover checklist, rating and records. Visible changes go back through review and Gate B.',
    may: [...RECORDS, 'docs/THEMES.md', 'themes/index.ts', 'README.md', 'catalogue/editorial.json'],
    next: ['done', 'notes'],
  },
  stopped: { summary: 'Stopped by the author at a gate. `next` takes the run back to that gate.', may: RECORDS, next: [] },
  done: { summary: 'The run is finished.', may: RECORDS, next: [] },
};

export const STEP_IDS = Object.keys(STEPS) as Step[];

/** The step the first approval of each gate leads to, when no round is outstanding. */
export const AFTER_GATE: Record<Gate, Step> = { A1: 'scaffold', A2: 'components', B: 'handover' };

export function gateStep(gate: Gate): Step {
  return `gate-${gate}` as Step;
}

/** The steps a theme begun before run state may be adopted at (`start --at`), and the approvals each needs. */
export const ADOPTABLE: Partial<Record<Step, Gate[]>> = {
  scaffold: ['A1'],
  foundations: ['A1'],
  components: ['A1', 'A2'],
  content: ['A1', 'A2'],
  review: ['A1', 'A2'],
};

/**
 * Paths no step may change while a run is active: the Git directory (which holds the run's state and marker), the packets
 * shown to the author, the tooling that keeps the state, the hooks and the runbook.
 */
export function protectedPath(rel: string): boolean {
  return (
    /^\.git(\/|$)/.test(rel) ||
    /^\.tmp\/new-theme\/[^/]+\/packets\//.test(rel) ||
    /^\.claude\/(settings(\.local)?\.json$|skills\/|agents\/|hooks\/)/.test(rel) ||
    rel.startsWith('.agents/') ||
    /^(scripts|shared)\/run-state[^/]*$/.test(rel)
  );
}

/** A glob with `**` (any path), `*` (within one segment) and `{a,b}`. */
export function globToRegExp(glob: string): RegExp {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += '.*';
      i++;
      if (glob[i + 1] === '/') i++;
    } else if (c === '*') re += '[^/]*';
    else if (c === '{') {
      const end = glob.indexOf('}', i);
      re += `(?:${glob.slice(i + 1, end).split(',').map(escape).join('|')})`;
      i = end;
    } else re += escape(c);
  }
  return new RegExp(`^${re}$`);
}

function escape(s: string): string {
  return s.replace(/[.+?^$()|[\]\\]/g, '\\$&');
}

function expand(pattern: string, theme: string): RegExp {
  return globToRegExp(pattern.replace(/^T(?=\/)/, `themes/${theme}`));
}

/** Whether the current step may change a repository path (POSIX, relative to the checkout). */
export function mayChange(state: Pick<RunState, 'theme' | 'step'> & { scaffolded?: boolean }, rel: string): { ok: boolean; reason?: string } {
  if (protectedPath(rel)) return { ok: false, reason: `${rel} is held by the run-state tooling while a new-theme run is active` };
  if (rel.startsWith('.tmp/')) return { ok: true };
  const def = STEPS[state.step];
  const may = state.step === 'apply' && state.scaffolded === false ? ['T/BRIEF.md'] : def.may;
  if ((def.not ?? []).some((p) => expand(p, state.theme).test(rel))) {
    return { ok: false, reason: `${rel} carries the theme's values: at ${state.step} they change only through a round (notes, then apply)` };
  }
  if (may.some((p) => expand(p, state.theme).test(rel))) return { ok: true };
  return { ok: false, reason: `${rel} is outside what step ${state.step} may change (${may.map((p) => p.replace(/^T\//, `themes/${state.theme}/`)).join(', ')})` };
}

// ---------------------------------------------------------------------------------------------------------------
// REVIEW.md: the Decisions index and each round's Findings.

export interface TableRow {
  line: number;
  cells: Record<string, string>;
}

function splitRow(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let code = false;
  for (let i = 1; i < line.length; i++) {
    const c = line[i];
    if (c === '\\' && line[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (c === '`') {
      code = !code;
      cur += c;
    } else if (c === '|' && !code) {
      cells.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim()) cells.push(cur.trim());
  return cells;
}

/** The section under a heading (`## Decisions`, `## Round 3`), up to the next heading of the same or a higher level. */
export function section(md: string, heading: RegExp): { start: number; lines: string[] } | undefined {
  const lines = md.split('\n');
  const at = lines.findIndex((l) => heading.test(l));
  if (at < 0) return undefined;
  const level = /^#+/.exec(lines[at])![0].length;
  let end = lines.length;
  for (let i = at + 1; i < lines.length; i++) {
    const m = /^(#+)\s/.exec(lines[i]);
    if (m && m[1].length <= level) {
      end = i;
      break;
    }
  }
  return { start: at, lines: lines.slice(at, end) };
}

/** The rows of the first table in a block of lines, keyed by lower-cased header names. */
export function firstTable(block: { start: number; lines: string[] }): TableRow[] {
  const { lines, start } = block;
  const head = lines.findIndex((l, i) => l.trim().startsWith('|') && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? ''));
  if (head < 0) return [];
  const names = splitRow(lines[head].trim()).map((n) => n.toLowerCase());
  const rows: TableRow[] = [];
  for (let i = head + 2; i < lines.length && lines[i].trim().startsWith('|'); i++) {
    const cells = splitRow(lines[i].trim());
    rows.push({ line: start + i + 1, cells: Object.fromEntries(names.map((n, j) => [n, cells[j] ?? ''])) });
  }
  return rows;
}

function column(row: TableRow, prefix: string): string {
  const key = Object.keys(row.cells).find((k) => k.startsWith(prefix));
  return key ? row.cells[key] : '';
}

export interface DecisionRow {
  id: string;
  line: number;
  decision: string;
  /** The Kind cell: `component` for a decision about one component or family; anything else is a usage-map rule. */
  kind: string;
  row: string;
}

/** REVIEW.md's Decisions index, by ID. */
export function decisions(md: string): Map<string, DecisionRow> {
  const out = new Map<string, DecisionRow>();
  const block = section(md, /^##\s+Decisions\b/);
  if (!block) return out;
  for (const row of firstTable(block)) {
    const id = row.cells['id'] ?? '';
    if (!/^D\d+$/.test(id)) continue;
    out.set(id, { id, line: row.line, decision: column(row, 'decision'), kind: column(row, 'kind').trim().toLowerCase(), row: JSON.stringify(row.cells) });
  }
  return out;
}

/** The Decision IDs added, changed or removed between two versions of REVIEW.md. */
export function changedDecisions(before: string, after: string): { added: string[]; changed: string[]; removed: string[] } {
  const a = decisions(before);
  const b = decisions(after);
  return {
    added: [...b.keys()].filter((k) => !a.has(k)),
    changed: [...b.keys()].filter((k) => a.has(k) && a.get(k)!.row !== b.get(k)!.row),
    removed: [...a.keys()].filter((k) => !b.has(k)),
  };
}

/**
 * The usage map's rules: every Decisions row but those whose Kind is `component`. A row with no Kind counts as a rule,
 * so leaving the column out never takes a rule out of what Gate A2 approved.
 */
export function usageRules(md: string): Map<string, string> {
  return new Map([...decisions(md).values()].filter((d) => d.kind !== 'component').map((d) => [d.id, d.row]));
}

/** The usage-map rules added, changed or removed between two versions of REVIEW.md, a row that changed kind included. */
export function changedUsageRules(before: string, after: string): string[] {
  const a = usageRules(before);
  const b = usageRules(after);
  return [...new Set([...a.keys(), ...b.keys()])].filter((id) => a.get(id) !== b.get(id)).sort();
}

/** The brief as Gate A1 approves it: everything but its `## Progress` section, trailing spaces aside. */
export function briefSubstance(md: string): string {
  const progress = section(md, /^##\s+Progress\s*$/);
  const lines = md.split('\n');
  const kept = progress ? [...lines.slice(0, progress.start), ...lines.slice(progress.start + progress.lines.length)] : lines;
  // Leading spaces stay: four of them make a line code.
  return kept
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

/** The highest round REVIEW.md records. */
export function maxRound(md: string): number {
  let max = 0;
  for (const m of md.matchAll(/^##\s+Round\s+(\d+)\b/gm)) max = Math.max(max, Number(m[1]));
  return max;
}

export interface Finding {
  id: string;
  line: number;
  gates: Gate[];
  /** The Gate cell says `none`: a correction within approved rules that reopens no gate. */
  reopensNone: boolean;
  decision: string;
}

/** One round's Findings table: each row's ID, the gates it belongs to and the decisions it names. */
export function roundFindings(md: string, round: number): { notes: boolean; findings: Finding[] | undefined } {
  const block = section(md, new RegExp(`^##\\s+Round\\s+${round}\\b`));
  if (!block) return { notes: false, findings: undefined };
  const notesBlock = section(block.lines.join('\n'), /^###\s+Notes\b/);
  const notes = !!notesBlock && notesBlock.lines.slice(1).some((l) => l.trim() && !/^#/.test(l));
  const sub = section(block.lines.join('\n'), /^###\s+Findings\b/);
  if (!sub) return { notes, findings: undefined };
  const rows = firstTable({ start: block.start + sub.start, lines: sub.lines });
  return {
    notes,
    findings: rows.map((row) => ({
      id: row.cells['#'] ?? row.cells['id'] ?? row.cells['notes'] ?? '',
      line: row.line,
      gates: GATES.filter((g) => new RegExp(`\\b${g}\\b`).test(row.cells['gate'] ?? '')),
      reopensNone: /^\s*none\b/i.test(row.cells['gate'] ?? ''),
      decision: column(row, 'decision'),
    })),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Values left open for the author to choose. A gate offers Approve, Change or Stop here on what it shows, so every
// value is settled before it: by synthesis, or by the brief with the reason given. The patterns are narrow on purpose
// (a settled rule may say "a standfirst or a section lead"); prose the patterns miss is the process audit's to find.

const UNIT = String.raw`(?:px|rem|em|ch|%|pt|vw|ms|s)`;
const OPEN_MARKERS: { re: RegExp; what: string }[] = [
  { re: /^\s*$/, what: 'an empty value' },
  { re: /^\s*\?+\s*$/, what: 'a question mark for a value' },
  { re: /\b(TBD|TBC|undecided|to be (decided|chosen|confirmed|settled))\b/i, what: 'a value left to be decided' },
  { re: /^\s*pending\b|\b(value|choice|decision|size|width|measure)s?\s+pending\b|\bpending\s+(the\s+)?(author|choice|decision|gate|synthesis)\b/i, what: 'a pending value' },
  { re: /\bawaiting\s+(the\s+)?(author|choice|decision|gate|a pick)\b/i, what: 'a value awaiting a choice' },
  { re: /\b(author|owner of the theme)\s+(to|will|should|must)\s+(choose|pick|decide|select)\b/i, what: 'a value left to the author' },
  { re: /\b(to|must|should|will|please)\s+(choose|pick|decide)\s+(between|one of|either)\b/i, what: 'a choice between values' },
  { re: /\brecommend(ed|ation)?\b[^.]*\b(pending|awaiting|unless the author|if the author)\b/i, what: 'a recommendation awaiting a choice' },
  { re: new RegExp(String.raw`\b\d+(\.\d+)?\s*${UNIT}\s*(?:,\s*|\s+)or\s+\d+(\.\d+)?\s*${UNIT}(?!\s*(apart|either side|each way))`, 'i'), what: 'two values offered as a choice' },
  { re: /\?\s*$/, what: 'a value written as a question' },
];

export interface OpenValue {
  file: string;
  line: number;
  id?: string;
  what: string;
  text: string;
}

export function openValueIn(text: string): string | undefined {
  const plain = text.replace(/`([^`]*)`/g, '$1');
  return OPEN_MARKERS.find((m) => m.re.test(plain))?.what;
}

/** Decisions rows whose decision is left open. */
export function openDecisions(md: string, file = 'REVIEW.md'): OpenValue[] {
  const out: OpenValue[] = [];
  for (const d of decisions(md).values()) {
    const what = openValueIn(d.decision);
    if (what) out.push({ file, line: d.line, id: d.id, what, text: d.decision.slice(0, 160) });
  }
  return out;
}

/** Lines of the brief that leave a choice to the author, outside its Progress record. Only explicit deferrals count here. */
export function openBriefLines(md: string, file = 'BRIEF.md'): OpenValue[] {
  const out: OpenValue[] = [];
  const progress = section(md, /^##\s+Progress\b/);
  const skip = progress ? new Set(progress.lines.map((_, i) => progress.start + i)) : new Set<number>();
  md.split('\n').forEach((line, i) => {
    if (skip.has(i)) return;
    const plain = line.replace(/`([^`]*)`/g, '$1');
    const m = OPEN_MARKERS.slice(2, 9).find((x) => x.re.test(plain));
    if (m) out.push({ file, line: i + 1, what: m.what, text: line.trim().slice(0, 160) });
  });
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The effective base foundations Gate A2 approves, resolved from the theme's pack (scripts/run-state-foundations.ts)
// rather than read as text: an imported value, an override in pack.ts or a constant several modules away counts.

export interface FoundationsSnapshot {
  /** Each token's definition, as canonical JSON, by ID. */
  tokens: Record<string, string>;
  /** SHA-256 of the contrast pairs, as canonical JSON. */
  contrast: string;
  /** SHA-256 of the base stylesheet. */
  baseCss: string;
  /** SHA-256 of each font as the release builds it, its faces and the bytes of each file, by name. */
  fonts: Record<string, string>;
  /** The default motion (`defaults.motion`), as canonical JSON. */
  motion: string;
}

/** JSON with every object's keys sorted, so the same value always reads the same. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v,
  );
}

/** Token IDs added, removed or redefined between two snapshots. */
export function changedTokenIds(before: FoundationsSnapshot, after: FoundationsSnapshot): string[] {
  return [...new Set([...Object.keys(before.tokens), ...Object.keys(after.tokens)])].filter((id) => before.tokens[id] !== after.tokens[id]).sort();
}

/** What of the foundations differs between two snapshots, in words. */
export function foundationChanges(before: FoundationsSnapshot, after: FoundationsSnapshot): string[] {
  const out: string[] = [];
  const tokens = changedTokenIds(before, after);
  if (tokens.length) out.push(`tokens ${tokens.join(', ')}`);
  if (before.contrast !== after.contrast) out.push('the contrast pairs');
  if (before.baseCss !== after.baseCss) out.push('the base CSS');
  const fonts = [...new Set([...Object.keys(before.fonts), ...Object.keys(after.fonts)])].filter((f) => before.fonts[f] !== after.fonts[f]).sort();
  if (fonts.length) out.push(`fonts ${fonts.join(', ')}`);
  if (before.motion !== after.motion) out.push('the default motion');
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The reference pool (owner-review.md, step 4): sites chosen and scored against the brief, approved at A1.

export interface PoolSite {
  name: string;
  url: string;
  probed: string;
  /** Each of the pool's traits, 0 (misses), 1 (partly) or 2 (fits). */
  scores: Record<string, number>;
  why: string;
  /** `values`: measured for ranges. `structure`: a near miss or a section library, for composition only, never a value. */
  use: 'values' | 'structure';
}

export interface Pool {
  traits: { id: string; text: string }[];
  sites: PoolSite[];
}

export const POOL_MIN = 15;
export const POOL_MAX = 30;

export function host(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return undefined;
  }
}

export function checkPool(pool: unknown): string[] {
  const p = pool as Pool;
  const out: string[] = [];
  if (!p || !Array.isArray(p.traits) || !Array.isArray(p.sites)) return ['pool.json needs `traits` and `sites` arrays'];
  if (p.traits.length < 3) out.push(`pool.json names ${p.traits.length} of the brief's traits; score against at least 3`);
  const traitIds = p.traits.map((t) => t.id);
  if (new Set(traitIds).size !== traitIds.length) out.push('pool.json names a trait twice');
  const values = p.sites.filter((s) => s.use === 'values');
  if (values.length < POOL_MIN || values.length > POOL_MAX) {
    out.push(`the pool has ${values.length} sites for values; it needs ${POOL_MIN} to ${POOL_MAX}`);
  }
  const seen = new Set<string>();
  for (const s of p.sites) {
    const h = host(s.url);
    const label = s.name || s.url;
    if (!h || !/^https?:/.test(s.url)) out.push(`${label}: not a live address`);
    else if (seen.has(h)) out.push(`${label}: ${h} is in the pool twice`);
    else seen.add(h);
    if (s.use !== 'values' && s.use !== 'structure') out.push(`${label}: use must be "values" or "structure"`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.probed ?? '')) out.push(`${label}: no date it was probed live`);
    if (!s.why?.trim()) out.push(`${label}: no reason for its scores`);
    for (const t of traitIds) {
      const v = s.scores?.[t];
      if (v !== 0 && v !== 1 && v !== 2) out.push(`${label}: no score (0, 1 or 2) for trait ${t}`);
    }
    const fit = traitIds.reduce((a, t) => a + (s.scores?.[t] ?? 0), 0);
    if (s.use === 'values' && fit < traitIds.length) out.push(`${label}: fits the brief ${fit} of ${traitIds.length * 2}; a values site fits at least half, or it is for structure`);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// The synthesis record: which pool pages each question measured, at which widths, and the candidate it settled.

export interface Candidate {
  value: string;
  settled: boolean;
  /** Page slices showing it, by width: `{ "1280": ".tmp/...png", "390": "..." }`. */
  slices: Record<string, string>;
}

export interface SynthesisQuestion {
  id: string;
  round: number;
  role: string;
  decision: string;
  pages: { url: string; widths: number[] }[];
  range: string;
  candidates?: Candidate[];
}

export const SYNTHESIS_MIN_SITES = 5;
export const WIDTHS = [1280, 390];

/** Checks a synthesis against a pool: every question, or only one round's (each was measured on the pool of its time). */
export function checkSynthesis(synthesis: unknown, pool: Pool | undefined, round?: number): string[] {
  const s = synthesis as { questions?: SynthesisQuestion[] };
  if (!s || !Array.isArray(s.questions)) return ['synthesis.json needs a `questions` array'];
  const questions = round === undefined ? s.questions : s.questions.filter((q) => q.round === round);
  const valuesHosts = new Set((pool?.sites ?? []).filter((x) => x.use === 'values').map((x) => host(x.url)));
  const out: string[] = [];
  for (const q of questions) {
    const label = `synthesis ${q.id ?? '?'}`;
    if (!q.decision?.trim()) out.push(`${label}: names no decision`);
    if (!q.range?.trim()) out.push(`${label}: records no range`);
    const sites = new Set<string>();
    for (const page of q.pages ?? []) {
      const h = host(page.url);
      if (!h || !valuesHosts.has(h)) out.push(`${label}: ${page.url} is not a values site of the pool approved at A1`);
      else sites.add(h);
      for (const w of WIDTHS) if (!(page.widths ?? []).includes(w)) out.push(`${label}: ${page.url} was not measured at ${w}`);
    }
    if (sites.size < SYNTHESIS_MIN_SITES) out.push(`${label}: measured on ${sites.size} pool sites; at least ${SYNTHESIS_MIN_SITES}`);
    if (q.candidates?.length) {
      const settled = q.candidates.filter((c) => c.settled);
      if (settled.length !== 1) out.push(`${label}: ${settled.length} candidates settled; the run settles exactly one by the brief`);
      for (const c of q.candidates) {
        for (const w of WIDTHS) if (!c.slices?.[String(w)]) out.push(`${label}: candidate "${c.value}" has no page slice at ${w}`);
      }
    }
  }
  return out;
}

/** Every slice path a synthesis names, for hashing and existence checks. */
export function slicePaths(synthesis: { questions?: SynthesisQuestion[] } | undefined): string[] {
  return (synthesis?.questions ?? []).flatMap((q) => (q.candidates ?? []).flatMap((c) => Object.values(c.slices ?? {}))).sort();
}

// ---------------------------------------------------------------------------------------------------------------
// The gate question and the answer it gets.

/** The gate's options as the dialog shows them: the labels and their descriptions are fixed, so no option can carry a value. */
export const GATE_OPTIONS: { label: Answer; description: string }[] = [
  { label: 'Approve', description: 'Approve what the packet shows' },
  { label: 'Change', description: 'Give change notes' },
  { label: 'Stop here', description: 'Stop the run here' },
];

export function gateQuestion(theme: string, gate: Gate, round: number, inputs: string): string {
  return `Gate ${gate} for ${theme}, round ${round}: approve what packet ${inputs.slice(0, 12)} shows?`;
}

/** What an answer means: exactly a label, or Change with the typed text as its notes. */
export function readAnswer(value: unknown): { answer: Answer; text: string } | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  if (value === 'Approve' || value === 'Stop here' || value === 'Change') return { answer: value, text: value };
  return { answer: 'Change', text: value };
}

/** Why an AskUserQuestion call is not the gate's question, or nothing when it is. */
export function questionProblem(input: unknown, question: string, gate: Gate): string | undefined {
  const i = (input ?? {}) as { questions?: unknown; answers?: unknown; annotations?: unknown };
  if ('answers' in i || 'annotations' in i) return 'the call pre-fills `answers` or `annotations`; only the author answers a gate';
  const qs = Array.isArray(i.questions) ? i.questions : [];
  if (qs.length !== 1) return `the gate asks one question, not ${qs.length}`;
  const q = qs[0] as { question?: string; header?: string; multiSelect?: boolean; options?: { label?: string; description?: string }[] };
  if (q.question !== question) return `the gate's question is exactly: "${question}"`;
  if (q.header !== undefined && q.header !== `Gate ${gate}`) return `the gate's header is "Gate ${gate}"`;
  if (q.multiSelect) return 'the gate question is single choice';
  const options = q.options ?? [];
  if (options.length !== GATE_OPTIONS.length || GATE_OPTIONS.some((o, n) => options[n]?.label !== o.label || (options[n]?.description ?? o.description) !== o.description)) {
    return `the gate's options are exactly ${GATE_OPTIONS.map((o) => `${o.label} ("${o.description}")`).join(', ')}, in that order`;
  }
  return undefined;
}

/** Where a gate's answer moves the run, and what it does to the approvals. */
export function afterGate(state: RunState, gate: Gate): Step {
  const later = GATES.slice(GATES.indexOf(gate) + 1).find((g) => state.outstanding.includes(g));
  if (later) return gateStep(later);
  return state.continuation ?? AFTER_GATE[gate];
}

/** The gate a re-scored round goes to: the earliest one still outstanding, or the continuation when none is. */
export function afterRescore(state: RunState): Step {
  const first = GATES.find((g) => state.outstanding.includes(g));
  return first ? gateStep(first) : (state.continuation ?? 'components');
}

/** The gates that must be approved before this one may be asked. */
export function gatePrerequisites(state: RunState, gate: Gate): string[] {
  return GATES.slice(0, GATES.indexOf(gate))
    .filter((g) => !state.approvals[g] || state.outstanding.includes(g))
    .map((g) => `Gate ${g} is not approved; it comes first`);
}

/** The state printed at the start of every turn. */
export function describe(state: RunState): string {
  const def = STEPS[state.step];
  const may = def.may.map((p) => p.replace(/^T\//, `themes/${state.theme}/`));
  const lines = [
    `new-theme run: ${state.theme}, step ${state.step}${state.round ? `, round ${state.round}` : ''}. ${def.summary}`,
    `May change: ${may.join(', ')}${def.not ? `; not ${def.not.map((p) => p.replace(/^T\//, `themes/${state.theme}/`)).join(', ')}` : ''}; and working notes under .tmp/new-theme/${state.theme}/.`,
  ];
  if (def.gate) {
    const p = state.packet;
    lines.push(
      p && p.gate === def.gate && p.round === state.round
        ? p.ok
          ? `Gate ${def.gate}: packet ${p.inputs.slice(0, 12)} passes. Show it, then ask with AskUserQuestion, header "Gate ${def.gate}", exactly "${p.question}", options ${GATE_OPTIONS.map((o) => `${o.label} ("${o.description}")`).join(', ')}, and nothing else.`
          : `Gate ${def.gate}: the packet fails (${p.failures.length}): ${p.failures.slice(0, 3).join('; ')}. Fix it and run \`npm run run-state -- packet ${state.theme}\`.`
        : `Gate ${def.gate}: build the packet with \`npm run run-state -- packet ${state.theme}\`. No other question goes to the author.`,
    );
  } else {
    const next = def.next.length ? def.next.join(' or ') : state.step === 'rescore' ? 'the earliest outstanding gate' : 'nothing';
    lines.push(`Move on only with \`npm run run-state -- next ${state.theme}\` (to ${next}). No question goes to the author outside a gate.`);
  }
  if (state.outstanding.length) lines.push(`Outstanding gates: ${state.outstanding.join(', ')}.`);
  return lines.join('\n');
}
