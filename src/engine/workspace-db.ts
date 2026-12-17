export type SavedFile = {
  id: string
  file: Blob | ArrayBuffer
  name: string
  type: string
  modified: number
  created: number
}

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('utility404-workspace', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open browser file storage.'))
    request.onblocked = () => reject(new Error('Close another Utility404 tab to update file storage.'))
  })
}

async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T> | undefined,
) {
  const database = await open()
  try {
    return await new Promise<T | undefined>((resolve, reject) => {
      const transaction = database.transaction('files', mode)
      let request: IDBRequest<T> | undefined
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('Browser storage was unable to complete the operation.'))
      const store = transaction.objectStore('files')
      const run = () => {
        try {
          request = operation(store)
        } catch (error) {
          transaction.abort()
          reject(error)
        }
      }
      // A newly created transaction can still be queued behind another tab.
      // Wait for the writer slot before checking consent or revoking it.
      // No file bytes are read by the key probe.
      if (mode === 'readwrite') store.getKey('').onsuccess = run
      else run()
    })
  } finally {
    database.close()
  }
}

export async function readSaved() {
  return (await transaction<SavedFile[]>('readonly', (store) => store.getAll())) ?? []
}
export function writeSaved(items: SavedFile[], requireConsent: () => void) {
  return transaction('readwrite', (store) => {
    requireConsent()
    for (const item of items) store.put(item)
    return undefined
  })
}
export function removeSaved(ids?: string[], revoke?: () => void) {
  return transaction('readwrite', (store) => {
    if (ids) for (const id of ids) store.delete(id)
    else {
      revoke?.()
      store.clear()
    }
    return undefined
  })
}
