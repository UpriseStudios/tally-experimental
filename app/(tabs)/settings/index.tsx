
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brain, Info, Trash, Cloud, Download, Trash2, ChevronRight, File } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { backupTallyMemory } from '@/services/memory';
import { getIntelligenceEngine } from '@/services/intelligenceEngine';
import { useEntitlements } from '@/contexts/EntitlementsContext';

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  visible?: boolean;
}

function SettingRow({ icon, label, onPress, visible = true }: SettingRowProps) {
  if (!visible) return null;
  return (
    <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.settingRowPressed]} onPress={onPress}>
      <View style={styles.settingIcon}>{icon}</View>
      <Text style={styles.settingLabel}>{label}</Text>
      <ChevronRight size={18} color={theme.colors.textMuted} />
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

  const handleBackup = (type: 'file' | 'cloud') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const title = type === 'cloud' ? "Cloud Backup" : "File Backup";
    const description = `This creates an encrypted backup of your learned patterns and insights. Your raw transactions are never included. The backup will be stored ${type === 'cloud' ? 'in your secure cloud account' : 'as a file you can save'}.`;

    Alert.alert(title, description, [
        { text: "Cancel", style: "cancel" },
        { 
            text: "Proceed", 
            style: "default", 
            onPress: async () => {
                const result = await backupTallyMemory(type);
                if (result.success) {
                    Alert.alert('Backup Complete', `Your Tally Memory has been backed up.${type === 'file' ? ' Keep the file safe.' : ''}`)
                } else {
                    Alert.alert('Backup Failed', result.error);
                }
            }
        },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Data & Memory Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Memory</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Cloud size={20} color={theme.colors.primary} />}
              label="Cloud Backup"
              onPress={() => handleBackup('cloud')}
              visible={hasPro}
            />
            <SettingRow
              icon={<File size={20} color={theme.colors.textSecondary} />}
              label="File Backup"
              onPress={() => handleBackup('file')}
              visible={hasPro}
            />
             <SettingRow
              icon={<Trash2 size={20} color={theme.colors.accentPink} />}
              label="Delete All Tally Data"
              onPress={() => { /* Delete data logic */ }}
            />
          </View>
          <Text style={styles.sectionDescription}>
            Tally Memory lets you backup and restore learned patterns—not raw financial data. Cloud backups require a Tally account.
          </Text>
        </View>

        {/* Other sections can be added here */}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scrollContent: { paddingHorizontal: theme.spacing.lg, paddingBottom: 100 },
  header: { marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl },
  title: { ...theme.typography.h1, color: theme.colors.text },
  section: { marginBottom: theme.spacing.xl },
  sectionTitle: { ...theme.typography.label, textTransform: 'uppercase', color: theme.colors.textSecondary, marginBottom: theme.spacing.md, paddingHorizontal: theme.spacing.xs },
  settingsGroup: { ...theme.cardStyles, backgroundColor: theme.colors.charcoal, borderRadius: theme.radii.lg, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.cardBorder },
  settingRowPressed: { backgroundColor: theme.colors.darkerGray },
  settingIcon: { width: 36, height: 36, borderRadius: theme.radii.sm, backgroundColor: theme.colors.darkerGray, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { ...theme.typography.body, flex: 1, color: theme.colors.text, marginLeft: theme.spacing.md, fontSize: 16 },
  sectionDescription: { ...theme.typography.caption, color: theme.colors.textMuted, textAlign: 'center', marginTop: theme.spacing.md, paddingHorizontal: theme.spacing.sm }
});
