// Reports which tracked dependencies have updates worth taking, for the agent
// skills in `.agents/skills/`: `update-nitro-ui` (the `nitro-ui` group) and
// `update-deps` (the others). Reads the repo's manifests, asks the npm registry
// for each package's `latest` release and compares it with the threshold of
// the package's group.
//
// Usage: bun scripts/check-deps.ts [group]
//   group: nitro-ui, bun, runners, runtime, build or listed. Limits the output.
//
// Exit code: 0 when the check ran, even if updates exist. 1 on a React
// mismatch in the current state, a registry failure, or a tracked package that
// is missing from the manifests. The output names which.
//
// Plain text only: no packages beyond Bun and `npm`, like
// `scripts/use-latest-nitro-ui.sh`.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

type GroupId = 'nitro-ui' | 'bun' | 'runners' | 'runtime' | 'build' | 'listed'

// Smallest kind of release that triggers an update. `renderer` is for React:
// never on its own, it must equal the React `nitro-ui-renderer` depends on.
type Threshold = 'any' | 'patch' | 'minor' | 'renderer' | 'listed'

type Release = 'major' | 'minor' | 'patch'

type Version = [number, number, number]

// Where a tracked package is declared, with its version as `x.y.z`.
type Occurrence = { where: string; version: Version }

// Packages tracked in `package.json` files, or a `special` source that isn't
// a dependency entry.
type Row = {
  group: GroupId
  threshold: Threshold
  // npm package names, or a prefix like `@babel/*`.
  packages?: string[]
  // Directories of the manifests that must declare the packages.
  manifests?: string[]
  special?: 'bun' | 'create-nitro-ui' | 'node'
}

type Tracked = {
  name: string
  // The name as shown: says where, when the package is tracked twice.
  label: string
  group: GroupId
  threshold: Threshold
  // Found in the manifests, empty when missing.
  occurrences: Occurrence[]
  // The npm package whose `latest` release is compared with the current one.
  npmName: string
  special?: Row['special']
}

type Manifest = Record<string, unknown>

type Finding = Tracked & {
  current: Version
  latest: Version
  release: Release | null
}

const ROOT = resolve(import.meta.dirname, '..')
const LIBRARY = 'packages/testing-library'
const EXAMPLE = 'examples/basic'
const WEBSITE = 'website'
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies']

const GROUPS: Record<GroupId, string> = {
  'nitro-ui': 'NitroUI',
  bun: 'Bun',
  runners: 'Runners',
  runtime: 'Runtime',
  build: 'Build',
  listed: 'Listed only',
}

// The tracked packages, in the order groups are processed. Keep in sync with
// the `update-nitro-ui` skill's package list and the `update-deps` skill's table.
const TRACKED: Row[] = [
  {
    group: 'nitro-ui',
    threshold: 'any',
    packages: ['nitro-ui-renderer'],
    manifests: [LIBRARY, EXAMPLE],
  },
  {
    group: 'nitro-ui',
    threshold: 'any',
    packages: [
      'nitro-ui-core',
      'nitro-ui-navigation',
      'nitro-ui-glass',
      'nitro-links',
      'nitro-ui-cli',
    ],
    manifests: [EXAMPLE],
  },
  { group: 'nitro-ui', threshold: 'any', special: 'create-nitro-ui' },
  {
    group: 'nitro-ui',
    threshold: 'renderer',
    packages: ['react', '@types/react'],
    manifests: [LIBRARY, EXAMPLE],
  },
  { group: 'bun', threshold: 'patch', special: 'bun' },
  {
    group: 'bun',
    threshold: 'patch',
    packages: ['@types/bun'],
    manifests: [LIBRARY, EXAMPLE, '.'],
  },
  {
    group: 'runners',
    threshold: 'minor',
    packages: ['jest', 'babel-jest', '@types/jest', '@babel/*', 'vitest'],
    manifests: [LIBRARY, EXAMPLE],
  },
  { group: 'runtime', threshold: 'patch', packages: ['test-renderer'], manifests: [LIBRARY] },
  { group: 'runtime', threshold: 'minor', packages: ['pretty-format'], manifests: [LIBRARY] },
  {
    group: 'build',
    threshold: 'minor',
    packages: ['typescript'],
    manifests: [LIBRARY, EXAMPLE, WEBSITE],
  },
  { group: 'build', threshold: 'any', packages: ['tsdown'], manifests: [LIBRARY] },
  {
    group: 'listed',
    threshold: 'listed',
    packages: ['@types/node'],
    manifests: [LIBRARY, WEBSITE],
  },
  {
    group: 'listed',
    threshold: 'listed',
    packages: ['@rspress/core', '@callstack/rspress-theme', 'react', 'react-dom', '@types/react'],
    manifests: [WEBSITE],
  },
  {
    group: 'listed',
    threshold: 'listed',
    packages: [
      'oxfmt',
      'oxlint',
      '@callstack/oxlint-preset',
      'tsrs',
      'release-it',
      '@release-it/conventional-changelog',
    ],
    manifests: ['.'],
  },
  { group: 'listed', threshold: 'listed', special: 'node' },
]

const THRESHOLD_LABELS: Record<Threshold, string> = {
  any: 'any release',
  patch: 'patch+',
  minor: 'minor+',
  renderer: 'follows nitro-ui-renderer',
  listed: 'listed only',
}

const errors: string[] = []

await main()

async function main() {
  const filter = process.argv[2]
  if (filter && !(filter in GROUPS)) {
    console.error(`Unknown group "${filter}". Groups: ${Object.keys(GROUPS).join(', ')}`)
    process.exit(2)
  }

  const tracked = expandTracked().filter((item) => !filter || item.group === filter)
  reportMissing(tracked)
  const findings = await lookUpLatest(tracked)

  const update = findings.filter((item) => item.group !== 'listed' && meetsThreshold(item))
  const listedOnly = findings.filter((item) => item.group === 'listed' && item.release)
  const rest = findings.filter((item) => !update.includes(item) && !listedOnly.includes(item))
  const react = !filter || filter === 'nitro-ui' ? await checkReact(findings) : null

  const babelNote = describeBabelNote(update, findings)
  printSection(`Update (${update.length})`, [
    ...update.map(describeUpdate),
    ...(babelNote ? [babelNote] : []),
  ])
  printSection(`Listed only (${listedOnly.length})`, listedOnly.map(describeListed))
  printSection(`Up to date / below threshold (${rest.length})`, rest.map(describeRest))
  if (react) {
    printSection('React check', react)
  }

  if (errors.length > 0) {
    console.error(`${errors.length} error(s):`)
    for (const error of errors) {
      console.error(`  ERROR ${error}`)
    }

    process.exit(1)
  }

  console.log(update.length > 0 ? `${update.length} update(s) to apply.` : 'Nothing to update.')
}

function meetsThreshold(item: Finding) {
  if (!item.release) {
    return false
  }

  switch (item.threshold) {
    case 'any':
    case 'patch':
      return true
    case 'minor':
      return item.release !== 'patch'
    case 'renderer':
    case 'listed':
      return false
  }
}

// React must equal the React `nitro-ui-renderer` depends on, for the renderer
// pinned now (a mismatch is an error) and for its latest release (a note: the
// NitroUI commit will move React with it).
async function checkReact(findings: Finding[]) {
  const lines: string[] = []

  for (const manifest of [LIBRARY, EXAMPLE]) {
    const pins = readManifestPins(manifest)
    const renderer = pins.get('nitro-ui-renderer')
    if (!renderer) {
      continue
    }

    const required = await npmView(
      `nitro-ui-renderer@${formatVersion(renderer)}`,
      'dependencies.react',
    )
    for (const name of ['react', '@types/react']) {
      const pin = pins.get(name)
      if (!pin || !required) {
        continue
      }

      const ok = formatVersion(pin) === required
      lines.push(
        `${manifest}: ${name} ${formatVersion(pin)}, nitro-ui-renderer@${formatVersion(renderer)} needs react ${required}${ok ? '' : ' MISMATCH'}`,
      )
      if (!ok) {
        errors.push(
          `React mismatch in ${manifest}: ${name} is ${formatVersion(pin)}, but nitro-ui-renderer@${formatVersion(renderer)} depends on react ${required}`,
        )
      }
    }
  }

  const renderer = findings.find((item) => item.name === 'nitro-ui-renderer')
  const react = findings.find((item) => item.name === 'react' && item.group === 'nitro-ui')
  if (renderer?.release) {
    const required = await npmView(
      `nitro-ui-renderer@${formatVersion(renderer.latest)}`,
      'dependencies.react',
    )
    if (required && react) {
      const same = required === formatVersion(react.current)
      lines.push(
        `latest nitro-ui-renderer@${formatVersion(renderer.latest)} needs react ${required} (pinned ${formatVersion(react.current)}${same ? ', unchanged' : ', moves with the NitroUI update'})`,
      )
    }
  }

  return lines
}

async function lookUpLatest(tracked: Tracked[]) {
  const latestVersions = await Promise.all(
    tracked.map(async (item) => {
      if (item.special === 'node') {
        return nodeLatestLts()
      }

      const latest = await npmView(`${item.npmName}@latest`, 'version')

      return latest ? parseVersion(latest) : null
    }),
  )

  const findings: Finding[] = []
  tracked.forEach((item, index) => {
    const latest = latestVersions[index]
    if (!latest || item.occurrences.length === 0) {
      return
    }

    const current = lowest(item.occurrences)
    findings.push({ ...item, current, latest, release: releaseKind(current, latest) })
  })

  return findings
}

// The packages and sources of every row, with where each is declared now.
function expandTracked() {
  const result = TRACKED.flatMap((row) =>
    row.special
      ? [trackSpecial(row, row.special)]
      : (row.packages ?? []).flatMap((pattern) => trackPattern(row, pattern)),
  )

  for (const item of result) {
    if (result.filter((other) => other.name === item.name).length > 1) {
      item.label = `${item.name} (${item.occurrences.map((occurrence) => occurrence.where).join(', ')})`
    }
  }

  return result
}

function trackSpecial(row: Row, special: NonNullable<Row['special']>): Tracked {
  return {
    name: specialLabel(special),
    label: specialLabel(special),
    npmName: special,
    group: row.group,
    threshold: row.threshold,
    occurrences: readSpecial(special),
    special,
  }
}

function trackPattern(row: Row, pattern: string): Tracked[] {
  const manifests = row.manifests ?? []
  const declared = manifests.flatMap((manifest) => {
    const entries = dependencyEntries(readManifest(manifest))
    const names = matchNames(pattern, entries)

    // A package must be declared in every manifest the table lists.
    if (names.length === 0 && !pattern.endsWith('/*')) {
      errors.push(`Tracked package ${pattern} is missing from ${join(manifest, 'package.json')}`)
    }

    return names.map((name) => ({ name, manifest, spec: entries.get(name) ?? '' }))
  })

  if (declared.length === 0 && pattern.endsWith('/*')) {
    errors.push(`No package matching ${pattern} in ${manifests.join(', ')}`)
  }

  const found = new Map<string, Occurrence[]>()
  for (const { name, manifest, spec } of declared) {
    const version = tryParseVersion(spec)
    if (version) {
      found.set(name, [...(found.get(name) ?? []), { where: manifest, version }])
    }
  }

  return [...found].map(([name, occurrences]) => ({
    name,
    label: name,
    npmName: name,
    group: row.group,
    threshold: row.threshold,
    occurrences,
  }))
}

function reportMissing(tracked: Tracked[]) {
  for (const item of tracked) {
    if (item.occurrences.length === 0) {
      errors.push(`Tracked package ${item.name} has no readable version in the manifests`)
    }
  }
}

function readSpecial(kind: NonNullable<Row['special']>): Occurrence[] {
  switch (kind) {
    case 'bun': {
      const manifest = readManifest('.')
      const match = /^bun@(.+)$/.exec(readString(manifest, 'packageManager'))
      const version = match?.[1] ? tryParseVersion(match[1]) : null

      return version ? [{ where: 'package.json packageManager', version }] : []
    }
    case 'create-nitro-ui': {
      const file = join(EXAMPLE, 'README.md')
      const match = /create-nitro-ui@(\d+\.\d+\.\d+)/.exec(readText(file))

      return match?.[1] ? [{ where: `${file} template line`, version: parseVersion(match[1]) }] : []
    }
    case 'node': {
      const occurrences: Occurrence[] = []
      const workflows = join(ROOT, '.github/workflows')
      for (const file of existsSync(workflows) ? readdirSync(workflows) : []) {
        const text = readText(join('.github/workflows', file))
        for (const match of text.matchAll(/node-version:\s*['"]?(\d+)/g)) {
          occurrences.push({ where: file, version: parseVersion(match[1] ?? '') })
        }
      }

      return occurrences
    }
  }
}

function specialLabel(kind: NonNullable<Row['special']>) {
  switch (kind) {
    case 'bun':
      return 'bun (packageManager)'
    case 'create-nitro-ui':
      return 'create-nitro-ui (template)'
    case 'node':
      return 'Node (CI workflows)'
  }
}

// The latest LTS release of Node, as its major version: CI pins only the major.
async function nodeLatestLts(): Promise<Version | null> {
  try {
    const response = await fetch('https://nodejs.org/dist/index.json')
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the documented shape of the release list
    const releases = (await response.json()) as { version: string; lts: string | false }[]
    const versions = releases
      .filter((release) => release.lts)
      .map((release) => parseVersion(release.version))
    const latest = versions.sort(compare).at(-1)

    return latest ? [latest[0], 0, 0] : null
  } catch (error) {
    errors.push(`Registry failure: could not read the Node release list (${String(error)})`)

    return null
  }
}

// Asks npm for one field of a package, e.g. `version` of `jest@latest`.
async function npmView(spec: string, field: string) {
  const child = Bun.spawn(['npm', 'view', spec, field], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [out, err] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ])

  if (child.exitCode !== 0 || !out.trim()) {
    const reason = err.trim().split('\n')[0] ?? 'no output'
    errors.push(`Registry failure: npm view ${spec} ${field} (${reason})`)

    return null
  }

  return out.trim()
}

function readManifestPins(dir: string) {
  return new Map(
    [...dependencyEntries(readManifest(dir))].flatMap(([name, spec]) => {
      const version = tryParseVersion(spec)

      return version ? [[name, version] as const] : []
    }),
  )
}

// `name -> range` for the fields that install a package (not peers, whose
// floors are kept on purpose).
function dependencyEntries(manifest: Manifest | null) {
  const entries = new Map<string, string>()
  for (const field of DEPENDENCY_FIELDS) {
    for (const [name, spec] of Object.entries(manifest?.[field] ?? {})) {
      entries.set(name, String(spec))
    }
  }

  return entries
}

function readString(manifest: Manifest | null, field: string) {
  const value = manifest?.[field]

  return typeof value === 'string' ? value : ''
}

function matchNames(pattern: string, entries: Map<string, string>) {
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -1)

    return [...entries.keys()].filter((name) => name.startsWith(prefix))
  }

  return entries.has(pattern) ? [pattern] : []
}

function readManifest(dir: string): Manifest | null {
  const text = readText(join(dir, 'package.json'))

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- package.json files in this repo are objects
  return text ? (JSON.parse(text) as Manifest) : null
}

function readText(file: string) {
  const path = join(ROOT, file)

  return existsSync(path) ? readFileSync(path, 'utf8') : ''
}

// Versions are plain `x.y.z`, possibly behind a range prefix (`^`, `~`, `>=`)
// or `bun@`, and a bare major for Node. Anything else is not a version.
function tryParseVersion(spec: string): Version | null {
  const match = /(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(spec)
  if (!match || spec.includes(':') || spec.includes('/')) {
    return null
  }

  return [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)]
}

function parseVersion(spec: string): Version {
  const version = tryParseVersion(spec)
  if (!version) {
    throw new Error(`Not a version: ${spec}`)
  }

  return version
}

function formatVersion(version: Version, short = false) {
  return short ? String(version[0]) : version.join('.')
}

function lowest(occurrences: Occurrence[]) {
  return occurrences.map((item) => item.version).reduce((a, b) => (compare(a, b) <= 0 ? a : b))
}

function compare(a: Version, b: Version) {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
}

// What kind of release `latest` is over `current`, or null when it isn't newer.
function releaseKind(current: Version, latest: Version): Release | null {
  if (compare(latest, current) <= 0) {
    return null
  }

  if (latest[0] !== current[0]) {
    return 'major'
  }

  return latest[1] !== current[1] ? 'minor' : 'patch'
}

function describeUpdate(item: Finding) {
  return `${row(item)}  [${GROUPS[item.group]}, threshold ${THRESHOLD_LABELS[item.threshold]}] ${item.release ?? ''}${differs(item)}`
}

function describeListed(item: Finding) {
  return `${row(item)}  ${item.release ?? ''}${differs(item)}`
}

function describeRest(item: Finding) {
  if (item.threshold === 'renderer') {
    return `${item.label} ${formatVersion(item.current)}  (${THRESHOLD_LABELS.renderer}, never updated on its own)`
  }

  if (!item.release) {
    const ahead = compare(item.current, item.latest) > 0 ? ' (ahead of latest)' : ''

    return `${item.label} ${formatVersion(item.current, item.special === 'node')}  up to date${ahead}`
  }

  return `${row(item)}  ${item.release}, below threshold ${THRESHOLD_LABELS[item.threshold]}`
}

// Jest, babel-jest and the `@babel/*` packages move together: when part of the
// set is flagged, the rest comes along even if it is below the threshold.
function describeBabelNote(update: Finding[], findings: Finding[]) {
  const inSet = (item: Finding) =>
    (item.group === 'runners' && ['jest', 'babel-jest'].includes(item.name)) ||
    item.name.startsWith('@babel/')
  const behind = findings.filter((item) => inSet(item) && item.release)
  const flagged = behind.filter((item) => update.includes(item))
  const rest = behind.filter((item) => !update.includes(item))
  if (flagged.length === 0 || rest.length === 0) {
    return null
  }

  return `NOTE: Jest, babel-jest and @babel/* move together: also bump ${rest.map((item) => item.name).join(', ')} to latest`
}

function row(item: Finding) {
  const node = item.special === 'node'

  return `${item.label} ${formatVersion(item.current, node)} -> ${formatVersion(item.latest, node)}`
}

// Occurrences of one package can sit at different versions: say so.
function differs(item: Finding) {
  const short = item.special === 'node'
  const versions = new Set(
    item.occurrences.map((occurrence) => formatVersion(occurrence.version, short)),
  )
  if (versions.size === 1) {
    return ''
  }

  const where = item.occurrences.map(
    (occurrence) => `${occurrence.where} ${formatVersion(occurrence.version, short)}`,
  )

  return `  (versions differ: ${where.join(', ')})`
}

function printSection(title: string, lines: string[]) {
  console.log(title)
  for (const line of lines) {
    console.log(`  ${line}`)
  }

  console.log('')
}
