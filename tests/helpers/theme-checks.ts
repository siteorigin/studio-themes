/**
 * What every theme's content and components are held to, whatever the theme: its own page layouts, patterns, style
 * variations and site kits used through Studio's engine as the editor uses them, its forms against the form
 * contract, and its sample defaults. Each check returns its problems, every one naming the theme and the item, so a
 * failing theme reads as itself among the others; an empty list is a pass.
 *
 * The content checks run on a theme loaded from its release and registered (`registerPacks`), as the app has it.
 */
import { isDeepStrictEqual } from 'node:util';
import { compile, parse } from 'svelte/compiler';
import type { ComponentDefinition, InstanceNode, LinkValue, ProjectState } from '@shared/types';
import type { PageLayout, Pattern, SiteKit, StyleVariation } from '@catalogue/content';
import type { ThemePack } from '@catalogue/pack';
import { toRichText } from '@shared/richtext';
import { sampleDefaultProblem } from '@shared/sample-defaults';
import { evaluatePairs, isFailing } from '@shared/contrast';
import { followedText } from '@shared/styles';
import { formRefusesClashes, formRefusesUnchoosable, isFormContract, namesFormFields, offersFormChoices, readsFormServices, sendsFormMessages } from '@shared/form-contract';
import { createStarterState } from '@catalogue/starters';
import { applyOperations } from '@pipeline/apply';
import { validateState } from '@pipeline/validate';
import { generateProject } from '@generator/index';
import { missingSectionLinks, unlinkedButtons, unlinkedMenuLinks } from '@generator/checks';
import { sampleAssetId } from '@engine/theme-content';
import { describeDiagnostic, kitStarts, newSiteHealth, withOnly } from '../../shared/kit-health';

export const instances = (s: ProjectState, pageId: string) => Object.values(s.pages[pageId].nodes).filter((n): n is InstanceNode => n.kind === 'instance');
export const pageAt = (s: ProjectState, route: string) => Object.values(s.pages).find((p) => p.route === route)!;

/**
 * The label a link field pairs with as a button: `actionLink` → `actionLabel`, `link` → `linkLabel`. A row's plain
 * `label` beside its `link` is not one: it shows as text when the row links nowhere (a contact detail, a fact).
 */
const labelsOf = (key: string): string[] => (key === 'link' ? ['linkLabel'] : key.endsWith('Link') ? [`${key.slice(0, -4)}Label`] : []);
const isNone = (v: unknown) => !!v && typeof v === 'object' && (v as { type?: unknown }).type === 'none';

/**
 * Labels set beside a link to nowhere, in a value (a placement's props, a prop's default, a list's items, an object's
 * fields), by the themes' naming of a button's two fields. Studio's own check (unlinkedButtons) reads inside
 * code components only for the sections it bundles, so this is what finds them in any other theme's.
 */
export const strandedIn = (v: unknown, where: string): string[] => {
  if (Array.isArray(v)) return v.flatMap((x, i) => strandedIn(x, `${where}[${i}]`));
  if (!v || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  return Object.entries(o).flatMap(([k, x]) => {
    const own = isNone(x) ? labelsOf(k).filter((label) => typeof o[label] === 'string' && (o[label] as string).trim()).map((label) => `${where}.${label} "${o[label]}"`) : [];
    return [...own, ...strandedIn(x, `${where}.${k}`)];
  });
};

/**
 * What content leaves behind when it was not placed properly: a placeholder still in the text, a link to nowhere, or
 * a button or menu link with a label and no destination (the site leaves it out; the editor flags it).
 */
export function leftovers(s: ProjectState): string[] {
  const out: string[] = [];
  const json = JSON.stringify({ pages: s.pages, shell: s.site.shell, collections: s.collections, site: s.site.description });
  for (const m of json.matchAll(/@(page|media|collection):[a-z0-9-]+|\{(siteName|pageTitle)\}/g)) out.push(m[0]);
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    if (o.type === 'page' && typeof o.target === 'string' && !s.pages[o.target]) out.push(`a link to the missing page ${o.target}`);
    if (o.type === 'collection' && typeof o.target === 'string' && !s.collections?.[o.target]) out.push(`a link to the missing collection ${o.target}`);
    if (typeof o.assetId === 'string' && !s.assets.assets[o.assetId]) out.push(`the missing picture ${o.assetId}`);
    Object.values(o).forEach(walk);
  };
  walk([s.pages, s.site.shell, s.collections]);
  const trees = [...Object.values(s.pages).map((p) => [p.route, p] as const), ['header', s.site.shell.header] as const, ['footer', s.site.shell.footer] as const];
  for (const [where, tree] of trees) {
    if (!tree) continue;
    for (const b of unlinkedButtons(s, tree)) out.push(`${where}: ${(tree.nodes[b.nodeId] as InstanceNode).definitionId} "${b.label}" goes nowhere`);
    for (const m of unlinkedMenuLinks(s, tree)) out.push(`${where}: the menu link "${m.label}" goes nowhere`);
    for (const n of Object.values(tree.nodes)) if (n.kind === 'instance') for (const label of strandedIn(n.props, n.definitionId)) out.push(`${where}: ${label} has no link`);
  }
  for (const issue of missingSectionLinks(s)) out.push(`a link to a missing section: ${JSON.stringify(issue)}`);
  return out;
}

/**
 * The styles Project health refuses on a site the content made (a property a state cannot take, say): the site still
 * exports, so nothing else notices, and whoever opens it is asked to repair the theme.
 */
const styleErrors = (s: ProjectState): string[] => validateState(s).filter((d) => d.severity === 'error' && d.code.startsWith('STYLE_')).map((d) => `${d.code} ${d.message}`);

/** A blank site on the theme with pages at `/<key>/` for `keys`, so content's links to them are made rather than cleared. */
export function siteWithPages(themeId: string, keys: readonly string[] = ['about', 'contact', 'pricing']): ProjectState {
  const s = createStarterState('blank', 'Harbor Studio', false, themeId);
  // An unregistered theme would quietly give a site on the default theme, and check that theme's content instead.
  if (s.site.themeId !== themeId) throw new Error(`the theme ${themeId} is not registered`);
  return applyOperations(s, keys.map((key) => ({ type: 'page.create', title: key[0].toUpperCase() + key.slice(1), route: `/${key}/` }))).state;
}

/** The pages content links to (`@page:<key>`), but Home, which every site has. */
const pageKeys = (tree: unknown): string[] => [...new Set([...JSON.stringify(tree).matchAll(/"@page:([a-z0-9-]+)"/g)].map((m) => m[1]))].filter((k) => k !== 'home');

/** Runs one item's check, naming the theme and the item on each problem, and on a throw as one more. */
function checked(themeId: string, item: string, check: () => string[]): string[] {
  try {
    return check().map((p) => `${themeId}: ${item}: ${p}`);
  } catch (e) {
    return [`${themeId}: ${item}: threw ${e instanceof Error ? e.message : String(e)}`];
  }
}

/** The page at each of `routes` is a file of the generated site. */
function publishes(s: ProjectState, ...routes: string[]): string[] {
  const files = generateProject(s);
  return routes.filter((route) => !files.has(`src/routes${route}+page.svelte`)).map((route) => `publishes no page at ${route}`);
}

/** Where a layout under test makes its page: a route no content links to, so it is never one of the pages made for it. */
const UNDER_TEST = 'layout-under-test';
/** The two sites content is placed on: one with every page it links to, made, and one without them, cleared. */
const SITES = [
  ['', (tree: unknown) => pageKeys(tree)],
  [' on a site without its pages', () => []]
] as const;

/** Each of the theme's page layouts makes a page, with and without the pages it links to, that leaves nothing behind. */
export function layoutProblems(themeId: string, layouts: readonly PageLayout[]): string[] {
  return layouts.flatMap((layout) =>
    SITES.flatMap(([on, keys]) => checked(themeId, `the ${layout.id} layout${on}`, () => {
      const r = applyOperations(siteWithPages(themeId, keys(layout.tree).filter((k) => k !== UNDER_TEST)), [{ type: 'page.create', title: 'Our page', route: `/${UNDER_TEST}/`, layoutId: layout.id }]);
      const page = r.state.pages[r.results[0]?.pageId as string];
      if (!page) return ['made no page'];
      const roots = page.rootIds.length === layout.tree.rootIds.length ? [] : [`made ${page.rootIds.length} sections of its ${layout.tree.rootIds.length}`];
      return [...roots, ...leftovers(r.state), ...styleErrors(r.state), ...publishes(r.state, page.route)];
    }))
  );
}

/** Each of the theme's patterns inserts on a page as its own sections, with and without the pages it links to, and leaves nothing behind. */
export function patternProblems(themeId: string, patterns: readonly Pattern[]): string[] {
  return patterns.flatMap((p) =>
    SITES.flatMap(([on, keys]) => checked(themeId, `the ${p.id} pattern${on}`, () => {
      const s = siteWithPages(themeId, keys(p.tree));
      const home = s.site.homePageId;
      const r = applyOperations(s, [{ type: 'pattern.insert', owner: { kind: 'page', id: home }, patternId: p.id }]);
      const ids = (r.results[0]?.nodeIds as string[] | undefined) ?? [];
      const out: string[] = [];
      if (ids.length !== p.tree.rootIds.length) out.push(`inserted ${ids.length} sections of its ${p.tree.rootIds.length}`);
      if (!isDeepStrictEqual(r.state.pages[home].rootIds, ids)) out.push('is not what the page holds');
      return [...out, ...leftovers(r.state), ...styleErrors(r.state), ...publishes(r.state, '/')];
    }))
  );
}

/**
 * Contrast pairs that fail, or cannot be read, with these overrides over the theme's tokens. A colour that follows the
 * text around it (currentColor, as Foundation's secondary button has until a site colours it) has nothing of its own to
 * measure: the text pairs check that text.
 */
function unreadable(pack: ThemePack, overrides: Record<string, string>): string[] {
  const results = evaluatePairs(pack.tokens, pack.contrastPairs ?? [], undefined, overrides);
  const tokens = pack.tokens.map((t) => (Object.hasOwn(overrides, t.id) ? { ...t, value: overrides[t.id] } : t));
  const followsText = (id: string) => /currentcolor/i.test(followedText(tokens, id));
  return [
    ...(results.length ? [] : ['has no contrast pairs to read']),
    ...results.filter(isFailing).map((f) => `${f.pair.use} (${f.fg} on ${f.bg}) reads ${f.ratio.toFixed(2)}, needs ${f.min}`),
    ...results.filter((x) => x.status === 'unknown' && !followsText(x.pair.fg)).map((x) => `the ${x.pair.id} pair cannot be read`)
  ];
}

/**
 * Each of the theme's style variations applies as its tokens, every contrast pair still reading, with only fonts the
 * theme ships, and looks other than the theme's own (Studio offers that as the default already); and any variation
 * applied over another reads as the second alone.
 */
export function variationProblems(pack: ThemePack, variations: readonly StyleVariation[]): string[] {
  const blank = () => siteWithPages(pack.id, []);
  const alone = variations.flatMap((v) =>
    checked(pack.id, `the ${v.id} variation`, () => {
      const r = applyOperations(blank(), [{ type: 'theme.applyVariation', variationId: v.id }]);
      const out = isDeepStrictEqual(r.state.tokens.overrides, v.tokens) ? [] : ['is not what the site’s tokens become'];
      // A variation that sets every token to the theme's own value is the default look under another name.
      if (Object.entries(v.tokens).every(([id, value]) => isDeepStrictEqual(pack.tokens.find((t) => t.id === id)?.value, value))) out.push('looks exactly like the theme’s own');
      out.push(...unreadable(pack, v.tokens as Record<string, string>));
      // A font it sets is one the theme ships, so the published site has its files.
      for (const [id, value] of Object.entries(v.tokens)) if (id.startsWith('font.') && !pack.fonts.some((f) => f.stack === value)) out.push(`sets ${id} to a font the theme does not ship`);
      return out;
    })
  );
  const over = variations.flatMap((first) =>
    variations.flatMap((second) =>
      checked(pack.id, `the ${second.id} variation over ${first.id}`, () => {
        const r = applyOperations(blank(), [first, second].map((v) => ({ type: 'theme.applyVariation', variationId: v.id })));
        const out = isDeepStrictEqual(r.state.tokens.overrides, second.tokens) ? [] : [`keeps tokens ${second.id} leaves out`];
        return [...out, ...unreadable(pack, r.state.tokens.overrides as Record<string, string>)];
      })
    )
  );
  return [...alone, ...over];
}

/**
 * Each of the theme's site kits makes a whole site on the release `pack`, registered alone as a release build checks
 * it (shared/kit-health.ts, `withOnly`), with and without sample pictures:
 * its pages in order, nothing left behind, no pictures without samples and with them every one it or the layouts it
 * names (`layouts`) shows, every menu page in the header's menu, and a site that generates. Nor does the new site
 * start with an error in Studio's Project health, or a warning about its headings or layout (shared/kit-health.ts,
 * `THEME_WARNINGS`), so its owner has nothing to repair before the first edit; its other warnings (a form that sends
 * nowhere yet, sample text) are the owner's setup, and pass.
 */
export function kitProblems(pack: ThemePack, kits: readonly SiteKit[] = pack.siteKits ?? [], layouts: readonly PageLayout[] = pack.pageLayouts ?? []): string[] {
  const themeId = pack.id;
  return withOnly(pack, () => kitStarts(pack, kits).flatMap(({ kit: kitId, samples, label, state, wrong }) => {
    if (wrong) return [`${label}: ${wrong}`];
    const kit = kits.find((k) => k.id === kitId)!;
    const s = state!;
    const check = (): string[] => {
      const out: string[] = [];
      const routes = s.site.pageOrder.map((id) => s.pages[id].route);
      if (!isDeepStrictEqual(routes, kit.pages.map((p) => p.route))) out.push(`makes the pages ${routes.join(' ')}`);
      const titles = s.site.pageOrder.map((id) => s.pages[id].title);
      if (!isDeepStrictEqual(titles, kit.pages.map((p) => p.title))) out.push(`titles its pages ${titles.join(', ')}`);
      out.push(...leftovers(s));
      for (const d of newSiteHealth(s).problems) out.push(`reports ${describeDiagnostic(s, d)}`);
      if (!samples && Object.keys(s.assets.assets).length) out.push(`has pictures: ${Object.keys(s.assets.assets).join(', ')}`);
      // With them, every sample picture it shows is in the site's library.
      const named = layouts.filter((l) => kit.pages.some((p) => p.layout === l.id));
      const pictures = new Set([...JSON.stringify([kit, named]).matchAll(/"@media:([a-z0-9-]+)"/g)].map((m) => m[1]));
      if (samples) for (const id of pictures) if (!s.assets.assets[sampleAssetId(themeId, id)]) out.push(`has no sample picture ${id}`);
      // A header menu the kit leaves to be filled lists its menu pages in order, as many as the menu takes.
      const own = Object.values(kit.header.nodes).some((n) => 'componentId' in n && Object.hasOwn(n.props ?? {}, 'links'));
      const inMenu = s.site.pageOrder.filter((_id, i) => kit.pages[i]?.inMenu !== false);
      for (const n of Object.values(s.site.shell.header?.nodes ?? {})) {
        const schema = n.kind === 'instance' && !own ? s.components[n.definitionId]?.properties.links : undefined;
        if (n.kind !== 'instance' || schema?.type !== 'list') continue;
        const linked = (n.props.links as Array<{ link: LinkValue }>).flatMap((l) => (l.link.type === 'page' ? [l.link.target] : []));
        if (!isDeepStrictEqual(linked, inMenu.slice(0, Math.min(schema.max ?? Infinity, schema.maxTopLevel ?? Infinity)))) out.push('the header’s menu is not its pages in order');
      }
      return [...out, ...publishes(s, ...s.site.pageOrder.map((id) => s.pages[id].route))];
    };
    try {
      return check().map((p) => `${label}: ${p}`);
    } catch (e) {
      return [`${label}: threw ${e instanceof Error ? e.message : String(e)}`];
    }
  }));
}

/** Every check of a loaded, registered theme's own content. */
export function contentProblems(pack: ThemePack): string[] {
  return [
    ...layoutProblems(pack.id, pack.pageLayouts ?? []),
    ...patternProblems(pack.id, pack.patterns ?? []),
    ...variationProblems(pack, pack.styleVariations ?? []),
    ...kitProblems(pack)
  ];
}

/**
 * Each of the theme's forms (a component implementing one of Studio's form contracts) keeps the source the
 * editor recognises, and compiles for the server and the browser without warnings. Every component Studio counts as
 * a form, whatever its ID, gives each setting one default: where a form sends visitors' messages is checked against
 * that default, so Studio refuses one that follows a choice wherever the form is placed (`validateState`).
 */
export function formProblems(theme: { id: string; components: readonly ComponentDefinition[] }): string[] {
  const following = theme.components.filter(sendsFormMessages).flatMap((def) =>
    checked(theme.id, def.componentId, () =>
      Object.entries(def.properties ?? {})
        .filter(([, schema]) => Array.isArray(schema.conditionalDefaults) && schema.conditionalDefaults.length)
        .map(([name]) => `gives ${name} a default that follows a choice`)
    )
  );
  return [...following, ...theme.components
    .filter((c) => isFormContract(c.componentId))
    .flatMap((def) =>
      checked(theme.id, def.componentId, () => {
        const out: string[] = [];
        const contract = { readsFormServices, namesFormFields, formRefusesClashes, offersFormChoices, formRefusesUnchoosable };
        for (const [name, holds] of Object.entries(contract)) if (!holds(def)) out.push(`fails ${name}`);
        for (const generate of ['server', 'client'] as const) {
          const { warnings } = compile(def.source ?? '', { filename: 'Form.svelte', generate, runes: true });
          for (const w of warnings) out.push(`compiles for the ${generate} with ${w.code}`);
        }
        return out;
      })
    )];
}

/** Lists whose seeded rows are real, ready-to-publish form fields rather than illustrative content. */
const isFormFields = (componentId: string, prop: string) => isFormContract(componentId) && prop === 'fields';

function nonEmptyValue(type: string, value: unknown): boolean {
  if (type === 'string') return typeof value === 'string' && value.trim().length > 0;
  if (type === 'richtext') return Array.isArray(value) && toRichText(value).length > 0;
  if (type === 'list') return Array.isArray(value) && value.length > 0;
  if (type === 'table') {
    const t = value as { rows?: unknown[]; columns?: unknown[] } | undefined;
    return !!t && ((Array.isArray(t.rows) && t.rows.length > 0) || (Array.isArray(t.columns) && t.columns.length > 0));
  }
  return false;
}

/**
 * The theme's components mark sample defaults only where Studio's rules let them stand, never on an empty
 * default, and on every seeded list but a form's fields.
 */
export function sampleDefaultProblems(theme: { id: string; components: readonly ComponentDefinition[] }): string[] {
  return theme.components.flatMap((def) =>
    checked(theme.id, def.componentId, () => {
      const out: string[] = [];
      for (const [name, prop] of Object.entries(def.properties)) {
        const rule = sampleDefaultProblem(prop);
        if (rule) out.push(`${name}: ${rule}`);
        if ('sampleDefault' in prop && prop.sampleDefault === true && !nonEmptyValue(prop.type, (prop as { default?: unknown }).default)) out.push(`${name} marks an empty default`);
        if (prop.type === 'list' && !prop.feed && prop.default.length > 0 && !isFormFields(def.componentId, name) && prop.sampleDefault !== true) out.push(`${name} has seeded items and does not mark sampleDefault`);
        // A form's fields are ready to publish: only what a new field starts with may be sample content.
        if (isFormFields(def.componentId, name) && 'sampleDefault' in prop && prop.sampleDefault === true) out.push(`${name} marks a form's fields as sample content`);
        if ((prop.type === 'list' || prop.type === 'object') && prop.fields) {
          for (const [field, schema] of Object.entries(prop.fields)) {
            const fieldRule = sampleDefaultProblem(schema, true);
            if (fieldRule) out.push(`${name}.${field}: ${fieldRule}`);
            if (!('sampleDefault' in schema) || schema.sampleDefault !== true) continue;
            if (!nonEmptyValue(schema.type, schema.default)) out.push(`${name}.${field} marks an empty field default`);
            if (prop.type === 'object' && !nonEmptyValue(schema.type, prop.default[field])) out.push(`${name}.default.${field} marks an empty object default`);
          }
        }
      }
      return out;
    })
  );
}

/**
 * Where a value holds a description and no picture, as manifests and content write an image (`assetId`) and component
 * code does (`src`). The editor keeps such words when a picture is chosen, so they would describe whatever it is.
 */
function orphanedIn(v: unknown, where: string): string[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => orphanedIn(x, `${where}[${i}]`));
  if (!v || typeof v !== 'object') return [];
  const o = v as Record<string, unknown>;
  // An image written with no `assetId` at all is still an image with no picture.
  const image = 'assetId' in o || 'src' in o || Object.keys(o).every((k) => k === 'alt' || k === 'decorative');
  const none = image && !o.assetId && !o.src;
  const own = none && typeof o.alt === 'string' && o.alt.trim() ? [`${where} describes no picture: "${o.alt}"`] : [];
  return [...own, ...Object.entries(o).flatMap(([k, x]) => orphanedIn(x, `${where}.${k}`))];
}

/** The same in a component's code, where a property's starting value is written as an object literal. */
function orphanedInSource(source: string): string[] {
  type Node = { type?: string; properties?: Node[]; key?: { name?: string; value?: unknown }; value?: unknown };
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    const node = v as Node;
    if (node.type === 'ObjectExpression') {
      // Every key, so only an object that is wholly an image reads as one: what is not written out counts as given.
      const object = Object.fromEntries(
        (node.properties ?? []).map((p) => {
          const value = p.value as Node | undefined;
          return [p.key?.name ?? String(p.key?.value), value?.type === 'Literal' ? value.value : p];
        })
      );
      out.push(...orphanedIn(object, 'its code').filter((problem) => problem.startsWith('its code describes')));
    }
    Object.values(v).forEach(walk);
  };
  walk(parse(source, { modern: true }));
  return out;
}

/**
 * No image in a theme carries a description without its picture: not a component's defaults, list items, examples or
 * code, and not its content. A sample photograph's description goes with the photograph (`@media:`).
 */
export function descriptionProblems(theme: { id: string; components: readonly ComponentDefinition[] }): string[] {
  const { components, ...content } = theme;
  return [
    ...components.flatMap((def) =>
      checked(theme.id, def.componentId, () => {
        const { source, ...manifest } = def as ComponentDefinition & { source?: string };
        return [...orphanedIn(manifest, 'its manifest'), ...orphanedInSource(source ?? '')];
      })
    ),
    ...checked(theme.id, 'content', () => orphanedIn(content, 'the theme'))
  ];
}

/** Every check of a theme's own components. */
export const componentProblems = (theme: { id: string; components: readonly ComponentDefinition[] }): string[] => [...formProblems(theme), ...sampleDefaultProblems(theme), ...descriptionProblems(theme)];
