/**
 * Only /, /themes.json and /kits/ go to this Worker (wrangler.toml). The bucket serves the signed index, releases,
 * covers, renders and previews files directly. The app verifies the signature and downloads independently of this page.
 *
 * Deploy by hand with `npx wrangler deploy` from this folder.
 */
import type { CatalogueIndex, CataloguePreviews, CatalogueRelease } from '../../studio/src/catalogue/catalogue-index';
import { galleryScript } from './gallery';
import { catalogue, kitPreviews, renderPage } from './page';

const PAGE_CACHE = 'public, max-age=60';
const READABLE_PATH = '/themes.json';
/** A theme's kits with every preview of them (page.ts kitsPath). */
const KITS_PATH = /^\/kits\/([a-z0-9][a-z0-9-]*)\/([0-9a-f]{64})\.json$/;

/** The signed index's payload, as the catalogue publishes it (`{ keyId, signature, payload }`, payload in base64). */
export function readIndex(signed: unknown): CatalogueIndex {
  const payload = (signed as { payload?: unknown } | null)?.payload;
  if (typeof payload !== 'string') throw new Error('The index has no payload.');
  // Decode straight into one byte buffer: an index can be megabytes.
  const raw = atob(payload);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const index = JSON.parse(new TextDecoder().decode(bytes)) as CatalogueIndex;
  if (!Array.isArray(index.themes) || !Array.isArray(index.revoked)) throw new Error('The index lists no themes.');
  return index;
}

let scriptHash: string | undefined;
async function policy() {
  if (!scriptHash) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(galleryScript));
    scriptHash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  }
  return `default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'sha256-${scriptHash}'; connect-src 'self'; base-uri 'none'; form-action 'none'`;
}

/** Every picture of `release`, from its previews file on this site. Throws when what is served is not the file the index names. */
async function picturesOf(release: CatalogueRelease, site: string): Promise<CataloguePreviews> {
  const { url, sha256 } = release.offers.previews!;
  const res = await fetch(new URL(new URL(url).pathname, site), { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}.`);
  const bytes = await res.arrayBuffer();
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (digest !== sha256) throw new Error(`${url} is not the file the index names.`);
  return JSON.parse(new TextDecoder().decode(bytes)) as CataloguePreviews;
}

/** A theme's kits as the gallery previews them, from the previews file `path` asks for; 404 once the theme no longer offers it. */
async function kits(path: string, index: CatalogueIndex | null, request: Request): Promise<Response> {
  const [, id, previews] = KITS_PATH.exec(path) ?? [];
  const head = request.method === 'HEAD';
  const say = (status: number, body: string) =>
    new Response(head ? null : `${body}\n`, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
  if (!index) return say(503, 'The catalogue index could not be read just now.');
  const offered = catalogue(index).find(({ theme, release }) => id && theme.id === id && release.offers.previews?.sha256 === previews);
  if (!offered) return say(404, 'The catalogue no longer offers this release of the theme.');
  const { theme, release } = offered;
  let list: ReturnType<typeof kitPreviews>;
  try {
    list = kitPreviews(theme.name, release.offers, await picturesOf(release, request.url));
  } catch {
    return say(503, 'The previews of this theme could not be read just now.');
  }
  return new Response(head ? null : JSON.stringify(list), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': PAGE_CACHE, 'x-content-type-options': 'nosniff' }
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    let index: CatalogueIndex | null = null;
    try {
      const res = await fetch(new URL('/index.json', request.url), { headers: { accept: 'application/json' } });
      if (res.ok) index = readIndex(await res.json());
    } catch {
      index = null;
    }
    const head = request.method === 'HEAD';
    const path = new URL(request.url).pathname;
    if (path.startsWith('/kits/')) return kits(path, index, request);
    if (path === READABLE_PATH) {
      if (!index) return new Response(head ? null : 'The catalogue index could not be read just now.\n', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
      return new Response(head ? null : `${JSON.stringify(index, null, 2)}\n`, {
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': PAGE_CACHE, 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' }
      });
    }
    return new Response(head ? null : renderPage(index), {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': index ? PAGE_CACHE : 'no-store',
        'content-security-policy': await policy(),
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer'
      }
    });
  }
};
