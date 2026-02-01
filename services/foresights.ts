import { Transaction, RecurringCharge, Insight } from '@/types';
import { getDaysAgo, getDaysAhead, getCurrentMonthRange } from '@/utils/date';
import { formatCurrency } from '@/utils/currency';
import { calculateFinancialMetrics, FinancialMetrics } from './financialMetrics';
import { foresights as foresightsConfig } from '@/config';
import { getIntelligenceEngine, AnomalySignal } from './intelligenceEngine';

// ... (ForesightType and Foresight interfaces are the same)

export interface ForesightEngineInput {
  currentBalance: number;
  transactions: Transaction[];
  recurringCharges: RecurringCharge[];
  metrics?: FinancialMetrics;
}

export class ForesightsEngine {
  // ... (constructor and other methods are the same)

  async generateForesights(isPro: boolean = false): Promise<Foresight[]> {
    this.foresights = [];

    // ... (Foresight detection methods are the same)

    const mlEnhanced = await this.applyMLEnhancements(this.foresights);
    const prioritized = this.prioritizeForesights(mlEnhanced);
    return this.applyConfidenceGating(prioritized);
  }

  private async applyMLEnhancements(foresights: Foresight[]): Promise<Foresight[]> {
    const intelligence = getIntelligenceEngine();
    const learningEnabled = await intelligence.isEnabled();
    if (!learningEnabled) {
      return foresights;
    }

    const signals = await intelligence.detectAnomalies(this.input.transactions);
    if (signals.length === 0) {
      return foresights;
    }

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

      return {
        ...foresight,
        confidence: adjustment.adjustedConfidence,
        mlEnhanced: adjustment.mlEnhanced,
        mlReasoning: adjustment.mlEnhanced ? adjustment.reasoning : undefined,
      };
    });

    return enhanced;
  }

  // ... (The rest of the class is the same)
}

export async function generateForesights(
  input: ForesightEngineInput,
  isPro: boolean = false
): Promise<Foresight[]> {
  const engine = new ForesightsEngine(input);
  const foresights = await engine.generateForesights(isPro);

  if (!isPro) {
    return foresights.slice(0, 2);
  }

  return foresights;
}

export default ForesightsEngine;
