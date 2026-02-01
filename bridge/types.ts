/**
 * Lumen Bridge - Signal Types (v1)
 * 
 * Privacy-first data contract for sharing financial state between Tally and Lumen.
 * Mirror-level insights, NOT transaction-level data.
 */

export type TallySignalsV1 = {
  version: 1;
  asOf: string; // ISO timestamp
  currency: "GBP" | "USD" | "EUR";

  // Core financial mirrors
  safeToSpend?: number;
  runwayDays?: number;
  upcomingBillsCount7d?: number;
  upcomingBillsTotal7d?: number;

  // Subscription alerts (aggregated, not individual transactions)
  subscriptionAlerts?: Array<{
    name: string;
    monthly: number;
    confidence?: number; // 0-1 scale
  }>;

  // Optional emotional state indicator (opt-in only)
  stressFlag?: "none" | "mild" | "high";
};

export type SignalScope =
  | "signals:safe_to_spend"
  | "signals:upcoming_bills"
  | "signals:subscriptions"
  | "signals:stress"; // Opt-in emotional tie-in

export type BridgeConsent = {
  enabled: boolean;
  scopes: SignalScope[];
  createdAt: string;
  updatedAt: string;
  expiresAt?: string; // For time-limited sharing
  lastSharedAt?: string; // Last successful upload
};

export type ConsentDuration =
  | "until_revoked"
  | "12_hours"
  | "24_hours"
  | "7_days";

export const CONSENT_DURATIONS: Record<ConsentDuration, number | null> = {
  until_revoked: null,
  "12_hours": 12 * 60 * 60 * 1000,
  "24_hours": 24 * 60 * 60 * 1000,
  "7_days": 7 * 24 * 60 * 60 * 1000,
};

export interface BridgeConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  signalsTable: string;
  consentTable: string;
}

/**
 * Validation helpers
 */
export function isValidSignal(signal: any): signal is TallySignalsV1 {
  return (
    signal &&
    signal.version === 1 &&
    typeof signal.asOf === "string" &&
    typeof signal.currency === "string"
  );
}

export function hasScope(consent: BridgeConsent, scope: SignalScope): boolean {
  return consent.enabled && consent.scopes.includes(scope);
}

export function isConsentExpired(consent: BridgeConsent): boolean {
  if (!consent.expiresAt) return false;
  return new Date(consent.expiresAt).getTime() < Date.now();
}
