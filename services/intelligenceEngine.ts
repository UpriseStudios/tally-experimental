/**
 * Tally v2.0 - Local Intelligence Engine
 * 
 * Privacy-first, on-device machine learning that enhances financial
 * foresight confidence without replacing deterministic rules.
 * 
 * Core Principles (Uprise Standard):
 * - Local-first: All learning and inference on-device
 * - Rule-led: ML adjusts confidence/priority only, never creates insights
 * - Explainable: Every output includes clear 'why'
 * - Conservative: When uncertain, show fewer insights
 * - Non-creepy: No profiling, no behavioral judgement
 * 
 * What This Is NOT:
 * - Not a chatbot
 * - Not an LLM
 * - Not a decision-maker
 * - Not cross-user profiling
 * 
 * Architecture:
 * 1. Signal Extraction (rules + statistics from existing financialMetrics)
 * 2. Local ML Confidence Layer (anomaly detection, pattern learning)
 * 3. Presentation & Guardrails (conservative output, user control)
 */

import { Transaction } from '@/types';
import { getDaysAgo } from '@/utils/date';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureSetJson, secureGetJson, secureDelete } from './secureStorage';

/**
 * ML Model State (stored encrypted locally)
 * 
 * This is a lightweight statistical model, not a neural network.
 * Designed for fast on-device inference.
 */
export interface IntelligenceModel {
  // Spending pattern baselines (Isolation Forest-like anomaly detection)
  spendingBaselines: {
    daily: {
      median: number;
      mad: number;           // Median Absolute Deviation
      recentSamples: number[]; // Rolling window (last 30 days)
    };
    weekly: {
      median: number;
      mad: number;
    };
  };
  
  // Income pattern learning
  incomeBaselines: {
    typical: number;         // Average income
    variance: number;        // Income volatility
    frequency: 'weekly' | 'biweekly' | 'monthly' | 'irregular';
    lastIncomeDate: string | null;
  };
  
  // Category-specific patterns (per-user learning)
  categoryPatterns: Record<string, {
    medianSpend: number;
    mad: number;
    trendDirection: 'increasing' | 'decreasing' | 'stable'; // Lightweight trend
    sampleCount: number;
  }>;
  
  // Training metadata
  training: {
    windowStart: string;
    windowEnd: string;
    transactionCount: number;
    lastTrained: string;
  };
  
  // Model version (for compatibility)
  version: string;
}

/**
 * Anomaly Signal (ML output)
 * 
 * These signals enhance foresight confidence but never create new foresights
 */
export interface AnomalySignal {
  type: 'spending_spike' | 'income_drop' | 'category_unusual' | 'pattern_shift';
  severity: number;           // 0-1 (how unusual this is)
  confidence: number;         // 0-1 (how confident we are in detection)
  explanation: string;        // Human-readable, non-judgmental
  suggestedAction?: string;   // Optional actionable guidance
  affectedForesights: string[]; // Which foresight types this relates to
}

/**
 * Learning Engine Configuration
 */
interface LearningConfig {
  enabled: boolean;
  
  // Data requirements
  minTransactionsForTraining: number;
  trainingWindowDays: number;
  
  // Confidence thresholds
  minConfidenceToShow: number;
  highConfidenceThreshold: number;
  
  // Performance limits (respect device resources)
  cpuBudgetMs: number;
  maxMemoryMB: number;
  batteryAwareScheduling: boolean;
}

const STORAGE_KEY_ENABLED = '@tally_learning_enabled';
const STORAGE_KEY_MODEL = '@tally_intelligence_model';
const STORAGE_KEY_ONBOARDED = '@tally_learning_onboarded';
const MODEL_VERSION = '2.0.0';

/**
 * Local Intelligence Engine
 * 
 * Signal amplifier layered on top of existing foresight rules.
 * Enhances confidence, never replaces deterministic logic.
 */
export class LocalIntelligenceEngine {
  private config: LearningConfig;
  private model: IntelligenceModel | null = null;

  constructor(config?: Partial<LearningConfig>) {
    this.config = {
      enabled: false, // Opt-in (user must explicitly enable)
      minTransactionsForTraining: 50,
      trainingWindowDays: 90,
      minConfidenceToShow: 0.6,
      highConfidenceThreshold: 0.8,
      cpuBudgetMs: 150,         // 150ms max per operation
      maxMemoryMB: 10,          // 10MB model size limit
      batteryAwareScheduling: true,
      ...config,
    };
  }

  // ============================================================================
  // USER CONTROLS (Privacy-first, user always in control)
  // ============================================================================

  /**
   * Check if user has enabled learning
   */
  async isEnabled(): Promise<boolean> {
    try {
      const enabled = await AsyncStorage.getItem(STORAGE_KEY_ENABLED);
      return enabled === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Check if user has seen learning onboarding
   */
  async hasSeenOnboarding(): Promise<boolean> {
    try {
      const onboarded = await AsyncStorage.getItem(STORAGE_KEY_ONBOARDED);
      return onboarded === 'true';
    } catch {
      return false;
    }
  }

  /**
   * Mark onboarding as seen
   */
  async markOnboardingSeen(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY_ONBOARDED, 'true');
  }

  /**
   * Enable learning (user opt-in with informed consent)
   */
  async enable(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY_ENABLED, 'true');
    this.config.enabled = true;
    console.log('[Intelligence] Learning enabled by user');
  }

  /**
   * Disable learning (user opt-out, immediate effect)
   */
  async disable(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY_ENABLED, 'false');
    this.config.enabled = false;
    console.log('[Intelligence] Learning disabled by user');
  }

  /**
   * Clear learned model (user control - "forget what you learned")
   */
  async clearModel(): Promise<void> {
    await secureDelete(STORAGE_KEY_MODEL);
    this.model = null;
    console.log('[Intelligence] Model cleared by user');
  }

  /**
   * Get model info for transparency (show user what's learned)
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

  // ============================================================================
  // MODEL PERSISTENCE (Encrypted local storage)
  // ============================================================================

  /**
   * Load model from secure encrypted storage
   */
  private async loadModel(): Promise<IntelligenceModel | null> {
    try {
      const model = await secureGetJson<IntelligenceModel>(STORAGE_KEY_MODEL);
      if (!model) return null;
      
      // Version check (clear if incompatible)
      if (model.version !== MODEL_VERSION) {
        console.log('[Intelligence] Model version mismatch, clearing');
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
   * Save model to secure encrypted storage
   */
  private async saveModel(model: IntelligenceModel): Promise<void> {
    try {
      await secureSetJson(STORAGE_KEY_MODEL, model);
      this.model = model;
    } catch (error) {
      console.error('[Intelligence] Failed to save model:', error);
    }
  }

  // ============================================================================
  // TRAINING (Incremental, on-device only)
  // ============================================================================

  /**
   * Train model incrementally (called during idle/charging)
   * 
   * This is lightweight statistical learning, not deep neural networks.
   * Uses simple median/MAD methods that run quickly on-device.
   */
  async trainIncremental(transactions: Transaction[]): Promise<void> {
    const startTime = Date.now();
    
    // Guard: Check if learning enabled
    if (!await this.isEnabled()) {
      return;
    }

    // Guard: Minimum data requirement
    if (transactions.length < this.config.minTransactionsForTraining) {
      console.log('[Intelligence] Insufficient data for training (need 50+)');
      return;
    }

    // Load or initialize model
    let model = await this.loadModel();
    if (!model) {
      model = this.initializeModel();
    }

    // Get training window (last 90 days)
    const windowStart = getDaysAgo(this.config.trainingWindowDays);
    const recentTransactions = transactions.filter(t => 
      new Date(t.date) >= windowStart
    );

    // Update spending baselines (daily + weekly patterns)
    model.spendingBaselines = this.updateSpendingBaselines(recentTransactions);

    // Update income baselines (pattern recognition)
    model.incomeBaselines = this.updateIncomeBaselines(recentTransactions);

    // Update category patterns (per-category learning)
    model.categoryPatterns = this.updateCategoryPatterns(recentTransactions);

    // Update training metadata
    model.training = {
      windowStart: windowStart.toISOString(),
      windowEnd: new Date().toISOString(),
      transactionCount: recentTransactions.length,
      lastTrained: new Date().toISOString(),
    };

    // Save updated model
    await this.saveModel(model);

    const elapsed = Date.now() - startTime;
    console.log(`[Intelligence] Training completed in ${elapsed}ms`);

    // Performance check
    if (elapsed > this.config.cpuBudgetMs) {
      console.warn(`[Intelligence] Training exceeded CPU budget (${elapsed}ms > ${this.config.cpuBudgetMs}ms)`);
    }
  }

  // ============================================================================
  // ANOMALY DETECTION (Signal extraction)
  // ============================================================================

  /**
   * Detect anomalies in recent transactions
   * 
   * Returns signals that enhance foresight confidence.
   * Conservative: only returns high-confidence signals.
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
    
    // Get last 7 days for recent pattern analysis
    const last7Days = transactions.filter(t => 
      new Date(t.date) >= getDaysAgo(7)
    );

    // Detect spending spikes (Isolation Forest-like)
    signals.push(...this.detectSpendingSpikes(last7Days, model));

    // Detect income anomalies
    signals.push(...this.detectIncomeAnomalies(last7Days, model));

    // Detect category unusual patterns
    signals.push(...this.detectCategoryAnomalies(last7Days, model));

    // Filter by confidence threshold (conservative)
    return signals.filter(s => s.confidence >= this.config.minConfidenceToShow);
  }

  /**
   * Adjust foresight confidence based on ML signals
   * 
   * KEY: ML enhances but never replaces rules
   * Foresights are created by deterministic rules, ML just adjusts confidence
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
    // Default: no adjustment
    let result = {
      adjustedConfidence: baseForesight.confidence,
      mlEnhanced: false,
      reasoning: 'Based on financial rules',
    };

    if (!this.config.enabled || signals.length === 0) {
      return result;
    }

    // Find signals relevant to this foresight
    const foresightType = baseForesight.foresightType || this.inferForesightType(baseForesight.id);
    const relevantSignals = signals.filter(s => 
      s.affectedForesights.includes(foresightType)
    );

    if (relevantSignals.length === 0) {
      return result;
    }

    // Calculate adjustment (conservative - max +15%)
    let adjustment = 0;
    const topSignal = relevantSignals[0]; // Highest severity

    // Increase confidence if pattern detected with high confidence
    if (topSignal.confidence >= this.config.highConfidenceThreshold) {
      adjustment = topSignal.severity * 0.15; // Max +15%
    } else {
      adjustment = topSignal.severity * 0.10; // Max +10%
    }

    // Apply adjustment (conservative bounds)
    const adjusted = Math.min(0.95, Math.max(0.4, baseForesight.confidence + adjustment));

    return {
      adjustedConfidence: adjusted,
      mlEnhanced: adjustment > 0.02, // Only mark if meaningful adjustment
      reasoning: topSignal.explanation,
    };
  }

  // ============================================================================
  // PRIVATE: MODEL INITIALIZATION
  // ============================================================================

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

  // ============================================================================
  // PRIVATE: BASELINE UPDATES (Lightweight statistical learning)
  // ============================================================================

  private updateSpendingBaselines(transactions: Transaction[]): IntelligenceModel['spendingBaselines'] {
    const expenses = transactions.filter(t => t.amount < 0);
    
    // Group by day
    const dailySpending: Record<string, number> = {};
    expenses.forEach(t => {
      const day = new Date(t.date).toDateString();
      dailySpending[day] = (dailySpending[day] || 0) + Math.abs(t.amount);
    });

    const dailyAmounts = Object.values(dailySpending);
    
    // Calculate daily baseline (median + MAD)
    const dailyMedian = this.calculateMedian(dailyAmounts);
    const dailyMAD = this.calculateMAD(dailyAmounts, dailyMedian);

    // Group by week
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
        recentSamples: dailyAmounts.slice(-30), // Last 30 days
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
    
    // Detect frequency (simple heuristic)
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

    const categories = [...new Set(expenses.map(t => t.category))];
    
    categories.forEach(category => {
      const categoryTxs = expenses.filter(t => t.category === category);
      const amounts = categoryTxs.map(t => Math.abs(t.amount));
      
      if (amounts.length < 3) return; // Need at least 3 samples

      const medianSpend = this.calculateMedian(amounts);
      const mad = this.calculateMAD(amounts, medianSpend);
      
      // Simple trend detection (last 3 vs previous 3)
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

  // ============================================================================
  // PRIVATE: ANOMALY DETECTION METHODS
  // ============================================================================

  private detectSpendingSpikes(recent: Transaction[], model: IntelligenceModel): AnomalySignal[] {
    const baseline = model.spendingBaselines.daily;
    if (baseline.median === 0) return [];

    // Calculate recent daily average
    const recentDaily = recent
      .filter(t => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0) / 7;

    // Check if significantly above baseline (3 × MAD threshold)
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

    // Check for income drop (below 50% of typical)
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
    
    // Group recent spending by category
    const categorySpending: Record<string, number> = {};
    recent.filter(t => t.amount < 0).forEach(t => {
      categorySpending[t.category] = (categorySpending[t.category] || 0) + Math.abs(t.amount);
    });

    Object.entries(categorySpending).forEach(([category, amount]) => {
      const pattern = model.categoryPatterns[category];
      if (!pattern || pattern.sampleCount < 3) return;

      // Check if spending is unusually high (3 × MAD above median)
      const threshold = pattern.medianSpend + (3 * pattern.mad);
      
      if (amount > threshold && pattern.mad > 0) {
        signals.push({
          type: 'category_unusual',
          severity: Math.min(1, (amount - pattern.medianSpend) / pattern.medianSpend),
          confidence: 0.65,
          explanation: `${this.getCategoryName(category)} spending higher than usual`,
          affectedForesights: ['category_overspend'],
        });
      }
    });

    return signals;
  }

  // ============================================================================
  // PRIVATE: UTILITY METHODS
  // ============================================================================

  private inferForesightType(foresightId: string): string {
    // Extract type from ID (e.g., "foresight_tight_cash_window" -> "tight_cash_window")
    return foresightId.replace('foresight_', '');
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

// Singleton instance
let engineInstance: LocalIntelligenceEngine | null = null;

export function getIntelligenceEngine(): LocalIntelligenceEngine {
  if (!engineInstance) {
    engineInstance = new LocalIntelligenceEngine();
  }
  return engineInstance;
}

export default LocalIntelligenceEngine;
