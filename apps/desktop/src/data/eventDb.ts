// IndexedDB adapter for the event store. Each event is one row keyed by `eventKey`, with a
// `startMs` index so date windows are read without loading the whole calendar.
import type { StoredEvent } from './eventMirror'

const DB_NAME = 'continuum'
const DB_VERSION = 1
const STORE = 'events'
const START_INDEX = 'startMs'

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'))
  })
}

/** Opens (and upgrades) the database. Rejects when IndexedDB is unavailable. */
export function openEventDb(factory: IDBFactory | undefined = globalThis.indexedDB): Promise<IDBDatabase> {
  if (!factory) return Promise.reject(new Error('IndexedDB is not available'))
  return new Promise((resolve, reject) => {
    const req = factory.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'key' })
        store.createIndex(START_INDEX, 'startMs', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
    req.onblocked = () => reject(new Error('IndexedDB open blocked'))
  })
}

export async function readAllStored(db: IDBDatabase): Promise<StoredEvent[]> {
  const tx = db.transaction(STORE, 'readonly')
  return (await request(tx.objectStore(STORE).getAll())) as StoredEvent[]
}

/**
 * Events whose start is before `maxMs` and whose end is after `minMs`. Uses the start index
 * for the upper bound, then drops rows that ended before the window.
 */
export async function readOverlappingStored(db: IDBDatabase, minMs: number, maxMs: number): Promise<StoredEvent[]> {
  const tx = db.transaction(STORE, 'readonly')
  const index = tx.objectStore(STORE).index(START_INDEX)
  const rows = (await request(index.getAll(IDBKeyRange.upperBound(maxMs, true)))) as StoredEvent[]
  return rows.filter((r) => r.endMs !== null && r.endMs > minMs)
}

/** Applies puts and deletes in one transaction, so a batch lands completely or not at all. */
export function writeStored(db: IDBDatabase, puts: StoredEvent[], deletes: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    for (const row of puts) store.put(row)
    for (const key of deletes) store.delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'))
  })
}
