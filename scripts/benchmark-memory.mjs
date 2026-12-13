import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function workerMemory(browser, scope) {
  const session = await browser.newBrowserCDPSession()
  const workers = new Set()
  const pending = new Map()
  let current
  let next = 0

  function sample(worker) {
    if (!current || pending.has(worker)) return
    const id = ++next
    pending.set(worker, { id, reading: current })
    void session
      .send('Target.sendMessageToTarget', {
        sessionId: worker,
        message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }),
      })
      .catch(() => pending.delete(worker))
  }

  session.on('Target.targetCreated', ({ targetInfo }) => {
    if (!current || targetInfo.type !== 'worker' || (targetInfo.url && !targetInfo.url.startsWith(scope)))
      return
    void session
      .send('Target.attachToTarget', { targetId: targetInfo.targetId, flatten: false })
      .then(({ sessionId }) => {
        workers.add(sessionId)
        sample(sessionId)
      })
      .catch(() => {
        /* Short jobs can exit before the debugger can attach. */
      })
  })
  session.on('Target.detachedFromTarget', ({ sessionId }) => {
    workers.delete(sessionId)
    pending.delete(sessionId)
  })
  session.on('Target.receivedMessageFromTarget', ({ sessionId, message }) => {
    const response = JSON.parse(message)
    const sample = pending.get(sessionId)
    if (!sample || sample.id !== response.id) return
    pending.delete(sessionId)
    if (!Number.isFinite(response.result?.usedSize)) return
    sample.reading.max = Math.max(sample.reading.max ?? 0, response.result.usedSize)
    sample.reading.samples++
  })
  await session.send('Target.setDiscoverTargets', { discover: true })
  return {
    start() {
      current = { max: null, samples: 0 }
    },
    sample() {
      for (const worker of workers) sample(worker)
    },
    stop() {
      const result = current
      current = undefined
      return { workerJSHeapPeakBytes: result.max, workerHeapSamples: result.samples }
    },
    async close() {
      await session.detach()
    },
  }
}

export async function browserTreePss(pid) {
  if (process.platform !== 'linux') return null
  const processes = await run('ps', ['-eo', 'pid=,ppid='], { encoding: 'utf8' }).catch(() => undefined)
  if (!processes) return null
  const byParent = new Map()
  for (const line of processes.stdout.trim().split('\n')) {
    const [child, parent] = line.trim().split(/\s+/).map(Number)
    const existing = byParent.get(parent) ?? []
    existing.push(child)
    byParent.set(parent, existing)
  }
  const pids = new Set([pid])
  for (const processId of pids) for (const child of byParent.get(processId) ?? []) pids.add(child)
  let bytes = 0
  let count = 0
  for (const processId of pids) {
    const rollup = await readFile(`/proc/${processId}/smaps_rollup`, 'utf8').catch(() => '')
    const match = /^Pss:\s+(\d+)\s+kB$/m.exec(rollup)
    if (match) {
      bytes += Number(match[1]) * 1024
      count++
    }
  }
  return count ? { bytes, processesSampled: count, processesSeen: pids.size } : null
}
