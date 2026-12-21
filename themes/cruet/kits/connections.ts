/** Lists and form choices that follow a kit's collection, so an owner changes an entry once and every page has it. */
import type { ContentBuilder } from '@catalogue/content-dsl';
import type { ChoiceConnection, ListConnection, LinkValue } from '@shared/types';
import { choices } from './shared';

/** A link to an entry the kit gave an ID of its own (`entryId`): it holds when an owner changes the entry's address. */
export const entryLink = (entryId: string): LinkValue => ({ type: 'entry', target: entryId });

const section = (b: ContentBuilder, id: string) => {
  const node = b.nodes[id];
  if (node?.kind !== 'instance') throw new Error(`Expected a section at ${id}.`);
  return node;
};

/** Fill a section's `items` from a collection. Its own items stay for when an owner disconnects the list. */
export function connectItems(b: ContentBuilder, id: string, query: ListConnection['query'], fields: ListConnection['fields']): string {
  const node = section(b, id);
  node.listSources = { ...node.listSources, items: { query, fields } };
  return id;
}

/** Offer a collection's entries as the choices of one of a form's questions (by its row's ID), then `extra` choices. */
export function connectChoices(b: ContentBuilder, id: string, question: string, query: ChoiceConnection['query'], ...extra: string[]): string {
  const node = section(b, id);
  const fields = node.props?.fields;
  if (!Array.isArray(fields) || !fields.some((f: { id?: unknown }) => f.id === question)) throw new Error(`Expected a question “${question}” in ${id}.`);
  node.choiceSources = { ...node.choiceSources, [question]: { query, labelField: 'title', extras: choices(...extra) } };
  return id;
}
