import Constants from "expo-constants";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase is optional for Tally.
 * - Local-first is the default.
 * - When you enable cloud sync later, set these values via app config / EAS secrets.
 */

const SUPABASE_URL =
  (Constants.expoConfig?.extra as any)?.supabaseUrl ?? "";

const SUPABASE_ANON_KEY =
  (Constants.expoConfig?.extra as any)?.supabaseAnonKey ?? "";

let _client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (_client) return _client;

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    // Fail loudly in dev so it's obvious why sync is unavailable.
    throw new Error(
      "Supabase is not configured. Set expo.extra.supabaseUrl and expo.extra.supabaseAnonKey."
    );
  }

  _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return _client;
}
