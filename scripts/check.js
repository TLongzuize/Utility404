import { responseIssues } from './host-policy.mjs'

const button = document.querySelector('button')
const result = document.querySelector('output')
const details = document.querySelector('pre')
const progress = document.querySelector('progress')
const root = new URL('./', location.href)
const worker = new URL('sw.js', root)

async function request(path) {
  const url = new URL(path, root)
  if (url.origin !== root.origin || !url.href.startsWith(root.href)) throw Error()
  // The app worker keys cached assets by exact URL. Never count a cache hit as an HTTP check.
  if (navigator.serviceWorker?.controller) url.search = '?check=qa01'
  return fetch(url, {
    mode: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  })
}

async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}

async function verifyWorker(identifier) {
  const sw = navigator.serviceWorker
  const channel = new MessageChannel()
  let timer
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(reject, 45_000)
    })
    await Promise.race([sw.register(worker, { updateViaCache: 'none' }), deadline])
    const registration = await Promise.race([sw.ready, deadline])
    if (registration.scope !== root.href || registration.active?.scriptURL !== worker.href) return false
    const status = new Promise((resolve) => {
      channel.port1.onmessage = ({ data }) =>
        resolve(data.type === 'status' && data.value?.shell && data.value.build === identifier)
      registration.active.postMessage({ type: 'status' }, [channel.port2])
    })
    return await Promise.race([status, deadline])
  } finally {
    clearTimeout(timer)
    channel.port1.close()
  }
}

async function check() {
  const manifest = await request('check.json')
  if (!manifest.ok) throw Error()
  const bytes = await manifest.arrayBuffer()
  const { identifier, files } = JSON.parse(new TextDecoder().decode(bytes))
  const index = files.find((file) => file.path === 'index.html')
  if (!index || !files.some((file) => file.path === 'sw.js')) throw Error()
  const label = 'Bản ' + identifier + '\nDanh mục ' + (await digest(bytes)).slice(0, 16)
  details.textContent = label
  const queue = [...files, { ...index, path: './' }]
  const failures = []
  let workerOK = false
  progress.max = queue.length
  progress.value = 0
  progress.hidden = false
  async function next() {
    while (queue.length) {
      const file = queue.pop()
      try {
        const response = await request(file.path)
        const issues = responseIssues(response, file.path === './' ? 'index.html' : file.path)
        const body = await response.arrayBuffer()
        const match = body.byteLength === file.bytes && (await digest(body)) === file.sha256
        if (!match) issues.push('SHA-256')
        if (issues.length) failures.push(file.path + ' · ' + issues.join(', '))
        if (file.path === 'sw.js') workerOK = match && response.ok
      } catch {
        failures.push(file.path + ' · Kiểm tra mạng hoặc đăng nhập lại')
      }
      progress.value++
    }
  }
  await Promise.all(Array.from({ length: 5 }, next))
  result.textContent = 'Đang kiểm tra chế độ ngoại tuyến…'
  const active = workerOK && (await verifyWorker(identifier).catch(() => false))
  const count = progress.max - failures.length
  const passed = active && !failures.length
  details.textContent = [
    label,
    'HTTP, tiêu đề và SHA-256 · ' + count + '/' + progress.max,
    'Service worker · ' + (active ? 'Đúng bản, đã lưu. Phạm vi /' : 'Chưa xác nhận'),
    ...failures.slice(0, 6),
  ].join('\n')
  result.textContent = passed ? 'Đạt' : 'Cần kiểm tra lại'
}

button.disabled = false
result.textContent = ''
button.onclick = async () => {
  button.disabled = true
  details.textContent = ''
  result.textContent = 'Đang đối chiếu tệp…'
  try {
    await check()
  } catch {
    result.textContent = 'Chưa đọc được danh mục. Hãy kiểm tra mạng và đăng nhập lại Preview.'
  } finally {
    button.disabled = false
    progress.hidden = true
  }
}
