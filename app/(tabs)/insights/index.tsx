import React, { useState, useCallback, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  RefreshControl,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Sparkles, Eye } from 'lucide-react-native';
import colors from '@/constants/colors';
import InsightCard from '@/components/InsightCard';
import RecurringCard from '@/components/RecurringCard';
import SectionHeader from '@/components/SectionHeader';
import SupportNudgeCard from '@/components/SupportNudgeCard';
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { generateProInsights } from '@/services/proInsights';
import { generateForesights } from '@/services/foresights';
import { mockInsights, mockTransactions, mockRecurringCharges, getUpcomingRecurringTotal, getFinancialStrainIndicators } from '@/mocks/transactions';
import { Foresight } from '@/types';

const SUPPORT_NUDGE_KEY = 'lastSupportNudgeShown';
const SUPPORT_NUDGE_DISMISSED_KEY = 'supportNudgeDismissedUntil';
const APP_FIRST_OPEN_KEY = 'appFirstOpenDate';
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_INSIGHTS_WITH_NUDGE = 2;

type FilterType = 'all' | 'risk' | 'opportunity' | 'subscriptions' | 'spending' | 'runway';

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { canViewInsights, purchasePro } = useEntitlements();
  const [refreshing, setRefreshing] = useState(false);
  const [dismissedInsights, setDismissedInsights] = useState<string[]>([]);
  const [showSupportNudge, setShowSupportNudge] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [allForesights, setAllForesights] = useState<Foresight[]>([]);

  const loadForesights = useCallback(async () => {
    const balance = 1847.32; // TODO: Get from actual balance state
    const foresights = await generateForesights({
      currentBalance: balance,
      transactions: mockTransactions,
      recurringCharges: mockRecurringCharges,
    }, canViewInsights);
    setAllForesights(foresights);
  }, [canViewInsights]);

  useEffect(() => {
    loadForesights();
    checkSupportNudgeEligibility();
  }, [loadForesights]);

  // ... (rest of the component is the same)

  const activeForesights = allForesights.filter(f => !dismissedInsights.includes(f.id));
  const activeInsights = mockInsights.filter(i => !dismissedInsights.includes(i.id)); // Using mockInsights for now
  const upcomingTotal = getUpcomingRecurringTotal();

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    loadForesights().finally(() => {
      setTimeout(() => setRefreshing(false), 500);
    });
  }, [loadForesights]);

  // ... (rest of the component is the same)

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
        {/* ... (header, pro banner, filters) */}

        {/* Foresights Section (Forward-Looking) */}
        {activeForesights.length > 0 && (
          <View style={styles.section}>
            <SectionHeader 
              title="Foresights" 
              subtitle="Looking ahead"
            />
            
            {activeForesights.slice(0, 10).map((foresight) => (
              <InsightCard 
                key={foresight.id} 
                insight={foresight}
                onDismiss={() => handleDismissInsight(foresight.id)}
                isForesight
              />
            ))}

            {!canViewInsights && activeForesights.length > 0 && (
              <View style={styles.lockedInsights}>
                <Eye size={16} color={colors.textMuted} />
                <Text style={styles.lockedInsightsText}>
                  +{Math.max(0, 6 - activeForesights.length)} more foresights with Pro
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ... (rest of the JSX) */}
      </ScrollView>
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
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  privacyNote: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  proUpgradeBanner: {
    flexDirection: 'row',
    backgroundColor: colors.purpleMuted,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.purple + '30',
  },
  proUpgradeBannerPressed: {
    opacity: 0.8,
  },
  proUpgradeIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  proUpgradeContent: {
    flex: 1,
  },
  proUpgradeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  proUpgradeSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  filtersContainer: {
    marginBottom: 20,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: colors.tealMuted,
    borderColor: colors.teal,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.text,
  },
  lockedInsights: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  lockedInsightsText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
  },
  section: {
    marginBottom: 32,
  },
  recurringHeader: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  recurringTotal: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  recurringLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyState: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
