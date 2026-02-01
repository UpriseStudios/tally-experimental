/**
 * Lumen Bridge - Revoke
 * 
 * Handles full revocation: disables local consent + purges cloud data.
 * User privacy first - instant and complete disconnection.
 */

import { disableConsent, clearConsent } from './consentStore';
import { deleteSignals, signOut } from './publishSignals';

export interface RevokeOptions {
  /** Completely clear local consent data (vs just disabling) */
  purgeLocal?: boolean;
  /** Sign out of Supabase auth */
  signOut?: boolean;
  /** Custom callback after successful revoke */
  onComplete?: () => void;
}

/**
 * Revoke Lumen Bridge connection
 * 
 * This performs a complete disconnection:
 * 1. Disables local consent
 * 2. Deletes signals from cloud
 * 3. Optionally signs out
 * 4. Optionally purges all local data
 * 
 * @param options - Revoke options
 * @returns Success status and any errors
 */
export async function revokeBridge(options: RevokeOptions = {}): Promise<{
  success: boolean;
  errors: string[];
}> {
  const errors: string[] = [];
  
  console.log('Revoking Lumen Bridge connection...');

  try {
    // Step 1: Disable or clear local consent
    if (options.purgeLocal) {
      await clearConsent();
      console.log('✓ Local consent data purged');
    } else {
      await disableConsent();
      console.log('✓ Local consent disabled');
    }
  } catch (error) {
    const message = 'Failed to disable local consent';
    console.error(message, error);
    errors.push(message);
  }

  try {
    // Step 2: Delete signals from cloud
    const result = await deleteSignals();
    
    if (result.success) {
      console.log('✓ Cloud signals deleted');
    } else {
      const message = `Failed to delete cloud signals: ${result.error}`;
      console.error(message);
      errors.push(message);
    }
  } catch (error) {
    const message = 'Error deleting cloud signals';
    console.error(message, error);
    errors.push(message);
  }

  try {
    // Step 3: Sign out if requested
    if (options.signOut) {
      await signOut();
      console.log('✓ Signed out from Supabase');
    }
  } catch (error) {
    const message = 'Failed to sign out';
    console.error(message, error);
    errors.push(message);
  }

  // Step 4: Call completion callback
  if (options.onComplete) {
    try {
      options.onComplete();
    } catch (error) {
      console.error('Error in completion callback:', error);
    }
  }

  const success = errors.length === 0;
  
  if (success) {
    console.log('✓ Bridge revoked successfully');
  } else {
    console.error('✗ Bridge revoke completed with errors:', errors);
  }

  return { success, errors };
}

/**
 * Quick revoke (most common use case)
 * Disables consent and deletes cloud data, but keeps auth session
 */
export async function quickRevoke(): Promise<{ success: boolean; errors: string[] }> {
  return revokeBridge({
    purgeLocal: false,
    signOut: false,
  });
}

/**
 * Full revoke (complete disconnection)
 * Purges everything including auth session
 */
export async function fullRevoke(): Promise<{ success: boolean; errors: string[] }> {
  return revokeBridge({
    purgeLocal: true,
    signOut: true,
  });
}

/**
 * Temporary pause (disable without deleting cloud data)
 * User can re-enable without setting up again
 */
export async function pauseBridge(): Promise<void> {
  await disableConsent();
  console.log('Bridge paused (data retained in cloud)');
}

/**
 * Resume bridge after pause
 * Re-enables consent with previous scopes
 */
export async function resumeBridge(): Promise<void> {
  // This would need to restore previous consent state
  // For now, user will need to re-configure scopes
  console.log('To resume bridge, re-enable consent in settings');
}

/**
 * Check revoke status (useful for UI feedback)
 */
export async function getRevokeStatus(): Promise<{
  localConsentCleared: boolean;
  cloudSignalsDeleted: boolean;
  signedOut: boolean;
}> {
  try {
    const { getConsent } = await import('./consentStore');
    const { isAuthenticated, getPublishedSignals } = await import('./publishSignals');
    
    const consent = await getConsent();
    const authenticated = await isAuthenticated();
    const { signals } = await getPublishedSignals();

    return {
      localConsentCleared: !consent.enabled && consent.scopes.length === 0,
      cloudSignalsDeleted: signals === null,
      signedOut: !authenticated,
    };
  } catch (error) {
    console.error('Error checking revoke status:', error);
    return {
      localConsentCleared: false,
      cloudSignalsDeleted: false,
      signedOut: false,
    };
  }
}

/**
 * Verify complete disconnection
 * Returns true if all traces are removed
 */
export async function verifyDisconnection(): Promise<boolean> {
  const status = await getRevokeStatus();
  return (
    status.localConsentCleared &&
    status.cloudSignalsDeleted &&
    status.signedOut
  );
}
