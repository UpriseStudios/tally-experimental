import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { getPreferences, setBreathingSpaceMode, type BreathingSpaceMode } from '@/services/preferences';

type Tx = {
  amount: number; // negative = spend
  category?: string;
  date?: string;
};

interface BreathingSpaceCardProps {
  currentBalance: number;
  transactions: Tx[];
  onPress?: () => void;
}

/**
 * Breathing Space:
 * - Toggle between All spend vs Essentials-only
 * - Shows a gentle runway estimate
 * - Adds a helpful note about cutting non-essentials
 */
export default function BreathingSpaceCard({ currentBalance, transactions, onPress }: BreathingSpaceCardProps) {
  // Defensive: avoid runtime crashes if a caller passes undefined/null.
  const txns = Array.isArray(transactions) ? transactions : [];
  const [mode, setMode] = useState<BreathingSpaceMode>('all');

  useEffect(() => {
    let mounted = true;
    (async () => {
      const prefs = await getPreferences();
      // Older installs / migrations might not have this value yet.
      if (mounted) setMode(prefs?.breathingSpaceMode ?? 'all');
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const daysBack = 30;
    const cutoff = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

    const essentials = new Set([
      'groceries',
      'bills',
      'transport',
      'health',
      'home',
      'housing',
      'utilities',
      'insurance',
    ]);

    let allSpend = 0;
    let essentialSpend = 0;

    for (const t of txns) {
      if (typeof t.amount !== 'number' || t.amount >= 0) continue;

      const d = t.date ? new Date(t.date) : null;
      if (d && !isNaN(d.getTime()) && d < cutoff) continue;

      const spend = Math.abs(t.amount);
      allSpend += spend;

      const cat = (t.category || '').toLowerCase();
      if (essentials.has(cat)) essentialSpend += spend;
    }

    const periodDays = daysBack;
    const dailyAll = allSpend / periodDays;
    const dailyEssential = essentialSpend / periodDays;
    const dailyNonEssential = Math.max(0, dailyAll - dailyEssential);

    const runwayAll = dailyAll > 0 ? Math.floor(currentBalance / dailyAll) : 999;
    const runwayEssential = dailyEssential > 0 ? Math.floor(currentBalance / dailyEssential) : 999;

    return {
      dailyAll,
      dailyEssential,
      dailyNonEssential,
      runwayAll,
      runwayEssential,
    };
  }, [txns, currentBalance]);

  const runway = mode === 'all' ? stats.runwayAll : stats.runwayEssential;

  const nonEssentialsCutLabel =
    stats.dailyNonEssential > 0
      ? `If you cut non-essentials to £${Math.round(stats.dailyNonEssential)}/day, runway becomes ${stats.runwayEssential} days.`
      : null;

  return (
    <Pressable style={styles.container} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.title}>Breathing Space</Text>
        <Text style={styles.subtitle}>Days of runway (gentle estimate)</Text>
      </View>

      <View style={styles.modeRow}>
        <Pressable
          onPress={() => {
            setMode('all');
            void setBreathingSpaceMode('all');
          }}
          style={[styles.modePill, mode === 'all' && styles.modePillActive]}
        >
          <Text style={[styles.modeText, mode === 'all' && styles.modeTextActive]}>All spend</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setMode('essential');
            void setBreathingSpaceMode('essential');
          }}
          style={[styles.modePill, mode === 'essential' && styles.modePillActive]}
        >
          <Text style={[styles.modeText, mode === 'essential' && styles.modeTextActive]}>Essentials only</Text>
        </Pressable>
      </View>

      <View style={styles.numberRow}>
        <Text style={styles.daysNumber}>{runway}</Text>
        <Text style={styles.daysLabel}>days</Text>
      </View>

      {nonEssentialsCutLabel ? <Text style={styles.note}>{nonEssentialsCutLabel}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0F1B2D',
    borderRadius: 16,
    padding: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  header: { marginBottom: 12 },
  title: { color: '#fff', fontSize: 16, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 },

  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modePill: {
    flex: 1,
    paddingVertical: 8,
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

  numberRow: { flexDirection: 'row', alignItems: 'flex-end' },
  daysNumber: { color: '#7C5CFF', fontSize: 44, fontWeight: '800' },
  daysLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 14, marginLeft: 8, marginBottom: 10 },

  note: { marginTop: 10, color: 'rgba(255,255,255,0.7)', fontSize: 12, lineHeight: 16 },
});
