
import { Transaction as DbTransaction } from '@/db';

// --- Configuration for Scattered Spending Detection ---
const SCATTERED_SPENDING_THRESHOLD = 4; // Number of transactions to be considered "scattered"
const SCATTERED_SPENDING_WINDOW_HOURS = 2; // Time window in hours
const SCATTERED_SPENDING_MAX_AMOUNT = 25; // Max amount for a transaction to be considered in the pattern

export interface ScatteredSpendingPattern {
  isDetected: true;
  transactionCount: number;
  timeWindowHours: number;
}

/**
 * Analyzes recent transactions to detect a "scattered spending" pattern.
 * This pattern is defined as multiple small purchases in a short time frame,
 * which can sometimes indicate impulsive or less mindful spending.
 *
 * @param transactions - A list of recent transactions, sorted by date descending.
 * @returns An object indicating if the pattern was detected, along with details.
 */
export const detectScatteredSpending = (
  transactions: DbTransaction[]
): { isDetected: boolean } | ScatteredSpendingPattern => {
  if (transactions.length < SCATTERED_SPENDING_THRESHOLD) {
    return { isDetected: false };
  }

  // Get the timestamp of the most recent transaction
  const latestTransactionTime = new Date(transactions[0].date).getTime();
  const windowStartTime = latestTransactionTime - SCATTERED_SPENDING_WINDOW_HOURS * 60 * 60 * 1000;

  let scatteredTransactions = 0;

  for (const t of transactions) {
    const transactionTime = new Date(t.date).getTime();

    // Only consider transactions within the time window
    if (transactionTime < windowStartTime) {
      break; // Transactions are sorted, so we can stop here
    }

    // Check if the transaction is a small-dollar spend
    if (t.amount < 0 && Math.abs(t.amount) <= SCATTERED_SPENDING_MAX_AMOUNT) {
        scatteredTransactions++;
    }
  }

  if (scatteredTransactions >= SCATTERED_SPENDING_THRESHOLD) {
    return {
      isDetected: true,
      transactionCount: scatteredTransactions,
      timeWindowHours: SCATTERED_SPENDING_WINDOW_HOURS,
    };
  }

  return { isDetected: false };
};
