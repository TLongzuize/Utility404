import { commitLocal } from '../engine/local-commit'
import { assertId, inspect, newer, pack, type Bundle } from '../../sdk'
const prefix = 'utility404.extension.v1.'
const examples = import.meta.glob('../../sdk/examples/forge404.*.json', { eager: true, import: 'default' })
export const official = () => Promise.all(Object.values(examples).map(pack))
export type Installed = { active: Bundle; previous?: Bundle; enabled: boolean }
export function ids() {
  const entries: string[] = []
  for (let n = 0; n < localStorage.length; n++) {
    const key = localStorage.key(n)
    if (key?.startsWith(prefix)) entries.push(key.slice(prefix.length))
  }
  return entries.sort()
}
export function snapshot(id: string) {
  return localStorage.getItem(prefix + id)
}
export async function read(id: string, raw = snapshot(id)): Promise<Installed | undefined> {
  assertId(id)
  if (raw === null) return
  if (raw.length > 140000) throw Error('plugin.corrupt')
  const state = JSON.parse(raw)
  const active = await inspect(JSON.stringify(state.active))
  const previous = state.previous ? await inspect(JSON.stringify(state.previous)) : undefined
  if (
    active.definition.id !== id ||
    (previous && previous.definition.id !== id) ||
    typeof state.enabled !== 'boolean'
  )
    throw Error('plugin.corrupt')
  return { active, previous, enabled: state.enabled }
}
export type Action = 'remove' | 'rollback' | 'enable' | 'disable' | 'install'
// An approval applies only to the exact state the user saw, including
// the rollback target. Never silently rebase it onto another tab's update.
export async function change(id: string, action: Action, bundle?: Bundle, original = snapshot(id)) {
  const commit = async (next: Installed | null) => {
    const key = prefix + id
    const ok = await commitLocal(key, () => {
      if (snapshot(id) !== original) throw Error('plugin.changed')
      if (next === null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(next))
    })
    if (!ok) throw Error('plugin.changed')
  }
  const write = async () => {
    if (snapshot(id) !== original) throw Error('plugin.changed')
    if (action === 'remove') return commit(null)
    const old = await read(id, original)
    let next: Installed
    if (action === 'install' && bundle) {
      const active = await inspect(JSON.stringify(bundle))
      if (active.definition.id !== id) throw Error('plugin.invalid')
      if (old && !newer(active.definition.version, old.active.definition.version))
        throw Error('plugin.version')
      next = { active, previous: old?.active, enabled: true }
    } else {
      if (!old) throw Error('plugin.unavailable')
      if (action === 'rollback' && old.previous)
        next = { active: old.previous, previous: old.active, enabled: false }
      else if (action === 'enable' || action === 'disable') next = { ...old, enabled: action === 'enable' }
      else throw Error('plugin.unavailable')
    }
    await commit(next)
  }
  // WebKit can grant the next queued lock before the previous tab's
  // localStorage mutation becomes visible. Fail closed instead of queuing
  // a stale approval, including for disable, rollback and removal.
  if (globalThis.navigator?.locks) {
    await navigator.locks.request(prefix + id, { ifAvailable: true }, async (lock) => {
      if (!lock) throw Error('plugin.busy')
      await write()
    })
  } else await write()
}
export function subscribe(stop: () => void) {
  const listener = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(prefix)) stop()
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
export async function approved(bundle: Bundle) {
  const record = await read(bundle.definition.id)
  if (!record?.enabled || record.active.sha256 !== bundle.sha256) throw Error('plugin.unavailable')
  return record.active
}
