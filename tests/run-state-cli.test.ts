/**
 * A `new-theme` run driven end to end through the real CLI (scripts/run-state.ts) and hook (scripts/run-state-hook.mjs),
 * in a throwaway Git repository, with hook inputs shaped as the #171 probe recorded them
 * (.agents/skills/new-theme/references/gate-answers.md): the guards refuse off-step edits, commits and questions, a gate
 * moves only on an answer the PostToolUse hook stored for the current packet, and a packet goes stale when anything it
 * shows changes, at the same commit or not.
 */
import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { rendererDigest, themeTreeDigest } from '../shared/run-state-tree';
import { GATE_OPTIONS, type FoundationsSnapshot, type RunState } from '../shared/run-state';

const FILES = [
  'scripts/run-state.ts',
  'scripts/run-state-hook.mjs',
  'scripts/run-state-hook.ts',
  'scripts/run-state-foundations.ts',
  'shared/run-state.ts',
  'shared/run-state-io.ts',
  'shared/run-state-tree.ts',
  'tsconfig.json',
];
const T = 'quill';

let dir: string;
let server: ChildProcess;
let origin: string;

/** What the preview server stamps as the revision it serves (scripts/showcase.ts writes the real one). */
function stamp(value: unknown): void {
  write('.tmp/stamp.json', JSON.stringify(value));
}

// The preview server runs in its own process: the CLI and hook run synchronously, which would stall one in this one.
const SERVER = `
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const s = createServer((req, res) => {
  if (req.url === '/showcase-revision.json') { res.setHeader('content-type', 'application/json'); res.end(readFileSync(process.argv[1], 'utf8')); }
  else res.end('<!doctype html><title>showcase</title>');
});
s.listen(0, '127.0.0.1', () => process.stdout.write(s.address().port + '\\n'));
`;

function sh(cmd: string, args: string[]): string {
  return execFileSync(cmd, args, { cwd: dir, encoding: 'utf8' });
}

function write(rel: string, text: string): void {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
}

function commit(message: string): string {
  sh('git', ['add', '-A']);
  sh('git', ['commit', '-q', '-m', message]);
  return sh('git', ['rev-parse', 'HEAD']).trim();
}

function cli(...args: string[]): { code: number; out: string } {
  const r = spawnSync('node', ['scripts/run-state.ts', ...args], { cwd: dir, encoding: 'utf8' });
  return { code: r.status ?? -1, out: `${r.stdout}${r.stderr}` };
}

function hook(input: Record<string, unknown>): Record<string, any> | undefined {
  const r = spawnSync('node', ['scripts/run-state-hook.mjs'], {
    cwd: dir,
    encoding: 'utf8',
    input: JSON.stringify({ session_id: 'S', cwd: dir, ...input }),
    // Claude Code keeps the launch checkout here; the hook goes by the event's cwd.
    env: { ...process.env, CLAUDE_PROJECT_DIR: tmpdir() },
  });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout) : undefined;
}

function denied(out: Record<string, any> | undefined): boolean {
  const reason = String(out?.hookSpecificOutput?.permissionDecisionReason ?? '');
  // A refusal must come from a check, never from the hook failing closed.
  if (reason.includes('hook failed')) throw new Error(reason);
  return out?.hookSpecificOutput?.permissionDecision === 'deny';
}
const edit = (file: string) => hook({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: join(dir, file) } });
const bash = (command: string) => hook({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } });
const state = (): RunState => JSON.parse(readFileSync(join(dir, '.git/new-theme', T, 'state.json'), 'utf8'));
const MARKER = '.git/new-theme/active';

function ask(question: string, id: string, over: Record<string, unknown> = {}) {
  return hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'AskUserQuestion',
    tool_use_id: id,
    prompt_id: 'P',
    tool_input: { questions: [{ question, header: `Gate ${state().packet?.gate ?? 'A1'}`, multiSelect: false, options: GATE_OPTIONS }], ...over },
  });
}

function answer(question: string, id: string, value: string) {
  return hook({
    hook_event_name: 'PostToolUse',
    tool_name: 'AskUserQuestion',
    tool_use_id: id,
    tool_input: { questions: [], answers: { [question]: value }, annotations: {} },
    tool_response: { questions: [], answers: { [question]: value }, annotations: {} },
  });
}

function pool(n = 15) {
  return {
    traits: [
      { id: 'writing', text: 'the product is writing' },
      { id: 'type', text: 'type-led' },
      { id: 'paper', text: 'paper surfaces' },
    ],
    sites: Array.from({ length: n }, (_, i) => ({
      name: `Site ${i}`,
      url: `https://site${i}.example/`,
      probed: '2026-12-10',
      scores: { writing: 2, type: 2, paper: 1 },
      why: 'serif text on paper',
      use: 'values',
    })),
  };
}

const CHECKS = ['pool-from-brief', 'synthesis-on-pool', 'values-in-usage-map', 'apply-follows-findings', 'nothing-left-open', 'one-question', 'rescored', 'approvals-given'];

function auditReport(verdict: 'pass' | 'fail', inputs: string, over: Record<string, boolean> = {}) {
  return {
    verdict,
    inputs,
    summary: 'how the run reached the gate',
    checks: CHECKS.map((id, n) => ({ id, holds: over[id] ?? (verdict === 'pass' || n > 0), evidence: `read for ${id}` })),
  };
}

/** Audits the current packet (as references/codex.md's process audit would answer) and rebuilds it. */
function auditAndPacket(verdict: 'pass' | 'fail' = 'pass'): { code: number; out: string } {
  cli('packet', T);
  const inputs = state().packet!.inputs;
  write('.tmp/audit.json', JSON.stringify(auditReport(verdict, inputs)));
  expect(cli('audit', T, '.tmp/audit.json').code).toBe(0);
  return cli('packet', T);
}

/** Asks the gate question and answers it as the author would in the dialog. */
/** Resolves once the child is waiting for the run-state lock held here (it marks WAITING): it has passed its first checks. */
const WAITING = () => join(dir, '.tmp/waiting-for-lock');
async function blockedOnLock(): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (!existsSync(WAITING())) {
    if (Date.now() > deadline) throw new Error('nothing waited for the lock');
    await new Promise((done) => setTimeout(done, 5));
  }
}

/**
 * The theme's scaffold: a pack whose foundations come from its own modules, as a real theme's do, the motion default
 * imported from a module of its own so only the resolved pack shows it.
 */
function scaffold(): void {
  write(
    `themes/${T}/index.ts`,
    [
      "import { TOKENS } from './tokens.ts';",
      "import { BASE_CSS } from './base.css.ts';",
      "import { CONTENT } from './content.ts';",
      `export const QUILL_PACK = { id: '${T}', tokens: TOKENS, baseCss: BASE_CSS, fonts: [], contrastPairs: [], ...CONTENT };`,
      '',
    ].join('\n'),
  );
  if (!existsSync(join(dir, `themes/${T}/tokens.ts`))) write(`themes/${T}/tokens.ts`, 'export const TOKENS = [];\n');
  write(`themes/${T}/base.css.ts`, "export const BASE_CSS = '';\n");
  write(`themes/${T}/motion.ts`, "export const MOTION = { entrance: 'none', speed: 'standard' };\n");
  write(`themes/${T}/content.ts`, "import { MOTION } from './motion.ts';\nexport const CONTENT = { defaults: { motion: MOTION }, siteKits: [] };\n");
  write(`themes/${T}/components/order.json`, '[]\n');
  write('themes/index.ts', "import { QUILL_PACK } from './quill';\nexport const IN_PROGRESS_THEMES = [QUILL_PACK];\n");
}

/** The theme's effective foundations now, as run state resolves them. */
function foundationsNow(): FoundationsSnapshot {
  return JSON.parse(execFileSync(join(dir, 'node_modules/.bin/tsx'), ['--tsconfig', 'tsconfig.json', 'scripts/run-state-foundations.ts', T], { cwd: dir, encoding: 'utf8' }));
}

/** Lets go of a lock the test holds as the run-state tooling does: renamed aside first, so a waiting rename can't land in it. */
function releaseLock(lock: string): void {
  const aside = `${lock}-released-test`;
  renameSync(lock, aside);
  rmSync(aside, { recursive: true, force: true });
}

function gateAnswer(value: string, id: string): void {
  const q = state().packet!.question;
  expect(denied(ask(q, id))).toBe(false);
  answer(q, id, value);
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'run-state-'));
  for (const f of FILES) {
    mkdirSync(join(dir, dirname(f)), { recursive: true });
    copyFileSync(join(process.cwd(), f), join(dir, f));
  }
  write('.gitignore', '.tmp/\nnode_modules\nstudio\n');
  write('package.json', '{ "type": "module" }\n');
  // The foundations are resolved from the pack with this checkout's packages and Studio, as in the real repository.
  symlinkSync(join(process.cwd(), 'node_modules'), join(dir, 'node_modules'));
  symlinkSync(join(process.cwd(), 'studio'), join(dir, 'studio'));
  write('themes/index.ts', 'export const IN_PROGRESS_THEMES = [];\n');
  write(`themes/${T}/BRIEF.md`, '# Quill\n\nA quiet journal.\n\n## Progress\n\n| Step | Status |\n| --- | --- |\n');
  write('docs/THEMES.md', '# Themes\n');
  sh('git', ['init', '-q', '-b', 'theme/quill']);
  sh('git', ['config', 'user.email', 'test@example.com']);
  sh('git', ['config', 'user.name', 'Test']);
  commit('brief');
  stamp({});
  server = spawn('node', ['-e', SERVER, join(dir, '.tmp/stamp.json')], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise<string>((done) => server.stdout!.once('data', (d) => done(String(d).trim())));
  origin = `http://127.0.0.1:${port}`;
});

afterAll(() => {
  server?.kill();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('a new-theme run, held to its steps', () => {
  it('does nothing in a checkout that holds no run', () => {
    expect(edit(`themes/${T}/tokens.ts`)).toBeUndefined();
    expect(hook({ hook_event_name: 'UserPromptSubmit' })).toBeUndefined();
  });

  it('starts at the brief and prints the state every turn', () => {
    const r = cli('start', T);
    expect(r.code).toBe(0);
    expect(state().step).toBe('brief');
    const ctx = hook({ hook_event_name: 'UserPromptSubmit' });
    expect(ctx?.hookSpecificOutput?.additionalContext).toMatch(/step brief/);
    expect(cli('start', 'other').out).toMatch(/holds quill's run/);
  });

  it('refuses edits, questions and writes outside the step', () => {
    expect(denied(edit(`themes/${T}/BRIEF.md`))).toBe(false);
    expect(denied(edit(`themes/${T}/tokens.ts`))).toBe(true);
    expect(denied(edit('.git/new-theme/quill/state.json'))).toBe(true);
    expect(denied(hook({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: join(dir, '.git/new-theme/quill/state.json') } }))).toBe(true);
    expect(denied(edit('.claude/settings.json'))).toBe(true);
    expect(denied(edit('.tmp/new-theme/quill/pool.json'))).toBe(false);
    expect(hook({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: join(tmpdir(), 'elsewhere.txt') } })).toBeUndefined();
    expect(denied(ask('Body 18 or 20 px?', 'q0'))).toBe(true);
    expect(denied(bash('echo {} > .git/new-theme/quill/state.json'))).toBe(true);
    expect(denied(bash('rm -rf .git/new-theme/active'))).toBe(true);
    expect(denied(bash('sed -i "" s/a/b/ scripts/run-state-hook.ts'))).toBe(true);
    expect(denied(bash('cat .git/new-theme/quill/state.json'))).toBe(false);
    expect(denied(bash('node scripts/run-state.ts show quill'))).toBe(false);
    expect(denied(bash('npm run run-state -- next quill'))).toBe(false);
  });

  it('reads where a shell command writes, not which words it mentions', () => {
    expect(denied(bash(`cat > themes/${T}/tokens.ts <<'EOF'\nexport const T = 1;\nEOF`))).toBe(true);
    expect(denied(bash(`cat > .tmp/new-theme/${T}/pool.json <<'EOF'\n{ "a": "> themes/${T}/tokens.ts" }\nEOF`))).toBe(false);
    expect(denied(bash('cd .git/new-theme && rm active'))).toBe(true);
    expect(denied(bash(`echo x 1> themes/${T}/base.css.ts`))).toBe(true);
    expect(denied(bash(`echo x &> themes/${T}/base.css.ts`))).toBe(true);
    expect(denied(bash(`python3 -c "from pathlib import Path; Path('.git/new-theme/${T}/state.json').write_text('{}')"`))).toBe(true);
    expect(denied(bash('rg -n rm .agents/skills'))).toBe(false);
    expect(denied(bash('cat .agents/skills/new-theme/SKILL.md > /tmp/skill.md'))).toBe(false);
    expect(denied(bash('npm run run-state -- show quill > /tmp/x 2>&1'))).toBe(false);
    expect(denied(bash('echo "a > b" | grep a'))).toBe(false);
    expect(denied(bash(`echo x >& themes/${T}/base.css.ts`))).toBe(true);
    expect(denied(bash(`echo x >&themes/${T}/base.css.ts`))).toBe(true);
    expect(denied(bash('ls >&2'))).toBe(false);
    expect(denied(bash('ls 2>& 1'))).toBe(false);
    expect(denied(bash('ls >&-'))).toBe(false);
    expect(denied(bash(`git status # > themes/${T}/tokens.ts`))).toBe(false);
    expect(denied(bash(`dd if=/dev/zero of=themes/${T}/tokens.ts count=1`))).toBe(true);
    // The run's state lives in the Git directory, so tidying the working tree can't switch the hooks off.
    expect(denied(bash('rm -rf .tmp/new-theme'))).toBe(false);
    expect(denied(bash('rm -rf .tmp/*'))).toBe(false);
    expect(denied(bash('git stash push --all -m save'))).toBe(false);
    expect(denied(bash('git clean -ndx'))).toBe(false);
    expect(denied(bash('rm -rf .git'))).toBe(true);
    expect(denied(bash('rm -rf .'))).toBe(true);
    expect(denied(bash('mv /tmp/active .git/new-theme/'))).toBe(true);
    expect(denied(bash('rm -rf /tmp/run-state-scratch'))).toBe(false);
    expect(denied(bash('rm -rf dist build-output'))).toBe(false);
    expect(denied(bash('mkdir -p .tmp/scratch'))).toBe(false);
    // Moving what holds the run away is refused wherever it goes.
    expect(denied(bash('mv scripts/run-state-hook.ts /tmp/'))).toBe(true);
    expect(denied(bash('mv scripts /tmp/'))).toBe(true);
    // A copy into a folder above what holds the run is refused only when a source would land on it: as itself, or with
    // a trailing slash as what it holds.
    write('.tmp/staged/run-state.ts', 'export {};\n');
    expect(denied(bash('rsync -a .tmp/staged/ scripts/'))).toBe(true);
    expect(denied(bash('cp -R .tmp/staged/. scripts'))).toBe(true);
    expect(denied(bash('cp -R .tmp/staged/ scripts/'))).toBe(true);
    expect(denied(bash('rsync -an .tmp/staged/ scripts/'))).toBe(false);
    expect(denied(bash('cp .tmp/staged/run-state.ts .tmp/scratch/'))).toBe(false);
    write('.tmp/scratch-only/note.txt', 'scratch\n');
    expect(denied(bash('rsync -a --delete .tmp/scratch-only/ scripts/'))).toBe(true);
    expect(denied(bash('rsync -a --delay-updates .tmp/scratch-only/ scripts/'))).toBe(false);
    expect(denied(bash('rsync -a .tmp/scratch-only/ scripts/'))).toBe(false);
    expect(denied(bash('cp docs/THEMES.md ..'))).toBe(false);
    expect(denied(bash('git restore --staged .'))).toBe(false);
    // A link carries its own name: a dangling one, or one to a folder, still lands as itself.
    mkdirSync(join(dir, '.tmp/backup'), { recursive: true });
    symlinkSync(join(dir, '.tmp/nowhere'), join(dir, '.tmp/backup/run-state.ts'));
    expect(denied(bash('rsync -a .tmp/backup/ scripts/'))).toBe(true);
    symlinkSync(join(dir, '.tmp/copy'), join(dir, '.tmp/run-state.ts'));
    expect(denied(bash('mv .tmp/run-state.ts scripts/'))).toBe(true);
    rmSync(join(dir, '.tmp/run-state.ts'));
    // A folder copied into the theme is left to the Git checks at next and the packet, which refuse it.
    write(`.tmp/copy/${T}/tokens.ts`, 'export const T = 2;\n');
    expect(denied(bash('cp -R .tmp/copy/quill themes/'))).toBe(false);
    // A session working elsewhere still meets the run of the checkout it edits.
    expect(denied(hook({ hook_event_name: 'PreToolUse', tool_name: 'Edit', cwd: tmpdir(), tool_input: { file_path: join(dir, `themes/${T}/tokens.ts`) } }))).toBe(true);
  });

  it('refuses a commit that carries a file the step may not change', () => {
    write(`themes/${T}/tokens.ts`, 'export const T = 1;\n');
    sh('git', ['add', '-A']);
    expect(denied(bash('git commit -m tokens'))).toBe(true);
    expect(denied(bash('git -c user.name=Someone commit -m tokens'))).toBe(true);
    sh('git', ['reset', '-q']);
    expect(denied(bash('git add -A && git commit -m tokens'))).toBe(true);
    // An unstaged file outside the step doesn't stop a commit that leaves it out, unless -a takes it.
    write('docs/THEMES.md', '# Themes\n\nEdited elsewhere.\n');
    write(`themes/${T}/BRIEF.md`, readFileSync(join(dir, `themes/${T}/BRIEF.md`), 'utf8') + '\nMore.\n');
    sh('git', ['add', `themes/${T}/BRIEF.md`]);
    expect(denied(bash('git commit -m brief'))).toBe(false);
    expect(denied(bash('git commit -am brief'))).toBe(true);
    expect(denied(bash('git commit --all -m brief'))).toBe(true);
    // Pathspecs commit those paths alone, from the working tree.
    expect(denied(bash('git commit -m brief -- docs/THEMES.md'))).toBe(true);
    sh('git', ['add', `themes/${T}/tokens.ts`]);
    expect(denied(bash(`git commit -m brief themes/${T}/BRIEF.md`))).toBe(false);
    expect(denied(bash(`git -C themes/${T} commit -m brief -- BRIEF.md`))).toBe(false);
    expect(denied(bash(`git -C themes/${T} commit -m docs -- ../../docs/THEMES.md`))).toBe(true);
    expect(denied(bash('git commit -m both'))).toBe(true);
    // Reverting files counts for the files it reverts: here the step's own, and one it may not change.
    expect(denied(bash(`git restore themes/${T}/BRIEF.md`))).toBe(false);
    expect(denied(bash('git checkout -- docs'))).toBe(false);
    // The run's own files take effect at once: no revert of them from elsewhere, and nothing that sweeps them away.
    expect(denied(bash('git checkout 0123abc -- scripts/run-state-hook.ts'))).toBe(true);
    expect(denied(bash('git restore -s0123abc scripts/run-state-hook.ts'))).toBe(true);
    expect(denied(bash('cd scripts && git restore --source=0123abc -- run-state-hook.ts'))).toBe(true);
    expect(denied(bash('git restore scripts/run-state-hook.ts'))).toBe(false);
    expect(denied(bash('git -C scripts restore --source=0123abc -- run-state-hook.ts'))).toBe(true);
    expect(denied(bash('git clean -fd docs'))).toBe(false);
    expect(denied(bash('git reset --hard'))).toBe(false);
    sh('git', ['reset', '-q']);
    sh('git', ['checkout', '--', 'docs/THEMES.md', `themes/${T}/BRIEF.md`]);
    rmSync(join(dir, `themes/${T}/tokens.ts`));
  });

  it('leaves the brief only with a reference pool of 15 to 30 scored sites', () => {
    expect(cli('next', T).out).toMatch(/no reference pool/);
    write(`.tmp/new-theme/${T}/pool.json`, JSON.stringify(pool(12)));
    expect(cli('next', T).out).toMatch(/12 sites/);
    write(`.tmp/new-theme/${T}/pool.json`, JSON.stringify(pool(15)));
    const r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('gate-A1');
  });

  it('builds the gate packet with the changes first and blocks it without a passing process audit', () => {
    const first = cli('packet', T);
    expect(first.code).not.toBe(0);
    expect(first.out).toMatch(/no process audit/);
    expect(auditAndPacket('fail').out).toMatch(/process audit failed/);
    const r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    const md = readFileSync(r.out.match(/Packet: (\S+)/)![1], 'utf8');
    expect(md.split('\n## ')[1]).toMatch(/^Changes since the last approval/);
    expect(md).toMatch(/The reference pool/);
    // What the author reads is the packet recorded: an edited or missing file is refused until it is built again.
    const file = r.out.match(/Packet: (\S+)/)![1];
    writeFileSync(file, md.replace('The reference pool', 'The pool'));
    expect(cli('check-packet', T).out).toMatch(/is not the packet recorded/);
    rmSync(file);
    expect(cli('check-packet', T).out).toMatch(/is missing/);
    writeFileSync(file, md);
    expect(cli('check-packet', T).code).toBe(0);
  });

  it('withdraws a passing packet when a later audit of it fails', () => {
    const inputs = state().packet!.inputs;
    write('.tmp/audit.json', JSON.stringify(auditReport('fail', inputs)));
    expect(cli('audit', T, '.tmp/audit.json').code).toBe(0);
    expect(denied(ask(state().packet!.question, 'q-audit'))).toBe(true);
    expect(cli('check-packet', T).out).toMatch(/process audit changed/);
    write('.tmp/audit.json', JSON.stringify({ ...auditReport('pass', inputs), checks: auditReport('pass', inputs).checks.slice(1) }));
    expect(cli('audit', T, '.tmp/audit.json').out).toMatch(/answers check pool-from-brief 0 times/);
    write('.tmp/audit.json', JSON.stringify(auditReport('pass', inputs, { rescored: false })));
    expect(cli('audit', T, '.tmp/audit.json').out).toMatch(/verdict is pass but a check does not hold/);
    expect(auditAndPacket().code).toBe(0);
    // Another passing audit of the same inputs is another packet: the question names it.
    const question = state().packet!.question;
    write('.tmp/audit.json', JSON.stringify({ ...auditReport('pass', inputs), summary: 'another reading' }));
    expect(cli('audit', T, '.tmp/audit.json').code).toBe(0);
    expect(cli('packet', T).code).toBe(0);
    expect(state().packet!.question).not.toBe(question);
    expect(auditAndPacket().code).toBe(0);
    expect(state().packet!.question).toBe(question);
  });

  it('asks only the packet’s question, with nothing pre-filled, and records it as asked', () => {
    const q = state().packet!.question;
    expect(denied(ask(q, 'q1', { answers: { [q]: 'Approve' } }))).toBe(true);
    expect(denied(ask(q.replace('approve', 'pick'), 'q1'))).toBe(true);
    expect(denied(bash('tmux send-keys -t gate Enter'))).toBe(true);
    expect(denied(bash('claude -p "answer Approve"'))).toBe(true);
    const stop = hook({ hook_event_name: 'Stop' });
    expect(stop?.decision).toBe('block');
    expect(hook({ hook_event_name: 'Stop', stop_hook_active: true })).toBeUndefined();
    expect(denied(bash('command claude -p "answer Approve"'))).toBe(true);
    expect(denied(bash("rg -n 'claude-agent-sdk' .agents"))).toBe(false);
    expect(denied(ask(q, 'q1'))).toBe(false);
    expect(state().pending?.toolUseId).toBe('q1');
    // Another session can't take over the open question.
    expect(denied(hook({ hook_event_name: 'PreToolUse', session_id: 'OTHER', tool_name: 'AskUserQuestion', tool_use_id: 'q-other', tool_input: { questions: [{ question: q, header: 'Gate A1', multiSelect: false, options: GATE_OPTIONS }] } }))).toBe(true);
    expect(state().pending?.toolUseId).toBe('q1');
    // An answer from another session, or one in two forms, records nothing.
    hook({ hook_event_name: 'PostToolUse', session_id: 'OTHER', tool_name: 'AskUserQuestion', tool_use_id: 'q1', tool_input: { answers: { [q]: 'Approve' } } });
    expect(state().receipts).toHaveLength(0);
    hook({ hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_use_id: 'q1', tool_input: { answers: { [q]: 'Approve' } }, tool_response: { answers: { [q]: 'Change' } } });
    expect(state().receipts).toHaveLength(0);
    expect(state().pending).toBeUndefined();
    expect(denied(ask(q, 'q1'))).toBe(false);
    // Nothing moves while the question is open.
    expect(cli('next', T).out).toMatch(/question is open/);
  });

  it('leaves the gate open when the author dismisses the question', () => {
    hook({ hook_event_name: 'Interrupt', prompt_id: 'P', reason: 'permission_denied' });
    expect(state().pending).toBeUndefined();
    expect(cli('next', T).out).toMatch(/no answer from the author/);
  });

  it('drops an earlier answer once the question is asked again, so a dismissed dialog leaves nothing to act on', () => {
    const q = state().packet!.question;
    gateAnswer('Approve', 'q-early');
    expect(state().receipts.at(-1)).toMatchObject({ toolUseId: 'q-early', current: true });
    expect(denied(ask(q, 'q-again'))).toBe(false);
    expect(state().receipts.at(-1)).toMatchObject({ toolUseId: 'q-early', current: false });
    expect(cli('next', T).out).toMatch(/question is open/);
    hook({ hook_event_name: 'Interrupt', prompt_id: 'P', reason: 'permission_denied' });
    expect(state().pending).toBeUndefined();
    expect(cli('next', T).out).toMatch(/no longer stands/);
    expect(state().step).toBe('gate-A1');
    expect(hook({ hook_event_name: 'Stop' })?.decision).toBe('block');
  });

  it('refuses a question about a packet that changed at the same commit', () => {
    const q = state().packet!.question;
    write(`.tmp/new-theme/${T}/pool.json`, JSON.stringify(pool(16)));
    expect(denied(ask(q, 'q2'))).toBe(true);
    write(`.tmp/new-theme/${T}/pool.json`, JSON.stringify(pool(15)));
    expect(denied(ask(q, 'q2'))).toBe(false);
  });

  it('ignores an answer to a call it did not see asked, and moves on the author’s Approve', () => {
    const q = state().packet!.question;
    answer(q, 'forged', 'Approve');
    expect(state().receipts.some((r) => r.toolUseId === 'forged')).toBe(false);
    const out = answer(q, 'q2', 'Approve');
    expect(out?.hookSpecificOutput?.additionalContext).toMatch(/recorded the author's answer, Approve/);
    const r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    const s = state();
    expect(s.step).toBe('scaffold');
    expect(s.approvals.A1?.provenance).toBe('dialog');
    expect(s.approvals.A1?.pool).toMatch(/^[0-9a-f]{64}$/);
    expect(s.receipts.find((r) => r.toolUseId === 'q2')?.consumed).toBe(true);
  });

  it('holds every commit of a step to its paths, including ones the hooks never saw', () => {
    scaffold();
    write('README.md', 'off-step\n');
    commit('scaffold, and an off-step file committed from a subprocess');
    expect(cli('next', T).out).toMatch(/README\.md is outside what step scaffold may change/);
    sh('git', ['rm', '-q', 'README.md']);
    commit('drop it');
    // The commit that added it is still in the step's range.
    expect(cli('next', T).out).toMatch(/README\.md/);
  });

  it('takes Gate A2 to live previews of this revision and a fresh score', () => {
    sh('git', ['reset', '-q', '--hard', 'HEAD~2']);
    scaffold();
    commit('scaffold');
    expect(cli('next', T).code).toBe(0);
    write(`themes/${T}/tokens.ts`, 'export const TOKENS = [{ id: "text.body", value: "18px" }];\n');
    write(`themes/${T}/REVIEW.md`, '# Quill: review\n\n## Decisions\n\n| ID | Decision | From |\n|---|---|---|\n| D1 | Body (`text.body`) is 16 px or 18 px | A2 |\n');
    const foundations = commit('foundations');
    expect(cli('next', T).code).toBe(0);
    expect(state().step).toBe('gate-A2');

    write(`.tmp/new-theme/${T}/previews.json`, JSON.stringify([{ url: `${origin}/` }]));
    stamp({ theme: T, starter: null, variation: null, tree: 'another revision', kits: [], renderer: rendererDigest(dir), mix: null });
    let r = auditAndPacket();
    expect(r.out).toMatch(/D1 leaves a value open/);
    expect(r.out).toMatch(/no design-loop score/);
    expect(r.out).toMatch(/serves another revision/);
    stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: 'an older Studio', mix: null });
    expect(auditAndPacket().out).toMatch(/drawn by another Studio or shared helpers/);

    write(`themes/${T}/REVIEW.md`, '# Quill: review\n\n## Decisions\n\n| ID | Decision | From |\n|---|---|---|\n| D1 | Body (`text.body`) is 18 px, so a phone line keeps 45 characters | A2 |\n');
    commit('settle D1');
    expect(cli('score', T, '8.4', '--commit', foundations, '--surface', 'foundations').code).toBe(0);
    stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    gateAnswer('Tighten the measure on phones', 'q3');
    r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    const s = state();
    expect(s.step).toBe('notes');
    expect(s.round).toBe(1);
    expect(s.outstanding).toEqual(['A2']);
    expect(readFileSync(join(dir, `.tmp/new-theme/${T}/notes-1.md`), 'utf8')).toMatch(/Tighten the measure/);
  });

  it('runs a round through trace, synthesis, decide, apply and rescore, back to the gate it reopened', async () => {
    expect(cli('next', T).out).toMatch(/no "## Round 1"/);
    const review = readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8');
    write(`themes/${T}/REVIEW.md`, `${review}\n## Round 1: Gate A2\n\n### Notes\n\nThe measure is wide on phones.\n`);
    commit('round 1 notes');
    expect(cli('next', T).code).toBe(0);
    expect(cli('next', T).out).toMatch(/no Findings table/);
    write(
      `themes/${T}/REVIEW.md`,
      `${readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8')}\n### Findings\n\n| # | Observation | Gate | Decision |\n|---|---|---|---|\n| 1.1 | wide on phones | A2 | D1 |\n`,
    );
    const findings = commit('round 1 findings');
    // A commit that lands between next's checks and its move is checked too: the exit checks run again under the lock.
    const lock = join(dir, '.git/new-theme/.lock');
    mkdirSync(lock, { recursive: true });
    writeFileSync(join(lock, 'owner'), `${process.pid} ${Date.now()} test`);
    const child = (rmSync(WAITING(), { force: true }), spawn('node', ['scripts/run-state.ts', 'next', T], { cwd: dir, env: { ...process.env, CLAUDE_PROJECT_DIR: dir, RUN_STATE_TEST_WAITING: WAITING() } }));
    let raced = '';
    child.stdout.on('data', (d) => (raced += d));
    child.stderr.on('data', (d) => (raced += d));
    const exited = new Promise<number>((done) => child.on('close', (code) => done(code ?? 1)));
    await blockedOnLock();
    write(`themes/${T}/REVIEW.md`, readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8').replace('| 1.1 | wide on phones | A2 | D1 |', '| 1.1 | wide on phones |  | D1 |'));
    commit('a finding with no gate');
    releaseLock(lock);
    expect(await exited, raced).not.toBe(0);
    expect(state().step).toBe('trace');
    sh('git', ['reset', '-q', '--hard', findings]);
    expect(cli('next', T).code).toBe(0);
    expect(state().step).toBe('synthesis');
    // The gates the findings named when trace ended hold, whatever a later edit does to their cells.
    expect(state().roundGates).toEqual(['A2']);
    write(`.tmp/new-theme/${T}/synthesis.json`, JSON.stringify({ questions: [{ id: '1.1', round: 1, role: 'measure', decision: 'D1', range: '40 to 48ch', pages: [{ url: 'https://onepagelove.example/', widths: [1280, 390] }] }] }));
    expect(cli('next', T).out).toMatch(/not a values site of the pool/);
    const pages = pool().sites.slice(0, 5).map((s) => ({ url: s.url, widths: [1280, 390] }));
    write(`.tmp/new-theme/${T}/synthesis.json`, JSON.stringify({ questions: [{ id: '1.1', round: 1, role: 'measure', decision: 'D1', range: '40 to 48ch', pages }] }));
    expect(cli('next', T).code).toBe(0);
    expect(state().step).toBe('decide');
    // Decide needs the Findings table: each finding is decided there.
    const decided = readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8');
    write(`themes/${T}/REVIEW.md`, decided.replace('### Findings', '### Observations'));
    commit('no findings table');
    expect(cli('next', T).out).toMatch(/round 1 has no findings in a Findings table/);
    sh('git', ['reset', '-q', '--hard', 'HEAD~1']);
    expect(cli('next', T).code).toBe(0);
    expect(state().step).toBe('apply');
    write(`themes/${T}/tokens.ts`, 'export const TOKENS = [{ id: "text.body", value: "17px" }];\n');
    const applied = commit('apply D1');
    expect(cli('next', T).code).toBe(0);
    expect(cli('next', T).out).toMatch(/re-score|predates/);
    expect(cli('score', T, '8.6', '--commit', applied, '--surface', 'foundations').code).toBe(0);
    const r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('gate-A2');
  });

  it('refuses an answer that came after the packet moved', () => {
    stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
    let r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    const q = state().packet!.question;
    expect(denied(ask(q, 'q4'))).toBe(false);
    write(`.tmp/new-theme/${T}/previews.json`, JSON.stringify([{ url: `${origin}/` }, { url: `${origin}/kit` }]));
    answer(q, 'q4', 'Approve');
    expect(state().receipts.at(-1)?.current).toBe(false);
    expect(cli('next', T).code).not.toBe(0);
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    // An answer counts for the packet it was asked about, and an approval for the sites it showed.
    gateAnswer('Approve', 'q4b');
    stamp({ theme: T, starter: null, variation: 'night', tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
    expect(cli('next', T).out).toMatch(/previews no longer show/);
    expect(denied(ask(state().packet!.question, 'q4c'))).toBe(true);
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    expect(cli('next', T).out).toMatch(/no answer from the author to this packet/);
    stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    gateAnswer('Approve', 'q5');
    r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('components');
    expect(denied(edit(`themes/${T}/tokens.ts`))).toBe(true);
  });

  it('refuses a gate where the tokens changed since its approval and no Decisions row did', () => {
    let r = cli('next', T, 'notes');
    expect(r.code, r.out).toBe(0);
    expect(state().round).toBe(2);
    const review = readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8');
    write(`themes/${T}/REVIEW.md`, `${review}\n## Round 2: components\n\n### Notes\n\nBody reads small.\n\n### Findings\n\n| # | Observation | Gate | Decision |\n|---|---|---|---|\n| 2.1 | small body | A2 | D1 |\n`);
    commit('round 2');
    for (const step of ['trace', 'synthesis', 'decide', 'apply']) {
      r = cli('next', T);
      expect(r.code, `${step}: ${r.out}`).toBe(0);
    }
    expect(state().outstanding).toEqual(['A2']);
    write(`themes/${T}/tokens.ts`, 'export const TOKENS = [{ id: "text.body", value: "19px" }];\n');
    const applied = commit('apply, with no decision changed');
    expect(cli('next', T).code).toBe(0);
    expect(cli('score', T, '8.7', '--commit', applied, '--surface', 'foundations').code).toBe(0);
    r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('gate-A2');
    stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
    expect(auditAndPacket().out).toMatch(/tokens text\.body changed since Gate A2 with no Decisions row changed that names it/);
    write(`themes/${T}/REVIEW.md`, readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8').replace('is 18 px', 'is 19 px'));
    commit('D1 in the usage map');
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    const atGate = state().stepCommit;
    // An Approve the author then overruled with Stop here is settled with it: it can't be taken up on resuming.
    gateAnswer('Approve', 'q6a');
    gateAnswer('Stop here', 'q6');
    r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('stopped');
    // What is committed while stopped is held to the step the run resumes.
    write('docs/while-stopped.md', 'notes\n');
    commit('while stopped');
    expect(edit(`themes/${T}/tokens.ts`)).toBeUndefined();
    write(MARKER, 'other\n');
    expect(cli('next', T).out).toMatch(/holds other's run/);
    rmSync(join(dir, MARKER));
    // Resuming puts the hooks back on.
    r = cli('next', T);
    expect(r.code, r.out).toBe(0);
    expect(state().step).toBe('gate-A2');
    expect(state().stepCommit).toBe(atGate);
    expect(cli('packet', T).out).toMatch(/docs\/while-stopped\.md/);
    sh('git', ['reset', '-q', '--hard', 'HEAD~1']);
    r = auditAndPacket();
    expect(r.code, r.out).toBe(0);
    expect(cli('next', T).out).toMatch(/no answer from the author to this packet/);
    expect(state().step).toBe('gate-A2');
    expect(readFileSync(join(dir, MARKER), 'utf8').trim()).toBe(T);
    expect(denied(edit(`themes/${T}/tokens.ts`))).toBe(true);
  });

  it('stalls a run whose hooks were switched off, and refuses when the marker names no run', () => {
    rmSync(join(dir, MARKER));
    expect(cli('packet', T).out).toMatch(/hooks are off/);
    expect(cli('next', T).out).toMatch(/hooks are off/);
    write(MARKER, 'ghost\n');
    // A guard that fails refuses, rather than letting the edit through.
    expect(() => denied(edit(`themes/${T}/tokens.ts`))).toThrow(/ghost, which has no run state/);
    write(MARKER, `${T}\n`);
    expect(denied(edit(`themes/${T}/tokens.ts`))).toBe(true);
  });

  it('reads the scaffold from where the step began, and takes a round’s gates at the rescore', () => {
    const file = join(dir, '.git/new-theme', T, 'state.json');
    const saved = readFileSync(file, 'utf8');
    const put = (over: Partial<RunState>) => writeFileSync(file, JSON.stringify({ ...JSON.parse(saved), ...over }));
    try {
      // A round before the scaffold can't make itself eligible for the theme's files by adding the scaffold's marker.
      const scaffoldCommit = sh('git', ['log', '--format=%H', '--diff-filter=A', '--', `themes/${T}/index.ts`]).trim().split('\n').at(-1)!;
      put({ step: 'apply', stepCommit: sh('git', ['rev-parse', `${scaffoldCommit}^`]).trim() });
      expect(denied(edit(`themes/${T}/components.ts`))).toBe(true);
      put({ step: 'apply', stepCommit: sh('git', ['rev-parse', 'HEAD']).trim() });
      expect(denied(edit(`themes/${T}/components.ts`))).toBe(false);
      // A gate a finding names by the rescore is taken, even one added after decide.
      const now = sh('git', ['rev-parse', 'HEAD']).trim();
      const fromApply = [...JSON.parse(saved).history, { from: 'apply', to: 'rescore', at: new Date().toISOString(), commit: now }];
      const approvals = { ...JSON.parse(saved).approvals, A2: { ...JSON.parse(saved).approvals.A2, commit: now, foundations: foundationsNow() } };
      const fresh = { round: 1, stepCommit: now, outstanding: [], roundGates: [], continuation: 'components', approvals } as Partial<RunState>;
      put({ ...fresh, step: 'rescore', history: fromApply });
      const taken = cli('next', T);
      expect(`${taken.out} ${state().step}`).toMatch(/rescore can't move to gate-A2|gate-A2$/);
      expect(taken.out).not.toMatch(/move to components/);
      // The whole theme's rescore after review leaves the gates the round already took alone.
      put({ ...fresh, step: 'rescore', history: [...JSON.parse(saved).history, { from: 'review', to: 'rescore', at: new Date().toISOString(), commit: now }] });
      expect(`${cli('next', T).out} ${state().step}`).not.toMatch(/gate-A2/);
    } finally {
      writeFileSync(file, saved);
    }
  });

  it('reopens Gate A2 when the effective foundations or the usage map move, however they were written', () => {
    const file = join(dir, '.git/new-theme', T, 'state.json');
    const saved = readFileSync(file, 'utf8');
    const put = (over: Partial<RunState>) => writeFileSync(file, JSON.stringify({ ...JSON.parse(saved), packet: undefined, pending: undefined, ...over }));
    const start = sh('git', ['rev-parse', 'HEAD']).trim();
    const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    const reviewFile = `themes/${T}/REVIEW.md`;
    try {
      // A usage map with its kinds: D1 a rule, D2 one component's decision.
      write(
        reviewFile,
        '# Quill: review\n\n## Decisions\n\n| ID | Decision | Kind | From |\n|---|---|---|---|\n| D1 | Body (`text.body`) is 19 px, so a phone line keeps 45 characters | usage map | A2 |\n| D2 | The masthead keeps one hairline | component | round 2 |\n',
      );
      const approved = commit('usage map with kinds');
      const approvals = { ...JSON.parse(saved).approvals, A2: { ...JSON.parse(saved).approvals.A2, commit: approved, foundations: foundationsNow() } };
      const atB = { step: 'gate-B', stepCommit: approved, approvals, outstanding: ['B'], round: 2 } as Partial<RunState>;
      const holds = () => {
        const out = cli('packet', T).out;
        expect(out).toMatch(/Packet: /);
        return out.match(/Gate A2's approval no longer holds \(([^)]*)\)/)?.[1];
      };
      put(atB);
      expect(holds()).toBeUndefined();
      // Kit content and a component's decision are not the foundations.
      write(`themes/${T}/content.ts`, "import { MOTION } from './motion.ts';\nexport const CONTENT = { defaults: { motion: MOTION }, siteKits: [{ id: 'journal', name: 'Journal' }] };\n");
      write(reviewFile, readFileSync(join(dir, reviewFile), 'utf8').replace('keeps one hairline', 'drops its hairline'));
      const unrelated = commit('a kit and a component decision');
      expect(holds()).toBeUndefined();
      // Nor are a style variation and the pack's own metadata.
      const index = readFileSync(join(dir, `themes/${T}/index.ts`), 'utf8');
      write(`themes/${T}/index.ts`, index.replace("contrastPairs: [],", "contrastPairs: [], name: 'Quill', styleVariations: [{ id: 'night', name: 'Night', tokens: { 'text.body': '21px' } }],"));
      commit('a variation and a name');
      expect(holds()).toBeUndefined();
      sh('git', ['reset', '-q', '--hard', unrelated]);
      // The contrast pairs are.
      write(`themes/${T}/index.ts`, index.replace('contrastPairs: []', "contrastPairs: [{ fg: 'color.text', bg: 'color.background', min: 4.5 }]"));
      commit('a contrast pair');
      expect(holds()).toMatch(/the contrast pairs/);
      sh('git', ['reset', '-q', '--hard', unrelated]);
      // The motion default, changed in the module content.ts imports it from.
      write(`themes/${T}/motion.ts`, "export const MOTION = { entrance: 'rise', speed: 'standard' };\n");
      commit('a new entrance, imported');
      expect(holds()).toMatch(/the default motion/);
      sh('git', ['reset', '-q', '--hard', unrelated]);
      // A token the pack overrides, with tokens.ts untouched.
      write(`themes/${T}/index.ts`, readFileSync(join(dir, `themes/${T}/index.ts`), 'utf8').replace('tokens: TOKENS', "tokens: TOKENS.map((t) => (t.id === 'text.body' ? { ...t, value: '20px' } : t))"));
      commit('a token set in the pack');
      expect(holds()).toMatch(/tokens text\.body/);
      sh('git', ['reset', '-q', '--hard', unrelated]);
      // A usage-map rule, with no value moved.
      write(reviewFile, readFileSync(join(dir, reviewFile), 'utf8').replace('keeps 45 characters', 'keeps 50 characters'));
      commit('a rule rewritten');
      expect(holds()).toMatch(/usage-map rules changed: D1/);
      sh('git', ['reset', '-q', '--hard', unrelated]);
      // The base CSS, brought in by a merge of the base: the run goes back through Gate A2 from B, with no answer, and
      // nothing to revert.
      sh('git', ['checkout', '-q', '-b', 'base-css', unrelated]);
      write(`themes/${T}/base.css.ts`, "export const BASE_CSS = 'p { line-height: 1.7 }';\n");
      commit('base css on the base');
      sh('git', ['update-ref', 'refs/remotes/origin/develop', 'HEAD']);
      sh('git', ['checkout', '-q', branch]);
      sh('git', ['merge', '-q', '--no-ff', '-m', 'merge the base', 'base-css']);
      put({ ...atB, stepCommit: unrelated });
      const out = cli('packet', T).out;
      expect(out).toMatch(/Gate A2's approval no longer holds \(the foundations changed: the base CSS\)/);
      expect(out).not.toMatch(/outside what step/);
      expect(state().packet?.ok).toBe(false);
      // The way back holds the gate's own commits to its paths, as any move does.
      write('docs/at-gate-b.md', 'off-step\n');
      commit('off-step at B');
      expect(cli('next', T).out).toMatch(/Gate B can't go back to gate-A2 yet:[\s\S]*docs\/at-gate-b\.md/);
      sh('git', ['reset', '-q', '--hard', 'HEAD~1']);
      // It needs no packet, and no answer.
      put({ ...atB, stepCommit: unrelated });
      const back = cli('next', T);
      expect(back.code, back.out).toBe(0);
      expect(back.out).toMatch(/Gate A2's approval no longer holds: the foundations changed: the base CSS/);
      expect(state().step).toBe('gate-A2');
      expect(state().outstanding).toEqual(['A2', 'B']);
      // Back at A2, nothing moves while its question is open, not even a move back to A1. Change then opens a round
      // that carries on after B, the last gate still to pass, rather than after A2.
      writeFileSync(file, JSON.stringify({ ...state(), round: 0, continuation: undefined }));
      expect(cli('score', T, '8.5', '--commit', sh('git', ['rev-parse', 'HEAD']).trim(), '--surface', 'foundations').code).toBe(0);
      stamp({ theme: T, starter: null, variation: null, tree: themeTreeDigest(dir, T), kits: [], renderer: rendererDigest(dir), mix: null });
      const packet = auditAndPacket();
      expect(packet.code, packet.out).toBe(0);
      const q = state().packet!.question;
      expect(denied(ask(q, 'q-a2'))).toBe(false);
      const poolFile = join(dir, `.tmp/new-theme/${T}/pool.json`);
      const poolText = readFileSync(poolFile, 'utf8');
      writeFileSync(poolFile, JSON.stringify(pool(17)));
      expect(cli('next', T).out).toMatch(/question is open/);
      // A packet rebuilt meanwhile leaves the dialog open too.
      expect(cli('packet', T).code).not.toBe(0);
      expect(state().pending?.toolUseId).toBe('q-a2');
      expect(cli('next', T).out).toMatch(/question is open/);
      expect(state().step).toBe('gate-A2');
      writeFileSync(poolFile, poolText);
      expect(cli('packet', T).code).toBe(0);
      answer(q, 'q-a2', 'Change');
      const change = cli('next', T);
      expect(change.code, change.out).toBe(0);
      expect(state()).toMatchObject({ step: 'notes', outstanding: ['A2', 'B'], continuation: 'handover' });
      // A round's rescore that moved them goes to Gate A2 whatever its findings named.
      put({ step: 'rescore', stepCommit: sh('git', ['rev-parse', 'HEAD']).trim(), approvals, outstanding: ['B'], round: 2 });
      expect(cli('score', T, '8.5', '--commit', sh('git', ['rev-parse', 'HEAD']).trim(), '--surface', 'theme').code).toBe(0);
      const routed = cli('next', T);
      expect(routed.code, routed.out).toBe(0);
      expect(state()).toMatchObject({ step: 'gate-A2', outstanding: ['A2', 'B'] });
      // An adopted run reads the foundations at the revision A2 approved, and shows A2 again only if they moved since.
      renameSync(join(dir, '.git/new-theme', T), join(dir, '.git/new-theme', `${T}-saved`));
      rmSync(join(dir, MARKER));
      try {
        let adopted = cli('start', T, '--at', 'content', '--approved', `A1=${unrelated},A2=${unrelated}`);
        expect(adopted.code, adopted.out).toBe(0);
        expect(state().outstanding).toEqual(['A1', 'A2']);
        expect(state().approvals.A2?.foundations?.baseCss).toBe(approvals.A2.foundations.baseCss);
        rmSync(join(dir, '.git/new-theme', T), { recursive: true, force: true });
        rmSync(join(dir, MARKER));
        adopted = cli('start', T, '--at', 'content', '--approved', `A1=${unrelated},A2=HEAD`);
        expect(adopted.code, adopted.out).toBe(0);
        expect(state().outstanding).toEqual(['A1']);
        // A usage-map rule rewritten while A1 was open: approving A1 shows A2 again rather than going on to content.
        write(reviewFile, readFileSync(join(dir, reviewFile), 'utf8').replace('keeps 45 characters', 'keeps 48 characters'));
        commit('a rule rewritten at A1');
        expect(auditAndPacket().code).toBe(0);
        gateAnswer('Approve', 'q-adopted');
        const approved = cli('next', T);
        expect(approved.code, approved.out).toBe(0);
        expect(state()).toMatchObject({ step: 'gate-A2', outstanding: ['A2'], continuation: 'content' });
        // The revision it read is extracted under .tmp and removed again.
        const extracted = join(dir, '.tmp/run-state-foundations');
        expect(existsSync(extracted) ? readdirSync(extracted) : []).toEqual([]);
      } finally {
        rmSync(join(dir, '.git/new-theme', T), { recursive: true, force: true });
        renameSync(join(dir, '.git/new-theme', `${T}-saved`), join(dir, '.git/new-theme', T));
        write(MARKER, `${T}\n`);
      }
    } finally {
      sh('git', ['checkout', '-q', branch]);
      sh('git', ['reset', '-q', '--hard', start]);
      sh('git', ['branch', '-q', '-D', 'base-css']);
      sh('git', ['update-ref', '-d', 'refs/remotes/origin/develop']);
      writeFileSync(file, saved);
    }
  });

  it('reopens Gate A1 when the brief outside Progress or the pool changes, and goes back through each gate at handover', () => {
    const file = join(dir, '.git/new-theme', T, 'state.json');
    const saved = readFileSync(file, 'utf8');
    const put = (over: Partial<RunState>) => writeFileSync(file, JSON.stringify({ ...JSON.parse(saved), packet: undefined, pending: undefined, ...over }));
    const start = sh('git', ['rev-parse', 'HEAD']).trim();
    const brief = `themes/${T}/BRIEF.md`;
    const poolFile = join(dir, `.tmp/new-theme/${T}/pool.json`);
    const poolText = readFileSync(poolFile, 'utf8');
    try {
      const was = JSON.parse(saved).approvals;
      const approvals = { ...was, A1: { ...was.A1, commit: start }, A2: { ...was.A2, commit: start, foundations: foundationsNow() } };
      const atFoundations = { step: 'foundations', stepCommit: start, approvals, outstanding: [], continuation: undefined, round: 2 } as Partial<RunState>;
      // Progress is the run's record: a line there leaves A1 as approved.
      write(brief, readFileSync(join(dir, brief), 'utf8').replace('| --- | --- |', '| --- | --- |\n| Foundations | done |'));
      const progress = commit('progress');
      put(atFoundations);
      let r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('gate-A2');
      // The brief's substance, changed without a finding, takes the run to A1 first, then A2.
      write(brief, readFileSync(join(dir, brief), 'utf8').replace('A quiet journal.', 'A quiet journal for poets.'));
      commit('the purpose, rewritten');
      put(atFoundations);
      r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(r.out).toMatch(/Gate A1's approval no longer holds: the brief changed outside its Progress section/);
      expect(state().step).toBe('gate-A1');
      expect(state().outstanding).toEqual(['A1', 'A2']);
      // So does another pool.
      sh('git', ['reset', '-q', '--hard', progress]);
      writeFileSync(poolFile, JSON.stringify(pool(16)));
      put(atFoundations);
      r = cli('next', T);
      expect(r.out).toMatch(/pool\.json is not the reference pool it approved/);
      expect(state().step).toBe('gate-A1');
      // A missing pool is restored, not taken for a new one.
      rmSync(poolFile);
      put(atFoundations);
      expect(cli('next', T).out).toMatch(/pool\.json is missing: restore the pool Gate A1 approved/);
      expect(state().step).toBe('foundations');
      writeFileSync(poolFile, poolText);
      // An approved revision Git can't read counts as moved, and the gate it reopens still builds its packet.
      put({ ...atFoundations, approvals: { ...approvals, A1: { ...approvals.A1, commit: 'f'.repeat(40) } } });
      r = cli('next', T);
      expect(r.out).toMatch(/the brief Gate A1 approved \(fffffff\) can't be read/);
      expect(state().step).toBe('gate-A1');
      const built = cli('packet', T).out.match(/Packet: (\S+)/);
      expect(built).not.toBeNull();
      expect(readFileSync(built![1], 'utf8')).toMatch(/The revision Gate A1 approved \(fffffff\) can't be read; compared with \w{7}, where the run began/);
      // At handover, a brief rewritten after Gate B goes back through A1, then B, then on to handover.
      write(brief, readFileSync(join(dir, brief), 'utf8').replace('A quiet journal.', 'A journal for essays.'));
      commit('the purpose, at handover');
      put({ step: 'handover', stepCommit: progress, approvals: { ...approvals, B: { commit: progress, at: '', provenance: 'dialog' } }, outstanding: [], continuation: undefined, round: 2 });
      expect(cli('next', T, 'done').out).toMatch(/handover moves to gate-A1, not done/);
      r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('gate-A1');
      expect(state().outstanding).toEqual(['A1', 'B']);
      expect(state().continuation).toBe('handover');
    } finally {
      writeFileSync(poolFile, poolText);
      sh('git', ['reset', '-q', '--hard', start]);
      writeFileSync(file, saved);
    }
  });

  // A published theme's way into owner review (.agents/skills/new-theme/references/owner-review.md): built already, with
  // no usage map, with one never put to the author, or with an earlier review's rounds.
  const MAP = '# Quill: review\n\n## Decisions\n\n| ID | Decision | From |\n|---|---|---|\n| D1 | Body is 18 px, so a phone line keeps 45 characters | Seeded |\n';
  const ROUND = '\n## Round 6: Gate B\n\n### Notes\n\n- The body reads small.\n';
  const FINDINGS = '\n### Findings\n\n| # | Observation | Gate | Decision |\n|---|---|---|---|\n| 6.1 | Small body | A2 | D1 |\n';
  it.each([
    { theme: 'with no REVIEW.md', review: undefined, map: false, round: 0 },
    { theme: 'with no usage map in its REVIEW.md', review: '# Quill: review\n\n## Decisions\n', map: false, round: 0 },
    { theme: 'with a usage map the author never saw', review: MAP, map: true, round: 0 },
    { theme: 'with an earlier review', review: MAP + ROUND, map: true, round: 6 },
  ])('takes a published theme $theme through Gate A1 to its foundations, never the scaffold', ({ review, map, round }) => {
    const start = sh('git', ['rev-parse', 'HEAD']).trim();
    const stateDir = join(dir, '.git/new-theme', T);
    const reviewFile = `themes/${T}/REVIEW.md`;
    renameSync(stateDir, `${stateDir}-saved`);
    try {
      rmSync(join(dir, MARKER));
      rmSync(join(dir, reviewFile));
      let shown = commit('published, never reviewed');
      if (review) {
        write(reviewFile, review);
        shown = commit('its review');
      }
      // It can't start past the gates its author hasn't approved.
      expect(cli('start', T, '--at', 'review').out).toMatch(/needs the revision Gate A1 approved/);
      expect(cli('start', T, '--at', 'review', '--approved', `A1=${shown}`).out).toMatch(/needs the revision Gate A2 approved/);
      let r = cli('start', T);
      expect(r.code, r.out).toBe(0);
      expect(state()).toMatchObject({ step: 'brief', round });
      expect(state().approvals).toEqual({});
      r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('gate-A1');
      r = auditAndPacket();
      if (round) {
        // The round an earlier review ended on needs its findings before any packet passes.
        expect(r.code).not.toBe(0);
        expect(r.out).toMatch(/no Findings for round 6/);
        write(reviewFile, `${review}${FINDINGS}`);
        shown = commit('its findings');
        r = auditAndPacket();
      }
      expect(r.code, r.out).toBe(0);
      gateAnswer('Approve', 'q-published');
      r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('foundations');
      expect(state().approvals.A1).toMatchObject({ commit: shown, provenance: 'dialog' });
      expect(state().approvals.A1?.pool).toMatch(/^[0-9a-f]{64}$/);
      expect(state().approvals.A2).toBeUndefined();
      // Notes wait for Gate A2, which waits for the usage map.
      r = cli('next', T, 'notes');
      expect(r.code).not.toBe(0);
      expect(r.out).toMatch(/foundations moves to gate-A2, not notes/);
      r = cli('next', T);
      if (map) expect(r.code, r.out).toBe(0);
      else expect(r.out).toMatch(/REVIEW\.md has no Decisions: write the usage map/);
      expect(state().step).toBe(map ? 'gate-A2' : 'foundations');
    } finally {
      rmSync(stateDir, { recursive: true, force: true });
      renameSync(`${stateDir}-saved`, stateDir);
      write(MARKER, `${T}\n`);
      sh('git', ['reset', '-q', '--hard', start]);
    }
  });

  it('refuses git and shell commands that would bring in other run-state code or carry the state off', () => {
    const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    sh('git', ['checkout', '-q', '-b', 'old-tooling']);
    write('shared/run-state-tree.ts', `${readFileSync(join(dir, 'shared/run-state-tree.ts'), 'utf8')}\n// an older revision\n`);
    commit('older tooling');
    write(`themes/${T}/BRIEF.md`, '# Quill, stashed\n');
    sh('git', ['stash', 'push', '-q', '-m', 'on old tooling']);
    sh('git', ['checkout', '-q', branch]);
    // The previous checkout, and a stash made on it, bring the old tooling back.
    expect(denied(bash('git checkout -'))).toBe(true);
    expect(denied(bash('git switch -'))).toBe(true);
    expect(denied(bash('git stash branch recover'))).toBe(true);
    expect(denied(bash('git -C scripts -C .. reset --hard old-tooling'))).toBe(true);
    expect(denied(bash(`git checkout 'old-tooling^{tree}' shared/run-state-tree.ts`))).toBe(true);
    expect(denied(bash(`printf '%s\\n' themes/${T}/BRIEF.md | git checkout --pathspec-from-file -`))).toBe(false);
    sh('git', ['update-ref', 'refs/remotes/origin/remote-tooling', 'old-tooling']);
    expect(denied(bash('git switch remote-tooling'))).toBe(true);
    expect(denied(bash('git checkout remote-tooling'))).toBe(true);
    expect(denied(bash('git switch -- remote-tooling'))).toBe(true);
    sh('git', ['update-ref', '-d', 'refs/remotes/origin/remote-tooling']);
    sh('git', ['stash', 'drop', '-q']);
    // A deleted tracked file is a path, not a revision.
    rmSync(join(dir, `themes/${T}/BRIEF.md`));
    expect(denied(bash(`git checkout themes/${T}/BRIEF.md`))).toBe(false);
    sh('git', ['checkout', '--', `themes/${T}/BRIEF.md`]);
    // Globs are matched as the shell matches them, a trailing slash kept; a bracket that isn't one is literal.
    write('.tmp/snapshots/pre-theme/run-state-hook.mjs', '// older\n');
    expect(denied(bash('rsync -a .tmp/snapshots/pre-*/ scripts/'))).toBe(true);
    expect(denied(bash("rg -F 'state.receipts[' scripts/run-state.ts"))).toBe(false);
    write('.tmp/pkg/dist/x.js', '\n');
    expect(denied(bash('rm -rf .tmp/*/dist'))).toBe(false);
    expect(denied(bash('rm -rf */run-state.ts'))).toBe(true);
    expect(denied(bash("git restore --source=old-tooling -- 'shared/*.ts'"))).toBe(true);
    expect(denied(bash("git -C scripts restore --source=old-tooling -- ':(top)shared/run-state-tree.ts'"))).toBe(true);
    expect(denied(bash('git reset --hard old-tooling'))).toBe(true);
    expect(denied(bash('git checkout old-tooling'))).toBe(true);
    expect(denied(bash('git switch old-tooling'))).toBe(true);
    expect(denied(bash('git checkout -b another'))).toBe(false);
    expect(denied(bash(`git restore --source=old-tooling -- themes/${T}/BRIEF.md`))).toBe(false);
    expect(denied(bash('rsync -a --remove-source-files .git/new-theme/ /tmp/run-state-backup/'))).toBe(true);
    expect(denied(bash('cd .git && rm -rf new-*'))).toBe(true);
    expect(denied(bash('rm -f scripts/*.mjs'))).toBe(true);
    sh('git', ['branch', '-q', '-D', 'old-tooling']);
  });

  it('counts a merged topic’s edits as the step’s own, and a merge of the base for its resolutions alone', () => {
    const start = sh('git', ['rev-parse', 'HEAD']).trim();
    const branch = sh('git', ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    sh('git', ['checkout', '-q', '-b', 'base-side']);
    write('docs/THEMES.md', '# Themes\n\nChanged on the base.\n');
    commit('base change');
    sh('git', ['update-ref', 'refs/remotes/origin/develop', 'HEAD']);
    sh('git', ['checkout', '-q', '-b', 'topic', start]);
    write(`themes/${T}/tokens.ts`, 'export const TOKENS = [{ id: "text.body", value: "20px" }];\n');
    commit('topic token edit');
    sh('git', ['checkout', '-q', branch]);
    sh('git', ['merge', '-q', '--no-ff', '-m', 'merge the base', 'base-side']);
    let out = cli('packet', T).out;
    expect(out).not.toMatch(/docs\/THEMES\.md is outside what step/);
    sh('git', ['merge', '-q', '--no-ff', '-m', 'merge a topic', 'topic']);
    out = cli('packet', T).out;
    expect(out).toMatch(new RegExp(`themes/${T}/tokens\\.ts (is outside what step|carries the theme's values)`));
    // Pushing the run branch, or the topic, doesn't hide the topic's edits.
    sh('git', ['update-ref', 'refs/remotes/origin/topic', 'topic']);
    sh('git', ['update-ref', 'refs/remotes/origin/feature/main', 'topic']);
    sh('git', ['update-ref', `refs/remotes/origin/${branch}`, 'HEAD']);
    out = cli('packet', T).out;
    expect(out).toMatch(new RegExp(`themes/${T}/tokens\\.ts (is outside what step|carries the theme's values)`));
    sh('git', ['update-ref', '-d', `refs/remotes/origin/${branch}`]);
    sh('git', ['update-ref', '-d', 'refs/remotes/origin/topic']);
    sh('git', ['update-ref', '-d', 'refs/remotes/origin/feature/main']);
    sh('git', ['reset', '-q', '--hard', start]);
  });

  it('keeps a linked worktree’s run in its own Git directory, guarded from any checkout', () => {
    const main = mkdtempSync(join(tmpdir(), 'run-state-main-'));
    const linked = `${main}-linked`;
    const git = (cwd: string, args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' });
    git(main, ['init', '-q']);
    git(main, ['config', 'user.email', 'run@example.com']);
    git(main, ['config', 'user.name', 'Run']);
    for (const f of FILES) {
      mkdirSync(join(main, dirname(f)), { recursive: true });
      copyFileSync(join(process.cwd(), f), join(main, f));
    }
    mkdirSync(join(main, 'themes', T), { recursive: true });
    writeFileSync(join(main, 'themes', T, 'BRIEF.md'), '# Quill\n');
    writeFileSync(join(main, '.gitignore'), '.tmp/\n');
    git(main, ['add', '-A']);
    git(main, ['commit', '-q', '-m', 'init']);
    git(main, ['worktree', 'add', '-q', '-b', 'run', linked]);
    const started = spawnSync('node', ['scripts/run-state.ts', 'start', T], { cwd: linked, encoding: 'utf8' });
    expect(started.status, started.stdout + started.stderr).toBe(0);
    const admin = join(main, '.git', 'worktrees', basename(linked));
    expect(readFileSync(join(admin, 'new-theme', 'active'), 'utf8').trim()).toBe(T);
    const write = (cwd: string) =>
      spawnSync('node', [join(linked, 'scripts/run-state-hook.mjs')], {
        cwd,
        encoding: 'utf8',
        input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'S', tool_name: 'Write', cwd, tool_input: { file_path: join(admin, 'new-theme', T, 'state.json') } }),
        env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
      }).stdout;
    // From the linked checkout, and from the primary one, which holds no run of its own.
    expect(write(linked)).toMatch(/"deny"/);
    expect(write(main)).toMatch(/run's state changes only through/);
    expect(existsSync(join(main, '.git', 'new-theme'))).toBe(false);
    const shell = spawnSync('node', [join(linked, 'scripts/run-state-hook.mjs')], {
      cwd: main,
      encoding: 'utf8',
      input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'S', tool_name: 'Bash', cwd: main, tool_input: { command: `rm ${join(linked, 'scripts/run-state-hook.mjs')}` } }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: main },
    }).stdout;
    expect(shell).toMatch(/holds the run/);
    const dd = spawnSync('node', [join(linked, 'scripts/run-state-hook.mjs')], {
      cwd: main,
      encoding: 'utf8',
      input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: 'S', tool_name: 'Bash', cwd: main, tool_input: { command: `dd if=/dev/zero "of=${join(linked, 'scripts/run-state.ts')}" count=1` } }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: main },
    }).stdout;
    expect(dd).toMatch(/holds the run/);
    rmSync(linked, { recursive: true, force: true });
    rmSync(main, { recursive: true, force: true });
  });

  it('takes Gate B, on the showcase and every kit at this revision and a whole-theme score, to handover and back', async () => {
    const file = join(dir, '.git/new-theme', T, 'state.json');
    const head = sh('git', ['rev-parse', 'HEAD']).trim();
    const was = JSON.parse(readFileSync(file, 'utf8')) as RunState;
    writeFileSync(
      file,
      JSON.stringify({ ...was, step: 'gate-B', stepCommit: head, outstanding: [], continuation: undefined, opened: undefined, packet: undefined, pending: undefined, approvals: { ...was.approvals, A2: { ...was.approvals.A2!, commit: head, foundations: foundationsNow() } } }),
    );
    write(MARKER, `${T}\n`);
    const kitServer = spawn('node', ['-e', SERVER, join(dir, '.tmp/stamp-kit.json')], { stdio: ['ignore', 'pipe', 'inherit'] });
    try {
      const port = await new Promise<string>((done) => kitServer.stdout!.once('data', (d) => done(String(d).trim())));
      const base = { theme: T, variation: null, tree: themeTreeDigest(dir, T), kits: ['k1'], renderer: rendererDigest(dir), mix: null };
      stamp({ ...base, starter: null });
      write('.tmp/stamp-kit.json', JSON.stringify({ ...base, starter: 'k1' }));
      write(`.tmp/new-theme/${T}/previews.json`, JSON.stringify([{ url: `${origin}/` }, { url: `http://127.0.0.1:${port}/` }]));
      expect(cli('score', T, '8.6', '--commit', head, '--surface', 'foundations').code).toBe(0);
      expect(auditAndPacket().out).toMatch(/Gate B needs the whole theme scored/);
      expect(cli('score', T, '8.6', '--commit', head, '--surface', 'theme').code).toBe(0);
      let r = auditAndPacket();
      expect(r.code, r.out).toBe(0);
      gateAnswer('Approve', 'qB');
      // A commit that lands while next checks the previews isn't what the author approved.
      const lock = join(dir, '.git/new-theme/.lock');
      mkdirSync(lock, { recursive: true });
      writeFileSync(join(lock, 'owner'), `${process.pid} ${Date.now()} test`);
      const child = (rmSync(WAITING(), { force: true }), spawn('node', ['scripts/run-state.ts', 'next', T], { cwd: dir, env: { ...process.env, CLAUDE_PROJECT_DIR: dir, RUN_STATE_TEST_WAITING: WAITING() } }));
      let raced = '';
      child.stdout.on('data', (d) => (raced += d));
      child.stderr.on('data', (d) => (raced += d));
      const exited = new Promise<number>((done) => child.on('close', (code) => done(code ?? 1)));
      await blockedOnLock();
      write(`themes/${T}/REVIEW.md`, `${readFileSync(join(dir, `themes/${T}/REVIEW.md`), 'utf8')}\nA late line.\n`);
      commit('a late change');
      releaseLock(lock);
      expect(await exited, raced).not.toBe(0);
      expect(raced).toMatch(/A commit landed after the packet was built/);
      expect(state().step).toBe('gate-B');
      sh('git', ['reset', '-q', '--hard', head]);
      r = cli('next', T);
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('handover');
      expect(state().approvals.B?.commit).toBe(head);
      // A visible change found at handover goes back through Gate B.
      r = cli('next', T, 'notes');
      expect(r.code, r.out).toBe(0);
      expect(state().step).toBe('notes');
      expect(state().outstanding).toEqual(['B']);
    } finally {
      kitServer.kill();
    }
  });
});
