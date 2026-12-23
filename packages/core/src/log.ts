// Stub — will be implemented to pass tests
export interface SyncLogEntry {
  timestamp: string;
  direction: 'push' | 'pull';
  eventId: string;
  action: string;
  outcome: 'ok' | 'conflict' | 'retry' | 'error';
  retryCount: number;
}

export class SyncLog {
  private entries: SyncLogEntry[] = [];
  private readonly maxEntries = 500;

  add(entry: Omit<SyncLogEntry, 'timestamp'>): void {
    const full: SyncLogEntry = { ...entry, timestamp: new Date().toISOString() };
    this.entries.push(full);
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(this.entries.length - this.maxEntries);
    }
  }

  getEntries(): SyncLogEntry[] {
    return this.entries;
  }
}
