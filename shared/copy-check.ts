/**
 * The copy a published theme offers a live session's Copy Editor, held to what each component's Svelte does with it
 * (#284). A section declares in its manifest's `copyFields` which properties, and which fields of a stored list's items
 * (`list.field`), are copy: words, rich text or a picture a client may change without changing anything else
 * (docs/SVELTE.md). Studio honours the declaration of every SiteOrigin-signed release (bundledCopyFields), so a theme
 * that starts using a declared field some other way, its name and type unchanged, would let a client change a
 * destination, an element's ID or what a control does by rewording it.
 *
 * Each declared field is read by the pinned Studio's own analysis of a section's source (copyUses,
 * studio/tests/unit/fixtures/svelte-copy-uses.ts, the one Studio's tests hold the releases committed to it to), never
 * by a second one here. That analysis is strict on purpose: every use it cannot follow is a problem. Each is either:
 *
 * - a **conflict**, proven by the analysis itself: a declaration no copy editor could hold (copyFieldProblem), a field
 *   that is the whole value of an attribute that names an element or a destination (`id`, `for`, `href`, `target`,
 *   the `aria-*` references, a form's `action`...) on an element or on the runtime's `SoLink`, which hands them to its
 *   own, or of `SoLink`'s `link`, or one shown as raw markup (`{@html}`). No review accepts one: take the field out of
 *   `copyFields`, or change the markup.
 * - a **use to review**: anything else the analysis cannot show to be only words, a picture or rich text (a helper
 *   that reads it, a test outside the markup, words inside a control or an element with an ID...). The answer of a
 *   helper that reads the field is one too, wherever it goes, since it may depend only on whether the field is set,
 *   and so is a stylesheet rule that selects on words the field may set (`img[alt="Archived"]`).
 *
 * A use to review qualifies for release only when it is recorded as read in the component's source as it is
 * (copySourceDigest: its script and markup, each rule of its stylesheet that selects on an attribute's value, and what
 * the analysis reads of its manifest):
 *
 * - **reviewed**, in `themes/<id>/copy-review.json`: by component, the source it was read in and each field found to
 *   be copy all the same, with why;
 * - **pending**: one of the fields the first report found (#284) and nobody has read yet, kept so that the published
 *   themes still offer their clients what they offered before. shared/copy-first-report.json holds them, frozen and
 *   pinned by its digest here (FIRST_REPORT_SHA256), each as the theme, component, field and source it was found in
 *   (pendingKey): a field stays pending only while its component's source is the one it was found in, and nothing is
 *   ever added. A key whose source has gone covers nothing; were that exact source to come back, so would the
 *   report's reading of it, and nothing more.
 *
 * The release qualifies only when nothing is left over (copyReviewProblems): no conflict, every use to review reviewed
 * or pending, and no review recorded for a field with nothing to review (it would otherwise cover a later use unread).
 * `npm run copy-check` prints the findings and the entry to record; tests/copy-fields.test.ts holds every published
 * theme to it, and `npm run sopack` signs nothing it refuses.
 */
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'svelte/compiler';
import type { ComponentDefinition, PropSchema } from '@shared/types';
import { copyFieldProblem } from '@shared/copy-fields';
import { sha256Hex } from '@shared/sha256';
import { copyUses, type CopyUse } from '../studio/tests/unit/fixtures/svelte-copy-uses';
import FIRST_REPORT from './copy-first-report.json';

/** How a finding stands: proven not to be copy, or a use someone has to read. */
export type CopySeverity = 'conflict' | 'review';

/** One use of a declared field that the analysis does not show to be copy. */
export interface CopyFinding {
  theme: string;
  component: string;
  /** The field as `copyFields` declares it: `heading`, or `list.field`. */
  field: string;
  severity: CopySeverity;
  /** The use, as the analysis words it (with its line), or why the declaration holds no copy. */
  use: string;
}

/** A component's recorded review: the source it was read in, and its fields. */
export interface CopyReviewEntry {
  /** copySourceDigest of the component the fields were read in. */
  source: string;
  /** Fields read and found to be copy all the same, each with why. */
  reviewed: Readonly<Record<string, string>>;
}

/** A theme's recorded reviews, by component ID. */
export type CopyReview = Readonly<Record<string, CopyReviewEntry>>;

/** Where a theme's recorded reviews live, relative to the repository root. */
export const copyReviewFile = (id: string) => `themes/${id}/copy-review.json`;

/** How the first report's unread fields are kept (shared/copy-first-report.json): a field, in the source it was found in. */
export const pendingKey = (theme: string, component: string, field: string, source: string) =>
  sha256Hex(`${theme}\n${component}\n${field}\n${source}`).slice(0, 16);

/**
 * The SHA-256 of the first report's keys (shared/copy-first-report.json), as firstReportDigest reads them: the report
 * is frozen, so this never changes. A file that is not exactly the report voids every key in it.
 */
export const FIRST_REPORT_SHA256 = '5ef901f240980edd40d7180624df32d0277d2c3f5d99b6902d580c000397cdb6';

/** The first report's keys as one digest, in any order they are written in. */
export const firstReportDigest = (keys: readonly string[]) => sha256Hex(JSON.stringify([...keys].sort()));

/** The first report's unread fields (#284), as pendingKey gives them: none at all when it is not exactly the one found. */
export const PENDING: ReadonlySet<string> = firstReportDigest(FIRST_REPORT) === FIRST_REPORT_SHA256 ? new Set(FIRST_REPORT) : new Set();

/** The use that shows a field of each type. */
const SHOWN: Partial<Record<PropSchema['type'], CopyUse>> = { string: 'text', richtext: 'rich', image: 'image' };

/**
 * Attributes whose value names an element or a destination, or is a document, a stylesheet or markup of its own:
 * words that are all of one, or part of one, select a target, set an ID or make the page, which no copy editor may do.
 */
const SINKS = new Set([
  'id',
  'for',
  'href',
  'xlink:href',
  'target',
  'formtarget',
  'src',
  'srcset',
  'srcdoc',
  'poster',
  'ping',
  'cite',
  'data',
  'style',
  'action',
  'formaction',
  'name',
  'form',
  'list',
  'headers',
  'popovertarget',
  'commandfor',
  'aria-controls',
  'aria-labelledby',
  'aria-describedby',
  'aria-owns',
  'aria-activedescendant',
  'aria-details',
  'aria-errormessage',
  'aria-flowto'
]);
/**
 * The analysis's words for a field that is a whole attribute's value (svelte-copy-uses.ts, `reference`): of `<tag>`, or
 * of a `<svelte:element>`, which it names by its node type.
 */
const ATTRIBUTE = /^“([^”]+)” at line (\d+) is the (\S+) attribute of (?:<([^>]+)>|(SvelteElement))\.$/;
/**
 * …for a field read by a helper of the component's (named), whose answer the analysis then reads as it would the
 * field, at the line the helper is called on.
 */
const HELPER_READ = /^“([^”]+)” at line \d+ is read by ([\w$]+)\(\)\.$/;
/** …for a field shown as raw markup, whole or inside an expression there. */
const RAW_HTML = /^“([^”]+)” at line (\d+) is used in a (?:HtmlTag\b|\w+ inside a HtmlTag\b)/;
/** …for a field used inside an expression (a call, a template string, a member): an attribute's value, perhaps. */
const IN_EXPRESSION = /^“([^”]+)” at line (\d+) is used in a \w+ inside a \w+/;

/** Where Studio's analysis takes the runtime's presence test from, as it does: `has`, under whatever name it is imported. */
const PRESENCE_FROM = '../runtime/util.js';

/** The operators whose value is only ever true or false, whatever they are given. */
const BOOLEAN_OPERATORS = new Set(['==', '!=', '===', '!==', '<', '<=', '>', '>=', 'in', 'instanceof']);

/**
 * Whether a node only decides a value and never flows into it, by JavaScript's own rules: inside a conditional's test
 * (`isSet(heading) ? '/guide' : '/help'`), the left of `&&` (which passes on only what is false, and words never are),
 * a `!`, a comparison, or the runtime's presence test (`has(…)`, by the name it is imported under).
 */
const onlyDecides = (node: Js, parents: Js[], presence: string | undefined) =>
  parents.some((p, i) => {
    const child = parents[i + 1] ?? node;
    return (
      (p.type === 'ConditionalExpression' && child === p.test) ||
      (p.type === 'LogicalExpression' && p.operator === '&&' && child === p.left) ||
      (p.type === 'UnaryExpression' && p.operator === '!') ||
      (p.type === 'BinaryExpression' && BOOLEAN_OPERATORS.has(String(p.operator))) ||
      (!!presence && p.type === 'CallExpression' && (p.callee as Js)?.type === 'Identifier' && (p.callee as Js).name === presence)
    );
  });

/**
 * Whether an expression may read a field, by its name: the property's, or the field's of a list's item (`row.title`,
 * or `title` destructured). A name is all it goes by, so it may take another value of that name for the field's. With
 * `words`, a read in a presence test does not count: the expression may then carry the words themselves.
 */
function readsField(
  expression: Js | undefined,
  list: string,
  field: string | undefined,
  names: Pick<Markup, 'props' | 'items' | 'presence'>,
  words = false
): boolean {
  // A name in a member's or a key's place (`route.heading`, `{ heading: … }`) is that object's, not a variable.
  const named = (n: Js, parents: Js[], name: string) => {
    const up = parents[parents.length - 1];
    return (
      n.type === 'Identifier' &&
      n.name === name &&
      !(up?.type === 'MemberExpression' && up.property === n && !up.computed) &&
      !(up?.type === 'Property' && up.key === n && !up.computed && !up.shorthand)
    );
  };
  // A list's field is read as an item's (`row.title`, on anything but the component's own properties other than the
  // list, such as the editor's part keys `so_oi?.[row.id]?.title`), or by its name destructured (`title`), unless that
  // name holds whole items.
  const root = (n: Js): Js => (n?.type === 'MemberExpression' ? root(n.object as Js) : n);
  const member = (n: Js) => {
    const from = n.type === 'MemberExpression' ? root(n.object as Js) : undefined;
    return (
      n.type === 'MemberExpression' &&
      !n.computed &&
      (n.property as Js)?.type === 'Identifier' &&
      (n.property as Js).name === field &&
      !(from?.type === 'Identifier' && from.name !== list && names.props.has(String(from.name)))
    );
  };
  return (
    !!expression &&
    nodesIn(
      expression,
      (n, parents) =>
        !(words && onlyDecides(n, parents, names.presence)) &&
        (field === undefined ? named(n, parents, list) : (named(n, parents, field) && !names.items.has(field)) || member(n))
    ).length > 0
  );
}

/** The schema of `path` (a property, or `list.field`) in `properties`, with the property and field it names. */
function copySchema(properties: ComponentDefinition['properties'], path: string): { schema?: PropSchema; list: string; field?: string } {
  const [list, field] = path.split('.');
  const top = Object.hasOwn(properties, list) ? properties[list] : undefined;
  if (field === undefined) return { schema: top, list };
  return { schema: top?.type === 'list' && Object.hasOwn(top.fields, field) ? top.fields[field] : undefined, list, field };
}

/** An HTML element's own name, as the analysis names the element an attribute is on: not a component's. */
const ELEMENT = /^[a-z][a-z0-9-]*$/;
/**
 * Sinks whose name a component may use for its own, unrelated, property (an icon's `name`, a field's `for`): on a
 * component other than the runtime's link they are uses to review. Any other sink a component is given (`href`, `id`,
 * `src`...) it is taken to hand to an element of its own.
 */
const AMBIGUOUS = new Set(['name', 'for', 'list', 'form', 'data', 'headers', 'cite']);
/** Whether `name` on `tag` names what SINKS say: on an element, on the runtime's link, or as a component's URL or ID. */
const sinkOn = (name: string, tag: string) =>
  SINKS.has(name) && (ELEMENT.test(tag) || tag === 'svelte:element' || tag === 'SvelteElement' || tag === 'SoLink' || !AMBIGUOUS.has(name));

type Js = { type?: string; [key: string]: unknown };
/** Each node under `value` (an ESTree or Svelte tree) that `pick` keeps, skipping the links back up it. */
function nodesIn(value: unknown, pick: (node: Js, parents: Js[]) => boolean, parents: Js[] = [], out: Js[] = []): Js[] {
  if (!value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    for (const v of value) nodesIn(v, pick, parents, out);
    return out;
  }
  const node = value as Js;
  if (typeof node.type === 'string' && pick(node, parents)) out.push(node);
  const down = typeof node.type === 'string' ? [...parents, node] : parents;
  for (const [key, v] of Object.entries(node)) if (key !== 'parent' && key !== 'metadata' && key !== 'loc') nodesIn(v, pick, down, out);
  return out;
}

/** What the markup does that a field's words could reach as more than words: its sink attributes and raw markup. */
/** A place in the markup a field's words could reach as more than words, with its lines and its expressions. */
interface Place {
  name: string;
  from: number;
  to: number;
  /** Every expression in it: an attribute's value may hold several, with words between (`href="/x/{slug}"`). */
  expressions: Js[];
  /** Its expression when it is one and nothing else (`href={…}`, `href="{…}"`, `{href}`, `{@html …}`). */
  only?: Js;
}

interface Markup {
  /** Each attribute SINKS names (and SoLink's `link`) where it holds them, and each object key named as one. */
  sinks: Place[];
  /** Each `{@html}`. */
  raw: Place[];
  /** Each attribute's expressions, by its name (lower case): as written on an element, or as a key of a spread object. */
  values: Array<{ name: string; expression: Js }>;
  /** The component's own properties, as `$props()` gives them. */
  props: Set<string>;
  /** The names `{#each … as name}` gives whole items. */
  items: Set<string>;
  /** The name the runtime's presence test is imported under, if it is. */
  presence?: string;
  /** Each snippet's parameters, in order, each as the names it binds, by the snippet's name. */
  snippets: Map<string, Array<Set<string>>>;
  /** Each `{@render snippet(…)}`, with its lines and its arguments. */
  renders: Array<{ snippet: string; from: number; to: number; args: Js[] }>;
}

const markups = new Map<string, Markup | null>();

/** The sink attributes and raw markup in `source`'s template, as Svelte's compiler reads it, or null if it cannot. */
function markupOf(source: string): Markup | null {
  if (markups.has(source)) return markups.get(source)!;
  let out: Markup | null = null;
  try {
    const ast = parse(source, { modern: true }) as unknown as { fragment: unknown };
    const starts = [0];
    for (let i = 0; i < source.length; i++) if (source[i] === '\n') starts.push(i + 1);
    const line = (offset: number) => {
      let lo = 0;
      let hi = starts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= offset) lo = mid;
        else hi = mid - 1;
      }
      return lo + 1;
    };
    // An attribute's value as a place: every expression in it, and the one it is when it is nothing else.
    const valueOf = (value: unknown): Pick<Place, 'expressions' | 'only'> => {
      const parts = (Array.isArray(value) ? value : [value]) as Js[];
      const expressions = parts.filter((p) => p?.type === 'ExpressionTag').map((p) => p.expression as Js);
      return { expressions, only: parts.length === 1 && expressions.length === 1 ? expressions[0] : undefined };
    };
    const elementOf = (parents: Js[]) =>
      [...parents].reverse().find((p) => ['RegularElement', 'Component', 'SvelteElement'].includes(String(p.type)) || String(p.type).startsWith('Svelte'));
    const sinks = [
      ...nodesIn(ast.fragment, (node, parents) => {
        if (node.type !== 'Attribute') return false;
        const tag = String(elementOf(parents)?.name ?? '');
        const name = String(node.name).toLowerCase();
        return sinkOn(name, tag) || (name === 'link' && tag === 'SoLink');
      }).map((node) => ({ name: String(node.name).toLowerCase(), from: line(node.start as number), to: line(node.end as number), ...valueOf(node.value) })),
      // A key named as a sink in an object spread onto an element or a component: `{...{ id: row.title }}`.
      ...nodesIn(ast.fragment, (node) => node.type === 'SpreadAttribute').flatMap((spread) => {
        const object = spread.expression as Js;
        return object?.type === 'ObjectExpression' ? (object.properties as Js[]).filter((p) => p.type === 'Property' && !p.computed) : [];
      }).flatMap((node) => {
        const key = node.key as Js;
        const name = String(key?.type === 'Identifier' ? key.name : key?.type === 'Literal' ? key.value : '').toLowerCase();
        return SINKS.has(name) && !AMBIGUOUS.has(name)
          ? [{ name, from: line(node.start as number), to: line(node.end as number), expressions: [node.value as Js], only: node.value as Js }]
          : [];
      })
    ];
    const raw = nodesIn(ast.fragment, (node) => node.type === 'HtmlTag').map((node) => ({
      name: '@html',
      from: line(node.start as number),
      to: line(node.end as number),
      expressions: [node.expression as Js],
      only: node.expression as Js
    }));
    const values = [
      ...nodesIn(ast.fragment, (node) => node.type === 'Attribute').flatMap((node) =>
        (Array.isArray(node.value) ? node.value : [node.value])
          .filter((part) => (part as Js)?.type === 'ExpressionTag')
          .map((part) => ({ name: String(node.name).toLowerCase(), expression: (part as Js).expression as Js }))
      ),
      ...nodesIn(ast, (node) => node.type === 'Property').flatMap((node) => {
        const key = node.key as Js;
        const name = key?.type === 'Identifier' ? key.name : key?.type === 'Literal' ? key.value : undefined;
        return typeof name === 'string' ? [{ name: name.toLowerCase(), expression: node.value as Js }] : [];
      })
    ];
    const props = new Set(
      nodesIn(ast, (node) => node.type === 'VariableDeclarator' && (node.init as Js)?.type === 'CallExpression' && ((node.init as Js).callee as Js)?.name === '$props')
        .flatMap((node) => ((node.id as Js)?.type === 'ObjectPattern' ? ((node.id as Js).properties as Js[]) : []))
        .map((property) => String((property.key as Js)?.name ?? ''))
        .filter(Boolean)
    );
    const items = new Set(
      nodesIn(ast.fragment, (node) => node.type === 'EachBlock' && (node.context as Js)?.type === 'Identifier').map((node) => String((node.context as Js).name))
    );
    const snippets = new Map(
      nodesIn(ast.fragment, (node) => node.type === 'SnippetBlock').map((node) => [
        String((node.expression as Js)?.name ?? ''),
        ((node.parameters as Js[]) ?? []).map((param) => new Set(nodesIn(param, (n) => n.type === 'Identifier').map((n) => String(n.name))))
      ])
    );
    const renders = nodesIn(ast.fragment, (node) => node.type === 'RenderTag').flatMap((node) => {
      const call = (node.expression as Js)?.type === 'ChainExpression' ? ((node.expression as Js).expression as Js) : (node.expression as Js);
      const callee = call?.callee as Js | undefined;
      return call?.type === 'CallExpression' && callee?.type === 'Identifier'
        ? [{ snippet: String(callee.name), from: line(node.start as number), to: line(node.end as number), args: (call.arguments as Js[]) ?? [] }]
        : [];
    });
    // As the analysis finds it: the instance script's imports, the last one standing.
    const instance = ((ast as { instance?: { content?: { body?: Js[] } } }).instance?.content?.body ?? []) as Js[];
    const presence = instance
      .filter((node) => node.type === 'ImportDeclaration' && (node.source as Js)?.value === PRESENCE_FROM)
      .flatMap((node) => (node.specifiers as Js[]) ?? [])
      .filter((spec) => spec.type === 'ImportSpecifier' && (spec.imported as Js)?.name === 'has')
      .map((spec) => String((spec.local as Js)?.name))
      .at(-1);
    out = { sinks, raw, values, props, items, snippets, renders, presence };
  } catch {
    // Source that does not parse is named as a conflict by the analysis itself.
  }
  markups.set(source, out);
  return out;
}

/**
 * Every use of the declared field `path` that the analysis does not show to be copy, each with its severity: none
 * when the component's source shows it only as its words, picture or rich text and otherwise only tests whether it is
 * set.
 */
export function fieldFindings(def: ComponentDefinition, path: string): Array<{ severity: CopySeverity; use: string }> {
  const conflict = (use: string) => [{ severity: 'conflict' as const, use }];
  if (def.kind !== 'code' || typeof def.source !== 'string') return conflict(`${def.componentId} has no Svelte source to read “${path}” in.`);
  // What no copy editor could hold, whatever the code shows: Studio's loader refuses it too.
  const unheld = copyFieldProblem(def.properties, path);
  if (unheld) return conflict(unheld);
  const { schema, list, field } = copySchema(def.properties, path);
  const shown = schema && SHOWN[schema.type];
  if (!shown) return conflict(`“${path}” is ${schema?.type ?? 'missing'}, not text, rich text or a picture.`);
  let read: ReturnType<typeof copyUses>;
  try {
    read = copyUses(def.source, list, def.properties, field);
  } catch (error) {
    return conflict(`${def.componentId}'s Svelte cannot be read: ${(error as Error).message.split('\n')[0]}`);
  }
  // The analysis names a use's line, not its place in it. So a use is placed by the markup at that line, read by
  // Svelte's compiler: the sink attributes and raw markup there. A use there is a helper's answer only when every one of
  // them is a call to a helper the analysis says reads the field, its whole expression; any other may be the field's
  // own, and is taken for it.
  const helpers = new Set(read.problems.flatMap((p) => (HELPER_READ.exec(p)?.[1] === path ? [HELPER_READ.exec(p)![2]] : [])));
  const markup = markupOf(def.source);
  const reads = (expression?: Js) => !!markup && readsField(expression, list, field, markup);
  // The words themselves, not whether they are set: a presence test beside them (`href={has(heading) ? …}`) is not them.
  const carriesWords = (expression?: Js) => !!markup && readsField(expression, list, field, markup, true);
  // A helper's answer: the place's whole expression is a call to one, given nothing that reads the field itself.
  const helped = (place: Place) => {
    const call = place.only?.type === 'CallExpression' ? place.only : undefined;
    const callee = call?.callee as Js | undefined;
    return callee?.type === 'Identifier' && helpers.has(String(callee.name)) && !(call!.arguments as Js[]).some(reads);
  };
  // The places at any line the use names: its own, and a snippet's line where it is passed into one.
  const at = (places: readonly Place[], use: string) => {
    const lines = [...use.matchAll(/\bat line (\d+)/g)].map((m) => Number(m[1]));
    return places.filter((p) => lines.some((l) => p.from <= l && l <= p.to));
  };
  const severity = (use: string): CopySeverity => {
    if (!markup) return 'review';
    const raw = RAW_HTML.exec(use);
    if (raw && raw[1] === path) {
      // Raw markup the words provably only decide (`{@html heading && '<hr>'}`: read there, and never where they could
      // flow) is reviewed; any other, a snippet's parameter included, is taken for them.
      const there = at(markup.raw, use);
      const decidedOnly = (p: Place) => p.expressions.some(reads) && !p.expressions.some(carriesWords);
      return there.length && there.every((p) => helped(p) || decidedOnly(p)) ? 'review' : 'conflict';
    }
    const attribute = ATTRIBUTE.exec(use);
    if (attribute && attribute[1] === path) {
      const [, , , name, tag, dynamic] = attribute;
      if (!(sinkOn(name.toLowerCase(), dynamic ?? tag) || (name === 'link' && tag === 'SoLink'))) return 'review';
      const there = at(markup.sinks, use).filter((p) => p.name === name.toLowerCase());
      return there.length && there.every(helped) ? 'review' : 'conflict';
    }
    // Inside an expression (`id={slug(heading)}`, `href="/x/{row.title.trim()}"`, `{@html row.title.trim()}`): a
    // conflict where a sink or raw markup at its lines reads the field and is not a helper's answer, or, when the
    // field is an attribute's own expression in a snippet (a parameter), where a sink there is not.
    const inside = IN_EXPRESSION.exec(use);
    if (inside && inside[1] === path) {
      // An attribute's own expression in a snippet: the snippet's parameter carries the field, by any name.
      const snippet = /\bExpressionTag inside a Attribute in ([\w$]+)\(\) at line \d+/.exec(use);
      // The parameters whose argument reads the field where the snippet is rendered at the use's line. Where that cannot
      // be told (`part(label(row))`), none: the use is reviewed, never taken for a sink it may not reach.
      const all = snippet ? (markup.snippets.get(snippet[1]) ?? []) : [];
      const line = Number(inside[2]);
      const passed = snippet
        ? markup.renders
            .filter((r) => r.snippet === snippet[1] && r.from <= line && line <= r.to)
            .flatMap((r) => r.args.flatMap((arg, i) => (carriesWords(arg) ? [i] : [])))
        : [];
      const params = new Set(passed.flatMap((i) => [...(all[i] ?? [])]));
      const carries = (p: Place) =>
        p.expressions.some(carriesWords) ||
        (params.size > 0 && p.expressions.some((e) => nodesIn(e, (n, parents) => !onlyDecides(n, parents, markup.presence) && n.type === 'Identifier' && params.has(String(n.name))).length > 0));
      return at([...markup.sinks, ...markup.raw], use).some((p) => !helped(p) && carries(p)) ? 'conflict' : 'review';
    }
    return 'review';
  };
  const out = read.problems.map((use) => ({ severity: severity(use), use }));
  // A sink or raw markup that reads the field where the analysis names nothing, as a presence test may
  // (`href={heading ? '/guide' : '/help'}`): the words decide it, so it is read.
  if (markup) {
    const named = read.problems.flatMap((use) => [...use.matchAll(/\bat line (\d+)/g)].map((m) => Number(m[1])));
    for (const place of [...markup.sinks, ...markup.raw])
      if (place.expressions.some(reads) && !named.some((l) => place.from <= l && l <= place.to))
        out.push({ severity: 'review', use: `“${path}” at line ${place.from} decides ${place.name === '@html' ? 'the raw markup' : `the value of ${place.name}`} there.` });
  }
  // A rule that selects on words this field may set: a picture's alt text, the words an attribute such as a title
  // carries, or any attribute the markup sets from an expression that reads the field (`data-tab-label={tab.label}`).
  if (styleOf(def.source).unread) out.push({ severity: 'review', use: `“${path}”: its stylesheet cannot be read through, so what it selects on is unknown.` });
  const selectors = new Map<string, string[]>();
  for (const { attribute, selector } of styleOf(def.source).selects) {
    const sets =
      attribute === 'alt'
        ? shown === 'image'
        : (WORD_ATTRIBUTES.has(attribute) && shown === 'text') || !!markup?.values.some((v) => v.name === attribute && reads(v.expression));
    if (sets) selectors.set(attribute, [...(selectors.get(attribute) ?? []), selector]);
  }
  for (const [attribute, [first, ...more]] of selectors)
    out.push({
      severity: 'review',
      use: `“${path}” may set the ${attribute} its stylesheet selects on: ${first}${more.length ? ` (and ${more.length} more)` : ''}.`
    });
  // Read whole, as Studio's own test reads it: shown as what it is, and as nothing else.
  if (!out.length && !read.uses.includes(shown)) out.push({ severity: 'review', use: `“${path}” is never shown as ${shown === 'text' ? 'words' : shown === 'rich' ? 'rich text' : 'a picture'}.` });
  const other = read.uses.find((u) => u !== shown && u !== 'presence');
  if (!out.length && other) out.push({ severity: 'review', use: `“${path}” is also shown as ${other}.` });
  return out;
}

/** Every finding for every field `components` declare as copy, in the order they declare them. */
export function copyFindings(theme: string, components: readonly ComponentDefinition[]): CopyFinding[] {
  return components.flatMap((def) =>
    (def.copyFields ?? []).flatMap((field) => fieldFindings(def, field).map((f) => ({ theme, component: def.componentId, field, ...f })))
  );
}

/** Each of `record`'s members as `inputs` gives it, by name in a fixed order, so reordering them changes nothing. */
const byName = (record: Record<string, PropSchema>) =>
  Object.fromEntries(
    Object.keys(record)
      .sort()
      .map((k) => [k, schemaInputs(record[k])])
  );

/** What the analysis reads of a property's schema: its type, an enum's options, rich text's form, a list's feed and fields. */
function schemaInputs(schema: PropSchema): unknown {
  if (schema.type === 'enum') return { type: schema.type, options: schema.options.map((o) => o.value).sort() };
  if (schema.type === 'richtext') return { type: schema.type, codeForm: schema.codeForm ?? null };
  if (schema.type === 'list') return { type: schema.type, feed: schema.feed ?? null, fields: byName(schema.fields) };
  return { type: schema.type };
}

/**
 * Attributes whose value is words a copy field may set: an image's alt text, which the runtime's picture writes, and
 * the words an element's attribute may carry once its use is reviewed. Any other attribute counts where the markup sets
 * it from the field (`data-tab-label={tab.label}`). A stylesheet never reads text otherwise.
 */
const WORD_ATTRIBUTES = new Set([
  'alt',
  'title',
  'placeholder',
  'label',
  'value',
  'abbr',
  'summary',
  'content',
  'aria-label',
  'aria-description',
  'aria-roledescription',
  'aria-valuetext',
  'aria-placeholder'
]);

/**
 * One character of a CSS name, escapes included, matched one way only: a hex escape takes six digits or every digit
 * there is, so a name full of escapes is read in one pass, never retried a digit at a time.
 */
const NAME_CHAR = String.raw`(?:[\w-]|\\(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{1,5}(?![0-9a-fA-F]))(?:\r\n|\s)?|\\[^0-9a-fA-F])`;

/**
 * An attribute selector on a value, as an at-rule's prelude (`@scope ([title="…"])`) writes it, escapes and a
 * namespace (`*|alt`, `svg|title`) and all. Only a bracket no backslash escapes opens one, so the scan is one pass.
 */
const VALUE_SELECTOR = new RegExp(String.raw`(?<!\\)\[\s*(?:${NAME_CHAR}*\*?\|(?!=))?(${NAME_CHAR}+)\s*[~|^$*]?=`, 'g');

/** A CSS name as it reads once its escapes are undone (`data-\6c abel` is `data-label`), in lower case. */
const cssName = (name: string) =>
  name
    .replace(/\\([0-9a-fA-F]{1,6})(?:\r\n|\s)?|\\(.)/g, (_, hex: string | undefined, char: string | undefined) => {
      if (!hex) return char!;
      const code = parseInt(hex, 16);
      // As CSS reads an escape no character has: the replacement character.
      return code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff) ? '\ufffd' : String.fromCodePoint(code);
    })
    .toLowerCase();

/** A component's Svelte apart from its top-level stylesheet, and each rule there that selects on an attribute's value. */
interface Styled {
  code: string;
  /** Each such rule as written, whole, after the at-rules it is in, in the order the stylesheet has them. */
  valueRules: string[];
  /** Each attribute such a rule selects on (unescaped, lower case), with its selector. */
  selects: Array<{ attribute: string; selector: string }>;
  /** Set when the stylesheet could not be read through: its source is then all read whole, and its fields reviewed. */
  unread?: true;
}

const styled = new Map<string, Styled>();

/** What `source`'s stylesheet does that a copy field could reach: `[alt="Archived"]` hiding a part by its picture's words. */
function styleOf(source: string): Styled {
  const known = styled.get(source);
  if (known) return known;
  const out: Styled = { code: source, valueRules: [], selects: [] };
  try {
    type Node = { type?: string; name?: string; start: number; end: number; prelude?: unknown; block?: { children?: Node[] }; children?: Node[] };
    const css = (parse(source, { modern: true }) as { css?: Node | null }).css;
    if (css) {
      const walk = (nodes: Node[] | undefined, within: string[]) => {
        for (const node of nodes ?? []) {
          const header = node.type === 'Atrule' ? `@${node.name} ${String(node.prelude ?? '')}`.trim() : undefined;
          const text = source.slice(node.start, node.end);
          const selected =
            node.type === 'Rule'
              ? nodesIn(node.prelude, (n) => n.type === 'AttributeSelector' && !!n.matcher).map((n) => cssName(String(n.name).replace(/^.*\|/, '')))
              : header
                ? [...header.matchAll(VALUE_SELECTOR)].map((m) => cssName(m[1]))
                : [];
          const selector = header ?? text.slice(0, text.indexOf('{')).trim();
          // An at-rule with any attribute selector in its prelude is read whole, whatever its matcher reads of it.
          if (selected.length || (header && header.includes('['))) {
            out.valueRules.push(JSON.stringify([...within, text]));
            for (const attribute of new Set(selected)) out.selects.push({ attribute, selector });
          }
          // A rule inside another (CSS nesting) or an at-rule applies where they say: they are its context.
          walk(node.block?.children, node.type === 'Rule' || header ? [...within, selector] : within);
        }
      };
      try {
        walk(css.children, []);
        out.code = source.slice(0, css.start) + source.slice(css.end);
      } catch {
        // What it cannot read through is never skipped: the whole source is the review's, and every field is reviewed.
        Object.assign(out, { code: source, valueRules: [], selects: [], unread: true });
      }
    }
  } catch {
    // Source that does not parse is read whole; the analysis names it as a conflict anyway.
  }
  styled.set(source, out);
  return out;
}

/**
 * The source a review of a component's copy reads, as SHA-256 hex: its Svelte without its top-level stylesheet, so
 * restyling it never asks for a review again, but with each rule that selects on an attribute's value, whole, in its
 * at-rules and in the stylesheet's order (a copy field may set the value, and such a rule hides or shows by it), and
 * what the analysis reads of its manifest (schemaInputs).
 */
export function copySourceDigest(def: Pick<ComponentDefinition, 'source' | 'properties'>): string {
  const { code, valueRules } = styleOf(def.source ?? '');
  return sha256Hex(JSON.stringify({ code, rules: valueRules, properties: byName(def.properties) }));
}

const SHA256 = /^[0-9a-f]{64}$/;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** A theme's recorded reviews as committed, refused when they are not exactly that shape. */
export function parseCopyReview(value: unknown, where: string): CopyReview {
  if (!isRecord(value)) throw new Error(`${where} must be an object of component IDs, each with its source and the fields reviewed.`);
  for (const [id, entry] of Object.entries(value)) {
    const bad = (why: string): never => {
      throw new Error(`${where}: ${id} ${why}`);
    };
    if (!isRecord(entry)) bad('is not an object.');
    const e = entry as Record<string, unknown>;
    const extra = Object.keys(e).filter((k) => k !== 'source' && k !== 'reviewed');
    if (extra.length) bad(`has ${extra.map((k) => `“${k}”`).join(', ')}: an entry holds only its source and the fields reviewed.`);
    if (typeof e.source !== 'string' || !SHA256.test(e.source)) bad('has no source: the SHA-256 digest npm run copy-check prints for it.');
    if (!isRecord(e.reviewed) || !Object.keys(e.reviewed).length) bad('records no field as reviewed.');
    for (const [field, why] of Object.entries(e.reviewed as Record<string, unknown>))
      if (typeof why !== 'string' || !why.trim()) bad(`records ${field} as reviewed without saying why it is copy all the same.`);
  }
  return value as CopyReview;
}

/** A theme's recorded reviews, committed beside it, or none when it has no file. */
export function readCopyReview(id: string, root: string): CopyReview {
  const rel = copyReviewFile(id);
  const file = join(root, rel);
  // The file itself, as committed and reviewed: never a link to something else.
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return {};
  if (!stat.isFile()) throw new Error(`${rel} must be a plain file.`);
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`${rel} is not JSON: ${(e as Error).message}`);
  }
  return parseCopyReview(value, rel);
}

/** How a use to review stands against the recorded reviews. */
export type ReviewStanding = 'reviewed' | 'pending' | 'unrecorded' | 'changed';

/** The findings for a theme's components, each use to review with how it stands, and the entries that cover nothing. */
export interface CopyReport {
  theme: string;
  conflicts: CopyFinding[];
  /** Each use to review, with how it stands and, where its field was recorded as reviewed, why (if in another source). */
  reviews: Array<CopyFinding & { standing: ReviewStanding; reason?: string }>;
  /** Recorded entries, or fields in them, that no use to review needs: each said as one line. */
  stale: string[];
  /** Each component with a use to review, and its source as an entry records it (copySourceDigest). */
  sources: Record<string, string>;
}

/** Read `components` (one theme's) against its recorded reviews, and the first report's unread fields (`pending`). */
export function copyReport(
  theme: string,
  components: readonly ComponentDefinition[],
  review: CopyReview,
  pending: ReadonlySet<string> = PENDING
): CopyReport {
  const findings = copyFindings(theme, components);
  const conflicts = findings.filter((f) => f.severity === 'conflict');
  const sources: Record<string, string> = {};
  const reviews: CopyReport['reviews'] = [];
  for (const f of findings) {
    if (f.severity !== 'review') continue;
    const def = components.find((c) => c.componentId === f.component)!;
    const source = (sources[f.component] ??= copySourceDigest(def));
    const entry = Object.hasOwn(review, f.component) ? review[f.component] : undefined;
    const reason = entry && Object.hasOwn(entry.reviewed, f.field) ? entry.reviewed[f.field] : undefined;
    const standing: ReviewStanding =
      reason !== undefined && entry!.source === source
        ? 'reviewed'
        : pending.has(pendingKey(theme, f.component, f.field, source))
          ? 'pending'
          : reason !== undefined
            ? 'changed'
            : 'unrecorded';
    reviews.push({ ...f, standing, ...(reason !== undefined ? { reason } : {}) });
  }
  const stale: string[] = [];
  const toReview = new Set(reviews.map((r) => `${r.component}\n${r.field}`));
  for (const [component, entry] of Object.entries(review)) {
    if (!components.some((c) => c.componentId === component)) {
      stale.push(`${theme} / ${component}: recorded in ${copyReviewFile(theme)}, but the theme has no such component.`);
      continue;
    }
    for (const field of Object.keys(entry.reviewed))
      if (!toReview.has(`${component}\n${field}`))
        stale.push(`${theme} / ${component} / ${field}: recorded in ${copyReviewFile(theme)}, but nothing in it is left to review: take it out.`);
  }
  return { theme, conflicts, reviews, stale, sources };
}

/**
 * The entry to record in copy-review.json for `component` once its uses are read: its source as it is, each review
 * that still holds in it, kept, and each field with a use nobody has read in it, with an empty reason to write. What
 * an earlier review of a field said is given apart (`before`), for it is to be read again, not copied. A pending field
 * needs no entry while it is pending.
 */
export function entryToRecord(report: CopyReport, component: string): { entry: CopyReviewEntry; before: Record<string, string> } {
  const uses = report.reviews.filter((r) => r.component === component);
  const reviewed: Record<string, string> = {};
  const before: Record<string, string> = {};
  for (const field of new Set(uses.map((r) => r.field))) {
    const use = uses.find((r) => r.field === field)!;
    if (use.standing === 'pending') continue;
    reviewed[field] = use.standing === 'reviewed' ? use.reason! : '';
    if (use.standing === 'changed') before[field] = use.reason!;
  }
  return { entry: { source: report.sources[component], reviewed }, before };
}

/** One line for a finding: `theme / component / field: use`. */
export const findingLine = (f: Pick<CopyFinding, 'theme' | 'component' | 'field' | 'use'>) => `${f.theme} / ${f.component} / ${f.field}: ${f.use}`;

/**
 * Why a theme does not qualify for release on its copy: each conflict, each use to review that no entry covers in the
 * component's source as it is, and each entry that covers nothing. Empty when it qualifies.
 */
export function copyReviewProblems(report: CopyReport): string[] {
  const unreviewed = report.reviews.filter((r) => r.standing === 'unrecorded' || r.standing === 'changed');
  const lines = [
    ...report.conflicts.map((f) => `${findingLine(f)} A copy field never does this: take it out of copyFields, or change the markup.`),
    ...unreviewed.map(
      (r) =>
        `${findingLine(r)} ${
          r.standing === 'changed'
            ? `The component's source has changed since its copy was recorded in ${copyReviewFile(r.theme)}: read it again.`
            : `Nothing in ${copyReviewFile(r.theme)} records it as reviewed in the component's source as it is.`
        }`
    ),
    ...report.stale
  ];
  if (unreviewed.length || report.stale.length)
    lines.push(`npm run copy-check -- --theme ${report.theme} prints each finding and the entry to record once it is read.`);
  return lines;
}
