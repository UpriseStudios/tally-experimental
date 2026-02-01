
import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { formatCurrency } from '@/utils/currency';
import { getPreferences, setBreathingSpaceMode, type BreathingSpaceMode } from '@/services/preferences';

type Tx = {
  amount: number; // negative = spend
  category?: string;
  date?: string;
};

interface BreathingSpaceCardProps {
  currentBalance: number;
  transactions: Tx[];
  dailySpendLimit: number; // NEW PROP
  onPress?: () => void;
}

/**
 * Breathing Space Card:
 * - Shows runway estimates (All spend vs Essentials-only).
 * - Displays a calculated daily spending limit until next payday.
 * - Allows users to toggle modes for different perspectives.
 */
export default function BreathingSpaceCard({
  currentBalance,
  transactions,
  dailySpendLimit,
  onPress,
}: BreathingSpaceCardProps) {
  const txns = Array.isArray(transactions) ? transactions : [];
  const [mode, setMode] = useState<BreathingSpaceMode>('all');

  useEffect(() => {
    let mounted = true;
    (async () => {
      const prefs = await getPreferences();
      if (mounted) setMode(prefs?.breathingSpaceMode ?? 'all');
    })();
    return () => { mounted = false; };
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const daysBack = 30;
    const cutoff = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

    const essentials = new Set([
      'groceries', 'bills', 'transport', 'health', 'home', 'housing', 'utilities', 'insurance',
    ]);

    let allSpend = txns.reduce((sum, t) => {
      if (typeof t.amount === 'number' && t.amount < 0) {
        const d = t.date ? new Date(t.date) : now;
        if (d >= cutoff) return sum + Math.abs(t.amount);
      }
      return sum;
    }, 0);

    let essentialSpend = txns.reduce((sum, t) => {
        if (typeof t.amount === 'number' && t.amount < 0 && t.category && essentials.has(t.category.toLowerCase())) {
          const d = t.date ? new Date(t.date) : now;
          if (d >= cutoff) return sum + Math.abs(t.amount);
        }
        return sum;
    }, 0);

    const dailyAll = allSpend / daysBack;
    const dailyEssential = essentialSpend / daysBack;

    const runwayAll = dailyAll > 0 ? Math.floor(currentBalance / dailyAll) : 999;
    const runwayEssential = dailyEssential > 0 ? Math.floor(currentBalance / dailyEssential) : 999;

    return { runwayAll, runwayEssential };
  }, [txns, currentBalance]);

  const runway = mode === 'all' ? stats.runwayAll : stats.runwayEssential;

  return (
    <Pressable style={styles.container} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.title}>Breathing Space</Text>
        <Text style={styles.subtitle}>Your financial runway and daily guide</Text>
      </View>

      {/* --- Daily Spend Limit Section --- */}
      <View style={styles.dailyLimitSection}>
        <View>
          <Text style={styles.dailyLimitLabel}>Daily Limit Until Payday</Text>
          <Text style={styles.dailyLimitNote}>Based on your balance and next estimated payday.</Text>
        </View>
        <Text style={styles.dailyLimitAmount}>{formatCurrency(dailySpendLimit, 2)}</Text>
      </View>

      {/* --- Runway Section --- */}
      <View style={styles.runwaySection}>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => { setMode('all'); void setBreathingSpaceMode('all'); }}
              style={[styles.modePill, mode === 'all' && styles.modePillActive]}
            >
              <Text style={[styles.modeText, mode === 'all' && styles.modeTextActive]}>All spend</Text>
            </Pressable>
            <Pressable
              onPress={() => { setMode('essential'); void setBreathingSpaceMode('essential'); }}
              style={[styles.modePill, mode === 'essential' && styles.modePillActive]}
            >
              <Text style={[styles.modeText, mode === 'essential' && styles.modeTextActive]}>Essentials only</Text>
            </Pressable>
          </View>
          <View style={styles.numberRow}>
            <Text style={styles.daysNumber}>{runway}</Text>
            <Text style={styles.daysLabel}>days</Text>
          </View>
      </View>

    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0F1B2D',
    borderRadius: 16,
    padding: 18,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  header: { marginBottom: 16 },
  title: { color: '#fff', fontSize: 16, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },
  
  // Daily Limit Styles
  dailyLimitSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(124, 92, 255, 0.1)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  dailyLimitLabel: {
    color: '#E0E0E0',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  dailyLimitNote: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
  },
  dailyLimitAmount: {
    color: '#9B84FF',
    fontSize: 22,
    fontWeight: '800',
  },

  // Runway Styles
  runwaySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 14,
  },
  modeRow: { gap: 8 },
  modePill: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: 'rgba(124, 92, 255, 0.25)',
    borderColor: 'rgba(124, 92, 255, 0.55)',
  },
  modeText: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' },
  modeTextActive: { color: '#fff' },

  numberRow: { flexDirection: 'row', alignItems: 'flex-end', marginLeft: 16 },
  daysNumber: { color: '#7C5CFF', fontSize: 40, fontWeight: '800' },
  daysLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 14, marginLeft: 8, marginBottom: 8 },
});
