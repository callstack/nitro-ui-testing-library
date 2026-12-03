#!/usr/bin/env bash
# Switches the installed NitroUI to its latest release, for CI's "latest" jobs.
# `nitro-ui-renderer` pins React as a regular dependency, so React is moved to
# the same exact version: a second React copy breaks hooks. Changes the
# `package.json` of every package and example, and `bun.lock`, in place; don't
# commit the result.
#
# Set `NITRO_UI_VERSION` to try a specific version instead of the latest.
set -euo pipefail

cd "$(dirname "$0")/.."

version=${NITRO_UI_VERSION:-$(npm view nitro-ui-renderer@latest version)}
react=$(npm view "nitro-ui-renderer@$version" dependencies.react)

echo "Using nitro-ui-renderer@$version with react@$react"
(
  cd packages/nitro-ui-testing-library
  bun add --dev --exact "nitro-ui-renderer@$version" "react@$react"
)

# The example app depends on the rest of the NitroUI SDK, which is released in
# lockstep with the renderer. It must use the same renderer and React as the
# packages, or contexts and hooks break across the two copies.
(
  cd examples/basic
  bun add --exact "nitro-ui-renderer@$version" "nitro-ui-core@$version" \
    "nitro-ui-navigation@$version" "nitro-ui-glass@$version" "nitro-ui-cli@$version" \
    "react@$react"
)

copies=$(find node_modules/.bun -maxdepth 1 -name 'react@*' | wc -l | tr -d ' ')
if [[ "$copies" != 1 ]]; then
  echo "Expected one React copy, found $copies:" >&2
  find node_modules/.bun -maxdepth 1 -name 'react@*' >&2
  exit 1
fi
