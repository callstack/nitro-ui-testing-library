// A release-it plugin that releases every public package in `packages/` with
// one shared version.
//
// The root `package.json` holds the version: release-it's npm plugin bumps it
// and publishes nothing, since the root is private. This plugin copies the new
// version to each package, updates `bun.lock`, and publishes the packages with
// `bun publish`, which turns `workspace:` dependency ranges into real versions.
//
// Packages are published before the git commit, tag and GitHub release, the
// same order as the npm plugin, so a failed publish leaves nothing pushed.
import fs from 'node:fs'
import path from 'node:path'
import { Plugin } from 'release-it'

const PACKAGES_DIR = 'packages'

export default class ReleasePackages extends Plugin {
  constructor(...args) {
    super(...args)
    this.registerPrompts({
      publish: {
        type: 'confirm',
        message: (context) => {
          const { names, tag } = context[this.namespace]
          const suffix = tag === 'latest' ? '' : ` with the "${tag}" tag`
          return `Publish ${names} to npm${suffix}?`
        },
        default: true,
      },
    })
  }

  async init() {
    const packages = readPackages()
    if (packages.length === 0) {
      throw new Error(`No public packages found in ${PACKAGES_DIR}/.`)
    }

    // All packages share the root version, so they can't drift apart.
    const rootVersion = readJson('package.json').version
    const mismatched = packages.filter((p) => p.version !== rootVersion)
    if (mismatched.length > 0) {
      const list = mismatched.map((p) => `${p.name}@${p.version}`).join(', ')
      throw new Error(`Package versions must match the root version (${rootVersion}): ${list}.`)
    }

    await this.checkAuthentication()

    this.setContext({
      packages,
      names: packages.map((p) => p.name).join(', '),
    })
  }

  // Like the npm plugin: offer `npm login` in a terminal, fail in CI.
  async checkAuthentication() {
    if (await this.isAuthenticated()) return
    if (this.config.isDryRun) {
      this.log.warn('Not authenticated with npm. A real release would stop here.')
      return
    }

    if (!this.config.isCI && process.stdin.isTTY) {
      await this.exec(['npm', 'login'], { options: { interactive: true, cache: false } })
      if (await this.isAuthenticated()) return
    }

    throw new Error('Not authenticated with npm. Run `npm login` and try again.')
  }

  isAuthenticated() {
    return this.exec('bun pm whoami', { options: { write: false, cache: false } }).then(
      () => true,
      () => false,
    )
  }

  async bump(version) {
    this.setContext({ tag: this.options.tag ?? distTag(version) })
    for (const { dir } of this.getContext('packages')) {
      const file = path.join(dir, 'package.json')
      if (this.config.isDryRun) {
        this.log.log(`! Set ${file} version to ${version}`)
      } else {
        const manifest = readJson(file)
        manifest.version = version
        fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`)
      }
    }

    // `bun.lock` records each workspace package's version.
    await this.exec('bun install')
  }

  async beforeRelease() {
    await this.step({
      task: () => this.publishAll(),
      label: `bun publish ${this.getContext('names')}`,
      prompt: 'publish',
    })
  }

  async publishAll() {
    for (const pkg of this.getContext('packages')) await this.publish(pkg)
  }

  async publish({ dir }) {
    const { isDryRun } = this.config
    const args = ['--tag', this.getContext('tag'), isDryRun && '--dry-run']
    await withoutDeviceEntries(dir, () =>
      // Inherit stdio, so `bun publish` can ask for a one-time password.
      this.exec(['bun', 'publish', ...args.filter(Boolean)], {
        options: { cwd: dir, interactive: true, write: !isDryRun },
      }),
    )
  }

  afterRelease() {
    if (this.config.isDryRun) return
    for (const { name } of this.getContext('packages')) {
      this.log.log(`🔗 https://www.npmjs.com/package/${name}`)
    }
  }
}

/**
 * Runs `publish` with the device test entries removed from `package.json`,
 * then restores it. They need `packages/device-driver`, which isn't published.
 */
export async function withoutDeviceEntries(dir, publish) {
  const file = path.join(dir, 'package.json')
  const original = fs.readFileSync(file, 'utf8')
  const manifest = JSON.parse(original)
  delete manifest.exports?.['./harness-setup']
  delete manifest.exports?.['.']?.['nitro-ui']

  try {
    fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`)
    return await publish()
  } finally {
    fs.writeFileSync(file, original)
  }
}

function readPackages() {
  return fs
    .readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(PACKAGES_DIR, entry.name))
    .filter((dir) => fs.existsSync(path.join(dir, 'package.json')))
    .map((dir) => ({ dir, ...readJson(path.join(dir, 'package.json')) }))
    .filter((manifest) => !manifest.private)
    .map(({ dir, name, version }) => ({ dir, name, version }))
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

// Pre-releases go to the tag named by their identifier (`1.0.0-beta.1` to
// `beta`), or `next` when it's a number, so `latest` stays stable.
function distTag(version) {
  const dash = version.indexOf('-')
  if (dash === -1) return 'latest'
  const id = version.slice(dash + 1).split('.')[0]
  return /^\d+$/.test(id) ? 'next' : id
}
