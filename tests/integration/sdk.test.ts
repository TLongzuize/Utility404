import { test, expect, vi, afterEach } from 'vitest'
import { pack, inspect, validate, transform } from '../../sdk'
import { copy, localCopy } from '../../src/app/locales'
import { change, read, approved, official } from '../../src/extensions/store'
import clean from '../../sdk/examples/forge404.clean-list.json'
import cases from '../../sdk/examples/cases.json'
import { editOrder } from '../../src/app/workflow-editor'
import { workflow } from '../../src/engine/workflow'

afterEach(() => vi.unstubAllGlobals())
test('official text capabilities return independently specified values', async () => {
  const catalog = await official()
  expect(catalog).toHaveLength(cases.length)
  for (const item of cases) {
    const entry = catalog.find((b) => b.definition.id === item.id)!
    expect(transform((await inspect(JSON.stringify(entry))).definition, item.input)).toBe(item.expected)
  }
})
test('closed envelope rejects unrecognized capabilities, code, metadata, noncanonical and corrupt input', async () => {
  const bundle = await pack(clean)
  for (const patch of [
    { id: 'merge-pdf' },
    { id: '../file' },
    { kind: 'javascript' },
    { api: 2 },
    { permissions: ['input.text', 'storage'] },
    { permissions: ['file.read'] },
    { permissions: ['network'] },
    { author: '<svg>' },
    { name: { en: 'one' } },
    { steps: ['fetch'] },
    { steps: Array(17).fill('trim') },
    { version: '0.1' },
    { token: 'forged' },
    { html: '<p>' },
  ]) {
    expect(() => validate({ ...clean, ...patch })).toThrow()
  }
  for (const raw of [
    'PK\u0003\u0004',
    'x'.repeat(65537),
    '{}',
    JSON.stringify({ ...bundle, sha256: '0' }),
    JSON.stringify(bundle).replace('"api":1', '"api":1,"api":1'),
  ]) {
    await expect(inspect(raw)).rejects.toThrow()
  }
  expect(() => transform(bundle.definition, 'a\n'.repeat(50001))).toThrow()
  expect(() => transform({ ...bundle.definition, steps: ['lines.number'] }, 'a'.repeat(1048576))).toThrow()
})
test('failed update keeps old data, disabling and rollback revoke previous grants', async () => {
  const data = new Map<string, string>()
  const setItem = vi.fn((k: string, v: string) => {
    data.set(k, v)
  })
  vi.stubGlobal('localStorage', {
    setItem,
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => data.delete(k),
  })
  const id = clean.id,
    v1 = await pack(clean),
    v2 = await pack({ ...clean, version: '1.1.0' })
  await change(id, 'install', v1)
  await expect(change(id, 'install', v1)).rejects.toThrow()
  setItem.mockImplementationOnce(() => {
    throw Error('quota')
  })
  await expect(change(id, 'install', v2)).rejects.toThrow('quota')
  expect(await approved(v1)).toEqual(v1)
  await change(id, 'install', v2)
  await expect(approved(v1)).rejects.toThrow()
  await change(id, 'rollback')
  expect((await read(id))?.enabled).toBe(false)
  await change(id, 'enable')
  expect(await approved(v1)).toEqual(v1)
  await change(id, 'disable')
  await expect(approved(v1)).rejects.toThrow()
  await change(id, 'remove')
  expect(data.size).toBe(0)
})
test('namespace translations retain identical placeholder sets and no empty fallback', () => {
  for (const id of Object.keys(copy)) {
    const pair = [localCopy(id, false)!, localCopy(id, true)!]
    expect(pair.every((v) => v?.trim())).toBe(true)
    const keys = pair.map((s) => s.match(/{\w+}/g)?.sort() ?? [])
    expect(keys[0]).toEqual(keys[1])
  }
  expect(localCopy('missing', true)).toBeUndefined()
})
test('step copies retain independent options and original order', () => {
  const source = workflow('test', [{ tool: 'slug-maker', options: {} }])
  const clone = editOrder(source, 0, 0)
  expect(clone.steps).toHaveLength(2)
  expect(clone.steps[0].options).not.toBe(clone.steps[1].options)
  expect(source.steps).toHaveLength(1)
  expect(editOrder(source, 0, -1)).toBe(source)
})
test('timed out and aborted text workers are terminated, not reused', async () => {
  const { execute } = await import('../../src/extensions/run')
  const pkg = await pack(clean)
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ active: pkg, enabled: true }) })
  const kill = vi.fn()
  let sent!: () => void
  const worker = () =>
    new Promise<void>((resolve) => {
      sent = resolve
    })
  vi.stubGlobal(
    'Worker',
    class {
      postMessage() {
        sent()
      }
      terminate = kill
    },
  )
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    const guard = new AbortController()
    let posted = worker()
    const timed = expect(execute(pkg, 'a', guard.signal)).rejects.toThrow('plugin.failed')
    await posted
    await vi.advanceTimersByTimeAsync(5001)
    await timed
    posted = worker()
    const aborted = expect(execute(pkg, 'a', guard.signal)).rejects.toMatchObject({ name: 'AbortError' })
    await posted
    guard.abort()
    await aborted
    expect(kill).toHaveBeenCalledTimes(2)
  } finally {
    vi.useRealTimers()
  }
})

test('a reviewed approval cannot overwrite a different version, restore a removal, or remove a replacement', async () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    setItem: (k: string, v: string) => data.set(k, v),
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => data.delete(k),
  })
  const id = clean.id
  const one = await pack(clean)
  const two = await pack({ ...clean, version: '1.0.1' })
  const three = await pack({ ...clean, version: '1.0.2' })
  await change(id, 'install', one)
  const reviewed = [...data.values()][0]
  await change(id, 'install', two)
  await expect(change(id, 'install', three, reviewed)).rejects.toThrow('plugin.changed')
  await expect(change(id, 'remove', undefined, reviewed)).rejects.toThrow('plugin.changed')
  expect(await approved(two)).toEqual(two)
  await change(id, 'remove')
  await expect(change(id, 'install', three, reviewed)).rejects.toThrow('plugin.changed')
  expect(data.size).toBe(0)
})
