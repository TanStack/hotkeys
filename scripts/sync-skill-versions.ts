import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'

// Each SKILL.md records the version of the package that ships it, as
// `metadata.library_version`, and the planning records in `_artifacts` record
// the core version as `library.version`. Without `--write`, this fails when one
// differs from its package.json. With `--write`, it rewrites them and records
// the change as reviewed, which `changeset:version` does for every release.

interface VersionFile {
  path: string
  /** The name of the version field, for messages. */
  field: string
  /** Matches the field, with the groups `before`, `quote` and `version`. */
  pattern: RegExp
  /** Limits the search to part of the file, such as the front matter. */
  within?: RegExp
  packageJsonPath: string
}

interface Rewrite {
  path: string
  packageJsonPath: string
  from: string
  to: string
  /** The file as read. */
  source: string
  /** The file with the new version. */
  content: string
}

interface ReviewItem {
  id: string
  changedFiles: Array<string>
  /** The SHA-256 of each file the item covers, as Intent read it. */
  snapshot?: Record<string, string>
  outcome?: string
  reason?: string
  evidence?: Array<string>
}

interface ReviewReport {
  items: Array<ReviewItem>
}

const root = join(import.meta.dirname, '..')
const write = process.argv.includes('--write')
const corePackageJsonPath = 'packages/hotkeys/package.json'

const frontmatter = /^\uFEFF?---\r?\n[\s\S]*?\r?\n---/
// The value stops at whitespace, so a comment after it is kept. YAML starts a
// comment only at a `#` that follows whitespace.
const value =
  /(?<quote>['"]?)(?<version>[^'"\s]*)\k<quote>(?=(?:[ \t]+#.*|[ \t]*)\r?$)/
// Each key is matched as a direct child of its mapping, at two spaces, so the
// same text inside a block scalar such as `description` is not the field.
const skillVersion = new RegExp(
  /^(?<before>metadata:\r?\n(?:(?:[ \t].*)?\r?\n)*? {2}library_version:[ \t]*)/
    .source + value.source,
  'm',
)
const artifactVersion = new RegExp(
  /^(?<before>library:\r?\n(?:(?:[ \t].*)?\r?\n)*? {2}version:[ \t]*)/.source +
    value.source,
  'm',
)

const files: Array<VersionFile> = [
  ...globSync('packages/*/skills/**/SKILL.md', { cwd: root })
    .sort()
    .map((path) => ({
      path,
      field: 'metadata.library_version',
      pattern: skillVersion,
      within: frontmatter,
      packageJsonPath: `${path.slice(0, path.indexOf('/skills/'))}/package.json`,
    })),
  ...['_artifacts/domain_map.yaml', '_artifacts/skill_tree.yaml'].map(
    (path) => ({
      path,
      field: 'library.version',
      pattern: artifactVersion,
      packageJsonPath: corePackageJsonPath,
    }),
  ),
]

function readPackage(path: string): { name: string; version: string } {
  return JSON.parse(readFileSync(join(root, path), 'utf8')) as {
    name: string
    version: string
  }
}

function intent(...args: Array<string>): string {
  return execFileSync('pnpm', ['exec', 'intent', ...args], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function reviewReport(): ReviewReport {
  return JSON.parse(intent('maintainer', 'review', '--json')) as ReviewReport
}

const problems: Array<string> = []
const rewrites: Array<Rewrite> = []

for (const file of files) {
  const { name, version } = readPackage(file.packageJsonPath)
  const source = readFileSync(join(root, file.path), 'utf8')
  const scope = file.within?.exec(source)
  const match = file.pattern.exec(file.within ? (scope?.[0] ?? '') : source)
  const {
    before = '',
    quote = '',
    version: recorded = '',
  } = match?.groups ?? {}

  if (!match || !recorded) {
    problems.push(`${file.path}: ${file.field} is missing`)
    continue
  }
  if (recorded === version) continue

  const start = (scope?.index ?? 0) + match.index + before.length + quote.length
  rewrites.push({
    path: file.path,
    packageJsonPath: file.packageJsonPath,
    from: recorded,
    to: version,
    source,
    content:
      source.slice(0, start) + version + source.slice(start + recorded.length),
  })
  if (!write) {
    problems.push(
      `${file.path}: ${file.field} is ${recorded}, but ${name} is ${version}`,
    )
  }
}

// Report every problem before writing anything, so a run that fails
// validation changes no file.
if (problems.length > 0) {
  console.error(problems.join('\n'))
  if (!write && rewrites.length > 0) {
    console.error('\nRun `pnpm skills:versions:fix` to update the versions.')
  }
  process.exit(1)
}

if (rewrites.length === 0) {
  console.log(`All ${files.length} versions match their packages.`)
  process.exit(0)
}

// Intent treats an edited SKILL.md or planning record as a change to review,
// and an unrecorded one fails `intent maintainer check` on every later pull
// request. Read what is pending before the rewrite, so those stay pending.
const alreadyPending = new Set(reviewReport().items.map((item) => item.id))

function read(path: string): string {
  return readFileSync(join(root, path), 'utf8')
}

function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex')
}

// The report above takes a few seconds. Don't overwrite an edit saved since.
const edited = rewrites.filter(
  (rewrite) => read(rewrite.path) !== rewrite.source,
)
if (edited.length > 0) {
  console.error(
    `These files changed while this ran. Run the fix again:\n${edited.map((rewrite) => rewrite.path).join('\n')}`,
  )
  process.exit(1)
}

const written = new Map<string, Rewrite>()
let recordedCount = 0
try {
  for (const rewrite of rewrites) {
    writeFileSync(join(root, rewrite.path), rewrite.content)
    written.set(rewrite.path, rewrite)
    console.log(`${rewrite.path}: ${rewrite.from} -> ${rewrite.to}`)
  }

  const report = reviewReport()
  for (const item of report.items) {
    if (alreadyPending.has(item.id) || item.changedFiles.length === 0) continue
    // A version-only change is a file this run wrote that Intent read exactly
    // as written. Anything else stays pending.
    const versionOnly = item.changedFiles.every((file) => {
      const rewrite = written.get(file)
      return rewrite && item.snapshot?.[file] === sha256(rewrite.content)
    })
    if (!versionOnly) continue
    item.outcome = 'no-change'
    item.reason =
      'Release version bump. Only the recorded library version changed, to match package.json.'
    item.evidence = [
      ...new Set(
        item.changedFiles.map(
          (file) => written.get(file)?.packageJsonPath ?? file,
        ),
      ),
    ]
    recordedCount++
  }

  if (recordedCount > 0) {
    const directory = mkdtempSync(join(tmpdir(), 'hotkeys-skill-versions-'))
    try {
      const reportPath = join(directory, 'review.json')
      writeFileSync(reportPath, JSON.stringify(report, null, 2))
      intent('maintainer', 'review', '--record', reportPath)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  }
} catch (error) {
  // A rewrite without its recorded review would look finished on the next run,
  // so undo the rewrites, except in a file edited since.
  for (const rewrite of written.values()) {
    if (read(rewrite.path) === rewrite.content) {
      writeFileSync(join(root, rewrite.path), rewrite.source)
    }
  }
  console.error(
    'Could not record the review outcomes, so the version changes were undone.',
  )
  throw error
}

console.log(
  `Updated ${rewrites.length} file(s) and recorded ${recordedCount} review outcome(s).`,
)
