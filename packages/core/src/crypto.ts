import type { EventPayload } from './merge';

/** Marker stored in `enc.aad` when the envelope metadata is bound as AES-GCM AAD. */
export const ENVELOPE_AAD_VERSION = 'meta-v1' as const;

export interface EncryptedEnvelope {
  v: 1;
  id: string;
  rev: number;
  deviceId: string;
  deleted: boolean;
  enc: {
    kdf: 'PBKDF2-SHA256';
    iter: number;
    salt: string;
    nonce: string;
    ct: string;
    /** Absent on legacy envelopes (no AAD); `meta-v1` binds envelope metadata. */
    aad?: typeof ENVELOPE_AAD_VERSION;
  };
}

export interface EnvelopeMetadata {
  v: 1;
  id: string;
  rev: number;
  deviceId: string;
  deleted: boolean;
}

const BASE64_CHUNK = 0x8000;

interface GcmParams {
  name: 'AES-GCM';
  iv: ArrayBuffer;
  additionalData?: ArrayBuffer;
}

/** Encodes bytes as base64 in fixed-size chunks (avoids spread argument limits on large payloads). */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK));
  }
  return btoa(binary);
}

/** Copies bytes into a fresh ArrayBuffer so Web Crypto accepts them under strict typing. */
function toBuffer(bytes: Uint8Array): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

export function base64ToBytes(encoded: string): Uint8Array {
  return Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
}

/** Canonical AAD bytes for envelope metadata. Key order is fixed so both sides serialize identically. */
export function buildEnvelopeAad(meta: EnvelopeMetadata): Uint8Array {
  const canonical = JSON.stringify({
    v: meta.v,
    id: meta.id,
    rev: meta.rev,
    deviceId: meta.deviceId,
    deleted: meta.deleted,
  });
  return new TextEncoder().encode(canonical);
}

export function generateSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

export function generateNonce(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(12));
}

export async function deriveKey(passphrase: string, salt: Uint8Array): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = enc.encode(passphrase);
  const baseKey = await crypto.subtle.importKey('raw', keyMaterial, { name: 'PBKDF2' }, false, ['deriveBits']);
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: 600000, hash: 'SHA-256' },
    baseKey,
    256,
  );
  return new Uint8Array(derivedBits);
}

export async function encryptPayload(
  payload: EventPayload,
  key: Uint8Array,
  aad?: Uint8Array,
): Promise<EncryptedEnvelope> {
  const nonce = generateNonce();
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cryptoKey = await crypto.subtle.importKey('raw', toBuffer(key), 'AES-GCM', false, ['encrypt']);
  const params: GcmParams = { name: 'AES-GCM', iv: toBuffer(nonce) };
  if (aad) params.additionalData = toBuffer(aad);
  const ciphertext = await crypto.subtle.encrypt(params, cryptoKey, plaintext);
  return {
    v: 1,
    id: '',
    rev: 0,
    deviceId: '',
    deleted: false,
    enc: {
      kdf: 'PBKDF2-SHA256',
      iter: 600000,
      salt: '',
      nonce: bytesToBase64(nonce),
      ct: bytesToBase64(new Uint8Array(ciphertext)),
      ...(aad ? { aad: ENVELOPE_AAD_VERSION } : {}),
    },
  };
}

export async function decryptPayload(
  envelope: EncryptedEnvelope,
  key: Uint8Array,
  aad?: Uint8Array,
): Promise<EventPayload> {
  const nonce = base64ToBytes(envelope.enc.nonce);
  const ciphertext = base64ToBytes(envelope.enc.ct);
  const cryptoKey = await crypto.subtle.importKey('raw', toBuffer(key), 'AES-GCM', false, ['decrypt']);
  const params: GcmParams = { name: 'AES-GCM', iv: toBuffer(nonce) };
  if (aad) params.additionalData = toBuffer(aad);
  const plaintext = await crypto.subtle.decrypt(params, cryptoKey, toBuffer(ciphertext));
  return JSON.parse(new TextDecoder().decode(plaintext));
}
