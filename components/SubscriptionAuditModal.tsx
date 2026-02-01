import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Alert,
} from 'react-native';
import { X, AlertTriangle, CheckCircle, HelpCircle, Trash2, ExternalLink } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { loadSubscriptionReviewQueue, markSubscriptionForReview } from '@/services/subscriptionReviewQueue';
import { SubscriptionAuditItem } from '@/types';

interface SubscriptionAuditModalProps {
  visible: boolean;
  onClose: () => void;
  subscriptions: SubscriptionAuditItem[];
  onMarkUnused?: (id: string) => void;
}

type FilterType = 'all' | 'low_usage' | 'high_cost' | 'review';

export default function SubscriptionAuditModal({ 
  visible, 
  onClose, 
  subscriptions,
  onMarkUnused,
}: SubscriptionAuditModalProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [reviewIds, setReviewIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!visible) return;
      const queue = await loadSubscriptionReviewQueue();
      if (cancelled) return;
      setReviewIds(new Set(Object.keys(queue)));
    })();

    return () => {
      cancelled = true;
    };
  }, [visible]);

  // Reset local UI state when modal is reopened (keeps behaviour predictable during testing)
  const stats = useMemo(() => {
    const total = subscriptions.reduce((sum, s) => sum + s.annualCost, 0);
    const monthly = subscriptions.reduce((sum, s) => sum + s.amount, 0);
    const lowUsage = subscriptions.filter(s => s.usageFrequency === 'low').length;
    const highCost = subscriptions.filter(s => s.amount >= 20).length;
    const inReview = subscriptions.filter(s => reviewIds.has(s.id)).length;
    return { total, monthly, lowUsage, highCost, inReview, count: subscriptions.length };
  }, [subscriptions, reviewIds]);

  const filteredSubscriptions = useMemo(() => {
    switch (filter) {
      case 'low_usage':
        return subscriptions.filter(s => s.usageFrequency === 'low');
      case 'high_cost':
        return subscriptions.filter(s => s.amount >= 20);
      case 'review':
        return subscriptions.filter(s => reviewIds.has(s.id));
      default:
        return subscriptions;
    }
  }, [subscriptions, filter, reviewIds]);

  const handleFilter = (type: FilterType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilter(type);
  };

  const handleMarkUnused = (subscription: SubscriptionAuditItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Mark as unused?',
      `This will flag ${subscription.merchant} for review. You can cancel it through your provider.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Mark Unused', 
	          onPress: async () => {
	            try {
	              onMarkUnused?.(subscription.id);
	              await markSubscriptionForReview(subscription.id);
	              const queue = await loadSubscriptionReviewQueue();
	              setReviewIds(new Set(Object.keys(queue)));
	            } catch {
	              // If persistence fails, still reflect UI state so the user doesn't lose the action
	              setReviewIds(prev => new Set([...prev, subscription.id]));
	            }
	          },
        },
      ]
    );
  };

  const getUsageIcon = (frequency: string | undefined) => {
    switch (frequency) {
      case 'high':
        return <CheckCircle size={16} color={colors.income} />;
      case 'low':
        return <AlertTriangle size={16} color={colors.warning} />;
      default:
        return <HelpCircle size={16} color={colors.textMuted} />;
    }
  };

  const getUsageLabel = (frequency: string | undefined) => {
    switch (frequency) {
      case 'high': return 'Used often';
      case 'medium': return 'Used sometimes';
      case 'low': return 'Rarely used';
      default: return 'Unknown usage';
    }
  };

  const getUsageColor = (frequency: string | undefined) => {
    switch (frequency) {
      case 'high': return colors.income;
      case 'low': return colors.warning;
      default: return colors.textMuted;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Subscription Audit</Text>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <X size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryCard}>
            <View style={styles.summaryMain}>
              <Text style={styles.summaryLabel}>Annual subscription cost</Text>
              <Text style={styles.summaryAmount}>£{stats.total.toFixed(0)}</Text>
              <Text style={styles.summarySubtext}>
                £{stats.monthly.toFixed(0)}/month across {stats.count} subscriptions
              </Text>
            </View>

            {stats.lowUsage > 0 && (
              <View style={styles.warningBanner}>
                <AlertTriangle size={16} color={colors.warning} />
                <Text style={styles.warningText}>
                  {stats.lowUsage} subscription{stats.lowUsage > 1 ? 's' : ''} rarely used
                </Text>
              </View>
            )}
          </View>

          <View style={styles.filters}>
            <Pressable 
              style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
              onPress={() => handleFilter('all')}
            >
              <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
                All ({stats.count})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterChip, filter === 'low_usage' && styles.filterChipActive]}
              onPress={() => handleFilter('low_usage')}
            >
              <Text style={[styles.filterText, filter === 'low_usage' && styles.filterTextActive]}>
                Low usage ({stats.lowUsage})
              </Text>
            </Pressable>
            <Pressable 
              style={[styles.filterChip, filter === 'high_cost' && styles.filterChipActive]}
              onPress={() => handleFilter('high_cost')}
            >
              <Text style={[styles.filterText, filter === 'high_cost' && styles.filterTextActive]}>
                £20+ ({stats.highCost})
              </Text>
            </Pressable>
            {stats.reviewCount > 0 && (
              <Pressable 
                style={[styles.filterChip, filter === 'review' && styles.filterChipActive]}
                onPress={() => handleFilter('review')}
              >
                <Text style={[styles.filterText, filter === 'review' && styles.filterTextActive]}>
                  Review ({stats.reviewCount})
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.subscriptionsList}>
            {filteredSubscriptions.map((subscription) => {
              const isInReview = reviewIds.has(subscription.id);
              return (
                <View
                  key={subscription.id}
                  style={[styles.subscriptionCard, isInReview && styles.subscriptionCardInReview]}
                >
                <View style={styles.subscriptionHeader}>
                  <View style={styles.subscriptionInfo}>
                    <Text style={styles.subscriptionName}>{subscription.merchant}</Text>
                    <View style={styles.usageRow}>
                      {getUsageIcon(subscription.usageFrequency)}
                      <Text style={[
                        styles.usageText, 
                        { color: getUsageColor(subscription.usageFrequency) }
                      ]}>
                        {getUsageLabel(subscription.usageFrequency)}
                      </Text>
                      {isInReview && (
                        <View style={styles.reviewPill}>
                          <Text style={styles.reviewPillText}>In review</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.subscriptionCost}>
                    <Text style={styles.monthlyCost}>£{subscription.amount.toFixed(2)}</Text>
                    <Text style={styles.cadence}>/{subscription.cadence === 'yearly' ? 'year' : 'month'}</Text>
                  </View>
                </View>

                <View style={styles.subscriptionDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Annual cost</Text>
                    <Text style={styles.detailValue}>£{subscription.annualCost.toFixed(0)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Next charge</Text>
                    <Text style={styles.detailValue}>
                      {new Date(subscription.nextExpectedDate).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </Text>
                  </View>
                </View>

                {subscription.usageFrequency === 'low' && !isInReview && (
                  <Pressable 
                    style={styles.markUnusedButton}
                    onPress={() => handleMarkUnused(subscription)}
                  >
                    <Trash2 size={14} color={colors.expense} />
                    <Text style={styles.markUnusedText}>Mark for review</Text>
                  </Pressable>
                )}
                {subscription.usageFrequency === 'low' && isInReview && (
                  <View style={styles.markUnusedButtonDisabled}>
                    <Text style={styles.markUnusedTextDisabled}>Marked for review</Text>
                  </View>
                )}
              </View>
              );
            })}

            {filteredSubscriptions.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No subscriptions match this filter</Text>
              </View>
            )}
          </View>

          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>💡 Tip</Text>
            <Text style={styles.tipText}>
              Review subscriptions you haven't used in 30+ days. Cancelling just one £10/month service saves £120/year.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  title: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  summaryMain: {
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  summaryAmount: {
    fontSize: 42,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: -1,
    marginBottom: 4,
  },
  summarySubtext: {
    fontSize: 13,
    color: colors.textMuted,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.warningMuted,
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
    gap: 8,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.warning,
  },
  filters: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.backgroundTertiary,
  },
  filterChipActive: {
    backgroundColor: colors.tealMuted,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.teal,
  },
  subscriptionsList: {
    gap: 12,
    marginBottom: 24,
  },
  subscriptionCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  subscriptionCardInReview: {
    borderColor: 'rgba(255, 193, 7, 0.45)',
    backgroundColor: 'rgba(255, 193, 7, 0.06)',
  },
  subscriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  subscriptionInfo: {
    flex: 1,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  usageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  usageText: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  subscriptionCost: {
    alignItems: 'flex-end',
  },
  monthlyCost: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  cadence: {
    fontSize: 12,
    color: colors.textMuted,
  },
  subscriptionDetails: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
  reviewPill: {
    backgroundColor: 'rgba(255, 193, 7, 0.12)',
    borderColor: 'rgba(255, 193, 7, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  reviewPillText: {
    color: 'rgba(255, 193, 7, 0.95)',
    fontSize: 12,
    fontWeight: '600' as const,
  },
  markUnusedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.expenseMuted,
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    gap: 6,
  },
  markUnusedText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.expense,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  tipCard: {
    backgroundColor: colors.tealMuted,
    borderRadius: 14,
    padding: 16,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.teal,
    marginBottom: 6,
  },
  tipText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
