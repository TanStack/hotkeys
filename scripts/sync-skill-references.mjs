// pnpm pack omits symlinks. Keep the shared text editable in one adapter and
// ship plain Markdown so installed consumers need no generator or core skill.
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const packages = resolve(import.meta.dirname, '../packages')
const source = join(packages, 'react-hotkeys/skills/react-hotkeys')
const read = (file) => readFileSync(file, 'utf8')
const write = process.argv.includes('--write')
const references = (cwd) =>
  globSync('references/*.md', { cwd }).filter(
    (file) => file !== 'references/app-hotkeys.md',
  )
const shared = references(source)

function navigation(text) {
  const start = '<!-- shared-guidance:start -->'
  const end = '<!-- shared-guidance:end -->'
  const begin = text.indexOf(start)
  const finish = text.indexOf(end)
  if (
    begin < 0 ||
    finish < begin ||
    begin !== text.lastIndexOf(start) ||
    finish !== text.lastIndexOf(end)
  )
    throw Error('Expected one shared guidance section per adapter')
  return text.slice(begin, finish + end.length)
}
const common = navigation(read(join(source, 'SKILL.md')))
function sync(path, content) {
  if (existsSync(path) && read(path) === content) return
  if (write) writeFileSync(path, content)
  else {
    console.error(
      relative(packages, path) + ' differs. Run pnpm run sync:skills.',
    )
    process.exitCode = 1
  }
}

for (const file of globSync('*-hotkeys/skills/*/SKILL.md', { cwd: packages })) {
  const dir = resolve(packages, file, '..')
  if (dir === source) continue
  for (const ref of references(dir)) {
    if (!shared.includes(ref))
      throw Error(
        'Review obsolete or framework-specific reference: ' + join(dir, ref),
      )
  }
  for (const ref of shared) sync(join(dir, ref), read(join(source, ref)))
  const path = join(dir, 'SKILL.md')
  const text = read(path)
  sync(
    path,
    text.replace(navigation(text), () => common),
  )
}
