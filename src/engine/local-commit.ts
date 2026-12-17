// Keep v1 workflows and extension approvals in place. Serialize writers across
// renderer processes with a readwrite transaction, including without Web Locks.
// Only a random revision is stored in IndexedDB. A stale localStorage snapshot
// must catch up to that revision before another read/modify/write can proceed.

const revisionPrefix = 'utility404.revision.'

function openGuard() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('utility404-local-guard', 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('revision')
      // Recreate only missing guard databases, never reconcile an existing
      // conflicting revision from a possibly stale renderer. Copy no payload.
      for (let index = 0; index < localStorage.length; index++) {
        const marker = localStorage.key(index)
        if (!marker?.startsWith(revisionPrefix)) continue
        const key = marker.slice(revisionPrefix.length)
        if (key !== 'utility404.workflows' && !key.startsWith('utility404.extension.v1.')) continue
        const value = localStorage.getItem(marker)
        if (value && /^\d{1,10}(?:-\d{1,10}){3}$/.test(value) && localStorage.getItem(key) !== null)
          store.put(value, key)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function attempt(db: IDBDatabase, key: string, change: () => void, reset: boolean) {
  const revisionKey = revisionPrefix + key
  return new Promise<boolean>((resolve, reject) => {
    const tx = db.transaction('revision', 'readwrite')
    const store = tx.objectStore('revision')
    const request = store.get(key)
    let committed = false
    let failure: unknown
    let restore: (() => void) | undefined
    tx.oncomplete = () => resolve(committed)
    tx.onabort = () => {
      try {
        restore?.()
      } catch (error) {
        failure = error
      }
      reject(failure ?? tx.error)
    }
    request.onsuccess = () => {
      try {
        const revision = localStorage.getItem(revisionKey)
        if (!reset && revision !== (request.result ?? null)) return
        const previous = localStorage.getItem(key)
        change()
        // Publish the revision last. A tab seeing it must also see the data.
        restore = () => {
          if (previous === null) localStorage.removeItem(key)
          else localStorage.setItem(key, previous)
          if (revision === null) localStorage.removeItem(revisionKey)
          else localStorage.setItem(revisionKey, revision)
        }
        if (localStorage.getItem(key) === null) {
          store.delete(key)
          localStorage.removeItem(revisionKey)
        } else {
          const next = crypto.getRandomValues(new Uint32Array(4)).join('-')
          store.put(next, key)
          localStorage.setItem(revisionKey, next)
        }
        committed = true
      } catch (error) {
        failure = error
        tx.abort()
      }
    }
  })
}

// The callback is synchronous and may only update this key. No asynchronous
// validation or user prompts can run while the transaction is active.
export async function commitLocal(key: string, change: () => void, reset = false) {
  if (typeof indexedDB === 'undefined') {
    // Callers may already own a Web Lock. Without either primitive don't
    // acknowledge a conflicting edit in a multi-tab browser.
    if (typeof window !== 'undefined' && !navigator.locks && !reset) throw Error('storage.unavailable')
    change()
    return true
  }
  const db = await openGuard()
  try {
    for (const delay of [0, 10, 30, 80, 180]) {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
      if (await attempt(db, key, change, reset)) return true
    }
    return false
  } finally {
    db.close()
  }
}
