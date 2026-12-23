import type { EventRecord } from './merge';

export interface EventFile {
  path: string;
  content: string;
}

export interface MigrationResult {
  files: EventFile[];
  migrationDone: boolean;
}

export function eventFilePath(eventId: string): string {
  return `appDataFolder/events/evt_${eventId}.json`;
}

export function splitEvents(events: EventRecord[]): EventFile[] {
  return events.map(ev => ({
    path: eventFilePath(ev.id),
    content: JSON.stringify(ev, null, 2),
  }));
}

export function migrateToPerEvent(events: EventRecord[]): MigrationResult {
  const files = splitEvents(events);
  return {
    files,
    migrationDone: true,
  };
}
