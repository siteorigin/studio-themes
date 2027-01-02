/**
 * A list's own default items, read from one of Vantage's component manifests and changed where content needs them to
 * be: content gives a list whole, so a layout that only links the plans' buttons restates the plans this way rather
 * than copying their sample text. (Read from the manifest file, not the loaded components, which import the pack.)
 */
import { fileURLToPath } from 'node:url';
import { readJson } from '../../shared/components';

type Item = Record<string, unknown>;

export function defaultItems(componentId: string, prop: string, change: (item: Item, index: number) => Item): Item[] {
  const manifest = readJson(fileURLToPath(new URL(`./components/${componentId}/component.json`, import.meta.url))) as { properties?: Record<string, { default?: unknown }> } | null;
  const items = manifest?.properties?.[prop]?.default;
  if (!Array.isArray(items)) throw new Error(`${componentId} has no list "${prop}" with default items.`);
  // Placed lists get new item IDs.
  return (items as Item[]).map(({ id: _id, ...item }, i) => ({ ...item, ...change(item, i) }));
}
