import { useEffect, useState, type FormEvent } from 'react'
import { lockoutMs, verifyPin, type PinRecord } from '../services/appLock'

/** Full-window lock overlay. Wrong PINs back off exponentially after five failures. */
export function AppLockScreen({ record, onUnlock }: { record: PinRecord; onUnlock: () => void }) {
  const [pin, setPin] = useState('')
  const [failures, setFailures] = useState(0)
  const [retryAt, setRetryAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [error, setError] = useState('')
  const waitMs = Math.max(0, retryAt - now)

  useEffect(() => {
    if (waitMs <= 0) return
    const t = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(t)
  }, [waitMs])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (waitMs > 0) return
    const ok = await verifyPin(pin, record)
    if (ok) {
      setPin('')
      setError('')
      setFailures(0)
      onUnlock()
      return
    }
    const next = failures + 1
    setFailures(next)
    const wait = lockoutMs(next)
    const stamp = Date.now()
    setNow(stamp)
    setRetryAt(wait ? stamp + wait : 0)
    setError(wait ? `Too many attempts. Try again in ${Math.ceil(wait / 1000)} s.` : 'Wrong PIN')
    setPin('')
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="App locked" className="fixed inset-0 z-[300] flex items-center justify-center bg-black/90 p-4">
      <form onSubmit={submit} className="flex w-[min(20rem,90vw)] flex-col gap-3 rounded-lg border border-[var(--cc-border)] bg-[var(--cc-surface)] p-5 shadow-lg">
        <h2 className="text-base font-semibold text-[var(--cc-text)]">Continuum is locked</h2>
        <label className="flex flex-col gap-1 text-sm text-[var(--cc-muted)]">
          Enter PIN
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            autoComplete="off"
            className="cc-native-field rounded border border-[var(--cc-border)] px-2 py-1.5 text-center text-lg tracking-widest"
            value={pin}
            disabled={waitMs > 0}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
          />
        </label>
        {error ? <p role="alert" className="text-sm text-[var(--cc-muted)]">{error}</p> : null}
        <button type="submit" className="cc-btn-accent disabled:opacity-60" disabled={waitMs > 0 || pin.length < 4}>
          Unlock
        </button>
      </form>
    </div>
  )
}
