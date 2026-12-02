#!/usr/bin/env bash
# Builds the vendored test-renderer tarball that `package.json` installs from
# `vendor/`. It's built from a pinned commit on test-renderer's `main`, which
# has `createRefValue` but isn't released yet. Delete this script and the
# `vendor/` dependency once a release includes it.
#
# The build is reproducible: the tarball's hash must match `bun.lock`, so
# `bun install --frozen-lockfile` keeps working.
set -euo pipefail

REPO=https://github.com/mdjastrzebski/test-renderer
COMMIT=b5f87c54ac543bb000c8167c9a72401514fc4c82
OUTPUT=vendor/test-renderer-1.3.1-main-b5f87c5.tgz

cd "$(dirname "$0")/.."
if [[ -f "$OUTPUT" ]]; then
  exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

echo "Building $OUTPUT from $REPO@$COMMIT"
git -c advice.detachedHead=false clone --quiet "$REPO" "$work/test-renderer"
git -C "$work/test-renderer" checkout --quiet "$COMMIT"
(
  cd "$work/test-renderer"
  bun install --frozen-lockfile >/dev/null
  bun run build >/dev/null
  npm pack --silent --pack-destination "$work" >/dev/null
)

mkdir -p vendor
mv "$work"/test-renderer-*.tgz "$OUTPUT"
