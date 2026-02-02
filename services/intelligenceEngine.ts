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

    // Simulate an async training process
    await new Promise(resolve => setTimeout(resolve, 2000));

    // In a real implementation, we would use a library like
    // tensorflow.js or a custom regression model here.
    // For now, we'll create a very simple "model".
    const totalSpending = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const avgDailySpending = totalSpending / 30; // Simple assumption

    this.model = { avgDailySpending };
    this.status = LearningStatus.READY;
    
    console.log('Model training complete.');
  }

  /**
   * Predicts future cash flow.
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

    for (let i = 1; i <= days; i++) {
      predictedBalance -= this.model.avgDailySpending;
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);

      predictions.push({
        predictedBalance,
        date: futureDate.toISOString().split('T')[0],
        confidence: 0.65, // Placeholder confidence
        reasoning: [
          `Based on an average daily spend of $${this.model.avgDailySpending.toFixed(2)}.`,
          'Confidence is moderate as the model is still new.'
        ],
      });
    }

    return predictions;
  }
}

export const intelligenceEngine = new IntelligenceEngine();
