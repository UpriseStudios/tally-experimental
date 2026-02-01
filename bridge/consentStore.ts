/**
 * Lumen Bridge - Consent Store
 * 
 * Manages user consent for sharing signals with Lumen.
 * Local storage with privacy-first defaults (OFF by default).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { BridgeConsent, ConsentDuration, CONSENT_DURATIONS, SignalScope, isConsentExpired } from './types';

const CONSENT_STORAGE_KEY = 'lumen_bridge_consent_v1';

/**
 * Get current consent state
 * Default: disabled with no scopes
 */
export async function getConsent(): Promise<BridgeConsent> {
  try {
    const stored = await AsyncStorage.getItem(CONSENT_STORAGE_KEY);
    
    if (stored) {
      const consent: BridgeConsent = JSON.parse(stored);
      
      // Check if expired
      if (isConsentExpired(consent)) {
        // Auto-disable if expired
        await disableConsent();
        return getDefaultConsent();
      }
      
      return consent;
    }
    
    return getDefaultConsent();
  } catch (error) {
    console.error('Error getting consent:', error);
    return getDefaultConsent();
  }
}

/**
 * Enable consent with specified scopes and duration
 */
export async function enableConsent(
  scopes: SignalScope[],
  duration: ConsentDuration = 'until_revoked'
): Promise<BridgeConsent> {
  try {
    const now = new Date().toISOString();
    const durationMs = CONSENT_DURATIONS[duration];
    const expiresAt = durationMs ? new Date(Date.now() + durationMs).toISOString() : undefined;

    const consent: BridgeConsent = {
      enabled: true,
      scopes,
      createdAt: now,
      updatedAt: now,
      expiresAt,
      lastSharedAt: undefined,
    };

    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    
    console.log('Consent enabled:', {
      scopes: scopes.length,
      duration,
      expiresAt,
    });

    return consent;
  } catch (error) {
    console.error('Error enabling consent:', error);
    throw error;
  }
}

/**
 * Disable consent (user revokes)
 */
export async function disableConsent(): Promise<void> {
  try {
    const consent = await getConsent();
    
    const disabled: BridgeConsent = {
      ...consent,
      enabled: false,
      updatedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(disabled));
    
    console.log('Consent disabled');
  } catch (error) {
    console.error('Error disabling consent:', error);
    throw error;
  }
}

/**
 * Update consent scopes (e.g., user adds/removes scopes)
 */
export async function updateScopes(scopes: SignalScope[]): Promise<BridgeConsent> {
  try {
    const consent = await getConsent();
    
    if (!consent.enabled) {
      throw new Error('Cannot update scopes while consent is disabled');
    }

    const updated: BridgeConsent = {
      ...consent,
      scopes,
      updatedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updated));
    
    console.log('Consent scopes updated:', scopes);

    return updated;
  } catch (error) {
    console.error('Error updating scopes:', error);
    throw error;
  }
}

/**
 * Record successful share (updates lastSharedAt)
 */
export async function recordShare(): Promise<void> {
  try {
    const consent = await getConsent();
    
    const updated: BridgeConsent = {
      ...consent,
      lastSharedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error recording share:', error);
    // Don't throw - this is just tracking
  }
}

/**
 * Extend consent duration
 */
export async function extendConsent(duration: ConsentDuration): Promise<BridgeConsent> {
  try {
    const consent = await getConsent();
    
    const durationMs = CONSENT_DURATIONS[duration];
    const expiresAt = durationMs ? new Date(Date.now() + durationMs).toISOString() : undefined;

    const updated: BridgeConsent = {
      ...consent,
      expiresAt,
      updatedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(updated));
    
    console.log('Consent extended:', { duration, expiresAt });

    return updated;
  } catch (error) {
    console.error('Error extending consent:', error);
    throw error;
  }
}

/**
 * Check if consent is active and valid
 */
export async function isConsentActive(): Promise<boolean> {
  const consent = await getConsent();
  return consent.enabled && !isConsentExpired(consent);
}

/**
 * Check if specific scope is granted
 */
export async function hasScope(scope: SignalScope): Promise<boolean> {
  const consent = await getConsent();
  return consent.enabled && consent.scopes.includes(scope);
}

/**
 * Get all granted scopes
 */
export async function getGrantedScopes(): Promise<SignalScope[]> {
  const consent = await getConsent();
  return consent.enabled ? consent.scopes : [];
}

/**
 * Completely clear all consent data (for testing or full reset)
 */
export async function clearConsent(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CONSENT_STORAGE_KEY);
    console.log('Consent data cleared');
  } catch (error) {
    console.error('Error clearing consent:', error);
    throw error;
  }
}

/**
 * Get default consent (disabled, no scopes)
 */
function getDefaultConsent(): BridgeConsent {
  return {
    enabled: false,
    scopes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Get time until consent expires
 * Returns null if no expiry
 */
export async function getTimeUntilExpiry(): Promise<number | null> {
  const consent = await getConsent();
  
  if (!consent.expiresAt) return null;
  
  const expiryTime = new Date(consent.expiresAt).getTime();
  const now = Date.now();
  
  return Math.max(0, expiryTime - now);
}

/**
 * Get human-readable consent status
 */
export async function getConsentStatus(): Promise<{
  enabled: boolean;
  scopeCount: number;
  duration: string;
  expiresIn?: string;
  lastShared?: string;
}> {
  const consent = await getConsent();
  const timeUntilExpiry = await getTimeUntilExpiry();

  let expiresIn: string | undefined;
  if (timeUntilExpiry !== null) {
    const hours = Math.floor(timeUntilExpiry / (60 * 60 * 1000));
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      expiresIn = `${days} day${days > 1 ? 's' : ''}`;
    } else {
      expiresIn = `${hours} hour${hours > 1 ? 's' : ''}`;
    }
  }

  return {
    enabled: consent.enabled,
    scopeCount: consent.scopes.length,
    duration: consent.expiresAt ? 'time-limited' : 'until revoked',
    expiresIn,
    lastShared: consent.lastSharedAt,
  };
}
