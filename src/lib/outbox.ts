import { ApiError, NetworkError, api } from './api'

/**
 * Offline outbox: every change is saved locally first, then queued here and sent to the
 * server in order when online (FR-042/044). Each operation carries a client-generated id, and
 * the server endpoints are idempotent, so retries never create duplicates (FR-048).
 */
export interface OutboxOp {
  /** Same as the record id it creates (sale id, repayment id …). */
  id: string
  method: 'POST' | 'PATCH' | 'DELETE'
  path: string
  body?: unknown
  /** Human-readable description for error messages. */
  label: string
  createdAt: string
  attempts: number
  lastError?: string
}

const QUEUE_KEY = 'sikabook_outbox_v1'
const FAILED_KEY = 'sikabook_outbox_failed_v1'

function read(key: string): OutboxOp[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]') as OutboxOp[]
  } catch {
    return []
  }
}

function write(key: string, ops: OutboxOp[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ops))
  } catch {
    // ignore quota errors
  }
}

export const outbox = {
  list: () => read(QUEUE_KEY),
  failed: () => read(FAILED_KEY),

  add(op: Omit<OutboxOp, 'createdAt' | 'attempts'>) {
    write(QUEUE_KEY, [
      ...read(QUEUE_KEY),
      { ...op, createdAt: new Date().toISOString(), attempts: 0 },
    ])
  },

  clear() {
    write(QUEUE_KEY, [])
    write(FAILED_KEY, [])
  },
}

export interface FlushResult {
  sent: number
  failed: OutboxOp[]
  offline: boolean
  unauthorized: boolean
}

let flushing: Promise<FlushResult> | null = null

/**
 * Sends queued operations one by one, in order. Stops at the first network error (try again
 * later). A rejected operation (validation error) is moved to the failed list — never silently
 * dropped — and reported back so the UI can tell the trader.
 */
export function flushOutbox(): Promise<FlushResult> {
  if (flushing) return flushing
  flushing = (async () => {
    const result: FlushResult = { sent: 0, failed: [], offline: false, unauthorized: false }
    for (;;) {
      const [op] = read(QUEUE_KEY)
      if (!op) break
      try {
        await api(op.path, { method: op.method, body: op.body })
        write(QUEUE_KEY, read(QUEUE_KEY).filter((o) => o.id !== op.id))
        result.sent++
      } catch (err) {
        if (err instanceof NetworkError) {
          result.offline = true
          break
        }
        if (err instanceof ApiError && err.status === 401) {
          result.unauthorized = true
          break
        }
        if (err instanceof ApiError && (err.status === 429 || err.status >= 500)) {
          // Temporary server problem: keep it queued and retry later.
          write(
            QUEUE_KEY,
            read(QUEUE_KEY).map((o) =>
              o.id === op.id ? { ...o, attempts: o.attempts + 1, lastError: err.message } : o,
            ),
          )
          break
        }
        const failedOp = {
          ...op,
          attempts: op.attempts + 1,
          lastError: err instanceof Error ? err.message : String(err),
        }
        write(QUEUE_KEY, read(QUEUE_KEY).filter((o) => o.id !== op.id))
        write(FAILED_KEY, [...read(FAILED_KEY), failedOp])
        result.failed.push(failedOp)
      }
    }
    return result
  })().finally(() => {
    flushing = null
  })
  return flushing
}
