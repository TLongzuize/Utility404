import { responseIssues } from './host-policy.mjs'

const button = document.querySelector('button')
const result = document.querySelector('output')
const details = document.querySelector('pre')
const progress = document.querySelector('progress')
const root = new URL('./', location.href)
const worker = new URL('sw.js', root)

async function request(path, skipToolbar = false) {
  const url = new URL(path, root)
  if (url.origin !== root.origin || !url.href.startsWith(root.href)) throw Error()
  // The app worker keys cached assets by exact URL. Never count a cache hit as an HTTP check.
  if (navigator.serviceWorker?.controller) url.search = '?check=qa01'
  return fetch(url, {
    mode: 'same-origin',
    // Vercel's documented automation option. Authentication is unchanged.
    headers: skipToolbar ? { 'x-vercel-skip-toolbar': '1' } : {},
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

async function probe(file, skipToolbar = false) {
  try {
    const response = await request(file.path, skipToolbar)
    const issues = responseIssues(response, file.path === './' ? 'index.html' : file.path)
    const body = await response.arrayBuffer()
    const match = body.byteLength === file.bytes && (await digest(body)) === file.sha256
    if (!match) issues.push('SHA-256 (' + body.byteLength + '/' + file.bytes + ' B)')
    return { issues, body, match: match && response.ok }
  } catch {
    return { issues: ['Kiểm tra mạng hoặc đăng nhập lại'], match: false }
  }
}

// Only describe a single extra script when the reference response matched the build.
// Neither response is edited for hashing. Never render or print received markup.
function toolbarAdded(normal, automated) {
  if (!normal.body || normal.body.byteLength > 64 * 1024 || automated.issues.length) return false
  const decode = new TextDecoder('utf-8', { ignoreBOM: true })
  const actual = decode.decode(normal.body)
  const reference = decode.decode(automated.body)
  const marker = actual.indexOf('https://vercel.live/_next-live/feedback/feedback.js')
  if (marker < 0) return false
  const start = actual.lastIndexOf('<script', marker)
  const end = actual.indexOf('</script>', marker)
  if (start < 0 || end < 0) return false
  const extra = actual.slice(start, end + 9)
  return (
    /^<script\b[^<>]*?\ssrc=["']https:\/\/vercel\.live\/_next-live\/feedback\/feedback\.js["'][^<>]*>\s*<\/script>$/i.test(
      extra,
    ) && actual.slice(0, start) + actual.slice(end + 9) === reference
  )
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
  const differences = []
  let ordinaryFailures = 0
  let automatedFailures = 0
  let workerOK = false
  progress.max = queue.length
  progress.value = 0
  progress.hidden = false
  async function next() {
    while (queue.length) {
      const file = queue.pop()
      const html = file.path === './' || file.path === 'index.html'
      const normal = await probe(file)
      const automated = html ? await probe(file, true) : normal
      if (normal.issues.length) ordinaryFailures++
      if (automated.issues.length) automatedFailures++
      if (file.path === 'sw.js') workerOK = normal.match
      if (normal.issues.length || automated.issues.length) {
        const reason = normal.issues.join(', ')
        const other = automated.issues.join(', ')
        if (html && reason !== other) {
          const note = toolbarAdded(normal, automated) ? ' · thêm mã thanh Vercel' : ''
          differences.push(file.path + ' · ' + (reason || 'khớp') + note + ' → ' + (other || 'khớp'))
        } else failures.push(file.path + ' · ' + reason)
      }
      progress.value++
    }
  }
  await Promise.all(Array.from({ length: 5 }, next))
  result.textContent = 'Đang kiểm tra chế độ ngoại tuyến…'
  const active = workerOK && (await verifyWorker(identifier).catch(() => false))
  const tally = (errors) => progress.max - errors + '/' + progress.max
  const passed = active && !ordinaryFailures && !automatedFailures
  details.textContent = [
    label,
    'Preview thông thường · ' + tally(ordinaryFailures),
    'Kiểm tự động · ' + tally(automatedFailures),
    'Service worker · ' + (active ? 'Đúng bản, đã lưu. Phạm vi /' : 'Chưa xác nhận'),
    ...differences,
    ...failures.slice(0, 6),
  ].join('\n')
  result.textContent = passed
    ? 'Đạt'
    : active && !automatedFailures
      ? 'Bản dựng khớp, Preview khác'
      : 'Cần kiểm tra lại'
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
