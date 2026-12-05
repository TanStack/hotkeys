import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * The client-rendered examples under `examples/<framework>/`, found from the
 * folders, so a new example or framework runs without a list to update. The
 * server-rendered `*FormatForDisplay-*` examples are skipped here; `ssr/`
 * tests the ones listed in `ssr/examples.ts`.
 */

/**
 * Examples with the same kind render the same headings, controls and text in
 * every framework, so one spec, `<kind>.spec.ts`, runs against all of them.
 */
export const kinds = [
  'accessibility',
  'app-hotkeys',
  'held-keys',
  'hotkey',
  'hotkey-alternates',
  'hotkey-recorder',
  'hotkey-recorder-sequences',
  'hotkey-sequences',
  'hotkeys',
  'hotkeys-sequences',
  'key-hold',
  'key-lock-state',
  'keyboard-layouts',
  'kitchen-sink',
  'scopes',
] as const

export type Kind = (typeof kinds)[number]

export interface Example {
  /** Folder under `examples/`, such as `react/useHotkey`. */
  folder: string
  /** The folder under `examples/`, such as `react`. */
  framework: string
  kind: Kind
  /** The built app's folder, which holds its `index.html`. */
  dist: string
  /** A made-up origin the built app is served from. See `fixtures.ts`. */
  origin: string
}

const EXAMPLES_DIR = fileURLToPath(new URL('../../examples/', import.meta.url))

function foldersIn(dir: string): Array<string> {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

/** Names that don't follow the `<prefix><Kind>` pattern. */
const KIND_ALIASES: Record<string, Kind> = {
  keyhold: 'key-hold',
  'is-key-held': 'key-hold',
}

/**
 * The kind of an example folder: `useHotkeyRecorder`, `injectHotkeyRecorder`,
 * `hotkey-recorder` and `create-hotkey-recorder` are all `hotkey-recorder`.
 * Returns `undefined` for a server-rendered example or an unknown name.
 */
export function kindOf(name: string): Kind | undefined {
  if (name.includes('FormatForDisplay')) return undefined
  const kebab = name
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/^(use|create|inject|get)-/, '')
  if (kebab in KIND_ALIASES) return KIND_ALIASES[kebab]
  return (kinds as ReadonlyArray<string>).includes(kebab)
    ? (kebab as Kind)
    : undefined
}

/** Angular CLI writes the app to `dist/<outputPath>/browser`. */
function distOf(folder: string): string {
  const root = `${EXAMPLES_DIR}${folder}`
  const angularJson = `${root}/angular.json`
  if (!existsSync(angularJson)) return `${root}/dist`
  const config = JSON.parse(readFileSync(angularJson, 'utf8')) as {
    projects: Record<
      string,
      { architect: { build: { options: { outputPath: string } } } }
    >
  }
  const [project] = Object.values(config.projects)
  return `${root}/${project!.architect.build.options.outputPath}/browser`
}

/** Every folder under `examples/<framework>/`. */
export function exampleFolders(): Array<string> {
  return foldersIn(EXAMPLES_DIR).flatMap((framework) =>
    foldersIn(`${EXAMPLES_DIR}${framework}`).map(
      (name) => `${framework}/${name}`,
    ),
  )
}

export const examples: Array<Example> = exampleFolders().flatMap((folder) => {
  const [framework, name] = folder.split('/') as [string, string]
  const kind = kindOf(name)
  if (!kind) return []
  return [
    {
      folder,
      framework,
      kind,
      dist: distOf(folder),
      origin: `https://${framework}-${kind}.examples.test`,
    },
  ]
})

/**
 * Console messages a test tolerates in one example, because of a known bug.
 * Each says what's wrong, so it's removed with the fix.
 */
export const knownProblems: Record<
  string,
  Array<{ match: RegExp; bug: string }>
> = {
  'svelte/kitchen-sink': [
    {
      match: /svelte\.dev\/e\/derived_inert/,
      bug: "HotkeysProvider in @tanstack/svelte-hotkeys reads every prop when any context value is read. After a route change destroys a {#key} block, a Hint's store subscription reads the provider's `scope` prop, a derived value of the destroyed block.",
    },
  ],
}

/** The examples of one kind, for a spec to run against. */
export function examplesOf(kind: Kind): Array<Example> {
  return examples.filter((example) => example.kind === kind)
}
