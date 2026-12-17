import { runTool } from './runner'
import type { Job, JobResult, Tool } from './types'
import { inferredType } from './file-types'
import { message } from './validation'
import { messageDetail, type UserMessage } from './messages'
import { checkMemory } from './memory'

export type WorkspaceFile = { id: string; file: File; created: number; saved: boolean }
type Status = 'Queued' | 'Running' | 'Completed' | 'Completed with errors' | 'Canceled' | 'Failed'
export type QueueItem = {
  id: string
  tool: string
  status: Status
  count: number
  progress?: [number, number]
  error?: UserMessage
  text?: string
}
type HistoryItem = { id: string; tool: string; status: Status; count: number; at: number }
type Snapshot = {
  files: WorkspaceFile[]
  queue: QueueItem[]
  history: HistoryItem[]
  saving: boolean
  busy: boolean
  storageError: string
  canUndo: boolean
}
const persistenceKey = 'utility404.file-saving'

let next = 0
const id = () => globalThis.crypto?.randomUUID?.() ?? `utility404-${Date.now()}-${++next}`

export function supportsFile(tool: Tool, file: File) {
  return (
    !!tool.files &&
    (!tool.files.accept ||
      tool.files.accept.split(',').some((value) => {
        const type = value.trim().toLowerCase()
        return type.startsWith('.')
          ? file.name.toLowerCase().endsWith(type)
          : type.endsWith('/*')
            ? (file.type || inferredType(file.name)).toLowerCase().startsWith(type.slice(0, -1))
            : (file.type || inferredType(file.name)).toLowerCase() === type
      }))
  )
}

export class Workspace {
  private snapshot: Snapshot = {
    files: [],
    queue: [],
    history: [],
    saving: false,
    busy: false,
    storageError: '',
    canUndo: false,
  }
  private listeners = new Set<() => void>()
  private requests = new Map<string, { tool: Tool; job: Job }>()
  private active?: { key: string; guard: AbortController }
  private undo?: WorkspaceFile[]
  private incoming?: { tool: string; files: File[] }
  private loading?: Promise<void>

  get = () => this.snapshot
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  private update(shift: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...shift }
    this.listeners.forEach((listener) => listener())
  }

  init() {
    if (this.loading) return this.loading
    try {
      if (globalThis.localStorage?.getItem(persistenceKey) === 'yes')
        this.loading = this.enableSaving(true).catch(() => {})
    } catch {
      /* An unavailable storage origin still supports temporary files. */
    }
    return this.loading
  }

  private markTemporary() {
    this.update({ saving: false, files: this.snapshot.files.map((item) => ({ ...item, saved: false })) })
  }

  observeConsent() {
    // Other tabs may revoke persistence. Never automatically opt this tab
    // back in or discard its temporary files.
    const refresh = (event: StorageEvent) => {
      if ((event.key === persistenceKey || event.key === null) && event.newValue !== 'yes')
        this.markTemporary()
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }

  private async store(action: () => Promise<void>) {
    if (this.snapshot.busy) throw new Error('Another file storage operation is running.')
    this.update({ busy: true, storageError: '' })
    try {
      // Serialize consent checks and IndexedDB commits across active tabs.
      if (globalThis.navigator?.locks) await navigator.locks.request(persistenceKey, action)
      else await action()
    } catch (error) {
      this.update({ storageError: message(error) })
      throw error
    } finally {
      this.update({ busy: false })
    }
  }

  async enableSaving(restoreOnly = false) {
    await this.store(async () => {
      const { readSaved } = await import('./workspace-db')
      const saved = await readSaved()
      if (restoreOnly) {
        if (localStorage.getItem(persistenceKey) !== 'yes') return
      } else localStorage.setItem(persistenceKey, 'yes')
      const known = new Set(this.snapshot.files.map((item) => item.id))
      const restored = saved
        .filter((item) => !known.has(item.id))
        .map((item) => ({
          id: item.id,
          created: item.created,
          saved: true,
          file: new File([item.file], item.name, { type: item.type, lastModified: item.modified }),
        }))
      this.update({ files: [...restored, ...this.snapshot.files], saving: true })
    })
  }

  async save(ids: string[]) {
    if (!this.snapshot.saving) throw new Error('Enable file saving before saving files locally.')
    const chosen = this.snapshot.files.filter((item) => ids.includes(item.id))
    checkMemory(chosen.reduce((sum, item) => sum + item.file.size * 2, 0))
    await this.store(async () => {
      const { writeSaved } = await import('./workspace-db')
      // Persist bytes to avoid WebKit's failure to clone some device-backed File instances.
      const records = []
      for (const { id, file, created } of chosen) {
        records.push({
          id,
          file: await file.arrayBuffer(),
          name: file.name,
          type: file.type,
          modified: file.lastModified,
          created,
        })
      }
      await writeSaved(records, () => {
        if (!this.snapshot.saving || localStorage.getItem(persistenceKey) !== 'yes') {
          this.markTemporary()
          throw Error('Enable file saving before saving files locally.')
        }
      })
      if (!this.snapshot.saving) return
      this.update({
        files: this.snapshot.files.map((item) => (ids.includes(item.id) ? { ...item, saved: true } : item)),
      })
    })
  }

  async deleteSaved(disable = false) {
    await this.store(async () => {
      const { removeSaved } = await import('./workspace-db')
      await removeSaved(undefined, disable ? () => localStorage.removeItem(persistenceKey) : undefined)
      this.update({
        files: disable
          ? this.snapshot.files.map((item) => ({ ...item, saved: false }))
          : this.snapshot.files.filter((item) => !item.saved),
        saving: disable ? false : this.snapshot.saving,
      })
    })
  }

  add(files: readonly File[]) {
    const newItems = files.map((file) => ({ id: id(), file, created: Date.now(), saved: false }))
    this.update({ files: [...this.snapshot.files, ...newItems] })
    return newItems
  }

  async remove(ids: string[], undoable = true) {
    const selected = new Set(ids)
    const removed = this.snapshot.files.filter((item) => selected.has(item.id))
    await this.store(async () => {
      const saved = removed.filter((item) => item.saved).map((item) => item.id)
      if (saved.length) await (await import('./workspace-db')).removeSaved(saved)
      this.undo = undoable ? removed.filter((item) => !item.saved) : undefined
      if (!undoable) this.incoming = undefined
      this.update({
        files: this.snapshot.files.filter((item) => !selected.has(item.id)),
        canUndo: !!this.undo?.length,
      })
    })
  }

  undoRemove() {
    if (!this.undo?.length || this.snapshot.busy) return
    this.update({ files: [...this.snapshot.files, ...this.undo], canUndo: false })
    this.undo = undefined
  }

  send(tool: string, files: File[]) {
    this.incoming = { tool, files }
  }
  receive(tool: string) {
    return this.incoming?.tool === tool ? this.incoming.files : []
  }
  clearTransfer(tool: string) {
    if (this.incoming?.tool === tool) this.incoming = undefined
  }

  record(tool: Tool, status: Status, count: number) {
    this.update({
      history: [{ id: id(), tool: tool.id, status, count, at: Date.now() }, ...this.snapshot.history].slice(
        0,
        100,
      ),
    })
  }
  clearHistory() {
    this.update({ history: [] })
  }

  enqueue(tool: Tool, job: Job) {
    if (tool.sensitive) throw new Error('Secrets are processed directly in the open tool.')
    const key = id()
    this.requests.set(key, { tool, job: { options: { ...job.options }, files: [...job.files] } })
    this.update({
      queue: [...this.snapshot.queue, { id: key, tool: tool.id, count: job.files.length, status: 'Queued' }],
    })
    void this.pump()
  }

  private patch(key: string, shift: Partial<QueueItem>) {
    this.update({
      queue: this.snapshot.queue.map((item) => (item.id === key ? { ...item, ...shift } : item)),
    })
  }

  private async pump() {
    if (this.active) return
    const item = this.snapshot.queue.find((job) => job.status === 'Queued')
    if (!item) return
    const entry = this.requests.get(item.id)
    if (!entry) {
      this.patch(item.id, { status: 'Failed', error: { key: 'The queued input is unavailable.' } })
      return
    }
    const guard = new AbortController()
    this.active = { key: item.id, guard }
    this.patch(item.id, { status: 'Running', error: undefined, progress: undefined })
    let status: Status
    try {
      const result = await runTool(entry.tool, entry.job, guard.signal, (done, total) =>
        this.patch(item.id, { progress: [done, total] }),
      )
      guard.signal.throwIfAborted()
      this.deliver(result)
      status = 'Completed'
      this.patch(item.id, { status, text: result.text })
      this.requests.delete(item.id)
    } catch (error) {
      status = guard.signal.aborted ? 'Canceled' : 'Failed'
      this.patch(item.id, { status, error: guard.signal.aborted ? undefined : messageDetail(error) })
    }
    this.record(entry.tool, status, item.count)
    this.active = undefined
    void this.pump()
  }

  private deliver(result: JobResult) {
    if (result.files?.length) this.add(result.files)
  }

  cancel(key: string) {
    if (this.active?.key === key) this.active.guard.abort()
    else if (this.snapshot.queue.some((item) => item.id === key && item.status === 'Queued'))
      this.patch(key, { status: 'Canceled' })
  }
  retry(key: string) {
    if (
      this.requests.has(key) &&
      this.snapshot.queue.some(
        (item) => item.id === key && (item.status === 'Failed' || item.status === 'Canceled'),
      )
    ) {
      this.patch(key, { status: 'Queued', error: undefined, progress: undefined })
      void this.pump()
    }
  }
  clearFinished(ids?: readonly string[]) {
    const kept = this.snapshot.queue.filter(
      (item) => item.status === 'Queued' || item.status === 'Running' || (ids && !ids.includes(item.id)),
    )
    const remaining = new Set(kept.map((item) => item.id))
    for (const key of this.requests.keys()) if (!remaining.has(key)) this.requests.delete(key)
    this.update({ queue: kept })
  }
}
