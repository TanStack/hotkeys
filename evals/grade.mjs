import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { caseDirectory } from './playground.mjs'
import { scoreSubmission } from './signals.mjs'

const root = resolve(import.meta.dirname, '..')
const pkg = join(root, 'packages/react-hotkeys')
const bin = join(root, 'node_modules/.bin')
const cache = join(pkg, '.cache')
mkdirSync(cache, { recursive: true })
for (const path of process.argv.slice(2)) {
  const dir = resolve(path)
  const { task, mode } = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'))
  const scratch = mkdtempSync(join(cache, 'grade-'))
  try {
    const submission = join(scratch, 'fixture.tsx')
    copyFileSync(join(dir, 'fixture.tsx'), submission)
    function check(command, args) {
      const result = spawnSync(
        command === 'chromium' ? process.execPath : join(bin, command),
        args,
        {
          cwd: pkg,
          encoding: 'utf8',
          env: { ...process.env, HOTKEYS_SKILL_SUBMISSION: submission },
          timeout: 60000,
        },
      )
      if (result.error) throw result.error
      const log = result.stdout + result.stderr
      writeFileSync(join(dir, command + '.log'), log)
      if (command === 'vitest' && !log.includes('grades the submission'))
        throw Error('Submission did not run. See ' + dir + '/vitest.log')
      if (
        command === 'chromium' &&
        result.status !== 0 &&
        !log.includes('Checking overlay submission')
      )
        throw Error(
          'Browser grader did not start. See ' + dir + '/chromium.log',
        )
      return result.status === 0
    }
    const types = check('tsc', [
      '--ignoreConfig',
      '--noEmit',
      '--strict',
      '--skipLibCheck',
      '--target',
      'es2022',
      '--module',
      'esnext',
      '--moduleResolution',
      'bundler',
      '--jsx',
      'react-jsx',
      submission,
    ])
    const behavior =
      task === 'overlay-escape'
        ? check('chromium', [
            join(root, 'e2e/scripts/grade-overlay.ts'),
            submission,
          ])
        : check('vitest', [
            'run',
            'tests/skills/' + caseDirectory(task),
            '--reporter=verbose',
          ])
    const grade = { types, behavior }
    if (mode)
      Object.assign(
        grade,
        scoreSubmission(mode, readFileSync(submission, 'utf8'), grade),
      )
    writeFileSync(join(dir, 'grade.json'), JSON.stringify(grade))
    console.log(dir, grade)
  } finally {
    rmSync(scratch, { recursive: true })
  }
}
