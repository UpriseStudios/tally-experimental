import type { Transaction } from '../types';

export type SpendingPlanCategory = {
  name: string;
  amount: number;
};

export type SpendingPlan = {
  income: number;
  bills: number;
  savingsTarget: number;
  flexible: number;
  categories: SpendingPlanCategory[];
  currentRunwayDays: number;
  plannedRunwayDays: number;
};

function roundCurrency(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.round(n));
}

function sum(nums: number[]) {
  return nums.reduce((a, b) => a + b, 0);
}

// Very lightweight, local-only heuristic.
// We can upgrade this once TrueLayer + categorisation is live.
export function generateSpendingPlan(params: {
  transactions: Transaction[];
  monthlySavingsTarget?: number;
}): SpendingPlan {
  const { transactions, monthlySavingsTarget = 0 } = params;

  const now = Date.now();
  const days30 = 30 * 24 * 60 * 60 * 1000;
  const last30 = transactions.filter((t) => {
    const d = new Date((t as any).date ?? (t as any).timestamp ?? now).getTime();
    return now - d <= days30;
  });

  // Income heuristic: positive amounts
  const income = sum(last30.filter((t) => (t.amount ?? 0) > 0).map((t) => t.amount));

  // Bills heuristic: category == 'Bills' OR merchant keywords
  const billKeywords = ['rent', 'mortgage', 'council', 'electric', 'gas', 'water', 'internet', 'phone', 'insurance', 'spotify', 'netflix'];
  const bills = sum(
    last30
      .filter((t) => (t.amount ?? 0) < 0)
      .filter((t) => {
        const cat = String((t as any).category ?? '').toLowerCase();
        const merchant = String((t as any).merchant ?? (t as any).description ?? '').toLowerCase();
        return cat === 'bills' || billKeywords.some((k) => merchant.includes(k));
      })
      .map((t) => Math.abs(t.amount))
  );

  const savingsTarget = roundCurrency(monthlySavingsTarget);
  const flexible = roundCurrency(income - bills - savingsTarget);

  // Default weights; can be user-tuned later.
  const weights: Array<{ name: string; weight: number }> = [
    { name: 'Food', weight: 0.25 },
    { name: 'Transport', weight: 0.12 },
    { name: 'Household', weight: 0.12 },
    { name: 'Health', weight: 0.08 },
    { name: 'Fun', weight: 0.15 },
    { name: 'Misc', weight: 0.28 },
  ];

  const categories = weights.map((c) => ({
    name: c.name,
    amount: roundCurrency(flexible * c.weight),
  }));

  // Runway: based on last 30 days spend as proxy.
  const spendLast30 = sum(last30.filter((t) => (t.amount ?? 0) < 0).map((t) => Math.abs(t.amount)));
  const avgDailySpend = spendLast30 / 30;
  const currentRunwayDays = avgDailySpend > 0 ? Math.floor((flexible / avgDailySpend) * 30) : 0;
  const plannedDaily = flexible / 30;
  const plannedRunwayDays = plannedDaily > 0 ? Math.floor((flexible / plannedDaily) * 30) : 30;

  return {
    income: roundCurrency(income),
    bills: roundCurrency(bills),
    savingsTarget,
    flexible,
    categories,
    currentRunwayDays: Math.max(0, currentRunwayDays),
    plannedRunwayDays: Math.max(0, plannedRunwayDays),
  };
}
