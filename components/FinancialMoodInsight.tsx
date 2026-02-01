
import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { getTransactions, Transaction as DbTransaction } from '@/db';
import { MoodLevel } from '@/types';
import { formatCurrency } from '@/utils/currency';
import colors from '@/constants/colors';

interface FinancialMoodInsightProps {
  mood: MoodLevel;
  daysToCheck?: number; // How far back to check for correlations
}

// A simple data structure for the analysis result
interface MoodSpendingAnalysis {
  correlatedCategory: string | null;
  correlationStrength: number; // e.g., 1.3 for a 30% increase
  averageSpendOnMoodDays: number;
  averageSpendOnOtherDays: number;
}

/**
 * This component is a work-in-progress.
 * It will analyze the user's transaction history to find correlations
 * between their spending in certain categories and their logged moods.
 */
const FinancialMoodInsight: React.FC<FinancialMoodInsightProps> = ({ mood, daysToCheck = 90 }) => {
  const [analysis, setAnalysis] = useState<MoodSpendingAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const performAnalysis = async () => {
      setIsLoading(true);
      // In a real implementation, we would fetch both transactions and a history of mood check-ins.
      // For now, we will simulate this with mock logic.
      // TODO: Replace with real data fetching and correlation logic.

      // Mock analysis result for demonstration purposes
      const mockAnalysis: MoodSpendingAnalysis = {
        correlatedCategory: 'Food & Drink',
        correlationStrength: 1.4,
        averageSpendOnMoodDays: 55.20,
        averageSpendOnOtherDays: 39.80,
      };

      setTimeout(() => {
        setAnalysis(mockAnalysis);
        setIsLoading(false);
      }, 1500); // Simulate network/computation delay
    };

    performAnalysis();
  }, [mood, daysToCheck]);

  const insightMessage = useMemo(() => {
    if (!analysis || !analysis.correlatedCategory) return null;

    const strengthPercent = Math.round((analysis.correlationStrength - 1) * 100);

    if (strengthPercent < 15) return null; // Don't show weak correlations

    return (
      `On days you've felt <Text style={styles.moodText}>{mood}</Text>, we noticed your spending on <Text style={styles.categoryText}>{analysis.correlatedCategory}</Text> tends to be about <Text style={styles.percentageText}>{strengthPercent}% higher</Text> than on other days.`
    );
  }, [analysis, mood]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.purple} />
        <Text style={styles.loadingText}>Analyzing your spending patterns...</Text>
      </View>
    );
  }

  if (!insightMessage) {
    return null; // Don't render anything if there's no meaningful insight
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>A Gentle Observation</Text>
      <Text style={styles.message}>{insightMessage}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card, 
    borderRadius: 12,
    padding: 16,
    marginVertical: 10,
    borderLeftWidth: 4,
    borderLeftColor: colors.purple,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginLeft: 10,
    color: colors.textSecondary,
    fontSize: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  moodText: { fontWeight: 'bold', color: colors.purple },
  categoryText: { fontWeight: 'bold', color: colors.text },
  percentageText: { fontWeight: 'bold', color: colors.text },
});

export default FinancialMoodInsight;
