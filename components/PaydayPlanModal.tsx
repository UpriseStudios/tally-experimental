import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X, Plus, Trash2, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';

interface PaydayPlanModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (priorities: { label: string; amount?: number }[]) => void;
  incomeAmount: number;
}

const SUGGESTED_PRIORITIES = [
  'Pay rent/mortgage',
  'Cover essential bills',
  'Put aside for savings',
  'Groceries for the week',
  'Emergency fund top-up',
  'Treat myself (small)',
];

export default function PaydayPlanModal({ 
  visible, 
  onClose, 
  onSave, 
  incomeAmount 
}: PaydayPlanModalProps) {
  const [priorities, setPriorities] = useState<{ label: string; amount?: number }[]>([]);
  const [newPriority, setNewPriority] = useState('');

  const handleAddPriority = (label: string) => {
    if (!label.trim() || priorities.length >= 5) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPriorities([...priorities, { label: label.trim() }]);
    setNewPriority('');
  };

  const handleRemovePriority = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPriorities(priorities.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (priorities.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave(priorities);
    setPriorities([]);
    onClose();
  };

  const handleClose = () => {
    setPriorities([]);
    setNewPriority('');
    onClose();
  };

  const availableSuggestions = SUGGESTED_PRIORITIES.filter(
    s => !priorities.some(p => p.label.toLowerCase() === s.toLowerCase())
  );

  const planSummary = useMemo(() => {
    if (priorities.length === 0) return null;

    const labels = priorities.map(p => p.label.toLowerCase());

    const hasRent = labels.some(l => l.includes('rent') || l.includes('mortgage'));
    const hasBills = labels.some(l => l.includes('bill'));
    const hasGroceries = labels.some(l => l.includes('groc'));

    const missing: string[] = [];
    if (!hasRent) missing.push('rent/mortgage');
    if (!hasBills) missing.push('bills');
    if (!hasGroceries) missing.push('groceries');

    // If amounts are provided, we can compute a gentle shortfall
    const totalPlanned = priorities.reduce((sum, p) => sum + (p.amount || 0), 0);
    const shortBy = totalPlanned > 0 ? Math.max(0, totalPlanned - incomeAmount) : 0;

    let summary = '';
    if (missing.length === 0) {
      summary = 'Your plan covers rent + bills + groceries.';
    } else {
      summary = `Your plan is missing: ${missing.join(', ')}.`;
    }

    if (shortBy > 0) {
      summary += ` It’s short by about £${Math.round(shortBy)} based on the amounts entered.`;
    }

    const bestNext =
      missing.length > 0
        ? `Best next step today: add “${missing[0]}”.`
        : 'Best next step today: pick one tiny action to protect this plan (e.g., set a grocery cap).';

    return { summary, bestNext };
  }, [priorities, incomeAmount]);


  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Payday Check-in</Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.incomeCard}>
            <Sparkles size={20} color={colors.income} />
            <View style={styles.incomeInfo}>
              <Text style={styles.incomeLabel}>Income received</Text>
              <Text style={styles.incomeAmount}>£{incomeAmount.toFixed(0)}</Text>
            </View>
          </View>

          <Text style={styles.question}>
            What matters most this month?
          </Text>
          <Text style={styles.subtitle}>
            Set up to 5 priorities to guide your spending
          </Text>

          {planSummary ? (
            <View style={styles.planSummaryCard}>
              <Text style={styles.planSummaryText}>{planSummary.summary}</Text>
              <Text style={styles.planNextStep}>{planSummary.bestNext}</Text>
            </View>
          ) : null}


          {priorities.length > 0 && (
            <View style={styles.prioritiesList}>
              {priorities.map((priority, index) => (
                <View key={index} style={styles.priorityItem}>
                  <View style={styles.priorityNumber}>
                    <Text style={styles.priorityNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.priorityLabel}>{priority.label}</Text>
                  <Pressable 
                    style={styles.removeButton}
                    onPress={() => handleRemovePriority(index)}
                  >
                    <Trash2 size={16} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {priorities.length < 5 && (
            <>
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  placeholder="Add a priority..."
                  placeholderTextColor={colors.textMuted}
                  value={newPriority}
                  onChangeText={setNewPriority}
                  onSubmitEditing={() => handleAddPriority(newPriority)}
                  returnKeyType="done"
                />
                <Pressable
                  style={[
                    styles.addButton,
                    !newPriority.trim() && styles.addButtonDisabled,
                  ]}
                  onPress={() => handleAddPriority(newPriority)}
                  disabled={!newPriority.trim()}
                >
                  <Plus size={20} color={newPriority.trim() ? colors.background : colors.textMuted} />
                </Pressable>
              </View>

              {availableSuggestions.length > 0 && (
                <View style={styles.suggestionsSection}>
                  <Text style={styles.suggestionsTitle}>Suggestions</Text>
                  <View style={styles.suggestionChips}>
                    {availableSuggestions.slice(0, 4).map((suggestion, index) => (
                      <Pressable
                        key={index}
                        style={styles.suggestionChip}
                        onPress={() => handleAddPriority(suggestion)}
                      >
                        <Text style={styles.suggestionChipText}>{suggestion}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            style={[
              styles.saveButton,
              priorities.length === 0 && styles.saveButtonDisabled,
            ]}
            onPress={handleSave}
            disabled={priorities.length === 0}
          >
            <Text style={styles.saveButtonText}>Save My Priorities</Text>
          </Pressable>
          <Pressable style={styles.skipButton} onPress={handleClose}>
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  title: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  incomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.incomeMuted,
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
    gap: 12,
  },
  incomeInfo: {
    flex: 1,
  },
  incomeLabel: {
    fontSize: 12,
    color: colors.income,
    fontWeight: '500' as const,
    marginBottom: 2,
  },
  incomeAmount: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
  },
  question: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 8,
  },
  planSummaryCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
    marginBottom: 6,
  },
  planSummaryText: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  planNextStep: {
    marginTop: 6,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },

  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  prioritiesList: {
    gap: 10,
    marginBottom: 20,
  },
  priorityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  priorityNumber: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.tealMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  priorityNumberText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.teal,
  },
  priorityLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  removeButton: {
    padding: 6,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.backgroundTertiary,
  },
  suggestionsSection: {
    marginTop: 4,
  },
  suggestionsTitle: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.textMuted,
    marginBottom: 10,
  },
  suggestionChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  suggestionChipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 34,
    gap: 12,
  },
  saveButton: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: colors.backgroundTertiary,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
  skipButton: {
    padding: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    color: colors.textMuted,
  },
});
