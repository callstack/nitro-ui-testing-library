#!/usr/bin/env bash
# Switches the installed NitroUI to its latest release, for CI's "latest" jobs.
# `nitro-ui-renderer` pins React as a regular dependency, so React is moved to
# the same exact version: a second React copy breaks hooks. Changes
# `package.json` and `bun.lock` in place; don't commit the result.
#
# Set `NITRO_UI_VERSION` to try a specific version instead of the latest.
set -euo pipefail

cd "$(dirname "$0")/.."

version=${NITRO_UI_VERSION:-$(npm view nitro-ui-renderer@latest version)}
react=$(npm view "nitro-ui-renderer@$version" dependencies.react)

echo "Using nitro-ui-renderer@$version with react@$react"
bun add --dev --exact "nitro-ui-renderer@$version" "react@$react"

copies=$(find node_modules/.bun -maxdepth 1 -name 'react@*' | wc -l | tr -d ' ')
if [[ "$copies" != 1 ]]; then
  echo "Expected one React copy, found $copies:" >&2
  find node_modules/.bun -maxdepth 1 -name 'react@*' >&2
  exit 1
fi
