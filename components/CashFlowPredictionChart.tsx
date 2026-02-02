import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/constants/theme';
import { CashFlowPrediction } from '@/services/intelligenceEngine';

interface CashFlowPredictionChartProps {
  predictions: CashFlowPrediction[];
}

const CashFlowPredictionChart: React.FC<CashFlowPredictionChartProps> = ({ predictions }) => {
  if (predictions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Cash Flow Prediction</Text>
        <Text style={styles.noDataText}>No prediction data available. Train the model to see your forecast.</Text>
      </View>
    );
  }

  // For now, we will just display the raw data. A real chart would be implemented later.
  return (
    <View style={styles.container}>
      <Text style={styles.title}>30-Day Cash Flow Forecast</Text>
      {predictions.map((prediction, index) => (
        <View key={index} style={styles.predictionItem}>
          <Text style={styles.dateText}>{new Date(prediction.date).toLocaleDateString()}</Text>
          <Text style={styles.balanceText}>${prediction.predictedBalance.toFixed(2)}</Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...theme.cardStyles,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  title: {
    ...theme.typography.h3,
    marginBottom: theme.spacing.md,
  },
  noDataText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: theme.spacing.lg,
  },
  predictionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  dateText: {
    ...theme.typography.body,
  },
  balanceText: {
    ...theme.typography.body, 
    fontWeight: 'bold',
  },
});

export default CashFlowPredictionChart;
