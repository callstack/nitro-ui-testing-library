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
nitro_core=$(npm view "nitro-ui-renderer@$version" dependencies.nitro-core)

echo "Using nitro-ui-renderer@$version with react@$react"
(
  cd packages/testing-library
  bun add --dev --exact "nitro-ui-renderer@$version" "nitro-ui-harness@$version" "react@$react"
)
(
  cd packages/device-driver
  bun add --exact "nitro-core@$nitro_core"
)

# The example app depends on the rest of the NitroUI SDK, which is released in
# lockstep with the renderer. It must use the same renderer and React as the
# packages, or contexts and hooks break across the two copies.
(
  cd examples/basic
  bun add --exact "nitro-ui-renderer@$version" "nitro-ui-core@$version" \
    "nitro-ui-navigation@$version" "nitro-ui-glass@$version" "nitro-links@$version" \
    "nitro-ui-cli@$version" "react@$react"
)
(
  cd examples/device
  bun add --exact "nitro-ui-renderer@$version" "nitro-ui-core@$version" \
    "nitro-ui-cli@$version" "react@$react"
  bun add --dev --exact "nitro-ui-harness@$version"
)

# Everything that loads NitroUI must resolve the same React: the packages and
# the example app, and the React that each package that needs it (test-renderer,
# the renderer, navigation and glass) resolves as a dependency or peer, which
# can differ from the one the app declares. The website has its own React,
# which is fine: it never loads NitroUI.
paths=(
  packages/testing-library/node_modules/react
  examples/basic/node_modules/react
  examples/device/node_modules/react
)
for package in \
  packages/testing-library/node_modules/test-renderer \
  packages/testing-library/node_modules/nitro-ui-renderer \
  examples/basic/node_modules/nitro-ui-renderer \
  examples/device/node_modules/nitro-ui-renderer \
  examples/device/node_modules/nitro-ui-harness \
  examples/basic/node_modules/nitro-ui-navigation \
  examples/basic/node_modules/nitro-ui-glass; do
  paths+=("$(realpath "$package")/../react")
done
copies=$(realpath "${paths[@]}" | sort -u)
if [[ $(echo "$copies" | wc -l | tr -d ' ') != 1 ]]; then
  echo "Expected one React copy for NitroUI, found:" >&2
  echo "$copies" >&2
  exit 1
fi
