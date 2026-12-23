import { describe, it, expect, vi } from 'vitest';
import { DriveClient, type DriveFileRef } from './driveClient';

function makeClient() {
  return new DriveClient(async (path: string, init?: RequestInit) => {
    if (path === '/files' && init?.method === 'POST') {
      const body = JSON.parse(init.body as string);
      return { ok: true, json: async () => ({ id: 'file_1', name: body.name, mimeType: body.mimeType }) };
    }
    if (path.startsWith('/files/file_1') && init?.method === 'PATCH') {
      return { ok: true, json: async () => ({ id: 'file_1' }) };
    }
    if (path.startsWith('/files/file_1') && init?.method === 'GET') {
      return { ok: true, json: async () => ({ id: 'file_1', name: 'evt_test.json' }) };
    }
    if (path.startsWith('/changes') && init?.method === 'GET') {
      return { ok: true, json: async () => ({ changes: [], newStartPageToken: 'tok_2' }) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  });
}

describe('DriveClient', () => {
  it('creates an event file in appDataFolder', async () => {
    const client = makeClient();
    const result = await client.createEventFile({ id: 'evt_test', rev: 1, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } });
    expect(result?.id).toBe('file_1');
  });

  it('updates an event file with If-Match header', async () => {
    const client = makeClient();
    const result = await client.updateEventFile('file_1', 'etag_1', { id: 'evt_test', rev: 2, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } });
    expect(result?.ok).toBe(true);
  });

  it('returns 412 on etag mismatch', async () => {
    const client = new DriveClient(async () => ({ ok: false, status: 412, json: async () => ({}) }));
    const result = await client.updateEventFile('file_1', 'wrong_etag', { id: 'evt_test', rev: 2, deviceId: 'dev_a', updatedAt: '2026-01-01T00:00:00Z', payload: { title: 'Test', start: 'x', end: 'y' } });
    expect(result?.ok).toBe(false);
    expect(result?.status).toBe(412);
  });

  it('polls changes and returns newStartPageToken', async () => {
    const client = makeClient();
    const result = await client.pollChanges('tok_1');
    expect(result?.newStartPageToken).toBe('tok_2');
    expect(result?.changes).toEqual([]);
  });

  it('gets start page token', async () => {
    const client = new DriveClient(async (path) => {
      if (path === '/changes/startPageToken') return { ok: true, json: async () => ({ startPageToken: 'tok_0' }) };
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const result = await client.getStartPageToken();
    expect(result).toBe('tok_0');
  });

  it('gets event file', async () => {
    const client = new DriveClient(async (path) => {
      if (path.startsWith('/files/file_1') ) return { ok: true, json: async () => ({ id: 'file_1', name: 'evt_test.json' }) };
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const result = await client.getEventFile('file_1');
    expect(result.ok).toBe(true);
  });

  it('getAppDataFolderId finds existing folder', async () => {
    const client = new DriveClient(async (path) => {
      if (path.includes('appDataFolder')) return { ok: true, json: async () => ({ files: [{ id: 'folder_1', name: 'events' }] }) };
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const result = await client.getAppDataFolderId();
    expect(result).toBe('folder_1');
  });

  it('getAppDataFolderId returns undefined on failure', async () => {
    const client = new DriveClient(async () => ({ ok: false, status: 404, json: async () => ({}) }));
    const result = await client.getAppDataFolderId();
    expect(result).toBeUndefined();
  });
});
