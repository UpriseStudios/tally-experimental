/**
 * Advanced Insights Generator for Pro Users
 * 
 * Analyzes spending patterns and generates actionable financial insights
 */

import { Transaction, Insight, InsightType, TransactionCategory } from '@/types';
import { getDaysAgo, getCurrentMonthRange, getCurrentWeekRange } from '@/utils/date';
import { formatCurrencyCompact } from '@/utils/currency';

export interface SpendingPattern {
  category: TransactionCategory;
  averageDaily: number;
  averageWeekly: number;
  averageMonthly: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  percentChange: number;
}

export interface MerchantInsight {
  merchant: string;
  frequency: number;
  totalSpent: number;
  averageTransaction: number;
  lastVisit: string;
  suggestion?: string;
}

export interface SavingsOpportunity {
  type: 'unused_subscription' | 'expensive_habit' | 'better_alternative' | 'bulk_buying';
  title: string;
  description: string;
  potentialSaving: number;
  effort: 'low' | 'medium' | 'high';
  relatedTransactions: string[];
}

export interface CashFlowForecast {
  date: string;
  projectedBalance: number;
  confidence: 'high' | 'medium' | 'low';
  expectedIncome: number;
  expectedExpenses: number;
}

export class ProInsightsGenerator {
  private transactions: Transaction[];

  constructor(transactions: Transaction[]) {
    this.transactions = transactions;
  }

  /**
   * Generate all Pro-level insights
   */
  generateAllInsights(): Insight[] {
    const insights: Insight[] = [];

    // 0. Pro guidance (what to do next)
    insights.push(...this.generateSpendingGuidance());
    insights.push(...this.generateSavingsTargetGuidance());

    // 1. Spending pattern analysis
    insights.push(...this.analyzeSpendingPatterns());

    // 2. Unusual spending detection
    insights.push(...this.detectUnusualSpending());

    // 3. Savings opportunities
    insights.push(...this.identifySavingsOpportunities());

    // 4. Subscription optimization
    insights.push(...this.analyzeSubscriptions());

    // 5. Cash flow predictions
    insights.push(...this.generateCashFlowInsights());

    // 6. Merchant frequency analysis
    insights.push(...this.analyzeMerchantFrequency());

    // 7. Weekend vs weekday spending
    insights.push(...this.analyzeWeekendSpending());

    // 8. Category optimization
    insights.push(...this.optimizeCategories());

    // Sort by severity and recency
    return insights.sort((a, b) => {
      const severityOrder = { alert: 0, warning: 1, info: 2 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[a.severity] - severityOrder[b.severity];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  /**
   * Pro guidance: gentle monthly category suggestions based on bills + recent patterns.
   *
   * This is intentionally not a strict "budget". It provides a calm, forward-looking
   * set of suggested monthly amounts to help users avoid running out of runway.
   */
  private generateSpendingGuidance(): Insight[] {
    try {
      const { start, end } = getCurrentMonthRange();
      const monthTx = this.transactions.filter(t => {
        const d = new Date(t.date);
        return d >= start && d <= end;
      });

      const income = monthTx
        .filter(t => t.category === 'income')
        .reduce((sum, t) => sum + Math.max(0, t.amount), 0);

      // Bills are recurring essentials. Use bills category + recurring-marked transactions as "committed".
      const bills = monthTx
        .filter(t => t.category === 'bills' || t.isRecurring)
        .reduce((sum, t) => sum + Math.abs(Math.min(0, t.amount)), 0);

      // Essential baseline: groceries + transport + health (simple, deterministic).
      const essentialsCategories: TransactionCategory[] = ['groceries', 'transport', 'health'];
      const essentials = monthTx
        .filter(t => essentialsCategories.includes(t.category))
        .reduce((sum, t) => sum + Math.abs(Math.min(0, t.amount)), 0);

      // Flexible pool for the month (best-effort if income isn't present).
      const totalOut = monthTx
        .filter(t => t.amount < 0 && t.category !== 'transfer')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const flexiblePool = Math.max(0, (income > 0 ? income - bills - essentials : totalOut * 0.35));

      // Determine suggested split based on user's recent 90-day category proportions (flex categories only).
      const ninetyDaysAgo = getDaysAgo(90);
      const recentTx = this.transactions.filter(t => new Date(t.date) >= ninetyDaysAgo && t.amount < 0);
      const flexCategories: TransactionCategory[] = ['food_drink', 'shopping', 'entertainment', 'travel', 'other', 'subscriptions'];
      const recentTotals: Record<string, number> = {};
      let recentFlexTotal = 0;
      for (const t of recentTx) {
        if (!flexCategories.includes(t.category)) continue;
        const a = Math.abs(t.amount);
        recentTotals[t.category] = (recentTotals[t.category] ?? 0) + a;
        recentFlexTotal += a;
      }

      // If we don't have enough history, use a gentle default split.
      const defaultSplit: Record<TransactionCategory, number> = {
        food_drink: 0.30,
        shopping: 0.20,
        entertainment: 0.12,
        subscriptions: 0.12,
        transport: 0,
        groceries: 0,
        bills: 0,
        health: 0,
        travel: 0.08,
        income: 0,
        transfer: 0,
        other: 0.18,
      };

      const split = (category: TransactionCategory) => {
        if (recentFlexTotal < 50) return defaultSplit[category] ?? 0;
        return (recentTotals[category] ?? 0) / recentFlexTotal;
      };

      const suggestions: { cat: TransactionCategory; amount: number }[] = flexCategories
        .map(cat => ({ cat, amount: Math.round(flexiblePool * split(cat)) }))
        .filter(x => x.amount >= 10)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5);

      if (suggestions.length === 0) return [];

      const lines = suggestions
        .map(s => `${this.getCategoryName(s.cat)}: ~${formatCurrencyCompact(s.amount)}`)
        .join(' · ');

      const title = 'Gentle spending guide for this month';
      const description = income > 0
        ? `After bills + essentials, you likely have ~${formatCurrencyCompact(flexiblePool)} flexible money. A healthy pattern looks like: ${lines}.`
        : `Based on your recent pattern, a healthy flexible split looks like: ${lines}. (Add income/bills for a more precise guide.)`;

      return [{
        id: `guidance_month_${Date.now()}`,
        type: 'forecast',
        title,
        description,
        severity: 'info',
        createdAt: new Date().toISOString(),
      }];
    } catch {
      return [];
    }
  }

  /**
   * Pro guidance: simple savings-target suggestions (best-effort).
   *
   * Until we have an explicit user goal UI, we infer "savings potential" by comparing
   * current month flexible spending pace to their 90-day baseline.
   */
  private generateSavingsTargetGuidance(): Insight[] {
    try {
      const { start, end } = getCurrentMonthRange();
      const monthTx = this.transactions.filter(t => {
        const d = new Date(t.date);
        return d >= start && d <= end;
      });

      const monthFlex = monthTx
        .filter(t => t.amount < 0 && ['food_drink','shopping','entertainment','travel','other','subscriptions'].includes(t.category))
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const ninetyDaysAgo = getDaysAgo(90);
      const recentTx = this.transactions.filter(t => new Date(t.date) >= ninetyDaysAgo);
      const recentFlexTotal = recentTx
        .filter(t => t.amount < 0 && ['food_drink','shopping','entertainment','travel','other','subscriptions'].includes(t.category))
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);
      const baselineMonthly = recentFlexTotal / 3; // 90 days ~ 3 months

      if (baselineMonthly <= 0) return [];

      const drift = monthFlex - baselineMonthly;
      if (drift <= 60) return [];

      // One calm action, not a list.
      return [{
        id: `guidance_save_${Date.now()}`,
        type: 'quiet_leak',
        title: 'A simple way to restore breathing space',
        description: `This month’s flexible spending is running ~${formatCurrencyCompact(drift)} above your recent baseline. One small shift (like 2 fewer takeaways) could bring it back in line and protect your runway.`,
        amount: drift,
        severity: drift > 150 ? 'warning' : 'info',
        createdAt: new Date().toISOString(),
      }];
    } catch {
      return [];
    }
  }

  /**
   * Analyze spending patterns across categories
   */
  private analyzeSpendingPatterns(): Insight[] {
    const insights: Insight[] = [];
    const now = new Date();
    const thirtyDaysAgo = getDaysAgo(30);
    const sixtyDaysAgo = getDaysAgo(60);

    // Get spending by category for last 30 and previous 30 days
    const recentSpending = this.getSpendingByCategory(thirtyDaysAgo, now);
    const previousSpending = this.getSpendingByCategory(sixtyDaysAgo, thirtyDaysAgo);

    Object.keys(recentSpending).forEach((category) => {
      const recent = recentSpending[category];
      const previous = previousSpending[category] || 0;

      if (previous === 0 && recent > 0) return; // New category, skip

      const percentChange = ((recent - previous) / previous) * 100;

      // Significant increase (>30%)
      if (percentChange > 30 && recent > 50) {
        insights.push({
          id: `pattern_increase_${category}_${Date.now()}`,
          type: 'baseline_shift',
          title: `${this.getCategoryName(category)} spending increased`,
          description: `Your ${this.getCategoryName(category).toLowerCase()} spending is up ${Math.round(percentChange)}% this month (£${recent.toFixed(0)} vs £${previous.toFixed(0)}).`,
          amount: recent - previous,
          percentChange,
          category: category as TransactionCategory,
          severity: percentChange > 50 ? 'warning' : 'info',
          createdAt: new Date().toISOString(),
        });
      }

      // Significant decrease (>20%)
      if (percentChange < -20 && previous > 50) {
        insights.push({
          id: `pattern_decrease_${category}_${Date.now()}`,
          type: 'baseline_shift',
          title: `Great savings on ${this.getCategoryName(category)}`,
          description: `You've reduced ${this.getCategoryName(category).toLowerCase()} spending by ${Math.abs(Math.round(percentChange))}% this month. Keep it up`,
          amount: previous - recent,
          percentChange: Math.abs(percentChange),
          category: category as TransactionCategory,
          severity: 'info',
          createdAt: new Date().toISOString(),
        });
      }
    });

    return insights;
  }

  /**
   * Detect unusual or anomalous spending
   */
  private detectUnusualSpending(): Insight[] {
    const insights: Insight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);

    // Get daily spending for last 30 days
    const dailySpending = this.getDailySpending(thirtyDaysAgo, new Date());
    const averageDaily = dailySpending.reduce((a, b) => a + b, 0) / dailySpending.length;
    const stdDev = this.calculateStdDev(dailySpending);

    // Find days with spending > 2 standard deviations above mean
    const recentDays = dailySpending.slice(-7);
    recentDays.forEach((spending, index) => {
      if (spending > averageDaily + 2 * stdDev && spending > 100) {
        const date = getDaysAgo(6 - index);
        insights.push({
          id: `anomaly_${date.toISOString()}_${Date.now()}`,
          type: 'anomaly',
          title: 'Spending spike this week',
          description: `You spent £${spending.toFixed(0)} on ${this.formatDate(date)}, which is ${Math.round((spending / averageDaily - 1) * 100)}% above your daily average`,
          amount: spending,
          percentChange: ((spending / averageDaily - 1) * 100),
          severity: 'info',
          createdAt: new Date().toISOString(),
        });
      }
    });

    return insights;
  }

  /**
   * Identify savings opportunities
   */
  private identifySavingsOpportunities(): Insight[] {
    const insights: Insight[] = [];

    // 1. Frequent small purchases (coffee, snacks)
    const smallFrequentPurchases = this.findSmallFrequentPurchases();
    if (smallFrequentPurchases.totalSpent > 50) {
      insights.push({
        id: `savings_small_purchases_${Date.now()}`,
        type: 'quiet_leak',
        title: 'Small purchases add up',
        description: `You've spent £${smallFrequentPurchases.totalSpent.toFixed(0)} on ${smallFrequentPurchases.count} small purchases (under £5) this month. That's £${(smallFrequentPurchases.totalSpent / 4).toFixed(0)}/week.`,
        amount: smallFrequentPurchases.totalSpent,
        category: 'food_drink',
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    // 2. Same-day duplicate purchases
    const duplicates = this.findSameDayDuplicates();
    if (duplicates.length > 0) {
      const totalWasted = duplicates.reduce((sum, d) => sum + d.amount, 0);
      insights.push({
        id: `savings_duplicates_${Date.now()}`,
        type: 'quiet_leak',
        title: 'Multiple trips to same merchant',
        description: `You visited ${duplicates[0].merchant} ${duplicates.length} times in one day, spending £${totalWasted.toFixed(2)}. Planning ahead could save time and money.`,
        amount: totalWasted * 0.3, // Estimate 30% could be saved
        merchant: duplicates[0].merchant,
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    // 3. Expensive habits vs alternatives
    const expensiveHabits = this.findExpensiveHabits();
    expensiveHabits.forEach(habit => {
      insights.push({
        id: `savings_habit_${habit.merchant}_${Date.now()}`,
        type: 'quiet_leak',
        title: `Could save on ${habit.merchant}`,
        description: habit.suggestion,
        amount: habit.potentialSaving,
        merchant: habit.merchant,
        category: habit.category,
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    });

    return insights;
  }

  /**
   * Analyze subscription health
   */
  private analyzeSubscriptions(): Insight[] {
    const insights: Insight[] = [];
    const subscriptions = this.transactions.filter(t => t.category === 'subscriptions');

    if (subscriptions.length === 0) return insights;

    // Group by merchant
    const byMerchant = this.groupByMerchant(subscriptions);

    Object.entries(byMerchant).forEach(([merchant, txs]) => {
      // Check for duplicate subscriptions
      const uniqueDates = new Set(txs.map(t => new Date(t.date).toDateString()));
      if (uniqueDates.size > 1 && txs.length / uniqueDates.size > 1.5) {
        insights.push({
          id: `sub_duplicate_${merchant}_${Date.now()}`,
          type: 'new_recurring',
          title: 'Possible duplicate subscription',
          description: `You may have multiple ${merchant} subscriptions. Check if you're being charged twice.`,
          merchant,
          amount: txs.reduce((sum, t) => sum + Math.abs(t.amount), 0),
          category: 'subscriptions',
          severity: 'warning',
          createdAt: new Date().toISOString(),
        });
      }
    });

    // Total subscription cost insight
    const totalMonthly = Math.abs(
      subscriptions
        .filter(t => new Date(t.date) > getDaysAgo(31))
        .reduce((sum, t) => sum + t.amount, 0)
    );

    if (totalMonthly > 50) {
      insights.push({
        id: `sub_total_${Date.now()}`,
        type: 'support_nudge',
        title: 'Subscription spending summary',
        description: `You're spending £${totalMonthly.toFixed(0)}/month on ${Object.keys(byMerchant).length} subscriptions. That's £${(totalMonthly * 12).toFixed(0)}/year.`,
        amount: totalMonthly,
        category: 'subscriptions',
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  /**
   * Generate cash flow insights and predictions
   */
  private generateCashFlowInsights(): Insight[] {
    const insights: Insight[] = [];

    // Calculate average income and expenses
    const income = this.transactions.filter(t => t.amount > 0);
    const expenses = this.transactions.filter(t => t.amount < 0);

    if (income.length === 0) return insights;

    const avgMonthlyIncome = this.calculateMonthlyAverage(income);
    const avgMonthlyExpenses = Math.abs(this.calculateMonthlyAverage(expenses));
    const savingsRate = ((avgMonthlyIncome - avgMonthlyExpenses) / avgMonthlyIncome) * 100;

    // Savings rate insight
    if (savingsRate > 0 && savingsRate < 10) {
      insights.push({
        id: `cashflow_lowsavings_${Date.now()}`,
        type: 'forecast',
        title: 'Low savings rate',
        description: `You're saving ${savingsRate.toFixed(1)}% of your income. Financial experts recommend 20%. Try to save an extra £${((avgMonthlyIncome * 0.2 - (avgMonthlyIncome - avgMonthlyExpenses))).toFixed(0)}/month.`,
        amount: avgMonthlyIncome * 0.2 - (avgMonthlyIncome - avgMonthlyExpenses),
        percentChange: 20 - savingsRate,
        severity: 'warning',
        createdAt: new Date().toISOString(),
      });
    } else if (savingsRate >= 20) {
      insights.push({
        id: `cashflow_goodsavings_${Date.now()}`,
        type: 'forecast',
        title: 'Strong savings rate',
        description: `You're saving ${savingsRate.toFixed(1)}% of your income (£${(avgMonthlyIncome - avgMonthlyExpenses).toFixed(0)}/month). That's above the recommended 20%. Keep it up`,
        amount: avgMonthlyIncome - avgMonthlyExpenses,
        percentChange: savingsRate,
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  /**
   * Analyze merchant frequency for better deals
   */
  private analyzeMerchantFrequency(): Insight[] {
    const insights: Insight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const recentTxs = this.transactions.filter(t => new Date(t.date) > thirtyDaysAgo);

    const merchantStats = this.groupByMerchant(recentTxs);

    Object.entries(merchantStats).forEach(([merchant, txs]) => {
      if (txs.length >= 4 && merchant.toLowerCase().includes('coffee')) {
        const totalSpent = Math.abs(txs.reduce((sum, t) => sum + t.amount, 0));
        insights.push({
          id: `merchant_freq_${merchant}_${Date.now()}`,
          type: 'quiet_leak',
          title: 'Frequent coffee purchases',
          description: `You've bought coffee from ${merchant} ${txs.length} times this month (£${totalSpent.toFixed(0)}). A reusable cup or subscription could save you money.`,
          merchant,
          amount: totalSpent * 0.3,
          category: 'food_drink',
          severity: 'info',
          createdAt: new Date().toISOString(),
        });
      }
    });

    return insights;
  }

  /**
   * Analyze weekend vs weekday spending
   */
  private analyzeWeekendSpending(): Insight[] {
    const insights: Insight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const recentTxs = this.transactions.filter(
      t => new Date(t.date) > thirtyDaysAgo && t.amount < 0
    );

    let weekdayTotal = 0;
    let weekendTotal = 0;
    let weekdayCount = 0;
    let weekendCount = 0;

    recentTxs.forEach(tx => {
      const day = new Date(tx.date).getDay();
      const isWeekend = day === 0 || day === 6;
      
      if (isWeekend) {
        weekendTotal += Math.abs(tx.amount);
        weekendCount++;
      } else {
        weekdayTotal += Math.abs(tx.amount);
        weekdayCount++;
      }
    });

    const avgWeekdaySpend = weekdayCount > 0 ? weekdayTotal / weekdayCount : 0;
    const avgWeekendSpend = weekendCount > 0 ? weekendTotal / weekendCount : 0;

    if (avgWeekendSpend > avgWeekdaySpend * 1.5 && weekendTotal > 100) {
      const percentHigher = ((avgWeekendSpend / avgWeekdaySpend - 1) * 100);
      insights.push({
        id: `weekend_spending_${Date.now()}`,
        type: 'baseline_shift',
        title: 'Weekend spending is high',
        description: `You spend ${percentHigher.toFixed(0)}% more on weekends (£${avgWeekendSpend.toFixed(0)}/day) vs weekdays (£${avgWeekdaySpend.toFixed(0)}/day). Planning weekend activities could help.`,
        amount: (avgWeekendSpend - avgWeekdaySpend) * 8, // 8 weekend days per month
        percentChange: percentHigher,
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  /**
   * Suggest category optimizations
   */
  private optimizeCategories(): Insight[] {
    const insights: Insight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const spending = this.getSpendingByCategory(thirtyDaysAgo, new Date());

    // If groceries + food_drink is very high, suggest meal planning
    const foodTotal = (spending.groceries || 0) + (spending.food_drink || 0);
    if (foodTotal > 400) {
      const takeoutSpending = spending.food_drink || 0;
      const potentialSaving = takeoutSpending * 0.5; // Could save 50% by cooking more

      insights.push({
        id: `optimize_food_${Date.now()}`,
        type: 'support_nudge',
        title: 'High food spending',
        description: `You spent £${foodTotal.toFixed(0)} on food this month (£${takeoutSpending.toFixed(0)} eating out). Cooking more could save you £${potentialSaving.toFixed(0)}/month.`,
        amount: potentialSaving,
        category: 'food_drink',
        severity: 'info',
        createdAt: new Date().toISOString(),
      });
    }

    return insights;
  }

  // Helper methods
  private getSpendingByCategory(from: Date, to: Date): Record<string, number> {
    const result: Record<string, number> = {};
    
    this.transactions
      .filter(t => {
        const date = new Date(t.date);
        return date >= from && date <= to && t.amount < 0;
      })
      .forEach(t => {
        result[t.category] = (result[t.category] || 0) + Math.abs(t.amount);
      });

    return result;
  }

  private getDailySpending(from: Date, to: Date): number[] {
    const dailySpending: Record<string, number> = {};
    
    this.transactions
      .filter(t => {
        const date = new Date(t.date);
        return date >= from && date <= to && t.amount < 0;
      })
      .forEach(t => {
        const dateKey = new Date(t.date).toDateString();
        dailySpending[dateKey] = (dailySpending[dateKey] || 0) + Math.abs(t.amount);
      });

    return Object.values(dailySpending);
  }

  private calculateStdDev(values: number[]): number {
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const squareDiffs = values.map(value => Math.pow(value - avg, 2));
    const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / squareDiffs.length;
    return Math.sqrt(avgSquareDiff);
  }

  private findSmallFrequentPurchases(): { count: number; totalSpent: number } {
    const thirtyDaysAgo = getDaysAgo(30);
    const small = this.transactions.filter(
      t => new Date(t.date) > thirtyDaysAgo && t.amount < 0 && Math.abs(t.amount) < 5
    );

    return {
      count: small.length,
      totalSpent: Math.abs(small.reduce((sum, t) => sum + t.amount, 0)),
    };
  }

  private findSameDayDuplicates(): Transaction[] {
    const byDate: Record<string, Record<string, Transaction[]>> = {};
    
    this.transactions.forEach(t => {
      const dateKey = new Date(t.date).toDateString();
      if (!byDate[dateKey]) byDate[dateKey] = {};
      if (!byDate[dateKey][t.merchantCanonical]) byDate[dateKey][t.merchantCanonical] = [];
      byDate[dateKey][t.merchantCanonical].push(t);
    });

    // Find merchants visited multiple times same day
    for (const date in byDate) {
      for (const merchant in byDate[date]) {
        if (byDate[date][merchant].length > 1) {
          return byDate[date][merchant];
        }
      }
    }

    return [];
  }

  private findExpensiveHabits(): Array<{
    merchant: string;
    category: TransactionCategory;
    potentialSaving: number;
    suggestion: string;
  }> {
    const habits: Array<any> = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const merchantStats = this.groupByMerchant(
      this.transactions.filter(t => new Date(t.date) > thirtyDaysAgo)
    );

    Object.entries(merchantStats).forEach(([merchant, txs]) => {
      const totalSpent = Math.abs(txs.reduce((sum, t) => sum + t.amount, 0));
      const avgTransaction = totalSpent / txs.length;

      // Expensive coffee habit
      if (merchant.toLowerCase().includes('starbucks') && txs.length >= 8) {
        habits.push({
          merchant,
          category: 'food_drink' as TransactionCategory,
          potentialSaving: totalSpent * 0.5,
          suggestion: `You visit ${merchant} ${txs.length} times/month (£${totalSpent.toFixed(0)}). Making coffee at home could save £${(totalSpent * 0.5).toFixed(0)}/month.`,
        });
      }
    });

    return habits;
  }

  private groupByMerchant(txs: Transaction[]): Record<string, Transaction[]> {
    const result: Record<string, Transaction[]> = {};
    txs.forEach(t => {
      if (!result[t.merchant]) result[t.merchant] = [];
      result[t.merchant].push(t);
    });
    return result;
  }

  private calculateMonthlyAverage(txs: Transaction[]): number {
    if (txs.length === 0) return 0;
    
    const oldest = new Date(Math.min(...txs.map(t => new Date(t.date).getTime())));
    const newest = new Date(Math.max(...txs.map(t => new Date(t.date).getTime())));
    const months = Math.max(1, (newest.getTime() - oldest.getTime()) / (30 * 24 * 60 * 60 * 1000));
    
    const total = txs.reduce((sum, t) => sum + t.amount, 0);
    return Math.abs(total / months);
  }

  private getCategoryName(category: string): string {
    const names: Record<string, string> = {
      groceries: 'Groceries',
      food_drink: 'Food & Drink',
      transport: 'Transport',
      subscriptions: 'Subscriptions',
      shopping: 'Shopping',
      bills: 'Bills',
      entertainment: 'Entertainment',
      health: 'Health',
      travel: 'Travel',
      income: 'Income',
      transfer: 'Transfer',
      other: 'Other',
    };
    return names[category] || category;
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }
}

/**
 * Generate Pro insights from transactions
 */
export function generateProInsights(transactions: Transaction[]): Insight[] {
  const generator = new ProInsightsGenerator(transactions);
  return generator.generateAllInsights();
}

export default ProInsightsGenerator;
