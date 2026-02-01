import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { 
  ShoppingCart, Coffee, Car, Repeat, ShoppingBag, FileText, 
  Film, Heart, Plane, TrendingUp, ArrowRightLeft, MoreHorizontal 
} from 'lucide-react-native';
import { Transaction, CATEGORY_CONFIG } from '@/types';
import colors from '@/constants/colors';

interface TransactionCardProps {
  transaction: Transaction;
  onPress?: () => void;
}

const iconMap: Record<string, React.ComponentType<{ size: number; color: string }>> = {
  ShoppingCart,
  Coffee,
  Car,
  Repeat,
  ShoppingBag,
  FileText,
  Film,
  Heart,
  Plane,
  TrendingUp,
  ArrowRightLeft,
  MoreHorizontal,
};

export default function TransactionCard({ transaction, onPress }: TransactionCardProps) {
  const config = CATEGORY_CONFIG[transaction.category];
  const IconComponent = iconMap[config.icon] || MoreHorizontal;
  const isIncome = transaction.amount > 0;
  
  const formatAmount = (amount: number): string => {
    const absAmount = Math.abs(amount);
    const sign = amount < 0 ? '-' : '+';
    return `${sign}£${absAmount.toFixed(2)}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    }
  };

  return (
    <Pressable 
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: config.color + '20' }]}>
        <IconComponent size={20} color={config.color} />
      </View>
      
      <View style={styles.details}>
        <Text style={styles.merchant} numberOfLines={1}>{transaction.merchant}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.category}>{config.label}</Text>
          {transaction.isRecurring && (
            <View style={styles.recurringBadge}>
              <Repeat size={10} color={colors.purple} />
              <Text style={styles.recurringText}>Recurring</Text>
            </View>
          )}
        </View>
      </View>
      
      <View style={styles.amountContainer}>
        <Text style={[styles.amount, isIncome ? styles.income : styles.expense]}>
          {formatAmount(transaction.amount)}
        </Text>
        <Text style={styles.date}>{formatDate(transaction.date)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 8,
  },
  pressed: {
    opacity: 0.7,
    backgroundColor: colors.backgroundTertiary,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  merchant: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  category: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  recurringBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.purpleMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  recurringText: {
    fontSize: 10,
    color: colors.purple,
    fontWeight: '500' as const,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '600' as const,
    marginBottom: 4,
  },
  income: {
    color: colors.income,
  },
  expense: {
    color: colors.text,
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
