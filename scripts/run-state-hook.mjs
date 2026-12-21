#!/usr/bin/env node
// The entry the hooks in .claude/settings.json run (#103). Plain JavaScript, so a session in a checkout that holds no
// new-theme run pays one Node start and a few file checks, whatever Node it runs: the guards themselves
// (scripts/run-state-hook.ts) load only when the checkout's Git directory holds `new-theme/active`.
//
// The run is found by walking up, from the file a tool would change, the event's `cwd` and the launch directory in
// turn, to the first checkout whose Git directory holds `new-theme/active` (a linked worktree's `.git` file names its
// own): a session working in a worktree, its Studio submodule or a scratch folder still meets the run of the checkout
// it touches. While a run is active a guard that can't load or fails refuses the tool call, and `"onFailure": "block"`
// in settings does the same if this process can't start at all.

import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  input = {};
}
const event = input.hook_event_name ?? '';

/** A checkout's Git directory, or nothing when `dir` holds no `.git`. */
function gitDir(dir) {
  const dotGit = join(dir, '.git');
  try {
    if (statSync(dotGit).isDirectory()) return dotGit;
    const pointer = /^gitdir:\s*(.+)$/m.exec(readFileSync(dotGit, 'utf8'));
    return pointer ? resolve(dir, pointer[1].trim()) : undefined;
  } catch {
    return undefined;
  }
}

/** The first checkout up from `from` that holds a run, with its marker: a theme ID, or why it can't be read. */
function find(from) {
  let dir = resolve(from);
  for (;;) {
    // A checkout, or a Git directory itself (`.git`, or a linked worktree's `.git/worktrees/<name>`, whose `gitdir`
    // file names the worktree's `.git`): a path inside one belongs to that checkout's run.
    let git = gitDir(dir);
    let root = dir;
    if (!git && basename(dir) === '.git') {
      git = dir;
      root = dirname(dir);
    } else if (!git) {
      try {
        const pointer = readFileSync(join(dir, 'gitdir'), 'utf8').trim();
        readFileSync(join(dir, 'commondir'));
        git = dir;
        root = dirname(resolve(dir, pointer));
      } catch {
        // Not a worktree's Git directory.
      }
    }
    if (git) {
      try {
        return { root, active: readFileSync(join(git, 'new-theme', 'active'), 'utf8').trim() || '(empty marker)' };
      } catch (e) {
        // Only a marker that isn't there means no run here; one that can't be read is a run the guards can't see.
        if (e?.code !== 'ENOENT' && e?.code !== 'ENOTDIR') return { root, active: '(unreadable marker)' };
      }
    }
    const up = dirname(dir);
    if (up === dir) return undefined;
    dir = up;
  }
}

const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
const base = input.cwd || process.cwd();
// A shell command may reach another checkout by naming it (`git -C <dir>`, an absolute path): its run counts too.
const named = [];
if (typeof input.tool_input?.command === 'string') {
  // Words as the shell splits them, quotes keeping spaces in.
  const words = [];
  for (const m of input.tool_input.command.matchAll(/'([^']*)'|"((?:[^"\\]|\\.)*)"|([^\s;&|()<>'"`=]+)/g)) words.push(m[1] ?? m[2] ?? m[3]);
  words.forEach((word, k) => {
    // `of=/path`, `--target=/path`: the value after the name.
    const w = word.replace(/^[\w-]+=(?=[/~])/, '');
    if (w.startsWith('/') || w.startsWith('~/')) named.push(resolve(base, w.replace(/^~/, process.env.HOME ?? '~')));
    else if (words[k - 1] === '-C') named.push(resolve(base, w));
  });
}
const starts = [typeof target === 'string' ? dirname(resolve(base, target)) : undefined, input.cwd, process.env.CLAUDE_PROJECT_DIR, process.cwd(), ...named.slice(0, 16)];
let found;
for (const s of starts) if (s && (found = find(s))) break;
const root = found?.root;
const active = found?.active;

if (active) {
  try {
    const { run } = await import('./run-state-hook.ts');
    await run(input, root, active);
  } catch (e) {
    const reason = `new-theme run: the run-state hook failed (${e && e.message ? e.message : e}); fix it before going on`;
    if (event === 'PreToolUse') {
      process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }));
    } else process.stderr.write(reason + '\n');
  }
}
