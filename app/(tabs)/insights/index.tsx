import React, { useState, useCallback, useEffect, useMemo } from 'react';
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

  // Generate Foresights (forward-looking)
  const allForesights = useMemo(() => {
    const balance = 1847.32; // TODO: Get from actual balance state
    
    return generateForesights({
      currentBalance: balance,
      transactions: mockTransactions,
      recurringCharges: mockRecurringCharges,
      // metrics will be auto-calculated from transactions
    }, canViewInsights);
  }, [canViewInsights, mockTransactions, mockRecurringCharges]);

  // Generate Pro insights if user has access (backward-looking patterns)
  const allInsights = useMemo(() => {
    if (canViewInsights) {
      // Generate advanced Pro insights
      const proInsights = generateProInsights(mockTransactions);
      return [...proInsights, ...mockInsights];
    }
    // Free users get basic insights only
    return mockInsights.slice(0, 3); // Limit to 3 insights for free
  }, [canViewInsights, mockTransactions]);

  const activeForesights = allForesights.filter(f => !dismissedInsights.includes(f.id));
  const activeInsights = allInsights.filter(i => !dismissedInsights.includes(i.id));
  const upcomingTotal = getUpcomingRecurringTotal();

  useEffect(() => {
    checkSupportNudgeEligibility();
  }, []);

  const checkSupportNudgeEligibility = async () => {
    try {
      let firstOpenDate = await AsyncStorage.getItem(APP_FIRST_OPEN_KEY);
      if (!firstOpenDate) {
        firstOpenDate = Date.now().toString();
        await AsyncStorage.setItem(APP_FIRST_OPEN_KEY, firstOpenDate);
      }
      
      const daysSinceFirstOpen = Date.now() - parseInt(firstOpenDate, 10);
      if (daysSinceFirstOpen < FOURTEEN_DAYS_MS) {
        console.log('Support nudge: Still in first 14 days of app usage');
        return;
      }

      const dismissedUntil = await AsyncStorage.getItem(SUPPORT_NUDGE_DISMISSED_KEY);
      if (dismissedUntil) {
        const dismissedUntilTs = parseInt(dismissedUntil, 10);
        if (Date.now() < dismissedUntilTs) {
          console.log('Support nudge: Dismissed until', new Date(dismissedUntilTs));
          return;
        }
        await AsyncStorage.removeItem(SUPPORT_NUDGE_DISMISSED_KEY);
      }

      const lastShown = await AsyncStorage.getItem(SUPPORT_NUDGE_KEY);
      if (lastShown && Date.now() - parseInt(lastShown, 10) < NINETY_DAYS_MS) {
        console.log('Support nudge: Already shown within 90 days');
        return;
      }

      const strainIndicators = detectFinancialStrain();
      const strainCount = Object.values(strainIndicators).filter(Boolean).length;
      
      console.log('Financial strain indicators:', strainIndicators, 'Count:', strainCount);
      
      if (strainCount >= 2) {
        setShowSupportNudge(true);
        await AsyncStorage.setItem(SUPPORT_NUDGE_KEY, Date.now().toString());
      }
    } catch (error) {
      console.log('Support nudge check error:', error);
    }
  };

  const detectFinancialStrain = () => {
    const indicators = getFinancialStrainIndicators();
    
    const hasSpendTrendUp = indicators.monthlySpendTrendUp;
    const hasMultipleNewRecurring = mockRecurringCharges.filter(r => r.isNew).length >= 2;
    const hasRepeatedBaselineShifts = mockInsights.filter(
      i => i.type === 'baseline_shift' && (i.percentChange ?? 0) > 20
    ).length >= 2;
    const hasFrequentOverdraft = indicators.frequentOverdraft;
    const hasGrowingQuietLeaks = indicators.quietLeaksGrowing;
    const hasLargeAnomalies = indicators.largeAnomalySpends;
    
    return {
      spendTrendUp: hasSpendTrendUp,
      multipleNewRecurring: hasMultipleNewRecurring,
      repeatedBaselineShifts: hasRepeatedBaselineShifts,
      frequentOverdraft: hasFrequentOverdraft,
      quietLeaksGrowing: hasGrowingQuietLeaks,
      largeAnomalies: hasLargeAnomalies,
    };
  };

  const handleViewSupport = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/settings?scrollTo=financial-support');
  };

  const handleDismissSupportNudge = async () => {
    setShowSupportNudge(false);
    try {
      const dismissedUntilTs = Date.now() + NINETY_DAYS_MS;
      await AsyncStorage.setItem(SUPPORT_NUDGE_DISMISSED_KEY, dismissedUntilTs.toString());
      console.log('Support nudge dismissed until:', new Date(dismissedUntilTs));
    } catch (error) {
      console.log('Dismiss support nudge error:', error);
    }
  };

  const shouldShowNudge = showSupportNudge && activeInsights.length <= MAX_INSIGHTS_WITH_NUDGE;

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => {
      setRefreshing(false);
    }, 1500);
  }, []);

  const handleDismissInsight = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDismissedInsights(prev => [...prev, id]);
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
          <Text style={styles.title}>Insights</Text>
          <Text style={styles.subtitle}>
            {canViewInsights 
              ? 'Patterns and opportunities from your spending' 
              : 'What Tally noticed this week'}
          </Text>
          <Text style={styles.privacyNote}>
            Calculated on your device. No bank data leaves your phone.
          </Text>
        </View>

        {/* Pro Upgrade Banner */}
        {!canViewInsights && (
          <Pressable
            style={({ pressed }) => [
              styles.proUpgradeBanner,
              pressed && styles.proUpgradeBannerPressed,
            ]}
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              try {
                await purchasePro();
              } catch (e) {
                console.error(e);
              }
            }}
          >
            <View style={styles.proUpgradeIcon}>
              <Sparkles size={24} color={colors.purple} />
            </View>
            <View style={styles.proUpgradeContent}>
              <Text style={styles.proUpgradeTitle}>Unlock deeper insights</Text>
              <Text style={styles.proUpgradeSubtitle}>
                Deeper spending patterns, savings opportunities, and personalised tips — on your device.
              </Text>
            </View>
          </Pressable>
        )}

        {/* Filter Chips */}
        {canViewInsights && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.filtersContainer}
            contentContainerStyle={styles.filtersContent}
          >
            {[
              { key: 'all', label: 'All' },
              { key: 'risk', label: 'Risk' },
              { key: 'opportunity', label: 'Opportunity' },
              { key: 'subscriptions', label: 'Subscriptions' },
              { key: 'spending', label: 'Spending' },
              { key: 'runway', label: 'Runway' },
            ].map((filter) => (
              <Pressable
                key={filter.key}
                style={[
                  styles.filterChip,
                  activeFilter === filter.key && styles.filterChipActive,
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveFilter(filter.key as FilterType);
                }}
              >
                <Text style={[
                  styles.filterChipText,
                  activeFilter === filter.key && styles.filterChipTextActive,
                ]}>
                  {filter.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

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

        {/* Patterns Section (Backward-Looking) */}
        {(activeInsights.length > 0 || shouldShowNudge) && (
          <View style={styles.section}>
            <SectionHeader 
              title={canViewInsights ? "Patterns" : "For You"}
              subtitle={canViewInsights ? "Recent activity" : undefined}
            />
            
            {shouldShowNudge && (
              <SupportNudgeCard
                onViewSupport={handleViewSupport}
                onDismiss={handleDismissSupportNudge}
              />
            )}
            
            {activeInsights.map((insight, index) => (
              <InsightCard 
                key={insight.id} 
                insight={insight}
                onDismiss={() => handleDismissInsight(insight.id)}
              />
            ))}

            {!canViewInsights && activeInsights.length > 0 && (
              <View style={styles.lockedInsights}>
                <Text style={styles.lockedInsightsText}>
                  +{Math.max(0, 15 - activeInsights.length)} more Pro insights available
                </Text>
              </View>
            )}
          </View>
        )}

        {activeInsights.length === 0 && !shouldShowNudge && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>All caught up!</Text>
            <Text style={styles.emptyText}>No new insights right now. Check back later.</Text>
          </View>
        )}

        <View style={styles.section}>
          <SectionHeader title="Recurring Charges" />
          <View style={styles.recurringHeader}>
            <Text style={styles.recurringTotal}>£{upcomingTotal.toFixed(0)}</Text>
            <Text style={styles.recurringLabel}>expected this month</Text>
          </View>
          {mockRecurringCharges.map((charge) => (
            <RecurringCard key={charge.id} charge={charge} />
          ))}
        </View>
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
    fontWeight: '700' as const,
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
    fontWeight: '600' as const,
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
    fontWeight: '500' as const,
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
    fontWeight: '500' as const,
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
    fontWeight: '700' as const,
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
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
