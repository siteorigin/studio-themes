/** Lists that follow a kit's collection, so an owner changes an entry once and every page has it. */
import type { ContentBuilder } from '@catalogue/content-dsl';
import type { LinkValue, ListConnection } from '@shared/types';

/** A link to an entry the kit gave an ID of its own (`entryId`): it holds when an owner changes the entry's address. */
export const entryLink = (entryId: string): LinkValue => ({ type: 'entry', target: entryId });

/** Fill a section's `items` from a collection. Its own items stay for when an owner disconnects the list. */
export function connectItems(b: ContentBuilder, id: string, query: ListConnection['query'], fields: ListConnection['fields']): string {
  const node = b.nodes[id];
  if (node?.kind !== 'instance') throw new Error(`Expected a section at ${id}.`);
  node.listSources = { ...node.listSources, items: { query, fields } };
  return id;
}
