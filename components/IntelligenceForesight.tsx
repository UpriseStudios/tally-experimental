import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useIntelligence } from '@/contexts/IntelligenceContext';
import { LearningStatus, intelligenceEngine, CashFlowPrediction } from '@/services/intelligenceEngine';
import { useTheme } from '@/contexts/ThemeContext';
import { Feather } from '@expo/vector-icons';
import { useConnectedAccounts } from '@/contexts/ConnectedAccountsContext';
import CashFlowPredictionChart from './CashFlowPredictionChart';

export default function IntelligenceForesight() {
  const { learningStatus, optIn, trainModel } = useIntelligence();
  const { theme } = useTheme();
  const { accounts } = useConnectedAccounts();
  const [predictions, setPredictions] = useState<CashFlowPrediction[]>([]);

  useEffect(() => {
    if (learningStatus === LearningStatus.READY) {
      const currentBalance = accounts?.[0]?.balance ?? 0;
      const preds = intelligenceEngine.predict(currentBalance, 30); // Predict for 30 days
      setPredictions(preds);
    }
  }, [learningStatus, accounts]);

  const renderContent = () => {
    switch (learningStatus) {
      case LearningStatus.DISABLED:
        return (
          <View style={styles.centeredContainer}>
            <Feather name="bar-chart-2" size={24} color={theme.colors.text} />
            <Text style={[styles.title, { color: theme.colors.text }]}>Unlock Financial Foresights</Text>
            <Text style={[styles.subtitle, { color: theme.colors.midGray }]}>
              Enable our intelligence engine to get predictions on your future spending and cash flow.
            </Text>
            <Pressable style={[styles.button, { backgroundColor: theme.colors.primary }]} onPress={optIn}>
              <Text style={[styles.buttonText, { color: theme.colors.white }]}>Enable Learning</Text>
            </Pressable>
          </View>
        );
      case LearningStatus.INSUFFICIENT_DATA:
        return (
          <View style={styles.centeredContainer}>
            <Feather name="pie-chart" size={24} color={theme.colors.text} />
            <Text style={[styles.title, { color: theme.colors.text }]}>Learning in Progress</Text>
            <Text style={[styles.subtitle, { color: theme.colors.midGray }]}>
              The intelligence engine is active, but needs more transaction data to build its first prediction model.
            </Text>
          </View>
        );
      case LearningStatus.READY_TO_TRAIN:
        return (
          <View style={styles.centeredContainer}>
            <Feather name="cpu" size={24} color={theme.colors.text} />
            <Text style={[styles.title, { color: theme.colors.text }]}>Ready to Train</Text>
            <Text style={[styles.subtitle, { color: theme.colors.midGray }]}>
              We have enough data to train your first financial model. This may take a few moments.
            </Text>
            <Pressable style={[styles.button, { backgroundColor: theme.colors.primary }]} onPress={trainModel}>
              <Text style={[styles.buttonText, { color: theme.colors.white }]}>Start Training</Text>
            </Pressable>
          </View>
        );
      case LearningStatus.TRAINING:
        return (
          <View style={styles.centeredContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.title, { marginTop: theme.spacing.md, color: theme.colors.text }]}>Training Model...</Text>
            <Text style={[styles.subtitle, { color: theme.colors.midGray }]}>
              Our AI is analyzing your transaction patterns. Please wait a moment.
            </Text>
          </View>
        );
      case LearningStatus.READY:
        return (
          <View>
            <Text style={[styles.title, { color: theme.colors.text, textAlign: 'left'}]}>Foresights Ready</Text>
            <Text style={[styles.subtitle, { color: theme.colors.midGray, textAlign: 'left', marginBottom: theme.spacing.md }]}>
              Here is your 30-day cash flow forecast.
            </Text>
            <CashFlowPredictionChart predictions={predictions} />
          </View>
        );
      default:
        return null;
    }
  };

  return <View style={[styles.card, { backgroundColor: theme.colors.card, shadowColor: theme.colors.shadow}]}>{renderContent()}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    margin: 16,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  centeredContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: '90%',
  },
  button: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
