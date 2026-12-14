import { mkdir, writeFile, access } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { spawnSync } from 'node:child_process'
import { registry } from './catalog.mjs'
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    id: { type: 'string' },
    category: { type: 'string' },
    kind: { type: 'string', default: 'text' },
    'dry-run': { type: 'boolean' },
  },
})
const [command, target] = positionals
const { tools } = await registry()
const id = values.id ?? target
const valid = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
if (command === 'test' || command === 'category' || command === 'changed') {
  if (
    (command === 'test' && !tools.some((t) => t.id === id)) ||
    (command === 'category' && !tools.some((t) => t.category === target))
  )
    throw Error('Unknown tool or category')
  let args = ['tests/unit', 'tests/integration']
  if (command === 'test' && tools.some((t) => t.id === id && t.engine === 'modules'))
    args = [
      'tests/integration/modules.test.ts',
      'tests/integration/release.test.ts',
      'tests/integration/' + id + '.test.ts',
    ]
  if (command === 'changed') {
    const ref = spawnSync('git', ['rev-parse', '--verify', 'v1.0.0-r11^{commit}'])
    if (ref.status === 0) args.push('--changed', 'v1.0.0-r11')
    else console.log('Release history unavailable. Running the full Vitest suite.')
  }
  const status = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...args], {
    stdio: 'inherit',
  }).status
  process.exitCode = status ?? 1
} else if (command === 'create') {
  const { category, kind } = values
  if (!id || !valid.test(id) || tools.some((t) => t.id === id)) throw Error('Supply a unique hyphenated --id')
  if (!tools.some((t) => t.category === category)) throw Error('Choose an existing --category')
  if (!['text', 'calculator', 'file', 'batch'].includes(kind))
    throw Error('Expected --kind text, calculator, file or batch')
  const dir = 'drafts/' + id
  if (
    await access(dir).then(
      () => true,
      () => false,
    )
  )
    throw Error('Draft already exists')
  const spec = {
    api: 1,
    version: '1.0.0',
    id,
    category,
    glyph: 'XX',
    name: ['', ''],
    description: ['', ''],
    limits: ['', ''],
    keywords: [],
    input: ['Text'],
    output: 'Text',
  }
  if (['file', 'batch'].includes(kind)) {
    spec.files = { min: 1, ...(kind === 'file' ? { max: 1 } : { batch: true }) }
    spec.input = ['File']
  } else if (kind === 'calculator')
    spec.fields = [{ id: 'value', type: 'number', label: 'Value', initial: '0' }]
  else spec.sample = { text: 'Example' }
  if (!values['dry-run']) {
    await mkdir('drafts', { recursive: true })
    await mkdir(dir)
    await writeFile(dir + '/manifest.json', JSON.stringify(spec, null, 2) + '\n', { flag: 'wx' })
    await writeFile(
      dir + '/processor.ts',
      "import type {Processor} from '../../engine/types'\nexport const process:Processor=async()=>{throw Error('Unfinished draft')}\n",
      { flag: 'wx' },
    )
    await writeFile(
      dir + '/processor.test.ts',
      "import {expect,test} from 'vitest'\nimport {process} from '../../src/builtins/" +
        id +
        "/processor'\ntest('" +
        id +
        " has an independent expected result',async()=>{\n const result=await process('" +
        id +
        "',{files:[],options:{}},()=>{})\n expect(result.text).toBe('REPLACE_WITH_EXPECTED_OUTPUT')\n})\n",
      { flag: 'wx' },
    )
    await writeFile(
      dir + '/README.md',
      '# ' +
        id +
        '\n\nStart at 1.0.0. Declare a new entry with npm run versions:review after finishing the implementation. Complete both languages, replace the processor and add an independent expectation in tests/integration/ (move processor.test.ts there and rename it) before moving to src/builtins. See docs/development/TOOL_DEVELOPMENT.md.\n',
    )
  }
  console.log(dir, kind, values['dry-run'] ? 'dry run' : 'created outside the registry')
} else throw Error('Unknown TDK action')
