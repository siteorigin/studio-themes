/**
 * Publish what `npm run catalogue` planned (`<out>/uploads.json`, shared/catalogue.ts `uploadPlan`) to the catalogue's
 * R2 bucket, many objects at once: scripts/catalogue-upload.ts runs it in the Catalogue workflow.
 *
 * The rules are the catalogue's, as scripts/catalogue-upload.sh kept them one object at a time:
 *
 * - Every archive, cover, full-length capture and previews file (`immutable`) is checked against the SHA-256 the plan gives it, then
 *   written only where nothing is (If-None-Match: *). If something is there already, its bytes are read back and must
 *   be the same (a run that stopped part-way and ran again), or publishing stops: a published path never changes.
 * - Each one is then fetched from the URL the index will give it, and must come back as those bytes: an authenticated
 *   read of the bucket does not show that the public URL serves it.
 * - A previews file the index names that the plan does not upload (of a theme this run leaves as published) must be served
 *   too, as the file the index names, before anything is written: without it nobody could look through that theme.
 * - Only when every object has passed both is the index written: last, and only over the index the plan was built from
 *   (If-Match with that index's ETag, or If-None-Match: * for the first). Another run that published in between makes it
 *   fail rather than overwrite that run's index. An app therefore never reads an index naming an object that isn't there.
 *
 * A pool of workers takes the objects from one queue, each reading, checking, writing and fetching its object back, so
 * uploads and public checks overlap and a wave of new themes takes about as long as its bytes take to move. A transient
 * failure (a dropped connection, a timeout, 408, 409, 429 or a 5xx) is tried again, with the same bytes and the same
 * condition; anything else, or a transient one that keeps failing, stops the pool before the index is written.
 * Objects already written stay where they are: the next run finds them the same, and the sweep (scripts/catalogue-
 * sweep.sh) deletes any the index never comes to name.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { CatalogueIndex } from '@catalogue/catalogue-index';
import { parseCatalogueIndex, readCataloguePreviews } from '@builder/main/packs/catalogue-index';
import { INDEX_KEY, SWEEPABLE_KEY, previewsKey, type Upload } from './catalogue';

/** What the bucket or the public URL answered. */
export interface Answer {
  status: number;
  /** The body, for a read. */
  body?: Buffer;
  /** Why, in the service's words, for a failure (never request headers or credentials). */
  detail?: string;
}

/** The catalogue's bucket, through its S3 API, and its public URLs. Injected so tests run with no bucket. */
export interface CatalogueIO {
  put(key: string, body: Buffer, headers: Record<string, string>): Promise<Answer>;
  get(key: string): Promise<Answer>;
  fetchPublic(url: string): Promise<Answer>;
  log(line: string): void;
  sleep(ms: number): Promise<void>;
}

export interface PublishOptions {
  /** The catalogue's public folder, where the index gives every object's URL. */
  baseUrl: string;
  /** Objects in flight at once. */
  concurrency?: number;
  /** Tries for a transient failure, the first included. */
  attempts?: number;
}

export interface PublishSummary {
  put: number;
  same: number;
  bytes: number;
  retries: number;
}

const DEFAULT_CONCURRENCY = 32;
const DEFAULT_ATTEMPTS = 5;
const TRANSIENT = new Set([408, 409, 429, 500, 502, 503, 504]);
const HEX64 = /^[0-9a-f]{64}$/;

const sha256 = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/** A failure that is not worth trying again. */
class Fatal extends Error {}

/** Why the plan or the ETag can't be published from, before anything is written; nothing when they can. */
export function planProblems(plan: Upload[], etag: string): string[] {
  const problems: string[] = [];
  if (etag !== '--first' && !/^"[^"*]+"$/.test(etag)) problems.push(`"${etag}" is not the quoted ETag of an index, nor --first.`);
  const index = plan.at(-1);
  if (!index || index.key !== INDEX_KEY || index.immutable) problems.push(`The plan does not end with ${INDEX_KEY}.`);
  const keys = new Set<string>();
  plan.forEach((u, i) => {
    const at = `${u.key ?? `entry ${i}`}`;
    if (keys.has(u.key)) problems.push(`${at} is in the plan twice.`);
    keys.add(u.key);
    if (!HEX64.test(u.sha256 ?? '')) problems.push(`${at} has no SHA-256.`);
    if (!u.file || !u.contentType || !u.cacheControl) problems.push(`${at} lacks its file, content type or cache control.`);
    if (i === plan.length - 1) return;
    if (!u.immutable) problems.push(`${at} is not immutable, and only the index may be written over.`);
    if (!SWEEPABLE_KEY.test(u.key) || !u.key.includes(u.sha256)) problems.push(`${at} is not a content-addressed archive, picture or previews file path.`);
  });
  return problems;
}

/** The index in the signed file `bytes`. Its signature was checked as it was signed; the plan's SHA-256 says these are those bytes. */
function indexIn(bytes: Buffer): CatalogueIndex {
  let payload: unknown;
  try {
    ({ payload } = JSON.parse(bytes.toString('utf8')) as { payload?: unknown });
  } catch {
    payload = undefined;
  }
  const parsed = typeof payload === 'string' ? parseCatalogueIndex(Buffer.from(payload, 'base64')) : { ok: false as const, reason: 'It has no payload.' };
  if (!parsed.ok) throw new Error(`Nothing was written: the plan's index can't be read. ${parsed.reason}`);
  return parsed.index;
}

/** Publish `plan` over the index whose ETag is `etag` (`--first` where none is published yet). */
export async function publishPlan(plan: Upload[], etag: string, io: CatalogueIO, options: PublishOptions): Promise<PublishSummary> {
  const problems = planProblems(plan, etag);
  if (problems.length) throw new Error(`Nothing was written: the plan can't be published.\n  ${problems.join('\n  ')}`);
  const concurrency = Math.max(1, options.concurrency ?? DEFAULT_CONCURRENCY);
  const attempts = Math.max(1, options.attempts ?? DEFAULT_ATTEMPTS);
  const base = options.baseUrl.endsWith('/') ? options.baseUrl : `${options.baseUrl}/`;
  const summary: PublishSummary = { put: 0, same: 0, bytes: 0, retries: 0 };

  /** `run`, tried again on a transient failure: a thrown network error, or an Answer with a transient status. */
  async function tried(what: string, run: () => Promise<Answer>, alsoRetry: (a: Answer) => boolean = () => false): Promise<Answer> {
    for (let n = 1; ; n++) {
      let answer: Answer | undefined;
      let error: unknown;
      try {
        answer = await run();
      } catch (e) {
        if (e instanceof Fatal) throw e;
        error = e;
      }
      const transient = error !== undefined || TRANSIENT.has(answer!.status) || alsoRetry(answer!);
      if (!transient) return answer!;
      if (n >= attempts) {
        const why = error !== undefined ? String((error as Error)?.message ?? error) : `${answer!.status}${answer!.detail ? ` ${answer!.detail}` : ''}`;
        throw new Fatal(`${what} failed ${attempts} times: ${why}`);
      }
      summary.retries++;
      await io.sleep(Math.min(4000, 250 * 2 ** (n - 1)) * (0.5 + Math.random() / 2));
    }
  }

  // The index's bytes are read and checked before any object is written, and kept for the last write.
  const indexEntry = plan.at(-1)!;
  const indexBytes = await readFile(indexEntry.file);
  if (sha256(indexBytes) !== indexEntry.sha256) throw new Error(`Nothing was written: ${indexEntry.file} is not the index the plan was made with.`);

  const objects = plan.slice(0, -1);
  const total = objects.length;

  // The previews files this run leaves as published, each read from the address the index gives it.
  const uploading = new Set(objects.map((u) => u.key));
  const kept = indexIn(indexBytes).themes.flatMap((theme) =>
    theme.releases.flatMap((release) => (release.offers.previews && !uploading.has(previewsKey(release.offers.previews.sha256)) ? [{ theme: theme.id, release }] : []))
  );
  const lacking: string[] = [];
  const checkKept = async () => {
    for (let k = kept.shift(); k; k = kept.shift()) {
      const { theme, release } = k;
      const { url } = release.offers.previews!;
      const served = await tried(`Fetching ${url}`, () => io.fetchPublic(url));
      const read = served.status === 200 && served.body ? readCataloguePreviews(served.body, theme, release) : { ok: false as const, reason: `It answered ${served.status}.` };
      if (!read.ok) lacking.push(`${url}, the previews file of ${theme} ${release.version}: ${read.reason}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, kept.length) }, checkKept));
  if (lacking.length) throw new Error(`Nothing was written: the index names previews files that are not served as it names them.\n  ${lacking.sort().join('\n  ')}`);

  io.log(`Publishing ${total} object${total === 1 ? '' : 's'}, ${concurrency} at a time, then the index.`);
  const started = Date.now();
  let next = 0;
  let done = 0;
  let failure: Error | undefined;

  async function publishObject(u: Upload): Promise<void> {
    const body = await readFile(u.file);
    if (sha256(body) !== u.sha256) throw new Fatal(`${u.file} is not the SHA-256 the plan has for ${u.key}.`);
    const headers = { 'Content-Type': u.contentType, 'Cache-Control': u.cacheControl, 'x-amz-meta-sha256': u.sha256, 'If-None-Match': '*' };
    const wrote = await tried(`Writing ${u.key}`, () => io.put(u.key, body, headers));
    if (wrote.status === 412) {
      // Something is there already: it must be this very file.
      const there = await tried(`Reading back ${u.key}`, () => io.get(u.key));
      if (there.status !== 200 || !there.body) throw new Fatal(`${u.key} is there, but could not be read back: ${there.status}${there.detail ? ` ${there.detail}` : ''}.`);
      if (sha256(there.body) !== u.sha256) throw new Fatal(`${u.key} is already published with other bytes. A published path never changes.`);
      summary.same++;
      io.log(`same  ${u.key} (already published)`);
    } else if (wrote.status >= 200 && wrote.status < 300) {
      summary.put++;
      summary.bytes += body.length;
      io.log(`put   ${u.key}`);
    } else {
      throw new Fatal(`Writing ${u.key} failed: ${wrote.status}${wrote.detail ? ` ${wrote.detail}` : ''}.`);
    }
    // Before the index names it, it comes back from the URL the index gives it, as written. A path just written can
    // take a moment to be served, so a 404 is tried again too.
    const url = new URL(u.key, base).href;
    const served = await tried(`Fetching ${url}`, () => io.fetchPublic(url), (a) => a.status === 404);
    if (served.status !== 200 || !served.body) throw new Fatal(`${url} is not served: ${served.status}.`);
    if (sha256(served.body) !== u.sha256) throw new Fatal(`${url} does not serve what was uploaded.`);
  }

  async function worker(): Promise<void> {
    while (!failure) {
      const u = objects[next++];
      if (!u) return;
      try {
        await publishObject(u);
      } catch (e) {
        failure ??= e instanceof Error ? e : new Error(String(e));
        return;
      }
      done++;
      if (done % 250 === 0 || done === objects.length) {
        const s = (Date.now() - started) / 1000;
        io.log(`      ${done}/${objects.length} written and served (${summary.put} put, ${summary.same} same, ${summary.retries} retried) in ${s.toFixed(1)}s`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, objects.length) }, worker));
  if (failure) throw new Error(`${failure.message}\nPublishing stopped, and the index was not written.`);

  // The index last, over exactly the one the plan was built from.
  const condition: Record<string, string> = etag === '--first' ? { 'If-None-Match': '*' } : { 'If-Match': etag };
  const headers = { 'Content-Type': indexEntry.contentType, 'Cache-Control': indexEntry.cacheControl, 'x-amz-meta-sha256': indexEntry.sha256, ...condition };
  for (let n = 1; ; n++) {
    let answer: Answer | undefined;
    try {
      answer = await io.put(INDEX_KEY, indexBytes, headers);
    } catch {
      // No answer: the write may have happened. The index there now settles it.
      const there = await tried(`Reading back ${INDEX_KEY}`, () => io.get(INDEX_KEY));
      if (there.status === 200 && there.body && sha256(there.body) === indexEntry.sha256) break;
    }
    if (answer && answer.status >= 200 && answer.status < 300) break;
    if (answer?.status === 412)
      throw new Error(
        'The index changed since this run read it (or one was published when none was expected): another run published first. Nothing of this run\'s index was written; run it again to build on the new one.'
      );
    if (answer && !TRANSIENT.has(answer.status)) throw new Error(`Writing ${INDEX_KEY} failed: ${answer.status}${answer.detail ? ` ${answer.detail}` : ''}.`);
    if (n >= attempts) throw new Error(`Writing ${INDEX_KEY} failed ${attempts} times.`);
    summary.retries++;
    await io.sleep(Math.min(4000, 250 * 2 ** (n - 1)));
  }
  io.log(`put   ${INDEX_KEY}`);
  io.log(`Published ${summary.put} new object${summary.put === 1 ? '' : 's'} (${(summary.bytes / 1e6).toFixed(1)} MB), ${summary.same} already there, and the index, in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
  return summary;
}
