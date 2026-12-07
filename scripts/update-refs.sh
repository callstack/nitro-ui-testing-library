#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p refs

update_ref() {
  local checkout="refs/$1"
  local remote="$2"

  if [[ ! -e "$checkout" && ! -L "$checkout" ]]; then
    git clone --depth 1 --branch main --no-recurse-submodules "$remote" "$checkout"
    return
  fi

  if [[ ! -e "$checkout/.git" ]] || [[ $(git -C "$checkout" config --get remote.origin.url) != "$remote" ]]; then
    echo "Expected a checkout of $remote at $checkout. Move it aside to clone a fresh copy." >&2
    return 1
  fi

  local changes
  changes=$(git -C "$checkout" status --porcelain --ignore-submodules=none) || return
  if [[ -n "$changes" ]]; then
    echo "Skipping $checkout because it has local changes." >&2
    return 1
  fi

  echo "Updating $checkout from origin/main"
  git -C "$checkout" fetch --no-recurse-submodules origin main || return
  git -C "$checkout" -c submodule.recurse=false merge --ff-only --no-overwrite-ignore FETCH_HEAD
}

status=0
update_ref nitro-ui https://github.com/margelo/nitro-ui.git || status=1
update_ref test-renderer https://github.com/mdjastrzebski/test-renderer.git || status=1
exit "$status"
