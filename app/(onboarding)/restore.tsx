
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles, Leaf } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '@/constants/theme';
import { restoreTallyMemory } from '@/services/memory';

export default function RestoreScreen() {
  const router = useRouter();

  const handleRestore = async () => {
    // This will open the document picker for the user to select their backup
    await restoreTallyMemory();
    // On success (which we'll build out), navigate home
    // router.replace('/(tabs)/(today)');
  };

  const handleStartFresh = () => {
    // Navigate to the standard onboarding flow or home screen
    router.replace('/(tabs)/(today)'); // Or your usual starting screen
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Sparkles size={48} color={theme.colors.primary} style={styles.icon} />
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>
          It looks like you might have used Tally before. 
          Would you like to restore your learned habits and insights?
        </Text>

        <View style={styles.buttonContainer}>
          <Pressable style={styles.restoreButton} onPress={handleRestore}>
            <Sparkles size={20} color={theme.colors.background} />
            <Text style={styles.restoreButtonText}>Restore my Tally Memory</Text>
          </Pressable>

          <Pressable style={styles.freshButton} onPress={handleStartFresh}>
            <Leaf size={20} color={theme.colors.text} />
            <Text style={styles.freshButtonText}>Start Fresh</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Choosing to restore will use a local backup file you previously saved.
          </Text>
          <Text style={styles.footerText}>
            Your raw transaction data is never stored in the backup.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  icon: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    ...theme.typography.h1,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xxl,
  },
  buttonContainer: {
    width: '100%',
  },
  restoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radii.lg,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  restoreButtonText: {
    ...theme.typography.h3,
    fontSize: 18,
    color: theme.colors.background,
  },
  freshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderColor: theme.colors.cardBorder,
    borderWidth: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radii.lg,
    gap: theme.spacing.sm,
  },
  freshButtonText: {
    ...theme.typography.h3,
    fontSize: 18,
    color: theme.colors.text,
  },
  footer: {
    marginTop: theme.spacing.xxl,
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  footerText: {
    ...theme.typography.caption,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
