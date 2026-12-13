// Exercise the same public imports and grading path as consumer submissions.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { guides } from './playground.mjs'

const mistakes = {
  'route-conflicts': [
    "findConflicts('brush', chord, context)",
    "findConflicts('brush', chord)",
  ],
  'command-palette': ["reg.status === 'disabled'", "reg.status !== 'active'"],
  'overlay-escape': [
    'ignoreDefaultPrevented: true',
    'ignoreDefaultPrevented: false',
  ],
  'physical-tools': ["useHotkey('Shift+[Slash]'", "useHotkey('?'"],
}
const dir = mkdtempSync(join(tmpdir(), 'hotkeys-check-'))
try {
  for (const task of guides) {
    const file = join(
      import.meta.dirname,
      '../packages/react-hotkeys/tests/skills',
      task,
      'solution.tsx',
    )
    const good = readFileSync(file, 'utf8').replace(
      "from '../../../src'",
      "from '@tanstack/react-hotkeys'",
    )
    const [before, after] = mistakes[task]
    const bad = good.replace(before, after)
    assert.notEqual(bad, good, 'Stale mutation for ' + task)
    writeFileSync(join(dir, 'run.json'), JSON.stringify({ task }))
    for (const code of [good, bad]) {
      writeFileSync(join(dir, 'fixture.tsx'), code)
      execFileSync(process.execPath, [
        join(import.meta.dirname, 'grade.mjs'),
        dir,
      ])
      const grade = JSON.parse(readFileSync(join(dir, 'grade.json'), 'utf8'))
      assert.deepEqual(grade, { types: true, behavior: code === good }, task)
    }
    console.log(task, 'accepted reference and rejected compiling mistake')
  }
} finally {
  rmSync(dir, { recursive: true })
}
