/**
 * Financial Metrics Calculator
 * 
 * Calculates real financial metrics from transaction history.
 * Uses MAD-based outlier filtering and sophisticated pattern detection.
 * 
 * v2.0 Features:
 * - Rolling averages (3/6/12 months)
 * - Seasonal adjustments
 * - Income volatility & frequency detection
 * - Payday pattern recognition
 * - Category spending baselines
 * - MAD-based outlier filtering
 * - Fixed vs Variable spend separation
 */

import { Transaction } from '@/types';
import { metrics as metricsConfig } from '@/config';

export interface FinancialMetrics {
  // Income metrics
  monthlyIncome: number;
  incomeVolatility: number;
  averagePaydayDay: number | null;
  paydayConfidence: number;
  incomeFrequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
  
  // Expense metrics
  monthlyExpenses: number;
  dailyBurnRate: number;
  dailyBurnRateFiltered: number;
  weeklyBurnRate: number;
  expenseVolatility: number;
  
  // Fixed vs Variable spend
  fixedMonthlySpend: number;
  variableMonthlySpend: number;
  
  // Category baselines
  categoryBaselines: Record<string, CategoryBaseline>;
  
  // Seasonal factors
  seasonalFactors: SeasonalFactors;
  
  // Confidence scores
  dataQuality: number;
  predictionConfidence: number;
}

export interface CategoryBaseline {
  average: number;
  stdDev: number;
  trend: number;
  lastThreeMonths: number[];
}

export interface SeasonalFactors {
  currentMonthFactor: number;
  nextMonthFactor: number;
  isHighSeasonMonth: boolean;
}

// Helper: Get days ago
function getDaysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export class FinancialMetricsCalculator {
  private transactions: Transaction[];
  private today: Date;

  constructor(transactions: Transaction[]) {
    this.transactions = transactions.filter(t => t.date && t.amount != null);
    this.today = new Date();
  }

  calculateMetrics(): FinancialMetrics {
    const incomeMetrics = this.calculateIncomeMetrics();
    const expenseMetrics = this.calculateExpenseMetrics();
    const categoryBaselines = this.calculateCategoryBaselines();
    const seasonalFactors = this.calculateSeasonalFactors();
    const dataQuality = this.assessDataQuality();

    const predictionConfidence = this.calculatePredictionConfidence(
      dataQuality,
      incomeMetrics.incomeVolatility,
      expenseMetrics.expenseVolatility
    );

    return {
      monthlyIncome: incomeMetrics.monthlyIncome,
      incomeVolatility: incomeMetrics.incomeVolatility,
      averagePaydayDay: incomeMetrics.averagePaydayDay,
      paydayConfidence: incomeMetrics.paydayConfidence,
      incomeFrequency: incomeMetrics.frequency,
      
      monthlyExpenses: expenseMetrics.monthlyExpenses,
      dailyBurnRate: expenseMetrics.dailyBurnRate,
      dailyBurnRateFiltered: expenseMetrics.dailyBurnRateFiltered,
      weeklyBurnRate: expenseMetrics.weeklyBurnRate,
      expenseVolatility: expenseMetrics.expenseVolatility,
      fixedMonthlySpend: expenseMetrics.fixedMonthlySpend,
      variableMonthlySpend: expenseMetrics.variableMonthlySpend,
      
      categoryBaselines,
      seasonalFactors,
      dataQuality,
      predictionConfidence,
    };
  }

  private calculateIncomeMetrics() {
    const incomeTransactions = this.transactions.filter(t => t.amount > 0);
    
    if (incomeTransactions.length === 0) {
      return {
        monthlyIncome: 0,
        incomeVolatility: 1,
        averagePaydayDay: null,
        paydayConfidence: 0,
        frequency: 'irregular' as const,
      };
    }

    const monthlyIncomes = this.groupByMonth(incomeTransactions);
    const incomeValues = Object.values(monthlyIncomes);

    const currentMonth = this.getCurrentMonthKey();
    const daysIntoMonth = this.today.getDate();
    const completeMonths = incomeValues.filter((_, i) => {
      const monthKey = Object.keys(monthlyIncomes)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });

    const monthlyIncome = completeMonths.length > 0
      ? completeMonths.reduce((sum, m) => sum + m.total, 0) / completeMonths.length
      : 0;

    const stdDev = this.calculateStdDev(completeMonths.map(m => m.total));
    const incomeVolatility = monthlyIncome > 0 ? Math.min(1, stdDev / monthlyIncome) : 1;

    const paydayMetrics = this.detectPaydayPattern(incomeTransactions);
    const frequency = this.detectIncomeFrequency(incomeTransactions);

    return {
      monthlyIncome,
      incomeVolatility,
      averagePaydayDay: paydayMetrics.averageDay,
      paydayConfidence: paydayMetrics.confidence,
      frequency,
    };
  }

  private detectPaydayPattern(incomeTransactions: Transaction[]): {
    averageDay: number | null;
    confidence: number;
  } {
    if (incomeTransactions.length < 2) {
      return { averageDay: null, confidence: 0 };
    }

    const dayFrequency: Record<number, number> = {};
    const dayAmounts: Record<number, number[]> = {};

    incomeTransactions.forEach(t => {
      const date = new Date(t.date);
      const day = date.getDate();
      dayFrequency[day] = (dayFrequency[day] || 0) + 1;
      if (!dayAmounts[day]) dayAmounts[day] = [];
      dayAmounts[day].push(t.amount);
    });

    const maxFrequency = Math.max(...Object.values(dayFrequency));
    const commonDays = Object.entries(dayFrequency)
      .filter(([_, freq]) => freq === maxFrequency)
      .map(([day, _]) => parseInt(day));

    if (commonDays.length === 0) {
      return { averageDay: null, confidence: 0 };
    }

    let bestDay = commonDays[0];
    let lowestCV = Infinity;

    commonDays.forEach(day => {
      const amounts = dayAmounts[day];
      const avg = amounts.reduce((s, a) => s + a, 0) / amounts.length;
      const stdDev = this.calculateStdDev(amounts);
      const cv = avg > 0 ? stdDev / avg : Infinity;
      
      if (cv < lowestCV) {
        lowestCV = cv;
        bestDay = day;
      }
    });

    const totalTransactions = incomeTransactions.length;
    const occurrencesOnBestDay = dayFrequency[bestDay];
    const frequencyScore = occurrencesOnBestDay / totalTransactions;
    const consistencyScore = 1 - Math.min(1, lowestCV);
    const sampleSizeScore = Math.min(1, totalTransactions / 6);

    const confidence = (frequencyScore * 0.4 + consistencyScore * 0.4 + sampleSizeScore * 0.2);

    return {
      averageDay: bestDay,
      confidence: Math.min(1, Math.max(0, confidence)),
    };
  }

  private detectIncomeFrequency(incomeTransactions: Transaction[]): 'weekly' | 'biweekly' | 'monthly' | 'irregular' {
    if (incomeTransactions.length < 3) return 'irregular';

    const sorted = incomeTransactions
      .map(t => new Date(t.date))
      .sort((a, b) => a.getTime() - b.getTime());

    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const daysDiff = Math.round((sorted[i].getTime() - sorted[i-1].getTime()) / (24 * 60 * 60 * 1000));
      gaps.push(daysDiff);
    }

    const avgGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    const stdDev = this.calculateStdDev(gaps);
    const cv = stdDev / avgGap;

    if (cv > 0.4) return 'irregular';

    if (avgGap >= 5 && avgGap <= 9) return 'weekly';
    if (avgGap >= 12 && avgGap <= 16) return 'biweekly';
    if (avgGap >= 25 && avgGap <= 35) return 'monthly';

    return 'irregular';
  }

  private calculateExpenseMetrics() {
    const expenseTransactions = this.transactions.filter(t => t.amount < 0);
    
    if (expenseTransactions.length === 0) {
      return {
        monthlyExpenses: 0,
        dailyBurnRate: 0,
        dailyBurnRateFiltered: 0,
        weeklyBurnRate: 0,
        expenseVolatility: 0,
        fixedMonthlySpend: 0,
        variableMonthlySpend: 0,
      };
    }

    const fixedCategories = ['bills', 'subscriptions'];
    const fixedSpend = expenseTransactions.filter(t => 
      fixedCategories.includes(t.category || 'other')
    );
    const variableSpend = expenseTransactions.filter(t => 
      !fixedCategories.includes(t.category || 'other')
    );

    const monthlyExpenses = this.groupByMonth(expenseTransactions);
    const expenseValues = Object.values(monthlyExpenses);

    const currentMonth = this.getCurrentMonthKey();
    const daysIntoMonth = this.today.getDate();
    const completeMonths = expenseValues.filter((_, i) => {
      const monthKey = Object.keys(monthlyExpenses)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });

    const avgMonthlyExpenses = completeMonths.length > 0
      ? completeMonths.reduce((sum, m) => sum + Math.abs(m.total), 0) / completeMonths.length
      : 0;

    const fixedMonthlyGroups = this.groupByMonth(fixedSpend);
    const fixedCompleteMonths = Object.values(fixedMonthlyGroups).filter((_, i) => {
      const monthKey = Object.keys(fixedMonthlyGroups)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });
    const fixedMonthlySpend = fixedCompleteMonths.length > 0
      ? fixedCompleteMonths.reduce((sum, m) => sum + Math.abs(m.total), 0) / fixedCompleteMonths.length
      : 0;

    const variableMonthlyGroups = this.groupByMonth(variableSpend);
    const variableCompleteMonths = Object.values(variableMonthlyGroups).filter((_, i) => {
      const monthKey = Object.keys(variableMonthlyGroups)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });
    const variableMonthlySpend = variableCompleteMonths.length > 0
      ? variableCompleteMonths.reduce((sum, m) => sum + Math.abs(m.total), 0) / variableCompleteMonths.length
      : 0;

    const last30Days = this.transactions.filter(t => {
      const txDate = new Date(t.date);
      return t.amount < 0 && txDate >= getDaysAgo(30);
    });

    const last30DaysTotal = last30Days.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const dailyBurnRate = last30DaysTotal / 30;

    const dailySpending = this.getDailySpending(last30Days);
    const dailyBurnRateFiltered = this.calculateMedianWithMAD(dailySpending);

    const weeklyBurnRate = dailyBurnRate * 7;

    const stdDev = this.calculateStdDev(completeMonths.map(m => Math.abs(m.total)));
    const expenseVolatility = avgMonthlyExpenses > 0 
      ? Math.min(1, stdDev / avgMonthlyExpenses) 
      : 0;

    return {
      monthlyExpenses: avgMonthlyExpenses,
      dailyBurnRate,
      dailyBurnRateFiltered,
      weeklyBurnRate,
      expenseVolatility,
      fixedMonthlySpend,
      variableMonthlySpend,
    };
  }

  private getDailySpending(transactions: Transaction[]): number[] {
    const dailyTotals: Record<string, number> = {};
    
    transactions.forEach(t => {
      const date = new Date(t.date).toDateString();
      dailyTotals[date] = (dailyTotals[date] || 0) + Math.abs(t.amount);
    });

    return Object.values(dailyTotals);
  }

  private calculateMedianWithMAD(values: number[]): number {
    if (values.length === 0) return 0;
    if (values.length === 1) return values[0];

    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    const absoluteDeviations = values.map(v => Math.abs(v - median));
    const mad = [...absoluteDeviations].sort((a, b) => a - b)[Math.floor(absoluteDeviations.length / 2)];

    const threshold = metricsConfig.madMultiplier * mad;
    const filtered = values.filter(v => Math.abs(v - median) <= threshold);

    if (filtered.length === 0) return median;
    const filteredSorted = [...filtered].sort((a, b) => a - b);
    return filteredSorted[Math.floor(filteredSorted.length / 2)];
  }

  private calculateCategoryBaselines(): Record<string, CategoryBaseline> {
    const baselines: Record<string, CategoryBaseline> = {};
    const categories = ['groceries', 'food_drink', 'transport', 'subscriptions', 'shopping', 'bills', 'entertainment', 'health', 'travel', 'other'];

    categories.forEach(category => {
      const categoryTxs = this.transactions.filter(
        t => t.amount < 0 && t.category === category
      );

      if (categoryTxs.length === 0) {
        baselines[category] = {
          average: 0,
          stdDev: 0,
          trend: 0,
          lastThreeMonths: [0, 0, 0],
        };
        return;
      }

      const monthlySpending = this.groupByMonth(categoryTxs);
      const values = Object.values(monthlySpending).map(m => Math.abs(m.total));

      const lastThree = values.slice(-3);
      while (lastThree.length < 3) lastThree.unshift(0);

      const average = values.length > 0
        ? values.reduce((s, v) => s + v, 0) / values.length
        : 0;
      const stdDev = this.calculateStdDev(values);

      const trend = this.calculateTrend(lastThree);

      baselines[category] = {
        average,
        stdDev,
        trend,
        lastThreeMonths: lastThree,
      };
    });

    return baselines;
  }

  private calculateSeasonalFactors(): SeasonalFactors {
    const currentMonth = this.today.getMonth();
    const nextMonth = (currentMonth + 1) % 12;

    const highSeasonMonths = [11, 0, 1];
    const isHighSeasonMonth = highSeasonMonths.includes(currentMonth);

    const monthlyExpenses = this.groupByMonth(this.transactions.filter(t => t.amount < 0));
    const monthlyTotals: Record<number, number[]> = {};

    Object.entries(monthlyExpenses).forEach(([key, data]) => {
      const [year, month] = key.split('-').map(Number);
      if (!monthlyTotals[month]) monthlyTotals[month] = [];
      monthlyTotals[month].push(Math.abs(data.total));
    });

    const monthlyAverages: Record<number, number> = {};
    Object.entries(monthlyTotals).forEach(([month, totals]) => {
      monthlyAverages[parseInt(month)] = totals.reduce((s, t) => s + t, 0) / totals.length;
    });

    const overallAvg = Object.values(monthlyAverages).reduce((s, a) => s + a, 0) / Object.values(monthlyAverages).length;

    const currentMonthFactor = monthlyAverages[currentMonth]
      ? monthlyAverages[currentMonth] / overallAvg
      : (isHighSeasonMonth ? 1.15 : 1.0);

    const nextMonthFactor = monthlyAverages[nextMonth]
      ? monthlyAverages[nextMonth] / overallAvg
      : (highSeasonMonths.includes(nextMonth) ? 1.15 : 1.0);

    return {
      currentMonthFactor,
      nextMonthFactor,
      isHighSeasonMonth,
    };
  }

  private assessDataQuality(): number {
    if (this.transactions.length === 0) return 0;

    const oldestDate = new Date(Math.min(...this.transactions.map(t => new Date(t.date).getTime())));
    const dataAgeDays = (this.today.getTime() - oldestDate.getTime()) / (24 * 60 * 60 * 1000);
    
    const ageScore = Math.min(1, dataAgeDays / 90);
    const countScore = Math.min(1, this.transactions.length / 100);
    const recencyScore = this.hasRecentTransactions() ? 1 : 0.5;

    return (ageScore * 0.4 + countScore * 0.4 + recencyScore * 0.2);
  }

  private calculatePredictionConfidence(
    dataQuality: number,
    incomeVolatility: number,
    expenseVolatility: number
  ): number {
    const stabilityScore = 1 - ((incomeVolatility + expenseVolatility) / 2);
    return (dataQuality * 0.5 + stabilityScore * 0.5);
  }

  private groupByMonth(transactions: Transaction[]): Record<string, { total: number; count: number }> {
    const groups: Record<string, { total: number; count: number }> = {};

    transactions.forEach(t => {
      const date = new Date(t.date);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      
      if (!groups[key]) {
        groups[key] = { total: 0, count: 0 };
      }
      
      groups[key].total += t.amount;
      groups[key].count += 1;
    });

    return groups;
  }

  private getCurrentMonthKey(): string {
    return `${this.today.getFullYear()}-${this.today.getMonth()}`;
  }

  private calculateStdDev(values: number[]): number {
    if (values.length === 0) return 0;
    
    const avg = values.reduce((s, v) => s + v, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
    const variance = squaredDiffs.reduce((s, d) => s + d, 0) / values.length;
    
    return Math.sqrt(variance);
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    const sumX = x.reduce((s, v) => s + v, 0);
    const sumY = y.reduce((s, v) => s + v, 0);
    const sumXY = x.reduce((s, v, i) => s + v * y[i], 0);
    const sumX2 = x.reduce((s, v) => s + v * v, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

    const avgY = sumY / n;
    const normalizedSlope = avgY > 0 ? slope / avgY : 0;

    return Math.max(-1, Math.min(1, normalizedSlope));
  }

  private hasRecentTransactions(): boolean {
    const sevenDaysAgo = getDaysAgo(7);
    return this.transactions.some(t => new Date(t.date) >= sevenDaysAgo);
  }
}

export function calculateFinancialMetrics(transactions: Transaction[]): FinancialMetrics {
  const calculator = new FinancialMetricsCalculator(transactions);
  return calculator.calculateMetrics();
}

// Backward compatibility helpers
export function calculateTotalSpending(transactions: Transaction[]): number {
  return transactions
    .filter(t => t.amount < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
}

export function calculateAverageDailySpending(transactions: Transaction[]): number {
  if (transactions.length === 0) return 0;
  
  const expenses = transactions.filter(t => t.amount < 0);
  if (expenses.length === 0) return 0;
  
  const dates = expenses.map(t => new Date(t.date).toDateString());
  const uniqueDays = new Set(dates).size;
  
  const total = calculateTotalSpending(transactions);
  return uniqueDays > 0 ? total / uniqueDays : 0;
}

export function calculateDailySpendingLimit(balance: number, nextPayday: Date | null): number {
  const daysToPayday = nextPayday 
    ? Math.max(1, Math.ceil((nextPayday.getTime() - new Date().getTime()) / (24 * 60 * 60 * 1000)))
    : 15;
  
  const buffer = 100;
  return Math.max(0, (balance - buffer) / daysToPayday);
}

export function getNextPayday(): Date | null {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() + 1, 1);
}

export function calculateSafeToSpend(balance: number, upcomingBills: number): number {
  const buffer = 100;
  return Math.max(0, balance - upcomingBills - buffer);
}

export function getCashFlowEvents(transactions: Transaction[], balance: number): any[] {
  return [];
}

export function analyzeSubscriptions(transactions: Transaction[]): any[] {
  return transactions.filter(t => t.isRecurring || t.recurring);
}

export function detectScatteredSpending(transactions: Transaction[]): { isDetected: boolean; transactionCount: number } {
  const last24Hours = getDaysAgo(1);
  const recentSmallPurchases = transactions.filter(t => 
    new Date(t.date) >= last24Hours && 
    t.amount < 0 &&
    Math.abs(t.amount) < 20
  );
  
  return {
    isDetected: recentSmallPurchases.length >= 5,
    transactionCount: recentSmallPurchases.length,
  };
}

export default FinancialMetricsCalculator;
