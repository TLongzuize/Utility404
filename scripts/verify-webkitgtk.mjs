// Additional Linux WebKit checks through a dedicated local WebKitWebDriver.
// This is separate from Playwright WebKit and physical Safari testing.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import { pack } from '../sdk/index.ts'
import { startStatic } from './serve-static.mjs'
import { readSheet } from './verify-video.mjs'

const port = Number(process.env.UTILITY404_WEBKITGTK_PORT ?? 9516)
assert(Number.isInteger(port) && port > 0 && port < 65536)
const endpoint = 'http://127.0.0.1:' + port + '/session'
async function command(url, payload, method = payload ? 'POST' : 'GET') {
  const response = await fetch(url, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(45000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const { value } = await response.json()
  if (!response.ok) throw Error(value.message)
  return value
}
const session = await command(endpoint, { capabilities: { alwaysMatch: { browserName: 'MiniBrowser' } } })
const request = (path, payload) => command(endpoint + '/' + session.sessionId + path, payload)
const run = (fn, ...args) => request('/execute/sync', { script: 'return (' + fn + ')(...arguments)', args })
async function until(name, fn, ...args) {
  const end = Date.now() + 25000
  do {
    const result = await run(fn, ...args)
    if (result) return result
    await pause(100)
  } while (Date.now() < end)
  const alert = await run(() => document.querySelector('[role=alert]')?.textContent)
  throw Error('Missing ' + name + (alert ? ' - ' + alert : ''))
}
const text = (value) => until(value, (s) => document.body.innerText.includes(s), value)
const click = (label) =>
  until(
    label,
    (value) => {
      const button = [...document.querySelectorAll('button')].find(
        (b) => b.innerText.trim() === value && !b.disabled,
      )
      if (!button) return false
      button.click()
      return true
    },
    label,
  )
async function choose(selector, name, type, data) {
  await until(
    selector,
    (selector, name, type, base64) => {
      const el = document.querySelector(selector)
      if (!el) return false
      const transfer = new DataTransfer()
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
      transfer.items.add(new File([bytes], name, { type }))
      el.files = transfer.files
      el.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    selector,
    name,
    type,
    Buffer.from(data).toString('base64'),
  )
}
async function schedule(tabs, label) {
  const time = Date.now() + 800
  for (const handle of tabs) {
    await request('/window', { handle })
    assert(
      await run(
        (value, when) => {
          const button = [...document.querySelectorAll('button')].find(
            (b) => b.innerText.trim() === value && !b.disabled,
          )
          if (!button || when <= Date.now()) return false
          window.setTimeout(() => button.click(), when - Date.now())
          return true
        },
        label,
        time,
      ),
      label,
    )
  }
}
async function storage(tabs, url) {
  const names = ['Hồ sơ', 'Đà Nẵng']
  for (const [i, handle] of tabs.entries()) {
    await request('/window', { handle })
    await request('/url', { url: url + '#/workflows' })
    assert(
      await run(() => {
        Reflect.deleteProperty(Navigator.prototype, 'locks')
        return !navigator.locks
      }),
    )
    await choose(
      'input[aria-label="Import workflow file"]',
      'mẫu.json',
      'application/json',
      JSON.stringify({
        type: 'utility404-workflow',
        version: 1,
        name: names[i],
        steps: [{ tool: 'json-to-csv', options: {} }],
      }),
    )
    await until(
      'import',
      (name) => [...document.querySelectorAll('label.control input')].some((input) => input.value === name),
      names[i],
    )
  }
  await schedule(tabs, 'Save workflow locally')
  for (const handle of tabs) {
    await request('/window', { handle })
    for (const name of names) await text(name)
    const saved = await run(() => JSON.parse(localStorage.getItem('utility404.workflows')))
    assert.deepEqual(saved.map((v) => v.name).sort(), [...names].sort())
  }
  console.log('PASS simultaneous workflow saves without Web Locks')
  const clean = JSON.parse(await readFile('sdk/examples/forge404.clean-list.json', 'utf8'))
  const key = 'utility404.extension.v1.' + clean.id
  for (const [i, handle] of tabs.entries()) {
    await request('/window', { handle })
    await run(() => {
      location.hash = '#/extensions'
    })
    if (!i) {
      await until('Clean list review', () => {
        const card = [...document.querySelectorAll('article')].find((node) =>
          node.innerText.includes('Clean list'),
        )
        const review =
          card &&
          [...card.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Review permissions')
        if (!review) return false
        review.click()
        return true
      })
      await click('Approve and install')
    }
    await text('Open extension')
    const update = await pack({ ...clean, version: '1.0.' + (i + 1) })
    await choose(
      '.extensions input[type=file]',
      'update.u404plugin',
      'application/json',
      JSON.stringify(update),
    )
    await text('Approve update')
    await run((k) => {
      const save = Storage.prototype.setItem
      window.approvals = []
      Storage.prototype.setItem = function (id, v) {
        if (this === localStorage && id === k) window.approvals.push(JSON.parse(v).active.definition.version)
        return save.call(this, id, v)
      }
    }, key)
  }
  await schedule(tabs, 'Approve update')
  const writes = []
  for (const handle of tabs) {
    await request('/window', { handle })
    await text('Restore previous version · 1.0.0')
    writes.push(...(await run(() => window.approvals)))
  }
  const record = await run((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.deepEqual(writes, [record.active.definition.version])
  assert.equal(record.previous.definition.version, '1.0.0')
  console.log('PASS exactly one approval from two competing updates')
}
// Hold only the writer's IndexedDB open callback. The consent change and
// actual transactions run in two native WebKit tabs, as in workspace.spec.ts.
async function revokePendingSave(first, second) {
  const enable = 'Enable file saving'
  const disable = 'Disable saving and delete stored copies'
  for (const handle of [second, first]) {
    await request('/window', { handle })
    await run(() => {
      location.hash = '#/workspace'
    })
    await text(enable)
    assert(await run(() => !navigator.locks))
  }
  await click(enable)
  await text(disable)
  await choose(
    'input[aria-label="Add files from device"]',
    'pending.png',
    'image/png',
    await readFile('tests/fixtures/ocr-vie.png'),
  )
  await until('file selection', () => {
    const box = document.querySelector('input[aria-label="Select pending.png"]')
    if (!box) return false
    box.click()
    return box.checked
  })
  await run(() => {
    const open = indexedDB.open.bind(indexedDB)
    indexedDB.open = (...args) => {
      const request = open(...args)
      if (args[0] === 'utility404-workspace') {
        indexedDB.open = open
        request.addEventListener('success', (event) => {
          event.stopImmediatePropagation()
          window.resumeSave = () => request.onsuccess.call(request, event)
        })
      }
      return request
    }
  })
  await click('Save selected locally')
  await until('pending save', () => !!window.resumeSave)
  await request('/window', { handle: second })
  // Enabling persistence only opts in the writer. A newly loaded tab
  // restores that consent, while an existing tab remains temporary.
  await request('/refresh', {})
  await text(disable)
  assert(
    await run(() => {
      Reflect.deleteProperty(Navigator.prototype, 'locks')
      return !navigator.locks
    }),
  )
  await click(disable)
  await click('Confirm')
  await text(enable)
  await request('/window', { handle: first })
  await text(enable)
  await run(() => {
    window.resumeSave()
  })
  await until('writer finished', () =>
    [...document.querySelectorAll('button')].some(
      (b) => !b.disabled && b.innerText.trim() === 'Enable file saving',
    ),
  )
  await text('pending.png')
  await request('/window', { handle: second })
  await request('/refresh', {})
  await click(enable)
  await text(disable)
  assert.equal(await run(() => document.body.innerText.includes('pending.png')), false)
  console.log('PASS revocation during pending save, no resurrected file')
}

async function exportedPng(name) {
  // Inspect the actual PNG Blob before the browser's native save dialog.
  await until('PNG export', () => {
    const download = document.querySelector('button[aria-label^="Download "][aria-label$=".png"]')
    if (!download) return false
    delete window.pngBytes
    delete window.sheetName
    const create = URL.createObjectURL
    const capture = (event) => {
      if (event.target instanceof HTMLAnchorElement && event.target.download) {
        event.preventDefault()
        window.sheetName = event.target.download
      }
    }
    URL.createObjectURL = function (blob) {
      blob.arrayBuffer().then((buffer) => {
        window.pngBytes = Array.from(new Uint8Array(buffer))
      })
      return create.call(this, blob)
    }
    document.addEventListener('click', capture, true)
    try {
      download.click()
    } finally {
      document.removeEventListener('click', capture, true)
      URL.createObjectURL = create
    }
    return true
  })
  const bytes = await until('PNG bytes', () => window.pngBytes)
  assert.equal(await run(() => window.sheetName), name)
  assert.deepEqual(bytes.slice(0, 8), [137, 80, 78, 71, 13, 10, 26, 10])
  return bytes
}
async function sparseVideo(stem, extension) {
  await run(() => {
    location.hash = '#/tool/video-frame'
  })
  await until(
    'frame extractor',
    () => !!document.querySelector('.tool-heading use[href$="#tool-video-frame"]'),
  )
  const name = stem + '.' + extension
  await choose('input.file-input', name, 'video/' + extension, await readFile('tests/fixtures/' + name))
  for (const time of [0.75, 1, 0.999, 1.75]) {
    await run((value) => {
      const input = document.querySelector('form input[type=number]')
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      setter.call(input, String(value))
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, time)
    await until(
      'frame time',
      (v) => document.querySelector('form input[type=number]').valueAsNumber === v,
      time,
    )
    await click('Run tool')
    const bytes = await exportedPng(stem + '-frame.png')
    const [r, g, b, a] = await run(async (data) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(data)], { type: 'image/png' }))
      try {
        if (image.width !== 64 || image.height !== 48) throw Error('Unexpected dimensions')
        const context = new OffscreenCanvas(64, 48).getContext('2d')
        context.drawImage(image, 0, 0)
        return Array.from(context.getImageData(32, 24, 1, 1).data)
      } finally {
        image.close()
      }
    }, bytes)
    assert(
      a === 255 && g < 55 && (time < 1 ? r > 210 && b < 45 : b > 210 && r < 45),
      'Wrong pixel at ' + time,
    )
    console.log('PASS offline', name, time, [r, g, b, a])
  }
}
async function offline(url, stop) {
  await request('/url', { url: url + '#/settings?section=offline' })
  await click('Install all engines')
  await text('Offline pack installed.')
  await until('service worker', () => !!navigator.serviceWorker.controller)
  await stop()
  await request('/refresh', {})
  await until('offline pack retained', () => !!document.querySelector('button[aria-label="Remove pack all"]'))
  console.log('PASS cached shell after local server shutdown')
  await run(() => {
    location.hash = '#/tool/image-ocr'
  })
  await text('Recognition language')
  await choose(
    'input.file-input',
    'Tiếng Việt.png',
    'image/png',
    await readFile('tests/fixtures/ocr-vie.png'),
  )
  await run(() => {
    const select = document.querySelector('form select')
    select.value = 'vie'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await click('Run tool')
  assert.equal(
    await until('OCR', () => document.querySelector('textarea.result-text')?.value),
    'Nguyễn Đức học tiếng Việt ở Hà Nội',
  )
  console.log('PASS Vietnamese OCR offline')
  await run(() => {
    location.hash = '#/tool/video-thumbnails'
  })
  await until(
    'thumbnails',
    () => !!document.querySelector('.tool-heading use[href$="#tool-video-thumbnails"]'),
  )
  await choose(
    'input.file-input',
    'audit-red-blue.webm',
    'video/webm',
    await readFile('tests/fixtures/audit-red-blue.webm'),
  )
  await click('Run tool')
  const bytes = await exportedPng('audit-red-blue-thumbnails.png')
  const sheet = await run(readSheet, bytes)
  assert.deepEqual(sheet, {
    width: 960,
    height: 360,
    tiles: ['red', 'red', 'red', 'red', 'blue', 'blue', 'blue', 'blue'],
  })
  console.log('PASS offline video', JSON.stringify(sheet))
  await sparseVideo('red-blue-1fps', 'webm')
  await request('/refresh', {})
  await sparseVideo('red-blue-vfr', 'mp4')
}
let server
try {
  console.log(session.capabilities.browserName, session.capabilities.browserVersion)
  server = await startStatic({ root: process.argv[2] ?? 'dist', prefix: 'Utility404' })
  const first = await request('/window')
  const { handle } = await request('/window/new', { type: 'tab' })
  await storage([first, handle], server.url)
  await revokePendingSave(first, handle)
  await command(endpoint + '/' + session.sessionId + '/window', undefined, 'DELETE')
  await request('/window', { handle: first })
  await offline(server.url, async () => {
    await server.close()
    server = undefined
  })
} finally {
  await server?.close()
  await command(endpoint + '/' + session.sessionId, undefined, 'DELETE')
}
