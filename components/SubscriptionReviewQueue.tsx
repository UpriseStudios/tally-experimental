/**
 * Subscription Review Queue Component
 * 
 * Persistent review queue for subscriptions marked for review.
 * Shows badges, allows outcome marking (kept/cancelled).
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { Check, X, AlertCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { RecurringCharge } from '@/types';
import { formatCurrency } from '@/utils/currency';

interface SubscriptionReviewItem extends RecurringCharge {
  reviewStatus?: 'pending' | 'kept' | 'cancelled';
  reviewedAt?: string;
}

interface SubscriptionReviewQueueProps {
  subscriptions: SubscriptionReviewItem[];
  onMarkKept: (id: string) => void;
  onMarkCancelled: (id: string) => void;
  onClearReview: (id: string) => void;
}

export default function SubscriptionReviewQueue({
  subscriptions,
  onMarkKept,
  onMarkCancelled,
  onClearReview,
}: SubscriptionReviewQueueProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'reviewed'>('all');

  const filteredSubs = subscriptions.filter(sub => {
    if (filter === 'pending') return !sub.reviewStatus || sub.reviewStatus === 'pending';
    if (filter === 'reviewed') return sub.reviewStatus && sub.reviewStatus !== 'pending';
    return true;
  });

  const pendingCount = subscriptions.filter(
    s => !s.reviewStatus || s.reviewStatus === 'pending'
  ).length;

  return (
    <View style={styles.container}>
      {/* Filter Chips */}
      <View style={styles.filtersRow}>
        <Pressable
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setFilter('all');
          }}
        >
          <Text style={[
            styles.filterChipText,
            filter === 'all' && styles.filterChipTextActive,
          ]}>
            All ({subscriptions.length})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.filterChip, filter === 'pending' && styles.filterChipActive]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setFilter('pending');
          }}
        >
          <AlertCircle size={14} color={filter === 'pending' ? colors.background : colors.warning} />
          <Text style={[
            styles.filterChipText,
            filter === 'pending' && styles.filterChipTextActive,
          ]}>
            Review ({pendingCount})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.filterChip, filter === 'reviewed' && styles.filterChipActive]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setFilter('reviewed');
          }}
        >
          <Text style={[
            styles.filterChipText,
            filter === 'reviewed' && styles.filterChipTextActive,
          ]}>
            Reviewed
          </Text>
        </Pressable>
      </View>

      {/* Subscription List */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {filteredSubs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {filter === 'pending' 
                ? 'No subscriptions need review'
                : filter === 'reviewed'
                ? 'No reviewed subscriptions yet'
                : 'No subscriptions'}
            </Text>
          </View>
        ) : (
          filteredSubs.map((sub) => (
            <View key={sub.id} style={styles.subCard}>
              <View style={styles.subHeader}>
                <View style={styles.subInfo}>
                  <View style={styles.subTitleRow}>
                    <Text style={styles.subMerchant}>{sub.merchant}</Text>
                    {(!sub.reviewStatus || sub.reviewStatus === 'pending') && (
                      <View style={styles.reviewBadge}>
                        <AlertCircle size={12} color={colors.warning} />
                      </View>
                    )}
                  </View>
                  <Text style={styles.subAmount}>
                    {formatCurrency(Math.abs(sub.amount))}/month
                  </Text>
                  {sub.reviewStatus && sub.reviewStatus !== 'pending' && (
                    <Text style={[
                      styles.reviewStatusText,
                      sub.reviewStatus === 'kept' && styles.reviewStatusKept,
                      sub.reviewStatus === 'cancelled' && styles.reviewStatusCancelled,
                    ]}>
                      {sub.reviewStatus === 'kept' ? '✓ Keeping' : '✗ Cancelled'}
                    </Text>
                  )}
                </View>
              </View>

              {/* Action Buttons */}
              {(!sub.reviewStatus || sub.reviewStatus === 'pending') && (
                <View style={styles.actionRow}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.actionButton,
                      styles.actionButtonKeep,
                      pressed && styles.actionButtonPressed,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      onMarkKept(sub.id);
                    }}
                  >
                    <Check size={16} color={colors.income} />
                    <Text style={styles.actionButtonTextKeep}>Keep</Text>
                  </Pressable>

                  <Pressable
                    style={({ pressed }) => [
                      styles.actionButton,
                      styles.actionButtonCancel,
                      pressed && styles.actionButtonPressed,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      onMarkCancelled(sub.id);
                    }}
                  >
                    <X size={16} color={colors.expense} />
                    <Text style={styles.actionButtonTextCancel}>Cancel</Text>
                  </Pressable>
                </View>
              )}

              {/* Clear Review Button for reviewed items */}
              {sub.reviewStatus && sub.reviewStatus !== 'pending' && (
                <Pressable
                  style={styles.clearButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onClearReview(sub.id);
                  }}
                >
                  <Text style={styles.clearButtonText}>Clear review status</Text>
                </Pressable>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  filterChipActive: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  filterChipTextActive: {
    color: colors.background,
  },
  list: {
    flex: 1,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  subCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  subInfo: {
    flex: 1,
  },
  subTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  subMerchant: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  reviewBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.warningMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subAmount: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  reviewStatusText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  reviewStatusKept: {
    color: colors.income,
  },
  reviewStatusCancelled: {
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionButtonKeep: {
    backgroundColor: colors.incomeMuted,
    borderColor: colors.income + '30',
  },
  actionButtonCancel: {
    backgroundColor: colors.expenseMuted,
    borderColor: colors.expense + '30',
  },
  actionButtonPressed: {
    opacity: 0.7,
  },
  actionButtonTextKeep: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.income,
  },
  actionButtonTextCancel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.expense,
  },
  clearButton: {
    marginTop: 8,
    padding: 8,
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
