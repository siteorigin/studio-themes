/**
 * What each kit offers, kept once as a collection: a directory row on Home or a directory page and the entry's own
 * page read the same entry, so one edit reaches both (BRIEF: Journeys and content). Two kinds, each read by its entry
 * layout in collections/index.ts:
 *
 * - services (a trade, a repair, an item for hire): a short note, a deciding fact, a photograph, a price, and the next step;
 * - courses (a class or a course): level, when, where, how long, the fee, who teaches it, and the next step.
 *
 * Entries have pages of their own under the directory page's address and no index of their own: the directory page
 * is the index, and an entry's breadcrumb leads back to it. Courses follow their start times. Other lists keep collection order.
 */
import type { KitCollection } from '@catalogue/content';
import type { ContentBuilder } from '@catalogue/content-dsl';
import type { LinkValue, ListConnection } from '@shared/types';

export const HIRE_INSET = 'clamp(3rem, 6vw, 6rem)';
// Allow more space below the stepped edge than below a photograph that fills the frame.
export const HIRE_AFTER_STEP = { base: 'clamp(4rem, 8vw, 8rem)', phone: '3rem' };
// Centre a text-only hire opening between the header rule and the top step.
export const HIRE_TEXT_INTRO = {
  container: {
    base: {
      minHeight: 'clamp(18rem, 28vw, 27rem)', paddingBlockStart: HIRE_INSET,
      paddingBlockEnd: `calc(${HIRE_INSET} + min(6vw, 6rem))`
    },
    phone: { minHeight: 'auto', paddingBlockStart: '2rem', paddingBlockEnd: 'calc(2rem + min(6vw, 6rem))' }
  }
};

const NO_LINK: LinkValue = { type: 'none', target: '' };
const text = (label: string, description: string) => ({ type: 'string', label, default: '', description });
const next = {
  carry: { type: 'boolean', label: 'Pass the title to the form', default: true, description: 'Pre-fill the inquiry with this name. Turn off for links to other pages.' },
  next: { type: 'link', label: 'Next step', default: NO_LINK, description: 'Where its page sends a visitor who wants it: a quote, a date or a place. Leave it empty and the page has no button.' },
  nextLabel: text('Next step’s words', 'The button’s words, such as “Ask about a binding”.')
};

const pictureFit = {
  type: 'enum', label: 'Picture crop', default: 'auto',
  description: 'Choose Show whole picture for a group near either edge. Check the crop on phone and desktop.',
  options: [
    { value: 'auto', label: 'Automatic' },
    { value: 'contain', label: 'Show whole picture' },
    { value: 'cover', label: 'Fill the frame' }
  ]
};

const BASIC_FIELDS = {
  note: text('Short note', 'A few words under its name in the directory and over it on its page, such as “Up to 200 guests”. The row’s explanation beside the name is the entry’s Excerpt (Cards and lists → Excerpt); while it has none, this note takes that place.'),
  fact: text('Practical fact', 'A useful size, format or turnaround shown alongside the offer.'),
  price: text('Price', 'What it costs, or how it is priced, in bold under its name on its page, such as “From $65 a copy”.'),
  ...next
};

export const SERVICE_FIELDS = {
  ...BASIC_FIELDS,
  pictureFit,
  comparison: text('First detail', 'A label for an optional fact before the description, such as “Included”.'),
  option: text('Explanation', 'A short explanation beside the first detail. Leave empty for a single section.'),
  bodyTitle: text('Section heading', 'Introduce the details under the offer. Leave blank for a single paragraph.'),
  otherLabel: text('Second route’s words', 'Optional. For a service with a second destination, name that action.'),
  otherLink: { type: 'link', label: 'Second route', default: NO_LINK, description: 'For example, a page describing the rates.' }
};

// A work page can be just an image and its story. Price lines belong to the work, never to a separate page.
const WORK_FIELDS = {
  note: text('Short note', 'A few words under the name in the directory, such as “Posters to A0”. If the entry has no excerpt, the note takes its place.'),
  fact: text('Practical fact', 'A size or minimum order for the directory. The first price also uses this when its quantity is blank.'),
  quantity: text('Quantity or size', 'What the first price covers, such as “25 copies”. Leave blank if the practical fact already says it.'),
  price: text('Price', 'The price for that quantity, such as “From $9 each”. Leave prices blank for a portfolio.'),
  secondQuantity: text('Second quantity or size', 'Shown beside the second price, such as “100 copies”.'),
  secondPrice: text('Second price', 'The price for the second quantity. Leave blank to omit this option.'),
  thirdQuantity: text('Third quantity or size', 'Shown beside the third price, such as “500 copies”.'),
  thirdPrice: text('Third price', 'The price for the third quantity. Leave blank to omit this option.'),
  basis: text('Price basis', 'Describe the specification these prices cover and what costs extra.'),
  ...next
};

export const COURSE_FIELDS = {
  pictureFit,
  showOnHome: { type: 'boolean', label: 'Show on Home', default: false, description: 'Feature this course on Home. The Courses page lists every published course.' },
  level: text('Prerequisites', 'Skills needed, or “No experience needed”. In Cards and lists → Excerpt, describe what you make and the materials included.'),
  when: { type: 'date', time: true, label: 'When', description: 'Check the tutor and room are free for the whole session. Home, Courses and tutor pages list the earliest start first. Check the new order after a move.' },
  place: text('Where', 'The room or meeting point.'),
  duration: text('How long', 'Such as “3 hours”.'),
  fee: text('Fee', 'The full session fee, shown on the course page and in the timetable.'),
  feeNote: text('What the fee covers', 'Shown beside the fee on the course page, such as “including materials”.'),
  tutor: { type: 'reference', collection: 'tutors', label: 'Tutor', description: 'Choose a tutor. This course also appears on their page.' },
  sheet: { ...text('Take-home sheet', 'Practice notes shown on this course and saved as a text file. Leave blank to omit the sheet.'), multiline: true },
  ...next
};

type Entry = Omit<KitCollection['entries'][number], 'publishedAt'>;

/** A collection of services or courses whose entries have pages under `route` and no index of their own. */
export function offerCollection(o: {
  key: string;
  name: string;
  singularName: string;
  route: string;
  kind: 'service' | 'work' | 'course';
  description: string;
  entries: Entry[];
}): KitCollection {
  return {
    key: o.key,
    settings: {
      name: o.name,
      singularName: o.singularName,
      route: o.route,
      kind: 'structured',
      description: o.description,
      fields: o.kind === 'work' ? WORK_FIELDS : o.kind === 'service' ? SERVICE_FIELDS : COURSE_FIELDS,
      pages: { detail: true, archive: false }
    } as KitCollection['settings'],
    entryLayout: o.kind,
    inMenu: false,
    // A collection's own order is newest first, so the first entry is dated last: the directory lists them as authored.
    entries: o.entries.map((e, i) => ({ ...e, publishedAt: `2026-11-${String(28 - i).padStart(2, '0')}` }))
  } as KitCollection;
}

/**
 * Connect a placed list to a collection's published entries, in collection order unless a field sets the sequence. The section keeps its
 * authored rows for previews and for the day it is disconnected. `empty` is what the list says with no entry
 * published (BRIEF: empty states): one line naming the kit's own page or channel to ask through, since each kit's is
 * different.
 */
export function connectList(b: ContentBuilder, id: string, collectionId: string, fields: ListConnection['fields'], o: { prop?: string; where?: ListConnection['query']['where']; limit?: number; sortBy?: string; empty: string }): string {
  const node = b.nodes[id];
  if (node?.kind !== 'instance') throw new Error(`Expected a placed section at ${id}`);
  const query = { collectionId, ...(o.where ? { where: o.where } : {}), sort: [{ field: o.sortBy ?? 'entryOrder', direction: 'asc' as const }], ...(o.limit ? { limit: o.limit } : {}) };
  node.listSources = { ...node.listSources, [o.prop ?? 'items']: { query, fields, empty: o.empty } };
  return id;
}

/** A directory row read from a service entry: its name is the link to its page. */
export const SERVICE_ROW = { title: 'title', note: 'field.note', fact: 'field.fact', description: 'excerpt', link: 'entryLink' };

/**
 * A price menu's item read from a service entry: its note is the menu's group, its name the link to its page, and its
 * fact (how long the job takes) a label beside the price, so each job's time is said once, by the job.
 */
export const MENU_ROW = { category: 'field.note', name: 'title', price: 'field.price', description: 'excerpt', tags: 'field.fact', actionLink: 'entryLink' };

/** The date and prerequisites stay visible together. */
export const TIMETABLE_ROW = { title: 'title', fact: 'field.when', note: 'field.level', duration: 'field.duration', fee: 'field.fee', image: 'featuredImage', description: 'excerpt', link: 'entryLink' };
