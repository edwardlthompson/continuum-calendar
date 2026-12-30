import { useState, type FormEvent } from 'react'
import { createPinRecord, isValidPin, loadPinRecord, savePinRecord, verifyPin, PIN_MAX_LENGTH, PIN_MIN_LENGTH } from '../services/appLock'

/** Notifies App that the PIN record changed so the lock state re-reads storage. */
export const APP_LOCK_CHANGED_EVENT = 'continuum-app-lock-changed'

function announce() {
  window.dispatchEvent(new Event(APP_LOCK_CHANGED_EVENT))
}

export function SettingsAppLock() {
  const [record, setRecord] = useState(() => loadPinRecord())
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [current, setCurrent] = useState('')
  const [message, setMessage] = useState('')

  async function setNewPin(e: FormEvent) {
    e.preventDefault()
    if (!isValidPin(pin)) return setMessage(`PIN must be ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digits`)
    if (pin !== confirm) return setMessage('PINs do not match')
    const next = await createPinRecord(pin, record?.idleMinutes ?? 5)
    savePinRecord(next)
    setRecord(next)
    setPin('')
    setConfirm('')
    setMessage('App lock is on')
    announce()
  }

  async function removePin(e: FormEvent) {
    e.preventDefault()
    if (!record || !(await verifyPin(current, record))) return setMessage('Current PIN is wrong')
    savePinRecord(null)
    setRecord(null)
    setCurrent('')
    setMessage('App lock is off')
    announce()
  }

  function setIdle(minutes: number) {
    if (!record) return
    const next = { ...record, idleMinutes: minutes }
    savePinRecord(next)
    setRecord(next)
    announce()
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <h3 className="font-medium text-[var(--cc-text)]">App lock</h3>
      {!record ? (
        <form onSubmit={setNewPin} className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-0.5 text-[var(--cc-muted)]">
            New PIN
            <input type="password" inputMode="numeric" className="cc-native-field w-28 rounded border border-[var(--cc-border)] px-2 py-1" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, PIN_MAX_LENGTH))} />
          </label>
          <label className="flex flex-col gap-0.5 text-[var(--cc-muted)]">
            Confirm
            <input type="password" inputMode="numeric" className="cc-native-field w-28 rounded border border-[var(--cc-border)] px-2 py-1" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, PIN_MAX_LENGTH))} />
          </label>
          <button type="submit" className="cc-btn-accent">Turn on app lock</button>
        </form>
      ) : (
        <>
          <label className="flex items-center gap-2 text-[var(--cc-muted)]">
            Lock after idle
            <select className="cc-native-field rounded border border-[var(--cc-border)] px-2 py-1" value={record.idleMinutes} onChange={(e) => setIdle(Number(e.target.value))}>
              <option value={0}>Never</option>
              <option value={1}>1 minute</option>
              <option value={5}>5 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
            </select>
          </label>
          <form onSubmit={removePin} className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-0.5 text-[var(--cc-muted)]">
              Current PIN to turn off
              <input type="password" inputMode="numeric" className="cc-native-field w-28 rounded border border-[var(--cc-border)] px-2 py-1" value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, '').slice(0, PIN_MAX_LENGTH))} />
            </label>
            <button type="submit" className="cc-btn">Turn off app lock</button>
          </form>
        </>
      )}
      {message ? <p role="status" className="text-xs text-[var(--cc-muted)]">{message}</p> : null}
    </div>
  )
}
