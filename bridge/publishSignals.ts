/**
 * Lumen Bridge - Publish Signals
 * 
 * Uploads signals to Supabase when user has granted consent.
 * Privacy-first: only sends data user explicitly allows.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { TallySignalsV1, BridgeConfig } from './types';
import { getConsent, isConsentActive, recordShare } from './consentStore';
import { filterSignalsByScopes, validateSignals } from './computeSignals';

// Supabase configuration
// In production, load from environment variables
const SUPABASE_CONFIG: BridgeConfig = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key',
  signalsTable: 'tally_signals',
  consentTable: 'bridge_consent',
};

let supabaseClient: SupabaseClient | null = null;

/**
 * Initialize Supabase client
 */
function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(
      SUPABASE_CONFIG.supabaseUrl,
      SUPABASE_CONFIG.supabaseAnonKey,
      {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
        },
      }
    );
  }
  return supabaseClient;
}

/**
 * Publish signals to Lumen Bridge
 * 
 * @param signals - Computed signals from Tally
 * @param userId - Authenticated user ID (from Supabase Auth)
 * @returns Success status and any errors
 */
export async function publishSignals(
  signals: TallySignalsV1,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Check if consent is active
    const consentActive = await isConsentActive();
    if (!consentActive) {
      return {
        success: false,
        error: 'Consent not active. User must enable sharing first.',
      };
    }

    // Get user ID from Supabase session if not provided
    const supabase = getSupabaseClient();
    let effectiveUserId = userId;

    if (!effectiveUserId) {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        return {
          success: false,
          error: 'User not authenticated. Please sign in to share signals.',
        };
      }
      
      effectiveUserId = user.id;
    }

    // Get consent to filter signals by scopes
    const consent = await getConsent();
    const filteredSignals = filterSignalsByScopes(signals, consent.scopes);

    // Validate signals before sending
    const validation = validateSignals(filteredSignals as TallySignalsV1);
    if (!validation.valid) {
      return {
        success: false,
        error: `Invalid signals: ${validation.errors.join(', ')}`,
      };
    }

    // Upsert signals to Supabase
    const { error: upsertError } = await supabase
      .from(SUPABASE_CONFIG.signalsTable)
      .upsert({
        user_id: effectiveUserId,
        signals_json: filteredSignals,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (upsertError) {
      console.error('Error publishing signals:', upsertError);
      return {
        success: false,
        error: upsertError.message,
      };
    }

    // Record successful share
    await recordShare();

    console.log('Signals published successfully:', {
      userId: effectiveUserId,
      scopes: consent.scopes.length,
      timestamp: filteredSignals.asOf,
    });

    return { success: true };
  } catch (error) {
    console.error('Error in publishSignals:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete signals from cloud (part of revoke flow)
 * 
 * @param userId - User ID (optional, uses session if not provided)
 * @returns Success status
 */
export async function deleteSignals(userId?: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = getSupabaseClient();
    let effectiveUserId = userId;

    if (!effectiveUserId) {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        return {
          success: false,
          error: 'User not authenticated',
        };
      }
      
      effectiveUserId = user.id;
    }

    // Delete signals row
    const { error: deleteError } = await supabase
      .from(SUPABASE_CONFIG.signalsTable)
      .delete()
      .eq('user_id', effectiveUserId);

    if (deleteError) {
      console.error('Error deleting signals:', deleteError);
      return {
        success: false,
        error: deleteError.message,
      };
    }

    console.log('Signals deleted successfully:', effectiveUserId);

    return { success: true };
  } catch (error) {
    console.error('Error in deleteSignals:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get current published signals (for user to verify what's shared)
 * 
 * @param userId - User ID (optional)
 * @returns Published signals or null
 */
export async function getPublishedSignals(
  userId?: string
): Promise<{ signals: TallySignalsV1 | null; error?: string }> {
  try {
    const supabase = getSupabaseClient();
    let effectiveUserId = userId;

    if (!effectiveUserId) {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        return {
          signals: null,
          error: 'User not authenticated',
        };
      }
      
      effectiveUserId = user.id;
    }

    const { data, error } = await supabase
      .from(SUPABASE_CONFIG.signalsTable)
      .select('signals_json')
      .eq('user_id', effectiveUserId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No row found - not an error, just no data
        return { signals: null };
      }
      
      console.error('Error fetching published signals:', error);
      return {
        signals: null,
        error: error.message,
      };
    }

    return { signals: data?.signals_json || null };
  } catch (error) {
    console.error('Error in getPublishedSignals:', error);
    return {
      signals: null,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check if user is authenticated with Supabase
 */
export async function isAuthenticated(): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    return !!user;
  } catch (error) {
    console.error('Error checking authentication:', error);
    return false;
  }
}

/**
 * Get current user ID
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const supabase = getSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id || null;
  } catch (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
}

/**
 * Sign in with Supabase (for bridge connection)
 * This is called when user wants to connect to Lumen
 */
export async function signInForBridge(email: string, password: string): Promise<{
  success: boolean;
  userId?: string;
  error?: string;
}> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      userId: data.user?.id,
    };
  } catch (error) {
    console.error('Error signing in:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Sign up with Supabase (for new users connecting to Lumen)
 */
export async function signUpForBridge(email: string, password: string): Promise<{
  success: boolean;
  userId?: string;
  error?: string;
}> {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      userId: data.user?.id,
    };
  } catch (error) {
    console.error('Error signing up:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Sign out (disconnects bridge)
 */
export async function signOut(): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase.auth.signOut();
    console.log('Signed out successfully');
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

/**
 * Rate limiting helper
 * Prevents too frequent uploads (at most every X minutes)
 */
const LAST_PUBLISH_KEY = 'lumen_bridge_last_publish';
const MIN_PUBLISH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export async function shouldPublishNow(): Promise<boolean> {
  try {
    const { default: AsyncStorage } = await import('@react-native-async-storage/async-storage');
    const lastPublish = await AsyncStorage.getItem(LAST_PUBLISH_KEY);
    
    if (!lastPublish) return true;
    
    const timeSincePublish = Date.now() - parseInt(lastPublish, 10);
    return timeSincePublish >= MIN_PUBLISH_INTERVAL;
  } catch (error) {
    console.error('Error checking publish rate limit:', error);
    return true; // Allow publish on error
  }
}

export async function recordPublishTime(): Promise<void> {
  try {
    const { default: AsyncStorage } = await import('@react-native-async-storage/async-storage');
    await AsyncStorage.setItem(LAST_PUBLISH_KEY, Date.now().toString());
  } catch (error) {
    console.error('Error recording publish time:', error);
  }
}
