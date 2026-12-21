---
name: release
description: Release the published themes to the theme catalogue, unattended, from start to finish. Raises the version of every published theme changed since its release (through a pull request it merges), checks everything a release run needs (the commit, the theme-release environment, the key ID the pinned Studio trusts, versions against the live catalogue), runs the full checks on develop's head, dispatches the Sopack workflow's production run, verifies the signed releases it produces, publishes them with the Catalogue workflow and checks the live catalogue lists them. Fixes what it can through pull requests and starts again; stops only for what it cannot fix. Use when the user wants to release, ship or publish the themes, or to resume or check a release run.
---

# /release

Takes `develop`'s head to signed theme releases in the live catalogue (`https://themes.siteorigin.com/`). It checks
what can be checked first, here, so the run on GitHub fails only where something has changed underneath it, then
dispatches the run, waits for it to sign, checks what it signed, publishes exactly that, and checks the catalogue
lists it.

**It runs to the end without stopping to ask.** `/release` means "get the changed themes into the catalogue": a theme
changed under a version the catalogue already lists gets its next version (step 1b), a check that fails is fixed
through a pull request, and the release starts again from the new head. It stops early only for what it cannot fix
(see Rules), and reports exactly that.

```
/release                     the whole release
/release --check             preflight and the full checks only: no dispatch
/release --resume <run-id>   pick up a release run already dispatched, at whatever stage it is
/release --publish <run-id>  publish a release run already verified (steps 5 and 6), check the catalogue (step 7) and Studio (step 8)
```

Read first: `AGENTS.md` ("Publishing a theme"), and `.github/workflows/sopack.yml` as it stands on `origin/develop`.

## What a release is, today

One release, however many themes it carries, is four stages, each a GitHub Actions job or set of jobs:

1. **Build**: every theme that needs releasing is built, each in a job of its own, all at once.
2. **Package**: one signing job gathers every theme's build, signs them together and uploads them as one artifact,
   `sopack-release`.
3. **Verify**: one job checks that artifact against the run's plan, picture by picture, and uploads its result,
   `sopack-verification`, a few kilobytes, only when every check passed.
4. **Publish**: the Catalogue workflow puts that artifact's releases, all of them, on the catalogue site in one index,
   only when the verification passed.

A theme needs releasing when its version (`version` in `themes/<id>/pack.ts`) is not in the live catalogue yet: a new
theme, or a published one whose version was raised. Every other published theme is left as the catalogue has it, so a
release of one changed theme builds one theme, and a wave of new themes builds them side by side.

The Sopack workflow's production run (`gh workflow run sopack.yml --ref develop -f production=true`) releases every
theme in `PUBLISHED_THEMES` at the version its `pack.ts` gives, less those the live catalogue already lists at that
version; it takes no per-theme input. Its jobs:

1. `themes` lists the published themes whose version is new to the catalogue (`scripts/published-themes.ts
   --unreleased`), and keeps the catalogue as it read it (`--catalogue`: each listed version's manifest digest).
2. `release-build` builds each of them in a job of its own, twice from empty caches, with its kits' covers, unsigned.
3. `release-key` runs in the `theme-release` environment, which needs no approval: once every `release-build` job
   has passed, it downloads all their builds into `.tmp/sopack/`, signs exactly the themes `themes` listed with `SOPACK_RELEASE_KEY` under the environment's `SOPACK_RELEASE_KEY_ID` and uploads `sopack-release`: each
   theme's `.sopack`, its `.sha256`, `release.json`, and the covers and full-length captures beside it with
   Studio's `covers.json` and `captures.json`.
4. `verify` (display name `Verify signed releases`) downloads that artifact by the ID the upload gave and checks its
   bytes against the digest the upload gave, then runs `verify.mjs` on it against the plan: every published theme at
   its version at the commit, less those the `themes` job's catalogue snapshot lists, signed under the key ID the
   signing job used (which the pinned Studio must trust), from the commit and its Studio pin, and exactly the themes
   `themes` chose. Only when every check passed does it upload `sopack-verification`: `verification.json` (the result,
   the plan it was held to, and the `sopack-release` artifact's ID and SHA-256) and each release's `release.json`.

Then the Catalogue workflow (`gh workflow run catalogue.yml --ref develop -f release_run=<run-id>`) publishes that
run's releases as they were signed, never rebuilt. It refuses a run whose `verify` job did not pass, or whose
`sopack-verification` that job did not upload, and publishes the `sopack-release` artifact the verification names, by
ID, only if its bytes are the digest that was verified, each release one for one with a verified row (`verified.mjs`).
It builds the next catalogue index from the one published now and
those releases (`npm run catalogue`, scripts/catalogue.ts), lists each release's pictures in a previews file of its own
that the index names, prints the index's projected signed size and the room left, signs it with the catalogue key,
uploads each new archive, cover, full-length capture and previews file to its content-addressed path, 32 at a time, each
checked at its public URL as it goes, then the index (`npm run catalogue:upload`, scripts/catalogue-upload.ts): a wave of new themes publishes in minutes. The index lists each theme's
current release alone, so a new one replaces the one before, which stays in the index archived for the projects made
with it (its archive is kept; it offers nothing), and the workflow's daily sweep (scripts/catalogue-sweep.sh) deletes
the replaced release's previews file, covers and captures 14 days after. A version is published once and versions only rise: a release the index already lists at the same digest is left as it is, and one
at another digest, or older than the one listed, stops the publish. Its
weekly renewal re-signs the index alone, so it never lapses while nothing ships.

## Rules

- **Never read, print or log a secret.** The environments' variables (key IDs, `CATALOGUE_BASE_URL`, `R2_BUCKET`) are
  fine to read; their secrets are not, and nothing here needs them.
- **No approval step, and never stand in for one.** `theme-release` has no required reviewer: what reaches `develop`
  is what gets signed, and the environment's `develop`-only branch policy is the guard. Whether `develop` takes changes
  only through pull requests is up to its branch protection, which preflight reports. If a reviewer is ever required
  again, the skill tells the user the run is waiting and links it, and never calls the pending-deployments API itself.
- **Never change the release setup**: no secrets, environments, variables, protection rules or R2 objects. A preflight
  failure there is reported, not fixed.
- **Fix through pull requests, never on `develop` directly.** A version to raise (step 1b) or a failing check (steps
  2 and 4) is changed on a branch in a worktree of its own (`git worktree add -b <branch> ../builder-themes-<slug>
  origin/develop`; the main checkout stays on `develop`), checked locally (the tests the change reaches, the type check
  and, when a theme changed, the fast build), opened as a pull request, merged (`gh pr merge <n> --merge`), and the
  release starts again from step 1 on the new head. A fresh worktree needs Studio and the packages before tests
  run: `git submodule update --init --reference <main checkout>/studio -- studio` and a `node_modules` link to the
  main checkout's. The fix is the real one (the work skill's approach): never a skipped test, a loosened check, a
  raised timeout to hide a fault, or a baseline accepted without reading what changed.
- **Stop and report only what cannot be fixed here**: the release setup (next rule), a key the pinned Studio does not
  trust (a Studio change), a deployment a reviewer refused, or the same failure after two fixes. Say where the release
  stands and what would unblock it.
- **Never re-run a failed release job** to see whether it passes. Read why it failed and fix the cause; the next run is a
  new dispatch from the fixed head.
- **All checks run locally.** This project does not use spotexec.
- This is the release itself, not CI: watching its run is the job. Pull request checks are still never consulted.
- No AI attribution anywhere.

## 1. Preflight

```bash
bash .agents/skills/release/scripts/preflight.sh
```

Read-only. It checks, each on a line of its own:

- HEAD is `origin/develop`, the tree is clean, `studio/` is at the pinned commit and dependencies are installed (if
  not, and the user asked for a release from develop: `git switch develop && git pull --ff-only && npm run setup`,
  then run it again; never discard someone's changes to get there);
- `sopack.yml` on develop takes `production` and signs with `--key-id "$SOPACK_RELEASE_KEY_ID"`;
- `theme-release` allows `develop` alone (and whether it requires a reviewer, which it does not by design);
- whether `develop` takes changes only through pull requests: a `note`, not a failure, when it is not protected;
- the pinned Studio's `TRUSTED_PACK_KEYS` has the environment's `SOPACK_RELEASE_KEY_ID`, or the signing step would
  fail after the whole build;
- no release run is already going (`--resume` it instead);
- which published themes' versions the live catalogue index already lists, read from its signed file's base64
  `payload`. The run builds only the published themes whose version the catalogue does not list yet (the Sopack
  workflow's `themes` job, `scripts/published-themes.ts --unreleased`), so a version already listed is skipped: a
  `note` says so. Whether such a theme changed since that release, and so needs a new version, is step 1b. While the
  catalogue has no index (404), nothing is published, and every version is new.

It writes `.tmp/release/`: `commit`, `key-id`, `published.json` (themes and versions, trusted key IDs) and, when there
is one, `catalogue-index.json` and `catalogue-digests.json` (each listed version's manifest digest). Any `FAIL` stops the release: report the failing lines as they are, and what would fix
each. A `note` doesn't stop it: pass it on to the user.

## 1b. Raise the versions of changed themes

A published theme changed under a version the catalogue already lists would never reach anyone: the release run skips
that version. Find them:

```bash
npx tsx --tsconfig tsconfig.json .agents/skills/release/scripts/stale.ts .tmp/release/catalogue-digests.json
```

For each published theme whose version is listed, it finds the commit that release was built from (by manifest digest
in recent release runs' `sopack-verification`, or the head of the newest production run that built it) and asks
`shared/theme-reach.ts` whether anything committed since reaches it: its own folder, a file it imports, or what draws
every theme's pictures (Studio pin, the packages). Why each one is stale goes to stderr; its last line is the JSON
list, `[]` when none is.

With `[]`, go on. Otherwise raise them without asking: each to its next minor version (0.4.0 → 0.5.0), which
`--write` puts in `themes/<id>/pack.ts`. Do it in a worktree of its own (Rules), run the tests that read versions
(`tests/catalogue.test.ts tests/catalogue-site.test.ts tests/release-verify.test.ts tests/release-versions.test.ts
tests/sopack.test.ts tests/ship-readiness.test.ts tests/themes.test.ts tests/theme-rating.test.ts`) and the type check, open the pull
request with each theme's old and new version and why it changed, merge it, update the main checkout (`git pull
--ff-only`) and go back to step 1.

## 2. The full checks, on that commit

A release is a stabilization point, so the whole suite runs, not a selection: what CI's `Check` runs. First, what the
release will build:

```bash
ids=$(npx tsx --tsconfig tsconfig.json scripts/published-themes.ts --unreleased | tail -n 1)   # e.g. ["octavo","cruet"]
```

With `[]` there is nothing to release: after step 1b, every published theme is in the catalogue as it stands. Say so
and stop.

**The suite, the type check and the fast build**, here (this project does not use spotexec), in the background with
a log in `.tmp/release/` and an exit file. One after the other, never side by side: many tests build or load every
theme's release, and beside the fast build they compete for the machine.

```bash
npm test && npm run typecheck && npm run build:fast
```

Keep `.tmp/release/` logs out of a shell glob: in zsh `rm -f dir/*` on an empty folder stops the whole command line.
If `$HOME/.claude/skills/work/scripts/heavy.sh` exists, a local type check runs through it.

**No separate test-key build.** The release run builds each theme it releases twice from empty caches, in a job of
its own, and signs nothing unless both builds are the same bytes and the static-HTML attestations are the reviewed
baseline (step 4): that is the reproducibility check, at release time, and the Sopack workflow runs on nothing else
(never on a pull request or a push). A failure there costs only the run's time: nothing is signed or published.
`gh workflow run sopack.yml --ref develop`, without `production`, runs the same build with the test key by hand, for
a theme that needs looking at before a release.

A failure is fixed (Rules): read the failing tests or theme and the lines that say why, fix the cause through a pull
request, and start again from step 1. A file whose only failures are timeouts may be run once more on its own, with
nothing else running; one that fails again alone is a fault.

`/release --check` stops here, with the preflight and the checks' results.

## 3. Dispatch

Check that `origin/develop` is still the commit in `.tmp/release/commit` (`git fetch -q origin develop`); if it moved,
go back to step 1. Then:

```bash
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh workflow run sopack.yml -R siteorigin/studio-themes --ref develop -f production=true
```

Find the run it started: the `workflow_dispatch` run of `sopack.yml` created at or after `$since` whose `headSha` is
the checked commit (`gh run list -R siteorigin/studio-themes --workflow sopack.yml --event workflow_dispatch --limit 5
--json databaseId,headSha,createdAt,url`, a few times over a minute if it is not listed yet). Write its ID to
`.tmp/release/run`. A run whose `headSha` is anything else is not this release: stop.

Tell the user the run's URL, the commit, and the themes and versions it is releasing.

## 4. Wait

For `--resume <run-id>` and `--publish <run-id>`, first see whose the `.tmp/release/` files are: if
`.tmp/release/run` already names that run, its preflight files are this run's. Otherwise they belong to another
release (or there are none): note that, then write the given ID to `.tmp/release/run`, which steps 4 to 7 all read, so
they wait on, verify, publish and check the same run.

```bash
bash .agents/skills/release/scripts/wait-run.sh "$(cat .tmp/release/run)"     # in the background, with an exit file
```

It polls until someone has to act, and its last line and exit code say which:

- **2, waiting.** `release-key` waits for a `theme-release` reviewer, which only happens if one has been required
  again. Tell the user, with the run's link, that it needs their approval in GitHub, and run the wait again. If no one
  has approved after an hour, end the turn saying where the run stands and that `/release --resume <run-id>` picks it
  up.
  The build artifact is kept 30 days; past that, the run must be dispatched again.
- **3, still running.** Run the wait again. Each theme's `release-build` job takes about 5 to 15 minutes, and they run side by side, so
  the slowest theme sets the pace; signing takes a minute or two after the last one.
- **1, failed.** Read why: `gh run view <run-id> -R siteorigin/studio-themes --log-failed | tail -120`: the job, the
  step and the lines that say why. Fix the cause through a pull request (Rules) and start again from step 1; a fault
  outside this repository (the pinned Studio) is reported. A failed `Verify signed releases` job prints `verify.mjs`'s
  `FAIL` lines: the release is not to be published, and the Catalogue workflow would refuse it. A static-HTML baseline
  change is a reviewed change: the log prints the rows; read each named component's code as it changed since the
  baseline's commit, and commit the rows in a pull request of their own only when the code still renders the same
  without JavaScript, saying so in it (fix the component otherwise). A thumbnail that differs between the two builds
  ("two builds of the same commit are not the same archive") is a real fault in the theme or the preview drawer, never
  retried until it passes: find what draws differently and fix it. "trusts no key" means the pinned Studio does not trust the environment's key ID
  (preflight should have caught it: say what changed). "Only develop is signed" means the run was not on develop. A
  rejected deployment means a reviewer refused it: report that, and stop.
- **0, success.** Go on.

## 5. Verify what was signed

The run checked its releases itself, on GitHub (`verify`, above): every archive, cover and full-length capture against
its recorded size and SHA-256, and the rest of `verify.mjs`'s checks. Here, read that result, a few kilobytes, and hold
it to this release's own plan from step 1, so nothing GitHub was told differs from what was checked here:

```bash
run=$(cat .tmp/release/run)
# Only the verification: never the sopack-release artifact, which is gigabytes of pictures.
rm -rf ".tmp/release/$run" && gh run download "$run" -R siteorigin/studio-themes -n sopack-verification -D ".tmp/release/$run"
node .agents/skills/release/scripts/verified.mjs ".tmp/release/$run" --commit "$(cat .tmp/release/commit)" \
  --builder "$(git rev-parse HEAD:studio)" --key-id "$(cat .tmp/release/key-id)" \
  --published .tmp/release/published.json --catalogue .tmp/release/catalogue-digests.json
```

A run with no `sopack-verification` was not verified (its `verify` job failed, or never ran): it is not to be
published. `verified.mjs` passes only when the result says every check passed, was held to the same commit, Studio pin,
key ID and published themes at their versions as `.tmp/release/`, the catalogue listed each planned version the same
way when the run chose what to build as it did at preflight (a publish in between moved the plan: report it), every
planned theme is released or skipped once, and each `release.json` beside it is the one verified. It prints, per
theme, the version, archive, size, SHA-256, manifest digest and key ID, and the `sopack-release` artifact's ID and
SHA-256 the Catalogue workflow will publish. A `FAIL` means the release is not to be published: report it.

For a `--resume` or `--publish` whose preflight files belonged to another release (step 4), run `verified.mjs` with
the run's own commit (`gh run view <run-id> -R siteorigin/studio-themes --json headSha`), its Studio pin (`git
rev-parse <commit>:studio`, or `<commit>:builder` for a run made before the submodule moved to `studio/`) and the environment's key ID (`gh variable get SOPACK_RELEASE_KEY_ID --env
theme-release`), without `--published` and `--catalogue`, and say that the comparison with a preflight was not made.

`verify.mjs` still checks a downloaded artifact by hand (`gh run download <run-id> -n sopack-release`, then its usage
line), for a run whose verification needs looking at more closely; a release never needs it.

## 6. Publish

Only a release that step 5 verified is published, and the Catalogue workflow refuses a run whose own verification
did not pass. Dispatch it with the release run's ID:

```bash
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
gh workflow run catalogue.yml -R siteorigin/studio-themes --ref develop -f release_run="$(cat .tmp/release/run)"
```

Find the run it started (`gh run list -R siteorigin/studio-themes --workflow catalogue.yml --event workflow_dispatch
--limit 5 --json databaseId,createdAt,url`, the one created at or after `$since`) and wait for it with
`scripts/wait-run.sh <catalogue-run-id>`. It runs in `theme-release`, with no approval step. If it fails, read why
(`--log-failed`) and report it. Never re-run it blindly: an index that changed underneath it (another publish first)
is the one case where running it again is right, and it says so.

## 7. Check the catalogue

```bash
npx tsx --tsconfig tsconfig.json .agents/skills/release/scripts/live.ts ".tmp/release/$(cat .tmp/release/run)" \
  --listed .tmp/release/catalogue-digests.json
```

The folder is step 5's verification: `live.ts` reads only each release's `release.json`, which it carries.

`--listed` is preflight's snapshot of what the catalogue listed before this release published, so each release the run
published must be listed with exactly the covers and full-length captures it drew, at every width. Pass it only when
that snapshot was taken before publishing (a preflight run again afterwards lists the new releases, and a release it
lists is only noted); without it, differences are notes.

It reads the live index as an app does (verified with the catalogue keys the pinned Studio trusts, and usable now)
and checks that it lists every release of the run at its digest, with an archive at its URL that is the bytes the run
signed. It reads each release's pictures from the previews file the index names, and fails a release that has none. A `FAIL` right after publishing can be the edge cache: it asks past it, so run it once more after a minute,
then report it.

## 8. Check it in SiteOrigin Studio

The last check is the app itself: the pinned Studio, started as a person starts it (so it reads the live catalogue,
which an automated launch never does), in a profile, Documents folder and home of its own, asked through its own API
for the theme catalogue, then made to install every theme the catalogue offers and to load each.

```bash
(cd studio && npm ci && npm run build)        # once per Studio pin; studio/ is otherwise never installed
ids=$(npx tsx --tsconfig tsconfig.json scripts/published-themes.ts | tail -n 1)
rm -rf .tmp/release/builder-live
node .agents/skills/release/scripts/builder-live.mjs "$PWD/studio" "$PWD/.tmp/release/builder-live" "$(jq -r 'join(",")' <<<"$ids")"
```

It passes only when the catalogue is fresh (read and verified), offers every published theme, and every theme installs
from it and is loaded at the version the catalogue lists. Its window shows while it runs. `report.json` and a
screenshot are left in `.tmp/release/builder-live/`. A failure here, after publishing, is reported with the theme and
Studio's message, never worked around.

## 9. Report

- the pull requests the release merged (version raises, fixes), with what each changed and why;
- the release run's and the Catalogue run's URLs, and the commit;
- per theme: ID, version, archive name, size, SHA-256, manifest digest and key ID, from `verified.mjs`;
- the live index's sequence and expiry, and each release's archive URL, from `live.ts`;
- where the signed files are (the run's `sopack-release` artifact, by the ID `verified.mjs` printed) and its
  verification (`.tmp/release/<run-id>/`, the run's `sopack-verification` artifact);
- Studio check: the catalogue's state, each theme installed and loaded with its version and component count.
