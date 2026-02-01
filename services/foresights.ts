/**
 * Tally Foresights Engine
 * 
 * Shifts from showing past spending to helping users anticipate
 * financial risks and opportunities.
 * 
 * Forward-looking, actionable, calm in tone.
 */

import { Transaction, RecurringCharge, Insight } from '@/types';
import { getDaysAgo, getDaysAhead, getCurrentMonthRange } from '@/utils/date';
import { formatCurrency } from '@/utils/currency';
import { calculateFinancialMetrics, FinancialMetrics } from './financialMetrics';
import { foresights as foresightsConfig } from '@/config';
import { getIntelligenceEngine, AnomalySignal } from './intelligenceEngine';

export type ForesightType =
  | 'tight_cash_window'
  | 'large_bill_impact'
  | 'subscription_creep'
  | 'category_overspend'
  | 'income_disruption'
  | 'runway_exhaustion'
  | 'burn_rate_increase'
  | 'financial_stress';

export interface Foresight extends Insight {
  foresightType: ForesightType;
  timeframe: string; // e.g., "Next 7 days", "This month"
  impact: 'high' | 'medium' | 'low';
  confidence: number; // 0-1
  predictedDate?: string; // When this will happen
  recommendedActions?: string[];
  dismissedUntil?: string; // For snoozing
  
  // v2.0: ML enhancement metadata
  mlEnhanced?: boolean;     // True if confidence was adjusted by ML
  mlReasoning?: string;     // Explanation of ML adjustment
}

export interface ForesightEngineInput {
  currentBalance: number;
  transactions: Transaction[];
  recurringCharges: RecurringCharge[];
  metrics?: FinancialMetrics; // Optional - will be calculated if not provided
}

export class ForesightsEngine {
  private input: ForesightEngineInput;
  private foresights: Foresight[] = [];
  private metrics: FinancialMetrics;

  constructor(input: ForesightEngineInput) {
    this.input = input;
    // Calculate real financial metrics from transaction history
    this.metrics = input.metrics || calculateFinancialMetrics(input.transactions);
  }

  /**
   * Generate all foresights and return prioritized list
   * v2.0: Now includes optional ML enhancement
   */
  async generateForesights(isPro: boolean = false): Promise<Foresight[]> {
    this.foresights = [];

    // F1: Upcoming Tight Cash Window (FREE)
    this.foresights.push(...this.detectTightCashWindow());

    // F2: Large Upcoming Bill Impact (FREE)
    this.foresights.push(...this.detectLargeBillImpact());

    if (isPro) {
      // F3: Subscription Creep Detection (PRO)
      this.foresights.push(...this.detectSubscriptionCreep());

      // F4: Category Overspend Projection (PRO)
      this.foresights.push(...this.detectCategoryOverspend());

      // F5: Income Disruption Warning (PRO)
      this.foresights.push(...this.detectIncomeDisruption());

      // F6: Runway Exhaustion Prediction (PRO)
      this.foresights.push(...this.detectRunwayExhaustion());

      // F7: Increasing Burn-Rate Detection (PRO)
      this.foresights.push(...this.detectBurnRateIncrease());

      // F8: Financial Stress Early Signals (PRO)
      this.foresights.push(...this.detectFinancialStress());
    }

    // v2.0: Apply ML enhancements (if learning enabled)
    const mlEnhanced = await this.applyMLEnhancements(this.foresights);

    // Sort by priority (risk × time proximity × impact)
    const prioritized = this.prioritizeForesights(mlEnhanced);
    
    // Apply confidence gating - filter out low-confidence predictions
    return this.applyConfidenceGating(prioritized);
  }

  /**
   * v2.0: Apply ML enhancements to foresights
   * 
   * ML adjusts confidence and priority, never creates new foresights
   */
  private async applyMLEnhancements(foresights: Foresight[]): Promise<Foresight[]> {
    const intelligence = getIntelligenceEngine();
    
    // Check if learning is enabled
    const learningEnabled = await intelligence.isEnabled();
    if (!learningEnabled) {
      return foresights; // No ML, return as-is
    }

    // Detect anomalies (ML signals)
    const signals = await intelligence.detectAnomalies(this.input.transactions);
    
    if (signals.length === 0) {
      return foresights; // No signals, return as-is
    }

    // Enhance each foresight with ML confidence adjustments
    const enhanced = foresights.map(foresight => {
      const adjustment = intelligence.adjustForesightConfidence(
        {
          id: foresight.id,
          type: foresight.type,
          confidence: foresight.confidence,
          foresightType: foresight.foresightType,
        },
        signals
      );

      // Return enhanced foresight
      return {
        ...foresight,
        confidence: adjustment.adjustedConfidence,
        mlEnhanced: adjustment.mlEnhanced,
        mlReasoning: adjustment.mlEnhanced ? adjustment.reasoning : undefined,
      };
    });

    return enhanced;
  }

  /**
   * Apply confidence gating - suppress low-confidence foresights
   * Shows helpful message when data is insufficient
   */
  private applyConfidenceGating(foresights: Foresight[]): Foresight[] {
    const minConfidence = foresightsConfig.minimumConfidence;
    
    // Check data quality
    const hasInsufficientData = this.metrics.dataQuality < 0.5;
    
    // Filter foresights by confidence
    const highConfidenceForesights = foresights.filter(f => 
      f.confidence >= minConfidence
    );
    
    // If insufficient data but user has some foresights, add a helper
    if (hasInsufficientData && highConfidenceForesights.length > 0) {
      const daysSinceFirstTransaction = this.getDaysSinceFirstTransaction();
      const daysNeeded = foresightsConfig.minimumDaysForFullForecast - daysSinceFirstTransaction;
      
      if (daysNeeded > 0) {
        // Add informational card about improving predictions
        highConfidenceForesights.push({
          id: 'foresight_data_notice',
          type: 'support_nudge',
          foresightType: 'subscription_creep', // Reuse type
          title: 'Predictions improving',
          description: `As you use Tally, predictions become more accurate. Full forecast available after ${daysNeeded} more days of data.`,
          timeframe: 'Data quality',
          impact: 'low',
          confidence: 1.0,
          severity: 'info',
          createdAt: new Date().toISOString(),
        } as Foresight);
      }
    }
    
    return highConfidenceForesights;
  }

  /**
   * Calculate days since first transaction (for data quality messaging)
   */
  private getDaysSinceFirstTransaction(): number {
    if (this.input.transactions.length === 0) return 0;
    
    const dates = this.input.transactions.map(t => new Date(t.date).getTime());
    const oldestDate = Math.min(...dates);
    const today = new Date().getTime();
    
    return Math.floor((today - oldestDate) / (24 * 60 * 60 * 1000));
  }

  /**
   * F1: Upcoming Tight Cash Window
   * Warn user of approaching low balance dates
   */
  private detectTightCashWindow(): Foresight[] {
    const foresights: Foresight[] = [];
    const next14Days = getDaysAhead(14);
    
    // Get upcoming bills in next 14 days
    const upcomingBills = this.input.recurringCharges.filter(rc => {
      const nextDate = new Date(rc.nextExpectedDate);
      return nextDate <= next14Days && nextDate >= new Date();
    });

    let runningBalance = this.input.currentBalance;
    const dailyProjection: Array<{ date: Date; balance: number; bills: RecurringCharge[] }> = [];

    // Project balance day by day
    for (let i = 0; i <= 14; i++) {
      const date = getDaysAhead(i);
      const daysBills = upcomingBills.filter(rc => {
        const rcDate = new Date(rc.nextExpectedDate);
        return rcDate.toDateString() === date.toDateString();
      });

      daysBills.forEach(bill => {
        runningBalance -= Math.abs(bill.amount);
      });

      dailyProjection.push({ date, balance: runningBalance, bills: daysBills });

      // Check if balance goes low
      if (runningBalance < 100 && runningBalance > 0) {
        foresights.push({
          id: `foresight_tight_cash_${date.toISOString()}`,
          type: 'forecast',
          foresightType: 'tight_cash_window',
          title: 'Tight cash window ahead',
          description: `Your balance may drop to ${formatCurrency(runningBalance)} on ${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} after upcoming bills`,
          timeframe: `Next ${i + 1} days`,
          impact: runningBalance < 50 ? 'high' : 'medium',
          confidence: 0.85,
          predictedDate: date.toISOString(),
          severity: runningBalance < 50 ? 'warning' : 'info',
          recommendedActions: [
            'Consider moving non-essential spending',
            'Check if any bills can be rescheduled',
          ],
          createdAt: new Date().toISOString(),
        });
        break; // Only warn about first occurrence
      }

      // Check if balance goes negative
      if (runningBalance < 0) {
        const shortfall = Math.abs(runningBalance);
        foresights.push({
          id: `foresight_overdraft_risk_${date.toISOString()}`,
          type: 'forecast',
          foresightType: 'tight_cash_window',
          title: 'Overdraft risk detected',
          description: `Without additional income, you may go ${formatCurrency(shortfall)} overdrawn on ${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`,
          timeframe: `${i + 1} days away`,
          impact: 'high',
          confidence: 0.9,
          predictedDate: date.toISOString(),
          severity: 'alert',
          amount: shortfall,
          recommendedActions: [
            'Transfer funds from savings if available',
            'Contact billers to arrange payment dates',
            'Defer non-essential purchases',
          ],
          createdAt: new Date().toISOString(),
        });
        break;
      }
    }

    return foresights;
  }

  /**
   * F2: Large Upcoming Bill Impact
   * Detect clustering of upcoming commitments
   */
  private detectLargeBillImpact(): Foresight[] {
    const foresights: Foresight[] = [];
    const next7Days = getDaysAhead(7);

    // Group bills by week
    const weeklyBills: Record<number, RecurringCharge[]> = {};
    
    this.input.recurringCharges.forEach(rc => {
      const nextDate = new Date(rc.nextExpectedDate);
      if (nextDate <= next7Days && nextDate >= new Date()) {
        const weekNumber = Math.floor((nextDate.getTime() - new Date().getTime()) / (7 * 24 * 60 * 60 * 1000));
        if (!weeklyBills[weekNumber]) weeklyBills[weekNumber] = [];
        weeklyBills[weekNumber].push(rc);
      }
    });

    // Check for heavy weeks
    Object.entries(weeklyBills).forEach(([week, bills]) => {
      const weekTotal = bills.reduce((sum, b) => sum + Math.abs(b.amount), 0);
      const weekNumber = parseInt(week);

      if (weekTotal > 500 || bills.length >= 4) {
        const impact = weekTotal > 1000 ? 'high' : weekTotal > 700 ? 'medium' : 'low';
        const timeframe = weekNumber === 0 ? 'This week' : 'Next week';

        foresights.push({
          id: `foresight_heavy_week_${week}`,
          type: 'forecast',
          foresightType: 'large_bill_impact',
          title: 'Heavy bill week ahead',
          description: `${bills.length} bills totaling ${formatCurrency(weekTotal)} due ${timeframe.toLowerCase()}. ${bills.map(b => b.merchant).slice(0, 3).join(', ')}${bills.length > 3 ? ' and more' : ''}`,
          timeframe,
          impact,
          confidence: 0.9,
          amount: weekTotal,
          severity: impact === 'high' ? 'warning' : 'info',
          recommendedActions: [
            'Ensure funds are available',
            weekTotal > this.input.currentBalance && 'Transfer additional funds',
          ].filter(Boolean) as string[],
          createdAt: new Date().toISOString(),
        });
      }
    });

    return foresights;
  }

  /**
   * F3: Subscription Creep Detection (PRO)
   * Surface unnoticed recurring charges
   */
  private detectSubscriptionCreep(): Foresight[] {
    const foresights: Foresight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const sixtyDaysAgo = getDaysAgo(60);

    // Get recent subscriptions
    const recentSubs = this.input.recurringCharges.filter(
      rc => rc.category === 'subscriptions' && new Date(rc.firstDetected || rc.nextExpectedDate) > sixtyDaysAgo
    );

    // Calculate subscription growth
    const currentMonthSubs = this.input.recurringCharges.filter(
      rc => rc.category === 'subscriptions'
    );
    const currentTotal = currentMonthSubs.reduce((sum, s) => sum + Math.abs(s.amount), 0);

    const previousMonthSubs = currentMonthSubs.filter(
      rc => new Date(rc.firstDetected || rc.nextExpectedDate) < thirtyDaysAgo
    );
    const previousTotal = previousMonthSubs.reduce((sum, s) => sum + Math.abs(s.amount), 0);

    if (recentSubs.length > 0 && currentTotal > previousTotal * 1.15) {
      const increase = currentTotal - previousTotal;
      foresights.push({
        id: 'foresight_subscription_creep',
        type: 'support_nudge',
        foresightType: 'subscription_creep',
        title: 'Subscription costs growing',
        description: `Your monthly subscriptions increased by ${formatCurrency(increase)} to ${formatCurrency(currentTotal)}/month. ${recentSubs.length} new subscription${recentSubs.length > 1 ? 's' : ''} added recently`,
        timeframe: 'Ongoing',
        impact: increase > 50 ? 'high' : 'medium',
        confidence: 0.8,
        amount: increase,
        severity: 'info',
        recommendedActions: [
          'Review subscription list',
          'Cancel unused services',
          'Look for annual plan discounts',
        ],
        createdAt: new Date().toISOString(),
      });
    }

    return foresights;
  }

  /**
   * F4: Category Overspend Projection (PRO)
   * Predict overshoot within spending categories
   */
  private detectCategoryOverspend(): Foresight[] {
    const foresights: Foresight[] = [];
    const monthStart = getCurrentMonthRange().start;
    const now = new Date();
    const daysElapsed = Math.floor((now.getTime() - monthStart.getTime()) / (24 * 60 * 60 * 1000));
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysRemaining = daysInMonth - daysElapsed;

    if (daysElapsed === 0) return foresights;

    // Calculate category spending this month
    const categorySpending = this.input.transactions
      .filter(t => new Date(t.date) >= monthStart && t.amount < 0)
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
        return acc;
      }, {} as Record<string, number>);

    // Project to end of month using baselines
    Object.entries(categorySpending).forEach(([category, spent]) => {
      const baseline = this.metrics.categoryBaselines[category];
      if (!baseline || baseline.average === 0) return;

      const dailyAverage = spent / daysElapsed;
      const projectedTotal = spent + (dailyAverage * daysRemaining);
      
      // Apply seasonal adjustment
      const seasonalAdjustedBaseline = baseline.average * this.metrics.seasonalFactors.currentMonthFactor;

      // Check for overspend using baseline + std dev for threshold
      const threshold = seasonalAdjustedBaseline + (baseline.stdDev * 0.5); // Allow 0.5 std dev before alerting
      
      if (projectedTotal > threshold) {
        const overage = projectedTotal - seasonalAdjustedBaseline;
        const percentOver = ((projectedTotal / seasonalAdjustedBaseline - 1) * 100).toFixed(0);

        // Calculate confidence based on data quality and days elapsed
        const timeConfidence = daysElapsed / daysInMonth; // More confident later in month
        const baselineConfidence = baseline.stdDev > 0 ? Math.min(1, baseline.average / baseline.stdDev) : 0.5;
        const confidence = (timeConfidence * 0.6 + baselineConfidence * 0.2 + this.metrics.dataQuality * 0.2);

        foresights.push({
          id: `foresight_overspend_${category}`,
          type: 'baseline_shift',
          foresightType: 'category_overspend',
          title: `${this.getCategoryName(category)} trending over budget`,
          description: `At current pace, you'll spend ${formatCurrency(projectedTotal)} on ${this.getCategoryName(category).toLowerCase()} this month (${percentOver}% over usual ${formatCurrency(seasonalAdjustedBaseline)})`,
          timeframe: `End of month projection`,
          impact: overage > 200 ? 'high' : overage > 100 ? 'medium' : 'low',
          confidence: Math.min(0.95, confidence),
          category: category as any,
          amount: overage,
          percentChange: parseFloat(percentOver),
          severity: overage > 200 ? 'warning' : 'info',
          recommendedActions: [
            `Reduce ${this.getCategoryName(category).toLowerCase()} spending`,
            'Review recent transactions',
          ],
          createdAt: new Date().toISOString(),
        });
      }
    });

    return foresights;
  }

  /**
   * F5: Income Disruption Warning (PRO)
   * Detect missing or irregular income patterns
   */
  private detectIncomeDisruption(): Foresight[] {
    const foresights: Foresight[] = [];
    const thirtyDaysAgo = getDaysAgo(30);
    const sixtyDaysAgo = getDaysAgo(60);

    // Get recent income
    const recentIncome = this.input.transactions
      .filter(t => new Date(t.date) >= thirtyDaysAgo && t.amount > 0 && t.category === 'income');
    
    const previousIncome = this.input.transactions
      .filter(t => new Date(t.date) >= sixtyDaysAgo && new Date(t.date) < thirtyDaysAgo && t.amount > 0 && t.category === 'income');

    const recentTotal = recentIncome.reduce((sum, t) => sum + t.amount, 0);
    const previousTotal = previousIncome.reduce((sum, t) => sum + t.amount, 0);

    // Check for income drop using real metrics
    const expectedIncome = this.metrics.monthlyIncome;
    if (expectedIncome > 0 && recentTotal < expectedIncome * 0.7) {
      const drop = expectedIncome - recentTotal;
      const percentDrop = ((1 - recentTotal / expectedIncome) * 100).toFixed(0);

      foresights.push({
        id: 'foresight_income_disruption',
        type: 'forecast',
        foresightType: 'income_disruption',
        title: 'Income lower than usual',
        description: `You've received ${formatCurrency(recentTotal)} income this month, ${percentDrop}% less than your average ${formatCurrency(expectedIncome)}`,
        timeframe: 'This month',
        impact: 'high',
        confidence: this.metrics.predictionConfidence * 0.8, // Slightly lower for income predictions
        amount: drop,
        severity: 'warning',
        recommendedActions: [
          'Review expected income sources',
          'Reduce non-essential spending',
          'Check if payments are delayed',
        ],
        createdAt: new Date().toISOString(),
      });
    }

    // Check for missing regular income using detected payday pattern
    if (this.metrics.averagePaydayDay && this.metrics.paydayConfidence > 0.6) {
      const today = new Date();
      const currentDay = today.getDate();
      const expectedDay = this.metrics.averagePaydayDay;

      // If we're past expected payday + grace period
      if (currentDay > expectedDay + 3) {
        // Check if income was received this month
        const thisMonthIncome = recentIncome.filter(t => {
          const tDate = new Date(t.date);
          return tDate.getMonth() === today.getMonth() && tDate.getFullYear() === today.getFullYear();
        });
        
        if (thisMonthIncome.length === 0) {
          foresights.push({
            id: 'foresight_missing_payday',
            type: 'forecast',
            foresightType: 'income_disruption',
            title: 'Expected income not received',
            description: `Your regular income payment hasn't arrived yet this month. Usually received around day ${expectedDay}`,
            timeframe: 'Overdue',
            impact: 'high',
            confidence: this.metrics.paydayConfidence,
            severity: 'warning',
            recommendedActions: [
              'Check with employer/payer',
              'Review bank for pending transfers',
              'Plan for delayed payment',
            ],
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    return foresights;
  }

  /**
   * F6: Runway Exhaustion Prediction
   * Forecast when available funds may run out
   * Uses MAD-filtered burn rate (outlier-resistant)
   */
  private detectRunwayExhaustion(): Foresight[] {
    const foresights: Foresight[] = [];
    
    // Use filtered burn rate (outlier-resistant)
    const avgDailySpend = this.metrics.dailyBurnRateFiltered;
    if (avgDailySpend === 0) return foresights;

    // Calculate runway with weighted fixed/variable spend
    // Fixed spend is more predictable, weight it higher
    const fixedDaily = this.metrics.fixedMonthlySpend / 30;
    const variableDaily = this.metrics.variableMonthlySpend / 30;
    const weightedDailySpend = (
      fixedDaily * 0.7 +  // 70% weight on fixed (more certain)
      variableDaily * 0.3  // 30% weight on variable (less certain)
    );

    const runwayDays = Math.floor(this.input.currentBalance / Math.max(avgDailySpend, weightedDailySpend));

    if (runwayDays < 30 && runwayDays > 0) {
      const exhaustionDate = getDaysAhead(runwayDays);
      const impact: 'high' | 'medium' | 'low' = runwayDays < 7 ? 'high' : runwayDays < 14 ? 'medium' : 'low';

      foresights.push({
        id: 'foresight_runway_exhaustion',
        type: 'forecast',
        foresightType: 'runway_exhaustion',
        title: runwayDays < 7 ? 'Low runway warning' : 'Runway below 30 days',
        description: `At current spending rate, your balance runs out in ${runwayDays} days (around ${exhaustionDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })})`,
        timeframe: `${runwayDays} days`,
        impact,
        confidence: this.metrics.predictionConfidence,
        predictedDate: exhaustionDate.toISOString(),
        severity: impact === 'high' ? 'alert' : 'warning',
        recommendedActions: [
          'Reduce daily spending',
          'Plan for upcoming income',
          runwayDays < 7 && 'Consider emergency fund access',
        ].filter(Boolean) as string[],
        createdAt: new Date().toISOString(),
      });
    }

    return foresights;
  }

  /**
   * F7: Increasing Burn-Rate Detection (PRO)
   * Warn when spending trend increases versus baseline
   */
  private detectBurnRateIncrease(): Foresight[] {
    const foresights: Foresight[] = [];
    const sevenDaysAgo = getDaysAgo(7);
    const fourteenDaysAgo = getDaysAgo(14);
    const thirtyDaysAgo = getDaysAgo(30);

    // Calculate burn rates
    const last7Days = this.input.transactions
      .filter(t => new Date(t.date) >= sevenDaysAgo && t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const previous7Days = this.input.transactions
      .filter(t => new Date(t.date) >= fourteenDaysAgo && new Date(t.date) < sevenDaysAgo && t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const thirtyDayAvg = this.input.transactions
      .filter(t => new Date(t.date) >= thirtyDaysAgo && t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0) / 30 * 7; // Weekly equivalent

    // Check for increase
    if (previous7Days > 0 && last7Days > previous7Days * 1.4 && last7Days > thirtyDayAvg * 1.3) {
      const increase = last7Days - previous7Days;
      const percentIncrease = ((last7Days / previous7Days - 1) * 100).toFixed(0);

      foresights.push({
        id: 'foresight_burn_rate_increase',
        type: 'baseline_shift',
        foresightType: 'burn_rate_increase',
        title: 'Spending accelerating',
        description: `You've spent ${formatCurrency(last7Days)} in the last 7 days, ${percentIncrease}% more than the previous week (${formatCurrency(previous7Days)})`,
        timeframe: 'Last 7 days',
        impact: increase > 300 ? 'high' : 'medium',
        confidence: 0.7,
        amount: increase,
        percentChange: parseFloat(percentIncrease),
        severity: increase > 300 ? 'warning' : 'info',
        recommendedActions: [
          'Review recent spending',
          'Return to usual spending pace',
          'Identify one-off vs ongoing increases',
        ],
        createdAt: new Date().toISOString(),
      });
    }

    return foresights;
  }

  /**
   * F8: Financial Stress Early Signals (PRO)
   * Detect shrinking buffers and payday compression patterns
   */
  private detectFinancialStress(): Foresight[] {
    const foresights: Foresight[] = [];

    // Check for shrinking buffer using real income/expense metrics
    const avgBalance = this.metrics.monthlyIncome - this.metrics.monthlyExpenses;

    if (avgBalance > 0 && this.input.currentBalance < avgBalance * 0.3) {
      foresights.push({
        id: 'foresight_shrinking_buffer',
        type: 'forecast',
        foresightType: 'financial_stress',
        title: 'Financial buffer low',
        description: `Your current balance (${formatCurrency(this.input.currentBalance)}) is well below your usual month-end position. This reduces your financial cushion`,
        timeframe: 'Current state',
        impact: 'medium',
        confidence: this.metrics.predictionConfidence * 0.8,
        severity: 'info',
        recommendedActions: [
          'Limit non-essential spending',
          'Build buffer back gradually',
        ],
        createdAt: new Date().toISOString(),
      });
    }

    // Check for payday compression using detected payday pattern
    if (this.metrics.averagePaydayDay && this.metrics.paydayConfidence > 0.5) {
      const today = new Date().getDate();
      const expectedPayday = this.metrics.averagePaydayDay;
      const daysUntilPayday = expectedPayday > today ? expectedPayday - today : (30 - today) + expectedPayday;

      if (daysUntilPayday <= 5 && this.input.currentBalance < 200) {
        foresights.push({
          id: 'foresight_payday_compression',
          type: 'forecast',
          foresightType: 'financial_stress',
          title: 'Tight until payday',
          description: `${daysUntilPayday} days until expected payday with ${formatCurrency(this.input.currentBalance)} remaining. Consider stretching funds carefully`,
          timeframe: `${daysUntilPayday} days`,
          impact: 'medium',
          confidence: this.metrics.paydayConfidence,
          severity: 'info',
          recommendedActions: [
            'Defer non-essential purchases',
            'Cook at home to reduce costs',
          ],
          createdAt: new Date().toISOString(),
        });
      }
    }

    return foresights;
  }

  /**
   * Prioritize foresights by risk, time proximity, and impact
   */
  private prioritizeForesights(foresights: Foresight[]): Foresight[] {
    return foresights.sort((a, b) => {
      // 1. Severity (alert > warning > info)
      const severityOrder = { alert: 3, warning: 2, info: 1 };
      const severityDiff = (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);
      if (severityDiff !== 0) return severityDiff;

      // 2. Impact (high > medium > low)
      const impactOrder = { high: 3, medium: 2, low: 1 };
      const impactDiff = (impactOrder[b.impact] || 0) - (impactOrder[a.impact] || 0);
      if (impactDiff !== 0) return impactDiff;

      // 3. Time proximity (sooner = higher priority)
      if (a.predictedDate && b.predictedDate) {
        return new Date(a.predictedDate).getTime() - new Date(b.predictedDate).getTime();
      }

      // 4. Confidence
      return (b.confidence || 0) - (a.confidence || 0);
    });
  }

  // Helper methods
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
 * Generate foresights for user
 */
export async function generateForesights(
  input: ForesightEngineInput,
  isPro: boolean = false
): Promise<Foresight[]> {
  const engine = new ForesightsEngine(input);
  const foresights = await engine.generateForesights(isPro);

  // Limit foresights for free users (2 foresights)
  if (!isPro) {
    return foresights.slice(0, 2);
  }

  return foresights;
}

export default ForesightsEngine;
