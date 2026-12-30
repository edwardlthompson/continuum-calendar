package org.fossify.calendar.continuum

import org.fossify.calendar.helpers.FLAG_ALL_DAY
import org.fossify.calendar.helpers.SOURCE_IMPORTED_ICS
import org.fossify.calendar.helpers.SOURCE_SIMPLE_CALENDAR
import org.fossify.calendar.models.Event

data class DuplicateEventItem(
    val id: Long,
    val title: String,
    val startTS: Long,
    val endTS: Long,
    val allDay: Boolean,
    val calendarId: Long,
    val source: String,
    val repeatInterval: Int,
    val repeatRule: Int,
)

data class DuplicateCleanupPlan(
    val groupCount: Int,
    val remove: List<DuplicateEventItem>,
)

object DuplicateEvents {
    private val WHITESPACE = Regex("\\s+")

    fun fromEvent(event: Event): DuplicateEventItem? {
        val id = event.id ?: return null
        return DuplicateEventItem(
            id = id,
            title = event.title,
            startTS = event.startTS,
            endTS = event.endTS,
            allDay = (event.flags and FLAG_ALL_DAY) != 0,
            calendarId = event.calendarId,
            source = event.source,
            repeatInterval = event.repeatInterval,
            repeatRule = event.repeatRule,
        )
    }

    fun eventContentKey(item: DuplicateEventItem): String {
        val normalizedTitle = item.title.trim().replace(WHITESPACE, " ").lowercase()
        val kind = if (item.allDay) "allday" else "timed"
        return "$normalizedTitle\u0000$kind\u0000${item.startTS}|${item.endTS}\u0000${item.repeatInterval}:${item.repeatRule}"
    }

    fun sourceRank(source: String): Int = when {
        source == SOURCE_IMPORTED_ICS -> 2
        source == SOURCE_SIMPLE_CALENDAR || source.isEmpty() -> 1
        else -> 0 // CalDAV / synced calendars rank highest
    }

    fun planDuplicateCleanup(items: List<DuplicateEventItem>): DuplicateCleanupPlan {
        val groups = LinkedHashMap<String, MutableList<DuplicateEventItem>>()
        for (item in items) {
            groups.getOrPut(eventContentKey(item)) { mutableListOf() }.add(item)
        }
        val remove = mutableListOf<DuplicateEventItem>()
        var groupCount = 0
        val comparator = compareBy<DuplicateEventItem>({ sourceRank(it.source) }, { it.id })
        for (bucket in groups.values) {
            if (bucket.size < 2) continue
            groupCount++
            val sorted = bucket.sortedWith(comparator)
            for (i in 1 until sorted.size) {
                remove.add(sorted[i])
            }
        }
        remove.sortWith(compareBy({ it.startTS }, { it.title.lowercase() }, { it.id }))
        return DuplicateCleanupPlan(groupCount = groupCount, remove = remove)
    }
}
