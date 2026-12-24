export type UpdateAction = 'later' | 'ignore' | 'install'

export interface UpdateActionPlan {
  /** Stamp for the daily-check clock; Later and Ignore both reset it. */
  checkedAt: number
  /** Version to persist as dismissed, or null to keep prompting. */
  dismissVersion: string | null
  /** Whether the backend should be told about the dismissal. */
  invokeDismiss: boolean
  /** Whether to open the release download page. */
  openUrl: boolean
}

/**
 * Maps a dialog button to its side effects. Later only defers (the next daily
 * check re-prompts); Ignore permanently dismisses this exact version; Install
 * opens the download page and does not dismiss anything.
 */
export function planUpdateAction(
  action: UpdateAction,
  version: string,
  now: number,
): UpdateActionPlan {
  switch (action) {
    case 'later':
      return { checkedAt: now, dismissVersion: null, invokeDismiss: false, openUrl: false }
    case 'ignore':
      return { checkedAt: now, dismissVersion: version, invokeDismiss: true, openUrl: false }
    case 'install':
      return { checkedAt: now, dismissVersion: null, invokeDismiss: false, openUrl: true }
  }
}

/**
 * Determines if an update prompt should be shown.
 * Hides if checked within last 24h or if this specific version was ignored.
 */
export function shouldShowUpdatePrompt(
  currentVersion: string,
  newVersion: string,
  lastCheckedAt: number,
  dismissedVersion: string | null,
  now: number,
): boolean {
  if (currentVersion === newVersion) return false
  if (dismissedVersion === newVersion) return false
  
  const MS_DAY = 24 * 60 * 60 * 1000
  if (lastCheckedAt > 0 && now - lastCheckedAt < MS_DAY) return false
  
  return true
}
