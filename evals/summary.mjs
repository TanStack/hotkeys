import { globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arms, results as root, suites } from './playground.mjs'
import {
  declarationSignals,
  inputOverrides,
  readSignals,
  usageSignals,
} from './signals.mjs'

const pilot = process.argv[2] ?? 'advanced'
const trial = process.argv[3]
if (trial && !/^[1-9]\d*$/.test(trial))
  throw Error('Expected a positive trial number')
const onlyArm = process.argv[4]
if (onlyArm && (!trial || !arms.includes(onlyArm)))
  throw Error('Select a trial number and a known arm')
const selected = suites.get(pilot)
if (!selected) throw Error('Unknown suite ' + pilot)
const mode = pilot === 'adoption' ? 'adoption' : 'usage'
const results = join(root, mode)
const rows = []
for (const file of globSync('*/*/*/*/run.json', { cwd: results }).sort()) {
  const dir = join(results, file, '..')
  const read = (name) => readFileSync(join(dir, name), 'utf8')
  const meta = JSON.parse(read('run.json'))
  if (trial && meta.trial !== trial) continue
  if (onlyArm && meta.arm !== onlyArm) continue
  if (meta.mode !== mode) throw Error('Mismatched mode in ' + dir)
  if (!selected.includes(meta.task)) continue
  const grade = JSON.parse(read('grade.json'))
  if (typeof grade.usedHotkeys !== 'boolean' || typeof grade.pass !== 'boolean')
    throw Error('Regrade ' + dir)
  const events = read('trace.jsonl')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  const messages = events
    .filter((e) => e.type === 'assistant')
    .map((e) => e.message)
  const last = events.at(-1)
  if (
    events[0].model !== meta.model ||
    !messages.length ||
    messages.some((m) => m.model !== meta.model) ||
    last.type !== 'result' ||
    last.is_error
  )
    throw Error('Invalid trial ' + dir)
  const tools = messages
    .flatMap((m) => m.content)
    .filter((c) => c.type === 'tool_use')
  const u = last.usage
  const code = read('fixture.tsx')
  rows.push({
    ...meta,
    ...grade,
    ...usageSignals(code),
    ...readSignals(tools, events),
    ...declarationSignals(tools, events),
    seconds: last.duration_ms / 1000,
    usd: last.total_cost_usd,
    tools: tools.length,
    input:
      u.input_tokens +
      u.cache_creation_input_tokens +
      u.cache_read_input_tokens,
    output: u.output_tokens,
    inputOverrides: inputOverrides(code),
    aria: code.includes('aria-keyshortcuts'),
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
    for (const model of ['opus', 'sonnet', 'haiku'])
      for (const arm of conditions) {
        const cells = rows.filter(
          (r) =>
            r.task === task &&
            r.model === 'claude-' + model + '-5-5' &&
            r.arm === arm,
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
for (const model of new Set(rows.map((r) => r.model))) {
  for (const arm of conditions) {
    const group = rows.filter((r) => r.model === model && r.arm === arm)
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
      'seconds, $' + total('usd').toFixed(2),
    )
  }
}
