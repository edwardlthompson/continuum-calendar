export type { EventRecord, EventPayload } from './merge';
export { mergeRecords } from './merge';
export { conflictFieldDiff, resolveConflict, type ConflictChoice } from './conflictResolve';
export type { SyncLogEntry } from './log';
export { SyncLog } from './log';
export { DriveClient, type DriveFileRef, type DriveChangesResponse } from './driveClient';
export { eventFilePath, splitEvents, migrateToPerEvent, type EventFile, type MigrationResult } from './eventStore';
export { conflictSafeWrite, type WriteResult } from './conflictWrite';
export { encryptPayload, decryptPayload, deriveKey, generateSalt, generateNonce, type EncryptedEnvelope } from './crypto';
export { encryptRecord, decryptRecord, type EncryptedRecord } from './encryption';
export { migrateToEncrypted, type MigrationProgress } from './migration';
export { generateRecoveryKey, validateRecoveryKey, normalizeRecoveryKey } from './recoveryKey'
export { rotateEnvelopes, secretOpensEnvelopes, type RotationResult } from './keyRotation'
export { createVault, unlockVault, sealRecord, openRecord, type VaultMeta } from './vault'
export { applyLocalSnapshot, reconcileRecords, type LocalSnapshotItem, type ReconcileResult } from './syncState'
export { rotateVaultFile, VaultRotationError, type VaultRotation } from './vaultRotate'
export { syncVault, VAULT_FILE_VERSION, type VaultFile, type VaultRemote, type VaultTransport, type VaultSyncInput, type VaultSyncResult } from './vaultSync'
