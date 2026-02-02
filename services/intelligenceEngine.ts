import { Transaction } from '@/types';

/**
 * Represents the status of the machine learning engine.
 */
export enum LearningStatus {
  /** Learning is disabled by the user. */
  DISABLED = 'DISABLED',
  /** The user has enabled learning, but there is not enough data to train a model. */
  INSUFFICIENT_DATA = 'INSUFFICIENT_DATA',
  /** There is enough data to train a model, but it has not been trained yet. */
  READY_TO_TRAIN = 'READY_TO_TRAIN',
  /** The model is currently being trained. */
  TRAINING = 'TRAINING',
  /** The model has been trained and is ready for predictions. */
  READY = 'READY',
}

/**
 * Represents a cash flow prediction.
 */
export interface CashFlowPrediction {
  /** The predicted balance for a future date. */
  predictedBalance: number;
  /** The date of the prediction. */
  date: string;
  /** A confidence score from 0 to 1. */
  confidence: number;
  /** The reasoning behind the prediction. */
  reasoning: string[];
}

/**
 * The core of the intelligence engine, responsible for training models
 * and making financial predictions.
 */
class IntelligenceEngine {
  private model: any = null; // This will hold our trained model
  private status: LearningStatus = LearningStatus.DISABLED;

  constructor() {
    // In a real app, we would load the status and model from storage
  }

  /**
   * Gets the current status of the intelligence engine.
   * @param hasOptedIn - Whether the user has opted into ML features.
   * @param transactionCount - The total number of transactions.
   * @returns The current learning status.
   */
  getStatus(hasOptedIn: boolean, transactionCount: number): LearningStatus {
    if (!hasOptedIn) {
      this.status = LearningStatus.DISABLED;
      return this.status;
    }

    if (transactionCount < 50) {
      this.status = LearningStatus.INSUFFICIENT_DATA;
      return this.status;
    }

    if (!this.model) {
      this.status = LearningStatus.READY_TO_TRAIN;
      return this.status;
    }
    
    // This assumes the model exists, so it must be ready
    // A TRAINING state would be set during the async train() call
    if (this.model) {
        return LearningStatus.READY;
    }

    return this.status;
  }

  /**
   * Trains the cash flow prediction model.
   * This is a placeholder for a real ML model training process.
   * @param transactions - A list of user transactions.
   */
  async train(transactions: Transaction[]): Promise<void> {
    if (transactions.length < 50) {
        throw new Error('Insufficient data to train the model.');
    }

    this.status = LearningStatus.TRAINING;
    console.log('Starting model training...');

    // Simulate an async training process with a delay
    await new Promise(resolve => setTimeout(resolve, 3000));

    // --- Mock Training Logic ---
    // 1. Separate transactions by type
    const expenses = transactions.filter(t => t.type === 'expense');
    const income = transactions.filter(t => t.type === 'income');

    // 2. Calculate average daily spending
    const totalSpending = expenses.reduce((sum, t) => sum + t.amount, 0);
    // Assuming transactions span roughly 90 days for a more realistic daily average
    const avgDailySpending = totalSpending / 90;

    // 3. Identify recurring transactions (a simple heuristic)
    const recurringExpenses = this.identifyRecurring(expenses);
    const recurringIncome = this.identifyRecurring(income);

    // 4. Build the "model"
    this.model = {
        avgDailySpending,
        recurringExpenses,
        recurringIncome,
        lastTrained: new Date().toISOString(),
    };

    this.status = LearningStatus.READY;
    console.log('Model training complete. Model:', this.model);
  }

  /**
   * A helper to identify recurring transactions based on name and amount.
   * This is a simplified approach for demonstration.
   * @param transactions - A list of transactions to analyze.
   */
  private identifyRecurring(transactions: Transaction[]): any[] {
      const transactionGroups: { [key: string]: Transaction[] } = {};
      const recurring = [];

      // Group transactions by name
      for (const t of transactions) {
          if (!transactionGroups[t.name]) {
              transactionGroups[t.name] = [];
          }
          transactionGroups[t.name].push(t);
      }

      // Identify groups with 2 or more transactions as potentially recurring
      for (const name in transactionGroups) {
          if (transactionGroups[name].length >= 2) {
              // In a real model, we'd analyze frequency (monthly, weekly)
              // and amount consistency.
              const group = transactionGroups[name];
              const avgAmount = group.reduce((sum, t) => sum + t.amount, 0) / group.length;
              
              recurring.push({
                  name,
                  amount: avgAmount,
                  count: group.length,
                  // A real model would determine the cycle (e.g., 'monthly')
                  assumedCycle: 'monthly', 
              });
          }
      }

      return recurring;
  }


  /**
   * Predicts future cash flow using the trained model.
   * @param currentBalance - The user's current account balance.
   * @param days - The number of days into the future to predict.
   * @returns An array of cash flow predictions.
   */
  predict(currentBalance: number, days: number): CashFlowPrediction[] {
    if (this.status !== LearningStatus.READY || !this.model) {
        console.warn('Prediction engine is not ready.');
        return [];
    }

    const predictions: CashFlowPrediction[] = [];
    let predictedBalance = currentBalance;
    const reasoning: string[] = [
        `Initial balance: $${currentBalance.toFixed(2)}. `,
        `Factoring in an average daily spend of $${this.model.avgDailySpending.toFixed(2)}.`
    ];

    // Check for upcoming recurring transactions
    const upcomingRecurringExpenses = this.getUpcomingRecurring(this.model.recurringExpenses, days);
    const upcomingRecurringIncome = this.getUpcomingRecurring(this.model.recurringIncome, days);

    if (upcomingRecurringExpenses.length > 0) {
        reasoning.push('Includes deductions for upcoming bills.');
    }
    if (upcomingRecurringIncome.length > 0) {
        reasoning.push('Includes deposits from expected income.');
    }

    for (let i = 1; i <= days; i++) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + i);

        // Start with daily spending
        let dailyAdjustment = this.model.avgDailySpending;

        // Subtract recurring expenses for the day
        const expensesToday = upcomingRecurringExpenses.filter(
            (e: any) => new Date(e.date).toDateString() === futureDate.toDateString()
        );
        for (const expense of expensesToday) {
            dailyAdjustment += expense.amount;
        }

        // Add recurring income for the day
        const incomeToday = upcomingRecurringIncome.filter(
            (inc: any) => new Date(inc.date).toDateString() === futureDate.toDateString()
        );
        for (const income of incomeToday) {
            dailyAdjustment -= income.amount;
        }

        predictedBalance -= dailyAdjustment;

        predictions.push({
            predictedBalance,
            date: futureDate.toISOString().split('T')[0],
            confidence: 0.75, // Slightly higher confidence
            reasoning,
        });
    }

    return predictions;
  }

  /**
   * Helper to project dates for recurring transactions.
   */
  private getUpcomingRecurring(items: any[], days: number): any[] {
      const upcoming: any[] = [];
      const today = new Date();

      for (const item of items) {
          // For simplicity, assume 'monthly' means it occurs on the same day each month.
          // A real implementation needs a much more robust date logic.
          for (let i = 1; i <= days; i++) {
              const futureDate = new Date();
              futureDate.setDate(today.getDate() + i);

              // A naive check if it's a 'payday' of sorts
              if (futureDate.getDate() === today.getDate()) { 
                  upcoming.push({ ...item, date: futureDate.toISOString() });
              }
          }
      }
      return upcoming;
  }
}

export const intelligenceEngine = new IntelligenceEngine();
