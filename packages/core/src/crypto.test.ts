import { describe, it, expect } from 'vitest';
import {
  encryptPayload,
  decryptPayload,
  deriveKey,
  generateSalt,
  generateNonce,
  buildEnvelopeAad,
  bytesToBase64,
  base64ToBytes,
  type EncryptedEnvelope,
} from './crypto';

describe('crypto', () => {
  it('deriveKey produces a 32-byte key from passphrase + salt', async () => {
    const salt = generateSalt();
    const key = await deriveKey('test-passphrase', salt);
    expect(key.length).toBe(32);
  });

  it('same passphrase + salt produces same key', async () => {
    const salt = new Uint8Array(16).fill(42);
    const k1 = await deriveKey('pass', salt);
    const k2 = await deriveKey('pass', salt);
    expect(k1).toEqual(k2);
  });

  it('different salt produces different key', async () => {
    const s1 = generateSalt();
    const s2 = generateSalt();
    const k1 = await deriveKey('pass', s1);
    const k2 = await deriveKey('pass', s2);
    expect(k1).not.toEqual(k2);
  });

  it('encrypt then decrypt returns original payload', async () => {
    const passphrase = 'my-secret';
    const salt = generateSalt();
    const key = await deriveKey(passphrase, salt);
    const payload = { title: 'Meeting', start: '2026-01-01T09:00:00Z', end: '2026-01-01T10:00:00Z' };
    const encrypted = await encryptPayload(payload, key);
    expect(encrypted.v).toBe(1);
    expect(encrypted.enc.nonce).toBeDefined();
    expect(encrypted.enc.ct).toBeDefined();
    const decrypted = await decryptPayload(encrypted, key);
    expect(decrypted).toEqual(payload);
  });

  it('wrong passphrase throws on decrypt', async () => {
    const salt = generateSalt();
    const key = await deriveKey('correct', salt);
    const wrongKey = await deriveKey('wrong', salt);
    const payload = { title: 'Secret', start: 'x', end: 'y' };
    const encrypted = await encryptPayload(payload, key);
    await expect(decryptPayload(encrypted, wrongKey)).rejects.toThrow();
  });

  it('tampered ciphertext throws on decrypt', async () => {
    const key = await deriveKey('pass', generateSalt());
    const payload = { title: 'Tamper test', start: 'x', end: 'y' };
    const encrypted = await encryptPayload(payload, key);
    const ct = Uint8Array.from(atob(encrypted.enc.ct), c => c.charCodeAt(0));
    ct[0] ^= 0xff;
    const tampered: EncryptedEnvelope = { ...encrypted, enc: { ...encrypted.enc, ct: btoa(String.fromCharCode(...ct)) } };
    await expect(decryptPayload(tampered, key)).rejects.toThrow();
  });

  it('generateSalt produces 16 bytes', () => {
    expect(generateSalt().length).toBe(16);
  });

  it('generateNonce produces 12 bytes', () => {
    expect(generateNonce().length).toBe(12);
  });

  it('AAD-bound ciphertext rejects a different envelope metadata', async () => {
    const key = await deriveKey('pass', generateSalt());
    const payload = { title: 'Bound', start: 'x', end: 'y' };
    const aad = buildEnvelopeAad({ v: 1, id: 'evt_1', rev: 3, deviceId: 'dev_a', deleted: false });
    const encrypted = await encryptPayload(payload, key, aad);
    expect(encrypted.enc.aad).toBe('meta-v1');
    await expect(decryptPayload(encrypted, key)).rejects.toThrow();
    const otherAad = buildEnvelopeAad({ v: 1, id: 'evt_1', rev: 4, deviceId: 'dev_a', deleted: false });
    await expect(decryptPayload(encrypted, key, otherAad)).rejects.toThrow();
    expect(await decryptPayload(encrypted, key, aad)).toEqual(payload);
  });

  it('buildEnvelopeAad is deterministic and field-sensitive', () => {
    const a = buildEnvelopeAad({ v: 1, id: 'x', rev: 1, deviceId: 'd', deleted: true });
    const b = buildEnvelopeAad({ v: 1, id: 'x', rev: 1, deviceId: 'd', deleted: true });
    const c = buildEnvelopeAad({ v: 1, id: 'x', rev: 1, deviceId: 'e', deleted: true });
    expect(new TextDecoder().decode(a)).toBe(new TextDecoder().decode(b));
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('encrypts and decrypts payloads far larger than the spread-argument limit', async () => {
    const key = await deriveKey('big', generateSalt());
    const payload = { title: 'x'.repeat(600_000), start: 'a', end: 'b' };
    const encrypted = await encryptPayload(payload, key);
    expect(await decryptPayload(encrypted, key)).toEqual(payload);
  });

  it('bytesToBase64 / base64ToBytes round-trip large buffers', () => {
    const bytes = new Uint8Array(300_000).map((_, i) => i % 251);
    const encoded = bytesToBase64(bytes);
    expect(base64ToBytes(encoded)).toEqual(bytes);
    expect(encoded).toBe(btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')));
  });
});
