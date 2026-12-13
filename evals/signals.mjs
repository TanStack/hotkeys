import ts from 'typescript'

// Record explicit overrides for review, excluding comments and string literals.
// A helper or spread can supply options indirectly, so this isn't a pass rule.
export function inputOverrides(code) {
  const source = ts.createSourceFile(
    'fixture.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
  )
  const overrides = []
  function visit(node) {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(source) === 'ignoreInputs'
    ) {
      const call = ts.findAncestor(node, ts.isCallExpression)
      // A bulk registration keeps its binding beside the options object.
      const options = node.parent.parent
      const definition =
        ts.isPropertyAssignment(options) &&
        ts.isObjectLiteralExpression(options.parent)
          ? options.parent
          : undefined
      const binding = definition
        ? definition.properties.find(
            (property) => property.name?.getText(source) === 'hotkey',
          )
        : call?.arguments[0]
      const key =
        binding && ts.isPropertyAssignment(binding)
          ? binding.initializer
          : binding
      overrides.push({
        key: key?.getText(source) ?? null,
        value: node.initializer.getText(source),
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return overrides
}

// These are independent review signals. A local handler may legitimately
// complement a global shortcut. None of them determines the behavior grade.
export function usageSignals(code) {
  const source = ts.createSourceFile(
    'fixture.tsx',
    code,
    ts.ScriptTarget.Latest,
    true,
  )
  const signals = {
    hotkeysImport: false,
    manualListener: false,
    jsxKeyHandler: false,
  }
  function visit(node) {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      /^@tanstack\/(react-)?hotkeys$/.test(node.moduleSpecifier.text)
    ) {
      const clause = node.importClause
      const bindings = clause?.namedBindings
      if (
        clause &&
        !clause.isTypeOnly &&
        (clause.name ||
          (bindings &&
            (ts.isNamespaceImport(bindings) ||
              bindings.elements.some((e) => !e.isTypeOnly))))
      )
        signals.hotkeysImport = true
    }
    if (
      ts.isCallExpression(node) &&
      ((ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === 'addEventListener') ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === 'addEventListener')) &&
      node.arguments.length > 0 &&
      ts.isStringLiteral(node.arguments[0]) &&
      /^key(down|up|press)$/.test(node.arguments[0].text)
    )
      signals.manualListener = true
    if (
      ts.isJsxAttribute(node) &&
      /^onKey(Down|Up|Press)(Capture)?$/.test(node.name.getText(source))
    )
      signals.jsxKeyHandler = true
    ts.forEachChild(node, visit)
  }
  visit(source)
  return signals
}

// Count explicit reads, excluding failed attempts and dependency manifests.
export function readSignals(tools, events) {
  const succeeded = new Set(
    events
      .flatMap((e) =>
        e.type === 'user' && Array.isArray(e.message.content)
          ? e.message.content
          : [],
      )
      .filter((t) => t.type === 'tool_result' && !t.is_error)
      .map((t) => t.tool_use_id),
  )
  const paths = tools
    .filter((t) => t.name === 'Read' && succeeded.has(t.id))
    .map((t) => t.input.file_path)
    .filter(Boolean)
  const skillPaths = paths.filter((path) =>
    /(?:^|\/)@tanstack\/(?:react-)?hotkeys\/skills\//.test(path),
  )
  return {
    manifestRead: paths.some(
      (path) =>
        path === 'package.json' ||
        path === './package.json' ||
        path === events[0].cwd + '/package.json',
    ),
    references: [
      ...new Set(
        skillPaths
          .filter((path) => path.includes('/references/'))
          .map((path) => path.split('/').at(-1)),
      ),
    ],
    skillsRead: [
      ...new Set(
        skillPaths
          .map((path) => path.match(/\/skills\/([^/]+)\/SKILL\.md$/)?.[1])
          .filter(Boolean),
      ),
    ],
  }
}

// TypeScript drops type-only and unused bindings. A retained import is a
// minimum check. Inspect mixed solutions for incidental helper use.
export function scoreSubmission(mode, code, grade) {
  const { outputText } = ts.transpileModule(code, {
    fileName: 'fixture.tsx',
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ESNext,
      jsx: ts.JsxEmit.Preserve,
    },
  })
  const usedHotkeys = usageSignals(outputText).hotkeysImport
  const functionalPass = grade.types && grade.behavior
  return {
    usedHotkeys,
    functionalPass,
    pass:
      functionalPass &&
      (mode === 'control' ? !usedHotkeys : mode === 'adoption' || usedHotkeys),
  }
}

// Stable fragments of the new guidance. Count a passage only when its text
// appears in a successful tool result. A path or query alone isn't evidence.
const passages = {
  auto: 'Usually omit this option.',
  textarea: 'To send on Enter in one textarea',
  preserve: 'to leave editing shortcuts such as',
  bypass: 'only to handle protected keys throughout the target',
  enabled: 'for a temporary condition, such as disabling Save',
  target: 'Target a grid directly to handle its arrow',
  coreSymbol: 'For punctuation, bind the intended character',
  reactSymbol: 'For a help shortcut, bind',
  unmount: 'The hook unregisters on unmount.',
  ref: 'so the hook can read it after render',
  group: 'Use a named scope to control a group',
  stacked: 'Providers with the same scope name share activation',
}

export function declarationSignals(tools, events) {
  const calls = new Map(tools.map((t) => [t.id, t]))
  const declarations = new Set()
  const encounters = new Set()
  const encounterTools = new Set()
  for (const event of events) {
    if (event.type !== 'user' || !Array.isArray(event.message.content)) continue
    for (const block of event.message.content) {
      if (block.type !== 'tool_result' || block.is_error) continue
      const tool = calls.get(block.tool_use_id)
      if (!tool || !['Read', 'Grep'].includes(tool.name)) continue
      const text = Array.isArray(block.content)
        ? block.content.map((part) => part.text).join('\n')
        : block.content
      if (!text) continue
      const path = tool.input.file_path
      if (tool.name === 'Read' && path?.endsWith('.d.ts'))
        declarations.add(path.split('/').at(-1))
      for (const [name, fragment] of Object.entries(passages)) {
        if (text.includes(fragment)) {
          encounters.add(name)
          encounterTools.add(tool.name)
        }
      }
    }
  }
  return {
    declarations: [...declarations],
    encounters: [...encounters],
    encounterTools: [...encounterTools],
  }
}
