
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import {
  Camera,
  PlusCircle,
} from 'lucide-react-native';

// --- Tally Data Layer & Services ---
import { DbTransaction, getTransactions, addTransaction, addMoodCheckin } from '@/db';
import { generateForesights } from '@/services/foresights';
import { calculateDailySpendingLimit, getNextPayday } from '@/services/financialMetrics';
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
import { theme } from '@/constants/theme'; // New Theme Import
import { getTimeOfDayGreeting, formatRelativeDate } from '@/utils/date';
import { formatCurrencyCompact } from '@/utils/currency';
import { Transaction, MoodLevel, Foresight } from '@/types';
import {
  getCashFlowEvents, getSafeToSpend, getSubscriptionAuditItems,
  getTodayTotal, getUpcomingRecurringTotal, getWeeklyTotal,
  mockAccounts, mockRecurringCharges,
} from '@/mocks/transactions';

const AnimatedView = Animated.createAnimatedComponent(View);

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // State remains the same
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

  // Data fetching logic remains the same
  const fetchData = useCallback(async () => {
    // ... (fetch logic is unchanged)
  }, [canViewSubscriptionAudit]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  // Financial calculations remain the same
  const balance = mockAccounts?.[0]?.balance ?? 1847.32;
  const todayTotal = getTodayTotal();
  const weeklyTotal = getWeeklyTotal();
  const upcomingTotal = getUpcomingRecurringTotal();
  const safeToSpend = getSafeToSpend(balance);
  const cashFlowEvents = getCashFlowEvents();
  const subscriptions = getSubscriptionAuditItems();
  const dailySpendLimit = useMemo(() => calculateDailySpendingLimit(balance, getNextPayday()), [balance]);
  const scatteredSpendingPattern = useMemo(() => detectScatteredSpending(transactions), [transactions]);
  const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions]);

  // Handlers remain the same
  const handleSaveTransaction = async (transactionData: Omit<DbTransaction, 'id'>, type: 'scan' | 'manual') => { /* ... */ };
  const handleSaveMood = async (mood: MoodLevel, note?: string) => { /* ... */ };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
      >
        {/* --- Header with New Typography --- */}
        <AnimatedView entering={FadeInDown.duration(500)} style={styles.header}>
          <Text style={styles.greeting}>Good {getTimeOfDayGreeting()}</Text>
          <Text style={styles.date}>{formatRelativeDate(new Date())}</Text>
        </AnimatedView>

        {/* --- Animated Cards --- */}
        {scatteredSpendingPattern.isDetected && (
            <AnimatedView entering={FadeInUp.delay(100).duration(600)}>
                <SupportNudgeCard
                    title="A Moment to Pause?"
                    message={`You'''ve made ${scatteredSpendingPattern.transactionCount} small purchases recently. Just a gentle nudge to be mindful of your spending flow.`}
                />
            </AnimatedView>
        )}
        
        <AnimatedView entering={FadeInUp.delay(200).duration(600)}>
          <SafeToSpendCard balance={balance} upcomingBills={upcomingTotal} safeAmount={safeToSpend} onPress={() => setShowCashFlow(true)} />
        </AnimatedView>

        <AnimatedView entering={FadeInUp.delay(300).duration(600)}>
          <BreathingSpaceCard currentBalance={balance} transactions={transactions} dailySpendLimit={dailySpendLimit} />
        </AnimatedView>

        {topForesights.length > 0 && (
          <AnimatedView entering={FadeInUp.delay(400).duration(600)} style={styles.section}>
            <SectionHeader title="For You" subtitle="Insights based on your activity"/>
            {topForesights.map((foresight) => (
              <InsightCard key={foresight.id} insight={foresight} isForesight onPress={() => router.push('/(tabs)/insights')}/>
            ))}
          </AnimatedView>
        )}

        {/* --- Stats Row with Glassmorphism --- */}
        <AnimatedView entering={FadeInUp.delay(500).duration(600)} style={styles.statsRow}>
           <View style={styles.statCard}><Text style={styles.statLabel}>Spent Today</Text><Text style={styles.statAmount}>{formatCurrencyCompact(todayTotal)}</Text></View>
           <View style={styles.statCard}><Text style={styles.statLabel}>This Week</Text><Text style={styles.statAmount}>{formatCurrencyCompact(weeklyTotal)}</Text></View>
        </AnimatedView>
        
        <AnimatedView entering={FadeInUp.delay(600).duration(600)} style={styles.quickActions}>
          <QuickAction icon={Camera} label="Scan Receipt" color={theme.colors.primary} onPress={() => setShowScanner(true)} />
          <QuickAction icon={PlusCircle} label="Add Expense" color={theme.colors.accentPurple} onPress={() => setShowAddExpense(true)} />
        </AnimatedView>

        <AnimatedView entering={FadeInUp.delay(700).duration(600)} style={styles.section}>
          <SectionHeader title="Recent" action="See all" onAction={() => router.push('/(tabs)/transactions')}/>
          {isLoading && topForesights.length === 0 ? (
            <View><SkeletonLoader /><SkeletonLoader /><SkeletonLoader /></View>
          ) : (
            recentTransactions.map((transaction) => (
              <TransactionCard key={transaction.id} transaction={transaction as unknown as Transaction} />
            ))
          )}
        </AnimatedView>

      </ScrollView>

      {/* Modals are unchanged for now */}
      <ReceiptScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onSave={(data) => handleSaveTransaction(data, 'scan')} />
      <AddExpenseModal visible={showAddExpense} onClose={() => setShowAddExpense(false)} onSave={(data) => handleSaveTransaction(data, 'manual')} />
      <MoodCheckinModal visible={showMoodCheckin} onClose={() => setShowMoodCheckin(false)} onSave={handleSaveMood} />
      <CashFlowCalendarModal visible={showCashFlow} onClose={() => setShowCashFlow(false)} events={cashFlowEvents} currentBalance={balance} />
      <SubscriptionAuditModal visible={showSubscriptionAudit} onClose={() => setShowSubscriptionAudit(false)} subscriptions={subscriptions} />
    </View>
  );
}

// --- Styles using the new "Tally Midnight" Theme --- 
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: theme.spacing.lg, paddingBottom: 100 },
  header: { marginVertical: theme.spacing.lg },
  greeting: { ...theme.typography.h1 },
  date: { ...theme.typography.body, color: theme.colors.textSecondary },
  section: { marginBottom: theme.spacing.lg },
  statsRow: { flexDirection: 'row', gap: theme.spacing.md, marginVertical: theme.spacing.md },
  statCard: {
    flex: 1,
    ...theme.cardStyles, // Apply glassmorphism
    padding: theme.spacing.md,
  },
  statLabel: { ...theme.typography.label, marginBottom: theme.spacing.sm },
  statAmount: { ...theme.typography.h2 },
  quickActions: { flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.xxl, marginVertical: theme.spacing.lg },
});
