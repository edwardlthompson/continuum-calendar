import type { EventRecord } from './merge';
import { encryptRecord, type EncryptedRecord } from './encryption';

export interface MigrationProgress {
  current: number;
  total: number;
  eventId: string;
}

export async function migrateToEncrypted(
  records: EventRecord[],
  passphrase: string,
  onProgress?: (progress: MigrationProgress) => void,
): Promise<EncryptedRecord[]> {
  const encrypted: EncryptedRecord[] = [];
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const enc = await encryptRecord(record, passphrase);
    encrypted.push(enc);
    if (onProgress) {
      onProgress({ current: i + 1, total: records.length, eventId: record.id });
    }
  }
  return encrypted;
}
