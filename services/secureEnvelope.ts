import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import nacl from 'tweetnacl';
import { encode as b64encode, decode as b64decode } from '@stablelib/base64';
import { encode as utf8encode, decode as utf8decode } from '@stablelib/utf8';

// Local-first envelope encryption for sensitive values.
// - Generates a device key once and stores it in SecureStore.
// - Encrypts payloads using nacl.secretbox (XSalsa20-Poly1305).
// - Result is a compact base64 string containing nonce + ciphertext.

const DEVICE_KEY_KEY = 'tally.deviceKey.v1';

function toB64(bytes: Uint8Array): string {
  return b64encode(bytes);
}

function fromB64(b64: string): Uint8Array {
  return b64decode(b64);
}

async function getOrCreateDeviceKey(): Promise<Uint8Array> {
  const existing = await SecureStore.getItemAsync(DEVICE_KEY_KEY);
  if (existing) return fromB64(existing);

  const key = await Crypto.getRandomBytesAsync(32);
  await SecureStore.setItemAsync(DEVICE_KEY_KEY, toB64(key));
  return key;
}

export async function encryptString(plainText: string): Promise<string> {
  const key = await getOrCreateDeviceKey();
  const nonce = await Crypto.getRandomBytesAsync(nacl.secretbox.nonceLength);
  const msg = utf8encode(plainText);

  const boxed = nacl.secretbox(msg, nonce, key);
  // nonce + ciphertext
  const combined = new Uint8Array(nonce.length + boxed.length);
  combined.set(nonce, 0);
  combined.set(boxed, nonce.length);
  return toB64(combined);
}

export async function decryptString(cipherTextB64: string): Promise<string> {
  const key = await getOrCreateDeviceKey();
  const combined = fromB64(cipherTextB64);

  const nonce = combined.slice(0, nacl.secretbox.nonceLength);
  const boxed = combined.slice(nacl.secretbox.nonceLength);
  const opened = nacl.secretbox.open(boxed, nonce, key);

  if (!opened) {
    throw new Error('Failed to decrypt payload (bad key or corrupted data)');
  }

  return utf8decode(opened);
}

export async function encryptJson<T>(value: T): Promise<string> {
  return encryptString(JSON.stringify(value));
}

export async function decryptJson<T>(cipherTextB64: string): Promise<T> {
  const text = await decryptString(cipherTextB64);
  return JSON.parse(text) as T;
}
