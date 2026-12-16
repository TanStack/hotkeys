import ts from 'typescript'
import {
  declarationSignals,
  inputOverrides,
  readSignals,
  usageSignals,
} from './signals.mjs'

// A read means that a tool returned a file, not that the agent used its advice.
// Antigravity reports the path and byte count without the text.
export function traceMetrics(meta, events, elapsed) {
  const last = events.at(-1)
  const model = meta.model
  const calls = [],
    outputs = []
  let input = 0,
    output = 0,
    usd = null,
    seconds = elapsed / 1000,
    tools = 0
  const cwd = events[0].cwd ?? events[0].init?.cwd
  const add = (path, content) => {
    const id = String(calls.length)
    calls.push({ id, name: path ? 'Read' : 'Grep', input: { file_path: path } })
    outputs.push({ type: 'tool_result', tool_use_id: id, content })
  }
  let stream
  if (model.startsWith('claude-')) {
    const messages = events
      .filter((e) => e.type === 'assistant')
      .map((e) => e.message)
    if (
      events[0].model !== model ||
      !messages.length ||
      messages.some((m) => m.model !== model) ||
      last.type !== 'result' ||
      last.is_error
    )
      throw Error('Invalid Claude run')
    calls.push(
      ...messages
        .flatMap((m) => m.content)
        .filter((c) => c.type === 'tool_use'),
    )
    tools = calls.length
    stream = events
    const u = last.usage
    input =
      u.input_tokens +
      (u.cache_creation_input_tokens ?? 0) +
      (u.cache_read_input_tokens ?? 0)
    output = u.output_tokens
    usd = last.total_cost_usd
    seconds = last.duration_ms / 1000
  } else if (model.startsWith('gpt-')) {
    if (last.type !== 'turn.completed') throw Error('Incomplete Codex run')
    input = last.usage.input_tokens
    output = last.usage.output_tokens
    for (const e of events) {
      if (e.type !== 'item.completed' || e.item.type !== 'command_execution')
        continue
      tools++
      const { exit_code, command, aggregated_output: text } = e.item
      if (exit_code !== 0 || !text) continue
      add(null, text)
      if (
        !/\b(cat|sed|head|tail|less|more|awk|rg|grep|bat|nl|readFileSync)\b/.test(
          command,
        )
      )
        continue
      for (const [path] of command.matchAll(
        /(?:[\w@.-]+\/)*(?:SKILL\.md|[\w.-]+\.d\.ts|[\w.-]+\.md|package\.json)\b/g,
      )) {
        if (
          path.endsWith('SKILL.md') &&
          !text.includes('name: ' + path.split('/').at(-2))
        )
          continue
        add(path, '[file]')
      }
    }
  } else if (model === 'gemini-4-neon-low') {
    if (events[0].init?.model !== model || last.result?.status !== 'SUCCESS')
      throw Error('Incomplete Neon run')
    input = last.result.usage.input_tokens
    output = last.result.usage.output_tokens
    for (const { step_update: s } of events) {
      if (s?.step_type !== 'tool' || s.state !== 'DONE') continue
      tools++
      if (s.tool_name === 'read_file' && s.tool_info?.output)
        add(s.tool_info.parameters.Path, '[file]')
    }
  } else if (model === 'github-copilot/kimi-k3') {
    if (last.part?.reason !== 'stop' || events.some((e) => e.type === 'error'))
      throw Error('Incomplete Kimi run')
    for (const { type, part } of events) {
      if (type === 'step_finish') {
        input +=
          part.tokens.input +
          (part.tokens.cache?.read ?? 0) +
          (part.tokens.cache?.write ?? 0)
        output += part.tokens.output + (part.tokens.reasoning ?? 0)
        if (part.cost != null) usd = (usd ?? 0) + part.cost
      }
      if (type !== 'tool_use') continue
      tools++
      if (part.state.status !== 'completed') continue
      const path = part.state.input.path
      add(
        part.tool === 'read' && !part.state.output.startsWith('Read directory')
          ? path
          : null,
        part.state.output,
      )
    }
  } else throw Error('Unknown model ' + model)
  stream ??= [{ cwd }, { type: 'user', message: { content: outputs } }]
  const signals = declarationSignals(calls, stream)
  if (model === 'gemini-4-neon-low') signals.encounters = null
  return {
    input,
    output,
    usd,
    seconds,
    tools,
    ...readSignals(calls, stream),
    ...signals,
  }
}

// Observable API choices, independent of the functional pass. Indirect helpers
// and runtime-generated options can evade this conservative source analysis.
export function implementationMetrics(task, code, note = '') {
  const source = ts.createSourceFile(
    'fixture.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
  )
  const api = new Map(),
    namespaces = new Set(),
    values = new Map(),
    calls = new Set()
  const properties = new Set()
  let objectBinding = false,
    sharedOptions = false
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !/^@tanstack\/(react-)?hotkeys$/.test(statement.moduleSpecifier.text)
    )
      continue
    const bindings = statement.importClause?.namedBindings
    if (!bindings) continue
    if (ts.isNamespaceImport(bindings)) namespaces.add(bindings.name.text)
    else
      for (const e of bindings.elements)
        api.set(e.name.text, e.propertyName?.text ?? e.name.text)
  }
  // The library export a call refers to, through a named or namespace import.
  function apiName(f) {
    return ts.isIdentifier(f)
      ? api.get(f.text)
      : ts.isPropertyAccessExpression(f) &&
          namespaces.has(f.expression.getText(source))
        ? f.name.text
        : undefined
  }
  function visit(n) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer)
      values.set(n.name.text, n.initializer)
    if (ts.isCallExpression(n)) {
      const name = apiName(n.expression)
      if (name) calls.add(name)
      if (name === 'useHotkeys' && n.arguments.length > 1) sharedOptions = true
      if (
        name === 'useHotkey' ||
        name === 'useHotkeys' ||
        name === 'defineHotkey'
      ) {
        // `seen` stops a cycle, such as locals in two functions that name each other.
        function binding(b, seen = new Set()) {
          if (seen.has(b)) return
          seen.add(b)
          if (ts.isIdentifier(b) && values.has(b.text)) b = values.get(b.text)
          if (ts.isAsExpression(b) || ts.isSatisfiesExpression(b))
            b = b.expression
          // A hotkey constant from `hotkey(...)`, or an entry from `defineHotkey(...)`
          if (
            ts.isCallExpression(b) &&
            ['hotkey', 'defineHotkey'].includes(apiName(b.expression)) &&
            b.arguments.length > 0
          )
            return binding(b.arguments[0], seen)
          if (ts.isArrayLiteralExpression(b)) {
            for (const el of b.elements) binding(el, seen)
          }
          if (!ts.isObjectLiteralExpression(b)) return
          for (const prop of b.properties) {
            const key = prop.name?.getText(source).replace(/['"]/g, '')
            properties.add(key)
            if (key === 'hotkey' && prop.initializer)
              binding(prop.initializer, seen)
            if (key === 'key' || key === 'code') objectBinding = true
          }
        }
        if (n.arguments[0]) binding(n.arguments[0])
      }
    }
    ts.forEachChild(n, visit)
  }
  visit(source)
  const usage = usageSignals(code)
  const overrides = inputOverrides(code)
  const expected = {
    'platform-redo': properties.has('default') && properties.has('mac'),
    'alternate-play': properties.has('alternates'),
    'dynamic-toolbar': calls.has('useHotkeys'),
    'structured-binding': objectBinding,
    'message-composer':
      calls.has('useHotkey') &&
      overrides.some((x) => x.value === 'true' && /Mod\+Z/i.test(x.key)) &&
      overrides.length === 1 &&
      /\btarget\s*[:,}]/.test(code),
    'mounted-cheatsheet': calls.has('useHotkeyRegistrations'),
    'international-labels':
      calls.has('useFormatForDisplay') && calls.has('useFormatForAria'),
    'listener-migration':
      (calls.has('useHotkey') || calls.has('useHotkeys')) &&
      !usage.manualListener,
  }
  return {
    ...usage,
    apiChoice: expected[task] ?? null,
    sharedOptions,
    overrides,
    apiCalls: [...calls],
    unnecessaryOverride: overrides.some(
      (o) => o.value === 'false' && /Mod\+K|Mod\+S|Escape|F\d+/i.test(o.key),
    ),
    aria: code.includes('aria-keyshortcuts'),
    accessibilityNote:
      /WCAG|remap|turn off|disable character|accessibility/i.test(note),
    settingsReview:
      /localStorage|sessionStorage|suspendCharacterKeys/.test(code) &&
      task !== 'shortcut-settings',
  }
}
