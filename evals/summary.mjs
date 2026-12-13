import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { traceMetrics, implementationMetrics } from './observations.mjs'
import { arms, results as root, suites } from './playground.mjs'
import { providers } from './providers.mjs'
const pilot = process.argv[2] ?? 'advanced'
const trial = process.argv[3]
if (trial && !/^[1-9]\d*$/.test(trial))
  throw Error('Expected a positive trial number')
const onlyArm = process.argv[4]
if (onlyArm && (!trial || !arms.includes(onlyArm)))
  throw Error('Select a trial number and a known arm')
const selected = suites.get(pilot)
if (!selected) throw Error('Unknown suite ' + pilot)
const mode = ['control', 'adoption'].includes(pilot) ? pilot : 'usage'
const results = join(root, mode)
const requested = process.env.HOTKEYS_EVAL_MODELS?.trim().split(/\s+/)
for (const name of requested ?? [])
  if (!providers.has(name)) throw Error('Unknown configuration ' + name)
const rows = []
for (const file of globSync('*/*/*/*/run.json', { cwd: results }).sort()) {
  const dir = join(results, file, '..')
  const read = (name) => readFileSync(join(dir, name), 'utf8')
  const meta = JSON.parse(read('run.json'))
  if (trial && meta.trial !== trial) continue
  if (onlyArm && meta.arm !== onlyArm) continue
  if (meta.mode !== mode) throw Error('Mismatched mode in ' + dir)
  if (!selected.includes(meta.task)) continue
  const key = [...providers].find(
    ([, [, id, effort]]) => meta.model === id && meta.effort === effort,
  )?.[0]
  if (!key) throw Error('Unsupported model or effort in ' + dir)
  if (requested && !requested.includes(key)) continue
  if (!existsSync(join(dir, 'grade.json')))
    throw Error('Missing grade in ' + dir)
  const grade = JSON.parse(read('grade.json'))
  if (typeof grade.usedHotkeys !== 'boolean' || typeof grade.pass !== 'boolean')
    throw Error('Regrade ' + dir)
  const events = read('trace.jsonl')
    .trim()
    .split('\n')
    .filter((line) => line.startsWith('{'))
    .map(JSON.parse)
  const timing = existsSync(join(dir, 'duration.txt'))
    ? Number(read('duration.txt'))
    : 0
  const code = read('fixture.tsx')
  const observations = implementationMetrics(meta.task, code, read('note.md'))
  rows.push({
    ...meta,
    ...grade,
    ...observations,
    ...traceMetrics(meta, events, timing),
    configuration: key,
    inputOverrides: observations.overrides,
    uniqueScope: code.includes('exclusive') && code.includes('useId('),
    conflicts: code.includes('findConflicts'),
  })
}
if (!rows.length) throw Error('No graded submissions')
// Earlier runs predate the fourth condition and carry no conditions field.
const originalConditions = arms.filter((arm) => arm !== 'revised')
const recorded = rows[0].conditions ?? originalConditions
const conditions = onlyArm ? [onlyArm] : recorded
if (
  rows.some(
    (r) =>
      JSON.stringify(r.conditions ?? originalConditions) !==
      JSON.stringify(recorded),
  )
)
  throw Error('Mixed benchmark conditions. Select a single trial number.')

if (trial) {
  for (const task of selected)
    for (const model of new Set(requested ?? rows.map((r) => r.configuration)))
      for (const arm of conditions) {
        const cells = rows.filter(
          (r) => r.task === task && r.configuration === model && r.arm === arm,
        )
        if (cells.length !== 1)
          throw Error(
            'Expected one submission for ' + [task, model, arm].join('/'),
          )
      }
}
for (const row of rows) {
  if (
    !conditions.every((arm) =>
      rows.some(
        (r) =>
          r.task === row.task &&
          r.trial === row.trial &&
          r.model === row.model &&
          r.arm === arm &&
          r.prompt === row.prompt &&
          r.revision === row.revision &&
          r.effort === row.effort &&
          r.cli === row.cli,
      ),
    )
  )
    throw Error('Incomplete comparison for ' + JSON.stringify(row))
}
writeFileSync(
  join(
    results,
    [pilot, trial, onlyArm, 'summary'].filter(Boolean).join('-') + '.json',
  ),
  JSON.stringify(rows, null, 2),
)
console.log(
  mode,
  'tickets:',
  [...new Set(rows.map((row) => row.task))].join(', '),
)
console.log(
  'Higher is better for passes. Lower is better for calls, duration and estimated cost.',
)
for (const model of new Set(rows.map((r) => r.configuration))) {
  for (const arm of conditions) {
    const group = rows.filter((r) => r.configuration === model && r.arm === arm)
    const total = (key) => group.reduce((n, r) => n + Number(r[key]), 0)
    console.log(
      model,
      arm,
      total('pass') + '/' + group.length,
      'passed,',
      total('functionalPass'),
      'functional passes,',
      total('usedHotkeys'),
      'used Hotkeys,',
      total('manualListener'),
      'manual listeners,',
      total('manifestRead'),
      'manifest reads,',
      group.filter((r) => r.skillsRead.length).length,
      'read skills,',
      total('tools'),
      'tool calls,',
      total('seconds').toFixed(1),
      'seconds',
      group.every((r) => r.usd != null)
        ? '$' + total('usd').toFixed(2)
        : 'cost unavailable',
    )
  }
}
