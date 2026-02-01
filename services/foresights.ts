
import { Transaction, RecurringCharge, Insight, Foresight } from '@/types';
import { MoodCheckin, getMoodCheckins } from '@/db'; // Import mood data types
import { getDaysAgo, getDaysAhead, getCurrentMonthRange } from '@/utils/date';
import { formatCurrency } from '@/utils/currency';
import { calculateFinancialMetrics, FinancialMetrics } from './financialMetrics';

// --- Interfaces ---

export interface ForesightEngineInput {
  currentBalance: number;
  transactions: Transaction[];
  recurringCharges: RecurringCharge[];
  moodCheckins: MoodCheckin[]; // Add mood check-ins to the input
  metrics?: FinancialMetrics;
}

// A simplified representation of a period of low spending
interface LowSpendPeriod {
  startDate: string;
  endDate: string;
  totalSpending: number;
  transactionCount: number;
}

// --- Foresights Engine ---

export class ForesightsEngine {
  private input: ForesightEngineInput;
  private foresights: Foresight[] = [];

  constructor(input: ForesightEngineInput) {
    this.input = input;
  }

  public generateForesights(isPro: boolean = false): Foresight[] {
    this.foresights = [];

    // Existing foresight detection methods would be here...
    // e.g., this.detectUpcomingBills();
    // e.g., this.detectSubscriptionIncreases();

    // Add the new "Celebrate the Calm" detection
    this.detectLowSpendPositiveMood();

    // In a real scenario, we'd prioritize and gate these
    // For now, we just return what we've found.
    return this.foresights;
  }

  /**
   * "Celebrate the Calm" feature.
   * Analyzes for periods of low spending that correlate with positive moods.
   */
  private detectLowSpendPositiveMood(): void {
    const { transactions, moodCheckins } = this.input;

    // This is a mock implementation. A real one would involve more complex analysis.
    // 1. Find recent periods of high mood (e.g., mood >= 4)
    const positiveMoodDays = moodCheckins
      .filter(m => m.mood >= 4)
      .map(m => new Date(m.date).toDateString());

    if (positiveMoodDays.length < 2) return; // Not enough data

    // 2. Find a recent period (e.g., last 7 days) with low spending
    const sevenDaysAgo = getDaysAgo(7);
    const recentTransactions = transactions.filter(t => new Date(t.date) > sevenDaysAgo);
    const recentSpending = recentTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

    // 3. Check if spending was low and if it happened on a positive mood day.
    // We'll use a simple threshold for "low spending".
    const lowSpendingThreshold = 50; // Example: less than $50 in the last week
    const lastTransactionOnPositiveDay = recentTransactions.length > 0 && 
        positiveMoodDays.includes(new Date(recentTransactions[0].date).toDateString());

    if (recentSpending < lowSpendingThreshold && lastTransactionOnPositiveDay) {
      const foresight: Foresight = {
        id: 'positive_trend_low_spend',
        type: 'PositiveTrend',
        title: 'Celebrating Your Calm',
        description: `You'''ve been spending mindfully, and it seems to be connected to your positive mood. Great job staying on track!`,
        confidence: 0.85, // High confidence as it's a positive observation
        foresightType: 'info',
      };
      this.foresights.push(foresight);
    }
  }

  // Other private detection methods would go here...
}

// --- Main Function ---

export async function generateForesights(
  input: Omit<ForesightEngineInput, 'moodCheckins'>,
  isPro: boolean = false
): Promise<Foresight[]> {
  
  // Fetch mood check-ins to pass to the engine
  const moodCheckins = await getMoodCheckins();

  const engineInput: ForesightEngineInput = {
    ...input,
    moodCheckins,
  };

  const engine = new ForesightsEngine(engineInput);
  const foresights = engine.generateForesights(isPro);

  // Existing Pro-tier logic
  if (!isPro) {
    return foresights.slice(0, 3); // Return more insights now
  }

  return foresights;
}
