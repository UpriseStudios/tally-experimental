import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Heart, ChevronRight, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';

interface SupportNudgeCardProps {
  onViewSupport: () => void;
  onDismiss: () => void;
}

export default function SupportNudgeCard({ onViewSupport, onDismiss }: SupportNudgeCardProps) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onViewSupport();
  };

  const handleDismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDismiss();
  };

  return (
    <View style={styles.container}>
      <Pressable 
        style={styles.dismissButton}
        onPress={handleDismiss}
        hitSlop={12}
      >
        <X size={16} color={colors.textMuted} />
      </Pressable>

      <View style={styles.iconContainer}>
        <Heart size={24} color={colors.rose} fill={colors.rose} />
      </View>

      <Text style={styles.title}>Money has felt heavier than usual lately.</Text>
      
      <Text style={styles.description}>
        If it's causing stress, free, confidential help is available. You don't have to carry this alone.
      </Text>

      <Pressable 
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={handlePress}
      >
        <Text style={styles.buttonText}>View support options</Text>
        <ChevronRight size={18} color={colors.rose} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.roseMuted,
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.rose + '25',
    alignItems: 'center',
  },
  dismissButton: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.rose + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 24,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.rose + '20',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 6,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.rose,
  },
});
