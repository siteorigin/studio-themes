#!/usr/bin/env bash
# Delete from the catalogue's R2 bucket the archives, covers, renders and previews files that neither the published index
# nor a previews file it names lists any more (a replaced release's pictures and their previews file, whose archive the
# index keeps archived, and a withdrawn release's archive), 14 days after the release that stopped naming them was published (shared/catalogue.ts SWEEP_GRACE_MS), so no app or person still
# looking at the old release finds its files gone. The Catalogue workflow runs it daily.
#
#   scripts/catalogue-sweep.sh            delete what is due, and list what is waiting
#   scripts/catalogue-sweep.sh --dry-run  list both, delete nothing
#
# What to delete is worked out afresh each run from the bucket's listing, the published index (checked as an app checks
# it, against the keys the pinned Studio trusts) and the previews files it names, so a run that stopped part-way loses
# nothing. Only an archive (`releases/<id>/<version>/<sha256>.sopack`), a cover (`covers/<sha256>.webp`), a render
# (`renders/<sha256>.webp`) or a previews file (`previews/<sha256>.json`) is ever deleted, never the index, and nothing is
# deleted if a previews file the index names can't be read, or if the index changed while the run worked it out.
#
# Needs R2_BUCKET, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in the environment (CATALOGUE_BASE_URL
# optional), and the AWS CLI v2. It prints no secret.
set -euo pipefail
dry=false
case "${1:-}" in
  '') ;;
  --dry-run) dry=true ;;
  *) echo "::error::Unknown argument $1." >&2; exit 1 ;;
esac
: "${R2_BUCKET:?}" "${R2_ACCOUNT_ID:?}" "${R2_ACCESS_KEY_ID:?}" "${R2_SECRET_ACCESS_KEY:?}"
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
endpoint="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
s3() { aws s3api --endpoint-url "$endpoint" "$@"; }
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

s3 get-object --bucket "$R2_BUCKET" --key index.json "$tmp/index.json" --output json >"$tmp/index.meta"
etag=$(jq -r .ETag "$tmp/index.meta")
# Every archive, cover, render and previews file, every page of the listing (the CLI follows the continuation tokens).
for prefix in releases/ covers/ renders/ previews/; do
  s3 list-objects-v2 --bucket "$R2_BUCKET" --prefix "$prefix" --output json >"$tmp/list-${prefix%/}.json"
done
jq -s '[.[] | .Contents // [] | .[] | { key: .Key, lastModified: .LastModified }]' "$tmp"/list-*.json >"$tmp/objects.json"

# The previews files the index names, whose pictures are in use as if the index listed them. One that can't be fetched
# stops the sweep here; the plan checks each is the very file the index names, and that none is missing.
mkdir "$tmp/previews"
jq -r '.payload | @base64d' "$tmp/index.json" | jq -r '.themes[].releases[].offers.previews.sha256 // empty' >"$tmp/previews.txt"
while read -r sha; do
  [[ "$sha" =~ ^[0-9a-f]{64}$ ]] || { echo "::error::The index names a previews file by \"$sha\", which is no SHA-256: nothing was deleted." >&2; exit 1; }
  s3 get-object --bucket "$R2_BUCKET" --key "previews/$sha.json" "$tmp/previews/$sha.json" >/dev/null </dev/null \
    || { echo "::error::The index names previews/$sha.json, which could not be read: nothing was deleted." >&2; exit 1; }
done <"$tmp/previews.txt"

(cd "$root" && npm run --silent catalogue:sweep -- --current "$tmp/index.json" --previews "$tmp/previews" --objects "$tmp/objects.json" --out "$tmp/plan.json")

jq -r '.waiting[]' "$tmp/plan.json" | sed 's/^/wait  /'
count=$(jq '.remove | length' "$tmp/plan.json")
if [ "$count" -eq 0 ]; then echo "Nothing to delete."; exit 0; fi
# The same rule as SWEEPABLE_KEY in shared/catalogue.ts.
removable='^(releases/[a-z0-9][a-z0-9-]*/[0-9A-Za-z.+-]+/[0-9a-f]{64}\.sopack|(covers|renders)/[0-9a-f]{64}\.webp|previews/[0-9a-f]{64}\.json)$'
jq -r '.remove[]' "$tmp/plan.json" >"$tmp/remove.txt"
while read -r key; do
  [[ "$key" =~ $removable ]] || { echo "::error::$key is not an archive, cover, render or previews file: nothing was deleted." >&2; exit 1; }
done <"$tmp/remove.txt"
if $dry; then sed 's/^/would delete  /' "$tmp/remove.txt"; exit 0; fi
# The index the plan was worked out from must still be the one published.
now_etag=$(s3 head-object --bucket "$R2_BUCKET" --key index.json --query ETag --output text)
[ "$now_etag" = "$etag" ] || { echo "::error::The index changed while the sweep worked: nothing was deleted. Run it again." >&2; exit 1; }
while read -r key; do
  s3 delete-object --bucket "$R2_BUCKET" --key "$key" >/dev/null
  echo "del   $key"
done <"$tmp/remove.txt"
echo "Deleted $count archives, pictures and previews files the index no longer names."
