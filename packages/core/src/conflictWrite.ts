import type { EventRecord } from './merge';
import type { DriveResponse } from './driveClient';

export interface WriteResult {
  success: boolean;
  retries: number;
  conflict?: boolean;
}

type UpdateFn = (fileId: string, etag: string, record: EventRecord) => Promise<DriveResponse>;

export async function conflictSafeWrite(
  fileId: string,
  etag: string,
  record: EventRecord,
  updateFn: UpdateFn,
  maxRetries = 3,
): Promise<WriteResult> {
  // Initial attempt
  let res = await updateFn(fileId, etag, record);
  if (res.ok) return { success: true, retries: 0 };
  if (res.status !== 412) return { success: false, retries: 0, conflict: false };

  // Retry loop (up to maxRetries additional attempts)
  for (let retries = 1; retries <= maxRetries; retries++) {
    res = await updateFn(fileId, etag, record);
    if (res.ok) return { success: true, retries };
    if (res.status !== 412) return { success: false, retries, conflict: false };
  }
  return { success: false, retries: maxRetries, conflict: true };
}
