import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

// Editors re-check a file on every keystroke, and `tsc` doesn't show that
// cost. `defineAppHotkeys` once took over a second per keystroke for 300
// declarations, about eight times the same declarations checked with
// `as const satisfies`, because each literal in the call was checked against
// a contextual type that held the chord union. This test types a hotkey
// string through the language service and compares the two. It compares the
// best of several interleaved runs as a ratio, so a slower machine or a pause
// in one run is unlikely to fail it.

const testsDir = import.meta.dirname
const srcIndex = path.join(testsDir, '../src/index')

function declarations(count: number): string {
  const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const lines = [`  'target': { hotkey: 'Mod+K', meta: { name: 'Target' } },`]
  for (let i = 1; i < count; i++) {
    const key = keys[i % keys.length]
    lines.push(
      i % 2 === 0
        ? `  'sequence.${i}': { hotkey: ['G', '${key}'], meta: { name: 'Sequence ${i}' }, options: { timeout: 800 } },`
        : `  'chord.${i}': { hotkey: 'Mod+Alt+${key}', meta: { name: 'Chord ${i}' }, options: { requireReset: true } },`,
    )
  }
  return `{\n${lines.join('\n')}\n}`
}

const files = {
  define: [
    `import { defineAppHotkeys } from ${JSON.stringify(srcIndex)}`,
    `export const appHotkeys = defineAppHotkeys(${declarations(300)})`,
  ].join('\n'),
  satisfies: [
    `import type { AppHotkeyInput } from ${JSON.stringify(srcIndex)}`,
    `export const appHotkeys = ${declarations(300)} as const satisfies Record<string, AppHotkeyInput>`,
  ].join('\n'),
}

function createService() {
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
  }
  const texts = new Map<string, string>()
  const versions = new Map<string, number>()
  for (const [name, text] of Object.entries(files)) {
    texts.set(path.join(testsDir, `__latency-${name}.ts`), text)
  }
  const service = ts.createLanguageService({
    getScriptFileNames: () => [...texts.keys()],
    getScriptVersion: (file) => String(versions.get(file) ?? 0),
    getScriptSnapshot: (file) => {
      const text = texts.get(file) ?? ts.sys.readFile(file)
      return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text)
    },
    getCurrentDirectory: () => testsDir,
    getCompilationSettings: () => options,
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: (file) => texts.has(file) || ts.sys.fileExists(file),
    readFile: (file) => texts.get(file) ?? ts.sys.readFile(file),
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
  })

  /**
   * Retypes `'Mod+K'`. Returns the slowest keystroke in milliseconds, and
   * the errors and completions at the partial `'Mod+'`, which show the call
   * was checked.
   */
  function typeHotkey(name: keyof typeof files) {
    const file = path.join(testsDir, `__latency-${name}.ts`)
    const original = files[name]
    const start = original.indexOf(`'Mod+K'`) + 1
    service.getSemanticDiagnostics(file)
    let slowest = 0
    let errors = 0
    let completions = 0
    for (const step of ['Mod+', 'Mod+S', 'Mod+Sh', 'Mod+Shift+K']) {
      texts.set(
        file,
        original.slice(0, start) + step + original.slice(start + 5),
      )
      versions.set(file, (versions.get(file) ?? 0) + 1)
      const begin = performance.now()
      const diagnostics = service.getSemanticDiagnostics(file)
      const list = service.getCompletionsAtPosition(
        file,
        start + step.length,
        {},
      )
      slowest = Math.max(slowest, performance.now() - begin)
      if (step === 'Mod+') {
        errors = diagnostics.length
        completions = list?.entries.length ?? 0
      }
    }
    return { slowest, errors, completions }
  }

  return { typeHotkey }
}

describe('defineAppHotkeys editor latency', () => {
  it('re-checks 300 declarations about as fast as `satisfies`', () => {
    const { typeHotkey } = createService()
    // Warm up the checker caches that both files share.
    typeHotkey('satisfies')
    let satisfies = Infinity
    let define = Infinity
    let checked = { errors: 0, completions: 0 }
    for (let run = 0; run < 2; run++) {
      satisfies = Math.min(satisfies, typeHotkey('satisfies').slowest)
      const result = typeHotkey('define')
      define = Math.min(define, result.slowest)
      checked = result
    }
    // The partial hotkey is an error and the chords are offered, so the
    // language service checked the call rather than an `any`.
    expect(checked.errors).toBe(1)
    expect(checked.completions).toBeGreaterThan(1000)
    // About 0.8 with this fix and 8.4 without it.
    expect(define / satisfies).toBeLessThan(4)
    // Shared CI runners check this many times slower than a laptop.
  }, 180_000)
})
