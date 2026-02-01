/**
 * Lumen Bridge - Compute Signals
 * 
 * Generates TallySignalsV1 from local app state.
 * Privacy-first: aggregated mirrors only, no transaction details.
 */

import { TallySignalsV1 } from './types';
import { Transaction, RecurringCharge } from '@/types';
import { getDaysAhead } from '@/utils/date';

export interface SignalsInput {
  balance: number;
  transactions: Transaction[];
  recurringCharges: RecurringCharge[];
  currency?: 'GBP' | 'USD' | 'EUR';
  monthlyExpenses?: number;
  moodEntries?: Array<{ mood: number; date: string }>;
}

/**
 * Compute TallySignalsV1 from local app state
 * 
 * @param input - Current financial state from Tally
 * @returns Privacy-safe signals object
 */
export function computeSignals(input: SignalsInput): TallySignalsV1 {
  const {
    balance,
    transactions,
    recurringCharges,
    currency = 'GBP',
    monthlyExpenses,
    moodEntries,
  } = input;

  // Calculate safe to spend
  const upcomingBills7d = calculateUpcomingBills(recurringCharges, 7);
  const safeToSpend = Math.max(0, balance - upcomingBills7d.total);

  // Calculate runway days
  const runwayDays = monthlyExpenses && monthlyExpenses > 0
    ? Math.floor((balance / monthlyExpenses) * 30)
    : undefined;

  // Get subscription alerts
  const subscriptionAlerts = getSubscriptionAlerts(recurringCharges);

  // Calculate stress flag (opt-in only)
  const stressFlag = moodEntries ? calculateStressFlag(moodEntries, balance, upcomingBills7d.total) : undefined;

  const signals: TallySignalsV1 = {
    version: 1,
    asOf: new Date().toISOString(),
    currency,
    safeToSpend: Math.round(safeToSpend * 100) / 100, // Round to 2 decimals
    runwayDays,
    upcomingBillsCount7d: upcomingBills7d.count,
    upcomingBillsTotal7d: Math.round(upcomingBills7d.total * 100) / 100,
    subscriptionAlerts,
    stressFlag,
  };

  // Remove undefined values to keep payload clean
  return Object.fromEntries(
    Object.entries(signals).filter(([_, v]) => v !== undefined)
  ) as TallySignalsV1;
}

/**
 * Calculate upcoming bills in next N days
 */
function calculateUpcomingBills(
  recurringCharges: RecurringCharge[],
  days: number
): { count: number; total: number } {
  const cutoffDate = getDaysAhead(days);
  
  let count = 0;
  let total = 0;

  recurringCharges.forEach(charge => {
    const nextDate = new Date(charge.nextExpectedDate);
    
    if (nextDate <= cutoffDate) {
      count++;
      total += Math.abs(charge.amount);
    }
  });

  return { count, total };
}

/**
 * Get subscription alerts (high-confidence recurring charges)
 */
function getSubscriptionAlerts(
  recurringCharges: RecurringCharge[]
): Array<{ name: string; monthly: number; confidence?: number }> {
  return recurringCharges
    .filter(charge => charge.category === 'subscriptions')
    .filter(charge => charge.confidence >= 0.7) // High confidence only
    .map(charge => ({
      name: charge.merchant,
      monthly: Math.abs(charge.amount),
      confidence: charge.confidence,
    }))
    .slice(0, 10); // Max 10 subscriptions
}

/**
 * Calculate stress flag based on mood and financial state
 * Only included if user explicitly opts in
 */
function calculateStressFlag(
  moodEntries: Array<{ mood: number; date: string }>,
  balance: number,
  upcomingBills: number
): "none" | "mild" | "high" | undefined {
  // Get recent mood (last 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentMoods = moodEntries
    .filter(entry => new Date(entry.date) >= sevenDaysAgo)
    .map(entry => entry.mood);

  if (recentMoods.length === 0) return undefined;

  // Calculate average mood (1-5 scale)
  const avgMood = recentMoods.reduce((a, b) => a + b, 0) / recentMoods.length;

  // Financial stress indicators
  const safeToSpend = balance - upcomingBills;
  const isFinanciallyStressed = safeToSpend < 100 || balance < upcomingBills;

  // Combined stress assessment
  if (avgMood <= 2 && isFinanciallyStressed) {
    return "high";
  } else if (avgMood <= 3 || isFinanciallyStressed) {
    return "mild";
  } else {
    return "none";
  }
}

/**
 * Filter signals based on consent scopes
 * Removes data not covered by user's consent
 */
export function filterSignalsByScopes(
  signals: TallySignalsV1,
  scopes: string[]
): Partial<TallySignalsV1> {
  const filtered: Partial<TallySignalsV1> = {
    version: signals.version,
    asOf: signals.asOf,
    currency: signals.currency,
  };

  // Safe to spend scope
  if (scopes.includes('signals:safe_to_spend') && signals.safeToSpend !== undefined) {
    filtered.safeToSpend = signals.safeToSpend;
    filtered.runwayDays = signals.runwayDays;
  }

  // Upcoming bills scope
  if (scopes.includes('signals:upcoming_bills')) {
    filtered.upcomingBillsCount7d = signals.upcomingBillsCount7d;
    filtered.upcomingBillsTotal7d = signals.upcomingBillsTotal7d;
  }

  // Subscriptions scope
  if (scopes.includes('signals:subscriptions')) {
    filtered.subscriptionAlerts = signals.subscriptionAlerts;
  }

  // Stress flag scope (opt-in only)
  if (scopes.includes('signals:stress') && signals.stressFlag) {
    filtered.stressFlag = signals.stressFlag;
  }

  return filtered;
}

/**
 * Validate signals before sending
 */
export function validateSignals(signals: TallySignalsV1): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (signals.version !== 1) {
    errors.push('Invalid version');
  }

  if (!signals.asOf || isNaN(new Date(signals.asOf).getTime())) {
    errors.push('Invalid asOf timestamp');
  }

  if (!signals.currency || !['GBP', 'USD', 'EUR'].includes(signals.currency)) {
    errors.push('Invalid currency');
  }

  if (signals.safeToSpend !== undefined && typeof signals.safeToSpend !== 'number') {
    errors.push('Invalid safeToSpend value');
  }

  if (signals.runwayDays !== undefined && (typeof signals.runwayDays !== 'number' || signals.runwayDays < 0)) {
    errors.push('Invalid runwayDays value');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
