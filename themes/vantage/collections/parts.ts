/** Small parts Vantage's collection layouts share. */
import type { ContentBuilder } from '@catalogue/content-dsl';
import { tok } from '@catalogue/dsl';

/** A link that fills a 44px tap target (WCAG 2.5.5), its words centred in it, however short its text. */
export const TAP_TARGET = 'display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; max-width: 100%; overflow-wrap: anywhere';

/** The generator limits a paragraph to 56ch, about 42rem in the article's 19px Inter. */
export const ARTICLE_WIDTH = '42rem';

function articleLink(b: ContentBuilder, id: string, field: 'prevEntry' | 'nextEntry') {
  const next = field === 'nextEntry';
  const direction = next ? 'Next' : 'Previous';
  return b.el(id, 'div', {
    name: direction + ' article', link: { $entry: field }, when: { $entry: field },
    ariaLabel: { $entry: `${field}.label` },
    styles: {
      base: {
        layout: 'stack', gap: tok('space.xs'), minHeight: '44px',
        customCss: `flex: 1 1 0; min-width: 0; overflow-wrap: anywhere; text-align: ${next ? 'end' : 'start'}`
      },
      phone: { customCss: 'flex-basis: 100%; text-align: start' }
    }
  }, [
    b.text(id + '-direction', 'span', direction, { name: 'Direction', styles: { textStyle: tok('text.eyebrow'), color: tok('color.muted') } }),
    b.text(id + '-title', 'span', { $entry: `${field}.title` }, {
      name: 'Article title', styles: { textStyle: tok('text.h3'), customCss: 'font-size: 1.25rem; text-wrap: balance' }
    })
  ]);
}

/** Match the reading column. A single link keeps its side, even at the end of the collection. */
export function neighbours(b: ContentBuilder, wide = false): string {
  const link = (id: string, field: 'prevEntry' | 'nextEntry', name: string) => {
    if (!wide) return articleLink(b, id, field);
    return b.link(id, { $entry: field }, { $entry: `${field}.label` }, 'link', {
      name,
      when: { $entry: field },
      styles: {
        base: { customCss: `${TAP_TARGET}; align-items: start; text-wrap: balance; flex: 1 1 0${field === 'nextEntry' ? '; margin-inline-start: auto; justify-content: end; text-align: end' : ''}` },
        phone: { customCss: `${TAP_TARGET}; flex-basis: 100%; justify-content: start; text-align: start` }
      }
    });
  };
  return b.el('more', 'nav', {
    name: 'Previous and next',
    ariaLabel: { $entry: 'entryNavLabel' },
    collapseEmpty: true,
    styles: { base: { paddingBlockEnd: tok('space.xl'), paddingInline: tok('container.gutter') } }
  }, [
    b.el('more-measure', 'div', { name: 'Content width', collapseEmpty: true, styles: { base: { width: 'fill', maxWidth: tok('container.content'), marginInline: 'auto' } } }, [
      b.el('more-row', 'div', {
        name: 'Links',
        collapseEmpty: true,
        styles: { base: {
          layout: 'row', wrap: true, width: 'fill', marginInline: 'auto', maxWidth: wide ? tok('container.content') : ARTICLE_WIDTH,
          columnGap: tok('space.lg'), rowGap: tok(wide ? 'space.xs' : 'space.lg'), paddingBlockStart: tok(wide ? 'space.sm' : 'space.xl'), borderBlockStart: tok('border.default')
        } }
      }, [link('prev', 'prevEntry', 'Previous entry'), link('next', 'nextEntry', 'Next entry')])
    ])
  ]);
}

/** The entries the index page lists, one after another: `children` draws each through `{ $item: field }`. */
export function archiveLoop(b: ContentBuilder, id: string, name: string, children: string[]): string {
  (b.nodes as Record<string, unknown>)[id] = { id, kind: 'repeat', name, list: { $archive: true }, children };
  return id;
}
