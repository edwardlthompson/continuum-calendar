// Process-wide offline-only switch. App keeps it in sync with settings.offlineOnly; network services
// check it before any request so that every sync path honours the setting from one place.

export const OFFLINE_MODE_MESSAGE = 'Offline mode is on. Network sync is paused.'

let allowed = true

export function setNetworkSyncAllowed(value: boolean): void {
  allowed = value
}

export function isNetworkSyncAllowed(): boolean {
  return allowed
}

/** Throws the standard offline error. Services call this before starting any request. */
export function assertNetworkSyncAllowed(): void {
  if (!allowed) throw new Error(OFFLINE_MODE_MESSAGE)
}
