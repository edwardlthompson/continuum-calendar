package org.fossify.calendar.continuum

import org.fossify.calendar.helpers.SOURCE_IMPORTED_ICS
import org.fossify.calendar.helpers.SOURCE_SIMPLE_CALENDAR
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class DuplicateEventsTest {
    private fun item(
        id: Long,
        title: String = "Dentist",
        startTS: Long = 1_700_000_000L,
        endTS: Long = 1_700_003_600L,
        allDay: Boolean = false,
        calendarId: Long = 1L,
        source: String = SOURCE_SIMPLE_CALENDAR,
        repeatInterval: Int = 0,
        repeatRule: Int = 0,
    ) = DuplicateEventItem(
        id = id,
        title = title,
        startTS = startTS,
        endTS = endTS,
        allDay = allDay,
        calendarId = calendarId,
        source = source,
        repeatInterval = repeatInterval,
        repeatRule = repeatRule,
    )

    @Test
    fun contentKeyIgnoresIdCalendarAndWhitespaceCase() {
        val a = item(id = 1, title = "  Team   Sync ", calendarId = 1, source = "caldav-1")
        val b = item(id = 9, title = "team sync", calendarId = 2, source = SOURCE_IMPORTED_ICS)
        assertEquals(DuplicateEvents.eventContentKey(a), DuplicateEvents.eventContentKey(b))
    }

    @Test
    fun contentKeyDistinguishesTimeAllDayAndRecurrence() {
        val base = item(id = 1)
        assertNotEquals(DuplicateEvents.eventContentKey(base), DuplicateEvents.eventContentKey(item(id = 2, allDay = true)))
        assertNotEquals(DuplicateEvents.eventContentKey(base), DuplicateEvents.eventContentKey(item(id = 3, startTS = 1_700_000_100L)))
        assertNotEquals(DuplicateEvents.eventContentKey(base), DuplicateEvents.eventContentKey(item(id = 4, repeatInterval = 86400)))
    }

    @Test
    fun planKeepsSyncedOverLocalOverIcs() {
        val ics = item(id = 1, source = SOURCE_IMPORTED_ICS)
        val local = item(id = 2, source = SOURCE_SIMPLE_CALENDAR)
        val caldav = item(id = 3, source = "caldav-gmail")
        val plan = DuplicateEvents.planDuplicateCleanup(listOf(ics, local, caldav))
        assertEquals(1, plan.groupCount)
        assertEquals(listOf(1L, 2L), plan.remove.map { it.id }.sorted())
    }

    @Test
    fun planKeepsLowestIdWhenSourcesTie() {
        val first = item(id = 10, source = SOURCE_SIMPLE_CALENDAR)
        val second = item(id = 25, source = SOURCE_SIMPLE_CALENDAR)
        val plan = DuplicateEvents.planDuplicateCleanup(listOf(second, first))
        assertEquals(1, plan.groupCount)
        assertEquals(listOf(25L), plan.remove.map { it.id })
    }
}
