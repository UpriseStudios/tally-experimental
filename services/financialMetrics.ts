
import { Transaction } from '@/db';

// A simple heuristic for what constitutes an 'essential' transaction category name.
const ESSENTIAL_CATEGORIES = new Set([
  'rent', 'mortgage', 'groceries', 'utilities', 'transport', 'broadband', 'phone', 'childcare'
]);

/**
 * Calculates the average daily spend over a given period.
 */
const getAverageDailySpend = (transactions: Transaction[], days: number): number => {
  if (!transactions.length || days <= 0) return 0;

  const now = new Date();
  const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const relevantSpend = transactions.reduce((total, t) => {
    const tDate = new Date(t.date);
    if (tDate >= startDate && t.amount < 0) {
      return total + Math.abs(t.amount);
    }
    return total;
  }, 0);

  return relevantSpend / days;
};

/**
 * Calculates financial runway in days.
 * @param currentBalance - The current account balance.
 * @param transactions - A list of recent transactions.
 * @returns An object with runway based on current spend and essential spend only.
 */
export const calculateRunway = (
  currentBalance: number,
  transactions: Transaction[]
) => {
  const avgDailySpend = getAverageDailySpend(transactions, 30); // based on last 30 days

  const essentialTransactions = transactions.filter(t => 
    t.category && ESSENTIAL_CATEGORIES.has(t.category.toLowerCase())
  );
  const avgEssentialDailySpend = getAverageDailySpend(essentialTransactions, 30);

  const runwayCurrent = avgDailySpend > 0 ? Math.floor(currentBalance / avgDailySpend) : Infinity;
  const runwayEssentials = avgEssentialDailySpend > 0 ? Math.floor(currentBalance / avgEssentialDailySpend) : Infinity;

  return {
    runwayCurrent,
    runwayEssentials,
  };
};

/**
 * **NEW**
 * Calculates the amount a user can safely spend per day until their next payday.
 * @param currentBalance - The current account balance.
 * @param nextPayday - The date of the next expected payday.
 * @returns The daily spending limit.
 */
export const calculateDailySpendingLimit = (
  currentBalance: number,
  nextPayday: Date
): number => {
  const now = new Date();
  const diffTime = nextPayday.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0 || currentBalance <= 0) return 0;

  return currentBalance / diffDays;
};

/**
 * **NEW**
 * A mock function to determine the user's next payday.
 * In a real scenario, this would analyze recurring income transactions.
 * For now, it assumes the next payday is on the 28th of the current or next month.
 */
export const getNextPayday = (): Date => {
  const now = new Date();
  let nextPayday = new Date(now.getFullYear(), now.getMonth(), 28);

  if (now.getDate() > 28) {
    // If it's past the 28th, the next payday is next month.
    nextPayday.setMonth(nextPayday.getMonth() + 1);
  }

  return nextPayday;
};
