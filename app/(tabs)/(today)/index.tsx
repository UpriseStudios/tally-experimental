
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

import {
  Transaction as DbTransaction,
  getTransactions,
  addTransaction,
  addMoodCheckin,
} from '@/db';
import SkeletonLoader from '@/components/SkeletonLoader';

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
import {
  calculateDailySpendingLimit,
  getNextPayday,
} from '@/services/financialMetrics';
import colors from '@/constants/colors';
import {
  getTimeOfDayGreeting,
  formatRelativeDate,
} from '@/utils/date';
import { formatCurrencyCompact } from '@/utils/currency';
import { Transaction, MoodLevel } from '@/types';
import {
  getCashFlowEvents,
  getSafeToSpend,
  getSubscriptionAuditItems,
  getTodayTotal,
  getUpcomingRecurringTotal,
  getWeeklyTotal,
  mockAccounts,
  mockRecurringCharges,
} from '@/mocks/transactions';

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<DbTransaction[]>([]);
  
  const { canViewSubscriptionAudit } = useEntitlements();
  const { addMoodEntry } = useWellness();

  const [refreshing, setRefreshing] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showMoodCheckin, setShowMoodCheckin] = useState(false);
  const [showPaydayPlan, setShowPaydayPlan] = useState(false);
  const [showCashFlow, setShowCashFlow] = useState(false);
  const [showSubscriptionAudit, setShowSubscriptionAudit] = useState(false);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const dbTransactions = await getTransactions();
      setTransactions(dbTransactions);
    } catch (e) {
      console.error("Failed to fetch transactions:", e);
      Alert.alert("Error", "Could not load transaction data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await fetchTransactions();
    setRefreshing(false);
  }, [fetchTransactions]);

  const balance = mockAccounts?.[0]?.balance ?? 1847.32;
  const todayTotal = getTodayTotal();
  const weeklyTotal = getWeeklyTotal();
  const upcomingTotal = getUpcomingRecurringTotal();
  const safeToSpend = getSafeToSpend(balance);
  const cashFlowEvents = getCashFlowEvents();
  const subscriptions = getSubscriptionAuditItems();

  // --- Daily Spending Limit Calculation ---
  const dailySpendLimit = useMemo(() => {
    const nextPayday = getNextPayday(); // Uses mock for now
    return calculateDailySpendingLimit(balance, nextPayday);
  }, [balance]);

  const topForesights = useMemo(() => {
    return generateForesights(
      { currentBalance: balance, transactions, recurringCharges: mockRecurringCharges },
      canViewSubscriptionAudit
    ).slice(0, 3);
  }, [balance, transactions, canViewSubscriptionAudit]);

  const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions]);

  const handleSaveTransaction = async (transactionData: Omit<DbTransaction, 'id'>, type: 'scan' | 'manual') => {
    const newTransaction: DbTransaction = {
      ...transactionData,
      accountId: mockAccounts[0].id,
      id: `${type}_${Date.now()}`,
    };
    try {
      await addTransaction(newTransaction);
      await fetchTransactions();
      Alert.alert(
        type === 'scan' ? 'Receipt Saved' : 'Expense Added',
        `Added ${newTransaction.name} for ${formatCurrencyCompact(Math.abs(newTransaction.amount))}`,
        [{ text: 'OK' }]
      );
    } catch (e) {
      console.error("Failed to save transaction:", e);
      Alert.alert("Error", "Could not save your transaction.");
    }
  };

  const handleSaveMood = async (mood: MoodLevel, note?: string) => {
    try {
      await addMoodCheckin(mood, note);
      addMoodEntry(mood, note);
    } catch (e) {
      console.error("Failed to save mood check-in:", e);
    }
  };

  const handleOpenCashFlow = () => { setShowCashFlow(true); };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.teal} />}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>Good {getTimeOfDayGreeting()}</Text>
          <Text style={styles.date}>{formatRelativeDate(new Date())}</Text>
        </View>

        <SafeToSpendCard
          balance={balance}
          upcomingBills={upcomingTotal}
          safeAmount={safeToSpend}
          onPress={handleOpenCashFlow}
        />

        {/* --- Enhanced Breathing Space Card --- */}
        <BreathingSpaceCard
          currentBalance={balance}
          transactions={transactions}
          dailySpendLimit={dailySpendLimit}
        />
        {/* ------------------------------------ */}

        {topForesights.length > 0 && (
          <View style={styles.foresightsSection}>
            <SectionHeader title="Important" subtitle="Upcoming financial events"/>
            {topForesights.map((foresight) => (
              <InsightCard key={foresight.id} insight={foresight} isForesight onPress={() => router.push('/(tabs)/insights')}/>
            ))}
          </View>
        )}

        <View style={styles.statsRow}>
           <View style={styles.statCard}><Text style={styles.statLabel}>Spent Today</Text><Text style={styles.statAmount}>{formatCurrencyCompact(todayTotal)}</Text></View>
           <View style={styles.statCard}><Text style={styles.statLabel}>This Week</Text><Text style={styles.statAmount}>{formatCurrencyCompact(weeklyTotal)}</Text></View>
        </View>
        
        <View style={styles.quickActions}>
          <QuickAction icon={Camera} label="Scan Receipt" color={colors.teal} onPress={() => setShowScanner(true)} />
          <QuickAction icon={PlusCircle} label="Add Expense" color={colors.purple} onPress={() => setShowAddExpense(true)} />
        </View>

        <View style={styles.section}>
          <SectionHeader title="Recent" action="See all" onAction={() => router.push('/(tabs)/transactions')}/>
          {isLoading ? (
            <View>
              <SkeletonLoader /><SkeletonLoader /><SkeletonLoader />
            </View>
          ) : (
            recentTransactions.map((transaction) => (
              <TransactionCard key={transaction.id} transaction={transaction as unknown as Transaction} />
            ))
          )}
        </View>

      </ScrollView>

      <ReceiptScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onSave={(data) => handleSaveTransaction(data, 'scan')} />
      <AddExpenseModal visible={showAddExpense} onClose={() => setShowAddExpense(false)} onSave={(data) => handleSaveTransaction(data, 'manual')} />
      <MoodCheckinModal visible={showMoodCheckin} onClose={() => setShowMoodCheckin(false)} onSave={handleSaveMood} />
      <CashFlowCalendarModal visible={showCashFlow} onClose={() => setShowCashFlow(false)} events={cashFlowEvents} currentBalance={balance} />
      <SubscriptionAuditModal visible={showSubscriptionAudit} onClose={() => setShowSubscriptionAudit(false)} subscriptions={subscriptions} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  header: { marginTop: 8, marginBottom: 20 },
  greeting: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: 4 },
  date: { fontSize: 15, color: colors.textSecondary },
  foresightsSection: { marginTop: 20, marginBottom: 4 },
  statsRow: { flexDirection: 'row', gap: 12, marginTop: 16, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.cardBorder },
  statLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  statAmount: { fontSize: 22, fontWeight: '700', color: colors.text },
  quickActions: { flexDirection: 'row', justifyContent: 'center', gap: 48, marginVertical: 20 },
  section: { marginBottom: 24 },
});
