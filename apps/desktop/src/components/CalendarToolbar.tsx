import type { Ref } from 'react'
import type { SavedFilter, WeekHourDisplay } from '@continuum/shared'
import { hotkeyTitle } from '../hooks/desktopHotkeys'
import { DateOnlyField } from './DateTimeLocalField'
import { SavedFilterChips } from './SavedFilterChips'

export type MainView = 'agenda' | 'rolling' | 'month' | 'year'

const VIEW_SUBTITLE: Record<MainView, string> = {
  agenda: 'Agenda',
  rolling: 'Week from today',
  month: 'Month',
  year: 'Year',
}

export function CalendarToolbar(props: {
  view: MainView
  onView: (view: MainView) => void
  query: string
  onQuery: (q: string) => void
  jumpDate: string
  onJumpDate: (iso: string) => void
  onToday: () => void
  searchRef?: Ref<HTMLInputElement>
  firstDayOfWeek?: number
  weekHourDisplay?: WeekHourDisplay
  onWeekHourDisplay?: (mode: WeekHourDisplay) => void
  savedFilters?: SavedFilter[]
  onSaveFilter?: (query: string) => void
  onRemoveFilter?: (id: string) => void
}) {
  const { firstDayOfWeek, jumpDate, onJumpDate, onQuery, onRemoveFilter, onSaveFilter, onToday, onView, onWeekHourDisplay, query, savedFilters, searchRef, view, weekHourDisplay } = props
  const btn = (id: MainView, label: string, hint: string) => (
    <button
      type="button"
      className={`cc-btn rounded text-sm ${view === id ? 'bg-[var(--cc-accent)] text-[var(--cc-on-accent)]' : 'border border-[var(--cc-border)]'}`}
      aria-pressed={view === id}
      title={hotkeyTitle(label, hint)}
      onClick={() => onView(id)}
    >
      {label}
    </button>
  )
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="text-sm text-[var(--cc-muted)]">{VIEW_SUBTITLE[view]}</span>
      {btn('agenda', 'Agenda', '1')}
      {btn('rolling', 'Week', '2')}
      {btn('month', 'Month', '3')}
      {btn('year', 'Year', '4')}
      <button
        type="button"
        className="cc-btn rounded border border-[var(--cc-border)] text-sm hover:bg-[var(--cc-accent-soft)]"
        aria-label="Go to today"
        title={hotkeyTitle('Today', 'T')}
        onClick={onToday}
      >
        Today
      </button>
      <input
        ref={searchRef}
        type="search"
        className="cc-native-field min-w-0 max-w-xs rounded border border-[var(--cc-border)] px-2 py-1 text-sm"
        placeholder="Search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        aria-label="Search events"
        title={hotkeyTitle('Search events', '/ or F')}
      />
      {onSaveFilter && onRemoveFilter ? (
        <SavedFilterChips
          query={query}
          savedFilters={savedFilters ?? []}
          onSave={onSaveFilter}
          onApply={onQuery}
          onRemove={onRemoveFilter}
        />
      ) : null}
      <div className="flex items-center gap-1 text-sm text-[var(--cc-muted)]" title={hotkeyTitle('Go to date', 'G')}>
        Go to
        <DateOnlyField
          value={jumpDate}
          onChange={onJumpDate}
          firstDayOfWeek={firstDayOfWeek}
          ariaLabel="Go to date"
        />
      </div>
      {view === 'rolling' && onWeekHourDisplay ? (
        <div
          className="flex items-center gap-0.5 rounded border border-[var(--cc-border)] p-0.5"
          role="group"
          aria-label="Week hours display"
        >
          <button
            type="button"
            className={`cc-btn rounded px-2 py-0.5 text-xs ${
              weekHourDisplay === 'scroll'
                ? 'bg-[var(--cc-accent)] text-[var(--cc-on-accent)]'
                : ''
            }`}
            aria-pressed={weekHourDisplay === 'scroll'}
            title="Scroll the full day"
            onClick={() => onWeekHourDisplay?.('scroll')}
          >
            Scroll
          </button>
          <button
            type="button"
            className={`cc-btn rounded px-2 py-0.5 text-xs ${
              weekHourDisplay === 'fit24'
                ? 'bg-[var(--cc-accent)] text-[var(--cc-on-accent)]'
                : ''
            }`}
            aria-pressed={weekHourDisplay === 'fit24'}
            title="Fit all 24 hours in the view"
            onClick={() => onWeekHourDisplay?.('fit24')}
          >
            Fit 24h
          </button>
        </div>
      ) : null}
    </div>
  )
}
