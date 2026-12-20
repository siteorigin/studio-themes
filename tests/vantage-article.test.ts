import { rmSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { generateProject } from '@generator/index';
import { bundlePages } from '@builder-scripts/packs/previews';
import { VANTAGE_PACK } from '@themes/vantage';
import { packOf } from '../shared/release';

const previous = listThemes();
beforeAll(() => registerPacks([packOf(VANTAGE_PACK, process.cwd()).pack]));
afterAll(() => registerPacks(previous));

it('keeps the publication date with the Vantage heading and links only to available neighbours', async () => {
  const state = createStarterState('foldwell-press', 'Foldwell Press', false, 'vantage');
  const slugs = ['why-we-sew', 'preparing-a-file', 'paper-for-photo-books'];
  const routes = slugs.map((slug) => `src/routes/guides/${slug}/+page.svelte`);
  const { module, dir } = await bundlePages(new Map(generateProject(state)), routes);
  try {
    for (const [index, page] of module.pages.entries()) {
      const html = module.render(page, { props: {} }).body.replace(/<!--.*?-->/g, '');
      const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? '';
      const headline = article.split('</section>')[0];
      expect(headline).toMatch(/<\/h1>\s*<p[^>]*><time datetime="\d{4}-\d\d-\d\d">[^<]+<\/time>/);
      expect(article.match(/<time\b/g)).toHaveLength(1);
      const nav = article.slice(article.lastIndexOf('<nav'));
      const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
      const neighbours = [slugs[index - 1], slugs[index + 1]].filter(Boolean);
      expect(links.map(([, href]) => href)).toEqual(neighbours.map((slug) => `/guides/${slug}/`));
      for (const [, , content] of links) {
        expect(content).toMatch(/<span[^>]*>(Previous|Next)<\/span>\s*<span[^>]*>[^<]+<\/span>/);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
