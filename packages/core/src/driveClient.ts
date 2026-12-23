import type { EventRecord } from './merge';

export interface DriveFileRef {
  id: string;
  name?: string;
  mimeType?: string;
  modifiedTime?: string;
}

export interface DriveChangesResponse {
  changes: Array<{ fileId: string; removed: boolean; file?: DriveFileRef }>;
  newStartPageToken: string;
}

export interface DriveResponse {
  ok: boolean;
  status?: number;
  json: () => Promise<unknown>;
}

type FetchFn = (path: string, init?: RequestInit) => Promise<DriveResponse>;

export class DriveClient {
  private fetch: FetchFn;
  private appDataFolderId: string | undefined;

  constructor(fetchFn: FetchFn) {
    this.fetch = fetchFn;
  }

  async getAppDataFolderId(): Promise<string | undefined> {
    if (this.appDataFolderId) return this.appDataFolderId;
    const res = await this.fetch('/files?q=%27appDataFolder%27+in+parents+and+name=%27events%27');
    if (!res.ok) return undefined;
    const data = await res.json() as { files?: DriveFileRef[] };
    const folder = data.files?.find(f => f.name === 'events');
    if (folder) {
      this.appDataFolderId = folder.id;
      return folder.id;
    }
    return undefined;
  }

  async createEventFile(record: EventRecord): Promise<DriveFileRef | undefined> {
    const res = await this.fetch('/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `evt_${record.id}.json`,
        mimeType: 'application/json',
        parents: ['appDataFolder'],
      }),
    });
    if (!res.ok) return undefined;
    return res.json() as Promise<DriveFileRef>;
  }

  async updateEventFile(fileId: string, etag: string, record: EventRecord): Promise<DriveResponse> {
    return this.fetch(`/files/${fileId}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': `"${etag}"`,
      },
      body: JSON.stringify(record),
    });
  }

  async getEventFile(fileId: string): Promise<DriveResponse> {
    return this.fetch(`/files/${fileId}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
  }

  async pollChanges(pageToken: string): Promise<DriveChangesResponse | undefined> {
    const res = await this.fetch(`/changes?pageToken=${pageToken}&spaces=drive&fields=changes(fileId,removed,file/modifiedTime),newStartPageToken`, {
      method: 'GET',
    });
    if (!res.ok) return undefined;
    return res.json() as Promise<DriveChangesResponse>;
  }

  async getStartPageToken(): Promise<string | undefined> {
    const res = await this.fetch('/changes/startPageToken', { method: 'GET' });
    if (!res.ok) return undefined;
    const data = await res.json() as { startPageToken?: string };
    return data.startPageToken;
  }
}
