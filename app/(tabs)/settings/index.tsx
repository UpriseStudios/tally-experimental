
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Brain, Info, Trash, Sparkles, Download, Trash2, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { exportTallyMemory } from '@/services/memory';
import { getIntelligenceEngine } from '@/services/intelligenceEngine';
import { useEntitlements } from '@/contexts/EntitlementsContext';

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  hasSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  onPress?: () => void;
  danger?: boolean;
  visible?: boolean;
}

function SettingRow({ 
  icon, label, hasSwitch, switchValue, onSwitchChange, onPress, danger, visible = true,
}: SettingRowProps) {
  if (!visible) return null;

  return (
    <Pressable 
      style={({ pressed }) => [styles.settingRow, pressed && !hasSwitch && styles.settingRowPressed]}
      onPress={onPress}
      disabled={hasSwitch}
    >
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        {icon}
      </View>
      <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{ false: theme.colors.darkGray, true: theme.colors.primary }}
          thumbColor={theme.colors.white}
        />
      ) : (
        <ChevronRight size={18} color={theme.colors.textMuted} />
      )}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { hasPro } = useEntitlements();
  const [learningEnabled, setLearningEnabled] = useState(false);
  const intelligenceEngine = getIntelligenceEngine();

  useEffect(() => {
    const loadStatus = async () => {
      const enabled = await intelligenceEngine.isEnabled();
      setLearningEnabled(enabled);
    };
    loadStatus();
  }, [intelligenceEngine]);

  const handleToggleLearning = async (value: boolean) => {
    // Logic from previous implementation
  };

  const handleCreateBackup = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
        "Create Tally Memory",
        "This creates an encrypted backup of your learned patterns, insights, and mood history. Your raw transactions are never included.",
        [
            { text: "Cancel", style: "cancel" },
            { 
                text: "Create Backup", 
                style: "default", 
                onPress: async () => {
                    try {
                        await exportTallyMemory();
                        Alert.alert('Backup Created', 'Your Tally Memory file is ready. Keep it somewhere safe.');
                    } catch (e) {
                        Alert.alert('Error', 'Could not create backup.');
                        console.error(e);
                    }
                }
            },
        ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Learning Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning & Intelligence</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Brain size={20} color={theme.colors.textSecondary} />}
              label="Pattern Learning"
              hasSwitch
              switchValue={learningEnabled}
              onSwitchChange={handleToggleLearning}
            />
            <SettingRow
              icon={<Info size={20} color={theme.colors.textSecondary} />}
              label="How Tally Thinks"
              onPress={() => { /* Show info modal */ }}
            />
            <SettingRow
              icon={<Trash size={20} color={theme.colors.textSecondary} />}
              label="Clear Learned Patterns"
              onPress={() => { /* Clear model logic */ }}
              visible={learningEnabled}
            />
          </View>
        </View>

        {/* Data & Memory Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Memory</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Sparkles size={20} color={theme.colors.primary} />}
              label="Create Tally Memory Backup"
              onPress={handleCreateBackup}
              visible={hasPro}
            />
            <SettingRow
              icon={<Download size={20} color={theme.colors.textSecondary} />}
              label="Export Data as CSV"
              onPress={() => Alert.alert('Export', 'Coming soon!')}
              visible={hasPro}
            />
            <SettingRow
              icon={<Trash2 size={20} color={theme.colors.accentPink} />}
              label="Delete All Tally Data"
              onPress={() => { /* Delete data logic */ }}
              danger
            />
          </View>
          <Text style={styles.sectionDescription}>
            Tally Memory lets you backup and restore learned patterns—not raw financial data.
          </Text>
        </View>

        {/* Other sections can be added here, styled similarly */}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 100,
  },
  header: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  title: {
    ...theme.typography.h1,
    color: theme.colors.text,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    ...theme.typography.label,
    textTransform: 'uppercase',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
  },
  settingsGroup: {
    ...theme.cardStyles,
    backgroundColor: theme.colors.charcoal, // Slightly different from cards for depth
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.cardBorder,
  },
  settingRowPressed: {
    backgroundColor: theme.colors.darkerGray,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.darkerGray,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconDanger: {
    backgroundColor: theme.colors.accentPink + '20',
  },
  settingLabel: {
    ...theme.typography.body,
    flex: 1,
    color: theme.colors.text,
    marginLeft: theme.spacing.md,
    fontSize: 16
  },
  settingLabelDanger: {
    color: theme.colors.accentPink,
  },
  sectionDescription: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginTop: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm
  }
});
