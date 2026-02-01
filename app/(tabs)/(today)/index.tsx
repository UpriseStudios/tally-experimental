import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Calendar,
  Camera,
  ChevronRight,
  Gift,
  PlusCircle,
  Repeat,
  Smile,
} from 'lucide-react-native';

import { useEntitlements } from '@/contexts/EntitlementsContext';
import { useWellness } from '@/contexts/WellnessContext';

import AddExpenseModal from '@/components/AddExpenseModal';
import BreathingSpaceCard from '@/components/BreathingSpaceCard';
import CashFlowCalendarModal from '@/components/CashFlowCalendarModal';
import InsightCard from '@/components/InsightCard';
import MoodCheckinModal from '@/components/MoodCheckinModal';
import PaydayPlanModal from '@/components/PaydayPlanModal';
import QuickAction from '@/components/QuickAction';
import ReceiptScannerModal from '@/components/ReceiptScannerModal';
import SafeToSpendCard from '@/components/SafeToSpendCard';
import SectionHeader from '@/components/SectionHeader';
import SubscriptionAuditModal from '@/components/SubscriptionAuditModal';
import TransactionCard from '@/components/TransactionCard';

import { generateForesights } from '@/services/foresights';
import colors from '@/constants/colors';
import {
  getTimeOfDayGreeting,
  formatRelativeDate,
} from '@/utils/date';
import { formatCurrencyCompact } from '@/utils/currency';
import { Transaction, MoodLevel } from '@/types';
import {
  getBreathingSpaceDays,
  getCashFlowEvents,
  getSafeToSpend,
  getSubscriptionAuditItems,
  getTodayTotal,
  getUpcomingRecurringTotal,
  getWeeklyTotal,
  hasRecentIncome,
  getRecentIncomeAmount,
  mockAccounts,
  mockRecurringCharges,
  mockTransactions,
} from '@/mocks/transactions';

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { canViewSubscriptionAudit, canViewAnnualWrapped, purchasePro } =
    useEntitlements();
  const {
    shouldShowCheckin,
    addMoodEntry,
    getMoodTrend,
    shouldShowPaydayPrompt,
    savePaydayPlan,
  } = useWellness();

  const [refreshing, setRefreshing] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showMoodCheckin, setShowMoodCheckin] = useState(false);
  const [showPaydayPlan, setShowPaydayPlan] = useState(false);
  const [showCashFlow, setShowCashFlow] = useState(false);
  const [showSubscriptionAudit, setShowSubscriptionAudit] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>(
    Array.isArray(mockTransactions) ? mockTransactions : []
  );
  const [checkinPromptShown, setCheckinPromptShown] = useState(false);
  const [paydayPromptShown, setPaydayPromptShown] = useState(false);

  const balance = mockAccounts?.[0]?.balance ?? 1847.32;

  const todayTotal = getTodayTotal();
  const weeklyTotal = getWeeklyTotal();
  const upcomingTotal = getUpcomingRecurringTotal();
  const safeToSpend = getSafeToSpend(balance);
  const breathingDays = getBreathingSpaceDays(balance);
  const cashFlowEvents = getCashFlowEvents();
  const subscriptions = getSubscriptionAuditItems();

  // Generate top priority foresights
  const topForesights = useMemo(() => {
    const allForesights = generateForesights({
      currentBalance: balance,
      transactions: mockTransactions,
      recurringCharges: mockRecurringCharges,
      // metrics will be auto-calculated from transactions
    }, canViewSubscriptionAudit); // Use any Pro entitlement as proxy
    
    return allForesights.slice(0, 3); // Top 3 for Today screen
  }, [balance, canViewSubscriptionAudit]);

  const moodTrend = getMoodTrend(7);
  const recentIncomeDetected = hasRecentIncome();
  const recentIncomeAmount = getRecentIncomeAmount();

  const recentTransactions = useMemo(
    () => (Array.isArray(transactions) ? transactions.slice(0, 5) : []),
    [transactions]
  );

  // Safe-to-spend QoL: simple 7-day spend trend label
  const trendLabel = useMemo(() => {
    const now = new Date();
    const sumSpend = (daysAgoStart: number, daysAgoEnd: number) => {
      let total = 0;
      for (const t of recentTransactions) {
        if (typeof t?.amount !== 'number' || t.amount >= 0) continue;
        const d = t?.date ? new Date(t.date) : null;
        if (!d || Number.isNaN(d.getTime())) continue;
        const diffDays =
          (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays >= daysAgoStart && diffDays < daysAgoEnd) {
          total += Math.abs(t.amount);
        }
      }
      return total;
    };

    const this7 = sumSpend(0, 7);
    const prev7 = sumSpend(7, 14);
    if (prev7 <= 0) return undefined;

    const deltaPct = (this7 - prev7) / prev7;
    if (deltaPct > 0.12)
      return `Safe to Spend trend: tighter (spend +${Math.round(
        deltaPct * 100
      )}% vs last week)`;
    if (deltaPct < -0.12)
      return `Safe to Spend trend: easier (spend ${Math.round(
        deltaPct * 100
      )}% vs last week)`;
    return 'Safe to Spend trend: steady (similar to last week)';
  }, [recentTransactions]);

  // Safe-to-spend QoL: gentle 3-bullet deltas
  const deltas = useMemo(() => {
    const out: string[] = [];
    const now = new Date();

    const recurring = Array.isArray(mockRecurringCharges)
      ? mockRecurringCharges
      : [];

    // Bills due soon (next 3 days)
    const soon = recurring
      .filter((c) => {
        const d = new Date((c as any)?.nextExpectedDate);
        if (Number.isNaN(d.getTime())) return false;
        const diff = (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return diff >= 0 && diff <= 3;
      })
      .sort(
        (a, b) =>
          new Date((a as any).nextExpectedDate).getTime() -
          new Date((b as any).nextExpectedDate).getTime()
      );

    if (soon.length) {
      const first = soon[0] as any;
      const d = new Date(first.nextExpectedDate);
      const days = Math.max(
        0,
        Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      );
      const label = String(first.merchant || first.name || 'A bill');
      out.push(`One bill moved closer: ${label} due in ${days} day${days === 1 ? '' : 's'}.`);
    }

    // Spending higher/lower than usual (last 7 vs previous 7)
    const sumSpend = (daysAgoStart: number, daysAgoEnd: number) => {
      let total = 0;
      for (const t of recentTransactions) {
        if (typeof t?.amount !== 'number' || t.amount >= 0) continue;
        const d = t?.date ? new Date(t.date) : null;
        if (!d || Number.isNaN(d.getTime())) continue;
        const diffDays =
          (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays >= daysAgoStart && diffDays < daysAgoEnd) {
          total += Math.abs(t.amount);
        }
      }
      return total;
    };

    const this7 = sumSpend(0, 7);
    const prev7 = sumSpend(7, 14);
    if (prev7 > 0) {
      const deltaPct = (this7 - prev7) / prev7;
      if (deltaPct > 0.12) out.push('Spending higher than usual this week.');
      if (deltaPct < -0.12) out.push('Spending lower than usual this week.');
    }

    // New recurring charge (heuristic): same merchant appears 3+ times in last 14 days
    // and isn't already in known recurring list
    const known = new Set(
      recurring
        .map((c: any) => String(c?.merchant || c?.name || '').toLowerCase())
        .filter(Boolean)
    );

    const counts: Record<string, number> = {};
    for (const t of recentTransactions) {
      const d = t?.date ? new Date(t.date) : null;
      if (!d || Number.isNaN(d.getTime())) continue;
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 14) continue;
      const m = String((t as any)?.merchant || '').toLowerCase();
      if (!m) continue;
      if (known.has(m)) continue;
      counts[m] = (counts[m] || 0) + 1;
    }

    const candidate = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (candidate && candidate[1] >= 3) {
      out.push(
        `New recurring charge detected: ${candidate[0]} (${candidate[1]} times recently).`
      );
    }

    return out.slice(0, 3);
  }, [recentTransactions]);

  useEffect(() => {
    if (shouldShowCheckin() && !checkinPromptShown) {
      const timer = setTimeout(() => {
        setShowMoodCheckin(true);
        setCheckinPromptShown(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [shouldShowCheckin, checkinPromptShown]);

  useEffect(() => {
    if (
      shouldShowPaydayPrompt(recentIncomeDetected) &&
      !paydayPromptShown &&
      !showMoodCheckin
    ) {
      const timer = setTimeout(() => {
        setShowPaydayPlan(true);
        setPaydayPromptShown(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [
    shouldShowPaydayPrompt,
    recentIncomeDetected,
    paydayPromptShown,
    showMoodCheckin,
  ]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setRefreshing(false), 1500);
  }, []);

  const handleScanReceipt = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowScanner(true);
  };

  const handleSaveScannedTransaction = (transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: `scanned_${Date.now()}`,
    };
    setTransactions((prev) => [newTransaction, ...(Array.isArray(prev) ? prev : [])]);
    Alert.alert(
      'Receipt Saved',
      `Added ${newTransaction.merchant} for ${formatCurrencyCompact(
        Math.abs(newTransaction.amount)
      )}`,
      [{ text: 'OK' }]
    );
  };

  const handleAddManual = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowAddExpense(true);
  };

  const handleSaveManualTransaction = (transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: `manual_${Date.now()}`,
    };
    setTransactions((prev) => [newTransaction, ...(Array.isArray(prev) ? prev : [])]);
    Alert.alert(
      'Expense Added',
      `Added ${newTransaction.merchant} for ${formatCurrencyCompact(
        Math.abs(newTransaction.amount)
      )}`,
      [{ text: 'OK' }]
    );
  };

  const handleSaveMood = (mood: MoodLevel, note?: string) => {
    addMoodEntry(mood, note);
  };

  const handleSavePaydayPlan = (priorities: { label: string; amount?: number }[]) => {
    savePaydayPlan(recentIncomeAmount, priorities);

    // Payday plan effectiveness (single, non-overwhelming nudge)
    const planned = priorities.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    if (planned > 0) {
      const available = Number(recentIncomeAmount) || 0;
      if (planned > available) {
        const short = planned - available;
        Alert.alert(
          'Plan shortfall',
          `Your plan is short by £${short.toFixed(
            0
          )}. Best next step today: delay non‑essential spending.`,
          [{ text: 'OK' }]
        );
      } else {
        const left = available - planned;
        Alert.alert(
          'Plan covers essentials',
          `Your plan covers essentials. You still have £${left.toFixed(
            0
          )} flexible this payday.`,
          [{ text: 'OK' }]
        );
      }
    }
  };

  const handleOpenCashFlow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowCashFlow(true);
  };

  const handleOpenSubscriptionAudit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!canViewSubscriptionAudit) {
      return Alert.alert(
        'Pro feature',
        'Subscription Audit is part of Pro (£9.99 one-time). Bank Sync is optional and billed separately.',
        [
          { text: 'Not now' },
          {
            text: 'Unlock Pro',
            onPress: async () => {
              try {
                await purchasePro();
              } catch (e) {
                console.error(e);
              }
            },
          },
        ]
      );
    }
    setShowSubscriptionAudit(true);
  };

  const handleOpenAnnualWrapped = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!canViewAnnualWrapped) {
      return Alert.alert('Pro feature', 'Annual Wrapped is part of Pro (£9.99 one-time).', [
        { text: 'Not now' },
        {
          text: 'Unlock Pro',
          onPress: async () => {
            try {
              await purchasePro();
            } catch (e) {
              console.error(e);
            }
          },
        },
      ]);
    }
    router.push('/annual-wrapped');
  };

  const handleMoodCheckinPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMoodCheckin(true);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.teal}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>Good {getTimeOfDayGreeting()}</Text>
          <Text style={styles.date}>{formatRelativeDate(new Date())}</Text>
        </View>

        <SafeToSpendCard
          trendLabel={trendLabel}
          deltas={deltas}
          balance={balance}
          upcomingBills={upcomingTotal}
          safeAmount={safeToSpend}
          onPress={handleOpenCashFlow}
        />

        {/* Top Priority Foresights */}
        {topForesights.length > 0 && (
          <View style={styles.foresightsSection}>
            <SectionHeader 
              title="Important" 
              subtitle="Upcoming financial events"
            />
            {topForesights.map((foresight) => (
              <InsightCard
                key={foresight.id}
                insight={foresight}
                isForesight
                onPress={() => router.push('/(tabs)/insights')}
              />
            ))}
          </View>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Spent Today</Text>
            <Text style={styles.statAmount}>{formatCurrencyCompact(todayTotal)}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>This Week</Text>
            <Text style={styles.statAmount}>{formatCurrencyCompact(weeklyTotal)}</Text>
          </View>
        </View>

        <View style={styles.actionCards}>
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.actionCardPressed]}
            onPress={handleOpenCashFlow}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.tealMuted }]}>
              <Calendar size={18} color={colors.teal} />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Cash Flow</Text>
              <Text style={styles.actionSubtitle}>View calendar</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && styles.actionCardPressed]}
            onPress={handleOpenSubscriptionAudit}
          >
            <View style={[styles.actionIcon, { backgroundColor: colors.purpleMuted }]}>
              <Repeat size={18} color={colors.purple} />
            </View>
            <View style={styles.actionContent}>
              <Text style={styles.actionTitle}>Subscriptions</Text>
              <Text style={styles.actionSubtitle}>Audit & review</Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.checkinCard, pressed && styles.checkinCardPressed]}
          onPress={handleMoodCheckinPress}
        >
          <View style={styles.checkinIcon}>
            <Smile size={20} color={colors.warning} />
          </View>
          <View style={styles.checkinContent}>
            <Text style={styles.checkinTitle}>How's money feeling today?</Text>
            <Text style={styles.checkinSubtitle}>
              {moodTrend ? `${moodTrend.count} check-ins this week` : 'Quick check-in'}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textMuted} />
        </Pressable>

        <BreathingSpaceCard currentBalance={balance} transactions={transactions} />

        <View style={styles.quickActions}>
          <QuickAction icon={Camera} label="Scan Receipt" color={colors.teal} onPress={handleScanReceipt} />
          <QuickAction icon={PlusCircle} label="Add Expense" color={colors.purple} onPress={handleAddManual} />
        </View>

        <Pressable
          style={({ pressed }) => [styles.wrappedCard, pressed && styles.wrappedCardPressed]}
          onPress={handleOpenAnnualWrapped}
        >
          <View style={styles.wrappedIcon}>
            <Gift size={22} color={colors.rose} />
          </View>
          <View style={styles.wrappedContent}>
            <Text style={styles.wrappedTitle}>2025 Wrapped</Text>
            <Text style={styles.wrappedSubtitle}>See your year in money</Text>
          </View>
          <ChevronRight size={18} color={colors.rose} />
        </Pressable>

        <View style={styles.section}>
          <SectionHeader
            title="Recent"
            action="See all"
            onAction={() => router.push('/(tabs)/transactions')}
          />
          {recentTransactions.map((transaction) => (
            <TransactionCard key={transaction.id} transaction={transaction} />
          ))}
        </View>
      </ScrollView>

      <ReceiptScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onSave={handleSaveScannedTransaction}
      />

      <AddExpenseModal
        visible={showAddExpense}
        onClose={() => setShowAddExpense(false)}
        onSave={handleSaveManualTransaction}
      />

      <MoodCheckinModal
        visible={showMoodCheckin}
        onClose={() => setShowMoodCheckin(false)}
        onSave={handleSaveMood}
      />

      <PaydayPlanModal
        visible={showPaydayPlan}
        onClose={() => setShowPaydayPlan(false)}
        onSave={handleSavePaydayPlan}
        incomeAmount={recentIncomeAmount}
      />

      <CashFlowCalendarModal
        visible={showCashFlow}
        onClose={() => setShowCashFlow(false)}
        events={cashFlowEvents}
        currentBalance={balance}
      />

      <SubscriptionAuditModal
        visible={showSubscriptionAudit}
        onClose={() => setShowSubscriptionAudit(false)}
        subscriptions={subscriptions}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  header: {
    marginTop: 8,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  date: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  foresightsSection: {
    marginTop: 20,
    marginBottom: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 6,
  },
  statAmount: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  actionCards: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  actionCardPressed: {
    opacity: 0.8,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
    marginLeft: 10,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  actionSubtitle: {
    fontSize: 11,
    color: colors.textMuted,
  },
  checkinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningMuted,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  checkinCardPressed: {
    opacity: 0.8,
  },
  checkinIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkinContent: {
    flex: 1,
    marginLeft: 12,
  },
  checkinTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  checkinSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 48,
    marginVertical: 20,
  },
  wrappedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.roseMuted,
    borderRadius: 14,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.rose + '30',
  },
  wrappedCardPressed: {
    opacity: 0.8,
  },
  wrappedIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrappedContent: {
    flex: 1,
    marginLeft: 14,
  },
  wrappedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  wrappedSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: 24,
  },
});
