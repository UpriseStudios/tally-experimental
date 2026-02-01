import React from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Shield, X, CheckCircle2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { useEntitlements } from '@/contexts/EntitlementsContext';

export default function BankSyncScreen() {
  const insets = useSafeAreaInsets();
  const { hasBankSync, startBankSync, cancelBankSync } = useEntitlements();

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleEnable = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      // TODO: Replace with real Store purchase (subscription)
      await startBankSync();
      Alert.alert('Secure Bank Sync enabled', 'You can now connect your bank securely.');
      router.back();
    } catch (e) {
      Alert.alert('Could not enable', 'Please try again.');
      console.log(e);
    }
  };

  const handleCancel = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Turn off bank sync?',
      'This will stop refreshing balances and transactions. Your existing imported data will remain available.',
      [
        { text: 'Keep on', style: 'cancel' },
        { text: 'Turn off', style: 'destructive', onPress: async () => {
          await cancelBankSync();
          router.back();
        }},
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 12 }]}>
      <View style={styles.header}>
        <Pressable onPress={handleClose} style={styles.closeButton}>
          <X size={20} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.iconWrap}>
          <Shield size={22} color={colors.teal} />
        </View>

        <Text style={styles.title}>Secure Bank Sync</Text>
        <Text style={styles.subtitle}>
          {hasBankSync
            ? 'Bank syncing is currently enabled.'
            : 'Enable optional bank syncing to import transactions and power accurate forecasts.'}
        </Text>

        <View style={styles.card}>
          <View style={styles.bullet}>
            <CheckCircle2 size={18} color={colors.teal} />
            <Text style={styles.bulletText}>Covers the cost of securely syncing your bank data</Text>
          </View>
          <View style={styles.bullet}>
            <CheckCircle2 size={18} color={colors.teal} />
            <Text style={styles.bulletText}>Cancel anytime — everything else stays unlocked forever</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {hasBankSync ? (
            <Pressable style={[styles.primaryButton, styles.dangerButton]} onPress={handleCancel}>
              <Text style={styles.primaryButtonText}>Turn off bank sync</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.primaryButton} onPress={handleEnable}>
              <Text style={styles.primaryButtonText}>Enable for £1.20/month</Text>
            </Pressable>
          )}
          <Pressable style={styles.secondaryButton} onPress={handleClose}>
            <Text style={styles.secondaryButtonText}>Not now</Text>
          </Pressable>
        </View>

        <Text style={styles.disclaimer}>
          Tally never moves money or makes payments. Bank sync is used only to power your insights.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'flex-end' },
  closeButton: { padding: 10 },
  content: { flex: 1, paddingHorizontal: 24, paddingTop: 12 },
  iconWrap: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.teal + '1A',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 8 },
  subtitle: { fontSize: 15, color: colors.textMuted, lineHeight: 22, marginBottom: 18 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 22,
  },
  bullet: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  bulletText: { flex: 1, fontSize: 14, color: colors.text, lineHeight: 20 },
  actions: { gap: 10 },
  primaryButton: {
    backgroundColor: colors.teal,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  dangerButton: { backgroundColor: colors.danger },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  secondaryButton: { paddingVertical: 12, alignItems: 'center' },
  secondaryButtonText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  disclaimer: { marginTop: 14, fontSize: 12, color: colors.textMuted, lineHeight: 18 },
});
