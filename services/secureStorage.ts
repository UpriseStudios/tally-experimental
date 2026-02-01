import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { decryptJson, encryptJson } from './secureEnvelope';

// A small helper to store small, sensitive JSON payloads.
// We always encrypt (app-level) then store in SecureStore when available,
// otherwise fall back to AsyncStorage.

async function canUseSecureStore(): Promise<boolean> {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function secureSetJson<T>(key: string, value: T): Promise<void> {
  const encrypted = await encryptJson(value);
  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(key, encrypted);
  } else {
    await AsyncStorage.setItem(key, encrypted);
  }
}

export async function secureGetJson<T>(key: string): Promise<T | null> {
  const useSecureStore = await canUseSecureStore();
  const encrypted = useSecureStore
    ? await SecureStore.getItemAsync(key)
    : await AsyncStorage.getItem(key);

  if (!encrypted) return null;
  try {
    return await decryptJson<T>(encrypted);
  } catch {
    // If we can't decrypt (old plaintext data), treat as missing.
    return null;
  }
}

export async function secureDelete(key: string): Promise<void> {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(key);
  }
  await AsyncStorage.removeItem(key);
}
