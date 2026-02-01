
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import {
  ShoppingCart, Coffee, Car, Repeat, ShoppingBag, FileText,
  Film, Heart, Plane, TrendingUp, ArrowRightLeft, MoreHorizontal
} from 'lucide-react-native';

import { Transaction, CATEGORY_CONFIG } from '@/types';
import { theme } from '@/constants/theme'; // Import the new theme

interface TransactionCardProps {
  transaction: Transaction;
  onPress?: () => void;
}

// Icon mapping remains the same
const iconMap: Record<string, React.ComponentType<{ size: number; color: string }>> = {
  ShoppingCart, Coffee, Car, Repeat, ShoppingBag, FileText,
  Film, Heart, Plane, TrendingUp, ArrowRightLeft, MoreHorizontal,
};

export default function TransactionCard({ transaction, onPress }: TransactionCardProps) {
  const config = CATEGORY_CONFIG[transaction.category] || CATEGORY_CONFIG.default;
  const IconComponent = iconMap[config.icon] || MoreHorizontal;
  const isIncome = transaction.amount > 0;

  const formatAmount = (amount: number): string => {
    const absAmount = Math.abs(amount);
    // Use theme color for income
    const sign = amount < 0 ? '-' : '+';
    return `${sign}£${absAmount.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={onPress}
    >
      {/* Icon with new theme styling */}
      <View style={[styles.iconContainer, { backgroundColor: theme.colors.primary + '20' }]}>
        <IconComponent size={20} color={theme.colors.primary} />
      </View>

      {/* Details with new typography */}
      <View style={styles.details}>
        <Text style={styles.merchant} numberOfLines={1}>{transaction.merchant}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.category}>{config.label}</Text>
          {transaction.isRecurring && (
            <View style={styles.recurringBadge}>
              <Repeat size={10} color={theme.colors.accentPurple} />
              <Text style={styles.recurringText}>Recurring</Text>
            </View>
          )}
        </View>
      </View>

      {/* Amount and Date with new theme styling */}
      <View style={styles.amountContainer}>
        <Text style={[styles.amount, isIncome && styles.income]}>
          {formatAmount(transaction.amount)}
        </Text>
        <Text style={styles.date}>{formatDate(transaction.date)}</Text>
      </View>
    </Pressable>
  );
}

// --- New "Tally Midnight" Styles ---
const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    // Apply the "glassmorphism" style from the theme
    ...theme.cardStyles,
  },
  pressed: {
    // A more subtle pressed state for the glass effect
    backgroundColor: 'rgba(22, 27, 34, 0.95)',
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  merchant: {
    ...theme.typography.h3,
    fontSize: 16, // Override for this specific component
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  category: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  recurringBadge: {
    flexDirection: 'row',
    alignItems: 'center
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.accentPurple + '20',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radii.sm,
  },
  recurringText: {
    ...theme.typography.caption,
    color: theme.colors.accentPurple,
    fontWeight: '600',
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    ...theme.typography.h3,
    fontSize: 16,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  income: {
    color: theme.colors.primary, // Use the vibrant mint for income
  },
  date: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
  },
});
