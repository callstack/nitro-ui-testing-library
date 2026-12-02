# Vendored packages

Tarballs here are built, not committed. `bun install` builds them through the
`preinstall` script.

- `test-renderer-1.3.1-main-b5f87c5.tgz`: [test-renderer](https://github.com/mdjastrzebski/test-renderer)
  built from `main` at
  [`b5f87c5`](https://github.com/mdjastrzebski/test-renderer/commit/b5f87c54ac543bb000c8167c9a72401514fc4c82),
  which adds the `createRefValue` root option and `TestInstance.refValue`.
  Built by `scripts/vendor-test-renderer.sh`. The build is reproducible, so the
  tarball matches the hash in `bun.lock`. Replace it with the npm release once
  one includes these APIs, and remove the script and `preinstall` with it.
