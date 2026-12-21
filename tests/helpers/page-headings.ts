/** The headings of a page as the exported site prerenders it. */
import { expect } from 'vitest';

export type Heading = [level: number, text: string];

/** The headings of a rendered page's main content, in reading order. */
export function pageHeadings(html: string): Heading[] {
  const mains = [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi)];
  expect(mains).toHaveLength(1);
  return [...mains[0][1].replace(/<(dialog|template)\b[\s\S]*?<\/\1>/gi, '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => [
    Number(m[1]),
    m[2].replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
  ]);
}

/** What is wrong with a page's outline: not one Heading 1, and first, a heading with no words, or a level skipped. */
export function outlineProblems(route: string, headings: Heading[]): string[] {
  const found: string[] = [];
  if (headings[0]?.[0] !== 1 || headings.filter(([level]) => level === 1).length !== 1) found.push(`${route}: not one leading h1`);
  headings.forEach(([level, text], i) => {
    if (!text) found.push(`${route}: h${level} with no words`);
    if (i && level > headings[i - 1][0] + 1) found.push(`${route}: h${level} "${text}" after h${headings[i - 1][0]}`);
  });
  return found;
}
