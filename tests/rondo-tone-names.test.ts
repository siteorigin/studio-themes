import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RONDO_TOKENS } from '../themes/rondo/tokens';

// A tone is where an owner learns which colour paints a section, so one painted with the solid field carries the
// name of that setting in Site styles, not Brand's: the field follows Brand only until it is given its own colour.

type Rules = Record<string, { background?: { token?: string } | string }>;
type Node = { rules?: Rules; children?: Node[] };
type Manifest = { paint?: Node; variantAxes?: { tone?: { options: Record<string, { label: string }> } } };

const folder = 'themes/rondo/components';
const fieldName = RONDO_TOKENS.find((t) => t.id === 'color.field')!.label;

/** The outermost element whose background the tones repaint. */
function ground(node: Node): Node | undefined {
  if (Object.entries(node.rules ?? {}).some(([key, rule]) => key.startsWith('tone-') && rule.background)) return node;
  for (const child of node.children ?? []) {
    const found = ground(child);
    if (found) return found;
  }
  return undefined;
}

const painted = readdirSync(folder, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap(({ name }) => {
    const manifest: Manifest = JSON.parse(readFileSync(`${folder}/${name}/component.json`, 'utf8'));
    const rules = manifest.paint && ground(manifest.paint)?.rules;
    if (!rules) return [];
    return Object.entries(manifest.variantAxes?.tone?.options ?? {}).flatMap(([tone, { label }]) => {
      const background = rules[`tone-${tone}`]?.background ?? rules.base?.background;
      return typeof background === 'object' && background.token === 'color.field' ? [{ component: name, tone, label }] : [];
    });
  });

describe('Rondo tone names', () => {
  it('finds the tones painted with the solid field', () => {
    expect(painted).toContainEqual(expect.objectContaining({ component: 'cta.banner', tone: 'default' }));
  });

  it('names each one for the colour that paints it', () => {
    expect(painted.filter((p) => p.label !== fieldName)).toEqual([]);
  });

  it('uses the same name for the other colour choices that paint it', () => {
    const read = (name: string) => JSON.parse(readFileSync(`${folder}/${name}/component.json`, 'utf8'));
    const tier: { value: string; label: string }[] = read('pricing.tiers').properties.tiers.fields.colour.options;
    expect(tier.find((o) => o.value === 'field')?.label).toBe(fieldName);
    expect(read('tabs.showcase').variantAxes.back.options.register.label).toBe(fieldName);
  });
});
