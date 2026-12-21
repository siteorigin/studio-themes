/**
 * Publish what `npm run catalogue` planned to the catalogue's R2 bucket: every new archive, cover, full-length capture
 * and previews file, many at once, each checked at its public URL, then the index, last and only over the one the plan was built
 * from (shared/catalogue-upload.ts has the rules).
 *
 *   npm run catalogue:upload -- <uploads.json> <index ETag | --first>
 *
 * Needs R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and CATALOGUE_BASE_URL in the environment. It
 * talks to R2's S3 API with SigV4-signed requests (aws4fetch) over pooled connections, and prints no secret.
 * `CATALOGUE_UPLOAD_CONCURRENCY` sets how many objects are in flight (32 unless given).
 */
import { readFileSync } from 'node:fs';
import { AwsClient } from 'aws4fetch';
import type { Upload } from '../shared/catalogue';
import { publishPlan, type Answer, type CatalogueIO } from '../shared/catalogue-upload';

const [planFile, etag] = process.argv.slice(2);
if (!planFile || !etag) {
  console.error('usage: npm run catalogue:upload -- <uploads.json> <index ETag | --first>');
  process.exit(2);
}
const need = (name: string): string => {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`::error::${name} is not set.`);
    process.exit(1);
  }
  return v;
};
const account = need('R2_ACCOUNT_ID');
const bucket = need('R2_BUCKET');
const baseUrl = need('CATALOGUE_BASE_URL');
const aws = new AwsClient({ accessKeyId: need('R2_ACCESS_KEY_ID'), secretAccessKey: need('R2_SECRET_ACCESS_KEY'), service: 's3', region: 'auto', retries: 0 });
const endpoint = `https://${account}.r2.cloudflarestorage.com/${encodeURIComponent(bucket)}/`;
const objectUrl = (key: string) => endpoint + key.split('/').map(encodeURIComponent).join('/');
const TIMEOUT_MS = 120_000;

/** The service's error code and message, from an S3 error body, and nothing else of the response. */
async function detail(r: Response): Promise<string | undefined> {
  const text = await r.text().catch(() => '');
  const code = /<Code>([^<]*)<\/Code>/.exec(text)?.[1];
  const message = /<Message>([^<]*)<\/Message>/.exec(text)?.[1];
  return [code, message].filter(Boolean).join(': ') || undefined;
}

async function answer(r: Response, read: boolean): Promise<Answer> {
  if (r.ok && read) return { status: r.status, body: Buffer.from(await r.arrayBuffer()) };
  if (r.ok) {
    await r.body?.cancel();
    return { status: r.status };
  }
  return { status: r.status, detail: await detail(r) };
}

const io: CatalogueIO = {
  async put(key, body, headers) {
    const r = await aws.fetch(objectUrl(key), { method: 'PUT', body: new Uint8Array(body), headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return answer(r, false);
  },
  async get(key) {
    const r = await aws.fetch(objectUrl(key), { method: 'GET', signal: AbortSignal.timeout(TIMEOUT_MS) });
    return answer(r, true);
  },
  async fetchPublic(url) {
    const r = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    return answer(r, true);
  },
  log: (line) => console.log(line),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
};

const plan = JSON.parse(readFileSync(planFile, 'utf8')) as Upload[];
const concurrency = Number(process.env.CATALOGUE_UPLOAD_CONCURRENCY ?? '') || undefined;
try {
  await publishPlan(plan, etag, io, { baseUrl, concurrency });
} catch (e) {
  console.error(`::error::${String((e as Error)?.message ?? e).replace(/\n/g, '%0A')}`);
  process.exit(1);
}
