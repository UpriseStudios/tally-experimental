import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as Crypto from 'expo-crypto';
import Constants from 'expo-constants';

export interface TrueLayerTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType?: string;
  scope?: string;
}

/**
 * TrueLayer configuration
 *
 * SECURITY NOTE:
 * - For mobile apps, avoid embedding a client_secret. Prefer PKCE + a backend for token exchange.
 * - This file supports PKCE (S256). If you later add a backend, you can move token exchange server-side.
 */
export const TRUELAYER_CONFIG = {
  // Configure via app.json -> expo.extra.truelayerClientId (or EAS secret injected into app config)
  clientId: ((Constants.expoConfig?.extra as any)?.truelayerClientId as string) ?? '',
  // SECURITY: Mobile apps are "public clients". Do NOT embed a client secret in the app.
  // We use Authorization Code + PKCE instead.
  redirectUri: 'tally://truelayer/callback',
  authUrl: 'https://auth.truelayer.com',
  apiUrl: 'https://api.truelayer.com',
  scopes: ['info', 'accounts', 'balance', 'transactions', 'offline_access'],
};

function assertTrueLayerConfigured() {
  const id = TRUELAYER_CONFIG.clientId;
  if (!id || id.includes('your-client-id') || id.includes('YOUR_')) {
    throw new Error(
      'TrueLayer is not configured. Set expo.extra.truelayerClientId in app.json (or via EAS secrets) before connecting a bank.'
    );
  }
}

// Token storage keys
const TOKEN_STORAGE_KEYS = {
  ACCESS_TOKEN: 'truelayer_access_token',
  REFRESH_TOKEN: 'truelayer_refresh_token',
  TOKEN_EXPIRY: 'truelayer_token_expiry',
};

// PKCE storage key prefix
const PKCE_VERIFIER_KEY_PREFIX = 'truelayer_pkce_verifier_';

WebBrowser.maybeCompleteAuthSession();

function base64UrlEncode(b64: string): string {
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function generateRandomUrlSafeString(byteCount: number): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(byteCount);
  // Convert to base64 (btoa over string)
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  // @ts-ignore - btoa exists in RN JS runtime
  const b64 = globalThis.btoa ? globalThis.btoa(bin) : Buffer.from(bin, 'binary').toString('base64');
  return base64UrlEncode(b64);
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  // RFC 7636 recommends 43-128 chars. 32 bytes -> 43 chars base64url-ish.
  const verifier = await generateRandomUrlSafeString(32);
  const digestB64 = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  const challenge = base64UrlEncode(digestB64);
  return { verifier, challenge };
}

/**
 * TrueLayer service for bank account integration
 */
class TrueLayerService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: number | null = null;

  /**
   * Initialize the service by loading stored tokens
   */
  async initialize(): Promise<void> {
    try {
      const accessToken = await SecureStore.getItemAsync(TOKEN_STORAGE_KEYS.ACCESS_TOKEN);
      const refreshToken = await SecureStore.getItemAsync(TOKEN_STORAGE_KEYS.REFRESH_TOKEN);
      const tokenExpiry = await SecureStore.getItemAsync(TOKEN_STORAGE_KEYS.TOKEN_EXPIRY);

      if (accessToken && refreshToken && tokenExpiry) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.tokenExpiry = parseInt(tokenExpiry, 10);

        // Refresh token if expired
        if (this.tokenExpiry < Date.now()) {
          await this.refreshAccessToken();
        }
      }
    } catch (error) {
      console.error('Error initializing TrueLayer service:', error);
      // Don't throw - app should continue without bank connection
    }
  }

  /**
   * Check if user is authenticated with TrueLayer
   */
  isAuthenticated(): boolean {
    return !!this.accessToken && !!this.refreshToken && !!this.tokenExpiry && this.tokenExpiry > Date.now();
  }

  /**
   * Start OAuth flow with PKCE
   */
  async connectBankAccount(): Promise<void> {
    try {
      assertTrueLayerConfigured();
      const state = await generateRandomUrlSafeString(16);
      const { verifier, challenge } = await createPkcePair();

      // Store verifier keyed by state to validate callback
      await SecureStore.setItemAsync(`${PKCE_VERIFIER_KEY_PREFIX}${state}`, verifier);

      const authUrl = this.buildAuthUrl(state, challenge);

      console.log('Opening TrueLayer auth URL:', authUrl);

      const result = await WebBrowser.openAuthSessionAsync(authUrl, TRUELAYER_CONFIG.redirectUri);

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');

        if (!code) throw new Error('No authorization code returned');
        if (!returnedState || returnedState !== state) throw new Error('State mismatch in OAuth callback');

        const storedVerifier = await SecureStore.getItemAsync(`${PKCE_VERIFIER_KEY_PREFIX}${state}`);
        if (!storedVerifier) throw new Error('Missing PKCE verifier');

        // Cleanup verifier once used
        await SecureStore.deleteItemAsync(`${PKCE_VERIFIER_KEY_PREFIX}${state}`);

        await this.exchangeCodeForToken(code, storedVerifier);
      } else if (result.type === 'cancel') {
        throw new Error('Authentication cancelled');
      } else {
        throw new Error('Authentication failed');
      }
    } catch (error) {
      console.error('TrueLayer authorization error:', error);
      throw error;
    }
  }

  /**
   * Build authorization URL with PKCE
   */
  private buildAuthUrl(state: string, codeChallenge: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: TRUELAYER_CONFIG.clientId,
      redirect_uri: TRUELAYER_CONFIG.redirectUri,
      scope: TRUELAYER_CONFIG.scopes.join(' '),
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      // Sandbox convenience
      enable_mock: 'true',
    });

    return `${TRUELAYER_CONFIG.authUrl}/?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens (PKCE)
   *
   * NOTE: This is done on-device for now. For maximum security, do this on a backend.
   */
  private async exchangeCodeForToken(code: string, codeVerifier: string): Promise<void> {
    try {
      const bodyParams: Record<string, string> = {
        grant_type: 'authorization_code',
        client_id: TRUELAYER_CONFIG.clientId,
        redirect_uri: TRUELAYER_CONFIG.redirectUri,
        code,
        code_verifier: codeVerifier,
      };

      // IMPORTANT: No client secret in mobile apps (public client). PKCE is sufficient.

      const response = await fetch(`${TRUELAYER_CONFIG.authUrl}/connect/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(bodyParams).toString(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Token exchange failed: ${errorText}`);
      }

      const data = await response.json();
      await this.storeTokens(data);
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      throw error;
    }
  }

  /**
   * Store tokens securely
   */
  private async storeTokens(tokenData: any): Promise<void> {
    try {
      this.accessToken = tokenData.access_token;
      this.refreshToken = tokenData.refresh_token;

      // subtract 5 minutes for safety
      const expiresInMs = Math.max(0, (tokenData.expires_in - 300) * 1000);
      this.tokenExpiry = Date.now() + expiresInMs;

      await SecureStore.setItemAsync(TOKEN_STORAGE_KEYS.ACCESS_TOKEN, this.accessToken);
      await SecureStore.setItemAsync(TOKEN_STORAGE_KEYS.REFRESH_TOKEN, this.refreshToken);
      await SecureStore.setItemAsync(TOKEN_STORAGE_KEYS.TOKEN_EXPIRY, this.tokenExpiry.toString());
    } catch (error) {
      console.error('Error storing tokens:', error);
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  private async refreshAccessToken(): Promise<void> {
    if (!this.refreshToken) throw new Error('No refresh token available');

    try {
      const bodyParams: Record<string, string> = {
        grant_type: 'refresh_token',
        client_id: TRUELAYER_CONFIG.clientId,
        refresh_token: this.refreshToken,
      };

      // IMPORTANT: No client secret in mobile apps (public client). PKCE is sufficient.

      const response = await fetch(`${TRUELAYER_CONFIG.authUrl}/connect/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(bodyParams).toString(),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Token refresh failed: ${errorText}`);
      }

      const data = await response.json();
      await this.storeTokens(data);
    } catch (error) {
      console.error('Error refreshing token:', error);
      await this.clearTokens();
      throw error;
    }
  }

  /**
   * Clear stored tokens
   */
  async clearTokens(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.tokenExpiry = null;

    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEYS.REFRESH_TOKEN);
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEYS.TOKEN_EXPIRY);
  }

  /**
   * Get account information
   */
  async getAccounts(): Promise<any[]> {
    await this.ensureValidToken();

    const response = await fetch(`${TRUELAYER_CONFIG.apiUrl}/data/v1/accounts`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!response.ok) throw new Error('Failed to fetch accounts');
    const data = await response.json();
    return data.results || [];
  }

  /**
   * Get account balance
   */
  async getBalance(accountId: string): Promise<any> {
    await this.ensureValidToken();

    const response = await fetch(`${TRUELAYER_CONFIG.apiUrl}/data/v1/accounts/${accountId}/balance`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!response.ok) throw new Error('Failed to fetch balance');
    const data = await response.json();
    return data.results?.[0] || null;
  }

  /**
   * Get transactions for an account
   */
  async getTransactions(accountId: string, from?: string, to?: string): Promise<any[]> {
    await this.ensureValidToken();

    const params = new URLSearchParams();
    if (from) params.append('from', from);
    if (to) params.append('to', to);

    const url = `${TRUELAYER_CONFIG.apiUrl}/data/v1/accounts/${accountId}/transactions${params.toString() ? `?${params.toString()}` : ''}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!response.ok) throw new Error('Failed to fetch transactions');
    const data = await response.json();
    return data.results || [];
  }

  /**
   * Ensure we have a valid access token
   */
  private async ensureValidToken(): Promise<void> {
    if (!this.accessToken || !this.refreshToken || !this.tokenExpiry) {
      throw new Error('Not authenticated');
    }
    if (this.tokenExpiry < Date.now()) {
      await this.refreshAccessToken();
    }
  }
}

export const trueLayerService = new TrueLayerService();
