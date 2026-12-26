/**
 * End-to-end Playwright theme auditor: builds one or more real SvelteKit sites for a theme (its site kits, optional
 * style variations, and/or full component showcase) through the pinned Studio's generator, serves each build locally,
 * clicks through navigation and interactive controls at phone and desktop widths, and writes a JSON report and
 * screenshots to `.tmp/audit/<theme>/`.
 *
 *   npm run audit                                       audit every site kit + showcase for Foundation
 *   npm run audit -- --theme <id>                       audit another theme
 *   npm run audit -- --starter business                 audit a single site kit (or showcase, blank)
 *   npm run audit -- --starter studio --variation night audit a kit in one style variation
 *   npm run audit -- --starter business --all-variations audit a kit in default + every style variation
 *   npm run audit -- --widths 360,1280                  viewport widths (default: 360,1280)
 *   npm run audit -- --no-screenshots                   skip saving PNGs (faster functional check)
 *   npm run audit -- --theme barrow --shop-samples     also enable the storefront’s sample catalogue
 *   npm run audit -- --json                             also print the full JSON report to stdout
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ProjectState } from '@shared/types';
import { registerPacks } from '@catalogue/index';
import { createStarterState, type StarterId } from '@catalogue/starters';
import { sampleAssetId } from '@engine/theme-content';
import { generateProject, packFileCopies } from '@generator/index';
import { SiteIconMaker, setSiteIconRenderer } from '@builder/main/project/site-icons';
import { renderSiteIcons } from '@builder/main/project/image-variants';
import { THEMES } from '../themes/index';
import { releaseOf } from '../shared/release';
import { sampleSiteName } from '../shared/sample-name';
import { firstFixture, showcasePages, showcaseState } from './showcase-state';
import { auditBuiltSite, type AuditPage, type TargetAuditReport } from './audit-runner';

const root = process.cwd();
const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const val = args[i + 1];
  if (val === undefined || val === '' || val.startsWith('--')) throw new Error(`--${name} requires a value.`);
  return val;
};

const themeId = opt('theme') ?? 'foundation';
const theme = THEMES.find((t) => t.id === themeId);
if (!theme) throw new Error(`No theme has the ID "${themeId}".`);

const starterArg = opt('starter');
const hasVariation = args.includes('--variation');
const hasNoVariation = args.includes('--no-variation');
const allVariations = args.includes('--all-variations');
const variationArg = hasNoVariation ? null : opt('variation');

if (hasVariation && hasNoVariation) throw new Error('Pass --variation <id> or --no-variation, not both.');
if (allVariations && (hasVariation || hasNoVariation)) throw new Error('Pass --all-variations without --variation or --no-variation.');
if ((hasVariation || hasNoVariation) && !starterArg) throw new Error('--variation and --no-variation require --starter <kitId>.');
if ((hasVariation || hasNoVariation || allVariations) && starterArg === 'showcase') {
  throw new Error('The showcase has no style variations: omit --variation, --no-variation, and --all-variations.');
}

const widths = (opt('widths') ?? '360,1280').split(',').map(Number);
if (!widths.length || widths.some((w) => !Number.isInteger(w) || w < 240 || w > 3840)) {
  throw new Error('--widths must be comma-separated integers between 240 and 3840.');
}
const saveScreenshots = !args.includes('--no-screenshots');
const printJson = args.includes('--json');
const shopSamples = args.includes('--shop-samples');

const templateDir = join(root, 'studio', 'templates', 'sveltekit-brochure', 'files');

function put(path: string, data: string | Uint8Array): void {
  if (existsSync(path)) {
    const now = readFileSync(path);
    if (now.equals(typeof data === 'string' ? Buffer.from(data) : Buffer.from(data))) return;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}

/** Ensures template node_modules is installed once per lockfile hash so concurrent audit runs share deps safely. */
function ensureTemplateDeps(): string {
  const lockPath = join(templateDir, 'package-lock.json');
  const pkgPath = join(templateDir, 'package.json');
  const hash = createHash('sha256')
    .update(existsSync(lockPath) ? readFileSync(lockPath) : readFileSync(pkgPath))
    .digest('hex')
    .slice(0, 12);
  const cacheDir = join(root, '.tmp', `audit-deps-${hash}`);
  const readyMarker = join(cacheDir, '.ready');
  const modulesDir = join(cacheDir, 'node_modules');
  if (!existsSync(readyMarker) || !existsSync(modulesDir)) {
    rmSync(cacheDir, { recursive: true, force: true });
    mkdirSync(cacheDir, { recursive: true });
    put(join(cacheDir, 'package.json'), readFileSync(pkgPath));
    if (existsSync(lockPath)) put(join(cacheDir, 'package-lock.json'), readFileSync(lockPath));
    execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: cacheDir, stdio: 'pipe' });
    writeFileSync(readyMarker, `${hash}\n`);
  }
  return modulesDir;
}

/** Discovers prerendered HTML routes in buildDir (including collection archives, posts, and taxonomy pages). */
function discoverRoutes(buildDir: string, basePages: AuditPage[]): AuditPage[] {
  const seen = new Set(basePages.map((p) => (p.route.endsWith('/') ? p.route : `${p.route}/`)));
  const out = [...basePages];
  const walk = (dir: string, prefix: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('_app') || entry.name === '404.html') continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, `${prefix}${entry.name}/`);
      } else if (entry.name === 'index.html' && prefix !== '/') {
        if (!seen.has(prefix)) {
          seen.add(prefix);
          out.push({ title: prefix.replace(/^\/|\/$/g, ''), route: prefix });
        }
      }
    }
  };
  walk(buildDir, '/');
  return out;
}

async function buildSite(
  outDir: string,
  sharedModulesDir: string,
  state: ProjectState,
  files: Map<string, string>,
  releases: Awaited<ReturnType<typeof releaseOf>>[]
): Promise<string> {
  mkdirSync(outDir, { recursive: true });
  for (const f of readdirSync(outDir)) if (f !== 'node_modules') rmSync(join(outDir, f), { recursive: true, force: true });
  if (!existsSync(join(outDir, 'node_modules'))) symlinkSync(sharedModulesDir, join(outDir, 'node_modules'), 'dir');
  for (const f of readdirSync(templateDir)) put(join(outDir, f), readFileSync(join(templateDir, f)));
  for (const [rel, content] of generateProject(state, { shopSamples })) put(join(outDir, rel), content);
  for (const copy of packFileCopies(state)) {
    const from = files.get(copy.file);
    if (from) put(join(outDir, copy.path), readFileSync(from));
  }
  const byAsset = new Map(
    releases.flatMap((r) => (r.pack.media ?? []).map((m) => [sampleAssetId(r.pack.id, m.id), r.bytes.get(m.file)] as const))
  );
  for (const a of Object.values(state.assets.assets)) {
    const bytes = byAsset.get(a.id);
    if (bytes) put(join(outDir, a.file), bytes);
  }
  setSiteIconRenderer(async (data, mime, icons, opts) => ({ ok: true, icons: await renderSiteIcons(data, mime, icons, opts) }));
  const made = await new SiteIconMaker().make(outDir, state, 60_000);
  for (const [rel, bytes] of made.files ?? []) put(join(outDir, rel.startsWith('static/') ? rel : `static/${rel}`), bytes);

  execFileSync('npm', ['run', 'build'], { cwd: outDir, stdio: 'pipe' });
  return join(outDir, 'build');
}

interface AuditTarget {
  name: string;
  starter: StarterId | 'showcase';
  variation?: string | null;
}

const releases = await Promise.all(THEMES.map((t) => releaseOf(t, root)));
const registered = releases.map((r) => r.pack);
registerPacks(registered);
const currentRelease = releases.find((r) => r.pack.id === themeId)!;
const pack = currentRelease.pack;

const kitIds = (pack.siteKits ?? []).map((k) => k.id as StarterId);
const variationIds = (pack.styleVariations ?? []).map((v) => v.id);

if (starterArg && starterArg !== 'showcase' && starterArg !== 'blank' && !kitIds.includes(starterArg as StarterId)) {
  throw new Error(`${theme.name} has no starter "${starterArg}" (available: ${[...kitIds, 'blank', 'showcase'].join(', ')}).`);
}
if (typeof variationArg === 'string' && !variationIds.includes(variationArg)) {
  throw new Error(`${theme.name} has no style variation "${variationArg}" (available: ${variationIds.join(', ') || 'none'}).`);
}

const targets: AuditTarget[] = [];
if (starterArg) {
  if (starterArg === 'showcase') {
    targets.push({ name: 'showcase', starter: 'showcase' });
  } else if (allVariations) {
    targets.push({ name: starterArg, starter: starterArg as StarterId });
    for (const v of variationIds) targets.push({ name: `${starterArg}+${v}`, starter: starterArg as StarterId, variation: v });
  } else {
    const suffix = variationArg ? `+${variationArg}` : variationArg === null ? '+unvaried' : '';
    targets.push({ name: `${starterArg}${suffix}`, starter: starterArg as StarterId, variation: variationArg });
  }
} else {
  for (const kitId of kitIds) {
    targets.push({ name: kitId, starter: kitId });
    if (allVariations) {
      for (const v of variationIds) targets.push({ name: `${kitId}+${v}`, starter: kitId, variation: v });
    }
  }
  targets.push({ name: 'showcase', starter: 'showcase' });
}

const auditRoot = join(root, '.tmp', 'audit', shopSamples ? `${themeId}-shop-samples` : themeId);
mkdirSync(auditRoot, { recursive: true });
mkdirSync(join(root, '.tmp'), { recursive: true });

// Isolate mutable SvelteKit build files per invocation while sharing lockfile-keyed node_modules.
const sharedModulesDir = ensureTemplateDeps();
const workDir = mkdtempSync(join(root, '.tmp', 'audit-build-'));

const { chromium } = await import('playwright');
const browser = await chromium.launch();
const reports: TargetAuditReport[] = [];

try {
  for (const t of targets) {
    console.log(`\n==> Auditing ${themeId} / ${t.name} ...`);
    const targetOut = join(auditRoot, t.name);
    rmSync(targetOut, { recursive: true, force: true });
    mkdirSync(targetOut, { recursive: true });

    const look =
      t.starter === 'showcase'
        ? null
        : t.variation === null
          ? null
          : (t.variation ?? pack.siteKits?.find((k) => k.id === t.starter)?.variation ?? null);

    try {
      const state =
        t.starter === 'showcase'
          ? showcaseState({ site: themeId, packs: registered, shopSamples, fixture: (p, id) => firstFixture(root, p, id) })
          : createStarterState(t.starter, sampleSiteName(themeId, t.starter), true, themeId, t.variation);
      const buildDir = await buildSite(workDir, sharedModulesDir, state, currentRelease.files, releases);
      const pages = discoverRoutes(buildDir, showcasePages(state));

      const report = await auditBuiltSite({
        buildDir,
        pages,
        theme: themeId,
        target: t.name,
        variation: look,
        widths,
        screenshotsDir: saveScreenshots ? join(targetOut, 'shots') : undefined,
        isShowcase: t.starter === 'showcase',
        browser
      });
      writeFileSync(join(targetOut, 'report.json'), JSON.stringify(report, null, 2) + '\n');
      reports.push(report);

      const s = report.summary;
      console.log(
        `    ${s.pagesChecked} page-widths | interactions: ${s.interactionsPassed} passed, ${s.interactionsFailed} failed | errors: ${s.errors} | warnings: ${s.warnings}`
      );
      for (const p of report.pages) {
        const issues: string[] = [];
        if (p.status < 200 || p.status >= 400) issues.push(`HTTP ${p.status}`);
        if (p.overflowPx > 0) issues.push(`overflow ${p.overflowPx}px (${p.overflowOffenders.join(', ')})`);
        if (p.brokenImages.length) issues.push(`broken images: ${p.brokenImages.join(', ')}`);
        if (p.brokenLinks.length) issues.push(`broken links: ${p.brokenLinks.join(', ')}`);
        if (p.consoleErrors.length) issues.push(`console errors: ${p.consoleErrors.join(' | ')}`);
        if (p.pageErrors.length) issues.push(`page errors: ${p.pageErrors.join(' | ')}`);
        if (p.failedRequests.length) issues.push(`failed requests: ${p.failedRequests.join(', ')}`);
        for (const a of p.a11yIssues) issues.push(`a11y[${a.rule}]: ${a.detail}`);
        for (const inter of p.interactions.filter((x) => !x.ok)) issues.push(`interaction[${inter.kind}] ${inter.label}: ${inter.detail ?? 'failed'}`);
        const nonProseSmall = p.smallTouchTargets.filter((x) => !x.prose);
        if (issues.length) {
          console.log(`    [FAIL] ${p.route} @ ${p.width}px:`);
          for (const msg of issues) console.log(`      - ${msg}`);
        }
        if (nonProseSmall.length) {
          console.log(`    [WARN] ${p.route} @ ${p.width}px: ${nonProseSmall.length} touch targets < 44px (${nonProseSmall.slice(0, 4).map((x) => `"${x.text}" ${x.width}x${x.height}`).join(', ')})`);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const failedReport: TargetAuditReport = {
        theme: themeId,
        target: t.name,
        variation: look,
        widths,
        pages: [],
        error: message,
        summary: { pagesChecked: 0, interactionsPassed: 0, interactionsFailed: 0, errors: 1, warnings: 0 }
      };
      writeFileSync(join(targetOut, 'report.json'), JSON.stringify(failedReport, null, 2) + '\n');
      reports.push(failedReport);
      console.error(`    [ERROR] Failed to audit ${t.name}: ${message}`);
    }
  }
} finally {
  await browser.close();
  rmSync(workDir, { recursive: true, force: true });
}

writeFileSync(join(auditRoot, 'summary.json'), JSON.stringify(reports, null, 2) + '\n');
if (printJson) console.log(JSON.stringify(reports, null, 2));

const totalErrors = reports.reduce((n, r) => n + r.summary.errors, 0);
const totalWarnings = reports.reduce((n, r) => n + r.summary.warnings, 0);
const totalInteractions = reports.reduce((n, r) => n + r.summary.interactionsPassed + r.summary.interactionsFailed, 0);
console.log(`\nAudit complete for ${themeId}: ${reports.length} targets, ${totalInteractions} interactions, ${totalErrors} errors, ${totalWarnings} warnings.`);
console.log(`Reports and screenshots saved to ${auditRoot}/`);
if (totalErrors > 0) process.exitCode = 1;
