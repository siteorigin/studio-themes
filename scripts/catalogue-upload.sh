#!/usr/bin/env bash
# Publish what `npm run catalogue` planned (<out>/uploads.json) to the catalogue's R2 bucket, through its S3 API (R2 is
# S3-compatible: the AWS CLI is only the client, pointed at R2's endpoint, and supports the conditional writes below).
#
#   scripts/catalogue-upload.sh <uploads.json> objects                       every object in the plan but the index
#   scripts/catalogue-upload.sh <uploads.json> index <index ETag | --first>  then, once they are checked, the index
#   scripts/catalogue-upload.sh <uploads.json> renewal <index ETag>          the index alone, from a plan of nothing else
#
# - An archive, picture or previews file (`immutable`) is written only where nothing is (If-None-Match: *). If something is there
#   already, it must be the same bytes (a run that stopped part-way and ran again), or this stops: a published path
#   never changes.
# - The index is written last, and only over the index the plan was built from: If-Match with the ETag that index was
#   read with, or If-None-Match: * for the first index (--first). Another run that published in between makes this fail
#   rather than overwrite it, and that run's index stands.
# - `renewal` (the scheduled re-signing) stops before anything is written if the plan holds any object but the index:
#   the renewal's token could write anywhere in the bucket, and this is what keeps it to the index.
#
# Needs R2_BUCKET, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in the environment, and the AWS CLI v2 with
# conditional writes. It prints no secret.
set -euo pipefail
plan=${1:?uploads.json}
phase=${2:?objects, index or renewal}
etag=${3:-}
case "$phase" in
  objects) ;;
  index|renewal) [ -n "$etag" ] || { echo "::error::Give the ETag of the index the plan was built from, or --first." >&2; exit 1; } ;;
  *) echo "::error::Unknown phase $phase." >&2; exit 1 ;;
esac
# The index is written over exactly the one the plan was built from: a quoted ETag (never `*`, which matches any), or
# --first where none is published yet, which only publishing may say.
if [ "$phase" != objects ] && [ "$etag" != --first ] && ! [[ "$etag" =~ ^\"[^\"*]+\"$ ]]; then
  echo "::error::\"$etag\" is not the quoted ETag of an index." >&2
  exit 1
fi
if [ "$phase" = renewal ] && [ "$etag" = --first ]; then echo "::error::A renewal re-signs a published index." >&2; exit 1; fi
: "${R2_BUCKET:?}" "${R2_ACCOUNT_ID:?}" "${R2_ACCESS_KEY_ID:?}" "${R2_SECRET_ACCESS_KEY:?}"
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
# R2 does not take the checksums newer AWS CLIs add to every request by default.
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
endpoint="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
s3() { aws s3api --endpoint-url "$endpoint" "$@"; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

count=$(jq length "$plan")
last=$(jq -r '.[-1].key' "$plan")
[ "$last" = index.json ] || { echo "::error::The plan does not end with the index." >&2; exit 1; }
if [ "$phase" = renewal ] && [ "$count" -ne 1 ]; then
  echo "::error::The renewal may write the index alone, and this plan has $count objects." >&2
  exit 1
fi

for i in $(seq 0 $((count - 1))); do
  key=$(jq -r ".[$i].key" "$plan")
  file=$(jq -r ".[$i].file" "$plan")
  sha=$(jq -r ".[$i].sha256" "$plan")
  type=$(jq -r ".[$i].contentType" "$plan")
  cache=$(jq -r ".[$i].cacheControl" "$plan")
  immutable=$(jq -r ".[$i].immutable" "$plan")
  if [ "$phase" = objects ]; then [ "$immutable" = true ] || continue; else [ "$immutable" = true ] && continue; fi
  [ "$(sha256sum "$file" | cut -d' ' -f1)" = "$sha" ] || { echo "::error::$file is not the SHA-256 the plan has for $key." >&2; exit 1; }
  if [ "$immutable" = true ]; then
    condition=(--if-none-match '*')
  elif [ "$etag" = --first ]; then
    condition=(--if-none-match '*')
  else
    condition=(--if-match "$etag")
  fi
  if s3 put-object --bucket "$R2_BUCKET" --key "$key" --body "$file" --content-type "$type" --cache-control "$cache" \
    --metadata "sha256=$sha" "${condition[@]}" >"$tmp/out" 2>"$tmp/err"; then
    echo "put   $key"
    continue
  fi
  if ! grep -q 'PreconditionFailed\|(412)' "$tmp/err"; then
    cat "$tmp/err" >&2
    echo "::error::Writing $key failed." >&2
    exit 1
  fi
  if [ "$immutable" != true ]; then
    echo "::error::The index changed since this run read it (or one was published when none was expected): another run published first. Nothing of this run's index was written; run it again to build on the new one." >&2
    exit 1
  fi
  # Something is there already: it must be this very file.
  s3 get-object --bucket "$R2_BUCKET" --key "$key" "$tmp/existing" >/dev/null
  if [ "$(sha256sum "$tmp/existing" | cut -d' ' -f1)" = "$sha" ]; then
    echo "same  $key (already published)"
  else
    echo "::error::$key is already published with other bytes. A published path never changes." >&2
    exit 1
  fi
done
