import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brain, Info, Trash, Cloud, Download, Trash2, ChevronRight, File, Sparkles, FileDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { theme } from '@/constants/theme';
import { backupTallyMemory } from '@/services/memory';
import { getIntelligenceEngine } from '@/services/intelligenceEngine';
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { useBudgetGoals } from '@/contexts/BudgetGoalsContext';
import { getTransactions, getMoodCheckins } from '@/db';
import { ExportPresets } from '@/services/dataExport';
import HowTallyThinksScreen from '@/components/HowTallyThinksScreen';
import LearningEnableModal from '@/components/LearningEnableModal';

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  visible?: boolean;
}

function SettingRow({ icon, label, onPress, visible = true }: SettingRowProps) {
  if (!visible) return null;
  return (
    <Pressable 
      style={({ pressed }) => [styles.settingRow, pressed && styles.settingRowPressed]} 
      onPress={onPress}
    >
      <View style={styles.settingIcon}>{icon}</View>
      <Text style={styles.settingLabel}>{label}</Text>
      <ChevronRight size={18} color={theme.colors.textMuted} />
    </Pressable>
  );
}

interface SettingToggleRowProps {
  icon: React.ReactNode;
  label: string;
  subtitle?: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  visible?: boolean;
}

function SettingToggleRow({ icon, label, subtitle, value, onToggle, visible = true }: SettingToggleRowProps) {
  if (!visible) return null;
  
  const handleToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onToggle(!value);
  };

  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>{icon}</View>
      <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={handleToggle}
        trackColor={{ false: theme.colors.textMuted, true: theme.colors.primary }}
        thumbColor={value ? '#FFFFFF' : '#F4F3F4'}
      />
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { hasPro } = useEntitlements();
  const { goals } = useBudgetGoals();
  const [learningEnabled, setLearningEnabled] = useState(false);
  const [showHowTallyThinks, setShowHowTallyThinks] = useState(false);
  const [showLearningModal, setShowLearningModal] = useState(false);
  const [modelInfo, setModelInfo] = useState<{
    trained: boolean;
    lastTrained: string | null;
    transactionCount: number;
    categoriesLearned: number;
  } | null>(null);
  
  const intelligenceEngine = getIntelligenceEngine();

  useEffect(() => {
    const loadStatus = async () => {
      const enabled = await intelligenceEngine.isEnabled();
      setLearningEnabled(enabled);
      
      if (enabled) {
        const info = await intelligenceEngine.getModelInfo();
        setModelInfo(info);
      }
    };
    loadStatus();
  }, [intelligenceEngine]);

  const handleToggleLearning = async (newValue: boolean) => {
    if (newValue) {
      // Show modal first time
      const hasSeenOnboarding = await intelligenceEngine.hasSeenOnboarding();
      if (!hasSeenOnboarding) {
        setShowLearningModal(true);
      } else {
        await intelligenceEngine.enable();
        setLearningEnabled(true);
        Alert.alert('Learning Enabled', 'Tally will now learn from your spending patterns.');
      }
    } else {
      Alert.alert(
        'Disable Learning?',
        'Tally will stop learning from your patterns. Your existing model will be preserved.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: async () => {
              await intelligenceEngine.disable();
              setLearningEnabled(false);
            },
          },
        ]
      );
    }
  };

  const handleEnableLearning = async () => {
    await intelligenceEngine.enable();
    await intelligenceEngine.markOnboardingSeen();
    setLearningEnabled(true);
    setShowLearningModal(false);
    Alert.alert('Learning Enabled', 'Tally is now learning from your spending patterns. Training will happen automatically in the background.');
  };

  const handleClearModel = () => {
    Alert.alert(
      'Clear Learned Patterns?',
      'This will delete everything Tally has learned about your spending. You can always enable learning again later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await intelligenceEngine.clearModel();
            setModelInfo(null);
            Alert.alert('Model Cleared', 'All learned patterns have been deleted.');
          },
        },
      ]
    );
  };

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

  const handleExport = async (preset: 'full' | 'transactions' | 'recent') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      const transactions = await getTransactions();
      const moodCheckins = await getMoodCheckins();

      let result;
      if (preset === 'full') {
        result = await ExportPresets.fullBackup(transactions, goals, moodCheckins);
      } else if (preset === 'recent') {
        result = await ExportPresets.last30DaysCSV(transactions, goals, moodCheckins);
      } else {
        result = await ExportPresets.allTransactionsCSV(transactions, goals, moodCheckins);
      }

      if (result.success) {
        Alert.alert('Export Complete', 'Your data has been exported successfully.');
      } else {
        Alert.alert('Export Failed', result.error || 'Failed to export data');
      }
    } catch (error) {
      Alert.alert('Export Failed', 'An error occurred while exporting your data');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        {/* Intelligence & Learning Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Intelligence & Learning</Text>
          <View style={styles.settingsGroup}>
            <SettingToggleRow
              icon={<Brain size={20} color={theme.colors.accentPurple} />}
              label="Pattern Learning"
              subtitle="Learn from your spending to improve predictions"
              value={learningEnabled}
              onToggle={handleToggleLearning}
              visible={hasPro}
            />
            <SettingRow
              icon={<Info size={20} color={theme.colors.textSecondary} />}
              label="How Tally Thinks"
              onPress={() => setShowHowTallyThinks(true)}
            />
            <SettingRow
              icon={<Trash size={20} color={theme.colors.accentPink} />}
              label="Clear Learned Patterns"
              onPress={handleClearModel}
              visible={learningEnabled && hasPro}
            />
          </View>
          {learningEnabled && modelInfo && (
            <View style={styles.modelInfoCard}>
              <View style={styles.modelInfoRow}>
                <Sparkles size={16} color={theme.colors.primary} />
                <Text style={styles.modelInfoText}>
                  Model trained with {modelInfo.transactionCount} transactions
                </Text>
              </View>
              {modelInfo.lastTrained && (
                <Text style={styles.modelInfoSubtext}>
                  Last updated: {new Date(modelInfo.lastTrained).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}
          <Text style={styles.sectionDescription}>
            Pattern Learning is privacy-first. All analysis happens on your device. Your data never leaves your phone.
          </Text>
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

        {/* Export Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Export Data</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<FileDown size={20} color={theme.colors.primary} />}
              label="Export All Data (JSON)"
              onPress={() => handleExport('full')}
            />
            <SettingRow
              icon={<Download size={20} color={theme.colors.textSecondary} />}
              label="Export Transactions (CSV)"
              onPress={() => handleExport('transactions')}
            />
            <SettingRow
              icon={<Download size={20} color={theme.colors.textSecondary} />}
              label="Export Last 30 Days (CSV)"
              onPress={() => handleExport('recent')}
            />
          </View>
          <Text style={styles.sectionDescription}>
            Export your financial data for your records. All exports are created locally on your device.
          </Text>
        </View>

      </ScrollView>

      {/* Modals */}
      <Modal
        visible={showHowTallyThinks}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <HowTallyThinksScreen onClose={() => setShowHowTallyThinks(false)} />
      </Modal>

      <LearningEnableModal
        visible={showLearningModal}
        onEnable={handleEnableLearning}
        onCancel={() => setShowLearningModal(false)}
        onLearnMore={() => {
          setShowLearningModal(false);
          setShowHowTallyThinks(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  scrollContent: { 
    paddingHorizontal: theme.spacing.lg, 
    paddingBottom: 100 
  },
  header: { 
    marginTop: theme.spacing.sm, 
    marginBottom: theme.spacing.xl 
  },
  title: { 
    ...theme.typography.h1, 
    color: theme.colors.text 
  },
  section: { 
    marginBottom: theme.spacing.xl 
  },
  sectionTitle: { 
    ...theme.typography.label, 
    textTransform: 'uppercase', 
    color: theme.colors.textSecondary, 
    marginBottom: theme.spacing.md, 
    paddingHorizontal: theme.spacing.xs 
  },
  settingsGroup: { 
    ...theme.cardStyles, 
    backgroundColor: theme.colors.charcoal, 
    borderRadius: theme.radii.lg, 
    overflow: 'hidden' 
  },
  settingRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: theme.spacing.md, 
    borderBottomWidth: 1, 
    borderBottomColor: theme.colors.cardBorder 
  },
  settingRowPressed: { 
    backgroundColor: theme.colors.darkerGray 
  },
  settingIcon: { 
    width: 36, 
    height: 36, 
    borderRadius: theme.radii.sm, 
    backgroundColor: theme.colors.darkerGray, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  settingLabel: { 
    ...theme.typography.body, 
    flex: 1, 
    color: theme.colors.text, 
    marginLeft: theme.spacing.md, 
    fontSize: 16 
  },
  settingSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  sectionDescription: { 
    ...theme.typography.caption, 
    color: theme.colors.textMuted, 
    textAlign: 'center', 
    marginTop: theme.spacing.md, 
    paddingHorizontal: theme.spacing.sm 
  },
  modelInfoCard: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.charcoal,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.cardBorder,
  },
  modelInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  modelInfoText: {
    ...theme.typography.body,
    fontSize: 14,
    color: theme.colors.text,
  },
  modelInfoSubtext: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.xs,
    marginLeft: 24,
  },
});
