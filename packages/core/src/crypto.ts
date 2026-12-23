import type { EventPayload } from './merge';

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
  };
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

export async function encryptPayload(payload: EventPayload, key: Uint8Array): Promise<EncryptedEnvelope> {
  const nonce = generateNonce();
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce as unknown as ArrayBuffer },
    cryptoKey,
    plaintext,
  );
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
      nonce: btoa(String.fromCharCode(...nonce)),
      ct: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
    },
  };
}

export async function decryptPayload(envelope: EncryptedEnvelope, key: Uint8Array): Promise<EventPayload> {
  const nonce = Uint8Array.from(atob(envelope.enc.nonce), c => c.charCodeAt(0));
  const ciphertext = Uint8Array.from(atob(envelope.enc.ct), c => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt']);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: nonce as unknown as ArrayBuffer },
    cryptoKey,
    ciphertext,
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}
