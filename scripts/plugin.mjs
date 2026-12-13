import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { assertId, pack, inspect, transform } from '../sdk/index.ts'
import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
const {
  values,
  positionals: [cmd, path],
} = parseArgs({
  allowPositionals: true,
  options: { id: { type: 'string' }, out: { type: 'string' }, 'dry-run': { type: 'boolean' } },
})
if (cmd === 'create') {
  const id = values.id ?? path
  assertId(id)
  const draft = {
    schema: 1,
    api: 1,
    kind: 'text-pipeline',
    id,
    version: '1.0.0',
    author: 'Local',
    license: 'MIT',
    name: { en: 'Trim lines', vi: 'Dọn dòng' },
    description: {
      en: 'Remove surrounding whitespace and empty lines.',
      vi: 'Bỏ khoảng trắng hai đầu và dòng trống.',
    },
    permissions: ['input.text', 'output.text'],
    steps: ['trim', 'lines.nonempty'],
  }
  if (!values['dry-run']) {
    await mkdir('drafts', { recursive: true })
    await writeFile('drafts/' + id + '.json', JSON.stringify(draft, null, 2) + '\n', { flag: 'wx' })
  }
  console.log('drafts/' + id + '.json')
} else {
  const samples = JSON.parse(await readFile('sdk/examples/cases.json', 'utf8'))
  const targets = path ? [path] : samples.map((s) => 'sdk/examples/' + s.id + '.json')
  for (const file of targets) {
    const raw = await readFile(file, 'utf8')
    const bundle = file.endsWith('.u404plugin') ? await inspect(raw) : await pack(JSON.parse(raw))
    await inspect(JSON.stringify(bundle))
    const { definition: d } = bundle
    if (cmd === 'test') {
      const example =
        samples.find((s) => s.id === d.id) ?? JSON.parse(await readFile(file + '.test.json', 'utf8'))
      assert.equal(transform(d, example.input), example.expected)
    }
    if (cmd === 'build' || cmd === 'pack') {
      const dir = values.out ?? 'release/extensions'
      await mkdir(dir, { recursive: true })
      const dest = join(dir, d.id + '-' + d.version + '.u404plugin')
      const body = JSON.stringify(bundle)
      try {
        await writeFile(dest, body, { flag: 'wx' })
      } catch (e) {
        if (e.code !== 'EEXIST' || (await readFile(dest, 'utf8')) !== body) throw e
      }
    }
    console.log(d.id, d.version, bundle.sha256)
  }
}
