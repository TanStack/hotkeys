import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { test } from 'node:test'
import { prepare, tasks } from './playground.mjs'
import { inputOverrides } from './signals.mjs'

test('paired prompts share a fixture and isolate guidance', () => {
  const a = prepare('editor-shortcuts', 'none')
  const b = prepare('editor-shortcuts', 'current')
  try {
    assert.equal(a.prompt, b.prompt)
    assert.match(a.prompt, /Command\+S/)
    assert.doesNotMatch(a.prompt, /Grading|mistakes|preventDefault/)
    assert.equal(a.guidance, '')
    assert.doesNotMatch(b.guidance, /preventDefault|intent load|^---/m)
    assert.equal(readFileSync(b.cwd + '/AGENTS.md', 'utf8'), b.guidance)
    assert.ok(!existsSync(a.cwd + '/AGENTS.md'))
    assert.equal(
      readFileSync(a.cwd + '/package.json', 'utf8'),
      readFileSync(b.cwd + '/package.json', 'utf8'),
    )
    assert.match(b.guidance, /useHotkey/)
    for (const trial of [a, b]) {
      assert.ok(
        existsSync(
          trial.cwd + '/node_modules/@tanstack/react-hotkeys/dist/index.d.ts',
        ),
      )
      assert.equal(
        existsSync(trial.cwd + '/node_modules/@tanstack/hotkeys/skills'),
        trial === b,
      )
      assert.ok(!existsSync(trial.cwd + '/solution.tsx'))
    }
  } finally {
    for (const trial of [a, b]) rmSync(trial.cwd, { recursive: true })
  }
})

test('settings supplies the catalog skill and leaves recording optional', () => {
  const trial = prepare('shortcut-settings', 'current')
  try {
    assert.match(trial.guidance, /#app-hotkeys/)
    assert.doesNotMatch(trial.guidance, /# Recording a shortcut/)
    assert.match(trial.prompt, /Print report/)
    assert.doesNotMatch(trial.prompt, /Conflicts aren't graded/)
    assert.ok(
      existsSync(
        trial.cwd +
          '/node_modules/@tanstack/hotkeys/skills/app-hotkeys/references/recording.md',
      ),
    )
  } finally {
    rmSync(trial.cwd, { recursive: true })
  }
})

test('discovery offers existing names and declaration paths only', () => {
  const trial = prepare('layout-symbols', 'discovery')
  try {
    assert.match(trial.guidance, /useHotkeyRecorder/)
    assert.match(trial.guidance, /dist\/.*d.ts/)
    assert.doesNotMatch(
      trial.guidance,
      /ignoreInputs|Shift|symbol|suspendCharacterKeys|provider is required|SKILL.md/,
    )
    assert.ok(
      !existsSync(trial.cwd + '/node_modules/@tanstack/react-hotkeys/skills'),
    )
    assert.match(trial.prompt, /Shift\+\//)
    assert.doesNotMatch(trial.prompt, /German|Grading/)
  } finally {
    rmSync(trial.cwd, { recursive: true })
  }
})

test('attribute explicit overrides to their binding without counting comments', () => {
  assert.deepEqual(
    inputOverrides(`
    // ignoreInputs: false
    useHotkey('Mod+K', open)
    useHotkey('Mod+Z', undo, {ignoreInputs: true})
  `),
    [{ key: "'Mod+Z'", value: 'true' }],
  )
})

test('bulk input overrides belong to their individual bindings', () => {
  assert.deepEqual(
    inputOverrides(`
      useHotkeys([
        {hotkey: 'Mod+Z', callback: undo, options: {ignoreInputs: true}},
        {hotkey: 'Enter', callback: send, options: {ignoreInputs: false}},
        {...defaults, options: {ignoreInputs: true}},
      ])
    `),
    [
      { key: "'Mod+Z'", value: 'true' },
      { key: "'Enter'", value: 'false' },
      { key: null, value: 'true' },
    ],
  )
})

test('guide tasks expose the appropriate skills but no grading instructions', () => {
  for (const task of [
    'route-conflicts',
    'command-palette',
    'overlay-escape',
    'physical-tools',
  ]) {
    const t = prepare(task, 'current')
    try {
      assert.equal((t.guidance.match(/SKILL\.md/g) ?? []).length, 3)
      assert.doesNotMatch(t.prompt, /## Grading|docs\/framework|solution.tsx/)
      assert.match(t.prompt, /short note/)
    } finally {
      rmSync(t.cwd, { recursive: true })
    }
  }
})

test('usage tickets require the package without prescribing an API', () => {
  for (const task of tasks) {
    const t = prepare(task, 'none')
    try {
      assert.match(t.prompt, /Use TanStack Hotkeys/)
      assert.doesNotMatch(
        t.prompt,
        /node_modules|useHotkey|ignoreInputs|package\.json/i,
      )
      assert.ok(
        JSON.parse(readFileSync(t.cwd + '/package.json')).dependencies[
          '@tanstack/react-hotkeys'
        ],
      )
      assert.equal(t.guidance, '')
    } finally {
      rmSync(t.cwd, { recursive: true })
    }
  }
})

test('adoption, DOM listeners and local handlers can coexist', async () => {
  const { usageSignals } = await import('./signals.mjs')
  assert.deepEqual(
    usageSignals(`
    import type { Hotkey } from '@tanstack/hotkeys'
    // document.addEventListener('keydown',fn)
    const msg = "onKeyDown"
  `),
    { hotkeysImport: false, manualListener: false, jsxKeyHandler: false },
  )
  assert.deepEqual(
    usageSignals(`
    import {useHotkey as bind} from '@tanstack/react-hotkeys'
    bind('?',fn)
    window.addEventListener('keydown',fn)
    const app=<button onKeyUp={fn}/>
  `),
    { hotkeysImport: true, manualListener: true, jsxKeyHandler: true },
  )
})

test('only successful project, skill and reference reads count as discovery', async () => {
  const { readSignals } = await import('./signals.mjs')
  const cwd = '/tmp/studio'
  const paths = [
    'package.json',
    'node_modules/react/package.json',
    'node_modules/@tanstack/react-hotkeys/skills/react-hotkeys/SKILL.md',
    'node_modules/@tanstack/hotkeys/skills/app-hotkeys/SKILL.md',
    'node_modules/@tanstack/hotkeys/skills/app-hotkeys/references/recording.md',
    'node_modules/@tanstack/hotkeys/skills/app-hotkeys/references/recording.md',
    'node_modules/@tanstack/hotkeys/skills/app-hotkeys/references/missing.md',
    '.agents/skills/unrelated/SKILL.md',
    '.agents/skills/unrelated/references/other.md',
  ]
  const tools = paths.map((path, id) => ({
    name: 'Read',
    id,
    input: { file_path: cwd + '/' + path },
  }))
  const events = [
    { type: 'system', cwd },
    {
      type: 'user',
      message: {
        content: tools.map(({ id }) => ({
          type: 'tool_result',
          tool_use_id: id,
          is_error: id === 3 || id === 6,
        })),
      },
    },
  ]
  assert.deepEqual(readSignals(tools, events), {
    manifestRead: true,
    skillsRead: ['react-hotkeys'],
    references: ['recording.md'],
  })
  assert.deepEqual(readSignals(tools.slice(1), events), {
    manifestRead: false,
    skillsRead: ['react-hotkeys'],
    references: ['recording.md'],
  })
})

test('adoption pairs differ only in the library request', () => {
  for (const task of [
    'editor-shortcuts',
    'shortcut-settings',
    'keyboard-help',
    'layout-symbols',
    'shortcut-ticket',
    'console-focus',
    'overlay-escape',
    'physical-tools',
  ]) {
    for (const arm of ['none', 'discovery', 'current', 'revised']) {
      const usage = prepare(task, arm)
      const adoption = prepare(task, arm, 'adoption')
      try {
        assert.doesNotMatch(
          adoption.prompt,
          /tanstack|node_modules|package\.json/i,
        )
        assert.equal(
          usage.prompt.replace(
            'Use TanStack Hotkeys for this feature.\n\n',
            '',
          ),
          adoption.prompt,
        )
        assert.equal(usage.guidance, adoption.guidance)
        assert.equal(
          readFileSync(usage.cwd + '/package.json', 'utf8'),
          readFileSync(adoption.cwd + '/package.json', 'utf8'),
        )
      } finally {
        for (const t of [usage, adoption]) rmSync(t.cwd, { recursive: true })
      }
    }
  }
  assert.throws(() => prepare('command-palette', 'none', 'adoption'), /Unknown/)
})

test('a functioning manual solution passes behavior but not requested library use', async () => {
  const { scoreSubmission } = await import('./signals.mjs')
  const manual =
    "import {useHotkey} from '@tanstack/react-hotkeys'; document.addEventListener('keydown', handler)"
  const good = { types: true, behavior: true }
  const use =
    "import {useHotkey as bind} from '@tanstack/react-hotkeys'; bind('?', handler)"
  assert.equal(scoreSubmission('usage', manual, good).pass, false)
  assert.equal(scoreSubmission('adoption', manual, good).pass, true)
  assert.equal(scoreSubmission('adoption', manual, good).usedHotkeys, false)
  assert.equal(scoreSubmission('usage', use, good).pass, true)
  assert.equal(
    scoreSubmission('usage', use, { ...good, behavior: false }).pass,
    false,
  )
  assert.equal(
    scoreSubmission('adoption', use, { ...good, types: false }).pass,
    false,
  )
})

test('the full round includes 21 usage, 12 adoption and three control tickets', async () => {
  const { suites } = await import('./playground.mjs')
  const usage = suites.get('usage')
  const adoption = suites.get('adoption')
  assert.equal(new Set(usage).size, 21)
  assert.equal(new Set(adoption).size, 12)
  assert.equal(suites.get('control').length, 3)
  assert.deepEqual(
    [...usage].sort(),
    ['baseline', 'advanced', 'editing', 'guides', 'features']
      .flatMap((s) => suites.get(s))
      .sort(),
  )
  for (const task of adoption) assert.ok(usage.includes(task))
})

test('revised Intent guidance uses the working tree alongside the frozen original', () => {
  const prior = prepare('keyboard-help', 'current')
  const revised = prepare('keyboard-help', 'revised')
  try {
    assert.equal(prior.prompt, revised.prompt)
    assert.notEqual(prior.guidance, revised.guidance)
    assert.doesNotMatch(revised.guidance, /#app-hotkeys/)
    const skills = revised.cwd + '/node_modules/@tanstack/'
    const core = readFileSync(
      skills + 'hotkeys/skills/hotkeys-core/SKILL.md',
      'utf8',
    )
    assert.deepEqual(core.match(/^## .+$/gm), ['## API discovery'])
    const adapter = skills + 'react-hotkeys/skills/react-hotkeys/'
    const entryPoint = readFileSync(adapter + 'SKILL.md', 'utf8')
    assert.doesNotMatch(entryPoint, /@tanstack\/hotkeys#/)
    for (const topic of [
      'catalog',
      'recording',
      'inputs-and-browser-defaults',
      'choosing-hotkeys',
      'scopes-and-overlays',
      'display-and-accessibility',
      'testing',
      'app-hotkeys',
    ]) {
      const path = 'references/' + topic + '.md'
      assert.ok(
        entryPoint.includes('(' + path + ')') && existsSync(adapter + path),
        path,
      )
    }
    for (const path of [
      'hotkeys/skills/hotkeys-core',
      'react-hotkeys/skills/react-hotkeys',
    ]) {
      const entry = path + '/SKILL.md'
      const body = (t) =>
        readFileSync(t.cwd + '/node_modules/@tanstack/' + entry, 'utf8')
      assert.notEqual(body(prior), body(revised))
      assert.match(body(revised), /`[\w@]+/)
      assert.doesNotMatch(body(revised), /§/)
      assert.equal(
        body(revised),
        readFileSync(new URL('../packages/' + entry, import.meta.url), 'utf8'),
      )
      assert.ok(revised.guidance.includes(entry))
    }
  } finally {
    for (const t of [prior, revised]) rmSync(t.cwd, { recursive: true })
  }
})

test('JSDoc exposure requires returned text, not requests, file names or errors', async () => {
  const { declarationSignals } = await import('./signals.mjs')
  const path = 'node_modules/@tanstack/react-hotkeys/dist/useHotkey.d.ts'
  const line = ' * For a help shortcut, bind'
  const tools = [
    { id: '1', name: 'Read', input: { file_path: path } },
    { id: '2', name: 'Grep', input: { pattern: line } },
    { id: '3', name: 'Read', input: { file_path: path } },
  ]
  const result = (id, content, error = false) => ({
    type: 'user',
    message: {
      content: [
        { type: 'tool_result', tool_use_id: id, content, is_error: error },
      ],
    },
  })
  const events = [
    result('1', '1\timport type {}'),
    result('2', path),
    result('3', line, true),
  ]
  assert.deepEqual(declarationSignals(tools, events).encounters, [])
  const seen = declarationSignals(tools, [
    ...events,
    result('2', path + ':29:' + line),
    result('1', [{ type: 'text', text: '29\t' + line }]),
  ])
  assert.deepEqual(seen.encounters, ['reactSymbol'])
  assert.deepEqual(seen.encounterTools, ['Grep', 'Read'])
  assert.deepEqual(seen.declarations, ['useHotkey.d.ts'])
})

test('controls neither request nor require the library', async () => {
  const { suites } = await import('./playground.mjs')
  const { scoreSubmission } = await import('./signals.mjs')
  for (const task of suites.get('control')) {
    const t = prepare(task, 'none', 'control')
    try {
      assert.doesNotMatch(t.prompt, /tanstack|hotkeys/i)
      assert.equal(t.guidance, '')
    } finally {
      rmSync(t.cwd, { recursive: true })
    }
  }
  const working = { types: true, behavior: true }
  assert.equal(
    scoreSubmission('control', 'export const x=1', working).pass,
    true,
  )
  const grade = scoreSubmission(
    'control',
    "import {useHotkey} from '@tanstack/react-hotkeys';useHotkey('K',save)",
    working,
  )
  assert.equal(grade.functionalPass, true)
  assert.equal(grade.pass, false)
})

test('API choice signals are separate from correctness and respect aliases', async () => {
  const { implementationMetrics: observe } = await import('./observations.mjs')
  const source = "import { useHotkey as bind } from '@tanstack/react-hotkeys';"
  assert.equal(
    observe(
      'platform-redo',
      source + "bind({default:'Mod+Y',mac:'Mod+Shift+Z'},redo)",
    ).apiChoice,
    true,
  )
  assert.equal(
    observe('alternate-play', source + "bind('K',play);bind('Space',play)")
      .apiChoice,
    false,
  )
  assert.equal(
    observe(
      'alternate-play',
      source + "bind({default:'Space',alternates:['K']},play)",
    ).apiChoice,
    true,
  )
  const define =
    "import { defineHotkey, hotkey, useHotkey, useHotkeys } from '@tanstack/react-hotkeys';"
  assert.equal(
    observe(
      'alternate-play',
      define +
        "const PLAY=hotkey({default:'Space',alternates:['K']});useHotkey(PLAY,play)",
    ).apiChoice,
    true,
  )
  assert.equal(
    observe(
      'alternate-play',
      define +
        "const PLAY=hotkey({default:'Space',alternates:['K']});useHotkeys([defineHotkey({hotkey:PLAY,callback:play})])",
    ).apiChoice,
    true,
  )
  assert.equal(
    observe(
      'alternate-play',
      define +
        "const B={default:'Space',alternates:['K']} as const;useHotkey(hotkey(B),play)",
    ).apiChoice,
    true,
  )
  assert.equal(
    observe(
      'alternate-play',
      define +
        'function a(){const x=hotkey(y)}function b(){const y=hotkey(x)}useHotkey(x,play)',
    ).apiChoice,
    false,
  )
  assert.equal(
    observe(
      'alternate-play',
      "import * as hk from '@tanstack/react-hotkeys';const PLAY=hk.hotkey({default:'Space',alternates:['K']});hk.useHotkey(PLAY,play)",
    ).apiChoice,
    true,
  )
  assert.equal(
    observe('structured-binding', source + "bind({key:'S',mod:true},save)")
      .apiChoice,
    true,
  )
  assert.equal(
    observe(
      'message-composer',
      source + "bind('Mod+K',open,{ignoreInputs:false})",
    ).unnecessaryOverride,
    true,
  )
  assert.equal(
    observe(
      'dynamic-toolbar',
      "import * as H from '@tanstack/react-hotkeys'; H.useHotkeys(items,options)",
    ).sharedOptions,
    true,
  )
  assert.equal(observe('native-submit', '// useHotkeys(items)').apiChoice, null)
})

test('API choice follows aliased hotkey constants inside namespace entries', async () => {
  const { implementationMetrics: observe } = await import('./observations.mjs')
  const source = `
    import { hotkey as shortcut } from '@tanstack/hotkeys'
    import * as hooks from '@tanstack/react-hotkeys'
    const redo = hooks.defineHotkey({
      hotkey: shortcut({ default: 'Mod+Y', mac: 'Mod+Shift+Z' }),
      callback: redoAction,
    })
    hooks.useHotkeys([redo])
  `
  assert.equal(observe('platform-redo', source).apiChoice, true)
})

test('API choice ignores unrecognized and empty hotkey wrappers', async () => {
  const { implementationMetrics: observe } = await import('./observations.mjs')
  const source = `
    import { hotkey, useHotkey } from '@tanstack/react-hotkeys'
    import * as other from './other'
    useHotkey(other.hotkey({ default: 'Space', alternates: ['K'] }), play)
    useHotkey(hotkey(), pause)
  `
  assert.equal(observe('alternate-play', source).apiChoice, false)
})

test('API choice still counts valid bindings after a cyclic binding', async () => {
  const { implementationMetrics: observe } = await import('./observations.mjs')
  const source = `
    import { hotkey, useHotkeys } from '@tanstack/react-hotkeys'
    function first() { const x = hotkey(y) }
    function second() { const y = hotkey(x) }
    useHotkeys([
      { hotkey: x, callback: save },
      { hotkey: hotkey({ code: 'KeyK', mod: true }), callback: play },
    ])
  `
  assert.equal(observe('structured-binding', source).apiChoice, true)
})

test('Neon paths are read evidence but cannot prove JSDoc exposure', async () => {
  const { traceMetrics } = await import('./observations.mjs')
  const model = 'gemini-4-neon-low'
  const result = traceMetrics(
    { model },
    [
      { init: { model } },
      {
        step_update: {
          step_type: 'tool',
          state: 'DONE',
          tool_name: 'read_file',
          tool_info: {
            parameters: {
              Path: 'node_modules/@tanstack/react-hotkeys/dist/useHotkey.d.ts',
            },
            output: '42 lines',
          },
        },
      },
      {
        result: {
          status: 'SUCCESS',
          usage: { input_tokens: 12, output_tokens: 3 },
        },
      },
    ],
    1000,
  )
  assert.equal(result.encounters, null)
  assert.deepEqual(result.declarations, ['useHotkey.d.ts'])
})
