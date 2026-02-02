import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { intelligenceEngine, LearningStatus, CashFlowPrediction } from '@/services/intelligenceEngine';
import { useTransactions } from './TransactionsContext'; // Assuming this exists

interface IntelligenceContextType {
  learningStatus: LearningStatus;
  hasOptedIn: boolean;
  predictions: CashFlowPrediction[];
  optIn: () => Promise<void>;
  optOut: () => Promise<void>;
  trainModel: () => Promise<void>;
}

const IntelligenceContext = createContext<IntelligenceContextType | undefined>(undefined);

export const useIntelligence = () => {
  const context = useContext(IntelligenceContext);
  if (!context) {
    throw new Error('useIntelligence must be used within an IntelligenceProvider');
  }
  return context;
};

export const IntelligenceProvider = ({ children }: { children: ReactNode }) => {
  const [hasOptedIn, setHasOptedIn] = useState(false);
  const [learningStatus, setLearningStatus] = useState<LearningStatus>(LearningStatus.DISABLED);
  const [predictions, setPredictions] = useState<CashFlowPrediction[]>([]);
  const { transactions } = useTransactions(); // Get transactions from another context

  useEffect(() => {
    const loadOptInStatus = async () => {
      const storedOptIn = await AsyncStorage.getItem('ml_opt_in');
      const optedIn = storedOptIn === 'true';
      setHasOptedIn(optedIn);
      updateStatus(optedIn, transactions.length);
    };

    loadOptInStatus();
  }, [transactions]);

  const updateStatus = (optedIn: boolean, transactionCount: number) => {
    const status = intelligenceEngine.getStatus(optedIn, transactionCount);
    setLearningStatus(status);
  };

  const optIn = async () => {
    await AsyncStorage.setItem('ml_opt_in', 'true');
    setHasOptedIn(true);
    updateStatus(true, transactions.length);
  };

  const optOut = async () => {
    await AsyncStorage.setItem('ml_opt_in', 'false');
    setHasOptedIn(false);
    updateStatus(false, 0);
  };

  const trainModel = async () => {
    if (learningStatus === LearningStatus.READY_TO_TRAIN) {
      try {
        await intelligenceEngine.train(transactions);
        updateStatus(hasOptedIn, transactions.length); // Re-check status
      } catch (error) {
        console.error('Error training model:', error);
      }
    }
  };

  // This effect could trigger predictions when the model is ready
  useEffect(() => {
    if (learningStatus === LearningStatus.READY) {
      // Example: Predict for the next 30 days
      // This needs a current balance, which we might need to get from another context
      const currentBalance = 5000; // Placeholder
      const preds = intelligenceEngine.predict(currentBalance, 30);
      setPredictions(preds);
    }
  }, [learningStatus]);

  return (
    <IntelligenceContext.Provider value={{ learningStatus, hasOptedIn, predictions, optIn, optOut, trainModel }}>
      {children}
    </IntelligenceContext.Provider>
  );
};
