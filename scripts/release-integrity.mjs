import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export function matchesReleaseTag(version, tag) {
  if (
    typeof version !== 'string' ||
    typeof tag !== 'string' ||
    !/^\d+\.\d+\.\d+(?:-[a-z\d.-]+)?$/i.test(version)
  )
    return false
  const base = `v${version}`
  return tag === base || (tag.startsWith(`${base}-`) && /^r[1-9]\d*$/.test(tag.slice(base.length + 1)))
}

export async function fileDigest(path) {
  const bytes = await readFile(path)
  return { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}

export function writeJson(value) {
  return JSON.stringify(value, null, 2) + '\n'
}

export function safeMember(path) {
  return (
    /^[a-zA-Z\d_.@/-]+$/.test(path) &&
    path
      .replace(/\/$/, '')
      .split('/')
      .every((part) => part && part !== '..' && part !== '.')
  )
}

export async function inventory(path) {
  const entries = await readdir(path, { recursive: true, withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.isDirectory()) continue
    const full = join(entry.parentPath, entry.name)
    const relative = full.slice(path.length + 1).replaceAll('\\', '/')
    if (!entry.isFile() || !safeMember(relative)) throw new Error(`Unsafe release member ${relative}`)
    files.push({ path: relative, ...(await fileDigest(full)) })
  }
  return files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}
