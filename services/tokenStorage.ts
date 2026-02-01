/**
 * Secure Token Storage Service
 * 
 * Handles secure storage of sensitive data like API tokens.
 * Uses expo-secure-store on native platforms and falls back to AsyncStorage on web.
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { TrueLayerTokens } from './trueLayer';
import { decryptJson, encryptJson } from './secureEnvelope';

const TOKENS_KEY = 'truelayer_tokens';
const TOKEN_TIMESTAMP_KEY = 'truelayer_tokens_timestamp';

interface StoredTokenData {
  tokens: TrueLayerTokens;
  obtainedAt: number;
}

/**
 * Token Storage Service
 * Provides secure storage for authentication tokens
 */
class TokenStorageService {
  /**
   * Check if secure storage is available
   */
  private isSecureStoreAvailable(): boolean {
    return Platform.OS === 'ios' || Platform.OS === 'android';
  }

  /**
   * Save tokens securely
   */
  async saveTokens(tokens: TrueLayerTokens): Promise<void> {
    try {
      const data: StoredTokenData = {
        tokens,
        obtainedAt: Date.now(),
      };

      // App-level envelope encryption (in addition to OS keystore encryption).
      const serialized = await encryptJson(data);

      if (this.isSecureStoreAvailable()) {
        // Use SecureStore on native platforms
        await SecureStore.setItemAsync(TOKENS_KEY, serialized, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED,
        });
      } else {
        // Fallback to AsyncStorage on web
        // Note: This is less secure but works for development
        await AsyncStorage.setItem(TOKENS_KEY, serialized);
      }

      console.log('Tokens saved securely');
    } catch (error) {
      console.error('Error saving tokens:', error);
      throw new Error('Failed to save authentication tokens');
    }
  }

  /**
   * Retrieve tokens from secure storage
   */
  async getTokens(): Promise<StoredTokenData | null> {
    try {
      let serialized: string | null = null;

      if (this.isSecureStoreAvailable()) {
        serialized = await SecureStore.getItemAsync(TOKENS_KEY);
      } else {
        serialized = await AsyncStorage.getItem(TOKENS_KEY);
      }

      if (!serialized) {
        return null;
      }

      return await decryptJson<StoredTokenData>(serialized);
    } catch (error) {
      console.error('Error retrieving tokens:', error);
      return null;
    }
  }

  /**
   * Update tokens (for refresh)
   */
  async updateTokens(tokens: TrueLayerTokens): Promise<void> {
    await this.saveTokens(tokens);
  }

  /**
   * Delete tokens (on logout or error)
   */
  async deleteTokens(): Promise<void> {
    try {
      if (this.isSecureStoreAvailable()) {
        await SecureStore.deleteItemAsync(TOKENS_KEY);
      } else {
        await AsyncStorage.removeItem(TOKENS_KEY);
      }
      console.log('Tokens deleted');
    } catch (error) {
      console.error('Error deleting tokens:', error);
    }
  }

  /**
   * Check if we have valid tokens
   */
  async hasValidTokens(): Promise<boolean> {
    const data = await this.getTokens();
    if (!data) return false;

    // Check if token is expired (with 5 minute buffer)
    const now = Date.now();
    const expiryTime = data.obtainedAt + (data.tokens.expires_in * 1000);
    const isExpired = now >= (expiryTime - 300000);

    return !isExpired;
  }

  /**
   * Get access token if valid, null otherwise
   */
  async getValidAccessToken(): Promise<string | null> {
    const hasValid = await this.hasValidTokens();
    if (!hasValid) return null;

    const data = await this.getTokens();
    return data?.tokens.access_token || null;
  }

  /**
   * Get refresh token
   */
  async getRefreshToken(): Promise<string | null> {
    const data = await this.getTokens();
    return data?.tokens.refresh_token || null;
  }
}

// Export singleton instance
export const tokenStorage = new TokenStorageService();
export default tokenStorage;
