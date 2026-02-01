/**
 * Financial Metrics Calculator
 * 
 * Calculates real financial metrics from transaction history
 * No more mocked estimates - everything from actual data
 * 
 * Features:
 * - Rolling averages (3/6/12 months)
 * - Seasonal adjustments
 * - Income volatility detection
 * - Expense trend analysis
 * - Payday pattern recognition with confidence scoring
 * - Category spending baselines
 */

import { Transaction } from '@/types';
import { getDaysAgo, getCurrentMonthRange } from '@/utils/date';
import { metrics as metricsConfig } from '@/config';

export interface FinancialMetrics {
  // Income metrics
  monthlyIncome: number;
  incomeVolatility: number; // 0-1, higher = more volatile
  averagePaydayDay: number | null; // Day of month
  paydayConfidence: number; // 0-1
  incomeFrequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
  
  // Expense metrics
  monthlyExpenses: number;
  dailyBurnRate: number;
  dailyBurnRateFiltered: number; // MAD-filtered, no outliers
  weeklyBurnRate: number;
  expenseVolatility: number; // 0-1
  
  // Fixed vs Variable spend separation
  fixedMonthlySpend: number;   // Recurring bills/subscriptions
  variableMonthlySpend: number; // Discretionary spending
  
  // Category baselines (for overspend detection)
  categoryBaselines: Record<string, CategoryBaseline>;
  
  // Seasonal adjustments
  seasonalFactors: SeasonalFactors;
  
  // Confidence scores
  dataQuality: number; // 0-1, based on transaction count & age
  predictionConfidence: number; // 0-1, overall confidence
}

export interface CategoryBaseline {
  average: number; // Monthly average
  stdDev: number; // Standard deviation
  trend: number; // -1 to 1 (decreasing to increasing)
  lastThreeMonths: number[];
}

export interface SeasonalFactors {
  currentMonthFactor: number; // Multiplier for current month
  nextMonthFactor: number;
  isHighSeasonMonth: boolean; // Dec, Jan (holidays, bills)
}

export interface IncomeEvent {
  date: Date;
  amount: number;
  dayOfMonth: number;
  source?: string;
}

export class FinancialMetricsCalculator {
  private transactions: Transaction[];
  private today: Date;

  constructor(transactions: Transaction[]) {
    this.transactions = transactions.filter(t => t.date && t.amount);
    this.today = new Date();
  }

  /**
   * Calculate all financial metrics
   */
  calculateMetrics(): FinancialMetrics {
    const incomeMetrics = this.calculateIncomeMetrics();
    const expenseMetrics = this.calculateExpenseMetrics();
    const categoryBaselines = this.calculateCategoryBaselines();
    const seasonalFactors = this.calculateSeasonalFactors();
    const dataQuality = this.assessDataQuality();

    // Overall prediction confidence based on data quality and volatility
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

  /**
   * Calculate income metrics with volatility and frequency detection
   */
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

    // Group income by month
    const monthlyIncomes = this.groupByMonth(incomeTransactions);
    const incomeValues = Object.values(monthlyIncomes);

    // Calculate average (exclude current partial month if < 15 days)
    const currentMonth = this.getCurrentMonthKey();
    const daysIntoMonth = this.today.getDate();
    const completeMonths = incomeValues.filter((_, i) => {
      const monthKey = Object.keys(monthlyIncomes)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });

    const monthlyIncome = completeMonths.length > 0
      ? completeMonths.reduce((sum, m) => sum + m.total, 0) / completeMonths.length
      : 0;

    // Calculate volatility (coefficient of variation)
    const stdDev = this.calculateStdDev(completeMonths.map(m => m.total));
    const incomeVolatility = monthlyIncome > 0 ? Math.min(1, stdDev / monthlyIncome) : 1;

    // Detect payday pattern
    const paydayMetrics = this.detectPaydayPattern(incomeTransactions);

    // Detect frequency
    const frequency = this.detectIncomeFrequency(incomeTransactions);

    return {
      monthlyIncome,
      incomeVolatility,
      averagePaydayDay: paydayMetrics.averageDay,
      paydayConfidence: paydayMetrics.confidence,
      frequency,
    };
  }

  /**
   * Sophisticated payday pattern detection with confidence scoring
   */
  private detectPaydayPattern(incomeTransactions: Transaction[]): {
    averageDay: number | null;
    confidence: number;
  } {
    if (incomeTransactions.length < 2) {
      return { averageDay: null, confidence: 0 };
    }

    // Group by day of month
    const dayFrequency: Record<number, number> = {};
    const dayAmounts: Record<number, number[]> = {};

    incomeTransactions.forEach(t => {
      const date = new Date(t.date);
      const day = date.getDate();
      dayFrequency[day] = (dayFrequency[day] || 0) + 1;
      if (!dayAmounts[day]) dayAmounts[day] = [];
      dayAmounts[day].push(t.amount);
    });

    // Find most common day(s)
    const maxFrequency = Math.max(...Object.values(dayFrequency));
    const commonDays = Object.entries(dayFrequency)
      .filter(([_, freq]) => freq === maxFrequency)
      .map(([day, _]) => parseInt(day));

    if (commonDays.length === 0) {
      return { averageDay: null, confidence: 0 };
    }

    // If multiple common days, choose the one with most consistent amounts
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

    // Calculate confidence
    const totalTransactions = incomeTransactions.length;
    const occurrencesOnBestDay = dayFrequency[bestDay];
    const frequencyScore = occurrencesOnBestDay / totalTransactions;
    const consistencyScore = 1 - Math.min(1, lowestCV);
    const sampleSizeScore = Math.min(1, totalTransactions / 6); // Confident with 6+ transactions

    const confidence = (frequencyScore * 0.4 + consistencyScore * 0.4 + sampleSizeScore * 0.2);

    return {
      averageDay: bestDay,
      confidence: Math.min(1, Math.max(0, confidence)),
    };
  }

  /**
   * Detect income frequency (weekly, biweekly, monthly, irregular)
   */
  private detectIncomeFrequency(incomeTransactions: Transaction[]): 'weekly' | 'biweekly' | 'monthly' | 'irregular' {
    if (incomeTransactions.length < 3) return 'irregular';

    // Sort by date
    const sorted = incomeTransactions
      .map(t => new Date(t.date))
      .sort((a, b) => a.getTime() - b.getTime());

    // Calculate gaps between income events
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const daysDiff = Math.round((sorted[i].getTime() - sorted[i-1].getTime()) / (24 * 60 * 60 * 1000));
      gaps.push(daysDiff);
    }

    const avgGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    const stdDev = this.calculateStdDev(gaps);
    const cv = stdDev / avgGap; // Coefficient of variation

    // High variation = irregular
    if (cv > 0.4) return 'irregular';

    // Categorize by average gap
    if (avgGap >= 5 && avgGap <= 9) return 'weekly';
    if (avgGap >= 12 && avgGap <= 16) return 'biweekly';
    if (avgGap >= 25 && avgGap <= 35) return 'monthly';

    return 'irregular';
  }

  /**
   * Calculate expense metrics with MAD-based outlier filtering and fixed/variable separation
   */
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

    // Separate fixed (recurring) vs variable (discretionary) spend
    const fixedCategories = ['bills', 'subscriptions'];
    const fixedSpend = expenseTransactions.filter(t => 
      fixedCategories.includes(t.category || 'other')
    );
    const variableSpend = expenseTransactions.filter(t => 
      !fixedCategories.includes(t.category || 'other')
    );

    // Group by month
    const monthlyExpenses = this.groupByMonth(expenseTransactions);
    const expenseValues = Object.values(monthlyExpenses);

    // Calculate average (exclude current partial month if < 15 days)
    const currentMonth = this.getCurrentMonthKey();
    const daysIntoMonth = this.today.getDate();
    const completeMonths = expenseValues.filter((_, i) => {
      const monthKey = Object.keys(monthlyExpenses)[i];
      return monthKey !== currentMonth || daysIntoMonth >= 15;
    });

    const avgMonthlyExpenses = completeMonths.length > 0
      ? completeMonths.reduce((sum, m) => sum + Math.abs(m.total), 0) / completeMonths.length
      : 0;

    // Calculate fixed and variable monthly averages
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

    // Calculate daily burn rates (last 30 days)
    const last30Days = this.transactions.filter(t => {
      const txDate = new Date(t.date);
      return t.amount < 0 && txDate >= getDaysAgo(30);
    });

    // Standard daily burn rate (simple average)
    const last30DaysTotal = last30Days.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const dailyBurnRate = last30DaysTotal / 30;

    // MAD-filtered daily burn rate (outlier-resistant)
    const dailySpending = this.getDailySpending(last30Days);
    const dailyBurnRateFiltered = this.calculateMedianWithMAD(dailySpending);

    const weeklyBurnRate = dailyBurnRate * 7;

    // Calculate volatility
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

  /**
   * Get daily spending amounts (for MAD filtering)
   */
  private getDailySpending(transactions: Transaction[]): number[] {
    const dailyTotals: Record<string, number> = {};
    
    transactions.forEach(t => {
      const date = new Date(t.date).toDateString();
      dailyTotals[date] = (dailyTotals[date] || 0) + Math.abs(t.amount);
    });

    return Object.values(dailyTotals);
  }

  /**
   * Calculate median with MAD-based outlier filtering
   * 
   * Uses Median Absolute Deviation (MAD) instead of mean/std
   * More robust to outliers than standard deviation
   */
  private calculateMedianWithMAD(values: number[]): number {
    if (values.length === 0) return 0;
    if (values.length === 1) return values[0];

    // Calculate median
    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    // Calculate MAD (Median Absolute Deviation)
    const absoluteDeviations = values.map(v => Math.abs(v - median));
    const mad = [...absoluteDeviations].sort((a, b) => a - b)[Math.floor(absoluteDeviations.length / 2)];

    // Filter outliers (values beyond 3 × MAD)
    const threshold = metricsConfig.madMultiplier * mad;
    const filtered = values.filter(v => Math.abs(v - median) <= threshold);

    // Return median of filtered values
    if (filtered.length === 0) return median;
    const filteredSorted = [...filtered].sort((a, b) => a - b);
    return filteredSorted[Math.floor(filteredSorted.length / 2)];
  }

  /**
   * Calculate category spending baselines for overspend detection
   */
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

      // Group by month
      const monthlySpending = this.groupByMonth(categoryTxs);
      const values = Object.values(monthlySpending).map(m => Math.abs(m.total));

      // Get last 3 months
      const lastThree = values.slice(-3);
      while (lastThree.length < 3) lastThree.unshift(0);

      // Calculate average and std dev
      const average = values.length > 0
        ? values.reduce((s, v) => s + v, 0) / values.length
        : 0;
      const stdDev = this.calculateStdDev(values);

      // Calculate trend (simple linear regression)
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

  /**
   * Calculate seasonal adjustment factors
   */
  private calculateSeasonalFactors(): SeasonalFactors {
    const currentMonth = this.today.getMonth(); // 0-11
    const nextMonth = (currentMonth + 1) % 12;

    // High-spend months: December (11), January (0), February (1)
    const highSeasonMonths = [11, 0, 1];
    const isHighSeasonMonth = highSeasonMonths.includes(currentMonth);

    // Calculate historical monthly factors (if enough data)
    const monthlyExpenses = this.groupByMonth(this.transactions.filter(t => t.amount < 0));
    const monthlyTotals: Record<number, number[]> = {};

    Object.entries(monthlyExpenses).forEach(([key, data]) => {
      const [year, month] = key.split('-').map(Number);
      if (!monthlyTotals[month]) monthlyTotals[month] = [];
      monthlyTotals[month].push(Math.abs(data.total));
    });

    // Calculate average for each month
    const monthlyAverages: Record<number, number> = {};
    Object.entries(monthlyTotals).forEach(([month, totals]) => {
      monthlyAverages[parseInt(month)] = totals.reduce((s, t) => s + t, 0) / totals.length;
    });

    // Overall average
    const overallAvg = Object.values(monthlyAverages).reduce((s, a) => s + a, 0) / Object.values(monthlyAverages).length;

    // Calculate factors (ratio to overall average)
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

  /**
   * Assess data quality based on transaction count and age
   */
  private assessDataQuality(): number {
    if (this.transactions.length === 0) return 0;

    // Age of oldest transaction
    const oldestDate = new Date(Math.min(...this.transactions.map(t => new Date(t.date).getTime())));
    const dataAgeDays = (this.today.getTime() - oldestDate.getTime()) / (24 * 60 * 60 * 1000);
    
    // Scoring factors
    const ageScore = Math.min(1, dataAgeDays / 90); // Full score at 90 days
    const countScore = Math.min(1, this.transactions.length / 100); // Full score at 100 transactions
    const recencyScore = this.hasRecentTransactions() ? 1 : 0.5; // Penalize if no recent data

    return (ageScore * 0.4 + countScore * 0.4 + recencyScore * 0.2);
  }

  /**
   * Calculate overall prediction confidence
   */
  private calculatePredictionConfidence(
    dataQuality: number,
    incomeVolatility: number,
    expenseVolatility: number
  ): number {
    const stabilityScore = 1 - ((incomeVolatility + expenseVolatility) / 2);
    return (dataQuality * 0.5 + stabilityScore * 0.5);
  }

  // Helper methods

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

    // Simple linear regression
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    const sumX = x.reduce((s, v) => s + v, 0);
    const sumY = y.reduce((s, v) => s + v, 0);
    const sumXY = x.reduce((s, v, i) => s + v * y[i], 0);
    const sumX2 = x.reduce((s, v) => s + v * v, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

    // Normalize to -1 to 1
    const avgY = sumY / n;
    const normalizedSlope = avgY > 0 ? slope / avgY : 0;

    return Math.max(-1, Math.min(1, normalizedSlope));
  }

  private hasRecentTransactions(): boolean {
    const sevenDaysAgo = getDaysAgo(7);
    return this.transactions.some(t => new Date(t.date) >= sevenDaysAgo);
  }
}

/**
 * Calculate financial metrics from transactions
 */
export function calculateFinancialMetrics(transactions: Transaction[]): FinancialMetrics {
  const calculator = new FinancialMetricsCalculator(transactions);
  return calculator.calculateMetrics();
}

export default FinancialMetricsCalculator;
