/**
 * Tally Foresights Engine - v2.0 Complete
 * 
 * 8 Forward-looking financial predictions:
 * 
 * FREE (2 foresights):
 * F1: Tight Cash Window - Balance dropping soon
 * F2: Large Bill Impact - Big upcoming payment
 * 
 * PRO (6 foresights):
 * F3: Subscription Creep - Rising recurring costs
 * F4: Category Overspend - Spending above baseline
 * F5: Income Disruption - Expected income not received
 * F6: Runway Exhaustion - Money running out
 * F7: Burn Rate Increase - Spending accelerating
 * F8: Financial Stress - Multiple risk signals
 */

import { Transaction, Foresight, Insight } from '@/types';
import { getDaysAgo, getDaysAhead } from '@/utils/date';
import { formatCurrency } from '@/utils/currency';
import { calculateFinancialMetrics, FinancialMetrics } from './financialMetrics';
import { foresights as foresightsConfig } from '@/config';

export type ForesightType =
  | 'tight_cash_window'
  | 'large_bill_impact'
  | 'subscription_creep'
  | 'category_overspend'
  | 'income_disruption'
  | 'runway_exhaustion'
  | 'burn_rate_increase'
  | 'financial_stress';

export interface ForesightEngineInput {
  currentBalance: number;
  transactions: Transaction[];
  metrics?: FinancialMetrics;
}

interface RecurringCharge {
  id: string;
  name: string;
  amount: number;
  nextExpectedDate: string;
  category: string;
}

export class ForesightsEngine {
  private input: ForesightEngineInput;
  private foresights: Foresight[] = [];
  private metrics: FinancialMetrics;

  constructor(input: ForesightEngineInput) {
    this.input = input;
    this.metrics = input.metrics || calculateFinancialMetrics(input.transactions);
  }

  /**
   * Generate all foresights and return prioritized list
   */
  generateForesights(isPro: boolean = false): Foresight[] {
    this.foresights = [];

    // F1: Tight Cash Window (FREE)
    this.foresights.push(...this.detectTightCashWindow());

    // F2: Large Bill Impact (FREE)
    this.foresights.push(...this.detectLargeBillImpact());

    if (isPro) {
      // F3: Subscription Creep (PRO)
      this.foresights.push(...this.detectSubscriptionCreep());

      // F4: Category Overspend (PRO)
      this.foresights.push(...this.detectCategoryOverspend());

      // F5: Income Disruption (PRO)
      this.foresights.push(...this.detectIncomeDisruption());

      // F6: Runway Exhaustion (PRO)
      this.foresights.push(...this.detectRunwayExhaustion());

      // F7: Burn Rate Increase (PRO)
      this.foresights.push(...this.detectBurnRateIncrease());

      // F8: Financial Stress (PRO)
      this.foresights.push(...this.detectFinancialStress());
    }

    // Sort by priority
    const prioritized = this.prioritizeForesights(this.foresights);
    
    // Apply confidence gating
    return this.applyConfidenceGating(prioritized);
  }

  /**
   * F1: Tight Cash Window
   * Warn when balance will drop below threshold in next 14 days
   */
  private detectTightCashWindow(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Simulate cash flow for next 14 days
    let runningBalance = this.input.currentBalance;
    const dailyBurn = this.metrics.dailyBurnRateFiltered;
    
    for (let day = 1; day <= 14; day++) {
      runningBalance -= dailyBurn;
      
      if (runningBalance < 50 && runningBalance > 0) {
        const targetDate = getDaysAhead(day);
        
        foresights.push({
          id: `foresight_tight_cash_${day}`,
          type: 'forecast',
          foresightType: 'tight_cash_window',
          title: day <= 3 ? 'Tight cash in next few days' : 'Low balance ahead',
          description: `Your balance may drop to ${formatCurrency(runningBalance)} in ${day} days`,
          timeframe: `${day} days`,
          impact: day <= 3 ? 'high' : day <= 7 ? 'medium' : 'low',
          confidence: this.metrics.predictionConfidence * 0.9,
          predictedDate: targetDate.toISOString(),
          severity: day <= 3 ? 'alert' : 'warning',
          recommendedActions: [
            'Reduce discretionary spending',
            'Check for upcoming income',
          ],
          createdAt: new Date().toISOString(),
        });
        
        break; // Only show first occurrence
      }
    }
    
    return foresights;
  }

  /**
   * F2: Large Bill Impact
   * Alert about upcoming large transactions
   */
  private detectLargeBillImpact(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Find recurring charges in next 30 days
    const recurringTxs = this.input.transactions.filter(t => 
      t.isRecurring || t.recurring
    );
    
    // Group by category and find large ones
    const largeBills = recurringTxs.filter(t => 
      Math.abs(t.amount) > 100
    );
    
    if (largeBills.length > 0) {
      const totalImpact = largeBills.reduce((sum, t) => sum + Math.abs(t.amount), 0);
      const balanceAfter = this.input.currentBalance - totalImpact;
      
      foresights.push({
        id: 'foresight_large_bill_impact',
        type: 'forecast',
        foresightType: 'large_bill_impact',
        title: 'Large bills coming up',
        description: `${largeBills.length} large bills totaling ${formatCurrency(totalImpact)} due soon`,
        timeframe: 'Next 30 days',
        impact: balanceAfter < 200 ? 'high' : 'medium',
        confidence: 0.85,
        severity: balanceAfter < 100 ? 'alert' : 'warning',
        recommendedActions: [
          'Review upcoming bills',
          'Plan for expenses',
        ],
        createdAt: new Date().toISOString(),
      });
    }
    
    return foresights;
  }

  /**
   * F3: Subscription Creep (PRO)
   * Detect rising recurring charges
   */
  private detectSubscriptionCreep(): Foresight[] {
    const foresights: Foresight[] = [];
    
    const subscriptions = this.input.transactions.filter(t => 
      (t.isRecurring || t.recurring) && t.category === 'subscriptions'
    );
    
    if (subscriptions.length < 3) return foresights;
    
    // Calculate current vs 3 months ago
    const last30Days = getDaysAgo(30);
    const threeMonthsAgo = getDaysAgo(90);
    
    const recentSubs = subscriptions.filter(t => new Date(t.date) >= last30Days);
    const oldSubs = subscriptions.filter(t => {
      const date = new Date(t.date);
      return date >= threeMonthsAgo && date < last30Days;
    });
    
    const recentTotal = recentSubs.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const oldTotal = oldSubs.reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    if (recentTotal > oldTotal * 1.15) {
      const increase = recentTotal - oldTotal;
      
      foresights.push({
        id: 'foresight_subscription_creep',
        type: 'pattern',
        foresightType: 'subscription_creep',
        title: 'Subscriptions increasing',
        description: `Your recurring costs rose by ${formatCurrency(increase)} (${Math.round((increase / oldTotal) * 100)}%)`,
        timeframe: 'Last 3 months',
        impact: 'medium',
        confidence: 0.75,
        severity: 'info',
        recommendedActions: [
          'Review active subscriptions',
          'Cancel unused services',
        ],
        createdAt: new Date().toISOString(),
      });
    }
    
    return foresights;
  }

  /**
   * F4: Category Overspend (PRO)
   * Detect spending above baseline in specific categories
   */
  private detectCategoryOverspend(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Get current month spending by category
    const currentMonth = new Date();
    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    
    const thisMonthTxs = this.input.transactions.filter(t => 
      new Date(t.date) >= monthStart && t.amount < 0
    );
    
    // Group by category
    const categorySpending: Record<string, number> = {};
    thisMonthTxs.forEach(t => {
      const cat = t.category || 'other';
      categorySpending[cat] = (categorySpending[cat] || 0) + Math.abs(t.amount);
    });
    
    // Compare to baselines
    Object.entries(categorySpending).forEach(([category, spending]) => {
      const baseline = this.metrics.categoryBaselines[category];
      if (!baseline || baseline.average === 0) return;
      
      // Check if 1.5× above average (with seasonal adjustment)
      const seasonalAdjusted = baseline.average * this.metrics.seasonalFactors.currentMonthFactor;
      const threshold = seasonalAdjusted * 1.5;
      
      if (spending > threshold) {
        const overspend = spending - seasonalAdjusted;
        
        foresights.push({
          id: `foresight_overspend_${category}`,
          type: 'pattern',
          foresightType: 'category_overspend',
          title: `${this.getCategoryName(category)} spending high`,
          description: `You've spent ${formatCurrency(spending)} this month, ${formatCurrency(overspend)} above your usual`,
          timeframe: 'This month',
          impact: overspend > 100 ? 'medium' : 'low',
          confidence: this.metrics.predictionConfidence * 0.8,
          severity: 'info',
          recommendedActions: [
            `Review ${category} spending`,
            'Look for ways to reduce',
          ],
          createdAt: new Date().toISOString(),
        });
      }
    });
    
    return foresights;
  }

  /**
   * F5: Income Disruption (PRO)
   * Detect when expected income hasn't arrived
   */
  private detectIncomeDisruption(): Foresight[] {
    const foresights: Foresight[] = [];
    
    if (!this.metrics.averagePaydayDay || this.metrics.paydayConfidence < 0.6) {
      return foresights; // Not confident enough in payday pattern
    }
    
    const today = new Date();
    const currentDay = today.getDate();
    const payday = this.metrics.averagePaydayDay;
    
    // Check if we're past payday
    if (currentDay > payday + 2) {
      // Check if income was received
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const incomeThisMonth = this.input.transactions.filter(t => 
        new Date(t.date) >= monthStart && t.amount > 0
      );
      
      if (incomeThisMonth.length === 0) {
        const daysLate = currentDay - payday;
        
        foresights.push({
          id: 'foresight_income_disruption',
          type: 'alert',
          foresightType: 'income_disruption',
          title: 'Expected income not received',
          description: `Your usual income (around day ${payday}) hasn't arrived yet (${daysLate} days late)`,
          timeframe: 'This month',
          impact: 'high',
          confidence: this.metrics.paydayConfidence * 0.8,
          severity: 'alert',
          recommendedActions: [
            'Check with employer/client',
            'Review bank connection',
            'Plan for delayed income',
          ],
          createdAt: new Date().toISOString(),
        });
      }
    }
    
    return foresights;
  }

  /**
   * F6: Runway Exhaustion (PRO)
   * Predict when money will run out
   */
  private detectRunwayExhaustion(): Foresight[] {
    const foresights: Foresight[] = [];
    
    const avgDailySpend = this.metrics.dailyBurnRateFiltered;
    if (avgDailySpend === 0) return foresights;

    // Calculate weighted burn rate (fixed + variable)
    const fixedDaily = this.metrics.fixedMonthlySpend / 30;
    const variableDaily = this.metrics.variableMonthlySpend / 30;
    const weightedDailySpend = (
      fixedDaily * 0.7 +
      variableDaily * 0.3
    );

    const runwayDays = Math.floor(this.input.currentBalance / Math.max(avgDailySpend, weightedDailySpend));

    if (runwayDays < 30 && runwayDays > 0) {
      const exhaustionDate = getDaysAhead(runwayDays);
      
      foresights.push({
        id: 'foresight_runway_exhaustion',
        type: 'forecast',
        foresightType: 'runway_exhaustion',
        title: runwayDays < 7 ? 'Low runway warning' : 'Runway below 30 days',
        description: `At current spending, your balance runs out in ${runwayDays} days (around ${exhaustionDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })})`,
        timeframe: `${runwayDays} days`,
        impact: runwayDays < 7 ? 'high' : runwayDays < 14 ? 'medium' : 'low',
        confidence: this.metrics.predictionConfidence,
        predictedDate: exhaustionDate.toISOString(),
        severity: runwayDays < 7 ? 'alert' : 'warning',
        recommendedActions: [
          'Reduce daily spending',
          'Plan for upcoming income',
          runwayDays < 7 ? 'Consider emergency fund' : '',
        ].filter(Boolean),
        createdAt: new Date().toISOString(),
      });
    }

    return foresights;
  }

  /**
   * F7: Burn Rate Increase (PRO)
   * Detect accelerating spending
   */
  private detectBurnRateIncrease(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Compare last 14 days vs previous 14 days
    const last14Days = this.input.transactions.filter(t => 
      new Date(t.date) >= getDaysAgo(14) && t.amount < 0
    );
    
    const previous14Days = this.input.transactions.filter(t => {
      const date = new Date(t.date);
      return date >= getDaysAgo(28) && date < getDaysAgo(14) && t.amount < 0;
    });
    
    if (previous14Days.length === 0) return foresights;
    
    const recentBurn = last14Days.reduce((sum, t) => sum + Math.abs(t.amount), 0) / 14;
    const previousBurn = previous14Days.reduce((sum, t) => sum + Math.abs(t.amount), 0) / 14;
    
    if (recentBurn > previousBurn * 1.25) {
      const increase = recentBurn - previousBurn;
      const percentIncrease = Math.round((increase / previousBurn) * 100);
      
      foresights.push({
        id: 'foresight_burn_rate_increase',
        type: 'pattern',
        foresightType: 'burn_rate_increase',
        title: 'Spending accelerating',
        description: `Your daily spending rose by ${percentIncrease}% (${formatCurrency(increase)}/day)`,
        timeframe: 'Last 14 days',
        impact: percentIncrease > 50 ? 'high' : 'medium',
        confidence: 0.75,
        severity: 'warning',
        recommendedActions: [
          'Review recent transactions',
          'Identify spending triggers',
        ],
        createdAt: new Date().toISOString(),
      });
    }
    
    return foresights;
  }

  /**
   * F8: Financial Stress (PRO)
   * Detect multiple risk signals combining
   */
  private detectFinancialStress(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Count stress signals
    let stressScore = 0;
    const signals: string[] = [];
    
    // Low balance
    if (this.input.currentBalance < 200) {
      stressScore += 3;
      signals.push('Low balance');
    }
    
    // High expense volatility
    if (this.metrics.expenseVolatility > 0.4) {
      stressScore += 2;
      signals.push('Unpredictable spending');
    }
    
    // High income volatility
    if (this.metrics.incomeVolatility > 0.3) {
      stressScore += 2;
      signals.push('Irregular income');
    }
    
    // Short runway
    const runway = this.input.currentBalance / this.metrics.dailyBurnRateFiltered;
    if (runway < 14) {
      stressScore += 2;
      signals.push('Short runway');
    }
    
    // Rising burn rate
    const last7Days = this.input.transactions.filter(t => 
      new Date(t.date) >= getDaysAgo(7) && t.amount < 0
    );
    const recentBurn = last7Days.reduce((sum, t) => sum + Math.abs(t.amount), 0) / 7;
    
    if (recentBurn > this.metrics.dailyBurnRate * 1.2) {
      stressScore += 1;
      signals.push('Spending increasing');
    }
    
    // If multiple signals, create stress foresight
    if (stressScore >= 4) {
      foresights.push({
        id: 'foresight_financial_stress',
        type: 'alert',
        foresightType: 'financial_stress',
        title: 'Multiple financial signals',
        description: `${signals.length} risk factors detected: ${signals.slice(0, 3).join(', ')}`,
        timeframe: 'Current',
        impact: stressScore >= 6 ? 'high' : 'medium',
        confidence: 0.7,
        severity: 'warning',
        recommendedActions: [
          'Review overall financial situation',
          'Create emergency plan',
          'Consider professional advice',
        ],
        createdAt: new Date().toISOString(),
      });
    }
    
    return foresights;
  }

  /**
   * Prioritize foresights by risk, time, and impact
   */
  private prioritizeForesights(foresights: Foresight[]): Foresight[] {
    return foresights.sort((a, b) => {
      const scoreA = this.calculatePriorityScore(a);
      const scoreB = this.calculatePriorityScore(b);
      return scoreB - scoreA; // Higher score first
    });
  }

  private calculatePriorityScore(foresight: Foresight): number {
    // Risk score (severity)
    const riskScore = foresight.severity === 'alert' ? 3 : foresight.severity === 'warning' ? 2 : 1;
    
    // Impact score
    const impactScore = foresight.impact === 'high' ? 3 : foresight.impact === 'medium' ? 2 : 1;
    
    // Time proximity score (sooner = higher priority)
    let timeScore = 1;
    if (foresight.timeframe) {
      if (foresight.timeframe.includes('days')) {
        const days = parseInt(foresight.timeframe);
        timeScore = days <= 3 ? 3 : days <= 7 ? 2 : 1;
      }
    }
    
    // Confidence score
    const confidenceScore = foresight.confidence || 0.5;
    
    return (riskScore * 0.3 + impactScore * 0.3 + timeScore * 0.2 + confidenceScore * 0.2);
  }

  /**
   * Apply confidence gating - suppress low-confidence predictions
   */
  private applyConfidenceGating(foresights: Foresight[]): Foresight[] {
    const minConfidence = foresightsConfig.minimumConfidence;
    
    const highConfidence = foresights.filter(f => 
      (f.confidence || 0) >= minConfidence
    );
    
    // If insufficient data, add helper card
    if (this.metrics.dataQuality < 0.5 && highConfidence.length > 0) {
      const daysSinceFirst = this.getDaysSinceFirstTransaction();
      const daysNeeded = foresightsConfig.minimumDaysForFullForecast - daysSinceFirst;
      
      if (daysNeeded > 0) {
        highConfidence.push({
          id: 'foresight_data_notice',
          type: 'support_nudge',
          foresightType: 'subscription_creep',
          title: 'Predictions improving',
          description: `Full forecast available after ${daysNeeded} more days of data`,
          timeframe: 'Data quality',
          impact: 'low',
          confidence: 1.0,
          severity: 'info',
          createdAt: new Date().toISOString(),
        } as Foresight);
      }
    }
    
    return highConfidence;
  }

  private getDaysSinceFirstTransaction(): number {
    if (this.input.transactions.length === 0) return 0;
    
    const dates = this.input.transactions.map(t => new Date(t.date).getTime());
    const oldestDate = Math.min(...dates);
    const today = new Date().getTime();
    
    return Math.floor((today - oldestDate) / (24 * 60 * 60 * 1000));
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
      other: 'Other',
    };
    return names[category] || category;
  }
}

/**
 * Generate foresights (public API)
 */
export function generateForesights(
  transactions: Transaction[],
  isPro: boolean = false,
  currentBalance: number = 0
): Foresight[] {
  const engine = new ForesightsEngine({
    currentBalance,
    transactions,
  });
  
  const foresights = engine.generateForesights(isPro);
  
  // Limit for free users
  if (!isPro) {
    return foresights.slice(0, foresightsConfig.freeTierLimit);
  }
  
  return foresights;
}

export default ForesightsEngine;
