/**
 * Collection layouts for the Little Oaks Early Learning kit (docs/CONTENT.md).
 *
 * - `preschool-age-group` (entry): one age group's page. Its room with the age range and an Arrange a visit action, then a few
 *   steps along the wall (coats and things on pegs, or a project pinned up), the group's own text, the practical
 *   information, the neighbouring groups (younger, then older) and the visit again. Every part reads the entry (`{ $entry: field }`),
 *   so an entry with no picture, no highlights or no practical rows still makes a clear page.
 * - `preschool-age-groups` (archive): the index at /age-groups/, each group under an acorn, a sapling or an oak,
 *   in its own order, with its room's picture, range, name, sentence and link, then a note and the visit action.
 */
import { tok } from '@catalogue/dsl';
import { collectionLayout, collectionLink, pageLink } from '@catalogue/content-dsl';
import { connectLists } from '../connections';
import type { CollectionLayout } from '@catalogue/content';
import { backBar, entryBody, entryListPanel, entryNeighbours } from './dated';

const NO_LINK = { type: 'none', target: '' } as const;

export const PRESCHOOL_AGE_GROUP_LAYOUT = collectionLayout(
  {
    id: 'preschool-age-group',
    name: 'Age group',
    description: 'An age group page: its own room’s picture with its range and name, in the composition the group chooses, a morning or a thing done step by step along the wall, the text beside what every day has, the practical information, the other groups and a visit.',
    tags: ['preschool', 'daycare', 'age group', 'nursery', 'room'],
    target: 'entry',
    kind: 'structured'
  },
  (b) => {
    /** The group's opening, its own room first: one composition for each `field.opening`. */
    const opening = (key: string, layout: string): string =>
      b.el(`opening-${key}`, 'div', { name: 'Opening', when: { ref: { $entry: 'field.opening' }, eq: key } as never }, [
        b.place(
          'hero.split',
          {
            eyebrow: { $entry: 'field.ageRange' },
            heading: { $entry: 'title' },
            lead: { $entry: 'excerpt' },
            primaryLabel: 'Arrange a visit',
            primaryLink: pageLink('contact'),
            secondaryLabel: '',
            secondaryLink: NO_LINK,
            dateLabel: '',
            dateDay: '',
            dateTime: '',
            facts: [],
            note: '',
            image: { $entry: 'featuredImage' }
          },
          { id: `hero-${key}`, variant: { layout, size: 'page' } }
        )
      ]);
    const highlights = entryListPanel(b, {
      key: 'highlights',
      heading: 'Every day there is',
      field: 'field.highlights',
      row: [b.text('highlight', 'p', { $item: 'text' }, { name: 'Highlight', styles: { fontWeight: 650 } })]
    });
    const practical = b.place(
      'info.panel',
      {
        eyebrow: '',
        heading: 'Practical information',
        lead: 'Fees and group sizes are explained in full at a visit.',
        items: { $entry: 'field.practical' },
        actionLabel: 'Settling in and what to bring',
        actionLink: pageLink('settling-in')
      },
      { variant: { tone: 'muted' } }
    );
    // What this group in particular wants to show: the parts of a morning, or a thing done step by step.
    const morning = b.el('morning', 'div', { name: 'Morning', when: { $entry: 'field.moments' } as never }, [
      b.place('content.schedule', { eyebrow: '', heading: { $entry: 'field.storyHeading' }, lead: '', items: { $entry: 'field.moments' }, actionLabel: 'See the whole day', actionLink: pageLink('typical-day') }, { variant: { tone: 'inverse' } })
    ]);
    // What is on the child's peg at each point, or a project pinned up as it grows where the room opens to the page's edge.
    const stepsIn = (id: string, variant: Record<string, string>): string =>
      b.place('content.wall', { eyebrow: '', heading: { $entry: 'field.storyHeading' }, headingLevel: 'h2', lead: '', items: { $entry: 'field.steps' }, actionLabel: 'See the whole day', actionLink: pageLink('typical-day') }, { id, variant });
    const EDGE = { ref: { $entry: 'field.opening' }, eq: 'edge' } as never;
    const steps = b.el('steps', 'div', { name: 'Step by step', when: { $entry: 'field.steps' } as never }, [
      b.el('steps-down', 'div', { name: 'On pegs', unless: EDGE }, [stepsIn('steps-beside', { arrangement: 'pegs' })]),
      b.el('steps-across', 'div', { name: 'Pinned up', when: EDGE }, [stepsIn('steps-row', { arrangement: 'pinned', tone: 'inverse' })])
    ]);
    const visit = b.place(
      'cta.banner',
      { eyebrow: '', heading: 'Come and see the room', lead: 'Meet the adults who work in it, and bring your child along.', primaryLabel: 'Arrange a visit', primaryLink: pageLink('contact') },
      { variant: { layout: 'band' } }
    );
    // The neighbouring groups as two ruled cards, youngest to oldest (the kit dates the youngest group newest).
    const nav = entryNeighbours(b, { newer: 'Younger group', older: 'Older group' }, false, 'content', true);
    return [backBar(b, 'All age groups', collectionLink('age-groups')), opening('start', 'media-start'), opening('wide', 'wide'), opening('edge', 'aside'), morning, steps, entryBody(b, undefined, highlights), practical, nav, visit];
  }
);

export const PRESCHOOL_AGE_GROUPS_LAYOUT = collectionLayout(
  {
    id: 'preschool-age-groups',
    name: 'Age groups index',
    description: 'The age groups index: the groups in order under an acorn, a sapling and an oak on one line of ground, each with its picture, range, name, a sentence and a link, then a note and an Arrange a visit action.',
    tags: ['preschool', 'daycare', 'age group', 'nursery', 'index'],
    target: 'archive',
    kind: 'structured'
  },
  (b) => {
    // The groups in their order, each under its stage of the tree, read from the collection: the last is always the oak.
    const groups = b.place(
      'routes.growing',
      { eyebrow: '', heading: '', headingLevel: 'h2', lead: 'Children move up when they are ready, with visits to the next room first.' },
      { id: 'groups' }
    );
    connectLists(b, groups, {
      items: {
        query: { collectionId: 'age-groups', sort: [{ field: 'field.order', direction: 'asc' }], limit: 6 },
        fields: { label: 'field.ageRange', title: 'title', description: 'excerpt', image: 'featuredImage', linkLabel: 'field.routeLabel', link: 'entryLink' },
        empty: 'The groups are being arranged. Phone or email us to ask about a place.'
      }
    });
    const note = b.place(
      'cta.banner',
      {
        eyebrow: '',
        heading: 'Not sure which group fits?',
        lead: 'Age ranges can overlap. Tell us your child’s age when you arrange a visit and we will talk it through with you.',
        primaryLabel: 'Arrange a visit',
        primaryLink: pageLink('contact'),
        secondaryLabel: 'Your first few days',
        secondaryLink: pageLink('settling-in')
      },
      { variant: { layout: 'band' } }
    );
    return [groups, note];
  }
);

export const PRESCHOOL_DAYCARE_COLLECTION_LAYOUTS: CollectionLayout[] = [PRESCHOOL_AGE_GROUP_LAYOUT, PRESCHOOL_AGE_GROUPS_LAYOUT];
