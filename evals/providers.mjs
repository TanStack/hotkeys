import { spawnSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const providers = new Map([
  ['luna', ['codex', 'gpt-6-luna', 'low']],
  ['luna-high', ['codex', 'gpt-6-luna', 'high']],
  ['terra', ['codex', 'gpt-6.1-terra', 'low']],
  ['neon', ['agy', 'gemini-4-neon-low', 'low']],
  ['kimi', ['opencode', 'github-copilot/kimi-k3', 'default']],
  ...['haiku', 'sonnet', 'opus'].map((name) => [
    name,
    ['claude', 'claude-' + name + '-5-5', 'low'],
  ]),
])

export function generate(m, { cwd, prompt, guidance }, save) {
  const [cli, model, effort] = providers.get(m)
  if (cli === 'claude') {
    const args = [
      '-p',
      '--model',
      model,
      '--effort',
      effort,
      '--safe-mode',
      '--restricted',
      '--strict-mcp-config',
      '--no-session-persistence',
      '--tools',
      'Read,Grep,Glob',
      '--output-format',
      'stream-json',
      '--verbose',
    ]
    if (guidance)
      args.push(
        '--append-system-prompt',
        'Project instructions from AGENTS.md:\n' + guidance,
      )
    const result = spawnSync(cli, args, {
      cwd,
      input: prompt,
      encoding: 'utf8',
      timeout: 300000,
      maxBuffer: 16000000,
    })
    save('trace.jsonl', result.stdout || '')
    save('stderr.log', result.stderr || '')
    if (result.status !== 0)
      throw result.error ?? Error(result.stderr || result.stdout.slice(-700))
    const last = JSON.parse(result.stdout.trim().split('\n').at(-1))
    if (last.type !== 'result' || last.is_error || !last.result)
      throw Error(last.result || 'No result')
    return last.result
  }
  const args = [
    'exec',
    '--ephemeral',
    '--ignore-user-config',
    '--ignore-rules',
    '--skip-git-repo-check',
    '-s',
    'read-only',
    '--disable',
    'apps',
    '-m',
    model,
    '-c',
    'model_reasoning_effort=' + JSON.stringify(effort),
    '-c',
    'web_search="disabled"',
    '-c',
    'project_doc_max_bytes=0',
    '--json',
  ]
  if (guidance)
    args.push(
      '-c',
      'developer_instructions=' +
        JSON.stringify('Project instructions from AGENTS.md:\n' + guidance),
    )

  const start = Date.now()
  const external = ['neon', 'kimi'].includes(m)
  const input =
    (guidance
      ? 'Project instructions from AGENTS.md:\n' + guidance + '\n\n'
      : '') +
    'Read only files in this project. Do not edit files, access the network, run tests or use external tools.\n\n' +
    prompt
  if (external && guidance) rmSync(join(cwd, 'AGENTS.md'))
  const command =
    m === 'kimi'
      ? ['opencode', 'run', '--model', model, '--format', 'json', input]
      : m === 'neon'
        ? [
            'agy',
            '--sandbox',
            '--disable-slash-commands',
            '--print-timeout',
            '280s',
            '--model',
            model,
            '--output-format',
            'stream-json',
            '-p',
            input,
          ]
        : ['codex', ...args, '-']
  const env = { ...process.env }
  if (m === 'kimi') {
    const permissions = {
      permission: {
        '*': 'deny',
        read: 'allow',
        glob: 'allow',
        grep: 'allow',
        external_directory: 'deny',
      },
    }
    writeFileSync(join(cwd, 'opencode.json'), JSON.stringify(permissions))
    env.OPENCODE_CONFIG_CONTENT = JSON.stringify(permissions)
  }
  const r = spawnSync(command[0], command.slice(1), {
    cwd,
    env,
    input: external ? '' : prompt,
    encoding: 'utf8',
    timeout: m === 'kimi' ? 600000 : 300000,
    maxBuffer: 24000000,
  })
  save('trace.jsonl', r.stdout || '')
  save('duration.txt', String(Date.now() - start))
  save('stderr.log', r.stderr || '')
  if (m === 'kimi') {
    const error = r.stdout
      ?.split('\n')
      .find((line) => line.startsWith('{"type":"error"'))
    if (error) {
      const { type, message } = JSON.parse(error).error
      throw Error('OpenCode ' + type + ': ' + message)
    }
  }
  if (r.status !== 0)
    throw (
      r.error ??
      Error((r.stderr || '').slice(-400) + (r.stdout || '').slice(-500))
    )
  const trace = r.stdout
    .trim()
    .split('\n')
    .filter((l) => l.startsWith('{'))
    .map(JSON.parse)
  let last
  if (m === 'neon') {
    if (
      trace[0]?.init?.model !== model ||
      trace.at(-1)?.result?.status !== 'SUCCESS'
    )
      throw Error(r.stdout.slice(-420))
    last = trace.at(-1).result.response
  } else if (m === 'kimi') {
    if (
      trace.some((t) => t.type === 'error') ||
      trace.at(-1)?.part?.reason !== 'stop'
    )
      throw Error(r.stdout.slice(-420))
    last = trace
      .filter((t) => t.type === 'text')
      .map((t) => t.part.text)
      .join('\n')
  } else {
    last = trace
      .filter(
        (x) => x.type === 'item.completed' && x.item.type === 'agent_message',
      )
      .at(-1)?.item.text
    if (trace.at(-1)?.type !== 'turn.completed')
      throw Error(r.stdout.slice(-390))
  }
  if (!last) throw Error('Missing output')

  return last
}
