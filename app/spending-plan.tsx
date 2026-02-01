import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import colors from '../constants/colors';
import { mockTransactions } from '../mocks/transactions';
import { getPreferences } from '../services/preferences';
import { generateSpendingPlan } from '../services/spendingPlan';

export default function SpendingPlanScreen() {
  const [savingsGoal, setSavingsGoal] = useState(0);

  useEffect(() => {
    (async () => {
      const p = await getPreferences();
      setSavingsGoal(p.monthlySavingsTarget ?? 0);
    })();
  }, []);

  const plan = useMemo(() => {
    return generateSpendingPlan(mockTransactions, { savingsGoal });
  }, [savingsGoal]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Spending Plan</Text>
      <Text style={styles.subtitle}>
        A simple monthly guide based on your recent activity. We’ll make this smarter once TrueLayer syncing and
        categorisation are fully live.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>This month</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Income</Text>
          <Text style={styles.value}>£{Math.round(plan.monthlyIncome)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Bills</Text>
          <Text style={styles.value}>£{Math.round(plan.fixedBills)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Savings goal</Text>
          <Text style={styles.value}>£{Math.round(savingsGoal)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.bigLabel}>Flexible money</Text>
          <Text style={styles.bigValue}>£{Math.round(plan.flexibleMoney)}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Healthy split</Text>
        {plan.categoryBudgets.map((c) => (
          <View key={c.category} style={styles.row}>
            <Text style={styles.label}>{c.category}</Text>
            <Text style={styles.value}>£{Math.round(c.amount)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Runway</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Current runway (recent behaviour)</Text>
          <Text style={styles.value}>{plan.runwayDaysCurrent} days</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Runway if you follow this plan</Text>
          <Text style={styles.value}>{plan.runwayDaysPlanned} days</Text>
        </View>
      </View>

      <Text style={styles.footerHint}>
        Tip: If this screen looks “too dark”, it’s usually because the base background isn’t using the shared palette.
        This screen now uses the same background + card colors as the rest of Tally.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    color: colors.textMuted,
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  cardTitle: {
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
    opacity: 0.95,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: colors.textMuted,
  },
  value: {
    color: colors.text,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 6,
    opacity: 0.9,
  },
  bigLabel: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
  },
  bigValue: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 18,
  },
  footerHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    opacity: 0.8,
    marginTop: 6,
  },
});
