import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Building2, CreditCard, PiggyBank, RefreshCw, ChevronRight } from 'lucide-react-native';
import { ConnectedAccount } from '@/types';
import colors from '@/constants/colors';

interface AccountCardProps {
  account: ConnectedAccount;
  onPress?: () => void;
}

export default function AccountCard({ account, onPress }: AccountCardProps) {
  const getIcon = () => {
    switch (account.accountType) {
      case 'current': return Building2;
      case 'savings': return PiggyBank;
      case 'credit': return CreditCard;
      default: return Building2;
    }
  };

  const Icon = getIcon();

  const formatLastSynced = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  return (
    <Pressable 
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.iconContainer}>
        <Icon size={24} color={colors.teal} />
      </View>
      
      <View style={styles.details}>
        <Text style={styles.bankName}>{account.bankName}</Text>
        <Text style={styles.accountInfo}>
          {account.accountType.charAt(0).toUpperCase() + account.accountType.slice(1)} •••• {account.lastFour}
        </Text>
      </View>
      
      <View style={styles.rightSection}>
        <Text style={styles.balance}>£{account.balance.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</Text>
        <View style={styles.syncRow}>
          <RefreshCw size={10} color={colors.textMuted} />
          <Text style={styles.syncText}>{formatLastSynced(account.lastSynced)}</Text>
        </View>
      </View>
      
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pressed: {
    opacity: 0.7,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.tealMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flex: 1,
    marginLeft: 12,
  },
  bankName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  accountInfo: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  rightSection: {
    alignItems: 'flex-end',
    marginRight: 8,
  },
  balance: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
