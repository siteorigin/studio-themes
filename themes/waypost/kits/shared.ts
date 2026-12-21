/**
 * What Waypost's five site kits share: the fields every listing collection (rooms, tours, properties, homes) records,
 * the way a card list on a page is connected to one of them, and the entry shapes the sample content is written in.
 *
 * A listing's cards read these fields, so a kit's own words live in the entries, and every card, entry page and
 * collection layout below reads the same names:
 *   kicker, fact1..fact4, price, priceNote, status  one line each, shown on the card; the facts are values only, in
 *                                                   the same order in every entry
 *   factLabel1..factLabel4                          what the collection calls each fact (Length, Bedrooms), for a card
 *                                                   list that sets no labels of its own
 *   statusKind                                      what the status means: open, pending, closed or a stage
 *   facts                                           the entry page's fact band (label and value rows)
 *   particulars                                     the entry page's practical sheet: rows (a label and an optional
 *                                                   detail) under group names, such as In the room or Included
 *   gallery                                         the entry's pictures
 */
import type { KitCollection } from '@catalogue/content';
import type { ContentBuilder } from '@catalogue/content-dsl';
import { sampleRef } from '@catalogue/content-dsl';

type Fields = KitCollection['settings']['fields'];
type Entry = KitCollection['entries'][number];

const text = (label: string, extra: Record<string, unknown> = {}) => ({ type: 'string', label, default: '', ...extra });

/**
 * A list of pictures with captions. It is a list field rather than a gallery field because a gallery photo must have a
 * picture, so an entry made without the sample pictures would be refused; a list row may hold none and is simply left out.
 */
export const pictureList = (label: string) => ({
  type: 'list',
  label,
  itemLabel: 'Picture',
  titleField: 'caption',
  fields: { image: { type: 'image', label: 'Picture', default: { assetId: null, alt: '' } }, caption: text('Caption'), description: text('Description', { description: 'Optional. What the picture shows, in words, for a plan or a drawing.' }) },
  default: [],
  max: 24
});

/**
 * Floorplans: a list of pictures whose rows also carry the area each drawing shows, a file of its own to download where
 * the owner has one, and the reference enlarged details name it by. Every kit's plans have both, so either layout that shows plans reads any kit's. A detail finds its drawing by that reference, never by its place in the list,
 * so moving or removing a plan leaves every other plan's details where they were.
 */
export const planList = (label: string) => {
  const list = pictureList(label);
  return {
    ...list,
    itemLabel: 'Plan',
    fields: {
      ...list.fields,
      caption: text('Name', { description: 'The plan’s name, such as Ground floor.' }),
      area: text('Floor area', { maxLength: 44, description: 'The area this drawing shows, with its units, such as 82 m². Leave empty when the plan has no area of its own.' }),
      reference: text('Reference', { maxLength: 24, description: 'A short name for this drawing that its enlarged details give, such as A or Ground. Keep it when you move the plan or change its picture; give a new drawing a reference of its own. Only a page with enlarged details uses it.' }),
      download: { type: 'link', label: 'File to download', default: { type: 'none', target: '' }, description: 'A separate file for this plan, such as a PDF. With no file, the link saves the plan’s own picture.' },
      downloadLabel: text('Download label', { maxLength: 96, description: 'The words for this file, such as Download ground floor (PDF). Leave empty to use the page’s download words.' })
    }
  };
};

/**
 * A listing collection's card facts, each called what the collection means by it (`names`, in order), then the label a
 * card shows over each. An entry that writes no label of its own reads the field's default, so a card list newly connected
 * to the collection says Length over a tour's hours, and changing that default changes the word on every such entry. A
 * label written on a card list itself, as the kits' own lists write theirs, stands over either.
 */
function cardFacts(names: FactNames): NonNullable<Fields> {
  const slots = [1, 2, 3, 4] as const;
  return Object.fromEntries([
    ...slots.map((n) => [`fact${n}`, text(names[n - 1] ?? `Card fact ${n}`, { description: 'The value alone: cards show it under its label. The entry’s own page reads its Facts list instead, so change the same measurement there too.' })]),
    ...slots.map((n) => [
      `factLabel${n}`,
      text(`Label for ${names[n - 1] ?? `card fact ${n}`}`, {
        default: names[n - 1] ?? '',
        group: 'Card labels',
        description: 'The word over this fact on cards whose section writes no label. Entries that leave it alone share its default, in the collection’s settings.'
      })
    ])
  ]) as NonNullable<Fields>;
}

/** What a collection's card facts are called, in the order its entries give them. */
type FactNames = readonly [string, string, string] | readonly [string, string, string, string];

/** The fields every listing collection has, its card facts called by `names`, then the kit's own. */
export function listingFields(names: FactNames, extra: Fields = {}): NonNullable<Fields> {
  return {
    kicker: text('Kind', { description: 'A short label over the title on cards, such as the type of room or the area.' }),
    ...cardFacts(names),
    price: text('Price line', { description: 'As the owner states it, for example "From £150 a night". Leave empty to show none.' }),
    priceNote: text('Price note', { description: 'What the price is, such as "Illustrative rate"; shown with the price.' }),
    status: text('Status', { description: 'For example Available or Under offer. Leave empty when the entry has none.' }),
    statusKind: {
      type: 'enum',
      label: 'Availability mark',
      default: 'auto',
      options: [
        { value: 'auto', label: 'Automatic (English)' },
        { value: 'open', label: 'Available (solid square)' },
        { value: 'pending', label: 'Pending (half square)' },
        { value: 'closed', label: 'Closed (outline)' },
        { value: 'stage', label: 'No mark' }
      ],
      description: 'Recognises common English phrases automatically. Only “Available”, “For sale” and “To let” get a solid mark. Choose a mark for other languages.'
    },
    facts: {
      type: 'list',
      label: 'Facts',
      itemLabel: 'Fact',
      titleField: 'label',
      fields: { label: text('Label', { required: true }), value: text('Value', { required: true }) },
      default: [],
      max: 6
    },
    particulars: {
      type: 'list',
      label: 'Particulars',
      itemLabel: 'Particular',
      titleField: 'label',
      fields: {
        group: text('Group', { description: 'Rows with the same group are listed together under it, such as In the room, Included or Arriving.' }),
        label: text('Item', { required: true }),
        detail: text('Detail', { description: 'Optional. A line more, such as a time, a size or a condition.' })
      },
      default: [],
      max: 24
    },
    gallery: pictureList('Pictures'),
    ...extra
  };
}

/**
 * The direct contact an entry page's closing band shows under its action: the kit's own telephone and email as the
 * defaults, so every entry page offers the same route as the home page, and an entry can give its own.
 */
export function contactFields(phone: string, email: string): NonNullable<Fields> {
  return {
    phone: text('Telephone', { default: phone, description: 'The number the page’s closing band links to. Leave empty to show none.' }),
    email: text('Email', { default: email, description: 'The address the page’s closing band links to. Leave empty to show none.' })
  };
}

/**
 * The facts Studio lists for an entry (its Content summary, an index of its own): the first three it lists without being
 * told, named so that an entry still short of facts never lists its card labels as facts of its own.
 */
export const RECORD_FACTS = ['kicker', 'fact1', 'fact2'];

/** How a card list's fields read an entry of a listing collection. */
export const CARD_FIELDS = {
  image: 'cardImage',
  title: 'title',
  kicker: 'field.kicker',
  summary: 'excerpt',
  fact1: 'field.fact1',
  fact2: 'field.fact2',
  fact3: 'field.fact3',
  fact4: 'field.fact4',
  factLabel1: 'field.factLabel1',
  factLabel2: 'field.factLabel2',
  factLabel3: 'field.factLabel3',
  factLabel4: 'field.factLabel4',
  price: 'field.price',
  priceNote: 'field.priceNote',
  status: 'field.status',
  statusKind: 'field.statusKind',
  link: 'entryLink'
};

/** The card fields of a collection whose entries have a plan for the card, for a list that leads with plans. */
export const PLAN_CARD_FIELDS = { ...CARD_FIELDS, plan: 'field.plan' };

/** A clause every entry a connected list shows must pass, and a sort key, as Studio's collection query takes them. */
type Clause = { field: string; op: 'eq' | 'ne' | 'in' | 'contains' | 'gt' | 'gte' | 'lt' | 'lte' | 'exists'; value?: string | number | boolean | Array<string | number | boolean> };
type Sort = { field: string; direction?: 'asc' | 'desc' };

/** Connect a placed listing's `items` to a collection, in the collection's own order unless `sort` gives another. */
export function listFrom(
  b: ContentBuilder,
  nodeId: string,
  collection: string,
  opts: { limit?: number; prop?: string; fields?: Record<string, string>; where?: Clause[]; sort?: Sort[] } = {}
): string {
  const node = b.nodes[nodeId] as unknown as { listSources?: Record<string, unknown> };
  const query = {
    collectionId: collection,
    ...(opts.where?.length ? { where: opts.where } : {}),
    ...(opts.sort?.length ? { sort: opts.sort } : {}),
    ...(opts.limit ? { limit: opts.limit } : {})
  };
  node.listSources = { ...(node.listSources ?? {}), [opts.prop ?? 'items']: { query, fields: opts.fields ?? CARD_FIELDS } };
  return nodeId;
}

/** A link to an entry that has a stable ID. */
export const entryLink = (id: string) => ({ type: 'entry', target: id });

type Row = Record<string, string>;
let rowCounter = 0;
export const rows = (items: Row[]): Array<Row & { id: string }> => items.map((r) => ({ id: `r${++rowCounter}`, ...r }));

/** A picture list's value: pictures by sample ID, with their captions. */
export const pictures = (items: Array<string | [string, string] | [string, string, string]>) =>
  items.map((it, i) => {
    const [id, caption, description] = Array.isArray(it) ? [it[0], it[1], it[2] ?? ''] : [it, '', ''];
    return { id: `p${i + 1}`, image: { assetId: sampleRef(id), alt: '' }, ...(caption ? { caption } : {}), ...(description ? { description } : {}) };
  });

export interface ListingEntry {
  title: string;
  excerpt: string;
  image: string;
  kicker?: string;
  facts?: Array<[string, string]>;
  /** The card's facts, values only, in the order the collection names them (three or four). */
  card?: [string, string, string] | [string, string, string, string];
  price?: string;
  priceNote?: string;
  status?: string;
  /** What the status means (open, pending, closed or stage); left out, it is read from the words. */
  statusKind?: 'open' | 'pending' | 'closed' | 'stage';
  gallery?: Array<string | [string, string] | [string, string, string]>;
  /** The practical sheet: [group, item, detail?] rows, in order. */
  particulars?: Array<[string, string] | [string, string, string]>;
  body: string[];
  extra?: Record<string, unknown>;
  slug?: string;
  /** A stable ID for an entry a page links to by name (the homes in an estate agent's opening). */
  entryId?: string;
  /** Keep the featured picture in the gallery too, for an entry whose page does not open on it (a plan-led home). */
  galleryKeepsImage?: boolean;
}

/** One sample entry of a listing collection; earlier entries carry later dates, so the newest-first order is the order written. */
export function listing(entry: ListingEntry, n: number): Entry & { entryId?: string } {
  const { title, excerpt, image, kicker = '', facts = [], card = ['', '', '', ''], price = '', priceNote = '', status = '', statusKind = 'auto', gallery = [], particulars = [], body, extra = {}, slug, entryId, galleryKeepsImage = false } = entry;
  return {
    ...(entryId ? { entryId } : {}),
    title,
    ...(slug ? { slug } : {}),
    publishedAt: `2026-09-${String(30 - n).padStart(2, '0')}`,
    draft: false,
    excerpt,
    featuredImage: sampleRef(image),
    body: body.join('\n\n'),
    values: {
      kicker,
      fact1: card[0],
      fact2: card[1],
      fact3: card[2],
      fact4: card[3] ?? '',
      price,
      priceNote,
      status,
      statusKind,
      facts: rows(facts.map(([label, value]) => ({ label, value }))),
      particulars: rows(particulars.map(([group, label, detail = '']) => ({ group, label, detail }))),
      // An entry page that opens on the featured picture leaves it out of the gallery rather than show it twice.
      gallery: pictures(galleryKeepsImage ? gallery : gallery.filter((it) => (Array.isArray(it) ? it[0] : it) !== image)),
      ...extra
    }
  };
}

/** A data table's value: column labels (`>` before one right-aligns it) and rows of plain text cells. */
export function table(columns: string[], body: string[][]) {
  const cols = columns.map((label, i) => ({ id: `col_${i + 1}`, label: label.replace(/^>/, ''), ...(label.startsWith('>') ? { align: 'end' } : {}) }));
  return {
    columns: cols,
    rows: body.map((row, r) => ({ id: `row_${r + 1}`, cells: Object.fromEntries(cols.map((c, i) => [c.id, row[i] ? [{ text: row[i] }] : []])) }))
  };
}
