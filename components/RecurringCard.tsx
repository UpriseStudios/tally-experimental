import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Repeat, Sparkles } from 'lucide-react-native';
import { RecurringCharge, CATEGORY_CONFIG } from '@/types';
import colors from '@/constants/colors';

interface RecurringCardProps {
  charge: RecurringCharge;
  onPress?: () => void;
}

export default function RecurringCard({ charge, onPress }: RecurringCardProps) {
  const config = CATEGORY_CONFIG[charge.category];
  
  const formatNextDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const getCadenceLabel = (cadence: string): string => {
    switch (cadence) {
      case 'weekly': return '/week';
      case 'monthly': return '/mo';
      case 'yearly': return '/year';
      default: return '';
    }
  };

  return (
    <Pressable 
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: config.color + '20' }]}>
        <Repeat size={18} color={config.color} />
      </View>
      
      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={styles.merchant} numberOfLines={1}>{charge.merchant}</Text>
          {charge.isNew && (
            <View style={styles.newBadge}>
              <Sparkles size={10} color={colors.warning} />
              <Text style={styles.newText}>New</Text>
            </View>
          )}
        </View>
        <Text style={styles.nextDate}>Next: {formatNextDate(charge.nextExpectedDate)}</Text>
      </View>
      
      <View style={styles.amountContainer}>
        <Text style={styles.amount}>£{charge.amount.toFixed(2)}</Text>
        <Text style={styles.cadence}>{getCadenceLabel(charge.cadence)}</Text>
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
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  merchant: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  newBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.warningMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  newText: {
    fontSize: 10,
    color: colors.warning,
    fontWeight: '600' as const,
  },
  nextDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  cadence: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
