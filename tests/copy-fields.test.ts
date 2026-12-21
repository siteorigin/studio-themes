/**
 * The copy each published theme offers a live session's Copy Editor (`copyFields`) is held to what its components'
 * Svelte does with it (shared/copy-check.ts, #284), read by the pinned Studio's own analysis: a field proven to name an
 * element or a destination is a conflict no review accepts, and any other use the analysis cannot show to be copy
 * qualifies the theme for release only once themes/<id>/copy-review.json records it as read in the component's source
 * as it is.
 *
 * To see a theme's findings, and the entry to record once a use is read:
 *
 *   npm run copy-check -- --theme broadsheet [--component site.search] [--all]
 */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ComponentDefinition, PropSchema } from '@shared/types';
import { FOUNDATION_PACK, PUBLISHED_THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import {
  copyFindings,
  copyReport,
  copyReviewFile,
  copyReviewProblems,
  copySourceDigest,
  entryToRecord,
  findingLine,
  parseCopyReview,
  FIRST_REPORT_SHA256,
  firstReportDigest,
  PENDING,
  pendingKey,
  readCopyReview,
  type CopyReport,
  type CopyReview
} from '../shared/copy-check';
import FIRST_REPORT from '../shared/copy-first-report.json';

const root = process.cwd();
const dirs: string[] = [];
afterAll(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));

const properties: Record<string, PropSchema> = {
  heading: { type: 'string', label: 'Heading', default: '' },
  body: { type: 'richtext', label: 'Body', default: [], codeForm: 'blocks' },
  image: { type: 'image', label: 'Picture', default: { assetId: null, alt: '' } },
  items: {
    type: 'list',
    label: 'Items',
    itemLabel: 'Item',
    default: [],
    fields: {
      title: { type: 'string', label: 'Title', default: '' },
      link: { type: 'link', label: 'Link', default: { type: 'none', target: '' } }
    }
  }
};

/** A section showing ordinary copy, rich text, a picture and a stored list's text field, each only as copy. */
const SECTION = [
  '<script>',
  "\timport { has } from '../runtime/util.js';",
  "\timport SoImage from '../runtime/Image.svelte';",
  "\timport SoRichText from '../runtime/RichText.svelte';",
  "\timport SoLink from '../runtime/Link.svelte';",
  "\tlet { heading = '', body = [], image = null, items = [], so_id = undefined } = $props();",
  '</script>',
  '',
  '<section id={so_id}>',
  '\t{#if has(heading)}<h2>{heading}</h2>{/if}',
  '\t<SoRichText value={body} />',
  '\t<figure><SoImage {image} /></figure>',
  '\t{#if has(items)}<ul>{#each items as row (row.id)}<li>{row.title}</li>{/each}</ul>{/if}',
  '</section>',
  '',
  '<style>',
  '\th2 { color: red; }',
  '</style>',
  ''
].join('\n');

const section = (source = SECTION, copyFields = ['heading', 'body', 'image', 'items.title']): ComponentDefinition =>
  ({ componentId: 'example.section', name: 'Example', kind: 'code', category: 'content', properties, copyFields, source }) as unknown as ComponentDefinition;
/** The section with one line of its markup (`from`, which must be there) changed to `to`. */
const changed = (from: string, to: string) => {
  expect(SECTION).toContain(from);
  return section(SECTION.replace(from, to));
};
const lines = (def: ComponentDefinition) => copyFindings('example', [def]).map((f) => `${f.severity}: ${findingLine(f)}`);

describe('reading the copy a section declares', () => {
  it('finds nothing in words, rich text, a picture and a stored list’s text field that are only shown', () => {
    expect(lines(section())).toEqual([]);
  });

  it('reads each of them: a picture, rich text and a list’s field used beyond showing them are found', () => {
    expect(lines(changed('<SoImage {image} />', '<SoImage {image} onclick={() => {}} />'))).toEqual([
      'review: example / example.section / image: “image” at line 12 is shown by <SoImage> given “onclick”.'
    ]);
    expect(lines(changed('<SoRichText value={body} />', '<div>{@html body}</div>'))).toEqual([
      'conflict: example / example.section / body: “body” at line 11 is used in a HtmlTag inside a Fragment.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li title={row.title}>{row.title}</li>'))).toEqual([
      'review: example / example.section / items.title: “items.title” at line 13 is the title attribute of <li>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li>{@html row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a HtmlTag inside a Fragment.'
    ]);
  });

  it('reads a stylesheet that selects on words a field may set: a picture’s alt text, or words in an attribute', () => {
    expect(lines(changed('h2 { color: red; }', 'h2 { color: red; }\n\t:global(img[alt="Archived"]) { display: none; }'))).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: :global(img[alt="Archived"]).'
    ]);
    expect(lines(changed('h2 { color: red; }', 'h2 { color: red; }\n\tli:has([title^="Old"]) { display: none; }'))).toEqual([
      'review: example / example.section / heading: “heading” may set the title its stylesheet selects on: li:has([title^="Old"]).',
      'review: example / example.section / items.title: “items.title” may set the title its stylesheet selects on: li:has([title^="Old"]).'
    ]);
    // A selector on a state the code sets, on whether an attribute is set, or in a comment, reads no words.
    expect(lines(changed('h2 { color: red; }', 'h2 { color: red; } [aria-expanded="true"] { color: blue; } img[alt] { display: block; } /* [alt="x"] */'))).toEqual([]);
    // Any attribute the markup sets from the field, a `data-*` one, written on the element or in a spread object.
    const labelled = changed('<li>{row.title}</li>', '<li data-label={row.title}>{row.title}</li>');
    expect(lines(section(labelled.source!.replace('h2 { color: red; }', 'h2 { color: red; }\n\tli[data-label="Old"], li[data-label="Gone"] { display: none; }\n\tli[data-label^="x"] { color: red; }')))).toEqual([
      'review: example / example.section / items.title: “items.title” at line 13 is the data-label attribute of <li>.',
      'review: example / example.section / items.title: “items.title” may set the data-label its stylesheet selects on: li[data-label="Old"], li[data-label="Gone"] (and 1 more).'
    ]);
    const spread = changed('<li>{row.title}</li>', "<li {...{ 'data-label': row.title }}>{row.title}</li>");
    expect(lines(section(spread.source!.replace('h2 { color: red; }', 'h2 { color: red; } li[data-label="Old"] { display: none; }')))).toContainEqual(
      'review: example / example.section / items.title: “items.title” may set the data-label its stylesheet selects on: li[data-label="Old"].'
    );
    // …but not one the code sets from something else.
    const shaped = changed('<li>{row.title}</li>', "<li data-shape={row.id ? 'wide' : 'square'}>{row.title}</li>");
    expect(lines(section(shaped.source!.replace('h2 { color: red; }', 'h2 { color: red; } li[data-shape="wide"] { display: none; }')))).toEqual([]);
    // A rule inside an at-rule is read too.
    expect(lines(changed('h2 { color: red; }', 'h2 { color: red; } @media (min-width: 40em) { :global(img[alt="Old"]) { display: none; } }'))).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: :global(img[alt="Old"]).'
    ]);
    // Any attribute the markup sets from the field counts, and a name written with escapes is read as it reads.
    const current = changed('<li>{row.title}</li>', "<li aria-current={row.title === 'Now' ? 'true' : undefined}>{row.title}</li>");
    expect(lines(section(current.source!.replace('h2 { color: red; }', 'h2 { color: red; } li[aria-current="true"] { display: none; }')))).toContainEqual(
      'review: example / example.section / items.title: “items.title” may set the aria-current its stylesheet selects on: li[aria-current="true"].'
    );
    expect(lines(changed('h2 { color: red; }', '@scope ([ti\\74 le="Old"]) { h2 { display: none; } }'))).toContainEqual(
      'review: example / example.section / heading: “heading” may set the title its stylesheet selects on: @scope ([ti\\74 le="Old"]).'
    );
    // A name made all of escapes is read in one pass, however many there are, and the rules after it are read too.
    const escapes = '\\74\\72\\61\\6e\\73\\6c'.repeat(12);
    const started = performance.now();
    expect(lines(changed('h2 { color: red; }', `@scope ([data-${escapes}]) { h2 { color: red; } } :global(img[alt="Archived"]) { display: none; }`))).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: :global(img[alt="Archived"]).'
    ]);
    expect(performance.now() - started).toBeLessThan(1000);
    // Escaped brackets open nothing, so thousands are read in one pass; an escape ends at a CRLF as at any space.
    const brackets = '\\['.repeat(20000);
    const opened = performance.now();
    lines(changed('h2 { color: red; }', `@scope ([data-${brackets}]) { h2 { color: red; } }`));
    expect(performance.now() - opened).toBeLessThan(1000);
    expect(lines(changed('h2 { color: red; }', '@scope ([a\\6c\r\nt="Archived"]) { :global(:scope) { display: none; } }'))).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: @scope ([a\\6c\r\nt="Archived"]).'
    ]);
    // An escape no character has reads as the replacement character, and the rules after it are read all the same.
    const escaped = changed('h2 { color: red; }', '@scope ([data-\\ffffff="x"]) { h2 { color: red; } } :global(img[alt="Archived"]) { display: none; }');
    expect(lines(escaped)).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: :global(img[alt="Archived"]).'
    ]);
    // In any namespace, as a rule or an at-rule writes it.
    expect(lines(changed('h2 { color: red; }', '@scope ([*|alt="Archived"]) { :global(:scope) { display: none; } }'))).toEqual([
      'review: example / example.section / image: “image” may set the alt its stylesheet selects on: @scope ([*|alt="Archived"]).'
    ]);
    const scoped = (body: string) => changed('h2 { color: red; }', `@scope ([*|alt="Archived"]) { :global(:scope) { ${body} } }`);
    expect(copySourceDigest(scoped('display: none;'))).not.toBe(copySourceDigest(scoped('color: red;')));
    // An at-rule that selects on words, as `@scope` does.
    expect(lines(changed('h2 { color: red; }', '@scope ([title="Old"]) { h2 { display: none; } }'))).toEqual([
      'review: example / example.section / heading: “heading” may set the title its stylesheet selects on: @scope ([title="Old"]).',
      'review: example / example.section / items.title: “items.title” may set the title its stylesheet selects on: @scope ([title="Old"]).'
    ]);
  });

  it('proves a conflict when the same words newly set an element’s ID or a destination, naming the theme, component, field and use', () => {
    // The same schema and the same words shown: only how the markup uses them has changed.
    expect(lines(changed('<h2>{heading}</h2>', '<h2 id={heading}>{heading}</h2>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the id attribute of <h2>.',
      'review: example / example.section / heading: “heading” at line 10 is inside <h2>, which has an ID.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li><a href={row.title}>Open</a> {row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the href attribute of <a>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li><SoLink link={row.title}>{row.title}</SoLink></li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the link attribute of <SoLink>.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<h2 aria-describedby={heading}>Hi</h2><p>{heading}</p>'))).toContain(
      'conflict: example / example.section / heading: “heading” at line 10 is the aria-describedby attribute of <h2>.'
    );
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{@html heading}</h2>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is used in a HtmlTag inside a Fragment.'
    ]);
    // A window a link opens in, and an ID the runtime's link hands to its own element.
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{heading}</h2><a href="/x" target={heading}>Open</a>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the target attribute of <a>.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{heading}</h2><SoLink link={null} id={heading}>Open</SoLink>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the id attribute of <SoLink>.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{heading}</h2><img alt="" srcset={heading} />'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the srcset attribute of <img>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li><picture><source srcset={row.title} /></picture>{row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the srcset attribute of <source>.'
    ]);
    // A document, a stylesheet or markup of its own, made of the words or with them inside.
    expect(lines(changed('<li>{row.title}</li>', '<li><iframe title="Preview" srcdoc={row.title}></iframe>{row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the srcdoc attribute of <iframe>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li style={row.title}>{row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the style attribute of <li>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li>{@html String(row.title)}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a CallExpression inside a HtmlTag.'
    ]);
    // Attributes spread from an object, and a destination given to a component of the theme's own to hand on.
    expect(lines(changed('<li>{row.title}</li>', '<li {...{ id: row.title }}>{row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a Property inside a ObjectExpression.',
      'review: example / example.section / items.title: “items.title” at line 13 is inside <li>, which is given attributes it spreads.'
    ]);
    // Only the spread object's own keys: a key of an object given to a function in it is that function's.
    expect(
      lines(changed('<li>{row.title}</li>', '<li {...{ title: String({ src: row.title }.src) }}>{row.title}</li>')).filter((l) => l.startsWith('conflict:'))
    ).toEqual([]);
    expect(lines(changed('<li>{row.title}</li>', '<li><SoButton href={row.title}>Open</SoButton> {row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is the href attribute of <SoButton>.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{heading}</h2><video poster={heading}></video>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the poster attribute of <video>.'
    ]);
    // Words worked on before they are raw markup, or part of a path.
    expect(lines(changed('<li>{row.title}</li>', '<li>{@html row.title.trim()}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a MemberExpression inside a CallExpression.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li><a href="/topics/{row.title.trim()}">More</a> {row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a MemberExpression inside a CallExpression.'
    ]);
    // Words passed into a snippet that makes them an attribute's value, or raw markup, there.
    const snippet = (body: string, render: string) =>
      section(SECTION.replace('<section id={so_id}>', `{#snippet part(words)}${body}{/snippet}\n<section id={so_id}>`).replace('<li>{row.title}</li>', `<li>{row.title}</li>${render}`));
    expect(lines(snippet('<a href={words}>More</a>', '{@render part(row.title)}')).filter((l) => l.startsWith('conflict:'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 14 is used in a ExpressionTag inside a Attribute in part() at line 9.'
    ]);
    // A snippet's sink that does not use the parameter given the words is not the words', whatever is on its line.
    expect(lines(snippet('<a href="/about" title={words}>About</a>', '{@render part(row.title)}')).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    const two = section(
      SECTION.replace('<section id={so_id}>', '{#snippet part(words, destination)}<a href={destination} title={words}>About</a>{/snippet}\n<section id={so_id}>').replace(
        '<li>{row.title}</li>',
        "<li>{row.title}</li>{@render part(row.title, '/about')}"
      )
    );
    expect(lines(two).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    // Given the words through something the checker cannot follow, a sink there is reviewed, never taken for them.
    const helped = section(
      two.source!.replace('so_id = undefined } = $props();', 'so_id = undefined } = $props();\n\tconst label = (row) => row.title;').replace(
        "{@render part(row.title, '/about')}",
        "{@render part(label(row), '/about')}"
      )
    );
    expect(lines(helped).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    const swapped = section(two.source!.replace("{@render part(row.title, '/about')}", "{@render part('About', row.title)}"));
    expect(lines(swapped).filter((l) => l.startsWith('conflict:'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 14 is used in a ExpressionTag inside a Attribute in part() at line 9.'
    ]);
    expect(lines(snippet('{@html words}', '{@render part(row.title)}')).filter((l) => l.startsWith('conflict:'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 14 is used in a HtmlTag inside a Fragment in part() at line 9.'
    ]);
    // A destination or an ID made from the words: a path, or an anchor from a heading.
    expect(lines(changed('<li>{row.title}</li>', '<li><a href={`/topics/${row.title}`}>More</a> {row.title}</li>'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 13 is used in a TemplateLiteral inside a ExpressionTag.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<h2 id={heading.toLowerCase()}>{heading}</h2>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is used in a MemberExpression inside a CallExpression.',
      'review: example / example.section / heading: “heading” at line 10 is inside <h2>, which has an ID.'
    ]);
    expect(lines(changed('<h2>{heading}</h2>', '<svelte:element this="h2" id={heading}>Hi</svelte:element>'))).toEqual([
      'conflict: example / example.section / heading: “heading” at line 10 is the id attribute of SvelteElement.'
    ]);
  });

  it('reads a sink or raw markup the field decides where the analysis names nothing, as a presence test may', () => {
    expect(lines(changed('<h2>{heading}</h2>', "<h2>{heading}</h2>\n<a href={has(heading) ? '/guide' : '/help'}>Help</a>"))).toContainEqual(
      'review: example / example.section / heading: “heading” at line 11 decides the value of href there.'
    );
    expect(lines(changed('<h2>{heading}</h2>', "<h2>{heading}</h2>\n<p aria-labelledby={has(heading) ? 'title' : undefined}>Lead</p>"))).toEqual([
      'review: example / example.section / heading: “heading” at line 11 decides the value of aria-labelledby there.'
    ]);
    // Beside the words on one line, the presence test is not taken for them: the words' own use is reviewed, not refused.
    expect(
      lines(changed('<h2>{heading}</h2>', "<h2>{heading}</h2>\n<a href={has(heading) ? '/guide' : '/help'} title={heading.trim()}>Help</a>")).filter((l) =>
        l.startsWith('conflict:')
      )
    ).toEqual([]);
    expect(
      lines(changed('<h2>{heading}</h2>', "<h2>{heading}</h2>\n<a href={has(heading) ? heading.trim() : '/help'}>Help</a>")).filter((l) =>
        l.startsWith('conflict:')
      )
    ).toHaveLength(1);
    // The runtime's test by the name it is imported under, as the analysis takes it; another function named so is not it.
    const aliased = section(
      SECTION.replace("import { has } from '../runtime/util.js';", "import { has as shown } from '../runtime/util.js';")
        .replace(/\bhas\(/g, 'shown(')
        .replace('<h2>{heading}</h2>{/if}', "<h2>{heading}</h2>{/if}\n<a href={shown(heading) ? '/guide' : '/help'} title={heading.trim()}>Help</a>")
    );
    expect(lines(aliased).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    // As the analysis finds it: the instance script's import, whatever the module script imports.
    const twice = section(
      aliased
        .source!.replace('<script>', "<script module>\n\timport { has as present } from '../runtime/util.js';\n</script>\n<script>")
        .replace("href={shown(heading) ? '/guide' : '/help'}", "href={shown(heading) && '/guide'}")
    );
    expect(lines(twice).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    // Imported in the module script alone, which the analysis does not read, the test is still never taken for the words.
    const moduleOnly = section(
      SECTION.replace("\timport { has } from '../runtime/util.js';\n", '')
        .replace('<script>', "<script module>\n\timport { has } from '../runtime/util.js';\n</script>\n<script>")
        .replace('<h2>{heading}</h2>{/if}', "<h2>{heading}</h2>{/if}\n<a href={(has(heading) && '/guide') || '/help'}>Help</a>")
    );
    expect(lines(moduleOnly).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    // The left of `||` is what it passes on: the words there are the destination.
    expect(lines(changed('<h2>{heading}</h2>', "<h2>{heading}</h2>\n<a href={heading || '/help'}>Help</a>")).filter((l) => l.startsWith('conflict:'))).toHaveLength(1);
    // A read whose value is only true or false decides the destination, by whatever predicate, and is never it: alone,
    // and beside the words' own use on its line, which the analysis names.
    const decided = (sink: string) =>
      lines(
        section(
          SECTION.replace('so_id = undefined } = $props();', 'so_id = undefined } = $props();\n\tconst isSet = (value) => !!value;').replace(
            '<h2>{heading}</h2>{/if}',
            `<h2>{heading}</h2>{/if}\n${sink}`
          )
        )
      ).filter((l) => l.startsWith('conflict:'));
    for (const href of ["isSet(heading) ? '/guide' : '/help'", "heading ? '/guide' : '/help'", "'/help?empty=' + !heading", "'/help?sale=' + (heading === 'Sale')", "(heading && '/guide') || '/help'"])
      for (const beside of ['', ' title={heading.trim()}']) expect(decided(`<a href={${href}}${beside}>Help</a>`), href + beside).toEqual([]);
    expect(decided("{@html heading && '<hr>'}")).toEqual([]);
    expect(decided("{@html heading || '<hr>'}")).toHaveLength(1);
    // Its own use there is the analysis's, not read twice.
    expect(lines(changed('<h2>{heading}</h2>', '<h2 id={heading}>{heading}</h2>')).filter((l) => l.includes('decides'))).toEqual([]);
  });

  it('takes no other value for the field by its name: another object’s member, an item named like the field, an editor key', () => {
    // An object of the script's own with a key named like a sink is not an attribute: its words are only shown.
    const credit = section(
      SECTION.replace('so_id = undefined } = $props();', 'so_id = undefined } = $props();\n\tconst credit = $derived({ src: heading });').replace('<h2>{heading}</h2>', '<h2>{credit.src}</h2>')
    );
    expect(lines(credit).filter((l) => l.startsWith('conflict:'))).toEqual([]);
    // `route.heading` is the route's, not the heading.
    expect(lines(changed('<h2>{heading}</h2>', "<h2>{String(heading)}<a href={({ heading: '/about' }).heading}>More</a></h2>"))).toEqual([
      'review: example / example.section / heading: “heading” at line 10 is used in a CallExpression inside a ExpressionTag.'
    ]);
    // An item named as its field, handed whole to a helper that reads the field: the helper's answer.
    const named = section(
      SECTION.replace('so_id = undefined } = $props();', 'so_id = undefined } = $props();\n\tconst destination = (title) => (has(title.title) ? title.link : undefined);').replace(
        '{#each items as row (row.id)}<li>{row.title}</li>{/each}',
        '{#each items as title (title.id)}<li><SoLink link={destination(title)}>{title.title}</SoLink></li>{/each}'
      )
    );
    expect(lines(named)).toEqual([
      'review: example / example.section / items.title: “items.title” at line 7 is read by destination().',
      'review: example / example.section / items.title: “items.title” at line 14: its row is handed on whole, in a CallExpression.'
    ]);
  });

  it('leaves to a review what the analysis cannot prove: a helper’s answer, a component’s own attribute, a control’s words', () => {
    // A helper that reads the title to decide whether the item links: the destination is the item's link, so whether
    // rewording can change it is for someone to read (as Broadsheet's logos.strip does).
    const helper = section(
      SECTION.replace(
        "so_id = undefined } = $props();",
        'so_id = undefined } = $props();\n\tconst destination = (row) => (has(row.title) ? row.link : undefined);'
      ).replace('<li>{row.title}</li>', '<li><SoLink link={destination(row)}>{row.title}</SoLink></li>')
    );
    expect(lines(helper)).toEqual([
      'review: example / example.section / items.title: “items.title” at line 7 is read by destination().',
      'review: example / example.section / items.title: “items.title” at line 14 is the link attribute of <SoLink>.'
    ]);
    // A helper's answer stays a use to review beside the field's own use as an ID on the same line, which is still a
    // conflict, and markup a helper answers with is the helper's, not the field's.
    const mixed = section(
      SECTION.replace(
        'so_id = undefined } = $props();',
        "so_id = undefined } = $props();\n\tconst destination = (row) => (has(row.title) ? row.link : undefined);\n\tconst ornament = (row) => (has(row.title) ? '<hr>' : '');"
      ).replace('<li>{row.title}</li>', '<li id={row.title}>{@html ornament(row)}<SoLink link={destination(row)}>{row.title}</SoLink></li>')
    );
    expect(lines(mixed)).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 15 is the id attribute of <li>.',
      'review: example / example.section / items.title: “items.title” at line 8 is read by ornament().',
      'review: example / example.section / items.title: “items.title” at line 15 is used in a HtmlTag inside a Fragment.',
      'review: example / example.section / items.title: “items.title” at line 7 is read by destination().',
      'review: example / example.section / items.title: “items.title” at line 15 is the link attribute of <SoLink>.',
      'review: example / example.section / items.title: “items.title” at line 15 is inside <li>, which has an ID.'
    ]);
    // A line with the field's own value of the same attribute, or its own raw markup, beside a helper's: the analysis
    // names only the line, so neither can be told apart, and both stay conflicts.
    const sameLine = section(
      mixed.source!.replace(
        '<li id={row.title}>{@html ornament(row)}<SoLink link={destination(row)}>{row.title}</SoLink></li>',
        '<li><a href={row.title}>A</a><a href={destination(row)}>{row.title}</a>{@html row.title}{@html ornament(row)}</li>'
      )
    );
    expect(sameLine.source).not.toBe(mixed.source);
    // A helper given the field itself, not only its item, may answer with the words.
    const given = section(
      mixed.source!.replace("const ornament = (row) => (has(row.title) ? '<hr>' : '');", "const ornament = (row, words) => (has(row.title) ? words : '');").replace(
        '<li id={row.title}>{@html ornament(row)}<SoLink link={destination(row)}>{row.title}</SoLink></li>',
        '<li>{@html\n\t\t\tornament(row, row.title)}{row.title}</li>'
      )
    );
    expect(lines(given).filter((l) => l.includes('HtmlTag'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 16 is used in a HtmlTag inside a Fragment.',
      'conflict: example / example.section / items.title: “items.title” at line 16 is used in a CallExpression inside a HtmlTag.'
    ]);
    // Nor can a use that starts on one line and is named on the next, beside a helper's there, or one a comment
    // dresses as a helper's.
    const nextLine = section(
      mixed.source!.replace(
        '<li id={row.title}>{@html ornament(row)}<SoLink link={destination(row)}>{row.title}</SoLink></li>',
        '<li>{@html\n\t\t\trow.title}{@html ornament(row)}<a href="{row.title}">A</a><a href={destination(row)}>{row.title}</a>{@html /* ornament(row) */ row.title}</li>'
      )
    );
    expect(lines(nextLine).filter((l) => l.startsWith('conflict:'))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 16 is used in a HtmlTag inside a Fragment.',
      'conflict: example / example.section / items.title: “items.title” at line 16 is used in a HtmlTag inside a Fragment.',
      'conflict: example / example.section / items.title: “items.title” at line 16 is the href attribute of <a>.',
      'conflict: example / example.section / items.title: “items.title” at line 16 is the href attribute of <a>.',
      'conflict: example / example.section / items.title: “items.title” at line 16 is used in a HtmlTag inside a Fragment.'
    ]);
    expect(lines(sameLine).filter((l) => / is the href attribute | HtmlTag /.test(l))).toEqual([
      'conflict: example / example.section / items.title: “items.title” at line 15 is the href attribute of <a>.',
      'conflict: example / example.section / items.title: “items.title” at line 15 is the href attribute of <a>.',
      'conflict: example / example.section / items.title: “items.title” at line 15 is used in a HtmlTag inside a Fragment.',
      'conflict: example / example.section / items.title: “items.title” at line 15 is used in a HtmlTag inside a Fragment.'
    ]);
    // An icon's name is the icon's, not an element's ID.
    expect(lines(changed('<h2>{heading}</h2>', '<h2>{heading}</h2><Icon name={heading} />'))).toEqual([
      'review: example / example.section / heading: “heading” at line 10 is the name attribute of <Icon>.'
    ]);
    expect(lines(changed('<li>{row.title}</li>', '<li><button onclick={() => alert(row.title)}>{row.title}</button></li>'))).toEqual([
      'review: example / example.section / items.title: “items.title” at line 13 is used in a CallExpression inside a ArrowFunctionExpression.',
      'review: example / example.section / items.title: “items.title” at line 13 is the words of <button>.'
    ]);
  });

  it('proves a conflict in what no copy editor could hold, whatever the markup shows', () => {
    expect(lines(section(SECTION, ['items.link', 'missing']))).toEqual([
      'conflict: example / example.section / items.link: The “link” field of “items” is link, not text, rich text or a picture.',
      'conflict: example / example.section / missing: “missing” is not one of the component’s properties.'
    ]);
  });

  it('reads a review’s source as the component’s script and markup, and what the analysis reads of its manifest, never its styles', () => {
    const digest = copySourceDigest(section());
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(copySourceDigest(changed('h2 { color: red; }', 'h2 { color: blue; }'))).toBe(digest);
    expect(copySourceDigest(changed('<li>{row.title}</li>', '<li class="x">{row.title}</li>'))).not.toBe(digest);
    expect(copySourceDigest(changed("so_id = undefined } = $props();", "so_id = undefined } = $props();\n\tconst unused = 1;"))).not.toBe(digest);
    // A rule that selects on words a copy field may set (an image's alt text) is read whole: what it does, as well as
    // what it selects. Any other rule is styling.
    const archived = (body: string) => changed('h2 { color: red; }', `h2 { color: red; } li:has(img[alt="Archived"]) { ${body} }`);
    expect(copySourceDigest(archived('color: red;'))).not.toBe(digest);
    expect(copySourceDigest(archived('display: none;'))).not.toBe(copySourceDigest(archived('color: red;')));
    // In the stylesheet's order, which decides which of two rules wins, and in its at-rules, which decide when.
    const two = (a: string, b: string) => changed('h2 { color: red; }', `h2 { color: red; } ${a} ${b}`);
    const hide = 'li[data-label="x"] { display: none; }';
    const show = 'li[data-label="x"] { display: block; }';
    expect(copySourceDigest(two(hide, show))).not.toBe(copySourceDigest(two(show, hide)));
    const media = (query: string) => changed('h2 { color: red; }', `h2 { color: red; } @media ${query} { ${hide} }`);
    expect(copySourceDigest(media('(min-width: 1px)'))).not.toBe(copySourceDigest(media('(min-width: 2px)')));
    // …and in the rules around it, which decide where.
    const nested = (parent: string) => changed('h2 { color: red; }', `h2 { color: red; } ${parent} { li[data-label="x"] { display: none; } }`);
    expect(copySourceDigest(nested('.preview'))).not.toBe(copySourceDigest(nested('.live')));
    const flat = changed('h2 { color: red; }', 'h2 { color: red; } .a, .c .b, .d[data-label="x"] { display: none; }');
    const deep = changed('h2 { color: red; }', 'h2 { color: red; } .a, .c { .b, .d[data-label="x"] { display: none; } }');
    expect(copySourceDigest(flat)).not.toBe(copySourceDigest(deep));
    const scope = (body: string) => changed('h2 { color: red; }', `@scope ([title="Old"]) { h2 { ${body} } }`);
    expect(copySourceDigest(scope('display: none;'))).not.toBe(copySourceDigest(scope('color: red;')));
    // So is any rule on an attribute's value, which a field may set through an expression; a comment is not one.
    const state = (body: string) => changed('h2 { color: red; }', `h2 { color: red; } li[aria-current="page"] { ${body} }`);
    expect(copySourceDigest(state('display: none;'))).not.toBe(copySourceDigest(state('color: red;')));
    expect(copySourceDigest(changed('h2 { color: red; }', 'h2 { color: red; } /* li[data-x="y"] { display: none; } */'))).toBe(digest);
    // The order a manifest lists its properties, or an enum its options, in is not what the analysis reads.
    const reordered = { ...section(), properties: Object.fromEntries(Object.entries(properties).reverse()) } as ComponentDefinition;
    expect(copySourceDigest(reordered)).toBe(digest);
    const options = [
      { value: 'h2', label: 'H2' },
      { value: 'h3', label: 'H3' }
    ];
    const withLevel = (o: typeof options) => ({ ...section(), properties: { ...properties, level: { type: 'enum', label: 'Level', default: 'h2', options: o } } }) as ComponentDefinition;
    expect(copySourceDigest(withLevel([...options].reverse()))).toBe(copySourceDigest(withLevel(options)));
    const level = { ...section(), properties: { ...properties, level: { type: 'enum', label: 'Level', default: 'h2', options: [{ value: 'h2', label: 'H2' }] } } };
    const linked = { ...level, properties: { ...level.properties, level: { ...level.properties.level, options: [{ value: 'a', label: 'Link' }] } } } as ComponentDefinition;
    expect(copySourceDigest(level as ComponentDefinition)).not.toBe(copySourceDigest(linked));
    // A label or a default is not what the analysis reads.
    const relabelled = { ...section(), properties: { ...properties, heading: { ...properties.heading, label: 'Title', default: 'Hello' } } } as ComponentDefinition;
    expect(copySourceDigest(relabelled)).toBe(digest);
  });
});

describe('qualifying a theme for release on its copy', () => {
  /** The section with a use to review: its title shown inside a list that is a landmark. */
  const flagged = changed('<ul>', '<ul role="list">');
  const source = copySourceDigest(flagged);
  const use = 'example / example.section / items.title: “items.title” at line 13 is inside <ul>, which has role.';
  const unread = `${use} Nothing in themes/example/copy-review.json records it as reviewed in the component's source as it is.`;
  /** The first report's unread fields, as the example's would be: its title, in the source it was found in. */
  const firstReport = new Set([pendingKey('example', 'example.section', 'items.title', source)]);
  const problems = (def: ComponentDefinition, review: CopyReview, pending: ReadonlySet<string> = new Set()) =>
    copyReviewProblems(copyReport('example', [def], review, pending));
  const howTo = 'npm run copy-check -- --theme example prints each finding and the entry to record once it is read.';
  /** The flagged section with `from` in its source changed to `to`. */
  const edited = (from: string, to: string) => {
    expect(flagged.source).toContain(from);
    return section(flagged.source!.replace(from, to));
  };

  it('qualifies a section whose copy is only copy, with nothing recorded', () => {
    expect(problems(section(), {})).toEqual([]);
  });

  it('refuses a use to review that nothing records, and takes one reviewed, or pending, in the source as it is', () => {
    expect(problems(flagged, {})).toEqual([unread, howTo]);
    expect(problems(flagged, { 'example.section': { source, reviewed: { 'items.title': 'role="list" keeps the list a list.' } } })).toEqual([]);
    expect(problems(flagged, {}, firstReport)).toEqual([]);
    const report = copyReport('example', [flagged], { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } }, new Set());
    expect(report.reviews).toEqual([expect.objectContaining({ field: 'items.title', standing: 'reviewed', reason: 'A list.' })]);
    expect(report.sources).toEqual({ 'example.section': source });
    expect(copyReport('example', [flagged], {}, firstReport).reviews).toEqual([expect.objectContaining({ field: 'items.title', standing: 'pending' })]);
  });

  it('asks for a review again once the component’s markup changes, but not its styles', () => {
    const reviewed: CopyReview = { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } };
    const restyled = edited('h2 { color: red; }', 'h2 { color: blue; }');
    expect(problems(restyled, reviewed)).toEqual([]);
    expect(problems(restyled, {}, firstReport)).toEqual([]);
    const remarked = edited('<h2>{heading}</h2>', '<h2 class="title">{heading}</h2>');
    expect(problems(remarked, reviewed)).toEqual([
      `${use} The component's source has changed since its copy was recorded in themes/example/copy-review.json: read it again.`,
      howTo
    ]);
    // A pending field leaves the first report once its component changes: it is read, not carried over.
    expect(problems(remarked, {}, firstReport)).toEqual([unread, howTo]);
  });

  it('never lets the first report grow: a field joins it neither by a new declaration nor in a changed source', () => {
    // The heading in a landmark list too, at first not declared: the report found only the title unread.
    const source2 = flagged.source!.replace('<h2>{heading}</h2>', '<ul role="list"><li>{heading}</li></ul>');
    const before = section(source2, ['items.title']);
    const found = new Set([pendingKey('example', 'example.section', 'items.title', copySourceDigest(before))]);
    expect(problems(before, {}, found)).toEqual([]);
    // Declaring the heading changes nothing the review reads of the source, and its use is unread all the same.
    const declared = section(source2, ['heading', 'items.title']);
    expect(copySourceDigest(declared)).toBe(copySourceDigest(before));
    expect(copyReport('example', [declared], {}, found).reviews.map((r) => `${r.field} ${r.standing}`)).toEqual(['heading unrecorded', 'items.title pending']);
    // A key is one field's, in the source it was found in: no other field, theme, component or source matches it.
    const key = pendingKey('example', 'example.section', 'items.title', source);
    expect(key).toMatch(/^[0-9a-f]{16}$/);
    const others = [
      pendingKey('example', 'example.section', 'heading', source),
      pendingKey('other', 'example.section', 'items.title', source),
      pendingKey('example', 'example.other', 'items.title', source),
      pendingKey('example', 'example.section', 'items.title', copySourceDigest(section()))
    ];
    expect(new Set([key, ...others]).size).toBe(5);
  });

  it('holds the first report frozen, pinned by its digest', () => {
    expect(firstReportDigest(FIRST_REPORT), 'shared/copy-first-report.json is frozen: it is never added to, or written again.').toBe(FIRST_REPORT_SHA256);
    expect(FIRST_REPORT).toHaveLength(2564);
    for (const key of FIRST_REPORT) expect(key).toMatch(/^[0-9a-f]{16}$/);
    // Any other list, a key added or one replaced, is not the report: its digest is another, so none of it holds.
    expect(firstReportDigest([...FIRST_REPORT, '0123456789abcdef'])).not.toBe(FIRST_REPORT_SHA256);
    expect(firstReportDigest(['0123456789abcdef', ...FIRST_REPORT.slice(1)])).not.toBe(FIRST_REPORT_SHA256);
    expect(firstReportDigest([...FIRST_REPORT].reverse())).toBe(FIRST_REPORT_SHA256);
    expect(PENDING).toEqual(new Set(FIRST_REPORT));
  });

  it('refuses a conflict however it is recorded', () => {
    const id = edited('<h2>{heading}</h2>', '<h2 id={heading}>Hi</h2><p>{heading}</p>');
    const digest = copySourceDigest(id);
    expect(problems(id, { 'example.section': { source: digest, reviewed: { heading: 'Read.', 'items.title': 'Read.' } } }, new Set([pendingKey('example', 'example.section', 'heading', digest)]))).toEqual([
      'example / example.section / heading: “heading” at line 10 is the id attribute of <h2>. A copy field never does this: take it out of copyFields, or change the markup.',
      // A conflict is never a use to review, so a review recorded for it covers nothing.
      'example / example.section / heading: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
  });

  it('refuses a review that covers nothing left to review, so it cannot cover a later use unread', () => {
    expect(problems(flagged, { 'example.section': { source, reviewed: { 'items.title': 'A list.', heading: 'Words.' } } })).toEqual([
      'example / example.section / heading: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
    expect(problems(section(), { 'example.gone': { source, reviewed: { heading: 'Read.' } } })).toEqual([
      'example / example.gone: recorded in themes/example/copy-review.json, but the theme has no such component.',
      howTo
    ]);
    // Nor one recorded in an earlier source, which would otherwise come back with it.
    expect(problems(flagged, { 'example.section': { source: copySourceDigest(section()), reviewed: { 'items.title': 'A list.', heading: 'Words.' } } })).toEqual([
      `${use} The component's source has changed since its copy was recorded in themes/example/copy-review.json: read it again.`,
      'example / example.section / heading: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
    // Nor a review of a component with nothing to review at all, which would cover its next source unread.
    expect(problems(section(), { 'example.section': { source: copySourceDigest(section()), reviewed: { 'items.title': 'A list.' } } })).toEqual([
      'example / example.section / items.title: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
    // Nor a review of a field the component no longer declares as copy.
    const undeclared = section(flagged.source, ['heading', 'body', 'image']);
    expect(problems(undeclared, { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } })).toEqual([
      'example / example.section / items.title: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
  });

  it('takes a review in the source as it is over the first report, and lets neither waive raw markup', () => {
    const both = copyReport('example', [flagged], { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } }, firstReport);
    expect(both.reviews).toEqual([expect.objectContaining({ field: 'items.title', standing: 'reviewed', reason: 'A list.' })]);
    // The example's key is not the first report's: read against the real one, the same use is unread.
    expect(copyReport('example', [flagged], {}).reviews).toEqual([expect.objectContaining({ field: 'items.title', standing: 'unrecorded' })]);
    const raw = edited('<li>{row.title}</li>', '<li>{@html row.title}</li>');
    const rawSource = copySourceDigest(raw);
    expect(
      problems(raw, { 'example.section': { source: rawSource, reviewed: { 'items.title': 'Read.' } } }, new Set([pendingKey('example', 'example.section', 'items.title', rawSource)]))
    ).toEqual([
      'example / example.section / items.title: “items.title” at line 13 is used in a HtmlTag inside a Fragment. A copy field never does this: take it out of copyFields, or change the markup.',
      'example / example.section / items.title: recorded in themes/example/copy-review.json, but nothing in it is left to review: take it out.',
      howTo
    ]);
  });

  it('holds a first-report key to the one source it was found in, and to that source again only as it was', () => {
    expect(copyReport('example', [flagged], {}, firstReport).reviews).toEqual([expect.objectContaining({ standing: 'pending' })]);
    const remarked = edited('<h2>{heading}</h2>', '<h2 class="title">{heading}</h2>');
    expect(copyReport('example', [remarked], {}, firstReport).reviews).toEqual([expect.objectContaining({ standing: 'unrecorded' })]);
    // The very source it was found in, back again, is what the report read: the same field, the same uses.
    const back = section(remarked.source!.replace('<h2 class="title">{heading}</h2>', '<h2>{heading}</h2>'));
    expect(copySourceDigest(back)).toBe(source);
    expect(copyReport('example', [back], {}, firstReport).reviews).toEqual([expect.objectContaining({ standing: 'pending' })]);
  });

  it('offers the entry to record with a reason to write for each use read again, never the one given for another source', () => {
    const remarked = edited('<h2>{heading}</h2>', '<h2 class="title">{heading}</h2>');
    const withHandler = section(remarked.source!.replace('<li>{row.title}</li>', '<li><button onclick={() => alert(row.title)}>{row.title}</button></li>'));
    const report = copyReport('example', [withHandler], { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } }, new Set());
    expect(report.reviews.every((r) => r.standing === 'changed')).toBe(true);
    expect(entryToRecord(report, 'example.section')).toEqual({
      entry: { source: copySourceDigest(withHandler), reviewed: { 'items.title': '' } },
      before: { 'items.title': 'A list.' }
    });
    // Each field read again is in it, not only the first.
    const two = section(withHandler.source!.replace('<h2 class="title">{heading}</h2>', '<ul role="list"><li>{heading}</li></ul>'));
    const twoReport = copyReport('example', [two], { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } }, new Set());
    expect(entryToRecord(twoReport, 'example.section')).toEqual({
      entry: { source: copySourceDigest(two), reviewed: { heading: '', 'items.title': '' } },
      before: { 'items.title': 'A list.' }
    });
    // A review that holds is kept beside a field not yet read, which starts empty, never with its neighbour's reason.
    const mixedEntry = section(flagged.source!.replace('<h2>{heading}</h2>', '<ul role="list"><li>{heading}</li></ul>'));
    const mixedSource = copySourceDigest(mixedEntry);
    const mixedReport = copyReport('example', [mixedEntry], { 'example.section': { source: mixedSource, reviewed: { 'items.title': 'A list.' } } }, new Set());
    expect(entryToRecord(mixedReport, 'example.section')).toEqual({ entry: { source: mixedSource, reviewed: { heading: '', 'items.title': 'A list.' } }, before: {} });
    // Nor another component's reason for a field of the same name.
    const other = { ...flagged, componentId: 'example.other' } as ComponentDefinition;
    const twoComponents = copyReport('example', [flagged, other], { 'example.other': { source, reviewed: { 'items.title': 'The other list.' } } }, new Set());
    expect(entryToRecord(twoComponents, 'example.section')).toEqual({ entry: { source, reviewed: { 'items.title': '' } }, before: {} });
    // A review that holds is kept; a pending field needs no entry; a new one is to write.
    const kept = copyReport('example', [flagged], { 'example.section': { source, reviewed: { 'items.title': 'A list.' } } }, new Set());
    expect(entryToRecord(kept, 'example.section')).toEqual({ entry: { source, reviewed: { 'items.title': 'A list.' } }, before: {} });
    expect(entryToRecord(copyReport('example', [flagged], {}, firstReport), 'example.section')).toEqual({ entry: { source, reviewed: {} }, before: {} });
    expect(entryToRecord(copyReport('example', [flagged], {}, new Set()), 'example.section')).toEqual({ entry: { source, reviewed: { 'items.title': '' } }, before: {} });
  });

  it('reads a theme’s record only as committed, in exactly its shape', () => {
    const where = 'themes/example/copy-review.json';
    expect(() => parseCopyReview([], where)).toThrow(/must be an object of component IDs/);
    expect(() => parseCopyReview({ a: { source: 'x', reviewed: { f: 'Read.' } } }, where)).toThrow(/a has no source/);
    expect(() => parseCopyReview({ a: { source, reviewed: { f: ' ' } } }, where)).toThrow(/a records f as reviewed without saying why/);
    expect(() => parseCopyReview({ a: { source, reviewed: { f: 'Read.', g: '' } } }, where)).toThrow(/a records g as reviewed without saying why/);
    expect(() => parseCopyReview({ a: { source, reviewed: { f: null } } }, where)).toThrow(/a records f as reviewed without saying why/);
    expect(() => parseCopyReview({ a: { source, reviewed: {} } }, where)).toThrow(/a records no field as reviewed/);
    expect(() => parseCopyReview({ a: { source } }, where)).toThrow(/a records no field as reviewed/);
    // The first report's fields are frozen in shared/copy-first-report.json, never added here.
    expect(() => parseCopyReview({ a: { source, reviewed: { f: 'Read.' }, pending: ['g'] } }, where)).toThrow(/a has “pending”/);
    expect(() => parseCopyReview({ a: { source, reviewed: { f: 'Read.' }, note: 'x' } }, where)).toThrow(/a has “note”/);
    expect(parseCopyReview({ a: { source, reviewed: { f: 'Read.' } } }, where)).toEqual({ a: { source, reviewed: { f: 'Read.' } } });
    const dir = mkdtempSync(join(tmpdir(), 'so-copy-review-'));
    dirs.push(dir);
    expect(readCopyReview('example', dir)).toEqual({});
    mkdirSync(join(dir, 'themes/example'), { recursive: true });
    writeFileSync(join(dir, copyReviewFile('example')), JSON.stringify({ a: { source, reviewed: { f: 'Read.' } } }));
    expect(readCopyReview('example', dir)).toEqual({ a: { source, reviewed: { f: 'Read.' } } });
    writeFileSync(join(dir, copyReviewFile('example')), '{');
    expect(() => readCopyReview('example', dir)).toThrow(/themes\/example\/copy-review\.json is not JSON/);
    rmSync(join(dir, copyReviewFile('example')));
    writeFileSync(join(dir, 'elsewhere.json'), '{}');
    symlinkSync(join(dir, 'elsewhere.json'), join(dir, copyReviewFile('example')));
    expect(() => readCopyReview('example', dir)).toThrow('themes/example/copy-review.json must be a plain file.');
  });

  it('finds Foundation’s FAQ newly giving a question’s words as its ID, in the theme’s own Svelte', () => {
    const { pack } = packOf(FOUNDATION_PACK, root);
    const faq = pack.components.find((c) => c.componentId === 'faq.list')!;
    const review = readCopyReview('foundation', root);
    expect(copyFindings('foundation', [faq])).toEqual([]);
    const shown = "class={['faq__question', so_o?.question, so_oi?.[item.id]?.question]}>{item.question}</span>";
    expect(faq.source).toContain(shown);
    const named = { ...faq, source: faq.source!.replace(shown, shown.replace('class=', 'id={item.question} class=')) };
    const problems = copyReviewProblems(copyReport('foundation', pack.components.map((c) => (c === faq ? named : c)), review));
    expect(problems.filter((p) => p.startsWith('foundation / faq.list /'))).toEqual([
      expect.stringMatching(/^foundation \/ faq\.list \/ items\.question: “items\.question” at line \d+ is the id attribute of <span>\. A copy field never does this/),
      expect.stringMatching(/^foundation \/ faq\.list \/ items\.question: “items\.question” at line \d+ is inside <span>, which has an ID\. Nothing in themes\/foundation\/copy-review\.json/)
    ]);
  });
});

describe('every published theme', () => {
  const reports = new Map<string, CopyReport>();
  const reportOf = (theme: (typeof PUBLISHED_THEMES)[number]) => {
    if (!reports.has(theme.id)) reports.set(theme.id, copyReport(theme.id, packOf(theme, root).pack.components, readCopyReview(theme.id, root)));
    return reports.get(theme.id)!;
  };

  it.each(PUBLISHED_THEMES.map((t) => [t.id, t] as const))('%s declares as copy only what its components show as copy, or what is recorded as read', (_, theme) => {
    expect(copyReviewProblems(reportOf(theme))).toEqual([]);
  });
});
