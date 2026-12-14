// Rehearse an author session in a disposable checkout. The fixture can never
// be discovered by the production registry. No Git history or network needed.
import { cp, mkdtemp, symlink, writeFile, readFile, rm, mkdir, rename, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const temp = await mkdtemp(join(tmpdir(), 'u404-author-'))
const file = (path) => join(temp, path)
let actions = 0
function command(script, args, negative = false) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: temp, encoding: 'utf8' })
  if (negative) assert(result.status !== null && result.status !== 0)
  else assert.equal(result.status, 0, (result.stdout + result.stderr).slice(-1500))
  console.log(++actions, script, args.join(' '), negative ? 'rejected as intended' : 'passed')
}
try {
  for (const dir of [
    'package.json',
    'package-lock.json',
    'docs/releases/TOOL_VERSIONS.md',
    'src',
    'scripts',
    'sdk',
    'catalog',
    'tests/integration',
    'tests/fixtures',
    'README.md',
    'README.vi.md',
    'public/assets/sprites.svg',
    'vite.config.ts',
    'tsconfig.json',
    'vitest.config.ts',
  ]) {
    if (await stat(dir).catch(() => null)) await cp(dir, file(dir), { recursive: true })
  }
  await symlink(resolve('node_modules'), file('node_modules'), 'junction')
  const id = 'fixture-width'
  const tdk = (args, bad = false) => command('scripts/tdk.mjs', args, bad)
  const plugin = (args, bad = false) => command('scripts/plugin.mjs', args, bad)
  const create = ['create', '--id', id, '--category', 'text']
  tdk([...create, '--dry-run'])
  assert.equal(await stat(file('drafts/' + id)).catch(() => null), null)
  tdk(create)
  tdk(create, true)
  tdk(['create', '--id', 'word-counter', '--category', 'text'], true)
  tdk(['create', '--id', 'new-tool', '--category', 'invalid'], true)
  const draft = 'drafts/' + id + '/'
  const meta = JSON.parse(await readFile(file(draft + 'manifest.json'), 'utf8'))
  Object.assign(meta, {
    name: ['Line widths', 'Độ dài dòng'],
    description: ['Count code points per line.', 'Đếm mã Unicode theo dòng.'],
    limits: ['Combining marks count separately.', 'Dấu kết hợp được đếm riêng.'],
    glyph: 'LW',
    workflow: 'text',
  })
  await writeFile(file(draft + 'manifest.json'), JSON.stringify(meta))
  const path = 'src/builtins/' + id + '/'
  await mkdir(file(path))
  await rename(file(draft + 'manifest.json'), file(path + 'manifest.json'))
  const source =
    "import type {Processor} from '../../engine/types'\nexport const process:Processor=(_,job)=>({text:job.options.text.split(/\\r?\\n/).map(s=>Array.from(s).length).join(',')})"
  const fix =
    "import {expect,test} from 'vitest'\nimport {executeWorkflow,workflow} from '../../src/engine/workflow'\nimport {process} from '../../src/builtins/modules'\nimport {names} from '../../src/app/vi-names'\ntest('unicode',async()=>{ const id='fixture-width';expect(names[id]).toBe('Độ dài dòng');expect(await executeWorkflow(workflow('w',[{tool:id,options:{}}]),{kind:'text',text:'😀\\nĐức'},new AbortController().signal,undefined,(tool,job,signal,report)=>process(tool.id,job,report,signal))).toEqual({kind:'text',text:'1,3'})})"
  await writeFile(file(path + 'processor.ts'), source.replace('Array.from(s)', 's'))
  await writeFile(file('tests/integration/' + id + '.test.ts'), fix)
  command('scripts/catalog.mjs', [], true)
  command('scripts/catalog.mjs', ['--write'])
  command('scripts/studio-icons.mjs', [])
  command('scripts/catalog.mjs', [])
  command('scripts/versions.mjs', [], true)
  tdk(['test', id], true)
  await writeFile(file(path + 'processor.ts'), source)
  command('scripts/versions.mjs', [
    '--review',
    '--change',
    id + ':new',
    '--reason',
    'New text reader. All shared behavior retained.',
  ])
  command('scripts/versions.mjs', [])
  tdk(['test', id])
  await writeFile(file(path + 'processor.ts'), source + '\n// No behavior change.\n')
  command('scripts/versions.mjs', [], true)
  command('scripts/versions.mjs', [
    '--review',
    '--unchanged',
    '--reason',
    'Only a source comment changed. No runtime effect.',
  ])
  command('scripts/versions.mjs', [])
  const official = file('sdk/examples/forge404.clean-list.json')
  const updated = JSON.parse(await readFile(official, 'utf8'))
  updated.author = 'Regression test'
  await writeFile(official, JSON.stringify(updated))
  const reviewExtension = [
    '--review',
    '--unchanged',
    '--reason',
    'Extension author update only. Built-in behavior unchanged.',
  ]
  command('scripts/versions.mjs', reviewExtension, true)
  updated.version = '1.0.1'
  await writeFile(official, JSON.stringify(updated))
  command('scripts/versions.mjs', reviewExtension)
  command('scripts/versions.mjs', [])
  const def = 'drafts/example.lines.json'
  plugin(['create', 'example.lines'])
  plugin(['create', 'example.lines'], true)
  await writeFile(file(def + '.test.json'), JSON.stringify({ input: ' a\n\nb ', expected: 'a\nb' }))
  plugin(['validate', def])
  plugin(['test', def])
  plugin(['pack', def])
  plugin(['validate', 'release/extensions/example.lines-1.0.0.u404plugin'])
  console.log({
    commands: actions,
    handwrittenBuiltInFiles: 3,
    handwrittenPluginFiles: 2,
    externalServices: 0,
  })
} finally {
  await rm(temp, { recursive: true, force: true })
}
