import { assertNetworkSyncAllowed } from './networkGate'
import type { CalendarEvent } from '@continuum/shared'
import { replaceEventsForCalendar } from '../data/eventReplace'
import type { CalDavAccount } from './caldav'
import { calDavAuthHeader } from './caldav'
import { parseIcs } from './ics'
import { discoverCalDavCollections, type FetchLike } from './caldavClient'
import { collectCalDavMembers } from './caldavCollect'
import { loadCalDavSyncState, saveCalDavSyncState } from './caldavState'
import { flushCalDavWrites, type CalDavFlushResult } from './caldavWriteQueue'

export { loadCalDavSyncState, saveCalDavSyncState }

/** Send every queued write for one account. Runs before a pull so local edits are not reverted. */
export function pushCalDavAccount(account: CalDavAccount): Promise<CalDavFlushResult> {
  return flushCalDavWrites((url, init) => fetch(url, init), calDavAuthHeader(account), account.id)
}

export function calDavCalendarId(account: CalDavAccount): string {
  return `caldav-${account.id}`
}

/**
 * Discover the account's calendars, then sync each one incrementally (sync-collection) and replace
 * the stored CalDAV events. When discovery finds no calendars, the account URL is treated as the
 * collection, matching how accounts were configured before autodiscovery.
 */
export async function syncCalDavEvents(account: CalDavAccount): Promise<CalendarEvent[]> {
  assertNetworkSyncAllowed()
  // Upload first: a pull that ran ahead would replace local edits that are still waiting to be sent.
  const pushed = await pushCalDavAccount(account)
  if (pushed.error) throw new Error(`CalDAV upload pending: ${pushed.error}`)
  if (pushed.conflicts.length) console.warn(`CalDAV: ${pushed.conflicts.length} local edit(s) lost to newer server copies`)
  const auth = calDavAuthHeader(account)
  const fetchImpl: FetchLike = (url, init) => fetch(url, init)
  const accountUrl = account.serverUrl.replace(/\/?$/, '/')

  let urls: string[] = []
  try {
    urls = (await discoverCalDavCollections(fetchImpl, auth, account.serverUrl)).map((c) => c.url)
  } catch {
    urls = []
  }
  if (urls.length === 0) urls = [accountUrl]

  const { icsBlocks, state } = await collectCalDavMembers(
    fetchImpl,
    auth,
    urls,
    loadCalDavSyncState(account.id),
  )
  saveCalDavSyncState(account.id, state)

  const calendarId = calDavCalendarId(account)
  const events = icsBlocks.flatMap((ics) => parseIcs(ics, calendarId, { source: 'caldav', readOnly: false }))
  return replaceEventsForCalendar(calendarId, 'caldav', events)
}
