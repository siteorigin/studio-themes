/**
 * Spaces and line breaks are no answer to a required question (#220). The browser counts them as one, so every theme's
 * forms, and the plain templates a new theme starts from, say of them what the browser says of an empty field, and send
 * nothing. Each form is compiled for the browser with the export's runtime modules and driven in Chromium, where every
 * request to the form service is answered here.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { compile } from 'svelte/compiler';
import { build, type Rolldown } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { listThemes, registerPacks } from '@catalogue/index';
import { createStarterState } from '@catalogue/starters';
import { installComponent } from '@engine/install';
import { RUNTIME_DIR, generateProject } from '@generator/index';
import { ADOPTED_COMPONENTS, FOUNDATION_PACK, THEMES } from '@themes/index';
import { packOf } from '../shared/release';
import { AFTER_NAVIGATE_STUB, ASSET_STUB, clientRichRuntime } from '../studio/tests/unit/form-runtime';

// PR CI runs without `npx playwright install chromium`: the browser tests are skipped there.
const browserInstalled = existsSync(chromium.executablePath());
const SITE = 'http://site.test';
const ENDPOINT = 'https://forms.test/f/abc123';
const FIELDS = [
  { id: 'f1', label: 'Name', name: 'name', type: 'text', required: true },
  { id: 'f2', label: 'Email', name: 'email', type: 'email', required: true },
  { id: 'f3', label: 'Message', name: 'message', type: 'textarea', required: true },
  { id: 'f4', label: 'Phone', name: 'phone', type: 'tel', required: true },
  { id: 'f5', label: 'Company', name: 'company', type: 'text', required: false },
  // A choice is picked, not typed: one whose value is spaces is still an answer.
  { id: 'f6', label: 'Rooms', name: 'rooms', type: 'select', required: true, options: [{ id: 'o1', label: 'Not sure yet', value: '  ' }] }
];
// Every theme's own two forms. The fixture adopts Foundation's.
const FORMS = [...THEMES.filter((theme) => !(theme.id in ADOPTED_COMPONENTS)).map((theme) => `themes/${theme.id}`), 'scaffold'].flatMap((owner) => [
  `${owner}/components/contact.form/ContactForm.svelte`,
  `${owner}/components/block.signup/BlockSignup.svelte`
]);

/** The form as a script that mounts it, with Svelte's runtime and the export's runtime modules it imports. */
async function bundle(path: string, files: Map<string, string>): Promise<string> {
  const modules: Record<string, string> = {
    '\0entry': `import { flushSync, mount } from 'svelte'; import Form from '\0form';
mount(Form, { target: document.body, props: ${JSON.stringify({ provider: 'endpoint', endpoint: ENDPOINT, fields: FIELDS })} });
flushSync();`,
    '\0form': compile(readFileSync(join(process.cwd(), path), 'utf8'), { filename: 'Form.svelte', generate: 'client', css: 'injected', runes: true }).js.code,
    '../runtime/visitor-text.js': files.get(`${RUNTIME_DIR}/visitor-text.js`)!,
    '../runtime/util.js': files.get(`${RUNTIME_DIR}/util.js`)!,
    ...clientRichRuntime(files),
    // A form draws its choice picture and its links with the same components the rich text does.
    '../runtime/Image.svelte': "export { default } from './Image.svelte';",
    '../runtime/Link.svelte': "export { default } from './Link.svelte';",
    '../runtime/Icon.svelte': compile(files.get(`${RUNTIME_DIR}/Icon.svelte`)!, { filename: 'Icon.svelte', generate: 'client', css: 'injected', runes: true }).js.code,
    './icons.js': files.get(`${RUNTIME_DIR}/icons.js`)!,
    '$app/state': 'export const page = { get url() { return new URL(location.href); } }; export const navigating = { type: null };',
    '$app/paths': `export const resolve = (route) => route; ${ASSET_STUB}`,
    '$app/navigation': `${AFTER_NAVIGATE_STUB} export const replaceState = async () => {};`
  };
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [{ name: 'form', resolveId: (id) => (id in modules ? id : null), load: (id) => modules[id] ?? null }],
    build: { write: false, minify: false, rolldownOptions: { input: '\0entry', output: { format: 'iife', codeSplitting: false } } }
  })) as Rolldown.RolldownOutput | Rolldown.RolldownOutput[];
  return (Array.isArray(out) ? out[0]! : out).output[0].code;
}

describe.skipIf(!browserInstalled)('required answers that are only spaces or line breaks (#220)', () => {
  let browser: Browser;
  const scripts = new Map<string, string>();
  const previous = listThemes();

  beforeAll(async () => {
    registerPacks([packOf(FOUNDATION_PACK, process.cwd()).pack]);
    const site = createStarterState('business', 'Test Studio', false);
    installComponent(site, 'contact.form');
    installComponent(site, 'block.signup');
    const files = generateProject(site);
    for (const path of FORMS) scripts.set(path, await bundle(path, files));
    // The same executable the skip above looks for.
    browser = await chromium.launch({ executablePath: chromium.executablePath() });
  });

  afterAll(async () => {
    await browser?.close();
    registerPacks(previous);
  });

  async function withForm(path: string, body: (page: Page, sent: string[]) => Promise<void>) {
    const page = await browser.newPage();
    try {
      /** The body of every message that reached the service. */
      const sent: string[] = [];
      await page.route('**/*', async (route) => {
        const url = route.request().url();
        if (url === ENDPOINT) {
          sent.push(route.request().postData() ?? '');
          return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
        }
        if (url === `${SITE}/form.js`) return route.fulfill({ contentType: 'text/javascript', body: scripts.get(path)! });
        if (url === `${SITE}/`) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><body><script defer src="/form.js"></script>' });
        return route.abort();
      });
      // Marks the browser's own words, so words the form made up for itself are not taken for them.
      await page.addInitScript(() => {
        for (const control of [HTMLInputElement, HTMLTextAreaElement, HTMLSelectElement]) {
          const own = Object.getOwnPropertyDescriptor(control.prototype, 'validationMessage')!;
          Object.defineProperty(control.prototype, 'validationMessage', {
            get() {
              const words = own.get!.call(this) as string;
              return words && `browser: ${words}`;
            }
          });
        }
      });
      await page.goto(`${SITE}/`);
      await body(page, sent);
    } finally {
      await page.close();
    }
  }

  const field = (page: Page, name: string) => page.locator(`[name="${name}"]`);
  const errors = (page: Page) => page.locator('.so-form__error').allTextContents();
  const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('name'));
  const send = (page: Page) => page.locator('button[type="submit"]').click();

  it.each(FORMS)('%s asks for them as it asks for an empty answer, and keeps what was typed', async (path) => {
    await withForm(path, async (page, sent) => {
      await field(page, 'email').fill('visitor@example.com');
      await field(page, 'rooms').selectOption('  ');
      // The visitor's first attempt, with no error showing yet.
      await field(page, 'name').fill('    ');
      await field(page, 'message').fill(' \n  ');
      await field(page, 'phone').fill('   ');
      await field(page, 'company').fill('  ');
      await send(page);
      const blank = await errors(page);
      expect(blank).toHaveLength(3);
      expect(blank.every((words) => /browser: \S/.test(words))).toBe(true);
      expect(await focused(page)).toBe('name');
      expect(await field(page, 'name').inputValue()).toBe('    ');
      expect(await field(page, 'message').inputValue()).toBe(' \n  ');
      expect(await field(page, 'phone').inputValue()).toBe('   ');
      expect(await field(page, 'email').inputValue()).toBe('visitor@example.com');

      // The same words as an empty answer gets, and line breaks alone are as empty.
      for (const name of ['name', 'message', 'phone']) await field(page, name).fill('');
      await send(page);
      expect(await errors(page)).toEqual(blank);
      await field(page, 'message').fill('\n\n');
      await send(page);
      expect(await errors(page)).toEqual(blank);
      expect(sent).toEqual([]);

      // Each error goes with the first character that is not a space, and line breaks within an answer are sent.
      await field(page, 'name').fill('  Ada ');
      expect(await errors(page)).toHaveLength(2);
      await field(page, 'message').fill('First line\n\nSecond line');
      await field(page, 'phone').fill('555 0100');
      expect(await errors(page)).toEqual([]);
      await send(page);
      // Long enough for a busy machine to deliver the request.
      await expect.poll(() => sent.length, { timeout: 30_000 }).toBe(1);
      expect(sent[0]).toContain('  Ada ');
      expect(sent[0]!.replaceAll('\r\n', '\n')).toContain('First line\n\nSecond line');
      expect(sent[0]).toContain('name="company"\r\n\r\n  \r\n');
    });
  });
});
