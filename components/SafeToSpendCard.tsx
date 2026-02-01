import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Shield, ChevronRight, TrendingDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { formatCurrencyCompact } from '@/utils/currency';

interface SafeToSpendCardProps {
  balance: number;
  upcomingBills: number;
  safeAmount: number;
  // Optional QoL insights
  trendLabel?: string;
  deltas?: string[];
  onPress?: () => void;
}

export default function SafeToSpendCard({
  balance,
  upcomingBills,
  safeAmount,
  trendLabel,
  deltas,
  onPress,
}: SafeToSpendCardProps) {
  const isLow = safeAmount < 100;
  const isNegative = safeAmount < 0;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container, 
        isLow && styles.containerLow,
        isNegative && styles.containerNegative,
        pressed && styles.pressed
      ]}
      onPress={handlePress}
    >
      <View style={styles.header}>
        <View style={[
          styles.iconContainer, 
          isLow && styles.iconContainerLow,
          isNegative && styles.iconContainerNegative
        ]}>
          <Shield size={18} color={isNegative ? colors.expense : isLow ? colors.warning : colors.teal} />
        </View>
        <Text style={styles.label}>Safe to Spend</Text>
        <ChevronRight size={16} color={colors.textMuted} />
      </View>

      <Text style={[
        styles.amount,
        isLow && styles.amountLow,
        isNegative && styles.amountNegative
      ]}>
        {formatCurrencyCompact(Math.max(0, safeAmount))}
      </Text>

      <View style={styles.breakdown}>
        <View style={styles.breakdownRow}>
          <Text style={styles.breakdownLabel}>Current balance</Text>
          <Text style={styles.breakdownValue}>{formatCurrencyCompact(balance)}</Text>
        </View>
        
      {trendLabel || (deltas && deltas.length) ? (
        <View style={styles.qolBox}>
          {trendLabel ? <Text style={styles.qolTitle}>{trendLabel}</Text> : null}
          {deltas && deltas.length ? (
            <View style={{ marginTop: trendLabel ? 6 : 0 }}>
              {deltas.slice(0, 3).map((d, i) => (
                <View key={i} style={styles.deltaRow}>
                  <Text style={styles.deltaBullet}>•</Text>
                  <Text style={styles.deltaText}>{d}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
<View style={styles.breakdownRow}>
          <View style={styles.breakdownLabelRow}>
            <TrendingDown size={12} color={colors.textMuted} />
            <Text style={styles.breakdownLabel}>Upcoming bills</Text>
          </View>
          <Text style={styles.breakdownValueNegative}>-{formatCurrencyCompact(upcomingBills)}</Text>
        </View>
      </View>

      {isNegative && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            Bills may exceed your balance
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  containerLow: {
    borderColor: colors.warning + '40',
    backgroundColor: colors.warningMuted,
  },
  containerNegative: {
    borderColor: colors.expense + '40',
    backgroundColor: colors.expenseMuted,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.995 }],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.tealMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconContainerLow: {
    backgroundColor: colors.warningMuted,
  },
  iconContainerNegative: {
    backgroundColor: colors.expenseMuted,
  },

  qolBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  qolTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    fontWeight: '600',
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
  },
  deltaBullet: {
    width: 14,
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    lineHeight: 18,
  },
  deltaText: {
    flex: 1,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
    lineHeight: 18,
  },

  label: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  amount: {
    fontSize: 40,
    fontWeight: '700' as const,
    color: colors.teal,
    marginBottom: 16,
    letterSpacing: -1,
  },
  amountLow: {
    color: colors.warning,
  },
  amountNegative: {
    color: colors.expense,
  },
  breakdown: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  breakdownLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  breakdownValueNegative: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.expense,
  },
  warningBanner: {
    backgroundColor: colors.expense + '20',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
    alignItems: 'center',
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.expense,
  },
});
