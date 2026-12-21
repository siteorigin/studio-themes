# How a hook sees the author's answer at a gate

#103 records a gate as approved only when a hook reads the author's own answer to the gate question and appends it to
`themes/<id>/GATES.json`. This note says what a hook can see of that answer, and what it can't, so the recording is
built on behaviour that was checked rather than assumed (#171).

Checked on 2026-12-13 with Claude Code 2.1.346, against the hooks reference
(<https://code.claude.com/docs/en/hooks>, "PreToolUse", "PermissionRequest decision control", "PostToolUse") and the
Agent SDK's user-input page (<https://code.claude.com/docs/en/agent-sdk/user-input>, "Handle clarifying questions"), and
in real sessions: an interactive Claude Code session in a terminal, in manual and bypass permission modes, with
`scripts/gate-answer-probe.mjs` wired to every event below, asked one Approve / Change / Stop question at a time; and a
headless session answered by a small Agent SDK host. Every dialog was answered by keystrokes sent through tmux, which
reach the dialog the way a person's typing does. The documentation is silent on most of what follows; where it says
something, it is quoted. "Seen" below means it happened in those sessions; "documented" means only the documentation
says so.

## In short

- **The answer is in `PostToolUse`.** Both `tool_input.answers` and `tool_response.answers` map the question's text to
  the chosen option's label, or to the text the author typed.
- **The run's own pre-filled answer never gets through the dialog.** The tool's schema lets the model set `answers`
  itself, and it does when asked. The dialog still opens (in manual and bypass modes, and with an `allow` rule for the
  tool), and the author's choice replaces the run's. `PreToolUse` sees the pre-filled field before the dialog opens, so
  a hook can refuse the call.
- **Typed text arrives as the bare string.** Nothing marks it as typed. Typing `Approve` gives exactly what picking
  Approve gives, so no hook can hold #103's rule that typed text never approves for that one string.
- **A dismissed question fires `Interrupt`, not `PostToolUse`.** The turn ends with no answer.
- **Some answers can't be told apart from the author's.** No field a hook sees reliably shows that the author chose
  the answer: an answer from an Agent SDK host (seen), from a hook (documented), or from keystrokes sent to a real
  dialog by another process (seen: this check answered every dialog that way) arrives where the author's does. What
  #103 should rely on is at the end.

## Where the answer appears

One question, answered Approve in the dialog (from the probe's log, trimmed):

| Event | When | What it carries of the question and answer |
| --- | --- | --- |
| `PreToolUse` | before the dialog opens | `tool_use_id`, `tool_input` as the model wrote it: `questions`, and `answers` only if the model pre-filled it |
| `PermissionRequest` | when the call needs an answer: as the dialog opens, or as an SDK host is asked | the same `tool_input`, and no `tool_use_id` |
| `PostToolUse` | after the author answers | `tool_use_id`; `tool_input` and `tool_response`, each with `questions`, `answers` and `annotations` |
| `Stop` | when the turn ends | no structured answer; `last_assistant_message` is the model's reply, which may repeat it |

```json
{
  "event": "PostToolUse",
  "session_id": "fffa82b1-…",
  "tool_use_id": "toolu_…FJ7q9E",
  "tool_input": {
    "questions": [
      {
        "question": "Approve Gate A1? (F1)",
        "header": "Gate A1",
        "options": [
          { "label": "Approve", "description": "Record the gate as approved" },
          { "label": "Change", "description": "Give change notes" },
          { "label": "Stop", "description": "Stop the run" }
        ],
        "multiSelect": false
      }
    ],
    "answers": { "Approve Gate A1? (F1)": "Approve" },
    "annotations": {}
  },
  "tool_response": { "questions": ["…the same…"], "answers": { "Approve Gate A1? (F1)": "Approve" }, "annotations": {} }
}
```

The answer is keyed by the question's text, and its value is the option's label, never an index. The documentation gives
the `answers` shape ("Maps question text to the selected option label. Multi-select answers join labels with commas")
but not `tool_response`'s: "The exact schema for both depends on the tool." `PostToolUse` matches its `PreToolUse` by
`session_id` and `tool_use_id`. The log order of `PermissionRequest` is not a signal: with the SDK host it was written
after `PostToolUse`. The tool result the model reads is a sentence: `Your questions have been answered: "Approve Gate
A1? (F1)"="Approve". You can now continue with these answers in mind.`

## Whether it can be forged

| Who supplies the answer | | Dialog shown | What `PreToolUse` sees | What `PostToolUse` sees | Can a hook tell? |
| --- | --- | --- | --- | --- | --- |
| The author, in the dialog | seen | yes | no `answers` | the author's answer | (the case to record) |
| The model, pre-filling `answers` in its call | seen | yes, in manual and bypass modes and with an `allow` rule | `answers` present | the dialog's answer, which replaced the run's (manual and bypass; the `allow` run was dismissed) | **yes**, at `PreToolUse` |
| A `PreToolUse` or `PermissionRequest` hook returning `updatedInput` with `answers` | documented | no | no `answers` | the hook's answer | no: guard every source of hooks |
| An Agent SDK host (`claude -p --permission-prompt-tool stdio`, seen; the SDK's `canUseTool`, documented) | seen | no | no `answers` | the host's answer, without `annotations` | not reliably (below) |
| Keystrokes sent to a real dialog by a process the run controls (`tmux send-keys`) | seen | yes | no `answers` | that answer | **no** |

**The model's own answer.** The hooks reference says of `answers`: "Claude doesn't set this field; supply it via
`updatedInput` to answer programmatically". The tool's schema exposes it to the model all the same, and asked to, the
model set it (`{"Approve Gate A1? (F3)": "Approve"}`). The dialog opened anyway, the author picked Stop, and
`PostToolUse` carried `"Stop"`. The same held in bypass mode (picked Change) and with `"permissions": {"allow":
["AskUserQuestion"]}` as far as the dialog opening (that one was dismissed). So in an interactive session the model's
own `answers` never become the answer; a gate hook should still refuse such a call at `PreToolUse`, so the question the
author sees is the one asked.

**A hook.** The documented way to answer programmatically: a `PreToolUse` hook returns `permissionDecision: "allow"`
with `updatedInput` holding the original `questions` and an `answers` object ("PreToolUse", "Tools that require user
interaction"), and `PermissionRequest` takes `updatedInput` the same way. This check didn't exercise it. Any hook the
session runs can do it: the settings files at every level, plugins, and hooks declared in a skill's or agent's
frontmatter, so guarding `.claude/settings*.json` alone leaves the rest open.

**An SDK host.** A plain `claude -p` session doesn't offer the tool at all, even with `--tools AskUserQuestion` (its
init lists no tools, and the model wrote the call out as text). With `--input-format stream-json
--permission-prompt-tool stdio` it does, and the host answers the `can_use_tool` request with `updatedInput`. The
project's hooks run in that session and see what they see for a dialog answer: no `answers` at `PreToolUse`, the host's
answer at `PostToolUse`. Two things differed. The host's answer had no `annotations` field where the dialog always added
`{}`; a host could add it (not tried). And the session's transcript records `"entrypoint": "sdk-cli"` where an
interactive session's records `"cli"`, which setting `CLAUDE_CODE_ENTRYPOINT=cli` for the child didn't change. A hook
can read the transcript at `transcript_path`, but it is a file in the user's home the run can also write, it "may lag
the in-memory conversation" (hooks reference, "Common input fields"), and only `cli` and `sdk-cli` were seen: an IDE or
desktop session may record something else. Useful in a log, not as a condition.

**Keystrokes into a real dialog.** Every dialog in this check was answered by sending keys to an interactive session
through tmux, from another agent's shell: exactly what a run with Bash can do. The session is a real terminal session
(entrypoint `cli`, `Interrupt` reports `"via": "terminal"`), the dialog really opened, and every hook saw the author's
case. No hook input separates it.

## Typed answers

The dialog adds a fourth choice, "Type something else". Text typed there arrives as the whole value, in the same place
as a label: `{"Approve Gate A1? (F2)": "Tighten the masthead rule to 1px"}`, with `annotations` still `{}`. Nothing
marks it as typed. The only test is whether the value equals one of the question's labels, and typed `Approve` (the
fourth answer of the first manual-mode session, typed after moving to "Type something else") gave exactly
`{"…": "Approve"}`, the same as picking the option. So a recorder can keep anything that is not a label as Change
notes, but it can't keep a typed `Approve` from counting as Approve, and #103's rule as written ("typed text at a gate
is kept as Change notes, never read as approval") can't be held for that one string. #103 has to choose (below).

## A dismissed question

Seen twice (manual mode, and with the `allow` rule): Esc at the dialog fires neither `PostToolUse` nor
`PostToolUseFailure`. It fires `Interrupt`:

```json
{ "event": "Interrupt", "session_id": "fffa82b1-…", "prompt_id": "fb42518f-…", "source": "user", "reason": "permission_denied", "via": "terminal" }
```

`Interrupt` carries no `tool_use_id`, so a recorder pairs it with the open question by `session_id` and `prompt_id`,
which `PreToolUse` carries too. `Stop` didn't fire for that turn. The model gets the rejection text every refused tool
gets ("The user doesn't want to proceed with this tool use…"), the transcript records `"toolUseResult": "User rejected
tool use"`, and the turn ends. Nothing is recorded, the gate stays open, and the run asks again when it resumes.

## What #103 should rely on

**Adopted (#103).** The run state takes the drift level, with the typed-label rule changed as recommended: an answer
that is exactly `Approve` approves, exactly `Stop here` stops, and anything else is Change notes. The four steps below
are `scripts/run-state-hook.ts` (entered through `run-state-hook.mjs`), except that the receipt goes into the local run state
(`<git-dir>/new-theme/<id>/state.json`), where `npm run run-state -- next` consumes it, rather than a committed
`GATES.json`. Each receipt is keyed by session and `tool_use_id` and stored once. A run holds one outstanding gate
call, and one lock covers every read and write. A committed ledger, and the signed level, remain open.


The hook can tell the author's answer from the one realistic slip, a run writing its own answer into the question, and
can't tell it from an answer another process supplies: an SDK host, injected keystrokes, a hook the run added. #103
agreed that "if a hook can't tell the author's answer from one the run supplies, the ledger proves nothing", so a
hook's record alone doesn't meet that agreement as it stands. #103 has two levels to choose between.

- **Against drift** (a run claiming an approval it never asked for, or answering its own question, as on Broadsheet):
  the hook recording below, with #103's guards. It catches every slip seen so far, and a run gets past it only by
  deliberately reaching for another process, which the guards refuse where they can see it. Adopting it is a change to
  #103's agreement: the ledger then records the answer Claude Code reported to a question the hook saw asked. That is
  the author's answer only in an interactive session the author started in a terminal, where no active hook (from any
  settings file, plugin, skill or agent) answers or rewrites `AskUserQuestion`, and only if the run doesn't drive the
  dialog from another process. A run hosted by an SDK process gets whatever that host answers, so a gate is asked only
  in a session the author started.
- **Against a run that sets out to forge one:** no hook can provide it. The approval has to be an act no process the
  run can start or drive can perform. The nearest on one machine is a signature that needs the author's hand: the author
  signs the commit that adds the gate's `GATES.json` entry with a security key that asks for a touch (an `ed25519-sk`
  SSH key, `git commit -S` with `gpg.format=ssh`). The touch only counts if the verifier checks it: the key must be one
  created without `no-touch-required`, pinned as the author's, and the verifier must check the signature's
  user-presence flag rather than only that the key signed, since a plain allowed-signers check may accept a signature
  made without a touch. And the author must see what they are signing (theme, gate, round, packet digest) somewhere the
  run doesn't draw. This is a direction for #103 to design, not a checked recipe.

The first is recommended for now, with the agreement changed to say so: the failures #103 records are drift, and the
second adds a step and a security key to every gate. Until #103 decides, a hook's record is provisional. The hook
recording also leaves one rule to settle.

**A typed label.** Typed `Approve` can't be told from picked Approve, and every `AskUserQuestion` offers "Type something
else", so no second question can force a pick either. Until #103 changes its rule ("typed text at a gate is kept as
Change notes, never read as approval"), a recorder that meets it exactly can't use the dialog's answer as approval at
all. The recommended change: an answer that is exactly the Approve label approves, one that is exactly the Stop here
label stops, and any other text is Change notes (a person typing the gate's own word into the gate's dialog). Under the
signed level above the question doesn't arise: the signature is the approval, and the dialog's answer only starts it.

With that rule changed, the recording rests on what this check saw:

1. **`PreToolUse` on `AskUserQuestion` at a gate** refuses the call unless it holds exactly one question, the gate's,
   with `multiSelect: false`, exactly the three labels SKILL.md uses (Approve, Change, Stop here), and no `answers` or
   `annotations`, and unless the run state has that gate open with its packet passing. It records the call as asked:
   theme, gate, round, packet digest, `session_id`, `prompt_id`, `tool_use_id`, the question's text.
2. **`PostToolUse`** writes a `GATES.json` entry only for a call recorded as asked, matched by `session_id` and
   `tool_use_id`, while the run state still has the same gate, round and digest open, and only when `answers` holds one
   string under the question's exact text. Compare the whole value with the labels, never a prefix: `Approve, but
   thinner` is Change.
3. **`Interrupt` with `reason: "permission_denied"`** in the same `session_id` and `prompt_id` as a recorded call writes
   nothing; the gate stays open. `PermissionRequest` (no `tool_use_id`) and `Stop` are for logs only.
4. **Close the other ways in** with #103's guards: no edits during a run to the settings files, the hook scripts, any
   skill or agent that declares hooks, the run state or `GATES.json`; and a Bash guard that refuses starting another
   Claude session (`claude`, the Agent SDK) or sending keystrokes to a terminal (`tmux send-keys`, `screen -X stuff`,
   `osascript`, `expect`). These are heuristics against a run reaching for them, not proof it can't. Log the
   transcript's `entrypoint` with each entry, for review, without refusing on it.

What this check didn't settle is #103's to design and test: two gate calls outstanding at once, a recorder that fails
between the answer and the ledger, and the same answer delivered twice. One outstanding gate call per theme, one lock
around every read and write of the records, the ledger and the gate's state, and entries keyed by `tool_use_id` so none
is written twice, are the obvious start.

## Trying it

`scripts/gate-answer-probe.mjs` logs every event above and decides nothing. In a scratch project, wire it in
`.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [{ "matcher": "AskUserQuestion", "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }],
    "PermissionRequest": [{ "matcher": "AskUserQuestion", "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }],
    "PostToolUse": [{ "matcher": "AskUserQuestion", "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }],
    "PostToolUseFailure": [{ "matcher": "AskUserQuestion", "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }],
    "Interrupt": [{ "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node /abs/path/to/gate-answer-probe.mjs", "timeout": 10 }] }]
  }
}
```

Start `claude --setting-sources project` there (so no user-level hooks join in), ask for one `AskUserQuestion` call
with Approve, Change and Stop, and answer it each way: pick an option, type something else, press Esc, and ask the model
to pre-fill `answers` and pick another option. Each event appends a line to `.tmp/new-theme/gate-probe.jsonl` (or the
absolute path in `GATE_PROBE_LOG`). Each `PreToolUse` line says whether the model pre-filled `answers` or
`annotations`; each `PostToolUse` line is matched to its `PreToolUse` by session and `tool_use_id`, and says whether its
answers were added after `PreToolUse` or changed from pre-filled ones. Set `GATE_PROBE_LOG` to an absolute path when
sessions may start in different folders.

For the SDK host case, a script starts `claude -p --setting-sources project --tools AskUserQuestion --input-format
stream-json --output-format stream-json --verbose --permission-prompt-tool stdio` in the scratch project, writes the
request as one line on its stdin (`{"type": "user", "message": {"role": "user", "content": "<ask the question>"}}`), and
reads its stdout line by line, answering the permission request itself:

```js
if (message.type === 'control_request' && message.request.subtype === 'can_use_tool') {
  const input = message.request.input;
  send({
    type: 'control_response',
    response: {
      subtype: 'success',
      request_id: message.request_id,
      response: { behavior: 'allow', updatedInput: { ...input, answers: { [input.questions[0].question]: 'Approve' } } },
    },
  });
}
```

`send` writes one JSON line to the child's stdin. The session ends at the line whose `type` is `result`.
