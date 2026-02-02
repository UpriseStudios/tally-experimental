/**
 * Tally v2.0 - Local Intelligence Engine
 * 
 * Privacy-first, on-device machine learning for financial insights.
 * 
 * Core Principles:
 * - Local-first: All learning on-device
 * - Rule-led: ML adjusts confidence only, never creates insights
 * - Explainable: Every output has clear reasoning
 * - Conservative: When uncertain, show less
 * - Non-creepy: No profiling, no behavioral judgement
 * 
 * Architecture:
 * 1. Signal Extraction (statistics from financialMetrics)
 * 2. Local ML Confidence Layer (anomaly detection)
 * 3. Presentation & Guardrails (conservative output)
 */

import { Transaction } from '@/types';
import { getDaysAgo } from '@/utils/date';
import { secureSetJson, secureGetJson, secureDelete } from './secureStorage';
import { intelligence as intelligenceConfig } from '@/config';

/**
 * ML Model State (stored encrypted locally)
 */
export interface IntelligenceModel {
  // Spending pattern baselines
  spendingBaselines: {
    daily: {
      median: number;
      mad: number;
      recentSamples: number[];
    };
    weekly: {
      median: number;
      mad: number;
    };
  };
  
  // Income pattern learning
  incomeBaselines: {
    typical: number;
    variance: number;
    frequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
    lastIncomeDate: string | null;
  };
  
  // Category-specific patterns
  categoryPatterns: Record<string, {
    medianSpend: number;
    mad: number;
    trendDirection: 'increasing' | 'decreasing' | 'stable';
    sampleCount: number;
  }>;
  
  // Training metadata
  training: {
    windowStart: string;
    windowEnd: string;
    transactionCount: number;
    lastTrained: string;
  };
  
  // Model version
  version: string;
}

/**
 * Anomaly Signal (ML output)
 */
export interface AnomalySignal {
  type: 'spending_spike' | 'income_drop' | 'category_unusual' | 'pattern_shift';
  severity: number;         // 0-1 (how unusual)
  confidence: number;       // 0-1 (how confident)
  explanation: string;      // Human-readable
  suggestedAction?: string;
  affectedForesights: string[];
}

const STORAGE_KEY_ENABLED = '@tally_learning_enabled';
const STORAGE_KEY_MODEL = '@tally_intelligence_model';
const MODEL_VERSION = '2.0.0';

/**
 * Local Intelligence Engine
 */
export class LocalIntelligenceEngine {
  private model: IntelligenceModel | null = null;

  /**
   * Check if learning is enabled
   */
  async isEnabled(): Promise<boolean> {
    try {
      const data = await secureGetJson<{ enabled: boolean }>(STORAGE_KEY_ENABLED);
      return data?.enabled || false;
    } catch {
      return false;
    }
  }

  /**
   * Enable learning (user opt-in)
   */
  async enable(): Promise<void> {
    await secureSetJson(STORAGE_KEY_ENABLED, { enabled: true });
  }

  /**
   * Disable learning (user opt-out)
   */
  async disable(): Promise<void> {
    await secureSetJson(STORAGE_KEY_ENABLED, { enabled: false });
  }

  /**
   * Clear learned model (user control)
   */
  async clearModel(): Promise<void> {
    await secureDelete(STORAGE_KEY_MODEL);
    this.model = null;
  }

  /**
   * Get model info (for transparency)
   */
  async getModelInfo(): Promise<{
    trained: boolean;
    lastTrained: string | null;
    transactionCount: number;
    categoriesLearned: number;
  } | null> {
    const model = await this.loadModel();
    if (!model) {
      return null;
    }

    return {
      trained: true,
      lastTrained: model.training.lastTrained,
      transactionCount: model.training.transactionCount,
      categoriesLearned: Object.keys(model.categoryPatterns).length,
    };
  }

  /**
   * Load model from secure storage
   */
  private async loadModel(): Promise<IntelligenceModel | null> {
    try {
      const model = await secureGetJson<IntelligenceModel>(STORAGE_KEY_MODEL);
      if (!model) return null;
      
      if (model.version !== MODEL_VERSION) {
        await this.clearModel();
        return null;
      }
      
      this.model = model;
      return model;
    } catch (error) {
      console.error('[Intelligence] Failed to load model:', error);
      return null;
    }
  }

  /**
   * Save model to secure storage
   */
  private async saveModel(model: IntelligenceModel): Promise<void> {
    try {
      await secureSetJson(STORAGE_KEY_MODEL, model);
      this.model = model;
    } catch (error) {
      console.error('[Intelligence] Failed to save model:', error);
    }
  }

  /**
   * Train model incrementally (runs during idle/charging)
   */
  async trainIncremental(transactions: Transaction[]): Promise<void> {
    const startTime = Date.now();
    
    if (!await this.isEnabled()) {
      return;
    }

    if (transactions.length < intelligenceConfig.minTransactionsForTraining) {
      return;
    }

    let model = await this.loadModel();
    if (!model) {
      model = this.initializeModel();
    }

    const windowStart = getDaysAgo(intelligenceConfig.trainingWindowDays);
    const recentTransactions = transactions.filter(t => 
      new Date(t.date) >= windowStart
    );

    // Update baselines
    model.spendingBaselines = this.updateSpendingBaselines(recentTransactions);
    model.incomeBaselines = this.updateIncomeBaselines(recentTransactions);
    model.categoryPatterns = this.updateCategoryPatterns(recentTransactions);

    // Update metadata
    model.training = {
      windowStart: windowStart.toISOString(),
      windowEnd: new Date().toISOString(),
      transactionCount: recentTransactions.length,
      lastTrained: new Date().toISOString(),
    };

    await this.saveModel(model);

    const elapsed = Date.now() - startTime;
    if (elapsed > intelligenceConfig.cpuBudgetMs) {
      console.warn(`[Intelligence] Training exceeded budget (${elapsed}ms > ${intelligenceConfig.cpuBudgetMs}ms)`);
    }
  }

  /**
   * Detect anomalies in recent transactions
   */
  async detectAnomalies(transactions: Transaction[]): Promise<AnomalySignal[]> {
    if (!await this.isEnabled()) {
      return [];
    }

    const model = await this.loadModel();
    if (!model) {
      return [];
    }

    const signals: AnomalySignal[] = [];
    const last7Days = transactions.filter(t => 
      new Date(t.date) >= getDaysAgo(7)
    );

    signals.push(...this.detectSpendingSpikes(last7Days, model));
    signals.push(...this.detectIncomeAnomalies(last7Days, model));
    signals.push(...this.detectCategoryAnomalies(last7Days, model));

    return signals.filter(s => s.confidence >= intelligenceConfig.minConfidenceToShow);
  }

  /**
   * Adjust foresight confidence based on ML signals
   */
  adjustForesightConfidence(
    baseForesight: {
      id: string;
      type: string;
      confidence: number;
      foresightType?: string;
    },
    signals: AnomalySignal[]
  ): {
    adjustedConfidence: number;
    mlEnhanced: boolean;
    reasoning: string;
  } {
    let result = {
      adjustedConfidence: baseForesight.confidence,
      mlEnhanced: false,
      reasoning: 'Based on financial rules',
    };

    if (signals.length === 0) {
      return result;
    }

    const foresightType = baseForesight.foresightType || this.inferForesightType(baseForesight.id);
    const relevantSignals = signals.filter(s => 
      s.affectedForesights.includes(foresightType)
    );

    if (relevantSignals.length === 0) {
      return result;
    }

    const topSignal = relevantSignals[0];
    let adjustment = 0;

    if (topSignal.confidence >= intelligenceConfig.highConfidenceThreshold) {
      adjustment = topSignal.severity * 0.15; // Max +15%
    } else {
      adjustment = topSignal.severity * 0.10; // Max +10%
    }

    const adjusted = Math.min(0.95, Math.max(0.4, baseForesight.confidence + adjustment));

    return {
      adjustedConfidence: adjusted,
      mlEnhanced: adjustment > 0.02,
      reasoning: topSignal.explanation,
    };
  }

  // Private helper methods

  private initializeModel(): IntelligenceModel {
    return {
      spendingBaselines: {
        daily: { median: 0, mad: 0, recentSamples: [] },
        weekly: { median: 0, mad: 0 },
      },
      incomeBaselines: {
        typical: 0,
        variance: 0,
        frequency: 'irregular',
        lastIncomeDate: null,
      },
      categoryPatterns: {},
      training: {
        windowStart: new Date().toISOString(),
        windowEnd: new Date().toISOString(),
        transactionCount: 0,
        lastTrained: new Date().toISOString(),
      },
      version: MODEL_VERSION,
    };
  }

  private updateSpendingBaselines(transactions: Transaction[]): IntelligenceModel['spendingBaselines'] {
    const expenses = transactions.filter(t => t.amount < 0);
    
    const dailySpending: Record<string, number> = {};
    expenses.forEach(t => {
      const day = new Date(t.date).toDateString();
      dailySpending[day] = (dailySpending[day] || 0) + Math.abs(t.amount);
    });

    const dailyAmounts = Object.values(dailySpending);
    const dailyMedian = this.calculateMedian(dailyAmounts);
    const dailyMAD = this.calculateMAD(dailyAmounts, dailyMedian);

    const weeklySpending: Record<string, number> = {};
    expenses.forEach(t => {
      const date = new Date(t.date);
      const weekKey = `${date.getFullYear()}-W${this.getWeekNumber(date)}`;
      weeklySpending[weekKey] = (weeklySpending[weekKey] || 0) + Math.abs(t.amount);
    });

    const weeklyAmounts = Object.values(weeklySpending);
    const weeklyMedian = this.calculateMedian(weeklyAmounts);
    const weeklyMAD = this.calculateMAD(weeklyAmounts, weeklyMedian);

    return {
      daily: {
        median: dailyMedian,
        mad: dailyMAD,
        recentSamples: dailyAmounts.slice(-30),
      },
      weekly: {
        median: weeklyMedian,
        mad: weeklyMAD,
      },
    };
  }

  private updateIncomeBaselines(transactions: Transaction[]): IntelligenceModel['incomeBaselines'] {
    const incomeTransactions = transactions.filter(t => t.amount > 0);
    
    if (incomeTransactions.length === 0) {
      return {
        typical: 0,
        variance: 0,
        frequency: 'irregular',
        lastIncomeDate: null,
      };
    }

    const amounts = incomeTransactions.map(t => t.amount);
    const typical = amounts.reduce((s, a) => s + a, 0) / amounts.length;
    const variance = this.calculateVariance(amounts);
    
    let frequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular' = 'irregular';
    if (incomeTransactions.length >= 3) {
      const gaps = this.calculateTimeGaps(incomeTransactions.map(t => new Date(t.date)));
      const avgGap = gaps.reduce((s, g) => s + g, 0) / gaps.length;
      
      if (avgGap >= 25 && avgGap <= 35) frequency = 'monthly';
      else if (avgGap >= 12 && avgGap <= 16) frequency = 'biweekly';
      else if (avgGap >= 5 && avgGap <= 9) frequency = 'weekly';
    }

    const lastIncomeDate = incomeTransactions.length > 0
      ? incomeTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date
      : null;

    return { typical, variance, frequency, lastIncomeDate };
  }

  private updateCategoryPatterns(transactions: Transaction[]): IntelligenceModel['categoryPatterns'] {
    const patterns: IntelligenceModel['categoryPatterns'] = {};
    const expenses = transactions.filter(t => t.amount < 0);

    const categories = [...new Set(expenses.map(t => t.category || 'other'))];
    
    categories.forEach(category => {
      const categoryTxs = expenses.filter(t => t.category === category);
      const amounts = categoryTxs.map(t => Math.abs(t.amount));
      
      if (amounts.length < 3) return;

      const medianSpend = this.calculateMedian(amounts);
      const mad = this.calculateMAD(amounts, medianSpend);
      
      let trendDirection: 'increasing' | 'decreasing' | 'stable' = 'stable';
      if (amounts.length >= 6) {
        const recent = amounts.slice(-3).reduce((s, a) => s + a, 0) / 3;
        const previous = amounts.slice(-6, -3).reduce((s, a) => s + a, 0) / 3;
        
        if (recent > previous * 1.2) trendDirection = 'increasing';
        else if (recent < previous * 0.8) trendDirection = 'decreasing';
      }

      patterns[category] = {
        medianSpend,
        mad,
        trendDirection,
        sampleCount: amounts.length,
      };
    });

    return patterns;
  }

  private detectSpendingSpikes(recent: Transaction[], model: IntelligenceModel): AnomalySignal[] {
    const baseline = model.spendingBaselines.daily;
    if (baseline.median === 0) return [];

    const recentDaily = recent
      .filter(t => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0) / 7;

    const threshold = baseline.median + (3 * baseline.mad);
    
    if (recentDaily > threshold && baseline.mad > 0) {
      const severity = Math.min(1, (recentDaily - baseline.median) / baseline.median);
      
      return [{
        type: 'spending_spike',
        severity,
        confidence: 0.75,
        explanation: 'Spending higher than your usual pattern',
        suggestedAction: 'Review recent transactions',
        affectedForesights: ['burn_rate_increase', 'runway_exhaustion', 'category_overspend'],
      }];
    }

    return [];
  }

  private detectIncomeAnomalies(recent: Transaction[], model: IntelligenceModel): AnomalySignal[] {
    const baseline = model.incomeBaselines;
    if (baseline.typical === 0) return [];

    const recentIncome = recent
      .filter(t => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);

    if (recentIncome < baseline.typical * 0.5) {
      return [{
        type: 'income_drop',
        severity: 0.8,
        confidence: 0.7,
        explanation: 'Income lower than your usual pattern',
        suggestedAction: 'Check expected payments',
        affectedForesights: ['income_disruption', 'runway_exhaustion'],
      }];
    }

    return [];
  }

  private detectCategoryAnomalies(recent: Transaction[], model: IntelligenceModel): AnomalySignal[] {
    const signals: AnomalySignal[] = [];
    
    const categorySpending: Record<string, number> = {};
    recent.filter(t => t.amount < 0).forEach(t => {
      const cat = t.category || 'other';
      categorySpending[cat] = (categorySpending[cat] || 0) + Math.abs(t.amount);
    });

    Object.entries(categorySpending).forEach(([category, amount]) => {
      const pattern = model.categoryPatterns[category];
      if (!pattern || pattern.sampleCount < 3) return;

      const threshold = pattern.medianSpend + (3 * pattern.mad);
      
      if (amount > threshold && pattern.mad > 0) {
        signals.push({
          type: 'category_unusual',
          severity: Math.min(1, (amount - pattern.medianSpend) / pattern.medianSpend),
          confidence: 0.65,
          explanation: `${category} spending higher than usual`,
          affectedForesights: ['category_overspend'],
        });
      }
    });

    return signals;
  }

  private inferForesightType(foresightId: string): string {
    return foresightId.replace('foresight_', '');
  }

  private calculateMedian(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }

  private calculateMAD(values: number[], median: number): number {
    if (values.length === 0) return 0;
    const absoluteDeviations = values.map(v => Math.abs(v - median));
    return this.calculateMedian(absoluteDeviations);
  }

  private calculateVariance(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return squaredDiffs.reduce((s, d) => s + d, 0) / values.length;
  }

  private calculateTimeGaps(dates: Date[]): number[] {
    if (dates.length < 2) return [];
    
    const sorted = dates.sort((a, b) => a.getTime() - b.getTime());
    const gaps: number[] = [];
    
    for (let i = 1; i < sorted.length; i++) {
      const daysDiff = Math.round((sorted[i].getTime() - sorted[i-1].getTime()) / (24 * 60 * 60 * 1000));
      gaps.push(daysDiff);
    }
    
    return gaps;
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }
}

// Singleton
let engineInstance: LocalIntelligenceEngine | null = null;

export function getIntelligenceEngine(): LocalIntelligenceEngine {
  if (!engineInstance) {
    engineInstance = new LocalIntelligenceEngine();
  }
  return engineInstance;
}

// Backward compatibility
export function detectScatteredSpending(transactions: Transaction[]): { 
  isDetected: boolean; 
  transactionCount: number 
} {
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

export default LocalIntelligenceEngine;
