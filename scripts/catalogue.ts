/**
 * The theme catalogue index (siteorigin/studio#4979), built from the index published now and the releases a release
 * run signed, signed with the catalogue key, with the plan of uploads that publishes it (shared/catalogue.ts).
 *
 *   npm run catalogue -- --releases <dir> --current <index.json>   the next index: every release in <dir> (a release
 *                                                                   run's sopack-release artifact) that it does not
 *                                                                   list yet, and catalogue/revoked.json's revocations
 *   npm run catalogue -- --releases <dir> --first                  the first index, when none is published
 *   npm run catalogue -- --renew --current <index.json>            the published index re-signed at the next sequence
 *                                                                   with a fresh expiry, the reviewed featured order,
 *                                                                   ratings and launch dates, and no release changed
 *
 * Options: `--out <dir>` (default .tmp/catalogue), `--base-url <url>` (CATALOGUE_BASE_URL, or
 * https://themes.siteorigin.com/), `--key-id <id>` (siteorigin-catalogue-2026 unless given), `--key-file <file>`,
 * `--require-production`, and `--now <ISO time>` for tests. It writes `<out>/index.json`, the signed file to publish,
 * `<out>/previews/`, the previews file of each listed release that had none (every cover and full-length capture it has,
 * which the index then leaves out but for the covers a gallery opens with), and `<out>/uploads.json`, the objects to
 * upload in order (archives, pictures and previews files, then the index), each with its key, local file, SHA-256,
 * content type and cache headers. It says how many bytes the signed index will be, and how many Studio's limit leaves,
 * before it signs.
 *
 * The catalogue key is SiteOrigin's Ed25519 key, given as PEM in SOPACK_CATALOGUE_KEY or in the file `--key-file`
 * names; it must be the key the pinned Studio trusts under `--key-id`. Without one, the index is signed with this
 * repository's catalogue test key and is not publishable: the command says so, and `--require-production` fails
 * instead. With `--require-production`, every release must also be publishable and signed with a key the pinned
 * Studio trusts for theme code. This file takes SOPACK_CATALOGUE_KEY out of the environment before any other module
 * of this repository or Studio loads (only catalogue-key.ts, which holds it and imports nothing), then runs the
 * command (catalogue-run.ts).
 */
import { holdCatalogueKey } from './catalogue-key';

holdCatalogueKey(process.env.SOPACK_CATALOGUE_KEY);
delete process.env.SOPACK_CATALOGUE_KEY;
await import('./catalogue-run');
