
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
  Camera,
  PlusCircle,
} from 'lucide-react-native';

// --- Tally Data Layer & Services ---
import {
  Transaction as DbTransaction,
  getTransactions,
  addTransaction,
  addMoodCheckin,
  getMoodCheckins, // Import getMoodCheckins
} from '@/db';
import { generateForesights } from '@/services/foresights';
import {
  calculateDailySpendingLimit,
  getNextPayday,
} from '@/services/financialMetrics';
import { detectScatteredSpending, ScatteredSpendingPattern } from '@/services/intelligenceEngine';

// --- UI Components ---
import SkeletonLoader from '@/components/SkeletonLoader';
import AddExpenseModal from '@/components/AddExpenseModal';
import BreathingSpaceCard from '@/components/BreathingSpaceCard';
import CashFlowCalendarModal from '@/components/CashFlowCalendarModal';
import InsightCard from '@/components/InsightCard';
import MoodCheckinModal from '@/components/MoodCheckinModal';
import QuickAction from '@/components/QuickAction';
import ReceiptScannerModal from '@/components/ReceiptScannerModal';
import SafeToSpendCard from '@/components/SafeToSpendCard';
import SectionHeader from '@/components/SectionHeader';
import SubscriptionAuditModal from '@/components/SubscriptionAuditModal';
import SupportNudgeCard from '@/components/SupportNudgeCard';
import TransactionCard from '@/components/TransactionCard';

// --- Contexts & Utils ---
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { useWellness } from '@/contexts/WellnessContext';
import colors from '@/constants/colors';
import { getTimeOfDayGreeting, formatRelativeDate } from '@/utils/date';
import { formatCurrencyCompact } from '@/utils/currency';
import { Transaction, MoodLevel, Foresight } from '@/types';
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

  // --- State ---
  const [isLoading, setIsLoading] = useState(true);
  const [transactions, setTransactions] = useState<DbTransaction[]>([]);
  const [topForesights, setTopForesights] = useState<Foresight[]>([]);
  const { canViewSubscriptionAudit } = useEntitlements();
  const { addMoodEntry } = useWellness();
  const [refreshing, setRefreshing] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showMoodCheckin, setShowMoodCheckin] = useState(false);
  const [showCashFlow, setShowCashFlow] = useState(false);
  const [showSubscriptionAudit, setShowSubscriptionAudit] = useState(false);

  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const dbTransactions = await getTransactions();
      setTransactions(dbTransactions);

      // Generate foresights after fetching data
      const newForesights = await generateForesights(
        { currentBalance: balance, transactions: dbTransactions, recurringCharges: mockRecurringCharges },
        canViewSubscriptionAudit
      );
      setTopForesights(newForesights);

    } catch (e) {
      console.error("Failed to fetch data:", e);
      Alert.alert("Error", "Could not load your financial data.");
    } finally {
      setIsLoading(false);
    }
  }, [canViewSubscriptionAudit]); // Add balance if it becomes dynamic

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  // --- Financial Calculations & Insights ---
  const balance = mockAccounts?.[0]?.balance ?? 1847.32;
  const todayTotal = getTodayTotal();
  const weeklyTotal = getWeeklyTotal();
  const upcomingTotal = getUpcomingRecurringTotal();
  const safeToSpend = getSafeToSpend(balance);
  const cashFlowEvents = getCashFlowEvents();
  const subscriptions = getSubscriptionAuditItems();

  const dailySpendLimit = useMemo(() => {
    const nextPayday = getNextPayday();
    return calculateDailySpendingLimit(balance, nextPayday);
  }, [balance]);

  const scatteredSpendingPattern = useMemo((): ScatteredSpendingPattern | { isDetected: false } => {
    return detectScatteredSpending(transactions);
  }, [transactions]);

  const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions]);

  // --- Handlers ---
  const handleSaveTransaction = async (transactionData: Omit<DbTransaction, 'id'>, type: 'scan' | 'manual') => {
    const newTransaction: DbTransaction = {
      ...transactionData,
      accountId: mockAccounts[0].id,
      id: `${type}_${Date.now()}`,
      date: new Date().toISOString(),
    };
    try {
      setTransactions(prev => [newTransaction, ...prev]); // Optimistic update
      await addTransaction(newTransaction);
      await fetchData(); // Re-fetch all data to ensure consistency and regenerate insights
      Alert.alert(
        type === 'scan' ? 'Receipt Saved' : 'Expense Added',
        `Added ${newTransaction.name} for ${formatCurrencyCompact(Math.abs(newTransaction.amount))}`
      );
    } catch (e) {
      console.error("Failed to save transaction:", e);
      Alert.alert("Error", "Could not save your transaction.");
      await fetchData(); // Re-fetch on error to revert optimistic update
    }
  };

  const handleSaveMood = async (mood: MoodLevel, note?: string) => {
    try {
      await addMoodCheckin(mood, note);
      addMoodEntry(mood, note);
      await fetchData(); // Re-fetch data to potentially generate new insights
    } catch (e) {
      console.error("Failed to save mood check-in:", e);
    }
  };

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

        {scatteredSpendingPattern.isDetected && (
            <SupportNudgeCard
                title="A Moment to Pause?"
                message={`You'''ve made ${scatteredSpendingPattern.transactionCount} small purchases recently. Just a gentle nudge to be mindful of your spending flow.`}
            />
        )}
        
        <SafeToSpendCard
          balance={balance}
          upcomingBills={upcomingTotal}
          safeAmount={safeToSpend}
          onPress={() => setShowCashFlow(true)}
        />

        <BreathingSpaceCard
          currentBalance={balance}
          transactions={transactions}
          dailySpendLimit={dailySpendLimit}
        />

        {topForesights.length > 0 && (
          <View style={styles.foresightsSection}>
            <SectionHeader title="For You" subtitle="Insights based on your activity"/>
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
          {isLoading && topForesights.length === 0 ? (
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

      {/* --- Modals --- */}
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
