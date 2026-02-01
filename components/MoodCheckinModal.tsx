import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { MoodLevel } from '@/types';

interface MoodCheckinModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (mood: MoodLevel, note?: string) => void;
}

const MOOD_OPTIONS: { level: MoodLevel; emoji: string; label: string }[] = [
  { level: 1, emoji: '😟', label: 'Stressed' },
  { level: 2, emoji: '😔', label: 'Worried' },
  { level: 3, emoji: '😐', label: 'Neutral' },
  { level: 4, emoji: '🙂', label: 'Okay' },
  { level: 5, emoji: '😊', label: 'Good' },
];

export default function MoodCheckinModal({ visible, onClose, onSave }: MoodCheckinModalProps) {
  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [note, setNote] = useState('');

  const handleSelectMood = (level: MoodLevel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMood(level);
  };

  const handleSave = () => {
    if (selectedMood === null) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave(selectedMood, note.trim() || undefined);
    setSelectedMood(null);
    setNote('');
    onClose();
  };

  const handleClose = () => {
    setSelectedMood(null);
    setNote('');
    onClose();
  };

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
          <Text style={styles.title}>Quick Check-in</Text>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.content}>
          <Text style={styles.question}>
            How are you feeling about money today?
          </Text>
          <Text style={styles.subtitle}>
            No pressure — just a quick note to yourself
          </Text>

          <View style={styles.moodGrid}>
            {MOOD_OPTIONS.map((option) => (
              <Pressable
                key={option.level}
                style={[
                  styles.moodOption,
                  selectedMood === option.level && styles.moodOptionSelected,
                ]}
                onPress={() => handleSelectMood(option.level)}
              >
                <Text style={styles.moodEmoji}>{option.emoji}</Text>
                <Text style={[
                  styles.moodLabel,
                  selectedMood === option.level && styles.moodLabelSelected,
                ]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
          
          {selectedMood === null && (
            <Text style={styles.helperText}>Choose one to enable Save</Text>
          )}

          {selectedMood !== null && (
            <View style={styles.noteSection}>
              <Text style={styles.noteLabel}>Add a note (optional)</Text>
              <TextInput
                style={styles.noteInput}
                placeholder="What's on your mind?"
                placeholderTextColor={colors.textMuted}
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={200}
              />
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Pressable
            style={[
              styles.saveButton,
              selectedMood === null && styles.saveButtonDisabled,
            ]}
            onPress={handleSave}
            disabled={selectedMood === null}
          >
            <Text style={styles.saveButtonText}>Save</Text>
          </Pressable>
          <Pressable style={styles.skipButton} onPress={handleClose}>
            <Text style={styles.skipButtonText}>Skip for today</Text>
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 32,
  },
  question: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
  },
  moodGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  helperText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  moodOption: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 64,
  },
  moodOptionSelected: {
    borderColor: colors.teal,
    backgroundColor: colors.tealMuted,
  },
  moodEmoji: {
    fontSize: 32,
    marginBottom: 6,
  },
  moodLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500' as const,
  },
  moodLabelSelected: {
    color: colors.teal,
  },
  noteSection: {
    marginTop: 8,
  },
  noteLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  noteInput: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    fontSize: 15,
    color: colors.text,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.cardBorder,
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
