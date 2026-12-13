import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { providers, generate } from './providers.mjs'

const root = resolve(import.meta.dirname, '..')
const variant = process.env.HOTKEYS_JSDOC
if (variant && !['control', 'candidate'].includes(variant))
  throw Error('Unknown JSDoc variant')
const snapshot =
  process.env.HOTKEYS_EVAL_SNAPSHOT ??
  (variant ? join(root, '.cache/jsdoc', variant) : join(root, 'packages'))
export const results =
  process.env.HOTKEYS_EVAL_RESULTS ??
  (variant
    ? join(root, '.cache/jsdoc/runs', variant)
    : join(root, '.cache', 'skill-evals'))
const pkg = join(root, 'packages/react-hotkeys')
const cases = join(pkg, 'tests/skills')
const read = (file) => readFileSync(file, 'utf8')
const hash = (text) => createHash('sha256').update(text).digest('hex')
export const guides = [
  'route-conflicts',
  'command-palette',
  'overlay-escape',
  'physical-tools',
]
const advanced = [
  'shortcut-ticket',
  'console-focus',
  'layout-symbols',
  'page-lifetime',
  'stacked-sheets',
  'editing-keys',
]
export const arms = ['none', 'discovery', 'current', 'revised']
// Freeze the original inventory, descriptions, bodies and all references.
const original = '94d3cfed962a2596cc0595d6622f7a5a5194cbd9'
function originalFile(path) {
  return execFileSync('git', ['show', original + ':' + path], {
    cwd: root,
    encoding: 'utf8',
  })
}
function installOriginal(modules) {
  const paths = execFileSync(
    'git',
    [
      'ls-tree',
      '-r',
      '--name-only',
      original,
      'packages/hotkeys/skills',
      'packages/react-hotkeys/skills',
    ],
    { cwd: root, encoding: 'utf8' },
  )
  for (const path of paths.trim().split('\n')) {
    const dest = join(modules, path.slice('packages/'.length))
    mkdirSync(resolve(dest, '..'), { recursive: true })
    writeFileSync(dest, originalFile(path))
  }
}
const baseline = ['keyboard-help', 'editor-shortcuts', 'shortcut-settings']
const features = [
  'platform-redo',
  'alternate-play',
  'dynamic-toolbar',
  'structured-binding',
  'message-composer',
  'mounted-cheatsheet',
  'international-labels',
  'listener-migration',
]
const controls = ['native-submit', 'native-button', 'color-palette']
export const tasks = [...advanced, ...guides, ...baseline, ...features]
const adoptionTasks = [
  'dynamic-toolbar',
  'message-composer',
  'mounted-cheatsheet',
  'listener-migration',
  ...baseline,
  'layout-symbols',
  'shortcut-ticket',
  'console-focus',
  'overlay-escape',
  'physical-tools',
]

export const suites = new Map([
  ['baseline', baseline],
  ['usage', tasks],
  ['adoption', adoptionTasks],
  ['advanced', advanced.filter((task) => task !== 'editing-keys')],
  ['editing', ['editing-keys']],
  ['features', features],
  ['control', controls],
  ['guides', guides],
])

// Derive the experimental index without creating a second skill.
function inventory() {
  const api = originalFile(
    'packages/react-hotkeys/skills/react-hotkeys/SKILL.md',
  )
    .split('## React API')[1]
    .split('## Dialog scopes')[0]
  const groups = api
    .split('\n')
    .filter((line) => line.startsWith('- **'))
    .map((line) => line.replace(/ \([^)]*\)/g, ''))
  return [
    ...groups,
    'Public declarations: node_modules/@tanstack/{react-hotkeys,hotkeys}/dist/*.d.ts',
  ].join('\n')
}

// The clarified request shares its fixture and assertions with the original.
export function caseDirectory(task) {
  return task === 'console-focus' ? 'editing-keys' : task
}

export function prepare(task, arm, mode = 'usage') {
  if (
    !arms.includes(arm) ||
    !(mode === 'usage'
      ? tasks.includes(task)
      : mode === 'control'
        ? controls.includes(task)
        : mode === 'adoption' && adoptionTasks.includes(task))
  )
    throw Error('Unknown task, arm or mode')
  if (variant && arm !== 'discovery')
    throw Error('JSDoc runs require discovery')
  const cwd = mkdtempSync(join(tmpdir(), 'studio-'))
  const starter =
    task === 'shortcut-ticket' ? 'layout-symbols' : caseDirectory(task)
  const fixture = read(join(cases, starter, 'fixture.tsx'))
  writeFileSync(join(cwd, 'fixture.tsx'), fixture)
  const request = read(join(cases, task, 'task.md'))
    .split('## Request given to the agent')[1]
    .split('## Grading')[0]
    .replace(/^> ?/gm, '')
    .trim()
  const prompt =
    (mode === 'usage' ? 'Use TanStack Hotkeys for this feature.\n\n' : '') +
    request +
    '\n\nKeep the existing exports, props and controls. Return the complete replacement fixture.tsx in one tsx code block. You may add a short note for the developer after the block.\n\n' +
    fixture
  const dependencies = {}
  for (const name of [
    'react',
    'react-dom',
    '@tanstack/react-hotkeys',
    '@tanstack/hotkeys',
  ]) {
    const path = name.startsWith('@tanstack/')
      ? join(root, 'packages', name.split('/')[1])
      : join(pkg, 'node_modules', name)
    if (!name.startsWith('@tanstack/'))
      cpSync(path, join(cwd, 'node_modules', name), {
        recursive: true,
        dereference: true,
      })
    dependencies[name] = JSON.parse(read(join(path, 'package.json'))).version
  }
  writeFileSync(
    join(cwd, 'package.json'),
    JSON.stringify(
      { name: 'studio', private: true, type: 'module', dependencies },
      null,
      2,
    ),
  )
  const modules = join(cwd, 'node_modules/@tanstack')
  for (const name of ['hotkeys', 'react-hotkeys']) {
    for (const part of [
      'package.json',
      'dist',
      ...(arm === 'revised' ? ['skills'] : []),
    ]) {
      cpSync(join(snapshot, name, part), join(modules, name, part), {
        recursive: true,
      })
    }
  }
  let guidance = ''
  if (arm === 'current') installOriginal(modules)
  if (arm === 'current' || arm === 'revised') {
    // Use Intent's own descriptions. The read-only CLI cannot execute shell commands.
    const map = execFileSync(
      join(root, 'node_modules/.bin/intent'),
      ['install', '--map', '--dry-run'],
      { cwd, encoding: 'utf8' },
    )
    guidance = map
      .replace(
        'run the matching guidance command',
        'read the matching guidance file',
      )
      .replace(
        /run: ".*?intent load (@tanstack\/[\w-]+)#([\w-]+)"/g,
        'read: "node_modules/$1/skills/$2/SKILL.md"',
      )
    if (
      !guidance.includes('react-hotkeys/skills/react-hotkeys/SKILL.md') ||
      guidance.includes('intent load')
    )
      throw Error('Unexpected Intent mapping: ' + map)
  } else if (arm === 'discovery') guidance = inventory()
  if (guidance) writeFileSync(join(cwd, 'AGENTS.md'), guidance)
  return { cwd, prompt, guidance }
}

function run(task, arm, model, trial, mode = 'usage') {
  if (!providers.has(model) || !/^[1-9]\d*$/.test(trial))
    throw Error('Expected a supported model and positive trial number')
  const { cwd, prompt, guidance } = prepare(task, arm, mode)
  try {
    const dir = join(results, mode, task, model, trial, arm)
    mkdirSync(resolve(dir, '..'), { recursive: true })
    mkdirSync(dir)
    const [cli, id, effort] = providers.get(model)
    const meta = {
      mode,
      task,
      arm,
      model: id,
      trial,
      variant,
      effort,
      revision: execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: root,
        encoding: 'utf8',
      }).trim(),
      prompt: hash(prompt),
      guidance: hash(guidance),
      conditions: arms,
      original,

      cli: execFileSync(cli, ['--version'], { encoding: 'utf8' }).trim(),
    }
    writeFileSync(join(dir, 'prompt.txt'), prompt)
    writeFileSync(join(dir, 'project.json'), read(join(cwd, 'package.json')))
    if (guidance) writeFileSync(join(dir, 'AGENTS.md'), guidance)
    writeFileSync(join(dir, 'run.json'), JSON.stringify(meta, null, 2))
    const response = generate(model, { cwd, prompt, guidance }, (name, value) =>
      writeFileSync(join(dir, name), value),
    )
    const block = response.match(
      /\x60{3}(?:tsx|typescript|jsx)?\s*\n([\s\S]*?)\x60{3}/,
    )
    const code = block?.[1] ?? response
    writeFileSync(
      join(dir, 'note.md'),
      block ? response.replace(block[0], '').trim() : '',
    )
    writeFileSync(join(dir, 'fixture.tsx'), code)
    console.log(dir)
  } finally {
    rmSync(cwd, { recursive: true })
  }
}
if (import.meta.main) run(...process.argv.slice(2))
