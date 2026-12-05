import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { exampleFolders, examples, kindOf, kinds } from './examples'
import { expect, test } from './fixtures'

for (const example of examples) {
  test(
    `${example.folder} loads without errors`,
    { tag: `@${example.framework}` },
    async ({ openExample }) => {
      // The fixture fails the test on a console error or warning.
      await openExample(example)
    },
  )
}

test('every example folder has a kind, and every kind has a spec', () => {
  const unknown = exampleFolders().filter(
    (folder) =>
      !folder.includes('FormatForDisplay') && !kindOf(folder.split('/')[1]!),
  )
  // Add a new kind to `kinds` in examples.ts, and a spec for it.
  expect(unknown).toEqual([])

  const missingSpecs = kinds.filter(
    (kind) =>
      !existsSync(fileURLToPath(new URL(`./${kind}.spec.ts`, import.meta.url))),
  )
  expect(missingSpecs).toEqual([])
})

test('every example has a build script', () => {
  // Without one, `pnpm test:e2e:examples` doesn't build the example, and a
  // stale `dist` folder from an older version can pass its tests locally.
  const unbuilt = examples
    .filter((example) => {
      const pkg = JSON.parse(
        readFileSync(
          fileURLToPath(
            new URL(
              `../../examples/${example.folder}/package.json`,
              import.meta.url,
            ),
          ),
          'utf8',
        ),
      ) as { scripts?: Record<string, string> }
      return !pkg.scripts?.build
    })
    .map((example) => example.folder)
  expect(unbuilt).toEqual([])
})
